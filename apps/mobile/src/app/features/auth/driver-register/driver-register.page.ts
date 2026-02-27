import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonContent,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonBackButton,
  IonIcon,
  IonText,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { carOutline, documentTextOutline, personOutline } from 'ionicons/icons';

@Component({
  selector: 'app-driver-register',
  standalone: true,
  imports: [
    IonContent,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonBackButton,
    IonIcon,
    IonText,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button
            defaultHref="/auth/driver/login"
          ></ion-back-button>
        </ion-buttons>
        <ion-title>Inscription livreur</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div class="register-placeholder">
        <div class="icon-circle">
          <ion-icon name="car-outline"></ion-icon>
        </div>
        <h2>Devenir livreur LivraSanté</h2>
        <ion-text color="medium">
          <p>
            L'inscription multi-étapes sera disponible prochainement.
            Vous pourrez soumettre vos documents KYC et commencer à livrer.
          </p>
        </ion-text>

        <div class="steps-preview">
          <div class="step-item">
            <ion-icon name="person-outline"></ion-icon>
            <span>Identité & coordonnées</span>
          </div>
          <div class="step-item">
            <ion-icon name="document-text-outline"></ion-icon>
            <span>Documents (CNI, Kbis, RIB)</span>
          </div>
          <div class="step-item">
            <ion-icon name="car-outline"></ion-icon>
            <span>Véhicule</span>
          </div>
        </div>

        <button class="back-link" (click)="goToLogin()">
          Retour à la connexion
        </button>
      </div>
    </ion-content>
  `,
  styles: [
    `
      .register-placeholder {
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

      .steps-preview {
        display: flex;
        flex-direction: column;
        gap: 12px;
        width: 100%;
        max-width: 300px;
        margin-top: 16px;
      }

      .step-item {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px 16px;
        background: #f8fafc;
        border-radius: 12px;
        font-size: 14px;
        color: var(--ion-text-color);

        ion-icon {
          font-size: 22px;
          color: var(--ion-color-secondary);
          flex-shrink: 0;
        }
      }

      .back-link {
        margin-top: 24px;
        background: none;
        border: none;
        color: var(--ion-color-secondary);
        font-size: 14px;
        font-weight: 600;
        cursor: pointer;
        font-family: inherit;
      }
    `,
  ],
})
export class DriverRegisterPage {
  private readonly router = inject(Router);

  constructor() {
    addIcons({ carOutline, documentTextOutline, personOutline });
  }

  goToLogin(): void {
    this.router.navigate(['/auth/driver/login']);
  }
}
