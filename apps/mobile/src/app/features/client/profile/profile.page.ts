import { Component, inject, signal, computed, OnInit, ViewChild, ElementRef } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonContent,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonBackButton,
  IonButtons,
  IonIcon,
  IonSpinner,
  ModalController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  personOutline,
  locationOutline,
  documentTextOutline,
  logOutOutline,
  createOutline,
  trashOutline,
  addOutline,
  checkmarkCircleOutline,
  starOutline,
  star,
  callOutline,
  mailOutline,
  chevronForwardOutline,
  shieldCheckmarkOutline,
  cardOutline,
  cameraOutline,
  moonOutline,
  sunnyOutline,
} from 'ionicons/icons';
import { IllustrationComponent } from '@livrasante/ui';
import { AuthService } from '../../../core/services/auth.service';
import { ClientService } from '../../../core/services/client.service';
import { ApiService } from '../../../core/services/api.service';
import { Address } from '../../../core/models/client.models';
import { AddressFormComponent } from './address-form.component';
import { DocumentUploadComponent } from '../../../shared/components/document-upload.component';

@Component({
  selector: 'app-client-profile',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    IonContent,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonBackButton,
    IonButtons,
    IonIcon,
    IonSpinner,
    DocumentUploadComponent,
    IllustrationComponent,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/client/home"></ion-back-button>
        </ion-buttons>
        <ion-title>Mon profil</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content [fullscreen]="true">
      @if (isLoading()) {
        <div class="loading-container">
          <ion-spinner name="crescent" color="primary"></ion-spinner>
        </div>
      } @else if (profile()) {
        <div class="profile-content">
          <!-- Avatar & Name -->
          <div class="profile-header">
            <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
            <div class="avatar-container" (click)="triggerAvatarUpload()">
              @if (isUploadingAvatar()) {
                <div class="avatar avatar--loading">
                  <ion-spinner name="crescent"></ion-spinner>
                </div>
              } @else if (profile()!.profilePictureSignedUrl) {
                <img
                  class="avatar-img"
                  [src]="profile()!.profilePictureSignedUrl"
                  alt="Photo de profil"
                />
              } @else if (profile()!.gender === 'MALE' || profile()!.gender === 'FEMALE') {
                <div class="avatar-illustration">
                  <ui-illustration
                    [name]="profile()!.gender === 'MALE' ? 'avatar-male' : 'avatar-female'"
                    size="sm"
                  />
                </div>
              } @else {
                <div class="avatar">
                  <span>{{ getInitials() }}</span>
                </div>
              }
              <div class="avatar-camera">
                <ion-icon name="camera-outline"></ion-icon>
              </div>
              <input
                #avatarInput
                type="file"
                accept="image/jpeg,image/png"
                class="file-input"
                (change)="onAvatarSelected($event)"
              />
            </div>
            <h2>{{ profile()!.firstName }} {{ profile()!.lastName }}</h2>
            <p class="email">{{ profile()!.user.email }}</p>
          </div>

          <!-- Personal Info Section -->
          <section class="profile-section">
            <div class="section-header">
              <ion-icon name="person-outline"></ion-icon>
              <h3>Informations personnelles</h3>
              @if (!isEditing()) {
                <button class="edit-btn" (click)="startEditing()">
                  <ion-icon name="create-outline"></ion-icon>
                </button>
              }
            </div>

            @if (isEditing()) {
              <form [formGroup]="profileForm" (ngSubmit)="saveProfile()" class="edit-form">
                <div class="form-field">
                  <label class="field-label" for="profile-firstName">Prénom</label>
                  <div class="input-wrapper">
                    <input
                      id="profile-firstName"
                      type="text"
                      formControlName="firstName"
                      placeholder="Votre prénom"
                    />
                  </div>
                </div>
                <div class="form-field">
                  <label class="field-label" for="profile-lastName">Nom</label>
                  <div class="input-wrapper">
                    <input
                      id="profile-lastName"
                      type="text"
                      formControlName="lastName"
                      placeholder="Votre nom"
                    />
                  </div>
                </div>
                <div class="form-field">
                  <label class="field-label" for="profile-phone">Téléphone</label>
                  <div class="input-wrapper">
                    <input
                      id="profile-phone"
                      type="tel"
                      formControlName="phone"
                      placeholder="+33 6 12 34 56 78"
                      inputmode="tel"
                    />
                  </div>
                </div>
                <div class="form-field">
                  <label class="field-label" for="profile-gender">Genre</label>
                  <div class="input-wrapper select-wrapper">
                    <select id="profile-gender" formControlName="gender">
                      <option value="">Non renseigné</option>
                      <option value="MALE">Homme</option>
                      <option value="FEMALE">Femme</option>
                      <option value="OTHER">Autre</option>
                    </select>
                  </div>
                </div>
                <div class="form-actions">
                  <button type="button" class="btn-secondary" (click)="cancelEditing()">
                    Annuler
                  </button>
                  <button
                    type="submit"
                    class="btn-primary"
                    [disabled]="profileForm.invalid || isSaving()"
                  >
                    @if (isSaving()) {
                      <ion-spinner name="crescent"></ion-spinner>
                    } @else {
                      Enregistrer
                    }
                  </button>
                </div>
              </form>
            } @else {
              <div class="info-list">
                <div class="info-item">
                  <ion-icon name="person-outline"></ion-icon>
                  <div>
                    <span class="info-label">Prénom</span>
                    <span class="info-value">{{ profile()!.firstName }}</span>
                  </div>
                </div>
                <div class="info-item">
                  <ion-icon name="person-outline"></ion-icon>
                  <div>
                    <span class="info-label">Nom</span>
                    <span class="info-value">{{ profile()!.lastName }}</span>
                  </div>
                </div>
                <div class="info-item">
                  <ion-icon name="mail-outline"></ion-icon>
                  <div>
                    <span class="info-label">Email</span>
                    <span class="info-value">{{ profile()!.user.email }}</span>
                  </div>
                </div>
                <div class="info-item">
                  <ion-icon name="call-outline"></ion-icon>
                  <div>
                    <span class="info-label">Téléphone</span>
                    <span class="info-value">{{ profile()!.user.phone || 'Non renseigné' }}</span>
                  </div>
                </div>
                <div class="info-item">
                  <ion-icon name="person-outline"></ion-icon>
                  <div>
                    <span class="info-label">Genre</span>
                    <span class="info-value">{{ getGenderLabel(profile()!.gender) }}</span>
                  </div>
                </div>
              </div>
            }
          </section>

          <!-- Addresses Section -->
          <section class="profile-section">
            <div class="section-header">
              <ion-icon name="location-outline"></ion-icon>
              <h3>Mes adresses</h3>
              <button class="edit-btn" (click)="openAddressForm()">
                <ion-icon name="add-outline"></ion-icon>
              </button>
            </div>

            @if (addresses().length === 0) {
              <div class="empty-state">
                <ion-icon name="location-outline"></ion-icon>
                <p>Aucune adresse enregistrée</p>
                <button class="btn-outline" (click)="openAddressForm()">
                  Ajouter une adresse
                </button>
              </div>
            } @else {
              <div class="address-list">
                @for (address of addresses(); track address.id) {
                  <div class="address-card" [class.default]="address.isDefault">
                    <div class="address-info">
                      <div class="address-label">
                        @if (address.isDefault) {
                          <ion-icon name="star" color="warning"></ion-icon>
                        }
                        <strong>{{ address.label }}</strong>
                      </div>
                      <p class="address-detail">{{ address.street }}</p>
                      <p class="address-detail">{{ address.postalCode }} {{ address.city }}</p>
                    </div>
                    <div class="address-actions">
                      <button class="icon-btn" (click)="openAddressForm(address)">
                        <ion-icon name="create-outline"></ion-icon>
                      </button>
                      <button class="icon-btn danger" (click)="deleteAddress(address)">
                        <ion-icon name="trash-outline"></ion-icon>
                      </button>
                    </div>
                  </div>
                }
              </div>
            }
          </section>

          <!-- Documents Section -->
          <section class="profile-section">
            <div class="section-header">
              <ion-icon name="document-text-outline"></ion-icon>
              <h3>Documents de santé</h3>
            </div>

            <div class="doc-info-banner">
              <ion-icon name="shield-checkmark-outline"></ion-icon>
              <p>
                Depuis juin 2025, la Carte Vitale est obligatoire pour le tiers payant en pharmacie.
                Ajoutez vos documents ici pour pré-remplir vos futures commandes.
              </p>
            </div>

            <div class="documents-grid">
              <div class="doc-status-row">
                <span class="doc-status-label">Carte Vitale</span>
                @if (profile()!.carteVitaleUrl) {
                  <span class="doc-badge doc-badge-ok">
                    <ion-icon name="checkmark-circle-outline"></ion-icon>
                    Fournie
                  </span>
                } @else {
                  <span class="doc-badge doc-badge-pending">Non fournie</span>
                }
              </div>
              <app-document-upload
                label="Carte Vitale"
                icon="shield-checkmark-outline"
                [currentUrl]="profile()!.carteVitaleUrl"
                uploadEndpoint="/upload/carte-vitale"
                (uploaded)="onDocumentUploaded('carteVitaleUrl', $event)"
              ></app-document-upload>

              <div class="doc-status-row">
                <span class="doc-status-label">Attestation Mutuelle</span>
                @if (profile()!.mutuelleUrl) {
                  <span class="doc-badge doc-badge-ok">
                    <ion-icon name="checkmark-circle-outline"></ion-icon>
                    Fournie
                  </span>
                } @else {
                  <span class="doc-badge doc-badge-pending">Optionnel</span>
                }
              </div>
              <app-document-upload
                label="Mutuelle"
                icon="card-outline"
                [currentUrl]="profile()!.mutuelleUrl"
                uploadEndpoint="/upload/mutuelle"
                (uploaded)="onDocumentUploaded('mutuelleUrl', $event)"
              ></app-document-upload>
            </div>
          </section>

          <!-- Theme Toggle -->
          <section class="profile-section">
            <div class="section-header">
              <ion-icon [name]="isDarkMode() ? 'moon-outline' : 'sunny-outline'"></ion-icon>
              <h3>Apparence</h3>
            </div>
            <div class="theme-toggle-row">
              <span class="theme-toggle-label">
                {{ themeLabel() }}
              </span>
              <div class="theme-toggle-buttons">
                <button
                  class="theme-btn"
                  [class.theme-btn--active]="themeMode() === 'system'"
                  (click)="setTheme('system')"
                  type="button"
                >Auto</button>
                <button
                  class="theme-btn"
                  [class.theme-btn--active]="themeMode() === 'light'"
                  (click)="setTheme('light')"
                  type="button"
                >
                  <ion-icon name="sunny-outline"></ion-icon>
                </button>
                <button
                  class="theme-btn"
                  [class.theme-btn--active]="themeMode() === 'dark'"
                  (click)="setTheme('dark')"
                  type="button"
                >
                  <ion-icon name="moon-outline"></ion-icon>
                </button>
              </div>
            </div>
          </section>

          <!-- Logout Button -->
          <section class="profile-section logout-section">
            <button class="logout-btn" (click)="logout()">
              <ion-icon name="log-out-outline"></ion-icon>
              <span>Se déconnecter</span>
            </button>
          </section>
        </div>
      }
    </ion-content>
  `,
  styles: [
    `
      .loading-container {
        display: flex;
        justify-content: center;
        align-items: center;
        height: 200px;
      }

      .profile-content {
        padding: 0 16px 40px;
      }

      /* ─── Header ─────────────────────── */
      .profile-header {
        text-align: center;
        padding: 24px 0;
      }

      .avatar-container {
        position: relative;
        width: 80px;
        height: 80px;
        margin: 0 auto 12px;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
      }

      .avatar {
        width: 80px;
        height: 80px;
        border-radius: 50%;
        background: var(--ion-color-primary);
        display: flex;
        align-items: center;
        justify-content: center;

        span {
          color: white;
          font-size: 28px;
          font-weight: 700;
        }
      }

      .avatar--loading {
        background: var(--ls-gray-100);

        ion-spinner {
          width: 24px;
          height: 24px;
          --color: var(--ion-color-primary);
        }
      }

      .avatar-img {
        width: 80px;
        height: 80px;
        border-radius: 50%;
        object-fit: cover;
        border: 2px solid var(--ls-primary-200);
      }

      .avatar-illustration {
        width: 80px;
        height: 80px;
        border-radius: 50%;
        overflow: hidden;
        border: 2px solid var(--ls-primary-200);
        background: var(--ls-primary-50);
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .avatar-illustration ui-illustration {
        transform: scale(0.68);
        transform-origin: center center;
      }

      .avatar-camera {
        position: absolute;
        bottom: 0;
        right: 0;
        width: 28px;
        height: 28px;
        border-radius: 50%;
        background: var(--ion-color-primary);
        display: flex;
        align-items: center;
        justify-content: center;
        border: 2px solid white;
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15);

        ion-icon {
          font-size: 14px;
          color: white;
        }
      }

      .file-input {
        display: none;
      }

      .profile-header h2 {
        margin: 0 0 4px;
        font-size: 22px;
        font-weight: 700;
        color: var(--ion-text-color);
      }

      .email {
        color: var(--ion-color-medium);
        font-size: 14px;
        margin: 0;
      }

      /* ─── Sections ───────────────────── */
      .profile-section {
        background: white;
        border-radius: 16px;
        padding: 20px;
        margin-bottom: 16px;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
      }

      .section-header {
        display: flex;
        align-items: center;
        gap: 10px;
        margin-bottom: 16px;

        > ion-icon {
          font-size: 22px;
          color: var(--ion-color-primary);
        }

        h3 {
          margin: 0;
          font-size: 17px;
          font-weight: 600;
          flex: 1;
        }
      }

      .edit-btn {
        width: 36px;
        height: 36px;
        border-radius: 10px;
        border: 1.5px solid #e5e7eb;
        background: white;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;

        ion-icon {
          font-size: 18px;
          color: var(--ion-color-primary);
        }
      }

      /* ─── Info List ──────────────────── */
      .info-list {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }

      .info-item {
        display: flex;
        align-items: center;
        gap: 12px;

        > ion-icon {
          font-size: 20px;
          color: var(--ion-color-medium);
          flex-shrink: 0;
        }

        > div {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
      }

      .info-label {
        font-size: 12px;
        color: var(--ion-color-medium);
      }

      .info-value {
        font-size: 15px;
        color: var(--ion-text-color);
      }

      /* ─── Edit Form ──────────────────── */
      .edit-form {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }

      .form-field {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }

      .field-label {
        font-size: 13px;
        font-weight: 500;
        color: var(--ion-text-color);
      }

      .input-wrapper {
        height: 46px;
        padding: 0 14px;
        background: #f9fafb;
        border-radius: 12px;
        border: 1.5px solid #e5e7eb;
        display: flex;
        align-items: center;
        transition: border-color 0.2s;

        &:focus-within {
          border-color: var(--ion-color-primary);
          background: white;
        }

        input {
          flex: 1;
          border: none;
          outline: none;
          background: transparent;
          font-size: 15px;
          font-family: inherit;
          color: var(--ion-text-color);
          height: 100%;

          &::placeholder {
            color: #9ca3af;
          }
        }
      }

      .select-wrapper select {
        flex: 1;
        border: none;
        outline: none;
        background: transparent;
        font-size: 15px;
        font-family: inherit;
        color: var(--ion-text-color);
        height: 100%;
        width: 100%;
        -webkit-appearance: none;
        appearance: none;
        cursor: pointer;
      }

      .form-actions {
        display: flex;
        gap: 12px;
        margin-top: 8px;
      }

      .btn-primary,
      .btn-secondary {
        flex: 1;
        height: 44px;
        border-radius: 12px;
        border: none;
        font-size: 15px;
        font-weight: 600;
        font-family: inherit;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;

        ion-spinner {
          width: 20px;
          height: 20px;
        }
      }

      .btn-primary {
        background: var(--ion-color-primary);
        color: white;

        &:disabled {
          opacity: 0.5;
        }

        ion-spinner {
          color: white;
        }
      }

      .btn-secondary {
        background: #f3f4f6;
        color: var(--ion-text-color);
      }

      /* ─── Addresses ──────────────────── */
      .empty-state {
        text-align: center;
        padding: 24px 0;

        > ion-icon {
          font-size: 40px;
          color: #d1d5db;
          margin-bottom: 8px;
        }

        p {
          color: var(--ion-color-medium);
          font-size: 14px;
          margin: 0 0 16px;
        }
      }

      .btn-outline {
        height: 40px;
        padding: 0 24px;
        border-radius: 12px;
        border: 1.5px solid var(--ion-color-primary);
        background: transparent;
        color: var(--ion-color-primary);
        font-size: 14px;
        font-weight: 600;
        font-family: inherit;
        cursor: pointer;
      }

      .address-list {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .address-card {
        display: flex;
        align-items: center;
        padding: 14px;
        border-radius: 12px;
        border: 1.5px solid #e5e7eb;
        background: #fafafa;

        &.default {
          border-color: var(--ion-color-warning);
          background: #fffbeb;
        }
      }

      .address-info {
        flex: 1;
      }

      .address-label {
        display: flex;
        align-items: center;
        gap: 6px;
        margin-bottom: 4px;

        strong {
          font-size: 15px;
        }

        ion-icon {
          font-size: 16px;
        }
      }

      .address-detail {
        margin: 0;
        font-size: 13px;
        color: var(--ion-color-medium);
        line-height: 1.4;
      }

      .address-actions {
        display: flex;
        gap: 8px;
      }

      .icon-btn {
        width: 34px;
        height: 34px;
        border-radius: 8px;
        border: none;
        background: #f3f4f6;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;

        ion-icon {
          font-size: 18px;
          color: var(--ion-color-medium);
        }

        &.danger ion-icon {
          color: var(--ion-color-danger);
        }
      }

      /* ─── Documents ──────────────────── */
      .doc-info-banner {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        padding: 12px 14px;
        background: #eff6ff;
        border: 1px solid #bfdbfe;
        border-radius: 12px;
        margin-bottom: 16px;

        > ion-icon {
          font-size: 20px;
          color: #2563eb;
          flex-shrink: 0;
          margin-top: 2px;
        }

        p {
          font-size: 13px;
          color: var(--ion-text-color);
          margin: 0;
          line-height: 1.5;
        }
      }

      .doc-status-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 6px;
      }

      .doc-status-label {
        font-size: 13px;
        font-weight: 600;
        color: var(--ion-text-color);
      }

      .doc-badge {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 2px 10px;
        border-radius: 20px;
        font-size: 12px;
        font-weight: 600;
        ion-icon { font-size: 14px; }
      }

      .doc-badge-ok {
        background: #ecfdf5;
        color: var(--ion-color-success);
      }

      .doc-badge-pending {
        background: #f3f4f6;
        color: var(--ion-color-medium);
      }

      .documents-grid {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      /* ─── Theme Toggle ────────────────── */
      .theme-toggle-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
      }

      .theme-toggle-label {
        font-size: 14px;
        color: var(--ion-color-medium);
      }

      .theme-toggle-buttons {
        display: flex;
        gap: 4px;
        background: var(--ls-gray-100);
        border-radius: 10px;
        padding: 3px;
      }

      .theme-btn {
        height: 32px;
        padding: 0 12px;
        border-radius: 8px;
        border: none;
        background: transparent;
        font-size: 13px;
        font-weight: 600;
        font-family: inherit;
        color: var(--ion-color-medium);
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        transition: all 150ms ease-out;

        ion-icon {
          font-size: 16px;
        }
      }

      .theme-btn--active {
        background: var(--ls-surface-primary);
        color: var(--ion-color-primary);
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
      }

      /* ─── Logout ─────────────────────── */
      .logout-section {
        background: transparent;
        box-shadow: none;
        padding: 0;
      }

      .logout-btn {
        width: 100%;
        height: 50px;
        border-radius: 12px;
        border: 1.5px solid var(--ion-color-danger);
        background: transparent;
        color: var(--ion-color-danger);
        font-size: 16px;
        font-weight: 600;
        font-family: inherit;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;

        ion-icon {
          font-size: 22px;
        }
      }
    `,
  ],
})
export class ProfilePage implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly clientService = inject(ClientService);
  private readonly modalCtrl = inject(ModalController);
  private readonly api = inject(ApiService);

  @ViewChild('avatarInput') avatarInput!: ElementRef<HTMLInputElement>;

  readonly profile = this.clientService.profile;
  readonly addresses = this.clientService.addresses;
  readonly isLoading = signal(true);
  readonly isEditing = signal(false);
  readonly isSaving = signal(false);
  readonly isUploadingAvatar = signal(false);

  // ─── Theme toggle ───
  readonly themeMode = signal<'system' | 'light' | 'dark'>(
    (localStorage.getItem('ls-theme') as 'system' | 'light' | 'dark') || 'system'
  );
  readonly isDarkMode = computed(() => {
    const mode = this.themeMode();
    if (mode === 'dark') return true;
    if (mode === 'light') return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  readonly themeLabel = computed(() => {
    switch (this.themeMode()) {
      case 'light': return 'Mode clair';
      case 'dark': return 'Mode sombre';
      default: return 'Système';
    }
  });

  profileForm: FormGroup = this.fb.group({
    firstName: ['', [Validators.required, Validators.minLength(2)]],
    lastName: ['', [Validators.required, Validators.minLength(2)]],
    phone: [''],
    gender: [''],
  });

  constructor() {
    addIcons({
      personOutline,
      locationOutline,
      documentTextOutline,
      logOutOutline,
      createOutline,
      trashOutline,
      addOutline,
      checkmarkCircleOutline,
      starOutline,
      star,
      callOutline,
      mailOutline,
      chevronForwardOutline,
      shieldCheckmarkOutline,
      cardOutline,
      cameraOutline,
      moonOutline,
      sunnyOutline,
    });
  }

  ngOnInit(): void {
    this.loadProfile();
    this.applyTheme(this.themeMode());
  }

  getInitials(): string {
    const p = this.profile();
    if (!p) return '';
    const first = p.firstName.charAt(0).toUpperCase();
    const last = p.lastName.charAt(0).toUpperCase();
    return first + last;
  }

  // ─── Avatar upload ──────────────────────────────────────

  triggerAvatarUpload(): void {
    this.avatarInput.nativeElement.click();
  }

  onAvatarSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    input.value = '';

    // Validate size (3 MB max)
    if (file.size > 3 * 1024 * 1024) {
      return;
    }

    this.isUploadingAvatar.set(true);
    this.api
      .upload<{ key: string }>('/upload/profile-picture', file)
      .subscribe({
        next: (result) => {
          this.isUploadingAvatar.set(false);
          this.clientService
            .updateProfile({ profilePictureUrl: result.key })
            .subscribe();
        },
        error: () => {
          this.isUploadingAvatar.set(false);
        },
      });
  }

  getGenderLabel(gender: string | null): string {
    switch (gender) {
      case 'MALE':
        return 'Homme';
      case 'FEMALE':
        return 'Femme';
      case 'OTHER':
        return 'Autre';
      default:
        return 'Non renseigné';
    }
  }

  // ─── Theme toggle ──────────────────────────────────────────

  setTheme(mode: 'system' | 'light' | 'dark'): void {
    this.themeMode.set(mode);
    localStorage.setItem('ls-theme', mode);
    this.applyTheme(mode);
  }

  private applyTheme(mode: 'system' | 'light' | 'dark'): void {
    const root = document.documentElement;
    root.classList.remove('force-dark', 'force-light');
    if (mode === 'dark') {
      root.classList.add('force-dark');
    } else if (mode === 'light') {
      root.classList.add('force-light');
    }
  }

  // ─── Profile editing ──────────────────────────────────────

  startEditing(): void {
    const p = this.profile();
    if (p) {
      this.profileForm.patchValue({
        firstName: p.firstName,
        lastName: p.lastName,
        phone: p.user.phone || '',
        gender: p.gender || '',
      });
    }
    this.isEditing.set(true);
  }

  cancelEditing(): void {
    this.isEditing.set(false);
  }

  saveProfile(): void {
    if (this.profileForm.invalid) return;

    this.isSaving.set(true);
    const { firstName, lastName, phone, gender } = this.profileForm.value;

    this.clientService
      .updateProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        ...(phone ? { phone: phone.trim() } : {}),
        ...(gender ? { gender } : {}),
      })
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.isEditing.set(false);
        },
        error: () => {
          this.isSaving.set(false);
        },
      });
  }

  // ─── Addresses ─────────────────────────────────────────────

  async openAddressForm(address?: Address): Promise<void> {
    const modal = await this.modalCtrl.create({
      component: AddressFormComponent,
      componentProps: address ? { address } : {},
    });
    await modal.present();

    const { data } = await modal.onDidDismiss();
    if (data?.saved) {
      this.clientService.getAddresses().subscribe();
    }
  }

  deleteAddress(address: Address): void {
    this.clientService.deleteAddress(address.id).subscribe();
  }

  // ─── Documents ─────────────────────────────────────────────

  onDocumentUploaded(field: 'carteVitaleUrl' | 'mutuelleUrl', key: string): void {
    this.clientService.updateProfile({ [field]: key }).subscribe();
  }

  // ─── Logout ────────────────────────────────────────────────

  logout(): void {
    this.authService.logout().subscribe();
  }

  // ─── Private ───────────────────────────────────────────────

  private loadProfile(): void {
    this.isLoading.set(true);
    this.clientService.getProfile().subscribe({
      next: () => this.isLoading.set(false),
      error: () => this.isLoading.set(false),
    });
  }
}
