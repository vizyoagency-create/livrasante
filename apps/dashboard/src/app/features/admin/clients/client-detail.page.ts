import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AdminService } from '../../../core/services/admin.service';
import { AdminClient } from '../../../core/models/admin.models';
import { STATUS_LABELS, STATUS_COLORS } from '../../../core/models/order.models';

@Component({
  selector: 'dash-client-detail',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="p-6 max-w-7xl mx-auto">
      <a routerLink="/admin/clients" class="text-sm text-primary-600 hover:text-primary-700 mb-4 inline-block">&larr; Retour aux clients</a>

      @if (isLoading()) {
        <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-10 text-center text-gray-500">Chargement...</div>
      } @else if (client()) {
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <!-- Left column -->
          <div class="lg:col-span-2 space-y-6">
            <!-- Info -->
            <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h2 class="text-lg font-semibold text-gray-900 mb-4">{{ client()!.firstName }} {{ client()!.lastName }}</h2>
              <div class="grid grid-cols-2 gap-4">
                <div><p class="text-xs text-gray-500 uppercase">Email</p><p class="text-sm text-gray-900">{{ client()!.user.email }}</p></div>
                <div><p class="text-xs text-gray-500 uppercase">Téléphone</p><p class="text-sm text-gray-900">{{ client()!.user.phone ?? '—' }}</p></div>
              </div>
            </div>

            <!-- Addresses -->
            @if (client()!.addresses && client()!.addresses!.length > 0) {
              <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <h3 class="text-base font-semibold text-gray-900 mb-3">Adresses</h3>
                <div class="space-y-2">
                  @for (addr of client()!.addresses!; track addr.id) {
                    <div class="p-3 border border-gray-100 rounded-lg">
                      <p class="text-sm font-medium text-gray-900">{{ addr.label }}</p>
                      <p class="text-sm text-gray-600">{{ addr.street }}, {{ addr.postalCode }} {{ addr.city }}</p>
                    </div>
                  }
                </div>
              </div>
            }

            <!-- Health documents -->
            <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h3 class="text-base font-semibold text-gray-900 mb-3">Documents de santé</h3>
              <div class="flex gap-3">
                <span class="inline-block px-3 py-1 text-xs font-medium rounded-full"
                  [class]="client()!.carteVitaleUrl ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'">
                  {{ client()!.carteVitaleUrl ? 'Carte Vitale fournie' : 'Carte Vitale manquante' }}
                </span>
                <span class="inline-block px-3 py-1 text-xs font-medium rounded-full"
                  [class]="client()!.mutuelleUrl ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'">
                  {{ client()!.mutuelleUrl ? 'Mutuelle fournie' : 'Mutuelle manquante' }}
                </span>
              </div>
            </div>

            <!-- Recent orders -->
            @if (client()!.recentOrders && client()!.recentOrders!.length > 0) {
              <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <h3 class="text-base font-semibold text-gray-900 mb-3">Commandes récentes</h3>
                <div class="space-y-2">
                  @for (order of client()!.recentOrders!; track order.id) {
                    <a [routerLink]="'/admin/orders/' + order.id" class="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors">
                      <div>
                        <span class="text-sm font-mono text-gray-500">{{ order.id.slice(0, 8) }}</span>
                        <span class="text-sm text-gray-700 ml-2">{{ order.pharmacy.name }}</span>
                      </div>
                      <div class="flex items-center gap-3">
                        <span class="text-sm font-medium text-gray-900">{{ formatCurrency(order.totalAmount) }}</span>
                        <span class="inline-block px-2 py-0.5 text-xs font-medium rounded-full" [class]="getOrderStatusColor(order.status)">{{ getOrderStatusLabel(order.status) }}</span>
                      </div>
                    </a>
                  }
                </div>
              </div>
            }
          </div>

          <!-- Right column -->
          <div class="space-y-6">
            <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h3 class="text-base font-semibold text-gray-900 mb-3">Statut</h3>
              <span class="inline-block px-3 py-1 text-sm font-medium rounded-full"
                [class]="client()!.user.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'">
                {{ client()!.user.isActive ? 'Actif' : 'Bloqué' }}
              </span>
              <p class="text-xs text-gray-500 mt-3">Inscrit le {{ formatDate(client()!.createdAt) }}</p>
              <p class="text-sm text-gray-600 mt-1">{{ client()!._count?.orders ?? 0 }} commandes</p>
            </div>

            <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h3 class="text-base font-semibold text-gray-900 mb-3">Actions</h3>
              @if (client()!.user.isActive) {
                <button (click)="block()" class="w-full text-sm bg-red-50 text-red-700 hover:bg-red-100 px-4 py-2 rounded-lg font-medium transition-colors">Bloquer le compte</button>
              } @else {
                <button (click)="unblock()" class="w-full text-sm bg-green-50 text-green-700 hover:bg-green-100 px-4 py-2 rounded-lg font-medium transition-colors">Débloquer le compte</button>
              }
            </div>
          </div>
        </div>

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
export class ClientDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly adminService = inject(AdminService);

  readonly client = signal<AdminClient | null>(null);
  readonly isLoading = signal(true);
  readonly toast = signal<{ type: string; message: string } | null>(null);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) this.loadClient(id);
  }

  formatCurrency(amount: number): string { return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(amount); }
  formatDate(dateStr: string): string { return new Date(dateStr).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); }
  getOrderStatusLabel(status: string): string { return STATUS_LABELS[status as keyof typeof STATUS_LABELS] ?? status; }
  getOrderStatusColor(status: string): string { return STATUS_COLORS[status as keyof typeof STATUS_COLORS] ?? 'bg-gray-100 text-gray-700'; }

  block(): void {
    const id = this.client()?.id;
    if (!id) return;
    this.adminService.blockClient(id).subscribe({
      next: () => { this.showToast('success', 'Client bloqué'); this.loadClient(id); },
      error: () => this.showToast('error', 'Erreur lors du blocage'),
    });
  }

  unblock(): void {
    const id = this.client()?.id;
    if (!id) return;
    this.adminService.unblockClient(id).subscribe({
      next: () => { this.showToast('success', 'Client débloqué'); this.loadClient(id); },
      error: () => this.showToast('error', 'Erreur lors du déblocage'),
    });
  }

  private loadClient(id: string): void {
    this.adminService.getClient(id).subscribe({
      next: (data) => { this.client.set(data); this.isLoading.set(false); },
      error: () => this.isLoading.set(false),
    });
  }

  private showToast(type: string, message: string): void {
    this.toast.set({ type, message });
    setTimeout(() => this.toast.set(null), 3000);
  }
}
