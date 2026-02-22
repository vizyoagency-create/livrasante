import { Component } from '@angular/core';

@Component({
  selector: 'dash-stats',
  standalone: true,
  template: `
    <div class="page">
      <h1 class="page__title">Statistiques</h1>
      <p class="page__subtitle">Suivez votre activité</p>
      <div class="page__placeholder">
        KPIs et graphiques — sera implémenté dans la sous-tâche 3.6
      </div>
    </div>
  `,
  styles: `
    .page { max-width: 1200px; }
    .page__title { font-size: 24px; font-weight: 700; color: var(--color-gray-900); margin-bottom: 4px; }
    .page__subtitle { font-size: 14px; color: var(--color-gray-500); margin-bottom: 24px; }
    .page__placeholder {
      background: white; border: 2px dashed var(--color-gray-300); border-radius: 12px;
      padding: 48px; text-align: center; color: var(--color-gray-400); font-size: 14px;
    }
  `,
})
export class StatsPage {}
