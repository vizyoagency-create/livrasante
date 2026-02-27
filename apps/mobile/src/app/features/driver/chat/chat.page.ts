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
import { chatbubblesOutline } from 'ionicons/icons';

@Component({
  selector: 'app-driver-chat',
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
            [defaultHref]="'/driver/mission/' + orderId()"
          ></ion-back-button>
        </ion-buttons>
        <ion-title>Chat</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div class="chat-placeholder">
        <div class="icon-circle">
          <ion-icon name="chatbubbles-outline"></ion-icon>
        </div>
        <h2>Chat avec le client</h2>
        <ion-text color="medium">
          <p>La messagerie en temps réel sera disponible ici.</p>
        </ion-text>
      </div>
    </ion-content>
  `,
  styles: [
    `
      .chat-placeholder {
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
    `,
  ],
})
export class DriverChatPage {
  private readonly route = inject(ActivatedRoute);
  readonly orderId = signal('');

  constructor() {
    addIcons({ chatbubblesOutline });
    this.orderId.set(this.route.snapshot.paramMap.get('orderId') ?? '');
  }
}
