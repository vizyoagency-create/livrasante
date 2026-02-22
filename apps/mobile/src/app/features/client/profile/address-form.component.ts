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
import {
  closeOutline,
  locationOutline,
  checkmarkOutline,
  homeOutline,
  businessOutline,
  peopleOutline,
  ellipsisHorizontalOutline,
} from 'ionicons/icons';
import { ClientService } from '../../../core/services/client.service';
import { Address } from '../../../core/models/client.models';

interface LabelOption {
  value: string;
  icon: string;
  text: string;
}

const LABEL_OPTIONS: LabelOption[] = [
  { value: 'Domicile', icon: 'home-outline', text: 'Domicile' },
  { value: 'Bureau', icon: 'business-outline', text: 'Bureau' },
  { value: 'Famille', icon: 'people-outline', text: 'Famille' },
  { value: '__custom__', icon: 'ellipsis-horizontal-outline', text: 'Autre' },
];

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

        <!-- Label selector -->
        <div class="form-field">
          <label class="field-label" for="addr-label-input">Libellé</label>
          <div class="label-chips">
            @for (opt of labelOptions; track opt.value) {
              <button
                type="button"
                class="label-chip"
                [class.selected]="selectedLabelOption() === opt.value"
                (click)="selectLabel(opt.value)"
              >
                <ion-icon [name]="opt.icon"></ion-icon>
                <span>{{ opt.text }}</span>
              </button>
            }
          </div>
          <div class="input-wrapper" [class.error]="showError('label')" [class.hidden-field]="selectedLabelOption() !== '__custom__'">
            <input
              id="addr-label-input"
              type="text"
              formControlName="label"
              placeholder="Entrez un libellé personnalisé..."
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
              <span class="error-text">Code postal invalide</span>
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

        <div class="geocode-info">
          <ion-icon name="location-outline"></ion-icon>
          <span>Les coordonnées GPS seront calculées automatiquement</span>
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
        max-width: 100%;
        overflow: hidden;
      }

      .form-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        min-width: 0;
      }

      .field-label {
        font-size: 13px;
        font-weight: 600;
        color: var(--ion-text-color);
      }

      /* ─── Label Chips ────────────── */
      .label-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      .label-chip {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 10px 16px;
        border-radius: 12px;
        border: 1.5px solid #e5e7eb;
        background: white;
        font-size: 14px;
        font-weight: 500;
        font-family: inherit;
        color: var(--ion-text-color);
        cursor: pointer;
        transition: all 0.2s;

        ion-icon {
          font-size: 18px;
          color: var(--ion-color-medium);
        }

        &.selected {
          border-color: var(--ion-color-primary);
          background: #f0fdf4;
          color: var(--ion-color-primary);

          ion-icon {
            color: var(--ion-color-primary);
          }
        }
      }

      .hidden-field {
        display: none;
      }

      /* ─── Input ─────────────────── */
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
          min-width: 0;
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
          min-width: 0;
        }
      }

      .error-text {
        color: var(--ion-color-danger);
        font-size: 12px;
      }

      .geocode-info {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 10px 14px;
        background: #f0fdf4;
        border: 1px solid #bbf7d0;
        border-radius: 10px;

        ion-icon {
          font-size: 18px;
          color: var(--ion-color-primary);
          flex-shrink: 0;
        }

        span {
          font-size: 13px;
          color: var(--ion-color-medium);
        }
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
  readonly selectedLabelOption = signal<string>('Domicile');
  readonly labelOptions = LABEL_OPTIONS;

  form: FormGroup = this.fb.group({
    label: ['Domicile', [Validators.required, Validators.minLength(2)]],
    street: ['', [Validators.required, Validators.minLength(3)]],
    postalCode: ['', [Validators.required, Validators.pattern(/^\d{5}$/)]],
    city: ['', [Validators.required, Validators.minLength(2)]],
    isDefault: [false],
  });

  constructor() {
    addIcons({
      closeOutline,
      locationOutline,
      checkmarkOutline,
      homeOutline,
      businessOutline,
      peopleOutline,
      ellipsisHorizontalOutline,
    });
  }

  ngOnInit(): void {
    if (this.address) {
      this.form.patchValue({
        label: this.address.label,
        street: this.address.street,
        postalCode: this.address.postalCode,
        city: this.address.city,
        isDefault: this.address.isDefault,
      });

      // Determine if the existing label matches a predefined option
      const match = LABEL_OPTIONS.find(
        (opt) => opt.value !== '__custom__' && opt.value === this.address?.label,
      );
      this.selectedLabelOption.set(match ? match.value : '__custom__');
    }
  }

  selectLabel(value: string): void {
    this.selectedLabelOption.set(value);
    if (value !== '__custom__') {
      this.form.patchValue({ label: value });
    } else {
      // Clear label so user types a custom one (unless editing)
      const currentLabel = this.form.get('label')?.value;
      const isPredefined = LABEL_OPTIONS.some(
        (opt) => opt.value !== '__custom__' && opt.value === currentLabel,
      );
      if (isPredefined) {
        this.form.patchValue({ label: '' });
      }
    }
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
