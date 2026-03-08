import { Component, inject, signal, OnInit } from '@angular/core';
import { Location } from '@angular/common';
import { Router } from '@angular/router';
import { IconComponent } from '@livrasante/ui';
import { LsPageComponent, LsSpinnerComponent } from '../../../shared/components';
import { SupportService } from '../../../core/services/support.service';
import { SupportCategory, FaqCategory } from '../../../core/models/support.models';
import { FAQ_CATEGORIES } from './faq-data';

@Component({
  selector: 'app-services',
  standalone: true,
  imports: [IconComponent, LsPageComponent, LsSpinnerComponent],
  template: `
    <app-ls-page>
      <div class="services-page">
        <!-- ═══ Gradient Header ═══ -->
        <div class="page__header">
          <div class="header__safe-area"></div>
          <div class="header__top-row">
            <button class="header__back" (click)="goBack()" type="button">
              <ui-icon name="arrow-back" size="sm" />
            </button>
            <div class="header__title-group">
              <div class="header__icon-circle">
                <ui-icon name="service" size="md" />
              </div>
              <div class="header__titles">
                <h1 class="header__title">Services & Assistance</h1>
                <p class="header__subtitle">Comment pouvons-nous vous aider ?</p>
              </div>
            </div>
          </div>
        </div>

        <!-- ═══ Phone Call Card ═══ -->
        <button class="phone-card" type="button" (click)="callSupport()">
          <div class="phone-card__icon">
            <ui-icon name="call" size="md" />
          </div>
          <div class="phone-card__info">
            <h3 class="phone-card__title">Appeler le service client</h3>
            <p class="phone-card__number">{{ phoneNumber() }}</p>
          </div>
          <div class="phone-card__chevron">
            <ui-icon name="chevron-forward" size="sm" />
          </div>
        </button>

        <!-- ═══ FAQ Section ═══ -->
        <div class="page__section">
          <h2 class="section__title">Questions fréquentes</h2>

          @for (cat of faqCategories(); track cat.id; let i = $index) {
            <div
              class="faq-category"
              [style.animation-delay]="i * 60 + 'ms'"
            >
              <!-- Category Header -->
              <button
                class="faq-category__header"
                type="button"
                (click)="toggleCategory(cat.id)"
              >
                <div class="faq-category__icon" [style.background]="cat.color + '15'" [style.color]="cat.color">
                  <ui-icon [name]="cat.icon" size="sm" />
                </div>
                <span class="faq-category__label">{{ cat.label }}</span>
                <div class="faq-category__arrow" [class.faq-category__arrow--open]="expandedCategory() === cat.id">
                  <ui-icon name="chevron-forward" size="sm" />
                </div>
              </button>

              <!-- Questions (expanded) -->
              @if (expandedCategory() === cat.id) {
                <div class="faq-category__content">
                  @for (q of cat.questions; track q.question; let j = $index) {
                    <div class="faq-item">
                      <button
                        class="faq-item__question"
                        type="button"
                        (click)="toggleQuestion(cat.id + '-' + j)"
                      >
                        <span>{{ q.question }}</span>
                        <div class="faq-item__toggle" [class.faq-item__toggle--open]="expandedQuestion() === cat.id + '-' + j">
                          <ui-icon name="chevron-forward" size="sm" />
                        </div>
                      </button>
                      @if (expandedQuestion() === cat.id + '-' + j) {
                        <p class="faq-item__answer">{{ q.answer }}</p>
                      }
                    </div>
                  }

                  <!-- Talk to assistant button -->
                  @if (aiEnabled()) {
                    <button
                      class="faq-category__chat-btn"
                      type="button"
                      (click)="startChat(cat.id)"
                    >
                      <ui-icon name="chat" size="sm" />
                      <span>Parler à l'assistant</span>
                    </button>
                  } @else {
                    <div class="faq-category__ai-disabled">
                      <ui-icon name="service" size="sm" />
                      <span>Assistant IA temporairement indisponible</span>
                    </div>
                  }
                </div>
              }
            </div>
          }
        </div>

        <!-- ═══ CTA: Start AI Chat ═══ -->
        <div class="page__cta">
          @if (aiEnabled()) {
            <button
              class="cta-button"
              type="button"
              (click)="startChat('OTHER')"
              [disabled]="isCreatingThread()"
            >
              @if (isCreatingThread()) {
                <app-ls-spinner size="sm" />
              } @else {
                <ui-icon name="chat" size="sm" />
              }
              <span>Discuter avec l'assistant IA</span>
            </button>
          } @else {
            <div class="cta-disabled">
              <ui-icon name="service" size="sm" />
              <p class="cta-disabled__text">L'assistant IA est temporairement indisponible.</p>
              <p class="cta-disabled__sub">Contactez-nous par téléphone en cas de besoin.</p>
            </div>
          }
        </div>
      </div>
    </app-ls-page>
  `,
  styles: [
    `
      :host ::ng-deep ion-content {
        --background: var(--ls-surface-secondary);
      }

      .services-page {
        min-height: 100%;
        padding-bottom: var(--ls-space-10);
      }

      /* ═══ Gradient Header ═══ */
      .page__header {
        background: linear-gradient(135deg, #5b21b6, #7c3aed, #a78bfa);
        padding: 0 var(--ls-space-4) var(--ls-space-5);
        position: relative;
        border-bottom-left-radius: var(--ls-radius-xl);
        border-bottom-right-radius: var(--ls-radius-xl);
      }

      .header__safe-area {
        height: env(safe-area-inset-top, 0px);
      }

      .header__top-row {
        display: flex;
        align-items: center;
        gap: var(--ls-space-3);
        padding: var(--ls-space-3) 0 var(--ls-space-1);
      }

      .header__back {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 40px;
        height: 40px;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.2);
        border: none;
        color: #ffffff;
        font-size: 22px;
        cursor: pointer;
        flex-shrink: 0;
        -webkit-tap-highlight-color: transparent;
        backdrop-filter: blur(4px);
        transition: background var(--ls-transition-fast),
          transform var(--ls-transition-fast);
      }

      .header__back:active {
        background: rgba(255, 255, 255, 0.35);
        transform: scale(0.9);
      }

      .header__title-group {
        display: flex;
        align-items: center;
        gap: var(--ls-space-3);
        flex: 1;
        min-width: 0;
      }

      .header__icon-circle {
        width: 44px;
        height: 44px;
        border-radius: var(--ls-radius-md);
        background: rgba(255, 255, 255, 0.2);
        backdrop-filter: blur(4px);
        display: flex;
        align-items: center;
        justify-content: center;
        color: #ffffff;
        flex-shrink: 0;
      }

      .header__titles {
        flex: 1;
        min-width: 0;
      }

      .header__title {
        font-family: 'Montserrat', 'Inter', sans-serif;
        font-weight: var(--ls-font-bold);
        font-size: var(--ls-text-lg);
        color: #ffffff;
        margin: 0;
        line-height: 1.2;
      }

      .header__subtitle {
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-xs);
        font-weight: var(--ls-font-medium);
        color: rgba(255, 255, 255, 0.7);
        margin: 2px 0 0;
        line-height: 1;
      }

      /* ═══ Phone Call Card ═══ */
      .phone-card {
        display: flex;
        align-items: center;
        gap: var(--ls-space-3);
        margin: calc(-1 * var(--ls-space-3)) var(--ls-space-4) 0;
        padding: var(--ls-space-4);
        background: var(--ls-surface-elevated);
        border-radius: var(--ls-radius-lg);
        box-shadow: var(--ls-shadow-lg);
        border: none;
        position: relative;
        z-index: 1;
        width: calc(100% - var(--ls-space-4) * 2);
        text-align: left;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        transition: transform var(--ls-transition-fast),
          box-shadow var(--ls-transition-fast);
      }

      .phone-card:active {
        transform: scale(0.98);
        box-shadow: var(--ls-shadow-md);
      }

      .phone-card__icon {
        width: 48px;
        height: 48px;
        border-radius: 50%;
        background: linear-gradient(135deg, #5b21b6, #7c3aed);
        display: flex;
        align-items: center;
        justify-content: center;
        color: #ffffff;
        flex-shrink: 0;
      }

      .phone-card__info {
        flex: 1;
        min-width: 0;
      }

      .phone-card__title {
        font-family: 'Montserrat', 'Inter', sans-serif;
        font-weight: var(--ls-font-semibold);
        font-size: var(--ls-text-sm);
        color: var(--ls-gray-800);
        margin: 0;
      }

      .phone-card__number {
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-xs);
        color: var(--ls-gray-500);
        margin: var(--ls-space-1) 0 0;
      }

      .phone-card__chevron {
        flex-shrink: 0;
        color: var(--ls-gray-300);
        display: flex;
        align-items: center;
      }

      /* ═══ FAQ Section ═══ */
      .page__section {
        padding: var(--ls-space-5) var(--ls-space-4) 0;
      }

      .section__title {
        font-family: 'Montserrat', 'Inter', sans-serif;
        font-weight: var(--ls-font-bold);
        font-size: var(--ls-text-base);
        color: var(--ls-gray-800);
        margin: 0 0 var(--ls-space-3);
      }

      /* ─── FAQ Category ─── */
      @keyframes card-slide-up {
        from {
          opacity: 0;
          transform: translateY(16px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      .faq-category {
        background: var(--ls-surface-elevated);
        border-radius: var(--ls-radius-lg);
        box-shadow: var(--ls-shadow-card);
        border: 1px solid var(--ls-gray-100);
        margin-bottom: var(--ls-space-3);
        overflow: hidden;
        animation: card-slide-up 0.4s ease-out both;
      }

      .faq-category__header {
        display: flex;
        align-items: center;
        gap: var(--ls-space-3);
        width: 100%;
        padding: var(--ls-space-4);
        background: none;
        border: none;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        text-align: left;
        font-family: var(--ls-font-family);
      }

      .faq-category__icon {
        width: 40px;
        height: 40px;
        border-radius: var(--ls-radius-md);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }

      .faq-category__label {
        flex: 1;
        font-weight: var(--ls-font-semibold);
        font-size: var(--ls-text-sm);
        color: var(--ls-gray-800);
      }

      .faq-category__arrow {
        display: flex;
        align-items: center;
        color: var(--ls-gray-400);
        transition: transform 0.2s ease;
      }

      .faq-category__arrow--open {
        transform: rotate(90deg);
      }

      /* ─── Category Content ─── */
      .faq-category__content {
        padding: 0 var(--ls-space-4) var(--ls-space-4);
        border-top: 1px solid var(--ls-gray-100);
      }

      .faq-item {
        border-bottom: 1px solid var(--ls-gray-50);
      }

      .faq-item:last-of-type {
        border-bottom: none;
      }

      .faq-item__question {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--ls-space-2);
        width: 100%;
        padding: var(--ls-space-3) 0;
        background: none;
        border: none;
        cursor: pointer;
        text-align: left;
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-sm);
        font-weight: var(--ls-font-medium);
        color: var(--ls-gray-700);
        -webkit-tap-highlight-color: transparent;
      }

      .faq-item__toggle {
        display: flex;
        align-items: center;
        color: var(--ls-gray-400);
        transition: transform 0.2s ease;
        flex-shrink: 0;
      }

      .faq-item__toggle--open {
        transform: rotate(90deg);
      }

      .faq-item__answer {
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-xs);
        color: var(--ls-gray-500);
        line-height: var(--ls-leading-base);
        margin: 0 0 var(--ls-space-3);
        padding-left: var(--ls-space-1);
      }

      /* Chat button inside FAQ category */
      .faq-category__chat-btn {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: var(--ls-space-2);
        width: 100%;
        padding: var(--ls-space-3);
        margin-top: var(--ls-space-3);
        background: rgba(124, 58, 237, 0.08);
        color: #7c3aed;
        border: 1px solid rgba(124, 58, 237, 0.2);
        border-radius: var(--ls-radius-md);
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-sm);
        font-weight: var(--ls-font-semibold);
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        transition: background var(--ls-transition-fast);
      }

      .faq-category__chat-btn:active {
        background: rgba(124, 58, 237, 0.15);
      }

      /* ═══ CTA Button ═══ */
      .page__cta {
        padding: var(--ls-space-4) var(--ls-space-4) 0;
      }

      .cta-button {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: var(--ls-space-2);
        width: 100%;
        padding: var(--ls-space-4);
        background: linear-gradient(135deg, #5b21b6, #7c3aed);
        color: #ffffff;
        border: none;
        border-radius: var(--ls-radius-lg);
        font-family: 'Montserrat', 'Inter', sans-serif;
        font-size: var(--ls-text-sm);
        font-weight: var(--ls-font-bold);
        cursor: pointer;
        box-shadow: 0 4px 12px rgba(124, 58, 237, 0.3);
        -webkit-tap-highlight-color: transparent;
        transition: transform var(--ls-transition-fast),
          box-shadow var(--ls-transition-fast);
      }

      .cta-button:active {
        transform: scale(0.98);
        box-shadow: 0 2px 8px rgba(124, 58, 237, 0.3);
      }

      .cta-button:disabled {
        opacity: 0.7;
        cursor: not-allowed;
      }

      .cta-disabled {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: var(--ls-space-2);
        padding: var(--ls-space-5) var(--ls-space-4);
        background: var(--ls-surface-elevated);
        border-radius: var(--ls-radius-lg);
        border: 1px dashed var(--ls-gray-200);
        color: var(--ls-gray-400);
        text-align: center;
      }

      .cta-disabled__text {
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-sm);
        font-weight: var(--ls-font-semibold);
        color: var(--ls-gray-600);
        margin: 0;
      }

      .cta-disabled__sub {
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-xs);
        color: var(--ls-gray-400);
        margin: 0;
      }

      .faq-category__ai-disabled {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: var(--ls-space-2);
        width: 100%;
        padding: var(--ls-space-3);
        margin-top: var(--ls-space-3);
        background: var(--ls-gray-50);
        color: var(--ls-gray-400);
        border: 1px dashed var(--ls-gray-200);
        border-radius: var(--ls-radius-md);
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-xs);
        font-weight: var(--ls-font-medium);
      }

      /* ═══ Dark Mode ═══ */
      @media (prefers-color-scheme: dark) {
        .page__header {
          background: linear-gradient(135deg, #3b1470, #5b21b6, #7c3aed);
        }

        .phone-card {
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
        }

        .phone-card__title {
          color: var(--ls-gray-100);
        }

        .phone-card__number {
          color: var(--ls-gray-400);
        }

        .phone-card__chevron {
          color: var(--ls-gray-600);
        }

        .section__title {
          color: var(--ls-gray-100);
        }

        .faq-category {
          border-color: rgba(255, 255, 255, 0.08);
        }

        .faq-category__content {
          border-top-color: rgba(255, 255, 255, 0.06);
        }

        .faq-category__label {
          color: var(--ls-gray-100);
        }

        .faq-category__arrow {
          color: var(--ls-gray-500);
        }

        .faq-item {
          border-bottom-color: rgba(255, 255, 255, 0.04);
        }

        .faq-item__question {
          color: var(--ls-gray-200);
        }

        .faq-item__answer {
          color: var(--ls-gray-400);
        }

        .faq-category__chat-btn {
          background: rgba(124, 58, 237, 0.12);
          border-color: rgba(124, 58, 237, 0.25);
          color: #a78bfa;
        }

        .cta-button {
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
        }

        .phone-card__icon {
          background: linear-gradient(135deg, #3b1470, #5b21b6);
        }

        .cta-disabled {
          border-color: rgba(255, 255, 255, 0.1);
        }

        .cta-disabled__text {
          color: var(--ls-gray-300);
        }

        .cta-disabled__sub {
          color: var(--ls-gray-500);
        }

        .faq-category__ai-disabled {
          background: rgba(255, 255, 255, 0.04);
          border-color: rgba(255, 255, 255, 0.1);
          color: var(--ls-gray-500);
        }
      }
    `,
  ],
})
export class ServicesPage implements OnInit {
  private readonly location = inject(Location);
  private readonly router = inject(Router);
  private readonly supportService = inject(SupportService);

  readonly faqCategories = signal<FaqCategory[]>(FAQ_CATEGORIES);
  readonly expandedCategory = signal<string | null>(null);
  readonly expandedQuestion = signal<string | null>(null);
  readonly phoneNumber = signal('+33 1 23 45 67 89');
  readonly aiEnabled = signal(true);
  readonly isCreatingThread = signal(false);

  ngOnInit(): void {
    this.supportService.getSettings().subscribe({
      next: (settings) => {
        this.phoneNumber.set(settings.supportPhoneNumber);
        this.aiEnabled.set(settings.aiEnabled);
      },
    });
  }

  goBack(): void {
    this.location.back();
  }

  callSupport(): void {
    const phone = this.phoneNumber().replace(/\s/g, '');
    window.open(`tel:${phone}`, '_self');
  }

  toggleCategory(categoryId: string): void {
    if (this.expandedCategory() === categoryId) {
      this.expandedCategory.set(null);
      this.expandedQuestion.set(null);
    } else {
      this.expandedCategory.set(categoryId);
      this.expandedQuestion.set(null);
    }
  }

  toggleQuestion(questionKey: string): void {
    if (this.expandedQuestion() === questionKey) {
      this.expandedQuestion.set(null);
    } else {
      this.expandedQuestion.set(questionKey);
    }
  }

  startChat(category: SupportCategory): void {
    if (this.isCreatingThread()) return;
    this.isCreatingThread.set(true);

    const defaultMessage =
      category === 'OTHER'
        ? 'Bonjour, j\'ai besoin d\'aide.'
        : `Bonjour, j'ai un problème concernant : ${this.getCategoryLabel(category)}.`;

    this.supportService.createThread(category, defaultMessage).subscribe({
      next: (response) => {
        this.isCreatingThread.set(false);
        this.router.navigate(['/client/services/chat', response.threadId]);
      },
      error: () => {
        this.isCreatingThread.set(false);
      },
    });
  }

  private getCategoryLabel(category: SupportCategory): string {
    const cat = FAQ_CATEGORIES.find((c) => c.id === category);
    return cat?.label ?? category;
  }
}
