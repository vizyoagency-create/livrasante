import { Component, inject, signal, OnInit, OnDestroy, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import {
  IonContent,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonIcon,
  IonSpinner,
  IonBadge,
  IonSearchbar,
  IonRefresher,
  IonRefresherContent,
  ViewWillEnter,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  locationOutline,
  storefront,
  callOutline,
  navigateOutline,
  timeOutline,
  searchOutline,
  refreshOutline,
  alertCircleOutline,
  personCircleOutline,
  homeOutline,
  locateOutline,
  chevronDownOutline,
  bagHandleOutline,
  chevronForwardOutline,
} from 'ionicons/icons';
import { AuthService } from '../../../core/services/auth.service';
import { PharmacyService } from '../../../core/services/pharmacy.service';
import { ClientService } from '../../../core/services/client.service';
import {
  GeolocationService,
  GeoPosition,
} from '../../../core/services/geolocation.service';
import { OrderService } from '../../../core/services/order.service';
import { WebSocketService } from '../../../core/services/websocket.service';
import { PharmacyNearby } from '../../../core/models/pharmacy.models';
import { Address } from '../../../core/models/client.models';
import {
  OrderSummary,
  OrderStatus,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_COLORS,
} from '../../../core/models/order.models';
import { environment } from '../../../../environments/environment';

const ACTIVE_STATUSES = new Set<OrderStatus>([
  OrderStatus.CREATED,
  OrderStatus.PENDING_PHARMACY,
  OrderStatus.ACCEPTED,
  OrderStatus.READY,
  OrderStatus.DRIVER_ASSIGNED,
  OrderStatus.PICKED_UP,
  OrderStatus.IN_DELIVERY,
]);

@Component({
  selector: 'app-client-home',
  standalone: true,
  imports: [
    FormsModule,
    IonContent,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonIcon,
    IonSpinner,
    IonBadge,
    IonSearchbar,
    IonRefresher,
    IonRefresherContent,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>
          <div class="toolbar-title">
            <ion-icon name="storefront"></ion-icon>
            <span>LivraSanté</span>
          </div>
        </ion-title>
        <button slot="end" class="profile-btn" (click)="goToProfile()">
          <ion-icon name="person-circle-outline"></ion-icon>
        </button>
      </ion-toolbar>
    </ion-header>

    <ion-content [fullscreen]="true">
      <ion-refresher slot="fixed" (ionRefresh)="onRefresh($event)">
        <ion-refresher-content></ion-refresher-content>
      </ion-refresher>

      <div class="home-content">
        <!-- Greeting -->
        <div class="greeting">
          <h1>Bonjour{{ userName() ? ', ' + userName() : '' }} 👋</h1>
          <p>Trouvez votre pharmacie à proximité</p>
        </div>

        <!-- Active Orders -->
        @if (activeOrders().length > 0) {
          <div class="active-orders-section">
            <div class="section-header">
              <div class="section-title-row">
                <ion-icon name="bag-handle-outline"></ion-icon>
                <h2>Commandes en cours</h2>
                <ion-badge color="primary">{{ activeOrdersCount() }}</ion-badge>
              </div>
              @if (activeOrdersCount() > 3) {
                <button class="see-all-btn" (click)="goToOrders()">
                  Voir tout
                  <ion-icon name="chevron-forward-outline"></ion-icon>
                </button>
              }
            </div>

            <div class="active-orders-list">
              @for (order of activeOrders().slice(0, 3); track order.id) {
                <button
                  class="active-order-card"
                  [class.delivery]="order.status === 'IN_DELIVERY'"
                  (click)="openOrder(order.id)"
                >
                  <div class="order-card-content">
                    <div class="order-card-top">
                      <span class="order-pharmacy">{{ order.pharmacy.name }}</span>
                      <ion-badge [color]="getStatusColor(order.status)">
                        {{ getStatusLabel(order.status) }}
                      </ion-badge>
                    </div>
                    <div class="order-card-details">
                      <span class="order-items-count">
                        {{ order.items.length }} article{{ order.items.length !== 1 ? 's' : '' }}
                      </span>
                      <span class="order-separator">·</span>
                      <span class="order-total">{{ formatPrice(order.totalAmount) }} €</span>
                      <span class="order-separator">·</span>
                      <span class="order-date">{{ formatOrderDate(order.createdAt) }}</span>
                    </div>
                  </div>
                  <ion-icon name="chevron-forward-outline" class="order-card-arrow"></ion-icon>
                </button>
              }
            </div>
          </div>
        }

        <!-- Address Selector -->
        <div class="address-selector">
          <div class="address-chips">
            <button
              class="address-chip"
              [class.active]="selectedSource() === 'gps'"
              (click)="selectGps()"
            >
              <ion-icon name="locate-outline"></ion-icon>
              <span>Ma position</span>
            </button>
            @for (addr of addresses(); track addr.id) {
              <button
                class="address-chip"
                [class.active]="selectedSource() === addr.id"
                (click)="selectAddress(addr)"
              >
                <ion-icon name="home-outline"></ion-icon>
                <span>{{ addr.label }}</span>
              </button>
            }
          </div>
        </div>

        <!-- Location Info -->
        <div class="location-bar">
          <ion-icon name="location-outline" color="primary"></ion-icon>
          @if (geoLoading()) {
            <span class="location-text">Localisation en cours...</span>
            <ion-spinner name="dots" color="primary"></ion-spinner>
          } @else if (position()) {
            <span class="location-text">
              {{ locationLabel() }} — {{ pharmacyCount() }} pharmacie{{ pharmacyCount() !== 1 ? 's' : '' }}
              dans un rayon de {{ radiusKm() }} km
            </span>
          } @else {
            <span class="location-text">Position non disponible</span>
            <button class="retry-btn" (click)="requestLocation()">
              <ion-icon name="refresh-outline"></ion-icon>
            </button>
          }
        </div>

        <!-- Search -->
        <ion-searchbar
          mode="md"
          placeholder="Rechercher une pharmacie..."
          [debounce]="400"
          (ionInput)="onSearchChange($event)"
          class="pharmacy-search"
        ></ion-searchbar>

        <!-- Permission Denied Banner -->
        @if (permissionDenied() && !position()) {
          <div class="info-banner">
            <ion-icon name="alert-circle-outline"></ion-icon>
            <div>
              <strong>Géolocalisation désactivée</strong>
              <p>Activez la localisation pour voir les pharmacies proches.</p>
            </div>
          </div>
        }

        <!-- Loading -->
        @if (isLoading()) {
          <div class="loading-container">
            <ion-spinner name="crescent" color="primary"></ion-spinner>
          </div>
        }

        <!-- Pharmacy List -->
        @if (!isLoading() && pharmacies().length > 0) {
          <div class="pharmacy-list">
            @for (pharmacy of pharmacies(); track pharmacy.id) {
              <button class="pharmacy-card" (click)="openPharmacy(pharmacy)">
                <div class="pharmacy-main">
                  <div class="pharmacy-icon">
                    <ion-icon name="storefront"></ion-icon>
                  </div>
                  <div class="pharmacy-info">
                    <div class="pharmacy-name-row">
                      <h3>{{ pharmacy.name }}</h3>
                      @if (pharmacy.isOnline) {
                        <ion-badge color="success">Ouvert</ion-badge>
                      } @else {
                        <ion-badge color="medium">Fermé</ion-badge>
                      }
                    </div>
                    <p class="pharmacy-address">
                      {{ pharmacy.address }}, {{ pharmacy.postalCode }} {{ pharmacy.city }}
                    </p>
                    <div class="pharmacy-meta">
                      <span class="distance">
                        <ion-icon name="navigate-outline"></ion-icon>
                        {{ formatDistance(pharmacy.distance) }}
                      </span>
                      @if (pharmacy.phone) {
                        <span class="phone">
                          <ion-icon name="call-outline"></ion-icon>
                          {{ pharmacy.phone }}
                        </span>
                      }
                    </div>
                  </div>
                </div>
              </button>
            }
          </div>
        }

        <!-- Empty State -->
        @if (!isLoading() && pharmacies().length === 0 && position()) {
          <div class="empty-state">
            <ion-icon name="storefront"></ion-icon>
            <h3>Aucune pharmacie trouvée</h3>
            <p>
              @if (searchTerm()) {
                Aucun résultat pour "{{ searchTerm() }}"
              } @else {
                Aucune pharmacie à proximité dans un rayon de {{ radiusKm() }} km
              }
            </p>
          </div>
        }
      </div>
    </ion-content>
  `,
  styles: [
    `
      .toolbar-title {
        display: flex;
        align-items: center;
        gap: 8px;

        ion-icon {
          font-size: 22px;
          color: var(--ion-color-primary);
        }

        span {
          font-weight: 700;
          font-size: 20px;
        }
      }

      .profile-btn {
        background: none;
        border: none;
        padding: 8px 16px;
        cursor: pointer;

        ion-icon {
          font-size: 28px;
          color: var(--ion-color-primary);
        }
      }

      .home-content {
        padding: 0 16px 40px;
      }

      /* ─── Greeting ───────────────────── */
      .greeting {
        padding: 16px 0 8px;

        h1 {
          font-size: 24px;
          font-weight: 700;
          margin: 0 0 4px;
          color: var(--ion-text-color);
        }

        p {
          font-size: 15px;
          color: var(--ion-color-medium);
          margin: 0;
        }
      }

      /* ─── Active Orders ────────────── */
      .active-orders-section {
        margin: 12px 0;
        padding: 14px;
        background: #f0faf4;
        border-radius: 16px;
      }

      .section-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 10px;
      }

      .section-title-row {
        display: flex;
        align-items: center;
        gap: 8px;

        ion-icon {
          font-size: 20px;
          color: var(--ion-color-primary);
        }

        h2 {
          margin: 0;
          font-size: 16px;
          font-weight: 700;
          color: var(--ion-text-color);
        }

        ion-badge {
          font-size: 11px;
          font-weight: 700;
          padding: 2px 8px;
          border-radius: 10px;
        }
      }

      .see-all-btn {
        display: flex;
        align-items: center;
        gap: 2px;
        background: none;
        border: none;
        font-family: inherit;
        font-size: 13px;
        font-weight: 600;
        color: var(--ion-color-primary);
        cursor: pointer;
        padding: 4px 0;

        ion-icon {
          font-size: 16px;
        }
      }

      .active-orders-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .active-order-card {
        width: 100%;
        display: flex;
        align-items: center;
        gap: 12px;
        background: white;
        border: 1.5px solid #e5e7eb;
        border-left: 4px solid var(--ion-color-primary);
        border-radius: 12px;
        padding: 12px 14px;
        cursor: pointer;
        text-align: left;
        font-family: inherit;
        transition: border-color 0.2s, box-shadow 0.2s;

        &:active {
          box-shadow: 0 2px 8px rgba(27, 122, 74, 0.12);
        }

        &.delivery {
          border-left-color: var(--ion-color-secondary);
          background: linear-gradient(135deg, #eff6ff 0%, #ffffff 50%);
        }
      }

      .order-card-content {
        flex: 1;
        min-width: 0;
      }

      .order-card-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 4px;
      }

      .order-pharmacy {
        font-size: 14px;
        font-weight: 600;
        color: var(--ion-text-color);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .order-card-top ion-badge {
        font-size: 10px;
        font-weight: 600;
        padding: 2px 8px;
        border-radius: 6px;
        flex-shrink: 0;
      }

      .order-card-details {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 12px;
        color: var(--ion-color-medium);
        flex-wrap: wrap;
      }

      .order-separator {
        color: #d1d5db;
      }

      .order-total {
        font-weight: 600;
        color: var(--ion-text-color);
      }

      .order-card-arrow {
        font-size: 18px;
        color: #d1d5db;
        flex-shrink: 0;
      }

      /* ─── Address Selector ─────────── */
      .address-selector {
        margin: 12px 0 4px;
      }

      .address-chips {
        display: flex;
        gap: 8px;
        overflow-x: auto;
        padding: 2px 0;
        -webkit-overflow-scrolling: touch;

        &::-webkit-scrollbar {
          display: none;
        }
      }

      .address-chip {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 8px 14px;
        border-radius: 20px;
        border: 1.5px solid #e5e7eb;
        background: white;
        font-family: inherit;
        font-size: 13px;
        font-weight: 500;
        color: var(--ion-color-medium);
        white-space: nowrap;
        cursor: pointer;
        transition: all 0.2s;
        flex-shrink: 0;

        ion-icon {
          font-size: 16px;
        }

        &.active {
          border-color: var(--ion-color-primary);
          background: #f0faf4;
          color: var(--ion-color-primary);
          font-weight: 600;
        }
      }

      /* ─── Location Bar ───────────────── */
      .location-bar {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 12px 16px;
        background: #f0faf4;
        border-radius: 12px;
        margin: 12px 0;

        > ion-icon {
          font-size: 20px;
          flex-shrink: 0;
        }

        ion-spinner {
          width: 16px;
          height: 16px;
        }
      }

      .location-text {
        flex: 1;
        font-size: 14px;
        color: var(--ion-text-color);
      }

      .retry-btn {
        background: none;
        border: none;
        padding: 4px;
        cursor: pointer;

        ion-icon {
          font-size: 20px;
          color: var(--ion-color-primary);
        }
      }

      /* ─── Search ─────────────────────── */
      .pharmacy-search {
        --border-radius: 12px;
        --background: #f9fafb;
        --box-shadow: none;
        padding: 0;
        margin: 8px 0 16px;
      }

      /* ─── Info Banner ────────────────── */
      .info-banner {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        padding: 14px 16px;
        background: #fff7ed;
        border: 1px solid #fed7aa;
        border-radius: 12px;
        margin-bottom: 16px;

        > ion-icon {
          font-size: 22px;
          color: #f59e0b;
          flex-shrink: 0;
          margin-top: 2px;
        }

        strong {
          font-size: 14px;
          color: var(--ion-text-color);
        }

        p {
          font-size: 13px;
          color: var(--ion-color-medium);
          margin: 4px 0 0;
        }
      }

      /* ─── Loading ────────────────────── */
      .loading-container {
        display: flex;
        justify-content: center;
        padding: 48px 0;
      }

      /* ─── Pharmacy List ──────────────── */
      .pharmacy-list {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .pharmacy-card {
        width: 100%;
        background: white;
        border: 1.5px solid #e5e7eb;
        border-radius: 16px;
        padding: 16px;
        cursor: pointer;
        text-align: left;
        font-family: inherit;
        transition: border-color 0.2s, box-shadow 0.2s;

        &:active {
          border-color: var(--ion-color-primary);
          box-shadow: 0 2px 8px rgba(27, 122, 74, 0.1);
        }
      }

      .pharmacy-main {
        display: flex;
        gap: 14px;
      }

      .pharmacy-icon {
        width: 48px;
        height: 48px;
        border-radius: 14px;
        background: #f0faf4;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;

        ion-icon {
          font-size: 24px;
          color: var(--ion-color-primary);
        }
      }

      .pharmacy-info {
        flex: 1;
        min-width: 0;
      }

      .pharmacy-name-row {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 4px;

        h3 {
          margin: 0;
          font-size: 16px;
          font-weight: 600;
          color: var(--ion-text-color);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        ion-badge {
          font-size: 11px;
          font-weight: 600;
          padding: 3px 8px;
          border-radius: 6px;
          flex-shrink: 0;
        }
      }

      .pharmacy-address {
        font-size: 13px;
        color: var(--ion-color-medium);
        margin: 0 0 8px;
        line-height: 1.4;
      }

      .pharmacy-meta {
        display: flex;
        align-items: center;
        gap: 16px;
      }

      .distance,
      .phone {
        display: flex;
        align-items: center;
        gap: 4px;
        font-size: 13px;
        color: var(--ion-color-medium);

        ion-icon {
          font-size: 15px;
        }
      }

      .distance {
        color: var(--ion-color-primary);
        font-weight: 600;
      }

      /* ─── Empty State ────────────────── */
      .empty-state {
        text-align: center;
        padding: 48px 24px;

        > ion-icon {
          font-size: 56px;
          color: #d1d5db;
          margin-bottom: 16px;
        }

        h3 {
          font-size: 18px;
          font-weight: 600;
          margin: 0 0 8px;
          color: var(--ion-text-color);
        }

        p {
          font-size: 14px;
          color: var(--ion-color-medium);
          margin: 0;
        }
      }
    `,
  ],
})
export class HomePage implements OnInit, OnDestroy, ViewWillEnter {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly pharmacyService = inject(PharmacyService);
  private readonly clientService = inject(ClientService);
  private readonly geoService = inject(GeolocationService);
  private readonly orderService = inject(OrderService);
  private readonly wsService = inject(WebSocketService);

  private statusSub?: Subscription;

  readonly activeOrders = signal<OrderSummary[]>([]);
  readonly activeOrdersCount = computed(() => this.activeOrders().length);

  readonly pharmacies = this.pharmacyService.pharmacies;
  readonly position = this.geoService.position;
  readonly geoLoading = this.geoService.isLoading;
  readonly permissionDenied = this.geoService.permissionDenied;
  readonly isLoading = signal(false);
  readonly searchTerm = signal('');
  readonly addresses = this.clientService.addresses;
  readonly selectedSource = signal<'gps' | string>('gps');

  readonly pharmacyCount = computed(() => this.pharmacies().length);
  readonly radiusKm = signal(5);

  readonly userName = computed(() => {
    const user = this.authService.currentUser();
    if (!user) return '';
    if (user.firstName) return user.firstName;
    return user.displayName.split(' ')[0];
  });

  readonly locationLabel = computed(() => {
    const source = this.selectedSource();
    if (source === 'gps') return 'GPS';
    const addr = this.addresses().find((a) => a.id === source);
    return addr ? addr.label : '';
  });

  constructor() {
    addIcons({
      locationOutline,
      storefront,
      callOutline,
      navigateOutline,
      timeOutline,
      searchOutline,
      refreshOutline,
      alertCircleOutline,
      personCircleOutline,
      homeOutline,
      locateOutline,
      chevronDownOutline,
      bagHandleOutline,
      chevronForwardOutline,
    });
  }

  ngOnInit(): void {
    this.clientService.getAddresses().subscribe();
    this.requestLocation();
    this.loadActiveOrders();
    this.wsService.connect();

    // Real-time status updates → reload active orders
    this.statusSub = this.wsService.orderStatus$.subscribe(() => {
      this.loadActiveOrders();
    });
  }

  ionViewWillEnter(): void {
    // Reload active orders every time the tab becomes active
    this.loadActiveOrders();
  }

  async requestLocation(): Promise<void> {
    const pos = await this.geoService.getCurrentPosition();
    if (pos) {
      this.loadPharmacies(pos);
    } else {
      this.fallbackToDefaultAddress();
    }
  }

  onSearchChange(event: CustomEvent): void {
    const value = (event.detail?.value as string) || '';
    this.searchTerm.set(value);
    const pos = this.position();
    if (pos) {
      this.loadPharmacies(pos, value);
    }
  }

  onRefresh(event: CustomEvent): void {
    this.loadActiveOrders();
    const pos = this.position();
    if (pos) {
      this.pharmacyService
        .findNearby(pos.lat, pos.lng, {
          radius: this.radiusKm() * 1000,
          search: this.searchTerm() || undefined,
        })
        .subscribe({
          next: () => (event.target as HTMLIonRefresherElement).complete(),
          error: () => (event.target as HTMLIonRefresherElement).complete(),
        });
    } else {
      (event.target as HTMLIonRefresherElement).complete();
    }
  }

  openPharmacy(pharmacy: PharmacyNearby): void {
    this.router.navigate(['/client/pharmacy', pharmacy.id]);
  }

  goToProfile(): void {
    this.router.navigate(['/client/profile']);
  }

  goToOrders(): void {
    this.router.navigate(['/client/orders']);
  }

  openOrder(orderId: string): void {
    this.router.navigate(['/client/order', orderId]);
  }

  getStatusLabel(status: OrderStatus): string {
    return ORDER_STATUS_LABELS[status] || status;
  }

  getStatusColor(status: OrderStatus): string {
    return ORDER_STATUS_COLORS[status] || 'medium';
  }

  formatPrice(amount: number): string {
    return amount.toFixed(2);
  }

  formatOrderDate(dateStr: string): string {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return "À l'instant";
    if (diffMins < 60) return `Il y a ${diffMins} min`;

    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `Il y a ${diffHours}h`;

    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) return 'Hier';
    if (diffDays < 7) return `Il y a ${diffDays}j`;

    return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  }

  selectGps(): void {
    this.selectedSource.set('gps');
    this.requestLocation();
  }

  selectAddress(addr: Address): void {
    this.selectedSource.set(addr.id);
    if (this.hasValidCoords(addr.lat, addr.lng)) {
      this.geoService.setManualPosition(addr.lat, addr.lng);
      this.loadPharmacies({ lat: addr.lat, lng: addr.lng }, this.searchTerm() || undefined, false);
    }
  }

  formatDistance(meters: number): string {
    return this.pharmacyService.formatDistance(meters);
  }

  ngOnDestroy(): void {
    this.statusSub?.unsubscribe();
  }

  private loadActiveOrders(): void {
    this.orderService.findMyOrders({ limit: 10 }).subscribe({
      next: (result) => {
        const active = result.data.filter((o) => ACTIVE_STATUSES.has(o.status));
        this.activeOrders.set(active);
        // Join WebSocket rooms for real-time status updates
        for (const order of active) {
          this.wsService.joinOrder(order.id);
        }
      },
    });
  }

  private loadPharmacies(pos: GeoPosition, search?: string, tryFallback = true): void {
    this.isLoading.set(true);
    this.pharmacyService
      .findNearby(pos.lat, pos.lng, {
        radius: this.radiusKm() * 1000,
        search: search || undefined,
      })
      .subscribe({
        next: () => {
          this.isLoading.set(false);
          if (tryFallback && this.pharmacies().length === 0 && !search) {
            this.fallbackToDefaultAddress();
          }
        },
        error: () => this.isLoading.set(false),
      });
  }

  private fallbackToDefaultAddress(): void {
    this.clientService.getAddresses().subscribe({
      next: (addresses) => {
        const defaultAddr = addresses.find((a) => a.isDefault) || addresses[0];
        if (defaultAddr && this.hasValidCoords(defaultAddr.lat, defaultAddr.lng)) {
          this.geoService.setManualPosition(defaultAddr.lat, defaultAddr.lng);
          this.loadPharmaciesWithDevFallback(
            { lat: defaultAddr.lat, lng: defaultAddr.lng },
          );
          return;
        }
        this.useDevFallback();
      },
      error: () => this.useDevFallback(),
    });
  }

  private loadPharmaciesWithDevFallback(pos: GeoPosition): void {
    this.isLoading.set(true);
    this.pharmacyService
      .findNearby(pos.lat, pos.lng, {
        radius: this.radiusKm() * 1000,
      })
      .subscribe({
        next: () => {
          this.isLoading.set(false);
          if (this.pharmacies().length === 0) {
            this.useDevFallback();
          }
        },
        error: () => {
          this.isLoading.set(false);
          this.useDevFallback();
        },
      });
  }

  private hasValidCoords(lat: number, lng: number): boolean {
    return lat !== 0 && lng !== 0 && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  }

  private useDevFallback(): void {
    const devPos = environment.defaultDevPosition;
    if (devPos) {
      this.geoService.setManualPosition(devPos.lat, devPos.lng);
      this.loadPharmacies(devPos, undefined, false);
    }
  }
}
