import { inject, Injectable, signal } from '@angular/core';
import { Geolocation } from '@capacitor/geolocation';
import { StorageService } from './storage.service';

export interface GeoPosition {
  lat: number;
  lng: number;
}

const LAST_POSITION_KEY = 'last_position';

@Injectable({ providedIn: 'root' })
export class GeolocationService {
  private readonly storage = inject(StorageService);

  private readonly _position = signal<GeoPosition | null>(null);
  private readonly _permissionDenied = signal(false);
  private readonly _isLoading = signal(false);

  readonly position = this._position.asReadonly();
  readonly permissionDenied = this._permissionDenied.asReadonly();
  readonly isLoading = this._isLoading.asReadonly();

  /**
   * Request GPS permission and get current position.
   * Falls back to last known position if permission denied or error.
   */
  async getCurrentPosition(): Promise<GeoPosition | null> {
    this._isLoading.set(true);

    try {
      // Check permission status
      const permission = await Geolocation.checkPermissions();

      if (permission.location === 'denied') {
        // Try requesting
        const requested = await Geolocation.requestPermissions();
        if (requested.location === 'denied') {
          this._permissionDenied.set(true);
          return this.loadLastPosition();
        }
      }

      const pos = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 10000,
      });

      const geoPos: GeoPosition = {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
      };

      this._position.set(geoPos);
      this._permissionDenied.set(false);

      // Save as last known position
      await this.storage.setJson(LAST_POSITION_KEY, geoPos);

      return geoPos;
    } catch {
      // Fallback to last known position
      return this.loadLastPosition();
    } finally {
      this._isLoading.set(false);
    }
  }

  /**
   * Set position manually (when user types an address)
   */
  setManualPosition(lat: number, lng: number): void {
    const pos: GeoPosition = { lat, lng };
    this._position.set(pos);
    this._permissionDenied.set(false);
    this.storage.setJson(LAST_POSITION_KEY, pos);
  }

  private async loadLastPosition(): Promise<GeoPosition | null> {
    const last = await this.storage.getJson<GeoPosition>(LAST_POSITION_KEY);
    if (last) {
      this._position.set(last);
    }
    this._isLoading.set(false);
    return last;
  }
}
