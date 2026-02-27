import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma';
import { GeocodingService } from '../geocoding';
import { OrderStatus, Prisma } from '@prisma/client';
import { CreateOrderDto, OrdersQueryDto } from './dto';
import { ChatGateway } from '../chat/chat.gateway';
import { NotificationsService } from '../notifications/notifications.service';
import { PharmacyOrdersQueryDto } from '../pharmacies/dto';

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
    private readonly geocoding: GeocodingService,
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

    // 4. Re-geocode address if coordinates are invalid (0,0)
    let addrLat = address.lat;
    let addrLng = address.lng;
    if (!hasValidCoords(addrLat, addrLng)) {
      const geocoded = await this.geocoding.geocode(
        address.street, address.postalCode, address.city,
      );
      if (geocoded) {
        addrLat = geocoded.lat;
        addrLng = geocoded.lng;
        await this.prisma.address.update({
          where: { id: address.id },
          data: { lat: addrLat, lng: addrLng },
        });
      }
    }

    // 5. Calculate distance & enforce max delivery range
    const distance = haversineDistance(
      pharmacy.lat, pharmacy.lng,
      addrLat, addrLng,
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

    // If address has invalid coordinates (0,0), re-geocode via API
    let addrLat = address.lat;
    let addrLng = address.lng;
    if (!hasValidCoords(addrLat, addrLng)) {
      const geocoded = await this.geocoding.geocode(
        address.street,
        address.postalCode,
        address.city,
      );
      if (geocoded) {
        addrLat = geocoded.lat;
        addrLng = geocoded.lng;
        // Persist the corrected coordinates for future use
        await this.prisma.address.update({
          where: { id: addressId },
          data: { lat: addrLat, lng: addrLng },
        });
        this.logger.log(`Re-geocoded address ${addressId} → ${addrLat}, ${addrLng}`);
      } else {
        this.logger.warn(`Cannot geocode address ${addressId}, using pharmacy coords as fallback`);
        addrLat = pharmacy.lat;
        addrLng = pharmacy.lng;
      }
    }

    const distance = haversineDistance(
      pharmacy.lat, pharmacy.lng,
      addrLat, addrLng,
    );

    const outOfRange = distance > MAX_DELIVERY_DISTANCE;

    return {
      distance: Math.round(distance),
      deliveryFee: outOfRange
        ? Math.round(this.calculateDeliveryFee(MAX_DELIVERY_DISTANCE) * 100) / 100
        : Math.round(this.calculateDeliveryFee(distance) * 100) / 100,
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

  // ─── Pharmacy: List Orders ──────────────────────────────────

  async findByPharmacy(pharmacyId: string, query: PharmacyOrdersQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.OrderWhereInput = { pharmacyId };

    if (query.status) {
      where.status = query.status;
    }
    if (query.dateFrom || query.dateTo) {
      where.createdAt = {};
      if (query.dateFrom) {
        where.createdAt.gte = new Date(query.dateFrom);
      }
      if (query.dateTo) {
        where.createdAt.lte = new Date(query.dateTo);
      }
    }

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        include: {
          items: true,
          client: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              user: { select: { displayName: true } },
            },
          },
          address: true,
          payment: { select: { status: true } },
        },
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

  // ─── Pharmacy: Get Single Order ───────────────────────────────

  async findByPharmacyAndId(pharmacyId: string, orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: { include: { product: { select: { id: true, name: true, imageUrl: true } } } },
        client: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            carteVitaleUrl: true,
            mutuelleUrl: true,
            user: { select: { displayName: true, phone: true } },
          },
        },
        address: true,
        pharmacy: { select: { id: true, name: true, address: true, city: true, lat: true, lng: true } },
        driver: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            vehicleType: true,
            user: { select: { phone: true } },
          },
        },
        payment: true,
        review: true,
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 5,
          include: { sender: { select: { id: true, displayName: true, role: true } } },
        },
      },
    });

    if (!order || order.pharmacyId !== pharmacyId) {
      throw new NotFoundException('Commande introuvable');
    }

    return order;
  }

  // ─── Pharmacy: Accept Order ───────────────────────────────────

  async acceptOrder(pharmacyId: string, orderId: string) {
    const order = await this.verifyPharmacyOrder(pharmacyId, orderId);

    if (order.status !== OrderStatus.PENDING_PHARMACY) {
      throw new BadRequestException(
        `Impossible d'accepter une commande au statut ${order.status}`,
      );
    }

    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data: { status: OrderStatus.ACCEPTED },
      include: ORDER_INCLUDE,
    });

    this.logger.log(`Order ${orderId} accepted by pharmacy ${pharmacyId}`);
    this.chatGateway.emitOrderStatus(orderId, OrderStatus.ACCEPTED);

    // Notify client
    const clientUser = await this.getClientUser(order.clientId);
    if (clientUser) {
      this.notifications.notifyOrderStatusChange(clientUser.userId, orderId, 'ACCEPTED');
    }

    return updated;
  }

  // ─── Pharmacy: Refuse Order ───────────────────────────────────

  async refuseOrder(pharmacyId: string, orderId: string, reason: string) {
    const order = await this.verifyPharmacyOrder(pharmacyId, orderId);

    if (order.status !== OrderStatus.PENDING_PHARMACY) {
      throw new BadRequestException(
        `Impossible de refuser une commande au statut ${order.status}`,
      );
    }

    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data: {
        status: OrderStatus.REFUSED,
        refusalReason: reason,
      },
      include: ORDER_INCLUDE,
    });

    this.logger.log(`Order ${orderId} refused by pharmacy ${pharmacyId}: ${reason}`);
    this.chatGateway.emitOrderStatus(orderId, OrderStatus.REFUSED);

    // Notify client
    const clientUser = await this.getClientUser(order.clientId);
    if (clientUser) {
      this.notifications.notifyOrderStatusChange(clientUser.userId, orderId, 'REFUSED');
    }

    return updated;
  }

  // ─── Pharmacy: Set Medicine Prices ────────────────────────────

  async setPrices(
    pharmacyId: string,
    orderId: string,
    items: Array<{ id: string; unitPrice: number }>,
  ) {
    const order = await this.verifyPharmacyOrder(pharmacyId, orderId);

    if (order.status !== OrderStatus.ACCEPTED) {
      throw new BadRequestException(
        'Les prix ne peuvent être modifiés que sur une commande acceptée',
      );
    }

    // Validate all item IDs belong to this order
    const orderItemIds = order.items.map((i) => i.id);
    for (const item of items) {
      if (!orderItemIds.includes(item.id)) {
        throw new BadRequestException(
          `Article ${item.id} n'appartient pas à cette commande`,
        );
      }
    }

    // Update each item price
    await Promise.all(
      items.map((item) =>
        this.prisma.orderItem.update({
          where: { id: item.id },
          data: { unitPrice: Math.round(item.unitPrice * 100) / 100 },
        }),
      ),
    );

    // Recalculate totals
    const updatedItems = await this.prisma.orderItem.findMany({
      where: { orderId },
    });
    const totalAmount = updatedItems.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0,
    );
    const platformFee =
      Math.round((totalAmount + order.deliveryFee) * PLATFORM_FEE_RATE * 100) / 100;

    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data: {
        totalAmount: Math.round(totalAmount * 100) / 100,
        platformFee,
      },
      include: {
        ...ORDER_INCLUDE,
        items: true,
      },
    });

    this.logger.log(`Order ${orderId}: prices updated by pharmacy ${pharmacyId}`);
    return updated;
  }

  // ─── Pharmacy: Mark as Ready ──────────────────────────────────

  async readyOrder(pharmacyId: string, orderId: string) {
    const order = await this.verifyPharmacyOrder(pharmacyId, orderId);

    if (order.status !== OrderStatus.ACCEPTED) {
      throw new BadRequestException(
        `Impossible de marquer comme prêt une commande au statut ${order.status}`,
      );
    }

    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data: { status: OrderStatus.READY },
      include: ORDER_INCLUDE,
    });

    this.logger.log(`Order ${orderId} marked as READY by pharmacy ${pharmacyId}`);
    this.chatGateway.emitOrderStatus(orderId, OrderStatus.READY);

    // Notify client
    const clientUser = await this.getClientUser(order.clientId);
    if (clientUser) {
      this.notifications.notifyOrderStatusChange(clientUser.userId, orderId, 'READY');
    }

    return updated;
  }

  // ─── Pharmacy: Order Stats ────────────────────────────────────

  async getPharmacyOrderStats(pharmacyId: string) {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [pending, accepted, ready, deliveredToday, totalToday, refusedToday] =
      await Promise.all([
        this.prisma.order.count({
          where: { pharmacyId, status: OrderStatus.PENDING_PHARMACY },
        }),
        this.prisma.order.count({
          where: { pharmacyId, status: OrderStatus.ACCEPTED },
        }),
        this.prisma.order.count({
          where: { pharmacyId, status: OrderStatus.READY },
        }),
        this.prisma.order.count({
          where: {
            pharmacyId,
            status: OrderStatus.DELIVERED,
            deliveredAt: { gte: todayStart },
          },
        }),
        this.prisma.order.count({
          where: { pharmacyId, createdAt: { gte: todayStart } },
        }),
        this.prisma.order.count({
          where: {
            pharmacyId,
            status: OrderStatus.REFUSED,
            updatedAt: { gte: todayStart },
          },
        }),
      ]);

    return {
      pending,
      accepted,
      ready,
      deliveredToday,
      totalToday,
      refusedToday,
    };
  }

  // ─── Pharmacy Helpers ─────────────────────────────────────────

  private async verifyPharmacyOrder(pharmacyId: string, orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) {
      throw new NotFoundException('Commande introuvable');
    }
    if (order.pharmacyId !== pharmacyId) {
      throw new ForbiddenException('Cette commande ne vous appartient pas');
    }

    return order;
  }

  private async getClientUser(clientId: string) {
    return this.prisma.client.findUnique({
      where: { id: clientId },
      select: { userId: true },
    });
  }

  // ─── Driver: Mission Detail ──────────────────────────────────

  async findByDriver(driverId: string, orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: true,
        pharmacy: {
          select: {
            id: true,
            name: true,
            address: true,
            city: true,
            postalCode: true,
            lat: true,
            lng: true,
            phone: true,
          },
        },
        client: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            user: { select: { phone: true, displayName: true } },
          },
        },
        address: true,
        driver: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            vehicleType: true,
          },
        },
      },
    });

    if (!order || order.driverId !== driverId) {
      throw new NotFoundException('Mission introuvable');
    }

    return order;
  }

  // ─── Driver: Accept Mission ─────────────────────────────────

  async acceptMission(driverId: string, orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });
    if (!order) {
      throw new NotFoundException('Commande introuvable');
    }

    // Idempotent: already assigned to this driver
    if (
      order.status === OrderStatus.DRIVER_ASSIGNED &&
      order.driverId === driverId
    ) {
      return this.findByDriver(driverId, orderId);
    }

    // Must be READY to accept
    if (order.status !== OrderStatus.READY) {
      throw new BadRequestException(
        `Impossible d'accepter : la commande est au statut ${order.status}`,
      );
    }

    await this.updateStatus(orderId, OrderStatus.DRIVER_ASSIGNED, {
      driverId,
    });
    return this.findByDriver(driverId, orderId);
  }

  // ─── Driver: Pickup Order ──────────────────────────────────

  async pickupOrder(driverId: string, orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });
    if (!order || order.driverId !== driverId) {
      throw new ForbiddenException('Mission non assignée à ce livreur');
    }

    await this.updateStatus(orderId, OrderStatus.PICKED_UP);
    return this.findByDriver(driverId, orderId);
  }

  // ─── Driver: Start Delivery ─────────────────────────────────

  async startDelivery(driverId: string, orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });
    if (!order || order.driverId !== driverId) {
      throw new ForbiddenException('Mission non assignée à ce livreur');
    }

    await this.updateStatus(orderId, OrderStatus.IN_DELIVERY);
    return this.findByDriver(driverId, orderId);
  }

  // ─── Driver: Deliver Order ─────────────────────────────────

  async deliverOrder(
    driverId: string,
    orderId: string,
    confirmationPhotoUrl?: string,
  ) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });
    if (!order || order.driverId !== driverId) {
      throw new ForbiddenException('Mission non assignée à ce livreur');
    }

    await this.updateStatus(orderId, OrderStatus.DELIVERED);

    if (confirmationPhotoUrl) {
      await this.prisma.order.update({
        where: { id: orderId },
        data: { deliveryConfirmationUrl: confirmationPhotoUrl },
      });
    }

    return this.findByDriver(driverId, orderId);
  }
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

