import { Component, inject, OnInit, OnDestroy, signal } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { IonContent } from '@ionic/angular/standalone';
import { IllustrationComponent } from '@livrasante/ui';
import { LsLogoComponent, LsButtonComponent } from '../../shared/components';
import { addIcons } from 'ionicons';
import { arrowForwardOutline } from 'ionicons/icons';

@Component({
  selector: 'app-welcome',
  standalone: true,
  imports: [
    CommonModule,
    IonContent,
    IllustrationComponent,
    LsLogoComponent,
    LsButtonComponent,
  ],
  template: `
    <ion-content [fullscreen]="true" [scrollY]="false">
      <div
        class="welcome"
        [class.phase-logo]="phase() >= 1"
        [class.phase-illustration]="phase() >= 2"
        [class.phase-tagline]="phase() >= 3"
        [class.phase-actions]="phase() >= 4"
      >
        <!-- Decorative background circles -->
        <div class="welcome__decor welcome__decor--1"></div>
        <div class="welcome__decor welcome__decor--2"></div>

        <!-- Logo -->
        <div class="welcome__logo">
          <app-ls-logo size="lg" variant="default" />
        </div>

        <!-- Illustration -->
        <div class="welcome__illustration">
          <ui-illustration name="welcome" size="lg" />
        </div>

        <!-- Tagline -->
        <div class="welcome__tagline">
          <p class="tagline__main">Votre pharmacie</p>
          <p class="tagline__accent">à portée de main</p>
        </div>

        <!-- Sub-tagline -->
        <p class="welcome__subtitle">
          Commandez vos médicaments et recevez-les chez vous en toute
          simplicité.
        </p>

        <!-- Actions -->
        <div class="welcome__actions">
          <app-ls-button
            variant="primary"
            size="lg"
            icon="arrow-forward-outline"
            iconPosition="end"
            (clicked)="goToClientLogin()"
          >
            Commencer
          </app-ls-button>

          <!-- Separator -->
          <div class="welcome__separator">
            <span class="separator__line"></span>
            <span class="separator__text">ou</span>
            <span class="separator__line"></span>
          </div>

          <app-ls-button
            variant="ghost"
            size="sm"
            (clicked)="goToDriverLogin()"
          >
            Vous êtes livreur ?
          </app-ls-button>
        </div>
      </div>
    </ion-content>
  `,
  styles: [
    `
      ion-content {
        --background: transparent;
      }

      .welcome {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        height: 100%;
        padding: var(--ls-space-4) var(--ls-space-6) var(--ls-space-6);
        background: linear-gradient(
          180deg,
          var(--ls-primary-50) 0%,
          #ffffff 35%
        );
        overflow: hidden;
      }

      /* ─── Decorative circles ──────────────────────── */
      .welcome__decor {
        position: absolute;
        border-radius: 50%;
        pointer-events: none;
      }

      .welcome__decor--1 {
        width: 280px;
        height: 280px;
        top: -80px;
        right: -60px;
        background: radial-gradient(
          circle,
          var(--ls-primary-50) 0%,
          transparent 70%
        );
        opacity: 0.7;
      }

      .welcome__decor--2 {
        width: 200px;
        height: 200px;
        bottom: 15%;
        left: -80px;
        background: radial-gradient(
          circle,
          var(--ls-primary-50) 0%,
          transparent 70%
        );
        opacity: 0.5;
      }

      /* ─── Logo ──────────────────────────────────────── */
      .welcome__logo {
        margin-top: 3vh;
        opacity: 0;
        transform: scale(0.85);
        transition:
          opacity 500ms ease-out,
          transform 500ms cubic-bezier(0.34, 1.56, 0.64, 1);
        z-index: 1;
      }

      .phase-logo .welcome__logo {
        opacity: 1;
        transform: scale(1);
      }

      /* ─── Illustration ──────────────────────────────── */
      .welcome__illustration {
        margin: var(--ls-space-4) 0;
        opacity: 0;
        transform: translateY(24px);
        transition:
          opacity 600ms ease-out,
          transform 600ms ease-out;
        z-index: 1;
      }

      .phase-illustration .welcome__illustration {
        opacity: 1;
        transform: translateY(0);
      }

      /* ─── Tagline ───────────────────────────────────── */
      .welcome__tagline {
        text-align: center;
        opacity: 0;
        transform: translateY(16px);
        transition:
          opacity 500ms ease-out,
          transform 500ms ease-out;
        z-index: 1;
      }

      .phase-tagline .welcome__tagline {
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
      .welcome__subtitle {
        text-align: center;
        font-size: var(--ls-text-base);
        color: var(--ls-gray-500);
        max-width: 280px;
        margin: var(--ls-space-3) 0 0;
        line-height: var(--ls-leading-base);
        opacity: 0;
        transform: translateY(12px);
        transition:
          opacity 500ms ease-out,
          transform 500ms ease-out;
        z-index: 1;
      }

      .phase-tagline .welcome__subtitle {
        opacity: 1;
        transform: translateY(0);
      }

      /* ─── Actions ───────────────────────────────────── */
      .welcome__actions {
        width: 100%;
        max-width: 320px;
        margin-top: auto;
        padding-top: var(--ls-space-6);
        opacity: 0;
        transform: translateY(20px);
        transition:
          opacity 500ms ease-out,
          transform 500ms ease-out;
        z-index: 1;
      }

      .phase-actions .welcome__actions {
        opacity: 1;
        transform: translateY(0);
      }

      /* ─── Separator ─────────────────────────────────── */
      .welcome__separator {
        display: flex;
        align-items: center;
        gap: var(--ls-space-3);
        margin: var(--ls-space-4) 0;
      }

      .separator__line {
        flex: 1;
        height: 1px;
        background: var(--ls-gray-200);
      }

      .separator__text {
        font-size: var(--ls-text-sm);
        color: var(--ls-gray-400);
        font-weight: var(--ls-font-medium);
      }
    `,
  ],
})
export class WelcomePage implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  readonly phase = signal(0);
  private timers: ReturnType<typeof setTimeout>[] = [];

  constructor() {
    addIcons({ arrowForwardOutline });
  }

  ngOnInit(): void {
    this.timers.push(setTimeout(() => this.phase.set(1), 100));
    this.timers.push(setTimeout(() => this.phase.set(2), 300));
    this.timers.push(setTimeout(() => this.phase.set(3), 500));
    this.timers.push(setTimeout(() => this.phase.set(4), 700));
  }

  ngOnDestroy(): void {
    this.timers.forEach((t) => clearTimeout(t));
  }

  goToClientLogin(): void {
    this.router.navigate(['/auth/client/login']);
  }

  goToDriverLogin(): void {
    this.router.navigate(['/auth/driver/login']);
  }
}
