import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma';
import * as admin from 'firebase-admin';

@Injectable()
export class NotificationsService implements OnModuleInit {
  private readonly logger = new Logger(NotificationsService.name);
  private firebaseApp: admin.app.App | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  onModuleInit(): void {
    const projectId = this.config.get<string>('FIREBASE_PROJECT_ID');
    const privateKey = this.config.get<string>('FIREBASE_PRIVATE_KEY');
    const clientEmail = this.config.get<string>('FIREBASE_CLIENT_EMAIL');

    if (!projectId || !privateKey || !clientEmail) {
      this.logger.warn(
        'Firebase credentials not configured — push notifications disabled',
      );
      return;
    }

    try {
      this.firebaseApp = admin.initializeApp({
        credential: admin.credential.cert({
          projectId,
          privateKey: privateKey.replace(/\\n/g, '\n'),
          clientEmail,
        }),
      });
      this.logger.log('Firebase Admin SDK initialized');
    } catch (error) {
      this.logger.error(`Firebase init failed: ${error}`);
    }
  }

  // ─── FCM Token Management ────────────────────────────

  async registerToken(
    userId: string,
    token: string,
    platform: string,
  ): Promise<{ id: string }> {
    const existing = await this.prisma.deviceToken.findUnique({
      where: { token },
    });

    if (existing) {
      // Update ownership if token already exists
      const updated = await this.prisma.deviceToken.update({
        where: { token },
        data: { userId, platform, updatedAt: new Date() },
      });
      return { id: updated.id };
    }

    const deviceToken = await this.prisma.deviceToken.create({
      data: { userId, token, platform },
    });
    this.logger.debug(`FCM token registered for user ${userId} (${platform})`);
    return { id: deviceToken.id };
  }

  async removeToken(token: string): Promise<void> {
    await this.prisma.deviceToken
      .delete({ where: { token } })
      .catch(() => {
        /* token may not exist */
      });
  }

  // ─── Push Notifications ──────────────────────────────

  async sendPushNotification(
    userId: string,
    title: string,
    body: string,
    data?: Record<string, string>,
  ): Promise<void> {
    if (!this.firebaseApp) {
      this.logger.debug(
        `[DEV] Push → ${userId}: "${title}" — ${body}`,
      );
      return;
    }

    const tokens = await this.prisma.deviceToken.findMany({
      where: { userId },
      select: { token: true },
    });

    if (tokens.length === 0) {
      this.logger.debug(`No FCM tokens for user ${userId}`);
      return;
    }

    const messaging = this.firebaseApp.messaging();
    const message: admin.messaging.MulticastMessage = {
      notification: { title, body },
      data: data ?? {},
      tokens: tokens.map((t) => t.token),
      android: {
        priority: 'high',
        notification: { channelId: 'livrasante_orders' },
      },
      apns: {
        payload: { aps: { sound: 'default', badge: 1 } },
      },
    };

    try {
      const response = await messaging.sendEachForMulticast(message);
      this.logger.log(
        `Push sent to ${userId}: ${response.successCount}/${tokens.length} succeeded`,
      );

      // Remove invalid tokens
      if (response.failureCount > 0) {
        const invalidTokens: string[] = [];
        response.responses.forEach((resp, idx) => {
          if (
            !resp.success &&
            resp.error?.code === 'messaging/registration-token-not-registered'
          ) {
            invalidTokens.push(tokens[idx].token);
          }
        });
        if (invalidTokens.length > 0) {
          await this.prisma.deviceToken.deleteMany({
            where: { token: { in: invalidTokens } },
          });
          this.logger.debug(`Removed ${invalidTokens.length} invalid FCM tokens`);
        }
      }
    } catch (error) {
      this.logger.error(`Push notification failed for ${userId}: ${error}`);
    }
  }

  // ─── Convenience Methods ─────────────────────────────

  async notifyOrderStatusChange(
    userId: string,
    orderId: string,
    status: string,
  ): Promise<void> {
    const templates: Record<string, { title: string; body: string }> = {
      PENDING_PHARMACY: {
        title: 'Commande envoyée',
        body: 'Votre commande a été transmise à la pharmacie.',
      },
      ACCEPTED: {
        title: 'Commande acceptée',
        body: 'La pharmacie prépare votre commande.',
      },
      REFUSED: {
        title: 'Commande refusée',
        body: 'La pharmacie n\'a pas pu traiter votre commande.',
      },
      READY: {
        title: 'Commande prête',
        body: 'Votre commande est prête, un livreur va être assigné.',
      },
      DRIVER_ASSIGNED: {
        title: 'Livreur assigné',
        body: 'Un livreur a pris en charge votre commande.',
      },
      PICKED_UP: {
        title: 'Commande récupérée',
        body: 'Le livreur a récupéré votre commande à la pharmacie.',
      },
      IN_DELIVERY: {
        title: 'Livraison en cours',
        body: 'Votre commande est en route !',
      },
      DELIVERED: {
        title: 'Commande livrée',
        body: 'Votre commande a été livrée. Bon rétablissement !',
      },
      CANCELLED: {
        title: 'Commande annulée',
        body: 'Votre commande a été annulée.',
      },
    };

    const template = templates[status];
    if (!template) return;

    await this.sendPushNotification(userId, template.title, template.body, {
      orderId,
      status,
      type: 'order_status',
    });
  }

  async notifyNewMessage(
    userId: string,
    orderId: string,
    senderName: string,
  ): Promise<void> {
    await this.sendPushNotification(
      userId,
      'Nouveau message',
      `${senderName} vous a envoyé un message.`,
      { orderId, type: 'new_message' },
    );
  }
}
