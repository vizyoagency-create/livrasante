import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import {
  PharmacyOrdersService,
  OrdersQueryParams,
} from '../../../core/services/pharmacy-orders.service';
import {
  Order,
  OrderStatus,
  STATUS_LABELS,
  STATUS_COLORS,
} from '../../../core/models/order.models';

@Component({
  selector: 'dash-orders-list',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  template: `
    <div class="p-6 max-w-7xl mx-auto">
      <div class="flex items-center justify-between mb-6">
        <h1 class="text-2xl font-bold text-gray-900">Commandes</h1>
      </div>

      <!-- Filters -->
      <div
        class="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-6"
      >
        <div class="flex flex-wrap items-center gap-3">
          <div>
            <label
              for="filter-status"
              class="block text-xs font-medium text-gray-500 mb-1"
            >
              Statut
            </label>
            <select
              id="filter-status"
              [(ngModel)]="filterStatus"
              (ngModelChange)="onFilterChange()"
              class="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
            >
              <option value="">Tous les statuts</option>
              @for (status of statusOptions; track status.value) {
                <option [value]="status.value">{{ status.label }}</option>
              }
            </select>
          </div>

          <div>
            <label
              for="filter-date-from"
              class="block text-xs font-medium text-gray-500 mb-1"
            >
              Du
            </label>
            <input
              type="date"
              id="filter-date-from"
              [(ngModel)]="filterDateFrom"
              (ngModelChange)="onFilterChange()"
              class="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
            />
          </div>

          <div>
            <label
              for="filter-date-to"
              class="block text-xs font-medium text-gray-500 mb-1"
            >
              Au
            </label>
            <input
              type="date"
              id="filter-date-to"
              [(ngModel)]="filterDateTo"
              (ngModelChange)="onFilterChange()"
              class="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
            />
          </div>

          @if (filterStatus || filterDateFrom || filterDateTo) {
            <button
              (click)="resetFilters()"
              class="mt-5 text-sm text-gray-500 hover:text-gray-700 underline"
            >
              Réinitialiser
            </button>
          }
        </div>
      </div>

      <!-- Table -->
      <div class="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        @if (isLoading()) {
          <div class="p-10 text-center text-gray-500">
            Chargement des commandes...
          </div>
        } @else if (orders().length === 0) {
          <div class="p-10 text-center text-gray-400">
            <p class="text-4xl mb-2">📋</p>
            <p>Aucune commande trouvée</p>
          </div>
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full">
              <thead>
                <tr class="bg-gray-50 border-b border-gray-100">
                  <th
                    class="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider"
                  >
                    N°
                  </th>
                  <th
                    class="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider"
                  >
                    Client
                  </th>
                  <th
                    class="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider"
                  >
                    Date
                  </th>
                  <th
                    class="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider"
                  >
                    Type
                  </th>
                  <th
                    class="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider"
                  >
                    Montant
                  </th>
                  <th
                    class="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider"
                  >
                    Statut
                  </th>
                  <th class="py-3 px-4"></th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-50">
                @for (order of orders(); track order.id) {
                  <tr
                    class="hover:bg-gray-50 transition-colors cursor-pointer"
                    [routerLink]="['/pharmacy/orders', order.id]"
                  >
                    <td class="py-3 px-4">
                      <span class="text-sm font-mono text-gray-600">
                        {{ order.id.slice(0, 8) }}
                      </span>
                    </td>
                    <td class="py-3 px-4">
                      <p class="text-sm font-medium text-gray-900">
                        {{ getClientName(order) }}
                      </p>
                    </td>
                    <td class="py-3 px-4">
                      <p class="text-sm text-gray-600">
                        {{ formatDate(order.createdAt) }}
                      </p>
                    </td>
                    <td class="py-3 px-4">
                      @if (order.ordonnanceUrl) {
                        <span
                          class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-700"
                        >
                          💊 Ordonnance
                        </span>
                      } @else {
                        <span
                          class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700"
                        >
                          🛒 OTC
                        </span>
                      }
                    </td>
                    <td class="py-3 px-4">
                      <span class="text-sm font-semibold text-gray-900">
                        {{
                          formatPrice(order.totalAmount + order.deliveryFee)
                        }}
                      </span>
                    </td>
                    <td class="py-3 px-4">
                      <span
                        class="inline-flex px-2 py-0.5 rounded-full text-xs font-medium"
                        [class]="getStatusClass(order.status)"
                      >
                        {{ getStatusLabel(order.status) }}
                      </span>
                    </td>
                    <td class="py-3 px-4 text-right">
                      <span class="text-gray-400">&rarr;</span>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <!-- Pagination -->
          @if (totalPages() > 1) {
            <div
              class="flex items-center justify-between p-4 border-t border-gray-100"
            >
              <p class="text-sm text-gray-500">
                {{ total() }} commande{{ total() > 1 ? 's' : '' }} &bull; Page
                {{ currentPage() }}/{{ totalPages() }}
              </p>
              <div class="flex gap-2">
                <button
                  (click)="goToPage(currentPage() - 1)"
                  [disabled]="currentPage() <= 1"
                  class="px-3 py-1 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  &larr; Précédent
                </button>
                <button
                  (click)="goToPage(currentPage() + 1)"
                  [disabled]="currentPage() >= totalPages()"
                  class="px-3 py-1 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Suivant &rarr;
                </button>
              </div>
            </div>
          }
        }
      </div>
    </div>
  `,
})
export class OrdersListPage implements OnInit {
  private readonly ordersService = inject(PharmacyOrdersService);

  readonly orders = signal<Order[]>([]);
  readonly isLoading = signal(true);
  readonly currentPage = signal(1);
  readonly total = signal(0);
  readonly totalPages = signal(0);

  filterStatus = '';
  filterDateFrom = '';
  filterDateTo = '';

  readonly statusOptions = [
    { value: OrderStatus.PENDING_PHARMACY, label: 'En attente' },
    { value: OrderStatus.ACCEPTED, label: 'Acceptée' },
    { value: OrderStatus.READY, label: 'Prête' },
    { value: OrderStatus.DRIVER_ASSIGNED, label: 'Livreur assigné' },
    { value: OrderStatus.PICKED_UP, label: 'Récupérée' },
    { value: OrderStatus.IN_DELIVERY, label: 'En livraison' },
    { value: OrderStatus.DELIVERED, label: 'Livrée' },
    { value: OrderStatus.REFUSED, label: 'Refusée' },
    { value: OrderStatus.CANCELLED, label: 'Annulée' },
  ];

  ngOnInit(): void {
    this.loadOrders();
  }

  onFilterChange(): void {
    this.currentPage.set(1);
    this.loadOrders();
  }

  resetFilters(): void {
    this.filterStatus = '';
    this.filterDateFrom = '';
    this.filterDateTo = '';
    this.currentPage.set(1);
    this.loadOrders();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) return;
    this.currentPage.set(page);
    this.loadOrders();
  }

  private loadOrders(): void {
    this.isLoading.set(true);

    const params: OrdersQueryParams = {
      page: this.currentPage(),
      limit: 20,
    };
    if (this.filterStatus) params.status = this.filterStatus;
    if (this.filterDateFrom) params.dateFrom = this.filterDateFrom;
    if (this.filterDateTo) params.dateTo = this.filterDateTo;

    this.ordersService.getOrders(params).subscribe({
      next: (response) => {
        this.orders.set(response.data);
        this.total.set(response.meta.total);
        this.totalPages.set(response.meta.totalPages);
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false),
    });
  }

  getClientName(order: Order): string {
    if (order.client) {
      const firstName = order.client.firstName ?? '';
      const lastName = order.client.lastName ?? '';
      const fullName = `${firstName} ${lastName}`.trim();
      return fullName || order.client.user?.displayName || 'Client';
    }
    return 'Client';
  }

  getStatusLabel(status: OrderStatus): string {
    return STATUS_LABELS[status] ?? status;
  }

  getStatusClass(status: OrderStatus): string {
    return STATUS_COLORS[status] ?? 'bg-gray-100 text-gray-700';
  }

  formatPrice(amount: number): string {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
    }).format(amount);
  }

  formatDate(dateStr: string): string {
    const date = new Date(dateStr);
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  }
}
