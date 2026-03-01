import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminService } from '../../../core/services/admin.service';
import { AdminDashboard } from '../../../core/models/admin.models';
import { STATUS_LABELS } from '../../../core/models/order.models';

@Component({
  selector: 'dash-admin-dashboard',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="p-6 max-w-7xl mx-auto">
      <!-- Header -->
      <div class="mb-6">
        <h1 class="text-2xl font-bold text-gray-900">Tableau de bord</h1>
        <p class="text-sm text-gray-500 mt-1">Vue d'ensemble de la plateforme</p>
      </div>

      @if (isLoading()) {
        <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-10 text-center text-gray-500">
          Chargement du tableau de bord...
        </div>
      } @else if (dashboard()) {
        <!-- Entity counters -->
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <!-- Pharmacies -->
          <a routerLink="/admin/pharmacies"
            class="bg-white rounded-xl shadow-sm border border-gray-100 p-5 hover:shadow-md transition-shadow">
            <p class="text-xs font-medium text-gray-500 uppercase tracking-wider">Pharmacies</p>
            <p class="text-2xl font-bold text-gray-900 mt-1">{{ dashboard()!.pharmacies.active }}</p>
            <p class="text-xs text-gray-400 mt-1">
              @if (dashboard()!.pharmacies.pending > 0) {
                <span class="text-orange-500 font-medium">{{ dashboard()!.pharmacies.pending }} en attente</span>
              } @else {
                {{ dashboard()!.pharmacies.total }} au total
              }
            </p>
          </a>

          <!-- Drivers -->
          <a routerLink="/admin/drivers"
            class="bg-white rounded-xl shadow-sm border border-gray-100 p-5 hover:shadow-md transition-shadow">
            <p class="text-xs font-medium text-gray-500 uppercase tracking-wider">Livreurs</p>
            <p class="text-2xl font-bold text-gray-900 mt-1">{{ dashboard()!.drivers.active }}</p>
            <p class="text-xs text-gray-400 mt-1">
              @if (dashboard()!.drivers.pending > 0) {
                <span class="text-orange-500 font-medium">{{ dashboard()!.drivers.pending }} en attente</span>
              } @else {
                {{ dashboard()!.drivers.total }} au total
              }
            </p>
          </a>

          <!-- Clients -->
          <a routerLink="/admin/clients"
            class="bg-white rounded-xl shadow-sm border border-gray-100 p-5 hover:shadow-md transition-shadow">
            <p class="text-xs font-medium text-gray-500 uppercase tracking-wider">Clients</p>
            <p class="text-2xl font-bold text-gray-900 mt-1">{{ dashboard()!.clients.total }}</p>
            <p class="text-xs text-gray-400 mt-1">
              @if (dashboard()!.clients.newToday > 0) {
                <span class="text-green-500 font-medium">+{{ dashboard()!.clients.newToday }} aujourd'hui</span>
              } @else {
                inscrits
              }
            </p>
          </a>

          <!-- Orders today -->
          <a routerLink="/admin/orders"
            class="bg-white rounded-xl shadow-sm border border-gray-100 p-5 hover:shadow-md transition-shadow">
            <p class="text-xs font-medium text-gray-500 uppercase tracking-wider">Commandes du jour</p>
            <p class="text-2xl font-bold text-gray-900 mt-1">{{ dashboard()!.orders.today.total }}</p>
            <p class="text-xs text-gray-400 mt-1">
              <span class="text-green-500">{{ dashboard()!.orders.today.delivered }} livrées</span>
              @if (dashboard()!.orders.today.inProgress > 0) {
                · {{ dashboard()!.orders.today.inProgress }} en cours
              }
            </p>
          </a>
        </div>

        <!-- Revenue cards -->
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
          <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <p class="text-xs font-medium text-gray-500 uppercase tracking-wider">CA du jour</p>
            <p class="text-2xl font-bold text-gray-900 mt-1">{{ formatCurrency(dashboard()!.revenue.today) }}</p>
          </div>
          <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <p class="text-xs font-medium text-gray-500 uppercase tracking-wider">CA semaine</p>
            <p class="text-2xl font-bold text-gray-900 mt-1">{{ formatCurrency(dashboard()!.revenue.week) }}</p>
          </div>
          <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <p class="text-xs font-medium text-gray-500 uppercase tracking-wider">CA mois</p>
            <p class="text-2xl font-bold text-gray-900 mt-1">{{ formatCurrency(dashboard()!.revenue.month) }}</p>
            <p class="text-xs text-primary-600 font-medium mt-1">
              dont {{ formatCurrency(dashboard()!.kpis.platformCommissions) }} commissions
            </p>
          </div>
        </div>

        <!-- KPI cards -->
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <p class="text-xs font-medium text-gray-500 uppercase tracking-wider">Temps livraison moyen</p>
            <p class="text-2xl font-bold text-gray-900 mt-1">{{ formatMinutes(dashboard()!.kpis.avgDeliveryMinutes) }}</p>
          </div>
          <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <p class="text-xs font-medium text-gray-500 uppercase tracking-wider">Taux acceptation</p>
            <p class="text-2xl font-bold mt-1" [class]="getAcceptanceColor(dashboard()!.kpis.pharmacyAcceptanceRate)">
              {{ dashboard()!.kpis.pharmacyAcceptanceRate }}%
            </p>
          </div>
          <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <p class="text-xs font-medium text-gray-500 uppercase tracking-wider">Taux complétion</p>
            <p class="text-2xl font-bold mt-1" [class]="getAcceptanceColor(dashboard()!.kpis.deliveryCompletionRate)">
              {{ dashboard()!.kpis.deliveryCompletionRate }}%
            </p>
          </div>
          <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <p class="text-xs font-medium text-gray-500 uppercase tracking-wider">Note livreurs</p>
            <p class="text-2xl font-bold text-yellow-600 mt-1">
              @if (dashboard()!.kpis.avgDriverRating > 0) {
                {{ dashboard()!.kpis.avgDriverRating }}/5
              } @else {
                —
              }
            </p>
          </div>
        </div>

        <!-- Charts -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <!-- Orders per day (30 days) -->
          <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h2 class="text-base font-semibold text-gray-900 mb-4">Commandes par jour (30j)</h2>
            @if (dashboard()!.charts.ordersPerDay.length > 0) {
              <div class="flex items-end gap-[2px] h-48">
                @for (point of dashboard()!.charts.ordersPerDay; track point.date) {
                  <div class="flex-1 flex flex-col items-center justify-end gap-1">
                    <span class="text-[9px] font-medium text-gray-600">{{ point.count }}</span>
                    <div
                      class="w-full rounded-t-sm transition-all"
                      [class]="point.count > 0 ? 'bg-primary-500' : 'bg-gray-100'"
                      [style.height.%]="getBarHeight(point.count)"
                      [style.min-height.px]="4"
                    ></div>
                  </div>
                }
              </div>
            } @else {
              <div class="h-48 flex items-center justify-center text-gray-400 text-sm">
                Aucune donnée
              </div>
            }
          </div>

          <!-- Orders by status -->
          <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h2 class="text-base font-semibold text-gray-900 mb-4">Répartition par statut (30j)</h2>
            @if (dashboard()!.charts.ordersByStatus.length > 0) {
              <div class="space-y-3">
                @for (item of dashboard()!.charts.ordersByStatus; track item.status) {
                  <div>
                    <div class="flex items-center justify-between mb-1">
                      <span class="text-sm text-gray-700">{{ getStatusLabel(item.status) }}</span>
                      <span class="text-sm font-medium text-gray-900">{{ item.count }}</span>
                    </div>
                    <div class="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        class="h-full bg-primary-500 rounded-full transition-all"
                        [style.width.%]="getStatusBarWidth(item.count)"
                      ></div>
                    </div>
                  </div>
                }
              </div>
            } @else {
              <div class="h-48 flex items-center justify-center text-gray-400 text-sm">
                Aucune donnée
              </div>
            }
          </div>
        </div>

        <!-- Top 5 pharmacies -->
        <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 class="text-base font-semibold text-gray-900 mb-4">Top 5 pharmacies (30j)</h2>
          @if (dashboard()!.charts.topPharmacies.length > 0) {
            <div class="space-y-3">
              @for (pharmacy of dashboard()!.charts.topPharmacies; track pharmacy.id; let i = $index) {
                <div class="flex items-center gap-4">
                  <span class="text-sm font-bold text-gray-400 w-6">{{ i + 1 }}</span>
                  <a [routerLink]="'/admin/pharmacies/' + pharmacy.id"
                    class="text-sm text-gray-900 hover:text-primary-600 font-medium flex-1">
                    {{ pharmacy.name }}
                  </a>
                  <span class="text-sm text-gray-500">{{ pharmacy.count }} commandes</span>
                  <div class="w-24 h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      class="h-full bg-primary-500 rounded-full"
                      [style.width.%]="getTopPharmacyWidth(pharmacy.count)"
                    ></div>
                  </div>
                </div>
              }
            </div>
          } @else {
            <p class="text-gray-400 text-sm text-center py-4">Aucune donnée</p>
          }
        </div>
      }
    </div>
  `,
})
export class AdminDashboardPage implements OnInit, OnDestroy {
  private readonly adminService = inject(AdminService);

  readonly dashboard = signal<AdminDashboard | null>(null);
  readonly isLoading = signal(true);

  private refreshTimer: ReturnType<typeof setInterval> | null = null;
  private maxOrderPerDay = 1;
  private maxStatusCount = 1;
  private maxTopPharmacy = 1;

  ngOnInit(): void {
    this.loadDashboard();
    this.refreshTimer = setInterval(() => this.loadDashboard(), 30000);
  }

  ngOnDestroy(): void {
    if (this.refreshTimer) clearInterval(this.refreshTimer);
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
    }).format(amount);
  }

  formatMinutes(minutes: number): string {
    if (minutes === 0) return '—';
    if (minutes < 60) return `${minutes} min`;
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m > 0 ? `${h}h${m.toString().padStart(2, '0')}` : `${h}h`;
  }

  getAcceptanceColor(rate: number): string {
    if (rate >= 90) return 'text-green-600';
    if (rate >= 70) return 'text-yellow-600';
    return 'text-red-600';
  }

  getBarHeight(count: number): number {
    if (this.maxOrderPerDay === 0) return 5;
    return Math.max(5, (count / this.maxOrderPerDay) * 100);
  }

  getStatusLabel(status: string): string {
    return STATUS_LABELS[status as keyof typeof STATUS_LABELS] ?? status;
  }

  getStatusBarWidth(count: number): number {
    if (this.maxStatusCount === 0) return 0;
    return (count / this.maxStatusCount) * 100;
  }

  getTopPharmacyWidth(count: number): number {
    if (this.maxTopPharmacy === 0) return 0;
    return (count / this.maxTopPharmacy) * 100;
  }

  private loadDashboard(): void {
    this.adminService.getDashboard().subscribe({
      next: (data) => {
        this.maxOrderPerDay = Math.max(
          ...data.charts.ordersPerDay.map((p) => p.count),
          1,
        );
        this.maxStatusCount = Math.max(
          ...data.charts.ordersByStatus.map((s) => s.count),
          1,
        );
        this.maxTopPharmacy = Math.max(
          ...data.charts.topPharmacies.map((p) => p.count),
          1,
        );
        this.dashboard.set(data);
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false),
    });
  }
}
