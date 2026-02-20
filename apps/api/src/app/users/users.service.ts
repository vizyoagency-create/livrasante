import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  // TODO: Phase 2 — CRUD profil utilisateur, gestion des rôles
}
