import { Component, inject, signal, OnInit } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonContent,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonBackButton,
  IonButtons,
  IonIcon,
  IonSpinner,
  IonBadge,
  IonSearchbar,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  storefrontOutline,
  locationOutline,
  callOutline,
  timeOutline,
  cartOutline,
  documentTextOutline,
  searchOutline,
  bagHandleOutline,
  pricetagOutline,
  imageOutline,
  addOutline,
  removeOutline,
  trashOutline,
} from 'ionicons/icons';
import { PharmacyService } from '../../../core/services/pharmacy.service';
import { CartService } from '../../../core/services/cart.service';
import { Product } from '../../../core/models/pharmacy.models';
import { CartItem } from '../../../core/models/order.models';

@Component({
  selector: 'app-pharmacy-detail',
  standalone: true,
  imports: [
    DecimalPipe,
    IonContent,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonBackButton,
    IonButtons,
    IonIcon,
    IonSpinner,
    IonBadge,
    IonSearchbar,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/client/home"></ion-back-button>
        </ion-buttons>
        <ion-title>{{ pharmacy()?.name || 'Pharmacie' }}</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content [fullscreen]="true">
      @if (isLoadingPharmacy()) {
        <div class="loading-container">
          <ion-spinner name="crescent" color="primary"></ion-spinner>
        </div>
      } @else if (pharmacy()) {
        <div class="detail-content">
          <!-- Pharmacy Info Card -->
          <div class="pharmacy-info-card">
            <div class="pharmacy-header">
              <div class="pharmacy-icon">
                <ion-icon name="storefront-outline"></ion-icon>
              </div>
              <div class="pharmacy-title">
                <h1>{{ pharmacy()!.name }}</h1>
                @if (pharmacy()!.isOnline) {
                  <ion-badge color="success">Ouvert</ion-badge>
                } @else {
                  <ion-badge color="medium">Fermé</ion-badge>
                }
              </div>
            </div>

            <div class="info-rows">
              <div class="info-row">
                <ion-icon name="location-outline"></ion-icon>
                <span>{{ pharmacy()!.address }}, {{ pharmacy()!.postalCode }} {{ pharmacy()!.city }}</span>
              </div>
              @if (pharmacy()!.phone) {
                <div class="info-row">
                  <ion-icon name="call-outline"></ion-icon>
                  <a [href]="'tel:' + pharmacy()!.phone">{{ pharmacy()!.phone }}</a>
                </div>
              }
            </div>

            <!-- Action Buttons -->
            <div class="action-buttons">
              <button class="action-btn primary" (click)="orderWithPrescription()">
                <ion-icon name="document-text-outline"></ion-icon>
                <span>Commander avec ordonnance</span>
              </button>
              <button class="action-btn secondary" (click)="viewCart()">
                <ion-icon name="cart-outline"></ion-icon>
                <span>Voir le panier</span>
                @if (cartItemCount() > 0) {
                  <ion-badge color="danger">{{ cartItemCount() }}</ion-badge>
                }
              </button>
            </div>
          </div>

          <!-- Product Catalog Section -->
          <div class="catalog-section">
            <h2>Catalogue</h2>

            <!-- Category Tabs -->
            @if (categories().length > 0) {
              <div class="category-scroll">
                <button
                  class="category-chip"
                  [class.active]="!selectedCategory()"
                  (click)="selectCategory(null)"
                >
                  Tous
                </button>
                @for (cat of categories(); track cat) {
                  <button
                    class="category-chip"
                    [class.active]="selectedCategory() === cat"
                    (click)="selectCategory(cat)"
                  >
                    {{ cat }}
                  </button>
                }
              </div>
            }

            <!-- Product Search -->
            <ion-searchbar
              mode="md"
              placeholder="Rechercher un produit..."
              [debounce]="400"
              (ionInput)="onProductSearch($event)"
              class="product-search"
            ></ion-searchbar>

            <!-- Products -->
            @if (isLoadingProducts()) {
              <div class="loading-container small">
                <ion-spinner name="crescent" color="primary"></ion-spinner>
              </div>
            } @else if (products().length > 0) {
              <div class="product-grid">
                @for (product of products(); track product.id) {
                  <div class="product-card">
                    <div class="product-image">
                      @if (product.imageUrl) {
                        <img [src]="product.imageUrl" [alt]="product.name" />
                      } @else {
                        <ion-icon name="image-outline"></ion-icon>
                      }
                    </div>
                    <div class="product-details">
                      <span class="product-category">
                        <ion-icon name="pricetag-outline"></ion-icon>
                        {{ product.category }}
                      </span>
                      <h4>{{ product.name }}</h4>
                      @if (product.description) {
                        <p class="product-desc">{{ product.description }}</p>
                      }
                      <div class="product-footer">
                        <span class="product-price">{{ product.price | number:'1.2-2' }} €</span>
                        @if (getProductQty(product.id) === 0) {
                          <button class="add-btn" (click)="addToCart(product)">
                            <ion-icon name="bag-handle-outline"></ion-icon>
                            Ajouter
                          </button>
                        } @else {
                          <div class="qty-control">
                            <button
                              class="qty-btn minus"
                              (click)="decrementProduct(product.id)"
                            >
                              <ion-icon [name]="getProductQty(product.id) === 1 ? 'trash-outline' : 'remove-outline'"></ion-icon>
                            </button>
                            <span class="qty-value">{{ getProductQty(product.id) }}</span>
                            <button
                              class="qty-btn plus"
                              (click)="incrementProduct(product)"
                            >
                              <ion-icon name="add-outline"></ion-icon>
                            </button>
                          </div>
                        }
                      </div>
                    </div>
                  </div>
                }
              </div>

              <!-- Pagination -->
              @if (totalPages() > 1) {
                <div class="pagination">
                  <button
                    class="page-btn"
                    [disabled]="currentPage() <= 1"
                    (click)="changePage(currentPage() - 1)"
                  >
                    ← Précédent
                  </button>
                  <span class="page-info">{{ currentPage() }} / {{ totalPages() }}</span>
                  <button
                    class="page-btn"
                    [disabled]="currentPage() >= totalPages()"
                    (click)="changePage(currentPage() + 1)"
                  >
                    Suivant →
                  </button>
                </div>
              }
            } @else {
              <div class="empty-products">
                <ion-icon name="bag-handle-outline"></ion-icon>
                <p>Aucun produit trouvé</p>
              </div>
            }
          </div>
        </div>
      }
    </ion-content>
  `,
  styles: [
    `
      .loading-container {
        display: flex;
        justify-content: center;
        padding: 48px 0;

        &.small {
          padding: 32px 0;
        }
      }

      .detail-content {
        padding: 0 16px 40px;
      }

      /* ─── Pharmacy Info Card ─────────── */
      .pharmacy-info-card {
        background: white;
        border-radius: 16px;
        padding: 20px;
        margin: 16px 0;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
      }

      .pharmacy-header {
        display: flex;
        align-items: center;
        gap: 14px;
        margin-bottom: 16px;
      }

      .pharmacy-icon {
        width: 52px;
        height: 52px;
        border-radius: 14px;
        background: #f0faf4;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;

        ion-icon {
          font-size: 28px;
          color: var(--ion-color-primary);
        }
      }

      .pharmacy-title {
        flex: 1;

        h1 {
          margin: 0 0 6px;
          font-size: 20px;
          font-weight: 700;
        }

        ion-badge {
          font-size: 12px;
          padding: 3px 10px;
          border-radius: 6px;
        }
      }

      .info-rows {
        display: flex;
        flex-direction: column;
        gap: 10px;
        margin-bottom: 16px;
      }

      .info-row {
        display: flex;
        align-items: center;
        gap: 10px;
        font-size: 14px;
        color: var(--ion-color-medium);

        ion-icon {
          font-size: 18px;
          flex-shrink: 0;
        }

        a {
          color: var(--ion-color-primary);
          text-decoration: none;
        }
      }

      /* ─── Action Buttons ─────────────── */
      .action-buttons {
        display: flex;
        gap: 10px;
        margin-top: 4px;
      }

      .action-btn {
        flex: 1;
        height: 46px;
        border-radius: 12px;
        border: none;
        font-size: 13px;
        font-weight: 600;
        font-family: inherit;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 0 12px;

        ion-icon {
          font-size: 18px;
          flex-shrink: 0;
        }

        ion-badge {
          font-size: 10px;
          padding: 2px 6px;
          border-radius: 10px;
          margin-left: 2px;
        }

        &.primary {
          background: var(--ion-color-primary);
          color: white;
        }

        &.secondary {
          background: #f3f4f6;
          color: var(--ion-text-color);
          border: 1.5px solid #e5e7eb;
        }
      }

      /* ─── Catalog ────────────────────── */
      .catalog-section {
        margin-top: 8px;

        h2 {
          font-size: 18px;
          font-weight: 700;
          margin: 0 0 14px;
        }
      }

      .category-scroll {
        display: flex;
        gap: 8px;
        overflow-x: auto;
        padding-bottom: 4px;
        margin-bottom: 12px;
        -webkit-overflow-scrolling: touch;
        scrollbar-width: none;

        &::-webkit-scrollbar {
          display: none;
        }
      }

      .category-chip {
        white-space: nowrap;
        padding: 8px 16px;
        border-radius: 20px;
        border: 1.5px solid #e5e7eb;
        background: white;
        font-size: 13px;
        font-weight: 500;
        font-family: inherit;
        color: var(--ion-color-medium);
        cursor: pointer;
        transition: all 0.2s;

        &.active {
          background: var(--ion-color-primary);
          color: white;
          border-color: var(--ion-color-primary);
        }
      }

      .product-search {
        --border-radius: 12px;
        --background: #f9fafb;
        --box-shadow: none;
        padding: 0;
        margin: 0 0 16px;
      }

      /* ─── Product Grid ───────────────── */
      .product-grid {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .product-card {
        display: flex;
        background: white;
        border: 1.5px solid #e5e7eb;
        border-radius: 14px;
        overflow: hidden;
      }

      .product-image {
        width: 100px;
        min-height: 100px;
        background: #f9fafb;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;

        img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        ion-icon {
          font-size: 32px;
          color: #d1d5db;
        }
      }

      .product-details {
        flex: 1;
        padding: 12px;
        display: flex;
        flex-direction: column;
        min-width: 0;
      }

      .product-category {
        display: flex;
        align-items: center;
        gap: 4px;
        font-size: 11px;
        color: var(--ion-color-medium);
        margin-bottom: 4px;

        ion-icon {
          font-size: 13px;
        }
      }

      .product-details h4 {
        margin: 0 0 4px;
        font-size: 15px;
        font-weight: 600;
        color: var(--ion-text-color);
      }

      .product-desc {
        margin: 0 0 8px;
        font-size: 12px;
        color: var(--ion-color-medium);
        line-height: 1.3;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }

      .product-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-top: auto;
      }

      .product-price {
        font-size: 16px;
        font-weight: 700;
        color: var(--ion-color-primary);
      }

      .add-btn {
        display: flex;
        align-items: center;
        gap: 4px;
        padding: 6px 12px;
        border-radius: 8px;
        border: none;
        background: var(--ion-color-primary);
        color: white;
        font-size: 12px;
        font-weight: 600;
        font-family: inherit;
        cursor: pointer;

        ion-icon {
          font-size: 14px;
        }
      }

      .qty-control {
        display: flex;
        align-items: center;
        gap: 0;
        border-radius: 10px;
        overflow: hidden;
        border: 1.5px solid var(--ion-color-primary);
      }

      .qty-btn {
        width: 34px;
        height: 34px;
        border: none;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        padding: 0;

        ion-icon {
          font-size: 16px;
        }

        &.minus {
          background: #f0faf4;
          color: var(--ion-color-primary);
        }

        &.plus {
          background: var(--ion-color-primary);
          color: white;
        }
      }

      .qty-value {
        min-width: 32px;
        text-align: center;
        font-size: 14px;
        font-weight: 700;
        color: var(--ion-color-primary);
        user-select: none;
      }

      /* ─── Pagination ─────────────────── */
      .pagination {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 16px;
        padding: 20px 0;
      }

      .page-btn {
        padding: 8px 16px;
        border-radius: 10px;
        border: 1.5px solid #e5e7eb;
        background: white;
        font-size: 13px;
        font-weight: 600;
        font-family: inherit;
        color: var(--ion-color-primary);
        cursor: pointer;

        &:disabled {
          color: #d1d5db;
          cursor: not-allowed;
        }
      }

      .page-info {
        font-size: 14px;
        color: var(--ion-color-medium);
      }

      /* ─── Empty ──────────────────────── */
      .empty-products {
        text-align: center;
        padding: 32px 0;

        ion-icon {
          font-size: 40px;
          color: #d1d5db;
          margin-bottom: 8px;
        }

        p {
          color: var(--ion-color-medium);
          font-size: 14px;
          margin: 0;
        }
      }
    `,
  ],
})
export class PharmacyDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly pharmacyService = inject(PharmacyService);
  private readonly cartService = inject(CartService);

  readonly pharmacy = this.pharmacyService.selectedPharmacy;
  readonly isLoadingPharmacy = signal(true);
  readonly isLoadingProducts = signal(false);

  readonly products = signal<Product[]>([]);
  readonly categories = signal<string[]>([]);
  readonly selectedCategory = signal<string | null>(null);
  readonly productSearch = signal('');
  readonly currentPage = signal(1);
  readonly totalPages = signal(1);
  readonly cartItems = this.cartService.items;
  readonly cartItemCount = this.cartService.itemCount;

  constructor() {
    addIcons({
      storefrontOutline,
      locationOutline,
      callOutline,
      timeOutline,
      cartOutline,
      documentTextOutline,
      searchOutline,
      bagHandleOutline,
      pricetagOutline,
      imageOutline,
      addOutline,
      removeOutline,
      trashOutline,
    });
  }

  ngOnInit(): void {
    const pharmacyId = this.route.snapshot.paramMap.get('id');
    if (pharmacyId) {
      this.loadPharmacy(pharmacyId);
    }
  }

  selectCategory(category: string | null): void {
    this.selectedCategory.set(category);
    this.currentPage.set(1);
    this.loadProducts();
  }

  onProductSearch(event: CustomEvent): void {
    const value = (event.detail?.value as string) || '';
    this.productSearch.set(value);
    this.currentPage.set(1);
    this.loadProducts();
  }

  changePage(page: number): void {
    this.currentPage.set(page);
    this.loadProducts();
  }

  getProductQty(productId: string): number {
    const item = this.cartItems().find((i) => i.productId === productId);
    return item ? item.quantity : 0;
  }

  addToCart(product: Product): void {
    const pharmacyId = this.pharmacy()?.id;
    if (!pharmacyId) return;

    const cartItem: CartItem = {
      productId: product.id,
      name: product.name,
      price: product.price,
      quantity: 1,
      imageUrl: product.imageUrl || null,
    };

    this.cartService.addItem(cartItem, pharmacyId);
  }

  incrementProduct(product: Product): void {
    const currentQty = this.getProductQty(product.id);
    this.cartService.updateQuantity(product.id, currentQty + 1);
  }

  decrementProduct(productId: string): void {
    const currentQty = this.getProductQty(productId);
    this.cartService.updateQuantity(productId, currentQty - 1);
  }

  orderWithPrescription(): void {
    this.router.navigate(['/client/order/new'], {
      queryParams: { pharmacyId: this.pharmacy()?.id, type: 'prescription' },
    });
  }

  viewCart(): void {
    this.router.navigate(['/client/order/new'], {
      queryParams: { pharmacyId: this.pharmacy()?.id },
    });
  }

  private loadPharmacy(id: string): void {
    this.isLoadingPharmacy.set(true);
    this.pharmacyService.findById(id).subscribe({
      next: () => {
        this.isLoadingPharmacy.set(false);
        this.loadCategories(id);
        this.loadProducts();
      },
      error: () => {
        this.isLoadingPharmacy.set(false);
      },
    });
  }

  private loadCategories(pharmacyId: string): void {
    this.pharmacyService.findCategories(pharmacyId).subscribe({
      next: (cats) => this.categories.set(cats),
    });
  }

  private loadProducts(): void {
    const id = this.pharmacy()?.id;
    if (!id) return;

    this.isLoadingProducts.set(true);
    this.pharmacyService
      .findProducts(id, {
        category: this.selectedCategory() || undefined,
        search: this.productSearch() || undefined,
        page: this.currentPage(),
        limit: 20,
      })
      .subscribe({
        next: (result) => {
          this.products.set(result.data);
          this.totalPages.set(result.meta.totalPages);
          this.isLoadingProducts.set(false);
        },
        error: () => {
          this.isLoadingProducts.set(false);
        },
      });
  }
}
