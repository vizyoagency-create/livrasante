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

// Delivery fee: 7.99€ for < 3km, +1€/km after
const BASE_FEE = 7.99;
const BASE_RADIUS = 3000; // 3km in meters
const EXTRA_PER_KM = 1.0;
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

    // 4. Calculate delivery fee
    const distance = haversineDistance(
      pharmacy.lat, pharmacy.lng,
      address.lat, address.lng,
    );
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

    const distance = haversineDistance(
      pharmacy.lat, pharmacy.lng,
      address.lat, address.lng,
    );

    return {
      distance: Math.round(distance),
      deliveryFee: Math.round(this.calculateDeliveryFee(distance) * 100) / 100,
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
