import { Component, inject, signal } from '@angular/core';
import { Location } from '@angular/common';
import { IconComponent } from '@livrasante/ui';
import { LsPageComponent } from '../../../shared/components';

interface TeleconsultPartner {
  id: string;
  name: string;
  hours: string;
  description: string;
  brandColor: string;
  initials: string;
  url: string;
  logo?: string;
}

const PARTNERS: TeleconsultPartner[] = [
  {
    id: 'doctolib',
    name: 'Doctolib',
    hours: '7j/7 • 6h-23h',
    description:
      'Consultation remboursable. Carte Vitale et mutuelle acceptées.',
    brandColor: '#0596DE',
    initials: 'Do',
    url: 'https://play.google.com/store/apps/details?id=fr.doctolib.www',
    logo: 'assets/partners/doctolib.png',
  },
  {
    id: 'qare',
    name: 'Qare',
    hours: '7j/7 • 6h-23h',
    description:
      'Consultation remboursable. Médecin en moins de 5 minutes.',
    brandColor: '#00BFA6',
    initials: 'Qa',
    url: 'https://play.google.com/store/apps/details?id=com.karmamobile',
    logo: 'assets/partners/qare.png',
  },
  {
    id: 'livi',
    name: 'LIVI',
    hours: '7j/7 • 7h-22h',
    description:
      'Consultation remboursable. Ordonnance délivrée en ligne.',
    brandColor: '#1A1A2E',
    initials: 'Li',
    url: 'https://play.google.com/store/apps/details?id=health.livi.android',
    logo: 'assets/partners/livi.png',
  },
  {
    id: 'maiia',
    name: 'MAIIA',
    hours: '7j/7 • 8h-20h',
    description:
      'Téléconsultation remboursable par la Sécurité Sociale.',
    brandColor: '#6C3DB1',
    initials: 'Ma',
    url: 'https://play.google.com/store/apps/details?id=com.cegedim.maiia.patient',
    logo: 'assets/partners/maiia.png',
  },
  {
    id: 'sos-medecins',
    name: 'SOS Médecins',
    hours: '7j/7 • 24h/24',
    description: 'Urgences médicales. Disponible jour et nuit.',
    brandColor: '#E53E3E',
    initials: 'SO',
    url: 'https://www.sosmedecins.com/',
    logo: 'assets/partners/sos-medecins.png',
  },
  {
    id: 'urgence-docteurs',
    name: 'Urgence Docteurs',
    hours: '7j/7 • 24h/24',
    description: 'Médecin urgent à domicile ou par téléphone.',
    brandColor: '#DD6B20',
    initials: 'UD',
    url: 'https://play.google.com/store/apps/details?id=com.app.urgencedocteurs',
    logo: 'assets/partners/urgence-docteurs.png',
  },
  {
    id: 'zava',
    name: 'ZAVA',
    hours: '7j/7 • 8h-20h',
    description:
      'Traitement en ligne. Ordonnance et livraison rapide.',
    brandColor: '#2B6CB0',
    initials: 'Za',
    url: 'https://www.zavamed.com/fr',
    logo: 'assets/partners/zava.svg',
  },
];

@Component({
  selector: 'app-teleconsultation',
  standalone: true,
  imports: [IconComponent, LsPageComponent],
  template: `
    <app-ls-page>
      <div class="teleconsult-page">
        <!-- ═══ Gradient Header ═══ -->
        <div class="page__header">
          <div class="header__safe-area"></div>

          <!-- Back + Title row -->
          <div class="header__top-row">
            <button class="header__back" (click)="goBack()" type="button">
              <ui-icon name="arrow-back" size="sm" />
            </button>
            <div class="header__title-group">
              <div class="header__icon-circle">
                <ui-icon name="teleconsult" size="md" />
              </div>
              <div class="header__titles">
                <h1 class="header__title">Téléconsulter un médecin</h1>
                <p class="header__subtitle">Nos partenaires de confiance</p>
              </div>
            </div>
          </div>
        </div>

        <!-- ═══ Tagline Banner ═══ -->
        <div class="page__tagline-banner">
          <div class="tagline__icon">
            <ui-icon name="shield" size="sm" />
          </div>
          <p class="tagline__text">
            Choisissez parmi nos partenaires de téléconsultation
          </p>
        </div>

        <!-- ═══ Partner List ═══ -->
        <div class="page__list">
          @for (partner of partners(); track partner.id; let i = $index) {
            <button
              class="partner-card"
              type="button"
              [style.animation-delay]="i * 60 + 'ms'"
              (click)="openPartner(partner.url)"
            >
              <!-- Brand accent bar -->
              <div class="card__accent" [style.background]="partner.brandColor"></div>

              <!-- Logo -->
              <div class="card__logo-wrapper">
                <div
                  class="card__logo"
                  [style.background]="partner.logo ? 'var(--ls-surface-elevated)' : partner.brandColor"
                >
                  @if (partner.logo) {
                    <img
                      [src]="partner.logo"
                      [alt]="partner.name"
                      class="card__logo-img"
                    />
                  } @else {
                    <span class="card__initials">{{ partner.initials }}</span>
                  }
                </div>
              </div>

              <!-- Info -->
              <div class="card__info">
                <h3 class="card__name">{{ partner.name }}</h3>
                <div class="card__detail">
                  <ui-icon name="clock" size="sm" />
                  <span>{{ partner.hours }}</span>
                </div>
                <div class="card__detail">
                  <ui-icon name="euro" size="sm" />
                  <span>{{ partner.description }}</span>
                </div>
              </div>

              <!-- Chevron -->
              <div class="card__chevron">
                <ui-icon name="chevron-forward" size="sm" />
              </div>
            </button>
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

      .teleconsult-page {
        min-height: 100%;
        padding-bottom: var(--ls-space-10);
      }

      /* ═══ Gradient Header ═══ */
      .page__header {
        background: linear-gradient(135deg, #1e40af, #3b82f6, #60a5fa);
        padding: 0 var(--ls-space-4) var(--ls-space-5);
        position: relative;
        border-bottom-left-radius: var(--ls-radius-xl);
        border-bottom-right-radius: var(--ls-radius-xl);
      }

      .header__safe-area {
        height: env(safe-area-inset-top, 0px);
      }

      /* ─── Back + Title Row ─── */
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

      /* ─── Tagline Banner ─── */
      .page__tagline-banner {
        display: flex;
        align-items: center;
        gap: var(--ls-space-3);
        margin: calc(-1 * var(--ls-space-3)) var(--ls-space-4) 0;
        padding: var(--ls-space-3) var(--ls-space-4);
        background: var(--ls-surface-elevated);
        border-radius: var(--ls-radius-lg);
        box-shadow: var(--ls-shadow-lg);
        position: relative;
        z-index: 1;
      }

      .tagline__icon {
        width: 36px;
        height: 36px;
        border-radius: 50%;
        background: var(--ls-secondary-50);
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--ls-secondary-500);
        flex-shrink: 0;
      }

      .tagline__text {
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-sm);
        font-weight: var(--ls-font-medium);
        color: var(--ls-gray-600);
        margin: 0;
        line-height: var(--ls-leading-base);
      }

      /* ═══ Partner List ═══ */
      .page__list {
        display: flex;
        flex-direction: column;
        gap: var(--ls-space-3);
        padding: var(--ls-space-4) var(--ls-space-4) 0;
      }

      /* ─── Partner Card ─── */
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

      .partner-card {
        width: 100%;
        display: flex;
        align-items: center;
        gap: var(--ls-space-3);
        background: var(--ls-surface-elevated);
        border-radius: var(--ls-radius-lg);
        box-shadow: var(--ls-shadow-card);
        border: 1px solid var(--ls-gray-100);
        padding: var(--ls-space-4) var(--ls-space-3) var(--ls-space-4) 0;
        text-align: left;
        font-family: var(--ls-font-family);
        cursor: pointer;
        position: relative;
        overflow: hidden;
        animation: card-slide-up 0.4s ease-out both;
        transition: box-shadow var(--ls-transition-fast),
          transform var(--ls-transition-fast);
        -webkit-tap-highlight-color: transparent;
      }

      .partner-card:active {
        transform: scale(0.98);
        box-shadow: var(--ls-shadow-md);
      }

      /* Brand accent bar */
      .card__accent {
        width: 4px;
        align-self: stretch;
        border-radius: 0 4px 4px 0;
        flex-shrink: 0;
      }

      /* Logo */
      .card__logo-wrapper {
        flex-shrink: 0;
      }

      .card__logo {
        width: 56px;
        height: 56px;
        border-radius: var(--ls-radius-lg);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        overflow: hidden;
        border: 1px solid var(--ls-gray-100);
      }

      .card__logo-img {
        width: 80%;
        height: 80%;
        object-fit: contain;
      }

      .card__initials {
        font-family: 'Montserrat', 'Inter', sans-serif;
        font-weight: 800;
        font-size: var(--ls-text-base);
        color: #ffffff;
        letter-spacing: 0.02em;
      }

      /* Info */
      .card__info {
        flex: 1;
        min-width: 0;
      }

      .card__name {
        font-family: 'Montserrat', 'Inter', sans-serif;
        font-weight: var(--ls-font-bold);
        font-size: var(--ls-text-base);
        color: var(--ls-gray-800);
        margin: 0 0 var(--ls-space-1);
        text-transform: uppercase;
        letter-spacing: 0.03em;
      }

      .card__detail {
        display: flex;
        align-items: flex-start;
        gap: var(--ls-space-2);
        font-size: var(--ls-text-xs);
        color: var(--ls-gray-500);
        margin-top: var(--ls-space-1);
        line-height: var(--ls-leading-sm);
      }

      .card__detail ui-icon {
        color: var(--ls-secondary-500);
        flex-shrink: 0;
        margin-top: 1px;
      }

      /* Chevron */
      .card__chevron {
        flex-shrink: 0;
        color: var(--ls-gray-300);
        display: flex;
        align-items: center;
      }

      /* ─── Dark Mode ─── */
      @media (prefers-color-scheme: dark) {
        .page__header {
          background: linear-gradient(135deg, #1e3a5f, #1e40af, #2563eb);
        }

        .page__tagline-banner {
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
        }

        .tagline__icon {
          background: rgba(37, 99, 235, 0.15);
          color: var(--ls-secondary-400);
        }

        .tagline__text {
          color: var(--ls-gray-400);
        }

        .partner-card {
          border-color: rgba(255, 255, 255, 0.08);
        }

        .card__logo {
          border-color: rgba(255, 255, 255, 0.06);
        }

        .card__name {
          color: var(--ls-gray-100);
        }

        .card__chevron {
          color: var(--ls-gray-600);
        }

        .card__logo-img {
          filter: brightness(0.9);
        }
      }
    `,
  ],
})
export class TeleconsultationPage {
  private readonly location = inject(Location);

  readonly partners = signal(PARTNERS);

  goBack(): void {
    this.location.back();
  }

  openPartner(url: string): void {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}
