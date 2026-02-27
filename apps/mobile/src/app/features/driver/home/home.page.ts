import { Component, inject, OnDestroy, signal } from '@angular/core';
import { Router } from '@angular/router';
import { DecimalPipe } from '@angular/common';
import {
  IonContent,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonIcon,
  IonText,
  IonToggle,
  IonSpinner,
  ModalController,
  ViewWillEnter,
  ViewWillLeave,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { bicycleOutline, flashOutline } from 'ionicons/icons';
import { Subscription } from 'rxjs';
import { DriverService } from '../../../core/services/driver.service';
import { DriverLocationService } from '../../../core/services/driver-location.service';
import { WebSocketService } from '../../../core/services/websocket.service';
import {
  DriverDailyStats,
  NewMissionEvent,
} from '../../../core/models/driver.models';
import { MissionModalComponent } from './mission-modal.component';

@Component({
  selector: 'app-driver-home',
  standalone: true,
  imports: [
    DecimalPipe,
    IonContent,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonIcon,
    IonText,
    IonToggle,
    IonSpinner,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>Accueil</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div class="home-container">
        <div class="availability-card">
          <div class="availability-header">
            <ion-icon name="flash-outline"></ion-icon>
            <span>{{ isOnline() ? 'En ligne' : 'Hors ligne' }}</span>
          </div>
          @if (isTogglingAvailability()) {
            <ion-spinner name="crescent" color="secondary"></ion-spinner>
          } @else {
            <ion-toggle
              [checked]="isOnline()"
              (ionChange)="toggleAvailability()"
              [disabled]="isTogglingAvailability()"
              color="success"
            ></ion-toggle>
          }
        </div>

        <div class="stats-card">
          <div class="stat-item">
            <span class="stat-value">{{ stats().deliveriesToday }}</span>
            <span class="stat-label">Courses aujourd'hui</span>
          </div>
          <div class="stat-divider"></div>
          <div class="stat-item">
            <span class="stat-value">{{ stats().earningsToday | number:'1.2-2' }} &euro;</span>
            <span class="stat-label">Gains du jour</span>
          </div>
        </div>

        @if (!isOnline()) {
          <div class="offline-message">
            <div class="icon-circle">
              <ion-icon name="bicycle-outline"></ion-icon>
            </div>
            <ion-text color="medium">
              <p>Passez en ligne pour recevoir des missions de livraison</p>
            </ion-text>
          </div>
        } @else {
          <div class="online-message">
            <div class="pulse-dot"></div>
            <ion-text color="medium">
              <p>En attente de mission...</p>
            </ion-text>
          </div>
        }
      </div>
    </ion-content>
  `,
  styles: [
    `
      .home-container {
        display: flex;
        flex-direction: column;
        gap: 20px;
      }

      .availability-card {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 20px;
        background: white;
        border-radius: 16px;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
      }

      .availability-header {
        display: flex;
        align-items: center;
        gap: 12px;
        font-size: 18px;
        font-weight: 600;
        color: var(--ion-text-color);

        ion-icon {
          font-size: 24px;
          color: var(--ion-color-secondary);
        }
      }

      .stats-card {
        display: flex;
        align-items: center;
        padding: 20px;
        background: white;
        border-radius: 16px;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
      }

      .stat-item {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
      }

      .stat-value {
        font-size: 24px;
        font-weight: 700;
        color: var(--ion-text-color);
      }

      .stat-label {
        font-size: 12px;
        color: var(--ion-color-medium);
      }

      .stat-divider {
        width: 1px;
        height: 40px;
        background: #e5e7eb;
      }

      .offline-message,
      .online-message {
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        padding: 40px 20px;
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

      p {
        font-size: 15px;
        margin: 0;
      }

      .pulse-dot {
        width: 16px;
        height: 16px;
        border-radius: 50%;
        background: var(--ion-color-success);
        animation: pulse 2s ease-in-out infinite;
      }

      @keyframes pulse {
        0%,
        100% {
          opacity: 1;
          transform: scale(1);
        }
        50% {
          opacity: 0.5;
          transform: scale(1.3);
        }
      }
    `,
  ],
})
export class DriverHomePage
  implements ViewWillEnter, ViewWillLeave, OnDestroy
{
  private readonly router = inject(Router);
  private readonly driverService = inject(DriverService);
  private readonly locationService = inject(DriverLocationService);
  private readonly wsService = inject(WebSocketService);
  private readonly modalCtrl = inject(ModalController);

  readonly isOnline = signal(false);
  readonly isTogglingAvailability = signal(false);
  readonly stats = signal<DriverDailyStats>({
    deliveriesToday: 0,
    earningsToday: 0,
  });

  private missionSub: Subscription | null = null;
  private timeoutSub: Subscription | null = null;
  private isMissionModalOpen = false;

  constructor() {
    addIcons({ bicycleOutline, flashOutline });
  }

  ionViewWillEnter(): void {
    // Load driver profile to get current availability
    this.driverService.getProfile().subscribe({
      next: (profile) => {
        this.isOnline.set(profile.isAvailable);
        if (profile.isAvailable) {
          this.startOnlineMode();
        }
      },
    });

    // Load daily stats
    this.loadStats();
  }

  ionViewWillLeave(): void {
    // Don't stop online mode when leaving tab — keep GPS running
    // Only stop subscriptions to avoid modal popping on other tabs
    this.cleanupSubscriptions();
  }

  ngOnDestroy(): void {
    this.stopOnlineMode();
  }

  toggleAvailability(): void {
    if (this.isTogglingAvailability()) return;

    const newValue = !this.isOnline();
    this.isTogglingAvailability.set(true);

    this.driverService.updateAvailability(newValue).subscribe({
      next: () => {
        this.isOnline.set(newValue);
        this.isTogglingAvailability.set(false);

        if (newValue) {
          this.startOnlineMode();
        } else {
          this.stopOnlineMode();
        }
      },
      error: () => {
        // Revert on error
        this.isTogglingAvailability.set(false);
      },
    });
  }

  // ─── Private ───────────────────────────────────────────────────

  private startOnlineMode(): void {
    // 1. Connect WebSocket and join driver room
    this.wsService.connect().then(() => {
      this.wsService.joinDriverRoom();
    });

    // 2. Start GPS tracking (15s interval)
    this.locationService.startTracking(15_000);

    // 3. Subscribe to new missions
    this.cleanupSubscriptions();
    this.missionSub = this.wsService.newMission$.subscribe((mission) => {
      this.showMissionModal(mission);
    });

    // 4. Subscribe to mission timeout (server-side backup)
    this.timeoutSub = this.wsService.missionTimeout$.subscribe(() => {
      if (this.isMissionModalOpen) {
        this.modalCtrl.dismiss({ accepted: false, timeout: true });
      }
    });
  }

  private stopOnlineMode(): void {
    this.locationService.stopTracking();
    this.wsService.leaveDriverRoom();
    this.cleanupSubscriptions();
  }

  private cleanupSubscriptions(): void {
    this.missionSub?.unsubscribe();
    this.missionSub = null;
    this.timeoutSub?.unsubscribe();
    this.timeoutSub = null;
  }

  private async showMissionModal(mission: NewMissionEvent): Promise<void> {
    if (this.isMissionModalOpen) return;
    this.isMissionModalOpen = true;

    const modal = await this.modalCtrl.create({
      component: MissionModalComponent,
      componentProps: { mission },
      backdropDismiss: false,
      cssClass: 'mission-modal',
    });

    await modal.present();

    const { data } = await modal.onDidDismiss();
    this.isMissionModalOpen = false;

    if (data?.accepted) {
      this.driverService.acceptMission(data.orderId).subscribe({
        next: () => {
          this.router.navigate(['/driver/mission', data.orderId]);
        },
        error: (err: unknown) => {
          console.error('Failed to accept mission:', err);
        },
      });
    }

    this.loadStats();
  }

  private loadStats(): void {
    this.driverService.getDailyStats().subscribe({
      next: (s) => this.stats.set(s),
    });
  }
}
