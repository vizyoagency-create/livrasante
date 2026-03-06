import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-ls-gradient-header',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div [class]="headerClasses()">
      <ng-content />
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .ls-gradient-header {
        position: relative;
        width: 100%;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding-top: env(safe-area-inset-top, 0px);
        overflow: hidden;
      }

      /* ─── Heights ─── */
      .ls-gradient-header--full {
        min-height: 100vh;
      }

      .ls-gradient-header--half {
        min-height: 50vh;
      }

      .ls-gradient-header--auto {
        min-height: auto;
        padding: var(--ls-space-8) var(--ls-space-4);
      }

      /* ─── Variants ─── */
      .ls-gradient-header--green {
        background: linear-gradient(
          180deg,
          var(--ls-primary-50) 0%,
          #ffffff 100%
        );
      }

      .ls-gradient-header--blue {
        background: linear-gradient(
          180deg,
          var(--ls-secondary-50) 0%,
          #ffffff 100%
        );
      }

      .ls-gradient-header--emerald {
        background: linear-gradient(
          135deg,
          var(--ls-primary-50) 0%,
          #d1fae5 50%,
          #ffffff 100%
        );
      }
    `,
  ],
})
export class LsGradientHeaderComponent {
  variant = input<'green' | 'blue' | 'emerald'>('green');
  height = input<'full' | 'half' | 'auto'>('auto');

  headerClasses(): string {
    return `ls-gradient-header ls-gradient-header--${this.variant()} ls-gradient-header--${this.height()}`;
  }
}
