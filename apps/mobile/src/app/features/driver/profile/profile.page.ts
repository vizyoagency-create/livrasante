import { Component, inject } from '@angular/core';
import { ViewWillEnter } from '@ionic/angular/standalone';
import {
  IonContent,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonIcon,
  IonText,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { personOutline, logOutOutline } from 'ionicons/icons';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-driver-profile',
  standalone: true,
  imports: [
    IonContent,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonIcon,
    IonText,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>Profil</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div class="profile-placeholder">
        <div class="icon-circle">
          <ion-icon name="person-outline"></ion-icon>
        </div>
        <h2>Profil livreur</h2>
        <ion-text color="medium">
          <p>
            Vos informations personnelles, documents et paramètres
            seront accessibles ici.
          </p>
        </ion-text>

        <button class="logout-btn" (click)="logout()">
          <ion-icon name="log-out-outline"></ion-icon>
          <span>Se déconnecter</span>
        </button>
      </div>
    </ion-content>
  `,
  styles: [
    `
      .profile-placeholder {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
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

      h2 {
        font-size: 22px;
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

      .logout-btn {
        margin-top: 32px;
        width: 100%;
        max-width: 320px;
        height: 48px;
        background: white;
        border: 1.5px solid var(--ion-color-danger);
        border-radius: 12px;
        color: var(--ion-color-danger);
        font-size: 15px;
        font-weight: 600;
        font-family: inherit;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;

        ion-icon {
          font-size: 20px;
        }
      }
    `,
  ],
})
export class DriverProfilePage implements ViewWillEnter {
  private readonly authService = inject(AuthService);

  constructor() {
    addIcons({ personOutline, logOutOutline });
  }

  ionViewWillEnter(): void {
    // Will load driver profile in 4.8
  }

  logout(): void {
    this.authService.logout().subscribe();
  }
}
