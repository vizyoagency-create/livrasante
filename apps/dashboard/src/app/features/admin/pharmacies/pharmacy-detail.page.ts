import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { AdminService } from '../../../core/services/admin.service';
import { ApiService } from '../../../core/services/api.service';
import { AdminPharmacy } from '../../../core/models/admin.models';
import { STATUS_LABELS, STATUS_COLORS } from '../../../core/models/order.models';
import { ImageCropModalComponent } from '../../../shared/components/image-crop-modal.component';

@Component({
  selector: 'dash-pharmacy-detail',
  standalone: true,
  imports: [RouterLink, FormsModule, ImageCropModalComponent],
  template: `
    <div class="p-6 max-w-7xl mx-auto">
      <!-- Back -->
      <a routerLink="/admin/pharmacies" class="text-sm text-primary-600 hover:text-primary-700 mb-4 inline-block">
        &larr; Retour aux pharmacies
      </a>

      @if (isLoading()) {
        <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-10 text-center text-gray-500">
          Chargement...
        </div>
      } @else if (pharmacy()) {
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <!-- Left column (2/3) -->
          <div class="lg:col-span-2 space-y-6">
            <!-- Info card -->
            <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h2 class="text-lg font-semibold text-gray-900 mb-4">{{ pharmacy()!.name }}</h2>
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <p class="text-xs text-gray-500 uppercase">SIRET</p>
                  <p class="text-sm font-mono text-gray-900">{{ pharmacy()!.siret }}</p>
                </div>
                <div>
                  <p class="text-xs text-gray-500 uppercase">Email</p>
                  <p class="text-sm text-gray-900">{{ pharmacy()!.user.email }}</p>
                </div>
                <div>
                  <p class="text-xs text-gray-500 uppercase">Adresse</p>
                  <p class="text-sm text-gray-900">{{ pharmacy()!.address }}</p>
                  <p class="text-sm text-gray-600">{{ pharmacy()!.postalCode }} {{ pharmacy()!.city }}</p>
                </div>
                <div>
                  <p class="text-xs text-gray-500 uppercase">Téléphone</p>
                  <p class="text-sm text-gray-900">{{ pharmacy()!.phone ?? '—' }}</p>
                </div>
              </div>
            </div>

            <!-- Cover image -->
            <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h3 class="text-base font-semibold text-gray-900 mb-1">Photo de couverture</h3>
              <p class="text-sm text-gray-500 mb-4">
                Image affichée sur la fiche pharmacie (1200 &times; 600 px recommandé)
              </p>

              @if (coverImageUrl()) {
                <div class="relative mb-3">
                  <img
                    [src]="coverImageUrl()"
                    alt="Photo de couverture"
                    class="w-full h-48 object-cover rounded-lg border border-gray-200"
                    (error)="onImageError($event)" />
                  <div class="absolute top-2 right-2 flex gap-2">
                    <label
                      for="admin-cover-change"
                      class="bg-white/90 backdrop-blur-sm text-gray-700 rounded-full w-8 h-8 flex items-center justify-center text-sm hover:bg-white cursor-pointer transition-colors shadow-sm"
                      title="Modifier"
                    >
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                          d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                      </svg>
                    </label>
                    <button
                      type="button"
                      (click)="removeAdminCover()"
                      class="bg-red-600/90 backdrop-blur-sm text-white rounded-full w-8 h-8 flex items-center justify-center text-sm hover:bg-red-700 transition-colors shadow-sm"
                      title="Supprimer"
                    >
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                  <input
                    type="file"
                    id="admin-cover-change"
                    accept="image/jpeg,image/png"
                    (change)="onAdminCoverSelected($event)"
                    class="hidden"
                  />
                </div>
              } @else {
                <label
                  for="admin-cover-upload"
                  class="flex flex-col items-center justify-center w-full h-36 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-green-400 hover:bg-green-50/30 transition-colors"
                >
                  <svg class="w-8 h-8 text-gray-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                      d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <p class="text-sm text-gray-500">Cliquez pour ajouter une photo</p>
                  <p class="text-xs text-gray-400 mt-1">JPEG ou PNG, max 10 MB</p>
                </label>
                <input
                  type="file"
                  id="admin-cover-upload"
                  accept="image/jpeg,image/png"
                  (change)="onAdminCoverSelected($event)"
                  class="hidden"
                />
              }

              @if (isUploadingCover()) {
                <div class="mt-2 text-sm text-gray-500 flex items-center gap-2">
                  <svg class="animate-spin h-4 w-4 text-green-600" fill="none" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                  </svg>
                  Upload en cours...
                </div>
              }
            </div>

            <!-- Crop modal -->
            @if (showCropModal() && cropFile()) {
              <app-image-crop-modal
                [imageFile]="cropFile()!"
                (cropped)="onCropped($event)"
                (cancelled)="showCropModal.set(false)"
              />
            }

            <!-- Licence document -->
            @if (pharmacy()!.licenceSignedUrl) {
              <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <h3 class="text-base font-semibold text-gray-900 mb-3">Licence pharmacie</h3>
                <img
                  [src]="pharmacy()!.licenceSignedUrl"
                  alt="Licence pharmacie"
                  class="max-w-full rounded-lg border border-gray-200"
                  (error)="onImageError($event)" />
              </div>
            }

            <!-- Stats -->
            @if (pharmacy()!.stats) {
              <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <h3 class="text-base font-semibold text-gray-900 mb-3">Statistiques</h3>
                <div class="grid grid-cols-3 gap-4">
                  <div class="text-center">
                    <p class="text-2xl font-bold text-gray-900">{{ pharmacy()!.stats!.totalOrders }}</p>
                    <p class="text-xs text-gray-500">Commandes</p>
                  </div>
                  <div class="text-center">
                    <p class="text-2xl font-bold text-gray-900">{{ formatCurrency(pharmacy()!.stats!.totalRevenue) }}</p>
                    <p class="text-xs text-gray-500">Chiffre d'affaires</p>
                  </div>
                  <div class="text-center">
                    <p class="text-2xl font-bold" [class]="pharmacy()!.stats!.acceptanceRate >= 80 ? 'text-green-600' : 'text-orange-600'">
                      {{ pharmacy()!.stats!.acceptanceRate }}%
                    </p>
                    <p class="text-xs text-gray-500">Taux acceptation</p>
                  </div>
                </div>
              </div>
            }

            <!-- Recent orders -->
            @if (pharmacy()!.recentOrders && pharmacy()!.recentOrders!.length > 0) {
              <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <h3 class="text-base font-semibold text-gray-900 mb-3">Commandes récentes</h3>
                <div class="space-y-2">
                  @for (order of pharmacy()!.recentOrders!; track order.id) {
                    <a [routerLink]="'/admin/orders/' + order.id"
                      class="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors">
                      <div>
                        <span class="text-sm font-mono text-gray-500">{{ order.id.slice(0, 8) }}</span>
                        <span class="text-sm text-gray-700 ml-2">{{ order.client.firstName }} {{ order.client.lastName }}</span>
                      </div>
                      <div class="flex items-center gap-3">
                        <span class="text-sm font-medium text-gray-900">{{ formatCurrency(order.totalAmount) }}</span>
                        <span class="inline-block px-2 py-0.5 text-xs font-medium rounded-full"
                          [class]="getOrderStatusColor(order.status)">
                          {{ getOrderStatusLabel(order.status) }}
                        </span>
                      </div>
                    </a>
                  }
                </div>
              </div>
            }
          </div>

          <!-- Right column (1/3) -->
          <div class="space-y-6">
            <!-- Status card -->
            <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h3 class="text-base font-semibold text-gray-900 mb-3">Statut</h3>
              <span class="inline-block px-3 py-1 text-sm font-medium rounded-full" [class]="getPharmacyStatusClass()">
                {{ getPharmacyStatusLabel() }}
              </span>
              <p class="text-xs text-gray-500 mt-3">
                Inscrite le {{ formatDate(pharmacy()!.createdAt) }}
              </p>
            </div>

            <!-- Actions card -->
            <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h3 class="text-base font-semibold text-gray-900 mb-3">Actions</h3>
              <div class="space-y-2">
                @if (!pharmacy()!.isValidated && pharmacy()!.user.isActive) {
                  <button (click)="validate()"
                    class="w-full text-sm bg-green-600 text-white hover:bg-green-700 px-4 py-2 rounded-lg font-medium transition-colors">
                    Valider la pharmacie
                  </button>
                  <button (click)="showRejectModal.set(true)"
                    class="w-full text-sm bg-red-50 text-red-700 hover:bg-red-100 px-4 py-2 rounded-lg font-medium transition-colors">
                    Refuser l'inscription
                  </button>
                }
                @if (pharmacy()!.user.isActive) {
                  <button (click)="block()"
                    class="w-full text-sm bg-red-50 text-red-700 hover:bg-red-100 px-4 py-2 rounded-lg font-medium transition-colors">
                    Bloquer le compte
                  </button>
                } @else {
                  <button (click)="unblock()"
                    class="w-full text-sm bg-green-50 text-green-700 hover:bg-green-100 px-4 py-2 rounded-lg font-medium transition-colors">
                    Débloquer le compte
                  </button>
                }
              </div>
            </div>

            <!-- Products count -->
            <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h3 class="text-base font-semibold text-gray-900 mb-1">Catalogue</h3>
              <p class="text-sm text-gray-600">{{ pharmacy()!._count?.products ?? 0 }} produits</p>
            </div>
          </div>
        </div>

        <!-- Reject modal -->
        @if (showRejectModal()) {
          <div class="fixed inset-0 bg-black/50 flex items-center justify-center z-50" role="dialog" tabindex="-1" (click)="showRejectModal.set(false)" (keydown.escape)="showRejectModal.set(false)">
            <div class="bg-white rounded-xl shadow-xl p-6 w-full max-w-md" role="document" (click)="$event.stopPropagation()" (keydown)="$event.stopPropagation()">
              <h3 class="text-lg font-semibold text-gray-900 mb-4">Refuser l'inscription</h3>
              <textarea
                [(ngModel)]="rejectReason"
                placeholder="Motif du refus (min. 5 caractères)..."
                rows="3"
                class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"></textarea>
              <div class="flex justify-end gap-3 mt-4">
                <button (click)="showRejectModal.set(false)"
                  class="px-4 py-2 text-sm text-gray-600 hover:text-gray-800">
                  Annuler
                </button>
                <button (click)="reject()"
                  [disabled]="rejectReason.length < 5"
                  class="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed">
                  Confirmer le refus
                </button>
              </div>
            </div>
          </div>
        }

        <!-- Toast -->
        @if (toast()) {
          <div class="fixed bottom-6 right-6 px-4 py-3 rounded-lg shadow-lg text-sm font-medium z-50"
            [class]="toast()!.type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'">
            {{ toast()!.message }}
          </div>
        }
      }
    </div>
  `,
})
export class PharmacyDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly adminService = inject(AdminService);
  private readonly api = inject(ApiService);

  readonly pharmacy = signal<AdminPharmacy | null>(null);
  readonly isLoading = signal(true);
  readonly showRejectModal = signal(false);
  readonly toast = signal<{ type: string; message: string } | null>(null);
  readonly isUploadingCover = signal(false);
  readonly showCropModal = signal(false);
  readonly cropFile = signal<File | null>(null);
  readonly coverImageUrl = signal<string | null>(null);

  rejectReason = '';

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) this.loadPharmacy(id);
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(amount);
  }

  formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  getPharmacyStatusLabel(): string {
    const p = this.pharmacy();
    if (!p) return '';
    if (!p.user.isActive) return 'Bloquée';
    return p.isValidated ? 'Validée' : 'En attente de validation';
  }

  getPharmacyStatusClass(): string {
    const p = this.pharmacy();
    if (!p) return '';
    if (!p.user.isActive) return 'bg-red-100 text-red-700';
    return p.isValidated ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700';
  }

  getOrderStatusLabel(status: string): string {
    return STATUS_LABELS[status as keyof typeof STATUS_LABELS] ?? status;
  }

  getOrderStatusColor(status: string): string {
    return STATUS_COLORS[status as keyof typeof STATUS_COLORS] ?? 'bg-gray-100 text-gray-700';
  }

  onImageError(event: Event): void {
    (event.target as HTMLImageElement).style.display = 'none';
  }

  validate(): void {
    const id = this.pharmacy()?.id;
    if (!id) return;
    this.adminService.validatePharmacy(id).subscribe({
      next: () => {
        this.showToast('success', 'Pharmacie validée avec succès');
        this.loadPharmacy(id);
      },
      error: () => this.showToast('error', 'Erreur lors de la validation'),
    });
  }

  reject(): void {
    const id = this.pharmacy()?.id;
    if (!id || this.rejectReason.length < 5) return;
    this.adminService.rejectPharmacy(id, this.rejectReason).subscribe({
      next: () => {
        this.showRejectModal.set(false);
        this.rejectReason = '';
        this.showToast('success', 'Inscription refusée');
        this.loadPharmacy(id);
      },
      error: () => this.showToast('error', 'Erreur lors du refus'),
    });
  }

  block(): void {
    const id = this.pharmacy()?.id;
    if (!id) return;
    this.adminService.blockPharmacy(id).subscribe({
      next: () => {
        this.showToast('success', 'Pharmacie bloquée');
        this.loadPharmacy(id);
      },
      error: () => this.showToast('error', 'Erreur lors du blocage'),
    });
  }

  unblock(): void {
    const id = this.pharmacy()?.id;
    if (!id) return;
    this.adminService.unblockPharmacy(id).subscribe({
      next: () => {
        this.showToast('success', 'Pharmacie débloquée');
        this.loadPharmacy(id);
      },
      error: () => this.showToast('error', 'Erreur lors du déblocage'),
    });
  }

  onAdminCoverSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      this.showToast('error', 'Fichier trop volumineux (max 10 MB)');
      return;
    }
    this.cropFile.set(file);
    this.showCropModal.set(true);
    // Reset input so same file can be re-selected
    (event.target as HTMLInputElement).value = '';
  }

  async onCropped(blob: Blob): Promise<void> {
    this.showCropModal.set(false);
    this.cropFile.set(null);

    const id = this.pharmacy()?.id;
    if (!id) return;

    this.isUploadingCover.set(true);
    try {
      const file = new File([blob], 'cover.jpg', { type: 'image/jpeg' });
      const result = await firstValueFrom(
        this.api.upload<{ key: string; url: string }>('/upload/pharmacy-cover', file),
      );
      await firstValueFrom(
        this.adminService.updatePharmacyCover(id, result.key),
      );
      this.coverImageUrl.set(result.url);
      this.showToast('success', 'Photo de couverture mise à jour');
    } catch {
      this.showToast('error', "Erreur lors de l'upload");
    } finally {
      this.isUploadingCover.set(false);
    }
  }

  removeAdminCover(): void {
    const id = this.pharmacy()?.id;
    if (!id) return;
    this.adminService.updatePharmacyCover(id, null).subscribe({
      next: () => {
        this.coverImageUrl.set(null);
        this.showToast('success', 'Photo de couverture supprimée');
      },
      error: () => this.showToast('error', 'Erreur lors de la suppression'),
    });
  }

  private loadPharmacy(id: string): void {
    this.adminService.getPharmacy(id).subscribe({
      next: (data) => {
        this.pharmacy.set(data);
        this.coverImageUrl.set(data.coverImageSignedUrl ?? null);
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
