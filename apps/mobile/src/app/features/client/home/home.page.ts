import {
  Component,
  inject,
  signal,
  OnInit,
  OnDestroy,
  computed,
  DestroyRef,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Subject, Subscription, debounceTime, distinctUntilChanged, forkJoin, of, switchMap } from 'rxjs';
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
  searchOutline,
  refreshOutline,
  homeOutline,
  locateOutline,
  bagHandleOutline,
  chevronForwardOutline,
  closeCircleOutline,
  chevronDownOutline,
  checkmarkOutline,
} from 'ionicons/icons';
import { IconComponent, IllustrationComponent } from '@livrasante/ui';
import { AuthService } from '../../../core/services/auth.service';
import { PharmacyService } from '../../../core/services/pharmacy.service';
import { ClientService } from '../../../core/services/client.service';
import {
  GeolocationService,
  GeoPosition,
} from '../../../core/services/geolocation.service';
import { OrderService } from '../../../core/services/order.service';
import { WebSocketService } from '../../../core/services/websocket.service';
import { PharmacyNearby, PharmacyWithProduct } from '../../../core/models/pharmacy.models';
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
  LsLogoComponent,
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
    IllustrationComponent,
    RouterLink,
    LsSectionComponent,
    LsStatusBadgeComponent,
    LsEmptyStateComponent,
    LsLogoComponent,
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
        [class.phase-pharmacies]="phase() >= 3"
      >
        <!-- ═══ Rich Gradient Header ═══ -->
        <div class="home__header">
          <!-- Safe-area spacer -->
          <div class="header__safe-area"></div>

          <!-- Row 1: Delivery badge + Avatar -->
          <div class="header__top-row">
            <div class="header__brand">
              <app-ls-logo size="sm" [showText]="false" variant="auto" />
              <div class="brand__text">
                <span class="brand__name">
                  <span class="brand__livra">Livra</span><span class="brand__sante">Santé</span>
                </span>
                <span class="brand__delivery">Livraison · Maintenant</span>
              </div>
            </div>
            <div class="header__avatar-wrapper" [routerLink]="['/client/profile']">
              <div class="header__avatar">
                @if (clientProfile()?.profilePictureSignedUrl) {
                  <img
                    class="header__avatar-img"
                    [src]="clientProfile()!.profilePictureSignedUrl"
                    alt="Profil"
                  />
                } @else if (clientProfile()?.gender === 'MALE' || clientProfile()?.gender === 'FEMALE') {
                  <div class="header__avatar-illustration">
                    <ui-illustration
                      [name]="clientProfile()!.gender === 'MALE' ? 'avatar-male' : 'avatar-female'"
                      size="sm"
                    />
                  </div>
                } @else {
                  {{ userInitial() }}
                }
              </div>
              <span class="header__avatar-status"></span>
            </div>
          </div>

          <!-- Row 2: Current address (tappable dropdown) -->
          <button
            class="header__address"
            (click)="toggleAddressDropdown()"
            type="button"
          >
            <ui-icon name="map-pin" size="sm" />
            <span class="address__text">{{ currentAddressText() }}</span>
            <ion-icon
              name="chevron-down-outline"
              class="address__chevron"
              [class.address__chevron--open]="addressDropdownOpen()"
            ></ion-icon>
          </button>

          <!-- Address dropdown -->
          @if (addressDropdownOpen()) {
            <div class="header__dropdown">
              <!-- GPS option -->
              <button
                class="dropdown__item"
                [class.dropdown__item--active]="selectedSource() === 'gps'"
                (click)="selectGps(); addressDropdownOpen.set(false)"
                type="button"
              >
                <ion-icon name="locate-outline"></ion-icon>
                <div class="dropdown__item-content">
                  <span class="dropdown__item-label">Ma position</span>
                  @if (geoLoading()) {
                    <span class="dropdown__item-sub">Localisation en cours...</span>
                  } @else if (position()) {
                    <span class="dropdown__item-sub">Position GPS actuelle</span>
                  } @else {
                    <span class="dropdown__item-sub">Position non disponible</span>
                  }
                </div>
                @if (selectedSource() === 'gps') {
                  <div class="dropdown__check">
                    <ion-icon name="checkmark-outline"></ion-icon>
                  </div>
                }
              </button>

              <!-- Saved addresses -->
              @for (addr of addresses(); track addr.id) {
                <button
                  class="dropdown__item"
                  [class.dropdown__item--active]="selectedSource() === addr.id"
                  (click)="selectAddress(addr); addressDropdownOpen.set(false)"
                  type="button"
                >
                  <ion-icon name="home-outline"></ion-icon>
                  <div class="dropdown__item-content">
                    <span class="dropdown__item-label">{{ addr.label }}</span>
                    <span class="dropdown__item-sub">
                      {{ addr.street }}, {{ addr.postalCode }} {{ addr.city }}
                    </span>
                  </div>
                  @if (selectedSource() === addr.id) {
                    <div class="dropdown__check">
                      <ion-icon name="checkmark-outline"></ion-icon>
                    </div>
                  }
                </button>
              }
            </div>
          }

          <!-- Tagline banner (pill) -->
          <div class="header__tagline">
            <span class="tagline__text">
              Vos médicaments livrés en
              <strong class="tagline__highlight">30 minutes</strong>
              ↓
            </span>
          </div>

          <!-- Quick Access Bar -->
          <div class="header__quick-access">
            <button class="quick-access__item" (click)="goToPharmacies()" type="button">
              <div class="quick-access__circle quick-access__circle--primary">
                <ui-icon name="pharmacy" size="md" />
              </div>
              <span class="quick-access__label">Pharmacies</span>
            </button>
            <button class="quick-access__item quick-access__item--disabled" type="button" disabled>
              <div class="quick-access__circle quick-access__circle--secondary">
                <ui-icon name="teleconsult" size="md" />
              </div>
              <span class="quick-access__label">Téléconsulter</span>
              <span class="quick-access__soon">Bientôt</span>
            </button>
            <button class="quick-access__item quick-access__item--disabled" type="button" disabled>
              <div class="quick-access__circle quick-access__circle--tertiary">
                <ui-icon name="map" size="md" />
              </div>
              <span class="quick-access__label">Carte</span>
              <span class="quick-access__soon">Bientôt</span>
            </button>
            <button class="quick-access__item quick-access__item--disabled" type="button" disabled>
              <div class="quick-access__circle quick-access__circle--violet">
                <ui-icon name="service" size="md" />
              </div>
              <span class="quick-access__label">Services</span>
              <span class="quick-access__soon">Bientôt</span>
            </button>
          </div>

          <!-- Search bar -->
          <div class="header__search">
            <ion-icon name="search-outline" class="search__icon"></ion-icon>
            <input
              type="text"
              class="search__input"
              placeholder="Rechercher pharmacie ou médicament..."
              [ngModel]="searchTerm()"
              (ngModelChange)="onSearchInput($event)"
              inputmode="search"
            />
            @if (searchTerm()) {
              <button class="search__clear" (click)="clearSearch()" type="button">
                <ion-icon name="close-circle-outline"></ion-icon>
              </button>
            }
          </div>
        </div>

        <!-- ═══ Location Info (below header, on white) ═══ -->
        <div class="home__location-info">
          @if (geoLoading()) {
            <ion-spinner name="dots" class="location-info__spinner"></ion-spinner>
            <span>Recherche des pharmacies...</span>
          } @else if (position()) {
            <ui-icon name="map-pin" size="sm" />
            <span>
              {{ pharmacyCount() }} pharmacie{{ pharmacyCount() !== 1 ? 's' : '' }}
              dans un rayon de {{ radiusKm() }} km
            </span>
          } @else if (permissionDenied()) {
            <span>Activez la localisation pour voir les pharmacies</span>
            <button class="location-info__retry" (click)="requestLocation()" type="button">
              <ion-icon name="refresh-outline"></ion-icon>
            </button>
          }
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

        <!-- ═══ Loading ═══ -->
        @if (isLoading()) {
          <div class="home__loading">
            <ion-spinner name="crescent" color="primary"></ion-spinner>
          </div>
        }

        <!-- ═══ Product Search Results ═══ -->
        @if (!isLoading() && productResults().length > 0) {
          <div class="home__section home__section--pharmacies">
            <div class="pharmacies__header">
              <h2 class="pharmacies__title">Médicaments trouvés</h2>
              <span class="pharmacies__count">{{ productResults().length }}</span>
            </div>

            <div class="pharmacies__list">
              @for (pharmacy of productResults(); track pharmacy.id; let i = $index) {
                <app-pharmacy-card
                  [pharmacy]="pharmacy"
                  [index]="i"
                  [matchedProduct]="pharmacy.matchedProduct"
                  (cardClicked)="openPharmacy(pharmacy)"
                  (orderClicked)="openPharmacy(pharmacy)"
                />
              }
            </div>
          </div>
        }

        <!-- ═══ Pharmacy List ═══ -->
        @if (!isLoading() && pharmacies().length > 0) {
          <div class="home__section home__section--pharmacies">
            <div class="pharmacies__header">
              <h2 class="pharmacies__title">Pharmacies à proximité</h2>
              <span class="pharmacies__count">{{ pharmacyCount() }}</span>
              <button class="pharmacies__see-more" (click)="goToPharmacies()" type="button">
                Voir plus
                <ion-icon name="chevron-forward-outline"></ion-icon>
              </button>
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

      .phase-pharmacies .home__section--pharmacies {
        opacity: 1;
        transform: translateY(0);
      }

      /* ═══ LIGHT HEADER — green as accent only ═══ */
      .home__header {
        background: var(--ls-surface-primary);
        padding: 0 var(--ls-space-4) var(--ls-space-4);
        border-bottom: 1px solid var(--ls-gray-100);
        position: relative;
      }

      /* Safe-area spacer for notch/status bar */
      .header__safe-area {
        height: env(safe-area-inset-top, 0px);
      }

      /* ─── Row 1: Delivery badge + Avatar ─── */
      .header__top-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: var(--ls-space-3) 0;
      }

      .header__brand {
        display: flex;
        align-items: center;
        gap: var(--ls-space-2);
      }

      .header__brand app-ls-logo {
        flex-shrink: 0;
      }

      /* Scale 40px sm logo → 32px */
      .header__brand app-ls-logo ::ng-deep .ls-logo__icon {
        width: 32px !important;
        height: 32px !important;
      }

      .brand__text {
        display: flex;
        flex-direction: column;
        gap: 1px;
      }

      .brand__name {
        font-family: 'Montserrat', 'Inter', sans-serif;
        font-weight: 800;
        font-size: 15px;
        letter-spacing: -0.5px;
        line-height: 1.1;
      }

      .brand__livra {
        color: var(--ls-gray-800);
      }

      .brand__sante {
        color: var(--ls-primary-500);
      }

      .brand__delivery {
        font-family: var(--ls-font-family);
        font-size: 11px;
        font-weight: var(--ls-font-medium);
        color: var(--ls-gray-400);
        line-height: 1;
      }

      .header__avatar-wrapper {
        position: relative;
        flex-shrink: 0;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
      }

      .header__avatar {
        width: 46px;
        height: 46px;
        border-radius: 50%;
        background: var(--ls-primary-50);
        border: 2.5px solid var(--ls-primary-500);
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--ls-primary-600);
        font-family: 'Montserrat', 'Inter', sans-serif;
        font-weight: var(--ls-font-bold);
        font-size: var(--ls-text-base);
        overflow: hidden;
        box-shadow: 0 0 0 3px var(--ls-primary-50), 0 2px 8px rgba(27, 122, 74, 0.18);
        transition: transform 150ms ease-out, box-shadow 150ms ease-out;
      }

      .header__avatar-wrapper:active .header__avatar {
        transform: scale(0.93);
        box-shadow: 0 0 0 3px var(--ls-primary-50), 0 1px 4px rgba(27, 122, 74, 0.12);
      }

      .header__avatar-status {
        position: absolute;
        bottom: 1px;
        right: 1px;
        width: 12px;
        height: 12px;
        border-radius: 50%;
        background: #22c55e;
        border: 2.5px solid var(--ls-surface-primary);
        box-shadow: 0 0 0 1px rgba(34, 197, 94, 0.25);
      }

      .header__avatar-img {
        width: 100%;
        height: 100%;
        border-radius: 50%;
        object-fit: cover;
      }

      .header__avatar-illustration {
        width: 100%;
        height: 100%;
        border-radius: 50%;
        overflow: hidden;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .header__avatar-illustration ui-illustration {
        transform: scale(0.383);
        transform-origin: center center;
      }

      /* ─── Row 2: Address selector ─── */
      .header__address {
        display: flex;
        align-items: center;
        gap: var(--ls-space-2);
        width: 100%;
        background: none;
        border: none;
        padding: var(--ls-space-2) 0;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        text-align: left;
        font-family: var(--ls-font-family);
        color: var(--ls-gray-800);
      }

      .header__address ui-icon {
        color: var(--ls-primary-500);
      }

      .address__text {
        flex: 1;
        font-size: var(--ls-text-base);
        font-weight: var(--ls-font-semibold);
        color: var(--ls-gray-800);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        line-height: var(--ls-leading-base);
      }

      .address__chevron {
        color: var(--ls-gray-400);
        font-size: 18px;
        flex-shrink: 0;
        transition: transform 200ms ease-out;
      }

      .address__chevron--open {
        transform: rotate(180deg);
      }

      /* ─── Address Dropdown ─── */
      .header__dropdown {
        background: var(--ls-surface-elevated);
        border: 1px solid var(--ls-gray-100);
        border-radius: var(--ls-radius-md);
        margin: var(--ls-space-1) 0 var(--ls-space-2);
        overflow: hidden;
        box-shadow: var(--ls-shadow-lg);
      }

      .dropdown__item {
        display: flex;
        align-items: center;
        gap: var(--ls-space-3);
        width: 100%;
        padding: var(--ls-space-3);
        background: none;
        border: none;
        border-bottom: 1px solid var(--ls-gray-100);
        cursor: pointer;
        text-align: left;
        font-family: var(--ls-font-family);
        -webkit-tap-highlight-color: transparent;
        color: var(--ls-gray-500);
      }

      .dropdown__item:last-child {
        border-bottom: none;
      }

      .dropdown__item ion-icon {
        font-size: 20px;
        flex-shrink: 0;
      }

      .dropdown__item--active {
        background: var(--ls-primary-50);
      }

      .dropdown__item--active > ion-icon {
        color: var(--ls-primary-500);
      }

      .dropdown__item-content {
        flex: 1;
        min-width: 0;
      }

      .dropdown__item-label {
        display: block;
        font-size: var(--ls-text-sm);
        font-weight: var(--ls-font-semibold);
        color: var(--ls-gray-800);
      }

      .dropdown__item-sub {
        display: block;
        font-size: var(--ls-text-xs);
        color: var(--ls-gray-500);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        margin-top: 2px;
      }

      .dropdown__check {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 22px;
        height: 22px;
        border-radius: 50%;
        background: var(--ls-primary-500);
        color: #ffffff;
        font-size: 14px;
        flex-shrink: 0;
      }

      /* ─── Tagline Banner (pill) ─── */
      .header__tagline {
        display: flex;
        justify-content: center;
        margin: var(--ls-space-2) 0 var(--ls-space-3);
      }

      .tagline__text {
        display: inline-flex;
        align-items: center;
        gap: var(--ls-space-1);
        padding: 6px var(--ls-space-4);
        background: var(--ls-primary-50);
        border: 1px solid var(--ls-primary-100);
        border-radius: var(--ls-radius-full);
        color: var(--ls-gray-600);
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-xs);
        font-weight: var(--ls-font-medium);
      }

      .tagline__highlight {
        color: var(--ls-primary-600);
        font-weight: var(--ls-font-bold);
      }

      /* ─── Location Info (BELOW header) ─── */
      .home__location-info {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: var(--ls-space-2);
        padding: var(--ls-space-4) var(--ls-space-4) var(--ls-space-2);
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-sm);
        color: var(--ls-gray-500);
      }

      .home__location-info ui-icon {
        color: var(--ls-primary-500);
      }

      .location-info__spinner {
        width: 14px;
        height: 14px;
        --color: var(--ls-primary-500);
      }

      .location-info__retry {
        display: flex;
        align-items: center;
        background: none;
        border: none;
        color: var(--ls-primary-500);
        font-size: 16px;
        cursor: pointer;
        padding: var(--ls-space-1);
        -webkit-tap-highlight-color: transparent;
      }

      /* ─── Search Bar ─── */
      .header__search {
        display: flex;
        align-items: center;
        gap: var(--ls-space-2);
        background: var(--ls-gray-50);
        border: 1px solid var(--ls-gray-200);
        border-radius: var(--ls-radius-lg);
        padding: 0 var(--ls-space-3);
        margin-top: var(--ls-space-1);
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

      .home__section:first-of-type {
        margin-top: var(--ls-space-4);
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
        padding: var(--ls-space-3);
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

      .pharmacies__see-more {
        margin-left: auto;
        display: flex;
        align-items: center;
        gap: 2px;
        background: none;
        border: none;
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-sm);
        font-weight: var(--ls-font-semibold);
        color: var(--ls-primary-500);
        cursor: pointer;
        padding: var(--ls-space-1) 0;
        -webkit-tap-highlight-color: transparent;
      }

      .pharmacies__see-more ion-icon {
        font-size: 14px;
      }

      .pharmacies__list {
        display: flex;
        flex-direction: column;
        gap: var(--ls-space-4);
      }

      /* ─── Quick Access Bar ─── */
      .header__quick-access {
        display: flex;
        justify-content: space-between;
        padding: var(--ls-space-2) 0 var(--ls-space-3);
        gap: var(--ls-space-2);
      }

      .quick-access__item {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: var(--ls-space-1);
        background: none;
        border: none;
        cursor: pointer;
        padding: 0;
        font-family: var(--ls-font-family);
        -webkit-tap-highlight-color: transparent;
        flex: 1;
        position: relative;
      }

      .quick-access__item--disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }

      .quick-access__circle {
        width: 52px;
        height: 52px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: transform 150ms ease-out;
      }

      .quick-access__item:not(.quick-access__item--disabled):active .quick-access__circle {
        transform: scale(0.92);
      }

      .quick-access__circle--primary {
        background: var(--ls-primary-50);
        color: var(--ls-primary-500);
      }

      .quick-access__circle--secondary {
        background: var(--ls-secondary-50);
        color: var(--ls-secondary-500);
      }

      .quick-access__circle--tertiary {
        background: var(--ls-tertiary-50);
        color: var(--ls-tertiary-500);
      }

      .quick-access__circle--violet {
        background: #f3e8ff;
        color: #7c3aed;
      }

      .quick-access__label {
        font-size: 11px;
        font-weight: var(--ls-font-semibold);
        color: var(--ls-gray-700);
        line-height: 1.2;
      }

      .quick-access__soon {
        position: absolute;
        top: -4px;
        right: 2px;
        font-size: 8px;
        font-weight: var(--ls-font-bold);
        color: #ffffff;
        background: var(--ls-tertiary-500);
        padding: 1px 5px;
        border-radius: var(--ls-radius-full);
        line-height: 1.3;
        letter-spacing: 0.3px;
      }

      /* ═══ DARK MODE ═══ */
      @media (prefers-color-scheme: dark) {
        .home__header {
          background: var(--ls-surface-primary);
          border-bottom-color: rgba(255, 255, 255, 0.06);
        }

        .header__avatar {
          background: rgba(27, 122, 74, 0.2);
          border-color: var(--ls-primary-400);
          color: var(--ls-primary-400);
          box-shadow: 0 0 0 3px rgba(27, 122, 74, 0.15), 0 2px 8px rgba(0, 0, 0, 0.25);
        }

        .header__avatar-status {
          border-color: var(--ls-surface-primary);
        }

        .brand__livra {
          color: var(--ls-gray-200);
        }

        .brand__delivery {
          color: var(--ls-gray-500);
        }

        .header__dropdown {
          background: var(--ls-surface-elevated);
          border-color: rgba(255, 255, 255, 0.08);
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
        }

        .dropdown__item {
          border-bottom-color: rgba(255, 255, 255, 0.05);
        }

        .dropdown__item--active {
          background: rgba(27, 122, 74, 0.12);
        }

        .tagline__text {
          background: rgba(27, 122, 74, 0.1);
          border-color: rgba(27, 122, 74, 0.2);
        }

        .header__search {
          background: var(--ls-surface-elevated);
          border-color: rgba(255, 255, 255, 0.08);
        }

        .order-card {
          background: var(--ls-surface-elevated);
          border-color: rgba(255, 255, 255, 0.08);
        }

        .order-card--delivery {
          border-left-color: var(--ls-secondary-500);
        }

        .quick-access__circle--primary {
          background: rgba(27, 122, 74, 0.15);
        }

        .quick-access__circle--secondary {
          background: rgba(37, 99, 235, 0.15);
        }

        .quick-access__circle--tertiary {
          background: rgba(245, 158, 11, 0.15);
        }

        .quick-access__circle--violet {
          background: rgba(124, 58, 237, 0.15);
        }

        .quick-access__label {
          color: var(--ls-gray-400);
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
  private readonly destroyRef = inject(DestroyRef);

  private statusSub?: Subscription;
  private timers: ReturnType<typeof setTimeout>[] = [];
  private readonly searchSubject = new Subject<string>();

  // ─── Phase animation ───
  readonly phase = signal(0);

  // ─── Client profile (for avatar) ───
  readonly clientProfile = this.clientService.profile;

  // ─── Address dropdown ───
  readonly addressDropdownOpen = signal(false);

  readonly activeOrders = signal<OrderSummary[]>([]);
  readonly activeOrdersCount = computed(() => this.activeOrders().length);

  readonly pharmacies = this.pharmacyService.pharmacies;
  readonly position = this.geoService.position;
  readonly geoLoading = this.geoService.isLoading;
  readonly permissionDenied = this.geoService.permissionDenied;
  readonly isLoading = signal(false);
  readonly searchTerm = signal('');
  readonly productResults = signal<PharmacyWithProduct[]>([]);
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

  readonly currentAddressText = computed(() => {
    const source = this.selectedSource();
    if (source === 'gps') {
      return 'Utiliser ma position actuelle';
    }
    const addr = this.addresses().find((a) => a.id === source);
    if (addr) {
      return `${addr.street}, ${addr.postalCode} ${addr.city}`;
    }
    return 'Sélectionner une adresse';
  });

  readonly locationLabel = computed(() => {
    const source = this.selectedSource();
    if (source === 'gps') return 'GPS';
    const addr = this.addresses().find((a) => a.id === source);
    return addr ? addr.label : '';
  });

  constructor() {
    addIcons({
      searchOutline,
      refreshOutline,
      homeOutline,
      locateOutline,
      bagHandleOutline,
      chevronForwardOutline,
      closeCircleOutline,
      chevronDownOutline,
      checkmarkOutline,
    });
  }

  ngOnInit(): void {
    this.clientService.getProfile().subscribe();
    this.clientService.getAddresses().subscribe();
    this.requestLocation();
    this.loadActiveOrders();
    this.wsService.connect();

    // Real-time status updates → reload active orders
    this.statusSub = this.wsService.orderStatus$.subscribe(() => {
      this.loadActiveOrders();
    });

    // Debounced search: pharmacy name + product search in parallel
    this.searchSubject
      .pipe(
        debounceTime(400),
        distinctUntilChanged(),
        switchMap((term) => {
          const pos = this.position();
          if (!pos || !term.trim()) {
            this.productResults.set([]);
            if (pos) {
              return this.pharmacyService.findNearby(pos.lat, pos.lng, {
                radius: this.radiusKm() * 1000,
              });
            }
            return of([]);
          }

          return forkJoin({
            pharmacies: this.pharmacyService.findNearby(pos.lat, pos.lng, {
              radius: this.radiusKm() * 1000,
              search: term,
            }),
            products: this.pharmacyService.searchProductsNearby(
              pos.lat,
              pos.lng,
              term,
              { radius: this.radiusKm() * 1000 },
            ),
          });
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => {
        this.isLoading.set(false);
        if (Array.isArray(result)) {
          this.productResults.set([]);
        } else {
          this.productResults.set(result.products);
        }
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

  toggleAddressDropdown(): void {
    this.addressDropdownOpen.update((v) => !v);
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
    this.isLoading.set(true);
    this.searchSubject.next(value);
  }

  onSearchChange(event: CustomEvent): void {
    const value = (event.detail?.value as string) || '';
    this.onSearchInput(value);
  }

  clearSearch(): void {
    this.searchTerm.set('');
    this.productResults.set([]);
    this.searchSubject.next('');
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

  goToPharmacies(): void {
    this.router.navigate(['/client/pharmacies']);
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
