import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from './sidebar.component';
import { HeaderComponent } from './header.component';

@Component({
  selector: 'dash-layout',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, HeaderComponent],
  template: `
    <div class="layout" [class.sidebar-collapsed]="sidebarCollapsed()">
      <dash-sidebar
        [collapsed]="sidebarCollapsed()"
        (toggleCollapse)="sidebarCollapsed.set(!sidebarCollapsed())" />
      <div class="layout__main">
        <dash-header (toggleSidebar)="sidebarCollapsed.set(!sidebarCollapsed())" />
        <main class="layout__content">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
  styles: `
    .layout {
      display: flex;
      height: 100vh;
      overflow: hidden;
    }

    .layout__main {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-width: 0;
      margin-left: var(--sidebar-width);
      transition: margin-left 0.3s ease;
    }

    .layout.sidebar-collapsed .layout__main {
      margin-left: 72px;
    }

    .layout__content {
      flex: 1;
      overflow-y: auto;
      padding: 24px;
      background-color: var(--color-gray-50);
    }

    @media (max-width: 768px) {
      .layout__main {
        margin-left: 0;
      }
    }
  `,
})
export class LayoutComponent {
  readonly sidebarCollapsed = signal(false);
}
