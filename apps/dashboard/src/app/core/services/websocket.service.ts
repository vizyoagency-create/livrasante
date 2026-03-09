import { Injectable, inject, signal } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { StorageService } from './storage.service';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class WebSocketService {
  private readonly storage = inject(StorageService);
  private socket: Socket | null = null;
  private currentSupportThreadId: string | null = null;
  private inSupportAdminRoom = false;

  readonly isConnected = signal(false);

  connect(): void {
    if (this.socket?.connected) return;

    const token = this.storage.getAccessToken();
    if (!token) return;

    // Connect with namespace (e.g., http://localhost:3000/ws)
    const url = `${environment.wsUrl}${environment.wsNamespace}`;
    this.socket = io(url, {
      transports: ['websocket'],
      auth: { token },
    });

    this.socket.on('connect', () => {
      this.isConnected.set(true);
    });

    this.socket.on('ws:authenticated', () => {
      // Re-join rooms after reconnection
      if (this.currentSupportThreadId) {
        this.socket?.emit('join-support', { threadId: this.currentSupportThreadId });
      }
      if (this.inSupportAdminRoom) {
        this.socket?.emit('join-support-admin');
      }
    });

    this.socket.on('disconnect', () => {
      this.isConnected.set(false);
    });
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected.set(false);
    }
  }

  joinPharmacy(pharmacyId: string): void {
    this.socket?.emit('join-pharmacy', { pharmacyId });
  }

  leavePharmacy(pharmacyId: string): void {
    this.socket?.emit('leave-pharmacy', { pharmacyId });
  }

  joinOrder(orderId: string): void {
    this.socket?.emit('join-order', { orderId });
  }

  leaveOrder(orderId: string): void {
    this.socket?.emit('leave-order', { orderId });
  }

  // ─── Support rooms ─────────────────────────────────────

  joinSupportThread(threadId: string): void {
    this.currentSupportThreadId = threadId;
    this.socket?.emit('join-support', { threadId });
  }

  leaveSupportThread(threadId: string): void {
    this.currentSupportThreadId = null;
    this.socket?.emit('leave-support', { threadId });
  }

  joinSupportAdmin(): void {
    this.inSupportAdminRoom = true;
    this.socket?.emit('join-support-admin');
  }

  leaveSupportAdmin(): void {
    this.inSupportAdminRoom = false;
    this.socket?.emit('leave-support-admin');
  }

  // ─── Generic listeners ────────────────────────────────

  on<T>(event: string, callback: (data: T) => void): void {
    this.socket?.on(event, callback);
  }

  off(event: string): void {
    this.socket?.off(event);
  }
}
