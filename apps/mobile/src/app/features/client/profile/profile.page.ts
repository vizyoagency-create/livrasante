import { Component } from '@angular/core';
import { IonContent, IonText } from '@ionic/angular/standalone';

@Component({
  selector: 'app-client-profile',
  standalone: true,
  imports: [IonContent, IonText],
  template: `
    <ion-content class="ion-padding">
      <ion-text><h1>Mon profil</h1></ion-text>
    </ion-content>
  `,
})
export class ProfilePage {}
