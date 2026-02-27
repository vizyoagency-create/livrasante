import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import {
  DriverDailyStats,
  DriverProfile,
  MissionDetail,
  UpdateDriverProfile,
} from '../models/driver.models';

@Injectable({ providedIn: 'root' })
export class DriverService {
  private readonly api = inject(ApiService);

  getProfile(): Observable<DriverProfile> {
    return this.api.get<DriverProfile>('/drivers/me');
  }

  updateProfile(data: UpdateDriverProfile): Observable<DriverProfile> {
    return this.api.patch<DriverProfile>('/drivers/me', data);
  }

  updateAvailability(isAvailable: boolean): Observable<DriverProfile> {
    return this.api.patch<DriverProfile>('/drivers/me/availability', {
      isAvailable,
    });
  }

  getDailyStats(): Observable<DriverDailyStats> {
    return this.api.get<DriverDailyStats>('/drivers/me/stats/today');
  }

  // ─── Mission ─────────────────────────────────────────────────

  getMissionDetail(orderId: string): Observable<MissionDetail> {
    return this.api.get<MissionDetail>(`/drivers/me/orders/${orderId}`);
  }

  acceptMission(orderId: string): Observable<MissionDetail> {
    return this.api.patch<MissionDetail>(
      `/drivers/me/orders/${orderId}/accept`,
    );
  }

  pickupOrder(orderId: string): Observable<MissionDetail> {
    return this.api.patch<MissionDetail>(
      `/drivers/me/orders/${orderId}/pickup`,
    );
  }

  startDelivery(orderId: string): Observable<MissionDetail> {
    return this.api.patch<MissionDetail>(
      `/drivers/me/orders/${orderId}/start-delivery`,
    );
  }

  deliverOrder(
    orderId: string,
    confirmationPhotoUrl?: string,
  ): Observable<MissionDetail> {
    return this.api.patch<MissionDetail>(
      `/drivers/me/orders/${orderId}/deliver`,
      { confirmationPhotoUrl },
    );
  }
}
