import { Component, inject, input, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ICON_MAP } from './icon-map';

@Component({
  selector: 'ui-icon',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span
      class="ui-icon"
      [class]="'ui-icon--' + size()"
      [innerHTML]="svgContent()"
      [attr.aria-hidden]="ariaHidden()"
      [attr.role]="ariaLabel() ? 'img' : null"
      [attr.aria-label]="ariaLabel()"
    ></span>
  `,
  styles: [
    `
      :host {
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }

      .ui-icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }

      .ui-icon--sm {
        width: 16px;
        height: 16px;
      }

      .ui-icon--md {
        width: 24px;
        height: 24px;
      }

      .ui-icon--lg {
        width: 32px;
        height: 32px;
      }

      .ui-icon--xl {
        width: 48px;
        height: 48px;
      }

      .ui-icon :deep(svg) {
        width: 100%;
        height: 100%;
      }
    `,
  ],
})
export class IconComponent {
  name = input.required<string>();
  size = input<'sm' | 'md' | 'lg' | 'xl'>('md');
  ariaLabel = input<string | null>(null);

  ariaHidden = computed(() => (this.ariaLabel() ? null : 'true'));

  private readonly sanitizer = inject(DomSanitizer);

  svgContent = computed<SafeHtml>(() => {
    const svg = ICON_MAP[this.name()];
    if (!svg) {
      console.warn(`[ui-icon] Unknown icon: "${this.name()}"`);
      return '';
    }
    return this.sanitizer.bypassSecurityTrustHtml(svg);
  });
}
