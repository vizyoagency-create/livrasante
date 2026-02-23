import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PharmacyOrdersService } from '../../../core/services/pharmacy-orders.service';
import { WebSocketService } from '../../../core/services/websocket.service';
import { AuthService } from '../../../core/services/auth.service';
import {
  Order,
  OrderStats,
  OrderStatus,
  STATUS_LABELS,
  STATUS_COLORS,
} from '../../../core/models/order.models';

@Component({
  selector: 'dash-pharmacy-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="p-6 max-w-7xl mx-auto">
      <h1 class="text-2xl font-bold text-gray-900 mb-6">Tableau de bord</h1>

      <!-- Stats cards -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div
          class="bg-white rounded-xl shadow-sm border border-gray-100 p-5 hover:shadow-md transition-shadow"
        >
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm font-medium text-gray-500">En attente</p>
              <p class="text-3xl font-bold text-orange-600 mt-1">
                {{ stats()?.pending ?? 0 }}
              </p>
            </div>
            <div
              class="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center text-xl"
            >
              🔴
            </div>
          </div>
        </div>

        <div
          class="bg-white rounded-xl shadow-sm border border-gray-100 p-5 hover:shadow-md transition-shadow"
        >
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm font-medium text-gray-500">En préparation</p>
              <p class="text-3xl font-bold text-blue-600 mt-1">
                {{ stats()?.accepted ?? 0 }}
              </p>
            </div>
            <div
              class="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-xl"
            >
              🟡
            </div>
          </div>
        </div>

        <div
          class="bg-white rounded-xl shadow-sm border border-gray-100 p-5 hover:shadow-md transition-shadow"
        >
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm font-medium text-gray-500">Prêtes</p>
              <p class="text-3xl font-bold text-green-600 mt-1">
                {{ stats()?.ready ?? 0 }}
              </p>
            </div>
            <div
              class="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center text-xl"
            >
              🟢
            </div>
          </div>
        </div>

        <div
          class="bg-white rounded-xl shadow-sm border border-gray-100 p-5 hover:shadow-md transition-shadow"
        >
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm font-medium text-gray-500">
                Livrées aujourd'hui
              </p>
              <p class="text-3xl font-bold text-emerald-600 mt-1">
                {{ stats()?.deliveredToday ?? 0 }}
              </p>
            </div>
            <div
              class="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center text-xl"
            >
              📦
            </div>
          </div>
        </div>
      </div>

      <!-- Recent pending orders -->
      <div class="bg-white rounded-xl shadow-sm border border-gray-100">
        <div
          class="flex items-center justify-between p-5 border-b border-gray-100"
        >
          <h2 class="text-lg font-semibold text-gray-900">
            Commandes en attente
          </h2>
          <a
            routerLink="/pharmacy/orders"
            class="text-sm text-primary-600 hover:text-primary-700 font-medium"
          >
            Voir tout &rarr;
          </a>
        </div>

        @if (isLoading()) {
          <div class="p-10 text-center text-gray-500">
            Chargement des commandes...
          </div>
        } @else if (pendingOrders().length === 0) {
          <div class="p-10 text-center text-gray-400">
            <p class="text-4xl mb-2">✨</p>
            <p>Aucune commande en attente</p>
          </div>
        } @else {
          <div class="divide-y divide-gray-50">
            @for (order of pendingOrders(); track order.id) {
              <a
                [routerLink]="['/pharmacy/orders', order.id]"
                class="flex items-center justify-between p-5 hover:bg-gray-50 transition-colors cursor-pointer"
              >
                <div class="flex items-center gap-4">
                  <div>
                    @if (order.ordonnanceUrl) {
                      <span
                        class="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-700"
                      >
                        💊 Ordonnance
                      </span>
                    } @else {
                      <span
                        class="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700"
                      >
                        🛒 Parapharmacie
                      </span>
                    }
                  </div>
                  <div>
                    <p class="font-medium text-gray-900">
                      {{ getClientName(order) }}
                    </p>
                    <p class="text-sm text-gray-500">
                      {{ order.items.length }} article{{
                        order.items.length > 1 ? 's' : ''
                      }}
                      &bull;
                      {{ formatDate(order.createdAt) }}
                    </p>
                  </div>
                </div>
                <div class="text-right">
                  <p class="font-semibold text-gray-900">
                    {{ formatPrice(order.totalAmount + order.deliveryFee) }}
                  </p>
                  <span
                    class="inline-flex px-2 py-0.5 rounded-full text-xs font-medium"
                    [class]="getStatusClass(order.status)"
                  >
                    {{ getStatusLabel(order.status) }}
                  </span>
                </div>
              </a>
            }
          </div>
        }
      </div>
    </div>
  `,
})
export class PharmacyDashboardPage implements OnInit, OnDestroy {
  private readonly ordersService = inject(PharmacyOrdersService);
  private readonly wsService = inject(WebSocketService);
  private readonly authService = inject(AuthService);

  readonly stats = signal<OrderStats | null>(null);
  readonly pendingOrders = signal<Order[]>([]);
  readonly isLoading = signal(true);

  private refreshInterval: ReturnType<typeof setInterval> | null = null;
  private pharmacyId: string | null = null;

  ngOnInit(): void {
    this.loadData();
    this.setupWebSocket();
    this.refreshInterval = setInterval(() => this.loadData(), 30000);
  }

  ngOnDestroy(): void {
    if (this.refreshInterval) clearInterval(this.refreshInterval);
    if (this.pharmacyId) {
      this.wsService.leavePharmacy(this.pharmacyId);
    }
    this.wsService.off('pharmacy:new-order');
    this.wsService.off('pharmacy:order-update');
  }

  private loadData(): void {
    this.ordersService.getStats().subscribe({
      next: (stats) => this.stats.set(stats),
    });

    this.ordersService
      .getOrders({ status: 'PENDING_PHARMACY', limit: 10 })
      .subscribe({
        next: (response) => {
          this.pendingOrders.set(response.data);
          this.isLoading.set(false);
        },
        error: () => this.isLoading.set(false),
      });
  }

  private setupWebSocket(): void {
    this.wsService.connect();

    const user = this.authService.getCurrentUser();
    if (user?.pharmacyId) {
      this.pharmacyId = user.pharmacyId;
      this.wsService.joinPharmacy(user.pharmacyId);

      this.wsService.on('pharmacy:new-order', () => {
        this.loadData();
        this.playNotificationSound();
      });

      this.wsService.on('pharmacy:order-update', () => {
        this.loadData();
      });
    }
  }

  private playNotificationSound(): void {
    try {
      const ctx = new AudioContext();
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.frequency.value = 880;
      oscillator.type = 'sine';
      gain.gain.value = 0.3;
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
      oscillator.start(ctx.currentTime);
      oscillator.stop(ctx.currentTime + 0.5);
    } catch {
      // Silently fail if AudioContext not available
    }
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
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  }
}
