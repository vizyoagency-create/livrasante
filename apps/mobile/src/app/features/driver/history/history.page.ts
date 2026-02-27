import { Component, inject, signal } from '@angular/core';
import { ViewWillEnter } from '@ionic/angular/standalone';
import { DatePipe } from '@angular/common';
import {
  IonContent,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonIcon,
  IonText,
  IonSpinner,
  IonInfiniteScroll,
  IonInfiniteScrollContent,
  IonSegment,
  IonSegmentButton,
  IonLabel,
  IonBadge,
  InfiniteScrollCustomEvent,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  timeOutline,
  storefrontOutline,
  locationOutline,
  cashOutline,
  checkmarkCircleOutline,
  closeCircleOutline,
} from 'ionicons/icons';
import { DriverService } from '../../../core/services/driver.service';
import { DriverOrderHistoryItem } from '../../../core/models/driver.models';

@Component({
  selector: 'app-driver-history',
  standalone: true,
  imports: [
    IonContent,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonIcon,
    IonText,
    IonSpinner,
    IonInfiniteScroll,
    IonInfiniteScrollContent,
    IonSegment,
    IonSegmentButton,
    IonLabel,
    IonBadge,
    DatePipe,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>Historique</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <div class="period-selector">
        <ion-segment [value]="selectedPeriod()" (ionChange)="onPeriodChange($event)">
          <ion-segment-button value="today">
            <ion-label>Aujourd'hui</ion-label>
          </ion-segment-button>
          <ion-segment-button value="week">
            <ion-label>Semaine</ion-label>
          </ion-segment-button>
          <ion-segment-button value="month">
            <ion-label>Mois</ion-label>
          </ion-segment-button>
        </ion-segment>
      </div>

      @if (isLoading() && orders().length === 0) {
        <div class="loading-center">
          <ion-spinner name="crescent"></ion-spinner>
        </div>
      } @else if (orders().length === 0) {
        <div class="empty-state">
          <div class="icon-circle">
            <ion-icon name="time-outline"></ion-icon>
          </div>
          <h2>Aucune livraison</h2>
          <ion-text color="medium">
            <p>Aucune livraison trouvée pour cette période.</p>
          </ion-text>
        </div>
      } @else {
        <div class="summary-card">
          <div class="summary-row">
            <span class="summary-label">Total gagné</span>
            <span class="summary-value">{{ totalEarned().toFixed(2) }} €</span>
          </div>
          <div class="summary-row">
            <span class="summary-label">Livraisons</span>
            <ion-badge color="secondary">{{ totalCount() }}</ion-badge>
          </div>
        </div>

        <div class="orders-list">
          @for (order of orders(); track order.id) {
            <div class="order-card">
              <div class="order-header">
                <span class="order-date">{{ order.createdAt | date:'dd/MM/yyyy HH:mm' }}</span>
                <ion-badge [color]="order.status === 'DELIVERED' ? 'success' : order.status === 'CANCELLED' ? 'danger' : 'warning'">
                  {{ getStatusLabel(order.status) }}
                </ion-badge>
              </div>
              <div class="order-route">
                <div class="route-point">
                  <ion-icon name="storefront-outline" color="primary"></ion-icon>
                  <span>{{ order.pharmacy.name }}</span>
                </div>
                <div class="route-arrow">↓</div>
                <div class="route-point">
                  <ion-icon name="location-outline" color="secondary"></ion-icon>
                  <span>{{ order.address.street }}, {{ order.address.city }}</span>
                </div>
              </div>
              <div class="order-footer">
                <div class="order-client">
                  {{ order.client.firstName }} {{ order.client.lastName }}
                </div>
                <div class="order-fee">
                  <ion-icon name="cash-outline"></ion-icon>
                  <div class="fee-amounts">
                    <span class="fee-main">{{ order.driverFee.toFixed(2) }} €</span>
                    <span class="fee-total">/ {{ order.deliveryFee.toFixed(2) }} €</span>
                  </div>
                </div>
              </div>
            </div>
          }
        </div>

        <ion-infinite-scroll (ionInfinite)="loadMore($event)" [disabled]="!hasMore()">
          <ion-infinite-scroll-content loadingSpinner="crescent"></ion-infinite-scroll-content>
        </ion-infinite-scroll>
      }
    </ion-content>
  `,
  styles: [
    `
      .period-selector {
        padding: 12px 16px 4px;
      }

      .loading-center {
        display: flex;
        justify-content: center;
        padding: 60px 0;
      }

      .empty-state {
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        padding: 60px 20px;
        gap: 16px;
      }

      .icon-circle {
        width: 80px;
        height: 80px;
        border-radius: 50%;
        background: rgba(37, 99, 235, 0.1);
        display: flex;
        align-items: center;
        justify-content: center;

        ion-icon {
          font-size: 40px;
          color: var(--ion-color-secondary);
        }
      }

      .empty-state h2 {
        font-size: 22px;
        font-weight: 700;
        margin: 8px 0 0;
      }

      .summary-card {
        margin: 12px 16px;
        padding: 16px;
        background: var(--ion-color-primary);
        border-radius: 14px;
        color: white;
      }

      .summary-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
      }

      .summary-row + .summary-row {
        margin-top: 8px;
      }

      .summary-label {
        font-size: 14px;
        opacity: 0.9;
      }

      .summary-value {
        font-size: 22px;
        font-weight: 700;
      }

      .orders-list {
        padding: 0 16px 16px;
      }

      .order-card {
        background: var(--ion-card-background, white);
        border-radius: 12px;
        padding: 14px 16px;
        margin-bottom: 10px;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
      }

      .order-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 10px;
      }

      .order-date {
        font-size: 13px;
        color: var(--ion-color-medium);
      }

      .order-route {
        padding: 4px 0;
      }

      .route-point {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 14px;

        ion-icon {
          font-size: 18px;
          flex-shrink: 0;
        }

        span {
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
      }

      .route-arrow {
        padding-left: 8px;
        color: var(--ion-color-medium);
        font-size: 12px;
        line-height: 1;
      }

      .order-footer {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-top: 10px;
        padding-top: 10px;
        border-top: 1px solid var(--ion-color-light);
      }

      .order-client {
        font-size: 13px;
        color: var(--ion-color-medium);
      }

      .order-fee {
        display: flex;
        align-items: center;
        gap: 4px;
        color: var(--ion-color-primary);

        ion-icon {
          font-size: 16px;
        }
      }

      .fee-amounts {
        display: flex;
        align-items: baseline;
        gap: 4px;
      }

      .fee-main {
        font-weight: 700;
        font-size: 15px;
      }

      .fee-total {
        font-size: 12px;
        color: var(--ion-color-medium);
        font-weight: 400;
      }
    `,
  ],
})
export class DriverHistoryPage implements ViewWillEnter {
  private readonly driverService = inject(DriverService);

  readonly orders = signal<DriverOrderHistoryItem[]>([]);
  readonly isLoading = signal(false);
  readonly selectedPeriod = signal('week');
  readonly totalEarned = signal(0);
  readonly totalCount = signal(0);
  readonly hasMore = signal(false);
  private currentPage = 1;

  constructor() {
    addIcons({
      timeOutline,
      storefrontOutline,
      locationOutline,
      cashOutline,
      checkmarkCircleOutline,
      closeCircleOutline,
    });
  }

  ionViewWillEnter(): void {
    this.loadHistory(true);
  }

  onPeriodChange(event: CustomEvent): void {
    this.selectedPeriod.set(event.detail.value);
    this.loadHistory(true);
  }

  loadHistory(reset = false): void {
    if (reset) {
      this.currentPage = 1;
      this.orders.set([]);
    }
    this.isLoading.set(true);

    this.driverService
      .getOrderHistory({
        status: 'DELIVERED',
        period: this.selectedPeriod(),
        page: this.currentPage,
        limit: 20,
      })
      .subscribe({
        next: (res) => {
          if (reset) {
            this.orders.set(res.data);
          } else {
            this.orders.update((prev) => [...prev, ...res.data]);
          }
          this.totalEarned.set(res.meta.totalEarned);
          this.totalCount.set(res.meta.total);
          this.hasMore.set(this.currentPage < res.meta.totalPages);
          this.isLoading.set(false);
        },
        error: () => {
          this.isLoading.set(false);
        },
      });
  }

  loadMore(event: InfiniteScrollCustomEvent): void {
    this.currentPage++;
    this.driverService
      .getOrderHistory({
        status: 'DELIVERED',
        period: this.selectedPeriod(),
        page: this.currentPage,
        limit: 20,
      })
      .subscribe({
        next: (res) => {
          this.orders.update((prev) => [...prev, ...res.data]);
          this.hasMore.set(this.currentPage < res.meta.totalPages);
          event.target.complete();
        },
        error: () => {
          event.target.complete();
        },
      });
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      DELIVERED: 'Livré',
      CANCELLED: 'Annulé',
      IN_DELIVERY: 'En cours',
      PICKED_UP: 'Récupéré',
      DRIVER_ASSIGNED: 'Assigné',
    };
    return labels[status] ?? status;
  }
}
