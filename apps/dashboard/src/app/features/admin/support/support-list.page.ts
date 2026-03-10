import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';
import { WebSocketService } from '../../../core/services/websocket.service';
import {
  AdminSupportThread,
  SupportThreadStatus,
  SupportCategory,
  SupportSeverity,
} from '../../../core/models/admin.models';

@Component({
  selector: 'dash-support-list',
  standalone: true,
  imports: [RouterLink, FormsModule],
  template: `
    <div class="p-6 max-w-7xl mx-auto">
      <!-- Header -->
      <div class="flex items-center justify-between mb-6">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">Support</h1>
          <p class="text-sm text-gray-500 mt-1">{{ total() }} tickets au total</p>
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
            <option value="OPEN">Ouvert</option>
            <option value="RESOLVED">Résolu</option>
            <option value="ESCALATED">Escaladé</option>
          </select>
          <select
            class="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            [(ngModel)]="filterCategory"
            (ngModelChange)="onFilterChange()">
            <option value="">Toutes les catégories</option>
            <option value="ORDER">Commande</option>
            <option value="DELIVERY">Livraison</option>
            <option value="PAYMENT">Paiement</option>
            <option value="ACCOUNT">Compte</option>
            <option value="OTHER">Autre</option>
          </select>
          <select
            class="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            [(ngModel)]="filterSeverity"
            (ngModelChange)="onFilterChange()">
            <option value="">Toutes les gravités</option>
            <option value="LOW">Basse</option>
            <option value="MEDIUM">Moyenne</option>
            <option value="HIGH">Haute</option>
            <option value="CRITICAL">Critique</option>
          </select>
          @if (filterStatus || filterCategory || filterSeverity) {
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
        } @else if (threads().length === 0) {
          <div class="p-10 text-center text-gray-500">Aucun ticket trouvé</div>
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full">
              <thead>
                <tr class="border-b border-gray-100">
                  <th class="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Date</th>
                  <th class="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Client</th>
                  <th class="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Catégorie</th>
                  <th class="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Gravité</th>
                  <th class="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Statut</th>
                  <th class="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Résumé</th>
                  <th class="text-right text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Messages</th>
                </tr>
              </thead>
              <tbody>
                @for (thread of threads(); track thread.id) {
                  <tr
                    class="border-b border-gray-50 hover:bg-gray-50 cursor-pointer transition-colors"
                    [routerLink]="'/admin/support/' + thread.id">
                    <td class="px-4 py-3 text-sm text-gray-500 whitespace-nowrap">{{ formatDate(thread.createdAt) }}</td>
                    <td class="px-4 py-3">
                      <p class="text-sm font-medium text-gray-900">{{ thread.user.displayName }}</p>
                      <p class="text-xs text-gray-400">{{ thread.user.email ?? thread.user.phone ?? '—' }}</p>
                    </td>
                    <td class="px-4 py-3">
                      <span class="inline-block px-2 py-0.5 text-xs font-medium rounded-full" [class]="getCategoryClass(thread.category)">
                        {{ getCategoryLabel(thread.category) }}
                      </span>
                    </td>
                    <td class="px-4 py-3">
                      @if (thread.severity) {
                        <span class="inline-block px-2 py-0.5 text-xs font-medium rounded-full" [class]="getSeverityClass(thread.severity)">
                          {{ getSeverityLabel(thread.severity) }}
                        </span>
                      } @else {
                        <span class="text-xs text-gray-400">—</span>
                      }
                    </td>
                    <td class="px-4 py-3">
                      <span class="inline-block px-2 py-0.5 text-xs font-medium rounded-full" [class]="getStatusClass(thread.status)">
                        {{ getStatusLabel(thread.status) }}
                      </span>
                    </td>
                    <td class="px-4 py-3 text-sm text-gray-600 max-w-xs truncate">{{ thread.summary ?? '—' }}</td>
                    <td class="px-4 py-3 text-sm text-gray-900 text-right font-medium">{{ thread._count?.messages ?? 0 }}</td>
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
export class SupportListPage implements OnInit, OnDestroy {
  private readonly adminService = inject(AdminService);
  private readonly wsService = inject(WebSocketService);

  readonly threads = signal<AdminSupportThread[]>([]);
  readonly isLoading = signal(true);
  readonly currentPage = signal(1);
  readonly total = signal(0);
  readonly totalPages = signal(0);

  filterStatus = '';
  filterCategory = '';
  filterSeverity = '';

  private filterTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void {
    this.loadData();
    this.setupWebSocket();
  }

  ngOnDestroy(): void {
    this.wsService.leaveSupportAdmin();
    this.wsService.off('support:new-thread');
    this.wsService.off('support:thread-updated');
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
    this.filterCategory = '';
    this.filterSeverity = '';
    this.currentPage.set(1);
    this.loadData();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) return;
    this.currentPage.set(page);
    this.loadData();
  }

  getStatusLabel(status: SupportThreadStatus): string {
    const labels: Record<SupportThreadStatus, string> = {
      OPEN: 'Ouvert',
      RESOLVED: 'Résolu',
      ESCALATED: 'Escaladé',
    };
    return labels[status] ?? status;
  }

  getStatusClass(status: SupportThreadStatus): string {
    const classes: Record<SupportThreadStatus, string> = {
      OPEN: 'bg-blue-100 text-blue-700',
      RESOLVED: 'bg-green-100 text-green-700',
      ESCALATED: 'bg-red-100 text-red-700',
    };
    return classes[status] ?? 'bg-gray-100 text-gray-700';
  }

  getCategoryLabel(category: SupportCategory): string {
    const labels: Record<SupportCategory, string> = {
      ORDER: 'Commande',
      DELIVERY: 'Livraison',
      PAYMENT: 'Paiement',
      ACCOUNT: 'Compte',
      OTHER: 'Autre',
    };
    return labels[category] ?? category;
  }

  getCategoryClass(category: SupportCategory): string {
    const classes: Record<SupportCategory, string> = {
      ORDER: 'bg-emerald-100 text-emerald-700',
      DELIVERY: 'bg-blue-100 text-blue-700',
      PAYMENT: 'bg-amber-100 text-amber-700',
      ACCOUNT: 'bg-purple-100 text-purple-700',
      OTHER: 'bg-gray-100 text-gray-700',
    };
    return classes[category] ?? 'bg-gray-100 text-gray-700';
  }

  getSeverityLabel(severity: SupportSeverity): string {
    const labels: Record<SupportSeverity, string> = {
      LOW: 'Basse',
      MEDIUM: 'Moyenne',
      HIGH: 'Haute',
      CRITICAL: 'Critique',
    };
    return labels[severity] ?? severity;
  }

  getSeverityClass(severity: SupportSeverity): string {
    const classes: Record<SupportSeverity, string> = {
      LOW: 'bg-green-100 text-green-700',
      MEDIUM: 'bg-amber-100 text-amber-700',
      HIGH: 'bg-orange-100 text-orange-700',
      CRITICAL: 'bg-red-100 text-red-700',
    };
    return classes[severity] ?? 'bg-gray-100 text-gray-700';
  }

  formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  private setupWebSocket(): void {
    this.wsService.connect();
    this.wsService.joinSupportAdmin();

    this.wsService.on('support:new-thread', () => {
      this.loadData();
    });

    this.wsService.on('support:thread-updated', () => {
      // Double reload: immediate for status changes, delayed for async report generation
      this.loadData();
      setTimeout(() => this.loadData(), 5000);
    });
  }

  private loadData(): void {
    this.isLoading.set(true);
    const params: Record<string, unknown> = {
      page: this.currentPage(),
      limit: 20,
    };
    if (this.filterStatus) params['status'] = this.filterStatus;
    if (this.filterCategory) params['category'] = this.filterCategory;
    if (this.filterSeverity) params['severity'] = this.filterSeverity;

    this.adminService.getSupportThreads(params).subscribe({
      next: (res) => {
        this.threads.set(res.data);
        this.total.set(res.meta.total);
        this.totalPages.set(res.meta.totalPages);
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false),
    });
  }
}
