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
  bagHandleOutline,
  bagHandle,
  personOutline,
  person,
} from 'ionicons/icons';

@Component({
  selector: 'app-client-tabs',
  standalone: true,
  imports: [IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel],
  template: `
    <ion-tabs>
      <ion-tab-bar slot="bottom">
        <ion-tab-button tab="home">
          <ion-icon name="home-outline"></ion-icon>
          <ion-label>Accueil</ion-label>
        </ion-tab-button>

        <ion-tab-button tab="orders">
          <ion-icon name="bag-handle-outline"></ion-icon>
          <ion-label>Commandes</ion-label>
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
        --color-selected: var(--ion-color-primary);
        font-size: 10px;
      }
    `,
  ],
})
export class ClientTabsPage {
  constructor() {
    addIcons({
      homeOutline,
      home,
      bagHandleOutline,
      bagHandle,
      personOutline,
      person,
    });
  }
}
