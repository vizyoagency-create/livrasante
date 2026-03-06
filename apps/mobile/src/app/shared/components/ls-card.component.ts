import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-ls-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      [class]="cardClasses()"
      [attr.role]="clickable() ? 'button' : null"
      [attr.tabindex]="clickable() ? 0 : null"
      (click)="handleClick()"
      (keydown.enter)="handleClick()"
    >
      <ng-content />
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .ls-card {
        background: var(--ls-surface-elevated);
        border-radius: var(--ls-radius-lg);
        transition: all var(--ls-transition-fast);
      }

      /* ─── Variants ─── */
      .ls-card--default {
        box-shadow: var(--ls-shadow-md);
      }

      .ls-card--elevated {
        box-shadow: var(--ls-shadow-lg);
      }

      .ls-card--outlined {
        border: 1.5px solid var(--ls-gray-200);
        box-shadow: none;
      }

      .ls-card--accent {
        box-shadow: var(--ls-shadow-md);
        border-left: 4px solid var(--ls-primary-500);
      }

      /* ─── Padding ─── */
      .ls-card--pad-none {
        padding: 0;
      }

      .ls-card--pad-sm {
        padding: var(--ls-space-3);
      }

      .ls-card--pad-md {
        padding: var(--ls-space-4);
      }

      .ls-card--pad-lg {
        padding: var(--ls-space-5);
      }

      /* ─── Clickable ─── */
      .ls-card--clickable {
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
      }

      .ls-card--clickable:active {
        transform: scale(0.98);
      }

      .ls-card--clickable:focus-visible {
        outline: 2px solid var(--ls-primary-500);
        outline-offset: 2px;
      }
    `,
  ],
})
export class LsCardComponent {
  variant = input<'default' | 'elevated' | 'outlined' | 'accent'>('default');
  clickable = input(false);
  padding = input<'none' | 'sm' | 'md' | 'lg'>('md');

  clicked = output<void>();

  cardClasses(): string {
    return [
      'ls-card',
      `ls-card--${this.variant()}`,
      `ls-card--pad-${this.padding()}`,
      this.clickable() ? 'ls-card--clickable' : '',
    ]
      .filter(Boolean)
      .join(' ');
  }

  handleClick(): void {
    if (this.clickable()) {
      this.clicked.emit();
    }
  }
}
