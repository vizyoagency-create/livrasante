import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';

interface PharmacyProfile {
  id: string;
  name: string;
  address: string;
  city: string;
  postalCode: string;
  lat: number;
  lng: number;
  phone: string | null;
  isOnline: boolean;
  isValidated: boolean;
  openingHours: Record<string, { open: string; close: string; closed?: boolean }> | null;
  licenceUrl: string | null;
  user: { email: string; displayName: string };
}

const DAYS = [
  { key: 'monday', label: 'Lundi' },
  { key: 'tuesday', label: 'Mardi' },
  { key: 'wednesday', label: 'Mercredi' },
  { key: 'thursday', label: 'Jeudi' },
  { key: 'friday', label: 'Vendredi' },
  { key: 'saturday', label: 'Samedi' },
  { key: 'sunday', label: 'Dimanche' },
];

@Component({
  selector: 'dash-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="p-6 max-w-3xl mx-auto">
      <h1 class="text-2xl font-bold text-gray-900 mb-1">Paramètres</h1>
      <p class="text-sm text-gray-500 mb-6">Configurez votre pharmacie</p>

      @if (isLoading()) {
        <div
          class="bg-white rounded-xl shadow-sm border border-gray-100 p-10 text-center text-gray-500"
        >
          Chargement...
        </div>
      } @else {
        <!-- Online status -->
        <div
          class="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-6"
        >
          <div class="flex items-center justify-between">
            <div>
              <h2 class="text-base font-semibold text-gray-900">
                Statut en ligne
              </h2>
              <p class="text-sm text-gray-500 mt-0.5">
                @if (formIsOnline) {
                  Votre pharmacie accepte les commandes
                } @else {
                  Votre pharmacie n'accepte pas les commandes
                }
              </p>
            </div>
            <button
              type="button"
              (click)="toggleOnline()"
              class="relative inline-flex h-7 w-12 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
              [class]="formIsOnline ? 'bg-green-500' : 'bg-gray-300'"
              role="switch"
              [attr.aria-checked]="formIsOnline"
            >
              <span
                class="pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out"
                [class]="formIsOnline ? 'translate-x-5' : 'translate-x-0'"
              ></span>
            </button>
          </div>
        </div>

        <!-- General info -->
        <form (ngSubmit)="saveProfile()" class="space-y-6">
          <div
            class="bg-white rounded-xl shadow-sm border border-gray-100 p-6"
          >
            <h2 class="text-base font-semibold text-gray-900 mb-4">
              Informations générales
            </h2>
            <div class="space-y-4">
              <div>
                <label
                  for="pharmacy-name"
                  class="block text-sm font-medium text-gray-700 mb-1"
                >
                  Nom de la pharmacie
                </label>
                <input
                  type="text"
                  id="pharmacy-name"
                  [(ngModel)]="formName"
                  name="name"
                  class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                />
              </div>

              <div>
                <label
                  for="pharmacy-phone"
                  class="block text-sm font-medium text-gray-700 mb-1"
                >
                  Téléphone
                </label>
                <input
                  type="tel"
                  id="pharmacy-phone"
                  [(ngModel)]="formPhone"
                  name="phone"
                  placeholder="01 23 45 67 89"
                  class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                />
              </div>

              <div>
                <label
                  for="pharmacy-address"
                  class="block text-sm font-medium text-gray-700 mb-1"
                >
                  Adresse
                </label>
                <input
                  type="text"
                  id="pharmacy-address"
                  [(ngModel)]="formAddress"
                  name="address"
                  class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                />
              </div>

              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label
                    for="pharmacy-city"
                    class="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Ville
                  </label>
                  <input
                    type="text"
                    id="pharmacy-city"
                    [(ngModel)]="formCity"
                    name="city"
                    class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                  />
                </div>
                <div>
                  <label
                    for="pharmacy-postal"
                    class="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Code postal
                  </label>
                  <input
                    type="text"
                    id="pharmacy-postal"
                    [(ngModel)]="formPostalCode"
                    name="postalCode"
                    pattern="\\d{5}"
                    maxlength="5"
                    class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          <!-- Opening hours -->
          <div
            class="bg-white rounded-xl shadow-sm border border-gray-100 p-6"
          >
            <h2 class="text-base font-semibold text-gray-900 mb-4">
              Horaires d'ouverture
            </h2>
            <div class="space-y-3">
              @for (day of days; track day.key) {
                <div class="flex items-center gap-3">
                  <span class="text-sm font-medium text-gray-700 w-24">
                    {{ day.label }}
                  </span>
                  <label class="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      [checked]="!formHours[day.key]?.closed"
                      (change)="toggleDayClosed(day.key)"
                      class="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    />
                    <span class="text-xs text-gray-500">Ouvert</span>
                  </label>
                  @if (!formHours[day.key]?.closed) {
                    <input
                      type="time"
                      [ngModel]="formHours[day.key]?.open"
                      (ngModelChange)="updateHour(day.key, 'open', $event)"
                      [name]="'open-' + day.key"
                      class="border border-gray-300 rounded-lg px-2 py-1 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                    />
                    <span class="text-gray-400 text-sm">—</span>
                    <input
                      type="time"
                      [ngModel]="formHours[day.key]?.close"
                      (ngModelChange)="updateHour(day.key, 'close', $event)"
                      [name]="'close-' + day.key"
                      class="border border-gray-300 rounded-lg px-2 py-1 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                    />
                  } @else {
                    <span class="text-sm text-gray-400 italic">Fermé</span>
                  }
                </div>
              }
            </div>
          </div>

          <!-- Password -->
          <div
            class="bg-white rounded-xl shadow-sm border border-gray-100 p-6"
          >
            <h2 class="text-base font-semibold text-gray-900 mb-4">
              Sécurité
            </h2>
            <div class="space-y-4">
              <div>
                <label
                  for="current-password"
                  class="block text-sm font-medium text-gray-700 mb-1"
                >
                  Mot de passe actuel
                </label>
                <input
                  type="password"
                  id="current-password"
                  [(ngModel)]="currentPassword"
                  name="currentPassword"
                  autocomplete="current-password"
                  class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                />
              </div>
              <div>
                <label
                  for="new-password"
                  class="block text-sm font-medium text-gray-700 mb-1"
                >
                  Nouveau mot de passe
                </label>
                <input
                  type="password"
                  id="new-password"
                  [(ngModel)]="newPassword"
                  name="newPassword"
                  autocomplete="new-password"
                  minlength="12"
                  class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                />
                <p class="text-xs text-gray-400 mt-1">
                  Minimum 12 caractères
                </p>
              </div>
              <button
                type="button"
                (click)="changePassword()"
                [disabled]="
                  !currentPassword || !newPassword || newPassword.length < 12 || isChangingPassword()
                "
                class="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {{ isChangingPassword() ? 'Modification...' : 'Changer le mot de passe' }}
              </button>
            </div>
          </div>

          <!-- Error / Success -->
          @if (formError()) {
            <div
              class="p-4 bg-red-50 text-red-700 text-sm rounded-xl border border-red-200"
            >
              {{ formError() }}
            </div>
          }

          <!-- Save button -->
          <div class="flex justify-end">
            <button
              type="submit"
              [disabled]="isSaving()"
              class="px-6 py-2.5 text-sm bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 font-medium"
            >
              {{ isSaving() ? 'Enregistrement...' : 'Enregistrer les modifications' }}
            </button>
          </div>
        </form>
      }

      <!-- Toast -->
      @if (toast()) {
        <div
          class="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl shadow-lg text-sm font-medium text-white"
          [class]="toast()?.type === 'success' ? 'bg-green-600' : 'bg-red-600'"
        >
          {{ toast()?.message }}
        </div>
      }
    </div>
  `,
})
export class SettingsPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly authService = inject(AuthService);

  readonly isLoading = signal(true);
  readonly isSaving = signal(false);
  readonly isChangingPassword = signal(false);
  readonly formError = signal('');
  readonly toast = signal<{ type: string; message: string } | null>(null);

  readonly days = DAYS;

  formName = '';
  formPhone = '';
  formAddress = '';
  formCity = '';
  formPostalCode = '';
  formIsOnline = false;
  formHours: Record<string, { open: string; close: string; closed?: boolean }> = {};

  currentPassword = '';
  newPassword = '';

  ngOnInit(): void {
    this.loadProfile();
  }

  toggleOnline(): void {
    this.formIsOnline = !this.formIsOnline;
    // Immediately save the online status
    this.api
      .patch<PharmacyProfile>('/pharmacies/me', {
        isOnline: this.formIsOnline,
      })
      .subscribe({
        next: () =>
          this.showToast(
            'success',
            this.formIsOnline ? 'Pharmacie en ligne' : 'Pharmacie hors ligne'
          ),
        error: () => {
          this.formIsOnline = !this.formIsOnline; // revert
          this.showToast('error', 'Erreur lors de la mise à jour');
        },
      });
  }

  toggleDayClosed(dayKey: string): void {
    if (!this.formHours[dayKey]) {
      this.formHours[dayKey] = { open: '09:00', close: '19:00' };
    }
    this.formHours[dayKey] = {
      ...this.formHours[dayKey],
      closed: !this.formHours[dayKey].closed,
    };
  }

  updateHour(dayKey: string, field: 'open' | 'close', value: string): void {
    if (!this.formHours[dayKey]) {
      this.formHours[dayKey] = { open: '09:00', close: '19:00' };
    }
    this.formHours[dayKey] = { ...this.formHours[dayKey], [field]: value };
  }

  saveProfile(): void {
    this.isSaving.set(true);
    this.formError.set('');

    const payload: Record<string, unknown> = {
      name: this.formName,
      phone: this.formPhone || null,
      address: this.formAddress,
      city: this.formCity,
      postalCode: this.formPostalCode,
      isOnline: this.formIsOnline,
      openingHours: this.formHours,
    };

    this.api.patch<PharmacyProfile>('/pharmacies/me', payload).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.showToast('success', 'Paramètres enregistrés');
      },
      error: (err) => {
        this.isSaving.set(false);
        const msg = err?.error?.message ?? 'Erreur lors de l\'enregistrement';
        this.formError.set(Array.isArray(msg) ? msg.join(', ') : msg);
      },
    });
  }

  changePassword(): void {
    if (!this.currentPassword || this.newPassword.length < 12) return;

    this.isChangingPassword.set(true);
    this.formError.set('');

    this.api
      .post('/auth/change-password', {
        currentPassword: this.currentPassword,
        newPassword: this.newPassword,
      })
      .subscribe({
        next: () => {
          this.isChangingPassword.set(false);
          this.currentPassword = '';
          this.newPassword = '';
          this.showToast('success', 'Mot de passe modifié');
        },
        error: (err) => {
          this.isChangingPassword.set(false);
          const msg =
            err?.error?.message ?? 'Erreur lors du changement de mot de passe';
          this.formError.set(Array.isArray(msg) ? msg.join(', ') : msg);
        },
      });
  }

  private loadProfile(): void {
    this.isLoading.set(true);
    this.api.get<PharmacyProfile>('/pharmacies/me').subscribe({
      next: (profile) => {
        this.formName = profile.name;
        this.formPhone = profile.phone ?? '';
        this.formAddress = profile.address;
        this.formCity = profile.city;
        this.formPostalCode = profile.postalCode;
        this.formIsOnline = profile.isOnline;

        // Init opening hours
        const hours = (profile.openingHours ?? {}) as Record<
          string,
          { open: string; close: string; closed?: boolean }
        >;
        for (const day of DAYS) {
          this.formHours[day.key] = hours[day.key] ?? {
            open: '09:00',
            close: '19:00',
            closed: false,
          };
        }

        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false),
    });
  }

  private showToast(type: string, message: string): void {
    this.toast.set({ type, message });
    setTimeout(() => this.toast.set(null), 3000);
  }
}
