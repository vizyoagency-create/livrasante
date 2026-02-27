import { Component, computed, inject, Input, OnDestroy, OnInit, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import {
  IonContent,
  IonIcon,
  IonSpinner,
  ModalController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  locationOutline,
  navigateOutline,
  cashOutline,
  storefrontOutline,
  checkmarkCircleOutline,
  closeCircleOutline,
} from 'ionicons/icons';
import { NewMissionEvent } from '../../../core/models/driver.models';

@Component({
  selector: 'app-mission-modal',
  standalone: true,
  imports: [DecimalPipe, IonContent, IonIcon, IonSpinner],
  template: `
    <ion-content [fullscreen]="true">
      <div class="modal-container">
        <!-- Timer ring -->
        <div class="timer-section">
          <div class="timer-ring">
            <svg viewBox="0 0 100 100">
              <circle class="timer-bg" cx="50" cy="50" r="45" />
              <circle
                class="timer-progress"
                cx="50"
                cy="50"
                r="45"
                [style.stroke-dasharray]="circumference"
                [style.stroke-dashoffset]="timerDashOffset()"
              />
            </svg>
            <span class="timer-text">{{ timeLeft() }}s</span>
          </div>
          <p class="timer-label">Nouvelle mission</p>
        </div>

        <!-- Mission details -->
        <div class="mission-details">
          <div class="detail-card">
            <div class="detail-row">
              <ion-icon name="storefront-outline"></ion-icon>
              <div class="detail-info">
                <span class="detail-label">Pharmacie</span>
                <span class="detail-value">{{ mission.pharmacyName }}</span>
                <span class="detail-sub">{{ mission.pharmacyAddress }}</span>
              </div>
              <span class="distance-badge">{{ mission.distance | number:'1.1-1' }} km</span>
            </div>
          </div>

          <div class="detail-card">
            <div class="detail-row">
              <ion-icon name="location-outline"></ion-icon>
              <div class="detail-info">
                <span class="detail-label">Livraison</span>
                <span class="detail-value">{{ mission.clientAddress }}</span>
              </div>
            </div>
          </div>

          <div class="fee-card">
            <ion-icon name="cash-outline"></ion-icon>
            <div class="fee-info">
              <span class="fee-label">Votre gain estimé</span>
              <span class="fee-value">{{ mission.estimatedFee | number:'1.2-2' }} &euro;</span>
              <span class="fee-sub">sur {{ mission.deliveryFee | number:'1.2-2' }} &euro; de frais de livraison</span>
            </div>
          </div>
        </div>

        <!-- Action buttons -->
        <div class="action-buttons">
          <button
            class="accept-btn"
            [disabled]="isAccepting()"
            (click)="accept()"
          >
            @if (isAccepting()) {
              <ion-spinner name="crescent"></ion-spinner>
            } @else {
              <ion-icon name="checkmark-circle-outline"></ion-icon>
              <span>Accepter</span>
            }
          </button>

          <button
            class="refuse-btn"
            [disabled]="isRefusing()"
            (click)="refuse()"
          >
            <ion-icon name="close-circle-outline"></ion-icon>
            <span>Refuser</span>
          </button>
        </div>
      </div>
    </ion-content>
  `,
  styles: [
    `
      .modal-container {
        display: flex;
        flex-direction: column;
        align-items: center;
        padding: 32px 24px 40px;
        min-height: 100%;
        background: linear-gradient(180deg, #f0fdf4 0%, #ffffff 30%);
      }

      /* ─── Timer ───────────────────────── */
      .timer-section {
        display: flex;
        flex-direction: column;
        align-items: center;
        margin-bottom: 24px;
      }

      .timer-ring {
        position: relative;
        width: 100px;
        height: 100px;
      }

      .timer-ring svg {
        transform: rotate(-90deg);
        width: 100%;
        height: 100%;
      }

      .timer-bg {
        fill: none;
        stroke: #e5e7eb;
        stroke-width: 6;
      }

      .timer-progress {
        fill: none;
        stroke: var(--ion-color-success);
        stroke-width: 6;
        stroke-linecap: round;
        transition: stroke-dashoffset 1s linear;
      }

      .timer-text {
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        font-size: 28px;
        font-weight: 700;
        color: var(--ion-text-color);
      }

      .timer-label {
        margin: 12px 0 0;
        font-size: 18px;
        font-weight: 700;
        color: var(--ion-text-color);
      }

      /* ─── Mission Details ─────────────── */
      .mission-details {
        width: 100%;
        display: flex;
        flex-direction: column;
        gap: 12px;
        margin-bottom: 28px;
      }

      .detail-card {
        background: white;
        border-radius: 14px;
        padding: 16px;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
      }

      .detail-row {
        display: flex;
        align-items: flex-start;
        gap: 12px;

        > ion-icon {
          font-size: 22px;
          color: var(--ion-color-secondary);
          flex-shrink: 0;
          margin-top: 2px;
        }
      }

      .detail-info {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      .detail-label {
        font-size: 12px;
        color: var(--ion-color-medium);
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }

      .detail-value {
        font-size: 15px;
        font-weight: 600;
        color: var(--ion-text-color);
      }

      .detail-sub {
        font-size: 13px;
        color: var(--ion-color-medium);
      }

      .distance-badge {
        background: rgba(37, 99, 235, 0.1);
        color: var(--ion-color-secondary);
        padding: 4px 10px;
        border-radius: 20px;
        font-size: 13px;
        font-weight: 600;
        white-space: nowrap;
        flex-shrink: 0;
      }

      .fee-card {
        background: white;
        border-radius: 14px;
        padding: 20px;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
        display: flex;
        align-items: center;
        gap: 14px;

        > ion-icon {
          font-size: 28px;
          color: var(--ion-color-success);
        }
      }

      .fee-info {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      .fee-label {
        font-size: 12px;
        color: var(--ion-color-medium);
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }

      .fee-value {
        font-size: 26px;
        font-weight: 700;
        color: var(--ion-color-success);
      }

      .fee-sub {
        font-size: 12px;
        color: var(--ion-color-medium);
      }

      /* ─── Action Buttons ──────────────── */
      .action-buttons {
        width: 100%;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .accept-btn {
        width: 100%;
        height: 56px;
        background: var(--ion-color-success);
        border: none;
        border-radius: 14px;
        color: white;
        font-size: 18px;
        font-weight: 700;
        font-family: inherit;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        transition: opacity 0.2s;

        &:hover:not(:disabled) {
          opacity: 0.9;
        }

        &:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        ion-icon {
          font-size: 24px;
        }

        ion-spinner {
          color: white;
          width: 24px;
          height: 24px;
        }
      }

      .refuse-btn {
        width: 100%;
        height: 44px;
        background: transparent;
        border: none;
        color: var(--ion-color-medium);
        font-size: 15px;
        font-weight: 500;
        font-family: inherit;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;

        ion-icon {
          font-size: 20px;
        }
      }
    `,
  ],
})
export class MissionModalComponent implements OnInit, OnDestroy {
  private readonly modalCtrl = inject(ModalController);

  @Input() mission!: NewMissionEvent;

  readonly timeLeft = signal(60);
  readonly isAccepting = signal(false);
  readonly isRefusing = signal(false);

  readonly circumference = 2 * Math.PI * 45;
  readonly timerDashOffset = computed(() => {
    return this.circumference * (1 - this.timeLeft() / 60);
  });

  private timerInterval: ReturnType<typeof setInterval> | null = null;

  constructor() {
    addIcons({
      locationOutline,
      navigateOutline,
      cashOutline,
      storefrontOutline,
      checkmarkCircleOutline,
      closeCircleOutline,
    });
  }

  ngOnInit(): void {
    this.playAlert();
    this.startTimer();
  }

  ngOnDestroy(): void {
    this.clearTimer();
  }

  accept(): void {
    this.isAccepting.set(true);
    this.clearTimer();
    this.modalCtrl.dismiss({ accepted: true, orderId: this.mission.orderId });
  }

  refuse(): void {
    this.isRefusing.set(true);
    this.clearTimer();
    this.modalCtrl.dismiss({ accepted: false, orderId: this.mission.orderId });
  }

  private startTimer(): void {
    this.timerInterval = setInterval(() => {
      const current = this.timeLeft();
      if (current <= 1) {
        this.clearTimer();
        this.timeLeft.set(0);
        // Auto-reject on timeout
        this.modalCtrl.dismiss({
          accepted: false,
          orderId: this.mission.orderId,
          timeout: true,
        });
        return;
      }
      this.timeLeft.update((v) => v - 1);
    }, 1000);
  }

  private clearTimer(): void {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  private playAlert(): void {
    // Vibration (Android + Chrome)
    if ('vibrate' in navigator) {
      navigator.vibrate([200, 100, 200, 100, 200]);
    }
    // Sound
    try {
      const audio = new Audio('assets/sounds/mission-alert.wav');
      audio.play().catch(() => {
        /* autoplay may be blocked */
      });
    } catch {
      /* ignore */
    }
  }
}
