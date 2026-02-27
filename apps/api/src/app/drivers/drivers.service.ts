import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Driver, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma';
import { UpdateDriverDto, DriverOrdersQueryDto } from './dto';
import { haversineDistance } from '../shared/haversine';

/** Driver receives 80% of the delivery fee (platform keeps 20%) */
const DRIVER_COMMISSION_RATE = 0.8;

@Injectable()
export class DriversService {
  private readonly logger = new Logger(DriversService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create a driver record for a newly registered user.
   */
  async createDriverRecord(
    userId: string,
    firstName: string,
    lastName: string,
  ): Promise<Driver> {
    return this.prisma.driver.create({
      data: { userId, firstName, lastName },
    });
  }

  /**
   * Get the driver profile for a given user.
   * @throws NotFoundException if no driver record exists.
   */
  async getProfile(userId: string): Promise<Driver> {
    const driver = await this.prisma.driver.findUnique({
      where: { userId },
    });
    if (!driver) {
      throw new NotFoundException('Profil livreur introuvable');
    }
    return driver;
  }

  /**
   * Update the driver profile (KYC docs, vehicle, IBAN).
   */
  async updateProfile(
    userId: string,
    dto: UpdateDriverDto,
  ): Promise<Driver> {
    // Ensure driver exists
    await this.getProfile(userId);

    return this.prisma.driver.update({
      where: { userId },
      data: {
        ...(dto.idDocUrl !== undefined && { idDocUrl: dto.idDocUrl }),
        ...(dto.kbisUrl !== undefined && { kbisUrl: dto.kbisUrl }),
        ...(dto.ribIban !== undefined && { ribIban: dto.ribIban }),
        ...(dto.vehicleType !== undefined && { vehicleType: dto.vehicleType }),
        ...(dto.vehiclePhoto !== undefined && {
          vehiclePhoto: dto.vehiclePhoto,
        }),
      },
    });
  }

  /**
   * Toggle driver availability. Clears GPS coordinates when going offline.
   */
  async updateAvailability(
    userId: string,
    isAvailable: boolean,
  ): Promise<Driver> {
    await this.getProfile(userId);

    return this.prisma.driver.update({
      where: { userId },
      data: {
        isAvailable,
        ...(!isAvailable && { currentLat: null, currentLng: null }),
      },
    });
  }

  /**
   * Update driver's current GPS position.
   */
  async updateLocation(
    userId: string,
    lat: number,
    lng: number,
  ): Promise<void> {
    await this.prisma.driver.update({
      where: { userId },
      data: { currentLat: lat, currentLng: lng },
    });
  }

  /**
   * Get daily stats: number of deliveries + total earnings for today.
   */
  async getDailyStats(
    userId: string,
  ): Promise<{ deliveriesToday: number; earningsToday: number }> {
    const driver = await this.getProfile(userId);

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const deliveredOrders = await this.prisma.order.findMany({
      where: {
        driverId: driver.id,
        status: 'DELIVERED',
        deliveredAt: { gte: todayStart },
      },
      select: { deliveryFee: true },
    });

    const deliveriesToday = deliveredOrders.length;
    const earningsToday = deliveredOrders.reduce(
      (sum, o) => sum + o.deliveryFee * DRIVER_COMMISSION_RATE,
      0,
    );

    return {
      deliveriesToday,
      earningsToday: Math.round(earningsToday * 100) / 100,
    };
  }

  /**
   * Get paginated order history for a driver.
   */
  async getOrderHistory(userId: string, query: DriverOrdersQueryDto) {
    const driver = await this.getProfile(userId);

    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.OrderWhereInput = { driverId: driver.id };

    if (query.status) {
      where.status = query.status as Prisma.OrderWhereInput['status'];
    }

    if (query.period) {
      const now = new Date();
      const start = new Date();
      if (query.period === 'today') {
        start.setHours(0, 0, 0, 0);
      } else if (query.period === 'week') {
        start.setDate(now.getDate() - 7);
        start.setHours(0, 0, 0, 0);
      } else if (query.period === 'month') {
        start.setDate(now.getDate() - 30);
        start.setHours(0, 0, 0, 0);
      }
      where.createdAt = { gte: start };
    }

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        include: {
          pharmacy: { select: { id: true, name: true, address: true, city: true } },
          address: { select: { street: true, city: true } },
          client: {
            select: {
              firstName: true,
              lastName: true,
              user: { select: { displayName: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.order.count({ where }),
    ]);

    // Compute total earned on this query (driver's share)
    const totalEarned = orders
      .filter((o) => o.status === 'DELIVERED')
      .reduce((sum, o) => sum + o.deliveryFee * DRIVER_COMMISSION_RATE, 0);

    // Add computed driverFee to each order
    const data = orders.map((o) => ({
      ...o,
      driverFee: Math.round(o.deliveryFee * DRIVER_COMMISSION_RATE * 100) / 100,
    }));

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        totalEarned: Math.round(totalEarned * 100) / 100,
      },
    };
  }

  /**
   * Get earnings stats for a driver (day, week, month + daily breakdown).
   */
  async getEarnings(userId: string, period = 'week') {
    const driver = await this.getProfile(userId);

    const now = new Date();
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const weekStart = new Date();
    weekStart.setDate(now.getDate() - 7);
    weekStart.setHours(0, 0, 0, 0);

    const monthStart = new Date();
    monthStart.setDate(now.getDate() - 30);
    monthStart.setHours(0, 0, 0, 0);

    // Fetch all delivered orders for the last 30 days
    const deliveredOrders = await this.prisma.order.findMany({
      where: {
        driverId: driver.id,
        status: 'DELIVERED',
        deliveredAt: { gte: monthStart },
      },
      select: { deliveryFee: true, deliveredAt: true },
      orderBy: { deliveredAt: 'asc' },
    });

    // Compute stats
    const todayOrders = deliveredOrders.filter(
      (o) => o.deliveredAt && o.deliveredAt >= todayStart,
    );
    const weekOrders = deliveredOrders.filter(
      (o) => o.deliveredAt && o.deliveredAt >= weekStart,
    );

    const round = (n: number) => Math.round(n * 100) / 100;
    const sum = (arr: typeof deliveredOrders) =>
      arr.reduce((s, o) => s + o.deliveryFee * DRIVER_COMMISSION_RATE, 0);

    // Daily breakdown for chart
    const daysCount = period === 'month' ? 30 : 7;
    const dailyBreakdown: Array<{ date: string; earnings: number; deliveries: number }> = [];
    for (let i = daysCount - 1; i >= 0; i--) {
      const dayStart = new Date();
      dayStart.setDate(now.getDate() - i);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(dayStart);
      dayEnd.setHours(23, 59, 59, 999);

      const dayOrders = deliveredOrders.filter(
        (o) => o.deliveredAt && o.deliveredAt >= dayStart && o.deliveredAt <= dayEnd,
      );

      dailyBreakdown.push({
        date: dayStart.toISOString().split('T')[0],
        earnings: round(sum(dayOrders)),
        deliveries: dayOrders.length,
      });
    }

    return {
      today: { earnings: round(sum(todayOrders)), deliveries: todayOrders.length },
      week: { earnings: round(sum(weekOrders)), deliveries: weekOrders.length },
      month: { earnings: round(sum(deliveredOrders)), deliveries: deliveredOrders.length },
      dailyBreakdown,
    };
  }

  /**
   * Get the average rating for a driver.
   */
  async getAverageRating(driverId: string): Promise<number | null> {
    const result = await this.prisma.review.aggregate({
      where: { driverId },
      _avg: { rating: true },
    });
    return result._avg.rating ? Math.round(result._avg.rating * 10) / 10 : null;
  }

  /**
   * Get full profile with average rating.
   */
  async getProfileWithRating(userId: string) {
    const driver = await this.getProfile(userId);
    const averageRating = await this.getAverageRating(driver.id);
    const reviewCount = await this.prisma.review.count({
      where: { driverId: driver.id },
    });
    return { ...driver, averageRating, reviewCount };
  }

  /**
   * Find available, validated drivers near a pharmacy, sorted by proximity.
   */
  async findAvailableNearby(
    pharmacyLat: number,
    pharmacyLng: number,
    radiusMeters = 5000,
    excludeDriverIds: string[] = [],
  ): Promise<Array<Driver & { distance: number }>> {
    const where: Prisma.DriverWhereInput = {
      isAvailable: true,
      isValidated: true,
      currentLat: { not: null },
      currentLng: { not: null },
    };
    if (excludeDriverIds.length > 0) {
      where.id = { notIn: excludeDriverIds };
    }

    const drivers = await this.prisma.driver.findMany({ where });

    this.logger.debug(
      `findAvailableNearby: found ${drivers.length} candidates, pharmacy=(${pharmacyLat},${pharmacyLng}), exclude=${excludeDriverIds.length}`,
    );

    const result = drivers
      .map((d) => {
        const dist = haversineDistance(
          d.currentLat as number,
          d.currentLng as number,
          pharmacyLat,
          pharmacyLng,
        );
        this.logger.debug(
          `  Driver ${d.id}: pos=(${d.currentLat},${d.currentLng}), dist=${Math.round(dist)}m, within=${dist <= radiusMeters}`,
        );
        return { ...d, distance: dist };
      })
      .filter((d) => d.distance <= radiusMeters)
      .sort((a, b) => a.distance - b.distance);

    this.logger.debug(`findAvailableNearby: ${result.length} drivers within ${radiusMeters}m`);
    return result;
  }

  /**
   * Check if a driver already has an active order (assigned, picked up, or in delivery).
   */
  async hasActiveOrder(driverId: string): Promise<boolean> {
    const count = await this.prisma.order.count({
      where: {
        driverId,
        status: { in: ['DRIVER_ASSIGNED', 'PICKED_UP', 'IN_DELIVERY'] },
      },
    });
    return count > 0;
  }
}
