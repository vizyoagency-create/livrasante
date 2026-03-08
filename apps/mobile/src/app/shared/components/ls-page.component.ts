import { Component, input } from '@angular/core';
import { IonContent } from '@ionic/angular/standalone';

@Component({
  selector: 'app-ls-page',
  standalone: true,
  imports: [IonContent],
  template: `
    <ion-content [fullscreen]="fullscreen()" [scrollY]="scrollY()">
      <ng-content />
    </ion-content>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        height: 100%;
      }

      ion-content {
        --background: var(--ls-surface-secondary);
      }
    `,
  ],
})
export class LsPageComponent {
  fullscreen = input(true);
  scrollY = input(true);
}
