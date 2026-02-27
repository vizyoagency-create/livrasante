import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import {
  DriverDailyStats,
  DriverEarningsResponse,
  DriverOrderHistoryResponse,
  DriverProfile,
  DriverProfileWithRating,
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

  // ─── History & Earnings ─────────────────────────────────────

  getOrderHistory(
    params: { status?: string; period?: string; page?: number; limit?: number } = {},
  ): Observable<DriverOrderHistoryResponse> {
    const queryParts: string[] = [];
    if (params.status) queryParts.push(`status=${params.status}`);
    if (params.period) queryParts.push(`period=${params.period}`);
    if (params.page) queryParts.push(`page=${params.page}`);
    if (params.limit) queryParts.push(`limit=${params.limit}`);
    const qs = queryParts.length ? `?${queryParts.join('&')}` : '';
    return this.api.get<DriverOrderHistoryResponse>(`/drivers/me/orders${qs}`);
  }

  getEarnings(period = 'week'): Observable<DriverEarningsResponse> {
    return this.api.get<DriverEarningsResponse>(
      `/drivers/me/earnings?period=${period}`,
    );
  }

  getProfileWithRating(): Observable<DriverProfileWithRating> {
    return this.api.get<DriverProfileWithRating>('/drivers/me/profile');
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
