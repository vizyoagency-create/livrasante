import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';
import {
  Order,
  OrderStatus,
  STATUS_LABELS,
  STATUS_COLORS,
} from '../../../core/models/order.models';
import { AuditLogEntry } from '../../../core/models/admin.models';

@Component({
  selector: 'dash-admin-order-detail',
  standalone: true,
  imports: [RouterLink, FormsModule],
  template: `
    <div class="p-6 max-w-7xl mx-auto">
      <a routerLink="/admin/orders" class="text-sm text-primary-600 hover:text-primary-700 mb-4 inline-block">&larr; Retour aux commandes</a>

      @if (isLoading()) {
        <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-10 text-center text-gray-500">Chargement...</div>
      } @else if (order()) {
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <!-- Left column -->
          <div class="lg:col-span-2 space-y-6">
            <!-- Header -->
            <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <div class="flex items-center justify-between mb-4">
                <h2 class="text-lg font-semibold text-gray-900">Commande <span class="font-mono text-gray-500">{{ order()!.id.slice(0, 8) }}...</span></h2>
                <span class="inline-block px-3 py-1 text-sm font-medium rounded-full" [class]="getStatusColor(order()!.status)">
                  {{ getStatusLabel(order()!.status) }}
                </span>
              </div>
              <div class="grid grid-cols-2 gap-4 text-sm">
                <div><p class="text-xs text-gray-500 uppercase">Créée le</p><p class="text-gray-900">{{ formatDateTime(order()!.createdAt) }}</p></div>
                @if (order()!.deliveredAt) {
                  <div><p class="text-xs text-gray-500 uppercase">Livrée le</p><p class="text-gray-900">{{ formatDateTime(order()!.deliveredAt!) }}</p></div>
                }
              </div>
            </div>

            <!-- Status timeline -->
            <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h3 class="text-base font-semibold text-gray-900 mb-4">Timeline</h3>
              <div class="space-y-3">
                @for (s of allStatuses; track s) {
                  <div class="flex items-center gap-3">
                    <div class="w-3 h-3 rounded-full" [class]="isStatusReached(s) ? 'bg-primary-500' : 'bg-gray-200'"></div>
                    <span class="text-sm" [class]="isStatusReached(s) ? 'text-gray-900 font-medium' : 'text-gray-400'">
                      {{ getStatusLabel(s) }}
                    </span>
                  </div>
                }
              </div>
            </div>

            <!-- Ordonnance -->
            @if (order()!.ordonnanceUrl) {
              <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <h3 class="text-base font-semibold text-gray-900 mb-3">Ordonnance</h3>
                <div class="bg-gray-50 rounded-lg p-4 flex items-center gap-3">
                  <span class="text-2xl">📋</span>
                  <a [href]="order()!.ordonnanceUrl" target="_blank" rel="noopener"
                    class="text-sm text-primary-600 hover:text-primary-700 font-medium">Voir l'ordonnance</a>
                </div>
              </div>
            }

            <!-- Health form -->
            @if (order()!.healthFormData) {
              <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <h3 class="text-base font-semibold text-gray-900 mb-3">Questionnaire de santé</h3>
                <div class="space-y-2">
                  @for (entry of getHealthFormEntries(); track entry.key) {
                    <div class="flex justify-between text-sm">
                      <span class="text-gray-500">{{ entry.key }}</span>
                      <span class="text-gray-900">{{ entry.value }}</span>
                    </div>
                  }
                </div>
              </div>
            }

            <!-- Items -->
            @if (order()!.items && order()!.items.length > 0) {
              <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <h3 class="text-base font-semibold text-gray-900 mb-3">Articles</h3>
                <div class="space-y-2">
                  @for (item of order()!.items; track item.id) {
                    <div class="flex items-center justify-between p-3 border border-gray-100 rounded-lg">
                      <div>
                        <p class="text-sm font-medium text-gray-900">{{ item.label }}</p>
                        <p class="text-xs text-gray-500">x{{ item.quantity }}
                          @if (item.isOrdonnance) { <span class="ml-1 text-orange-600">Ordonnance</span> }
                        </p>
                      </div>
                      <p class="text-sm font-medium text-gray-900">{{ formatCurrency(item.unitPrice * item.quantity) }}</p>
                    </div>
                  }
                </div>
              </div>
            }

            <!-- Messages (read-only) -->
            @if (order()!.messages && order()!.messages!.length > 0) {
              <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <h3 class="text-base font-semibold text-gray-900 mb-3">Chat (lecture seule)</h3>
                <div class="space-y-2 max-h-64 overflow-y-auto">
                  @for (msg of order()!.messages!; track msg.id) {
                    <div class="p-2 rounded-lg" [class]="msg.sender.role === 'CLIENT' ? 'bg-blue-50' : msg.sender.role === 'PHARMACY' ? 'bg-green-50' : 'bg-gray-50'">
                      <p class="text-xs font-medium" [class]="msg.sender.role === 'CLIENT' ? 'text-blue-700' : msg.sender.role === 'PHARMACY' ? 'text-green-700' : 'text-gray-700'">
                        {{ msg.sender.displayName }} ({{ msg.sender.role }})
                      </p>
                      <p class="text-sm text-gray-900">{{ msg.content }}</p>
                      <p class="text-xs text-gray-400 mt-1">{{ formatDateTime(msg.createdAt) }}</p>
                    </div>
                  }
                </div>
              </div>
            }

            <!-- Admin notes -->
            <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h3 class="text-base font-semibold text-gray-900 mb-3">Notes admin</h3>
              @if (notes().length > 0) {
                <div class="space-y-2 mb-4">
                  @for (note of notes(); track note.id) {
                    <div class="p-3 bg-yellow-50 border border-yellow-100 rounded-lg">
                      <p class="text-sm text-gray-900">{{ getNoteSafe(note.details) }}</p>
                      <p class="text-xs text-gray-400 mt-1">{{ formatDateTime(note.createdAt) }}</p>
                    </div>
                  }
                </div>
              } @else {
                <p class="text-sm text-gray-400 mb-4">Aucune note</p>
              }
              <div class="flex gap-2">
                <input type="text" placeholder="Ajouter une note..."
                  class="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
                  [(ngModel)]="noteContent" />
                <button (click)="addNote()" [disabled]="!noteContent.trim()"
                  class="px-4 py-2 text-sm bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium transition-colors">
                  Ajouter
                </button>
              </div>
            </div>
          </div>

          <!-- Right column -->
          <div class="space-y-6">
            <!-- Client -->
            <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h3 class="text-base font-semibold text-gray-900 mb-3">Client</h3>
              @if (order()!.client) {
                <p class="text-sm font-medium text-gray-900">{{ order()!.client!.firstName }} {{ order()!.client!.lastName }}</p>
                <p class="text-xs text-gray-500">{{ order()!.client!.user.phone ?? '—' }}</p>
                <a [routerLink]="'/admin/clients/' + order()!.clientId" class="text-xs text-primary-600 hover:text-primary-700 mt-1 inline-block">Voir le profil</a>
              }
            </div>

            <!-- Pharmacy -->
            <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h3 class="text-base font-semibold text-gray-900 mb-3">Pharmacie</h3>
              @if (order()!.pharmacy) {
                <p class="text-sm font-medium text-gray-900">{{ order()!.pharmacy!.name }}</p>
                <p class="text-xs text-gray-500">{{ order()!.pharmacy!.city }}</p>
                <a [routerLink]="'/admin/pharmacies/' + order()!.pharmacyId" class="text-xs text-primary-600 hover:text-primary-700 mt-1 inline-block">Voir le détail</a>
              }
            </div>

            <!-- Driver -->
            <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h3 class="text-base font-semibold text-gray-900 mb-3">Livreur</h3>
              @if (order()!.driver) {
                <p class="text-sm font-medium text-gray-900">{{ order()!.driver!.firstName }} {{ order()!.driver!.lastName }}</p>
                <p class="text-xs text-gray-500">{{ order()!.driver!.vehicleType }}</p>
                <a [routerLink]="'/admin/drivers/' + order()!.driverId" class="text-xs text-primary-600 hover:text-primary-700 mt-1 inline-block">Voir le profil</a>
              } @else {
                <p class="text-sm text-gray-400">Aucun livreur assigné</p>
              }
            </div>

            <!-- Address -->
            @if (order()!.address) {
              <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <h3 class="text-base font-semibold text-gray-900 mb-3">Adresse de livraison</h3>
                <p class="text-sm text-gray-900">{{ order()!.address!.street }}</p>
                <p class="text-sm text-gray-600">{{ order()!.address!.postalCode }} {{ order()!.address!.city }}</p>
              </div>
            }

            <!-- Payment -->
            @if (order()!.payment) {
              <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <h3 class="text-base font-semibold text-gray-900 mb-3">Paiement</h3>
                <div class="space-y-2 text-sm">
                  <div class="flex justify-between"><span class="text-gray-500">Total</span><span class="font-medium text-gray-900">{{ formatCurrency(order()!.payment!.amount) }}</span></div>
                  <div class="flex justify-between"><span class="text-gray-500">Commission</span><span class="text-gray-600">{{ formatCurrency(order()!.payment!.platformFee) }}</span></div>
                  <div class="flex justify-between"><span class="text-gray-500">Livreur</span><span class="text-gray-600">{{ formatCurrency(order()!.payment!.driverPayout) }}</span></div>
                  <div class="flex justify-between"><span class="text-gray-500">Pharmacie</span><span class="text-gray-600">{{ formatCurrency(order()!.payment!.pharmacyPayout) }}</span></div>
                  <div class="flex justify-between border-t border-gray-100 pt-2"><span class="text-gray-500">Statut</span>
                    <span class="font-medium" [class]="order()!.payment!.status === 'succeeded' ? 'text-green-600' : 'text-orange-600'">{{ order()!.payment!.status }}</span>
                  </div>
                </div>
              </div>
            }

            <!-- Actions -->
            <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h3 class="text-base font-semibold text-gray-900 mb-3">Actions admin</h3>
              <div class="space-y-2">
                <button (click)="showForceStatusModal.set(true)"
                  class="w-full text-sm bg-orange-50 text-orange-700 hover:bg-orange-100 px-4 py-2 rounded-lg font-medium transition-colors">
                  Forcer un statut
                </button>
                <button (click)="showReassignModal.set(true)"
                  class="w-full text-sm bg-blue-50 text-blue-700 hover:bg-blue-100 px-4 py-2 rounded-lg font-medium transition-colors">
                  Réassigner livreur
                </button>
                @if (order()!.payment && order()!.status !== 'CANCELLED') {
                  <button (click)="showRefundModal.set(true)"
                    class="w-full text-sm bg-red-50 text-red-700 hover:bg-red-100 px-4 py-2 rounded-lg font-medium transition-colors">
                    Rembourser
                  </button>
                }
              </div>
            </div>

            <!-- Refusal/Cancel reason -->
            @if (order()!.refusalReason || order()!.cancelReason) {
              <div class="bg-red-50 rounded-xl border border-red-100 p-6">
                <h3 class="text-base font-semibold text-red-700 mb-2">
                  {{ order()!.refusalReason ? 'Motif de refus' : "Motif d'annulation" }}
                </h3>
                <p class="text-sm text-red-600">{{ order()!.refusalReason ?? order()!.cancelReason }}</p>
              </div>
            }
          </div>
        </div>

        <!-- Force status modal -->
        @if (showForceStatusModal()) {
          <div class="fixed inset-0 bg-black/50 flex items-center justify-center z-50" role="dialog" tabindex="-1" (click)="showForceStatusModal.set(false)" (keydown.escape)="showForceStatusModal.set(false)">
            <div class="bg-white rounded-xl shadow-xl p-6 w-full max-w-md" role="document" (click)="$event.stopPropagation()" (keydown)="$event.stopPropagation()">
              <h3 class="text-lg font-semibold text-gray-900 mb-4">Forcer un statut</h3>
              <label for="force-status-select" class="block text-sm font-medium text-gray-700 mb-1">Nouveau statut</label>
              <select id="force-status-select" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mb-3 focus:ring-2 focus:ring-primary-500"
                [(ngModel)]="forceStatusValue">
                @for (s of allStatuses; track s) {
                  <option [value]="s">{{ getStatusLabel(s) }}</option>
                }
              </select>
              <label for="force-status-reason" class="block text-sm font-medium text-gray-700 mb-1">Motif</label>
              <textarea id="force-status-reason" rows="3" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mb-4 focus:ring-2 focus:ring-primary-500"
                [(ngModel)]="forceStatusReason" placeholder="Expliquez la raison du changement..."></textarea>
              <div class="flex gap-2 justify-end">
                <button (click)="showForceStatusModal.set(false)" class="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50">Annuler</button>
                <button (click)="doForceStatus()" [disabled]="!forceStatusReason.trim()"
                  class="px-4 py-2 text-sm bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:opacity-50 font-medium transition-colors">Confirmer</button>
              </div>
            </div>
          </div>
        }

        <!-- Reassign modal -->
        @if (showReassignModal()) {
          <div class="fixed inset-0 bg-black/50 flex items-center justify-center z-50" role="dialog" tabindex="-1" (click)="showReassignModal.set(false)" (keydown.escape)="showReassignModal.set(false)">
            <div class="bg-white rounded-xl shadow-xl p-6 w-full max-w-md" role="document" (click)="$event.stopPropagation()" (keydown)="$event.stopPropagation()">
              <h3 class="text-lg font-semibold text-gray-900 mb-4">Réassigner un livreur</h3>
              <label for="reassign-driver-id" class="block text-sm font-medium text-gray-700 mb-1">ID du livreur</label>
              <input id="reassign-driver-id" type="text" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mb-4 focus:ring-2 focus:ring-primary-500"
                [(ngModel)]="reassignDriverId" placeholder="Collez l'ID du livreur..." />
              <div class="flex gap-2 justify-end">
                <button (click)="showReassignModal.set(false)" class="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50">Annuler</button>
                <button (click)="doReassign()" [disabled]="!reassignDriverId.trim()"
                  class="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 font-medium transition-colors">Confirmer</button>
              </div>
            </div>
          </div>
        }

        <!-- Refund modal -->
        @if (showRefundModal()) {
          <div class="fixed inset-0 bg-black/50 flex items-center justify-center z-50" role="dialog" tabindex="-1" (click)="showRefundModal.set(false)" (keydown.escape)="showRefundModal.set(false)">
            <div class="bg-white rounded-xl shadow-xl p-6 w-full max-w-md" role="document" (click)="$event.stopPropagation()" (keydown)="$event.stopPropagation()">
              <h3 class="text-lg font-semibold text-gray-900 mb-4">Rembourser la commande</h3>
              <p class="text-sm text-gray-600 mb-4">
                Confirmez-vous le remboursement de <strong>{{ formatCurrency(order()!.payment!.amount) }}</strong> au client ?
                Cette action est irréversible.
              </p>
              <div class="flex gap-2 justify-end">
                <button (click)="showRefundModal.set(false)" class="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50">Annuler</button>
                <button (click)="doRefund()"
                  class="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium transition-colors">Rembourser</button>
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
export class AdminOrderDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly adminService = inject(AdminService);

  readonly order = signal<Order | null>(null);
  readonly notes = signal<AuditLogEntry[]>([]);
  readonly isLoading = signal(true);
  readonly toast = signal<{ type: string; message: string } | null>(null);

  readonly showForceStatusModal = signal(false);
  readonly showReassignModal = signal(false);
  readonly showRefundModal = signal(false);

  readonly allStatuses = Object.values(OrderStatus);

  forceStatusValue = OrderStatus.DELIVERED;
  forceStatusReason = '';
  reassignDriverId = '';
  noteContent = '';

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) this.loadOrder(id);
  }

  getStatusLabel(status: string): string { return STATUS_LABELS[status as keyof typeof STATUS_LABELS] ?? status; }
  getStatusColor(status: string): string { return STATUS_COLORS[status as keyof typeof STATUS_COLORS] ?? 'bg-gray-100 text-gray-700'; }
  formatCurrency(amount: number): string { return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(amount); }
  formatDateTime(dateStr: string): string { return new Date(dateStr).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }

  isStatusReached(status: string): boolean {
    const order = this.order();
    if (!order) return false;
    const idx = this.allStatuses.indexOf(status as OrderStatus);
    const currentIdx = this.allStatuses.indexOf(order.status);
    return idx <= currentIdx;
  }

  getHealthFormEntries(): Array<{ key: string; value: string }> {
    const data = this.order()?.healthFormData;
    if (!data) return [];
    return Object.entries(data).map(([key, value]) => ({ key, value: String(value) }));
  }

  getNoteSafe(details: Record<string, unknown> | null): string {
    if (!details) return '';
    return String(details['content'] ?? '');
  }

  addNote(): void {
    const id = this.order()?.id;
    if (!id || !this.noteContent.trim()) return;
    this.adminService.addNote(id, this.noteContent.trim()).subscribe({
      next: () => { this.noteContent = ''; this.showToast('success', 'Note ajoutée'); this.loadOrder(id); },
      error: () => this.showToast('error', "Erreur lors de l'ajout"),
    });
  }

  doForceStatus(): void {
    const id = this.order()?.id;
    if (!id || !this.forceStatusReason.trim()) return;
    this.adminService.forceStatus(id, this.forceStatusValue, this.forceStatusReason.trim()).subscribe({
      next: () => { this.showForceStatusModal.set(false); this.forceStatusReason = ''; this.showToast('success', 'Statut mis à jour'); this.loadOrder(id); },
      error: () => this.showToast('error', 'Erreur lors du changement de statut'),
    });
  }

  doReassign(): void {
    const id = this.order()?.id;
    if (!id || !this.reassignDriverId.trim()) return;
    this.adminService.reassignDriver(id, this.reassignDriverId.trim()).subscribe({
      next: () => { this.showReassignModal.set(false); this.reassignDriverId = ''; this.showToast('success', 'Livreur réassigné'); this.loadOrder(id); },
      error: () => this.showToast('error', 'Erreur lors de la réassignation'),
    });
  }

  doRefund(): void {
    const id = this.order()?.id;
    if (!id) return;
    this.adminService.refundOrder(id).subscribe({
      next: () => { this.showRefundModal.set(false); this.showToast('success', 'Remboursement effectué'); this.loadOrder(id); },
      error: () => this.showToast('error', 'Erreur lors du remboursement'),
    });
  }

  private loadOrder(id: string): void {
    this.adminService.getOrder(id).subscribe({
      next: (data) => {
        this.order.set(data);
        this.isLoading.set(false);
        // Extract notes from audit logs if available
        const orderAny = data as unknown as Record<string, unknown>;
        if (Array.isArray(orderAny['adminNotes'])) {
          this.notes.set(orderAny['adminNotes'] as AuditLogEntry[]);
        }
      },
      error: () => this.isLoading.set(false),
    });
  }

  private showToast(type: string, message: string): void {
    this.toast.set({ type, message });
    setTimeout(() => this.toast.set(null), 3000);
  }
}
