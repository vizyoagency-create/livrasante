import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { StorageService } from '../../core/services/storage.service';
import { ApiError } from '../../core/models/auth.models';

@Component({
  selector: 'dash-login',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="auth-container">
      <div class="auth-card">
        <div class="auth-header">
          <span class="auth-logo">💊</span>
          <h1>LivraSanté</h1>
          <p>Connectez-vous à votre espace</p>
        </div>

        @if (errorMessage()) {
          <div class="auth-error">{{ errorMessage() }}</div>
        }

        <form (ngSubmit)="onLogin()" class="auth-form">
          <div class="form-group">
            <label for="email">Email</label>
            <input
              id="email"
              type="email"
              [(ngModel)]="email"
              name="email"
              placeholder="votre@email.fr"
              required
              [disabled]="isLoading()" />
          </div>

          <div class="form-group">
            <label for="password">Mot de passe</label>
            <input
              id="password"
              type="password"
              [(ngModel)]="password"
              name="password"
              placeholder="Votre mot de passe"
              required
              [disabled]="isLoading()" />
          </div>

          <div class="form-row">
            <label class="checkbox-label">
              <input
                type="checkbox"
                [(ngModel)]="rememberMe"
                name="rememberMe" />
              Se souvenir de moi
            </label>
          </div>

          <button
            type="submit"
            class="btn btn-primary"
            [disabled]="isLoading() || !email || !password">
            @if (isLoading()) {
              Connexion...
            } @else {
              Se connecter
            }
          </button>
        </form>

        <div class="auth-footer">
          <p>Vous êtes pharmacien ?
            <a routerLink="/auth/register">Créer un compte</a>
          </p>
        </div>
      </div>
    </div>
  `,
  styles: `
    .auth-container {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, #f0fdf4 0%, #ecfeff 100%);
      padding: 24px;
    }

    .auth-card {
      background: white;
      border-radius: 12px;
      box-shadow: 0 4px 24px rgba(0, 0, 0, 0.08);
      padding: 40px;
      width: 100%;
      max-width: 420px;
    }

    .auth-header {
      text-align: center;
      margin-bottom: 32px;
    }

    .auth-logo {
      font-size: 40px;
      display: block;
      margin-bottom: 12px;
    }

    .auth-header h1 {
      font-size: 24px;
      font-weight: 700;
      color: var(--color-primary);
      margin-bottom: 4px;
    }

    .auth-header p {
      font-size: 14px;
      color: var(--color-gray-500);
    }

    .auth-error {
      background: #FEF2F2;
      border: 1px solid #FECACA;
      color: var(--color-danger);
      padding: 12px 16px;
      border-radius: 8px;
      font-size: 14px;
      margin-bottom: 20px;
    }

    .auth-form {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .form-group label {
      font-size: 14px;
      font-weight: 500;
      color: var(--color-gray-700);
    }

    .form-group input {
      padding: 10px 14px;
      border: 1px solid var(--color-gray-300);
      border-radius: 8px;
      font-size: 14px;
      outline: none;
      transition: border-color 0.15s;

      &:focus {
        border-color: var(--color-primary);
        box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-primary) 15%, transparent);
      }

      &:disabled {
        background: var(--color-gray-100);
      }
    }

    .form-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .checkbox-label {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 14px;
      color: var(--color-gray-600);
      cursor: pointer;
    }

    .btn {
      padding: 12px;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 600;
      border: none;
      cursor: pointer;
      transition: all 0.15s;
    }

    .btn-primary {
      background: var(--color-primary);
      color: white;

      &:hover:not(:disabled) {
        background: var(--color-primary-dark);
      }

      &:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }
    }

    .auth-footer {
      text-align: center;
      margin-top: 24px;
      font-size: 14px;
      color: var(--color-gray-500);

      a {
        color: var(--color-primary);
        font-weight: 500;
      }
    }
  `,
})
export class LoginPage {
  private readonly authService = inject(AuthService);
  private readonly storage = inject(StorageService);
  private readonly router = inject(Router);

  email = '';
  password = '';
  rememberMe = false;

  readonly isLoading = this.authService.isLoading;
  readonly errorMessage = signal('');

  constructor() {
    const saved = this.storage.getRememberedEmail();
    if (saved) {
      this.email = saved;
      this.rememberMe = true;
    }
  }

  async onLogin(): Promise<void> {
    this.errorMessage.set('');
    try {
      await this.authService.login({ email: this.email, password: this.password });

      if (this.rememberMe) {
        this.storage.setRememberedEmail(this.email);
      } else {
        this.storage.removeRememberedEmail();
      }

      const redirectUrl = this.storage.getAndClearRedirectUrl();
      if (redirectUrl) {
        this.router.navigateByUrl(redirectUrl);
      } else {
        this.authService.redirectByRole();
      }
    } catch (err: unknown) {
      const apiErr = err as { error?: ApiError };
      this.errorMessage.set(
        apiErr?.error?.message || 'Erreur de connexion. Vérifiez vos identifiants.'
      );
    }
  }
}
