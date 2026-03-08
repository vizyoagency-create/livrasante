import {
  Component,
  inject,
  signal,
  computed,
  OnInit,
  AfterViewInit,
  OnDestroy,
  ViewChild,
  ElementRef,
  DestroyRef,
  NgZone,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Location } from '@angular/common';
import { IonContent } from '@ionic/angular/standalone';
import { Subject, debounceTime, distinctUntilChanged, switchMap, of } from 'rxjs';
import * as L from 'leaflet';
import { IconComponent } from '@livrasante/ui';
import { PharmacyService } from '../../../core/services/pharmacy.service';
import {
  GeolocationService,
  GeoPosition,
} from '../../../core/services/geolocation.service';
import { PharmacyNearby } from '../../../core/models/pharmacy.models';
import { environment } from '../../../../environments/environment';
import { LsSpinnerComponent } from '../../../shared/components';

@Component({
  selector: 'app-pharmacy-map',
  standalone: true,
  imports: [
    IonContent,
    FormsModule,
    IconComponent,
    LsSpinnerComponent,
  ],
  template: `
    <ion-content [scrollY]="false" [fullscreen]="true">
      <div class="map-page">

        <!-- ═══ Map Container ═══ -->
        <div class="map__container" #mapContainer></div>

        <!-- ═══ Gradient Header ═══ -->
        <div class="map__header">
          <div class="header__safe-area"></div>

          <!-- Back + Title row -->
          <div class="header__top-row">
            <button class="header__back" (click)="goBack()" type="button">
              <ui-icon name="arrow-back" size="sm" />
            </button>
            <div class="header__title-group">
              <div class="header__icon-circle">
                <ui-icon name="map" size="md" />
              </div>
              <div class="header__titles">
                <h1 class="header__title">Carte des pharmacies</h1>
                <p class="header__subtitle">{{ pharmacyCount() }} pharmacie{{ pharmacyCount() !== 1 ? 's' : '' }} à proximité</p>
              </div>
            </div>
          </div>
        </div>

        <!-- ═══ Floating Search Card ═══ -->
        <div class="map__search-card">
          <div class="search-card__bar">
            <ui-icon name="search" size="sm" class="search__icon" />
            <input
              type="text"
              class="search__input"
              placeholder="Rechercher par nom ou ville..."
              [ngModel]="searchTerm()"
              (ngModelChange)="onSearchInput($event)"
              inputmode="search"
            />
            @if (searchTerm()) {
              <button class="search__clear" (click)="clearSearch()" type="button">
                <ui-icon name="close-circle" size="sm" />
              </button>
            }
          </div>
        </div>

        <!-- ═══ Pharmacy Preview Card ═══ -->
        @if (selectedPharmacy(); as pharmacy) {
          <div class="map__preview-card">
            <button class="preview__close" (click)="deselectPharmacy()" type="button">
              <ui-icon name="close-circle" size="sm" />
            </button>

            <div class="preview__header">
              <div class="preview__icon">
                <ui-icon name="pharmacy" size="sm" />
              </div>
              <div class="preview__info">
                <span class="preview__name">{{ pharmacy.name }}</span>
                <span class="preview__address">{{ pharmacy.address }}, {{ pharmacy.city }}</span>
              </div>
            </div>

            <div class="preview__meta">
              <span class="preview__distance">
                <ui-icon name="map-pin" size="sm" />
                {{ formatDistance(pharmacy.distance) }}
              </span>
              <span
                class="preview__status"
                [class.preview__status--open]="pharmacy.isOnline"
              >
                {{ pharmacy.isOnline ? 'En ligne' : 'Hors ligne' }}
              </span>
            </div>

            <div class="preview__actions">
              <button
                class="preview__btn preview__btn--primary"
                (click)="orderFromPharmacy(pharmacy)"
                type="button"
              >
                <ui-icon name="cart" size="sm" />
                <span>Commander</span>
              </button>
              <button
                class="preview__btn preview__btn--outline"
                (click)="openPharmacy(pharmacy)"
                type="button"
              >
                <ui-icon name="pharmacy" size="sm" />
                <span>Voir détails</span>
              </button>
            </div>
          </div>
        }

        <!-- ═══ Floating Locate Button ═══ -->
        <button
          class="map__locate-btn"
          [class.map__locate-btn--shifted]="!!selectedPharmacy()"
          (click)="centerOnUser()"
          type="button"
          [class.map__locate-btn--loading]="geoLoading()"
        >
          @if (geoLoading()) {
            <app-ls-spinner size="sm" />
          } @else {
            <ui-icon name="locate" size="md" />
          }
        </button>

        <!-- ═══ Bottom Sheet ═══ -->
        <div
          class="map__bottom-sheet"
          [class.map__bottom-sheet--expanded]="sheetExpanded()"
        >
          <!-- Drag handle -->
          <button class="sheet__handle-zone" (click)="toggleSheet()" type="button">
            <div class="sheet__handle"></div>
            <div class="sheet__title-row">
              <span class="sheet__title">
                @if (isLoading()) {
                  Recherche en cours...
                } @else {
                  {{ pharmacyCount() }} pharmacie{{ pharmacyCount() !== 1 ? 's' : '' }} à proximité
                }
              </span>
              <ui-icon
                name="chevron-down"
                size="sm"
                class="sheet__chevron"
                [class.sheet__chevron--up]="sheetExpanded()"
              />
            </div>
          </button>

          <!-- Loading -->
          @if (isLoading()) {
            <div class="sheet__loading">
              <app-ls-spinner size="sm" />
            </div>
          }

          <!-- List -->
          @if (!isLoading() && sheetExpanded()) {
            <div class="sheet__list" #sheetList>
              @for (pharmacy of pharmacies(); track pharmacy.id) {
                <div
                  class="sheet__item-wrapper"
                  [class.sheet__item-wrapper--active]="selectedPharmacyId() === pharmacy.id"
                  [attr.data-pharmacy-id]="pharmacy.id"
                >
                  <button
                    class="sheet__item"
                    [class.sheet__item--active]="selectedPharmacyId() === pharmacy.id"
                    (click)="selectPharmacy(pharmacy)"
                    type="button"
                  >
                    <div class="item__icon">
                      <ui-icon name="pharmacy" size="sm" />
                    </div>
                    <div class="item__info">
                      <span class="item__name">{{ pharmacy.name }}</span>
                      <span class="item__address">{{ pharmacy.address }}, {{ pharmacy.city }}</span>
                      <span class="item__distance">
                        <ui-icon name="map-pin" size="sm" />
                        {{ formatDistance(pharmacy.distance) }}
                      </span>
                    </div>
                    <div class="item__right">
                      <div
                        class="item__status"
                        [class.item__status--open]="pharmacy.isOnline"
                      ></div>
                      @if (selectedPharmacyId() === pharmacy.id) {
                        <ui-icon name="chevron-forward" size="sm" class="item__chevron" />
                      }
                    </div>
                  </button>

                  <!-- Inline actions for selected item -->
                  @if (selectedPharmacyId() === pharmacy.id) {
                    <div class="item__actions">
                      <button
                        class="item__action-btn item__action-btn--primary"
                        (click)="orderFromPharmacy(pharmacy); $event.stopPropagation()"
                        type="button"
                      >
                        <ui-icon name="cart" size="sm" />
                        <span>Commander</span>
                      </button>
                      <button
                        class="item__action-btn item__action-btn--outline"
                        (click)="openPharmacy(pharmacy); $event.stopPropagation()"
                        type="button"
                      >
                        <ui-icon name="pharmacy" size="sm" />
                        <span>Détails</span>
                      </button>
                    </div>
                  }
                </div>
              }
            </div>
          }
        </div>

      </div>
    </ion-content>
  `,
  styles: [
    `
      .map-page {
        position: relative;
        width: 100%;
        height: 100%;
      }

      /* ═══ Map Container ═══ */
      .map__container {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 1;
      }

      /* ═══ Gradient Header ═══ */
      .map__header {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        z-index: 1000;
        background: linear-gradient(135deg, #92400e, #d97706, #f59e0b);
        padding: 0 var(--ls-space-4) var(--ls-space-5);
        border-bottom-left-radius: var(--ls-radius-xl);
        border-bottom-right-radius: var(--ls-radius-xl);
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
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

      /* ═══ Floating Search Card ═══ */
      .map__search-card {
        position: absolute;
        top: calc(env(safe-area-inset-top, 0px) + 76px);
        left: var(--ls-space-4);
        right: var(--ls-space-4);
        z-index: 1001;
        padding: var(--ls-space-3) var(--ls-space-4);
        background: var(--ls-surface-elevated);
        border-radius: var(--ls-radius-lg);
        box-shadow: var(--ls-shadow-lg);
      }

      .search-card__bar {
        display: flex;
        align-items: center;
        gap: var(--ls-space-2);
        background: var(--ls-gray-50);
        border: 1px solid var(--ls-gray-200);
        border-radius: var(--ls-radius-lg);
        padding: 0 var(--ls-space-3);
      }

      .search__icon {
        color: var(--ls-gray-400);
        flex-shrink: 0;
      }

      .search__input {
        flex: 1;
        border: none;
        background: transparent;
        padding: 12px 0;
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-base);
        color: var(--ls-gray-800);
        outline: none;
        min-width: 0;
      }

      .search__input::placeholder {
        color: var(--ls-gray-400);
      }

      .search__clear {
        display: flex;
        align-items: center;
        justify-content: center;
        background: none;
        border: none;
        padding: var(--ls-space-1);
        cursor: pointer;
        color: var(--ls-gray-400);
        -webkit-tap-highlight-color: transparent;
      }

      /* ═══ Preview Card ═══ */
      .map__preview-card {
        position: absolute;
        bottom: calc(88px + var(--ls-space-4));
        left: var(--ls-space-4);
        right: var(--ls-space-4);
        z-index: 1001;
        background: var(--ls-surface-elevated);
        border-radius: var(--ls-radius-lg);
        box-shadow: var(--ls-shadow-lg);
        padding: var(--ls-space-4);
        animation: preview-slide-in 0.25s ease-out;
      }

      @keyframes preview-slide-in {
        from {
          opacity: 0;
          transform: translateY(20px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      .preview__close {
        position: absolute;
        top: var(--ls-space-2);
        right: var(--ls-space-2);
        display: flex;
        align-items: center;
        justify-content: center;
        background: none;
        border: none;
        padding: var(--ls-space-1);
        cursor: pointer;
        color: var(--ls-gray-400);
        -webkit-tap-highlight-color: transparent;
      }

      .preview__header {
        display: flex;
        align-items: center;
        gap: var(--ls-space-3);
        margin-bottom: var(--ls-space-2);
      }

      .preview__icon {
        width: 44px;
        height: 44px;
        border-radius: var(--ls-radius-md);
        background: var(--ls-tertiary-50);
        color: var(--ls-tertiary-500);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }

      .preview__info {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      .preview__name {
        font-family: var(--ls-font-family);
        font-weight: var(--ls-font-bold);
        font-size: var(--ls-text-base);
        color: var(--ls-gray-800);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        padding-right: var(--ls-space-6);
      }

      .preview__address {
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-xs);
        color: var(--ls-gray-500);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .preview__meta {
        display: flex;
        align-items: center;
        gap: var(--ls-space-3);
        padding: var(--ls-space-2) 0 var(--ls-space-3);
        border-bottom: 1px solid var(--ls-gray-100);
        margin-bottom: var(--ls-space-3);
      }

      .preview__distance {
        display: flex;
        align-items: center;
        gap: var(--ls-space-1);
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-xs);
        font-weight: var(--ls-font-medium);
        color: var(--ls-tertiary-500);
      }

      .preview__status {
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-xs);
        font-weight: var(--ls-font-semibold);
        color: var(--ls-gray-400);
        display: flex;
        align-items: center;
        gap: var(--ls-space-1);
      }

      .preview__status::before {
        content: '';
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: var(--ls-gray-300);
      }

      .preview__status--open {
        color: #10b981;
      }

      .preview__status--open::before {
        background: #10b981;
      }

      .preview__actions {
        display: flex;
        gap: var(--ls-space-3);
      }

      .preview__btn {
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: var(--ls-space-2);
        padding: var(--ls-space-3) var(--ls-space-4);
        border-radius: var(--ls-radius-lg);
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-sm);
        font-weight: var(--ls-font-semibold);
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        transition: transform var(--ls-transition-fast),
          opacity var(--ls-transition-fast);
        border: none;
      }

      .preview__btn:active {
        transform: scale(0.97);
      }

      .preview__btn--primary {
        background: linear-gradient(135deg, #d97706, #f59e0b);
        color: #ffffff;
        box-shadow: 0 2px 8px rgba(217, 119, 6, 0.3);
      }

      .preview__btn--outline {
        background: transparent;
        color: var(--ls-gray-700);
        border: 1.5px solid var(--ls-gray-200);
      }

      /* ═══ Locate Button ═══ */
      .map__locate-btn {
        position: absolute;
        right: var(--ls-space-4);
        bottom: calc(88px + var(--ls-space-4));
        z-index: 1000;
        width: 48px;
        height: 48px;
        border-radius: var(--ls-radius-full);
        background: linear-gradient(135deg, #d97706, #f59e0b);
        color: #ffffff;
        border: none;
        box-shadow: var(--ls-shadow-lg);
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        transition: transform var(--ls-transition-fast),
          bottom 0.25s ease-out;
      }

      .map__locate-btn--shifted {
        bottom: calc(88px + 180px + var(--ls-space-4));
      }

      .map__locate-btn:active {
        transform: scale(0.92);
      }

      /* ═══ Bottom Sheet ═══ */
      .map__bottom-sheet {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 1000;
        background: var(--ls-surface-elevated);
        border-top-left-radius: var(--ls-radius-2xl);
        border-top-right-radius: var(--ls-radius-2xl);
        box-shadow: 0 -4px 20px rgba(0, 0, 0, 0.15);
        max-height: 88px;
        overflow: hidden;
        transition: max-height 0.3s ease;
      }

      .map__bottom-sheet--expanded {
        max-height: 55vh;
      }

      .sheet__handle-zone {
        display: block;
        width: 100%;
        padding: var(--ls-space-2) var(--ls-space-4) var(--ls-space-3);
        background: transparent;
        border: none;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        text-align: left;
        font-family: var(--ls-font-family);
      }

      .sheet__handle {
        width: 40px;
        height: 4px;
        background: var(--ls-gray-300);
        border-radius: var(--ls-radius-full);
        margin: 0 auto var(--ls-space-2);
      }

      .sheet__title-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
      }

      .sheet__title {
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-sm);
        font-weight: var(--ls-font-semibold);
        color: var(--ls-gray-700);
      }

      .sheet__chevron {
        color: var(--ls-gray-400);
        transition: transform 0.3s ease;
      }

      .sheet__chevron--up {
        transform: rotate(180deg);
      }

      .sheet__loading {
        display: flex;
        justify-content: center;
        padding: var(--ls-space-4);
      }

      .sheet__list {
        overflow-y: auto;
        max-height: calc(55vh - 88px);
        padding: 0 var(--ls-space-4) calc(env(safe-area-inset-bottom, 0px) + var(--ls-space-4));
      }

      /* ─── List Items ─── */
      .sheet__item-wrapper {
        border-bottom: 1px solid var(--ls-gray-100);
      }

      .sheet__item-wrapper:last-child {
        border-bottom: none;
      }

      .sheet__item {
        display: flex;
        align-items: center;
        gap: var(--ls-space-3);
        width: 100%;
        padding: var(--ls-space-3);
        border: none;
        background: transparent;
        border-radius: var(--ls-radius-md);
        text-align: left;
        font-family: var(--ls-font-family);
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        transition: background var(--ls-transition-fast);
      }

      .sheet__item:active {
        background: var(--ls-gray-50);
      }

      .sheet__item--active {
        background: var(--ls-tertiary-50);
      }

      .item__icon {
        width: 40px;
        height: 40px;
        border-radius: var(--ls-radius-md);
        background: var(--ls-tertiary-50);
        color: var(--ls-tertiary-500);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }

      .sheet__item--active .item__icon {
        background: var(--ls-tertiary-500);
        color: #ffffff;
      }

      .item__info {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      .item__name {
        font-weight: var(--ls-font-semibold);
        font-size: var(--ls-text-sm);
        color: var(--ls-gray-800);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .item__address {
        font-size: var(--ls-text-xs);
        color: var(--ls-gray-500);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .item__distance {
        display: flex;
        align-items: center;
        gap: var(--ls-space-1);
        font-size: var(--ls-text-xs);
        color: var(--ls-tertiary-500);
        font-weight: var(--ls-font-medium);
      }

      .item__right {
        display: flex;
        align-items: center;
        gap: var(--ls-space-2);
        flex-shrink: 0;
      }

      .item__status {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: var(--ls-gray-300);
        flex-shrink: 0;
      }

      .item__status--open {
        background: #10b981;
      }

      .item__chevron {
        color: var(--ls-tertiary-500);
      }

      /* ─── Inline Actions ─── */
      .item__actions {
        display: flex;
        gap: var(--ls-space-2);
        padding: 0 var(--ls-space-3) var(--ls-space-3);
        animation: actions-slide-in 0.2s ease-out;
      }

      @keyframes actions-slide-in {
        from {
          opacity: 0;
          max-height: 0;
          padding-bottom: 0;
        }
        to {
          opacity: 1;
          max-height: 48px;
          padding-bottom: var(--ls-space-3);
        }
      }

      .item__action-btn {
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: var(--ls-space-1);
        padding: var(--ls-space-2) var(--ls-space-3);
        border-radius: var(--ls-radius-md);
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-xs);
        font-weight: var(--ls-font-semibold);
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        transition: transform var(--ls-transition-fast);
        border: none;
      }

      .item__action-btn:active {
        transform: scale(0.96);
      }

      .item__action-btn--primary {
        background: linear-gradient(135deg, #d97706, #f59e0b);
        color: #ffffff;
      }

      .item__action-btn--outline {
        background: transparent;
        color: var(--ls-gray-600);
        border: 1.5px solid var(--ls-gray-200);
      }

      /* ═══ Dark Mode ═══ */
      @media (prefers-color-scheme: dark) {
        .map__header {
          background: linear-gradient(135deg, #78350f, #92400e, #d97706);
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
        }

        .map__search-card {
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
        }

        .search-card__bar {
          background: var(--ls-surface-elevated);
          border-color: rgba(255, 255, 255, 0.08);
        }

        .search__input {
          color: var(--ls-gray-100);
        }

        .map__preview-card {
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
        }

        .preview__name {
          color: var(--ls-gray-100);
        }

        .preview__address {
          color: var(--ls-gray-400);
        }

        .preview__meta {
          border-bottom-color: rgba(255, 255, 255, 0.06);
        }

        .preview__icon {
          background: rgba(217, 119, 6, 0.15);
        }

        .preview__btn--outline {
          color: var(--ls-gray-300);
          border-color: rgba(255, 255, 255, 0.12);
        }

        .map__bottom-sheet {
          box-shadow: 0 -4px 20px rgba(0, 0, 0, 0.4);
        }

        .sheet__handle {
          background: var(--ls-gray-600);
        }

        .sheet__title {
          color: var(--ls-gray-300);
        }

        .sheet__item-wrapper {
          border-bottom-color: rgba(255, 255, 255, 0.06);
        }

        .sheet__item:active {
          background: rgba(255, 255, 255, 0.05);
        }

        .sheet__item--active {
          background: rgba(217, 119, 6, 0.15);
        }

        .item__icon {
          background: rgba(217, 119, 6, 0.15);
        }

        .sheet__item--active .item__icon {
          background: var(--ls-tertiary-500);
        }

        .item__name {
          color: var(--ls-gray-100);
        }

        .item__address {
          color: var(--ls-gray-400);
        }

        .item__action-btn--outline {
          color: var(--ls-gray-300);
          border-color: rgba(255, 255, 255, 0.12);
        }
      }
    `,
  ],
})
export class PharmacyMapPage implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('mapContainer') mapContainer!: ElementRef<HTMLDivElement>;
  @ViewChild('sheetList') sheetList?: ElementRef<HTMLDivElement>;

  // ─── Dependencies ──────────────────────────────────────
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly ngZone = inject(NgZone);
  private readonly pharmacyService = inject(PharmacyService);
  private readonly geoService = inject(GeolocationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly searchSubject = new Subject<string>();

  // ─── Signals ───────────────────────────────────────────
  readonly pharmacies = this.pharmacyService.pharmacies;
  readonly position = this.geoService.position;
  readonly geoLoading = this.geoService.isLoading;
  readonly isLoading = signal(false);
  readonly searchTerm = signal('');
  readonly radiusKm = signal(5);
  readonly pharmacyCount = computed(() => this.pharmacies().length);
  readonly sheetExpanded = signal(false);
  readonly selectedPharmacy = signal<PharmacyNearby | null>(null);
  readonly selectedPharmacyId = computed(() => this.selectedPharmacy()?.id ?? null);

  // ─── Map State ─────────────────────────────────────────
  private map: L.Map | null = null;
  private userMarker: L.Marker | null = null;
  private readonly markers = new Map<string, L.Marker>();

  // ─── Map Lifecycle ─────────────────────────────────────

  ngOnInit(): void {
    this.searchSubject
      .pipe(
        debounceTime(400),
        distinctUntilChanged(),
        switchMap((term) => {
          const pos = this.position();
          if (!pos) return of([]);
          return this.pharmacyService.findNearby(pos.lat, pos.lng, {
            radius: this.radiusKm() * 1000,
            search: term || undefined,
          });
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.isLoading.set(false);
        this.updateMarkers(this.pharmacies());
        // Auto-expand sheet when search results arrive
        if (this.searchTerm()) {
          this.sheetExpanded.set(true);
        }
      });
  }

  async ngAfterViewInit(): Promise<void> {
    await this.waitForContainer();
    this.initMap();
    await this.requestLocation();
  }

  ngOnDestroy(): void {
    const map = this.map;
    if (map) {
      map.remove();
      this.map = null;
    }
  }

  // ─── Search ────────────────────────────────────────────

  onSearchInput(value: string): void {
    this.searchTerm.set(value);
    this.isLoading.set(true);
    this.searchSubject.next(value);
  }

  clearSearch(): void {
    this.searchTerm.set('');
    this.searchSubject.next('');
  }

  // ─── Navigation ────────────────────────────────────────

  goBack(): void {
    this.location.back();
  }

  openPharmacy(pharmacy: PharmacyNearby): void {
    this.router.navigate(['/client/pharmacy', pharmacy.id]);
  }

  orderFromPharmacy(pharmacy: PharmacyNearby): void {
    this.router.navigate(['/client/order/new'], {
      queryParams: { pharmacyId: pharmacy.id },
    });
  }

  // ─── Selection & Map Interaction ───────────────────────

  toggleSheet(): void {
    this.sheetExpanded.update((v) => !v);
    setTimeout(() => {
      this.ngZone.runOutsideAngular(() => {
        const map = this.map;
        if (map) {
          map.invalidateSize();
        }
      });
    }, 350);
  }

  selectPharmacy(pharmacy: PharmacyNearby): void {
    const previous = this.selectedPharmacy();
    this.selectedPharmacy.set(pharmacy);

    // Update previous marker icon
    if (previous) {
      const prevMarker = this.markers.get(previous.id);
      if (prevMarker) {
        prevMarker.setIcon(this.createPharmacyIcon(false));
        prevMarker.setZIndexOffset(0);
      }
    }

    // Update selected marker icon
    const newMarker = this.markers.get(pharmacy.id);
    if (newMarker) {
      newMarker.setIcon(this.createPharmacyIcon(true));
      newMarker.setZIndexOffset(500);
    }

    // Fly to pharmacy
    this.ngZone.runOutsideAngular(() => {
      const map = this.map;
      if (map) {
        map.flyTo([pharmacy.lat, pharmacy.lng], 16, { duration: 0.8 });
      }
    });

    // Scroll to selected item in sheet list
    this.scrollToSelectedItem(pharmacy.id);
  }

  deselectPharmacy(): void {
    const previous = this.selectedPharmacy();
    if (previous) {
      const prevMarker = this.markers.get(previous.id);
      if (prevMarker) {
        prevMarker.setIcon(this.createPharmacyIcon(false));
        prevMarker.setZIndexOffset(0);
      }
    }
    this.selectedPharmacy.set(null);
  }

  centerOnUser(): void {
    const pos = this.position();
    if (pos) {
      this.ngZone.runOutsideAngular(() => {
        const map = this.map;
        if (map) {
          map.flyTo([pos.lat, pos.lng], 14, { duration: 0.8 });
        }
      });
    }
  }

  formatDistance(meters: number): string {
    return this.pharmacyService.formatDistance(meters);
  }

  // ─── Map Initialization ────────────────────────────────

  private initMap(): void {
    this.ngZone.runOutsideAngular(() => {
      const defaultPos = environment.defaultDevPosition;
      const center: [number, number] = defaultPos
        ? [defaultPos.lat, defaultPos.lng]
        : [48.8566, 2.3522];

      this.map = L.map(this.mapContainer.nativeElement, {
        center,
        zoom: 14,
        zoomControl: false,
        attributionControl: false,
      });

      const tileUrl = this.getTileUrl();
      L.tileLayer(tileUrl, { maxZoom: 19 }).addTo(this.map);

      // Re-add attribution in bottom-right
      L.control
        .attribution({ position: 'bottomright', prefix: false })
        .addAttribution('&copy; <a href="https://osm.org/copyright">OSM</a>')
        .addTo(this.map);

      // Deselect pharmacy when clicking on the map background
      this.map.on('click', () => {
        this.ngZone.run(() => {
          this.deselectPharmacy();
        });
      });
    });
  }

  private getTileUrl(): string {
    const prefersDark = window.matchMedia(
      '(prefers-color-scheme: dark)',
    ).matches;
    return prefersDark
      ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
      : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
  }

  // ─── Location & Data Loading ───────────────────────────

  private async requestLocation(): Promise<void> {
    const pos = await this.geoService.getCurrentPosition();
    if (pos) {
      this.onPositionReady(pos);
    } else {
      const devPos = environment.defaultDevPosition;
      if (devPos) {
        this.geoService.setManualPosition(devPos.lat, devPos.lng);
        this.onPositionReady(devPos);
      }
    }
  }

  private onPositionReady(pos: GeoPosition): void {
    // Center map on user position
    this.ngZone.runOutsideAngular(() => {
      const map = this.map;
      if (map) {
        map.setView([pos.lat, pos.lng], 14);
        this.addUserMarker(pos);
      }
    });

    // Load pharmacies & auto-select closest one
    this.loadPharmacies(pos, true);
  }

  private addUserMarker(pos: GeoPosition): void {
    const map = this.map;
    if (!map) return;

    if (this.userMarker) {
      this.userMarker.remove();
    }

    this.userMarker = L.marker([pos.lat, pos.lng], {
      icon: this.createUserIcon(),
      zIndexOffset: 1000,
    }).addTo(map);
  }

  private loadPharmacies(pos: GeoPosition, autoSelect = false): void {
    this.isLoading.set(true);
    this.pharmacyService
      .findNearby(pos.lat, pos.lng, {
        radius: this.radiusKm() * 1000,
        search: this.searchTerm() || undefined,
      })
      .subscribe({
        next: (pharmacies) => {
          this.isLoading.set(false);
          this.updateMarkers(pharmacies);

          // Auto-select closest pharmacy on initial load
          if (autoSelect && pharmacies.length > 0) {
            this.selectPharmacy(pharmacies[0]);
            this.sheetExpanded.set(true);
          }
        },
        error: () => this.isLoading.set(false),
      });
  }

  // ─── Marker Management ─────────────────────────────────

  private updateMarkers(pharmacies: PharmacyNearby[]): void {
    this.ngZone.runOutsideAngular(() => {
      const map = this.map;
      if (!map) return;

      // Remove old markers
      this.markers.forEach((m) => m.remove());
      this.markers.clear();

      pharmacies.forEach((pharmacy) => {
        const isSelected = this.selectedPharmacyId() === pharmacy.id;
        const marker = L.marker([pharmacy.lat, pharmacy.lng], {
          icon: this.createPharmacyIcon(isSelected),
          zIndexOffset: isSelected ? 500 : 0,
        });

        marker.on('click', () => {
          this.ngZone.run(() => {
            this.selectPharmacy(pharmacy);
            if (!this.sheetExpanded()) {
              this.sheetExpanded.set(true);
            }
          });
        });

        marker.addTo(map);
        this.markers.set(pharmacy.id, marker);
      });
    });
  }

  private createPharmacyIcon(isSelected: boolean): L.DivIcon {
    const size = isSelected ? 50 : 36;
    const svgSize = isSelected ? 24 : 18;
    const shadow = isSelected
      ? '0 4px 16px rgba(217,119,6,0.6)'
      : '0 2px 8px rgba(0,0,0,0.15)';

    const pulseStyle = isSelected
      ? 'animation: marker-pulse 2s ease-in-out infinite;'
      : '';

    const keyframes = isSelected
      ? `<style>
          @keyframes marker-pulse {
            0%, 100% { box-shadow: ${shadow}, 0 0 0 0 rgba(217,119,6,0.35); }
            50% { box-shadow: ${shadow}, 0 0 0 14px rgba(217,119,6,0); }
          }
        </style>`
      : '';

    // Pharmacy double-cross logo colors
    const outlineColor = isSelected ? 'rgba(255,255,255,0.5)' : '#334155';
    const fillColor = isSelected ? '#ffffff' : '#8bc34a';
    const arcColor = isSelected ? 'rgba(255,255,255,0.5)' : '#334155';
    const sw = isSelected ? '2' : '1.8';

    return L.divIcon({
      html: `
        ${keyframes}
        <div style="
          width:${size}px; height:${size}px;
          background:${isSelected ? '#d97706' : '#ffffff'};
          border:2.5px solid #d97706;
          border-radius:50% 50% 50% 0;
          transform:rotate(-45deg);
          box-shadow:${shadow};
          display:flex; align-items:center; justify-content:center;
          transition: all 0.2s ease;
          ${pulseStyle}
        ">
          <svg style="transform:rotate(45deg);" width="${svgSize}" height="${svgSize}" viewBox="0 0 24 24" fill="none">
            <path d="M11 2h4v4h4v4h-4v4h-4v-4H7V6h4z" stroke="${outlineColor}" stroke-width="${sw}" stroke-linejoin="round" fill="none"/>
            <path d="M10 8c0.5-2 1.5-4 5-6" stroke="${arcColor}" stroke-width="${sw}" stroke-linecap="round"/>
            <path d="M6 8h4v4h4v4h-4v4H6v-4H2v-4h4z" fill="${fillColor}"/>
          </svg>
        </div>
      `,
      className: '',
      iconSize: [size, size],
      iconAnchor: [size / 2, size],
      popupAnchor: [0, -size],
    });
  }

  private createUserIcon(): L.DivIcon {
    return L.divIcon({
      html: `
        <div style="
          width:16px; height:16px;
          background:#2563EB;
          border:3px solid #ffffff;
          border-radius:50%;
          box-shadow: 0 0 0 4px rgba(37,99,235,0.25), 0 2px 6px rgba(0,0,0,0.2);
        "></div>
      `,
      className: '',
      iconSize: [16, 16],
      iconAnchor: [8, 8],
    });
  }

  // ─── UI Helpers ────────────────────────────────────────

  private scrollToSelectedItem(pharmacyId: string): void {
    setTimeout(() => {
      const listEl = this.sheetList?.nativeElement;
      if (!listEl) return;
      const itemEl = listEl.querySelector(`[data-pharmacy-id="${pharmacyId}"]`);
      if (itemEl) {
        itemEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }, 100);
  }

  private waitForContainer(): Promise<void> {
    return new Promise((resolve) => {
      const check = (): void => {
        const el = this.mapContainer.nativeElement;
        if (el.clientHeight > 0) {
          resolve();
        } else {
          requestAnimationFrame(check);
        }
      };
      requestAnimationFrame(check);
    });
  }
}
