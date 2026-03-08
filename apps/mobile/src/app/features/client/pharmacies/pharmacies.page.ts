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
import {
  IonContent,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonBackButton,
  IonIcon,
  IonSpinner,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  searchOutline,
  closeCircleOutline,
} from 'ionicons/icons';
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
  PharmacyCardComponent,
} from '../../../shared/components';

@Component({
  selector: 'app-pharmacies',
  standalone: true,
  imports: [
    FormsModule,
    IonContent,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonBackButton,
    IonIcon,
    IonSpinner,
    IconComponent,
    LsEmptyStateComponent,
    PharmacyCardComponent,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/client/home" text=""></ion-back-button>
        </ion-buttons>
        <ion-title>Trouver une pharmacie</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content [fullscreen]="true">
      <div class="pharmacies-page">
        <!-- Search -->
        <div class="page__search">
          <ion-icon name="search-outline" class="search__icon"></ion-icon>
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
              <ion-icon name="close-circle-outline"></ion-icon>
            </button>
          }
        </div>

        <!-- Location info -->
        <div class="page__location">
          @if (geoLoading()) {
            <ion-spinner name="dots" class="location__spinner"></ion-spinner>
            <span>Recherche des pharmacies...</span>
          } @else if (position()) {
            <ui-icon name="map-pin" size="sm" />
            <span>
              {{ pharmacyCount() }} pharmacie{{ pharmacyCount() !== 1 ? 's' : '' }}
              dans un rayon de {{ radiusKm() }} km
            </span>
          }
        </div>

        <!-- Loading -->
        @if (isLoading()) {
          <div class="page__loading">
            <ion-spinner name="crescent" color="primary"></ion-spinner>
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
    </ion-content>
  `,
  styles: [
    `
      ion-toolbar {
        --background: var(--ls-surface-primary);
        --color: var(--ls-gray-800);
      }

      ion-title {
        font-family: 'Montserrat', 'Inter', sans-serif;
        font-weight: var(--ls-font-bold);
        font-size: var(--ls-text-lg);
      }

      ion-content {
        --background: var(--ls-surface-secondary);
      }

      .pharmacies-page {
        min-height: 100%;
        padding-bottom: var(--ls-space-10);
      }

      /* ─── Search ─── */
      .page__search {
        display: flex;
        align-items: center;
        gap: var(--ls-space-2);
        background: var(--ls-surface-primary);
        border: 1px solid var(--ls-gray-200);
        border-radius: var(--ls-radius-lg);
        padding: 0 var(--ls-space-3);
        margin: var(--ls-space-4) var(--ls-space-4) 0;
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

      /* ─── Location ─── */
      .page__location {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: var(--ls-space-2);
        padding: var(--ls-space-3) var(--ls-space-4);
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-sm);
        color: var(--ls-gray-500);
      }

      .page__location ui-icon {
        color: var(--ls-primary-500);
      }

      .location__spinner {
        width: 14px;
        height: 14px;
        --color: var(--ls-primary-500);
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
        padding: 0 var(--ls-space-4);
      }

      /* ─── Dark Mode ─── */
      @media (prefers-color-scheme: dark) {
        ion-toolbar {
          --background: var(--ls-surface-primary);
          --color: var(--ls-gray-200);
        }

        .page__search {
          background: var(--ls-surface-elevated);
          border-color: rgba(255, 255, 255, 0.08);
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

  constructor() {
    addIcons({ searchOutline, closeCircleOutline });
  }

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
