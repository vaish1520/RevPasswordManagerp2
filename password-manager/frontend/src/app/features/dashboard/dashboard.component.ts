import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PasswordService } from '../../core/services/password.service';
import { AuthService } from '../../core/services/auth.service';
import { DashboardStats, PasswordEntry } from '../../core/models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="dashboard page-enter">
      <!-- Welcome banner -->
      <div class="welcome-banner">
        <div>
          <h1>Your Security Dashboard</h1>
          <p>Here's an overview of your password vault and security status.</p>
        </div>
        <a routerLink="/vault" class="btn btn-primary">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          Add Password
        </a>
      </div>

      <!-- Stat cards -->
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon" style="background: var(--primary-100); color: var(--primary)">🔐</div>
          <div class="stat-content">
            <div class="stat-number">{{stats()?.totalPasswords ?? 0}}</div>
            <div class="stat-label">Total Passwords</div>
          </div>
        </div>

        <div class="stat-card" [class.warning]="(stats()?.weakPasswords ?? 0) > 0">
          <div class="stat-icon" style="background: #fef9c3; color: #a16207">⚠️</div>
          <div class="stat-content">
            <div class="stat-number">{{stats()?.weakPasswords ?? 0}}</div>
            <div class="stat-label">Weak Passwords</div>
          </div>
          <a *ngIf="(stats()?.weakPasswords ?? 0) > 0" routerLink="/security" class="stat-action">Fix Now</a>
        </div>

        <div class="stat-card">
          <div class="stat-icon" style="background: #fef3c7; color: #d97706">⭐</div>
          <div class="stat-content">
            <div class="stat-number">{{stats()?.favoritePasswords ?? 0}}</div>
            <div class="stat-label">Favorites</div>
          </div>
        </div>

        <div class="stat-card" [class.good]="securityScore() >= 80">
          <div class="stat-icon" style="background: #dcfce7; color: #16a34a">🛡️</div>
          <div class="stat-content">
            <div class="stat-number">{{securityScore()}}%</div>
            <div class="stat-label">Security Score</div>
          </div>
        </div>
      </div>

      <!-- Security score bar -->
      <div class="card mb-6" *ngIf="stats()">
        <div class="card-header">
          <h3>Security Overview</h3>
          <span class="badge" [class]="getScoreBadge()">{{getScoreLabel()}}</span>
        </div>
        <div class="card-body">
          <div class="score-bar">
            <div class="score-fill" [style.width]="securityScore() + '%'" [style.background]="getScoreColor()"></div>
          </div>
          <div class="score-details">
            <div class="score-detail">
              <span class="dot" style="background: var(--success)"></span>
              Strong passwords: {{strongCount()}}
            </div>
            <div class="score-detail">
              <span class="dot" style="background: var(--danger)"></span>
              Weak passwords: {{stats()?.weakPasswords ?? 0}}
            </div>
          </div>
        </div>
      </div>

      <!-- Recent passwords -->
      <div class="card" *ngIf="stats()?.recentPasswords?.length">
        <div class="card-header">
          <h3>Recently Added</h3>
          <a routerLink="/vault" class="btn btn-ghost btn-sm">View All</a>
        </div>
        <div class="recent-list">
          <div class="recent-item entry-card" *ngFor="let entry of stats()!.recentPasswords"
               [routerLink]="['/vault']">
            <div class="entry-icon">{{getCategoryIcon(entry.category)}}</div>
            <div class="entry-info">
              <div class="entry-name">{{entry.accountName}}</div>
              <div class="entry-sub">{{entry.usernameOrEmail || entry.websiteUrl || entry.category}}</div>
            </div>
            <div class="entry-meta">
              <span class="badge" [class]="getStrengthBadge(entry.passwordStrength)">
                {{entry.passwordStrength?.replace('_', ' ')}}
              </span>
              <span class="text-muted text-sm">{{formatDate(entry.createdAt)}}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Empty state -->
      <div class="empty-state" *ngIf="!loading() && stats()?.totalPasswords === 0">
        <div class="icon">🔒</div>
        <h3>Your vault is empty</h3>
        <p>Start adding your passwords to keep them secure and organized.</p>
        <a routerLink="/vault" class="btn btn-primary" style="margin-top: 16px">Add Your First Password</a>
      </div>

      <!-- Loading -->
      <div class="loading-state" *ngIf="loading()">
        <div class="spinner spinner-dark" style="width: 32px; height: 32px; border-width: 3px;"></div>
        <p>Loading dashboard...</p>
      </div>
    </div>
  `,
  styles: [`
    .dashboard { max-width: 900px; }

    .welcome-banner {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      margin-bottom: 28px;

      h1 { font-size: 1.8rem; margin-bottom: 6px; }
      p { color: var(--text-muted); }
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 16px;
      margin-bottom: 24px;
    }

    .stat-card {
      background: white;
      border-radius: var(--radius-lg);
      padding: 20px;
      border: 1px solid var(--border-light);
      box-shadow: var(--shadow-sm);
      display: flex;
      align-items: center;
      gap: 16px;
      position: relative;
      transition: all var(--transition);

      &:hover { box-shadow: var(--shadow-md); }
      &.warning { border-color: #fde68a; }
      &.good { border-color: #bbf7d0; }
    }

    .stat-icon {
      width: 48px;
      height: 48px;
      border-radius: var(--radius-md);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.4rem;
      flex-shrink: 0;
    }

    .stat-number {
      font-size: 1.8rem;
      font-weight: 700;
      font-family: var(--font-display);
      line-height: 1;
      margin-bottom: 4px;
    }

    .stat-label { font-size: 0.82rem; color: var(--text-muted); font-weight: 500; }

    .stat-action {
      position: absolute;
      bottom: 12px;
      right: 16px;
      font-size: 0.75rem;
      color: var(--primary);
      font-weight: 600;
      text-decoration: none;
      &:hover { text-decoration: underline; }
    }

    .score-bar {
      height: 10px;
      background: var(--border);
      border-radius: 99px;
      overflow: hidden;
      margin-bottom: 16px;
    }

    .score-fill {
      height: 100%;
      border-radius: 99px;
      transition: width 1s ease;
    }

    .score-details { display: flex; gap: 24px; }

    .score-detail {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 0.85rem;
      color: var(--text-secondary);
    }

    .dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }

    .recent-list { padding: 0; }

    .recent-item {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 16px 24px;
      border-bottom: 1px solid var(--border-light);
      cursor: pointer;
      transition: background var(--transition);
      border: none;
      border-radius: 0;

      &:hover { background: var(--primary-100); }
      &:last-child { border-bottom: none; border-radius: 0 0 var(--radius-lg) var(--radius-lg); }
    }

    .entry-icon {
      font-size: 1.5rem;
      width: 42px;
      height: 42px;
      background: var(--primary-100);
      border-radius: var(--radius-md);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .entry-info { flex: 1; min-width: 0; }
    .entry-name { font-weight: 600; font-size: 0.95rem; margin-bottom: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .entry-sub { font-size: 0.82rem; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

    .entry-meta { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; flex-shrink: 0; }

    .loading-state { display: flex; flex-direction: column; align-items: center; gap: 16px; padding: 80px 20px; color: var(--text-muted); }

    .mb-6 { margin-bottom: 24px; }

    @media (max-width: 768px) {
      .stats-grid { grid-template-columns: repeat(2, 1fr); }
      .welcome-banner { flex-direction: column; gap: 16px; }
    }
  `]
})
export class DashboardComponent implements OnInit {
  stats = signal<DashboardStats | null>(null);
  loading = signal(true);

  constructor(
    private passwordService: PasswordService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.passwordService.getDashboardStats().subscribe({
      next: data => { this.stats.set(data); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  securityScore(): number {
    const s = this.stats();
    if (!s || s.totalPasswords === 0) return 100;
    const weakRatio = s.weakPasswords / s.totalPasswords;
    return Math.round((1 - weakRatio) * 100);
  }

  strongCount(): number {
    const s = this.stats();
    return s ? s.totalPasswords - s.weakPasswords : 0;
  }

  getScoreBadge(): string {
    const score = this.securityScore();
    if (score >= 80) return 'badge badge-very-strong';
    if (score >= 60) return 'badge badge-strong';
    if (score >= 40) return 'badge badge-medium';
    return 'badge badge-weak';
  }

  getScoreLabel(): string {
    const score = this.securityScore();
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Fair';
    return 'Poor';
  }

  getScoreColor(): string {
    const score = this.securityScore();
    if (score >= 80) return 'var(--success)';
    if (score >= 60) return 'var(--info)';
    if (score >= 40) return 'var(--warning)';
    return 'var(--danger)';
  }

  getStrengthBadge(strength: string): string {
    const map: any = { WEAK: 'badge badge-weak', MEDIUM: 'badge badge-medium', STRONG: 'badge badge-strong', VERY_STRONG: 'badge badge-very-strong' };
    return map[strength] || 'badge';
  }

  getCategoryIcon(cat: string): string {
    const map: any = { SOCIAL_MEDIA: '📱', BANKING: '🏦', EMAIL: '📧', SHOPPING: '🛒', WORK: '💼', OTHER: '🔐' };
    return map[cat] || '🔐';
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString();
  }
}
