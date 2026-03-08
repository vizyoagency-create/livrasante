import { Component, inject, OnInit, signal, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { IllustrationComponent } from '@livrasante/ui';
import { LsLogoComponent, LsPageComponent } from '../../shared/components';
import { AuthService } from '../../core/services/auth.service';
import { StorageService } from '../../core/services/storage.service';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-splash',
  standalone: true,
  imports: [CommonModule, IllustrationComponent, LsLogoComponent, LsPageComponent],
  template: `
    <app-ls-page [scrollY]="false">
      <div class="splash" [class.phase-logo]="phase() >= 1"
           [class.phase-tagline]="phase() >= 2"
           [class.phase-illustration]="phase() >= 3"
           [class.phase-out]="phase() >= 4">

        <!-- Animated floating bokeh bubbles -->
        <div class="splash__bubbles">
          <div class="bubble bubble--1"></div>
          <div class="bubble bubble--2"></div>
          <div class="bubble bubble--3"></div>
          <div class="bubble bubble--4"></div>
          <div class="bubble bubble--5"></div>
          <div class="bubble bubble--6"></div>
          <div class="bubble bubble--7"></div>
        </div>

        <!-- Logo (SVG vectoriel — toujours net) -->
        <div class="splash__logo">
          <app-ls-logo size="xl" variant="auto" />
        </div>

        <!-- Tagline -->
        <div class="splash__tagline">
          <p class="tagline__main">Votre santé</p>
          <p class="tagline__accent">livrée chez vous</p>
        </div>

        <!-- Illustration -->
        <div class="splash__illustration">
          <ui-illustration name="splash" size="xl" />
        </div>
      </div>
    </app-ls-page>
  `,
  styles: [`
    app-ls-page {
      --background: transparent;
    }

    :host ::ng-deep ion-content {
      --background: transparent;
    }

    .splash {
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-start;
      height: 100%;
      padding: var(--ls-space-10) var(--ls-space-6) var(--ls-space-6);
      background: linear-gradient(
        160deg,
        var(--ls-primary-50) 0%,
        #d1fae5 25%,
        var(--ls-primary-100) 50%,
        #ecfdf5 75%,
        #ffffff 100%
      );
      overflow: hidden;
      transition: opacity 300ms ease-out;
    }

    /* ─── Vignette overlay for depth ─────────────────── */
    .splash::before {
      content: '';
      position: absolute;
      inset: 0;
      background: radial-gradient(
        ellipse at 50% 30%,
        rgba(27, 122, 74, 0.08) 0%,
        transparent 70%
      );
      pointer-events: none;
      z-index: 0;
    }

    /* ─── Floating bokeh bubbles ────────────────────── */
    .splash__bubbles {
      position: absolute;
      inset: 0;
      overflow: hidden;
      pointer-events: none;
    }

    .bubble {
      position: absolute;
      border-radius: 50%;
      background: radial-gradient(circle at 30% 30%,
        rgba(27, 122, 74, 0.12),
        rgba(16, 185, 129, 0.04) 70%,
        transparent 100%
      );
      filter: blur(1px);
      animation: float-bubble linear infinite;
    }

    .bubble--1 {
      width: 180px;
      height: 180px;
      top: -5%;
      left: -10%;
      background: radial-gradient(circle at 40% 40%,
        rgba(27, 122, 74, 0.1),
        rgba(16, 185, 129, 0.03) 70%,
        transparent 100%
      );
      animation-duration: 8s;
      animation-delay: 0s;
    }

    .bubble--2 {
      width: 140px;
      height: 140px;
      top: 15%;
      right: -8%;
      background: radial-gradient(circle at 50% 30%,
        rgba(16, 185, 129, 0.1),
        rgba(27, 122, 74, 0.03) 70%,
        transparent 100%
      );
      animation-duration: 10s;
      animation-delay: -2s;
    }

    .bubble--3 {
      width: 200px;
      height: 200px;
      bottom: 20%;
      right: -15%;
      background: radial-gradient(circle at 30% 50%,
        rgba(27, 122, 74, 0.1),
        rgba(16, 185, 129, 0.03) 70%,
        transparent 100%
      );
      animation-duration: 12s;
      animation-delay: -4s;
    }

    .bubble--4 {
      width: 100px;
      height: 100px;
      top: 40%;
      left: 5%;
      background: radial-gradient(circle at 50% 50%,
        rgba(27, 122, 74, 0.08),
        transparent 70%
      );
      animation-duration: 7s;
      animation-delay: -1s;
    }

    .bubble--5 {
      width: 160px;
      height: 160px;
      bottom: 5%;
      left: -12%;
      background: radial-gradient(circle at 60% 40%,
        rgba(16, 185, 129, 0.1),
        rgba(27, 122, 74, 0.03) 70%,
        transparent 100%
      );
      animation-duration: 9s;
      animation-delay: -3s;
    }

    .bubble--6 {
      width: 80px;
      height: 80px;
      top: 60%;
      right: 20%;
      background: radial-gradient(circle at 40% 40%,
        rgba(16, 185, 129, 0.08),
        transparent 70%
      );
      animation-duration: 6s;
      animation-delay: -5s;
    }

    .bubble--7 {
      width: 120px;
      height: 120px;
      top: 8%;
      left: 40%;
      background: radial-gradient(circle at 50% 50%,
        rgba(27, 122, 74, 0.07),
        transparent 70%
      );
      animation-duration: 11s;
      animation-delay: -7s;
    }

    @keyframes float-bubble {
      0% {
        transform: translate(0, 0) scale(1);
        opacity: 0.6;
      }
      25% {
        transform: translate(15px, -20px) scale(1.08);
        opacity: 0.9;
      }
      50% {
        transform: translate(-10px, -10px) scale(0.95);
        opacity: 0.7;
      }
      75% {
        transform: translate(10px, 15px) scale(1.05);
        opacity: 1;
      }
      100% {
        transform: translate(0, 0) scale(1);
        opacity: 0.6;
      }
    }

    /* ─── Logo ──────────────────────────────────────── */
    .splash__logo {
      margin-top: 12vh;
      opacity: 0;
      transform: scale(0.7);
      transition: opacity 500ms ease-out, transform 500ms cubic-bezier(0.34, 1.56, 0.64, 1);
      z-index: 1;
      filter: drop-shadow(0 4px 12px rgba(27, 122, 74, 0.15));
    }

    .phase-logo .splash__logo {
      opacity: 1;
      transform: scale(1);
    }

    /* ─── Tagline ───────────────────────────────────── */
    .splash__tagline {
      margin: var(--ls-space-8) 0 0;
      text-align: center;
      opacity: 0;
      transform: translateY(16px);
      transition: opacity 600ms ease-out, transform 600ms ease-out;
      z-index: 1;
    }

    .phase-tagline .splash__tagline {
      opacity: 1;
      transform: translateY(0);
    }

    .tagline__main {
      font-family: 'Montserrat', 'Inter', sans-serif;
      font-size: 28px;
      font-weight: 700;
      color: var(--ls-gray-800);
      margin: 0;
      line-height: 1.2;
    }

    .tagline__accent {
      font-family: 'Montserrat', 'Inter', sans-serif;
      font-size: 28px;
      font-weight: 800;
      color: var(--ls-primary-500);
      margin: 2px 0 0;
      line-height: 1.2;
    }

    /* ─── Illustration ──────────────────────────────── */
    .splash__illustration {
      flex: 1;
      display: flex;
      align-items: flex-end;
      justify-content: center;
      padding-bottom: var(--ls-space-8);
      opacity: 0;
      transform: translateY(40px);
      transition: opacity 600ms ease-out, transform 600ms ease-out;
      z-index: 1;
    }

    .phase-illustration .splash__illustration {
      opacity: 1;
      transform: translateY(0);
    }

    /* ─── Fade out ──────────────────────────────────── */
    .phase-out {
      opacity: 0;
    }

    /* ─── Dark Mode ────────────────────────────────── */
    @media (prefers-color-scheme: dark) {
      .splash {
        background: linear-gradient(
          160deg,
          #0a2616 0%,
          #0f3d22 25%,
          #14532d 50%,
          #0a2616 75%,
          #121212 100%
        );
      }

      .splash::before {
        background: radial-gradient(
          ellipse at 50% 30%,
          rgba(52, 211, 153, 0.1) 0%,
          transparent 70%
        );
      }

      .splash__logo {
        filter: drop-shadow(0 4px 12px rgba(52, 211, 153, 0.2));
      }

      .bubble {
        background: radial-gradient(circle at 30% 30%,
          rgba(52, 211, 153, 0.15),
          rgba(16, 185, 129, 0.05) 70%,
          transparent 100%
        );
      }

      .bubble--1 {
        background: radial-gradient(circle at 40% 40%,
          rgba(52, 211, 153, 0.12),
          rgba(16, 185, 129, 0.04) 70%,
          transparent 100%
        );
      }

      .bubble--2 {
        background: radial-gradient(circle at 50% 30%,
          rgba(52, 211, 153, 0.13),
          rgba(16, 185, 129, 0.04) 70%,
          transparent 100%
        );
      }

      .bubble--3 {
        background: radial-gradient(circle at 30% 50%,
          rgba(52, 211, 153, 0.14),
          rgba(16, 185, 129, 0.04) 70%,
          transparent 100%
        );
      }

      .bubble--4 {
        background: radial-gradient(circle at 50% 50%,
          rgba(52, 211, 153, 0.1),
          transparent 70%
        );
      }

      .bubble--5 {
        background: radial-gradient(circle at 60% 40%,
          rgba(52, 211, 153, 0.12),
          rgba(16, 185, 129, 0.04) 70%,
          transparent 100%
        );
      }

      .bubble--6 {
        background: radial-gradient(circle at 40% 40%,
          rgba(52, 211, 153, 0.1),
          transparent 70%
        );
      }

      .bubble--7 {
        background: radial-gradient(circle at 50% 50%,
          rgba(52, 211, 153, 0.09),
          transparent 70%
        );
      }
    }
  `],
})
export class SplashPage implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly storage = inject(StorageService);
  readonly phase = signal(0);
  private timers: ReturnType<typeof setTimeout>[] = [];

  ngOnInit(): void {
    this.timers.push(setTimeout(() => this.phase.set(1), 200));
    this.timers.push(setTimeout(() => this.phase.set(2), 600));
    this.timers.push(setTimeout(() => this.phase.set(3), 1000));
    this.timers.push(setTimeout(() => this.phase.set(4), 2300));
    this.timers.push(setTimeout(() => this.navigateAfterSplash(), 2600));
  }

  ngOnDestroy(): void {
    this.timers.forEach((t) => clearTimeout(t));
  }

  private async navigateAfterSplash(): Promise<void> {
    // Check if user has a stored token and restore session
    const token = await this.storage.getAccessToken();
    if (token) {
      try {
        const user = await firstValueFrom(this.authService.initAuth());
        if (user) {
          // User is authenticated — redirect to their dashboard
          this.authService.redirectByRole();
          return;
        }
      } catch {
        // Token invalid — continue to welcome
      }
    }
    // Not authenticated — go to welcome page
    this.router.navigate(['/welcome'], { replaceUrl: true });
  }
}
