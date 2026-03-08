import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="auth-page">
      <div class="auth-form-container">

        <div class="brand">
          <span class="brand-icon">🔐</span>
          <span class="brand-name">VaultKeep</span>
        </div>

        <div class="auth-header">
          <h2>Welcome back</h2>
          <p>Sign in to access your vault</p>
        </div>

        <div class="alert alert-error" *ngIf="error()">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          {{error()}}
        </div>

        <form (ngSubmit)="onSubmit()">
          <div class="form-group">
            <label class="form-label">Username or Email</label>
            <div class="form-control-icon">
              <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                <circle cx="12" cy="7" r="4"/>
              </svg>
              <input class="form-control" type="text" [(ngModel)]="form.usernameOrEmail"
                     name="usernameOrEmail" placeholder="Enter username or email" required />
            </div>
          </div>

          <div class="form-group">
            <div class="flex justify-between items-center">
              <label class="form-label">Master Password</label>
              <a routerLink="/auth/recover" class="text-sm" style="color: var(--primary)">Forgot password?</a>
            </div>
            <div class="form-control-icon" style="position: relative">
              <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
              <input class="form-control" [type]="showPassword() ? 'text' : 'password'"
                     [(ngModel)]="form.masterPassword" name="masterPassword"
                     placeholder="Enter master password" required />
              <button type="button" class="eye-btn" (click)="showPassword.set(!showPassword())">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path *ngIf="!showPassword()" d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                  <circle *ngIf="!showPassword()" cx="12" cy="12" r="3"/>
                  <path *ngIf="showPassword()" d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                  <line *ngIf="showPassword()" x1="1" y1="1" x2="23" y2="23"/>
                </svg>
              </button>
            </div>
          </div>

          <button type="submit" class="btn btn-primary btn-full btn-lg" [disabled]="loading()">
            <span class="spinner" *ngIf="loading()"></span>
            <span *ngIf="!loading()">Sign In</span>
            <span *ngIf="loading()">Signing in...</span>
          </button>
        </form>

        <p class="auth-switch">
          Don't have an account?
          <a routerLink="/auth/register">Create one</a>
        </p>
      </div>
    </div>
  `,
  styles: [`
    .auth-page {
      min-height: 100vh;
      background: var(--bg);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 40px 20px;
    }

    .auth-form-container {
      width: 100%;
      max-width: 420px;
      background: white;
      border-radius: var(--radius-xl);
      padding: 40px;
      box-shadow: var(--shadow-xl);
      border: 1px solid var(--border-light);
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
      justify-content: center;
      margin-bottom: 32px;
    }

    .brand-icon { font-size: 2rem; }

    .brand-name {
      font-family: var(--font-display);
      font-size: 1.8rem;
      color: var(--primary);
    }

    .auth-header {
      text-align: center;
      margin-bottom: 28px;
    }

    .auth-header h2 {
      font-family: var(--font-display);
      font-size: 1.8rem;
      color: var(--text-primary);
      margin-bottom: 6px;
    }

    .auth-header p { color: var(--text-muted); font-size: 0.95rem; }

    .eye-btn {
      position: absolute;
      right: 12px;
      top: 50%;
      transform: translateY(-50%);
      background: none;
      border: none;
      cursor: pointer;
      color: var(--text-muted);
      display: flex;
      align-items: center;
      padding: 4px;
    }

    .eye-btn:hover { color: var(--primary); }

    .form-control-icon { position: relative; }

    .auth-switch {
      text-align: center;
      margin-top: 24px;
      color: var(--text-muted);
      font-size: 0.9rem;
    }

    .auth-switch a {
      color: var(--primary);
      font-weight: 600;
      text-decoration: none;
    }

    .auth-switch a:hover { text-decoration: underline; }
  `]
})
export class LoginComponent {
  form = { usernameOrEmail: '', masterPassword: '' };
  loading = signal(false);
  error = signal('');
  showPassword = signal(false);

  constructor(private authService: AuthService, private router: Router) {}

  onSubmit(): void {
    this.loading.set(true);
    this.error.set('');

    this.authService.login(this.form).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: err => {
        this.error.set(err.error?.message || 'Invalid credentials. Please try again.');
        this.loading.set(false);
      }
    });
  }
}
