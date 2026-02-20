import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';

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

  afterInit(): void {
    this.logger.log('WebSocket Gateway initialized');
  }

  handleConnection(client: Socket): void {
    this.logger.log(`Client connected: ${client.id}`);
    // TODO: Phase 2 — Authentification JWT sur le handshake
  }

  handleDisconnect(client: Socket): void {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  // TODO: Phase 2 — join-order, leave-order, order-status, driver-location, new-message
  // TODO: Phase 3 — pharmacy:new-order, pharmacy:order-update
  // TODO: Phase 4 — driver:location-update, driver:new-mission, driver:mission-accepted, driver:mission-timeout
}
