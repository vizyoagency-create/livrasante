import {
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma';
import { UpdateClientProfileDto, CreateAddressDto, UpdateAddressDto } from './dto';

@Injectable()
export class ClientsService {
  private readonly logger = new Logger(ClientsService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ─── Client Profile ────────────────────────────────────────

  /**
   * Get client profile by userId. Creates a Client record if not exists.
   */
  async getProfile(userId: string) {
    let client = await this.prisma.client.findUnique({
      where: { userId },
      include: { addresses: true, user: true },
    });

    if (!client) {
      // Auto-create Client record for existing users (backward compat)
      const user = await this.prisma.user.findUnique({ where: { id: userId } });
      if (!user) {
        throw new NotFoundException('Utilisateur introuvable');
      }
      client = await this.prisma.client.create({
        data: {
          userId,
          firstName: user.displayName.split(' ')[0] || '',
          lastName: user.displayName.split(' ').slice(1).join(' ') || '',
        },
        include: { addresses: true, user: true },
      });
      this.logger.log(`Auto-created Client record for user ${userId}`);
    }

    return client;
  }

  /**
   * Update client profile (firstName, lastName, phone, document URLs)
   */
  async updateProfile(userId: string, dto: UpdateClientProfileDto) {
    const client = await this.getProfile(userId);

    // Update Client record
    const updatedClient = await this.prisma.client.update({
      where: { id: client.id },
      data: {
        ...(dto.firstName !== undefined && { firstName: dto.firstName }),
        ...(dto.lastName !== undefined && { lastName: dto.lastName }),
        ...(dto.carteVitaleUrl !== undefined && { carteVitaleUrl: dto.carteVitaleUrl }),
        ...(dto.mutuelleUrl !== undefined && { mutuelleUrl: dto.mutuelleUrl }),
      },
      include: { addresses: true, user: true },
    });

    // Update phone on User record if provided
    if (dto.phone !== undefined) {
      await this.prisma.user.update({
        where: { id: userId },
        data: { phone: dto.phone },
      });
    }

    return updatedClient;
  }

  // ─── Addresses ─────────────────────────────────────────────

  /**
   * List all addresses for a client
   */
  async getAddresses(userId: string) {
    const client = await this.getProfile(userId);
    return this.prisma.address.findMany({
      where: { clientId: client.id },
      orderBy: [{ isDefault: 'desc' }, { label: 'asc' }],
    });
  }

  /**
   * Create a new address
   */
  async createAddress(userId: string, dto: CreateAddressDto) {
    const client = await this.getProfile(userId);

    // If this address should be default, unset others
    if (dto.isDefault) {
      await this.prisma.address.updateMany({
        where: { clientId: client.id, isDefault: true },
        data: { isDefault: false },
      });
    }

    // If it's the first address, make it default
    const addressCount = await this.prisma.address.count({
      where: { clientId: client.id },
    });

    return this.prisma.address.create({
      data: {
        clientId: client.id,
        label: dto.label,
        street: dto.street,
        city: dto.city,
        postalCode: dto.postalCode,
        lat: dto.lat,
        lng: dto.lng,
        isDefault: dto.isDefault ?? addressCount === 0,
      },
    });
  }

  /**
   * Update an existing address
   */
  async updateAddress(userId: string, addressId: string, dto: UpdateAddressDto) {
    const address = await this.findAddressOrFail(userId, addressId);

    // If setting as default, unset others first
    if (dto.isDefault) {
      await this.prisma.address.updateMany({
        where: { clientId: address.clientId, isDefault: true },
        data: { isDefault: false },
      });
    }

    return this.prisma.address.update({
      where: { id: addressId },
      data: dto,
    });
  }

  /**
   * Delete an address
   */
  async deleteAddress(userId: string, addressId: string) {
    const address = await this.findAddressOrFail(userId, addressId);

    await this.prisma.address.delete({ where: { id: addressId } });

    // If deleted address was default, make another one default
    if (address.isDefault) {
      const remaining = await this.prisma.address.findFirst({
        where: { clientId: address.clientId },
      });
      if (remaining) {
        await this.prisma.address.update({
          where: { id: remaining.id },
          data: { isDefault: true },
        });
      }
    }

    return { deleted: true };
  }

  // ─── Helpers ───────────────────────────────────────────────

  /**
   * Find an address and verify it belongs to the user
   */
  private async findAddressOrFail(userId: string, addressId: string) {
    const client = await this.getProfile(userId);
    const address = await this.prisma.address.findUnique({
      where: { id: addressId },
    });

    if (!address || address.clientId !== client.id) {
      throw new NotFoundException('Adresse introuvable');
    }

    return address;
  }

  /**
   * Create a Client record (used during registration)
   */
  async createClientRecord(userId: string, firstName: string, lastName: string) {
    return this.prisma.client.create({
      data: { userId, firstName, lastName },
    });
  }
}
