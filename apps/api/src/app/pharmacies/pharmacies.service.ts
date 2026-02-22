import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma';
import { NearbyPharmaciesQueryDto, PharmacyProductsQueryDto } from './dto';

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
  constructor(private readonly prisma: PrismaService) {}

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
