import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { OrderStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma';
import { UploadService } from '../upload/upload.service';
import { PaymentsService } from '../payments/payments.service';
import { NotificationsService } from '../notifications/notifications.service';
import { ChatGateway } from '../chat/chat.gateway';
import { VizgoAuthService } from '../vizyo-auth/vizyo-auth.service';
import {
  AdminPharmaciesQueryDto,
  AdminDriversQueryDto,
  AdminClientsQueryDto,
  AdminOrdersQueryDto,
  AdminPaymentsQueryDto,
  UpdateSettingsDto,
} from './dto';

const DEFAULT_SETTINGS: Record<string, unknown> = {
  deliveryFeeBase: 7.99,
  deliveryFeePerKm: 1,
  deliveryBaseRadius: 3,
  nightFee: 9.99,
  nightStartHour: 20,
  nightEndHour: 7,
  parapharmacyCommission: 15,
  platformCommission: 20,
  driverSearchRadius: 5,
  driverTimeout: 60,
  driverMaxRetries: 5,
  serviceZones: [],
  supportPhoneNumber: '+33 1 23 45 67 89',
  supportAiEnabled: true,
  supportMaxAiMessages: 10,
  supportAiSuggestionsEnabled: false,
  supportVoiceAiEnabled: false,
  supportAutoReportEnabled: true,
};

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly upload: UploadService,
    private readonly payments: PaymentsService,
    private readonly notifications: NotificationsService,
    private readonly chatGateway: ChatGateway,
    private readonly vizgoAuth: VizgoAuthService,
  ) {}

  // ─── Audit Log ────────────────────────────────────────

  private async auditLog(
    adminId: string,
    action: string,
    target: string,
    details?: Record<string, unknown>,
  ) {
    await this.prisma.auditLog.create({
      data: {
        adminId,
        action,
        target,
        details: details
          ? (details as Prisma.InputJsonValue)
          : Prisma.DbNull,
      },
    });
  }

  // ─── Dashboard ────────────────────────────────────────

  async getDashboard() {
    const now = new Date();
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);
    const weekStart = new Date(now);
    weekStart.setDate(weekStart.getDate() - 7);
    const monthStart = new Date(now);
    monthStart.setDate(monthStart.getDate() - 30);
    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [
      pharmaciesActive,
      pharmaciesPending,
      pharmaciesBlocked,
      driversActive,
      driversPending,
      driversBlocked,
      clientsTotal,
      clientsToday,
      ordersTodayTotal,
      ordersTodayDelivered,
      ordersTodayCancelled,
      ordersTodayInProgress,
      revenueToday,
      revenueWeek,
      revenueMonth,
      avgDeliveryTime,
      totalAccepted,
      totalPendingPharmacy,
      totalRefused,
      totalDelivered,
      totalOrders,
      avgDriverRating,
      ordersPerDay,
      ordersByStatus,
      topPharmacies,
    ] = await Promise.all([
      // Pharmacies
      this.prisma.pharmacy.count({
        where: { isValidated: true, user: { isActive: true } },
      }),
      this.prisma.pharmacy.count({
        where: { isValidated: false, user: { isActive: true } },
      }),
      this.prisma.pharmacy.count({
        where: { user: { isActive: false } },
      }),
      // Drivers
      this.prisma.driver.count({
        where: { isValidated: true, user: { isActive: true } },
      }),
      this.prisma.driver.count({
        where: { isValidated: false, user: { isActive: true } },
      }),
      this.prisma.driver.count({
        where: { user: { isActive: false } },
      }),
      // Clients
      this.prisma.client.count(),
      this.prisma.client.count({
        where: { createdAt: { gte: todayStart } },
      }),
      // Orders today
      this.prisma.order.count({
        where: { createdAt: { gte: todayStart } },
      }),
      this.prisma.order.count({
        where: { createdAt: { gte: todayStart }, status: OrderStatus.DELIVERED },
      }),
      this.prisma.order.count({
        where: {
          createdAt: { gte: todayStart },
          status: { in: [OrderStatus.CANCELLED, OrderStatus.REFUSED] },
        },
      }),
      this.prisma.order.count({
        where: {
          createdAt: { gte: todayStart },
          status: {
            in: [
              OrderStatus.PENDING_PHARMACY,
              OrderStatus.ACCEPTED,
              OrderStatus.READY,
              OrderStatus.DRIVER_ASSIGNED,
              OrderStatus.PICKED_UP,
              OrderStatus.IN_DELIVERY,
            ],
          },
        },
      }),
      // Revenue
      this.prisma.payment.aggregate({
        _sum: { amount: true, platformFee: true },
        where: { createdAt: { gte: todayStart }, status: { in: ['succeeded', 'confirmed'] } },
      }),
      this.prisma.payment.aggregate({
        _sum: { amount: true, platformFee: true },
        where: { createdAt: { gte: weekStart }, status: { in: ['succeeded', 'confirmed'] } },
      }),
      this.prisma.payment.aggregate({
        _sum: { amount: true, platformFee: true },
        where: { createdAt: { gte: monthStart }, status: { in: ['succeeded', 'confirmed'] } },
      }),
      // Avg delivery time (minutes) for delivered orders
      this.prisma.$queryRaw<[{ avg_minutes: number | null }]>`
        SELECT AVG(EXTRACT(EPOCH FROM ("deliveredAt" - "createdAt")) / 60) as avg_minutes
        FROM "Order"
        WHERE status = 'DELIVERED' AND "deliveredAt" IS NOT NULL
          AND "deliveredAt" > "createdAt"
          AND "createdAt" >= ${monthStart}
      `,
      // Acceptance rate
      this.prisma.order.count({
        where: { createdAt: { gte: monthStart }, status: { not: OrderStatus.CREATED } },
      }),
      this.prisma.order.count({
        where: { createdAt: { gte: monthStart }, status: OrderStatus.PENDING_PHARMACY },
      }),
      this.prisma.order.count({
        where: { createdAt: { gte: monthStart }, status: OrderStatus.REFUSED },
      }),
      // Completion rate
      this.prisma.order.count({
        where: { createdAt: { gte: monthStart }, status: OrderStatus.DELIVERED },
      }),
      this.prisma.order.count({
        where: { createdAt: { gte: monthStart } },
      }),
      // Avg driver rating
      this.prisma.review.aggregate({ _avg: { rating: true } }),
      // Orders per day (last 30 days)
      this.prisma.$queryRaw<Array<{ date: string; count: bigint }>>`
        SELECT DATE("createdAt") as date, COUNT(*) as count
        FROM "Order"
        WHERE "createdAt" >= ${thirtyDaysAgo}
        GROUP BY DATE("createdAt")
        ORDER BY date ASC
      `,
      // Orders by status
      this.prisma.order.groupBy({
        by: ['status'],
        _count: true,
        where: { createdAt: { gte: monthStart } },
      }),
      // Top 5 pharmacies
      this.prisma.order.groupBy({
        by: ['pharmacyId'],
        _count: true,
        where: { createdAt: { gte: monthStart } },
        orderBy: { _count: { pharmacyId: 'desc' } },
        take: 5,
      }),
    ]);

    // Resolve pharmacy names for top 5
    const topPharmacyIds = topPharmacies.map((p) => p.pharmacyId);
    const pharmacyNames = topPharmacyIds.length
      ? await this.prisma.pharmacy.findMany({
          where: { id: { in: topPharmacyIds } },
          select: { id: true, name: true },
        })
      : [];
    const pharmacyNameMap = new Map(pharmacyNames.map((p) => [p.id, p.name]));

    const totalProcessed = totalAccepted - totalPendingPharmacy;
    const acceptanceRate =
      totalProcessed > 0
        ? Math.round(((totalProcessed - totalRefused) / totalProcessed) * 100)
        : 0;
    const completionRate =
      totalOrders > 0 ? Math.round((totalDelivered / totalOrders) * 100) : 0;

    return {
      pharmacies: {
        active: pharmaciesActive,
        pending: pharmaciesPending,
        blocked: pharmaciesBlocked,
        total: pharmaciesActive + pharmaciesPending + pharmaciesBlocked,
      },
      drivers: {
        active: driversActive,
        pending: driversPending,
        blocked: driversBlocked,
        total: driversActive + driversPending + driversBlocked,
      },
      clients: {
        total: clientsTotal,
        newToday: clientsToday,
      },
      orders: {
        today: {
          total: ordersTodayTotal,
          delivered: ordersTodayDelivered,
          cancelled: ordersTodayCancelled,
          inProgress: ordersTodayInProgress,
        },
      },
      revenue: {
        today: revenueToday._sum.amount ?? 0,
        week: revenueWeek._sum.amount ?? 0,
        month: revenueMonth._sum.amount ?? 0,
      },
      kpis: {
        platformCommissions: revenueMonth._sum.platformFee ?? 0,
        avgDeliveryMinutes: Math.round(avgDeliveryTime[0]?.avg_minutes ?? 0),
        pharmacyAcceptanceRate: acceptanceRate,
        deliveryCompletionRate: completionRate,
        avgDriverRating: Math.round((avgDriverRating._avg.rating ?? 0) * 10) / 10,
      },
      charts: {
        ordersPerDay: ordersPerDay.map((r) => ({
          date: String(r.date).slice(0, 10),
          count: Number(r.count),
        })),
        ordersByStatus: ordersByStatus.map((r) => ({
          status: r.status,
          count: r._count,
        })),
        topPharmacies: topPharmacies.map((r) => ({
          id: r.pharmacyId,
          name: pharmacyNameMap.get(r.pharmacyId) ?? 'Inconnue',
          count: r._count,
        })),
      },
    };
  }

  // ─── Pharmacies ───────────────────────────────────────

  async getPharmacies(query: AdminPharmaciesQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.PharmacyWhereInput = {};
    if (query.status === 'validated') {
      where.isValidated = true;
      where.user = { isActive: true };
    } else if (query.status === 'pending') {
      where.isValidated = false;
      where.user = { isActive: true };
    } else if (query.status === 'blocked') {
      where.user = { isActive: false };
    }
    if (query.city) {
      where.city = { contains: query.city, mode: 'insensitive' };
    }
    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { siret: { contains: query.search } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.pharmacy.findMany({
        where,
        include: {
          user: { select: { id: true, email: true, isActive: true } },
          _count: { select: { orders: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.pharmacy.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async getPharmacy(id: string) {
    const pharmacy = await this.prisma.pharmacy.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, email: true, isActive: true, createdAt: true } },
        _count: { select: { orders: true, products: true } },
      },
    });
    if (!pharmacy) throw new NotFoundException('Pharmacie introuvable');

    // Generate signed URLs for licence and cover image
    let licenceSignedUrl: string | null = null;
    if (pharmacy.licenceUrl) {
      try {
        licenceSignedUrl = await this.upload.getSignedUrl(
          pharmacy.licenceUrl,
          'document-kyc',
        );
      } catch {
        this.logger.warn(`Failed to generate signed URL for pharmacy licence: ${pharmacy.licenceUrl}`);
      }
    }

    let coverImageSignedUrl: string | null = null;
    if (pharmacy.coverImageUrl) {
      try {
        coverImageSignedUrl = await this.upload.getSignedUrl(
          pharmacy.coverImageUrl,
          'pharmacy-cover',
        );
      } catch {
        this.logger.warn(`Failed to generate signed URL for pharmacy cover: ${pharmacy.coverImageUrl}`);
      }
    }

    // Get recent orders
    const recentOrders = await this.prisma.order.findMany({
      where: { pharmacyId: id },
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: {
        id: true,
        status: true,
        totalAmount: true,
        deliveryFee: true,
        createdAt: true,
        client: { select: { firstName: true, lastName: true } },
      },
    });

    // Get stats
    const [orderCount, revenue, acceptedCount, refusedCount] = await Promise.all([
      this.prisma.order.count({ where: { pharmacyId: id } }),
      this.prisma.payment.aggregate({
        _sum: { pharmacyPayout: true },
        where: { order: { pharmacyId: id }, status: 'succeeded' },
      }),
      this.prisma.order.count({
        where: {
          pharmacyId: id,
          status: { notIn: [OrderStatus.CREATED, OrderStatus.REFUSED, OrderStatus.CANCELLED] },
        },
      }),
      this.prisma.order.count({ where: { pharmacyId: id, status: OrderStatus.REFUSED } }),
    ]);

    const totalProcessed = acceptedCount + refusedCount;
    const acceptanceRate = totalProcessed > 0 ? Math.round((acceptedCount / totalProcessed) * 100) : 0;

    return {
      ...pharmacy,
      licenceSignedUrl,
      coverImageSignedUrl,
      recentOrders,
      stats: {
        totalOrders: orderCount,
        totalRevenue: revenue._sum.pharmacyPayout ?? 0,
        acceptanceRate,
      },
    };
  }

  async updatePharmacyCoverImage(
    pharmacyId: string,
    coverImageUrl: string | null,
    adminId: string,
  ) {
    const pharmacy = await this.prisma.pharmacy.findUnique({
      where: { id: pharmacyId },
    });
    if (!pharmacy) throw new NotFoundException('Pharmacie introuvable');

    const updated = await this.prisma.pharmacy.update({
      where: { id: pharmacyId },
      data: { coverImageUrl },
      select: { id: true, coverImageUrl: true },
    });

    let coverImageSignedUrl: string | null = null;
    if (updated.coverImageUrl) {
      try {
        coverImageSignedUrl = await this.upload.getSignedUrl(
          updated.coverImageUrl,
          'pharmacy-cover',
        );
      } catch {
        this.logger.warn(`Failed to generate signed URL for cover: ${updated.coverImageUrl}`);
      }
    }

    await this.auditLog(adminId, 'pharmacy_cover_update', pharmacyId, {
      coverImageUrl,
    });
    this.logger.log(`Pharmacy ${pharmacyId} cover image updated by admin ${adminId}`);

    return { ...updated, coverImageSignedUrl };
  }

  async validatePharmacy(pharmacyId: string, adminId: string) {
    const pharmacy = await this.prisma.pharmacy.findUnique({
      where: { id: pharmacyId },
      include: { user: true },
    });
    if (!pharmacy) throw new NotFoundException('Pharmacie introuvable');

    const updated = await this.prisma.pharmacy.update({
      where: { id: pharmacyId },
      data: { isValidated: true },
      include: { user: { select: { id: true, email: true, isActive: true } } },
    });

    await this.auditLog(adminId, 'pharmacy_validate', pharmacyId);
    await this.notifications.sendPushNotification(
      pharmacy.userId,
      'Pharmacie validée',
      'Votre pharmacie a été validée. Vous pouvez maintenant recevoir des commandes.',
      { type: 'pharmacy_validated' },
    );

    this.logger.log(`Pharmacy ${pharmacyId} validated by admin ${adminId}`);
    return updated;
  }

  async rejectPharmacy(pharmacyId: string, reason: string, adminId: string) {
    const pharmacy = await this.prisma.pharmacy.findUnique({
      where: { id: pharmacyId },
      include: { user: true },
    });
    if (!pharmacy) throw new NotFoundException('Pharmacie introuvable');

    await this.auditLog(adminId, 'pharmacy_reject', pharmacyId, { reason });
    await this.notifications.sendPushNotification(
      pharmacy.userId,
      'Inscription refusée',
      `Votre inscription a été refusée : ${reason}`,
      { type: 'pharmacy_rejected' },
    );

    this.logger.log(`Pharmacy ${pharmacyId} rejected by admin ${adminId}: ${reason}`);
    return { success: true };
  }

  async blockPharmacy(pharmacyId: string, adminId: string) {
    const pharmacy = await this.prisma.pharmacy.findUnique({
      where: { id: pharmacyId },
      include: { user: true },
    });
    if (!pharmacy) throw new NotFoundException('Pharmacie introuvable');

    await this.prisma.user.update({
      where: { id: pharmacy.userId },
      data: { isActive: false },
    });

    // Block on Vizyo Auth if available
    if (this.vizgoAuth.isUserManagementAvailable()) {
      try {
        await this.vizgoAuth.updateAppUserStatus(pharmacy.user.vizgoAuthId, 'suspended');
      } catch (e) {
        this.logger.warn(`Failed to suspend user on Vizyo Auth: ${e}`);
      }
    }

    await this.auditLog(adminId, 'pharmacy_block', pharmacyId);
    await this.notifications.sendPushNotification(
      pharmacy.userId,
      'Compte bloqué',
      'Votre compte pharmacie a été bloqué par l\'administrateur.',
      { type: 'account_blocked' },
    );

    this.logger.log(`Pharmacy ${pharmacyId} blocked by admin ${adminId}`);
    return { success: true };
  }

  async unblockPharmacy(pharmacyId: string, adminId: string) {
    const pharmacy = await this.prisma.pharmacy.findUnique({
      where: { id: pharmacyId },
      include: { user: true },
    });
    if (!pharmacy) throw new NotFoundException('Pharmacie introuvable');

    await this.prisma.user.update({
      where: { id: pharmacy.userId },
      data: { isActive: true },
    });

    if (this.vizgoAuth.isUserManagementAvailable()) {
      try {
        await this.vizgoAuth.updateAppUserStatus(pharmacy.user.vizgoAuthId, 'active');
      } catch (e) {
        this.logger.warn(`Failed to reactivate user on Vizyo Auth: ${e}`);
      }
    }

    await this.auditLog(adminId, 'pharmacy_unblock', pharmacyId);
    this.logger.log(`Pharmacy ${pharmacyId} unblocked by admin ${adminId}`);
    return { success: true };
  }

  // ─── Drivers ──────────────────────────────────────────

  async getDrivers(query: AdminDriversQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.DriverWhereInput = {};
    if (query.status === 'validated') {
      where.isValidated = true;
      where.user = { isActive: true };
    } else if (query.status === 'pending') {
      where.isValidated = false;
      where.user = { isActive: true };
    } else if (query.status === 'blocked') {
      where.user = { isActive: false };
    }
    if (query.vehicleType) {
      where.vehicleType = query.vehicleType as never;
    }
    if (query.search) {
      where.OR = [
        { firstName: { contains: query.search, mode: 'insensitive' } },
        { lastName: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.driver.findMany({
        where,
        include: {
          user: { select: { id: true, email: true, isActive: true } },
          _count: { select: { orders: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.driver.count({ where }),
    ]);

    // Add average rating for each driver
    const driverIds = data.map((d) => d.id);
    const ratings = driverIds.length
      ? await this.prisma.review.groupBy({
          by: ['driverId'],
          _avg: { rating: true },
          _count: true,
          where: { driverId: { in: driverIds } },
        })
      : [];
    const ratingMap = new Map(
      ratings.map((r) => [r.driverId, { avg: r._avg.rating, count: r._count }]),
    );

    const enriched = data.map((d) => ({
      ...d,
      averageRating: ratingMap.get(d.id)?.avg
        ? Math.round((ratingMap.get(d.id)?.avg ?? 0) * 10) / 10
        : null,
      reviewCount: ratingMap.get(d.id)?.count ?? 0,
    }));

    return {
      data: enriched,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async getDriver(id: string) {
    const driver = await this.prisma.driver.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, email: true, phone: true, isActive: true, createdAt: true } },
        _count: { select: { orders: true } },
      },
    });
    if (!driver) throw new NotFoundException('Livreur introuvable');

    // Generate signed URLs for KYC documents
    const signedUrls: Record<string, string | null> = {
      idDocSignedUrl: null,
      kbisSignedUrl: null,
      vehiclePhotoSignedUrl: null,
    };
    const docEntries: Array<[string, string | null, string]> = [
      ['idDocSignedUrl', driver.idDocUrl, 'driver-id'],
      ['kbisSignedUrl', driver.kbisUrl, 'driver-kbis'],
      ['vehiclePhotoSignedUrl', driver.vehiclePhoto, 'driver-vehicle'],
    ];
    for (const [key, url, category] of docEntries) {
      if (url) {
        try {
          signedUrls[key] = await this.upload.getSignedUrl(url, category as never);
        } catch {
          this.logger.warn(`Failed to generate signed URL for driver doc: ${url}`);
        }
      }
    }

    // Rating
    const rating = await this.prisma.review.aggregate({
      _avg: { rating: true },
      _count: true,
      where: { driverId: id },
    });

    // Recent orders
    const recentOrders = await this.prisma.order.findMany({
      where: { driverId: id },
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: {
        id: true,
        status: true,
        totalAmount: true,
        deliveryFee: true,
        createdAt: true,
        pharmacy: { select: { name: true } },
      },
    });

    // Earnings
    const earnings = await this.prisma.payment.aggregate({
      _sum: { driverPayout: true },
      where: { order: { driverId: id }, status: 'succeeded' },
    });

    // Recent reviews
    const reviews = await this.prisma.review.findMany({
      where: { driverId: id },
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: { client: { select: { firstName: true, lastName: true } } },
    });

    return {
      ...driver,
      ...signedUrls,
      averageRating: rating._avg.rating
        ? Math.round(rating._avg.rating * 10) / 10
        : null,
      reviewCount: rating._count,
      recentOrders,
      totalEarnings: earnings._sum.driverPayout ?? 0,
      reviews,
    };
  }

  async validateDriver(driverId: string, adminId: string) {
    const driver = await this.prisma.driver.findUnique({
      where: { id: driverId },
      include: { user: true },
    });
    if (!driver) throw new NotFoundException('Livreur introuvable');

    const updated = await this.prisma.driver.update({
      where: { id: driverId },
      data: { isValidated: true },
      include: { user: { select: { id: true, email: true, isActive: true } } },
    });

    await this.auditLog(adminId, 'driver_validate', driverId);
    await this.notifications.sendPushNotification(
      driver.userId,
      'Compte validé',
      'Votre compte livreur a été validé. Vous pouvez maintenant recevoir des missions.',
      { type: 'driver_validated' },
    );

    this.logger.log(`Driver ${driverId} validated by admin ${adminId}`);
    return updated;
  }

  async rejectDriver(
    driverId: string,
    reason: string,
    document: string | undefined,
    adminId: string,
  ) {
    const driver = await this.prisma.driver.findUnique({
      where: { id: driverId },
      include: { user: true },
    });
    if (!driver) throw new NotFoundException('Livreur introuvable');

    await this.auditLog(adminId, 'driver_reject', driverId, { reason, document });
    await this.notifications.sendPushNotification(
      driver.userId,
      'Document refusé',
      `Un document a été refusé : ${reason}`,
      { type: 'driver_rejected' },
    );

    this.logger.log(`Driver ${driverId} rejected by admin ${adminId}: ${reason}`);
    return { success: true };
  }

  async blockDriver(driverId: string, adminId: string) {
    const driver = await this.prisma.driver.findUnique({
      where: { id: driverId },
      include: { user: true },
    });
    if (!driver) throw new NotFoundException('Livreur introuvable');

    await this.prisma.user.update({
      where: { id: driver.userId },
      data: { isActive: false },
    });

    if (this.vizgoAuth.isUserManagementAvailable()) {
      try {
        await this.vizgoAuth.updateAppUserStatus(driver.user.vizgoAuthId, 'suspended');
      } catch (e) {
        this.logger.warn(`Failed to suspend driver on Vizyo Auth: ${e}`);
      }
    }

    await this.auditLog(adminId, 'driver_block', driverId);
    await this.notifications.sendPushNotification(
      driver.userId,
      'Compte bloqué',
      'Votre compte livreur a été bloqué par l\'administrateur.',
      { type: 'account_blocked' },
    );

    this.logger.log(`Driver ${driverId} blocked by admin ${adminId}`);
    return { success: true };
  }

  async unblockDriver(driverId: string, adminId: string) {
    const driver = await this.prisma.driver.findUnique({
      where: { id: driverId },
      include: { user: true },
    });
    if (!driver) throw new NotFoundException('Livreur introuvable');

    await this.prisma.user.update({
      where: { id: driver.userId },
      data: { isActive: true },
    });

    if (this.vizgoAuth.isUserManagementAvailable()) {
      try {
        await this.vizgoAuth.updateAppUserStatus(driver.user.vizgoAuthId, 'active');
      } catch (e) {
        this.logger.warn(`Failed to reactivate driver on Vizyo Auth: ${e}`);
      }
    }

    await this.auditLog(adminId, 'driver_unblock', driverId);
    this.logger.log(`Driver ${driverId} unblocked by admin ${adminId}`);
    return { success: true };
  }

  // ─── Clients ──────────────────────────────────────────

  async getClients(query: AdminClientsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.ClientWhereInput = {};
    if (query.search) {
      where.OR = [
        { firstName: { contains: query.search, mode: 'insensitive' } },
        { lastName: { contains: query.search, mode: 'insensitive' } },
        { user: { email: { contains: query.search, mode: 'insensitive' } } },
        { user: { phone: { contains: query.search } } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.client.findMany({
        where,
        include: {
          user: { select: { id: true, email: true, phone: true, isActive: true } },
          _count: { select: { orders: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.client.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async getClient(id: string) {
    const client = await this.prisma.client.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, email: true, phone: true, isActive: true, createdAt: true } },
        addresses: true,
        _count: { select: { orders: true } },
      },
    });
    if (!client) throw new NotFoundException('Client introuvable');

    const recentOrders = await this.prisma.order.findMany({
      where: { clientId: id },
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: {
        id: true,
        status: true,
        totalAmount: true,
        deliveryFee: true,
        createdAt: true,
        pharmacy: { select: { name: true } },
      },
    });

    return { ...client, recentOrders };
  }

  async blockClient(clientId: string, adminId: string) {
    const client = await this.prisma.client.findUnique({
      where: { id: clientId },
      include: { user: true },
    });
    if (!client) throw new NotFoundException('Client introuvable');

    await this.prisma.user.update({
      where: { id: client.userId },
      data: { isActive: false },
    });

    if (this.vizgoAuth.isUserManagementAvailable()) {
      try {
        await this.vizgoAuth.updateAppUserStatus(client.user.vizgoAuthId, 'suspended');
      } catch (e) {
        this.logger.warn(`Failed to suspend client on Vizyo Auth: ${e}`);
      }
    }

    await this.auditLog(adminId, 'client_block', clientId);
    this.logger.log(`Client ${clientId} blocked by admin ${adminId}`);
    return { success: true };
  }

  async unblockClient(clientId: string, adminId: string) {
    const client = await this.prisma.client.findUnique({
      where: { id: clientId },
      include: { user: true },
    });
    if (!client) throw new NotFoundException('Client introuvable');

    await this.prisma.user.update({
      where: { id: client.userId },
      data: { isActive: true },
    });

    if (this.vizgoAuth.isUserManagementAvailable()) {
      try {
        await this.vizgoAuth.updateAppUserStatus(client.user.vizgoAuthId, 'active');
      } catch (e) {
        this.logger.warn(`Failed to reactivate client on Vizyo Auth: ${e}`);
      }
    }

    await this.auditLog(adminId, 'client_unblock', clientId);
    this.logger.log(`Client ${clientId} unblocked by admin ${adminId}`);
    return { success: true };
  }

  // ─── Orders ───────────────────────────────────────────

  async getOrders(query: AdminOrdersQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.OrderWhereInput = {};
    if (query.status) where.status = query.status;
    if (query.pharmacyId) where.pharmacyId = query.pharmacyId;
    if (query.driverId) where.driverId = query.driverId;
    if (query.dateFrom || query.dateTo) {
      where.createdAt = {};
      if (query.dateFrom) where.createdAt.gte = new Date(query.dateFrom);
      if (query.dateTo) where.createdAt.lte = new Date(query.dateTo);
    }

    const [data, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        include: {
          client: { select: { firstName: true, lastName: true } },
          pharmacy: { select: { id: true, name: true } },
          driver: { select: { id: true, firstName: true, lastName: true } },
          payment: { select: { status: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async getOrder(id: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        client: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            carteVitaleUrl: true,
            mutuelleUrl: true,
          },
        },
        pharmacy: { select: { id: true, name: true, address: true, city: true, phone: true } },
        driver: { select: { id: true, firstName: true, lastName: true, vehicleType: true } },
        address: true,
        items: true,
        payment: true,
        review: true,
        messages: {
          orderBy: { createdAt: 'asc' },
          include: { sender: { select: { displayName: true, role: true } } },
        },
      },
    });
    if (!order) throw new NotFoundException('Commande introuvable');

    // Get admin notes for this order
    const notes = await this.prisma.auditLog.findMany({
      where: { action: 'order_note', target: id },
      orderBy: { createdAt: 'desc' },
    });

    // Get status history from audit logs
    const statusHistory = await this.prisma.auditLog.findMany({
      where: {
        target: id,
        action: { startsWith: 'order_' },
      },
      orderBy: { createdAt: 'asc' },
    });

    return { ...order, notes, statusHistory };
  }

  async forceStatus(
    orderId: string,
    status: OrderStatus,
    reason: string,
    adminId: string,
  ) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { client: { select: { userId: true } } },
    });
    if (!order) throw new NotFoundException('Commande introuvable');

    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data: {
        status,
        ...(status === OrderStatus.DELIVERED ? { deliveredAt: new Date() } : {}),
      },
    });

    // Emit WebSocket event
    this.chatGateway.emitOrderStatus(orderId, status, {});

    // Notify client
    await this.notifications.notifyOrderStatusChange(
      order.client.userId,
      orderId,
      status,
    );

    await this.auditLog(adminId, 'order_force_status', orderId, {
      from: order.status,
      to: status,
      reason,
    });

    this.logger.log(
      `Order ${orderId} force-status ${order.status} → ${status} by admin ${adminId}: ${reason}`,
    );
    return updated;
  }

  async reassignDriver(orderId: string, driverId: string, adminId: string) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundException('Commande introuvable');

    const driver = await this.prisma.driver.findUnique({
      where: { id: driverId },
      include: { user: true },
    });
    if (!driver) throw new NotFoundException('Livreur introuvable');

    const previousDriverId = order.driverId;

    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data: { driverId, status: OrderStatus.DRIVER_ASSIGNED },
      include: {
        driver: { select: { id: true, firstName: true, lastName: true, vehicleType: true } },
      },
    });

    // Emit WebSocket event
    this.chatGateway.emitOrderStatus(orderId, OrderStatus.DRIVER_ASSIGNED, {
      driverId,
    });

    // Notify new driver
    await this.notifications.sendPushNotification(
      driver.userId,
      'Nouvelle mission assignée',
      `La commande ${orderId.slice(0, 8)} vous a été assignée par l'administrateur.`,
      { type: 'order_reassigned', orderId },
    );

    await this.auditLog(adminId, 'order_reassign', orderId, {
      previousDriverId,
      newDriverId: driverId,
    });

    this.logger.log(
      `Order ${orderId} reassigned to driver ${driverId} by admin ${adminId}`,
    );
    return updated;
  }

  async refundOrder(orderId: string, adminId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { client: { select: { userId: true } } },
    });
    if (!order) throw new NotFoundException('Commande introuvable');

    const result = await this.payments.refund(orderId);

    // Cancel the order
    await this.prisma.order.update({
      where: { id: orderId },
      data: { status: OrderStatus.CANCELLED, cancelReason: 'Remboursement admin' },
    });

    this.chatGateway.emitOrderStatus(orderId, OrderStatus.CANCELLED, {});

    await this.notifications.sendPushNotification(
      order.client.userId,
      'Commande remboursée',
      'Votre commande a été remboursée. Le montant sera crédité sous 5-10 jours ouvrés.',
      { type: 'order_refunded', orderId },
    );

    await this.auditLog(adminId, 'order_refund', orderId);

    this.logger.log(`Order ${orderId} refunded by admin ${adminId}`);
    return result;
  }

  async addNote(orderId: string, content: string, adminId: string) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundException('Commande introuvable');

    await this.auditLog(adminId, 'order_note', orderId, { content });

    this.logger.log(`Note added to order ${orderId} by admin ${adminId}`);
    return { success: true };
  }

  // ─── Payments ─────────────────────────────────────────

  async getPayments(query: AdminPaymentsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.PaymentWhereInput = {};
    if (query.period) {
      const now = new Date();
      const start = new Date(now);
      if (query.period === 'day') start.setHours(0, 0, 0, 0);
      else if (query.period === 'week') start.setDate(start.getDate() - 7);
      else if (query.period === 'month') start.setDate(start.getDate() - 30);
      where.createdAt = { gte: start };
    }

    const [data, total] = await Promise.all([
      this.prisma.payment.findMany({
        where,
        include: {
          order: {
            select: {
              id: true,
              client: { select: { firstName: true, lastName: true } },
              pharmacy: { select: { name: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.payment.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async getPaymentsSummary(period?: string) {
    const where: Prisma.PaymentWhereInput = { status: { in: ['succeeded', 'confirmed'] } };
    if (period) {
      const now = new Date();
      const start = new Date(now);
      if (period === 'day') start.setHours(0, 0, 0, 0);
      else if (period === 'week') start.setDate(start.getDate() - 7);
      else if (period === 'month') start.setDate(start.getDate() - 30);
      where.createdAt = { gte: start };
    }

    const result = await this.prisma.payment.aggregate({
      _sum: {
        amount: true,
        platformFee: true,
        driverPayout: true,
        pharmacyPayout: true,
      },
      _count: true,
      where,
    });

    return {
      totalAmount: result._sum.amount ?? 0,
      totalPlatformFee: result._sum.platformFee ?? 0,
      totalDriverPayout: result._sum.driverPayout ?? 0,
      totalPharmacyPayout: result._sum.pharmacyPayout ?? 0,
      count: result._count,
    };
  }

  // ─── Settings ─────────────────────────────────────────

  async getSettings() {
    const settings = await this.prisma.setting.findMany();
    const result: Record<string, unknown> = { ...DEFAULT_SETTINGS };
    for (const setting of settings) {
      result[setting.key] = setting.value;
    }
    return result;
  }

  async updateSettings(dto: UpdateSettingsDto, adminId: string) {
    const entries = Object.entries(dto.settings);
    if (entries.length === 0) throw new BadRequestException('Aucun paramètre à mettre à jour');

    for (const [key, value] of entries) {
      await this.prisma.setting.upsert({
        where: { key },
        create: { key, value: value as Prisma.InputJsonValue },
        update: { value: value as Prisma.InputJsonValue },
      });
    }

    await this.auditLog(adminId, 'settings_update', 'settings', {
      keys: entries.map(([k]) => k),
    });

    this.logger.log(`Settings updated by admin ${adminId}: ${entries.map(([k]) => k).join(', ')}`);
    return this.getSettings();
  }
}
