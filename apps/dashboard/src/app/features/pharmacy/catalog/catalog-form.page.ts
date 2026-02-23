import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import {
  PharmacyCatalogService,
  Product,
  PRODUCT_CATEGORIES,
} from '../../../core/services/pharmacy-catalog.service';

@Component({
  selector: 'dash-catalog-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="p-6 max-w-2xl mx-auto">
      <!-- Header -->
      <div class="flex items-center gap-3 mb-6">
        <a
          routerLink="/pharmacy/catalog"
          class="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <svg
            class="w-5 h-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width="2"
          >
            <path d="M15 19l-7-7 7-7" />
          </svg>
        </a>
        <h1 class="text-2xl font-bold text-gray-900">
          {{ isEditMode() ? 'Modifier le produit' : 'Nouveau produit' }}
        </h1>
      </div>

      @if (isLoadingProduct()) {
        <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-10 text-center text-gray-500">
          Chargement du produit...
        </div>
      } @else {
        <!-- Form -->
        <form (ngSubmit)="onSubmit()" class="space-y-6">
          <!-- Basic info card -->
          <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h2 class="text-base font-semibold text-gray-900 mb-4">
              Informations générales
            </h2>

            <div class="space-y-4">
              <!-- Name -->
              <div>
                <label
                  for="product-name"
                  class="block text-sm font-medium text-gray-700 mb-1"
                >
                  Nom du produit <span class="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="product-name"
                  [(ngModel)]="formName"
                  name="name"
                  required
                  minlength="2"
                  maxlength="200"
                  placeholder="Ex: Doliprane 1000mg"
                  class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                />
              </div>

              <!-- Description -->
              <div>
                <label
                  for="product-description"
                  class="block text-sm font-medium text-gray-700 mb-1"
                >
                  Description
                </label>
                <textarea
                  id="product-description"
                  [(ngModel)]="formDescription"
                  name="description"
                  rows="3"
                  maxlength="1000"
                  placeholder="Description du produit (optionnel)"
                  class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none resize-none"
                ></textarea>
              </div>

              <!-- Category + Price -->
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label
                    for="product-category"
                    class="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Catégorie <span class="text-red-500">*</span>
                  </label>
                  <select
                    id="product-category"
                    [(ngModel)]="formCategory"
                    name="category"
                    required
                    class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                  >
                    <option value="">Sélectionner...</option>
                    @for (cat of categories; track cat) {
                      <option [value]="cat">{{ cat }}</option>
                    }
                  </select>
                </div>

                <div>
                  <label
                    for="product-price"
                    class="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Prix TTC (€) <span class="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    id="product-price"
                    [(ngModel)]="formPrice"
                    name="price"
                    required
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                  />
                </div>
              </div>

              <!-- Stock toggle -->
              <div class="flex items-center gap-3">
                <button
                  type="button"
                  (click)="formInStock = !formInStock"
                  class="relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
                  [class]="formInStock ? 'bg-primary-600' : 'bg-gray-200'"
                  role="switch"
                  [attr.aria-checked]="formInStock"
                >
                  <span
                    class="pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out"
                    [class]="formInStock ? 'translate-x-5' : 'translate-x-0'"
                  ></span>
                </button>
                <label
                  for="product-stock"
                  class="text-sm font-medium text-gray-700"
                >
                  {{ formInStock ? 'En stock' : 'Hors stock (rupture)' }}
                </label>
              </div>
            </div>
          </div>

          <!-- Image card -->
          <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h2 class="text-base font-semibold text-gray-900 mb-4">
              Image du produit
            </h2>

            <div class="space-y-4">
              <!-- Image preview -->
              @if (imagePreview() || existingImageUrl()) {
                <div class="relative inline-block">
                  <img
                    [src]="imagePreview() || existingImageUrl()"
                    alt="Aperçu"
                    class="w-32 h-32 object-cover rounded-xl border border-gray-200"
                    (error)="onImageError($event)"
                  />
                  <button
                    type="button"
                    (click)="removeImage()"
                    class="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center text-xs hover:bg-red-600 transition-colors"
                  >
                    ✕
                  </button>
                </div>
              }

              <!-- Upload zone -->
              <div
                class="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center hover:border-primary-400 transition-colors cursor-pointer"
                role="button"
                tabindex="0"
                (click)="fileInput.click()"
                (keydown.enter)="fileInput.click()"
                (dragover)="onDragOver($event)"
                (drop)="onDrop($event)"
              >
                <input
                  #fileInput
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  (change)="onFileSelected($event)"
                  class="hidden"
                />
                <div class="text-gray-400">
                  <p class="text-2xl mb-1">📷</p>
                  <p class="text-sm">
                    Cliquez ou déposez une image ici
                  </p>
                  <p class="text-xs mt-1">JPG, PNG ou WebP — max 5 Mo</p>
                </div>
              </div>

              @if (isUploadingImage()) {
                <div class="flex items-center gap-2 text-sm text-primary-600">
                  <span
                    class="w-4 h-4 border-2 border-primary-600 border-t-transparent rounded-full animate-spin"
                  ></span>
                  Upload en cours...
                </div>
              }
            </div>
          </div>

          <!-- Error -->
          @if (formError()) {
            <div
              class="p-4 bg-red-50 text-red-700 text-sm rounded-xl border border-red-200"
            >
              {{ formError() }}
            </div>
          }

          <!-- Actions -->
          <div class="flex justify-end gap-3">
            <a
              routerLink="/pharmacy/catalog"
              class="px-5 py-2.5 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Annuler
            </a>
            <button
              type="submit"
              [disabled]="isSaving() || !isFormValid()"
              class="px-5 py-2.5 text-sm bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
            >
              {{ isSaving() ? 'Enregistrement...' : (isEditMode() ? 'Enregistrer' : 'Créer le produit') }}
            </button>
          </div>
        </form>
      }

      <!-- Toast -->
      @if (toast()) {
        <div
          class="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl shadow-lg text-sm font-medium text-white"
          [class]="toast()?.type === 'success' ? 'bg-green-600' : 'bg-red-600'"
        >
          {{ toast()?.message }}
        </div>
      }
    </div>
  `,
})
export class CatalogFormPage implements OnInit {
  private readonly catalogService = inject(PharmacyCatalogService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly isEditMode = signal(false);
  readonly isLoadingProduct = signal(false);
  readonly isSaving = signal(false);
  readonly isUploadingImage = signal(false);
  readonly formError = signal('');
  readonly imagePreview = signal<string | null>(null);
  readonly existingImageUrl = signal<string | null>(null);
  readonly toast = signal<{ type: string; message: string } | null>(null);

  readonly categories = PRODUCT_CATEGORIES;

  formName = '';
  formDescription = '';
  formCategory = '';
  formPrice: number | null = null;
  formInStock = true;
  private formImageKey: string | null = null;
  private productId: string | null = null;

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.productId = id;
      this.isEditMode.set(true);
      this.loadProduct(id);
    }
  }

  isFormValid(): boolean {
    return (
      this.formName.trim().length >= 2 &&
      this.formCategory !== '' &&
      this.formPrice !== null &&
      this.formPrice >= 0 &&
      !this.isUploadingImage()
    );
  }

  onSubmit(): void {
    if (!this.isFormValid() || this.isSaving()) return;

    this.isSaving.set(true);
    this.formError.set('');

    const payload = {
      name: this.formName.trim(),
      description: this.formDescription.trim() || undefined,
      category: this.formCategory,
      price: Number(this.formPrice),
      inStock: this.formInStock,
      imageUrl: this.formImageKey ?? undefined,
    };

    const request$ = this.isEditMode()
      ? this.catalogService.updateProduct(this.productId as string, payload)
      : this.catalogService.createProduct(payload);

    request$.subscribe({
      next: () => {
        this.isSaving.set(false);
        this.router.navigate(['/pharmacy/catalog']);
      },
      error: (err) => {
        this.isSaving.set(false);
        const message =
          err?.error?.message ?? 'Erreur lors de l\'enregistrement';
        this.formError.set(
          Array.isArray(message) ? message.join(', ') : message
        );
      },
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) this.uploadFile(file);
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    const file = event.dataTransfer?.files?.[0];
    if (file) this.uploadFile(file);
  }

  removeImage(): void {
    this.imagePreview.set(null);
    this.existingImageUrl.set(null);
    this.formImageKey = null;
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.style.display = 'none';
  }

  private uploadFile(file: File): void {
    if (file.size > 5 * 1024 * 1024) {
      this.formError.set('L\'image ne doit pas dépasser 5 Mo');
      return;
    }

    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      this.formError.set('Format accepté : JPG, PNG ou WebP');
      return;
    }

    // Show local preview
    const reader = new FileReader();
    reader.onload = () => this.imagePreview.set(reader.result as string);
    reader.readAsDataURL(file);

    // Upload to S3
    this.isUploadingImage.set(true);
    this.formError.set('');

    this.catalogService.uploadImage(file).subscribe({
      next: (result) => {
        this.formImageKey = result.key;
        this.isUploadingImage.set(false);
      },
      error: () => {
        this.isUploadingImage.set(false);
        this.formError.set('Erreur lors de l\'upload de l\'image');
        this.imagePreview.set(null);
      },
    });
  }

  private loadProduct(id: string): void {
    this.isLoadingProduct.set(true);

    this.catalogService.getProduct(id).subscribe({
      next: (product: Product) => {
        this.formName = product.name;
        this.formDescription = product.description ?? '';
        this.formCategory = product.category;
        this.formPrice = product.price;
        this.formInStock = product.inStock;
        if (product.imageUrl) {
          this.existingImageUrl.set(product.imageUrl);
          this.formImageKey = product.imageUrl;
        }
        this.isLoadingProduct.set(false);
      },
      error: () => {
        this.isLoadingProduct.set(false);
        this.formError.set('Produit introuvable');
      },
    });
  }
}
