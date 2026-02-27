import { Component, inject } from '@angular/core';
import {
  IonContent,
  IonIcon,
  IonText,
  IonSpinner,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  hourglassOutline,
  checkmarkCircleOutline,
  logOutOutline,
} from 'ionicons/icons';
import { AuthService } from '../../../core/services/auth.service';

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
          <div class="status-item pending">
            <ion-spinner name="dots"></ion-spinner>
            <span>Vérification des documents</span>
          </div>
        </div>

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

      .logout-btn {
        margin-top: 32px;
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
export class PendingPage {
  private readonly authService = inject(AuthService);

  constructor() {
    addIcons({ hourglassOutline, checkmarkCircleOutline, logOutOutline });
  }

  logout(): void {
    this.authService.logout().subscribe();
  }
}
