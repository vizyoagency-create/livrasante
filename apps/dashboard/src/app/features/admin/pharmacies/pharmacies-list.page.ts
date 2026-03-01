import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';
import { AdminPharmacy } from '../../../core/models/admin.models';

@Component({
  selector: 'dash-pharmacies-list',
  standalone: true,
  imports: [RouterLink, FormsModule],
  template: `
    <div class="p-6 max-w-7xl mx-auto">
      <!-- Header -->
      <div class="flex items-center justify-between mb-6">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">Pharmacies</h1>
          <p class="text-sm text-gray-500 mt-1">{{ total() }} pharmacies au total</p>
        </div>
      </div>

      <!-- Filters -->
      <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-4">
        <div class="flex flex-wrap gap-3">
          <select
            class="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            [(ngModel)]="filterStatus"
            (ngModelChange)="onFilterChange()">
            <option value="">Tous les statuts</option>
            <option value="pending">En attente</option>
            <option value="validated">Validée</option>
            <option value="blocked">Bloquée</option>
          </select>
          <input
            type="text"
            placeholder="Ville..."
            class="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            [(ngModel)]="filterCity"
            (ngModelChange)="onFilterChange()" />
          <input
            type="text"
            placeholder="Rechercher nom / SIRET..."
            class="border border-gray-300 rounded-lg px-3 py-2 text-sm flex-1 min-w-48 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            [(ngModel)]="filterSearch"
            (ngModelChange)="onFilterChange()" />
          @if (filterStatus || filterCity || filterSearch) {
            <button
              (click)="resetFilters()"
              class="text-sm text-gray-500 hover:text-gray-700 px-3 py-2">
              Réinitialiser
            </button>
          }
        </div>
      </div>

      <!-- Table -->
      <div class="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        @if (isLoading()) {
          <div class="p-10 text-center text-gray-500">Chargement...</div>
        } @else if (pharmacies().length === 0) {
          <div class="p-10 text-center text-gray-500">Aucune pharmacie trouvée</div>
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full">
              <thead>
                <tr class="border-b border-gray-100">
                  <th class="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Nom</th>
                  <th class="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Ville</th>
                  <th class="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">SIRET</th>
                  <th class="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Statut</th>
                  <th class="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Inscription</th>
                  <th class="text-right text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Commandes</th>
                  <th class="text-right text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (pharmacy of pharmacies(); track pharmacy.id) {
                  <tr
                    class="border-b border-gray-50 hover:bg-gray-50 cursor-pointer transition-colors"
                    [routerLink]="'/admin/pharmacies/' + pharmacy.id">
                    <td class="px-4 py-3">
                      <p class="text-sm font-medium text-gray-900">{{ pharmacy.name }}</p>
                      <p class="text-xs text-gray-400">{{ pharmacy.user.email }}</p>
                    </td>
                    <td class="px-4 py-3 text-sm text-gray-600">{{ pharmacy.city }}</td>
                    <td class="px-4 py-3 text-sm text-gray-600 font-mono">{{ pharmacy.siret }}</td>
                    <td class="px-4 py-3">
                      <span class="inline-block px-2 py-0.5 text-xs font-medium rounded-full" [class]="getStatusClass(pharmacy)">
                        {{ getStatusLabel(pharmacy) }}
                      </span>
                    </td>
                    <td class="px-4 py-3 text-sm text-gray-500">{{ formatDate(pharmacy.createdAt) }}</td>
                    <td class="px-4 py-3 text-sm text-gray-900 text-right font-medium">{{ pharmacy._count?.orders ?? 0 }}</td>
                    <td class="px-4 py-3 text-right" (click)="$event.stopPropagation()">
                      @if (!pharmacy.isValidated && pharmacy.user.isActive) {
                        <button
                          (click)="quickValidate(pharmacy)"
                          class="text-xs bg-green-50 text-green-700 hover:bg-green-100 px-2.5 py-1 rounded-md font-medium transition-colors">
                          Valider
                        </button>
                      }
                      @if (pharmacy.user.isActive && pharmacy.isValidated) {
                        <button
                          (click)="quickBlock(pharmacy)"
                          class="text-xs bg-red-50 text-red-700 hover:bg-red-100 px-2.5 py-1 rounded-md font-medium transition-colors">
                          Bloquer
                        </button>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <!-- Pagination -->
          @if (totalPages() > 1) {
            <div class="flex items-center justify-between px-4 py-3 border-t border-gray-100">
              <p class="text-sm text-gray-500">{{ total() }} résultats — page {{ currentPage() }}/{{ totalPages() }}</p>
              <div class="flex gap-2">
                <button
                  (click)="goToPage(currentPage() - 1)"
                  [disabled]="currentPage() <= 1"
                  class="px-3 py-1.5 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed">
                  Précédent
                </button>
                <button
                  (click)="goToPage(currentPage() + 1)"
                  [disabled]="currentPage() >= totalPages()"
                  class="px-3 py-1.5 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed">
                  Suivant
                </button>
              </div>
            </div>
          }
        }
      </div>
    </div>
  `,
})
export class PharmaciesListPage implements OnInit {
  private readonly adminService = inject(AdminService);

  readonly pharmacies = signal<AdminPharmacy[]>([]);
  readonly isLoading = signal(true);
  readonly currentPage = signal(1);
  readonly total = signal(0);
  readonly totalPages = signal(0);

  filterStatus = '';
  filterCity = '';
  filterSearch = '';

  private filterTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void {
    this.loadData();
  }

  onFilterChange(): void {
    if (this.filterTimer) clearTimeout(this.filterTimer);
    this.filterTimer = setTimeout(() => {
      this.currentPage.set(1);
      this.loadData();
    }, 300);
  }

  resetFilters(): void {
    this.filterStatus = '';
    this.filterCity = '';
    this.filterSearch = '';
    this.currentPage.set(1);
    this.loadData();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) return;
    this.currentPage.set(page);
    this.loadData();
  }

  getStatusLabel(p: AdminPharmacy): string {
    if (!p.user.isActive) return 'Bloquée';
    return p.isValidated ? 'Validée' : 'En attente';
  }

  getStatusClass(p: AdminPharmacy): string {
    if (!p.user.isActive) return 'bg-red-100 text-red-700';
    return p.isValidated
      ? 'bg-green-100 text-green-700'
      : 'bg-orange-100 text-orange-700';
  }

  formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  }

  quickValidate(pharmacy: AdminPharmacy): void {
    this.adminService.validatePharmacy(pharmacy.id).subscribe({
      next: () => this.loadData(),
    });
  }

  quickBlock(pharmacy: AdminPharmacy): void {
    this.adminService.blockPharmacy(pharmacy.id).subscribe({
      next: () => this.loadData(),
    });
  }

  private loadData(): void {
    this.isLoading.set(true);
    const params: Record<string, unknown> = {
      page: this.currentPage(),
      limit: 20,
    };
    if (this.filterStatus) params['status'] = this.filterStatus;
    if (this.filterCity) params['city'] = this.filterCity;
    if (this.filterSearch) params['search'] = this.filterSearch;

    this.adminService.getPharmacies(params).subscribe({
      next: (res) => {
        this.pharmacies.set(res.data);
        this.total.set(res.meta.total);
        this.totalPages.set(res.meta.totalPages);
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false),
    });
  }
}
