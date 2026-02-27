import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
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
import { navigateOutline, bagHandleOutline } from 'ionicons/icons';

@Component({
  selector: 'app-mission-detail',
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
          <ion-back-button defaultHref="/driver/home"></ion-back-button>
        </ion-buttons>
        <ion-title>Mission #{{ missionId() }}</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div class="mission-placeholder">
        <div class="icon-circle">
          <ion-icon name="bag-handle-outline"></ion-icon>
        </div>
        <h2>Détail de la mission</h2>
        <ion-text color="medium">
          <p>Les informations de la mission seront affichées ici.</p>
        </ion-text>

        <button class="navigate-btn" disabled>
          <ion-icon name="navigate-outline"></ion-icon>
          <span>Naviguer vers la pharmacie</span>
        </button>
      </div>
    </ion-content>
  `,
  styles: [
    `
      .mission-placeholder {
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
        margin: 0;
      }

      .navigate-btn {
        margin-top: 24px;
        width: 100%;
        max-width: 320px;
        height: 56px;
        background: var(--ion-color-secondary);
        border: none;
        border-radius: 16px;
        color: white;
        font-size: 16px;
        font-weight: 600;
        font-family: inherit;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;

        &:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        ion-icon {
          font-size: 22px;
        }
      }
    `,
  ],
})
export class MissionDetailPage {
  private readonly route = inject(ActivatedRoute);
  readonly missionId = signal('');

  constructor() {
    addIcons({ navigateOutline, bagHandleOutline });
    this.missionId.set(this.route.snapshot.paramMap.get('id') ?? '');
  }
}
