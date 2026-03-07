import { Component, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IconComponent } from '@livrasante/ui';
import { LsButtonComponent } from './ls-button.component';
import { PharmacyNearby } from '../../core/models/pharmacy.models';

/**
 * 5 gradient themes for pharmacy card headers.
 * Each pharmacy gets a consistent theme based on index % 5.
 */
const PHARMACY_GRADIENTS = [
  'linear-gradient(135deg, #d1fae5 0%, #a7f3d0 50%, #6ee7b7 100%)',
  'linear-gradient(135deg, #dbeafe 0%, #bfdbfe 50%, #93c5fd 100%)',
  'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 50%, #a7f3d0 100%)',
  'linear-gradient(135deg, #fef3c7 0%, #fde68a 50%, #fcd34d 100%)',
  'linear-gradient(135deg, #ede9fe 0%, #ddd6fe 50%, #c4b5fd 100%)',
];

const PHARMACY_ICON_COLORS = [
  '#1b7a4a',
  '#2563eb',
  '#059669',
  '#d97706',
  '#7c3aed',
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
      <!-- Image header with gradient placeholder -->
      <div
        class="card__image"
        [style.background]="gradient()"
      >
        <!-- Pharmacy icon overlay -->
        <div class="card__image-icon" [style.color]="iconColor()">
          <ui-icon name="pharmacy" size="lg" />
        </div>

        <!-- Status badge -->
        <div
          class="card__badge"
          [class.card__badge--open]="pharmacy().isOnline"
          [class.card__badge--closed]="!pharmacy().isOnline"
        >
          <span class="card__badge-dot"></span>
          {{ pharmacy().isOnline ? 'Ouvert' : 'Fermé' }}
        </div>
      </div>

      <!-- Card body -->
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
            <span class="card__hours">
              <ui-icon name="clock" size="sm" />
              {{ todayHours() }}
            </span>
          }
        </div>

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
        overflow: hidden;
        border: none;
        padding: 0;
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

      /* ─── Image Header ─── */
      .card__image {
        position: relative;
        width: 100%;
        height: 140px;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
      }

      .card__image-icon {
        opacity: 0.25;
        transform: scale(1.8);
      }

      /* ─── Status Badge ─── */
      .card__badge {
        position: absolute;
        top: var(--ls-space-3);
        right: var(--ls-space-3);
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 4px 10px;
        border-radius: var(--ls-radius-full);
        font-size: var(--ls-text-xs);
        font-weight: var(--ls-font-semibold);
        font-family: var(--ls-font-family);
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
      }

      .card__badge--open {
        background: rgba(22, 163, 74, 0.15);
        color: var(--ls-success);
        border: 1px solid rgba(22, 163, 74, 0.25);
      }

      .card__badge--closed {
        background: rgba(107, 114, 128, 0.15);
        color: var(--ls-gray-500);
        border: 1px solid rgba(107, 114, 128, 0.25);
      }

      .card__badge-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: currentColor;
      }

      /* ─── Card Body ─── */
      .card__body {
        padding: var(--ls-space-4);
      }

      .card__name {
        font-size: var(--ls-text-lg);
        font-weight: var(--ls-font-semibold);
        color: var(--ls-gray-800);
        margin: 0 0 var(--ls-space-1);
        line-height: var(--ls-leading-lg);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .card__address {
        font-size: var(--ls-text-sm);
        color: var(--ls-gray-500);
        margin: 0 0 var(--ls-space-3);
        line-height: var(--ls-leading-sm);
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }

      /* ─── Meta Row ─── */
      .card__meta {
        display: flex;
        align-items: center;
        gap: var(--ls-space-4);
        margin-bottom: var(--ls-space-3);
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

      .card__hours {
        color: var(--ls-gray-500);
        font-weight: var(--ls-font-normal);
      }

      /* ─── CTA ─── */
      .card__cta {
        margin-top: var(--ls-space-1);
      }

      /* ─── Dark Mode ─── */
      @media (prefers-color-scheme: dark) {
        .card__image {
          filter: brightness(0.7) saturate(1.2);
        }

        .card__badge--open {
          background: rgba(34, 197, 94, 0.2);
          border-color: rgba(34, 197, 94, 0.3);
        }

        .card__badge--closed {
          background: rgba(156, 163, 175, 0.2);
          border-color: rgba(156, 163, 175, 0.3);
        }
      }
    `,
  ],
})
export class PharmacyCardComponent {
  pharmacy = input.required<PharmacyNearby>();
  index = input(0);

  cardClicked = output<void>();
  orderClicked = output<void>();

  readonly gradient = computed(
    () => PHARMACY_GRADIENTS[this.index() % PHARMACY_GRADIENTS.length]
  );

  readonly iconColor = computed(
    () => PHARMACY_ICON_COLORS[this.index() % PHARMACY_ICON_COLORS.length]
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
