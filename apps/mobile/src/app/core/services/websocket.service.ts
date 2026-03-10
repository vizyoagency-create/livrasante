import { inject, Injectable, signal, OnDestroy } from '@angular/core';
import { Subject } from 'rxjs';
import { io, Socket } from 'socket.io-client';
import { StorageService } from './storage.service';
import { environment } from '../../../environments/environment';
import { OrderStatus } from '../models/order.models';
import { NewMissionEvent } from '../models/driver.models';
import { SupportMessage } from '../models/support.models';

export interface OrderStatusEvent {
  orderId: string;
  status: OrderStatus;
  timestamp: string;
  driverId?: string;
}

export interface DriverLocationEvent {
  orderId: string;
  lat: number;
  lng: number;
  timestamp: string;
}

export interface NewMessageEvent {
  orderId: string;
  message: {
    id: string;
    senderId: string;
    content: string;
    createdAt: string;
  };
}

@Injectable({ providedIn: 'root' })
export class WebSocketService implements OnDestroy {
  private readonly storage = inject(StorageService);

  private socket: Socket | null = null;
  private joinedOrders = new Set<string>();
  private isDriverRoomJoined = false;
  private joinedSupportThreadId: string | null = null;

  private readonly _isConnected = signal(false);
  readonly isConnected = this._isConnected.asReadonly();

  // Event streams
  readonly orderStatus$ = new Subject<OrderStatusEvent>();
  readonly driverLocation$ = new Subject<DriverLocationEvent>();
  readonly newMessage$ = new Subject<NewMessageEvent>();

  // Driver-specific event streams (Phase 4)
  readonly newMission$ = new Subject<NewMissionEvent>();
  readonly missionTimeout$ = new Subject<{ orderId: string }>();

  // Support event streams
  readonly supportNewMessage$ = new Subject<{ threadId: string; message: SupportMessage }>();
  readonly supportThreadUpdated$ = new Subject<{ threadId: string; status?: string; updatedAt?: string; clientChatEnabled?: boolean }>();

  async connect(): Promise<void> {
    if (this.socket?.connected) return;

    const token = await this.storage.getAccessToken();
    if (!token) return;

    // Derive WS base from API URL (remove /api/v1 or /api suffix)
    const wsUrl = environment.apiUrl.replace(/\/api(\/v\d+)?$/, '');

    this.socket = io(`${wsUrl}/ws`, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
    });

    this.socket.on('connect', () => {
      this._isConnected.set(true);
    });

    // Re-join rooms only after server confirms auth is complete (avoids race condition)
    this.socket.on('ws:authenticated', () => {
      for (const orderId of this.joinedOrders) {
        this.socket?.emit('join-order', { orderId });
      }
      if (this.isDriverRoomJoined) {
        this.socket?.emit('join-driver');
      }
      if (this.joinedSupportThreadId) {
        this.socket?.emit('join-support', { threadId: this.joinedSupportThreadId });
      }
    });

    this.socket.on('disconnect', () => {
      this._isConnected.set(false);
    });

    this.socket.on('order-status', (data: OrderStatusEvent) => {
      this.orderStatus$.next(data);
    });

    this.socket.on('driver-location', (data: DriverLocationEvent) => {
      this.driverLocation$.next(data);
    });

    this.socket.on('new-message', (data: NewMessageEvent) => {
      this.newMessage$.next(data);
    });

    // Driver-specific events (Phase 4)
    this.socket.on('driver:new-mission', (data: NewMissionEvent) => {
      this.newMission$.next(data);
    });

    this.socket.on(
      'driver:mission-timeout',
      (data: { orderId: string }) => {
        this.missionTimeout$.next(data);
      },
    );

    // Support events
    this.socket.on(
      'support:new-message',
      (data: { threadId: string; message: SupportMessage }) => {
        this.supportNewMessage$.next(data);
      },
    );

    this.socket.on(
      'support:thread-updated',
      (data: { threadId: string; status?: string; updatedAt?: string; clientChatEnabled?: boolean }) => {
        this.supportThreadUpdated$.next(data);
      },
    );
  }

  disconnect(): void {
    this.joinedOrders.clear();
    this.isDriverRoomJoined = false;
    this.joinedSupportThreadId = null;
    this.socket?.disconnect();
    this.socket = null;
    this._isConnected.set(false);
  }

  joinOrder(orderId: string): void {
    this.joinedOrders.add(orderId);
    this.socket?.emit('join-order', { orderId });
  }

  leaveOrder(orderId: string): void {
    this.joinedOrders.delete(orderId);
    this.socket?.emit('leave-order', { orderId });
  }

  // ─── Driver-specific methods (Phase 4) ──────────────────────

  joinDriverRoom(): void {
    this.isDriverRoomJoined = true;
    this.socket?.emit('join-driver');
  }

  leaveDriverRoom(): void {
    this.isDriverRoomJoined = false;
    this.socket?.emit('leave-driver');
  }

  emitLocationUpdate(lat: number, lng: number): void {
    this.socket?.emit('driver:location-update', { lat, lng });
  }

  // ─── Support methods ────────────────────────────────────

  joinSupportThread(threadId: string): void {
    this.joinedSupportThreadId = threadId;
    this.socket?.emit('join-support', { threadId });
  }

  leaveSupportThread(threadId: string): void {
    this.joinedSupportThreadId = null;
    this.socket?.emit('leave-support', { threadId });
  }

  emitSupportTyping(threadId: string): void {
    this.socket?.emit('support:typing', { threadId });
  }

  ngOnDestroy(): void {
    this.disconnect();
    this.orderStatus$.complete();
    this.driverLocation$.complete();
    this.newMessage$.complete();
    this.newMission$.complete();
    this.missionTimeout$.complete();
    this.supportNewMessage$.complete();
    this.supportThreadUpdated$.complete();
  }
}
