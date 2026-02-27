import { Component, inject, signal } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import {
  IonContent,
  IonCheckbox,
  IonIcon,
  IonItem,
  IonSpinner,
  IonText,
  IonImg,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  alertCircleOutline,
  eyeOffOutline,
  eyeOutline,
  logInOutline,
  arrowBackOutline,
} from 'ionicons/icons';
import { AuthService } from '../../../core/services/auth.service';
import { StorageService } from '../../../core/services/storage.service';
import { VizgoAuthErrorCode } from '../../../core/models/auth.models';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-driver-login',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterModule,
    IonContent,
    IonCheckbox,
    IonIcon,
    IonItem,
    IonSpinner,
    IonText,
    IonImg,
  ],
  template: `
    <ion-content [fullscreen]="true">
      <div class="login-container">
        <div class="login-header">
          <button class="back-btn" (click)="goBack()">
            <ion-icon name="arrow-back-outline"></ion-icon>
          </button>
        </div>

        <div class="login-main">
          <div class="login-card">
            <div class="logo-section">
              <ion-img
                src="assets/images/logo.png"
                alt="LivraSanté"
                class="logo"
              ></ion-img>
            </div>

            <div class="title-section">
              <h1>Espace livreur</h1>
              <p>Connectez-vous pour accéder à vos missions</p>
            </div>

            <form
              [formGroup]="loginForm"
              (ngSubmit)="onSubmit()"
              class="login-form"
            >
              <div class="form-field">
                <label class="field-label" for="driver-login-email"
                  >Email</label
                >
                <div
                  class="input-wrapper"
                  [class.error]="showError('email')"
                >
                  <input
                    id="driver-login-email"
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

              <div class="form-field">
                <label class="field-label" for="driver-login-password"
                  >Mot de passe</label
                >
                <div
                  class="input-wrapper"
                  [class.error]="showError('password')"
                >
                  <input
                    id="driver-login-password"
                    [type]="showPassword() ? 'text' : 'password'"
                    formControlName="password"
                    placeholder="Votre mot de passe"
                    autocomplete="current-password"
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
                  <span class="error-text">Le mot de passe est requis</span>
                }
              </div>

              <div class="form-options">
                <ion-item lines="none" class="remember-me">
                  <ion-checkbox
                    formControlName="rememberMe"
                    labelPlacement="end"
                  >
                    <span class="remember-label">Se souvenir de moi</span>
                  </ion-checkbox>
                </ion-item>
                <a routerLink="/auth/forgot-password" class="forgot-link">
                  Mot de passe oublié ?
                </a>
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
                [disabled]="loginForm.invalid || isLoading()"
              >
                @if (isLoading()) {
                  <ion-spinner name="crescent"></ion-spinner>
                } @else {
                  <ion-icon name="log-in-outline"></ion-icon>
                  <span>Se connecter</span>
                }
              </button>
            </form>

            <div class="register-link">
              <ion-text color="medium">
                <small>Pas encore inscrit ?</small>
              </ion-text>
              <a routerLink="/auth/driver/register">Devenir livreur</a>
            </div>
          </div>
        </div>
      </div>
    </ion-content>
  `,
  styles: [
    `
      .login-container {
        min-height: 100%;
        background: linear-gradient(180deg, #eef6ff 0%, #ffffff 40%);
        display: flex;
        flex-direction: column;
      }

      .login-header {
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

      .login-main {
        flex: 1;
        display: flex;
        justify-content: center;
        align-items: flex-start;
        padding: 0 24px 40px;
      }

      .login-card {
        width: 100%;
        max-width: 400px;
        display: flex;
        flex-direction: column;
        gap: 24px;
      }

      .logo-section {
        text-align: center;
      }

      .logo {
        width: 80px;
        height: auto;
        margin: 0 auto;
      }

      .title-section {
        text-align: center;

        h1 {
          font-size: 28px;
          font-weight: 700;
          color: var(--ion-color-secondary);
          margin: 0 0 8px;
        }

        p {
          font-size: 15px;
          color: var(--ion-color-medium);
          margin: 0;
        }
      }

      .login-form {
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
        font-size: 14px;
        font-weight: 500;
        color: var(--ion-text-color);
        margin-bottom: 2px;
      }

      .input-wrapper {
        height: 50px;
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
          font-size: 16px;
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

      .form-options {
        display: flex;
        align-items: center;
        justify-content: space-between;
      }

      .remember-me {
        --padding-start: 0;
        --inner-padding-end: 0;
        --background: transparent;
        --min-height: auto;
        font-size: 14px;

        .remember-label {
          font-size: 13px;
          color: var(--ion-color-medium);
        }
      }

      .forgot-link {
        font-size: 13px;
        font-weight: 600;
        color: var(--ion-color-secondary);
        text-decoration: none;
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
        margin-top: 8px;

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

      .register-link {
        text-align: center;
        padding-top: 20px;
        border-top: 1px solid #f3f4f6;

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
    `,
  ],
})
export class DriverLoginPage {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly storage = inject(StorageService);
  private readonly router = inject(Router);

  readonly isLoading = this.authService.isLoading;
  readonly showPassword = signal(false);
  readonly errorMessage = signal('');

  private readonly devCredentials = !environment.production
    ? { email: 'livreur@test.fr', password: 'DriverTest123!' }
    : { email: '', password: '' };

  loginForm: FormGroup = this.fb.group({
    email: [this.devCredentials.email, [Validators.required, Validators.email]],
    password: [this.devCredentials.password, [Validators.required]],
    rememberMe: [false],
  });

  constructor() {
    addIcons({
      eyeOutline,
      eyeOffOutline,
      logInOutline,
      alertCircleOutline,
      arrowBackOutline,
    });
    this.restoreRememberedEmail();
  }

  goBack(): void {
    this.router.navigate(['/welcome']);
  }

  togglePassword(): void {
    this.showPassword.update((v) => !v);
  }

  showError(field: string): boolean {
    const control = this.loginForm.get(field);
    return !!(control && control.invalid && control.touched);
  }

  getEmailError(): string {
    const control = this.loginForm.get('email');
    if (control?.hasError('required')) return "L'email est requis";
    if (control?.hasError('email')) return "Format d'email invalide";
    return '';
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.errorMessage.set('');
    const { email, password, rememberMe } = this.loginForm.value;

    this.handleRememberMe(email, rememberMe);

    this.authService.login({ email, password }).subscribe({
      next: () => {
        this.authService.redirectByRole();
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

    const errorMessages: Record<VizgoAuthErrorCode, string> = {
      [VizgoAuthErrorCode.INVALID_CREDENTIALS]:
        'Email ou mot de passe incorrect.',
      [VizgoAuthErrorCode.USER_NOT_FOUND]: 'Aucun compte trouvé avec cet email.',
      [VizgoAuthErrorCode.TOKEN_EXPIRED]:
        'Session expirée. Veuillez vous reconnecter.',
      [VizgoAuthErrorCode.TOKEN_INVALID]:
        'Session invalide. Veuillez vous reconnecter.',
      [VizgoAuthErrorCode.HMAC_ERROR]:
        "Erreur de synchronisation horloge. Vérifiez l'heure de votre système.",
      [VizgoAuthErrorCode.VIZYO_AUTH_UNAVAILABLE]:
        'Service temporairement indisponible. Réessayez dans quelques instants.',
      [VizgoAuthErrorCode.EMAIL_ALREADY_EXISTS]: 'Cet email est déjà utilisé.',
      [VizgoAuthErrorCode.UNKNOWN_ERROR]:
        'Une erreur est survenue. Veuillez réessayer.',
    };

    if (errorCode && errorMessages[errorCode]) {
      this.errorMessage.set(errorMessages[errorCode]);
    } else {
      this.errorMessage.set(
        error.error?.message || 'Une erreur est survenue. Veuillez réessayer.',
      );
    }
  }

  private handleRememberMe(email: string, rememberMe: boolean): void {
    if (rememberMe) {
      this.storage.setRememberedEmail(email);
    } else {
      this.storage.removeRememberedEmail();
    }
  }

  private async restoreRememberedEmail(): Promise<void> {
    const email = await this.storage.getRememberedEmail();
    if (email) {
      this.loginForm.patchValue({ email, rememberMe: true });
    }
  }
}
