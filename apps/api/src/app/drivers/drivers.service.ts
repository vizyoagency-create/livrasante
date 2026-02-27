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
}
