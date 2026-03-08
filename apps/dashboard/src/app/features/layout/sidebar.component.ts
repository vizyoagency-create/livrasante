import { Component, computed, inject, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { UserRole } from '../../core/models/auth.models';

interface NavItem {
  label: string;
  icon: string;
  route: string;
}

@Component({
  selector: 'dash-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <aside class="sidebar" [class.collapsed]="collapsed()">
      <!-- Logo -->
      <div class="sidebar__logo">
        <span class="sidebar__logo-icon">💊</span>
        @if (!collapsed()) {
          <span class="sidebar__logo-text">LivraSanté</span>
        }
      </div>

      <!-- Navigation -->
      <nav class="sidebar__nav">
        @for (item of navItems(); track item.route) {
          <a
            class="sidebar__link"
            [routerLink]="item.route"
            routerLinkActive="sidebar__link--active"
            [title]="item.label">
            <span class="sidebar__link-icon">{{ item.icon }}</span>
            @if (!collapsed()) {
              <span class="sidebar__link-label">{{ item.label }}</span>
            }
          </a>
        }
      </nav>

      <!-- Toggle button -->
      <button class="sidebar__toggle" (click)="toggleCollapse.emit()">
        <span class="sidebar__toggle-icon">{{ collapsed() ? '→' : '←' }}</span>
      </button>
    </aside>
  `,
  styles: `
    .sidebar {
      position: fixed;
      top: 0;
      left: 0;
      height: 100vh;
      width: var(--sidebar-width);
      background: white;
      border-right: 1px solid var(--color-gray-200);
      display: flex;
      flex-direction: column;
      transition: width 0.3s ease;
      z-index: 50;
      overflow: hidden;
    }

    .sidebar.collapsed {
      width: 72px;
    }

    .sidebar__logo {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 20px 20px;
      border-bottom: 1px solid var(--color-gray-100);
      min-height: var(--header-height);
    }

    .sidebar__logo-icon {
      font-size: 24px;
      flex-shrink: 0;
    }

    .sidebar__logo-text {
      font-size: 18px;
      font-weight: 700;
      color: var(--color-primary);
      white-space: nowrap;
    }

    .sidebar__nav {
      flex: 1;
      padding: 12px 8px;
      display: flex;
      flex-direction: column;
      gap: 4px;
      overflow-y: auto;
    }

    .sidebar__link {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 12px;
      border-radius: 8px;
      color: var(--color-gray-600);
      text-decoration: none;
      font-size: 14px;
      font-weight: 500;
      transition: all 0.15s ease;
      white-space: nowrap;

      &:hover {
        background: var(--color-gray-100);
        color: var(--color-gray-900);
      }
    }

    .sidebar__link--active {
      background: color-mix(in srgb, var(--color-primary) 10%, transparent);
      color: var(--color-primary);
      font-weight: 600;
    }

    .sidebar__link-icon {
      font-size: 18px;
      flex-shrink: 0;
      width: 24px;
      text-align: center;
    }

    .sidebar__link-label {
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .sidebar__toggle {
      padding: 16px;
      border: none;
      background: none;
      cursor: pointer;
      color: var(--color-gray-400);
      font-size: 16px;
      border-top: 1px solid var(--color-gray-100);
      text-align: center;

      &:hover {
        color: var(--color-gray-600);
        background: var(--color-gray-50);
      }
    }

    @media (max-width: 768px) {
      .sidebar {
        transform: translateX(-100%);
      }
    }
  `,
})
export class SidebarComponent {
  readonly collapsed = input(false);
  readonly toggleCollapse = output<void>();

  private readonly authService = inject(AuthService);

  private readonly pharmacyItems: NavItem[] = [
    { label: 'Tableau de bord', icon: '📊', route: '/pharmacy/dashboard' },
    { label: 'Commandes', icon: '📦', route: '/pharmacy/orders' },
    { label: 'Catalogue', icon: '🛒', route: '/pharmacy/catalog' },
    { label: 'Statistiques', icon: '📈', route: '/pharmacy/stats' },
    { label: 'Paramètres', icon: '⚙️', route: '/pharmacy/settings' },
  ];

  private readonly adminItems: NavItem[] = [
    { label: 'Tableau de bord', icon: '📊', route: '/admin/dashboard' },
    { label: 'Pharmacies', icon: '🏥', route: '/admin/pharmacies' },
    { label: 'Livreurs', icon: '🚗', route: '/admin/drivers' },
    { label: 'Clients', icon: '👥', route: '/admin/clients' },
    { label: 'Commandes', icon: '📦', route: '/admin/orders' },
    { label: 'Paiements', icon: '💳', route: '/admin/payments' },
    { label: 'Support', icon: '🎧', route: '/admin/support' },
    { label: 'Paramètres', icon: '⚙️', route: '/admin/settings' },
  ];

  readonly navItems = computed(() => {
    const user = this.authService.currentUser();
    if (user?.role === UserRole.ADMIN) {
      return this.adminItems;
    }
    return this.pharmacyItems;
  });
}
