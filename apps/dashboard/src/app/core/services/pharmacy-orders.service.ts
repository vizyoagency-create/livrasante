import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import {
  Order,
  OrdersResponse,
  OrderStats,
} from '../models/order.models';

export interface OrdersQueryParams {
  status?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
}

@Injectable({ providedIn: 'root' })
export class PharmacyOrdersService {
  private readonly api = inject(ApiService);

  getStats(): Observable<OrderStats> {
    return this.api.get<OrderStats>('/pharmacies/me/orders/stats');
  }

  getOrders(params?: OrdersQueryParams): Observable<OrdersResponse> {
    const queryParts: string[] = [];
    if (params?.status) queryParts.push(`status=${params.status}`);
    if (params?.dateFrom) queryParts.push(`dateFrom=${params.dateFrom}`);
    if (params?.dateTo) queryParts.push(`dateTo=${params.dateTo}`);
    if (params?.page) queryParts.push(`page=${params.page}`);
    if (params?.limit) queryParts.push(`limit=${params.limit}`);

    const query = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
    return this.api.get<OrdersResponse>(`/pharmacies/me/orders${query}`);
  }

  getOrder(orderId: string): Observable<Order> {
    return this.api.get<Order>(`/pharmacies/me/orders/${orderId}`);
  }

  acceptOrder(orderId: string): Observable<Order> {
    return this.api.patch<Order>(`/pharmacies/me/orders/${orderId}/accept`, {});
  }

  refuseOrder(orderId: string, reason: string): Observable<Order> {
    return this.api.patch<Order>(`/pharmacies/me/orders/${orderId}/refuse`, {
      reason,
    });
  }

  setPrices(
    orderId: string,
    items: Array<{ id: string; unitPrice: number }>,
  ): Observable<Order> {
    return this.api.patch<Order>(`/pharmacies/me/orders/${orderId}/set-price`, {
      items,
    });
  }

  readyOrder(orderId: string): Observable<Order> {
    return this.api.patch<Order>(`/pharmacies/me/orders/${orderId}/ready`, {});
  }
}
