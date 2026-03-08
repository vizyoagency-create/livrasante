import { Component, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IconComponent } from '@livrasante/ui';
import { LsButtonComponent } from './ls-button.component';
import { PharmacyNearby, MatchedProduct } from '../../core/models/pharmacy.models';

/**
 * 5 accent color themes for pharmacy card icon circles.
 * Rotating pastel backgrounds with matching icon colors.
 */
const ICON_THEMES = [
  { bg: 'var(--ls-primary-50)', color: 'var(--ls-primary-500)' },
  { bg: 'var(--ls-secondary-50)', color: 'var(--ls-secondary-500)' },
  { bg: '#f0fdf4', color: '#059669' },
  { bg: 'var(--ls-tertiary-50)', color: 'var(--ls-tertiary-500)' },
  { bg: '#faf5ff', color: '#7c3aed' },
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
      <!-- Main content row: icon + info -->
      <div class="card__row">
        <!-- Icon circle -->
        <div
          class="card__icon"
          [style.background]="iconTheme().bg"
          [style.color]="iconTheme().color"
        >
          <ui-icon name="pharmacy" size="md" />
        </div>

        <!-- Info -->
        <div class="card__info">
          <div class="card__name-row">
            <h3 class="card__name">{{ pharmacy().name }}</h3>
            <div
              class="card__badge"
              [class.card__badge--open]="pharmacy().isOnline"
              [class.card__badge--closed]="!pharmacy().isOnline"
            >
              <span class="card__badge-dot"></span>
              {{ pharmacy().isOnline ? 'Ouvert' : 'Fermé' }}
            </div>
          </div>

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
        </div>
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
        padding: var(--ls-space-4);
        text-align: left;
        font-family: var(--ls-font-family);
        cursor: pointer;
        transition: box-shadow var(--ls-transition-fast),
          transform var(--ls-transition-fast);
        -webkit-tap-highlight-color: transparent;
      }

      .pharmacy-card:active {
        transform: scale(0.98);
        box-shadow: var(--ls-shadow-md);
      }

      /* ─── Main Row ─── */
      .card__row {
        display: flex;
        gap: var(--ls-space-3);
        align-items: flex-start;
      }

      /* ─── Icon Circle ─── */
      .card__icon {
        width: 48px;
        height: 48px;
        border-radius: var(--ls-radius-md);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }

      /* ─── Info ─── */
      .card__info {
        flex: 1;
        min-width: 0;
      }

      .card__name-row {
        display: flex;
        align-items: center;
        gap: var(--ls-space-2);
        margin-bottom: 2px;
      }

      .card__name {
        font-size: var(--ls-text-base);
        font-weight: var(--ls-font-semibold);
        color: var(--ls-gray-800);
        margin: 0;
        line-height: var(--ls-leading-base);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        flex: 1;
        min-width: 0;
      }

      /* ─── Badge ─── */
      .card__badge {
        display: flex;
        align-items: center;
        gap: 4px;
        padding: 2px 8px;
        border-radius: var(--ls-radius-full);
        font-size: 11px;
        font-weight: var(--ls-font-semibold);
        flex-shrink: 0;
      }

      .card__badge--open {
        background: rgba(22, 163, 74, 0.1);
        color: var(--ls-success);
      }

      .card__badge--closed {
        background: var(--ls-gray-100);
        color: var(--ls-gray-500);
      }

      .card__badge-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: currentColor;
      }

      /* ─── Address ─── */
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
          background: rgba(34, 197, 94, 0.15);
        }

        .card__badge--closed {
          background: rgba(156, 163, 175, 0.15);
        }

        .card__product-badge {
          background: rgba(27, 122, 74, 0.12);
          color: var(--ls-primary-400);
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

  readonly iconTheme = computed(
    () => ICON_THEMES[this.index() % ICON_THEMES.length]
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
