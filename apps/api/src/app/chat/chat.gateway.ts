import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Inject, Logger, forwardRef } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { VizgoAuthService } from '../vizyo-auth';
import { UsersService } from '../users/users.service';
import { DriversService } from '../drivers/drivers.service';
import { DriverAssignmentService } from '../orders/driver-assignment.service';

interface AuthenticatedSocket extends Socket {
  data: {
    userId?: string;
    role?: string;
  };
}

@WebSocketGateway({
  cors: {
    origin: '*', // TODO: Restreindre aux origines autorisées en production
  },
  namespace: '/ws',
})
export class ChatGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(ChatGateway.name);

  constructor(
    private readonly vizgoAuthService: VizgoAuthService,
    private readonly usersService: UsersService,
    private readonly driversService: DriversService,
    @Inject(forwardRef(() => DriverAssignmentService))
    private readonly driverAssignment: DriverAssignmentService,
  ) {}

  afterInit(): void {
    this.logger.log('WebSocket Gateway initialized');
  }

  async handleConnection(client: AuthenticatedSocket): Promise<void> {
    try {
      const token =
        client.handshake.auth?.['token'] ||
        client.handshake.headers?.['authorization']?.replace('Bearer ', '');

      if (!token) {
        this.logger.warn(`Client ${client.id} disconnected: no token`);
        client.disconnect();
        return;
      }

      // Validate token via Vizyo Auth
      const vizgoUser = await this.vizgoAuthService.getMe(token);
      const localUser = await this.usersService.findByVizgoAuthId(vizgoUser.id);

      if (!localUser) {
        this.logger.warn(`Client ${client.id} disconnected: user not found`);
        client.disconnect();
        return;
      }

      // Attach user data to socket
      client.data.userId = localUser.id;
      client.data.role = localUser.role;

      this.logger.log(
        `Client connected: ${client.id} (user: ${localUser.id}, role: ${localUser.role})`,
      );

      // Notify client that auth is complete — safe to join rooms now
      client.emit('ws:authenticated', { userId: localUser.id, role: localUser.role });
    } catch {
      this.logger.warn(`Client ${client.id} disconnected: auth failed`);
      client.disconnect();
    }
  }

  handleDisconnect(client: AuthenticatedSocket): void {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  // ─── Pharmacy Room Management ─────────────────────────────

  @SubscribeMessage('join-pharmacy')
  handleJoinPharmacy(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { pharmacyId: string },
  ): void {
    const room = `pharmacy:${data.pharmacyId}`;
    client.join(room);
    this.logger.debug(
      `User ${client.data.userId} joined pharmacy room ${room}`,
    );
  }

  @SubscribeMessage('leave-pharmacy')
  handleLeavePharmacy(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { pharmacyId: string },
  ): void {
    const room = `pharmacy:${data.pharmacyId}`;
    client.leave(room);
    this.logger.debug(
      `User ${client.data.userId} left pharmacy room ${room}`,
    );
  }

  // ─── Order Room Management ─────────────────────────────────

  @SubscribeMessage('join-order')
  handleJoinOrder(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { orderId: string },
  ): void {
    const room = `order:${data.orderId}`;
    client.join(room);
    this.logger.debug(
      `User ${client.data.userId} joined room ${room}`,
    );
  }

  @SubscribeMessage('leave-order')
  handleLeaveOrder(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { orderId: string },
  ): void {
    const room = `order:${data.orderId}`;
    client.leave(room);
    this.logger.debug(
      `User ${client.data.userId} left room ${room}`,
    );
  }

  // ─── Emit Methods (called from services) ───────────────────

  emitOrderStatus(
    orderId: string,
    status: string,
    extra?: Record<string, unknown>,
  ): void {
    this.server
      .to(`order:${orderId}`)
      .emit('order-status', { orderId, status, timestamp: new Date(), ...extra });
  }

  emitDriverLocation(
    orderId: string,
    lat: number,
    lng: number,
  ): void {
    this.server
      .to(`order:${orderId}`)
      .emit('driver-location', { orderId, lat, lng, timestamp: new Date() });
  }

  emitNewMessage(
    orderId: string,
    message: { id: string; senderId: string; content: string; createdAt: Date },
  ): void {
    this.server
      .to(`order:${orderId}`)
      .emit('new-message', { orderId, message });
  }

  // ─── Pharmacy Events (Phase 3) ─────────────────────────────

  emitNewOrderToPharmacy(
    pharmacyId: string,
    order: { id: string; status: string; totalAmount: number; ordonnanceUrl?: string | null },
  ): void {
    this.server
      .to(`pharmacy:${pharmacyId}`)
      .emit('pharmacy:new-order', { order, timestamp: new Date() });
  }

  emitOrderUpdateToPharmacy(
    pharmacyId: string,
    orderId: string,
    status: string,
  ): void {
    this.server
      .to(`pharmacy:${pharmacyId}`)
      .emit('pharmacy:order-update', { orderId, status, timestamp: new Date() });
  }

  // ─── Driver Room Management (Phase 4) ──────────────────────

  @SubscribeMessage('join-driver')
  handleJoinDriver(
    @ConnectedSocket() client: AuthenticatedSocket,
  ): void {
    if (client.data.role !== 'DRIVER' || !client.data.userId) return;
    const room = `driver:${client.data.userId}`;
    client.join(room);
    this.logger.debug(
      `Driver ${client.data.userId} joined personal room ${room}`,
    );
  }

  @SubscribeMessage('leave-driver')
  handleLeaveDriver(
    @ConnectedSocket() client: AuthenticatedSocket,
  ): void {
    if (!client.data.userId) return;
    const room = `driver:${client.data.userId}`;
    client.leave(room);
    this.logger.debug(
      `Driver ${client.data.userId} left personal room ${room}`,
    );
  }

  @SubscribeMessage('driver:location-update')
  async handleDriverLocationUpdate(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { lat: number; lng: number },
  ): Promise<void> {
    if (client.data.role !== 'DRIVER' || !client.data.userId) return;

    await this.driversService.updateLocation(
      client.data.userId,
      data.lat,
      data.lng,
    );
  }

  // ─── Driver Mission Response (Phase 4.5) ────────────────────

  @SubscribeMessage('driver:mission-response')
  handleDriverMissionResponse(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { orderId: string; accepted: boolean },
  ): void {
    const userId = client.data.userId;
    if (!userId || client.data.role !== 'DRIVER') return;

    if (data.accepted) {
      this.driverAssignment.handleDriverAccept(data.orderId, userId);
    } else {
      this.driverAssignment.handleDriverRefuse(data.orderId, userId);
    }
  }

  // ─── Driver Emit Methods (called from services / Phase 4.5) ─

  emitNewMission(
    driverUserId: string,
    mission: {
      orderId: string;
      pharmacyName: string;
      pharmacyAddress: string;
      clientAddress: string;
      distance: number;
      estimatedFee: number;
      deliveryFee: number;
    },
  ): void {
    this.server
      .to(`driver:${driverUserId}`)
      .emit('driver:new-mission', { ...mission, timestamp: new Date() });
  }

  emitMissionTimeout(driverUserId: string, orderId: string): void {
    this.server
      .to(`driver:${driverUserId}`)
      .emit('driver:mission-timeout', { orderId, timestamp: new Date() });
  }

  // ─── Support Room Management ──────────────────────────────

  @SubscribeMessage('join-support')
  handleJoinSupport(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { threadId: string },
  ): void {
    const room = `support:${data.threadId}`;
    client.join(room);
    this.logger.debug(
      `User ${client.data.userId} joined support room ${room}`,
    );
  }

  @SubscribeMessage('leave-support')
  handleLeaveSupport(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { threadId: string },
  ): void {
    const room = `support:${data.threadId}`;
    client.leave(room);
    this.logger.debug(
      `User ${client.data.userId} left support room ${room}`,
    );
  }

  @SubscribeMessage('join-support-admin')
  handleJoinSupportAdmin(
    @ConnectedSocket() client: AuthenticatedSocket,
  ): void {
    if (client.data.role !== 'ADMIN') return;
    client.join('support:admin');
    this.logger.debug(
      `Admin ${client.data.userId} joined support:admin room`,
    );
  }

  @SubscribeMessage('leave-support-admin')
  handleLeaveSupportAdmin(
    @ConnectedSocket() client: AuthenticatedSocket,
  ): void {
    client.leave('support:admin');
  }

  @SubscribeMessage('support:typing')
  handleSupportTyping(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { threadId: string },
  ): void {
    // Relay typing indicator to everyone in the room except the sender
    client.to(`support:${data.threadId}`).emit('support:typing', {
      threadId: data.threadId,
      userId: client.data.userId,
    });
  }

  // ─── Support Emit Methods ─────────────────────────────────

  emitSupportNewMessage(
    threadId: string,
    message: { id: string; role: string; content: string; createdAt: Date },
  ): void {
    this.server
      .to(`support:${threadId}`)
      .emit('support:new-message', { threadId, message });
  }

  emitSupportThreadUpdated(
    threadId: string,
    update: { status?: string; updatedAt?: Date; clientChatEnabled?: boolean },
  ): void {
    this.server
      .to(`support:${threadId}`)
      .emit('support:thread-updated', { threadId, ...update });
    this.server
      .to('support:admin')
      .emit('support:thread-updated', { threadId, ...update });
  }

  emitSupportNewThread(
    thread: { id: string; category: string; userId: string; createdAt: Date },
  ): void {
    this.server
      .to('support:admin')
      .emit('support:new-thread', { thread });
  }
}
