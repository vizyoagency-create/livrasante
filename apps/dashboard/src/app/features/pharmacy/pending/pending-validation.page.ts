import { Component, inject, OnInit, OnDestroy, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'dash-pending-validation',
  standalone: true,
  template: `
    <div class="pending-container">
      <div class="pending-card">
        <div class="pending-icon">⏳</div>
        <h1>Demande en cours de vérification</h1>
        <p class="pending-text">
          Votre inscription a bien été enregistrée. Notre équipe vérifie actuellement
          les documents fournis. Vous recevrez un email dès que votre pharmacie sera validée.
        </p>
        <div class="pending-info">
          <div class="pending-info-item">
            <span class="pending-info-label">Statut</span>
            <span class="pending-info-value pending-info-value--pending">En attente de validation</span>
          </div>
          @if (authService.currentUser(); as user) {
            <div class="pending-info-item">
              <span class="pending-info-label">Email</span>
              <span class="pending-info-value">{{ user.email }}</span>
            </div>
          }
        </div>
        <p class="pending-hint">
          La vérification prend généralement 24 à 48 heures.
          Si vous avez des questions, contactez-nous à
          <strong>support&#64;livrasante.fr</strong>
        </p>
        @if (checking()) {
          <p class="pending-check">Vérification du statut...</p>
        }
        <button class="btn btn-outline" (click)="onLogout()">Se déconnecter</button>
      </div>
    </div>
  `,
  styles: `
    .pending-container {
      min-height: 100vh; display: flex; align-items: center; justify-content: center;
      background: linear-gradient(135deg, #f0fdf4 0%, #ecfeff 100%); padding: 24px;
    }
    .pending-card {
      background: white; border-radius: 12px; box-shadow: 0 4px 24px rgba(0,0,0,0.08);
      padding: 48px; width: 100%; max-width: 500px; text-align: center;
    }
    .pending-icon { font-size: 56px; margin-bottom: 16px; }
    h1 { font-size: 22px; font-weight: 700; color: var(--color-gray-900); margin-bottom: 12px; }
    .pending-text { font-size: 14px; color: var(--color-gray-600); line-height: 1.6; margin-bottom: 24px; }
    .pending-info {
      background: var(--color-gray-50); border-radius: 8px; padding: 16px;
      display: flex; flex-direction: column; gap: 8px; margin-bottom: 20px;
    }
    .pending-info-item { display: flex; justify-content: space-between; font-size: 14px; }
    .pending-info-label { color: var(--color-gray-500); }
    .pending-info-value { color: var(--color-gray-900); font-weight: 500; }
    .pending-info-value--pending { color: var(--color-warning); }
    .pending-hint { font-size: 13px; color: var(--color-gray-500); line-height: 1.5; margin-bottom: 24px; }
    .pending-check { font-size: 13px; color: var(--color-gray-400); margin-bottom: 16px; }
    .btn { padding: 12px 24px; border-radius: 8px; font-size: 14px; font-weight: 600; cursor: pointer; }
    .btn-outline { background: white; color: var(--color-gray-700); border: 1px solid var(--color-gray-300); }
    .btn-outline:hover { background: var(--color-gray-50); }
  `,
})
export class PendingValidationPage implements OnInit, OnDestroy {
  readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly checking = signal(false);
  private intervalId: ReturnType<typeof setInterval> | null = null;

  ngOnInit(): void {
    // Poll every 30 seconds to check if pharmacy has been validated
    this.intervalId = setInterval(() => this.checkValidation(), 30000);
  }

  ngOnDestroy(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
  }

  private async checkValidation(): Promise<void> {
    this.checking.set(true);
    try {
      await this.authService.getMe();
      const user = this.authService.getCurrentUser();
      if (user?.isValidated) {
        this.router.navigate(['/pharmacy/dashboard']);
      }
    } catch {
      // Silently fail
    } finally {
      this.checking.set(false);
    }
  }

  onLogout(): void {
    this.authService.logout();
  }
}
