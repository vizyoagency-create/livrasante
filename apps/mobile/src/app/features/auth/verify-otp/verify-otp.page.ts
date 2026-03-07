import {
  Component,
  inject,
  signal,
  OnDestroy,
  ViewChildren,
  QueryList,
  ElementRef,
} from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { IonContent, IonIcon } from '@ionic/angular/standalone';
import { ViewWillEnter } from '@ionic/angular';
import { ToastController } from '@ionic/angular/standalone';
import { IllustrationComponent } from '@livrasante/ui';
import { LsButtonComponent } from '../../../shared/components';
import { AuthService } from '../../../core/services/auth.service';
import { maskPhone } from '../../../core/utils/phone.utils';
import { addIcons } from 'ionicons';
import { arrowBackOutline } from 'ionicons/icons';

@Component({
  selector: 'app-verify-otp',
  standalone: true,
  imports: [
    CommonModule,
    IonContent,
    IonIcon,
    IllustrationComponent,
    LsButtonComponent,
  ],
  template: `
    <ion-content [fullscreen]="true" [scrollY]="false">
      <div
        class="verify"
        [class.phase-header]="phase() >= 1"
        [class.phase-boxes]="phase() >= 2"
        [class.phase-actions]="phase() >= 3"
        [class.shake]="shakeError()"
      >
        <!-- Decorative background circles -->
        <div class="verify__decor verify__decor--1"></div>
        <div class="verify__decor verify__decor--2"></div>

        <!-- Back button -->
        <button class="verify__back" (click)="goBack()">
          <ion-icon name="arrow-back-outline"></ion-icon>
        </button>

        <!-- Illustration + Header group -->
        <div class="verify__top">
          <div class="verify__illustration">
            <ui-illustration name="verify-otp" size="sm" />
          </div>

          <h1 class="header__title">Vérification</h1>
          <p class="header__subtitle">
            Entrez le code envoyé au<br />
            <strong>{{ maskedPhone }}</strong>
          </p>
        </div>

        <!-- OTP Boxes -->
        <div class="verify__boxes">
          @for (i of [0, 1, 2, 3]; track i) {
            <input
              #otpInput
              type="tel"
              class="otp-box"
              [class.otp-box--filled]="otpDigits()[i]"
              [class.otp-box--error]="hasError()"
              maxlength="1"
              inputmode="numeric"
              autocomplete="one-time-code"
              [value]="otpDigits()[i] || ''"
              (input)="onDigitInput($event, i)"
              (keydown)="onKeyDown($event, i)"
              (paste)="onPaste($event)"
            />
          }
        </div>

        @if (errorMessage()) {
          <p class="verify__error">{{ errorMessage() }}</p>
        }

        <!-- Actions -->
        <div class="verify__actions">
          <app-ls-button
            variant="primary"
            size="lg"
            expand="block"
            [loading]="isLoading()"
            [disabled]="!isCodeComplete()"
            (click)="onVerify()"
          >
            Vérifier
          </app-ls-button>

          <div class="actions__resend">
            @if (countdown() > 0) {
              <p class="resend__timer">
                Renvoyer le code dans <strong>{{ countdown() }}s</strong>
              </p>
            } @else {
              <button
                class="resend__button"
                [disabled]="isResending()"
                (click)="onResend()"
              >
                {{ isResending() ? 'Envoi...' : 'Renvoyer le code' }}
              </button>
            }
          </div>
        </div>
      </div>
    </ion-content>
  `,
  styles: [
    `
      ion-content {
        --background: transparent;
      }

      .verify {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        min-height: 100%;
        padding: var(--ls-space-10) var(--ls-space-6) var(--ls-space-6);
        background: linear-gradient(
          180deg,
          var(--ls-primary-50) 0%,
          #ffffff 35%
        );
        overflow: hidden;
      }

      /* ─── Decorative circles ──────────────────────── */
      .verify__decor {
        position: absolute;
        border-radius: 50%;
        pointer-events: none;
      }

      .verify__decor--1 {
        width: 280px;
        height: 280px;
        top: -60px;
        left: -80px;
        background: radial-gradient(
          circle,
          rgba(27, 122, 74, 0.08) 0%,
          transparent 70%
        );
      }

      .verify__decor--2 {
        width: 200px;
        height: 200px;
        bottom: 10%;
        right: -50px;
        background: radial-gradient(
          circle,
          rgba(16, 185, 129, 0.06) 0%,
          transparent 70%
        );
      }

      /* ─── Back button ─────────────────────────────── */
      .verify__back {
        position: absolute;
        top: calc(env(safe-area-inset-top, 0px) + 16px);
        left: 16px;
        width: 44px;
        height: 44px;
        border-radius: 50%;
        border: 1.5px solid var(--ls-gray-200);
        background: var(--ls-surface-primary);
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        z-index: 2;
        transition: border-color 200ms;
        box-shadow: var(--ls-shadow-sm);
      }

      .verify__back ion-icon {
        font-size: 22px;
        color: var(--ls-gray-700);
      }

      .verify__back:active {
        border-color: var(--ls-primary-500);
      }

      /* ─── Top section (illustration + header) ──────── */
      .verify__top {
        margin-top: 6vh;
        text-align: center;
        opacity: 0;
        transform: translateY(16px);
        transition: opacity 600ms ease-out, transform 600ms ease-out;
        z-index: 1;
      }

      .phase-header .verify__top {
        opacity: 1;
        transform: translateY(0);
      }

      .verify__illustration {
        margin-bottom: var(--ls-space-4);
      }

      .header__title {
        font-family: 'Montserrat', 'Inter', sans-serif;
        font-size: 28px;
        font-weight: 800;
        color: var(--ls-gray-800);
        margin: 0 0 var(--ls-space-2);
      }

      .header__subtitle {
        font-family: 'Inter', sans-serif;
        font-size: 15px;
        color: var(--ls-gray-500);
        margin: 0;
        line-height: 1.5;
      }

      .header__subtitle strong {
        color: var(--ls-primary-500);
        font-weight: 600;
      }

      /* ─── OTP Boxes ───────────────────────────────── */
      .verify__boxes {
        display: flex;
        gap: 12px;
        margin: var(--ls-space-8) 0 var(--ls-space-2);
        opacity: 0;
        transform: translateY(20px);
        transition: opacity 500ms ease-out, transform 500ms ease-out;
        z-index: 1;
      }

      .phase-boxes .verify__boxes {
        opacity: 1;
        transform: translateY(0);
      }

      .otp-box {
        width: 56px;
        height: 64px;
        border: 2px solid var(--ls-gray-200);
        border-radius: var(--ls-radius-lg);
        background: var(--ls-surface-elevated);
        color: var(--ls-gray-800);
        font-size: 26px;
        font-family: 'Montserrat', 'Inter', sans-serif;
        font-weight: 700;
        text-align: center;
        outline: none;
        transition: border-color 200ms, transform 200ms, box-shadow 200ms;
        caret-color: var(--ls-primary-500);
        box-shadow: var(--ls-shadow-sm);
      }

      .otp-box:focus {
        border-color: var(--ls-primary-400);
        transform: scale(1.05);
        box-shadow: 0 0 0 3px rgba(27, 122, 74, 0.1);
      }

      .otp-box--filled {
        border-color: var(--ls-primary-300);
        background: var(--ls-primary-50);
      }

      .otp-box--error {
        border-color: var(--ls-danger) !important;
        box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.1) !important;
      }

      /* ─── Shake animation ─────────────────────────── */
      .shake .verify__boxes {
        animation: shake 400ms ease-out;
      }

      @keyframes shake {
        0%,
        100% {
          transform: translateX(0) translateY(0);
        }
        20% {
          transform: translateX(-8px) translateY(0);
        }
        40% {
          transform: translateX(8px) translateY(0);
        }
        60% {
          transform: translateX(-4px) translateY(0);
        }
        80% {
          transform: translateX(4px) translateY(0);
        }
      }

      /* ─── Error ───────────────────────────────────── */
      .verify__error {
        color: var(--ls-danger);
        font-size: 13px;
        text-align: center;
        margin: 0 0 var(--ls-space-4);
        z-index: 1;
      }

      /* ─── Actions ─────────────────────────────────── */
      .verify__actions {
        width: 100%;
        max-width: 320px;
        margin-top: var(--ls-space-4);
        opacity: 0;
        transform: translateY(10px);
        transition: opacity 500ms ease-out, transform 500ms ease-out;
        z-index: 1;
      }

      .phase-actions .verify__actions {
        opacity: 1;
        transform: translateY(0);
      }

      .actions__resend {
        margin-top: var(--ls-space-6);
        text-align: center;
      }

      .resend__timer {
        font-size: 14px;
        color: var(--ls-gray-500);
        margin: 0;
        font-family: 'Inter', sans-serif;
      }

      .resend__timer strong {
        color: var(--ls-primary-500);
      }

      .resend__button {
        background: none;
        border: none;
        color: var(--ls-primary-500);
        font-size: 15px;
        font-weight: 600;
        font-family: 'Inter', sans-serif;
        cursor: pointer;
        padding: 8px 16px;
      }

      .resend__button:disabled {
        opacity: 0.5;
      }

      /* ─── Dark Mode ───────────────────────────────── */
      @media (prefers-color-scheme: dark) {
        .verify {
          background: linear-gradient(
            180deg,
            var(--ls-primary-50) 0%,
            var(--ls-surface-primary) 35%
          );
        }

        .verify__decor--1 {
          background: radial-gradient(
            circle,
            rgba(52, 211, 153, 0.1) 0%,
            transparent 70%
          );
        }

        .verify__decor--2 {
          background: radial-gradient(
            circle,
            rgba(52, 211, 153, 0.08) 0%,
            transparent 70%
          );
        }

        .verify__back {
          border-color: rgba(255, 255, 255, 0.12);
          background: rgba(255, 255, 255, 0.06);
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.3);
        }

        .verify__back ion-icon {
          color: var(--ls-gray-400);
        }

        .otp-box {
          background: rgba(255, 255, 255, 0.06);
          border-color: rgba(255, 255, 255, 0.12);
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
        }

        .otp-box:focus {
          border-color: var(--ls-primary-500);
          box-shadow: 0 0 0 3px rgba(27, 122, 74, 0.2);
        }

        .otp-box--filled {
          border-color: var(--ls-primary-400);
          background: rgba(27, 122, 74, 0.15);
        }
      }
    `,
  ],
})
export class VerifyOtpPage implements ViewWillEnter, OnDestroy {
  @ViewChildren('otpInput') otpInputs!: QueryList<ElementRef<HTMLInputElement>>;

  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);
  private readonly toastCtrl = inject(ToastController);

  readonly phase = signal(0);
  readonly isLoading = signal(false);
  readonly isResending = signal(false);
  readonly errorMessage = signal('');
  readonly shakeError = signal(false);
  readonly countdown = signal(60);
  readonly otpDigits = signal<string[]>(['', '', '', '']);

  phone = '';
  maskedPhone = '';

  private timers: ReturnType<typeof setTimeout>[] = [];
  private countdownInterval: ReturnType<typeof setInterval> | null = null;

  constructor() {
    addIcons({ arrowBackOutline });
  }

  ionViewWillEnter(): void {
    this.phone = this.route.snapshot.queryParams['phone'] || '';
    this.maskedPhone = maskPhone(this.phone);

    this.otpDigits.set(['', '', '', '']);
    this.errorMessage.set('');
    this.isLoading.set(false);
    this.shakeError.set(false);

    // Reset and replay phase animations
    this.timers.forEach((t) => clearTimeout(t));
    this.timers = [];
    this.phase.set(0);
    this.timers.push(setTimeout(() => this.phase.set(1), 100));
    this.timers.push(setTimeout(() => this.phase.set(2), 300));
    this.timers.push(setTimeout(() => this.phase.set(3), 500));

    // Start countdown
    this.startCountdown();

    // Auto-focus first input
    this.timers.push(
      setTimeout(() => {
        const inputs = this.otpInputs?.toArray();
        if (inputs?.length) {
          inputs[0].nativeElement.focus();
        }
      }, 400),
    );
  }

  ngOnDestroy(): void {
    this.timers.forEach((t) => clearTimeout(t));
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
    }
  }

  isCodeComplete(): boolean {
    return this.otpDigits().every((d) => d.length === 1);
  }

  hasError(): boolean {
    return this.errorMessage().length > 0;
  }

  onDigitInput(event: Event, index: number): void {
    const input = event.target as HTMLInputElement;
    const value = input.value.replace(/\D/g, '');

    const digits = [...this.otpDigits()];
    digits[index] = value.charAt(0) || '';
    this.otpDigits.set(digits);

    // Clear error on input
    if (this.errorMessage()) {
      this.errorMessage.set('');
      this.shakeError.set(false);
    }

    // Move focus to next input
    if (value && index < 3) {
      const inputs = this.otpInputs.toArray();
      inputs[index + 1].nativeElement.focus();
    }

    // Auto-submit when all digits are filled
    if (this.isCodeComplete()) {
      this.timers.push(setTimeout(() => this.onVerify(), 200));
    }
  }

  onKeyDown(event: KeyboardEvent, index: number): void {
    // Backspace: clear current and move to previous
    if (event.key === 'Backspace') {
      const digits = [...this.otpDigits()];
      if (!digits[index] && index > 0) {
        const inputs = this.otpInputs.toArray();
        digits[index - 1] = '';
        this.otpDigits.set(digits);
        inputs[index - 1].nativeElement.focus();
      }
    }
  }

  onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const pasted = event.clipboardData?.getData('text') || '';
    const digits = pasted.replace(/\D/g, '').substring(0, 4).split('');

    while (digits.length < 4) {
      digits.push('');
    }

    this.otpDigits.set(digits);

    // Focus the appropriate input
    const filledCount = digits.filter((d) => d).length;
    const inputs = this.otpInputs.toArray();
    if (filledCount === 4) {
      inputs[3].nativeElement.focus();
      this.timers.push(setTimeout(() => this.onVerify(), 200));
    } else if (filledCount > 0) {
      inputs[Math.min(filledCount, 3)].nativeElement.focus();
    }
  }

  onVerify(): void {
    if (!this.isCodeComplete() || this.isLoading()) return;

    this.isLoading.set(true);
    this.errorMessage.set('');

    const code = this.otpDigits().join('');

    this.authService.verifyOtp(this.phone, code).subscribe({
      next: (response) => {
        this.isLoading.set(false);
        if (response.isNewUser) {
          this.router.navigate(['/auth/client/onboarding']);
        } else {
          this.authService.redirectByRole();
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        const message =
          err?.error?.message || 'Code incorrect. Réessayez.';
        this.errorMessage.set(message);

        // Shake animation
        this.shakeError.set(true);
        this.timers.push(
          setTimeout(() => this.shakeError.set(false), 500),
        );

        // Reset digits
        this.otpDigits.set(['', '', '', '']);
        const inputs = this.otpInputs.toArray();
        if (inputs.length) {
          inputs[0].nativeElement.focus();
        }
      },
    });
  }

  onResend(): void {
    if (this.isResending()) return;

    this.isResending.set(true);
    this.errorMessage.set('');

    this.authService.sendOtp(this.phone).subscribe({
      next: async (response) => {
        this.isResending.set(false);

        if (response.devCode) {
          const toast = await this.toastCtrl.create({
            message: `[DEV] Code: ${response.devCode}`,
            duration: 10000,
            position: 'top',
            color: 'warning',
          });
          await toast.present();
        }

        // Reset countdown
        this.startCountdown();

        // Clear and refocus
        this.otpDigits.set(['', '', '', '']);
        const inputs = this.otpInputs.toArray();
        if (inputs.length) {
          inputs[0].nativeElement.focus();
        }
      },
      error: (err) => {
        this.isResending.set(false);
        const message =
          err?.error?.message || "Impossible d'envoyer le code. Réessayez.";
        this.errorMessage.set(message);
      },
    });
  }

  goBack(): void {
    this.router.navigate(['/auth/client/login']);
  }

  private startCountdown(): void {
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
    }
    this.countdown.set(60);
    this.countdownInterval = setInterval(() => {
      const current = this.countdown();
      if (current <= 1) {
        this.countdown.set(0);
        if (this.countdownInterval) {
          clearInterval(this.countdownInterval);
          this.countdownInterval = null;
        }
      } else {
        this.countdown.set(current - 1);
      }
    }, 1000);
  }
}
