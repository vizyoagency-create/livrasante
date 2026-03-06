import { Component, input, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  hourglassOutline,
  checkmarkOutline,
  bagCheckOutline,
  bicycleOutline,
  carOutline,
  navigateOutline,
  checkmarkCircleOutline,
  closeCircleOutline,
} from 'ionicons/icons';

interface StatusConfig {
  label: string;
  bgColor: string;
  textColor: string;
  icon: string;
}

const STATUS_MAP: Record<string, StatusConfig> = {
  CREATED: {
    label: 'Créée',
    bgColor: 'var(--ls-gray-100)',
    textColor: 'var(--ls-gray-600)',
    icon: 'hourglass-outline',
  },
  PENDING_PHARMACY: {
    label: 'En attente',
    bgColor: 'var(--ls-tertiary-50)',
    textColor: 'var(--ls-tertiary-600)',
    icon: 'hourglass-outline',
  },
  ACCEPTED: {
    label: 'Acceptée',
    bgColor: 'var(--ls-secondary-50)',
    textColor: 'var(--ls-secondary-600)',
    icon: 'checkmark-outline',
  },
  READY: {
    label: 'Prête',
    bgColor: 'var(--ls-primary-50)',
    textColor: 'var(--ls-primary-600)',
    icon: 'bag-check-outline',
  },
  DRIVER_ASSIGNED: {
    label: 'Livreur assigné',
    bgColor: 'var(--ls-secondary-50)',
    textColor: 'var(--ls-secondary-600)',
    icon: 'bicycle-outline',
  },
  PICKED_UP: {
    label: 'Récupérée',
    bgColor: 'var(--ls-secondary-50)',
    textColor: 'var(--ls-secondary-700)',
    icon: 'car-outline',
  },
  IN_DELIVERY: {
    label: 'En livraison',
    bgColor: '#eff6ff',
    textColor: 'var(--ls-info)',
    icon: 'navigate-outline',
  },
  DELIVERED: {
    label: 'Livrée',
    bgColor: 'var(--ls-primary-100)',
    textColor: 'var(--ls-success)',
    icon: 'checkmark-circle-outline',
  },
  CANCELLED: {
    label: 'Annulée',
    bgColor: '#fef2f2',
    textColor: 'var(--ls-danger)',
    icon: 'close-circle-outline',
  },
  REFUSED: {
    label: 'Refusée',
    bgColor: '#fef2f2',
    textColor: 'var(--ls-danger)',
    icon: 'close-circle-outline',
  },
};

@Component({
  selector: 'app-ls-status-badge',
  standalone: true,
  imports: [CommonModule, IonIcon],
  template: `
    @if (config()) {
      <span
        class="ls-status-badge"
        [class.ls-status-badge--sm]="size() === 'sm'"
        [style.background]="config()!.bgColor"
        [style.color]="config()!.textColor"
      >
        <ion-icon [name]="config()!.icon" class="ls-status-badge__icon"></ion-icon>
        <span>{{ config()!.label }}</span>
      </span>
    }
  `,
  styles: [
    `
      :host {
        display: inline-flex;
      }

      .ls-status-badge {
        display: inline-flex;
        align-items: center;
        gap: var(--ls-space-1);
        padding: 4px 10px;
        border-radius: var(--ls-radius-full);
        font-size: var(--ls-text-xs);
        font-weight: var(--ls-font-semibold);
        line-height: var(--ls-leading-xs);
        white-space: nowrap;
      }

      .ls-status-badge--sm {
        padding: 2px 8px;
        font-size: 11px;
      }

      .ls-status-badge__icon {
        font-size: 14px;
        flex-shrink: 0;
      }

      .ls-status-badge--sm .ls-status-badge__icon {
        font-size: 12px;
      }
    `,
  ],
})
export class LsStatusBadgeComponent {
  status = input.required<string>();
  size = input<'sm' | 'md'>('md');

  config = computed<StatusConfig | null>(() => {
    return STATUS_MAP[this.status()] || null;
  });

  constructor() {
    addIcons({
      hourglassOutline,
      checkmarkOutline,
      bagCheckOutline,
      bicycleOutline,
      carOutline,
      navigateOutline,
      checkmarkCircleOutline,
      closeCircleOutline,
    });
  }
}
