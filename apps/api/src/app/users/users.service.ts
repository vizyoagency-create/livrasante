import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma';
import { User, UserRole } from '@prisma/client';
import { VizgoAuthUser } from '../vizyo-auth';

export interface CreateUserWithRoleDto {
  vizgoAuthId: string;
  email: string;
  displayName: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  role: UserRole;
}

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Find a local user by Vizyo Auth ID
   */
  async findByVizgoAuthId(vizgoAuthId: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { vizgoAuthId },
    });
  }

  /**
   * Find a local user by email
   */
  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { email },
    });
  }

  /**
   * Create a local user with a specific role
   * Called during registration
   */
  async createWithRole(dto: CreateUserWithRoleDto): Promise<User> {
    // Upsert: if a seed user exists with the same email (fictional vizgoAuthId),
    // update it with the real vizgoAuthId from Vizyo Auth registration
    const existing = await this.findByEmail(dto.email);
    if (existing) {
      const user = await this.prisma.user.update({
        where: { id: existing.id },
        data: {
          vizgoAuthId: dto.vizgoAuthId,
          displayName: dto.displayName,
          phone: dto.phone ?? existing.phone,
          isVerified: true,
          lastLoginAt: new Date(),
        },
      });
      this.logger.log(
        `Local user updated (linked to Vizyo Auth): ${user.email} (${user.role})`,
      );
      return user;
    }

    const user = await this.prisma.user.create({
      data: {
        vizgoAuthId: dto.vizgoAuthId,
        email: dto.email,
        displayName: dto.displayName,
        phone: dto.phone,
        role: dto.role,
        isVerified: true,
        lastLoginAt: new Date(),
      },
    });

    this.logger.log(`Local user created: ${user.email} (${user.role})`);
    return user;
  }

  /**
   * Find a local user by phone number
   */
  async findByPhone(phone: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { phone },
    });
  }

  /**
   * Create a local user from phone number (OTP auto-inscription).
   * Uses placeholder values for vizgoAuthId and email until Vizyo Auth migration.
   */
  async createFromPhone(phone: string): Promise<User> {
    const user = await this.prisma.user.create({
      data: {
        vizgoAuthId: `phone_${phone}`,
        email: `${phone.replace('+', '')}@phone.livrasante.local`,
        displayName: phone,
        phone,
        role: UserRole.CLIENT,
        isVerified: true,
        lastLoginAt: new Date(),
      },
    });

    this.logger.log(`Local user created from phone: ${phone}`);
    return user;
  }

  /**
   * Update user profile (used after onboarding)
   */
  async updateProfile(
    userId: string,
    data: {
      firstName?: string;
      lastName?: string;
      email?: string;
      displayName?: string;
    },
  ): Promise<User> {
    const updateData: Record<string, unknown> = {};
    if (data.displayName) updateData['displayName'] = data.displayName;
    if (data.email) updateData['email'] = data.email;

    return this.prisma.user.update({
      where: { id: userId },
      data: updateData,
    });
  }

  /**
   * Find a local user by ID
   */
  async findById(userId: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { id: userId },
    });
  }

  /**
   * Sync local user with Vizyo Auth data.
   * Creates the user if it doesn't exist (first login after external registration).
   * Updates displayName and email if changed.
   */
  async syncFromVizgoAuth(vizgoUser: VizgoAuthUser): Promise<User> {
    let localUser = await this.findByVizgoAuthId(vizgoUser.id);

    if (!localUser) {
      // User exists in Vizyo Auth but not locally — create with default role CLIENT
      this.logger.log(
        `Creating local user from Vizyo Auth sync: ${vizgoUser.email}`,
      );
      localUser = await this.prisma.user.create({
        data: {
          vizgoAuthId: vizgoUser.id,
          email: vizgoUser.email,
          displayName: vizgoUser.displayName,
          role: UserRole.CLIENT,
          isVerified: vizgoUser.emailVerified,
          lastLoginAt: new Date(),
        },
      });
    } else {
      // Update last login and sync changed fields
      localUser = await this.prisma.user.update({
        where: { id: localUser.id },
        data: {
          email: vizgoUser.email,
          displayName: vizgoUser.displayName,
          lastLoginAt: new Date(),
        },
      });
    }

    return localUser;
  }
}
