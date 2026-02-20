import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma';

@Injectable()
export class DriversService {
  constructor(private readonly prisma: PrismaService) {}

  // TODO: Phase 4 — CRUD profil livreur, toggle disponibilité, position GPS, historique, gains
}
