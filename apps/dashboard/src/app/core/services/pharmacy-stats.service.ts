import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

export interface StatsKpis {
  totalOrders: number;
  deliveredOrders: number;
  refusedOrders: number;
  cancelledOrders: number;
  revenue: number;
  acceptanceRate: number;
  avgProcessingMinutes: number;
  avgRating: number;
  reviewCount: number;
}

export interface ChartDataPoint {
  date: string;
  count: number;
}

export interface CategoryDataPoint {
  category: string;
  count: number;
}

export interface PharmacyStats {
  period: string;
  startDate: string;
  endDate: string;
  kpis: StatsKpis;
  charts: {
    ordersPerDay: ChartDataPoint[];
    categories: CategoryDataPoint[];
  };
}

@Injectable({ providedIn: 'root' })
export class PharmacyStatsService {
  private readonly api = inject(ApiService);

  getStats(period = 'week'): Observable<PharmacyStats> {
    return this.api.get<PharmacyStats>('/pharmacies/me/stats', { period });
  }
}
