import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';
import { AdminSettings } from '../../../core/models/admin.models';

@Component({
  selector: 'dash-admin-settings',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="p-6 max-w-4xl mx-auto">
      <div class="flex items-center justify-between mb-6">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">Paramètres</h1>
          <p class="text-sm text-gray-500 mt-1">Configuration globale de la plateforme</p>
        </div>
        <button (click)="save()" [disabled]="isSaving()"
          class="px-5 py-2.5 text-sm bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 font-medium transition-colors">
          {{ isSaving() ? 'Enregistrement...' : 'Enregistrer' }}
        </button>
      </div>

      @if (isLoading()) {
        <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-10 text-center text-gray-500">Chargement...</div>
      } @else if (settings()) {
        <div class="space-y-6">
          <!-- Tarification -->
          <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h2 class="text-lg font-semibold text-gray-900 mb-4">Tarification</h2>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label for="set-fee-base" class="block text-sm font-medium text-gray-700 mb-1">Frais livraison base</label>
                <div class="flex items-center gap-1">
                  <input id="set-fee-base" type="number" step="0.01" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
                    [(ngModel)]="form.deliveryFeeBase" />
                  <span class="text-sm text-gray-500">EUR</span>
                </div>
              </div>
              <div>
                <label for="set-fee-km" class="block text-sm font-medium text-gray-700 mb-1">Par km supplémentaire</label>
                <div class="flex items-center gap-1">
                  <input id="set-fee-km" type="number" step="0.01" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
                    [(ngModel)]="form.deliveryFeePerKm" />
                  <span class="text-sm text-gray-500">EUR</span>
                </div>
              </div>
              <div>
                <label for="set-base-radius" class="block text-sm font-medium text-gray-700 mb-1">Rayon inclus</label>
                <div class="flex items-center gap-1">
                  <input id="set-base-radius" type="number" step="0.5" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
                    [(ngModel)]="form.deliveryBaseRadius" />
                  <span class="text-sm text-gray-500">km</span>
                </div>
              </div>
              <div>
                <label for="set-night-fee" class="block text-sm font-medium text-gray-700 mb-1">Tarif nuit</label>
                <div class="flex items-center gap-1">
                  <input id="set-night-fee" type="number" step="0.01" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
                    [(ngModel)]="form.nightFee" />
                  <span class="text-sm text-gray-500">EUR</span>
                </div>
              </div>
              <div>
                <label for="set-night-start" class="block text-sm font-medium text-gray-700 mb-1">Début horaires nuit</label>
                <div class="flex items-center gap-1">
                  <input id="set-night-start" type="number" min="0" max="23" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
                    [(ngModel)]="form.nightStartHour" />
                  <span class="text-sm text-gray-500">h</span>
                </div>
              </div>
              <div>
                <label for="set-night-end" class="block text-sm font-medium text-gray-700 mb-1">Fin horaires nuit</label>
                <div class="flex items-center gap-1">
                  <input id="set-night-end" type="number" min="0" max="23" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
                    [(ngModel)]="form.nightEndHour" />
                  <span class="text-sm text-gray-500">h</span>
                </div>
              </div>
              <div>
                <label for="set-para-commission" class="block text-sm font-medium text-gray-700 mb-1">Commission parapharmacie</label>
                <div class="flex items-center gap-1">
                  <input id="set-para-commission" type="number" step="1" min="0" max="100" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
                    [(ngModel)]="form.parapharmacyCommission" />
                  <span class="text-sm text-gray-500">%</span>
                </div>
              </div>
              <div>
                <label for="set-platform-commission" class="block text-sm font-medium text-gray-700 mb-1">Commission plateforme</label>
                <div class="flex items-center gap-1">
                  <input id="set-platform-commission" type="number" step="1" min="0" max="100" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
                    [(ngModel)]="form.platformCommission" />
                  <span class="text-sm text-gray-500">%</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Assignation livreurs -->
          <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h2 class="text-lg font-semibold text-gray-900 mb-4">Assignation livreurs</h2>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label for="set-search-radius" class="block text-sm font-medium text-gray-700 mb-1">Rayon de recherche</label>
                <div class="flex items-center gap-1">
                  <input id="set-search-radius" type="number" step="0.5" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
                    [(ngModel)]="form.driverSearchRadius" />
                  <span class="text-sm text-gray-500">km</span>
                </div>
              </div>
              <div>
                <label for="set-timeout" class="block text-sm font-medium text-gray-700 mb-1">Timeout par livreur</label>
                <div class="flex items-center gap-1">
                  <input id="set-timeout" type="number" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
                    [(ngModel)]="form.driverTimeout" />
                  <span class="text-sm text-gray-500">s</span>
                </div>
              </div>
              <div>
                <label for="set-max-retries" class="block text-sm font-medium text-gray-700 mb-1">Max tentatives</label>
                <input id="set-max-retries" type="number" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
                  [(ngModel)]="form.driverMaxRetries" />
              </div>
            </div>
          </div>

          <!-- Zones de service -->
          <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h2 class="text-lg font-semibold text-gray-900 mb-4">Zones de service</h2>
            <div class="space-y-2 mb-4">
              @for (zone of form.serviceZones; track $index) {
                <div class="flex items-center gap-3">
                  <input type="text" class="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
                    [(ngModel)]="zone.city" placeholder="Ville" />
                  <div class="flex items-center gap-1">
                    <input type="number" step="0.5" class="w-24 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
                      [(ngModel)]="zone.radius" />
                    <span class="text-sm text-gray-500">km</span>
                  </div>
                  <button (click)="removeZone($index)" class="text-red-500 hover:text-red-700 text-sm px-2 py-1">Supprimer</button>
                </div>
              }
            </div>
            <button (click)="addZone()" class="text-sm text-primary-600 hover:text-primary-700 font-medium">+ Ajouter une zone</button>
          </div>

          <!-- Support client -->
          <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h2 class="text-lg font-semibold text-gray-900 mb-4">Support client</h2>
            <div class="space-y-5 max-w-lg">
              <div>
                <label for="set-support-phone" class="block text-sm font-medium text-gray-700 mb-1">Numéro de téléphone support</label>
                <input id="set-support-phone" type="tel" class="w-full max-w-sm border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
                  [(ngModel)]="form.supportPhoneNumber" placeholder="+33 1 23 45 67 89" />
                <p class="text-xs text-gray-400 mt-1">Numéro affiché aux clients dans la section Services de l'application mobile</p>
              </div>

              <div class="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div>
                  <label for="set-ai-enabled" class="text-sm font-medium text-gray-700">Chatbot IA</label>
                  <p class="text-xs text-gray-400">Activer ou désactiver l'assistant IA pour les clients</p>
                </div>
                <label class="relative inline-flex items-center cursor-pointer">
                  <input id="set-ai-enabled" type="checkbox" class="sr-only peer"
                    [(ngModel)]="form.supportAiEnabled" />
                  <div class="w-11 h-6 bg-gray-300 rounded-full peer peer-checked:bg-primary-600 after:content-[''] after:absolute after:top-0.5 after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full"></div>
                </label>
              </div>

              <div>
                <label for="set-max-ai-msgs" class="block text-sm font-medium text-gray-700 mb-1">Messages IA max par conversation</label>
                <input id="set-max-ai-msgs" type="number" min="3" max="50"
                  class="w-32 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
                  [(ngModel)]="form.supportMaxAiMessages" />
                <p class="text-xs text-gray-400 mt-1">La conversation sera clôturée automatiquement après ce nombre de réponses IA (rapport généré)</p>
              </div>

              <div class="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div>
                  <label for="set-ai-suggestions" class="text-sm font-medium text-gray-700">Suggestions IA (admin)</label>
                  <p class="text-xs text-gray-400">Proposer des réponses générées par l'IA aux conseillers dans la page de détail d'un ticket</p>
                </div>
                <label class="relative inline-flex items-center cursor-pointer">
                  <input id="set-ai-suggestions" type="checkbox" class="sr-only peer"
                    [(ngModel)]="form.supportAiSuggestionsEnabled" />
                  <div class="w-11 h-6 bg-gray-300 rounded-full peer peer-checked:bg-primary-600 after:content-[''] after:absolute after:top-0.5 after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full"></div>
                </label>
              </div>

              <div class="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div>
                  <label for="set-voice-ai" class="text-sm font-medium text-gray-700">IA vocale (transcription)</label>
                  <p class="text-xs text-gray-400">Utilise Claude pour transcrire et traiter les messages vocaux</p>
                </div>
                <label class="relative inline-flex items-center cursor-pointer">
                  <input id="set-voice-ai" type="checkbox" class="sr-only peer"
                    [(ngModel)]="form.supportVoiceAiEnabled" />
                  <div class="w-11 h-6 bg-gray-300 rounded-full peer peer-checked:bg-primary-600 after:content-[''] after:absolute after:top-0.5 after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full"></div>
                </label>
              </div>

              <div class="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div>
                  <label for="set-auto-report" class="text-sm font-medium text-gray-700">Rapport IA automatique</label>
                  <p class="text-xs text-gray-400">Générer un rapport IA à la clôture de chaque conversation</p>
                </div>
                <label class="relative inline-flex items-center cursor-pointer">
                  <input id="set-auto-report" type="checkbox" class="sr-only peer"
                    [(ngModel)]="form.supportAutoReportEnabled" />
                  <div class="w-11 h-6 bg-gray-300 rounded-full peer peer-checked:bg-primary-600 after:content-[''] after:absolute after:top-0.5 after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full"></div>
                </label>
              </div>
            </div>
          </div>
        </div>
      }

      @if (toast()) {
        <div class="fixed bottom-6 right-6 px-4 py-3 rounded-lg shadow-lg text-sm font-medium z-50"
          [class]="toast()!.type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'">
          {{ toast()!.message }}
        </div>
      }
    </div>
  `,
})
export class AdminSettingsPage implements OnInit {
  private readonly adminService = inject(AdminService);

  readonly isLoading = signal(true);
  readonly isSaving = signal(false);
  readonly settings = signal<AdminSettings | null>(null);
  readonly toast = signal<{ type: string; message: string } | null>(null);

  form: AdminSettings = {
    deliveryFeeBase: 7.99,
    deliveryFeePerKm: 1,
    deliveryBaseRadius: 3,
    nightFee: 9.99,
    nightStartHour: 20,
    nightEndHour: 7,
    parapharmacyCommission: 15,
    platformCommission: 20,
    driverSearchRadius: 5,
    driverTimeout: 60,
    driverMaxRetries: 5,
    serviceZones: [],
    supportPhoneNumber: '',
    supportAiEnabled: true,
    supportMaxAiMessages: 10,
    supportAiSuggestionsEnabled: false,
    supportVoiceAiEnabled: false,
    supportAutoReportEnabled: true,
  };

  ngOnInit(): void { this.loadSettings(); }

  addZone(): void {
    this.form.serviceZones = [...this.form.serviceZones, { city: '', radius: 10 }];
  }

  removeZone(index: number): void {
    this.form.serviceZones = this.form.serviceZones.filter((_, i) => i !== index);
  }

  save(): void {
    this.isSaving.set(true);
    this.adminService.updateSettings(this.form).subscribe({
      next: (data) => { this.settings.set(data); this.isSaving.set(false); this.showToast('success', 'Paramètres enregistrés'); },
      error: () => { this.isSaving.set(false); this.showToast('error', 'Erreur lors de la sauvegarde'); },
    });
  }

  private loadSettings(): void {
    this.adminService.getSettings().subscribe({
      next: (data) => {
        this.settings.set(data);
        this.form = { ...data, serviceZones: data.serviceZones ? [...data.serviceZones] : [] };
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
