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
  checkmarkCircleOutline,
  timeOutline,
  closeCircle,
  saveOutline,
} from 'ionicons/icons';
import { AuthService } from '../../../core/services/auth.service';
import { DriverService } from '../../../core/services/driver.service';
import {
  DriverProfileWithRating,
  VEHICLE_TYPE_LABELS,
  VehicleType,
} from '../../../core/models/driver.models';
import { DocumentUploadComponent } from '../../../shared/components/document-upload.component';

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
    DocumentUploadComponent,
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

          <app-document-upload
            label="Pièce d'identité (CNI ou Passeport)"
            icon="person-outline"
            [currentUrl]="profile()!.idDocUrl"
            uploadEndpoint="/upload/driver-id"
            (uploaded)="onDocUploaded('idDocUrl', $event)"
          ></app-document-upload>

          <div class="doc-spacer"></div>

          <app-document-upload
            label="Extrait Kbis (auto-entrepreneur)"
            icon="document-text-outline"
            [currentUrl]="profile()!.kbisUrl"
            uploadEndpoint="/upload/driver-kbis"
            (uploaded)="onDocUploaded('kbisUrl', $event)"
          ></app-document-upload>

          <div class="doc-spacer"></div>

          <div class="iban-section">
            <label class="iban-label" for="profile-iban">RIB/IBAN</label>
            @if (isEditingIban()) {
              <div class="iban-edit">
                <div class="iban-input-wrapper">
                  <input
                    id="profile-iban"
                    type="text"
                    [value]="editIbanValue()"
                    (input)="onIbanInput($event)"
                    placeholder="FR76 1234 5678 9012 3456 7890 123"
                    autocomplete="off"
                  />
                </div>
                <button
                  class="iban-save-btn"
                  [disabled]="!isIbanValid() || isSavingIban()"
                  (click)="saveIban()"
                >
                  @if (isSavingIban()) {
                    <ion-spinner name="crescent"></ion-spinner>
                  } @else {
                    <ion-icon name="checkmark-circle-outline"></ion-icon>
                  }
                </button>
              </div>
            } @else {
              <button class="iban-display" type="button" (click)="startEditIban()">
                @if (profile()!.ribIban) {
                  <span class="iban-value">{{ getMaskedIban() }}</span>
                  <ion-badge color="success">
                    <ion-icon name="checkmark-circle"></ion-icon> Enregistré
                  </ion-badge>
                } @else {
                  <span class="iban-placeholder">Ajouter votre IBAN</span>
                  <ion-badge color="danger">
                    <ion-icon name="close-circle"></ion-icon> Manquant
                  </ion-badge>
                }
              </button>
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

        @if (successMessage()) {
          <div class="success-banner">
            <ion-icon name="checkmark-circle-outline"></ion-icon>
            <p>{{ successMessage() }}</p>
          </div>
        }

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

      .doc-spacer {
        height: 10px;
      }

      /* ─── IBAN Section ──────────────── */
      .iban-section {
        margin-top: 10px;
        padding-top: 10px;
        border-top: 1px solid var(--ion-color-light);
      }

      .iban-label {
        font-size: 13px;
        font-weight: 600;
        color: var(--ion-color-medium);
        margin-bottom: 8px;
        display: block;
      }

      .iban-display {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 10px 0;
        cursor: pointer;
        width: 100%;
        background: none;
        border: none;
        font-family: inherit;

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

      .iban-value {
        font-size: 14px;
        font-weight: 500;
        font-family: monospace;
      }

      .iban-placeholder {
        font-size: 14px;
        color: var(--ion-color-medium);
      }

      .iban-edit {
        display: flex;
        gap: 8px;
        align-items: center;
      }

      .iban-input-wrapper {
        flex: 1;
        height: 44px;
        padding: 0 12px;
        background: white;
        border-radius: 10px;
        border: 1.5px solid #e5e7eb;
        display: flex;
        align-items: center;

        &:focus-within {
          border-color: var(--ion-color-secondary);
        }

        input {
          flex: 1;
          border: none;
          outline: none;
          background: transparent;
          font-size: 14px;
          font-family: monospace;
          color: var(--ion-text-color);
          height: 100%;
        }
      }

      .iban-save-btn {
        width: 44px;
        height: 44px;
        border-radius: 10px;
        background: var(--ion-color-success);
        border: none;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        flex-shrink: 0;

        &:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }

        ion-icon {
          font-size: 22px;
          color: white;
        }

        ion-spinner {
          color: white;
          width: 20px;
          height: 20px;
        }
      }

      .success-banner {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 12px 16px;
        margin: 0 16px 12px;
        background: var(--ion-color-success);
        border-radius: 12px;

        ion-icon {
          font-size: 20px;
          color: white;
          flex-shrink: 0;
        }

        p {
          margin: 0;
          color: white;
          font-size: 13px;
        }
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

  // IBAN editing
  readonly isEditingIban = signal(false);
  readonly editIbanValue = signal('');
  readonly isSavingIban = signal(false);

  readonly successMessage = signal('');
  private successTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    addIcons({
      personOutline,
      logOutOutline,
      documentTextOutline,
      carOutline,
      starOutline,
      star,
      checkmarkCircle,
      checkmarkCircleOutline,
      timeOutline,
      closeCircle,
      saveOutline,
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

  getMaskedIban(): string {
    const iban = this.profile()?.ribIban ?? '';
    if (iban.length < 8) return iban;
    return iban.substring(0, 4) + ' **** ' + iban.substring(iban.length - 4);
  }

  // ─── Document upload ──────────────────────────────────────────

  onDocUploaded(field: 'idDocUrl' | 'kbisUrl', key: string): void {
    this.driverService.updateProfile({ [field]: key }).subscribe({
      next: () => {
        this.showSuccess('Document enregistré');
        this.loadProfile();
      },
    });
  }

  // ─── IBAN editing ─────────────────────────────────────────────

  startEditIban(): void {
    this.editIbanValue.set(this.profile()?.ribIban ?? '');
    this.isEditingIban.set(true);
  }

  onIbanInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.editIbanValue.set(input.value);
  }

  isIbanValid(): boolean {
    const iban = this.editIbanValue().replace(/\s/g, '');
    if (!iban) return false;
    return /^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/i.test(iban);
  }

  saveIban(): void {
    if (!this.isIbanValid()) return;
    this.isSavingIban.set(true);
    this.driverService
      .updateProfile({ ribIban: this.editIbanValue().replace(/\s/g, '') })
      .subscribe({
        next: () => {
          this.isSavingIban.set(false);
          this.isEditingIban.set(false);
          this.showSuccess('IBAN enregistré');
          this.loadProfile();
        },
        error: () => {
          this.isSavingIban.set(false);
        },
      });
  }

  // ─── Helpers ──────────────────────────────────────────────────

  private showSuccess(msg: string): void {
    if (this.successTimer) clearTimeout(this.successTimer);
    this.successMessage.set(msg);
    this.successTimer = setTimeout(() => {
      this.successMessage.set('');
    }, 3000);
  }

  logout(): void {
    this.authService.logout().subscribe();
  }
}
