import {
  Component,
  inject,
  signal,
  OnInit,
  OnDestroy,
  computed,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import {
  IonContent,
  IonIcon,
  IonSpinner,
  IonRefresher,
  IonRefresherContent,
  ViewWillEnter,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  locationOutline,
  searchOutline,
  refreshOutline,
  alertCircleOutline,
  homeOutline,
  locateOutline,
  bagHandleOutline,
  chevronForwardOutline,
  closeCircleOutline,
} from 'ionicons/icons';
import { IconComponent } from '@livrasante/ui';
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
} from '../../../core/models/order.models';
import { environment } from '../../../../environments/environment';
import {
  LsSectionComponent,
  LsStatusBadgeComponent,
  LsEmptyStateComponent,
  PharmacyCardComponent,
} from '../../../shared/components';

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
    IonIcon,
    IonSpinner,
    IonRefresher,
    IonRefresherContent,
    IconComponent,
    LsSectionComponent,
    LsStatusBadgeComponent,
    LsEmptyStateComponent,
    PharmacyCardComponent,
  ],
  template: `
    <ion-content [fullscreen]="true">
      <ion-refresher slot="fixed" (ionRefresh)="onRefresh($event)">
        <ion-refresher-content></ion-refresher-content>
      </ion-refresher>

      <div
        class="home"
        [class.phase-header]="phase() >= 1"
        [class.phase-orders]="phase() >= 2"
        [class.phase-location]="phase() >= 3"
        [class.phase-pharmacies]="phase() >= 4"
      >
        <!-- ═══ Custom Header ═══ -->
        <div class="home__header">
          <div class="header__top">
            <div class="header__greeting">
              <h1 class="greeting__name">
                Bonjour{{ userName() ? ', ' + userName() : '' }} 👋
              </h1>
              <p class="greeting__sub">Trouvez votre pharmacie</p>
            </div>
            <div class="header__avatar">
              {{ userInitial() }}
            </div>
          </div>

          <!-- Search bar -->
          <div class="header__search">
            <ion-icon name="search-outline" class="search__icon"></ion-icon>
            <input
              type="text"
              class="search__input"
              placeholder="Rechercher une pharmacie..."
              [ngModel]="searchTerm()"
              (ngModelChange)="onSearchInput($event)"
              inputmode="search"
            />
            @if (searchTerm()) {
              <button class="search__clear" (click)="clearSearch()">
                <ion-icon name="close-circle-outline"></ion-icon>
              </button>
            }
          </div>
        </div>

        <!-- ═══ Active Orders Section ═══ -->
        @if (activeOrders().length > 0) {
          <div class="home__section home__section--orders">
            <app-ls-section
              title="Commandes en cours"
              icon="bag-handle-outline"
              [actionText]="activeOrdersCount() > 3 ? 'Voir tout' : null"
              (actionClicked)="goToOrders()"
            >
              <div class="orders__list">
                @for (order of activeOrders().slice(0, 3); track order.id) {
                  <button
                    class="order-card"
                    [class.order-card--delivery]="order.status === 'IN_DELIVERY'"
                    (click)="openOrder(order.id)"
                    type="button"
                  >
                    <div class="order-card__content">
                      <div class="order-card__top">
                        <span class="order-card__pharmacy">{{ order.pharmacy.name }}</span>
                        <app-ls-status-badge
                          [status]="order.status"
                          size="sm"
                        />
                      </div>
                      <div class="order-card__details">
                        <span>
                          {{ order.items.length }} article{{ order.items.length !== 1 ? 's' : '' }}
                        </span>
                        <span class="order-card__dot">·</span>
                        <span class="order-card__total">{{ formatPrice(order.totalAmount) }} €</span>
                        <span class="order-card__dot">·</span>
                        <span>{{ formatOrderDate(order.createdAt) }}</span>
                      </div>
                    </div>
                    <ion-icon name="chevron-forward-outline" class="order-card__arrow"></ion-icon>
                  </button>
                }
              </div>
            </app-ls-section>
          </div>
        }

        <!-- ═══ Address Selector + Location ═══ -->
        <div class="home__section home__section--location">
          <!-- Address chips -->
          <div class="location__chips">
            <button
              class="chip"
              [class.chip--active]="selectedSource() === 'gps'"
              (click)="selectGps()"
              type="button"
            >
              <ion-icon name="locate-outline"></ion-icon>
              <span>Ma position</span>
            </button>
            @for (addr of addresses(); track addr.id) {
              <button
                class="chip"
                [class.chip--active]="selectedSource() === addr.id"
                (click)="selectAddress(addr)"
                type="button"
              >
                <ion-icon name="home-outline"></ion-icon>
                <span>{{ addr.label }}</span>
              </button>
            }
          </div>

          <!-- Location info bar -->
          <div class="location__bar">
            <ui-icon name="map-pin" size="sm" />
            @if (geoLoading()) {
              <span class="location__text">Localisation en cours...</span>
              <ion-spinner name="dots" color="primary"></ion-spinner>
            } @else if (position()) {
              <span class="location__text">
                {{ locationLabel() }} — {{ pharmacyCount() }}
                pharmacie{{ pharmacyCount() !== 1 ? 's' : '' }}
                dans un rayon de {{ radiusKm() }} km
              </span>
            } @else {
              <span class="location__text">Position non disponible</span>
              <button class="location__retry" (click)="requestLocation()" type="button">
                <ion-icon name="refresh-outline"></ion-icon>
              </button>
            }
          </div>
        </div>

        <!-- ═══ Permission Denied Banner ═══ -->
        @if (permissionDenied() && !position()) {
          <div class="home__section">
            <div class="permission-banner">
              <ion-icon name="alert-circle-outline"></ion-icon>
              <div class="permission-banner__content">
                <strong>Géolocalisation désactivée</strong>
                <p>Activez la localisation pour voir les pharmacies proches.</p>
              </div>
            </div>
          </div>
        }

        <!-- ═══ Loading ═══ -->
        @if (isLoading()) {
          <div class="home__loading">
            <ion-spinner name="crescent" color="primary"></ion-spinner>
          </div>
        }

        <!-- ═══ Pharmacy List ═══ -->
        @if (!isLoading() && pharmacies().length > 0) {
          <div class="home__section home__section--pharmacies">
            <div class="pharmacies__header">
              <h2 class="pharmacies__title">Pharmacies à proximité</h2>
              <span class="pharmacies__count">{{ pharmacyCount() }}</span>
            </div>

            <div class="pharmacies__list">
              @for (pharmacy of pharmacies(); track pharmacy.id; let i = $index) {
                <app-pharmacy-card
                  [pharmacy]="pharmacy"
                  [index]="i"
                  (cardClicked)="openPharmacy(pharmacy)"
                  (orderClicked)="openPharmacy(pharmacy)"
                />
              }
            </div>
          </div>
        }

        <!-- ═══ Empty State ═══ -->
        @if (!isLoading() && pharmacies().length === 0 && position()) {
          <div class="home__section">
            <app-ls-empty-state
              illustration="empty-pharmacies"
              [title]="searchTerm() ? 'Aucun résultat' : 'Aucune pharmacie trouvée'"
              [message]="
                searchTerm()
                  ? 'Aucun résultat pour « ' + searchTerm() + ' »'
                  : 'Aucune pharmacie à proximité dans un rayon de ' + radiusKm() + ' km'
              "
              [actionLabel]="searchTerm() ? 'Effacer la recherche' : ''"
              (action)="clearSearch()"
            />
          </div>
        }
      </div>
    </ion-content>
  `,
  styles: [
    `
      ion-content {
        --background: var(--ls-surface-secondary);
      }

      .home {
        min-height: 100%;
        padding-bottom: var(--ls-space-10);
      }

      /* ─── Phase Animations ─── */
      .home__header,
      .home__section--orders,
      .home__section--location,
      .home__section--pharmacies {
        opacity: 0;
        transform: translateY(16px);
        transition: opacity 500ms ease-out, transform 500ms ease-out;
      }

      .phase-header .home__header {
        opacity: 1;
        transform: translateY(0);
      }

      .phase-orders .home__section--orders {
        opacity: 1;
        transform: translateY(0);
      }

      .phase-location .home__section--location {
        opacity: 1;
        transform: translateY(0);
      }

      .phase-pharmacies .home__section--pharmacies {
        opacity: 1;
        transform: translateY(0);
      }

      /* ═══ HEADER ═══ */
      .home__header {
        background: linear-gradient(
          180deg,
          var(--ls-primary-50) 0%,
          var(--ls-surface-secondary) 100%
        );
        padding: var(--ls-space-6) var(--ls-space-4) var(--ls-space-4);
      }

      .header__top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: var(--ls-space-4);
      }

      .greeting__name {
        font-family: 'Montserrat', 'Inter', sans-serif;
        font-size: var(--ls-text-2xl);
        font-weight: var(--ls-font-bold);
        color: var(--ls-gray-800);
        margin: 0;
        line-height: var(--ls-leading-2xl);
      }

      .greeting__sub {
        font-size: var(--ls-text-base);
        color: var(--ls-gray-500);
        margin: var(--ls-space-1) 0 0;
        line-height: var(--ls-leading-base);
      }

      .header__avatar {
        width: 44px;
        height: 44px;
        border-radius: 50%;
        background: var(--ls-gradient-cta);
        display: flex;
        align-items: center;
        justify-content: center;
        color: #ffffff;
        font-family: 'Montserrat', 'Inter', sans-serif;
        font-weight: var(--ls-font-bold);
        font-size: var(--ls-text-lg);
        flex-shrink: 0;
        box-shadow: 0 2px 8px rgba(27, 122, 74, 0.25);
      }

      /* ─── Search Bar ─── */
      .header__search {
        display: flex;
        align-items: center;
        gap: var(--ls-space-2);
        background: var(--ls-surface-elevated);
        border: 1.5px solid var(--ls-gray-200);
        border-radius: var(--ls-radius-lg);
        padding: 0 var(--ls-space-3);
        box-shadow: var(--ls-shadow-sm);
        transition: border-color 200ms, box-shadow 200ms;
      }

      .header__search:focus-within {
        border-color: var(--ls-primary-500);
        box-shadow: 0 0 0 3px rgba(27, 122, 74, 0.1);
      }

      .search__icon {
        font-size: 20px;
        color: var(--ls-gray-400);
        flex-shrink: 0;
      }

      .search__input {
        flex: 1;
        border: none;
        background: transparent;
        padding: 14px 0;
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-base);
        color: var(--ls-gray-800);
        outline: none;
        min-width: 0;
      }

      .search__input::placeholder {
        color: var(--ls-gray-400);
      }

      .search__clear {
        display: flex;
        align-items: center;
        justify-content: center;
        background: none;
        border: none;
        padding: var(--ls-space-1);
        cursor: pointer;
        color: var(--ls-gray-400);
        font-size: 20px;
        -webkit-tap-highlight-color: transparent;
      }

      /* ═══ SECTIONS ═══ */
      .home__section {
        padding: 0 var(--ls-space-4);
        margin-bottom: var(--ls-space-3);
      }

      /* ─── Active Orders ─── */
      .orders__list {
        display: flex;
        flex-direction: column;
        gap: var(--ls-space-2);
      }

      .order-card {
        width: 100%;
        display: flex;
        align-items: center;
        gap: var(--ls-space-3);
        background: var(--ls-surface-primary);
        border: 1.5px solid var(--ls-gray-200);
        border-left: 4px solid var(--ls-primary-500);
        border-radius: var(--ls-radius-md);
        padding: var(--ls-space-3) var(--ls-space-3);
        cursor: pointer;
        text-align: left;
        font-family: var(--ls-font-family);
        transition: box-shadow var(--ls-transition-fast);
        -webkit-tap-highlight-color: transparent;
      }

      .order-card:active {
        box-shadow: var(--ls-shadow-md);
      }

      .order-card--delivery {
        border-left-color: var(--ls-secondary-500);
      }

      .order-card__content {
        flex: 1;
        min-width: 0;
      }

      .order-card__top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--ls-space-2);
        margin-bottom: var(--ls-space-1);
      }

      .order-card__pharmacy {
        font-size: 14px;
        font-weight: var(--ls-font-semibold);
        color: var(--ls-gray-800);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .order-card__details {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: var(--ls-text-xs);
        color: var(--ls-gray-500);
        flex-wrap: wrap;
      }

      .order-card__dot {
        color: var(--ls-gray-300);
      }

      .order-card__total {
        font-weight: var(--ls-font-semibold);
        color: var(--ls-gray-800);
      }

      .order-card__arrow {
        font-size: 18px;
        color: var(--ls-gray-300);
        flex-shrink: 0;
      }

      /* ─── Address Chips ─── */
      .location__chips {
        display: flex;
        gap: var(--ls-space-2);
        overflow-x: auto;
        padding: var(--ls-space-1) 0;
        margin-bottom: var(--ls-space-3);
        -webkit-overflow-scrolling: touch;
        scrollbar-width: none;
      }

      .location__chips::-webkit-scrollbar {
        display: none;
      }

      .chip {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: var(--ls-space-2) var(--ls-space-3);
        border-radius: var(--ls-radius-full);
        border: 1.5px solid var(--ls-gray-200);
        background: var(--ls-surface-elevated);
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-sm);
        font-weight: var(--ls-font-medium);
        color: var(--ls-gray-500);
        white-space: nowrap;
        cursor: pointer;
        transition: all 200ms ease-out;
        flex-shrink: 0;
        -webkit-tap-highlight-color: transparent;
      }

      .chip ion-icon {
        font-size: 16px;
      }

      .chip--active {
        border-color: var(--ls-primary-500);
        background: var(--ls-primary-50);
        color: var(--ls-primary-500);
        font-weight: var(--ls-font-semibold);
      }

      /* ─── Location Bar ─── */
      .location__bar {
        display: flex;
        align-items: center;
        gap: var(--ls-space-2);
        padding: var(--ls-space-3) var(--ls-space-4);
        background: var(--ls-primary-50);
        border-radius: var(--ls-radius-md);
        color: var(--ls-primary-500);
      }

      .location__bar ion-spinner {
        width: 16px;
        height: 16px;
      }

      .location__text {
        flex: 1;
        font-size: 14px;
        color: var(--ls-gray-700);
        line-height: var(--ls-leading-sm);
      }

      .location__retry {
        display: flex;
        align-items: center;
        justify-content: center;
        background: none;
        border: none;
        padding: var(--ls-space-1);
        cursor: pointer;
        color: var(--ls-primary-500);
        font-size: 20px;
        -webkit-tap-highlight-color: transparent;
      }

      /* ─── Permission Banner ─── */
      .permission-banner {
        display: flex;
        align-items: flex-start;
        gap: var(--ls-space-3);
        padding: var(--ls-space-3) var(--ls-space-4);
        background: var(--ls-tertiary-50);
        border: 1px solid var(--ls-tertiary-100);
        border-radius: var(--ls-radius-md);
      }

      .permission-banner > ion-icon {
        font-size: 22px;
        color: var(--ls-warning);
        flex-shrink: 0;
        margin-top: 2px;
      }

      .permission-banner__content strong {
        font-size: 14px;
        color: var(--ls-gray-800);
      }

      .permission-banner__content p {
        font-size: var(--ls-text-sm);
        color: var(--ls-gray-500);
        margin: var(--ls-space-1) 0 0;
      }

      /* ─── Loading ─── */
      .home__loading {
        display: flex;
        justify-content: center;
        padding: var(--ls-space-12) 0;
      }

      /* ─── Pharmacies Section ─── */
      .pharmacies__header {
        display: flex;
        align-items: center;
        gap: var(--ls-space-2);
        margin-bottom: var(--ls-space-4);
      }

      .pharmacies__title {
        font-family: 'Montserrat', 'Inter', sans-serif;
        font-size: var(--ls-text-xl);
        font-weight: var(--ls-font-bold);
        color: var(--ls-gray-800);
        margin: 0;
        line-height: var(--ls-leading-xl);
      }

      .pharmacies__count {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 24px;
        height: 24px;
        padding: 0 var(--ls-space-2);
        border-radius: var(--ls-radius-full);
        background: var(--ls-primary-50);
        color: var(--ls-primary-500);
        font-size: var(--ls-text-xs);
        font-weight: var(--ls-font-bold);
      }

      .pharmacies__list {
        display: flex;
        flex-direction: column;
        gap: var(--ls-space-4);
      }

      /* ═══ DARK MODE ═══ */
      @media (prefers-color-scheme: dark) {
        .home__header {
          background: linear-gradient(
            180deg,
            var(--ls-primary-50) 0%,
            var(--ls-surface-secondary) 100%
          );
        }

        .header__avatar {
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
        }

        .header__search {
          background: rgba(255, 255, 255, 0.05);
          border-color: rgba(255, 255, 255, 0.12);
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
        }

        .header__search:focus-within {
          border-color: var(--ls-primary-500);
          box-shadow: 0 0 0 3px rgba(52, 211, 153, 0.15);
        }

        .order-card {
          background: var(--ls-surface-elevated);
          border-color: rgba(255, 255, 255, 0.08);
        }

        .order-card--delivery {
          border-left-color: var(--ls-secondary-500);
        }

        .chip {
          background: var(--ls-surface-elevated);
          border-color: rgba(255, 255, 255, 0.1);
        }

        .chip--active {
          border-color: var(--ls-primary-500);
          background: var(--ls-primary-50);
        }

        .location__bar {
          background: var(--ls-primary-50);
        }

        .permission-banner {
          background: var(--ls-tertiary-50);
          border-color: var(--ls-tertiary-100);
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
  private timers: ReturnType<typeof setTimeout>[] = [];

  // ─── Phase animation ───
  readonly phase = signal(0);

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

  readonly userInitial = computed(() => {
    const name = this.userName();
    return name ? name.charAt(0).toUpperCase() : '?';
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
      searchOutline,
      refreshOutline,
      alertCircleOutline,
      homeOutline,
      locateOutline,
      bagHandleOutline,
      chevronForwardOutline,
      closeCircleOutline,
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

    // Start entrance animations
    this.startPhaseAnimations();
  }

  ionViewWillEnter(): void {
    // Reload active orders every time the tab becomes active
    this.loadActiveOrders();

    // Replay entrance animations
    this.startPhaseAnimations();
  }

  async requestLocation(): Promise<void> {
    const pos = await this.geoService.getCurrentPosition();
    if (pos) {
      this.loadPharmacies(pos);
    } else {
      this.fallbackToDefaultAddress();
    }
  }

  onSearchInput(value: string): void {
    this.searchTerm.set(value);
    const pos = this.position();
    if (pos) {
      this.loadPharmacies(pos, value);
    }
  }

  onSearchChange(event: CustomEvent): void {
    const value = (event.detail?.value as string) || '';
    this.onSearchInput(value);
  }

  clearSearch(): void {
    this.searchTerm.set('');
    const pos = this.position();
    if (pos) {
      this.loadPharmacies(pos);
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

  goToOrders(): void {
    this.router.navigate(['/client/orders']);
  }

  openOrder(orderId: string): void {
    this.router.navigate(['/client/order', orderId]);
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
      this.loadPharmacies(
        { lat: addr.lat, lng: addr.lng },
        this.searchTerm() || undefined,
        false,
      );
    }
  }

  formatDistance(meters: number): string {
    return this.pharmacyService.formatDistance(meters);
  }

  ngOnDestroy(): void {
    this.statusSub?.unsubscribe();
    this.timers.forEach((t) => clearTimeout(t));
  }

  // ─── Private ───

  private startPhaseAnimations(): void {
    this.timers.forEach((t) => clearTimeout(t));
    this.timers = [];
    this.phase.set(0);
    this.timers.push(setTimeout(() => this.phase.set(1), 100));
    this.timers.push(setTimeout(() => this.phase.set(2), 300));
    this.timers.push(setTimeout(() => this.phase.set(3), 500));
    this.timers.push(setTimeout(() => this.phase.set(4), 700));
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

  private loadPharmacies(
    pos: GeoPosition,
    search?: string,
    tryFallback = true,
  ): void {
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
        const defaultAddr =
          addresses.find((a) => a.isDefault) || addresses[0];
        if (
          defaultAddr &&
          this.hasValidCoords(defaultAddr.lat, defaultAddr.lng)
        ) {
          this.geoService.setManualPosition(defaultAddr.lat, defaultAddr.lng);
          this.loadPharmaciesWithDevFallback({
            lat: defaultAddr.lat,
            lng: defaultAddr.lng,
          });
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
    return (
      lat !== 0 && lng !== 0 && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
    );
  }

  private useDevFallback(): void {
    const devPos = environment.defaultDevPosition;
    if (devPos) {
      this.geoService.setManualPosition(devPos.lat, devPos.lng);
      this.loadPharmacies(devPos, undefined, false);
    }
  }
}
