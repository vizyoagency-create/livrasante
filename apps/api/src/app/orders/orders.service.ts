import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma';

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  // TODO: Phase 2 — Création commande, state machine, annulation, historique, re-commande
  // TODO: Phase 3 — Accept/refuse/set-price/ready (côté pharmacie)
  // TODO: Phase 4 — Assignation livreur, pickup, deliver (côté livreur)
}
