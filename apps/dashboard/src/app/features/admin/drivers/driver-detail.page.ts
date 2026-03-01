import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';
import { AdminDriver } from '../../../core/models/admin.models';
import { STATUS_LABELS, STATUS_COLORS } from '../../../core/models/order.models';

const VEHICLE_LABELS: Record<string, string> = { BICYCLE: 'Vélo', SCOOTER: 'Scooter', CAR: 'Voiture' };

@Component({
  selector: 'dash-driver-detail',
  standalone: true,
  imports: [RouterLink, FormsModule],
  template: `
    <div class="p-6 max-w-7xl mx-auto">
      <a routerLink="/admin/drivers" class="text-sm text-primary-600 hover:text-primary-700 mb-4 inline-block">&larr; Retour aux livreurs</a>

      @if (isLoading()) {
        <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-10 text-center text-gray-500">Chargement...</div>
      } @else if (driver()) {
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <!-- Left column -->
          <div class="lg:col-span-2 space-y-6">
            <!-- Info -->
            <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h2 class="text-lg font-semibold text-gray-900 mb-4">{{ driver()!.firstName }} {{ driver()!.lastName }}</h2>
              <div class="grid grid-cols-2 gap-4">
                <div><p class="text-xs text-gray-500 uppercase">Email</p><p class="text-sm text-gray-900">{{ driver()!.user.email }}</p></div>
                <div><p class="text-xs text-gray-500 uppercase">Téléphone</p><p class="text-sm text-gray-900">{{ driver()!.user.phone ?? '—' }}</p></div>
                <div><p class="text-xs text-gray-500 uppercase">Véhicule</p><p class="text-sm text-gray-900">{{ getVehicleLabel(driver()!.vehicleType) }}</p></div>
                <div><p class="text-xs text-gray-500 uppercase">Disponible</p><p class="text-sm" [class]="driver()!.isAvailable ? 'text-green-600' : 'text-gray-500'">{{ driver()!.isAvailable ? 'Oui' : 'Non' }}</p></div>
              </div>
            </div>

            <!-- KYC Documents -->
            <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h3 class="text-base font-semibold text-gray-900 mb-4">Documents KYC</h3>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <!-- ID Document -->
                <div class="border border-gray-200 rounded-lg p-4">
                  <p class="text-xs font-medium text-gray-500 uppercase mb-2">Pièce d'identité</p>
                  @if (driver()!.idDocSignedUrl) {
                    <img [src]="driver()!.idDocSignedUrl" alt="Pièce d'identité" class="w-full rounded-md max-h-48 object-contain" (error)="onImageError($event)" />
                  } @else {
                    <p class="text-sm text-gray-400 italic">Non soumise</p>
                  }
                </div>
                <!-- Kbis -->
                <div class="border border-gray-200 rounded-lg p-4">
                  <p class="text-xs font-medium text-gray-500 uppercase mb-2">Kbis</p>
                  @if (driver()!.kbisSignedUrl) {
                    <img [src]="driver()!.kbisSignedUrl" alt="Kbis" class="w-full rounded-md max-h-48 object-contain" (error)="onImageError($event)" />
                  } @else {
                    <p class="text-sm text-gray-400 italic">Non soumis</p>
                  }
                </div>
                <!-- Vehicle photo -->
                <div class="border border-gray-200 rounded-lg p-4">
                  <p class="text-xs font-medium text-gray-500 uppercase mb-2">Photo véhicule</p>
                  @if (driver()!.vehiclePhotoSignedUrl) {
                    <img [src]="driver()!.vehiclePhotoSignedUrl" alt="Véhicule" class="w-full rounded-md max-h-48 object-contain" (error)="onImageError($event)" />
                  } @else {
                    <p class="text-sm text-gray-400 italic">Non soumise</p>
                  }
                </div>
                <!-- IBAN -->
                <div class="border border-gray-200 rounded-lg p-4">
                  <p class="text-xs font-medium text-gray-500 uppercase mb-2">IBAN</p>
                  <p class="text-sm font-mono text-gray-900">{{ driver()!.ribIban ?? '—' }}</p>
                </div>
              </div>
            </div>

            <!-- Stats -->
            <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h3 class="text-base font-semibold text-gray-900 mb-3">Statistiques</h3>
              <div class="grid grid-cols-3 gap-4">
                <div class="text-center">
                  <p class="text-2xl font-bold text-gray-900">{{ driver()!._count?.orders ?? 0 }}</p>
                  <p class="text-xs text-gray-500">Courses</p>
                </div>
                <div class="text-center">
                  <p class="text-2xl font-bold text-gray-900">{{ formatCurrency(driver()!.totalEarnings ?? 0) }}</p>
                  <p class="text-xs text-gray-500">Gains totaux</p>
                </div>
                <div class="text-center">
                  <p class="text-2xl font-bold text-yellow-600">
                    @if (driver()!.averageRating) { {{ driver()!.averageRating }}/5 } @else { — }
                  </p>
                  <p class="text-xs text-gray-500">{{ driver()!.reviewCount ?? 0 }} avis</p>
                </div>
              </div>
            </div>

            <!-- Recent orders -->
            @if (driver()!.recentOrders && driver()!.recentOrders!.length > 0) {
              <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <h3 class="text-base font-semibold text-gray-900 mb-3">Livraisons récentes</h3>
                <div class="space-y-2">
                  @for (order of driver()!.recentOrders!; track order.id) {
                    <a [routerLink]="'/admin/orders/' + order.id" class="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors">
                      <div>
                        <span class="text-sm font-mono text-gray-500">{{ order.id.slice(0, 8) }}</span>
                        <span class="text-sm text-gray-700 ml-2">{{ order.pharmacy.name }}</span>
                      </div>
                      <div class="flex items-center gap-3">
                        <span class="text-sm font-medium text-gray-900">{{ formatCurrency(order.deliveryFee) }}</span>
                        <span class="inline-block px-2 py-0.5 text-xs font-medium rounded-full" [class]="getOrderStatusColor(order.status)">{{ getOrderStatusLabel(order.status) }}</span>
                      </div>
                    </a>
                  }
                </div>
              </div>
            }

            <!-- Reviews -->
            @if (driver()!.reviews && driver()!.reviews!.length > 0) {
              <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <h3 class="text-base font-semibold text-gray-900 mb-3">Avis clients</h3>
                <div class="space-y-3">
                  @for (review of driver()!.reviews!; track review.id) {
                    <div class="border-b border-gray-50 pb-3 last:border-0">
                      <div class="flex items-center justify-between">
                        <span class="text-sm text-gray-700">{{ review.client.firstName }} {{ review.client.lastName }}</span>
                        <span class="text-sm text-yellow-600 font-medium">{{ review.rating }}/5</span>
                      </div>
                      @if (review.comment) {
                        <p class="text-sm text-gray-500 mt-1">{{ review.comment }}</p>
                      }
                    </div>
                  }
                </div>
              </div>
            }
          </div>

          <!-- Right column -->
          <div class="space-y-6">
            <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h3 class="text-base font-semibold text-gray-900 mb-3">Statut</h3>
              <span class="inline-block px-3 py-1 text-sm font-medium rounded-full" [class]="getDriverStatusClass()">{{ getDriverStatusLabel() }}</span>
              <p class="text-xs text-gray-500 mt-3">Inscrit le {{ formatDate(driver()!.createdAt) }}</p>
            </div>

            <!-- Alerts -->
            @if (hasAlerts()) {
              <div class="bg-orange-50 border border-orange-200 rounded-xl p-4">
                <h3 class="text-sm font-semibold text-orange-800 mb-2">Alertes</h3>
                @if (driver()!.averageRating !== null && driver()!.averageRating !== undefined && driver()!.averageRating! < 3) {
                  <p class="text-sm text-orange-700">Note inférieure à 3/5</p>
                }
              </div>
            }

            <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h3 class="text-base font-semibold text-gray-900 mb-3">Actions</h3>
              <div class="space-y-2">
                @if (!driver()!.isValidated && driver()!.user.isActive) {
                  <button (click)="validate()" class="w-full text-sm bg-green-600 text-white hover:bg-green-700 px-4 py-2 rounded-lg font-medium transition-colors">Valider le KYC</button>
                  <button (click)="showRejectModal.set(true)" class="w-full text-sm bg-red-50 text-red-700 hover:bg-red-100 px-4 py-2 rounded-lg font-medium transition-colors">Refuser un document</button>
                }
                @if (driver()!.user.isActive) {
                  <button (click)="block()" class="w-full text-sm bg-red-50 text-red-700 hover:bg-red-100 px-4 py-2 rounded-lg font-medium transition-colors">Bloquer le compte</button>
                } @else {
                  <button (click)="unblock()" class="w-full text-sm bg-green-50 text-green-700 hover:bg-green-100 px-4 py-2 rounded-lg font-medium transition-colors">Débloquer le compte</button>
                }
              </div>
            </div>
          </div>
        </div>

        <!-- Reject modal -->
        @if (showRejectModal()) {
          <div class="fixed inset-0 bg-black/50 flex items-center justify-center z-50" role="dialog" tabindex="-1" (click)="showRejectModal.set(false)" (keydown.escape)="showRejectModal.set(false)">
            <div class="bg-white rounded-xl shadow-xl p-6 w-full max-w-md" role="document" (click)="$event.stopPropagation()" (keydown)="$event.stopPropagation()">
              <h3 class="text-lg font-semibold text-gray-900 mb-4">Refuser un document</h3>
              <select [(ngModel)]="rejectDocument" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mb-3">
                <option value="">Sélectionner le document</option>
                <option value="idDoc">Pièce d'identité</option>
                <option value="kbis">Kbis</option>
                <option value="vehicle">Photo véhicule</option>
              </select>
              <textarea [(ngModel)]="rejectReason" placeholder="Motif du refus (min. 5 caractères)..." rows="3"
                class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"></textarea>
              <div class="flex justify-end gap-3 mt-4">
                <button (click)="showRejectModal.set(false)" class="px-4 py-2 text-sm text-gray-600 hover:text-gray-800">Annuler</button>
                <button (click)="reject()" [disabled]="rejectReason.length < 5"
                  class="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed">Confirmer</button>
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
      }
    </div>
  `,
})
export class DriverDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly adminService = inject(AdminService);

  readonly driver = signal<AdminDriver | null>(null);
  readonly isLoading = signal(true);
  readonly showRejectModal = signal(false);
  readonly toast = signal<{ type: string; message: string } | null>(null);

  rejectReason = '';
  rejectDocument = '';

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) this.loadDriver(id);
  }

  getVehicleLabel(type: string): string { return VEHICLE_LABELS[type] ?? type; }
  formatCurrency(amount: number): string { return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(amount); }
  formatDate(dateStr: string): string { return new Date(dateStr).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); }
  getOrderStatusLabel(status: string): string { return STATUS_LABELS[status as keyof typeof STATUS_LABELS] ?? status; }
  getOrderStatusColor(status: string): string { return STATUS_COLORS[status as keyof typeof STATUS_COLORS] ?? 'bg-gray-100 text-gray-700'; }
  onImageError(event: Event): void { (event.target as HTMLImageElement).style.display = 'none'; }

  getDriverStatusLabel(): string {
    const d = this.driver();
    if (!d) return '';
    if (!d.user.isActive) return 'Bloqué';
    return d.isValidated ? 'Validé' : 'En attente KYC';
  }

  getDriverStatusClass(): string {
    const d = this.driver();
    if (!d) return '';
    if (!d.user.isActive) return 'bg-red-100 text-red-700';
    return d.isValidated ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700';
  }

  hasAlerts(): boolean {
    const d = this.driver();
    if (!d) return false;
    return (d.averageRating !== null && d.averageRating !== undefined && d.averageRating < 3);
  }

  validate(): void {
    const id = this.driver()?.id;
    if (!id) return;
    this.adminService.validateDriver(id).subscribe({
      next: () => { this.showToast('success', 'KYC validé'); this.loadDriver(id); },
      error: () => this.showToast('error', 'Erreur lors de la validation'),
    });
  }

  reject(): void {
    const id = this.driver()?.id;
    if (!id || this.rejectReason.length < 5) return;
    this.adminService.rejectDriver(id, this.rejectReason, this.rejectDocument || undefined).subscribe({
      next: () => { this.showRejectModal.set(false); this.rejectReason = ''; this.rejectDocument = ''; this.showToast('success', 'Document refusé'); this.loadDriver(id); },
      error: () => this.showToast('error', 'Erreur lors du refus'),
    });
  }

  block(): void {
    const id = this.driver()?.id;
    if (!id) return;
    this.adminService.blockDriver(id).subscribe({
      next: () => { this.showToast('success', 'Livreur bloqué'); this.loadDriver(id); },
      error: () => this.showToast('error', 'Erreur lors du blocage'),
    });
  }

  unblock(): void {
    const id = this.driver()?.id;
    if (!id) return;
    this.adminService.unblockDriver(id).subscribe({
      next: () => { this.showToast('success', 'Livreur débloqué'); this.loadDriver(id); },
      error: () => this.showToast('error', 'Erreur lors du déblocage'),
    });
  }

  private loadDriver(id: string): void {
    this.adminService.getDriver(id).subscribe({
      next: (data) => { this.driver.set(data); this.isLoading.set(false); },
      error: () => this.isLoading.set(false),
    });
  }

  private showToast(type: string, message: string): void {
    this.toast.set({ type, message });
    setTimeout(() => this.toast.set(null), 3000);
  }
}
