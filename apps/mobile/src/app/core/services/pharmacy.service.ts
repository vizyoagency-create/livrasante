import { inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { ApiService } from './api.service';
import {
  PharmacyNearby,
  PharmacyDetail,
  PharmacyWithProduct,
  PaginatedProducts,
} from '../models/pharmacy.models';

@Injectable({ providedIn: 'root' })
export class PharmacyService {
  private readonly api = inject(ApiService);

  private readonly _pharmacies = signal<PharmacyNearby[]>([]);
  private readonly _selectedPharmacy = signal<PharmacyDetail | null>(null);

  readonly pharmacies = this._pharmacies.asReadonly();
  readonly selectedPharmacy = this._selectedPharmacy.asReadonly();

  // ─── Nearby ────────────────────────────────────────────────

  findNearby(
    lat: number,
    lng: number,
    options?: { radius?: number; search?: string },
  ): Observable<PharmacyNearby[]> {
    const params: Record<string, string | number | boolean> = { lat, lng };
    if (options?.radius) params['radius'] = options.radius;
    if (options?.search) params['search'] = options.search;

    return this.api.get<PharmacyNearby[]>('/pharmacies', params).pipe(
      tap((pharmacies) => this._pharmacies.set(pharmacies)),
    );
  }

  // ─── Detail ────────────────────────────────────────────────

  findById(id: string): Observable<PharmacyDetail> {
    return this.api.get<PharmacyDetail>(`/pharmacies/${id}`).pipe(
      tap((pharmacy) => this._selectedPharmacy.set(pharmacy)),
    );
  }

  // ─── Products ──────────────────────────────────────────────

  findProducts(
    pharmacyId: string,
    options?: { category?: string; search?: string; page?: number; limit?: number },
  ): Observable<PaginatedProducts> {
    const params: Record<string, string | number | boolean> = {};
    if (options?.category) params['category'] = options.category;
    if (options?.search) params['search'] = options.search;
    if (options?.page) params['page'] = options.page;
    if (options?.limit) params['limit'] = options.limit;

    return this.api.get<PaginatedProducts>(`/pharmacies/${pharmacyId}/products`, params);
  }

  // ─── Categories ────────────────────────────────────────────

  findCategories(pharmacyId: string): Observable<string[]> {
    return this.api.get<string[]>(`/pharmacies/${pharmacyId}/categories`);
  }

  // ─── Search Products Nearby ───────────────────────────────

  searchProductsNearby(
    lat: number,
    lng: number,
    productName: string,
    options?: { radius?: number },
  ): Observable<PharmacyWithProduct[]> {
    const params: Record<string, string | number | boolean> = {
      lat,
      lng,
      productName,
    };
    if (options?.radius) params['radius'] = options.radius;

    return this.api.get<PharmacyWithProduct[]>(
      '/pharmacies/search-products',
      params,
    );
  }

  // ─── Helpers ───────────────────────────────────────────────

  formatDistance(meters: number): string {
    if (meters < 1000) {
      return `${meters} m`;
    }
    return `${(meters / 1000).toFixed(1)} km`;
  }
}
