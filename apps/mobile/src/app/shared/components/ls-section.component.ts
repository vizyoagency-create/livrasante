import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { chevronForwardOutline } from 'ionicons/icons';

@Component({
  selector: 'app-ls-section',
  standalone: true,
  imports: [CommonModule, IonIcon],
  template: `
    <div class="ls-section">
      <div class="ls-section__header">
        <div class="ls-section__title-row">
          @if (icon()) {
            <ion-icon [name]="icon()!" class="ls-section__icon"></ion-icon>
          }
          <h3 class="ls-section__title">{{ title() }}</h3>
        </div>
        @if (actionText()) {
          <button
            class="ls-section__action-text"
            (click)="actionClicked.emit()"
            type="button"
          >
            {{ actionText() }}
            <ion-icon name="chevron-forward-outline"></ion-icon>
          </button>
        } @else if (actionIcon()) {
          <button
            class="ls-section__action"
            (click)="actionClicked.emit()"
            type="button"
          >
            <ion-icon [name]="actionIcon()!"></ion-icon>
          </button>
        }
      </div>
      <div class="ls-section__content">
        <ng-content />
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        margin-bottom: var(--ls-space-4);
      }

      .ls-section {
        background: var(--ls-surface-elevated);
        border-radius: var(--ls-radius-lg);
        box-shadow: var(--ls-shadow-card);
        padding: var(--ls-space-5);
        overflow: hidden;
      }

      .ls-section__header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: var(--ls-space-4);
      }

      .ls-section__title-row {
        display: flex;
        align-items: center;
        gap: var(--ls-space-2);
      }

      .ls-section__icon {
        font-size: 20px;
        color: var(--ls-primary-500);
        flex-shrink: 0;
      }

      .ls-section__title {
        font-size: var(--ls-text-lg);
        font-weight: var(--ls-font-semibold);
        color: var(--ls-gray-800);
        margin: 0;
        line-height: var(--ls-leading-lg);
      }

      .ls-section__action {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 36px;
        height: 36px;
        background: var(--ls-gray-100);
        border: none;
        border-radius: var(--ls-radius-sm);
        cursor: pointer;
        color: var(--ls-gray-500);
        font-size: 18px;
        transition: all var(--ls-transition-fast);
        -webkit-tap-highlight-color: transparent;
      }

      .ls-section__action:active {
        background: var(--ls-gray-200);
        transform: scale(0.95);
      }

      .ls-section__action-text {
        display: flex;
        align-items: center;
        gap: 2px;
        background: none;
        border: none;
        cursor: pointer;
        padding: var(--ls-space-1) 0;
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-sm);
        font-weight: var(--ls-font-semibold);
        color: var(--ls-primary-500);
        transition: opacity var(--ls-transition-fast);
        -webkit-tap-highlight-color: transparent;
      }

      .ls-section__action-text ion-icon {
        font-size: 16px;
      }

      .ls-section__action-text:active {
        opacity: 0.7;
      }

      .ls-section__content {
        /* Content is projected via ng-content */
      }
    `,
  ],
})
export class LsSectionComponent {
  title = input('');
  icon = input<string | null>(null);
  actionIcon = input<string | null>(null);
  actionText = input<string | null>(null);

  actionClicked = output<void>();

  constructor() {
    addIcons({ chevronForwardOutline });
  }
}
