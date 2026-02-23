import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import {
  PharmacyCatalogService,
  Product,
  ProductsQueryParams,
  PRODUCT_CATEGORIES,
} from '../../../core/services/pharmacy-catalog.service';

@Component({
  selector: 'dash-catalog-list',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  template: `
    <div class="p-6 max-w-7xl mx-auto">
      <div class="flex items-center justify-between mb-6">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">Catalogue produits</h1>
          <p class="text-sm text-gray-500 mt-1">
            {{ total() }} produit{{ total() > 1 ? 's' : '' }} au total
          </p>
        </div>
        <a
          routerLink="/pharmacy/catalog/new"
          class="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm font-medium"
        >
          <span>+</span> Ajouter un produit
        </a>
      </div>

      <!-- Filters -->
      <div
        class="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-6"
      >
        <div class="flex flex-wrap items-center gap-3">
          <div>
            <label
              for="filter-search"
              class="block text-xs font-medium text-gray-500 mb-1"
            >
              Rechercher
            </label>
            <input
              type="text"
              id="filter-search"
              [(ngModel)]="filterSearch"
              (ngModelChange)="onSearchChange()"
              placeholder="Nom du produit..."
              class="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none w-64"
            />
          </div>

          <div>
            <label
              for="filter-category"
              class="block text-xs font-medium text-gray-500 mb-1"
            >
              Catégorie
            </label>
            <select
              id="filter-category"
              [(ngModel)]="filterCategory"
              (ngModelChange)="onFilterChange()"
              class="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
            >
              <option value="">Toutes</option>
              @for (cat of categories; track cat) {
                <option [value]="cat">{{ cat }}</option>
              }
            </select>
          </div>

          @if (filterSearch || filterCategory) {
            <button
              (click)="resetFilters()"
              class="mt-5 text-sm text-gray-500 hover:text-gray-700 underline"
            >
              Réinitialiser
            </button>
          }
        </div>
      </div>

      <!-- Table -->
      <div
        class="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden"
      >
        @if (isLoading()) {
          <div class="p-10 text-center text-gray-500">
            Chargement du catalogue...
          </div>
        } @else if (products().length === 0) {
          <div class="p-10 text-center text-gray-400">
            <p class="text-4xl mb-2">📦</p>
            <p class="mb-4">Aucun produit trouvé</p>
            <a
              routerLink="/pharmacy/catalog/new"
              class="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm font-medium"
            >
              Ajouter votre premier produit
            </a>
          </div>
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full">
              <thead>
                <tr class="bg-gray-50 border-b border-gray-100">
                  <th
                    class="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider"
                  >
                    Produit
                  </th>
                  <th
                    class="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider"
                  >
                    Catégorie
                  </th>
                  <th
                    class="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider"
                  >
                    Prix
                  </th>
                  <th
                    class="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider"
                  >
                    Stock
                  </th>
                  <th
                    class="py-3 px-4 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-50">
                @for (product of products(); track product.id) {
                  <tr class="hover:bg-gray-50 transition-colors">
                    <td class="py-3 px-4">
                      <div class="flex items-center gap-3">
                        <div
                          class="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center overflow-hidden flex-shrink-0"
                        >
                          @if (product.imageUrl) {
                            <img
                              [src]="product.imageUrl"
                              [alt]="product.name"
                              class="w-10 h-10 object-cover rounded-lg"
                              (error)="onImageError($event)"
                            />
                          } @else {
                            <span class="text-gray-400 text-lg">📷</span>
                          }
                        </div>
                        <div>
                          <p class="text-sm font-medium text-gray-900">
                            {{ product.name }}
                          </p>
                          @if (product.description) {
                            <p class="text-xs text-gray-500 truncate max-w-xs">
                              {{ product.description }}
                            </p>
                          }
                        </div>
                      </div>
                    </td>
                    <td class="py-3 px-4">
                      <span
                        class="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700"
                      >
                        {{ product.category }}
                      </span>
                    </td>
                    <td class="py-3 px-4">
                      <span class="text-sm font-semibold text-gray-900">
                        {{ formatPrice(product.price) }}
                      </span>
                    </td>
                    <td class="py-3 px-4">
                      <button
                        (click)="toggleStock(product)"
                        class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer"
                        [class]="
                          product.inStock
                            ? 'bg-green-100 text-green-700 hover:bg-green-200'
                            : 'bg-red-100 text-red-700 hover:bg-red-200'
                        "
                      >
                        @if (product.inStock) {
                          <span
                            class="w-1.5 h-1.5 rounded-full bg-green-500"
                          ></span>
                          En stock
                        } @else {
                          <span
                            class="w-1.5 h-1.5 rounded-full bg-red-500"
                          ></span>
                          Rupture
                        }
                      </button>
                    </td>
                    <td class="py-3 px-4 text-right">
                      <div class="flex items-center justify-end gap-2">
                        <a
                          [routerLink]="['/pharmacy/catalog', product.id]"
                          class="p-1.5 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                          title="Modifier"
                        >
                          <svg
                            class="w-4 h-4"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            stroke-width="2"
                          >
                            <path
                              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                            />
                          </svg>
                        </a>
                        <button
                          (click)="confirmDelete(product)"
                          class="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Supprimer"
                        >
                          <svg
                            class="w-4 h-4"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            stroke-width="2"
                          >
                            <path
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                            />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <!-- Pagination -->
          @if (totalPages() > 1) {
            <div
              class="flex items-center justify-between p-4 border-t border-gray-100"
            >
              <p class="text-sm text-gray-500">
                {{ total() }} produit{{ total() > 1 ? 's' : '' }} &bull; Page
                {{ currentPage() }}/{{ totalPages() }}
              </p>
              <div class="flex gap-2">
                <button
                  (click)="goToPage(currentPage() - 1)"
                  [disabled]="currentPage() <= 1"
                  class="px-3 py-1 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  &larr; Précédent
                </button>
                <button
                  (click)="goToPage(currentPage() + 1)"
                  [disabled]="currentPage() >= totalPages()"
                  class="px-3 py-1 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Suivant &rarr;
                </button>
              </div>
            </div>
          }
        }
      </div>

      <!-- Delete Confirmation Modal -->
      @if (productToDelete()) {
        <div
          class="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
        >
          <div class="bg-white rounded-xl shadow-xl p-6 max-w-md w-full mx-4">
            <h3 class="text-lg font-semibold text-gray-900 mb-2">
              Supprimer le produit
            </h3>
            <p class="text-sm text-gray-600 mb-4">
              Voulez-vous vraiment supprimer
              <strong>{{ productToDelete()?.name }}</strong> ? Cette action est
              irréversible.
            </p>
            @if (deleteError()) {
              <div
                class="mb-4 p-3 bg-red-50 text-red-700 text-sm rounded-lg border border-red-200"
              >
                {{ deleteError() }}
              </div>
            }
            <div class="flex justify-end gap-3">
              <button
                (click)="cancelDelete()"
                class="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Annuler
              </button>
              <button
                (click)="executeDelete()"
                [disabled]="isDeleting()"
                class="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {{ isDeleting() ? 'Suppression...' : 'Supprimer' }}
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Toast -->
      @if (toast()) {
        <div
          class="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl shadow-lg text-sm font-medium text-white"
          [class]="
            toast()?.type === 'success' ? 'bg-green-600' : 'bg-red-600'
          "
        >
          {{ toast()?.message }}
        </div>
      }
    </div>
  `,
})
export class CatalogListPage implements OnInit {
  private readonly catalogService = inject(PharmacyCatalogService);

  readonly products = signal<Product[]>([]);
  readonly isLoading = signal(true);
  readonly currentPage = signal(1);
  readonly total = signal(0);
  readonly totalPages = signal(0);

  readonly productToDelete = signal<Product | null>(null);
  readonly isDeleting = signal(false);
  readonly deleteError = signal('');
  readonly toast = signal<{ type: string; message: string } | null>(null);

  filterSearch = '';
  filterCategory = '';
  readonly categories = PRODUCT_CATEGORIES;

  private searchTimeout: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void {
    this.loadProducts();
  }

  onSearchChange(): void {
    if (this.searchTimeout) clearTimeout(this.searchTimeout);
    this.searchTimeout = setTimeout(() => {
      this.currentPage.set(1);
      this.loadProducts();
    }, 300);
  }

  onFilterChange(): void {
    this.currentPage.set(1);
    this.loadProducts();
  }

  resetFilters(): void {
    this.filterSearch = '';
    this.filterCategory = '';
    this.currentPage.set(1);
    this.loadProducts();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) return;
    this.currentPage.set(page);
    this.loadProducts();
  }

  toggleStock(product: Product): void {
    this.catalogService.toggleStock(product.id).subscribe({
      next: (updated) => {
        const current = this.products();
        this.products.set(
          current.map((p) => (p.id === updated.id ? updated : p))
        );
        this.showToast(
          'success',
          updated.inStock ? 'Produit remis en stock' : 'Produit mis en rupture'
        );
      },
      error: () => this.showToast('error', 'Erreur lors de la mise à jour'),
    });
  }

  confirmDelete(product: Product): void {
    this.productToDelete.set(product);
    this.deleteError.set('');
  }

  cancelDelete(): void {
    this.productToDelete.set(null);
    this.deleteError.set('');
  }

  executeDelete(): void {
    const product = this.productToDelete();
    if (!product) return;

    this.isDeleting.set(true);
    this.deleteError.set('');

    this.catalogService.deleteProduct(product.id).subscribe({
      next: () => {
        this.productToDelete.set(null);
        this.isDeleting.set(false);
        this.showToast('success', `${product.name} supprimé`);
        this.loadProducts();
      },
      error: (err) => {
        this.isDeleting.set(false);
        const message =
          err?.error?.message ?? 'Impossible de supprimer ce produit';
        this.deleteError.set(message);
      },
    });
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.style.display = 'none';
  }

  formatPrice(amount: number): string {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
    }).format(amount);
  }

  private loadProducts(): void {
    this.isLoading.set(true);

    const params: ProductsQueryParams = {
      page: this.currentPage(),
      limit: 20,
    };
    if (this.filterSearch) params.search = this.filterSearch;
    if (this.filterCategory) params.category = this.filterCategory;

    this.catalogService.getProducts(params).subscribe({
      next: (response) => {
        this.products.set(response.data);
        this.total.set(response.meta.total);
        this.totalPages.set(response.meta.totalPages);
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
