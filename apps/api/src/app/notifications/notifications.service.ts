import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  // TODO: Phase 2 — Envoi notifications push via Firebase Admin SDK
  // TODO: Stockage FCM tokens par utilisateur
  // TODO: Templates de notification par type d'événement

  async sendPushNotification(
    _userId: string,
    _title: string,
    _body: string,
    _data?: Record<string, string>,
  ): Promise<void> {
    this.logger.warn('Push notifications not yet implemented');
    // TODO: Implémenter avec Firebase Admin SDK
  }
}
