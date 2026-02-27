import { Injectable, NotFoundException } from '@nestjs/common';
import { Driver } from '@prisma/client';
import { PrismaService } from '../prisma';
import { UpdateDriverDto } from './dto';

@Injectable()
export class DriversService {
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
      (sum, o) => sum + o.deliveryFee,
      0,
    );

    return {
      deliveriesToday,
      earningsToday: Math.round(earningsToday * 100) / 100,
    };
  }
}
