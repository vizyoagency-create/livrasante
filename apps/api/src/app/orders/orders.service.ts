import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma';
import { OrderStatus, Prisma } from '@prisma/client';
import { CreateOrderDto, OrdersQueryDto } from './dto';
import { ChatGateway } from '../chat/chat.gateway';
import { NotificationsService } from '../notifications/notifications.service';

// Delivery fee: 7.99€ for < 3km, +1€/km after, max 20km
const BASE_FEE = 7.99;
const BASE_RADIUS = 3000; // 3km in meters
const EXTRA_PER_KM = 1.0;
const MAX_DELIVERY_DISTANCE = 20000; // 20km max
const PLATFORM_FEE_RATE = 0.05; // 5%

// Allowed cancellation statuses
const CANCELLABLE_STATUSES: OrderStatus[] = [
  OrderStatus.CREATED,
  OrderStatus.PENDING_PHARMACY,
  OrderStatus.ACCEPTED,
  OrderStatus.READY,
];

// Valid status transitions (state machine)
const STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  [OrderStatus.CREATED]: [OrderStatus.PENDING_PHARMACY, OrderStatus.CANCELLED],
  [OrderStatus.PENDING_PHARMACY]: [OrderStatus.ACCEPTED, OrderStatus.REFUSED, OrderStatus.CANCELLED],
  [OrderStatus.ACCEPTED]: [OrderStatus.READY, OrderStatus.CANCELLED],
  [OrderStatus.REFUSED]: [],
  [OrderStatus.READY]: [OrderStatus.DRIVER_ASSIGNED, OrderStatus.CANCELLED],
  [OrderStatus.DRIVER_ASSIGNED]: [OrderStatus.PICKED_UP, OrderStatus.CANCELLED],
  [OrderStatus.PICKED_UP]: [OrderStatus.IN_DELIVERY],
  [OrderStatus.IN_DELIVERY]: [OrderStatus.DELIVERED],
  [OrderStatus.DELIVERED]: [],
  [OrderStatus.CANCELLED]: [],
};

const ORDER_INCLUDE = {
  items: true,
  pharmacy: { select: { id: true, name: true, address: true, city: true } },
  address: true,
} as const;

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly chatGateway: ChatGateway,
    private readonly notifications: NotificationsService,
  ) {}

  // ─── Create Order ──────────────────────────────────────────

  async create(userId: string, dto: CreateOrderDto) {
    // 0. Validate order has content (items or prescription)
    const hasItems = dto.items && dto.items.length > 0;
    const hasPrescription = !!dto.ordonnanceUrl;
    if (!hasItems && !hasPrescription) {
      throw new BadRequestException(
        'Une commande doit contenir au moins un article ou une ordonnance',
      );
    }

    // 1. Verify the client exists
    const client = await this.prisma.client.findUnique({ where: { userId } });
    if (!client) {
      throw new BadRequestException('Profil client introuvable');
    }

    // 2. Verify pharmacy exists and is validated
    const pharmacy = await this.prisma.pharmacy.findUnique({
      where: { id: dto.pharmacyId },
    });
    if (!pharmacy || !pharmacy.isValidated) {
      throw new NotFoundException('Pharmacie introuvable');
    }

    // 3. Verify address belongs to client
    const address = await this.prisma.address.findUnique({
      where: { id: dto.addressId },
    });
    if (!address || address.clientId !== client.id) {
      throw new NotFoundException('Adresse introuvable');
    }

    // 4. Calculate distance & enforce max delivery range
    const distance = haversineDistance(
      pharmacy.lat, pharmacy.lng,
      address.lat, address.lng,
    );
    if (distance > MAX_DELIVERY_DISTANCE) {
      throw new BadRequestException(
        `L'adresse de livraison est trop éloignée de la pharmacie (${(distance / 1000).toFixed(1)} km). La distance maximale est de ${MAX_DELIVERY_DISTANCE / 1000} km.`,
      );
    }
    const deliveryFee = this.calculateDeliveryFee(distance);

    // 5. Calculate totals
    const items = dto.items || [];
    const totalAmount = items.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0,
    );
    const platformFee =
      Math.round((totalAmount + deliveryFee) * PLATFORM_FEE_RATE * 100) / 100;

    // 6. Create order with items
    const order = await this.prisma.order.create({
      data: {
        clientId: client.id,
        pharmacyId: dto.pharmacyId,
        addressId: dto.addressId,
        ordonnanceUrl: dto.ordonnanceUrl,
        healthFormData: dto.healthFormData
          ? (dto.healthFormData as Prisma.InputJsonValue)
          : undefined,
        status: OrderStatus.CREATED,
        totalAmount: Math.round(totalAmount * 100) / 100,
        deliveryFee: Math.round(deliveryFee * 100) / 100,
        platformFee,
        items: {
          create: items.map((item) => ({
            productId: item.productId,
            label: item.label,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            isOrdonnance: item.isOrdonnance ?? false,
          })),
        },
      },
      include: ORDER_INCLUDE,
    });

    this.logger.log(`Order created: ${order.id} by client ${client.id}`);
    return order;
  }

  // ─── List Orders (for client) ──────────────────────────────

  async findByClient(userId: string, query: OrdersQueryDto) {
    const client = await this.prisma.client.findUnique({ where: { userId } });
    if (!client) {
      throw new BadRequestException('Profil client introuvable');
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = { clientId: client.id };
    if (query.status) {
      where['status'] = query.status;
    }

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        include: ORDER_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      data: orders,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  // ─── Get Single Order ──────────────────────────────────────

  async findById(userId: string, orderId: string) {
    const client = await this.prisma.client.findUnique({ where: { userId } });
    if (!client) {
      throw new BadRequestException('Profil client introuvable');
    }

    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        ...ORDER_INCLUDE,
        driver: { select: { id: true, firstName: true, vehicleType: true } },
      },
    });

    if (!order || order.clientId !== client.id) {
      throw new NotFoundException('Commande introuvable');
    }

    return order;
  }

  // ─── Cancel Order ──────────────────────────────────────────

  async cancel(userId: string, orderId: string, reason?: string) {
    const order = await this.findById(userId, orderId);

    if (!CANCELLABLE_STATUSES.includes(order.status)) {
      throw new BadRequestException(
        'Cette commande ne peut plus être annulée',
      );
    }

    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data: {
        status: OrderStatus.CANCELLED,
        cancelReason: reason || 'Annulée par le client',
      },
      include: ORDER_INCLUDE,
    });

    this.logger.log(`Order cancelled: ${orderId}`);
    this.chatGateway.emitOrderStatus(orderId, OrderStatus.CANCELLED);

    // Notify client via push
    const clientUser = await this.prisma.client.findUnique({
      where: { id: order.clientId },
      select: { userId: true },
    });
    if (clientUser) {
      this.notifications.notifyOrderStatusChange(clientUser.userId, orderId, 'CANCELLED');
    }

    return updated;
  }

  // ─── Update Order Status (state machine) ─────────────────

  async updateStatus(
    orderId: string,
    newStatus: OrderStatus,
    extra?: { driverId?: string; refusalReason?: string },
  ) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });
    if (!order) {
      throw new NotFoundException('Commande introuvable');
    }

    const allowed = STATUS_TRANSITIONS[order.status];
    if (!allowed.includes(newStatus)) {
      throw new BadRequestException(
        `Transition impossible : ${order.status} → ${newStatus}`,
      );
    }

    const data: Record<string, unknown> = { status: newStatus };
    if (newStatus === OrderStatus.DELIVERED) {
      data['deliveredAt'] = new Date();
    }
    if (newStatus === OrderStatus.REFUSED && extra?.refusalReason) {
      data['refusalReason'] = extra.refusalReason;
    }
    if (newStatus === OrderStatus.DRIVER_ASSIGNED && extra?.driverId) {
      data['driverId'] = extra.driverId;
    }

    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data,
      include: {
        ...ORDER_INCLUDE,
        driver: { select: { id: true, firstName: true, vehicleType: true } },
      },
    });

    this.logger.log(`Order ${orderId}: ${order.status} → ${newStatus}`);
    this.chatGateway.emitOrderStatus(orderId, newStatus, {
      driverId: updated.driverId,
    });

    // Notify client via push
    const clientUser = await this.prisma.client.findUnique({
      where: { id: order.clientId },
      select: { userId: true },
    });
    if (clientUser) {
      this.notifications.notifyOrderStatusChange(clientUser.userId, orderId, newStatus);
    }

    return updated;
  }

  // ─── Calculate Delivery Fee ────────────────────────────────

  async getDeliveryFee(pharmacyId: string, addressId: string) {
    const pharmacy = await this.prisma.pharmacy.findUnique({
      where: { id: pharmacyId },
    });
    if (!pharmacy) throw new NotFoundException('Pharmacie introuvable');

    const address = await this.prisma.address.findUnique({
      where: { id: addressId },
    });
    if (!address) throw new NotFoundException('Adresse introuvable');

    // If address has invalid coordinates (0,0), geocode from postal code
    let addrLat = address.lat;
    let addrLng = address.lng;
    if (!hasValidCoords(addrLat, addrLng)) {
      const fallback = geocodeFromPostalCode(address.postalCode);
      if (fallback) {
        addrLat = fallback.lat;
        addrLng = fallback.lng;
        // Persist the corrected coordinates for future use
        await this.prisma.address.update({
          where: { id: addressId },
          data: { lat: addrLat, lng: addrLng },
        });
        this.logger.log(`Auto-geocoded address ${addressId} from postal code ${address.postalCode}`);
      } else {
        // Last resort: assume same city as pharmacy (nearby delivery)
        addrLat = pharmacy.lat;
        addrLng = pharmacy.lng;
      }
    }

    const distance = haversineDistance(
      pharmacy.lat, pharmacy.lng,
      addrLat, addrLng,
    );

    // Cap at max delivery distance
    const cappedDistance = Math.min(distance, MAX_DELIVERY_DISTANCE);
    const outOfRange = distance > MAX_DELIVERY_DISTANCE;

    return {
      distance: Math.round(cappedDistance),
      deliveryFee: Math.round(this.calculateDeliveryFee(cappedDistance) * 100) / 100,
      outOfRange,
    };
  }

  // ─── Helpers ───────────────────────────────────────────────

  private calculateDeliveryFee(distanceMeters: number): number {
    if (distanceMeters <= BASE_RADIUS) return BASE_FEE;
    const extraKm = (distanceMeters - BASE_RADIUS) / 1000;
    return BASE_FEE + extraKm * EXTRA_PER_KM;
  }

  // ─── Reorder (clone an existing order) ──────────────────────

  async reorder(userId: string, orderId: string) {
    const original = await this.findById(userId, orderId);

    // Build items from original order
    const items = original.items.map((item) => ({
      productId: item.productId ?? undefined,
      label: item.label,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      isOrdonnance: item.isOrdonnance,
    }));

    return this.create(userId, {
      pharmacyId: original.pharmacy.id,
      addressId: original.address.id,
      ordonnanceUrl: original.ordonnanceUrl ?? undefined,
      items,
    });
  }

  // ─── Review (rate the driver) ──────────────────────────────

  async createReview(
    userId: string,
    orderId: string,
    rating: number,
    comment?: string,
  ) {
    const order = await this.findById(userId, orderId);

    if (order.status !== OrderStatus.DELIVERED) {
      throw new BadRequestException('Seules les commandes livrées peuvent être notées');
    }
    if (!order.driver) {
      throw new BadRequestException('Aucun livreur assigné à cette commande');
    }

    // Check if already reviewed
    const existing = await this.prisma.review.findUnique({
      where: { orderId },
    });
    if (existing) {
      throw new BadRequestException('Cette commande a déjà été notée');
    }

    const client = await this.prisma.client.findUnique({ where: { userId } });
    if (!client) {
      throw new BadRequestException('Profil client introuvable');
    }

    const review = await this.prisma.review.create({
      data: {
        orderId,
        clientId: client.id,
        driverId: order.driver.id,
        rating,
        comment,
      },
    });

    this.logger.log(`Review created for order ${orderId}: ${rating}/5`);
    return review;
  }

  // TODO: Phase 3 — Accept/refuse/set-price/ready (côté pharmacie)
  // TODO: Phase 4 — Assignation livreur, pickup, deliver (côté livreur)
}

// ─── Haversine Distance (meters) ──────────────────────────────

function haversineDistance(
  lat1: number, lng1: number,
  lat2: number, lng2: number,
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ─── Coordinate Validation ────────────────────────────────────

function hasValidCoords(lat: number, lng: number): boolean {
  return lat !== 0 && lng !== 0 && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
}

// ─── Postal Code Geocoding (French départements) ─────────────

function geocodeFromPostalCode(postalCode: string): { lat: number; lng: number } | null {
  if (!postalCode || postalCode.length < 2) return null;
  const prefix = postalCode.substring(0, 2);
  const coords: Record<string, { lat: number; lng: number }> = {
    '75': { lat: 48.8566, lng: 2.3522 },   // Paris
    '92': { lat: 48.8280, lng: 2.2180 },   // Hauts-de-Seine
    '93': { lat: 48.9100, lng: 2.4800 },   // Seine-Saint-Denis
    '94': { lat: 48.7900, lng: 2.4550 },   // Val-de-Marne
    '69': { lat: 45.7640, lng: 4.8357 },   // Rhône (Lyon)
    '13': { lat: 43.2965, lng: 5.3698 },   // Bouches-du-Rhône (Marseille)
    '31': { lat: 43.6047, lng: 1.4442 },   // Haute-Garonne (Toulouse)
    '33': { lat: 44.8378, lng: -0.5792 },  // Gironde (Bordeaux)
    '59': { lat: 50.6292, lng: 3.0573 },   // Nord (Lille)
    '44': { lat: 47.2184, lng: -1.5536 },  // Loire-Atlantique (Nantes)
    '67': { lat: 48.5734, lng: 7.7521 },   // Bas-Rhin (Strasbourg)
    '34': { lat: 43.6108, lng: 3.8767 },   // Hérault (Montpellier)
    '06': { lat: 43.7102, lng: 7.2620 },   // Alpes-Maritimes (Nice)
    '35': { lat: 48.1173, lng: -1.6778 },  // Ille-et-Vilaine (Rennes)
    '76': { lat: 49.4432, lng: 1.0999 },   // Seine-Maritime (Rouen)
    '78': { lat: 48.8014, lng: 2.1301 },   // Yvelines (Versailles)
    '91': { lat: 48.6300, lng: 2.4400 },   // Essonne
    '95': { lat: 49.0350, lng: 2.0700 },   // Val-d'Oise
    '77': { lat: 48.5380, lng: 2.6610 },   // Seine-et-Marne
  };
  return coords[prefix] ?? null;
}
