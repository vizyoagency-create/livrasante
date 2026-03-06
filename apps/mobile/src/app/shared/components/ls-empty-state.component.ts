import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IllustrationComponent } from '@livrasante/ui';

@Component({
  selector: 'app-ls-empty-state',
  standalone: true,
  imports: [CommonModule, IllustrationComponent],
  template: `
    <div class="ls-empty-state ls-animate-fadeIn">
      <ui-illustration
        [name]="illustration()"
        [size]="illustrationSize()"
      ></ui-illustration>
      <h3 class="ls-empty-state__title">{{ title() }}</h3>
      @if (message()) {
        <p class="ls-empty-state__message">{{ message() }}</p>
      }
      @if (actionLabel()) {
        <button class="ls-empty-state__action" (click)="action.emit()">
          {{ actionLabel() }}
        </button>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .ls-empty-state {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        padding: var(--ls-space-8) var(--ls-space-4);
        gap: var(--ls-space-3);
      }

      .ls-empty-state__title {
        font-size: var(--ls-text-lg);
        font-weight: var(--ls-font-semibold);
        color: var(--ls-gray-700);
        margin: var(--ls-space-2) 0 0;
        line-height: var(--ls-leading-lg);
      }

      .ls-empty-state__message {
        font-size: var(--ls-text-base);
        color: var(--ls-gray-500);
        margin: 0;
        line-height: var(--ls-leading-base);
        max-width: 280px;
      }

      .ls-empty-state__action {
        margin-top: var(--ls-space-2);
        padding: var(--ls-space-2) var(--ls-space-5);
        background: var(--ls-gradient-cta);
        color: #ffffff;
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-sm);
        font-weight: var(--ls-font-semibold);
        border: none;
        border-radius: var(--ls-radius-full);
        cursor: pointer;
        transition: all var(--ls-transition-fast);
        -webkit-tap-highlight-color: transparent;
      }

      .ls-empty-state__action:active {
        transform: scale(0.97);
      }
    `,
  ],
})
export class LsEmptyStateComponent {
  illustration = input('empty-orders');
  illustrationSize = input<'sm' | 'md' | 'lg'>('md');
  title = input('');
  message = input('');
  actionLabel = input('');

  action = output<void>();
}
