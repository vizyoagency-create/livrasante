import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';
import { AdminClient } from '../../../core/models/admin.models';

@Component({
  selector: 'dash-clients-list',
  standalone: true,
  imports: [RouterLink, FormsModule],
  template: `
    <div class="p-6 max-w-7xl mx-auto">
      <div class="flex items-center justify-between mb-6">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">Clients</h1>
          <p class="text-sm text-gray-500 mt-1">{{ total() }} clients au total</p>
        </div>
      </div>

      <!-- Search -->
      <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-4">
        <input type="text" placeholder="Rechercher par nom, email ou téléphone..."
          class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          [(ngModel)]="filterSearch" (ngModelChange)="onFilterChange()" />
      </div>

      <!-- Table -->
      <div class="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        @if (isLoading()) {
          <div class="p-10 text-center text-gray-500">Chargement...</div>
        } @else if (clients().length === 0) {
          <div class="p-10 text-center text-gray-500">Aucun client trouvé</div>
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full">
              <thead>
                <tr class="border-b border-gray-100">
                  <th class="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Nom</th>
                  <th class="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Email</th>
                  <th class="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Téléphone</th>
                  <th class="text-right text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Commandes</th>
                  <th class="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Inscription</th>
                  <th class="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Statut</th>
                  <th class="text-right text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (client of clients(); track client.id) {
                  <tr class="border-b border-gray-50 hover:bg-gray-50 cursor-pointer transition-colors"
                    [routerLink]="'/admin/clients/' + client.id">
                    <td class="px-4 py-3 text-sm font-medium text-gray-900">{{ client.firstName }} {{ client.lastName }}</td>
                    <td class="px-4 py-3 text-sm text-gray-600">{{ client.user.email }}</td>
                    <td class="px-4 py-3 text-sm text-gray-600">{{ client.user.phone ?? '—' }}</td>
                    <td class="px-4 py-3 text-sm text-gray-900 text-right font-medium">{{ client._count?.orders ?? 0 }}</td>
                    <td class="px-4 py-3 text-sm text-gray-500">{{ formatDate(client.createdAt) }}</td>
                    <td class="px-4 py-3">
                      <span class="inline-block px-2 py-0.5 text-xs font-medium rounded-full"
                        [class]="client.user.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'">
                        {{ client.user.isActive ? 'Actif' : 'Bloqué' }}
                      </span>
                    </td>
                    <td class="px-4 py-3 text-right" (click)="$event.stopPropagation()">
                      @if (client.user.isActive) {
                        <button (click)="quickBlock(client)"
                          class="text-xs bg-red-50 text-red-700 hover:bg-red-100 px-2.5 py-1 rounded-md font-medium transition-colors">Bloquer</button>
                      } @else {
                        <button (click)="quickUnblock(client)"
                          class="text-xs bg-green-50 text-green-700 hover:bg-green-100 px-2.5 py-1 rounded-md font-medium transition-colors">Débloquer</button>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          @if (totalPages() > 1) {
            <div class="flex items-center justify-between px-4 py-3 border-t border-gray-100">
              <p class="text-sm text-gray-500">{{ total() }} résultats — page {{ currentPage() }}/{{ totalPages() }}</p>
              <div class="flex gap-2">
                <button (click)="goToPage(currentPage() - 1)" [disabled]="currentPage() <= 1"
                  class="px-3 py-1.5 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed">Précédent</button>
                <button (click)="goToPage(currentPage() + 1)" [disabled]="currentPage() >= totalPages()"
                  class="px-3 py-1.5 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed">Suivant</button>
              </div>
            </div>
          }
        }
      </div>
    </div>
  `,
})
export class ClientsListPage implements OnInit {
  private readonly adminService = inject(AdminService);

  readonly clients = signal<AdminClient[]>([]);
  readonly isLoading = signal(true);
  readonly currentPage = signal(1);
  readonly total = signal(0);
  readonly totalPages = signal(0);

  filterSearch = '';
  private filterTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void { this.loadData(); }

  onFilterChange(): void {
    if (this.filterTimer) clearTimeout(this.filterTimer);
    this.filterTimer = setTimeout(() => { this.currentPage.set(1); this.loadData(); }, 300);
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) return;
    this.currentPage.set(page);
    this.loadData();
  }

  formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  quickBlock(client: AdminClient): void {
    this.adminService.blockClient(client.id).subscribe({ next: () => this.loadData() });
  }

  quickUnblock(client: AdminClient): void {
    this.adminService.unblockClient(client.id).subscribe({ next: () => this.loadData() });
  }

  private loadData(): void {
    this.isLoading.set(true);
    const params: Record<string, unknown> = { page: this.currentPage(), limit: 20 };
    if (this.filterSearch) params['search'] = this.filterSearch;
    this.adminService.getClients(params).subscribe({
      next: (res) => { this.clients.set(res.data); this.total.set(res.meta.total); this.totalPages.set(res.meta.totalPages); this.isLoading.set(false); },
      error: () => this.isLoading.set(false),
    });
  }
}
