import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonContent,
  IonButton,
  IonText,
  IonImg,
} from '@ionic/angular/standalone';

@Component({
  selector: 'app-welcome',
  standalone: true,
  imports: [IonContent, IonButton, IonText, IonImg],
  template: `
    <ion-content class="welcome-content" [fullscreen]="true">
      <div class="welcome-container">
        <div class="welcome-logo">
          <ion-img
            src="assets/images/logo.png"
            alt="LivraSanté"
            class="logo"
          ></ion-img>
        </div>

        <div class="welcome-text">
          <h1>LivraSanté</h1>
          <ion-text color="medium">
            <p>Vos médicaments livrés chez vous</p>
          </ion-text>
        </div>

        <div class="welcome-actions">
          <ion-button
            expand="block"
            size="large"
            class="btn-client"
            (click)="goToClientLogin()"
          >
            Je suis client
          </ion-button>

          <ion-button
            expand="block"
            fill="clear"
            size="small"
            class="btn-driver"
            (click)="goToDriverLogin()"
          >
            Je suis livreur
          </ion-button>
        </div>
      </div>
    </ion-content>
  `,
  styles: [
    `
      .welcome-content {
        --background: #ffffff;
      }

      .welcome-container {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        height: 100%;
        padding: 2rem;
        text-align: center;
      }

      .welcome-logo {
        margin-bottom: 2rem;
      }

      .logo {
        width: 120px;
        height: auto;
      }

      .welcome-text h1 {
        font-size: 2rem;
        font-weight: 700;
        color: var(--ion-color-primary);
        margin: 0 0 0.5rem;
      }

      .welcome-text p {
        font-size: 1.1rem;
        margin: 0;
      }

      .welcome-actions {
        width: 100%;
        max-width: 320px;
        margin-top: 3rem;
      }

      .btn-client {
        --background: var(--ion-color-primary);
        --border-radius: 12px;
        font-weight: 600;
        margin-bottom: 1rem;
      }

      .btn-driver {
        --color: var(--ion-color-medium);
      }
    `,
  ],
})
export class WelcomePage {
  private readonly router = inject(Router);

  goToClientLogin(): void {
    this.router.navigate(['/auth/client/login']);
  }

  goToDriverLogin(): void {
    // Phase 4 — pour l'instant, redirige vers welcome
    this.router.navigate(['/welcome']);
  }
}
