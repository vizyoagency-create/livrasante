import {
  Component,
  inject,
  signal,
  OnInit,
  computed,
  DestroyRef,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged, switchMap, of } from 'rxjs';
import { Location } from '@angular/common';
import { IconComponent } from '@livrasante/ui';
import { PharmacyService } from '../../../core/services/pharmacy.service';
import {
  GeolocationService,
  GeoPosition,
} from '../../../core/services/geolocation.service';
import { PharmacyNearby } from '../../../core/models/pharmacy.models';
import { environment } from '../../../../environments/environment';
import {
  LsEmptyStateComponent,
  LsPageComponent,
  LsSpinnerComponent,
  PharmacyCardComponent,
} from '../../../shared/components';

@Component({
  selector: 'app-pharmacies',
  standalone: true,
  imports: [
    FormsModule,
    IconComponent,
    LsPageComponent,
    LsSpinnerComponent,
    LsEmptyStateComponent,
    PharmacyCardComponent,
  ],
  template: `
    <app-ls-page>
      <div class="pharmacies-page">
        <!-- ═══ Custom Header ═══ -->
        <div class="page__header">
          <div class="header__safe-area"></div>

          <!-- Back + Title row -->
          <div class="header__top-row">
            <button class="header__back" (click)="goBack()" type="button">
              <ui-icon name="arrow-back" size="sm" />
            </button>
            <div class="header__title-group">
              <div class="header__icon-circle">
                <ui-icon name="pharmacy" size="md" />
              </div>
              <div class="header__titles">
                <h1 class="header__title">Trouver une pharmacie</h1>
                <p class="header__subtitle">Pharmacies près de chez vous</p>
              </div>
            </div>
          </div>

          <!-- Search bar -->
          <div class="header__search">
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

          <!-- Location pill -->
          <div class="header__location">
            @if (geoLoading()) {
              <app-ls-spinner size="sm" class="location__spinner" />
              <span>Recherche des pharmacies...</span>
            } @else if (position()) {
              <ui-icon name="map-pin" size="sm" />
              <span>
                {{ pharmacyCount() }} pharmacie{{ pharmacyCount() !== 1 ? 's' : '' }}
                dans un rayon de {{ radiusKm() }} km
              </span>
            }
          </div>
        </div>

        <!-- ═══ Content ═══ -->

        <!-- Loading -->
        @if (isLoading()) {
          <div class="page__loading">
            <app-ls-spinner />
          </div>
        }

        <!-- List -->
        @if (!isLoading() && pharmacies().length > 0) {
          <div class="page__list">
            @for (pharmacy of pharmacies(); track pharmacy.id; let i = $index) {
              <app-pharmacy-card
                [pharmacy]="pharmacy"
                [index]="i"
                (cardClicked)="openPharmacy(pharmacy)"
                (orderClicked)="openPharmacy(pharmacy)"
              />
            }
          </div>
        }

        <!-- Empty State -->
        @if (!isLoading() && pharmacies().length === 0 && position()) {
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
        }
      </div>
    </app-ls-page>
  `,
  styles: [
    `
      :host ::ng-deep ion-content {
        --background: var(--ls-surface-secondary);
      }

      .pharmacies-page {
        min-height: 100%;
        padding-bottom: var(--ls-space-10);
      }

      /* ═══ Custom Header ═══ */
      .page__header {
        background: var(--ls-surface-primary);
        padding: 0 var(--ls-space-4) var(--ls-space-4);
        border-bottom: 1px solid var(--ls-gray-100);
        position: relative;
      }

      .header__safe-area {
        height: env(safe-area-inset-top, 0px);
      }

      /* ─── Back + Title Row ─── */
      .header__top-row {
        display: flex;
        align-items: center;
        gap: var(--ls-space-3);
        padding: var(--ls-space-3) 0 var(--ls-space-2);
      }

      .header__back {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 40px;
        height: 40px;
        border-radius: 50%;
        background: var(--ls-primary-50);
        border: none;
        color: var(--ls-primary-600);
        font-size: 22px;
        cursor: pointer;
        flex-shrink: 0;
        -webkit-tap-highlight-color: transparent;
        transition: background var(--ls-transition-fast),
          transform var(--ls-transition-fast);
      }

      .header__back:active {
        background: var(--ls-primary-100);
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
        background: var(--ls-primary-50);
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--ls-primary-500);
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
        color: var(--ls-gray-800);
        margin: 0;
        line-height: 1.2;
      }

      .header__subtitle {
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-xs);
        font-weight: var(--ls-font-medium);
        color: var(--ls-gray-400);
        margin: 2px 0 0;
        line-height: 1;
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
        margin-top: var(--ls-space-2);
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
        font-size: 20px;
        -webkit-tap-highlight-color: transparent;
      }

      /* ─── Location Pill ─── */
      .header__location {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: var(--ls-space-2);
        padding: var(--ls-space-2) 0 0;
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-sm);
        color: var(--ls-gray-500);
      }

      .header__location ui-icon {
        color: var(--ls-primary-500);
      }

      .location__spinner {
        display: inline-flex;
      }

      /* ─── Loading ─── */
      .page__loading {
        display: flex;
        justify-content: center;
        padding: var(--ls-space-12) 0;
      }

      /* ─── List ─── */
      .page__list {
        display: flex;
        flex-direction: column;
        gap: var(--ls-space-4);
        padding: var(--ls-space-4) var(--ls-space-4) 0;
      }

      /* ─── Dark Mode ─── */
      @media (prefers-color-scheme: dark) {
        .page__header {
          border-bottom-color: rgba(255, 255, 255, 0.06);
        }

        .header__back {
          background: rgba(27, 122, 74, 0.12);
          color: var(--ls-primary-400);
        }

        .header__back:active {
          background: rgba(27, 122, 74, 0.2);
        }

        .header__icon-circle {
          background: rgba(27, 122, 74, 0.15);
          color: var(--ls-primary-400);
        }

        .header__title {
          color: var(--ls-gray-100);
        }

        .header__subtitle {
          color: var(--ls-gray-500);
        }

        .header__search {
          background: var(--ls-surface-elevated);
          border-color: rgba(255, 255, 255, 0.08);
        }

        .search__input {
          color: var(--ls-gray-100);
        }
      }
    `,
  ],
})
export class PharmaciesPage implements OnInit {
  private readonly router = inject(Router);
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

  private readonly location = inject(Location);

  ngOnInit(): void {
    this.requestLocation();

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
      });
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

  goBack(): void {
    this.location.back();
  }

  openPharmacy(pharmacy: PharmacyNearby): void {
    this.router.navigate(['/client/pharmacy', pharmacy.id]);
  }

  private async requestLocation(): Promise<void> {
    const pos = await this.geoService.getCurrentPosition();
    if (pos) {
      this.loadPharmacies(pos);
    } else {
      const devPos = environment.defaultDevPosition;
      if (devPos) {
        this.geoService.setManualPosition(devPos.lat, devPos.lng);
        this.loadPharmacies(devPos);
      }
    }
  }

  private loadPharmacies(pos: GeoPosition): void {
    this.isLoading.set(true);
    this.pharmacyService
      .findNearby(pos.lat, pos.lng, {
        radius: this.radiusKm() * 1000,
        search: this.searchTerm() || undefined,
      })
      .subscribe({
        next: () => this.isLoading.set(false),
        error: () => this.isLoading.set(false),
      });
  }
}
