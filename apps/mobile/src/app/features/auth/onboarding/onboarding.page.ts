import { Component, inject, signal, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent } from '@ionic/angular/standalone';
import { ViewWillEnter } from '@ionic/angular';
import { IllustrationComponent } from '@livrasante/ui';
import { LsButtonComponent } from '../../../shared/components';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-onboarding',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IllustrationComponent,
    LsButtonComponent,
  ],
  template: `
    <ion-content [fullscreen]="true" [scrollY]="true">
      <div
        class="onboarding"
        [class.phase-header]="phase() >= 1"
        [class.phase-form]="phase() >= 2"
        [class.phase-actions]="phase() >= 3"
      >
        <!-- Decorative background circles -->
        <div class="onboarding__decor onboarding__decor--1"></div>
        <div class="onboarding__decor onboarding__decor--2"></div>

        <!-- Header -->
        <div class="onboarding__header">
          <div class="header__illustration">
            <ui-illustration name="welcome" size="md" />
          </div>
          <h1 class="header__title">Bienvenue !</h1>
          <p class="header__subtitle">Complétez votre profil</p>
        </div>

        <!-- Form -->
        <div class="onboarding__form">
          <div class="form__field">
            <label class="form__label" for="firstName">Prénom</label>
            <input
              id="firstName"
              type="text"
              class="form__input"
              placeholder="Votre prénom"
              [(ngModel)]="firstName"
              autocomplete="given-name"
            />
          </div>

          <div class="form__field">
            <label class="form__label" for="lastName">Nom</label>
            <input
              id="lastName"
              type="text"
              class="form__input"
              placeholder="Votre nom"
              [(ngModel)]="lastName"
              autocomplete="family-name"
            />
          </div>

          <div class="form__field">
            <label class="form__label" for="email">
              Email <span class="form__optional">(optionnel)</span>
            </label>
            <input
              id="email"
              type="email"
              class="form__input"
              placeholder="votre@email.com"
              [(ngModel)]="email"
              autocomplete="email"
            />
          </div>

          @if (errorMessage()) {
            <p class="form__error">{{ errorMessage() }}</p>
          }
        </div>

        <!-- Actions -->
        <div class="onboarding__actions">
          <app-ls-button
            variant="primary"
            size="lg"
            expand="block"
            [loading]="isLoading()"
            [disabled]="!isFormValid()"
            (click)="onSubmit()"
          >
            C'est parti !
          </app-ls-button>

          <button
            class="actions__skip"
            (click)="onSkip()"
            [disabled]="isLoading()"
          >
            Passer pour l'instant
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

      .onboarding {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        min-height: 100%;
        padding: var(--ls-space-10) var(--ls-space-6) var(--ls-space-8);
        background: linear-gradient(
          160deg,
          var(--ls-primary-50) 0%,
          #ecfdf5 30%,
          #ffffff 100%
        );
        overflow: hidden;
      }

      /* ─── Decorative circles ──────────────────────── */
      .onboarding__decor {
        position: absolute;
        border-radius: 50%;
        pointer-events: none;
      }

      .onboarding__decor--1 {
        width: 250px;
        height: 250px;
        top: -50px;
        right: -60px;
        background: radial-gradient(
          circle,
          rgba(27, 122, 74, 0.06) 0%,
          transparent 70%
        );
      }

      .onboarding__decor--2 {
        width: 180px;
        height: 180px;
        bottom: 10%;
        left: -40px;
        background: radial-gradient(
          circle,
          rgba(16, 185, 129, 0.05) 0%,
          transparent 70%
        );
      }

      /* ─── Header ──────────────────────────────────── */
      .onboarding__header {
        margin-top: 4vh;
        text-align: center;
        opacity: 0;
        transform: translateY(16px);
        transition: opacity 500ms ease-out, transform 500ms ease-out;
        z-index: 1;
      }

      .phase-header .onboarding__header {
        opacity: 1;
        transform: translateY(0);
      }

      .header__illustration {
        margin-bottom: var(--ls-space-4);
      }

      .header__title {
        font-family: 'Montserrat', 'Inter', sans-serif;
        font-size: 28px;
        font-weight: 800;
        color: var(--ls-gray-800);
        margin: 0;
      }

      .header__subtitle {
        font-family: 'Inter', sans-serif;
        font-size: 16px;
        color: var(--ls-gray-600);
        margin: var(--ls-space-1) 0 0;
      }

      /* ─── Form ────────────────────────────────────── */
      .onboarding__form {
        width: 100%;
        max-width: 360px;
        margin: var(--ls-space-8) 0 0;
        opacity: 0;
        transform: translateY(20px);
        transition: opacity 600ms ease-out, transform 600ms ease-out;
        z-index: 1;
      }

      .phase-form .onboarding__form {
        opacity: 1;
        transform: translateY(0);
      }

      .form__field {
        margin-bottom: var(--ls-space-4);
      }

      .form__label {
        display: block;
        font-family: 'Inter', sans-serif;
        font-size: 14px;
        font-weight: 600;
        color: var(--ls-gray-600);
        margin-bottom: var(--ls-space-1);
      }

      .form__optional {
        font-weight: 400;
        color: var(--ls-gray-400);
      }

      .form__input {
        width: 100%;
        padding: 14px 16px;
        border: 2px solid var(--ls-gray-200);
        border-radius: var(--ls-radius-lg);
        background: var(--ls-surface-primary);
        color: var(--ls-gray-800);
        font-size: 16px;
        font-family: 'Inter', sans-serif;
        outline: none;
        transition: border-color 200ms;
      }

      .form__input::placeholder {
        color: var(--ls-gray-400);
      }

      .form__input:focus {
        border-color: var(--ls-primary-500);
      }

      .form__error {
        color: var(--ls-danger);
        font-size: 13px;
        margin: var(--ls-space-1) 0;
      }

      /* ─── Actions ─────────────────────────────────── */
      .onboarding__actions {
        width: 100%;
        max-width: 360px;
        margin-top: auto;
        padding-top: var(--ls-space-6);
        opacity: 0;
        transform: translateY(10px);
        transition: opacity 600ms ease-out, transform 600ms ease-out;
        z-index: 1;
      }

      .phase-actions .onboarding__actions {
        opacity: 1;
        transform: translateY(0);
      }

      .actions__skip {
        display: block;
        width: 100%;
        margin-top: var(--ls-space-4);
        padding: 12px;
        background: transparent;
        border: none;
        color: var(--ls-gray-500);
        font-size: 15px;
        font-family: 'Inter', sans-serif;
        font-weight: 500;
        text-align: center;
        cursor: pointer;
        transition: color 200ms;
      }

      .actions__skip:active {
        color: var(--ls-primary-500);
      }

      .actions__skip:disabled {
        opacity: 0.5;
      }

      /* ─── Dark Mode ───────────────────────────────── */
      @media (prefers-color-scheme: dark) {
        .onboarding {
          background: linear-gradient(
            160deg,
            #0a2616 0%,
            #0f3d22 30%,
            #121212 100%
          );
        }

        .onboarding__decor--1 {
          background: radial-gradient(
            circle,
            rgba(52, 211, 153, 0.08) 0%,
            transparent 70%
          );
        }

        .onboarding__decor--2 {
          background: radial-gradient(
            circle,
            rgba(52, 211, 153, 0.06) 0%,
            transparent 70%
          );
        }

        .form__input {
          background: rgba(255, 255, 255, 0.06);
          border-color: rgba(255, 255, 255, 0.12);
        }

        .form__input:focus {
          border-color: var(--ls-primary-500);
        }

        .form__input::placeholder {
          color: var(--ls-gray-500);
        }
      }
    `,
  ],
})
export class OnboardingPage implements ViewWillEnter, OnDestroy {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);

  readonly phase = signal(0);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');

  firstName = '';
  lastName = '';
  email = '';

  private timers: ReturnType<typeof setTimeout>[] = [];

  ionViewWillEnter(): void {
    this.firstName = '';
    this.lastName = '';
    this.email = '';
    this.errorMessage.set('');
    this.isLoading.set(false);

    this.timers.forEach((t) => clearTimeout(t));
    this.timers = [];
    this.phase.set(0);
    this.timers.push(setTimeout(() => this.phase.set(1), 100));
    this.timers.push(setTimeout(() => this.phase.set(2), 300));
    this.timers.push(setTimeout(() => this.phase.set(3), 500));
  }

  ngOnDestroy(): void {
    this.timers.forEach((t) => clearTimeout(t));
  }

  isFormValid(): boolean {
    return this.firstName.trim().length >= 2 && this.lastName.trim().length >= 2;
  }

  onSubmit(): void {
    if (!this.isFormValid() || this.isLoading()) return;

    this.isLoading.set(true);
    this.errorMessage.set('');

    this.authService
      .completeProfile({
        firstName: this.firstName.trim(),
        lastName: this.lastName.trim(),
        email: this.email.trim() || undefined,
      })
      .subscribe({
        next: () => {
          this.isLoading.set(false);
          this.router.navigate(['/client/home'], { replaceUrl: true });
        },
        error: (err) => {
          this.isLoading.set(false);
          const message =
            err?.error?.message || 'Une erreur est survenue. Réessayez.';
          this.errorMessage.set(message);
        },
      });
  }

  onSkip(): void {
    this.router.navigate(['/client/home'], { replaceUrl: true });
  }
}
