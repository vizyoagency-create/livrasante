import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { PharmacyOrdersService } from '../../../core/services/pharmacy-orders.service';
import { WebSocketService } from '../../../core/services/websocket.service';
import {
  Order,
  OrderItem,
  OrderStatus,
  STATUS_LABELS,
  STATUS_COLORS,
} from '../../../core/models/order.models';

@Component({
  selector: 'dash-order-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  template: `
    <div class="p-6 max-w-7xl mx-auto">
      <!-- Header -->
      <div class="flex items-center gap-3 mb-6">
        <a
          routerLink="/pharmacy/orders"
          class="text-gray-400 hover:text-gray-600 transition-colors"
        >
          &larr;
        </a>
        <div>
          <h1 class="text-2xl font-bold text-gray-900">
            Commande #{{ order()?.id?.slice(0, 8) }}
          </h1>
          @if (order()) {
            <span
              class="inline-flex px-2 py-0.5 rounded-full text-xs font-medium mt-1"
              [class]="getStatusClass(order()?.status ?? 'CREATED')"
            >
              {{ getStatusLabel(order()?.status ?? 'CREATED') }}
            </span>
          }
        </div>
      </div>

      @if (isLoading()) {
        <div class="text-center py-20 text-gray-500">Chargement...</div>
      } @else if (!order()) {
        <div class="text-center py-20 text-gray-400">
          Commande introuvable
        </div>
      } @else {
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <!-- Left column (2/3) -->
          <div class="lg:col-span-2 space-y-6">
            <!-- Action bar -->
            @if (order()?.status === 'PENDING_PHARMACY') {
              <div
                class="bg-orange-50 border border-orange-200 rounded-xl p-5"
              >
                <p class="text-sm font-medium text-orange-800 mb-3">
                  Cette commande est en attente de votre validation.
                </p>
                <div class="flex gap-3">
                  <button
                    (click)="acceptOrder()"
                    [disabled]="actionLoading()"
                    class="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50 transition-colors"
                  >
                    ✓ Accepter
                  </button>
                  <button
                    (click)="showRefuseModal.set(true)"
                    [disabled]="actionLoading()"
                    class="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50 transition-colors"
                  >
                    ✕ Refuser
                  </button>
                </div>
              </div>
            }

            @if (order()?.status === 'ACCEPTED') {
              <div class="bg-blue-50 border border-blue-200 rounded-xl p-5">
                <p class="text-sm font-medium text-blue-800 mb-3">
                  Commande acceptée. Préparez le colis puis marquez-le comme
                  prêt.
                </p>
                <button
                  (click)="readyOrder()"
                  [disabled]="actionLoading()"
                  class="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 disabled:opacity-50 transition-colors"
                >
                  📦 Colis prêt
                </button>
              </div>
            }

            <!-- Prescription section -->
            @if (order()?.ordonnanceUrl) {
              <div
                class="bg-white rounded-xl shadow-sm border border-gray-100 p-5"
              >
                <h3 class="text-lg font-semibold text-gray-900 mb-3">
                  💊 Ordonnance
                </h3>
                <div class="bg-gray-100 rounded-lg p-4 text-center">
                  <img
                    [src]="order()?.ordonnanceUrl"
                    alt="Ordonnance"
                    class="max-w-full max-h-96 mx-auto rounded-lg"
                    (error)="onImageError($event)"
                  />
                </div>
              </div>
            }

            <!-- Health form data -->
            @if (order()?.healthFormData) {
              <div
                class="bg-white rounded-xl shadow-sm border border-gray-100 p-5"
              >
                <h3 class="text-lg font-semibold text-gray-900 mb-3">
                  📋 Questionnaire de santé
                </h3>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                  @for (
                    entry of healthFormEntries();
                    track entry.key
                  ) {
                    <div class="bg-gray-50 rounded-lg px-3 py-2">
                      <p class="text-xs font-medium text-gray-500">
                        {{ entry.key }}
                      </p>
                      <p class="text-sm text-gray-900">{{ entry.value }}</p>
                    </div>
                  }
                </div>
              </div>
            }

            <!-- Items / Products -->
            <div
              class="bg-white rounded-xl shadow-sm border border-gray-100 p-5"
            >
              <h3 class="text-lg font-semibold text-gray-900 mb-3">
                🛒 Articles
              </h3>
              <div class="space-y-3">
                @for (item of order()?.items ?? []; track item.id) {
                  <div
                    class="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                  >
                    <div class="flex items-center gap-3">
                      @if (item.isOrdonnance) {
                        <span
                          class="px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-700"
                        >
                          Rx
                        </span>
                      }
                      <div>
                        <p class="text-sm font-medium text-gray-900">
                          {{ item.label }}
                        </p>
                        <p class="text-xs text-gray-500">
                          Qté: {{ item.quantity }}
                        </p>
                      </div>
                    </div>
                    <div class="text-right">
                      @if (
                        order()?.status === 'ACCEPTED' && item.isOrdonnance
                      ) {
                        <div class="flex items-center gap-2">
                          <input
                            type="number"
                            [id]="'price-' + item.id"
                            [value]="item.unitPrice"
                            (change)="onPriceChange(item, $event)"
                            step="0.01"
                            min="0"
                            class="w-20 text-right border border-gray-300 rounded px-2 py-1 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                          />
                          <span class="text-xs text-gray-500">€</span>
                        </div>
                      } @else {
                        <p class="text-sm font-semibold text-gray-900">
                          {{ formatPrice(item.unitPrice * item.quantity) }}
                        </p>
                        <p class="text-xs text-gray-500">
                          {{ formatPrice(item.unitPrice) }}/u
                        </p>
                      }
                    </div>
                  </div>
                }
              </div>

              @if (
                order()?.status === 'ACCEPTED' && hasPriceChanges()
              ) {
                <div class="mt-4 flex justify-end">
                  <button
                    (click)="savePrices()"
                    [disabled]="actionLoading()"
                    class="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 disabled:opacity-50 transition-colors"
                  >
                    Enregistrer les prix
                  </button>
                </div>
              }

              <!-- Totals -->
              <div class="mt-4 pt-4 border-t border-gray-200 space-y-2">
                <div class="flex justify-between text-sm">
                  <span class="text-gray-500">Sous-total produits</span>
                  <span class="font-medium">
                    {{ formatPrice(order()?.totalAmount ?? 0) }}
                  </span>
                </div>
                <div class="flex justify-between text-sm">
                  <span class="text-gray-500">Frais de livraison</span>
                  <span class="font-medium">
                    {{ formatPrice(order()?.deliveryFee ?? 0) }}
                  </span>
                </div>
                <div
                  class="flex justify-between text-base font-bold pt-2 border-t border-gray-100"
                >
                  <span>Total</span>
                  <span>
                    {{
                      formatPrice(
                        (order()?.totalAmount ?? 0) +
                          (order()?.deliveryFee ?? 0)
                      )
                    }}
                  </span>
                </div>
              </div>
            </div>

            <!-- Timeline -->
            <div
              class="bg-white rounded-xl shadow-sm border border-gray-100 p-5"
            >
              <h3 class="text-lg font-semibold text-gray-900 mb-3">
                📅 Historique
              </h3>
              <div class="space-y-3">
                <div class="flex items-start gap-3">
                  <div
                    class="w-2 h-2 rounded-full bg-gray-400 mt-2 shrink-0"
                  ></div>
                  <div>
                    <p class="text-sm text-gray-900">Commande créée</p>
                    <p class="text-xs text-gray-500">
                      {{ formatFullDate(order()?.createdAt ?? '') }}
                    </p>
                  </div>
                </div>
                @if (
                  order()?.status === 'REFUSED' && order()?.refusalReason
                ) {
                  <div class="flex items-start gap-3">
                    <div
                      class="w-2 h-2 rounded-full bg-red-500 mt-2 shrink-0"
                    ></div>
                    <div>
                      <p class="text-sm text-red-700">Commande refusée</p>
                      <p class="text-xs text-gray-500">
                        Motif : {{ order()?.refusalReason }}
                      </p>
                    </div>
                  </div>
                }
                @if (order()?.deliveredAt) {
                  <div class="flex items-start gap-3">
                    <div
                      class="w-2 h-2 rounded-full bg-green-500 mt-2 shrink-0"
                    ></div>
                    <div>
                      <p class="text-sm text-green-700">Commande livrée</p>
                      <p class="text-xs text-gray-500">
                        {{ formatFullDate(order()?.deliveredAt ?? '') }}
                      </p>
                    </div>
                  </div>
                }
                @if (
                  order()?.status === 'CANCELLED' && order()?.cancelReason
                ) {
                  <div class="flex items-start gap-3">
                    <div
                      class="w-2 h-2 rounded-full bg-red-500 mt-2 shrink-0"
                    ></div>
                    <div>
                      <p class="text-sm text-red-700">Commande annulée</p>
                      <p class="text-xs text-gray-500">
                        Motif : {{ order()?.cancelReason }}
                      </p>
                    </div>
                  </div>
                }
              </div>
            </div>
          </div>

          <!-- Right column (1/3) -->
          <div class="space-y-6">
            <!-- Client info -->
            <div
              class="bg-white rounded-xl shadow-sm border border-gray-100 p-5"
            >
              <h3 class="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
                Client
              </h3>
              <p class="font-medium text-gray-900">
                {{ getClientName() }}
              </p>
              @if (order()?.client?.user?.phone) {
                <p class="text-sm text-gray-500 mt-1">
                  📞 {{ order()?.client?.user?.phone }}
                </p>
              }
            </div>

            <!-- Documents de santé -->
            @if (
              order()?.client?.carteVitaleUrl ||
              order()?.client?.mutuelleUrl
            ) {
              <div
                class="bg-white rounded-xl shadow-sm border border-gray-100 p-5"
              >
                <h3 class="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
                  Documents de santé
                </h3>
                <div class="space-y-2">
                  @if (order()?.client?.carteVitaleUrl) {
                    <div
                      class="flex items-center gap-2 px-3 py-2 bg-green-50 rounded-lg"
                    >
                      <span class="text-green-600">✓</span>
                      <span class="text-sm text-green-800">Carte Vitale</span>
                    </div>
                  }
                  @if (order()?.client?.mutuelleUrl) {
                    <div
                      class="flex items-center gap-2 px-3 py-2 bg-blue-50 rounded-lg"
                    >
                      <span class="text-blue-600">✓</span>
                      <span class="text-sm text-blue-800">Mutuelle</span>
                    </div>
                  }
                </div>
              </div>
            }

            <!-- Delivery address -->
            <div
              class="bg-white rounded-xl shadow-sm border border-gray-100 p-5"
            >
              <h3 class="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
                Adresse de livraison
              </h3>
              @if (order()?.address) {
                <p class="text-sm text-gray-900">
                  {{ order()?.address?.street }}
                </p>
                <p class="text-sm text-gray-600">
                  {{ order()?.address?.postalCode }}
                  {{ order()?.address?.city }}
                </p>
              }
            </div>

            <!-- Driver -->
            @if (order()?.driver) {
              <div
                class="bg-white rounded-xl shadow-sm border border-gray-100 p-5"
              >
                <h3 class="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
                  Livreur
                </h3>
                <p class="font-medium text-gray-900">
                  {{ order()?.driver?.firstName }}
                  {{ order()?.driver?.lastName }}
                </p>
                <p class="text-sm text-gray-500">
                  {{ order()?.driver?.vehicleType }}
                </p>
              </div>
            }

            <!-- Payment -->
            @if (order()?.payment) {
              <div
                class="bg-white rounded-xl shadow-sm border border-gray-100 p-5"
              >
                <h3 class="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
                  Paiement
                </h3>
                <p class="text-sm text-gray-900">
                  Montant :
                  {{ formatPrice(order()?.payment?.amount ?? 0) }}
                </p>
                <p class="text-sm text-gray-500">
                  Statut : {{ order()?.payment?.status }}
                </p>
              </div>
            }

            <!-- Chat link -->
            <a
              [routerLink]="['/pharmacy/chat', order()?.id]"
              class="block bg-white rounded-xl shadow-sm border border-gray-100 p-5 hover:bg-gray-50 transition-colors"
            >
              <div class="flex items-center justify-between">
                <div>
                  <h3 class="text-sm font-semibold text-gray-500 uppercase tracking-wider">
                    Chat
                  </h3>
                  <p class="text-sm text-gray-600 mt-1">
                    {{ order()?.messages?.length ?? 0 }} message(s)
                  </p>
                </div>
                <span class="text-gray-400">&rarr;</span>
              </div>
            </a>
          </div>
        </div>

        <!-- Refuse modal -->
        @if (showRefuseModal()) {
          <div
            class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          >
            <div class="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
              <h3 class="text-lg font-semibold text-gray-900 mb-4">
                Refuser la commande
              </h3>
              <p class="text-sm text-gray-500 mb-4">
                Un motif est obligatoire pour la traçabilité réglementaire.
              </p>
              <label for="refuse-reason" class="sr-only">Motif du refus</label>
              <textarea
                id="refuse-reason"
                [(ngModel)]="refuseReason"
                rows="3"
                placeholder="Ex: Ordonnance expirée, produit indisponible..."
                class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none resize-none"
              ></textarea>
              <div class="flex justify-end gap-3 mt-4">
                <button
                  (click)="showRefuseModal.set(false)"
                  class="px-4 py-2 text-sm text-gray-600 hover:text-gray-800"
                >
                  Annuler
                </button>
                <button
                  (click)="refuseOrder()"
                  [disabled]="refuseReason.length < 5 || actionLoading()"
                  class="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50 transition-colors"
                >
                  Confirmer le refus
                </button>
              </div>
            </div>
          </div>
        }
      }

      <!-- Error/Success toast -->
      @if (toastMessage()) {
        <div
          class="fixed bottom-6 right-6 px-4 py-3 rounded-lg shadow-lg text-sm font-medium z-50 animate-fade-in"
          [class]="
            toastType() === 'success'
              ? 'bg-green-600 text-white'
              : 'bg-red-600 text-white'
          "
        >
          {{ toastMessage() }}
        </div>
      }
    </div>
  `,
  styles: `
    @keyframes fade-in {
      from { opacity: 0; transform: translateY(10px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .animate-fade-in { animation: fade-in 0.3s ease-out; }
  `,
})
export class OrderDetailPage implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly ordersService = inject(PharmacyOrdersService);
  private readonly wsService = inject(WebSocketService);

  readonly order = signal<Order | null>(null);
  readonly isLoading = signal(true);
  readonly actionLoading = signal(false);
  readonly showRefuseModal = signal(false);
  readonly toastMessage = signal('');
  readonly toastType = signal<'success' | 'error'>('success');

  refuseReason = '';
  private priceChanges = new Map<string, number>();

  ngOnInit(): void {
    const orderId = this.route.snapshot.paramMap.get('id');
    if (orderId) {
      this.loadOrder(orderId);
      this.wsService.joinOrder(orderId);
      this.wsService.on('order-status', () => this.loadOrder(orderId));
    }
  }

  ngOnDestroy(): void {
    const orderId = this.order()?.id;
    if (orderId) {
      this.wsService.leaveOrder(orderId);
    }
    this.wsService.off('order-status');
  }

  private loadOrder(orderId: string): void {
    this.ordersService.getOrder(orderId).subscribe({
      next: (order) => {
        this.order.set(order);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.showToast('Commande introuvable', 'error');
      },
    });
  }

  acceptOrder(): void {
    const orderId = this.order()?.id;
    if (!orderId) return;

    this.actionLoading.set(true);
    this.ordersService.acceptOrder(orderId).subscribe({
      next: () => {
        this.loadOrder(orderId);
        this.actionLoading.set(false);
        this.showToast('Commande acceptée', 'success');
      },
      error: () => {
        this.actionLoading.set(false);
        this.showToast("Erreur lors de l'acceptation", 'error');
      },
    });
  }

  refuseOrder(): void {
    const orderId = this.order()?.id;
    if (!orderId || this.refuseReason.length < 5) return;

    this.actionLoading.set(true);
    this.ordersService.refuseOrder(orderId, this.refuseReason).subscribe({
      next: () => {
        this.showRefuseModal.set(false);
        this.loadOrder(orderId);
        this.actionLoading.set(false);
        this.showToast('Commande refusée', 'success');
      },
      error: () => {
        this.actionLoading.set(false);
        this.showToast('Erreur lors du refus', 'error');
      },
    });
  }

  readyOrder(): void {
    const orderId = this.order()?.id;
    if (!orderId) return;

    this.actionLoading.set(true);
    this.ordersService.readyOrder(orderId).subscribe({
      next: () => {
        this.loadOrder(orderId);
        this.actionLoading.set(false);
        this.showToast('Commande marquée comme prête', 'success');
      },
      error: () => {
        this.actionLoading.set(false);
        this.showToast("Erreur lors du changement d'état", 'error');
      },
    });
  }

  onPriceChange(item: OrderItem, event: Event): void {
    const input = event.target as HTMLInputElement;
    const newPrice = parseFloat(input.value);
    if (!isNaN(newPrice) && newPrice >= 0) {
      this.priceChanges.set(item.id, newPrice);
    }
  }

  hasPriceChanges(): boolean {
    return this.priceChanges.size > 0;
  }

  savePrices(): void {
    const orderId = this.order()?.id;
    if (!orderId || this.priceChanges.size === 0) return;

    const items = Array.from(this.priceChanges.entries()).map(
      ([id, unitPrice]) => ({ id, unitPrice }),
    );

    this.actionLoading.set(true);
    this.ordersService.setPrices(orderId, items).subscribe({
      next: () => {
        this.priceChanges.clear();
        this.loadOrder(orderId);
        this.actionLoading.set(false);
        this.showToast('Prix mis à jour', 'success');
      },
      error: () => {
        this.actionLoading.set(false);
        this.showToast('Erreur lors de la mise à jour des prix', 'error');
      },
    });
  }

  healthFormEntries(): Array<{ key: string; value: string }> {
    const data = this.order()?.healthFormData;
    if (!data) return [];
    return Object.entries(data).map(([key, value]) => ({
      key,
      value: String(value),
    }));
  }

  getClientName(): string {
    const ord = this.order();
    if (ord?.client) {
      const firstName = ord.client.firstName ?? '';
      const lastName = ord.client.lastName ?? '';
      const fullName = `${firstName} ${lastName}`.trim();
      return fullName || ord.client.user?.displayName || 'Client';
    }
    return 'Client';
  }

  getStatusLabel(status: string): string {
    return STATUS_LABELS[status as OrderStatus] ?? status;
  }

  getStatusClass(status: string): string {
    return STATUS_COLORS[status as OrderStatus] ?? 'bg-gray-100 text-gray-700';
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

  formatFullDate(dateStr: string): string {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.style.display = 'none';
    const parent = img.parentElement;
    if (parent) {
      parent.innerHTML =
        '<p class="text-sm text-gray-500 py-8">Image non disponible (lien expiré)</p>';
    }
  }

  private showToast(message: string, type: 'success' | 'error'): void {
    this.toastMessage.set(message);
    this.toastType.set(type);
    setTimeout(() => this.toastMessage.set(''), 3000);
  }
}
