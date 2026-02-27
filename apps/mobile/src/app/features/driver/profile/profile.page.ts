import { Component, inject, signal } from '@angular/core';
import { ViewWillEnter } from '@ionic/angular/standalone';
import {
  IonContent,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonIcon,
  IonText,
  IonSpinner,
  IonBadge,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  personOutline,
  logOutOutline,
  documentTextOutline,
  carOutline,
  starOutline,
  star,
  checkmarkCircle,
  timeOutline,
  closeCircle,
} from 'ionicons/icons';
import { AuthService } from '../../../core/services/auth.service';
import { DriverService } from '../../../core/services/driver.service';
import {
  DriverProfileWithRating,
  VEHICLE_TYPE_LABELS,
  VehicleType,
} from '../../../core/models/driver.models';

@Component({
  selector: 'app-driver-profile',
  standalone: true,
  imports: [
    IonContent,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonIcon,
    IonText,
    IonSpinner,
    IonBadge,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>Profil</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      @if (isLoading()) {
        <div class="loading-center">
          <ion-spinner name="crescent"></ion-spinner>
        </div>
      } @else if (profile()) {
        <div class="profile-header">
          <div class="avatar">
            <ion-icon name="person-outline"></ion-icon>
          </div>
          <h2>{{ profile()!.firstName }} {{ profile()!.lastName }}</h2>

          @if (profile()!.averageRating !== null) {
            <div class="rating">
              @for (i of starArray; track i) {
                <ion-icon
                  [name]="i <= roundedRating() ? 'star' : 'star-outline'"
                  class="star-icon"
                ></ion-icon>
              }
              <span class="rating-text">
                {{ profile()!.averageRating!.toFixed(1) }}
                ({{ profile()!.reviewCount }} avis)
              </span>
            </div>
          } @else {
            <ion-text color="medium">
              <p class="no-rating">Pas encore de note</p>
            </ion-text>
          }
        </div>

        <div class="section">
          <h3>
            <ion-icon name="car-outline"></ion-icon>
            Véhicule
          </h3>
          <div class="info-row">
            <span class="info-label">Type</span>
            <span class="info-value">{{ getVehicleLabel(profile()!.vehicleType) }}</span>
          </div>
        </div>

        <div class="section">
          <h3>
            <ion-icon name="document-text-outline"></ion-icon>
            Documents
          </h3>
          <div class="doc-row">
            <span>Pièce d'identité</span>
            @if (profile()!.idDocUrl) {
              <ion-badge color="success">
                <ion-icon name="checkmark-circle"></ion-icon> Validé
              </ion-badge>
            } @else {
              <ion-badge color="warning">
                <ion-icon name="time-outline"></ion-icon> Non fourni
              </ion-badge>
            }
          </div>
          <div class="doc-row">
            <span>Kbis</span>
            @if (profile()!.kbisUrl) {
              <ion-badge color="success">
                <ion-icon name="checkmark-circle"></ion-icon> Validé
              </ion-badge>
            } @else {
              <ion-badge color="warning">
                <ion-icon name="time-outline"></ion-icon> Non fourni
              </ion-badge>
            }
          </div>
          <div class="doc-row">
            <span>RIB/IBAN</span>
            @if (profile()!.ribIban) {
              <ion-badge color="success">
                <ion-icon name="checkmark-circle"></ion-icon> Enregistré
              </ion-badge>
            } @else {
              <ion-badge color="danger">
                <ion-icon name="close-circle"></ion-icon> Manquant
              </ion-badge>
            }
          </div>
        </div>

        <div class="section">
          <h3>
            <ion-icon name="person-outline"></ion-icon>
            Informations
          </h3>
          <div class="info-row">
            <span class="info-label">Statut</span>
            @if (profile()!.isValidated) {
              <ion-badge color="success">Validé</ion-badge>
            } @else {
              <ion-badge color="warning">En attente</ion-badge>
            }
          </div>
          <div class="info-row">
            <span class="info-label">Membre depuis</span>
            <span class="info-value">{{ formatDate(profile()!.createdAt) }}</span>
          </div>
        </div>

        <div class="logout-section">
          <button class="logout-btn" (click)="logout()">
            <ion-icon name="log-out-outline"></ion-icon>
            <span>Se déconnecter</span>
          </button>
        </div>
      }
    </ion-content>
  `,
  styles: [
    `
      .loading-center {
        display: flex;
        justify-content: center;
        padding: 60px 0;
      }

      .profile-header {
        display: flex;
        flex-direction: column;
        align-items: center;
        padding: 28px 16px 20px;
      }

      .avatar {
        width: 80px;
        height: 80px;
        border-radius: 50%;
        background: var(--ion-color-secondary);
        display: flex;
        align-items: center;
        justify-content: center;
        margin-bottom: 12px;

        ion-icon {
          font-size: 40px;
          color: white;
        }
      }

      .profile-header h2 {
        font-size: 22px;
        font-weight: 700;
        margin: 0 0 8px;
      }

      .rating {
        display: flex;
        align-items: center;
        gap: 2px;
      }

      .star-icon {
        font-size: 18px;
        color: var(--ion-color-tertiary);
      }

      .rating-text {
        margin-left: 6px;
        font-size: 14px;
        color: var(--ion-color-medium);
      }

      .no-rating {
        font-size: 14px;
        margin: 0;
      }

      .section {
        margin: 0 16px;
        padding: 16px;
        background: var(--ion-card-background, white);
        border-radius: 12px;
        margin-bottom: 12px;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
      }

      .section h3 {
        font-size: 15px;
        font-weight: 600;
        margin: 0 0 12px;
        display: flex;
        align-items: center;
        gap: 8px;
        color: var(--ion-color-secondary);

        ion-icon {
          font-size: 18px;
        }
      }

      .info-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 8px 0;
      }

      .info-row + .info-row {
        border-top: 1px solid var(--ion-color-light);
      }

      .info-label {
        font-size: 14px;
        color: var(--ion-color-medium);
      }

      .info-value {
        font-size: 14px;
        font-weight: 500;
      }

      .doc-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 8px 0;

        span {
          font-size: 14px;
        }

        ion-badge {
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 12px;
          padding: 4px 8px;

          ion-icon {
            font-size: 14px;
          }
        }
      }

      .doc-row + .doc-row {
        border-top: 1px solid var(--ion-color-light);
      }

      .logout-section {
        padding: 24px 16px 40px;
      }

      .logout-btn {
        width: 100%;
        height: 48px;
        background: white;
        border: 1.5px solid var(--ion-color-danger);
        border-radius: 12px;
        color: var(--ion-color-danger);
        font-size: 15px;
        font-weight: 600;
        font-family: inherit;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;

        ion-icon {
          font-size: 20px;
        }
      }
    `,
  ],
})
export class DriverProfilePage implements ViewWillEnter {
  private readonly authService = inject(AuthService);
  private readonly driverService = inject(DriverService);

  readonly profile = signal<DriverProfileWithRating | null>(null);
  readonly isLoading = signal(false);
  readonly starArray = [1, 2, 3, 4, 5];

  constructor() {
    addIcons({
      personOutline,
      logOutOutline,
      documentTextOutline,
      carOutline,
      starOutline,
      star,
      checkmarkCircle,
      timeOutline,
      closeCircle,
    });
  }

  roundedRating(): number {
    const r = this.profile()?.averageRating;
    return r ? Math.round(r) : 0;
  }

  ionViewWillEnter(): void {
    this.loadProfile();
  }

  loadProfile(): void {
    this.isLoading.set(true);
    this.driverService.getProfileWithRating().subscribe({
      next: (p) => {
        this.profile.set(p);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
      },
    });
  }

  getVehicleLabel(type: string): string {
    return VEHICLE_TYPE_LABELS[type as VehicleType] ?? type;
  }

  formatDate(dateStr: string): string {
    const d = new Date(dateStr);
    return d.toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
    });
  }

  logout(): void {
    this.authService.logout().subscribe();
  }
}
