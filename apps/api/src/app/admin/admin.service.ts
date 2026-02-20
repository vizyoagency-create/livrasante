import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  // TODO: Phase 5 — Dashboard stats, validation pharmacies/livreurs, gestion commandes, paramètres
}
