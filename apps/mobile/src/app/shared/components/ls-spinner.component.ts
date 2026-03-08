import { Component, input, computed } from '@angular/core';

@Component({
  selector: 'app-ls-spinner',
  standalone: true,
  template: `
    <div
      class="ls-spinner"
      [style.width.px]="sizePx()"
      [style.height.px]="sizePx()"
      [style.borderWidth.px]="borderWidth()"
      [class.ls-spinner--primary]="color() === 'primary'"
      [class.ls-spinner--white]="color() === 'white'"
      [class.ls-spinner--gray]="color() === 'gray'"
      role="status"
      aria-label="Chargement"
    ></div>
  `,
  styles: [
    `
      :host {
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }

      .ls-spinner {
        border-radius: 50%;
        border-style: solid;
        border-color: transparent;
        animation: ls-spin 0.75s linear infinite;
      }

      .ls-spinner--primary {
        border-top-color: var(--ls-primary-500);
        border-right-color: var(--ls-primary-200);
      }

      .ls-spinner--white {
        border-top-color: #ffffff;
        border-right-color: rgba(255, 255, 255, 0.3);
      }

      .ls-spinner--gray {
        border-top-color: var(--ls-gray-400);
        border-right-color: var(--ls-gray-200);
      }

      @keyframes ls-spin {
        to {
          transform: rotate(360deg);
        }
      }

      @media (prefers-color-scheme: dark) {
        .ls-spinner--primary {
          border-top-color: var(--ls-primary-400);
          border-right-color: rgba(27, 122, 74, 0.3);
        }

        .ls-spinner--gray {
          border-top-color: var(--ls-gray-300);
          border-right-color: rgba(255, 255, 255, 0.1);
        }
      }
    `,
  ],
})
export class LsSpinnerComponent {
  size = input<'sm' | 'md' | 'lg'>('md');
  color = input<'primary' | 'white' | 'gray'>('primary');

  readonly sizePx = computed(() => {
    const sizes = { sm: 16, md: 24, lg: 32 };
    return sizes[this.size()];
  });

  readonly borderWidth = computed(() => {
    const widths = { sm: 2, md: 2.5, lg: 3 };
    return widths[this.size()];
  });
}
