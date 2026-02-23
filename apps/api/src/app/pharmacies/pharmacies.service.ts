import {
  Injectable,
  Logger,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma';
import {
  NearbyPharmaciesQueryDto,
  PharmacyProductsQueryDto,
  UpdatePharmacyProfileDto,
  CreateProductDto,
  UpdateProductDto,
} from './dto';

interface PharmacyWithDistance {
  id: string;
  name: string;
  address: string;
  city: string;
  postalCode: string;
  lat: number;
  lng: number;
  phone: string | null;
  isOnline: boolean;
  openingHours: unknown;
  distance: number;
}

@Injectable()
export class PharmaciesService {
  private readonly logger = new Logger(PharmaciesService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ─── Pharmacy Profile (authenticated) ──────────────────────

  async createPharmacyRecord(
    userId: string,
    data: {
      name: string;
      siret: string;
      address: string;
      city: string;
      postalCode: string;
      lat: number;
      lng: number;
      phone?: string;
      licenceUrl?: string;
      openingHours?: Record<string, unknown>;
    },
  ) {
    const pharmacy = await this.prisma.pharmacy.create({
      data: {
        userId,
        name: data.name,
        siret: data.siret,
        address: data.address,
        city: data.city,
        postalCode: data.postalCode,
        lat: data.lat,
        lng: data.lng,
        phone: data.phone,
        licenceUrl: data.licenceUrl,
        openingHours: data.openingHours
          ? (data.openingHours as Prisma.InputJsonValue)
          : undefined,
        isValidated: false,
        isOnline: false,
      },
    });
    this.logger.log(`Pharmacy record created for user ${userId}: ${pharmacy.id}`);
    return pharmacy;
  }

  async getProfile(userId: string) {
    const pharmacy = await this.prisma.pharmacy.findUnique({
      where: { userId },
      include: { user: { select: { email: true, displayName: true } } },
    });

    if (!pharmacy) {
      throw new NotFoundException('Pharmacie introuvable pour cet utilisateur');
    }

    return pharmacy;
  }

  async updateProfile(userId: string, dto: UpdatePharmacyProfileDto) {
    const pharmacy = await this.prisma.pharmacy.findUnique({
      where: { userId },
    });

    if (!pharmacy) {
      throw new NotFoundException('Pharmacie introuvable pour cet utilisateur');
    }

    const data: Record<string, unknown> = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.address !== undefined) data.address = dto.address;
    if (dto.city !== undefined) data.city = dto.city;
    if (dto.postalCode !== undefined) data.postalCode = dto.postalCode;
    if (dto.lat !== undefined) data.lat = dto.lat;
    if (dto.lng !== undefined) data.lng = dto.lng;
    if (dto.phone !== undefined) data.phone = dto.phone;
    if (dto.openingHours !== undefined) data.openingHours = dto.openingHours;
    if (dto.isOnline !== undefined) data.isOnline = dto.isOnline;
    if (dto.licenceUrl !== undefined) data.licenceUrl = dto.licenceUrl;

    return this.prisma.pharmacy.update({
      where: { userId },
      data,
      include: { user: { select: { email: true, displayName: true } } },
    });
  }

  // ─── Nearby Pharmacies ─────────────────────────────────────

  async findNearby(query: NearbyPharmaciesQueryDto): Promise<PharmacyWithDistance[]> {
    const radius = query.radius ?? 5000;

    // Fetch all validated pharmacies
    const where: Record<string, unknown> = { isValidated: true };

    if (query.search) {
      where['name'] = { contains: query.search, mode: 'insensitive' };
    }

    const pharmacies = await this.prisma.pharmacy.findMany({
      where,
      select: {
        id: true,
        name: true,
        address: true,
        city: true,
        postalCode: true,
        lat: true,
        lng: true,
        phone: true,
        isOnline: true,
        openingHours: true,
      },
    });

    // Compute distance via Haversine and filter by radius
    const results: PharmacyWithDistance[] = [];

    for (const p of pharmacies) {
      const distance = haversineDistance(query.lat, query.lng, p.lat, p.lng);
      if (distance <= radius) {
        results.push({ ...p, distance: Math.round(distance) });
      }
    }

    // Sort by distance
    results.sort((a, b) => a.distance - b.distance);

    return results;
  }

  // ─── Pharmacy Detail ───────────────────────────────────────

  async findById(id: string) {
    const pharmacy = await this.prisma.pharmacy.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        address: true,
        city: true,
        postalCode: true,
        lat: true,
        lng: true,
        phone: true,
        isOnline: true,
        isValidated: true,
        openingHours: true,
        createdAt: true,
      },
    });

    if (!pharmacy || !pharmacy.isValidated) {
      throw new NotFoundException('Pharmacie introuvable');
    }

    return pharmacy;
  }

  // ─── Pharmacy Products ─────────────────────────────────────

  async findProducts(pharmacyId: string, query: PharmacyProductsQueryDto) {
    // Verify pharmacy exists
    await this.findById(pharmacyId);

    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {
      pharmacyId,
      inStock: true,
    };

    if (query.category) {
      where['category'] = query.category;
    }

    if (query.search) {
      where['name'] = { contains: query.search, mode: 'insensitive' };
    }

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        select: {
          id: true,
          name: true,
          description: true,
          category: true,
          price: true,
          imageUrl: true,
          inStock: true,
        },
        orderBy: [{ category: 'asc' }, { name: 'asc' }],
        skip,
        take: limit,
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      data: products,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // ─── Product Categories ────────────────────────────────────

  async findCategories(pharmacyId: string): Promise<string[]> {
    await this.findById(pharmacyId);

    const categories = await this.prisma.product.findMany({
      where: { pharmacyId, inStock: true },
      select: { category: true },
      distinct: ['category'],
      orderBy: { category: 'asc' },
    });

    return categories.map((c) => c.category);
  }
  // ─── Pharmacy Products CRUD (authenticated pharmacy) ──────────

  async findMyProducts(pharmacyId: string, query: PharmacyProductsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = { pharmacyId };

    if (query.category) {
      where['category'] = query.category;
    }
    if (query.search) {
      where['name'] = { contains: query.search, mode: 'insensitive' };
    }

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        orderBy: [{ category: 'asc' }, { name: 'asc' }],
        skip,
        take: limit,
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      data: products,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findMyProductById(pharmacyId: string, productId: string) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product || product.pharmacyId !== pharmacyId) {
      throw new NotFoundException('Produit introuvable');
    }

    return product;
  }

  async createProduct(pharmacyId: string, dto: CreateProductDto) {
    const product = await this.prisma.product.create({
      data: {
        pharmacyId,
        name: dto.name,
        description: dto.description,
        category: dto.category,
        price: Math.round(dto.price * 100) / 100,
        imageUrl: dto.imageUrl,
        inStock: dto.inStock ?? true,
      },
    });

    this.logger.log(
      `Product created: ${product.id} (${product.name}) for pharmacy ${pharmacyId}`,
    );
    return product;
  }

  async updateProduct(
    pharmacyId: string,
    productId: string,
    dto: UpdateProductDto,
  ) {
    await this.findMyProductById(pharmacyId, productId);

    const data: Record<string, unknown> = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.description !== undefined) data.description = dto.description;
    if (dto.category !== undefined) data.category = dto.category;
    if (dto.price !== undefined)
      data.price = Math.round(dto.price * 100) / 100;
    if (dto.imageUrl !== undefined) data.imageUrl = dto.imageUrl;
    if (dto.inStock !== undefined) data.inStock = dto.inStock;

    const updated = await this.prisma.product.update({
      where: { id: productId },
      data,
    });

    this.logger.log(`Product updated: ${productId}`);
    return updated;
  }

  async deleteProduct(pharmacyId: string, productId: string) {
    const product = await this.findMyProductById(pharmacyId, productId);

    // Check if product has active orders
    const activeOrders = await this.prisma.orderItem.count({
      where: {
        productId,
        order: {
          status: {
            notIn: ['DELIVERED', 'CANCELLED', 'REFUSED'],
          },
        },
      },
    });

    if (activeOrders > 0) {
      throw new ForbiddenException(
        'Ce produit est lié à des commandes en cours et ne peut pas être supprimé',
      );
    }

    await this.prisma.product.delete({ where: { id: productId } });
    this.logger.log(`Product deleted: ${productId} (${product.name})`);
    return { deleted: true };
  }

  async toggleProductStock(pharmacyId: string, productId: string) {
    const product = await this.findMyProductById(pharmacyId, productId);

    const updated = await this.prisma.product.update({
      where: { id: productId },
      data: { inStock: !product.inStock },
    });

    this.logger.log(
      `Product ${productId} stock toggled: ${updated.inStock}`,
    );
    return updated;
  }

  async findMyCategories(pharmacyId: string): Promise<string[]> {
    const categories = await this.prisma.product.findMany({
      where: { pharmacyId },
      select: { category: true },
      distinct: ['category'],
      orderBy: { category: 'asc' },
    });

    return categories.map((c) => c.category);
  }
}

// ─── Haversine Distance (meters) ──────────────────────────────

function haversineDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371000; // Earth radius in meters
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}
