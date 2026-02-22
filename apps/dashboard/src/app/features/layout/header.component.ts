import { Component, inject, output } from '@angular/core';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'dash-header',
  standalone: true,
  template: `
    <header class="header">
      <div class="header__left">
        <button class="header__menu-btn" (click)="toggleSidebar.emit()">
          ☰
        </button>
      </div>

      <div class="header__right">
        @if (authService.currentUser(); as user) {
          <div class="header__user">
            <div class="header__avatar">
              {{ user.displayName.charAt(0).toUpperCase() }}
            </div>
            <div class="header__user-info">
              <span class="header__user-name">{{ user.displayName }}</span>
              <span class="header__user-role">{{ roleLabel(user.role) }}</span>
            </div>
          </div>
        }
        <button class="header__logout" (click)="onLogout()">
          Déconnexion
        </button>
      </div>
    </header>
  `,
  styles: `
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      height: var(--header-height);
      padding: 0 24px;
      background: white;
      border-bottom: 1px solid var(--color-gray-200);
      flex-shrink: 0;
    }

    .header__left {
      display: flex;
      align-items: center;
    }

    .header__menu-btn {
      display: none;
      border: none;
      background: none;
      font-size: 20px;
      cursor: pointer;
      padding: 8px;
      border-radius: 6px;
      color: var(--color-gray-600);

      &:hover {
        background: var(--color-gray-100);
      }
    }

    .header__right {
      display: flex;
      align-items: center;
      gap: 16px;
    }

    .header__user {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .header__avatar {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      background: var(--color-primary);
      color: white;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 600;
      font-size: 14px;
    }

    .header__user-info {
      display: flex;
      flex-direction: column;
    }

    .header__user-name {
      font-size: 14px;
      font-weight: 600;
      color: var(--color-gray-900);
    }

    .header__user-role {
      font-size: 12px;
      color: var(--color-gray-500);
    }

    .header__logout {
      padding: 6px 14px;
      border: 1px solid var(--color-gray-300);
      border-radius: 6px;
      background: white;
      color: var(--color-gray-700);
      font-size: 13px;
      cursor: pointer;
      transition: all 0.15s ease;

      &:hover {
        background: var(--color-gray-50);
        border-color: var(--color-gray-400);
      }
    }

    @media (max-width: 768px) {
      .header__menu-btn {
        display: block;
      }
      .header__user-info {
        display: none;
      }
    }
  `,
})
export class HeaderComponent {
  readonly authService = inject(AuthService);
  readonly toggleSidebar = output<void>();

  roleLabel(role: string): string {
    switch (role) {
      case 'PHARMACY':
        return 'Pharmacien';
      case 'ADMIN':
        return 'Administrateur';
      default:
        return role;
    }
  }

  onLogout(): void {
    this.authService.logout();
  }
}
