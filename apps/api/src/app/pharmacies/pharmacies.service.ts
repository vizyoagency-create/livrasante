import {
  Injectable,
  Logger,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma';
import { UploadService } from '../upload/upload.service';
import {
  NearbyPharmaciesQueryDto,
  PharmacyProductsQueryDto,
  UpdatePharmacyProfileDto,
  CreateProductDto,
  UpdateProductDto,
  SearchProductsQueryDto,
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
  coverImageUrl: string | null;
  distance: number;
}

@Injectable()
export class PharmaciesService {
  private readonly logger = new Logger(PharmaciesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly upload: UploadService,
  ) {}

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

    let coverImageSignedUrl: string | null = null;
    if (pharmacy.coverImageUrl) {
      try {
        coverImageSignedUrl = await this.upload.getSignedUrl(
          pharmacy.coverImageUrl,
          'pharmacy-cover',
        );
      } catch {
        this.logger.warn(`Failed to generate cover signed URL: ${pharmacy.coverImageUrl}`);
      }
    }

    return { ...pharmacy, coverImageSignedUrl };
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
    if (dto.coverImageUrl !== undefined) data.coverImageUrl = dto.coverImageUrl;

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
        coverImageUrl: true,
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

    // Generate signed URLs for cover images
    for (const r of results) {
      if (r.coverImageUrl) {
        try {
          r.coverImageUrl = await this.upload.getSignedUrl(r.coverImageUrl, 'pharmacy-cover');
        } catch {
          r.coverImageUrl = null;
        }
      }
    }

    return results;
  }

  // ─── Search Products Nearby ──────────────────────────────

  async searchProductsNearby(query: SearchProductsQueryDto) {
    const radius = query.radius ?? 5000;

    const pharmacies = await this.prisma.pharmacy.findMany({
      where: { isValidated: true },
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
        coverImageUrl: true,
      },
    });

    // Filter by distance
    const nearbyPharmacies: PharmacyWithDistance[] = [];
    for (const p of pharmacies) {
      const distance = haversineDistance(query.lat, query.lng, p.lat, p.lng);
      if (distance <= radius) {
        nearbyPharmacies.push({ ...p, distance: Math.round(distance) });
      }
    }

    // For each nearby pharmacy, find the cheapest matching product
    const results: Array<
      PharmacyWithDistance & {
        matchedProduct: { id: string; name: string; price: number };
      }
    > = [];

    for (const pharmacy of nearbyPharmacies) {
      const products = await this.prisma.product.findMany({
        where: {
          pharmacyId: pharmacy.id,
          inStock: true,
          name: { contains: query.productName, mode: 'insensitive' },
        },
        select: { id: true, name: true, price: true },
        orderBy: { price: 'asc' },
        take: 1,
      });

      if (products.length > 0) {
        results.push({ ...pharmacy, matchedProduct: products[0] });
      }
    }

    // Sort by price (cheapest first)
    results.sort((a, b) => a.matchedProduct.price - b.matchedProduct.price);

    // Generate signed URLs for cover images
    for (const r of results) {
      if (r.coverImageUrl) {
        try {
          r.coverImageUrl = await this.upload.getSignedUrl(r.coverImageUrl, 'pharmacy-cover');
        } catch {
          r.coverImageUrl = null;
        }
      }
    }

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
        coverImageUrl: true,
        createdAt: true,
      },
    });

    if (!pharmacy || !pharmacy.isValidated) {
      throw new NotFoundException('Pharmacie introuvable');
    }

    let coverImageSignedUrl: string | null = null;
    if (pharmacy.coverImageUrl) {
      try {
        coverImageSignedUrl = await this.upload.getSignedUrl(pharmacy.coverImageUrl, 'pharmacy-cover');
      } catch {
        this.logger.warn(`Failed to generate cover signed URL: ${pharmacy.coverImageUrl}`);
      }
    }

    return { ...pharmacy, coverImageUrl: coverImageSignedUrl };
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

  // ─── Pharmacy Statistics ──────────────────────────────────

  async getPharmacyStats(pharmacyId: string, period = 'week') {
    // Calculate date range based on period
    const now = new Date();
    const startDate = new Date();

    switch (period) {
      case 'day':
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'month':
        startDate.setDate(1);
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'week':
      default:
        startDate.setDate(now.getDate() - 6);
        startDate.setHours(0, 0, 0, 0);
        break;
    }

    // Fetch all orders in the period
    const orders = await this.prisma.order.findMany({
      where: {
        pharmacyId,
        createdAt: { gte: startDate },
      },
      select: {
        id: true,
        status: true,
        totalAmount: true,
        deliveryFee: true,
        createdAt: true,
        updatedAt: true,
        items: {
          select: {
            quantity: true,
            unitPrice: true,
            isOrdonnance: true,
            product: { select: { category: true } },
          },
        },
      },
    });

    // KPIs
    const totalOrders = orders.length;
    const terminalStatuses = ['DELIVERED', 'CANCELLED', 'REFUSED'];
    const treatedOrders = orders.filter((o) =>
      terminalStatuses.includes(o.status),
    );
    const deliveredOrders = orders.filter((o) => o.status === 'DELIVERED');
    const refusedOrders = orders.filter((o) => o.status === 'REFUSED');
    const cancelledOrders = orders.filter((o) => o.status === 'CANCELLED');

    const revenue = deliveredOrders.reduce(
      (sum, o) => sum + o.totalAmount,
      0,
    );

    const acceptanceRate =
      totalOrders > 0
        ? Math.round(
            ((totalOrders - refusedOrders.length) / totalOrders) * 100,
          )
        : 0;

    // Average processing time (createdAt → updatedAt for READY or later statuses)
    const processedOrders = orders.filter((o) =>
      ['READY', 'DRIVER_ASSIGNED', 'PICKED_UP', 'IN_DELIVERY', 'DELIVERED'].includes(o.status),
    );
    let avgProcessingMinutes = 0;
    if (processedOrders.length > 0) {
      const totalMinutes = processedOrders.reduce((sum, o) => {
        const diff =
          new Date(o.updatedAt).getTime() - new Date(o.createdAt).getTime();
        return sum + diff / 60000;
      }, 0);
      avgProcessingMinutes = Math.round(totalMinutes / processedOrders.length);
    }

    // Average rating from reviews
    const reviews = await this.prisma.review.findMany({
      where: {
        order: { pharmacyId, createdAt: { gte: startDate } },
      },
      select: { rating: true },
    });
    const avgRating =
      reviews.length > 0
        ? Math.round(
            (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length) *
              10,
          ) / 10
        : 0;

    // Orders per day chart data
    const ordersPerDay: Record<string, number> = {};
    const dayCount =
      period === 'day' ? 1 : period === 'month' ? 30 : 7;

    for (let i = 0; i < dayCount; i++) {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      const key = d.toISOString().slice(0, 10);
      ordersPerDay[key] = 0;
    }
    // Also include today
    const todayKey = now.toISOString().slice(0, 10);
    if (!(todayKey in ordersPerDay)) {
      ordersPerDay[todayKey] = 0;
    }

    for (const order of orders) {
      const key = new Date(order.createdAt).toISOString().slice(0, 10);
      if (key in ordersPerDay) {
        ordersPerDay[key]++;
      }
    }

    const chartOrdersPerDay = Object.entries(ordersPerDay)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, count]) => ({ date, count }));

    // Category distribution
    const categoryCount: Record<string, number> = {};
    for (const order of deliveredOrders) {
      for (const item of order.items) {
        const cat = item.product?.category ?? (item.isOrdonnance ? 'Ordonnance' : 'Autre');
        categoryCount[cat] = (categoryCount[cat] ?? 0) + item.quantity;
      }
    }

    const chartCategories = Object.entries(categoryCount)
      .sort((a, b) => b[1] - a[1])
      .map(([category, count]) => ({ category, count }));

    return {
      period,
      startDate: startDate.toISOString(),
      endDate: now.toISOString(),
      kpis: {
        totalOrders,
        deliveredOrders: deliveredOrders.length,
        refusedOrders: refusedOrders.length,
        cancelledOrders: cancelledOrders.length,
        revenue: Math.round(revenue * 100) / 100,
        acceptanceRate,
        avgProcessingMinutes,
        avgRating,
        reviewCount: reviews.length,
      },
      charts: {
        ordersPerDay: chartOrdersPerDay,
        categories: chartCategories,
      },
    };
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
