import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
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
} from 'ionicons/icons';
import { AuthService } from '../../../core/services/auth.service';
import { PharmacyService } from '../../../core/services/pharmacy.service';
import { ClientService } from '../../../core/services/client.service';
import {
  GeolocationService,
  GeoPosition,
} from '../../../core/services/geolocation.service';
import { PharmacyNearby } from '../../../core/models/pharmacy.models';
import { Address } from '../../../core/models/client.models';
import { environment } from '../../../../environments/environment';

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
export class HomePage implements OnInit {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly pharmacyService = inject(PharmacyService);
  private readonly clientService = inject(ClientService);
  private readonly geoService = inject(GeolocationService);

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
    });
  }

  ngOnInit(): void {
    this.clientService.getAddresses().subscribe();
    this.requestLocation();
  }

  async requestLocation(): Promise<void> {
    const pos = await this.geoService.getCurrentPosition();
    if (pos) {
      this.loadPharmacies(pos);
    } else {
      // GPS failed — fallback to default address or dev coordinates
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
          // If GPS returned 0 pharmacies and we haven't tried fallback yet,
          // try the user's default address or dev coordinates
          if (tryFallback && this.pharmacies().length === 0 && !search) {
            this.fallbackToDefaultAddress();
          }
        },
        error: () => this.isLoading.set(false),
      });
  }

  private fallbackToDefaultAddress(): void {
    // Try client's default address first
    this.clientService.getAddresses().subscribe({
      next: (addresses) => {
        const defaultAddr = addresses.find((a) => a.isDefault) || addresses[0];
        // Only use address if it has valid GPS coordinates (not 0,0)
        if (defaultAddr && this.hasValidCoords(defaultAddr.lat, defaultAddr.lng)) {
          this.geoService.setManualPosition(defaultAddr.lat, defaultAddr.lng);
          this.loadPharmaciesWithDevFallback(
            { lat: defaultAddr.lat, lng: defaultAddr.lng },
          );
          return;
        }
        // No valid address — use dev fallback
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
          // If address also returned 0 results, try dev fallback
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
    // Reject (0,0) and out-of-range values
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
