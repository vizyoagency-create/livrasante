import { Component, inject, signal, OnInit } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { Router } from '@angular/router';
import {
  IonContent,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonIcon,
  IonSpinner,
  IonBadge,
  IonRefresher,
  IonRefresherContent,
  ToastController,
  ViewWillEnter,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  storefrontOutline,
  timeOutline,
  refreshOutline,
  bagHandleOutline,
  chevronForwardOutline,
} from 'ionicons/icons';
import { switchMap } from 'rxjs';
import { OrderService } from '../../../core/services/order.service';
import { CartService } from '../../../core/services/cart.service';
import { PharmacyService } from '../../../core/services/pharmacy.service';
import {
  CartItem,
  OrderSummary,
  OrderStatus,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_COLORS,
} from '../../../core/models/order.models';

type FilterTab = 'all' | 'active' | 'done' | 'cancelled';

const ACTIVE_STATUSES: OrderStatus[] = [
  OrderStatus.CREATED,
  OrderStatus.PENDING_PHARMACY,
  OrderStatus.ACCEPTED,
  OrderStatus.READY,
  OrderStatus.DRIVER_ASSIGNED,
  OrderStatus.PICKED_UP,
  OrderStatus.IN_DELIVERY,
];

@Component({
  selector: 'app-client-orders',
  standalone: true,
  imports: [
    DatePipe,
    DecimalPipe,
    IonContent,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonIcon,
    IonSpinner,
    IonBadge,
    IonRefresher,
    IonRefresherContent,
  ],
  template: `
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>Mes commandes</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <ion-refresher slot="fixed" (ionRefresh)="onRefresh($event)">
        <ion-refresher-content />
      </ion-refresher>

      <!-- Filter tabs -->
      <div class="filter-tabs">
        @for (tab of tabs; track tab.key) {
          <button
            class="tab-btn"
            [class.active]="activeTab() === tab.key"
            (click)="switchTab(tab.key)"
          >
            {{ tab.label }}
            @if (tab.key === 'active' && activeCount() > 0) {
              <span class="count-badge">{{ activeCount() }}</span>
            }
          </button>
        }
      </div>

      <!-- Loading -->
      @if (isLoading()) {
        <div class="loading-center">
          <ion-spinner name="crescent" color="primary" />
        </div>
      }

      <!-- Orders list -->
      <div class="orders-list">
        @for (order of filteredOrders(); track order.id) {
          <div class="order-card" role="button" tabindex="0" (click)="goToDetail(order.id)" (keyup.enter)="goToDetail(order.id)">
            <div class="card-header">
              <div class="pharmacy-info">
                <ion-icon name="storefront-outline" color="primary" />
                <strong>{{ order.pharmacy.name }}</strong>
              </div>
              <ion-badge [color]="getStatusColor(order.status)">
                {{ getStatusLabel(order.status) }}
              </ion-badge>
            </div>

            <div class="card-body">
              <div class="card-row">
                <span class="label"><ion-icon name="time-outline" /> {{ order.createdAt | date:'dd/MM/yyyy à HH:mm' }}</span>
              </div>
              <div class="card-row">
                <span class="label"><ion-icon name="bag-handle-outline" /> {{ order.items.length }} article{{ order.items.length > 1 ? 's' : '' }}</span>
                <strong class="amount">{{ (order.totalAmount + order.deliveryFee + order.platformFee) | number:'1.2-2' }} €</strong>
              </div>
            </div>

            <div class="card-footer">
              @if (isDelivered(order)) {
                <button class="reorder-btn" (click)="reorder(order, $event)">
                  <ion-icon name="refresh-outline" /> Re-commander
                </button>
              }
              <ion-icon name="chevron-forward-outline" color="medium" class="arrow" />
            </div>
          </div>
        }

        @if (!isLoading() && filteredOrders().length === 0) {
          <div class="empty-state">
            <ion-icon name="bag-handle-outline" />
            <p>Aucune commande {{ emptyLabel() }}</p>
          </div>
        }
      </div>

      <!-- Load more -->
      @if (hasMore()) {
        <div class="load-more">
          <button class="load-more-btn" (click)="loadMore()" [disabled]="isLoadingMore()">
            @if (isLoadingMore()) {
              <ion-spinner name="dots" />
            } @else {
              Voir plus
            }
          </button>
        </div>
      }
    </ion-content>
  `,
  styles: [`
    .filter-tabs {
      display: flex; gap: 0; border-bottom: 2px solid var(--ion-color-light-shade);
      padding: 0 1rem; background: #fff;
    }
    .tab-btn {
      flex: 1; padding: 12px 8px; border: none; background: none;
      font-size: 0.85rem; font-weight: 500; color: var(--ion-color-medium);
      cursor: pointer; position: relative; display: flex; align-items: center;
      justify-content: center; gap: 4px;
    }
    .tab-btn.active {
      color: var(--ion-color-primary); font-weight: 700;
    }
    .tab-btn.active::after {
      content: ''; position: absolute; bottom: -2px; left: 0; right: 0;
      height: 2px; background: var(--ion-color-primary);
    }
    .count-badge {
      background: var(--ion-color-danger); color: #fff;
      border-radius: 10px; padding: 1px 6px; font-size: 0.7rem;
      font-weight: 700;
    }

    .loading-center { display: flex; justify-content: center; padding: 3rem 0; }

    .orders-list { padding: 0.75rem; }

    .order-card {
      background: #fff; border-radius: 12px; padding: 1rem;
      margin-bottom: 0.75rem; cursor: pointer;
      box-shadow: 0 1px 3px rgba(0,0,0,0.08);
      transition: transform 0.1s;
    }
    .order-card:active { transform: scale(0.98); }

    .card-header {
      display: flex; justify-content: space-between; align-items: center;
      margin-bottom: 0.5rem;
    }
    .pharmacy-info {
      display: flex; align-items: center; gap: 6px; font-size: 0.95rem;
    }

    .card-body { margin-bottom: 0.5rem; }
    .card-row {
      display: flex; justify-content: space-between; align-items: center;
      padding: 2px 0;
    }
    .label {
      display: flex; align-items: center; gap: 4px;
      color: var(--ion-color-medium); font-size: 0.85rem;
    }
    .amount { font-size: 1rem; color: var(--ion-color-dark); }

    .card-footer {
      display: flex; justify-content: space-between; align-items: center;
      border-top: 1px solid var(--ion-color-light-shade);
      padding-top: 0.5rem; margin-top: 0.25rem;
    }
    .reorder-btn {
      display: flex; align-items: center; gap: 4px;
      background: none; border: 1px solid var(--ion-color-primary);
      color: var(--ion-color-primary); border-radius: 8px;
      padding: 6px 12px; font-size: 0.8rem; font-weight: 600;
      cursor: pointer;
    }
    .arrow { margin-left: auto; font-size: 1.2rem; }

    .empty-state {
      text-align: center; padding: 3rem 1rem; color: var(--ion-color-medium);
    }
    .empty-state ion-icon { font-size: 3rem; margin-bottom: 0.5rem; display: block; }
    .empty-state p { margin: 0; }

    .load-more { text-align: center; padding: 1rem 0 2rem; }
    .load-more-btn {
      background: var(--ion-color-light); border: none; border-radius: 8px;
      padding: 10px 24px; font-size: 0.9rem; color: var(--ion-color-primary);
      font-weight: 600; cursor: pointer;
    }
  `],
})
export class OrdersPage implements OnInit, ViewWillEnter {
  private readonly router = inject(Router);
  private readonly orderService = inject(OrderService);
  private readonly cartService = inject(CartService);
  private readonly pharmacyService = inject(PharmacyService);
  private readonly toastCtrl = inject(ToastController);

  readonly tabs: { key: FilterTab; label: string }[] = [
    { key: 'all', label: 'Toutes' },
    { key: 'active', label: 'En cours' },
    { key: 'done', label: 'Terminées' },
    { key: 'cancelled', label: 'Annulées' },
  ];

  readonly orders = signal<OrderSummary[]>([]);
  readonly activeTab = signal<FilterTab>('all');
  readonly isLoading = signal(true);
  readonly isLoadingMore = signal(false);
  readonly currentPage = signal(1);
  readonly totalPages = signal(1);

  readonly filteredOrders = signal<OrderSummary[]>([]);
  readonly activeCount = signal(0);
  readonly hasMore = signal(false);

  constructor() {
    addIcons({
      storefrontOutline,
      timeOutline,
      refreshOutline,
      bagHandleOutline,
      chevronForwardOutline,
    });
  }

  ngOnInit(): void {
    this.loadOrders();
  }

  ionViewWillEnter(): void {
    // Reload orders every time the tab becomes active
    this.loadOrders();
  }

  switchTab(tab: FilterTab): void {
    this.activeTab.set(tab);
    this.applyFilter();
  }

  goToDetail(id: string): void {
    this.router.navigate(['/client/order', id]);
  }

  isDelivered(order: OrderSummary): boolean {
    return order.status === OrderStatus.DELIVERED;
  }

  getStatusLabel(status: OrderStatus): string {
    return ORDER_STATUS_LABELS[status];
  }

  getStatusColor(status: OrderStatus): string {
    return ORDER_STATUS_COLORS[status];
  }

  emptyLabel(): string {
    const labels: Record<FilterTab, string> = {
      all: '',
      active: 'en cours',
      done: 'terminée',
      cancelled: 'annulée',
    };
    return labels[this.activeTab()];
  }

  reorder(order: OrderSummary, event: Event): void {
    event.stopPropagation();

    // Pre-fill cart with original order items, then navigate to wizard
    this.cartService.clear();
    for (const item of order.items) {
      const cartItem: CartItem = {
        productId: item.productId || '',
        name: item.label,
        price: item.unitPrice,
        quantity: item.quantity,
        imageUrl: null,
      };
      this.cartService.addItem(cartItem, order.pharmacy.id);
    }

    // Pre-select the pharmacy, then navigate to the order wizard
    this.pharmacyService.findById(order.pharmacy.id).pipe(
      switchMap(() => {
        this.showToast('Panier pré-rempli — finalisez votre commande', 'success');
        return this.router.navigate(['/client/order/new']);
      }),
    ).subscribe({
      error: () => this.showToast('Impossible de re-commander', 'danger'),
    });
  }

  onRefresh(event: CustomEvent): void {
    this.currentPage.set(1);
    this.orderService.findMyOrders({ page: 1, limit: 20 }).subscribe({
      next: (result) => {
        this.orders.set(result.data);
        this.totalPages.set(result.meta.totalPages);
        this.applyFilter();
        (event.target as HTMLIonRefresherElement).complete();
      },
      error: () => {
        (event.target as HTMLIonRefresherElement).complete();
      },
    });
  }

  loadMore(): void {
    const nextPage = this.currentPage() + 1;
    this.isLoadingMore.set(true);
    this.orderService.findMyOrders({ page: nextPage, limit: 20 }).subscribe({
      next: (result) => {
        this.orders.update((prev) => [...prev, ...result.data]);
        this.currentPage.set(nextPage);
        this.totalPages.set(result.meta.totalPages);
        this.applyFilter();
        this.isLoadingMore.set(false);
      },
      error: () => this.isLoadingMore.set(false),
    });
  }

  private loadOrders(): void {
    this.isLoading.set(true);
    this.orderService.findMyOrders({ page: 1, limit: 20 }).subscribe({
      next: (result) => {
        this.orders.set(result.data);
        this.totalPages.set(result.meta.totalPages);
        this.applyFilter();
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false),
    });
  }

  private applyFilter(): void {
    const all = this.orders();
    const tab = this.activeTab();

    this.activeCount.set(
      all.filter((o) => ACTIVE_STATUSES.includes(o.status)).length,
    );
    this.hasMore.set(this.currentPage() < this.totalPages());

    if (tab === 'all') {
      this.filteredOrders.set(all);
    } else if (tab === 'active') {
      this.filteredOrders.set(all.filter((o) => ACTIVE_STATUSES.includes(o.status)));
    } else if (tab === 'done') {
      this.filteredOrders.set(all.filter((o) => o.status === OrderStatus.DELIVERED));
    } else {
      this.filteredOrders.set(
        all.filter((o) => o.status === OrderStatus.CANCELLED || o.status === OrderStatus.REFUSED),
      );
    }
  }

  private async showToast(message: string, color: string): Promise<void> {
    const toast = await this.toastCtrl.create({
      message,
      duration: 3000,
      color,
      position: 'bottom',
    });
    await toast.present();
  }
}
