import { Component, signal } from '@angular/core';
import { ViewWillEnter } from '@ionic/angular/standalone';
import {
  IonContent,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonIcon,
  IonText,
  IonToggle,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { bicycleOutline, flashOutline } from 'ionicons/icons';

@Component({
  selector: 'app-driver-home',
  standalone: true,
  imports: [
    IonContent,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonIcon,
    IonText,
    IonToggle,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>Accueil</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div class="home-container">
        <div class="availability-card">
          <div class="availability-header">
            <ion-icon name="flash-outline"></ion-icon>
            <span>{{ isOnline() ? 'En ligne' : 'Hors ligne' }}</span>
          </div>
          <ion-toggle
            [checked]="isOnline()"
            (ionChange)="toggleAvailability()"
            color="success"
          ></ion-toggle>
        </div>

        <div class="stats-card">
          <div class="stat-item">
            <span class="stat-value">0</span>
            <span class="stat-label">Courses aujourd'hui</span>
          </div>
          <div class="stat-divider"></div>
          <div class="stat-item">
            <span class="stat-value">0,00 &euro;</span>
            <span class="stat-label">Gains du jour</span>
          </div>
        </div>

        @if (!isOnline()) {
          <div class="offline-message">
            <div class="icon-circle">
              <ion-icon name="bicycle-outline"></ion-icon>
            </div>
            <ion-text color="medium">
              <p>Passez en ligne pour recevoir des missions de livraison</p>
            </ion-text>
          </div>
        } @else {
          <div class="online-message">
            <ion-text color="medium">
              <p>En attente de mission...</p>
            </ion-text>
          </div>
        }
      </div>
    </ion-content>
  `,
  styles: [
    `
      .home-container {
        display: flex;
        flex-direction: column;
        gap: 20px;
      }

      .availability-card {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 20px;
        background: white;
        border-radius: 16px;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
      }

      .availability-header {
        display: flex;
        align-items: center;
        gap: 12px;
        font-size: 18px;
        font-weight: 600;
        color: var(--ion-text-color);

        ion-icon {
          font-size: 24px;
          color: var(--ion-color-secondary);
        }
      }

      .stats-card {
        display: flex;
        align-items: center;
        padding: 20px;
        background: white;
        border-radius: 16px;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
      }

      .stat-item {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
      }

      .stat-value {
        font-size: 24px;
        font-weight: 700;
        color: var(--ion-text-color);
      }

      .stat-label {
        font-size: 12px;
        color: var(--ion-color-medium);
      }

      .stat-divider {
        width: 1px;
        height: 40px;
        background: #e5e7eb;
      }

      .offline-message,
      .online-message {
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        padding: 40px 20px;
        gap: 16px;
      }

      .icon-circle {
        width: 80px;
        height: 80px;
        border-radius: 50%;
        background: rgba(37, 99, 235, 0.1);
        display: flex;
        align-items: center;
        justify-content: center;

        ion-icon {
          font-size: 40px;
          color: var(--ion-color-secondary);
        }
      }

      p {
        font-size: 15px;
        margin: 0;
      }
    `,
  ],
})
export class DriverHomePage implements ViewWillEnter {
  readonly isOnline = signal(false);

  constructor() {
    addIcons({ bicycleOutline, flashOutline });
  }

  ionViewWillEnter(): void {
    // Will load driver status and stats in 4.3
  }

  toggleAvailability(): void {
    this.isOnline.update((v) => !v);
  }
}
