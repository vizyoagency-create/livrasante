import { inject, Injectable, OnDestroy, signal } from '@angular/core';
import { Subscription, from, interval } from 'rxjs';
import { filter, startWith, switchMap } from 'rxjs/operators';
import { GeolocationService, GeoPosition } from './geolocation.service';
import { WebSocketService } from './websocket.service';

@Injectable({ providedIn: 'root' })
export class DriverLocationService implements OnDestroy {
  private readonly geoService = inject(GeolocationService);
  private readonly wsService = inject(WebSocketService);

  private trackingSub: Subscription | null = null;

  private readonly _isTracking = signal(false);
  readonly isTracking = this._isTracking.asReadonly();

  startTracking(intervalMs = 15_000): void {
    this.stopTracking();
    this._isTracking.set(true);

    this.trackingSub = interval(intervalMs)
      .pipe(
        startWith(0),
        switchMap(() => from(this.geoService.getCurrentPosition())),
        filter((pos): pos is GeoPosition => pos !== null),
      )
      .subscribe((pos) => {
        this.wsService.emitLocationUpdate(pos.lat, pos.lng);
      });
  }

  stopTracking(): void {
    this.trackingSub?.unsubscribe();
    this.trackingSub = null;
    this._isTracking.set(false);
  }

  ngOnDestroy(): void {
    this.stopTracking();
  }
}
