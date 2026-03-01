import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AdminService } from '../../../core/services/admin.service';
import { AdminPayment, PaymentsSummary } from '../../../core/models/admin.models';

@Component({
  selector: 'dash-payments',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="p-6 max-w-7xl mx-auto">
      <div class="flex items-center justify-between mb-6">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">Paiements</h1>
          <p class="text-sm text-gray-500 mt-1">Vue d'ensemble des paiements</p>
        </div>
        <select class="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
          [(ngModel)]="selectedPeriod" (ngModelChange)="onPeriodChange()">
          <option value="day">Aujourd'hui</option>
          <option value="week">Cette semaine</option>
          <option value="month">Ce mois</option>
        </select>
      </div>

      <!-- Summary cards -->
      @if (summary()) {
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <p class="text-xs text-gray-500 uppercase tracking-wider mb-1">Total encaissé</p>
            <p class="text-2xl font-bold text-gray-900">{{ formatCurrency(summary()!.totalAmount) }}</p>
            <p class="text-xs text-gray-400 mt-1">{{ summary()!.count }} paiements</p>
          </div>
          <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <p class="text-xs text-gray-500 uppercase tracking-wider mb-1">Commission plateforme</p>
            <p class="text-2xl font-bold text-primary-600">{{ formatCurrency(summary()!.totalPlatformFee) }}</p>
          </div>
          <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <p class="text-xs text-gray-500 uppercase tracking-wider mb-1">Payouts livreurs</p>
            <p class="text-2xl font-bold text-blue-600">{{ formatCurrency(summary()!.totalDriverPayout) }}</p>
          </div>
          <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <p class="text-xs text-gray-500 uppercase tracking-wider mb-1">Payouts pharmacies</p>
            <p class="text-2xl font-bold text-green-600">{{ formatCurrency(summary()!.totalPharmacyPayout) }}</p>
          </div>
        </div>
      }

      <!-- Payments table -->
      <div class="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        @if (isLoading()) {
          <div class="p-10 text-center text-gray-500">Chargement...</div>
        } @else if (payments().length === 0) {
          <div class="p-10 text-center text-gray-500">Aucun paiement trouvé</div>
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full">
              <thead>
                <tr class="border-b border-gray-100">
                  <th class="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Commande</th>
                  <th class="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Client</th>
                  <th class="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Pharmacie</th>
                  <th class="text-right text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Montant</th>
                  <th class="text-right text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Commission</th>
                  <th class="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Statut</th>
                  <th class="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody>
                @for (payment of payments(); track payment.id) {
                  <tr class="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                    <td class="px-4 py-3">
                      <a [routerLink]="'/admin/orders/' + payment.orderId" class="text-sm font-mono text-primary-600 hover:text-primary-700">
                        {{ payment.orderId.slice(0, 8) }}
                      </a>
                    </td>
                    <td class="px-4 py-3 text-sm text-gray-600">
                      {{ getClientName(payment) }}
                    </td>
                    <td class="px-4 py-3 text-sm text-gray-600">{{ payment.order?.pharmacy?.name ?? '—' }}</td>
                    <td class="px-4 py-3 text-sm font-medium text-gray-900 text-right">{{ formatCurrency(payment.amount) }}</td>
                    <td class="px-4 py-3 text-sm text-gray-600 text-right">{{ formatCurrency(payment.platformFee) }}</td>
                    <td class="px-4 py-3">
                      <span class="inline-block px-2 py-0.5 text-xs font-medium rounded-full"
                        [class]="payment.status === 'succeeded' || payment.status === 'confirmed' ? 'bg-green-100 text-green-700' : payment.status === 'refunded' ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'">
                        {{ getPaymentStatusLabel(payment.status) }}
                      </span>
                    </td>
                    <td class="px-4 py-3 text-sm text-gray-500">{{ formatDate(payment.createdAt) }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          @if (totalPages() > 1) {
            <div class="flex items-center justify-between px-4 py-3 border-t border-gray-100">
              <p class="text-sm text-gray-500">{{ total() }} résultats — page {{ currentPage() }}/{{ totalPages() }}</p>
              <div class="flex gap-2">
                <button (click)="goToPage(currentPage() - 1)" [disabled]="currentPage() <= 1"
                  class="px-3 py-1.5 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed">Précédent</button>
                <button (click)="goToPage(currentPage() + 1)" [disabled]="currentPage() >= totalPages()"
                  class="px-3 py-1.5 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed">Suivant</button>
              </div>
            </div>
          }
        }
      </div>
    </div>
  `,
})
export class PaymentsPage implements OnInit {
  private readonly adminService = inject(AdminService);

  readonly payments = signal<AdminPayment[]>([]);
  readonly summary = signal<PaymentsSummary | null>(null);
  readonly isLoading = signal(true);
  readonly currentPage = signal(1);
  readonly total = signal(0);
  readonly totalPages = signal(0);

  selectedPeriod = 'month';

  ngOnInit(): void { this.loadAll(); }

  onPeriodChange(): void {
    this.currentPage.set(1);
    this.loadAll();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) return;
    this.currentPage.set(page);
    this.loadPayments();
  }

  formatCurrency(amount: number): string { return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(amount); }
  formatDate(dateStr: string): string { return new Date(dateStr).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }

  getClientName(payment: AdminPayment): string {
    const client = payment.order?.client;
    if (!client) return '\u2014';
    return `${client.firstName} ${client.lastName}`;
  }

  getPaymentStatusLabel(status: string): string {
    const labels: Record<string, string> = { succeeded: 'Réussi', confirmed: 'Confirmé', refunded: 'Remboursé', pending: 'En attente', requires_capture: 'A capturer', canceled: 'Annulé' };
    return labels[status] ?? status;
  }

  private loadAll(): void {
    this.loadPayments();
    this.loadSummary();
  }

  private loadPayments(): void {
    this.isLoading.set(true);
    const params: Record<string, unknown> = { page: this.currentPage(), limit: 20, period: this.selectedPeriod };
    this.adminService.getPayments(params).subscribe({
      next: (res) => { this.payments.set(res.data); this.total.set(res.meta.total); this.totalPages.set(res.meta.totalPages); this.isLoading.set(false); },
      error: () => this.isLoading.set(false),
    });
  }

  private loadSummary(): void {
    this.adminService.getPaymentsSummary(this.selectedPeriod).subscribe({
      next: (data) => this.summary.set(data),
    });
  }
}
