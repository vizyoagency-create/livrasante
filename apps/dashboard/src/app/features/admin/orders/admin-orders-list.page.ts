import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';
import {
  Order,
  OrderStatus,
  STATUS_LABELS,
  STATUS_COLORS,
} from '../../../core/models/order.models';

@Component({
  selector: 'dash-admin-orders-list',
  standalone: true,
  imports: [RouterLink, FormsModule],
  template: `
    <div class="p-6 max-w-7xl mx-auto">
      <div class="flex items-center justify-between mb-6">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">Commandes</h1>
          <p class="text-sm text-gray-500 mt-1">{{ total() }} commandes au total</p>
        </div>
      </div>

      <!-- Filters -->
      <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-4">
        <div class="flex flex-wrap gap-3">
          <select class="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
            [(ngModel)]="filterStatus" (ngModelChange)="onFilterChange()">
            <option value="">Tous les statuts</option>
            @for (s of statuses; track s) {
              <option [value]="s">{{ getStatusLabel(s) }}</option>
            }
          </select>
          <input type="date" class="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
            [(ngModel)]="filterDateFrom" (ngModelChange)="onFilterChange()" />
          <input type="date" class="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
            [(ngModel)]="filterDateTo" (ngModelChange)="onFilterChange()" />
          <input type="text" placeholder="ID pharmacie..."
            class="border border-gray-300 rounded-lg px-3 py-2 text-sm min-w-40 focus:ring-2 focus:ring-primary-500"
            [(ngModel)]="filterPharmacyId" (ngModelChange)="onFilterChange()" />
          <input type="text" placeholder="ID livreur..."
            class="border border-gray-300 rounded-lg px-3 py-2 text-sm min-w-40 focus:ring-2 focus:ring-primary-500"
            [(ngModel)]="filterDriverId" (ngModelChange)="onFilterChange()" />
          @if (filterStatus || filterDateFrom || filterDateTo || filterPharmacyId || filterDriverId) {
            <button (click)="resetFilters()" class="text-sm text-gray-500 hover:text-gray-700 px-3 py-2">Réinitialiser</button>
          }
        </div>
      </div>

      <!-- Table -->
      <div class="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        @if (isLoading()) {
          <div class="p-10 text-center text-gray-500">Chargement...</div>
        } @else if (orders().length === 0) {
          <div class="p-10 text-center text-gray-500">Aucune commande trouvée</div>
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full">
              <thead>
                <tr class="border-b border-gray-100">
                  <th class="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">N°</th>
                  <th class="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Client</th>
                  <th class="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Pharmacie</th>
                  <th class="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Livreur</th>
                  <th class="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Statut</th>
                  <th class="text-right text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Montant</th>
                  <th class="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody>
                @for (order of orders(); track order.id) {
                  <tr class="border-b border-gray-50 hover:bg-gray-50 cursor-pointer transition-colors"
                    [routerLink]="'/admin/orders/' + order.id">
                    <td class="px-4 py-3 text-sm font-mono text-gray-500">{{ order.id.slice(0, 8) }}</td>
                    <td class="px-4 py-3">
                      @if (order.client) {
                        <p class="text-sm font-medium text-gray-900">{{ order.client.firstName }} {{ order.client.lastName }}</p>
                      } @else {
                        <p class="text-sm text-gray-400">—</p>
                      }
                    </td>
                    <td class="px-4 py-3 text-sm text-gray-600">{{ order.pharmacy?.name ?? '—' }}</td>
                    <td class="px-4 py-3">
                      @if (order.driver) {
                        <p class="text-sm text-gray-600">{{ order.driver.firstName }} {{ order.driver.lastName }}</p>
                      } @else {
                        <p class="text-sm text-gray-400">—</p>
                      }
                    </td>
                    <td class="px-4 py-3">
                      <span class="inline-block px-2 py-0.5 text-xs font-medium rounded-full" [class]="getStatusColor(order.status)">
                        {{ getStatusLabel(order.status) }}
                      </span>
                    </td>
                    <td class="px-4 py-3 text-sm font-medium text-gray-900 text-right">{{ formatCurrency(order.totalAmount) }}</td>
                    <td class="px-4 py-3 text-sm text-gray-500">{{ formatDate(order.createdAt) }}</td>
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
export class AdminOrdersListPage implements OnInit {
  private readonly adminService = inject(AdminService);

  readonly orders = signal<Order[]>([]);
  readonly isLoading = signal(true);
  readonly currentPage = signal(1);
  readonly total = signal(0);
  readonly totalPages = signal(0);

  readonly statuses = Object.values(OrderStatus);

  filterStatus = '';
  filterDateFrom = '';
  filterDateTo = '';
  filterPharmacyId = '';
  filterDriverId = '';
  private filterTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void { this.loadData(); }

  onFilterChange(): void {
    if (this.filterTimer) clearTimeout(this.filterTimer);
    this.filterTimer = setTimeout(() => { this.currentPage.set(1); this.loadData(); }, 300);
  }

  resetFilters(): void {
    this.filterStatus = '';
    this.filterDateFrom = '';
    this.filterDateTo = '';
    this.filterPharmacyId = '';
    this.filterDriverId = '';
    this.currentPage.set(1);
    this.loadData();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) return;
    this.currentPage.set(page);
    this.loadData();
  }

  getStatusLabel(status: string): string { return STATUS_LABELS[status as keyof typeof STATUS_LABELS] ?? status; }
  getStatusColor(status: string): string { return STATUS_COLORS[status as keyof typeof STATUS_COLORS] ?? 'bg-gray-100 text-gray-700'; }
  formatCurrency(amount: number): string { return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(amount); }
  formatDate(dateStr: string): string { return new Date(dateStr).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }

  private loadData(): void {
    this.isLoading.set(true);
    const params: Record<string, unknown> = { page: this.currentPage(), limit: 20 };
    if (this.filterStatus) params['status'] = this.filterStatus;
    if (this.filterDateFrom) params['dateFrom'] = this.filterDateFrom;
    if (this.filterDateTo) params['dateTo'] = this.filterDateTo;
    if (this.filterPharmacyId) params['pharmacyId'] = this.filterPharmacyId;
    if (this.filterDriverId) params['driverId'] = this.filterDriverId;
    this.adminService.getOrders(params).subscribe({
      next: (res) => { this.orders.set(res.data); this.total.set(res.meta.total); this.totalPages.set(res.meta.totalPages); this.isLoading.set(false); },
      error: () => this.isLoading.set(false),
    });
  }
}
