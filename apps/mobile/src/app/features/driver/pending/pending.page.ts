import { Component, inject, signal, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonContent,
  IonIcon,
  IonText,
  IonSpinner,
  ViewWillEnter,
  ViewWillLeave,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  hourglassOutline,
  checkmarkCircleOutline,
  logOutOutline,
  refreshOutline,
} from 'ionicons/icons';
import { Subscription, interval, switchMap, startWith } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { DriverService } from '../../../core/services/driver.service';

@Component({
  selector: 'app-driver-pending',
  standalone: true,
  imports: [IonContent, IonIcon, IonText, IonSpinner],
  template: `
    <ion-content [fullscreen]="true">
      <div class="pending-container">
        <div class="pending-icon">
          <ion-icon name="hourglass-outline"></ion-icon>
        </div>

        <h1>Dossier en cours de vérification</h1>

        <ion-text color="medium">
          <p>
            Votre dossier est en cours d'examen par notre équipe.
            Vous recevrez une notification dès qu'il sera validé.
          </p>
        </ion-text>

        <div class="status-card">
          <div class="status-item">
            <ion-icon name="checkmark-circle-outline"></ion-icon>
            <span>Inscription terminée</span>
          </div>
          <div class="status-item">
            <ion-icon name="checkmark-circle-outline"></ion-icon>
            <span>Documents soumis</span>
          </div>
          <div class="status-item pending">
            <ion-spinner name="dots"></ion-spinner>
            <span>Vérification en cours</span>
          </div>
        </div>

        <button class="refresh-btn" (click)="checkStatus()" [disabled]="isChecking()">
          @if (isChecking()) {
            <ion-spinner name="crescent"></ion-spinner>
          } @else {
            <ion-icon name="refresh-outline"></ion-icon>
          }
          <span>Vérifier le statut</span>
        </button>

        <button class="logout-btn" (click)="logout()">
          <ion-icon name="log-out-outline"></ion-icon>
          <span>Se déconnecter</span>
        </button>
      </div>
    </ion-content>
  `,
  styles: [
    `
      .pending-container {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        min-height: 100%;
        padding: 40px 24px;
        text-align: center;
        gap: 16px;
      }

      .pending-icon {
        width: 100px;
        height: 100px;
        border-radius: 50%;
        background: rgba(245, 158, 11, 0.1);
        display: flex;
        align-items: center;
        justify-content: center;

        ion-icon {
          font-size: 50px;
          color: var(--ion-color-tertiary);
        }
      }

      h1 {
        font-size: 24px;
        font-weight: 700;
        color: var(--ion-text-color);
        margin: 8px 0 0;
      }

      p {
        font-size: 15px;
        line-height: 1.5;
        margin: 0;
        max-width: 320px;
      }

      .status-card {
        display: flex;
        flex-direction: column;
        gap: 12px;
        width: 100%;
        max-width: 320px;
        margin-top: 16px;
        padding: 20px;
        background: #f8fafc;
        border-radius: 16px;
      }

      .status-item {
        display: flex;
        align-items: center;
        gap: 12px;
        font-size: 14px;
        color: var(--ion-text-color);

        ion-icon {
          font-size: 22px;
          color: var(--ion-color-success);
          flex-shrink: 0;
        }

        &.pending {
          color: var(--ion-color-medium);

          ion-spinner {
            width: 22px;
            height: 22px;
            color: var(--ion-color-tertiary);
            flex-shrink: 0;
          }
        }
      }

      .refresh-btn {
        margin-top: 24px;
        background: var(--ion-color-secondary);
        border: none;
        border-radius: 12px;
        padding: 12px 28px;
        color: white;
        font-size: 15px;
        font-weight: 600;
        font-family: inherit;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 8px;

        &:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        ion-icon {
          font-size: 18px;
        }

        ion-spinner {
          width: 18px;
          height: 18px;
          color: white;
        }
      }

      .logout-btn {
        margin-top: 8px;
        background: none;
        border: 1px solid #e5e7eb;
        border-radius: 12px;
        padding: 12px 24px;
        color: var(--ion-color-medium);
        font-size: 14px;
        font-weight: 500;
        font-family: inherit;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 8px;

        ion-icon {
          font-size: 18px;
        }
      }
    `,
  ],
})
export class PendingPage implements ViewWillEnter, ViewWillLeave, OnDestroy {
  private readonly authService = inject(AuthService);
  private readonly driverService = inject(DriverService);
  private readonly router = inject(Router);

  readonly isChecking = signal(false);

  private pollSub: Subscription | null = null;

  constructor() {
    addIcons({ hourglassOutline, checkmarkCircleOutline, logOutOutline, refreshOutline });
  }

  ionViewWillEnter(): void {
    this.startPolling();
  }

  ionViewWillLeave(): void {
    this.stopPolling();
  }

  ngOnDestroy(): void {
    this.stopPolling();
  }

  checkStatus(): void {
    this.isChecking.set(true);
    this.driverService.getProfile().subscribe({
      next: (profile) => {
        this.isChecking.set(false);
        if (profile.isValidated) {
          this.stopPolling();
          // Refresh user data so guards pick up the new status
          this.authService.getMe().subscribe(() => {
            this.router.navigate(['/driver/home']);
          });
        }
      },
      error: () => {
        this.isChecking.set(false);
      },
    });
  }

  logout(): void {
    this.stopPolling();
    this.authService.logout().subscribe();
  }

  private startPolling(): void {
    this.stopPolling();
    // Poll every 30 seconds
    this.pollSub = interval(30_000)
      .pipe(
        startWith(0),
        switchMap(() => this.driverService.getProfile()),
      )
      .subscribe({
        next: (profile) => {
          if (profile.isValidated) {
            this.stopPolling();
            this.authService.getMe().subscribe(() => {
              this.router.navigate(['/driver/home']);
            });
          }
        },
      });
  }

  private stopPolling(): void {
    if (this.pollSub) {
      this.pollSub.unsubscribe();
      this.pollSub = null;
    }
  }
}
