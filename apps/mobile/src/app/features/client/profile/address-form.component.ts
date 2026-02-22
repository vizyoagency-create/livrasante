import { Component, inject, Input, OnInit, signal } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  IonContent,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonButton,
  IonIcon,
  IonSpinner,
  IonToggle,
  ModalController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { closeOutline, locationOutline, checkmarkOutline } from 'ionicons/icons';
import { ClientService } from '../../../core/services/client.service';
import { Address } from '../../../core/models/client.models';

@Component({
  selector: 'app-address-form',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    IonContent,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonIcon,
    IonSpinner,
    IonToggle,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-button (click)="dismiss()">
            <ion-icon name="close-outline"></ion-icon>
          </ion-button>
        </ion-buttons>
        <ion-title>{{ address ? 'Modifier' : 'Nouvelle' }} adresse</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <form [formGroup]="form" (ngSubmit)="onSubmit()" class="address-form">
        <div class="form-field">
          <label class="field-label" for="addr-label">Libellé</label>
          <div class="input-wrapper" [class.error]="showError('label')">
            <input
              id="addr-label"
              type="text"
              formControlName="label"
              placeholder="Ex: Domicile, Bureau..."
            />
          </div>
          @if (showError('label')) {
            <span class="error-text">Le libellé est requis (min. 2 caractères)</span>
          }
        </div>

        <div class="form-field">
          <label class="field-label" for="addr-street">Adresse</label>
          <div class="input-wrapper" [class.error]="showError('street')">
            <input
              id="addr-street"
              type="text"
              formControlName="street"
              placeholder="12 rue de la Paix"
            />
          </div>
          @if (showError('street')) {
            <span class="error-text">L'adresse est requise (min. 3 caractères)</span>
          }
        </div>

        <div class="form-row">
          <div class="form-field">
            <label class="field-label" for="addr-postalCode">Code postal</label>
            <div class="input-wrapper" [class.error]="showError('postalCode')">
              <input
                id="addr-postalCode"
                type="text"
                formControlName="postalCode"
                placeholder="75002"
                inputmode="numeric"
              />
            </div>
            @if (showError('postalCode')) {
              <span class="error-text">Code postal invalide (5 chiffres)</span>
            }
          </div>

          <div class="form-field">
            <label class="field-label" for="addr-city">Ville</label>
            <div class="input-wrapper" [class.error]="showError('city')">
              <input
                id="addr-city"
                type="text"
                formControlName="city"
                placeholder="Paris"
              />
            </div>
            @if (showError('city')) {
              <span class="error-text">La ville est requise</span>
            }
          </div>
        </div>

        <div class="form-row">
          <div class="form-field">
            <label class="field-label" for="addr-lat">Latitude</label>
            <div class="input-wrapper" [class.error]="showError('lat')">
              <input
                id="addr-lat"
                type="text"
                formControlName="lat"
                placeholder="48.8698"
                inputmode="decimal"
              />
            </div>
          </div>

          <div class="form-field">
            <label class="field-label" for="addr-lng">Longitude</label>
            <div class="input-wrapper" [class.error]="showError('lng')">
              <input
                id="addr-lng"
                type="text"
                formControlName="lng"
                placeholder="2.3311"
                inputmode="decimal"
              />
            </div>
          </div>
        </div>

        <div class="form-toggle">
          <ion-toggle formControlName="isDefault" labelPlacement="start">
            Adresse par défaut
          </ion-toggle>
        </div>

        @if (errorMessage()) {
          <div class="error-banner">
            <p>{{ errorMessage() }}</p>
          </div>
        }

        <button
          type="submit"
          class="submit-btn"
          [disabled]="form.invalid || isSaving()"
        >
          @if (isSaving()) {
            <ion-spinner name="crescent"></ion-spinner>
          } @else {
            <ion-icon name="checkmark-outline"></ion-icon>
            <span>{{ address ? 'Modifier' : 'Ajouter' }}</span>
          }
        </button>
      </form>
    </ion-content>
  `,
  styles: [
    `
      .address-form {
        display: flex;
        flex-direction: column;
        gap: 16px;
      }

      .form-field {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }

      .field-label {
        font-size: 13px;
        font-weight: 500;
        color: var(--ion-text-color);
      }

      .input-wrapper {
        height: 46px;
        padding: 0 14px;
        background: #f9fafb;
        border-radius: 12px;
        border: 1.5px solid #e5e7eb;
        display: flex;
        align-items: center;
        transition: border-color 0.2s;

        &:focus-within {
          border-color: var(--ion-color-primary);
          background: white;
        }

        &.error {
          border-color: var(--ion-color-danger);
        }

        input {
          flex: 1;
          border: none;
          outline: none;
          background: transparent;
          font-size: 15px;
          font-family: inherit;
          color: var(--ion-text-color);
          height: 100%;

          &::placeholder {
            color: #9ca3af;
          }
        }
      }

      .form-row {
        display: flex;
        gap: 12px;

        .form-field {
          flex: 1;
        }
      }

      .error-text {
        color: var(--ion-color-danger);
        font-size: 12px;
      }

      .form-toggle {
        padding: 8px 0;

        ion-toggle {
          width: 100%;
          --background: #e5e7eb;
          --background-checked: var(--ion-color-primary);
        }
      }

      .error-banner {
        padding: 12px 16px;
        background: var(--ion-color-danger);
        border-radius: 12px;

        p {
          margin: 0;
          color: white;
          font-size: 13px;
        }
      }

      .submit-btn {
        width: 100%;
        height: 50px;
        background: var(--ion-color-primary);
        border: none;
        border-radius: 12px;
        color: white;
        font-size: 16px;
        font-weight: 600;
        font-family: inherit;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        margin-top: 8px;

        &:disabled {
          opacity: 0.5;
        }

        ion-icon {
          font-size: 20px;
        }

        ion-spinner {
          color: white;
          width: 24px;
          height: 24px;
        }
      }
    `,
  ],
})
export class AddressFormComponent implements OnInit {
  @Input() address?: Address;

  private readonly fb = inject(FormBuilder);
  private readonly modalCtrl = inject(ModalController);
  private readonly clientService = inject(ClientService);

  readonly isSaving = signal(false);
  readonly errorMessage = signal('');

  form: FormGroup = this.fb.group({
    label: ['', [Validators.required, Validators.minLength(2)]],
    street: ['', [Validators.required, Validators.minLength(3)]],
    postalCode: ['', [Validators.required, Validators.pattern(/^\d{5}$/)]],
    city: ['', [Validators.required, Validators.minLength(2)]],
    lat: [0, [Validators.required]],
    lng: [0, [Validators.required]],
    isDefault: [false],
  });

  constructor() {
    addIcons({ closeOutline, locationOutline, checkmarkOutline });
  }

  ngOnInit(): void {
    if (this.address) {
      this.form.patchValue({
        label: this.address.label,
        street: this.address.street,
        postalCode: this.address.postalCode,
        city: this.address.city,
        lat: this.address.lat,
        lng: this.address.lng,
        isDefault: this.address.isDefault,
      });
    }

    // Auto-geocode when postal code changes (if lat/lng not manually set)
    this.form.get('postalCode')?.valueChanges.subscribe((code: string) => {
      if (code?.length === 5) {
        this.autoGeocodeFromPostalCode(code);
      }
    });
  }

  private autoGeocodeFromPostalCode(postalCode: string): void {
    const currentLat = this.form.get('lat')?.value;
    const currentLng = this.form.get('lng')?.value;
    // Only auto-fill if coordinates are still at default (0,0)
    if (currentLat !== 0 && currentLng !== 0) return;

    const coords = this.getApproxCoordsFromPostalCode(postalCode);
    if (coords) {
      this.form.patchValue({ lat: coords.lat, lng: coords.lng });
    }
  }

  private getApproxCoordsFromPostalCode(code: string): { lat: number; lng: number } | null {
    // Approximate center coordinates for French département prefixes
    const deptPrefix = code.substring(0, 2);
    const deptCoords: Record<string, { lat: number; lng: number }> = {
      '75': { lat: 48.8566, lng: 2.3522 },   // Paris
      '92': { lat: 48.8280, lng: 2.2180 },   // Hauts-de-Seine
      '93': { lat: 48.9100, lng: 2.4800 },   // Seine-Saint-Denis
      '94': { lat: 48.7900, lng: 2.4550 },   // Val-de-Marne
      '69': { lat: 45.7640, lng: 4.8357 },   // Rhône (Lyon)
      '13': { lat: 43.2965, lng: 5.3698 },   // Bouches-du-Rhône (Marseille)
      '31': { lat: 43.6047, lng: 1.4442 },   // Haute-Garonne (Toulouse)
      '33': { lat: 44.8378, lng: -0.5792 },  // Gironde (Bordeaux)
      '59': { lat: 50.6292, lng: 3.0573 },   // Nord (Lille)
      '44': { lat: 47.2184, lng: -1.5536 },  // Loire-Atlantique (Nantes)
      '67': { lat: 48.5734, lng: 7.7521 },   // Bas-Rhin (Strasbourg)
      '34': { lat: 43.6108, lng: 3.8767 },   // Hérault (Montpellier)
      '06': { lat: 43.7102, lng: 7.2620 },   // Alpes-Maritimes (Nice)
      '35': { lat: 48.1173, lng: -1.6778 },  // Ille-et-Vilaine (Rennes)
      '76': { lat: 49.4432, lng: 1.0999 },   // Seine-Maritime (Rouen)
      '78': { lat: 48.8014, lng: 2.1301 },   // Yvelines (Versailles)
      '91': { lat: 48.6300, lng: 2.4400 },   // Essonne
      '95': { lat: 49.0350, lng: 2.0700 },   // Val-d'Oise
      '77': { lat: 48.5380, lng: 2.6610 },   // Seine-et-Marne
    };

    return deptCoords[deptPrefix] ?? null;
  }

  showError(field: string): boolean {
    const control = this.form.get(field);
    return !!(control && control.invalid && control.touched);
  }

  dismiss(): void {
    this.modalCtrl.dismiss();
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSaving.set(true);
    this.errorMessage.set('');

    const formValue = this.form.value;
    const data = {
      label: formValue.label.trim(),
      street: formValue.street.trim(),
      postalCode: formValue.postalCode.trim(),
      city: formValue.city.trim(),
      lat: Number(formValue.lat),
      lng: Number(formValue.lng),
      isDefault: formValue.isDefault,
    };

    const request$ = this.address
      ? this.clientService.updateAddress(this.address.id, data)
      : this.clientService.createAddress(data);

    request$.subscribe({
      next: () => {
        this.isSaving.set(false);
        this.modalCtrl.dismiss({ saved: true });
      },
      error: (err) => {
        this.isSaving.set(false);
        this.errorMessage.set(
          err.error?.message || 'Une erreur est survenue. Veuillez réessayer.',
        );
      },
    });
  }
}
