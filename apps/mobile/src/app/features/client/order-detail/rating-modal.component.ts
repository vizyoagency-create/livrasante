import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButtons,
  IonIcon,
  IonSpinner,
  ModalController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { starOutline, star, closeOutline } from 'ionicons/icons';

@Component({
  selector: 'app-rating-modal',
  standalone: true,
  imports: [
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButtons,
    IonIcon,
    IonSpinner,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>Noter le livreur</ion-title>
        <ion-buttons slot="end">
          <button class="close-btn" (click)="dismiss()">
            <ion-icon name="close-outline" />
          </button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div class="rating-body">
        <p class="prompt">Comment s'est passée la livraison ?</p>

        <!-- Stars -->
        <div class="stars">
          @for (s of [1, 2, 3, 4, 5]; track s) {
            <button class="star-btn" (click)="setRating(s)">
              <ion-icon
                [name]="s <= rating() ? 'star' : 'star-outline'"
                [color]="s <= rating() ? 'warning' : 'medium'"
              />
            </button>
          }
        </div>

        <p class="rating-text">{{ ratingText() }}</p>

        <!-- Comment -->
        <textarea
          class="comment-input"
          [(ngModel)]="comment"
          placeholder="Commentaire (optionnel)"
          rows="3"
        ></textarea>

        <!-- Actions -->
        <div class="actions">
          <button class="btn btn-primary" (click)="submit()" [disabled]="rating() === 0 || isSending()">
            @if (isSending()) {
              <ion-spinner name="dots" />
            } @else {
              Envoyer
            }
          </button>
          <button class="btn btn-ghost" (click)="dismiss()">Plus tard</button>
        </div>
      </div>
    </ion-content>
  `,
  styles: [`
    .rating-body { text-align: center; padding: 1rem 0; }

    .prompt { font-size: 1.1rem; font-weight: 600; margin-bottom: 1.5rem; }

    .stars { display: flex; justify-content: center; gap: 8px; margin-bottom: 0.5rem; }
    .star-btn {
      background: none; border: none; cursor: pointer;
      font-size: 2.5rem; padding: 4px;
      transition: transform 0.15s;
    }
    .star-btn:active { transform: scale(1.2); }

    .rating-text {
      font-size: 0.9rem; color: var(--ion-color-medium);
      margin-bottom: 1.5rem; min-height: 1.3rem;
    }

    .comment-input {
      width: 100%; border: 1px solid var(--ion-color-light-shade);
      border-radius: 12px; padding: 12px; font-size: 0.95rem;
      resize: none; outline: none; background: var(--ion-color-light);
      font-family: inherit;
    }
    .comment-input:focus { border-color: var(--ion-color-primary); }

    .actions {
      display: flex; flex-direction: column; gap: 0.5rem;
      margin-top: 1.5rem;
    }
    .btn {
      padding: 0.85rem; border-radius: 12px; font-size: 1rem;
      font-weight: 600; border: none; cursor: pointer; width: 100%;
      display: flex; align-items: center; justify-content: center;
    }
    .btn-primary { background: var(--ion-color-primary); color: #fff; }
    .btn-primary:disabled { opacity: 0.4; }
    .btn-ghost { background: none; color: var(--ion-color-medium); }

    .close-btn {
      background: none; border: none; font-size: 1.5rem;
      cursor: pointer; padding: 8px;
    }
  `],
})
export class RatingModalComponent {
  private readonly modalCtrl = inject(ModalController);

  readonly rating = signal(0);
  readonly isSending = signal(false);
  comment = '';

  private readonly texts = ['', 'Très mauvais', 'Mauvais', 'Correct', 'Bien', 'Excellent'];

  readonly ratingText = () => this.texts[this.rating()];

  constructor() {
    addIcons({ starOutline, star, closeOutline });
  }

  setRating(value: number): void {
    this.rating.set(value);
  }

  async submit(): Promise<void> {
    this.isSending.set(true);
    await this.modalCtrl.dismiss({
      rating: this.rating(),
      comment: this.comment.trim() || undefined,
    });
  }

  async dismiss(): Promise<void> {
    await this.modalCtrl.dismiss(null);
  }
}
