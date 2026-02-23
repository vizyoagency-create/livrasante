import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

export interface Product {
  id: string;
  pharmacyId: string;
  name: string;
  description: string | null;
  category: string;
  price: number;
  imageUrl: string | null;
  inStock: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductsResponse {
  data: Product[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface ProductsQueryParams {
  category?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface CreateProductPayload {
  name: string;
  description?: string;
  category: string;
  price: number;
  imageUrl?: string;
  inStock?: boolean;
}

export interface UpdateProductPayload {
  name?: string;
  description?: string;
  category?: string;
  price?: number;
  imageUrl?: string;
  inStock?: boolean;
}

export const PRODUCT_CATEGORIES = [
  'Parapharmacie',
  'Hygiène',
  'Bébé',
  'OTC',
  'Beauté',
  'Bien-être',
  'Matériel médical',
] as const;

@Injectable({ providedIn: 'root' })
export class PharmacyCatalogService {
  private readonly api = inject(ApiService);

  getProducts(params?: ProductsQueryParams): Observable<ProductsResponse> {
    const queryParts: string[] = [];
    if (params?.category) queryParts.push(`category=${params.category}`);
    if (params?.search)
      queryParts.push(`search=${encodeURIComponent(params.search)}`);
    if (params?.page) queryParts.push(`page=${params.page}`);
    if (params?.limit) queryParts.push(`limit=${params.limit}`);

    const query = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
    return this.api.get<ProductsResponse>(`/pharmacies/me/products${query}`);
  }

  getProduct(productId: string): Observable<Product> {
    return this.api.get<Product>(`/pharmacies/me/products/${productId}`);
  }

  createProduct(data: CreateProductPayload): Observable<Product> {
    return this.api.post<Product>('/pharmacies/me/products', data);
  }

  updateProduct(
    productId: string,
    data: UpdateProductPayload
  ): Observable<Product> {
    return this.api.patch<Product>(
      `/pharmacies/me/products/${productId}`,
      data
    );
  }

  deleteProduct(productId: string): Observable<{ deleted: boolean }> {
    return this.api.delete<{ deleted: boolean }>(
      `/pharmacies/me/products/${productId}`
    );
  }

  toggleStock(productId: string): Observable<Product> {
    return this.api.patch<Product>(
      `/pharmacies/me/products/${productId}/toggle-stock`,
      {}
    );
  }

  getCategories(): Observable<string[]> {
    return this.api.get<string[]>('/pharmacies/me/products/categories');
  }

  uploadImage(file: File): Observable<{ key: string; url: string }> {
    return this.api.upload<{ key: string; url: string }>(
      '/upload/product-image',
      file
    );
  }
}
