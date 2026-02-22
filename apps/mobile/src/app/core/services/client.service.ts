import { inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { ApiService } from './api.service';
import {
  ClientProfile,
  UpdateClientProfileData,
  Address,
  CreateAddressData,
  UpdateAddressData,
} from '../models/client.models';

@Injectable({ providedIn: 'root' })
export class ClientService {
  private readonly api = inject(ApiService);

  private readonly _profile = signal<ClientProfile | null>(null);
  private readonly _addresses = signal<Address[]>([]);

  readonly profile = this._profile.asReadonly();
  readonly addresses = this._addresses.asReadonly();

  // ─── Profile ───────────────────────────────────────────────

  getProfile(): Observable<ClientProfile> {
    return this.api.get<ClientProfile>('/clients/me').pipe(
      tap((profile) => {
        this._profile.set(profile);
        this._addresses.set(profile.addresses);
      }),
    );
  }

  updateProfile(data: UpdateClientProfileData): Observable<ClientProfile> {
    return this.api.patch<ClientProfile>('/clients/me', data).pipe(
      tap((profile) => {
        this._profile.set(profile);
        this._addresses.set(profile.addresses);
      }),
    );
  }

  // ─── Addresses ─────────────────────────────────────────────

  getAddresses(): Observable<Address[]> {
    return this.api.get<Address[]>('/clients/me/addresses').pipe(
      tap((addresses) => this._addresses.set(addresses)),
    );
  }

  createAddress(data: CreateAddressData): Observable<Address> {
    return this.api.post<Address>('/clients/me/addresses', data).pipe(
      tap(() => this.getAddresses().subscribe()),
    );
  }

  updateAddress(id: string, data: UpdateAddressData): Observable<Address> {
    return this.api.patch<Address>(`/clients/me/addresses/${id}`, data).pipe(
      tap(() => this.getAddresses().subscribe()),
    );
  }

  deleteAddress(id: string): Observable<{ deleted: boolean }> {
    return this.api.delete<{ deleted: boolean }>(`/clients/me/addresses/${id}`).pipe(
      tap(() => this.getAddresses().subscribe()),
    );
  }
}
