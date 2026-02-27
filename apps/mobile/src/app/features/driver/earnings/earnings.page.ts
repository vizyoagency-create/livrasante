import { Component, computed, inject, signal } from '@angular/core';
import { ViewWillEnter } from '@ionic/angular/standalone';
import {
  IonContent,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonIcon,
  IonText,
  IonSpinner,
  IonSegment,
  IonSegmentButton,
  IonLabel,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  walletOutline,
  bicycleOutline,
  trendingUpOutline,
  calendarOutline,
} from 'ionicons/icons';
import { DriverService } from '../../../core/services/driver.service';
import {
  DailyBreakdownItem,
  DriverEarningsResponse,
} from '../../../core/models/driver.models';

@Component({
  selector: 'app-driver-earnings',
  standalone: true,
  imports: [
    IonContent,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonIcon,
    IonText,
    IonSpinner,
    IonSegment,
    IonSegmentButton,
    IonLabel,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>Gains</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      @if (isLoading()) {
        <div class="loading-center">
          <ion-spinner name="crescent"></ion-spinner>
        </div>
      } @else if (earnings()) {
        <div class="kpi-grid">
          <div class="kpi-card primary">
            <div class="kpi-icon"><ion-icon name="wallet-outline"></ion-icon></div>
            <div class="kpi-value">{{ earnings()!.today.earnings.toFixed(2) }} €</div>
            <div class="kpi-label">Aujourd'hui</div>
            <div class="kpi-sub">{{ earnings()!.today.deliveries }} course{{ earnings()!.today.deliveries !== 1 ? 's' : '' }}</div>
          </div>
          <div class="kpi-card secondary">
            <div class="kpi-icon"><ion-icon name="trending-up-outline"></ion-icon></div>
            <div class="kpi-value">{{ earnings()!.week.earnings.toFixed(2) }} €</div>
            <div class="kpi-label">Cette semaine</div>
            <div class="kpi-sub">{{ earnings()!.week.deliveries }} course{{ earnings()!.week.deliveries !== 1 ? 's' : '' }}</div>
          </div>
          <div class="kpi-card tertiary">
            <div class="kpi-icon"><ion-icon name="calendar-outline"></ion-icon></div>
            <div class="kpi-value">{{ earnings()!.month.earnings.toFixed(2) }} €</div>
            <div class="kpi-label">Ce mois</div>
            <div class="kpi-sub">{{ earnings()!.month.deliveries }} course{{ earnings()!.month.deliveries !== 1 ? 's' : '' }}</div>
          </div>
          <div class="kpi-card info">
            <div class="kpi-icon"><ion-icon name="bicycle-outline"></ion-icon></div>
            <div class="kpi-value">{{ avgPerDelivery() }} €</div>
            <div class="kpi-label">Moy. / course</div>
            <div class="kpi-sub">sur le mois</div>
          </div>
        </div>

        <div class="chart-section">
          <div class="chart-header">
            <h3>Gains par jour</h3>
            <ion-segment [value]="chartPeriod()" (ionChange)="onChartPeriodChange($event)">
              <ion-segment-button value="week">
                <ion-label>7j</ion-label>
              </ion-segment-button>
              <ion-segment-button value="month">
                <ion-label>30j</ion-label>
              </ion-segment-button>
            </ion-segment>
          </div>

          <div class="bar-chart">
            @for (day of chartData(); track day.date) {
              <div class="bar-column">
                <div class="bar-value" [class.has-value]="day.earnings > 0">
                  @if (day.earnings > 0) {
                    {{ day.earnings.toFixed(0) }}€
                  }
                </div>
                <div class="bar-fill" [style.height.%]="getBarHeight(day.earnings)">
                  <div class="bar-inner"></div>
                </div>
                <div class="bar-label">{{ formatDayLabel(day.date) }}</div>
              </div>
            }
          </div>
        </div>
      } @else {
        <div class="empty-state">
          <div class="icon-circle">
            <ion-icon name="wallet-outline"></ion-icon>
          </div>
          <h2>Aucune donnée</h2>
          <ion-text color="medium">
            <p>Effectuez des livraisons pour voir vos gains ici.</p>
          </ion-text>
        </div>
      }
    </ion-content>
  `,
  styles: [
    `
      .loading-center {
        display: flex;
        justify-content: center;
        padding: 60px 0;
      }

      .kpi-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px;
        padding: 16px;
      }

      .kpi-card {
        border-radius: 14px;
        padding: 16px;
        color: white;

        &.primary { background: var(--ion-color-primary); }
        &.secondary { background: var(--ion-color-secondary); }
        &.tertiary { background: var(--ion-color-tertiary); }
        &.info { background: #6366f1; }
      }

      .kpi-icon {
        margin-bottom: 8px;

        ion-icon {
          font-size: 24px;
          opacity: 0.9;
        }
      }

      .kpi-value {
        font-size: 22px;
        font-weight: 700;
        line-height: 1.1;
      }

      .kpi-label {
        font-size: 13px;
        opacity: 0.9;
        margin-top: 4px;
      }

      .kpi-sub {
        font-size: 12px;
        opacity: 0.7;
        margin-top: 2px;
      }

      .chart-section {
        padding: 0 16px 24px;
      }

      .chart-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 16px;

        h3 {
          font-size: 17px;
          font-weight: 600;
          margin: 0;
        }

        ion-segment {
          width: auto;
          min-width: 120px;
        }
      }

      .bar-chart {
        display: flex;
        align-items: flex-end;
        gap: 4px;
        height: 180px;
        padding-top: 24px;
      }

      .bar-column {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        height: 100%;
        justify-content: flex-end;
      }

      .bar-value {
        font-size: 10px;
        font-weight: 600;
        color: var(--ion-color-primary);
        height: 16px;
        margin-bottom: 4px;

        &.has-value {
          visibility: visible;
        }
      }

      .bar-fill {
        width: 100%;
        max-width: 32px;
        min-height: 2px;
        border-radius: 6px 6px 0 0;
        overflow: hidden;
        transition: height 0.3s ease;
      }

      .bar-inner {
        width: 100%;
        height: 100%;
        background: var(--ion-color-primary);
        border-radius: 6px 6px 0 0;
      }

      .bar-label {
        font-size: 10px;
        color: var(--ion-color-medium);
        margin-top: 6px;
        white-space: nowrap;
      }

      .empty-state {
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        padding: 60px 20px;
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

      .empty-state h2 {
        font-size: 22px;
        font-weight: 700;
        margin: 8px 0 0;
      }
    `,
  ],
})
export class DriverEarningsPage implements ViewWillEnter {
  private readonly driverService = inject(DriverService);

  readonly earnings = signal<DriverEarningsResponse | null>(null);
  readonly isLoading = signal(false);
  readonly chartPeriod = signal('week');
  private weekData = signal<DailyBreakdownItem[]>([]);
  private monthData = signal<DailyBreakdownItem[]>([]);

  readonly chartData = computed(() =>
    this.chartPeriod() === 'month' ? this.monthData() : this.weekData(),
  );

  readonly avgPerDelivery = computed(() => {
    const e = this.earnings();
    if (!e || e.month.deliveries === 0) return '0.00';
    return (e.month.earnings / e.month.deliveries).toFixed(2);
  });

  private maxEarnings = 0;

  constructor() {
    addIcons({ walletOutline, bicycleOutline, trendingUpOutline, calendarOutline });
  }

  ionViewWillEnter(): void {
    this.loadEarnings();
  }

  onChartPeriodChange(event: CustomEvent): void {
    const period = event.detail.value;
    this.chartPeriod.set(period);
    if (period === 'month' && this.monthData().length === 0) {
      this.loadEarnings('month');
    }
  }

  loadEarnings(period?: string): void {
    this.isLoading.set(true);
    const p = period ?? 'week';

    this.driverService.getEarnings(p).subscribe({
      next: (res) => {
        this.earnings.set(res);
        if (p === 'week') {
          this.weekData.set(res.dailyBreakdown);
        } else {
          this.monthData.set(res.dailyBreakdown);
        }
        this.maxEarnings = Math.max(
          ...res.dailyBreakdown.map((d) => d.earnings),
          1,
        );
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
      },
    });
  }

  getBarHeight(earnings: number): number {
    if (this.maxEarnings === 0) return 2;
    return Math.max((earnings / this.maxEarnings) * 100, 2);
  }

  formatDayLabel(dateStr: string): string {
    const d = new Date(dateStr);
    const days = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
    return this.chartPeriod() === 'month'
      ? `${d.getDate()}`
      : days[d.getDay()];
  }
}
