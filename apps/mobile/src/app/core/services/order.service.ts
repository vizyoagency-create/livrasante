import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import {
  OrderSummary,
  OrderDetail,
  PaginatedOrders,
  CreateOrderData,
  DeliveryFeeResult,
  OrderStatus,
} from '../models/order.models';

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly api = inject(ApiService);

  create(data: CreateOrderData): Observable<OrderSummary> {
    return this.api.post<OrderSummary>('/orders', data);
  }

  findMyOrders(options?: {
    status?: OrderStatus;
    page?: number;
    limit?: number;
  }): Observable<PaginatedOrders> {
    const params: Record<string, string | number | boolean> = {};
    if (options?.status) params['status'] = options.status;
    if (options?.page) params['page'] = options.page;
    if (options?.limit) params['limit'] = options.limit;
    return this.api.get<PaginatedOrders>('/orders', params);
  }

  findById(id: string): Observable<OrderDetail> {
    return this.api.get<OrderDetail>(`/orders/${id}`);
  }

  cancel(id: string, reason?: string): Observable<OrderSummary> {
    return this.api.patch<OrderSummary>(`/orders/${id}/cancel`, { reason });
  }

  reorder(id: string): Observable<OrderSummary> {
    return this.api.post<OrderSummary>(`/orders/${id}/reorder`);
  }

  createReview(id: string, rating: number, comment?: string): Observable<{ id: string }> {
    return this.api.post<{ id: string }>(`/orders/${id}/review`, { rating, comment });
  }

  getDeliveryFee(pharmacyId: string, addressId: string): Observable<DeliveryFeeResult> {
    return this.api.get<DeliveryFeeResult>('/orders/delivery-fee', {
      pharmacyId,
      addressId,
    });
  }
}
