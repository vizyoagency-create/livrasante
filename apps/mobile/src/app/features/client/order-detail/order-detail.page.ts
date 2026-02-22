import { Component } from '@angular/core';
import { IonContent, IonText } from '@ionic/angular/standalone';

@Component({
  selector: 'app-order-detail',
  standalone: true,
  imports: [IonContent, IonText],
  template: `
    <ion-content class="ion-padding">
      <ion-text><h1>Détail commande</h1></ion-text>
    </ion-content>
  `,
})
export class OrderDetailPage {}
