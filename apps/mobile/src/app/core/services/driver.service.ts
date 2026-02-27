import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { DriverProfile, UpdateDriverProfile } from '../models/driver.models';

@Injectable({ providedIn: 'root' })
export class DriverService {
  private readonly api = inject(ApiService);

  getProfile(): Observable<DriverProfile> {
    return this.api.get<DriverProfile>('/drivers/me');
  }

  updateProfile(data: UpdateDriverProfile): Observable<DriverProfile> {
    return this.api.patch<DriverProfile>('/drivers/me', data);
  }
}
