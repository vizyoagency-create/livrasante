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
import { navigateOutline, locationOutline } from 'ionicons/icons';

@Component({
  selector: 'app-mission-navigate',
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
            [defaultHref]="'/driver/mission/' + missionId()"
          ></ion-back-button>
        </ion-buttons>
        <ion-title>Navigation GPS</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div class="nav-placeholder">
        <div class="icon-circle">
          <ion-icon name="navigate-outline"></ion-icon>
        </div>
        <h2>Navigation en cours</h2>
        <ion-text color="medium">
          <p>
            La navigation GPS sera intégrée ici.
            L'ouverture de Google Maps / Waze via deep link est privilégiée.
          </p>
        </ion-text>

        <div class="location-info">
          <ion-icon name="location-outline"></ion-icon>
          <span>Mission #{{ missionId() }}</span>
        </div>
      </div>
    </ion-content>
  `,
  styles: [
    `
      .nav-placeholder {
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
        background: rgba(27, 122, 74, 0.1);
        display: flex;
        align-items: center;
        justify-content: center;

        ion-icon {
          font-size: 40px;
          color: var(--ion-color-primary);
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

      .location-info {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 12px 20px;
        background: #f8fafc;
        border-radius: 12px;
        font-size: 14px;
        color: var(--ion-color-medium);
        margin-top: 16px;

        ion-icon {
          font-size: 20px;
          color: var(--ion-color-primary);
        }
      }
    `,
  ],
})
export class MissionNavigatePage {
  private readonly route = inject(ActivatedRoute);
  readonly missionId = signal('');

  constructor() {
    addIcons({ navigateOutline, locationOutline });
    this.missionId.set(this.route.snapshot.paramMap.get('id') ?? '');
  }
}
