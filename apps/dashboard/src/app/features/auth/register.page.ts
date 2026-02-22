import { Component } from '@angular/core';

@Component({
  selector: 'dash-register',
  standalone: true,
  template: `
    <div class="auth-container">
      <div class="auth-card">
        <div class="auth-header">
          <span class="auth-logo">💊</span>
          <h1>Inscription Pharmacie</h1>
          <p>Cette page sera implémentée dans la sous-tâche 3.2</p>
        </div>
        <a class="back-link" href="/auth/login">Retour à la connexion</a>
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
      text-align: center;
    }

    .auth-header {
      margin-bottom: 24px;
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

    .back-link {
      color: var(--color-primary);
      font-size: 14px;
      font-weight: 500;
    }
  `,
})
export class RegisterPage {}
