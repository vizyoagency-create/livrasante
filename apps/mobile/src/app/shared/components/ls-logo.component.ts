import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';

type LogoSize = 'sm' | 'md' | 'lg' | 'xl';
type LogoVariant = 'default' | 'white' | 'auto';

@Component({
  selector: 'app-ls-logo',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="ls-logo" [class]="'ls-logo--' + size() + ' ls-logo--' + variant()">
      <!-- SVG Icon -->
      <svg class="ls-logo__icon" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
        <!-- Outer circle -->
        <circle cx="60" cy="60" r="56" [attr.fill]="variant() === 'white' ? 'rgba(255,255,255,0.12)' : variant() === 'auto' ? 'var(--ls-logo-circle-bg)' : '#ECFDF5'" />

        <!-- Main circular shape -->
        <path d="M60 14 C86 14 106 34 106 60 C106 86 86 106 60 106 C34 106 14 86 14 60 C14 34 34 14 60 14Z"
              [attr.fill]="variant() === 'white' ? 'rgba(255,255,255,0.15)' : variant() === 'auto' ? 'var(--ls-logo-inner-bg)' : '#D1FAE5'"
              [attr.stroke]="variant() === 'white' ? '#FFFFFF' : variant() === 'auto' ? 'var(--ls-logo-stroke)' : '#1B7A4A'"
              stroke-width="3"/>

        <!-- Swoosh / leaf curve -->
        <path d="M35 65 C35 45 50 28 70 28 C80 28 88 33 93 42"
              fill="none"
              [attr.stroke]="variant() === 'white' ? '#FFFFFF' : variant() === 'auto' ? 'var(--ls-logo-stroke)' : '#1B7A4A'"
              stroke-width="5"
              stroke-linecap="round"/>

        <path d="M85 55 C85 75 70 92 50 92 C40 92 32 87 27 78"
              fill="none"
              [attr.stroke]="variant() === 'white' ? 'rgba(255,255,255,0.7)' : variant() === 'auto' ? 'var(--ls-logo-accent)' : '#10B981'"
              stroke-width="5"
              stroke-linecap="round"/>

        <!-- Central drop / health symbol -->
        <circle cx="60" cy="56" r="6"
                [attr.fill]="variant() === 'white' ? '#FFFFFF' : variant() === 'auto' ? 'var(--ls-logo-dot)' : '#1B7A4A'"/>

        <!-- Small cross inside -->
        <rect x="58" y="52" width="4" height="8" rx="1"
              [attr.fill]="variant() === 'white' ? 'rgba(255,255,255,0.15)' : variant() === 'auto' ? 'var(--ls-logo-cross-fill)' : '#ECFDF5'"/>
        <rect x="56" y="54" width="8" height="4" rx="1"
              [attr.fill]="variant() === 'white' ? 'rgba(255,255,255,0.15)' : variant() === 'auto' ? 'var(--ls-logo-cross-fill)' : '#ECFDF5'"/>

        <!-- Top droplet -->
        <path d="M60 18 C60 18 54 26 54 30 C54 33.3 56.7 36 60 36 C63.3 36 66 33.3 66 30 C66 26 60 18 60 18Z"
              [attr.fill]="variant() === 'white' ? '#FFFFFF' : variant() === 'auto' ? 'var(--ls-logo-accent)' : '#10B981'"/>
      </svg>

      <!-- Text "LivraSanté" -->
      @if (showText()) {
        <span class="ls-logo__text">
          <span class="ls-logo__text-livra">Livra</span><span class="ls-logo__text-sante">Santé</span>
        </span>
      }
    </div>
  `,
  styles: [`
    .ls-logo {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
    }

    .ls-logo__icon {
      display: block;
    }

    /* ─── Sizes ──────────────────────────────── */
    .ls-logo--sm .ls-logo__icon { width: 40px; height: 40px; }
    .ls-logo--sm .ls-logo__text { font-size: 16px; }

    .ls-logo--md .ls-logo__icon { width: 64px; height: 64px; }
    .ls-logo--md .ls-logo__text { font-size: 22px; }

    .ls-logo--lg .ls-logo__icon { width: 96px; height: 96px; }
    .ls-logo--lg .ls-logo__text { font-size: 30px; }

    .ls-logo--xl .ls-logo__icon { width: 128px; height: 128px; }
    .ls-logo--xl .ls-logo__text { font-size: 38px; }

    /* ─── Text ───────────────────────────────── */
    .ls-logo__text {
      font-family: 'Montserrat', 'Inter', sans-serif;
      font-weight: 800;
      letter-spacing: -0.5px;
      line-height: 1;
    }

    .ls-logo--default .ls-logo__text-livra {
      color: var(--ls-gray-800);
    }

    .ls-logo--default .ls-logo__text-sante {
      color: var(--ls-primary-500);
    }

    .ls-logo--white .ls-logo__text-livra {
      color: #FFFFFF;
    }

    .ls-logo--white .ls-logo__text-sante {
      color: rgba(255, 255, 255, 0.85);
    }

    /* ─── Auto (dark mode aware) ────────────── */
    .ls-logo--auto {
      --ls-logo-circle-bg: #ECFDF5;
      --ls-logo-inner-bg: #D1FAE5;
      --ls-logo-stroke: #1B7A4A;
      --ls-logo-accent: #10B981;
      --ls-logo-cross-fill: #ECFDF5;
      --ls-logo-dot: #1B7A4A;
    }

    @media (prefers-color-scheme: dark) {
      .ls-logo--auto {
        --ls-logo-circle-bg: rgba(52, 211, 153, 0.1);
        --ls-logo-inner-bg: rgba(52, 211, 153, 0.15);
        --ls-logo-stroke: #34d399;
        --ls-logo-accent: rgba(255, 255, 255, 0.7);
        --ls-logo-cross-fill: rgba(52, 211, 153, 0.15);
        --ls-logo-dot: #34d399;
      }
    }

    .ls-logo--auto .ls-logo__text-livra {
      color: var(--ls-gray-800);
    }

    .ls-logo--auto .ls-logo__text-sante {
      color: var(--ls-primary-500);
    }
  `],
})
export class LsLogoComponent {
  readonly size = input<LogoSize>('md');
  readonly variant = input<LogoVariant>('default');
  readonly showText = input(true);
}
