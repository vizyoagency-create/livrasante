import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  // TODO: Phase 3 — CRUD produits pharmacie, filtrage catégorie, toggle stock, pagination
}
