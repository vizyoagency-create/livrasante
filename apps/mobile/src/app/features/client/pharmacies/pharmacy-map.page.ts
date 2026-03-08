import {
  Component,
  inject,
  signal,
  computed,
  OnInit,
  AfterViewInit,
  OnDestroy,
  ViewChild,
  ElementRef,
  DestroyRef,
  NgZone,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Location } from '@angular/common';
import { IonContent } from '@ionic/angular/standalone';
import { Subject, debounceTime, distinctUntilChanged, switchMap, of } from 'rxjs';
import * as L from 'leaflet';
import { IconComponent } from '@livrasante/ui';
import { PharmacyService } from '../../../core/services/pharmacy.service';
import {
  GeolocationService,
  GeoPosition,
} from '../../../core/services/geolocation.service';
import { PharmacyNearby } from '../../../core/models/pharmacy.models';
import { environment } from '../../../../environments/environment';
import { LsSpinnerComponent } from '../../../shared/components';

@Component({
  selector: 'app-pharmacy-map',
  standalone: true,
  imports: [
    IonContent,
    FormsModule,
    IconComponent,
    LsSpinnerComponent,
  ],
  template: `
    <ion-content [scrollY]="false" [fullscreen]="true">
      <div class="map-page">

        <!-- ═══ Map Container ═══ -->
        <div class="map__container" #mapContainer></div>

        <!-- ═══ Gradient Header ═══ -->
        <div class="map__header">
          <div class="header__safe-area"></div>

          <!-- Back + Title row -->
          <div class="header__top-row">
            <button class="header__back" (click)="goBack()" type="button">
              <ui-icon name="arrow-back" size="sm" />
            </button>
            <div class="header__title-group">
              <div class="header__icon-circle">
                <ui-icon name="map" size="md" />
              </div>
              <div class="header__titles">
                <h1 class="header__title">Carte des pharmacies</h1>
                <p class="header__subtitle">{{ pharmacyCount() }} pharmacie{{ pharmacyCount() !== 1 ? 's' : '' }} à proximité</p>
              </div>
            </div>
          </div>
        </div>

        <!-- ═══ Floating Search Card ═══ -->
        <div class="map__search-card">
          <div class="search-card__bar">
            <ui-icon name="search" size="sm" class="search__icon" />
            <input
              type="text"
              class="search__input"
              placeholder="Rechercher par nom ou ville..."
              [ngModel]="searchTerm()"
              (ngModelChange)="onSearchInput($event)"
              inputmode="search"
            />
            @if (searchTerm()) {
              <button class="search__clear" (click)="clearSearch()" type="button">
                <ui-icon name="close-circle" size="sm" />
              </button>
            }
          </div>
        </div>

        <!-- ═══ Floating Locate Button ═══ -->
        <button
          class="map__locate-btn"
          (click)="centerOnUser()"
          type="button"
          [class.map__locate-btn--loading]="geoLoading()"
        >
          @if (geoLoading()) {
            <app-ls-spinner size="sm" />
          } @else {
            <ui-icon name="locate" size="md" />
          }
        </button>

        <!-- ═══ Bottom Sheet ═══ -->
        <div
          class="map__bottom-sheet"
          [class.map__bottom-sheet--expanded]="sheetExpanded()"
        >
          <!-- Drag handle -->
          <button class="sheet__handle-zone" (click)="toggleSheet()" type="button">
            <div class="sheet__handle"></div>
            <div class="sheet__title-row">
              <span class="sheet__title">
                @if (isLoading()) {
                  Recherche en cours...
                } @else {
                  {{ pharmacyCount() }} pharmacie{{ pharmacyCount() !== 1 ? 's' : '' }} à proximité
                }
              </span>
              <ui-icon
                name="chevron-down"
                size="sm"
                class="sheet__chevron"
                [class.sheet__chevron--up]="sheetExpanded()"
              />
            </div>
          </button>

          <!-- Loading -->
          @if (isLoading()) {
            <div class="sheet__loading">
              <app-ls-spinner size="sm" />
            </div>
          }

          <!-- List -->
          @if (!isLoading() && sheetExpanded()) {
            <div class="sheet__list">
              @for (pharmacy of pharmacies(); track pharmacy.id) {
                <button
                  class="sheet__item"
                  [class.sheet__item--active]="selectedPharmacyId() === pharmacy.id"
                  (click)="selectPharmacy(pharmacy)"
                  type="button"
                >
                  <div class="item__icon">
                    <ui-icon name="pharmacy" size="sm" />
                  </div>
                  <div class="item__info">
                    <span class="item__name">{{ pharmacy.name }}</span>
                    <span class="item__address">{{ pharmacy.address }}, {{ pharmacy.city }}</span>
                    <span class="item__distance">
                      <ui-icon name="map-pin" size="sm" />
                      {{ formatDistance(pharmacy.distance) }}
                    </span>
                  </div>
                  <div
                    class="item__status"
                    [class.item__status--open]="pharmacy.isOnline"
                  ></div>
                </button>
              }
            </div>
          }
        </div>

      </div>
    </ion-content>
  `,
  styles: [
    `
      .map-page {
        position: relative;
        width: 100%;
        height: 100%;
      }

      /* ═══ Map Container ═══ */
      .map__container {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 1;
      }

      /* ═══ Gradient Header ═══ */
      .map__header {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        z-index: 1000;
        background: linear-gradient(135deg, #92400e, #d97706, #f59e0b);
        padding: 0 var(--ls-space-4) var(--ls-space-5);
        border-bottom-left-radius: var(--ls-radius-xl);
        border-bottom-right-radius: var(--ls-radius-xl);
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
      }

      .header__safe-area {
        height: env(safe-area-inset-top, 0px);
      }

      .header__top-row {
        display: flex;
        align-items: center;
        gap: var(--ls-space-3);
        padding: var(--ls-space-3) 0 var(--ls-space-1);
      }

      .header__back {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 40px;
        height: 40px;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.2);
        border: none;
        color: #ffffff;
        cursor: pointer;
        flex-shrink: 0;
        -webkit-tap-highlight-color: transparent;
        backdrop-filter: blur(4px);
        transition: background var(--ls-transition-fast),
          transform var(--ls-transition-fast);
      }

      .header__back:active {
        background: rgba(255, 255, 255, 0.35);
        transform: scale(0.9);
      }

      .header__title-group {
        display: flex;
        align-items: center;
        gap: var(--ls-space-3);
        flex: 1;
        min-width: 0;
      }

      .header__icon-circle {
        width: 44px;
        height: 44px;
        border-radius: var(--ls-radius-md);
        background: rgba(255, 255, 255, 0.2);
        backdrop-filter: blur(4px);
        display: flex;
        align-items: center;
        justify-content: center;
        color: #ffffff;
        flex-shrink: 0;
      }

      .header__titles {
        flex: 1;
        min-width: 0;
      }

      .header__title {
        font-family: 'Montserrat', 'Inter', sans-serif;
        font-weight: var(--ls-font-bold);
        font-size: var(--ls-text-lg);
        color: #ffffff;
        margin: 0;
        line-height: 1.2;
      }

      .header__subtitle {
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-xs);
        font-weight: var(--ls-font-medium);
        color: rgba(255, 255, 255, 0.7);
        margin: 2px 0 0;
        line-height: 1;
      }

      /* ═══ Floating Search Card ═══ */
      .map__search-card {
        position: absolute;
        top: calc(env(safe-area-inset-top, 0px) + 76px);
        left: var(--ls-space-4);
        right: var(--ls-space-4);
        z-index: 1001;
        padding: var(--ls-space-3) var(--ls-space-4);
        background: var(--ls-surface-elevated);
        border-radius: var(--ls-radius-lg);
        box-shadow: var(--ls-shadow-lg);
      }

      .search-card__bar {
        display: flex;
        align-items: center;
        gap: var(--ls-space-2);
        background: var(--ls-gray-50);
        border: 1px solid var(--ls-gray-200);
        border-radius: var(--ls-radius-lg);
        padding: 0 var(--ls-space-3);
      }

      .search__icon {
        color: var(--ls-gray-400);
        flex-shrink: 0;
      }

      .search__input {
        flex: 1;
        border: none;
        background: transparent;
        padding: 12px 0;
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
        -webkit-tap-highlight-color: transparent;
      }

      /* ═══ Locate Button ═══ */
      .map__locate-btn {
        position: absolute;
        right: var(--ls-space-4);
        bottom: calc(88px + var(--ls-space-4));
        z-index: 1000;
        width: 48px;
        height: 48px;
        border-radius: var(--ls-radius-full);
        background: linear-gradient(135deg, #d97706, #f59e0b);
        color: #ffffff;
        border: none;
        box-shadow: var(--ls-shadow-lg);
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        transition: transform var(--ls-transition-fast);
      }

      .map__locate-btn:active {
        transform: scale(0.92);
      }

      /* ═══ Bottom Sheet ═══ */
      .map__bottom-sheet {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 1000;
        background: var(--ls-surface-elevated);
        border-top-left-radius: var(--ls-radius-2xl);
        border-top-right-radius: var(--ls-radius-2xl);
        box-shadow: 0 -4px 20px rgba(0, 0, 0, 0.15);
        max-height: 88px;
        overflow: hidden;
        transition: max-height 0.3s ease;
      }

      .map__bottom-sheet--expanded {
        max-height: 55vh;
      }

      .sheet__handle-zone {
        display: block;
        width: 100%;
        padding: var(--ls-space-2) var(--ls-space-4) var(--ls-space-3);
        background: transparent;
        border: none;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        text-align: left;
        font-family: var(--ls-font-family);
      }

      .sheet__handle {
        width: 40px;
        height: 4px;
        background: var(--ls-gray-300);
        border-radius: var(--ls-radius-full);
        margin: 0 auto var(--ls-space-2);
      }

      .sheet__title-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
      }

      .sheet__title {
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-sm);
        font-weight: var(--ls-font-semibold);
        color: var(--ls-gray-700);
      }

      .sheet__chevron {
        color: var(--ls-gray-400);
        transition: transform 0.3s ease;
      }

      .sheet__chevron--up {
        transform: rotate(180deg);
      }

      .sheet__loading {
        display: flex;
        justify-content: center;
        padding: var(--ls-space-4);
      }

      .sheet__list {
        overflow-y: auto;
        max-height: calc(55vh - 88px);
        padding: 0 var(--ls-space-4) calc(env(safe-area-inset-bottom, 0px) + var(--ls-space-4));
      }

      /* ─── List Items ─── */
      .sheet__item {
        display: flex;
        align-items: center;
        gap: var(--ls-space-3);
        width: 100%;
        padding: var(--ls-space-3);
        border: none;
        background: transparent;
        border-bottom: 1px solid var(--ls-gray-100);
        border-radius: var(--ls-radius-md);
        text-align: left;
        font-family: var(--ls-font-family);
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        transition: background var(--ls-transition-fast);
      }

      .sheet__item:last-child {
        border-bottom: none;
      }

      .sheet__item:active {
        background: var(--ls-gray-50);
      }

      .sheet__item--active {
        background: var(--ls-tertiary-50);
      }

      .item__icon {
        width: 40px;
        height: 40px;
        border-radius: var(--ls-radius-md);
        background: var(--ls-tertiary-50);
        color: var(--ls-tertiary-500);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }

      .sheet__item--active .item__icon {
        background: var(--ls-tertiary-500);
        color: #ffffff;
      }

      .item__info {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      .item__name {
        font-weight: var(--ls-font-semibold);
        font-size: var(--ls-text-sm);
        color: var(--ls-gray-800);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .item__address {
        font-size: var(--ls-text-xs);
        color: var(--ls-gray-500);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .item__distance {
        display: flex;
        align-items: center;
        gap: var(--ls-space-1);
        font-size: var(--ls-text-xs);
        color: var(--ls-tertiary-500);
        font-weight: var(--ls-font-medium);
      }

      .item__status {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: var(--ls-gray-300);
        flex-shrink: 0;
      }

      .item__status--open {
        background: #10b981;
      }

      /* ═══ Dark Mode ═══ */
      @media (prefers-color-scheme: dark) {
        .map__header {
          background: linear-gradient(135deg, #78350f, #92400e, #d97706);
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
        }

        .map__search-card {
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
        }

        .search-card__bar {
          background: var(--ls-surface-elevated);
          border-color: rgba(255, 255, 255, 0.08);
        }

        .search__input {
          color: var(--ls-gray-100);
        }

        .map__bottom-sheet {
          box-shadow: 0 -4px 20px rgba(0, 0, 0, 0.4);
        }

        .sheet__handle {
          background: var(--ls-gray-600);
        }

        .sheet__title {
          color: var(--ls-gray-300);
        }

        .sheet__item {
          border-bottom-color: rgba(255, 255, 255, 0.06);
        }

        .sheet__item:active {
          background: rgba(255, 255, 255, 0.05);
        }

        .sheet__item--active {
          background: rgba(217, 119, 6, 0.15);
        }

        .item__icon {
          background: rgba(217, 119, 6, 0.15);
        }

        .sheet__item--active .item__icon {
          background: var(--ls-tertiary-500);
        }

        .item__name {
          color: var(--ls-gray-100);
        }

        .item__address {
          color: var(--ls-gray-400);
        }
      }
    `,
  ],
})
export class PharmacyMapPage implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('mapContainer') mapContainer!: ElementRef<HTMLDivElement>;

  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly ngZone = inject(NgZone);
  private readonly pharmacyService = inject(PharmacyService);
  private readonly geoService = inject(GeolocationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly searchSubject = new Subject<string>();

  readonly pharmacies = this.pharmacyService.pharmacies;
  readonly position = this.geoService.position;
  readonly geoLoading = this.geoService.isLoading;
  readonly isLoading = signal(false);
  readonly searchTerm = signal('');
  readonly radiusKm = signal(5);
  readonly pharmacyCount = computed(() => this.pharmacies().length);
  readonly sheetExpanded = signal(false);
  readonly selectedPharmacyId = signal<string | null>(null);

  private map: L.Map | null = null;
  private userMarker: L.Marker | null = null;
  private readonly markers = new Map<string, L.Marker>();

  ngOnInit(): void {
    this.searchSubject
      .pipe(
        debounceTime(400),
        distinctUntilChanged(),
        switchMap((term) => {
          const pos = this.position();
          if (!pos) return of([]);
          return this.pharmacyService.findNearby(pos.lat, pos.lng, {
            radius: this.radiusKm() * 1000,
            search: term || undefined,
          });
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.isLoading.set(false);
        this.updateMarkers(this.pharmacies());
        // Auto-expand sheet when search results arrive
        if (this.searchTerm()) {
          this.sheetExpanded.set(true);
        }
      });
  }

  async ngAfterViewInit(): Promise<void> {
    await this.waitForContainer();
    this.initMap();
    await this.requestLocation();
  }

  ngOnDestroy(): void {
    const map = this.map;
    if (map) {
      map.remove();
      this.map = null;
    }
  }

  // ─── Public Methods ──────────────────────────────────────

  goBack(): void {
    this.location.back();
  }

  onSearchInput(value: string): void {
    this.searchTerm.set(value);
    this.isLoading.set(true);
    this.searchSubject.next(value);
  }

  clearSearch(): void {
    this.searchTerm.set('');
    this.searchSubject.next('');
  }

  toggleSheet(): void {
    this.sheetExpanded.update((v) => !v);
    setTimeout(() => {
      this.ngZone.runOutsideAngular(() => {
        const map = this.map;
        if (map) {
          map.invalidateSize();
        }
      });
    }, 350);
  }

  selectPharmacy(pharmacy: PharmacyNearby): void {
    const previousId = this.selectedPharmacyId();
    this.selectedPharmacyId.set(pharmacy.id);

    // Update previous marker icon
    if (previousId) {
      const prevMarker = this.markers.get(previousId);
      if (prevMarker) {
        prevMarker.setIcon(this.createPharmacyIcon(false));
      }
    }

    // Update selected marker icon
    const newMarker = this.markers.get(pharmacy.id);
    if (newMarker) {
      newMarker.setIcon(this.createPharmacyIcon(true));
    }

    // Fly to pharmacy
    this.ngZone.runOutsideAngular(() => {
      const map = this.map;
      if (map) {
        map.flyTo([pharmacy.lat, pharmacy.lng], 16, { duration: 0.8 });
      }
    });
  }

  centerOnUser(): void {
    const pos = this.position();
    if (pos) {
      this.ngZone.runOutsideAngular(() => {
        const map = this.map;
        if (map) {
          map.flyTo([pos.lat, pos.lng], 14, { duration: 0.8 });
        }
      });
    }
  }

  formatDistance(meters: number): string {
    return this.pharmacyService.formatDistance(meters);
  }

  openPharmacy(pharmacy: PharmacyNearby): void {
    this.router.navigate(['/client/pharmacy', pharmacy.id]);
  }

  // ─── Private Methods ─────────────────────────────────────

  private initMap(): void {
    this.ngZone.runOutsideAngular(() => {
      const defaultPos = environment.defaultDevPosition;
      const center: [number, number] = defaultPos
        ? [defaultPos.lat, defaultPos.lng]
        : [48.8566, 2.3522];

      this.map = L.map(this.mapContainer.nativeElement, {
        center,
        zoom: 14,
        zoomControl: false,
        attributionControl: false,
      });

      const tileUrl = this.getTileUrl();
      L.tileLayer(tileUrl, { maxZoom: 19 }).addTo(this.map);

      // Re-add attribution in bottom-right
      L.control
        .attribution({ position: 'bottomright', prefix: false })
        .addAttribution('&copy; <a href="https://osm.org/copyright">OSM</a>')
        .addTo(this.map);
    });
  }

  private getTileUrl(): string {
    const prefersDark = window.matchMedia(
      '(prefers-color-scheme: dark)',
    ).matches;
    return prefersDark
      ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
      : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
  }

  private async requestLocation(): Promise<void> {
    const pos = await this.geoService.getCurrentPosition();
    if (pos) {
      this.onPositionReady(pos);
    } else {
      const devPos = environment.defaultDevPosition;
      if (devPos) {
        this.geoService.setManualPosition(devPos.lat, devPos.lng);
        this.onPositionReady(devPos);
      }
    }
  }

  private onPositionReady(pos: GeoPosition): void {
    // Center map on user position
    this.ngZone.runOutsideAngular(() => {
      const map = this.map;
      if (map) {
        map.setView([pos.lat, pos.lng], 14);
        this.addUserMarker(pos);
      }
    });

    // Load pharmacies
    this.loadPharmacies(pos);
  }

  private addUserMarker(pos: GeoPosition): void {
    const map = this.map;
    if (!map) return;

    if (this.userMarker) {
      this.userMarker.remove();
    }

    this.userMarker = L.marker([pos.lat, pos.lng], {
      icon: this.createUserIcon(),
      zIndexOffset: 1000,
    }).addTo(map);
  }

  private loadPharmacies(pos: GeoPosition): void {
    this.isLoading.set(true);
    this.pharmacyService
      .findNearby(pos.lat, pos.lng, {
        radius: this.radiusKm() * 1000,
        search: this.searchTerm() || undefined,
      })
      .subscribe({
        next: (pharmacies) => {
          this.isLoading.set(false);
          this.updateMarkers(pharmacies);
        },
        error: () => this.isLoading.set(false),
      });
  }

  private updateMarkers(pharmacies: PharmacyNearby[]): void {
    this.ngZone.runOutsideAngular(() => {
      const map = this.map;
      if (!map) return;

      // Remove old markers
      this.markers.forEach((m) => m.remove());
      this.markers.clear();

      pharmacies.forEach((pharmacy) => {
        const isSelected = this.selectedPharmacyId() === pharmacy.id;
        const marker = L.marker([pharmacy.lat, pharmacy.lng], {
          icon: this.createPharmacyIcon(isSelected),
        });

        marker.on('click', () => {
          this.ngZone.run(() => {
            this.selectPharmacy(pharmacy);
            if (!this.sheetExpanded()) {
              this.sheetExpanded.set(true);
            }
          });
        });

        marker.addTo(map);
        this.markers.set(pharmacy.id, marker);
      });
    });
  }

  private createPharmacyIcon(isSelected: boolean): L.DivIcon {
    const bg = isSelected ? '#d97706' : '#ffffff';
    const color = isSelected ? '#ffffff' : '#d97706';
    const border = '#d97706';
    const shadow = isSelected
      ? '0 2px 12px rgba(217,119,6,0.5)'
      : '0 2px 8px rgba(0,0,0,0.15)';
    const size = isSelected ? 42 : 36;

    return L.divIcon({
      html: `
        <div style="
          width:${size}px; height:${size}px;
          background:${bg};
          border:2.5px solid ${border};
          border-radius:50% 50% 50% 0;
          transform:rotate(-45deg);
          box-shadow:${shadow};
          display:flex; align-items:center; justify-content:center;
          transition: all 0.2s ease;
        ">
          <svg style="transform:rotate(45deg);" width="16" height="16" viewBox="0 0 24 24" fill="none"
               stroke="${color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <line x1="12" y1="8" x2="12" y2="16"/>
            <line x1="8" y1="12" x2="16" y2="12"/>
          </svg>
        </div>
      `,
      className: '',
      iconSize: [size, size],
      iconAnchor: [size / 2, size],
      popupAnchor: [0, -size],
    });
  }

  private createUserIcon(): L.DivIcon {
    return L.divIcon({
      html: `
        <div style="
          width:16px; height:16px;
          background:#2563EB;
          border:3px solid #ffffff;
          border-radius:50%;
          box-shadow: 0 0 0 4px rgba(37,99,235,0.25), 0 2px 6px rgba(0,0,0,0.2);
        "></div>
      `,
      className: '',
      iconSize: [16, 16],
      iconAnchor: [8, 8],
    });
  }

  private waitForContainer(): Promise<void> {
    return new Promise((resolve) => {
      const check = (): void => {
        const el = this.mapContainer.nativeElement;
        if (el.clientHeight > 0) {
          resolve();
        } else {
          requestAnimationFrame(check);
        }
      };
      requestAnimationFrame(check);
    });
  }
}
