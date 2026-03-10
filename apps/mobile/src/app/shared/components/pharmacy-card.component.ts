import { Component, input, output, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IconComponent } from '@livrasante/ui';
import { LsButtonComponent } from './ls-button.component';
import { PharmacyNearby, MatchedProduct } from '../../core/models/pharmacy.models';

/**
 * 5 pastel gradient themes for fallback cover backgrounds.
 * Rotated by card index for visual variety in lists.
 */
const FALLBACK_GRADIENTS = [
  'linear-gradient(135deg, #ecfdf5, #d1fae5)',
  'linear-gradient(135deg, #eff6ff, #dbeafe)',
  'linear-gradient(135deg, #f0fdf4, #bbf7d0)',
  'linear-gradient(135deg, #fffbeb, #fef3c7)',
  'linear-gradient(135deg, #faf5ff, #ede9fe)',
];

const FALLBACK_ICON_COLORS = [
  'rgba(22, 163, 74, 0.35)',
  'rgba(37, 99, 235, 0.35)',
  'rgba(5, 150, 105, 0.35)',
  'rgba(245, 158, 11, 0.35)',
  'rgba(124, 58, 237, 0.35)',
];

@Component({
  selector: 'app-pharmacy-card',
  standalone: true,
  imports: [CommonModule, IconComponent, LsButtonComponent],
  template: `
    <button
      class="pharmacy-card"
      (click)="cardClicked.emit()"
      type="button"
    >
      <!-- ═══ Cover Image Section ═══ -->
      <div class="card__cover">
        @if (pharmacy().coverImageUrl && !imageError()) {
          <img
            [src]="pharmacy().coverImageUrl"
            [alt]="pharmacy().name"
            class="card__cover-img"
            loading="lazy"
            (error)="imageError.set(true)"
          />
        } @else {
          <!-- SVG Fallback -->
          <div
            class="card__cover-fallback"
            [style.background]="fallbackGradient()"
          >
            <svg class="card__cover-svg" viewBox="0 0 200 120" fill="none" xmlns="http://www.w3.org/2000/svg">
              <!-- Building -->
              <rect x="55" y="32" width="90" height="68" rx="4" [attr.fill]="fallbackIconColor()" />
              <rect x="65" y="22" width="70" height="78" rx="3" [attr.fill]="fallbackIconColor()" />
              <!-- Windows -->
              <rect x="78" y="46" width="14" height="16" rx="2" fill="white" opacity="0.5" />
              <rect x="108" y="46" width="14" height="16" rx="2" fill="white" opacity="0.5" />
              <rect x="78" y="70" width="14" height="16" rx="2" fill="white" opacity="0.5" />
              <rect x="108" y="70" width="14" height="16" rx="2" fill="white" opacity="0.5" />
              <!-- Pharmacy cross -->
              <rect x="91" y="28" width="18" height="5" rx="1.5" fill="white" opacity="0.7" />
              <rect x="96.5" y="22.5" width="7" height="16" rx="1.5" fill="white" opacity="0.7" />
              <!-- Door -->
              <rect x="92" y="80" width="16" height="20" rx="2" fill="white" opacity="0.4" />
            </svg>
          </div>
        }

        <!-- Status badge overlaid on image -->
        <div
          class="card__badge"
          [class.card__badge--open]="pharmacy().isOnline"
          [class.card__badge--closed]="!pharmacy().isOnline"
        >
          <span class="card__badge-dot"></span>
          {{ pharmacy().isOnline ? 'Ouvert' : 'Fermé' }}
        </div>
      </div>

      <!-- ═══ Body Section ═══ -->
      <div class="card__body">
        <h3 class="card__name">{{ pharmacy().name }}</h3>
        <p class="card__address">
          {{ pharmacy().address }}, {{ pharmacy().postalCode }} {{ pharmacy().city }}
        </p>

        <!-- Meta row -->
        <div class="card__meta">
          <span class="card__distance">
            <ui-icon name="map-pin" size="sm" />
            {{ formattedDistance() }}
          </span>
          @if (todayHours()) {
            <span class="card__separator">·</span>
            <span class="card__hours">
              <ui-icon name="clock" size="sm" />
              {{ todayHours() }}
            </span>
          }
        </div>

        <!-- Matched Product Badge -->
        @if (matchedProduct()) {
          <div class="card__product-badge">
            <ui-icon name="pill" size="sm" />
            <span class="product-badge__name">{{ matchedProduct()!.name }}</span>
            <span class="product-badge__price">{{ matchedProduct()!.price.toFixed(2) }} €</span>
          </div>
        }

        <!-- CTA Button -->
        <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
        <div class="card__cta" (click)="$event.stopPropagation()">
          <app-ls-button
            variant="primary"
            size="md"
            expand="block"
            (clicked)="orderClicked.emit()"
          >
            Commander
          </app-ls-button>
        </div>
      </div>
    </button>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .pharmacy-card {
        width: 100%;
        display: block;
        background: var(--ls-surface-elevated);
        border-radius: var(--ls-radius-lg);
        box-shadow: var(--ls-shadow-card);
        border: 1px solid var(--ls-gray-200);
        overflow: hidden;
        text-align: left;
        font-family: var(--ls-font-family);
        cursor: pointer;
        transition: box-shadow var(--ls-transition-fast),
          transform var(--ls-transition-fast);
        -webkit-tap-highlight-color: transparent;
        padding: 0;
      }

      .pharmacy-card:active {
        transform: scale(0.98);
        box-shadow: var(--ls-shadow-md);
      }

      /* ─── Cover Image ─── */
      .card__cover {
        position: relative;
        width: 100%;
        height: 150px;
        overflow: hidden;
      }

      .card__cover-img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }

      .card__cover-fallback {
        width: 100%;
        height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .card__cover-svg {
        width: 90px;
        height: 54px;
      }

      /* ─── Status Badge (overlaid) ─── */
      .card__badge {
        position: absolute;
        top: var(--ls-space-3);
        right: var(--ls-space-3);
        display: flex;
        align-items: center;
        gap: 4px;
        padding: 4px 10px;
        border-radius: var(--ls-radius-full);
        font-size: 11px;
        font-weight: var(--ls-font-semibold);
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
      }

      .card__badge--open {
        background: rgba(22, 163, 74, 0.85);
        color: #ffffff;
      }

      .card__badge--closed {
        background: rgba(107, 114, 128, 0.85);
        color: #ffffff;
      }

      .card__badge-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: currentColor;
      }

      /* ─── Body ─── */
      .card__body {
        padding: var(--ls-space-4);
      }

      .card__name {
        font-size: var(--ls-text-base);
        font-weight: var(--ls-font-bold);
        color: var(--ls-gray-800);
        margin: 0 0 var(--ls-space-1);
        line-height: var(--ls-leading-base);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .card__address {
        font-size: var(--ls-text-sm);
        color: var(--ls-gray-500);
        margin: 0 0 var(--ls-space-2);
        line-height: var(--ls-leading-sm);
        display: -webkit-box;
        -webkit-line-clamp: 1;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }

      /* ─── Meta Row ─── */
      .card__meta {
        display: flex;
        align-items: center;
        gap: var(--ls-space-2);
      }

      .card__distance,
      .card__hours {
        display: flex;
        align-items: center;
        gap: var(--ls-space-1);
        font-size: var(--ls-text-sm);
        line-height: 1;
      }

      .card__distance {
        color: var(--ls-primary-500);
        font-weight: var(--ls-font-semibold);
      }

      .card__separator {
        color: var(--ls-gray-300);
        font-size: var(--ls-text-sm);
      }

      .card__hours {
        color: var(--ls-gray-500);
        font-weight: var(--ls-font-normal);
      }

      /* ─── Matched Product Badge ─── */
      .card__product-badge {
        display: flex;
        align-items: center;
        gap: var(--ls-space-2);
        margin-top: var(--ls-space-3);
        padding: var(--ls-space-2) var(--ls-space-3);
        background: rgba(27, 122, 74, 0.08);
        border-radius: var(--ls-radius-md);
        color: var(--ls-primary-600);
      }

      .product-badge__name {
        flex: 1;
        font-size: var(--ls-text-sm);
        font-weight: var(--ls-font-medium);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .product-badge__price {
        font-size: var(--ls-text-sm);
        font-weight: var(--ls-font-bold);
        flex-shrink: 0;
      }

      /* ─── CTA ─── */
      .card__cta {
        margin-top: var(--ls-space-3);
      }

      /* ─── Dark Mode ─── */
      @media (prefers-color-scheme: dark) {
        .pharmacy-card {
          border-color: rgba(255, 255, 255, 0.08);
        }

        .card__badge--open {
          background: rgba(22, 163, 74, 0.9);
        }

        .card__badge--closed {
          background: rgba(107, 114, 128, 0.9);
        }

        .card__product-badge {
          background: rgba(27, 122, 74, 0.12);
          color: var(--ls-primary-400);
        }

        .card__cover-fallback {
          filter: brightness(0.85);
        }
      }
    `,
  ],
})
export class PharmacyCardComponent {
  pharmacy = input.required<PharmacyNearby>();
  index = input(0);
  matchedProduct = input<MatchedProduct | null>(null);

  cardClicked = output<void>();
  orderClicked = output<void>();

  readonly imageError = signal(false);

  readonly fallbackGradient = computed(
    () => FALLBACK_GRADIENTS[this.index() % FALLBACK_GRADIENTS.length],
  );

  readonly fallbackIconColor = computed(
    () => FALLBACK_ICON_COLORS[this.index() % FALLBACK_ICON_COLORS.length],
  );

  readonly formattedDistance = computed(() => {
    const meters = this.pharmacy().distance;
    if (meters < 1000) {
      return `${Math.round(meters)} m`;
    }
    return `${(meters / 1000).toFixed(1)} km`;
  });

  readonly todayHours = computed(() => {
    const hours = this.pharmacy().openingHours;
    if (!hours) return null;

    const days = [
      'sunday',
      'monday',
      'tuesday',
      'wednesday',
      'thursday',
      'friday',
      'saturday',
    ];
    const today = days[new Date().getDay()];
    const todaySlot = hours[today];

    if (!todaySlot) return 'Fermé aujourd\'hui';
    return `${todaySlot.open} – ${todaySlot.close}`;
  });
}
