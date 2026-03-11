import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import {
  AdminDashboard,
  AdminPharmacy,
  AdminDriver,
  AdminClient,
  AdminPayment,
  AdminSettings,
  AdminSupportThread,
  AdminSupportThreadDetail,
  SupportMessage,
  PaymentsSummary,
  PaginatedResponse,
} from '../models/admin.models';
import { Order } from '../models/order.models';

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly api = inject(ApiService);

  // ─── Dashboard ────────────────────────────────────────

  getDashboard(): Observable<AdminDashboard> {
    return this.api.get<AdminDashboard>('/admin/dashboard');
  }

  // ─── Pharmacies ───────────────────────────────────────

  getPharmacies(params?: Record<string, unknown>): Observable<PaginatedResponse<AdminPharmacy>> {
    return this.api.get<PaginatedResponse<AdminPharmacy>>('/admin/pharmacies', params);
  }

  getPharmacy(id: string): Observable<AdminPharmacy> {
    return this.api.get<AdminPharmacy>(`/admin/pharmacies/${id}`);
  }

  validatePharmacy(id: string): Observable<AdminPharmacy> {
    return this.api.patch<AdminPharmacy>(`/admin/pharmacies/${id}/validate`);
  }

  rejectPharmacy(id: string, reason: string): Observable<unknown> {
    return this.api.patch(`/admin/pharmacies/${id}/reject`, { reason });
  }

  updatePharmacyCover(id: string, coverImageUrl: string | null): Observable<unknown> {
    return this.api.patch(`/admin/pharmacies/${id}/cover-image`, { coverImageUrl });
  }

  blockPharmacy(id: string): Observable<unknown> {
    return this.api.patch(`/admin/pharmacies/${id}/block`);
  }

  unblockPharmacy(id: string): Observable<unknown> {
    return this.api.patch(`/admin/pharmacies/${id}/unblock`);
  }

  // ─── Drivers ──────────────────────────────────────────

  getDrivers(params?: Record<string, unknown>): Observable<PaginatedResponse<AdminDriver>> {
    return this.api.get<PaginatedResponse<AdminDriver>>('/admin/drivers', params);
  }

  getDriver(id: string): Observable<AdminDriver> {
    return this.api.get<AdminDriver>(`/admin/drivers/${id}`);
  }

  validateDriver(id: string): Observable<AdminDriver> {
    return this.api.patch<AdminDriver>(`/admin/drivers/${id}/validate`);
  }

  rejectDriver(id: string, reason: string, document?: string): Observable<unknown> {
    return this.api.patch(`/admin/drivers/${id}/reject`, { reason, document });
  }

  blockDriver(id: string): Observable<unknown> {
    return this.api.patch(`/admin/drivers/${id}/block`);
  }

  unblockDriver(id: string): Observable<unknown> {
    return this.api.patch(`/admin/drivers/${id}/unblock`);
  }

  // ─── Clients ──────────────────────────────────────────

  getClients(params?: Record<string, unknown>): Observable<PaginatedResponse<AdminClient>> {
    return this.api.get<PaginatedResponse<AdminClient>>('/admin/clients', params);
  }

  getClient(id: string): Observable<AdminClient> {
    return this.api.get<AdminClient>(`/admin/clients/${id}`);
  }

  blockClient(id: string): Observable<unknown> {
    return this.api.patch(`/admin/clients/${id}/block`);
  }

  unblockClient(id: string): Observable<unknown> {
    return this.api.patch(`/admin/clients/${id}/unblock`);
  }

  // ─── Orders ───────────────────────────────────────────

  getOrders(params?: Record<string, unknown>): Observable<PaginatedResponse<Order>> {
    return this.api.get<PaginatedResponse<Order>>('/admin/orders', params);
  }

  getOrder(id: string): Observable<Order> {
    return this.api.get<Order>(`/admin/orders/${id}`);
  }

  forceStatus(id: string, status: string, reason: string): Observable<Order> {
    return this.api.patch<Order>(`/admin/orders/${id}/force-status`, { status, reason });
  }

  reassignDriver(id: string, driverId: string): Observable<Order> {
    return this.api.patch<Order>(`/admin/orders/${id}/reassign`, { driverId });
  }

  refundOrder(id: string): Observable<{ status: string }> {
    return this.api.post<{ status: string }>(`/admin/orders/${id}/refund`);
  }

  addNote(id: string, content: string): Observable<unknown> {
    return this.api.post(`/admin/orders/${id}/notes`, { content });
  }

  // ─── Payments ─────────────────────────────────────────

  getPayments(params?: Record<string, unknown>): Observable<PaginatedResponse<AdminPayment>> {
    return this.api.get<PaginatedResponse<AdminPayment>>('/admin/payments', params);
  }

  getPaymentsSummary(period?: string): Observable<PaymentsSummary> {
    return this.api.get<PaymentsSummary>('/admin/payments/summary', period ? { period } : undefined);
  }

  // ─── Support ──────────────────────────────────────────

  getSupportThreads(params?: Record<string, unknown>): Observable<PaginatedResponse<AdminSupportThread>> {
    return this.api.get<PaginatedResponse<AdminSupportThread>>('/admin/support/threads', params);
  }

  getSupportThread(id: string): Observable<AdminSupportThreadDetail> {
    return this.api.get<AdminSupportThreadDetail>(`/admin/support/threads/${id}`);
  }

  escalateSupportThread(id: string): Observable<unknown> {
    return this.api.patch(`/admin/support/threads/${id}/escalate`);
  }

  resolveSupportThread(id: string): Observable<unknown> {
    return this.api.patch(`/admin/support/threads/${id}/resolve`);
  }

  sendSupportMessage(threadId: string, content: string): Observable<SupportMessage> {
    return this.api.post<SupportMessage>(`/admin/support/threads/${threadId}/messages`, { content });
  }

  getSupportSuggestions(threadId: string): Observable<{ suggestions: string[] }> {
    return this.api.post<{ suggestions: string[] }>(`/admin/support/threads/${threadId}/suggestions`, {});
  }

  toggleClientChat(threadId: string, enabled: boolean): Observable<{ clientChatEnabled: boolean }> {
    return this.api.patch<{ clientChatEnabled: boolean }>(`/admin/support/threads/${threadId}/client-chat`, { enabled });
  }

  generateSupportReport(threadId: string): Observable<unknown> {
    return this.api.post(`/admin/support/threads/${threadId}/report`, {});
  }

  // ─── Settings ─────────────────────────────────────────

  getSettings(): Observable<AdminSettings> {
    return this.api.get<AdminSettings>('/admin/settings');
  }

  updateSettings(settings: Partial<AdminSettings>): Observable<AdminSettings> {
    return this.api.patch<AdminSettings>('/admin/settings', { settings });
  }
}
