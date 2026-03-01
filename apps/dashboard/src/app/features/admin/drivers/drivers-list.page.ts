import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';
import { AdminDriver } from '../../../core/models/admin.models';

const VEHICLE_LABELS: Record<string, string> = {
  BICYCLE: 'Vélo',
  SCOOTER: 'Scooter',
  CAR: 'Voiture',
};

@Component({
  selector: 'dash-drivers-list',
  standalone: true,
  imports: [RouterLink, FormsModule],
  template: `
    <div class="p-6 max-w-7xl mx-auto">
      <div class="flex items-center justify-between mb-6">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">Livreurs</h1>
          <p class="text-sm text-gray-500 mt-1">{{ total() }} livreurs au total</p>
        </div>
      </div>

      <!-- Filters -->
      <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-4">
        <div class="flex flex-wrap gap-3">
          <select class="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
            [(ngModel)]="filterStatus" (ngModelChange)="onFilterChange()">
            <option value="">Tous les statuts</option>
            <option value="pending">En attente</option>
            <option value="validated">Validé</option>
            <option value="blocked">Bloqué</option>
          </select>
          <select class="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
            [(ngModel)]="filterVehicle" (ngModelChange)="onFilterChange()">
            <option value="">Tous les véhicules</option>
            <option value="BICYCLE">Vélo</option>
            <option value="SCOOTER">Scooter</option>
            <option value="CAR">Voiture</option>
          </select>
          <input type="text" placeholder="Rechercher par nom..."
            class="border border-gray-300 rounded-lg px-3 py-2 text-sm flex-1 min-w-48 focus:ring-2 focus:ring-primary-500"
            [(ngModel)]="filterSearch" (ngModelChange)="onFilterChange()" />
          @if (filterStatus || filterVehicle || filterSearch) {
            <button (click)="resetFilters()" class="text-sm text-gray-500 hover:text-gray-700 px-3 py-2">Réinitialiser</button>
          }
        </div>
      </div>

      <!-- Table -->
      <div class="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        @if (isLoading()) {
          <div class="p-10 text-center text-gray-500">Chargement...</div>
        } @else if (drivers().length === 0) {
          <div class="p-10 text-center text-gray-500">Aucun livreur trouvé</div>
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full">
              <thead>
                <tr class="border-b border-gray-100">
                  <th class="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Nom</th>
                  <th class="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Véhicule</th>
                  <th class="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Statut</th>
                  <th class="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Note</th>
                  <th class="text-right text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Courses</th>
                  <th class="text-right text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (driver of drivers(); track driver.id) {
                  <tr class="border-b border-gray-50 hover:bg-gray-50 cursor-pointer transition-colors"
                    [routerLink]="'/admin/drivers/' + driver.id">
                    <td class="px-4 py-3">
                      <p class="text-sm font-medium text-gray-900">{{ driver.firstName }} {{ driver.lastName }}</p>
                      <p class="text-xs text-gray-400">{{ driver.user.email }}</p>
                    </td>
                    <td class="px-4 py-3 text-sm text-gray-600">{{ getVehicleLabel(driver.vehicleType) }}</td>
                    <td class="px-4 py-3">
                      <span class="inline-block px-2 py-0.5 text-xs font-medium rounded-full" [class]="getStatusClass(driver)">
                        {{ getStatusLabel(driver) }}
                      </span>
                    </td>
                    <td class="px-4 py-3 text-sm">
                      @if (driver.averageRating) {
                        <span class="text-yellow-600 font-medium">{{ driver.averageRating }}/5</span>
                      } @else {
                        <span class="text-gray-400">—</span>
                      }
                    </td>
                    <td class="px-4 py-3 text-sm text-gray-900 text-right font-medium">{{ driver._count?.orders ?? 0 }}</td>
                    <td class="px-4 py-3 text-right" (click)="$event.stopPropagation()">
                      @if (!driver.isValidated && driver.user.isActive) {
                        <button (click)="quickValidate(driver)"
                          class="text-xs bg-green-50 text-green-700 hover:bg-green-100 px-2.5 py-1 rounded-md font-medium transition-colors">
                          Valider
                        </button>
                      }
                      @if (driver.user.isActive && driver.isValidated) {
                        <button (click)="quickBlock(driver)"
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
export class DriversListPage implements OnInit {
  private readonly adminService = inject(AdminService);

  readonly drivers = signal<AdminDriver[]>([]);
  readonly isLoading = signal(true);
  readonly currentPage = signal(1);
  readonly total = signal(0);
  readonly totalPages = signal(0);

  filterStatus = '';
  filterVehicle = '';
  filterSearch = '';
  private filterTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void { this.loadData(); }

  onFilterChange(): void {
    if (this.filterTimer) clearTimeout(this.filterTimer);
    this.filterTimer = setTimeout(() => { this.currentPage.set(1); this.loadData(); }, 300);
  }

  resetFilters(): void {
    this.filterStatus = '';
    this.filterVehicle = '';
    this.filterSearch = '';
    this.currentPage.set(1);
    this.loadData();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) return;
    this.currentPage.set(page);
    this.loadData();
  }

  getVehicleLabel(type: string): string { return VEHICLE_LABELS[type] ?? type; }

  getStatusLabel(d: AdminDriver): string {
    if (!d.user.isActive) return 'Bloqué';
    return d.isValidated ? 'Validé' : 'En attente';
  }

  getStatusClass(d: AdminDriver): string {
    if (!d.user.isActive) return 'bg-red-100 text-red-700';
    return d.isValidated ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700';
  }

  quickValidate(driver: AdminDriver): void {
    this.adminService.validateDriver(driver.id).subscribe({ next: () => this.loadData() });
  }

  quickBlock(driver: AdminDriver): void {
    this.adminService.blockDriver(driver.id).subscribe({ next: () => this.loadData() });
  }

  private loadData(): void {
    this.isLoading.set(true);
    const params: Record<string, unknown> = { page: this.currentPage(), limit: 20 };
    if (this.filterStatus) params['status'] = this.filterStatus;
    if (this.filterVehicle) params['vehicleType'] = this.filterVehicle;
    if (this.filterSearch) params['search'] = this.filterSearch;
    this.adminService.getDrivers(params).subscribe({
      next: (res) => { this.drivers.set(res.data); this.total.set(res.meta.total); this.totalPages.set(res.meta.totalPages); this.isLoading.set(false); },
      error: () => this.isLoading.set(false),
    });
  }
}
