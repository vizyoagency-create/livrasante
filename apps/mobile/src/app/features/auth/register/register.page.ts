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
  IonImg,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  alertCircleOutline,
  arrowBackOutline,
  checkmarkCircleOutline,
  eyeOffOutline,
  eyeOutline,
  personAddOutline,
} from 'ionicons/icons';
import { AuthService } from '../../../core/services/auth.service';
import {
  UserRole,
  VizgoAuthErrorCode,
} from '../../../core/models/auth.models';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterModule,
    IonContent,
    IonIcon,
    IonSpinner,
    IonText,
    IonImg,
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
          @if (isSuccess()) {
            <div class="success-card">
              <ion-icon
                name="checkmark-circle-outline"
                class="success-icon"
              ></ion-icon>
              <h2>Inscription réussie !</h2>
              <p>
                Votre compte a été créé avec succès. Vous pouvez maintenant vous
                connecter.
              </p>
              <button class="submit-btn" (click)="goToLogin()">
                Se connecter
              </button>
            </div>
          } @else {
            <div class="register-card">
              <div class="logo-section">
                <ion-img
                  src="assets/images/logo.png"
                  alt="LivraSanté"
                  class="logo"
                ></ion-img>
              </div>

              <div class="title-section">
                <h1>Créer un compte</h1>
                <p>Inscrivez-vous pour commander vos médicaments</p>
              </div>

              <form
                [formGroup]="registerForm"
                (ngSubmit)="onSubmit()"
                class="register-form"
              >
                <!-- Prénom + Nom -->
                <div class="form-row">
                  <div class="form-field">
                    <label class="field-label" for="reg-firstName">Prénom</label>
                    <div
                      class="input-wrapper"
                      [class.error]="showError('firstName')"
                    >
                      <input
                        id="reg-firstName"
                        type="text"
                        formControlName="firstName"
                        placeholder="Jean"
                        autocomplete="given-name"
                      />
                    </div>
                    @if (showError('firstName')) {
                      <span class="error-text">Le prénom est requis</span>
                    }
                  </div>

                  <div class="form-field">
                    <label class="field-label" for="reg-lastName">Nom</label>
                    <div
                      class="input-wrapper"
                      [class.error]="showError('lastName')"
                    >
                      <input
                        id="reg-lastName"
                        type="text"
                        formControlName="lastName"
                        placeholder="Dupont"
                        autocomplete="family-name"
                      />
                    </div>
                    @if (showError('lastName')) {
                      <span class="error-text">Le nom est requis</span>
                    }
                  </div>
                </div>

                <!-- Email -->
                <div class="form-field">
                  <label class="field-label" for="reg-email">Email</label>
                  <div
                    class="input-wrapper"
                    [class.error]="showError('email')"
                  >
                    <input
                      id="reg-email"
                      type="email"
                      formControlName="email"
                      placeholder="votre@email.fr"
                      autocomplete="email"
                      autocapitalize="off"
                      inputmode="email"
                    />
                  </div>
                  @if (showError('email')) {
                    <span class="error-text">{{ getEmailError() }}</span>
                  }
                </div>

                <!-- Téléphone -->
                <div class="form-field">
                  <label class="field-label" for="reg-phone">Téléphone</label>
                  <div
                    class="input-wrapper"
                    [class.error]="showError('phone')"
                  >
                    <input
                      id="reg-phone"
                      type="tel"
                      formControlName="phone"
                      placeholder="06 12 34 56 78"
                      autocomplete="tel"
                      inputmode="tel"
                    />
                  </div>
                  @if (showError('phone')) {
                    <span class="error-text">{{getPhoneError()}}</span>
                  }
                </div>

                <!-- Mot de passe -->
                <div class="form-field">
                  <label class="field-label" for="reg-password">Mot de passe</label>
                  <div
                    class="input-wrapper"
                    [class.error]="showError('password')"
                  >
                    <input
                      id="reg-password"
                      [type]="showPassword() ? 'text' : 'password'"
                      formControlName="password"
                      placeholder="Minimum 8 caractères"
                      autocomplete="new-password"
                    />
                    <button
                      type="button"
                      class="toggle-password"
                      (click)="togglePassword()"
                    >
                      <ion-icon
                        [name]="
                          showPassword() ? 'eye-off-outline' : 'eye-outline'
                        "
                      ></ion-icon>
                    </button>
                  </div>
                  @if (showError('password')) {
                    <span class="error-text">{{getPasswordError()}}</span>
                  }
                </div>

                <!-- Confirmer mot de passe -->
                <div class="form-field">
                  <label class="field-label" for="reg-confirmPassword">Confirmer le mot de passe</label>
                  <div
                    class="input-wrapper"
                    [class.error]="showError('confirmPassword')"
                  >
                    <input
                      id="reg-confirmPassword"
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
                  @if (showError('confirmPassword')) {
                    <span class="error-text">
                      {{ getConfirmPasswordError() }}
                    </span>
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
                  [disabled]="registerForm.invalid || isLoading()"
                >
                  @if (isLoading()) {
                    <ion-spinner name="crescent"></ion-spinner>
                  } @else {
                    <ion-icon name="person-add-outline"></ion-icon>
                    <span>Créer mon compte</span>
                  }
                </button>
              </form>

              <div class="login-link">
                <ion-text color="medium">
                  <small>Déjà un compte ?</small>
                </ion-text>
                <a routerLink="/auth/client/login">Se connecter</a>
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
        background: linear-gradient(180deg, #f0faf4 0%, #ffffff 40%);
        display: flex;
        flex-direction: column;
      }

      .register-header {
        padding: 16px 20px;
      }

      .back-btn {
        width: 36px;
        height: 36px;
        background: var(--ion-color-primary);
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
        justify-content: center;
        align-items: flex-start;
        padding: 0 24px 40px;
      }

      .register-card,
      .success-card {
        width: 100%;
        max-width: 400px;
        display: flex;
        flex-direction: column;
        gap: 24px;
      }

      .success-card {
        align-items: center;
        text-align: center;
        padding-top: 40px;

        .success-icon {
          font-size: 72px;
          color: var(--ion-color-success);
        }

        h2 {
          font-size: 24px;
          font-weight: 700;
          color: var(--ion-text-color);
          margin: 0;
        }

        p {
          font-size: 15px;
          color: var(--ion-color-medium);
          margin: 0;
          line-height: 1.5;
        }
      }

      .logo-section {
        text-align: center;
      }

      .logo {
        width: 64px;
        height: auto;
        margin: 0 auto;
      }

      .title-section {
        text-align: center;

        h1 {
          font-size: 24px;
          font-weight: 700;
          color: var(--ion-text-color);
          margin: 0 0 6px;
        }

        p {
          font-size: 14px;
          color: var(--ion-color-medium);
          margin: 0;
        }
      }

      .register-form {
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
          border-color: var(--ion-color-primary);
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

      .login-link {
        text-align: center;
        padding-top: 20px;
        border-top: 1px solid #f3f4f6;

        ion-text {
          display: inline;
          margin-right: 6px;
        }

        a {
          color: var(--ion-color-primary);
          font-size: 14px;
          font-weight: 600;
          text-decoration: none;
        }
      }
    `,
  ],
})
export class RegisterPage {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly isLoading = this.authService.isLoading;
  readonly showPassword = signal(false);
  readonly showConfirmPassword = signal(false);
  readonly errorMessage = signal('');
  readonly isSuccess = signal(false);

  registerForm: FormGroup = this.fb.group(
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
      eyeOutline,
      eyeOffOutline,
      personAddOutline,
      alertCircleOutline,
      arrowBackOutline,
      checkmarkCircleOutline,
    });
  }

  goBack(): void {
    this.router.navigate(['/auth/client/login']);
  }

  goToLogin(): void {
    this.router.navigate(['/auth/client/login']);
  }

  togglePassword(): void {
    this.showPassword.update((v) => !v);
  }

  toggleConfirmPassword(): void {
    this.showConfirmPassword.update((v) => !v);
  }

  showError(field: string): boolean {
    const control = this.registerForm.get(field);
    if (field === 'confirmPassword') {
      return !!(
        (control && control.touched && control.invalid) ||
        (control && control.touched && this.registerForm.hasError('passwordMismatch'))
      );
    }
    return !!(control && control.invalid && control.touched);
  }

  getEmailError(): string {
    const control = this.registerForm.get('email');
    if (control?.hasError('required')) return "L'email est requis";
    if (control?.hasError('email')) return "Format d'email invalide";
    return '';
  }

  getPhoneError(): string {
    const control = this.registerForm.get('phone');
    if (control?.hasError('pattern')) return 'Numéro de téléphone invalide';
    return '';
  }

  getPasswordError(): string {
    const control = this.registerForm.get('password');
    if (control?.hasError('required')) return 'Le mot de passe est requis';
    if (control?.hasError('minlength')) return 'Minimum 12 caractères';
    return '';
  }

  getConfirmPasswordError(): string {
    const control = this.registerForm.get('confirmPassword');
    if (control?.hasError('required')) return 'Veuillez confirmer le mot de passe';
    if (this.registerForm.hasError('passwordMismatch'))
      return 'Les mots de passe ne correspondent pas';
    return '';
  }

  onSubmit(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.errorMessage.set('');
    const { firstName, lastName, email, phone, password } =
      this.registerForm.value;

    this.authService
      .register({
        email,
        password,
        displayName: `${firstName} ${lastName}`,
        role: UserRole.CLIENT,
        firstName,
        lastName,
        ...(phone ? { phone } : {}),
      })
      .subscribe({
        next: () => {
          this.isSuccess.set(true);
        },
        error: (error) => {
          this.handleError(error);
        },
      });
  }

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
