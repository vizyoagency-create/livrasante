import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  PharmacyStatsService,
  PharmacyStats,
} from '../../../core/services/pharmacy-stats.service';

@Component({
  selector: 'dash-stats',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="p-6 max-w-7xl mx-auto">
      <!-- Header -->
      <div class="flex items-center justify-between mb-6">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">Statistiques</h1>
          <p class="text-sm text-gray-500 mt-1">Suivez votre activité</p>
        </div>
        <div class="flex gap-1 bg-gray-100 rounded-lg p-1">
          @for (p of periods; track p.value) {
            <button
              (click)="changePeriod(p.value)"
              class="px-4 py-1.5 text-sm font-medium rounded-md transition-colors"
              [class]="
                selectedPeriod() === p.value
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              "
            >
              {{ p.label }}
            </button>
          }
        </div>
      </div>

      @if (isLoading()) {
        <div
          class="bg-white rounded-xl shadow-sm border border-gray-100 p-10 text-center text-gray-500"
        >
          Chargement des statistiques...
        </div>
      } @else if (stats()) {
        <!-- KPIs Grid -->
        <div class="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
          <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <p class="text-xs font-medium text-gray-500 uppercase tracking-wider">
              Commandes
            </p>
            <p class="text-2xl font-bold text-gray-900 mt-1">
              {{ stats()!.kpis.totalOrders }}
            </p>
            <p class="text-xs text-gray-400 mt-1">
              {{ stats()!.kpis.deliveredOrders }} livrées
            </p>
          </div>

          <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <p class="text-xs font-medium text-gray-500 uppercase tracking-wider">
              Chiffre d'affaires
            </p>
            <p class="text-2xl font-bold text-gray-900 mt-1">
              {{ formatCurrency(stats()!.kpis.revenue) }}
            </p>
            <p class="text-xs text-gray-400 mt-1">produits livrés</p>
          </div>

          <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <p class="text-xs font-medium text-gray-500 uppercase tracking-wider">
              Taux d'acceptation
            </p>
            <p class="text-2xl font-bold mt-1" [class]="acceptanceColor()">
              {{ stats()!.kpis.acceptanceRate }}%
            </p>
            <p class="text-xs text-gray-400 mt-1">
              {{ stats()!.kpis.refusedOrders }} refusée{{
                stats()!.kpis.refusedOrders > 1 ? 's' : ''
              }}
            </p>
          </div>

          <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <p class="text-xs font-medium text-gray-500 uppercase tracking-wider">
              Temps moyen
            </p>
            <p class="text-2xl font-bold text-gray-900 mt-1">
              {{ formatMinutes(stats()!.kpis.avgProcessingMinutes) }}
            </p>
            <p class="text-xs text-gray-400 mt-1">traitement commande</p>
          </div>

          <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <p class="text-xs font-medium text-gray-500 uppercase tracking-wider">
              Note moyenne
            </p>
            <p class="text-2xl font-bold text-yellow-600 mt-1">
              @if (stats()!.kpis.avgRating > 0) {
                {{ stats()!.kpis.avgRating }}/5
              } @else {
                —
              }
            </p>
            <p class="text-xs text-gray-400 mt-1">
              {{ stats()!.kpis.reviewCount }} avis
            </p>
          </div>
        </div>

        <!-- Charts -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <!-- Orders per day -->
          <div
            class="bg-white rounded-xl shadow-sm border border-gray-100 p-6"
          >
            <h2 class="text-base font-semibold text-gray-900 mb-4">
              Commandes par jour
            </h2>
            @if (stats()!.charts.ordersPerDay.length > 0) {
              <div class="flex items-end gap-1 h-48">
                @for (
                  point of stats()!.charts.ordersPerDay;
                  track point.date
                ) {
                  <div
                    class="flex-1 flex flex-col items-center justify-end gap-1"
                  >
                    <span class="text-xs font-medium text-gray-700">
                      {{ point.count }}
                    </span>
                    <div
                      class="w-full rounded-t-md transition-all"
                      [class]="point.count > 0 ? 'bg-primary-500' : 'bg-gray-100'"
                      [style.height.%]="getBarHeight(point.count)"
                      [style.min-height.px]="4"
                    ></div>
                    <span class="text-[10px] text-gray-400">
                      {{ formatChartDate(point.date) }}
                    </span>
                  </div>
                }
              </div>
            } @else {
              <div class="h-48 flex items-center justify-center text-gray-400 text-sm">
                Aucune donnée pour cette période
              </div>
            }
          </div>

          <!-- Category distribution -->
          <div
            class="bg-white rounded-xl shadow-sm border border-gray-100 p-6"
          >
            <h2 class="text-base font-semibold text-gray-900 mb-4">
              Répartition par catégorie
            </h2>
            @if (stats()!.charts.categories.length > 0) {
              <div class="space-y-3">
                @for (
                  cat of stats()!.charts.categories;
                  track cat.category
                ) {
                  <div>
                    <div class="flex items-center justify-between mb-1">
                      <span class="text-sm text-gray-700">
                        {{ cat.category }}
                      </span>
                      <span class="text-sm font-medium text-gray-900">
                        {{ cat.count }}
                      </span>
                    </div>
                    <div class="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        class="h-full rounded-full transition-all"
                        [class]="getCategoryColor(cat.category)"
                        [style.width.%]="getCategoryWidth(cat.count)"
                      ></div>
                    </div>
                  </div>
                }
              </div>
            } @else {
              <div class="h-48 flex items-center justify-center text-gray-400 text-sm">
                Aucune donnée pour cette période
              </div>
            }
          </div>
        </div>

        <!-- Additional stats row -->
        <div
          class="mt-6 bg-white rounded-xl shadow-sm border border-gray-100 p-6"
        >
          <h2 class="text-base font-semibold text-gray-900 mb-4">
            Détail des commandes
          </h2>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-6">
            <div class="text-center">
              <div
                class="w-12 h-12 mx-auto rounded-full bg-green-100 flex items-center justify-center mb-2"
              >
                <span class="text-green-600 font-bold">
                  {{ stats()!.kpis.deliveredOrders }}
                </span>
              </div>
              <p class="text-sm text-gray-600">Livrées</p>
            </div>
            <div class="text-center">
              <div
                class="w-12 h-12 mx-auto rounded-full bg-red-100 flex items-center justify-center mb-2"
              >
                <span class="text-red-600 font-bold">
                  {{ stats()!.kpis.refusedOrders }}
                </span>
              </div>
              <p class="text-sm text-gray-600">Refusées</p>
            </div>
            <div class="text-center">
              <div
                class="w-12 h-12 mx-auto rounded-full bg-orange-100 flex items-center justify-center mb-2"
              >
                <span class="text-orange-600 font-bold">
                  {{ stats()!.kpis.cancelledOrders }}
                </span>
              </div>
              <p class="text-sm text-gray-600">Annulées</p>
            </div>
            <div class="text-center">
              <div
                class="w-12 h-12 mx-auto rounded-full bg-blue-100 flex items-center justify-center mb-2"
              >
                <span class="text-blue-600 font-bold">
                  {{
                    stats()!.kpis.totalOrders -
                    stats()!.kpis.deliveredOrders -
                    stats()!.kpis.refusedOrders -
                    stats()!.kpis.cancelledOrders
                  }}
                </span>
              </div>
              <p class="text-sm text-gray-600">En cours</p>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class StatsPage implements OnInit {
  private readonly statsService = inject(PharmacyStatsService);

  readonly stats = signal<PharmacyStats | null>(null);
  readonly isLoading = signal(true);
  readonly selectedPeriod = signal('week');

  readonly periods = [
    { value: 'day', label: "Aujourd'hui" },
    { value: 'week', label: 'Semaine' },
    { value: 'month', label: 'Mois' },
  ];

  private maxOrderCount = 0;
  private maxCategoryCount = 0;

  ngOnInit(): void {
    this.loadStats();
  }

  changePeriod(period: string): void {
    this.selectedPeriod.set(period);
    this.loadStats();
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

  formatChartDate(dateStr: string): string {
    const date = new Date(dateStr + 'T00:00:00');
    if (this.selectedPeriod() === 'day') {
      return date.toLocaleDateString('fr-FR', { weekday: 'short' });
    }
    return date.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
    });
  }

  getBarHeight(count: number): number {
    if (this.maxOrderCount === 0) return 5;
    return Math.max(5, (count / this.maxOrderCount) * 100);
  }

  getCategoryWidth(count: number): number {
    if (this.maxCategoryCount === 0) return 0;
    return (count / this.maxCategoryCount) * 100;
  }

  getCategoryColor(category: string): string {
    const colors: Record<string, string> = {
      Parapharmacie: 'bg-primary-500',
      Hygiène: 'bg-blue-500',
      Bébé: 'bg-pink-400',
      OTC: 'bg-amber-500',
      Beauté: 'bg-purple-500',
      'Bien-être': 'bg-teal-500',
      'Matériel médical': 'bg-gray-500',
      Ordonnance: 'bg-red-500',
      Autre: 'bg-gray-400',
    };
    return colors[category] ?? 'bg-gray-400';
  }

  acceptanceColor(): string {
    const s = this.stats();
    if (!s) return 'text-gray-900';
    const rate = s.kpis.acceptanceRate;
    if (rate >= 90) return 'text-green-600';
    if (rate >= 70) return 'text-yellow-600';
    return 'text-red-600';
  }

  private loadStats(): void {
    this.isLoading.set(true);
    this.statsService.getStats(this.selectedPeriod()).subscribe({
      next: (data) => {
        this.maxOrderCount = Math.max(
          ...data.charts.ordersPerDay.map((p) => p.count),
          1
        );
        this.maxCategoryCount = Math.max(
          ...data.charts.categories.map((c) => c.count),
          1
        );
        this.stats.set(data);
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false),
    });
  }
}
