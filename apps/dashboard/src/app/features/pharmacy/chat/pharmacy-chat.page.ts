import { Component } from '@angular/core';

@Component({
  selector: 'dash-pharmacy-chat',
  standalone: true,
  template: `
    <div class="page">
      <h1 class="page__title">Chat</h1>
      <div class="page__placeholder">
        Chat pharmacien ↔ client en temps réel — sera implémenté dans la sous-tâche 3.5
      </div>
    </div>
  `,
  styles: `
    .page { max-width: 800px; }
    .page__title { font-size: 24px; font-weight: 700; color: var(--color-gray-900); margin-bottom: 24px; }
    .page__placeholder {
      background: white; border: 2px dashed var(--color-gray-300); border-radius: 12px;
      padding: 48px; text-align: center; color: var(--color-gray-400); font-size: 14px;
    }
  `,
})
export class PharmacyChatPage {}
