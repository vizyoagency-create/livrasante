import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import {
  IonContent,
  IonIcon,
  IonSpinner,
  IonText,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  alertCircleOutline,
  arrowBackOutline,
  arrowForwardOutline,
  bicycleOutline,
  cameraOutline,
  carOutline,
  checkmarkCircleOutline,
  documentTextOutline,
  eyeOffOutline,
  eyeOutline,
  personAddOutline,
  personOutline,
  walletOutline,
} from 'ionicons/icons';
import { switchMap } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { DriverService } from '../../../core/services/driver.service';
import {
  UserRole,
  VizgoAuthErrorCode,
} from '../../../core/models/auth.models';
import {
  VehicleType,
  VEHICLE_TYPE_LABELS,
} from '../../../core/models/driver.models';
import { DocumentUploadComponent } from '../../../shared/components/document-upload.component';

@Component({
  selector: 'app-driver-register',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterModule,
    IonContent,
    IonIcon,
    IonSpinner,
    IonText,
    DocumentUploadComponent,
  ],
  template: `
    <ion-content [fullscreen]="true">
      <div class="register-container">
        <div class="register-header">
          <button class="back-btn" (click)="goBack()">
            <ion-icon name="arrow-back-outline"></ion-icon>
          </button>
        </div>

        <div class="register-main">
          <!-- Step indicator -->
          <div class="steps-indicator">
            @for (s of steps; track s.num; let i = $index) {
              <div
                class="step-dot"
                [class.active]="currentStep() === s.num"
                [class.done]="currentStep() > s.num"
              >
                @if (currentStep() > s.num) {
                  <ion-icon name="checkmark-circle-outline"></ion-icon>
                } @else {
                  <span>{{ s.num }}</span>
                }
              </div>
              @if (i < steps.length - 1) {
                <div
                  class="step-line"
                  [class.done]="currentStep() > s.num"
                ></div>
              }
            }
          </div>

          <div class="step-title">
            <h1>{{ getStepTitle() }}</h1>
            <p>{{ getStepSubtitle() }}</p>
          </div>

          <!-- ─── Step 1: Identity ──────────────────────── -->
          @if (currentStep() === 1) {
            <form
              [formGroup]="identityForm"
              (ngSubmit)="submitStep1()"
              class="wizard-form"
            >
              <div class="form-row">
                <div class="form-field">
                  <label class="field-label" for="dreg-firstName"
                    >Prénom</label
                  >
                  <div
                    class="input-wrapper"
                    [class.error]="showError(identityForm, 'firstName')"
                  >
                    <input
                      id="dreg-firstName"
                      type="text"
                      formControlName="firstName"
                      placeholder="Jean"
                      autocomplete="given-name"
                    />
                  </div>
                  @if (showError(identityForm, 'firstName')) {
                    <span class="error-text">Le prénom est requis (min. 2 caractères)</span>
                  }
                </div>

                <div class="form-field">
                  <label class="field-label" for="dreg-lastName">Nom</label>
                  <div
                    class="input-wrapper"
                    [class.error]="showError(identityForm, 'lastName')"
                  >
                    <input
                      id="dreg-lastName"
                      type="text"
                      formControlName="lastName"
                      placeholder="Dupont"
                      autocomplete="family-name"
                    />
                  </div>
                  @if (showError(identityForm, 'lastName')) {
                    <span class="error-text">Le nom est requis (min. 2 caractères)</span>
                  }
                </div>
              </div>

              <div class="form-field">
                <label class="field-label" for="dreg-email">Email</label>
                <div
                  class="input-wrapper"
                  [class.error]="showError(identityForm, 'email')"
                >
                  <input
                    id="dreg-email"
                    type="email"
                    formControlName="email"
                    placeholder="votre@email.fr"
                    autocomplete="email"
                    autocapitalize="off"
                    inputmode="email"
                  />
                </div>
                @if (showError(identityForm, 'email')) {
                  <span class="error-text">{{ getEmailError() }}</span>
                }
              </div>

              <div class="form-field">
                <label class="field-label" for="dreg-phone">Téléphone</label>
                <div
                  class="input-wrapper"
                  [class.error]="showError(identityForm, 'phone')"
                >
                  <input
                    id="dreg-phone"
                    type="tel"
                    formControlName="phone"
                    placeholder="06 12 34 56 78"
                    autocomplete="tel"
                    inputmode="tel"
                  />
                </div>
                @if (showError(identityForm, 'phone')) {
                  <span class="error-text">Numéro de téléphone invalide</span>
                }
              </div>

              <div class="form-field">
                <label class="field-label" for="dreg-password"
                  >Mot de passe</label
                >
                <div
                  class="input-wrapper"
                  [class.error]="showError(identityForm, 'password')"
                >
                  <input
                    id="dreg-password"
                    [type]="showPassword() ? 'text' : 'password'"
                    formControlName="password"
                    placeholder="Minimum 12 caractères"
                    autocomplete="new-password"
                  />
                  <button
                    type="button"
                    class="toggle-password"
                    (click)="togglePassword()"
                  >
                    <ion-icon
                      [name]="showPassword() ? 'eye-off-outline' : 'eye-outline'"
                    ></ion-icon>
                  </button>
                </div>
                @if (showError(identityForm, 'password')) {
                  <span class="error-text">{{ getPasswordError() }}</span>
                }
              </div>

              <div class="form-field">
                <label class="field-label" for="dreg-confirmPassword"
                  >Confirmer le mot de passe</label
                >
                <div
                  class="input-wrapper"
                  [class.error]="showError(identityForm, 'confirmPassword')"
                >
                  <input
                    id="dreg-confirmPassword"
                    [type]="showConfirmPassword() ? 'text' : 'password'"
                    formControlName="confirmPassword"
                    placeholder="Retapez votre mot de passe"
                    autocomplete="new-password"
                  />
                  <button
                    type="button"
                    class="toggle-password"
                    (click)="toggleConfirmPassword()"
                  >
                    <ion-icon
                      [name]="
                        showConfirmPassword()
                          ? 'eye-off-outline'
                          : 'eye-outline'
                      "
                    ></ion-icon>
                  </button>
                </div>
                @if (showError(identityForm, 'confirmPassword')) {
                  <span class="error-text">{{ getConfirmPasswordError() }}</span>
                }
              </div>

              @if (errorMessage()) {
                <div class="error-banner">
                  <ion-icon name="alert-circle-outline"></ion-icon>
                  <p>{{ errorMessage() }}</p>
                </div>
              }

              <button
                type="submit"
                class="submit-btn"
                [disabled]="identityForm.invalid || isLoading()"
              >
                @if (isLoading()) {
                  <ion-spinner name="crescent"></ion-spinner>
                } @else {
                  <span>Continuer</span>
                  <ion-icon name="arrow-forward-outline"></ion-icon>
                }
              </button>
            </form>

            <div class="login-link">
              <ion-text color="medium">
                <small>Déjà inscrit ?</small>
              </ion-text>
              <a routerLink="/auth/driver/login">Se connecter</a>
            </div>
          }

          <!-- ─── Step 2: Documents ─────────────────────── -->
          @if (currentStep() === 2) {
            <div class="wizard-form">
              <div class="doc-info-banner">
                <ion-icon name="document-text-outline"></ion-icon>
                <p>
                  Ces documents sont nécessaires pour valider votre inscription.
                  Formats acceptés : JPEG, PNG, PDF (5 Mo max).
                </p>
              </div>

              <app-document-upload
                label="Pièce d'identité (CNI ou Passeport)"
                icon="person-outline"
                [currentUrl]="idDocUrl()"
                uploadEndpoint="/upload/driver-id"
                (uploaded)="onIdDocUploaded($event)"
              ></app-document-upload>

              <app-document-upload
                label="Extrait Kbis (auto-entrepreneur)"
                icon="document-text-outline"
                [currentUrl]="kbisUrl()"
                uploadEndpoint="/upload/driver-kbis"
                (uploaded)="onKbisUploaded($event)"
              ></app-document-upload>

              <div class="form-field">
                <label class="field-label" for="dreg-iban">IBAN (RIB)</label>
                <div
                  class="input-wrapper"
                  [class.error]="ibanTouched() && !isIbanValid()"
                >
                  <input
                    id="dreg-iban"
                    type="text"
                    [value]="ribIban()"
                    (input)="onIbanInput($event)"
                    (blur)="ibanTouched.set(true)"
                    placeholder="FR76 1234 5678 9012 3456 7890 123"
                    autocomplete="off"
                  />
                </div>
                @if (ibanTouched() && !isIbanValid()) {
                  <span class="error-text">IBAN invalide (doit commencer par 2 lettres, 14-34 caractères)</span>
                }
              </div>

              @if (errorMessage()) {
                <div class="error-banner">
                  <ion-icon name="alert-circle-outline"></ion-icon>
                  <p>{{ errorMessage() }}</p>
                </div>
              }

              <div class="form-actions">
                <button
                  type="button"
                  class="btn-secondary"
                  (click)="goBack()"
                >
                  Retour
                </button>
                <button
                  type="button"
                  class="submit-btn flex-1"
                  [disabled]="!isStep2Valid()"
                  (click)="currentStep.set(3)"
                >
                  <span>Continuer</span>
                  <ion-icon name="arrow-forward-outline"></ion-icon>
                </button>
              </div>
            </div>
          }

          <!-- ─── Step 3: Vehicle ───────────────────────── -->
          @if (currentStep() === 3) {
            <div class="wizard-form">
              <div class="vehicle-grid">
                @for (vt of vehicleTypes; track vt.value) {
                  <button
                    type="button"
                    class="vehicle-card"
                    [class.selected]="selectedVehicle() === vt.value"
                    (click)="selectedVehicle.set(vt.value)"
                  >
                    <ion-icon [name]="vt.icon"></ion-icon>
                    <span>{{ vt.label }}</span>
                  </button>
                }
              </div>

              <app-document-upload
                label="Photo du véhicule (optionnel)"
                icon="camera-outline"
                [currentUrl]="vehiclePhoto()"
                uploadEndpoint="/upload/driver-vehicle"
                (uploaded)="onVehiclePhotoUploaded($event)"
              ></app-document-upload>

              <div class="form-actions">
                <button
                  type="button"
                  class="btn-secondary"
                  (click)="currentStep.set(2)"
                >
                  Retour
                </button>
                <button
                  type="button"
                  class="submit-btn flex-1"
                  [disabled]="!selectedVehicle()"
                  (click)="currentStep.set(4)"
                >
                  <span>Continuer</span>
                  <ion-icon name="arrow-forward-outline"></ion-icon>
                </button>
              </div>
            </div>
          }

          <!-- ─── Step 4: Recap & Submit ────────────────── -->
          @if (currentStep() === 4) {
            <div class="wizard-form">
              <div class="recap-section">
                <h3>
                  <ion-icon name="person-outline"></ion-icon>
                  Identité
                </h3>
                <div class="recap-row">
                  <span class="recap-label">Nom</span>
                  <span class="recap-value">
                    {{ identityForm.get('firstName')?.value }}
                    {{ identityForm.get('lastName')?.value }}
                  </span>
                </div>
                <div class="recap-row">
                  <span class="recap-label">Email</span>
                  <span class="recap-value">{{ identityForm.get('email')?.value }}</span>
                </div>
                <div class="recap-row">
                  <span class="recap-label">Téléphone</span>
                  <span class="recap-value">
                    {{ identityForm.get('phone')?.value || 'Non renseigné' }}
                  </span>
                </div>
              </div>

              <div class="recap-section">
                <h3>
                  <ion-icon name="document-text-outline"></ion-icon>
                  Documents
                </h3>
                <div class="recap-row">
                  <span class="recap-label">Pièce d'identité</span>
                  <span class="recap-value recap-ok">
                    <ion-icon name="checkmark-circle-outline"></ion-icon>
                    Fournie
                  </span>
                </div>
                <div class="recap-row">
                  <span class="recap-label">Kbis</span>
                  <span class="recap-value recap-ok">
                    <ion-icon name="checkmark-circle-outline"></ion-icon>
                    Fourni
                  </span>
                </div>
                <div class="recap-row">
                  <span class="recap-label">IBAN</span>
                  <span class="recap-value">{{ getMaskedIban() }}</span>
                </div>
              </div>

              <div class="recap-section">
                <h3>
                  <ion-icon name="car-outline"></ion-icon>
                  Véhicule
                </h3>
                <div class="recap-row">
                  <span class="recap-label">Type</span>
                  <span class="recap-value">{{ getVehicleLabel() }}</span>
                </div>
                <div class="recap-row">
                  <span class="recap-label">Photo</span>
                  <span class="recap-value">
                    {{ vehiclePhoto() ? 'Fournie' : 'Non fournie' }}
                  </span>
                </div>
              </div>

              <label class="cgu-check" for="dreg-cgu">
                <input
                  id="dreg-cgu"
                  type="checkbox"
                  [checked]="cguAccepted()"
                  (change)="cguAccepted.set(!cguAccepted())"
                />
                <span>
                  J'accepte les
                  <a href="#" (click)="$event.preventDefault()">conditions générales d'utilisation</a>
                  et la
                  <a href="#" (click)="$event.preventDefault()">politique de confidentialité</a>
                </span>
              </label>

              @if (errorMessage()) {
                <div class="error-banner">
                  <ion-icon name="alert-circle-outline"></ion-icon>
                  <p>{{ errorMessage() }}</p>
                </div>
              }

              <div class="form-actions">
                <button
                  type="button"
                  class="btn-secondary"
                  (click)="currentStep.set(3)"
                >
                  Retour
                </button>
                <button
                  type="button"
                  class="submit-btn flex-1"
                  [disabled]="!cguAccepted() || isLoading()"
                  (click)="submitFinal()"
                >
                  @if (isLoading()) {
                    <ion-spinner name="crescent"></ion-spinner>
                  } @else {
                    <ion-icon name="checkmark-circle-outline"></ion-icon>
                    <span>Soumettre mon dossier</span>
                  }
                </button>
              </div>
            </div>
          }
        </div>
      </div>
    </ion-content>
  `,
  styles: [
    `
      .register-container {
        min-height: 100%;
        background: linear-gradient(180deg, #eef6ff 0%, #ffffff 40%);
        display: flex;
        flex-direction: column;
      }

      .register-header {
        padding: 16px 20px;
      }

      .back-btn {
        width: 36px;
        height: 36px;
        background: var(--ion-color-secondary);
        border: none;
        border-radius: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;

        ion-icon {
          font-size: 20px;
          color: white;
        }
      }

      .register-main {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        padding: 0 24px 40px;
        max-width: 440px;
        margin: 0 auto;
        width: 100%;
      }

      /* ─── Step Indicator ──────────────── */
      .steps-indicator {
        display: flex;
        align-items: center;
        gap: 0;
        margin-bottom: 24px;
        width: 100%;
        max-width: 280px;
      }

      .step-dot {
        width: 32px;
        height: 32px;
        border-radius: 50%;
        border: 2px solid #d1d5db;
        background: white;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 14px;
        font-weight: 600;
        color: #9ca3af;
        flex-shrink: 0;
        transition: all 0.2s;

        &.active {
          border-color: var(--ion-color-secondary);
          background: var(--ion-color-secondary);
          color: white;
        }

        &.done {
          border-color: var(--ion-color-success);
          background: var(--ion-color-success);
          color: white;

          ion-icon {
            font-size: 18px;
          }
        }
      }

      .step-line {
        flex: 1;
        height: 2px;
        background: #d1d5db;
        transition: background 0.2s;

        &.done {
          background: var(--ion-color-success);
        }
      }

      .step-title {
        text-align: center;
        margin-bottom: 24px;

        h1 {
          font-size: 22px;
          font-weight: 700;
          color: var(--ion-color-secondary);
          margin: 0 0 6px;
        }

        p {
          font-size: 14px;
          color: var(--ion-color-medium);
          margin: 0;
        }
      }

      /* ─── Wizard Form ─────────────────── */
      .wizard-form {
        width: 100%;
        display: flex;
        flex-direction: column;
        gap: 14px;
      }

      .form-row {
        display: flex;
        gap: 12px;

        .form-field {
          flex: 1;
          min-width: 0;
        }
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
        margin-bottom: 2px;
      }

      .input-wrapper {
        height: 48px;
        padding: 0 14px;
        background: white;
        border-radius: 12px;
        border: 1.5px solid #e5e7eb;
        display: flex;
        align-items: center;
        gap: 10px;
        transition: border-color 0.2s;

        &:focus-within {
          border-color: var(--ion-color-secondary);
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

      .toggle-password {
        background: none;
        border: none;
        padding: 8px;
        cursor: pointer;
        display: flex;
        align-items: center;

        ion-icon {
          font-size: 20px;
          color: #9ca3af;
        }
      }

      .error-text {
        color: var(--ion-color-danger);
        font-size: 12px;
        margin-top: 2px;
      }

      .error-banner {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 12px 16px;
        background: var(--ion-color-danger);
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

      .submit-btn {
        width: 100%;
        height: 50px;
        background: var(--ion-color-secondary);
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
        transition: opacity 0.2s;
        margin-top: 4px;

        &:hover:not(:disabled) {
          opacity: 0.9;
        }

        &:disabled {
          opacity: 0.5;
          cursor: not-allowed;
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

      .flex-1 {
        flex: 1;
      }

      .form-actions {
        display: flex;
        gap: 12px;
        margin-top: 8px;
      }

      .btn-secondary {
        height: 50px;
        padding: 0 24px;
        border-radius: 12px;
        border: 1.5px solid #e5e7eb;
        background: white;
        color: var(--ion-text-color);
        font-size: 15px;
        font-weight: 600;
        font-family: inherit;
        cursor: pointer;
      }

      .login-link {
        text-align: center;
        padding-top: 20px;
        border-top: 1px solid #f3f4f6;
        margin-top: 8px;

        ion-text {
          display: inline;
          margin-right: 6px;
        }

        a {
          color: var(--ion-color-secondary);
          font-size: 14px;
          font-weight: 600;
          text-decoration: none;
        }
      }

      /* ─── Documents ───────────────────── */
      .doc-info-banner {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        padding: 12px 14px;
        background: #eff6ff;
        border: 1px solid #bfdbfe;
        border-radius: 12px;

        > ion-icon {
          font-size: 20px;
          color: #2563eb;
          flex-shrink: 0;
          margin-top: 2px;
        }

        p {
          font-size: 13px;
          color: var(--ion-text-color);
          margin: 0;
          line-height: 1.5;
        }
      }

      /* ─── Vehicle ─────────────────────── */
      .vehicle-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 12px;
      }

      .vehicle-card {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 10px;
        padding: 20px 12px;
        border-radius: 14px;
        border: 2px solid #e5e7eb;
        background: white;
        cursor: pointer;
        transition: all 0.2s;
        font-family: inherit;

        ion-icon {
          font-size: 32px;
          color: var(--ion-color-medium);
          transition: color 0.2s;
        }

        span {
          font-size: 13px;
          font-weight: 600;
          color: var(--ion-text-color);
        }

        &.selected {
          border-color: var(--ion-color-secondary);
          background: rgba(37, 99, 235, 0.05);

          ion-icon {
            color: var(--ion-color-secondary);
          }
        }
      }

      /* ─── Recap ───────────────────────── */
      .recap-section {
        background: white;
        border-radius: 14px;
        border: 1.5px solid #e5e7eb;
        padding: 16px;

        h3 {
          font-size: 15px;
          font-weight: 600;
          color: var(--ion-text-color);
          margin: 0 0 12px;
          display: flex;
          align-items: center;
          gap: 8px;

          ion-icon {
            font-size: 20px;
            color: var(--ion-color-secondary);
          }
        }
      }

      .recap-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 8px 0;

        &:not(:last-child) {
          border-bottom: 1px solid #f3f4f6;
        }
      }

      .recap-label {
        font-size: 13px;
        color: var(--ion-color-medium);
      }

      .recap-value {
        font-size: 14px;
        font-weight: 500;
        color: var(--ion-text-color);
      }

      .recap-ok {
        color: var(--ion-color-success);
        display: flex;
        align-items: center;
        gap: 4px;

        ion-icon {
          font-size: 16px;
        }
      }

      /* ─── CGU ─────────────────────────── */
      .cgu-check {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        cursor: pointer;
        padding: 4px 0;

        input[type='checkbox'] {
          width: 20px;
          height: 20px;
          margin-top: 2px;
          flex-shrink: 0;
          accent-color: var(--ion-color-secondary);
        }

        span {
          font-size: 13px;
          color: var(--ion-text-color);
          line-height: 1.5;

          a {
            color: var(--ion-color-secondary);
            text-decoration: none;
            font-weight: 600;
          }
        }
      }
    `,
  ],
})
export class DriverRegisterPage {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly driverService = inject(DriverService);
  private readonly router = inject(Router);

  readonly isLoading = signal(false);
  readonly currentStep = signal(1);
  readonly errorMessage = signal('');
  readonly showPassword = signal(false);
  readonly showConfirmPassword = signal(false);

  // Step 2 state
  readonly idDocUrl = signal<string | null>(null);
  readonly kbisUrl = signal<string | null>(null);
  readonly ribIban = signal('');
  readonly ibanTouched = signal(false);

  // Step 3 state
  readonly selectedVehicle = signal<VehicleType | null>(null);
  readonly vehiclePhoto = signal<string | null>(null);

  // Step 4 state
  readonly cguAccepted = signal(false);

  readonly steps = [
    { num: 1, label: 'Identité' },
    { num: 2, label: 'Documents' },
    { num: 3, label: 'Véhicule' },
    { num: 4, label: 'Confirmation' },
  ];

  readonly vehicleTypes = [
    { value: VehicleType.BICYCLE, label: VEHICLE_TYPE_LABELS[VehicleType.BICYCLE], icon: 'bicycle-outline' },
    { value: VehicleType.SCOOTER, label: VEHICLE_TYPE_LABELS[VehicleType.SCOOTER], icon: 'bicycle-outline' },
    { value: VehicleType.CAR, label: VEHICLE_TYPE_LABELS[VehicleType.CAR], icon: 'car-outline' },
  ];

  identityForm: FormGroup = this.fb.group(
    {
      firstName: ['', [Validators.required, Validators.minLength(2)]],
      lastName: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.pattern(/^(?:(?:\+|00)33|0)\s*[1-9](?:[\s.-]*\d{2}){4}$/)]],
      password: ['', [Validators.required, Validators.minLength(12)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: [this.passwordMatchValidator] },
  );

  constructor() {
    addIcons({
      alertCircleOutline,
      arrowBackOutline,
      arrowForwardOutline,
      bicycleOutline,
      cameraOutline,
      carOutline,
      checkmarkCircleOutline,
      documentTextOutline,
      eyeOffOutline,
      eyeOutline,
      personAddOutline,
      personOutline,
      walletOutline,
    });

    // If already logged in as driver, skip step 1 (registration)
    if (this.authService.isLoggedIn()) {
      const user = this.authService.getCurrentUser();
      if (user?.role === UserRole.DRIVER) {
        this.currentStep.set(2);
      }
    }
  }

  goBack(): void {
    const minStep = this.authService.isLoggedIn() ? 2 : 1;
    if (this.currentStep() > minStep) {
      this.currentStep.update((s) => s - 1);
    } else {
      this.router.navigate(['/auth/driver/login']);
    }
  }

  getStepTitle(): string {
    const titles: Record<number, string> = {
      1: 'Créer votre compte',
      2: 'Vos documents',
      3: 'Votre véhicule',
      4: 'Récapitulatif',
    };
    return titles[this.currentStep()] ?? '';
  }

  getStepSubtitle(): string {
    const subtitles: Record<number, string> = {
      1: 'Renseignez vos informations personnelles',
      2: 'Fournissez les documents requis pour la validation',
      3: 'Sélectionnez votre mode de transport',
      4: 'Vérifiez vos informations avant de soumettre',
    };
    return subtitles[this.currentStep()] ?? '';
  }

  togglePassword(): void {
    this.showPassword.update((v) => !v);
  }

  toggleConfirmPassword(): void {
    this.showConfirmPassword.update((v) => !v);
  }

  // ─── Step 1 ────────────────────────────────────────────────────

  showError(form: FormGroup, field: string): boolean {
    const control = form.get(field);
    if (field === 'confirmPassword') {
      return !!(
        (control && control.touched && control.invalid) ||
        (control && control.touched && form.hasError('passwordMismatch'))
      );
    }
    return !!(control && control.invalid && control.touched);
  }

  getEmailError(): string {
    const control = this.identityForm.get('email');
    if (control?.hasError('required')) return "L'email est requis";
    if (control?.hasError('email')) return "Format d'email invalide";
    return '';
  }

  getPasswordError(): string {
    const control = this.identityForm.get('password');
    if (control?.hasError('required')) return 'Le mot de passe est requis';
    if (control?.hasError('minlength')) return 'Minimum 12 caractères';
    return '';
  }

  getConfirmPasswordError(): string {
    const control = this.identityForm.get('confirmPassword');
    if (control?.hasError('required')) return 'Veuillez confirmer le mot de passe';
    if (this.identityForm.hasError('passwordMismatch'))
      return 'Les mots de passe ne correspondent pas';
    return '';
  }

  submitStep1(): void {
    if (this.identityForm.invalid) {
      this.identityForm.markAllAsTouched();
      return;
    }

    this.errorMessage.set('');
    this.isLoading.set(true);

    const { firstName, lastName, email, phone, password } =
      this.identityForm.value;

    // Register, then auto-login to get tokens for subsequent steps
    this.authService
      .register({
        email,
        password,
        displayName: `${firstName} ${lastName}`,
        role: UserRole.DRIVER,
        firstName,
        lastName,
        ...(phone ? { phone } : {}),
      })
      .pipe(
        switchMap(() =>
          this.authService.login({ email, password }),
        ),
      )
      .subscribe({
        next: () => {
          this.isLoading.set(false);
          this.currentStep.set(2);
        },
        error: (error) => {
          this.isLoading.set(false);
          this.handleError(error);
        },
      });
  }

  // ─── Step 2 ────────────────────────────────────────────────────

  onIdDocUploaded(key: string): void {
    this.idDocUrl.set(key);
  }

  onKbisUploaded(key: string): void {
    this.kbisUrl.set(key);
  }

  onIbanInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.ribIban.set(input.value);
  }

  isIbanValid(): boolean {
    const iban = this.ribIban().replace(/\s/g, '');
    if (!iban) return false;
    return /^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/i.test(iban);
  }

  isStep2Valid(): boolean {
    return !!(this.idDocUrl() && this.kbisUrl() && this.isIbanValid());
  }

  // ─── Step 3 ────────────────────────────────────────────────────

  onVehiclePhotoUploaded(key: string): void {
    this.vehiclePhoto.set(key);
  }

  // ─── Step 4 ────────────────────────────────────────────────────

  getMaskedIban(): string {
    const iban = this.ribIban().replace(/\s/g, '');
    if (iban.length < 8) return iban;
    return iban.substring(0, 4) + ' **** ' + iban.substring(iban.length - 4);
  }

  getVehicleLabel(): string {
    const vt = this.selectedVehicle();
    if (!vt) return '';
    return VEHICLE_TYPE_LABELS[vt];
  }

  submitFinal(): void {
    this.errorMessage.set('');
    this.isLoading.set(true);

    const vehicle = this.selectedVehicle();
    this.driverService
      .updateProfile({
        idDocUrl: this.idDocUrl() ?? undefined,
        kbisUrl: this.kbisUrl() ?? undefined,
        ribIban: this.ribIban().replace(/\s/g, ''),
        vehicleType: vehicle ?? undefined,
        vehiclePhoto: this.vehiclePhoto() ?? undefined,
      })
      .subscribe({
        next: () => {
          this.isLoading.set(false);
          this.router.navigate(['/driver/pending']);
        },
        error: (err) => {
          this.isLoading.set(false);
          this.errorMessage.set(
            err.error?.message || 'Erreur lors de la soumission du dossier',
          );
        },
      });
  }

  // ─── Private ───────────────────────────────────────────────────

  private handleError(error: {
    error?: { code?: VizgoAuthErrorCode; message?: string };
  }): void {
    const errorCode = error.error?.code;

    const errorMessages: Partial<Record<VizgoAuthErrorCode, string>> = {
      [VizgoAuthErrorCode.EMAIL_ALREADY_EXISTS]:
        'Un compte existe déjà avec cet email.',
      [VizgoAuthErrorCode.VIZYO_AUTH_UNAVAILABLE]:
        'Service temporairement indisponible. Réessayez dans quelques instants.',
      [VizgoAuthErrorCode.UNKNOWN_ERROR]:
        'Une erreur est survenue. Veuillez réessayer.',
    };

    const msg = errorCode ? errorMessages[errorCode] : undefined;
    if (msg) {
      this.errorMessage.set(msg);
    } else {
      this.errorMessage.set(
        error.error?.message || 'Une erreur est survenue. Veuillez réessayer.',
      );
    }
  }

  private passwordMatchValidator(
    control: AbstractControl,
  ): ValidationErrors | null {
    const password = control.get('password');
    const confirmPassword = control.get('confirmPassword');
    if (
      password &&
      confirmPassword &&
      password.value !== confirmPassword.value
    ) {
      return { passwordMismatch: true };
    }
    return null;
  }
}
