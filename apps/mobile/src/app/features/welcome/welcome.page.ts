import { Component, inject, OnDestroy, signal } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { IonContent, IonIcon } from '@ionic/angular/standalone';
import { ViewWillEnter } from '@ionic/angular';
import { IllustrationComponent } from '@livrasante/ui';
import { LsLogoComponent, LsButtonComponent } from '../../shared/components';
import { addIcons } from 'ionicons';
import {
  arrowForwardOutline,
  chevronForwardOutline,
} from 'ionicons/icons';

@Component({
  selector: 'app-welcome',
  standalone: true,
  imports: [
    CommonModule,
    IonContent,
    IonIcon,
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
          <app-ls-logo size="lg" variant="auto" />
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
          <!-- Slide-to-action button -->
          <div
            class="slide-btn"
            (touchstart)="onSlideStart($event)"
            (touchmove)="onSlideMove($event)"
            (touchend)="onSlideEnd()"
            (mousedown)="onSlideStart($event)"
            (mousemove)="onSlideMove($event)"
            (mouseup)="onSlideEnd()"
            (mouseleave)="onSlideEnd()"
          >
            <div class="slide-btn__track">
              <span class="slide-btn__label">Commencer</span>
              <div
                class="slide-btn__thumb"
                [class.slide-btn__thumb--dragging]="isDragging()"
                [class.slide-btn__thumb--completed]="slideCompleted()"
                [style.transform]="'translateX(' + slideX() + 'px)'"
              >
                <ion-icon name="arrow-forward-outline"></ion-icon>
              </div>
              <!-- Hint arrows -->
              <div
                class="slide-btn__hints"
                [class.hidden]="isDragging() || slideCompleted()"
              >
                <ion-icon
                  name="chevron-forward-outline"
                  class="hint-arrow hint-arrow--1"
                ></ion-icon>
                <ion-icon
                  name="chevron-forward-outline"
                  class="hint-arrow hint-arrow--2"
                ></ion-icon>
                <ion-icon
                  name="chevron-forward-outline"
                  class="hint-arrow hint-arrow--3"
                ></ion-icon>
              </div>
            </div>
          </div>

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

      /* ─── Slide Button ──────────────────────────────── */
      .slide-btn {
        position: relative;
        user-select: none;
        -webkit-user-select: none;
        touch-action: pan-y;
      }

      .slide-btn__track {
        position: relative;
        width: 100%;
        height: 56px;
        border-radius: 9999px;
        background: var(--ls-gradient-cta);
        box-shadow: 0 4px 16px rgba(27, 122, 74, 0.3);
        overflow: hidden;
      }

      .slide-btn__label {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-family: var(--ls-font-family);
        font-weight: var(--ls-font-semibold);
        font-size: var(--ls-text-base);
        pointer-events: none;
        opacity: 0.9;
        transition: opacity 200ms ease-out;
      }

      .slide-btn__thumb {
        position: absolute;
        left: 4px;
        top: 4px;
        width: 48px;
        height: 48px;
        border-radius: 50%;
        background: white;
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--ls-primary-500);
        font-size: 22px;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
        transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
        cursor: grab;
        z-index: 2;
      }

      .slide-btn__thumb--dragging {
        transition: none;
        cursor: grabbing;
      }

      .slide-btn__thumb--completed {
        background: var(--ls-primary-50);
        transition: transform 0.3s ease-out, background 0.3s ease-out;
      }

      /* ─── Hint Arrows ───────────────────────────────── */
      .slide-btn__hints {
        position: absolute;
        right: 20px;
        top: 50%;
        transform: translateY(-50%);
        display: flex;
        gap: 0;
        z-index: 1;
        transition: opacity 200ms ease-out;
      }

      .slide-btn__hints.hidden {
        opacity: 0;
      }

      .hint-arrow {
        color: rgba(255, 255, 255, 0.4);
        font-size: 18px;
        animation: hint-pulse 2s ease-in-out infinite;
      }

      .hint-arrow--2 {
        animation-delay: 0.15s;
      }

      .hint-arrow--3 {
        animation-delay: 0.3s;
      }

      @keyframes hint-pulse {
        0%,
        100% {
          opacity: 0.2;
          transform: translateX(0);
        }
        50% {
          opacity: 0.7;
          transform: translateX(5px);
        }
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

      /* ─── Dark Mode ────────────────────────────────── */
      @media (prefers-color-scheme: dark) {
        .welcome {
          background: linear-gradient(
            180deg,
            var(--ls-primary-50) 0%,
            var(--ls-surface-primary) 35%
          );
        }

        .welcome__decor--1 {
          opacity: 0.4;
        }

        .welcome__decor--2 {
          opacity: 0.3;
        }

        .slide-btn__track {
          box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4);
        }

        .slide-btn__thumb {
          background: var(--ls-surface-elevated);
          color: var(--ls-primary-500);
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
        }

        .slide-btn__thumb--completed {
          background: var(--ls-primary-50);
        }

        .hint-arrow {
          color: rgba(255, 255, 255, 0.3);
        }
      }
    `,
  ],
})
export class WelcomePage implements OnDestroy, ViewWillEnter {
  private readonly router = inject(Router);
  readonly phase = signal(0);
  readonly slideX = signal(0);
  readonly isDragging = signal(false);
  readonly slideCompleted = signal(false);
  private timers: ReturnType<typeof setTimeout>[] = [];
  private startX = 0;
  private trackWidth = 0;

  constructor() {
    addIcons({ arrowForwardOutline, chevronForwardOutline });
  }

  ionViewWillEnter(): void {
    // Reset slide button state
    this.slideX.set(0);
    this.isDragging.set(false);
    this.slideCompleted.set(false);

    // Clear previous timers
    this.timers.forEach((t) => clearTimeout(t));
    this.timers = [];

    // Replay entrance animations
    this.phase.set(0);
    this.timers.push(setTimeout(() => this.phase.set(1), 100));
    this.timers.push(setTimeout(() => this.phase.set(2), 300));
    this.timers.push(setTimeout(() => this.phase.set(3), 500));
    this.timers.push(setTimeout(() => this.phase.set(4), 700));
  }

  ngOnDestroy(): void {
    this.timers.forEach((t) => clearTimeout(t));
  }

  onSlideStart(e: TouchEvent | MouseEvent): void {
    const target = e.target as HTMLElement;
    const thumb = target.closest('.slide-btn__thumb');
    if (!thumb) return;

    e.preventDefault();
    this.isDragging.set(true);
    this.startX =
      e instanceof TouchEvent ? e.touches[0].clientX : e.clientX;
    const track = target.closest('.slide-btn__track');
    this.trackWidth = track?.clientWidth ?? 280;
  }

  onSlideMove(e: TouchEvent | MouseEvent): void {
    if (!this.isDragging()) return;
    e.preventDefault();
    const clientX =
      e instanceof TouchEvent ? e.touches[0].clientX : e.clientX;
    const delta = clientX - this.startX;
    const maxSlide = this.trackWidth - 56;
    this.slideX.set(Math.max(0, Math.min(delta, maxSlide)));
  }

  onSlideEnd(): void {
    if (!this.isDragging()) return;
    this.isDragging.set(false);
    const maxSlide = this.trackWidth - 56;

    if (this.slideX() > maxSlide * 0.65) {
      this.slideX.set(maxSlide);
      this.slideCompleted.set(true);
      this.timers.push(
        setTimeout(() => this.goToClientLogin(), 300)
      );
    } else {
      this.slideX.set(0);
    }
  }

  goToClientLogin(): void {
    this.router.navigate(['/auth/client/login']);
  }

  goToDriverLogin(): void {
    this.router.navigate(['/auth/driver/login']);
  }
}
