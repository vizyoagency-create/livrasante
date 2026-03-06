import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonIcon, IonSpinner } from '@ionic/angular/standalone';

@Component({
  selector: 'app-ls-button',
  standalone: true,
  imports: [CommonModule, IonIcon, IonSpinner],
  template: `
    <button
      [type]="type()"
      [class]="buttonClasses()"
      [disabled]="disabled() || loading()"
      (click)="handleClick($event)"
    >
      @if (loading()) {
        <ion-spinner name="crescent" class="ls-btn__spinner"></ion-spinner>
      } @else {
        @if (icon() && iconPosition() === 'start') {
          <ion-icon [name]="icon()!" class="ls-btn__icon"></ion-icon>
        }
        <span class="ls-btn__label"><ng-content /></span>
        @if (icon() && iconPosition() === 'end') {
          <ion-icon [name]="icon()!" class="ls-btn__icon"></ion-icon>
        }
      }
    </button>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      :host([expand='inline']) {
        display: inline-block;
      }

      .ls-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: var(--ls-space-2);
        width: 100%;
        font-family: var(--ls-font-family);
        font-weight: var(--ls-font-semibold);
        border: none;
        cursor: pointer;
        transition: all var(--ls-transition-fast);
        -webkit-tap-highlight-color: transparent;
        outline: none;
        position: relative;
        overflow: hidden;
      }

      /* ─── Sizes ─── */
      .ls-btn--sm {
        height: 36px;
        padding: 0 var(--ls-space-3);
        font-size: var(--ls-text-sm);
        border-radius: var(--ls-radius-sm);
      }

      .ls-btn--md {
        height: 44px;
        padding: 0 var(--ls-space-5);
        font-size: var(--ls-text-base);
        border-radius: var(--ls-radius-md);
      }

      .ls-btn--lg {
        height: 54px;
        padding: 0 var(--ls-space-6);
        font-size: var(--ls-text-base);
        border-radius: var(--ls-radius-xl);
      }

      /* ─── Primary (gradient) ─── */
      .ls-btn--primary {
        background: var(--ls-gradient-cta);
        color: #ffffff;
        box-shadow: 0 4px 12px rgba(27, 122, 74, 0.25);
      }

      .ls-btn--primary:active:not(:disabled) {
        background: var(--ls-gradient-cta-hover);
        transform: scale(0.98);
        box-shadow: 0 2px 8px rgba(27, 122, 74, 0.2);
      }

      /* ─── Secondary ─── */
      .ls-btn--secondary {
        background: var(--ls-gray-100);
        color: var(--ls-gray-800);
      }

      .ls-btn--secondary:active:not(:disabled) {
        background: var(--ls-gray-200);
        transform: scale(0.98);
      }

      /* ─── Outline ─── */
      .ls-btn--outline {
        background: transparent;
        color: var(--ls-primary-500);
        border: 1.5px solid var(--ls-primary-500);
      }

      .ls-btn--outline:active:not(:disabled) {
        background: var(--ls-primary-50);
        transform: scale(0.98);
      }

      /* ─── Ghost ─── */
      .ls-btn--ghost {
        background: transparent;
        color: var(--ls-primary-500);
      }

      .ls-btn--ghost:active:not(:disabled) {
        background: var(--ls-primary-50);
      }

      /* ─── Danger ─── */
      .ls-btn--danger {
        background: var(--ls-danger);
        color: #ffffff;
      }

      .ls-btn--danger:active:not(:disabled) {
        opacity: 0.9;
        transform: scale(0.98);
      }

      /* ─── Disabled ─── */
      .ls-btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
        transform: none !important;
      }

      /* ─── Expand inline ─── */
      .ls-btn--inline {
        width: auto;
      }

      /* ─── Spinner ─── */
      .ls-btn__spinner {
        width: 20px;
        height: 20px;
        --color: currentColor;
      }

      .ls-btn__icon {
        font-size: 18px;
        flex-shrink: 0;
      }

      .ls-btn__label {
        white-space: nowrap;
      }
    `,
  ],
})
export class LsButtonComponent {
  variant = input<'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'>(
    'primary'
  );
  size = input<'sm' | 'md' | 'lg'>('md');
  expand = input<'block' | 'inline'>('block');
  loading = input(false);
  disabled = input(false);
  icon = input<string | null>(null);
  iconPosition = input<'start' | 'end'>('start');
  type = input<'button' | 'submit'>('button');

  clicked = output<MouseEvent>();

  buttonClasses(): string {
    return [
      'ls-btn',
      `ls-btn--${this.variant()}`,
      `ls-btn--${this.size()}`,
      this.expand() === 'inline' ? 'ls-btn--inline' : '',
    ]
      .filter(Boolean)
      .join(' ');
  }

  handleClick(event: MouseEvent): void {
    if (!this.disabled() && !this.loading()) {
      this.clicked.emit(event);
    }
  }
}
