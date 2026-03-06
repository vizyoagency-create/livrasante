import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonContent,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonBackButton,
  IonButtons,
} from '@ionic/angular/standalone';
import {
  LsButtonComponent,
  LsInputComponent,
  LsCardComponent,
  LsGradientHeaderComponent,
  LsStatusBadgeComponent,
  LsEmptyStateComponent,
  LsSectionComponent,
} from '../../shared/components';
import { IconComponent, IllustrationComponent } from '@livrasante/ui';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-design-system',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonBackButton,
    IonButtons,
    LsButtonComponent,
    LsInputComponent,
    LsCardComponent,
    LsGradientHeaderComponent,
    LsStatusBadgeComponent,
    LsEmptyStateComponent,
    LsSectionComponent,
    IconComponent,
    IllustrationComponent,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/welcome"></ion-back-button>
        </ion-buttons>
        <ion-title>Design System</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content [fullscreen]="true">
      <div class="ds-page">
        <!-- ═══════════════════════════════════════════════════════ -->
        <!-- COLORS                                                  -->
        <!-- ═══════════════════════════════════════════════════════ -->
        <section class="ds-section">
          <h2 class="ds-section__title">Couleurs</h2>

          <h3 class="ds-subsection__title">Primary — Vert Pharmacie</h3>
          <div class="ds-color-grid">
            @for (shade of primaryShades; track shade.name) {
              <div class="ds-color-swatch" [style.background]="shade.value">
                <span class="ds-color-swatch__label" [style.color]="shade.textColor">{{ shade.name }}</span>
                <span class="ds-color-swatch__hex" [style.color]="shade.textColor">{{ shade.hex }}</span>
              </div>
            }
          </div>

          <h3 class="ds-subsection__title">Gradient CTA</h3>
          <div class="ds-color-swatch ds-color-swatch--wide" style="background: linear-gradient(135deg, #1B7A4A, #10B981);">
            <span class="ds-color-swatch__label" style="color: white;">gradient-cta</span>
            <span class="ds-color-swatch__hex" style="color: white;">#1B7A4A → #10B981</span>
          </div>

          <h3 class="ds-subsection__title">Secondary / Tertiary / Semantic</h3>
          <div class="ds-color-row">
            <div class="ds-color-dot" style="background: var(--ls-secondary-500);">
              <span>Secondary</span>
            </div>
            <div class="ds-color-dot" style="background: var(--ls-tertiary-500);">
              <span>Tertiary</span>
            </div>
            <div class="ds-color-dot" style="background: var(--ls-success);">
              <span>Success</span>
            </div>
            <div class="ds-color-dot" style="background: var(--ls-danger);">
              <span>Danger</span>
            </div>
            <div class="ds-color-dot" style="background: var(--ls-warning);">
              <span>Warning</span>
            </div>
            <div class="ds-color-dot" style="background: var(--ls-info);">
              <span>Info</span>
            </div>
          </div>
        </section>

        <!-- ═══════════════════════════════════════════════════════ -->
        <!-- TYPOGRAPHY                                              -->
        <!-- ═══════════════════════════════════════════════════════ -->
        <section class="ds-section">
          <h2 class="ds-section__title">Typographie</h2>
          <div class="ds-type-list">
            <p style="font-size: var(--ls-text-4xl); font-weight: var(--ls-font-extrabold);">Text 4XL / Extrabold</p>
            <p style="font-size: var(--ls-text-3xl); font-weight: var(--ls-font-bold);">Text 3XL / Bold</p>
            <p style="font-size: var(--ls-text-2xl); font-weight: var(--ls-font-bold);">Text 2XL / Bold</p>
            <p style="font-size: var(--ls-text-xl); font-weight: var(--ls-font-semibold);">Text XL / Semibold</p>
            <p style="font-size: var(--ls-text-lg); font-weight: var(--ls-font-semibold);">Text LG / Semibold</p>
            <p style="font-size: var(--ls-text-base); font-weight: var(--ls-font-medium);">Text Base / Medium</p>
            <p style="font-size: var(--ls-text-sm); font-weight: var(--ls-font-medium);">Text SM / Medium</p>
            <p style="font-size: var(--ls-text-xs); font-weight: var(--ls-font-semibold);">Text XS / Semibold</p>
          </div>
        </section>

        <!-- ═══════════════════════════════════════════════════════ -->
        <!-- BUTTONS                                                 -->
        <!-- ═══════════════════════════════════════════════════════ -->
        <section class="ds-section">
          <h2 class="ds-section__title">Boutons</h2>

          <h3 class="ds-subsection__title">Variants (lg)</h3>
          <div class="ds-stack">
            <app-ls-button variant="primary" size="lg">Primary — Commencer</app-ls-button>
            <app-ls-button variant="secondary" size="lg">Secondary</app-ls-button>
            <app-ls-button variant="outline" size="lg">Outline</app-ls-button>
            <app-ls-button variant="ghost" size="lg">Ghost</app-ls-button>
            <app-ls-button variant="danger" size="lg">Danger</app-ls-button>
          </div>

          <h3 class="ds-subsection__title">Tailles</h3>
          <div class="ds-stack">
            <app-ls-button variant="primary" size="sm">Small</app-ls-button>
            <app-ls-button variant="primary" size="md">Medium (default)</app-ls-button>
            <app-ls-button variant="primary" size="lg">Large</app-ls-button>
          </div>

          <h3 class="ds-subsection__title">États</h3>
          <div class="ds-stack">
            <app-ls-button variant="primary" [loading]="true">Loading</app-ls-button>
            <app-ls-button variant="primary" [disabled]="true">Disabled</app-ls-button>
          </div>

          <h3 class="ds-subsection__title">Inline</h3>
          <div class="ds-row">
            <app-ls-button variant="primary" expand="inline" size="sm">Inline SM</app-ls-button>
            <app-ls-button variant="outline" expand="inline" size="sm">Inline Outline</app-ls-button>
            <app-ls-button variant="ghost" expand="inline" size="sm">Ghost</app-ls-button>
          </div>
        </section>

        <!-- ═══════════════════════════════════════════════════════ -->
        <!-- INPUTS                                                  -->
        <!-- ═══════════════════════════════════════════════════════ -->
        <section class="ds-section">
          <h2 class="ds-section__title">Inputs</h2>

          <div class="ds-stack">
            <app-ls-input
              label="Email"
              type="email"
              placeholder="votre@email.com"
              inputId="ds-email"
              icon="mail-outline"
            ></app-ls-input>

            <app-ls-input
              label="Mot de passe"
              type="password"
              placeholder="Votre mot de passe"
              inputId="ds-password"
              [showPasswordToggle]="true"
            ></app-ls-input>

            <app-ls-input
              label="Téléphone"
              type="tel"
              placeholder="+33 6 12 34 56 78"
              inputId="ds-phone"
              icon="call-outline"
            ></app-ls-input>

            <app-ls-input
              label="Champ avec erreur"
              type="text"
              placeholder="Entrez quelque chose"
              inputId="ds-error"
              errorMessage="Ce champ est requis"
            ></app-ls-input>
          </div>
        </section>

        <!-- ═══════════════════════════════════════════════════════ -->
        <!-- CARDS                                                   -->
        <!-- ═══════════════════════════════════════════════════════ -->
        <section class="ds-section">
          <h2 class="ds-section__title">Cards</h2>

          <div class="ds-stack">
            <app-ls-card variant="default" padding="md">
              <p class="ds-card-label">Default Card</p>
              <p class="ds-card-desc">Shadow medium, radius 16px</p>
            </app-ls-card>

            <app-ls-card variant="elevated" padding="md">
              <p class="ds-card-label">Elevated Card</p>
              <p class="ds-card-desc">Shadow large pour plus d'emphase</p>
            </app-ls-card>

            <app-ls-card variant="outlined" padding="md">
              <p class="ds-card-label">Outlined Card</p>
              <p class="ds-card-desc">Bordure subtile, pas de shadow</p>
            </app-ls-card>

            <app-ls-card variant="accent" padding="md">
              <p class="ds-card-label">Accent Card</p>
              <p class="ds-card-desc">Bordure verte à gauche pour mise en avant</p>
            </app-ls-card>

            <app-ls-card variant="default" padding="md" [clickable]="true" (clicked)="onCardClick()">
              <p class="ds-card-label">Clickable Card</p>
              <p class="ds-card-desc">Tap pour voir le scale effect. {{ cardClickCount() > 0 ? 'Cliqué ' + cardClickCount() + 'x' : '' }}</p>
            </app-ls-card>
          </div>
        </section>

        <!-- ═══════════════════════════════════════════════════════ -->
        <!-- STATUS BADGES                                           -->
        <!-- ═══════════════════════════════════════════════════════ -->
        <section class="ds-section">
          <h2 class="ds-section__title">Status Badges</h2>

          <div class="ds-badge-grid">
            @for (status of orderStatuses; track status) {
              <app-ls-status-badge [status]="status"></app-ls-status-badge>
            }
          </div>

          <h3 class="ds-subsection__title">Taille SM</h3>
          <div class="ds-badge-grid">
            @for (status of orderStatuses; track status) {
              <app-ls-status-badge [status]="status" size="sm"></app-ls-status-badge>
            }
          </div>
        </section>

        <!-- ═══════════════════════════════════════════════════════ -->
        <!-- SECTION COMPONENT                                       -->
        <!-- ═══════════════════════════════════════════════════════ -->
        <section class="ds-section">
          <h2 class="ds-section__title">Section Component</h2>

          <app-ls-section title="Informations personnelles" icon="person-outline" actionIcon="create-outline">
            <p class="ds-card-desc">Contenu projeté dans la section via ng-content. Idéal pour les pages profil, paramètres, etc.</p>
          </app-ls-section>

          <app-ls-section title="Documents de santé" icon="document-outline">
            <p class="ds-card-desc">Section sans action — juste un titre avec icône et contenu.</p>
          </app-ls-section>
        </section>

        <!-- ═══════════════════════════════════════════════════════ -->
        <!-- GRADIENT HEADERS                                        -->
        <!-- ═══════════════════════════════════════════════════════ -->
        <section class="ds-section">
          <h2 class="ds-section__title">Gradient Headers</h2>

          <div class="ds-stack">
            <app-ls-gradient-header variant="green" height="auto">
              <p class="ds-gradient-demo">Green Gradient</p>
            </app-ls-gradient-header>

            <app-ls-gradient-header variant="emerald" height="auto">
              <p class="ds-gradient-demo">Emerald Gradient</p>
            </app-ls-gradient-header>

            <app-ls-gradient-header variant="blue" height="auto">
              <p class="ds-gradient-demo">Blue Gradient</p>
            </app-ls-gradient-header>
          </div>
        </section>

        <!-- ═══════════════════════════════════════════════════════ -->
        <!-- ICONS                                                   -->
        <!-- ═══════════════════════════════════════════════════════ -->
        <section class="ds-section">
          <h2 class="ds-section__title">Icônes métier (ui-icon)</h2>

          <div class="ds-icon-grid">
            @for (icon of iconNames; track icon) {
              <div class="ds-icon-item">
                <ui-icon [name]="icon" size="md" style="color: var(--ls-primary-500);"></ui-icon>
                <span class="ds-icon-label">{{ icon }}</span>
              </div>
            }
          </div>

          <h3 class="ds-subsection__title">Tailles</h3>
          <div class="ds-row" style="align-items: center;">
            <div class="ds-icon-item">
              <ui-icon name="pharmacy" size="sm" style="color: var(--ls-primary-500);"></ui-icon>
              <span class="ds-icon-label">sm (16px)</span>
            </div>
            <div class="ds-icon-item">
              <ui-icon name="pharmacy" size="md" style="color: var(--ls-primary-500);"></ui-icon>
              <span class="ds-icon-label">md (24px)</span>
            </div>
            <div class="ds-icon-item">
              <ui-icon name="pharmacy" size="lg" style="color: var(--ls-primary-500);"></ui-icon>
              <span class="ds-icon-label">lg (32px)</span>
            </div>
            <div class="ds-icon-item">
              <ui-icon name="pharmacy" size="xl" style="color: var(--ls-primary-500);"></ui-icon>
              <span class="ds-icon-label">xl (48px)</span>
            </div>
          </div>
        </section>

        <!-- ═══════════════════════════════════════════════════════ -->
        <!-- ILLUSTRATIONS                                           -->
        <!-- ═══════════════════════════════════════════════════════ -->
        <section class="ds-section">
          <h2 class="ds-section__title">Illustrations</h2>

          <div class="ds-illustration-grid">
            @for (ill of illustrationNames; track ill) {
              <div class="ds-illustration-item">
                <ui-illustration [name]="ill" size="sm"></ui-illustration>
                <span class="ds-icon-label">{{ ill }}</span>
              </div>
            }
          </div>
        </section>

        <!-- ═══════════════════════════════════════════════════════ -->
        <!-- EMPTY STATE                                             -->
        <!-- ═══════════════════════════════════════════════════════ -->
        <section class="ds-section">
          <h2 class="ds-section__title">Empty State</h2>

          <app-ls-card variant="outlined" padding="none">
            <app-ls-empty-state
              illustration="empty-orders"
              title="Aucune commande"
              message="Vous n'avez pas encore passé de commande. Commencez par choisir une pharmacie."
              actionLabel="Voir les pharmacies"
            ></app-ls-empty-state>
          </app-ls-card>
        </section>

        <!-- ═══════════════════════════════════════════════════════ -->
        <!-- SHADOWS                                                 -->
        <!-- ═══════════════════════════════════════════════════════ -->
        <section class="ds-section">
          <h2 class="ds-section__title">Shadows</h2>
          <div class="ds-shadow-grid">
            <div class="ds-shadow-item" style="box-shadow: var(--ls-shadow-sm);">
              <span>shadow-sm</span>
            </div>
            <div class="ds-shadow-item" style="box-shadow: var(--ls-shadow-md);">
              <span>shadow-md</span>
            </div>
            <div class="ds-shadow-item" style="box-shadow: var(--ls-shadow-lg);">
              <span>shadow-lg</span>
            </div>
            <div class="ds-shadow-item" style="box-shadow: var(--ls-shadow-xl);">
              <span>shadow-xl</span>
            </div>
            <div class="ds-shadow-item" style="box-shadow: var(--ls-shadow-card);">
              <span>shadow-card</span>
            </div>
          </div>
        </section>

        <!-- ═══════════════════════════════════════════════════════ -->
        <!-- ANIMATIONS                                              -->
        <!-- ═══════════════════════════════════════════════════════ -->
        <section class="ds-section">
          <h2 class="ds-section__title">Animations</h2>
          <div class="ds-stack">
            <div class="ds-anim-demo ls-animate-fadeIn">fadeIn</div>
            <div class="ds-anim-demo ls-animate-fadeInUp ls-delay-200">fadeInUp (delay 200ms)</div>
            <div class="ds-anim-demo ls-animate-scaleIn ls-delay-400">scaleIn (delay 400ms)</div>
          </div>

          <h3 class="ds-subsection__title">Skeleton Loading</h3>
          <div class="ds-stack">
            <div class="ls-skeleton" style="width: 60%; height: 16px;"></div>
            <div class="ls-skeleton" style="width: 100%; height: 16px;"></div>
            <div class="ls-skeleton" style="width: 80%; height: 16px;"></div>
            <div class="ls-skeleton" style="width: 100%; height: 52px; border-radius: 14px;"></div>
          </div>

          <h3 class="ds-subsection__title">Pulse</h3>
          <div class="ds-row" style="justify-content: center;">
            <div class="ds-pulse-dot ls-animate-pulse"></div>
          </div>
        </section>

        <!-- ═══════════════════════════════════════════════════════ -->
        <!-- SPACING                                                 -->
        <!-- ═══════════════════════════════════════════════════════ -->
        <section class="ds-section">
          <h2 class="ds-section__title">Espacements</h2>
          <div class="ds-stack">
            @for (sp of spacings; track sp.name) {
              <div class="ds-spacing-item">
                <span class="ds-spacing-label">{{ sp.name }}</span>
                <div class="ds-spacing-bar" [style.width]="sp.value" [style.height.px]="8"></div>
                <span class="ds-spacing-value">{{ sp.value }}</span>
              </div>
            }
          </div>
        </section>

        <!-- ═══════════════════════════════════════════════════════ -->
        <!-- RADIUS                                                  -->
        <!-- ═══════════════════════════════════════════════════════ -->
        <section class="ds-section">
          <h2 class="ds-section__title">Border Radius</h2>
          <div class="ds-radius-grid">
            @for (r of radii; track r.name) {
              <div class="ds-radius-item" [style.border-radius]="r.value">
                <span>{{ r.name }}</span>
                <span class="ds-radius-value">{{ r.value }}</span>
              </div>
            }
          </div>
        </section>

      </div>
    </ion-content>
  `,
  styles: [
    `
      .ds-page {
        padding: var(--ls-space-4);
        padding-bottom: var(--ls-space-16);
        background: var(--ls-surface-secondary);
        min-height: 100%;
      }

      /* ─── Sections ─── */
      .ds-section {
        margin-bottom: var(--ls-space-8);
      }

      .ds-section__title {
        font-size: var(--ls-text-2xl);
        font-weight: var(--ls-font-bold);
        color: var(--ls-gray-900);
        margin: 0 0 var(--ls-space-4);
        padding-bottom: var(--ls-space-2);
        border-bottom: 2px solid var(--ls-primary-500);
      }

      .ds-subsection__title {
        font-size: var(--ls-text-sm);
        font-weight: var(--ls-font-semibold);
        color: var(--ls-gray-500);
        text-transform: uppercase;
        letter-spacing: 0.5px;
        margin: var(--ls-space-5) 0 var(--ls-space-3);
      }

      /* ─── Layout helpers ─── */
      .ds-stack {
        display: flex;
        flex-direction: column;
        gap: var(--ls-space-3);
      }

      .ds-row {
        display: flex;
        flex-wrap: wrap;
        gap: var(--ls-space-3);
      }

      /* ─── Colors ─── */
      .ds-color-grid {
        display: grid;
        grid-template-columns: repeat(5, 1fr);
        gap: var(--ls-space-2);
      }

      .ds-color-swatch {
        aspect-ratio: 1;
        border-radius: var(--ls-radius-md);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 2px;
        border: 1px solid rgba(0, 0, 0, 0.05);
      }

      .ds-color-swatch--wide {
        width: 100%;
        aspect-ratio: auto;
        padding: var(--ls-space-5);
        margin-bottom: var(--ls-space-2);
      }

      .ds-color-swatch__label {
        font-size: 10px;
        font-weight: var(--ls-font-semibold);
      }

      .ds-color-swatch__hex {
        font-size: 9px;
        opacity: 0.8;
      }

      .ds-color-row {
        display: flex;
        flex-wrap: wrap;
        gap: var(--ls-space-3);
      }

      .ds-color-dot {
        width: 48px;
        height: 48px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        position: relative;
      }

      .ds-color-dot span {
        position: absolute;
        bottom: -18px;
        font-size: 9px;
        font-weight: var(--ls-font-medium);
        color: var(--ls-gray-500);
        white-space: nowrap;
      }

      /* ─── Typography ─── */
      .ds-type-list {
        display: flex;
        flex-direction: column;
        gap: var(--ls-space-2);
      }

      .ds-type-list p {
        margin: 0;
        color: var(--ls-gray-800);
      }

      /* ─── Card demo ─── */
      .ds-card-label {
        font-size: var(--ls-text-base);
        font-weight: var(--ls-font-semibold);
        color: var(--ls-gray-800);
        margin: 0 0 var(--ls-space-1);
      }

      .ds-card-desc {
        font-size: var(--ls-text-sm);
        color: var(--ls-gray-500);
        margin: 0;
        line-height: var(--ls-leading-sm);
      }

      /* ─── Badges ─── */
      .ds-badge-grid {
        display: flex;
        flex-wrap: wrap;
        gap: var(--ls-space-2);
      }

      /* ─── Icons ─── */
      .ds-icon-grid {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: var(--ls-space-4);
      }

      .ds-icon-item {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: var(--ls-space-1);
      }

      .ds-icon-label {
        font-size: 10px;
        color: var(--ls-gray-500);
        text-align: center;
      }

      /* ─── Illustrations ─── */
      .ds-illustration-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: var(--ls-space-4);
      }

      .ds-illustration-item {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: var(--ls-space-2);
        padding: var(--ls-space-3);
        background: white;
        border-radius: var(--ls-radius-md);
        border: 1px solid var(--ls-gray-200);
      }

      /* ─── Gradient demo ─── */
      .ds-gradient-demo {
        padding: var(--ls-space-6) var(--ls-space-4);
        font-size: var(--ls-text-lg);
        font-weight: var(--ls-font-semibold);
        color: var(--ls-gray-700);
        text-align: center;
        margin: 0;
      }

      /* ─── Shadows ─── */
      .ds-shadow-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: var(--ls-space-4);
      }

      .ds-shadow-item {
        background: white;
        border-radius: var(--ls-radius-md);
        padding: var(--ls-space-5);
        text-align: center;
        font-size: var(--ls-text-sm);
        font-weight: var(--ls-font-medium);
        color: var(--ls-gray-600);
      }

      /* ─── Animations ─── */
      .ds-anim-demo {
        background: white;
        border: 1.5px solid var(--ls-gray-200);
        border-radius: var(--ls-radius-md);
        padding: var(--ls-space-4);
        text-align: center;
        font-size: var(--ls-text-sm);
        font-weight: var(--ls-font-medium);
        color: var(--ls-gray-700);
      }

      .ds-pulse-dot {
        width: 16px;
        height: 16px;
        border-radius: 50%;
        background: var(--ls-success);
      }

      /* ─── Spacing ─── */
      .ds-spacing-item {
        display: flex;
        align-items: center;
        gap: var(--ls-space-3);
      }

      .ds-spacing-label {
        width: 70px;
        font-size: var(--ls-text-xs);
        font-weight: var(--ls-font-medium);
        color: var(--ls-gray-600);
        text-align: right;
        flex-shrink: 0;
      }

      .ds-spacing-bar {
        background: var(--ls-primary-200);
        border-radius: 4px;
        flex-shrink: 0;
      }

      .ds-spacing-value {
        font-size: var(--ls-text-xs);
        color: var(--ls-gray-400);
      }

      /* ─── Radius ─── */
      .ds-radius-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: var(--ls-space-3);
      }

      .ds-radius-item {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 4px;
        width: 100%;
        aspect-ratio: 1;
        background: var(--ls-primary-50);
        border: 2px solid var(--ls-primary-200);
        font-size: var(--ls-text-xs);
        font-weight: var(--ls-font-medium);
        color: var(--ls-gray-700);
      }

      .ds-radius-value {
        font-size: 10px;
        color: var(--ls-gray-400);
      }
    `,
  ],
})
export class DesignSystemPage {
  cardClickCount = signal(0);

  primaryShades = [
    { name: '50', hex: '#ECFDF5', value: '#ECFDF5', textColor: '#14532D' },
    { name: '100', hex: '#D1FAE5', value: '#D1FAE5', textColor: '#14532D' },
    { name: '200', hex: '#A7F3D0', value: '#A7F3D0', textColor: '#14532D' },
    { name: '300', hex: '#6EE7B7', value: '#6EE7B7', textColor: '#14532D' },
    { name: '400', hex: '#34D399', value: '#34D399', textColor: '#FFFFFF' },
    { name: '500', hex: '#1B7A4A', value: '#1B7A4A', textColor: '#FFFFFF' },
    { name: '600', hex: '#186B41', value: '#186B41', textColor: '#FFFFFF' },
    { name: '700', hex: '#14532D', value: '#14532D', textColor: '#FFFFFF' },
    { name: '800', hex: '#0F3D22', value: '#0F3D22', textColor: '#FFFFFF' },
    { name: '900', hex: '#0A2616', value: '#0A2616', textColor: '#FFFFFF' },
  ];

  orderStatuses = [
    'CREATED',
    'PENDING_PHARMACY',
    'ACCEPTED',
    'READY',
    'DRIVER_ASSIGNED',
    'PICKED_UP',
    'IN_DELIVERY',
    'DELIVERED',
    'CANCELLED',
    'REFUSED',
  ];

  iconNames = [
    'pharmacy',
    'prescription',
    'medicine',
    'pill',
    'delivery',
    'scooter',
    'map-pin',
    'route',
    'carte-vitale',
    'mutuelle',
    'ordonnance',
    'shopping-bag',
    'wallet',
    'star',
    'star-filled',
    'clock',
    'shield',
    'phone',
    'chat',
    'user',
    'settings',
    'notification',
    'camera',
  ];

  illustrationNames = [
    'welcome',
    'auth',
    'empty-orders',
    'empty-pharmacies',
    'success',
    'delivery-tracking',
  ];

  spacings = [
    { name: 'space-1', value: '4px' },
    { name: 'space-2', value: '8px' },
    { name: 'space-3', value: '12px' },
    { name: 'space-4', value: '16px' },
    { name: 'space-5', value: '20px' },
    { name: 'space-6', value: '24px' },
    { name: 'space-8', value: '32px' },
    { name: 'space-10', value: '40px' },
    { name: 'space-12', value: '48px' },
    { name: 'space-16', value: '64px' },
  ];

  radii = [
    { name: 'sm', value: '8px' },
    { name: 'md', value: '12px' },
    { name: 'lg', value: '16px' },
    { name: 'xl', value: '20px' },
    { name: '2xl', value: '24px' },
    { name: 'full', value: '9999px' },
  ];

  onCardClick(): void {
    this.cardClickCount.update((c) => c + 1);
  }
}
