import { Component, inject, input, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ILLUSTRATION_MAP } from './illustration-map';

@Component({
  selector: 'ui-illustration',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="ui-illustration"
      [class]="'ui-illustration--' + size()"
      [innerHTML]="svgContent()"
      role="img"
      [attr.aria-label]="ariaLabel() || name()"
    ></div>
  `,
  styles: [
    `
      :host {
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .ui-illustration {
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .ui-illustration--sm {
        width: 120px;
        height: 120px;
      }

      .ui-illustration--md {
        width: 200px;
        height: 200px;
      }

      .ui-illustration--lg {
        width: 280px;
        height: 280px;
      }

      .ui-illustration--xl {
        width: 360px;
        height: 360px;
      }

      .ui-illustration :deep(svg) {
        width: 100%;
        height: 100%;
      }

      /* ─── Dark Mode — dim illustrations on dark background ─── */
      @media (prefers-color-scheme: dark) {
        :host {
          filter: brightness(0.85) saturate(1.2);
        }
      }
    `,
  ],
})
export class IllustrationComponent {
  name = input.required<string>();
  size = input<'sm' | 'md' | 'lg' | 'xl'>('md');
  ariaLabel = input<string | null>(null);

  private readonly sanitizer = inject(DomSanitizer);

  svgContent = computed<SafeHtml>(() => {
    const svg = ILLUSTRATION_MAP[this.name()];
    if (!svg) {
      console.warn(
        `[ui-illustration] Unknown illustration: "${this.name()}"`
      );
      return '';
    }
    return this.sanitizer.bypassSecurityTrustHtml(svg);
  });
}
