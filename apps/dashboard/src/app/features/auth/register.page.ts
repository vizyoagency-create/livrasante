import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { ApiService } from '../../core/services/api.service';
import {
  ApiError,
  RegisterData,
  UserRole,
} from '../../core/models/auth.models';

interface OpeningHoursDay {
  open: string;
  close: string;
  closed: boolean;
}

type DayKey =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

const DAY_LABELS: Record<DayKey, string> = {
  monday: 'Lundi',
  tuesday: 'Mardi',
  wednesday: 'Mercredi',
  thursday: 'Jeudi',
  friday: 'Vendredi',
  saturday: 'Samedi',
  sunday: 'Dimanche',
};

@Component({
  selector: 'dash-register',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="auth-container">
      <div class="auth-card">
        <div class="auth-header">
          <span class="auth-logo">💊</span>
          <h1>Inscription Pharmacie</h1>
          <p>{{ stepLabels[currentStep()] }}</p>
        </div>

        <!-- Step indicator -->
        <div class="steps">
          @for (label of stepLabels; track $index) {
            <div
              class="steps__item"
              [class.steps__item--active]="$index === currentStep()"
              [class.steps__item--done]="$index < currentStep()">
              <span class="steps__num">{{ $index + 1 }}</span>
            </div>
          }
        </div>

        @if (errorMessage()) {
          <div class="auth-error">{{ errorMessage() }}</div>
        }

        <!-- Step 1: Compte -->
        @if (currentStep() === 0) {
          <form (ngSubmit)="nextStep()" class="auth-form">
            <div class="form-group">
              <label for="reg-email">Email professionnel</label>
              <input id="reg-email" type="email" [(ngModel)]="formData.email" name="email"
                placeholder="pharmacie@exemple.fr" required />
            </div>
            <div class="form-group">
              <label for="reg-password">Mot de passe (12 car. min)</label>
              <input id="reg-password" type="password" [(ngModel)]="formData.password" name="password"
                placeholder="Minimum 12 caractères" required />
            </div>
            <div class="form-group">
              <label for="reg-displayName">Nom du responsable</label>
              <input id="reg-displayName" type="text" [(ngModel)]="formData.displayName" name="displayName"
                placeholder="Dr. Dupont" required />
            </div>
            <div class="form-group">
              <label for="reg-phone">Téléphone</label>
              <input id="reg-phone" type="tel" [(ngModel)]="formData.phone" name="phone"
                placeholder="+33 6 12 34 56 78" />
            </div>
            <button type="submit" class="btn btn-primary"
              [disabled]="!formData.email || !formData.password || !formData.displayName || formData.password.length < 12">
              Suivant
            </button>
          </form>
        }

        <!-- Step 2: Infos pharmacie -->
        @if (currentStep() === 1) {
          <form (ngSubmit)="nextStep()" class="auth-form">
            <div class="form-group">
              <label for="reg-pharmacyName">Nom de la pharmacie</label>
              <input id="reg-pharmacyName" type="text" [(ngModel)]="formData.pharmacyName" name="pharmacyName"
                placeholder="Pharmacie du Centre" required />
            </div>
            <div class="form-group">
              <label for="reg-siret">SIRET (14 chiffres)</label>
              <input id="reg-siret" type="text" [(ngModel)]="formData.siret" name="siret"
                placeholder="12345678901234" required maxlength="14" />
            </div>
            <div class="form-group">
              <label for="reg-pharmacyAddress">Adresse</label>
              <input id="reg-pharmacyAddress" type="text" [(ngModel)]="formData.pharmacyAddress" name="pharmacyAddress"
                placeholder="12 Rue de la Santé" required />
            </div>
            <div class="form-row-2">
              <div class="form-group">
                <label for="reg-pharmacyCity">Ville</label>
                <input id="reg-pharmacyCity" type="text" [(ngModel)]="formData.pharmacyCity" name="pharmacyCity"
                  placeholder="Paris" required />
              </div>
              <div class="form-group">
                <label for="reg-pharmacyPostalCode">Code postal</label>
                <input id="reg-pharmacyPostalCode" type="text" [(ngModel)]="formData.pharmacyPostalCode"
                  name="pharmacyPostalCode" placeholder="75013" required maxlength="5" />
              </div>
            </div>
            <div class="form-actions">
              <button type="button" class="btn btn-outline" (click)="prevStep()">Retour</button>
              <button type="submit" class="btn btn-primary"
                [disabled]="!formData.pharmacyName || !formData.siret || !formData.pharmacyAddress || !formData.pharmacyCity || !formData.pharmacyPostalCode">
                Suivant
              </button>
            </div>
          </form>
        }

        <!-- Step 3: Documents -->
        @if (currentStep() === 2) {
          <form (ngSubmit)="nextStep()" class="auth-form">
            <div class="upload-zone">
              <p class="upload-label">Licence d'exploitation de la pharmacie</p>
              <p class="upload-hint">Format PDF ou image, max 10 Mo</p>
              @if (licenceFileName()) {
                <div class="upload-file">
                  <span>{{ licenceFileName() }}</span>
                  <button type="button" class="upload-remove" (click)="removeLicence()">Supprimer</button>
                </div>
              } @else {
                <label for="reg-licenceFile" class="upload-btn">
                  Choisir un fichier
                  <input id="reg-licenceFile" type="file" accept="image/*,.pdf"
                    (change)="onLicenceSelected($event)" hidden />
                </label>
              }
              @if (uploadProgress()) {
                <div class="upload-progress">Envoi en cours...</div>
              }
            </div>
            <div class="form-actions">
              <button type="button" class="btn btn-outline" (click)="prevStep()">Retour</button>
              <button type="submit" class="btn btn-primary">
                {{ formData.licenceUrl ? 'Suivant' : 'Passer cette étape' }}
              </button>
            </div>
          </form>
        }

        <!-- Step 4: Horaires -->
        @if (currentStep() === 3) {
          <form (ngSubmit)="onSubmit()" class="auth-form">
            <div class="hours-list">
              @for (day of dayKeys; track day) {
                <div class="hours-row">
                  <label class="hours-day" [attr.for]="'hours-check-' + day">{{ dayLabels[day] }}</label>
                  <label class="checkbox-label">
                    <input type="checkbox" [id]="'hours-check-' + day"
                      [checked]="!openingHours[day].closed" (change)="toggleDay(day)" />
                    Ouvert
                  </label>
                  @if (!openingHours[day].closed) {
                    <input type="time" [(ngModel)]="openingHours[day].open"
                      [name]="day + '_open'" class="hours-input" />
                    <span class="hours-sep">-</span>
                    <input type="time" [(ngModel)]="openingHours[day].close"
                      [name]="day + '_close'" class="hours-input" />
                  } @else {
                    <span class="hours-closed">Fermé</span>
                  }
                </div>
              }
            </div>
            <div class="form-actions">
              <button type="button" class="btn btn-outline" (click)="prevStep()">Retour</button>
              <button type="submit" class="btn btn-primary" [disabled]="isLoading()">
                @if (isLoading()) {
                  Inscription en cours...
                } @else {
                  Finaliser l'inscription
                }
              </button>
            </div>
          </form>
        }

        <div class="auth-footer">
          <p>Déjà inscrit ? <a routerLink="/auth/login">Se connecter</a></p>
        </div>
      </div>
    </div>
  `,
  styles: `
    .auth-container {
      min-height: 100vh; display: flex; align-items: center; justify-content: center;
      background: linear-gradient(135deg, #f0fdf4 0%, #ecfeff 100%); padding: 24px;
    }
    .auth-card {
      background: white; border-radius: 12px; box-shadow: 0 4px 24px rgba(0,0,0,0.08);
      padding: 40px; width: 100%; max-width: 520px;
    }
    .auth-header { text-align: center; margin-bottom: 24px; }
    .auth-logo { font-size: 40px; display: block; margin-bottom: 12px; }
    .auth-header h1 { font-size: 24px; font-weight: 700; color: var(--color-primary); margin-bottom: 4px; }
    .auth-header p { font-size: 14px; color: var(--color-gray-500); }

    .steps { display: flex; justify-content: center; gap: 8px; margin-bottom: 24px; }
    .steps__item {
      width: 32px; height: 32px; border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      font-size: 13px; font-weight: 600;
      background: var(--color-gray-200); color: var(--color-gray-500); transition: all 0.2s;
    }
    .steps__item--active { background: var(--color-primary); color: white; }
    .steps__item--done { background: var(--color-success); color: white; }

    .auth-error {
      background: #FEF2F2; border: 1px solid #FECACA; color: var(--color-danger);
      padding: 12px 16px; border-radius: 8px; font-size: 14px; margin-bottom: 20px;
    }
    .auth-form { display: flex; flex-direction: column; gap: 16px; }
    .form-group { display: flex; flex-direction: column; gap: 6px; }
    .form-group label { font-size: 14px; font-weight: 500; color: var(--color-gray-700); }
    .form-group input[type="text"],
    .form-group input[type="email"],
    .form-group input[type="password"],
    .form-group input[type="tel"] {
      padding: 10px 14px; border: 1px solid var(--color-gray-300); border-radius: 8px;
      font-size: 14px; outline: none; transition: border-color 0.15s;
    }
    .form-group input:focus {
      border-color: var(--color-primary);
      box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-primary) 15%, transparent);
    }
    .form-row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .form-actions { display: flex; gap: 12px; }
    .form-actions .btn { flex: 1; }

    .btn {
      padding: 12px; border-radius: 8px; font-size: 14px; font-weight: 600;
      border: none; cursor: pointer; transition: all 0.15s;
    }
    .btn-primary { background: var(--color-primary); color: white; }
    .btn-primary:hover:not(:disabled) { background: var(--color-primary-dark); }
    .btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
    .btn-outline { background: white; color: var(--color-gray-700); border: 1px solid var(--color-gray-300); }
    .btn-outline:hover { background: var(--color-gray-50); }

    .upload-zone {
      border: 2px dashed var(--color-gray-300); border-radius: 12px; padding: 24px; text-align: center;
    }
    .upload-label { font-size: 14px; font-weight: 600; color: var(--color-gray-700); margin-bottom: 4px; }
    .upload-hint { font-size: 13px; color: var(--color-gray-400); margin-bottom: 12px; }
    .upload-btn {
      display: inline-block; padding: 8px 16px; background: var(--color-gray-100); border-radius: 6px;
      font-size: 13px; cursor: pointer; color: var(--color-gray-700); transition: background 0.15s;
    }
    .upload-btn:hover { background: var(--color-gray-200); }
    .upload-file {
      display: flex; align-items: center; justify-content: center;
      gap: 8px; font-size: 13px; color: var(--color-primary);
    }
    .upload-remove { background: none; border: none; color: var(--color-danger); cursor: pointer; font-size: 12px; }
    .upload-progress { font-size: 13px; color: var(--color-gray-500); margin-top: 8px; }

    .hours-list { display: flex; flex-direction: column; gap: 10px; }
    .hours-row { display: flex; align-items: center; gap: 10px; font-size: 14px; flex-wrap: wrap; }
    .hours-day { width: 80px; font-weight: 500; color: var(--color-gray-700); flex-shrink: 0; }
    .hours-input {
      padding: 6px 8px; border: 1px solid var(--color-gray-300); border-radius: 6px;
      font-size: 13px; width: 90px;
    }
    .hours-sep { color: var(--color-gray-400); }
    .hours-closed { color: var(--color-gray-400); font-size: 13px; font-style: italic; }
    .checkbox-label {
      display: flex; align-items: center; gap: 4px; font-size: 13px;
      color: var(--color-gray-600); cursor: pointer; white-space: nowrap;
    }

    .auth-footer { text-align: center; margin-top: 24px; font-size: 14px; color: var(--color-gray-500); }
    .auth-footer a { color: var(--color-primary); font-weight: 500; }
  `,
})
export class RegisterPage {
  private readonly authService = inject(AuthService);
  private readonly apiService = inject(ApiService);
  private readonly router = inject(Router);

  readonly currentStep = signal(0);
  readonly errorMessage = signal('');
  readonly isLoading = signal(false);
  readonly licenceFileName = signal('');
  readonly uploadProgress = signal(false);

  readonly stepLabels = [
    'Étape 1 — Votre compte',
    'Étape 2 — Votre pharmacie',
    'Étape 3 — Documents',
    'Étape 4 — Horaires d\'ouverture',
  ];

  readonly dayKeys: DayKey[] = [
    'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
  ];
  readonly dayLabels = DAY_LABELS;

  formData: RegisterData = {
    email: '',
    password: '',
    displayName: '',
    role: UserRole.PHARMACY,
  };

  openingHours: Record<DayKey, OpeningHoursDay> = {
    monday: { open: '09:00', close: '19:00', closed: false },
    tuesday: { open: '09:00', close: '19:00', closed: false },
    wednesday: { open: '09:00', close: '19:00', closed: false },
    thursday: { open: '09:00', close: '19:00', closed: false },
    friday: { open: '09:00', close: '19:00', closed: false },
    saturday: { open: '09:00', close: '13:00', closed: false },
    sunday: { open: '09:00', close: '13:00', closed: true },
  };

  nextStep(): void {
    this.errorMessage.set('');
    if (this.currentStep() < 3) {
      this.currentStep.update((s) => s + 1);
    }
  }

  prevStep(): void {
    this.errorMessage.set('');
    if (this.currentStep() > 0) {
      this.currentStep.update((s) => s - 1);
    }
  }

  toggleDay(day: DayKey): void {
    this.openingHours[day].closed = !this.openingHours[day].closed;
  }

  async onLicenceSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.uploadProgress.set(true);
    this.errorMessage.set('');
    try {
      const result = await firstValueFrom(
        this.apiService.upload<{ key: string; url: string }>('/upload/document-kyc', file)
      );
      this.formData.licenceUrl = result.key;
      this.licenceFileName.set(file.name);
    } catch {
      this.errorMessage.set('Erreur lors de l\'upload du document');
    } finally {
      this.uploadProgress.set(false);
    }
  }

  removeLicence(): void {
    this.formData.licenceUrl = undefined;
    this.licenceFileName.set('');
  }

  async onSubmit(): Promise<void> {
    this.errorMessage.set('');
    this.isLoading.set(true);

    // Build opening hours JSON
    const hours: Record<string, unknown> = {};
    for (const day of this.dayKeys) {
      const h = this.openingHours[day];
      if (h.closed) {
        hours[day] = { closed: true };
      } else {
        hours[day] = { open: h.open, close: h.close };
      }
    }
    this.formData.openingHours = hours;

    try {
      await this.authService.register(this.formData);
      await this.authService.login({
        email: this.formData.email,
        password: this.formData.password,
      });
      this.router.navigate(['/pharmacy/pending']);
    } catch (err: unknown) {
      const apiErr = err as { error?: ApiError };
      this.errorMessage.set(
        apiErr?.error?.message || 'Erreur lors de l\'inscription. Veuillez réessayer.'
      );
    } finally {
      this.isLoading.set(false);
    }
  }
}
