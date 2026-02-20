import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma';

@Injectable()
export class ChatService {
  constructor(private readonly prisma: PrismaService) {}

  // TODO: Phase 2 — CRUD messages, broadcast temps réel par orderId
}
