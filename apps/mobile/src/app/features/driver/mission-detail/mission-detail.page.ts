import {
  Component,
  inject,
  OnDestroy,
  OnInit,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DecimalPipe } from '@angular/common';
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
import {
  navigateOutline,
  storefrontOutline,
  locationOutline,
  callOutline,
  chatbubbleEllipsesOutline,
  cameraOutline,
  checkmarkCircleOutline,
  arrowForwardOutline,
  cashOutline,
  trophyOutline,
  homeOutline,
  bagHandleOutline,
  handLeftOutline,
  imageOutline,
} from 'ionicons/icons';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { DriverService } from '../../../core/services/driver.service';
import { DriverLocationService } from '../../../core/services/driver-location.service';
import { WebSocketService } from '../../../core/services/websocket.service';
import { ApiService } from '../../../core/services/api.service';
import {
  MissionDetail,
  MissionStep,
} from '../../../core/models/driver.models';
import { OrderStatus } from '../../../core/models/order.models';

@Component({
  selector: 'app-mission-detail',
  standalone: true,
  imports: [
    DecimalPipe,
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
          <ion-back-button defaultHref="/driver/home"></ion-back-button>
        </ion-buttons>
        <ion-title>Mission</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      @if (isLoading()) {
        <div class="loading-state">
          <ion-spinner name="crescent" color="secondary"></ion-spinner>
          <p>Chargement de la mission...</p>
        </div>
      } @else if (mission()) {
        <!-- Step indicator -->
        <div class="step-bar">
          @for (step of stepLabels; track step.key) {
            <div
              class="step-dot"
              [class.active]="isStepActive(step.key)"
              [class.done]="isStepDone(step.key)"
            ></div>
          }
        </div>

        @switch (currentStep()) {
          <!-- ═══ RECAP ═══ -->
          @case ('RECAP') {
            <div class="step-content">
              <h2 class="step-title">Nouvelle mission</h2>

              <div class="info-card">
                <div class="info-row">
                  <ion-icon name="storefront-outline"></ion-icon>
                  <div class="info-text">
                    <span class="info-label">Pharmacie</span>
                    <span class="info-value">{{ mission()!.pharmacy.name }}</span>
                    <span class="info-sub">{{ mission()!.pharmacy.address }}, {{ mission()!.pharmacy.city }}</span>
                    @if (mission()!.pharmacy.phone) {
                      <a class="info-link" [href]="'tel:' + mission()!.pharmacy.phone">
                        <ion-icon name="call-outline"></ion-icon>
                        {{ mission()!.pharmacy.phone }}
                      </a>
                    }
                  </div>
                </div>
              </div>

              <div class="info-card">
                <div class="info-row">
                  <ion-icon name="location-outline"></ion-icon>
                  <div class="info-text">
                    <span class="info-label">Livraison</span>
                    <span class="info-value">{{ mission()!.client.firstName }} {{ mission()!.client.lastName }}</span>
                    <span class="info-sub">{{ mission()!.address.street }}, {{ mission()!.address.postalCode }} {{ mission()!.address.city }}</span>
                  </div>
                </div>
              </div>

              <div class="fee-card">
                <ion-icon name="cash-outline"></ion-icon>
                <div class="fee-info">
                  <span class="fee-label">Frais de livraison</span>
                  <span class="fee-value">{{ mission()!.deliveryFee | number:'1.2-2' }} &euro;</span>
                </div>
              </div>

              <button
                class="action-btn primary"
                [disabled]="isActionLoading()"
                (click)="navigateToPharmacy()"
              >
                <ion-icon name="navigate-outline"></ion-icon>
                <span>Naviguer vers la pharmacie</span>
              </button>
            </div>
          }

          <!-- ═══ TO_PHARMACY ═══ -->
          @case ('TO_PHARMACY') {
            <div class="step-content">
              <h2 class="step-title">En route vers la pharmacie</h2>

              <div class="info-card">
                <div class="info-row">
                  <ion-icon name="storefront-outline"></ion-icon>
                  <div class="info-text">
                    <span class="info-value">{{ mission()!.pharmacy.name }}</span>
                    <span class="info-sub">{{ mission()!.pharmacy.address }}, {{ mission()!.pharmacy.city }}</span>
                  </div>
                </div>
              </div>

              <button
                class="action-btn secondary"
                (click)="openNavigation(mission()!.pharmacy.lat, mission()!.pharmacy.lng)"
              >
                <ion-icon name="navigate-outline"></ion-icon>
                <span>Ouvrir la navigation</span>
              </button>

              <button
                class="action-btn primary"
                (click)="arrivedAtPharmacy()"
              >
                <ion-icon name="storefront-outline"></ion-icon>
                <span>Je suis arrivé à la pharmacie</span>
              </button>
            </div>
          }

          <!-- ═══ AT_PHARMACY ═══ -->
          @case ('AT_PHARMACY') {
            <div class="step-content">
              <h2 class="step-title">Récupération du colis</h2>

              <div class="instruction-card">
                <ion-icon name="bag-handle-outline"></ion-icon>
                <div class="instruction-text">
                  <p class="instruction-main">Récupérez le colis scellé auprès du pharmacien</p>
                  <p class="instruction-sub">Vérifiez que le colis est bien scellé et opaque</p>
                </div>
              </div>

              <button
                class="action-btn primary"
                [disabled]="isActionLoading()"
                (click)="confirmPickup()"
              >
                @if (isActionLoading()) {
                  <ion-spinner name="crescent"></ion-spinner>
                } @else {
                  <ion-icon name="checkmark-circle-outline"></ion-icon>
                  <span>Colis récupéré</span>
                }
              </button>
            </div>
          }

          <!-- ═══ TO_CLIENT ═══ -->
          @case ('TO_CLIENT') {
            <div class="step-content">
              <h2 class="step-title">En route vers le client</h2>

              <div class="info-card">
                <div class="info-row">
                  <ion-icon name="location-outline"></ion-icon>
                  <div class="info-text">
                    <span class="info-value">{{ mission()!.client.firstName }} {{ mission()!.client.lastName }}</span>
                    <span class="info-sub">{{ mission()!.address.street }}, {{ mission()!.address.postalCode }} {{ mission()!.address.city }}</span>
                  </div>
                </div>
              </div>

              <button
                class="action-btn secondary"
                (click)="openNavigation(mission()!.address.lat, mission()!.address.lng)"
              >
                <ion-icon name="navigate-outline"></ion-icon>
                <span>Ouvrir la navigation</span>
              </button>

              <div class="contact-row">
                @if (mission()!.client.user.phone) {
                  <a class="contact-btn" [href]="'tel:' + mission()!.client.user.phone">
                    <ion-icon name="call-outline"></ion-icon>
                    <span>Appeler</span>
                  </a>
                }
                <button class="contact-btn" (click)="openChat()">
                  <ion-icon name="chatbubble-ellipses-outline"></ion-icon>
                  <span>Chat</span>
                </button>
              </div>

              <button
                class="action-btn primary"
                (click)="arrivedAtClient()"
              >
                <ion-icon name="hand-left-outline"></ion-icon>
                <span>Je suis arrivé</span>
              </button>
            </div>
          }

          <!-- ═══ CONFIRM ═══ -->
          @case ('CONFIRM') {
            <div class="step-content">
              <h2 class="step-title">Confirmation de livraison</h2>

              <div class="instruction-card">
                <ion-icon name="bag-handle-outline"></ion-icon>
                <div class="instruction-text">
                  <p class="instruction-main">Remettez le colis au patient</p>
                </div>
              </div>

              <!-- Photo section -->
              <div class="photo-section">
                <p class="photo-label">Photo de confirmation (optionnel)</p>
                @if (confirmationPhotoUrl()) {
                  <div class="photo-preview">
                    <img [src]="confirmationPhotoUrl()" alt="Confirmation" />
                    <button class="photo-remove" (click)="removePhoto()">
                      &times;
                    </button>
                  </div>
                } @else {
                  <div class="photo-actions">
                    <button class="photo-btn" (click)="fileInput.click()" [disabled]="isUploading()">
                      @if (isUploading()) {
                        <ion-spinner name="crescent"></ion-spinner>
                      } @else {
                        <ion-icon name="camera-outline"></ion-icon>
                        <span>Prendre une photo</span>
                      }
                    </button>
                    <input
                      #fileInput
                      type="file"
                      accept="image/jpeg,image/png"
                      capture="environment"
                      style="display: none"
                      (change)="onFileSelected($event)"
                    />
                  </div>
                }
              </div>

              <button
                class="action-btn primary"
                [disabled]="isActionLoading()"
                (click)="confirmDelivery()"
              >
                @if (isActionLoading()) {
                  <ion-spinner name="crescent"></ion-spinner>
                } @else {
                  <ion-icon name="checkmark-circle-outline"></ion-icon>
                  <span>Confirmer la livraison</span>
                }
              </button>
            </div>
          }

          <!-- ═══ DONE ═══ -->
          @case ('DONE') {
            <div class="step-content done-content">
              <div class="success-icon">
                <ion-icon name="trophy-outline"></ion-icon>
              </div>
              <h2 class="step-title">Livraison terminée !</h2>

              <div class="fee-card">
                <ion-icon name="cash-outline"></ion-icon>
                <div class="fee-info">
                  <span class="fee-label">Gain de cette course</span>
                  <span class="fee-value">{{ mission()!.deliveryFee | number:'1.2-2' }} &euro;</span>
                </div>
              </div>

              <button class="action-btn primary" (click)="goHome()">
                <ion-icon name="home-outline"></ion-icon>
                <span>Retour à l'accueil</span>
              </button>
            </div>
          }
        }
      }
    </ion-content>
  `,
  styles: [
    `
      .loading-state {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 60px 20px;
        gap: 16px;

        p {
          font-size: 15px;
          color: var(--ion-color-medium);
          margin: 0;
        }
      }

      /* ─── Step bar ─────────────────────── */
      .step-bar {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        margin-bottom: 24px;
      }

      .step-dot {
        width: 10px;
        height: 10px;
        border-radius: 50%;
        background: #e5e7eb;
        transition: all 0.3s;
      }

      .step-dot.active {
        width: 28px;
        border-radius: 5px;
        background: var(--ion-color-secondary);
      }

      .step-dot.done {
        background: var(--ion-color-success);
      }

      /* ─── Step content ─────────────────── */
      .step-content {
        display: flex;
        flex-direction: column;
        gap: 16px;
      }

      .step-title {
        font-size: 22px;
        font-weight: 700;
        color: var(--ion-text-color);
        margin: 0 0 4px;
      }

      /* ─── Info cards ───────────────────── */
      .info-card {
        background: white;
        border-radius: 14px;
        padding: 16px;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
      }

      .info-row {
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

      .info-text {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      .info-label {
        font-size: 12px;
        color: var(--ion-color-medium);
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }

      .info-value {
        font-size: 15px;
        font-weight: 600;
        color: var(--ion-text-color);
      }

      .info-sub {
        font-size: 13px;
        color: var(--ion-color-medium);
      }

      .info-link {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-size: 13px;
        color: var(--ion-color-secondary);
        text-decoration: none;
        margin-top: 4px;

        ion-icon {
          font-size: 14px;
        }
      }

      /* ─── Fee card ─────────────────────── */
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

      /* ─── Instruction card ─────────────── */
      .instruction-card {
        background: #eff6ff;
        border-radius: 14px;
        padding: 20px;
        display: flex;
        align-items: flex-start;
        gap: 14px;

        > ion-icon {
          font-size: 28px;
          color: var(--ion-color-secondary);
          flex-shrink: 0;
          margin-top: 2px;
        }
      }

      .instruction-text {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .instruction-main {
        font-size: 16px;
        font-weight: 600;
        color: var(--ion-text-color);
        margin: 0;
      }

      .instruction-sub {
        font-size: 14px;
        color: var(--ion-color-medium);
        margin: 0;
      }

      /* ─── Action buttons ───────────────── */
      .action-btn {
        width: 100%;
        height: 56px;
        border: none;
        border-radius: 14px;
        font-size: 16px;
        font-weight: 700;
        font-family: inherit;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        transition: opacity 0.2s;
        margin-top: 4px;

        &:hover:not(:disabled) {
          opacity: 0.9;
        }

        &:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        ion-icon {
          font-size: 22px;
        }

        ion-spinner {
          color: white;
          width: 24px;
          height: 24px;
        }
      }

      .action-btn.primary {
        background: var(--ion-color-success);
        color: white;
      }

      .action-btn.secondary {
        background: rgba(37, 99, 235, 0.1);
        color: var(--ion-color-secondary);
      }

      /* ─── Contact row ──────────────────── */
      .contact-row {
        display: flex;
        gap: 12px;
      }

      .contact-btn {
        flex: 1;
        height: 48px;
        background: white;
        border: 1px solid #e5e7eb;
        border-radius: 12px;
        font-size: 14px;
        font-weight: 600;
        font-family: inherit;
        color: var(--ion-color-secondary);
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        text-decoration: none;

        ion-icon {
          font-size: 20px;
        }
      }

      /* ─── Photo section ────────────────── */
      .photo-section {
        background: white;
        border-radius: 14px;
        padding: 16px;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
      }

      .photo-label {
        font-size: 13px;
        color: var(--ion-color-medium);
        margin: 0 0 12px;
      }

      .photo-btn {
        width: 100%;
        height: 48px;
        background: #f3f4f6;
        border: 2px dashed #d1d5db;
        border-radius: 12px;
        font-size: 14px;
        font-weight: 500;
        font-family: inherit;
        color: var(--ion-color-medium);
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;

        ion-icon {
          font-size: 20px;
        }

        ion-spinner {
          width: 20px;
          height: 20px;
        }
      }

      .photo-preview {
        position: relative;
        width: 100%;
        max-height: 200px;
        border-radius: 12px;
        overflow: hidden;

        img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
      }

      .photo-remove {
        position: absolute;
        top: 8px;
        right: 8px;
        width: 28px;
        height: 28px;
        border-radius: 50%;
        background: rgba(0, 0, 0, 0.5);
        border: none;
        color: white;
        font-size: 18px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      /* ─── Done section ─────────────────── */
      .done-content {
        align-items: center;
        text-align: center;
        padding-top: 20px;
      }

      .success-icon {
        width: 80px;
        height: 80px;
        border-radius: 50%;
        background: rgba(34, 197, 94, 0.1);
        display: flex;
        align-items: center;
        justify-content: center;

        ion-icon {
          font-size: 40px;
          color: var(--ion-color-success);
        }
      }
    `,
  ],
})
export class MissionDetailPage implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly driverService = inject(DriverService);
  private readonly locationService = inject(DriverLocationService);
  private readonly wsService = inject(WebSocketService);
  private readonly api = inject(ApiService);

  readonly mission = signal<MissionDetail | null>(null);
  readonly currentStep = signal<MissionStep>(MissionStep.RECAP);
  readonly isLoading = signal(true);
  readonly isActionLoading = signal(false);
  readonly isUploading = signal(false);
  readonly confirmationPhotoKey = signal<string | null>(null);
  readonly confirmationPhotoUrl = signal<string | null>(null);

  private orderId = '';
  private statusSub: Subscription | null = null;
  private autoNavTimeout: ReturnType<typeof setTimeout> | null = null;

  readonly stepLabels = [
    { key: MissionStep.RECAP },
    { key: MissionStep.TO_PHARMACY },
    { key: MissionStep.AT_PHARMACY },
    { key: MissionStep.TO_CLIENT },
    { key: MissionStep.CONFIRM },
    { key: MissionStep.DONE },
  ];

  private readonly stepOrder = [
    MissionStep.RECAP,
    MissionStep.TO_PHARMACY,
    MissionStep.AT_PHARMACY,
    MissionStep.TO_CLIENT,
    MissionStep.CONFIRM,
    MissionStep.DONE,
  ];

  constructor() {
    addIcons({
      navigateOutline,
      storefrontOutline,
      locationOutline,
      callOutline,
      chatbubbleEllipsesOutline,
      cameraOutline,
      checkmarkCircleOutline,
      arrowForwardOutline,
      cashOutline,
      trophyOutline,
      homeOutline,
      bagHandleOutline,
      handLeftOutline,
      imageOutline,
    });
  }

  ngOnInit(): void {
    this.orderId = this.route.snapshot.paramMap.get('id') ?? '';
    this.loadMission();

    // Join WS room for real-time updates
    this.wsService.connect().then(() => {
      this.wsService.joinOrder(this.orderId);
    });

    // Listen for status updates from server
    this.statusSub = this.wsService.orderStatus$
      .pipe(filter((e) => e.orderId === this.orderId))
      .subscribe((event) => {
        const m = this.mission();
        if (m) {
          this.mission.set({ ...m, status: event.status });
          this.syncStepFromStatus(event.status);
        }
      });
  }

  ngOnDestroy(): void {
    this.wsService.leaveOrder(this.orderId);
    this.statusSub?.unsubscribe();
    if (this.autoNavTimeout) {
      clearTimeout(this.autoNavTimeout);
    }
  }

  // ─── Step helpers ────────────────────────────────────────────

  isStepActive(step: MissionStep): boolean {
    return this.currentStep() === step;
  }

  isStepDone(step: MissionStep): boolean {
    const currentIdx = this.stepOrder.indexOf(this.currentStep());
    const stepIdx = this.stepOrder.indexOf(step);
    return stepIdx < currentIdx;
  }

  // ─── Actions ─────────────────────────────────────────────────

  navigateToPharmacy(): void {
    const m = this.mission();
    if (!m) return;
    this.openNavigation(m.pharmacy.lat, m.pharmacy.lng);
    this.currentStep.set(MissionStep.TO_PHARMACY);
  }

  arrivedAtPharmacy(): void {
    this.currentStep.set(MissionStep.AT_PHARMACY);
  }

  confirmPickup(): void {
    if (this.isActionLoading()) return;
    this.isActionLoading.set(true);

    this.driverService.pickupOrder(this.orderId).subscribe({
      next: () => {
        // Chain: immediately start delivery
        this.driverService.startDelivery(this.orderId).subscribe({
          next: (updated) => {
            this.mission.set(updated);
            this.isActionLoading.set(false);
            this.currentStep.set(MissionStep.TO_CLIENT);
            // Switch GPS to 5s for active delivery
            this.locationService.startTracking(5_000);
            // Open navigation to client
            this.openNavigation(updated.address.lat, updated.address.lng);
          },
          error: () => {
            this.isActionLoading.set(false);
          },
        });
      },
      error: () => {
        this.isActionLoading.set(false);
      },
    });
  }

  arrivedAtClient(): void {
    this.currentStep.set(MissionStep.CONFIRM);
  }

  confirmDelivery(): void {
    if (this.isActionLoading()) return;
    this.isActionLoading.set(true);

    const photoKey = this.confirmationPhotoKey() ?? undefined;
    this.driverService.deliverOrder(this.orderId, photoKey).subscribe({
      next: (updated) => {
        this.mission.set(updated);
        this.isActionLoading.set(false);
        this.currentStep.set(MissionStep.DONE);
        // Switch GPS back to 15s
        this.locationService.startTracking(15_000);
        // Auto-navigate home after 5s
        this.autoNavTimeout = setTimeout(() => this.goHome(), 5000);
      },
      error: () => {
        this.isActionLoading.set(false);
      },
    });
  }

  goHome(): void {
    if (this.autoNavTimeout) {
      clearTimeout(this.autoNavTimeout);
    }
    this.router.navigate(['/driver/home']);
  }

  openChat(): void {
    this.router.navigate(['/driver/chat', this.orderId]);
  }

  // ─── Photo ───────────────────────────────────────────────────

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.isUploading.set(true);
    this.api.upload<{ key: string; url: string }>(
      '/upload/delivery-confirmation',
      file,
    ).subscribe({
      next: (result) => {
        this.confirmationPhotoKey.set(result.key);
        this.confirmationPhotoUrl.set(result.url);
        this.isUploading.set(false);
      },
      error: () => {
        this.isUploading.set(false);
      },
    });

    // Reset input for re-selection
    input.value = '';
  }

  removePhoto(): void {
    this.confirmationPhotoKey.set(null);
    this.confirmationPhotoUrl.set(null);
  }

  // ─── Navigation ──────────────────────────────────────────────

  openNavigation(lat: number, lng: number): void {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`;
    window.open(url, '_system');
  }

  // ─── Private ─────────────────────────────────────────────────

  private loadMission(): void {
    this.isLoading.set(true);
    this.driverService.getMissionDetail(this.orderId).subscribe({
      next: (mission) => {
        this.mission.set(mission);
        this.syncStepFromStatus(mission.status);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
      },
    });
  }

  private syncStepFromStatus(status: string): void {
    switch (status) {
      case OrderStatus.DRIVER_ASSIGNED:
        // Only reset to RECAP if we haven't progressed locally
        if (
          this.currentStep() !== MissionStep.TO_PHARMACY &&
          this.currentStep() !== MissionStep.AT_PHARMACY
        ) {
          this.currentStep.set(MissionStep.RECAP);
        }
        break;
      case OrderStatus.PICKED_UP:
      case OrderStatus.IN_DELIVERY:
        this.currentStep.set(MissionStep.TO_CLIENT);
        break;
      case OrderStatus.DELIVERED:
        this.currentStep.set(MissionStep.DONE);
        break;
    }
  }
}
