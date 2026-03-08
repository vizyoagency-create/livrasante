import { Component, output } from '@angular/core';
import {
  IonRefresher,
  IonRefresherContent,
} from '@ionic/angular/standalone';

@Component({
  selector: 'app-ls-refresher',
  standalone: true,
  imports: [IonRefresher, IonRefresherContent],
  template: `
    <ion-refresher slot="fixed" (ionRefresh)="refresh.emit($event)">
      <ion-refresher-content></ion-refresher-content>
    </ion-refresher>
  `,
})
export class LsRefresherComponent {
  refresh = output<unknown>();
}
