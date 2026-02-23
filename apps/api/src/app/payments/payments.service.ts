import {
  Injectable,
  Logger,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma';
import { ChatGateway } from '../chat/chat.gateway';
import { NotificationsService } from '../notifications/notifications.service';
import Stripe from 'stripe';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);
  private readonly stripe: Stripe;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly chatGateway: ChatGateway,
    private readonly notifications: NotificationsService,
  ) {
    this.stripe = new Stripe(this.config.getOrThrow<string>('STRIPE_SECRET_KEY'));
  }

  // ─── Create PaymentIntent ──────────────────────────────────

  async createPaymentIntent(userId: string, orderId: string) {
    const order = await this.getOrderForPayment(userId, orderId);

    // Check if payment already exists
    const existing = await this.prisma.payment.findUnique({
      where: { orderId },
    });
    if (existing) {
      // Return existing client secret if still pending
      if (existing.status === 'pending') {
        const intent = await this.stripe.paymentIntents.retrieve(
          existing.stripePaymentId,
        );
        return {
          clientSecret: intent.client_secret,
          paymentId: existing.id,
        };
      }
      throw new BadRequestException('Un paiement existe déjà pour cette commande');
    }

    const amount = order.totalAmount + order.deliveryFee + order.platformFee;
    const amountCents = Math.round(amount * 100);

    // Use manual capture for orders with prescription (price may change)
    const hasOrdonnance = !!order.ordonnanceUrl;

    const paymentIntent = await this.stripe.paymentIntents.create({
      amount: amountCents,
      currency: 'eur',
      capture_method: hasOrdonnance ? 'manual' : 'automatic',
      metadata: {
        orderId: order.id,
        userId,
      },
    });

    // Save payment record
    const payment = await this.prisma.payment.create({
      data: {
        orderId: order.id,
        stripePaymentId: paymentIntent.id,
        amount,
        platformFee: order.platformFee,
        driverPayout: order.deliveryFee * 0.8, // 80% to driver
        pharmacyPayout: order.totalAmount - order.platformFee,
        status: 'pending',
      },
    });

    this.logger.log(
      `PaymentIntent created: ${paymentIntent.id} for order ${orderId} (${amountCents} cents)`,
    );

    return {
      clientSecret: paymentIntent.client_secret,
      paymentId: payment.id,
    };
  }

  // ─── Confirm Payment ──────────────────────────────────────

  async confirmPayment(userId: string, orderId: string) {
    await this.getOrderForPayment(userId, orderId);

    const payment = await this.prisma.payment.findUnique({
      where: { orderId },
    });
    if (!payment) {
      throw new NotFoundException('Paiement introuvable');
    }

    const intent = await this.stripe.paymentIntents.retrieve(
      payment.stripePaymentId,
    );

    if (intent.status === 'succeeded' || intent.status === 'requires_capture') {
      await this.prisma.payment.update({
        where: { id: payment.id },
        data: { status: 'confirmed' },
      });

      // Move order to PENDING_PHARMACY
      const updatedOrder = await this.prisma.order.update({
        where: { id: orderId },
        data: { status: 'PENDING_PHARMACY' },
      });

      // Notify pharmacy via WebSocket
      this.chatGateway.emitNewOrderToPharmacy(updatedOrder.pharmacyId, {
        id: updatedOrder.id,
        status: updatedOrder.status,
        totalAmount: updatedOrder.totalAmount,
        ordonnanceUrl: updatedOrder.ordonnanceUrl,
      });

      // Notify pharmacy via push notification
      await this.notifyPharmacyNewOrder(updatedOrder.pharmacyId, updatedOrder.id);

      this.logger.log(`Payment confirmed for order ${orderId}`);
      return { status: 'confirmed' };
    }

    return { status: intent.status };
  }

  // ─── Webhook Handler ──────────────────────────────────────

  async handleWebhook(rawBody: Buffer, signature: string) {
    const webhookSecret = this.config.getOrThrow<string>('STRIPE_WEBHOOK_SECRET');

    let event: Stripe.Event;
    try {
      event = this.stripe.webhooks.constructEvent(
        rawBody,
        signature,
        webhookSecret,
      );
    } catch (err) {
      this.logger.error(`Webhook signature verification failed: ${err}`);
      throw new BadRequestException('Invalid webhook signature');
    }

    switch (event.type) {
      case 'payment_intent.succeeded': {
        const intent = event.data.object as Stripe.PaymentIntent;
        await this.handlePaymentSuccess(intent);
        break;
      }
      case 'payment_intent.payment_failed': {
        const intent = event.data.object as Stripe.PaymentIntent;
        await this.handlePaymentFailure(intent);
        break;
      }
      default:
        this.logger.debug(`Unhandled webhook event: ${event.type}`);
    }

    return { received: true };
  }

  // ─── Refund ───────────────────────────────────────────────

  async refund(orderId: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { orderId },
    });
    if (!payment) {
      throw new NotFoundException('Paiement introuvable');
    }
    if (payment.status === 'refunded') {
      throw new BadRequestException('Ce paiement a déjà été remboursé');
    }

    await this.stripe.refunds.create({
      payment_intent: payment.stripePaymentId,
    });

    await this.prisma.payment.update({
      where: { id: payment.id },
      data: { status: 'refunded' },
    });

    this.logger.log(`Payment refunded for order ${orderId}`);
    return { status: 'refunded' };
  }

  // ─── Capture (for manual capture orders with prescription) ─

  async capture(orderId: string, finalAmountCents?: number) {
    const payment = await this.prisma.payment.findUnique({
      where: { orderId },
    });
    if (!payment) {
      throw new NotFoundException('Paiement introuvable');
    }

    const captureParams: Stripe.PaymentIntentCaptureParams = {};
    if (finalAmountCents) {
      captureParams.amount_to_capture = finalAmountCents;
    }

    await this.stripe.paymentIntents.capture(
      payment.stripePaymentId,
      captureParams,
    );

    const finalAmount = finalAmountCents
      ? finalAmountCents / 100
      : payment.amount;

    await this.prisma.payment.update({
      where: { id: payment.id },
      data: { status: 'captured', amount: finalAmount },
    });

    this.logger.log(`Payment captured for order ${orderId}`);
    return { status: 'captured', amount: finalAmount };
  }

  // ─── Helpers ──────────────────────────────────────────────

  private async getOrderForPayment(userId: string, orderId: string) {
    const client = await this.prisma.client.findUnique({ where: { userId } });
    if (!client) {
      throw new BadRequestException('Profil client introuvable');
    }

    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });
    if (!order || order.clientId !== client.id) {
      throw new NotFoundException('Commande introuvable');
    }

    return order;
  }

  private async handlePaymentSuccess(intent: Stripe.PaymentIntent) {
    const orderId = intent.metadata?.['orderId'];
    if (!orderId) return;

    await this.prisma.payment.updateMany({
      where: { stripePaymentId: intent.id },
      data: { status: 'confirmed' },
    });

    // Advance order to PENDING_PHARMACY if still CREATED
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });
    if (order?.status === 'CREATED') {
      const updatedOrder = await this.prisma.order.update({
        where: { id: orderId },
        data: { status: 'PENDING_PHARMACY' },
      });

      // Notify pharmacy via WebSocket
      this.chatGateway.emitNewOrderToPharmacy(updatedOrder.pharmacyId, {
        id: updatedOrder.id,
        status: updatedOrder.status,
        totalAmount: updatedOrder.totalAmount,
        ordonnanceUrl: updatedOrder.ordonnanceUrl,
      });

      // Notify pharmacy via push notification
      await this.notifyPharmacyNewOrder(updatedOrder.pharmacyId, updatedOrder.id);
    }

    this.logger.log(`Payment succeeded via webhook: ${intent.id}`);
  }

  private async handlePaymentFailure(intent: Stripe.PaymentIntent) {
    const orderId = intent.metadata?.['orderId'];
    if (!orderId) return;

    await this.prisma.payment.updateMany({
      where: { stripePaymentId: intent.id },
      data: { status: 'failed' },
    });

    this.logger.warn(`Payment failed via webhook: ${intent.id}`);
  }

  private async notifyPharmacyNewOrder(pharmacyId: string, orderId: string) {
    try {
      const pharmacy = await this.prisma.pharmacy.findUnique({
        where: { id: pharmacyId },
        select: { userId: true },
      });
      if (pharmacy) {
        this.notifications.notifyOrderStatusChange(
          pharmacy.userId,
          orderId,
          'PENDING_PHARMACY',
        );
      }
    } catch {
      this.logger.warn(`Failed to send push notification to pharmacy ${pharmacyId}`);
    }
  }
}
