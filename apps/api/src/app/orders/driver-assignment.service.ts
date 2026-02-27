import { Inject, Injectable, Logger, OnModuleDestroy, forwardRef } from '@nestjs/common';
import { PrismaService } from '../prisma';
import { DriversService } from '../drivers/drivers.service';
import { ChatGateway } from '../chat/chat.gateway';
import { NotificationsService } from '../notifications/notifications.service';
import { OrderStatus } from '@prisma/client';
import { haversineDistance } from '../shared/haversine';

const MISSION_TIMEOUT_MS = 60_000; // 60 seconds to accept
const RETRY_INTERVAL_MS = 120_000; // 2 minutes between retries
const MAX_ASSIGNMENT_DURATION_MS = 900_000; // 15 minutes total
const DEFAULT_RADIUS_METERS = 5000; // 5 km

interface AssignmentState {
  orderId: string;
  pharmacyLat: number;
  pharmacyLng: number;
  candidates: string[]; // driver IDs already tried
  currentDriverId: string | null; // driver.id currently being offered
  currentDriverUserId: string | null; // driver.userId for WS room
  timer: ReturnType<typeof setTimeout> | null;
  retryTimer: ReturnType<typeof setTimeout> | null;
  startedAt: number;
}

@Injectable()
export class DriverAssignmentService implements OnModuleDestroy {
  private readonly logger = new Logger(DriverAssignmentService.name);
  private readonly assignments = new Map<string, AssignmentState>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly driversService: DriversService,
    @Inject(forwardRef(() => ChatGateway))
    private readonly chatGateway: ChatGateway,
    private readonly notifications: NotificationsService,
  ) {}

  onModuleDestroy(): void {
    // Clear all timers on shutdown
    for (const state of this.assignments.values()) {
      if (state.timer) clearTimeout(state.timer);
      if (state.retryTimer) clearTimeout(state.retryTimer);
    }
    this.assignments.clear();
  }

  /**
   * Start the assignment process for an order that just became READY.
   */
  async startAssignment(orderId: string): Promise<void> {
    // Avoid duplicate assignment processes
    if (this.assignments.has(orderId)) {
      this.logger.warn(`Assignment already in progress for order ${orderId}`);
      return;
    }

    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        pharmacy: {
          select: { id: true, name: true, address: true, city: true, lat: true, lng: true },
        },
        address: true,
      },
    });

    if (!order || order.status !== OrderStatus.READY) {
      this.logger.warn(`Order ${orderId} not found or not READY, skipping assignment`);
      return;
    }

    const state: AssignmentState = {
      orderId,
      pharmacyLat: order.pharmacy.lat,
      pharmacyLng: order.pharmacy.lng,
      candidates: [],
      currentDriverId: null,
      currentDriverUserId: null,
      timer: null,
      retryTimer: null,
      startedAt: Date.now(),
    };

    this.assignments.set(orderId, state);
    this.logger.log(
      `Starting driver assignment for order ${orderId} — pharmacy=(${order.pharmacy.lat},${order.pharmacy.lng}) ${order.pharmacy.name}`,
    );

    await this.tryNextDriver(orderId);
  }

  /**
   * Handle a driver accepting the mission (called from REST or WS).
   */
  async handleDriverAccept(orderId: string, driverUserId: string): Promise<void> {
    const state = this.assignments.get(orderId);
    if (!state) return; // Already resolved or unknown

    // Verify this is the driver we offered to
    if (state.currentDriverUserId !== driverUserId) {
      this.logger.warn(
        `Driver ${driverUserId} tried to accept order ${orderId} but it was offered to ${state.currentDriverUserId}`,
      );
      return;
    }

    this.clearTimers(state);
    this.assignments.delete(orderId);

    this.logger.log(`Driver ${driverUserId} accepted order ${orderId}`);
  }

  /**
   * Handle a driver refusing the mission (called from WS).
   */
  async handleDriverRefuse(orderId: string, driverUserId: string): Promise<void> {
    const state = this.assignments.get(orderId);
    if (!state) return;

    if (state.currentDriverUserId !== driverUserId) return;

    this.logger.log(`Driver ${driverUserId} refused order ${orderId}`);
    this.clearTimers(state);

    if (state.currentDriverId) {
      state.candidates.push(state.currentDriverId);
    }
    state.currentDriverId = null;
    state.currentDriverUserId = null;

    await this.tryNextDriver(orderId);
  }

  /**
   * Find the next available driver and offer the mission.
   */
  private async tryNextDriver(orderId: string): Promise<void> {
    const state = this.assignments.get(orderId);
    if (!state) return;

    // Check if the order is still READY (might have been cancelled)
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      select: { status: true },
    });
    if (!order || order.status !== OrderStatus.READY) {
      this.logger.log(`Order ${orderId} is no longer READY, stopping assignment`);
      this.cleanup(orderId);
      return;
    }

    // Check max duration
    if (Date.now() - state.startedAt > MAX_ASSIGNMENT_DURATION_MS) {
      this.logger.log(`Assignment timeout (15min) for order ${orderId}`);
      await this.notifyNoDriverAvailable(orderId);
      this.cleanup(orderId);
      return;
    }

    // Find available drivers near the pharmacy
    const drivers = await this.driversService.findAvailableNearby(
      state.pharmacyLat,
      state.pharmacyLng,
      DEFAULT_RADIUS_METERS,
      state.candidates,
    );

    // Filter out drivers already on a mission
    let candidate = null;
    for (const driver of drivers) {
      const busy = await this.driversService.hasActiveOrder(driver.id);
      if (!busy) {
        candidate = driver;
        break;
      }
      // Mark busy drivers as tried so we don't re-check them this round
      state.candidates.push(driver.id);
    }

    if (candidate) {
      await this.offerToDriver(orderId, candidate);
    } else {
      // No candidates available right now — schedule retry
      this.logger.log(`No drivers available for order ${orderId}, retrying in 2min`);
      this.scheduleRetry(orderId);
    }
  }

  /**
   * Offer the mission to a specific driver.
   */
  private async offerToDriver(
    orderId: string,
    driver: { id: string; userId: string; distance: number },
  ): Promise<void> {
    const state = this.assignments.get(orderId);
    if (!state) return;

    // Load order details for the mission notification
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        pharmacy: {
          select: { name: true, address: true, city: true, lat: true, lng: true },
        },
        address: true,
      },
    });

    if (!order) {
      this.cleanup(orderId);
      return;
    }

    // Calculate total distance (driver→pharmacy + pharmacy→client)
    const totalDistance =
      driver.distance +
      haversineDistance(
        order.pharmacy.lat,
        order.pharmacy.lng,
        order.address.lat,
        order.address.lng,
      );

    // Estimate fee (simplified: delivery fee goes to driver minus platform cut)
    const estimatedFee = Math.round(order.deliveryFee * 0.8 * 100) / 100;

    state.currentDriverId = driver.id;
    state.currentDriverUserId = driver.userId;

    this.logger.log(
      `Offering order ${orderId} to driver ${driver.userId} (${Math.round(driver.distance)}m away)`,
    );

    // Emit WS event to driver
    this.chatGateway.emitNewMission(driver.userId, {
      orderId,
      pharmacyName: order.pharmacy.name,
      pharmacyAddress: `${order.pharmacy.address}, ${order.pharmacy.city}`,
      clientAddress: `${order.address.street}, ${order.address.city}`,
      distance: Math.round(totalDistance),
      estimatedFee,
      deliveryFee: order.deliveryFee,
    });

    // Send push notification
    this.notifications.sendPushNotification(
      driver.userId,
      'Nouvelle mission',
      `${order.pharmacy.name} — ${(totalDistance / 1000).toFixed(1)} km — ${estimatedFee.toFixed(2)} €`,
      { type: 'new-mission', orderId },
    );

    // Start 60s timeout
    state.timer = setTimeout(() => {
      this.onDriverTimeout(orderId);
    }, MISSION_TIMEOUT_MS);
  }

  /**
   * Called when the 60s timer expires without a response.
   */
  private onDriverTimeout(orderId: string): void {
    const state = this.assignments.get(orderId);
    if (!state) return;

    this.logger.log(
      `Driver ${state.currentDriverUserId} timed out for order ${orderId}`,
    );

    // Notify the driver that the mission expired
    if (state.currentDriverUserId) {
      this.chatGateway.emitMissionTimeout(state.currentDriverUserId, orderId);
    }

    // Mark driver as tried
    if (state.currentDriverId) {
      state.candidates.push(state.currentDriverId);
    }
    state.currentDriverId = null;
    state.currentDriverUserId = null;
    state.timer = null;

    // Try next driver (async, fire-and-forget with error logging)
    this.tryNextDriver(orderId).catch((err) => {
      this.logger.error(`Error trying next driver for order ${orderId}:`, err);
    });
  }

  /**
   * Schedule a retry in 2 minutes.
   */
  private scheduleRetry(orderId: string): void {
    const state = this.assignments.get(orderId);
    if (!state) return;

    // Notify client that we're still looking
    this.notifyClientSearching(orderId).catch(() => {
      /* ignore notification errors */
    });

    state.retryTimer = setTimeout(() => {
      state.retryTimer = null;
      // Reset candidates for a fresh search round
      state.candidates = [];
      this.tryNextDriver(orderId).catch((err) => {
        this.logger.error(`Retry assignment failed for order ${orderId}:`, err);
      });
    }, RETRY_INTERVAL_MS);
  }

  /**
   * Notify the client that we're searching for a driver.
   */
  private async notifyClientSearching(orderId: string): Promise<void> {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      select: { clientId: true },
    });
    if (!order) return;

    const clientUser = await this.prisma.client.findUnique({
      where: { id: order.clientId },
      select: { userId: true },
    });
    if (!clientUser) return;

    this.notifications.sendPushNotification(
      clientUser.userId,
      'Recherche de livreur',
      'Nous recherchons un livreur pour votre commande...',
      { type: 'driver-search', orderId },
    );
  }

  /**
   * Notify the client that no driver is available after 15 minutes.
   */
  private async notifyNoDriverAvailable(orderId: string): Promise<void> {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      select: { clientId: true },
    });
    if (!order) return;

    const clientUser = await this.prisma.client.findUnique({
      where: { id: order.clientId },
      select: { userId: true },
    });
    if (!clientUser) return;

    this.notifications.sendPushNotification(
      clientUser.userId,
      'Aucun livreur disponible',
      'Aucun livreur n\'est disponible pour le moment. Votre commande reste en attente.',
      { type: 'no-driver', orderId },
    );
  }

  private clearTimers(state: AssignmentState): void {
    if (state.timer) {
      clearTimeout(state.timer);
      state.timer = null;
    }
    if (state.retryTimer) {
      clearTimeout(state.retryTimer);
      state.retryTimer = null;
    }
  }

  private cleanup(orderId: string): void {
    const state = this.assignments.get(orderId);
    if (state) {
      this.clearTimers(state);
      this.assignments.delete(orderId);
    }
  }
}
