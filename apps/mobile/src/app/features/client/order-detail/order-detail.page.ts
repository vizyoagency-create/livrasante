import { Component, inject, signal, OnInit, OnDestroy, computed } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonContent,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonBackButton,
  IonButtons,
  IonIcon,
  IonSpinner,
  IonBadge,
  AlertController,
  ToastController,
  ModalController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  chatbubbleEllipsesOutline,
  closeCircleOutline,
  checkmarkCircle,
  ellipseOutline,
  locationOutline,
  personOutline,
  carOutline,
  receiptOutline,
  navigateOutline,
  starOutline,
} from 'ionicons/icons';
import { Subscription } from 'rxjs';
import { RatingModalComponent } from './rating-modal.component';
import { OrderService } from '../../../core/services/order.service';
import { WebSocketService, OrderStatusEvent, DriverLocationEvent } from '../../../core/services/websocket.service';
import {
  OrderDetail,
  OrderStatus,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_COLORS,
} from '../../../core/models/order.models';

// Steps in the order lifecycle (for stepper display)
const STEPPER_STEPS: OrderStatus[] = [
  OrderStatus.CREATED,
  OrderStatus.PENDING_PHARMACY,
  OrderStatus.ACCEPTED,
  OrderStatus.READY,
  OrderStatus.DRIVER_ASSIGNED,
  OrderStatus.PICKED_UP,
  OrderStatus.IN_DELIVERY,
  OrderStatus.DELIVERED,
];

const CANCELLABLE: OrderStatus[] = [
  OrderStatus.CREATED,
  OrderStatus.PENDING_PHARMACY,
  OrderStatus.ACCEPTED,
  OrderStatus.READY,
];

@Component({
  selector: 'app-order-detail',
  standalone: true,
  imports: [
    DatePipe,
    DecimalPipe,
    IonContent,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonBackButton,
    IonButtons,
    IonIcon,
    IonSpinner,
    IonBadge,
  ],
  template: `
    <ion-header>
      <ion-toolbar color="primary">
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/client/orders" />
        </ion-buttons>
        <ion-title>Commande</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <!-- Loading -->
      @if (isLoading()) {
        <div class="loading-center">
          <ion-spinner name="crescent" color="primary" />
        </div>
      }

      @if (order(); as o) {
        <!-- Status badge -->
        <div class="status-header">
          <ion-badge [color]="statusColor()">{{ statusLabel() }}</ion-badge>
          <span class="order-date">{{ o.createdAt | date:'dd/MM/yyyy à HH:mm' }}</span>
        </div>

        <!-- Stepper -->
        @if (!isCancelledOrRefused()) {
          <div class="stepper">
            @for (step of stepperSteps; track step; let i = $index) {
              <div class="stepper-item" [class.active]="i <= currentStepIndex()" [class.current]="i === currentStepIndex()">
                <div class="stepper-dot">
                  @if (i < currentStepIndex()) {
                    <ion-icon name="checkmark-circle" color="success" />
                  } @else if (i === currentStepIndex()) {
                    <div class="dot-current"></div>
                  } @else {
                    <ion-icon name="ellipse-outline" color="medium" />
                  }
                </div>
                @if (i < stepperSteps.length - 1) {
                  <div class="stepper-line" [class.done]="i < currentStepIndex()"></div>
                }
                <span class="stepper-label">{{ stepLabels[step] }}</span>
              </div>
            }
          </div>
        }

        <!-- Cancelled/Refused reason -->
        @if (isCancelledOrRefused()) {
          <div class="alert-card danger">
            @if (o.status === 'CANCELLED') {
              <strong>Commande annulée</strong>
              @if (o.cancelReason) {
                <p>{{ o.cancelReason }}</p>
              }
            } @else {
              <strong>Commande refusée par la pharmacie</strong>
              @if (o.refusalReason) {
                <p>{{ o.refusalReason }}</p>
              }
            }
          </div>
        }

        <!-- Driver info (when assigned) -->
        @if (o.driver) {
          <div class="info-card">
            <h3><ion-icon name="person-outline" /> Votre livreur</h3>
            <div class="driver-info">
              <div class="driver-avatar">
                <ion-icon name="person-outline" />
              </div>
              <div>
                <strong>{{ o.driver.firstName }}</strong>
                <p><ion-icon name="car-outline" /> {{ o.driver.vehicleType }}</p>
              </div>
            </div>
          </div>
        }

        <!-- Live location (IN_DELIVERY) -->
        @if (o.status === 'IN_DELIVERY' && driverLocation()) {
          <div class="info-card">
            <h3><ion-icon name="navigate-outline" /> Position du livreur</h3>
            <p class="location-text">
              Lat: {{ driverLocation()!.lat | number:'1.4-4' }},
              Lng: {{ driverLocation()!.lng | number:'1.4-4' }}
            </p>
            <p class="hint">Suivi GPS en temps réel actif</p>
          </div>
        }

        <!-- Pharmacy info -->
        <div class="info-card">
          <h3><ion-icon name="location-outline" /> Pharmacie</h3>
          <strong>{{ o.pharmacy.name }}</strong>
          <p>{{ o.pharmacy.address }}, {{ o.pharmacy.city }}</p>
        </div>

        <!-- Delivery address -->
        <div class="info-card">
          <h3><ion-icon name="navigate-outline" /> Adresse de livraison</h3>
          <strong>{{ o.address.label }}</strong>
          <p>{{ o.address.street }}, {{ o.address.postalCode }} {{ o.address.city }}</p>
        </div>

        <!-- Items -->
        <div class="info-card">
          <h3><ion-icon name="receipt-outline" /> Articles</h3>
          @if (o.ordonnanceUrl) {
            <div class="ordonnance-badge">Commande avec ordonnance</div>
          }
          @for (item of o.items; track item.id) {
            <div class="item-row">
              <span>{{ item.label }} × {{ item.quantity }}</span>
              <span>{{ item.unitPrice * item.quantity | number:'1.2-2' }} €</span>
            </div>
          }
        </div>

        <!-- Totals -->
        <div class="info-card totals">
          <div class="total-row">
            <span>Sous-total</span>
            <span>{{ o.totalAmount | number:'1.2-2' }} €</span>
          </div>
          <div class="total-row">
            <span>Frais de livraison</span>
            <span>{{ o.deliveryFee | number:'1.2-2' }} €</span>
          </div>
          <div class="total-row">
            <span>Frais de service</span>
            <span>{{ o.platformFee | number:'1.2-2' }} €</span>
          </div>
          <div class="total-row grand-total">
            <strong>Total</strong>
            <strong>{{ grandTotal() | number:'1.2-2' }} €</strong>
          </div>
        </div>

        <!-- Delivered info -->
        @if (o.status === 'DELIVERED' && o.deliveredAt) {
          <div class="alert-card success">
            <ion-icon name="checkmark-circle" color="success" />
            Livrée le {{ o.deliveredAt | date:'dd/MM/yyyy à HH:mm' }}
          </div>
        }

        <!-- Action buttons -->
        <div class="actions">
          @if (canCancel()) {
            <button class="btn btn-danger" (click)="cancelOrder()">
              <ion-icon name="close-circle-outline" /> Annuler la commande
            </button>
          }
          @if (canRate()) {
            <button class="btn btn-warning" (click)="openRatingModal()">
              <ion-icon name="star-outline" /> Noter le livreur
            </button>
          }
          <button class="btn btn-outline" (click)="goToChat()">
            <ion-icon name="chatbubble-ellipses-outline" /> Contacter
          </button>
        </div>
      }
    </ion-content>
  `,
  styles: [`
    .loading-center { display: flex; justify-content: center; padding: 3rem 0; }

    .status-header {
      display: flex; align-items: center; justify-content: space-between;
      margin-bottom: 1rem;
    }
    .order-date { color: var(--ion-color-medium); font-size: 0.85rem; }

    .stepper {
      display: flex; align-items: flex-start; justify-content: space-between;
      padding: 1rem 0; margin-bottom: 1rem; overflow-x: auto;
    }
    .stepper-item {
      display: flex; flex-direction: column; align-items: center;
      position: relative; flex: 1; min-width: 50px;
    }
    .stepper-dot {
      width: 24px; height: 24px;
      display: flex; align-items: center; justify-content: center;
      font-size: 20px; z-index: 1;
    }
    .dot-current {
      width: 14px; height: 14px; border-radius: 50%;
      background: var(--ion-color-primary);
      box-shadow: 0 0 0 4px rgba(27, 122, 74, 0.2);
    }
    .stepper-line {
      position: absolute; top: 12px; left: 50%; width: 100%; height: 2px;
      background: var(--ion-color-light-shade);
    }
    .stepper-line.done { background: var(--ion-color-success); }
    .stepper-label {
      font-size: 0.6rem; text-align: center;
      margin-top: 4px; color: var(--ion-color-medium);
      max-width: 60px; word-wrap: break-word;
    }
    .stepper-item.active .stepper-label { color: var(--ion-color-dark); font-weight: 600; }
    .stepper-item.current .stepper-label { color: var(--ion-color-primary); }

    .info-card {
      background: var(--ion-color-light); border-radius: 12px;
      padding: 1rem; margin-bottom: 0.75rem;
    }
    .info-card h3 {
      font-size: 0.9rem; font-weight: 600; margin: 0 0 0.5rem;
      display: flex; align-items: center; gap: 6px;
    }
    .info-card p { margin: 0.25rem 0 0; color: var(--ion-color-medium); font-size: 0.85rem; }

    .driver-info { display: flex; align-items: center; gap: 0.75rem; }
    .driver-avatar {
      width: 48px; height: 48px; border-radius: 50%;
      background: var(--ion-color-primary-tint);
      display: flex; align-items: center; justify-content: center;
      font-size: 24px; color: var(--ion-color-primary);
    }
    .driver-info p { margin: 0.25rem 0 0; display: flex; align-items: center; gap: 4px; }

    .location-text { font-family: monospace; font-size: 0.85rem; }
    .hint { font-size: 0.75rem; color: var(--ion-color-success); }

    .ordonnance-badge {
      display: inline-block; background: var(--ion-color-warning-tint);
      color: var(--ion-color-warning-shade); border-radius: 8px;
      padding: 4px 10px; font-size: 0.8rem; font-weight: 500; margin-bottom: 0.5rem;
    }

    .item-row {
      display: flex; justify-content: space-between;
      padding: 0.35rem 0; font-size: 0.9rem;
      border-bottom: 1px solid var(--ion-color-light-shade);
    }
    .item-row:last-child { border-bottom: none; }

    .totals .total-row {
      display: flex; justify-content: space-between;
      padding: 0.35rem 0; font-size: 0.9rem;
    }
    .grand-total {
      border-top: 2px solid var(--ion-color-dark);
      margin-top: 0.25rem; padding-top: 0.5rem;
      font-size: 1rem;
    }

    .alert-card {
      border-radius: 12px; padding: 1rem; margin-bottom: 0.75rem;
      display: flex; flex-direction: column; gap: 4px;
    }
    .alert-card.danger { background: var(--ion-color-danger-tint); color: var(--ion-color-danger-shade); }
    .alert-card.success {
      background: var(--ion-color-success-tint); color: var(--ion-color-success-shade);
      flex-direction: row; align-items: center; gap: 8px;
    }
    .alert-card p { margin: 0; font-size: 0.85rem; }

    .actions {
      display: flex; flex-direction: column; gap: 0.5rem;
      padding: 1rem 0 2rem;
    }
    .btn {
      display: flex; align-items: center; justify-content: center; gap: 8px;
      padding: 0.85rem; border-radius: 12px; font-size: 0.95rem;
      font-weight: 600; border: none; cursor: pointer; width: 100%;
    }
    .btn-danger { background: var(--ion-color-danger); color: #fff; }
    .btn-warning { background: var(--ion-color-warning); color: #fff; }
    .btn-outline {
      background: transparent; color: var(--ion-color-primary);
      border: 2px solid var(--ion-color-primary);
    }
  `],
})
export class OrderDetailPage implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly orderService = inject(OrderService);
  private readonly wsService = inject(WebSocketService);
  private readonly alertCtrl = inject(AlertController);
  private readonly toastCtrl = inject(ToastController);
  private readonly modalCtrl = inject(ModalController);

  readonly order = signal<OrderDetail | null>(null);
  readonly isLoading = signal(true);
  readonly driverLocation = signal<{ lat: number; lng: number } | null>(null);
  readonly hasReviewed = signal(false);

  readonly stepperSteps = STEPPER_STEPS;
  readonly stepLabels = ORDER_STATUS_LABELS;

  readonly statusLabel = computed(() => {
    const o = this.order();
    return o ? ORDER_STATUS_LABELS[o.status] : '';
  });

  readonly statusColor = computed(() => {
    const o = this.order();
    return o ? ORDER_STATUS_COLORS[o.status] : 'medium';
  });

  readonly currentStepIndex = computed(() => {
    const o = this.order();
    if (!o) return -1;
    return STEPPER_STEPS.indexOf(o.status);
  });

  readonly isCancelledOrRefused = computed(() => {
    const o = this.order();
    return o?.status === OrderStatus.CANCELLED || o?.status === OrderStatus.REFUSED;
  });

  readonly canCancel = computed(() => {
    const o = this.order();
    return o ? CANCELLABLE.includes(o.status) : false;
  });

  readonly canRate = computed(() => {
    const o = this.order();
    return o?.status === OrderStatus.DELIVERED && o.driver && !this.hasReviewed();
  });

  readonly grandTotal = computed(() => {
    const o = this.order();
    if (!o) return 0;
    return o.totalAmount + o.deliveryFee + o.platformFee;
  });

  private orderId = '';
  private subs: Subscription[] = [];

  constructor() {
    addIcons({
      chatbubbleEllipsesOutline,
      closeCircleOutline,
      checkmarkCircle,
      ellipseOutline,
      locationOutline,
      personOutline,
      carOutline,
      receiptOutline,
      navigateOutline,
      starOutline,
    });
  }

  ngOnInit(): void {
    this.orderId = this.route.snapshot.paramMap.get('id') || '';
    this.loadOrder();
    this.setupWebSocket();
  }

  ngOnDestroy(): void {
    this.wsService.leaveOrder(this.orderId);
    this.subs.forEach((s) => s.unsubscribe());
  }

  private loadOrder(): void {
    this.isLoading.set(true);
    this.orderService.findById(this.orderId).subscribe({
      next: (o) => {
        this.order.set(o);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.showToast('Impossible de charger la commande', 'danger');
      },
    });
  }

  private setupWebSocket(): void {
    this.wsService.connect();
    this.wsService.joinOrder(this.orderId);

    this.subs.push(
      this.wsService.orderStatus$.subscribe((event: OrderStatusEvent) => {
        if (event.orderId === this.orderId) {
          this.loadOrder();
        }
      }),
    );

    this.subs.push(
      this.wsService.driverLocation$.subscribe((event: DriverLocationEvent) => {
        if (event.orderId === this.orderId) {
          this.driverLocation.set({ lat: event.lat, lng: event.lng });
        }
      }),
    );
  }

  async cancelOrder(): Promise<void> {
    const alert = await this.alertCtrl.create({
      header: 'Annuler la commande',
      message: 'Voulez-vous vraiment annuler cette commande ?',
      inputs: [
        {
          name: 'reason',
          type: 'text',
          placeholder: 'Raison (optionnelle)',
        },
      ],
      buttons: [
        { text: 'Non', role: 'cancel' },
        {
          text: 'Oui, annuler',
          role: 'destructive',
          handler: (data) => {
            this.orderService.cancel(this.orderId, data.reason).subscribe({
              next: () => {
                this.showToast('Commande annulée', 'warning');
                this.router.navigate(['/client/orders']);
              },
              error: () => this.showToast('Impossible d\'annuler', 'danger'),
            });
          },
        },
      ],
    });
    await alert.present();
  }

  async openRatingModal(): Promise<void> {
    const modal = await this.modalCtrl.create({
      component: RatingModalComponent,
      breakpoints: [0, 0.6],
      initialBreakpoint: 0.6,
    });
    await modal.present();

    const { data } = await modal.onDidDismiss();
    if (data?.rating) {
      this.orderService.createReview(this.orderId, data.rating, data.comment).subscribe({
        next: () => {
          this.hasReviewed.set(true);
          this.showToast('Merci pour votre avis !', 'success');
        },
        error: () => this.showToast('Impossible d\'envoyer l\'avis', 'danger'),
      });
    }
  }

  goToChat(): void {
    this.router.navigate(['/client/chat', this.orderId]);
  }

  private async showToast(message: string, color: string): Promise<void> {
    const toast = await this.toastCtrl.create({
      message,
      duration: 3000,
      color,
      position: 'bottom',
    });
    await toast.present();
  }
}
