import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PasswordService } from '../../core/services/password.service';
import { SecurityAuditReport, PasswordEntry } from '../../core/models';

@Component({
  selector: 'app-security',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="security page-enter">
      <div class="sec-header">
        <h1>🛡️ Security Audit</h1>
        <p>Review and fix security vulnerabilities in your password vault.</p>
        <button class="btn btn-outline btn-sm" (click)="load()">🔄 Refresh</button>
      </div>

      <div class="loading-state" *ngIf="loading()">
        <div class="spinner spinner-dark" style="width:28px;height:28px;border-width:3px"></div>
        <p>Scanning vault...</p>
      </div>

      <ng-container *ngIf="!loading() && report()">
        <!-- Summary -->
        <div class="summary-grid">
          <div class="summary-card" [class.danger]="report()!.weakPasswords.length > 0">
            <div class="summary-icon">⚠️</div>
            <div class="summary-num">{{report()!.weakPasswords.length}}</div>
            <div class="summary-label">Weak Passwords</div>
          </div>
          <div class="summary-card" [class.danger]="report()!.reusedPasswords.length > 0">
            <div class="summary-icon">♻️</div>
            <div class="summary-num">{{report()!.reusedPasswords.length}}</div>
            <div class="summary-label">Reused Passwords</div>
          </div>
          <div class="summary-card" [class.warning]="report()!.oldPasswords.length > 0">
            <div class="summary-icon">📅</div>
            <div class="summary-num">{{report()!.oldPasswords.length}}</div>
            <div class="summary-label">Old Passwords (90+ days)</div>
          </div>
          <div class="summary-card" [class.good]="report()!.totalVulnerable === 0">
            <div class="summary-icon">{{report()!.totalVulnerable === 0 ? '✅' : '🚨'}}</div>
            <div class="summary-num">{{report()!.totalVulnerable}}</div>
            <div class="summary-label">Total Vulnerabilities</div>
          </div>
        </div>

        <!-- All clear -->
        <div class="all-clear card" *ngIf="report()!.totalVulnerable === 0 && report()!.oldPasswords.length === 0">
          <div class="all-clear-content">
            <div class="all-clear-icon">🎉</div>
            <h3>Your vault is secure!</h3>
            <p>No security issues detected. Great job keeping your passwords strong and unique.</p>
          </div>
        </div>

        <!-- Weak passwords -->
        <div class="card" *ngIf="report()!.weakPasswords.length > 0" style="margin-bottom: 20px">
          <div class="card-header">
            <div style="display:flex;align-items:center;gap:8px">
              <span>⚠️</span>
              <h3>Weak Passwords</h3>
              <span class="badge badge-weak">{{report()!.weakPasswords.length}}</span>
            </div>
            <span class="text-muted text-sm">These passwords are easy to guess</span>
          </div>
          <div class="issue-list">
            <div class="issue-item" *ngFor="let entry of report()!.weakPasswords">
              <div class="entry-avatar">{{getCatIcon(entry.category)}}</div>
              <div class="entry-info">
                <div class="entry-name">{{entry.accountName}}</div>
                <div class="entry-sub">{{entry.usernameOrEmail || entry.websiteUrl || entry.category}}</div>
              </div>
              <span class="badge badge-weak">Weak</span>
              <a routerLink="/vault" class="btn btn-primary btn-sm">Fix Now</a>
            </div>
          </div>
        </div>

        <!-- Reused passwords -->
        <div class="card" *ngIf="report()!.reusedPasswords.length > 0" style="margin-bottom: 20px">
          <div class="card-header">
            <div style="display:flex;align-items:center;gap:8px">
              <span>♻️</span>
              <h3>Reused Passwords</h3>
              <span class="badge badge-weak">{{report()!.reusedPasswords.length}}</span>
            </div>
            <span class="text-muted text-sm">Same password used across multiple accounts</span>
          </div>
          <div class="issue-list">
            <div class="issue-item" *ngFor="let entry of report()!.reusedPasswords">
              <div class="entry-avatar">{{getCatIcon(entry.category)}}</div>
              <div class="entry-info">
                <div class="entry-name">{{entry.accountName}}</div>
                <div class="entry-sub">{{entry.usernameOrEmail || '—'}}</div>
              </div>
              <span class="badge badge-medium">Reused</span>
              <a routerLink="/vault" class="btn btn-outline btn-sm">Update</a>
            </div>
          </div>
        </div>

        <!-- Old passwords -->
        <div class="card" *ngIf="report()!.oldPasswords.length > 0">
          <div class="card-header">
            <div style="display:flex;align-items:center;gap:8px">
              <span>📅</span>
              <h3>Old Passwords</h3>
              <span class="badge badge-medium">{{report()!.oldPasswords.length}}</span>
            </div>
            <span class="text-muted text-sm">Not updated in 90+ days</span>
          </div>
          <div class="issue-list">
            <div class="issue-item" *ngFor="let entry of report()!.oldPasswords">
              <div class="entry-avatar">{{getCatIcon(entry.category)}}</div>
              <div class="entry-info">
                <div class="entry-name">{{entry.accountName}}</div>
                <div class="entry-sub">Last updated: {{formatDate(entry.updatedAt)}}</div>
              </div>
              <span class="badge badge-medium">Outdated</span>
              <a routerLink="/vault" class="btn btn-outline btn-sm">Update</a>
            </div>
          </div>
        </div>

        <!-- Tips -->
        <div class="card tips-card" style="margin-top: 20px">
          <div class="card-header"><h3>💡 Security Tips</h3></div>
          <div class="card-body">
            <div class="tips-grid">
              <div class="tip">
                <div class="tip-icon">🔑</div>
                <div>
                  <strong>Use unique passwords</strong>
                  <p>Never reuse passwords across different sites.</p>
                </div>
              </div>
              <div class="tip">
                <div class="tip-icon">📏</div>
                <div>
                  <strong>Longer is stronger</strong>
                  <p>Use at least 12 characters for each password.</p>
                </div>
              </div>
              <div class="tip">
                <div class="tip-icon">🎲</div>
                <div>
                  <strong>Use our generator</strong>
                  <p>Create random, complex passwords automatically.</p>
                </div>
              </div>
              <div class="tip">
                <div class="tip-icon">🔄</div>
                <div>
                  <strong>Rotate regularly</strong>
                  <p>Update important passwords every 90 days.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </ng-container>
    </div>
  `,
  styles: [`
    .security { max-width: 900px; }
    .sec-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 28px; flex-wrap: wrap; gap: 12px; }
    .sec-header h1 { font-size: 1.8rem; margin-bottom: 4px; }
    .sec-header p { color: var(--text-muted); font-size: 0.95rem; }

    .summary-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 24px; }

    .summary-card {
      background: white; border-radius: var(--radius-lg); padding: 20px; text-align: center;
      border: 1px solid var(--border-light); box-shadow: var(--shadow-sm);
      &.danger { border-color: #fecaca; background: #fef2f2; }
      &.warning { border-color: #fde68a; background: #fffbeb; }
      &.good { border-color: #bbf7d0; background: #f0fdf4; }
    }

    .summary-icon { font-size: 1.8rem; margin-bottom: 8px; }
    .summary-num { font-size: 2rem; font-weight: 700; font-family: var(--font-display); line-height: 1; margin-bottom: 4px; }
    .summary-label { font-size: 0.8rem; color: var(--text-muted); font-weight: 500; }

    .all-clear { margin-bottom: 24px; }
    .all-clear-content { padding: 48px; text-align: center; }
    .all-clear-icon { font-size: 3rem; margin-bottom: 16px; }
    .all-clear-content h3 { font-size: 1.4rem; margin-bottom: 8px; }
    .all-clear-content p { color: var(--text-muted); }

    .issue-list { padding: 0; }
    .issue-item {
      display: flex; align-items: center; gap: 16px; padding: 14px 24px;
      border-bottom: 1px solid var(--border-light);
      &:last-child { border-bottom: none; }
      &:hover { background: var(--primary-100); }
    }

    .entry-avatar { width: 38px; height: 38px; background: var(--primary-100); border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; font-size: 1.1rem; flex-shrink: 0; }
    .entry-info { flex: 1; min-width: 0; }
    .entry-name { font-weight: 600; font-size: 0.9rem; }
    .entry-sub { font-size: 0.8rem; color: var(--text-muted); }

    .tips-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; }
    .tip { display: flex; gap: 14px; }
    .tip-icon { font-size: 1.5rem; flex-shrink: 0; }
    .tip strong { display: block; margin-bottom: 4px; font-size: 0.9rem; }
    .tip p { font-size: 0.82rem; color: var(--text-muted); margin: 0; }

    .loading-state { display: flex; flex-direction: column; align-items: center; gap: 16px; padding: 80px 20px; color: var(--text-muted); }

    @media (max-width: 768px) {
      .summary-grid { grid-template-columns: repeat(2, 1fr); }
      .tips-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class SecurityComponent implements OnInit {
  report = signal<SecurityAuditReport | null>(null);
  loading = signal(true);

  constructor(private passwordService: PasswordService) {}

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.passwordService.getSecurityAudit().subscribe({
      next: r => { this.report.set(r); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  getCatIcon(cat: string): string {
    const map: any = { SOCIAL_MEDIA: '📱', BANKING: '🏦', EMAIL: '📧', SHOPPING: '🛒', WORK: '💼', OTHER: '🔐' };
    return map[cat] || '🔐';
  }

  formatDate(d: string): string {
    if (!d) return '';
    return new Date(d).toLocaleDateString();
  }
}
