import {
  Component,
  inject,
  signal,
  OnDestroy,
} from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent } from '@ionic/angular/standalone';
import { ViewWillEnter } from '@ionic/angular';
import { ToastController } from '@ionic/angular/standalone';
import { IllustrationComponent } from '@livrasante/ui';
import { LsButtonComponent } from '../../../shared/components';
import { AuthService } from '../../../core/services/auth.service';
import {
  normalizePhone,
  COUNTRY_CODES,
} from '../../../core/utils/phone.utils';

@Component({
  selector: 'app-phone-login',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IllustrationComponent,
    LsButtonComponent,
  ],
  template: `
    <ion-content [fullscreen]="true" [scrollY]="false">
      <div
        class="login"
        [class.phase-illustration]="phase() >= 1"
        [class.phase-tagline]="phase() >= 2"
        [class.phase-form]="phase() >= 3"
        [class.phase-footer]="phase() >= 4"
      >
        <!-- Decorative background circles -->
        <div class="login__decor login__decor--1"></div>
        <div class="login__decor login__decor--2"></div>
        <div class="login__decor login__decor--3"></div>

        <!-- Illustration -->
        <div class="login__illustration">
          <ui-illustration name="phone-login" size="md" />
        </div>

        <!-- Tagline -->
        <div class="login__tagline">
          <p class="tagline__main">Connectez-vous</p>
          <p class="tagline__accent">en un instant</p>
        </div>

        <!-- Subtitle -->
        <p class="login__subtitle">
          Entrez votre numéro de téléphone pour recevoir un code de vérification.
        </p>

        <!-- Phone form -->
        <div class="login__form">
          <div class="form__card">
            <label class="form__label" for="phoneInput">Numéro de téléphone</label>

            <div class="form__phone-row">
              <!-- Country code selector -->
              <select
                class="form__country-select"
                [(ngModel)]="selectedCountryCode"
              >
                @for (country of countryCodes; track country.code) {
                  <option [value]="country.code">
                    {{ country.flag }} {{ country.code }}
                  </option>
                }
              </select>

              <!-- Phone input -->
              <input
                id="phoneInput"
                type="tel"
                class="form__phone-input"
                [placeholder]="'06 12 34 56 78'"
                [(ngModel)]="phoneNumber"
                (keyup.enter)="onSubmit()"
                maxlength="14"
                inputmode="tel"
                autocomplete="tel"
              />
            </div>
          </div>

          @if (errorMessage()) {
            <p class="form__error">{{ errorMessage() }}</p>
          }

          <app-ls-button
            variant="primary"
            size="lg"
            expand="block"
            [loading]="isLoading()"
            [disabled]="!isPhoneValid()"
            (click)="onSubmit()"
          >
            Recevoir mon code
          </app-ls-button>
        </div>

        <!-- Footer -->
        <div class="login__footer">
          <div class="footer__separator">
            <span class="separator__line"></span>
            <span class="separator__text">ou</span>
            <span class="separator__line"></span>
          </div>
          <button class="footer__link" (click)="goToDriverLogin()">
            Connexion livreur
          </button>
        </div>
      </div>
    </ion-content>
  `,
  styles: [
    `
      ion-content {
        --background: transparent;
      }

      .login {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: flex-start;
        min-height: 100%;
        padding: var(--ls-space-8) var(--ls-space-6) var(--ls-space-6);
        background: linear-gradient(
          180deg,
          var(--ls-primary-50) 0%,
          #ffffff 35%
        );
        overflow: hidden;
      }

      /* ─── Decorative circles ──────────────────────── */
      .login__decor {
        position: absolute;
        border-radius: 50%;
        pointer-events: none;
      }

      .login__decor--1 {
        width: 300px;
        height: 300px;
        top: -80px;
        right: -80px;
        background: radial-gradient(
          circle,
          rgba(27, 122, 74, 0.08) 0%,
          transparent 70%
        );
      }

      .login__decor--2 {
        width: 200px;
        height: 200px;
        bottom: 15%;
        left: -60px;
        background: radial-gradient(
          circle,
          rgba(16, 185, 129, 0.06) 0%,
          transparent 70%
        );
      }

      .login__decor--3 {
        width: 160px;
        height: 160px;
        bottom: -40px;
        right: -30px;
        background: radial-gradient(
          circle,
          rgba(27, 122, 74, 0.05) 0%,
          transparent 70%
        );
      }

      /* ─── Illustration ──────────────────────────────── */
      .login__illustration {
        margin-top: 3vh;
        opacity: 0;
        transform: translateY(24px);
        transition: opacity 600ms ease-out,
          transform 600ms ease-out;
        z-index: 1;
      }

      .phase-illustration .login__illustration {
        opacity: 1;
        transform: translateY(0);
      }

      /* ─── Tagline ─────────────────────────────────── */
      .login__tagline {
        margin: var(--ls-space-4) 0 0;
        text-align: center;
        opacity: 0;
        transform: translateY(16px);
        transition: opacity 500ms ease-out, transform 500ms ease-out;
        z-index: 1;
      }

      .phase-tagline .login__tagline {
        opacity: 1;
        transform: translateY(0);
      }

      .tagline__main {
        font-family: 'Montserrat', 'Inter', sans-serif;
        font-size: 26px;
        font-weight: 700;
        color: var(--ls-gray-800);
        margin: 0;
        line-height: 1.2;
      }

      .tagline__accent {
        font-family: 'Montserrat', 'Inter', sans-serif;
        font-size: 26px;
        font-weight: 800;
        color: var(--ls-primary-500);
        margin: 2px 0 0;
        line-height: 1.2;
      }

      /* ─── Subtitle ──────────────────────────────────── */
      .login__subtitle {
        text-align: center;
        font-size: var(--ls-text-base);
        color: var(--ls-gray-500);
        max-width: 280px;
        margin: var(--ls-space-3) 0 0;
        line-height: var(--ls-leading-base);
        opacity: 0;
        transform: translateY(12px);
        transition: opacity 500ms ease-out, transform 500ms ease-out;
        z-index: 1;
      }

      .phase-tagline .login__subtitle {
        opacity: 1;
        transform: translateY(0);
      }

      /* ─── Form ────────────────────────────────────── */
      .login__form {
        width: 100%;
        max-width: 360px;
        margin: var(--ls-space-6) 0 0;
        opacity: 0;
        transform: translateY(20px);
        transition: opacity 600ms ease-out, transform 600ms ease-out;
        z-index: 1;
      }

      .phase-form .login__form {
        opacity: 1;
        transform: translateY(0);
      }

      .form__card {
        background: var(--ls-surface-primary);
        border: 1.5px solid var(--ls-gray-200);
        border-radius: 16px;
        padding: var(--ls-space-4);
        margin-bottom: var(--ls-space-4);
        box-shadow: var(--ls-shadow-sm);
      }

      .form__label {
        display: block;
        font-family: 'Inter', sans-serif;
        font-size: 13px;
        font-weight: 600;
        color: var(--ls-gray-600);
        margin-bottom: var(--ls-space-2);
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }

      .form__phone-row {
        display: flex;
        gap: var(--ls-space-2);
      }

      .form__country-select {
        flex: 0 0 auto;
        width: 100px;
        padding: 14px 8px;
        border: 2px solid var(--ls-gray-200);
        border-radius: var(--ls-radius-lg);
        background: var(--ls-surface-elevated);
        color: var(--ls-gray-800);
        font-size: 15px;
        font-family: 'Inter', sans-serif;
        outline: none;
        transition: border-color 200ms;
        appearance: none;
        -webkit-appearance: none;
        cursor: pointer;
      }

      .form__country-select:focus {
        border-color: var(--ls-primary-500);
      }

      .form__phone-input {
        flex: 1;
        padding: 14px 16px;
        border: 2px solid var(--ls-gray-200);
        border-radius: var(--ls-radius-lg);
        background: var(--ls-surface-elevated);
        color: var(--ls-gray-800);
        font-size: 18px;
        font-family: 'Inter', sans-serif;
        font-weight: 500;
        letter-spacing: 1px;
        outline: none;
        transition: border-color 200ms;
      }

      .form__phone-input::placeholder {
        color: var(--ls-gray-400);
        font-weight: 400;
        letter-spacing: 1px;
      }

      .form__phone-input:focus {
        border-color: var(--ls-primary-500);
      }

      .form__error {
        color: var(--ls-danger);
        font-size: 13px;
        margin: var(--ls-space-1) 0 var(--ls-space-2);
        text-align: center;
      }

      /* ─── Footer ──────────────────────────────────── */
      .login__footer {
        margin-top: auto;
        padding-top: var(--ls-space-6);
        width: 100%;
        max-width: 360px;
        opacity: 0;
        transform: translateY(10px);
        transition: opacity 600ms ease-out, transform 600ms ease-out;
        z-index: 1;
      }

      .phase-footer .login__footer {
        opacity: 1;
        transform: translateY(0);
      }

      .footer__separator {
        display: flex;
        align-items: center;
        gap: var(--ls-space-3);
        margin-bottom: var(--ls-space-4);
      }

      .separator__line {
        flex: 1;
        height: 1px;
        background: var(--ls-gray-200);
      }

      .separator__text {
        font-size: var(--ls-text-sm);
        color: var(--ls-gray-400);
        font-family: 'Inter', sans-serif;
        font-weight: var(--ls-font-medium);
      }

      .footer__link {
        display: block;
        width: 100%;
        padding: 12px;
        background: transparent;
        border: 2px solid var(--ls-gray-200);
        border-radius: var(--ls-radius-lg);
        color: var(--ls-gray-600);
        font-size: 15px;
        font-family: 'Inter', sans-serif;
        font-weight: 600;
        text-align: center;
        cursor: pointer;
        transition: border-color 200ms, color 200ms;
      }

      .footer__link:active {
        border-color: var(--ls-primary-500);
        color: var(--ls-primary-500);
      }

      /* ─── Dark Mode ───────────────────────────────── */
      @media (prefers-color-scheme: dark) {
        .login {
          background: linear-gradient(
            180deg,
            var(--ls-primary-50) 0%,
            var(--ls-surface-primary) 35%
          );
        }

        .login__decor--1 {
          background: radial-gradient(
            circle,
            rgba(52, 211, 153, 0.1) 0%,
            transparent 70%
          );
        }

        .login__decor--2 {
          background: radial-gradient(
            circle,
            rgba(52, 211, 153, 0.08) 0%,
            transparent 70%
          );
        }

        .login__decor--3 {
          background: radial-gradient(
            circle,
            rgba(52, 211, 153, 0.06) 0%,
            transparent 70%
          );
        }

        .form__card {
          background: rgba(255, 255, 255, 0.04);
          border-color: rgba(255, 255, 255, 0.1);
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
        }

        .form__country-select,
        .form__phone-input {
          background: rgba(255, 255, 255, 0.06);
          border-color: rgba(255, 255, 255, 0.12);
          color: var(--ls-gray-800);
        }

        .form__country-select:focus,
        .form__phone-input:focus {
          border-color: var(--ls-primary-500);
        }

        .form__phone-input::placeholder {
          color: var(--ls-gray-500);
        }

        .footer__link {
          border-color: rgba(255, 255, 255, 0.12);
          color: var(--ls-gray-500);
        }

        .footer__link:active {
          border-color: var(--ls-primary-500);
          color: var(--ls-primary-500);
        }

        .separator__line {
          background: rgba(255, 255, 255, 0.1);
        }
      }
    `,
  ],
})
export class PhoneLoginPage implements ViewWillEnter, OnDestroy {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly toastCtrl = inject(ToastController);

  readonly phase = signal(0);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');

  phoneNumber = '';
  selectedCountryCode = '+33';
  readonly countryCodes = COUNTRY_CODES;

  private timers: ReturnType<typeof setTimeout>[] = [];

  ionViewWillEnter(): void {
    this.phoneNumber = '';
    this.errorMessage.set('');
    this.isLoading.set(false);

    // Reset and replay phase animations
    this.timers.forEach((t) => clearTimeout(t));
    this.timers = [];
    this.phase.set(0);
    this.timers.push(setTimeout(() => this.phase.set(1), 100));
    this.timers.push(setTimeout(() => this.phase.set(2), 300));
    this.timers.push(setTimeout(() => this.phase.set(3), 500));
    this.timers.push(setTimeout(() => this.phase.set(4), 700));
  }

  ngOnDestroy(): void {
    this.timers.forEach((t) => clearTimeout(t));
  }

  isPhoneValid(): boolean {
    const cleaned = this.phoneNumber.replace(/\D/g, '');
    return cleaned.length >= 9;
  }

  onSubmit(): void {
    if (!this.isPhoneValid() || this.isLoading()) return;

    this.isLoading.set(true);
    this.errorMessage.set('');

    const phone = normalizePhone(this.phoneNumber, this.selectedCountryCode);

    this.authService.sendOtp(phone).subscribe({
      next: async (response) => {
        this.isLoading.set(false);

        // Dev mode: show code in toast
        if (response.devCode) {
          const toast = await this.toastCtrl.create({
            message: `[DEV] Code: ${response.devCode}`,
            duration: 10000,
            position: 'top',
            color: 'warning',
          });
          await toast.present();
        }

        // Navigate to OTP verification page
        this.router.navigate(['/auth/client/verify-otp'], {
          queryParams: { phone },
        });
      },
      error: (err) => {
        this.isLoading.set(false);
        const message =
          err?.error?.message || "Impossible d'envoyer le code. Réessayez.";
        this.errorMessage.set(message);
      },
    });
  }

  goToDriverLogin(): void {
    this.router.navigate(['/auth/driver/login']);
  }
}
