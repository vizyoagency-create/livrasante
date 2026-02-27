import { Component } from '@angular/core';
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
import { walletOutline } from 'ionicons/icons';

@Component({
  selector: 'app-driver-earnings',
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
        <ion-title>Gains</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div class="earnings-placeholder">
        <div class="icon-circle">
          <ion-icon name="wallet-outline"></ion-icon>
        </div>
        <h2>Suivi des gains</h2>
        <ion-text color="medium">
          <p>Vos gains et statistiques seront affichés ici.</p>
        </ion-text>
      </div>
    </ion-content>
  `,
  styles: [
    `
      .earnings-placeholder {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        padding: 60px 20px;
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
        margin: 0;
      }
    `,
  ],
})
export class DriverEarningsPage implements ViewWillEnter {
  constructor() {
    addIcons({ walletOutline });
  }

  ionViewWillEnter(): void {
    // Will load earnings data in 4.7
  }
}
