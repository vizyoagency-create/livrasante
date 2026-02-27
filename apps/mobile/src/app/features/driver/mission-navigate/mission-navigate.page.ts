import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonContent,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonBackButton,
  IonIcon,
  IonSpinner,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { navigateOutline, arrowBackOutline } from 'ionicons/icons';
import { DriverService } from '../../../core/services/driver.service';
import { MissionDetail } from '../../../core/models/driver.models';

@Component({
  selector: 'app-mission-navigate',
  standalone: true,
  imports: [
    IonContent,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonBackButton,
    IonIcon,
    IonSpinner,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button
            [defaultHref]="'/driver/mission/' + missionId()"
          ></ion-back-button>
        </ion-buttons>
        <ion-title>Navigation GPS</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      @if (isLoading()) {
        <div class="center">
          <ion-spinner name="crescent" color="secondary"></ion-spinner>
        </div>
      } @else {
        <div class="nav-container">
          <div class="icon-circle">
            <ion-icon name="navigate-outline"></ion-icon>
          </div>
          <h2>Navigation externe ouverte</h2>
          <p>La navigation a été ouverte dans votre application de cartes.</p>

          <button class="back-btn" (click)="goBackToMission()">
            <ion-icon name="arrow-back-outline"></ion-icon>
            <span>Retour à la mission</span>
          </button>
        </div>
      }
    </ion-content>
  `,
  styles: [
    `
      .center {
        display: flex;
        justify-content: center;
        padding: 60px;
      }

      .nav-container {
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
        background: rgba(27, 122, 74, 0.1);
        display: flex;
        align-items: center;
        justify-content: center;

        ion-icon {
          font-size: 40px;
          color: var(--ion-color-primary);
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
        color: var(--ion-color-medium);
        margin: 0;
        max-width: 300px;
      }

      .back-btn {
        margin-top: 24px;
        width: 100%;
        max-width: 320px;
        height: 56px;
        background: var(--ion-color-secondary);
        border: none;
        border-radius: 16px;
        color: white;
        font-size: 16px;
        font-weight: 600;
        font-family: inherit;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;

        ion-icon {
          font-size: 22px;
        }
      }
    `,
  ],
})
export class MissionNavigatePage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly driverService = inject(DriverService);

  readonly missionId = signal('');
  readonly isLoading = signal(true);

  constructor() {
    addIcons({ navigateOutline, arrowBackOutline });
    this.missionId.set(this.route.snapshot.paramMap.get('id') ?? '');
  }

  ngOnInit(): void {
    // Load mission and open external navigation immediately
    this.driverService.getMissionDetail(this.missionId()).subscribe({
      next: (mission: MissionDetail) => {
        this.isLoading.set(false);
        // Open navigation to pharmacy by default
        const url = `https://www.google.com/maps/dir/?api=1&destination=${mission.pharmacy.lat},${mission.pharmacy.lng}&travelmode=driving`;
        window.open(url, '_system');
      },
      error: () => {
        this.isLoading.set(false);
      },
    });
  }

  goBackToMission(): void {
    this.router.navigate(['/driver/mission', this.missionId()]);
  }
}
