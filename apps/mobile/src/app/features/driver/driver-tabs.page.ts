import { Component } from '@angular/core';
import {
  IonTabs,
  IonTabBar,
  IonTabButton,
  IonIcon,
  IonLabel,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  homeOutline,
  home,
  timeOutline,
  time,
  walletOutline,
  wallet,
  personOutline,
  person,
} from 'ionicons/icons';

@Component({
  selector: 'app-driver-tabs',
  standalone: true,
  imports: [IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel],
  template: `
    <ion-tabs>
      <ion-tab-bar slot="bottom">
        <ion-tab-button tab="home">
          <ion-icon name="home-outline"></ion-icon>
          <ion-label>Accueil</ion-label>
        </ion-tab-button>

        <ion-tab-button tab="history">
          <ion-icon name="time-outline"></ion-icon>
          <ion-label>Historique</ion-label>
        </ion-tab-button>

        <ion-tab-button tab="earnings">
          <ion-icon name="wallet-outline"></ion-icon>
          <ion-label>Gains</ion-label>
        </ion-tab-button>

        <ion-tab-button tab="profile">
          <ion-icon name="person-outline"></ion-icon>
          <ion-label>Profil</ion-label>
        </ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>
  `,
  styles: [
    `
      ion-tab-bar {
        --border: 1px solid #e5e7eb;
        padding-bottom: env(safe-area-inset-bottom, 0);
      }

      ion-tab-button {
        --color: var(--ion-color-medium);
        --color-selected: var(--ion-color-secondary);
        font-size: 10px;
      }
    `,
  ],
})
export class DriverTabsPage {
  constructor() {
    addIcons({
      homeOutline,
      home,
      timeOutline,
      time,
      walletOutline,
      wallet,
      personOutline,
      person,
    });
  }
}
