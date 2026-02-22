import { Injectable, NotFoundException, ForbiddenException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma';
import { ChatGateway } from './chat.gateway';

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly chatGateway: ChatGateway,
  ) {}

  async getMessages(userId: string, orderId: string) {
    await this.verifyOrderAccess(userId, orderId);

    return this.prisma.message.findMany({
      where: { orderId },
      orderBy: { createdAt: 'asc' },
      include: {
        sender: { select: { id: true, displayName: true, role: true } },
      },
    });
  }

  async sendMessage(userId: string, orderId: string, content: string, imageUrl?: string) {
    await this.verifyOrderAccess(userId, orderId);

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('Utilisateur introuvable');

    const message = await this.prisma.message.create({
      data: {
        orderId,
        senderId: userId,
        content,
        imageUrl,
      },
      include: {
        sender: { select: { id: true, displayName: true, role: true } },
      },
    });

    // Broadcast via WebSocket
    this.chatGateway.emitNewMessage(orderId, {
      id: message.id,
      senderId: message.senderId,
      content: message.content,
      createdAt: message.createdAt,
    });

    this.logger.debug(`Message sent in order ${orderId} by ${userId}`);
    return message;
  }

  async markAsRead(userId: string, orderId: string) {
    await this.verifyOrderAccess(userId, orderId);

    const result = await this.prisma.message.updateMany({
      where: {
        orderId,
        senderId: { not: userId },
        isRead: false,
      },
      data: { isRead: true },
    });

    return { updated: result.count };
  }

  private async verifyOrderAccess(userId: string, orderId: string): Promise<void> {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        client: { select: { userId: true } },
        pharmacy: { select: { userId: true } },
        driver: { select: { userId: true } },
      },
    });

    if (!order) throw new NotFoundException('Commande introuvable');

    const allowedUserIds = [
      order.client.userId,
      order.pharmacy.userId,
      order.driver?.userId,
    ].filter(Boolean);

    if (!allowedUserIds.includes(userId)) {
      throw new ForbiddenException('Accès non autorisé à cette conversation');
    }
  }
}
