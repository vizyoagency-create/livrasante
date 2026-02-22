import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class PushNotificationService {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private initialized = false;

  async initialize(): Promise<void> {
    if (this.initialized) return;
    if (!Capacitor.isNativePlatform()) return;

    const permission = await PushNotifications.requestPermissions();
    if (permission.receive !== 'granted') return;

    await PushNotifications.register();

    PushNotifications.addListener('registration', (token) => {
      const platform = Capacitor.getPlatform(); // 'android' | 'ios'
      this.api
        .post('/notifications/token', { token: token.value, platform })
        .subscribe();
    });

    PushNotifications.addListener('pushNotificationReceived', (notification) => {
      console.log('[Push] Received:', notification);
    });

    PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
      const data = action.notification.data;
      if (data?.orderId) {
        if (data.type === 'new_message') {
          this.router.navigate(['/client/chat', data.orderId]);
        } else {
          this.router.navigate(['/client/order', data.orderId]);
        }
      }
    });

    this.initialized = true;
  }
}
