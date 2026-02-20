import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma';

@Injectable()
export class PharmaciesService {
  constructor(private readonly prisma: PrismaService) {}

  // TODO: Phase 2/3 — Liste géolocalisée, détail, profil, switch en ligne/hors ligne, stats
}
