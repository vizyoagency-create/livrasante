import { Injectable, inject, signal } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { StorageService } from './storage.service';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class WebSocketService {
  private readonly storage = inject(StorageService);
  private socket: Socket | null = null;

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

  on<T>(event: string, callback: (data: T) => void): void {
    this.socket?.on(event, callback);
  }

  off(event: string): void {
    this.socket?.off(event);
  }
}
