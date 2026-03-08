import { Component, signal } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CommonModule],
  template: `
    <div class="layout">
      <!-- Sidebar -->
      <aside class="sidebar" [class.collapsed]="sidebarCollapsed()">
        <div class="sidebar-top">
          <div class="logo">
            <span class="logo-icon">🔐</span>
            <span class="logo-text">VaultKeep</span>
          </div>
          <button class="collapse-btn btn btn-ghost btn-icon" (click)="sidebarCollapsed.set(!sidebarCollapsed())">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 12h18M3 6h18M3 18h18"/>
            </svg>
          </button>
        </div>

        <nav class="nav-menu">
          <a routerLink="/dashboard" routerLinkActive="active" class="nav-item">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/>
              <rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/>
            </svg>
            <span>Dashboard</span>
          </a>
          <a routerLink="/vault" routerLinkActive="active" class="nav-item">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
            <span>Password Vault</span>
            <span class="nav-badge" *ngIf="totalCount() > 0">{{totalCount()}}</span>
          </a>
          <a routerLink="/favorites" routerLinkActive="active" class="nav-item">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
            </svg>
            <span>Favorites</span>
          </a>
          <a routerLink="/generator" routerLinkActive="active" class="nav-item">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>
            </svg>
            <span>Generator</span>
          </a>
          <a routerLink="/security" routerLinkActive="active" class="nav-item">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            </svg>
            <span>Security Audit</span>
          </a>
        </nav>

        <div class="sidebar-bottom">
          <a routerLink="/profile" routerLinkActive="active" class="nav-item">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
              <circle cx="12" cy="7" r="4"/>
            </svg>
            <span>Profile</span>
          </a>
          <button class="nav-item logout-btn" (click)="logout()">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
              <polyline points="16 17 21 12 16 7"/>
              <line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <!-- Main content -->
      <main class="main-content">
        <div class="top-bar">
          <div class="user-greeting">
            <span class="greeting-text">Good {{getGreeting()}},</span>
            <strong>{{authService.currentUser?.username}}</strong>
          </div>
          <div class="top-bar-actions">
            <div class="user-avatar">{{getUserInitial()}}</div>
          </div>
        </div>

        <div class="content-area page-enter">
          <router-outlet />
        </div>
      </main>
    </div>
  `,
  styles: [`
    .layout {
      display: flex;
      min-height: 100vh;
      background: var(--bg);
    }

    /* Sidebar */
    .sidebar {
      width: var(--sidebar-width);
      background: var(--bg-sidebar);
      display: flex;
      flex-direction: column;
      position: fixed;
      top: 0;
      left: 0;
      height: 100vh;
      z-index: 100;
      transition: width var(--transition);
      overflow: hidden;
    }

    .sidebar.collapsed {
      width: 64px;
      .logo-text, .nav-item span, .nav-badge { display: none; }
      .logo { justify-content: center; }
      .nav-item { justify-content: center; padding: 12px; }
    }

    .sidebar-top {
      padding: 20px 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid rgba(255,255,255,0.06);
    }

    .logo {
      display: flex;
      align-items: center;
      gap: 10px;
      text-decoration: none;
    }

    .logo-icon { font-size: 1.5rem; }

    .logo-text {
      font-family: var(--font-display);
      font-size: 1.3rem;
      color: white;
      white-space: nowrap;
    }

    .collapse-btn {
      color: var(--text-sidebar);
      flex-shrink: 0;
      &:hover { color: white; background: var(--bg-sidebar-hover); }
    }

    .nav-menu {
      flex: 1;
      padding: 16px 10px;
      display: flex;
      flex-direction: column;
      gap: 2px;
      overflow-y: auto;
    }

    .nav-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 11px 14px;
      border-radius: var(--radius-md);
      color: var(--text-sidebar);
      text-decoration: none;
      font-size: 0.9rem;
      font-weight: 500;
      transition: all var(--transition);
      border: none;
      background: none;
      cursor: pointer;
      width: 100%;
      white-space: nowrap;

      &:hover { background: var(--bg-sidebar-hover); color: white; }
      &.active { background: var(--primary); color: white; }

      svg { flex-shrink: 0; }
    }

    .logout-btn {
      color: #FF8080;
      &:hover { background: rgba(255, 80, 80, 0.15); color: #FF8080; }
    }

    .nav-badge {
      margin-left: auto;
      background: var(--accent);
      color: white;
      font-size: 0.7rem;
      font-weight: 600;
      padding: 2px 7px;
      border-radius: 99px;
      min-width: 22px;
      text-align: center;
    }

    .sidebar-bottom {
      padding: 10px;
      border-top: 1px solid rgba(255,255,255,0.06);
    }

    /* Main */
    .main-content {
      margin-left: var(--sidebar-width);
      flex: 1;
      display: flex;
      flex-direction: column;
      min-height: 100vh;
      transition: margin-left var(--transition);
    }

    .top-bar {
      padding: 16px 32px;
      background: white;
      border-bottom: 1px solid var(--border-light);
      display: flex;
      align-items: center;
      justify-content: space-between;
      position: sticky;
      top: 0;
      z-index: 50;
    }

    .user-greeting {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 0.95rem;
      .greeting-text { color: var(--text-muted); }
      strong { color: var(--text-primary); }
    }

    .top-bar-actions { display: flex; align-items: center; gap: 12px; }

    .user-avatar {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      background: var(--primary);
      color: white;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 600;
      font-size: 0.95rem;
      cursor: pointer;
    }

    .content-area {
      flex: 1;
      padding: 32px;
      overflow-y: auto;
    }

    @media (max-width: 768px) {
      .sidebar { transform: translateX(-100%); width: 260px; }
      .main-content { margin-left: 0; }
      .content-area { padding: 20px 16px; }
      .top-bar { padding: 12px 16px; }
    }
  `]
})
export class LayoutComponent {
  sidebarCollapsed = signal(false);
  totalCount = signal(0);

  constructor(public authService: AuthService, private router: Router) {}

  logout(): void {
    this.authService.logout();
  }

  getGreeting(): string {
    const h = new Date().getHours();
    if (h < 12) return 'morning';
    if (h < 17) return 'afternoon';
    return 'evening';
  }

  getUserInitial(): string {
    const user = this.authService.currentUser;
    return (user?.fullName || user?.username || 'U').charAt(0).toUpperCase();
  }
}
