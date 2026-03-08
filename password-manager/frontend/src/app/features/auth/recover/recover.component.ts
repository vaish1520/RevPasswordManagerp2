import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-recover',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="auth-page">
      <div class="auth-form-container">

        <div class="brand">
          <span class="brand-icon">🔑</span>
          <span class="brand-name">VaultKeep</span>
        </div>

        <div class="auth-header">
          <h2>Recover Password</h2>
          <p>Step {{step()}} of {{method() === 'otp' ? 4 : 3}}</p>
        </div>

        <div class="alert alert-error" *ngIf="error()">{{error()}}</div>
        <div class="alert alert-success" *ngIf="success()">{{success()}}</div>

        <!-- Step 1: Enter username/email -->
        <div *ngIf="step() === 1" class="page-enter">
          <div class="form-group">
            <label class="form-label">Username or Email</label>
            <input class="form-control" type="text" [(ngModel)]="usernameOrEmail"
                   placeholder="Enter your username or email" />
          </div>

          <!-- Recovery method selector -->
          <div class="form-group">
            <label class="form-label">Recovery Method</label>
            <div class="method-options">
              <label class="method-card" [class.selected]="method() === 'questions'" (click)="method.set('questions')">
                <input type="radio" name="method" value="questions" [checked]="method() === 'questions'" style="display:none" />
                <span class="method-icon">🔒</span>
                <div>
                  <div class="method-title">Security Questions</div>
                  <div class="method-desc">Answer your security questions</div>
                </div>
                <span class="method-check" *ngIf="method() === 'questions'">✓</span>
              </label>
              <label class="method-card" [class.selected]="method() === 'otp'" (click)="method.set('otp')">
                <input type="radio" name="method" value="otp" [checked]="method() === 'otp'" style="display:none" />
                <span class="method-icon">📲</span>
                <div>
                  <div class="method-title">OTP Code</div>
                  <div class="method-desc">Send a one-time code</div>
                </div>
                <span class="method-check" *ngIf="method() === 'otp'">✓</span>
              </label>
            </div>
          </div>

          <button class="btn btn-primary btn-full btn-lg" (click)="lookupUser()" [disabled]="loading()">
            <span class="spinner" *ngIf="loading()"></span>
            <span *ngIf="!loading()">Continue</span>
          </button>
        </div>

        <!-- Step 2 (Security Questions): Answer questions -->
        <div *ngIf="step() === 2 && method() === 'questions'" class="page-enter">
          <div class="form-group" *ngFor="let q of questions(); let i = index">
            <label class="form-label">{{q.question}}</label>
            <input class="form-control" type="text" [(ngModel)]="answers[i]" placeholder="Your answer" />
          </div>
          <div class="btn-row">
            <button class="btn btn-outline" (click)="step.set(1)">← Back</button>
            <button class="btn btn-primary flex-1" (click)="verifyAnswers()" [disabled]="loading()">
              <span class="spinner" *ngIf="loading()"></span>
              Verify Answers
            </button>
          </div>
        </div>

        <!-- Step 2 (OTP): Send & enter OTP -->
        <div *ngIf="step() === 2 && method() === 'otp'" class="page-enter">
          <div class="otp-info alert alert-info" style="margin-bottom: 20px">
            📋 An OTP code has been generated and printed to the application console (server logs). Check your Spring Boot console for the 6-digit code.
          </div>
          <div class="form-group">
            <label class="form-label">Enter OTP Code</label>
            <input class="form-control otp-input" type="text" [(ngModel)]="otpCode"
                   placeholder="Enter 6-digit code" maxlength="6" />
          </div>
          <div class="resend-row">
            <span class="text-muted text-sm">Didn't get it?</span>
            <button class="btn btn-ghost btn-sm" (click)="resendOtp()" [disabled]="resendCooldown() > 0">
              {{ resendCooldown() > 0 ? 'Resend in ' + resendCooldown() + 's' : 'Resend OTP' }}
            </button>
          </div>
          <div class="btn-row" style="margin-top: 16px">
            <button class="btn btn-outline" (click)="step.set(1)">← Back</button>
            <button class="btn btn-primary flex-1" (click)="verifyOtp()" [disabled]="loading()">
              <span class="spinner" *ngIf="loading()"></span>
              Verify OTP
            </button>
          </div>
        </div>

        <!-- Step 3: Set new password (both methods reach here) -->
        <div *ngIf="step() === 3" class="page-enter">
          <div class="form-group">
            <label class="form-label">New Master Password</label>
            <input class="form-control" type="password" [(ngModel)]="newPassword" placeholder="Min. 8 characters" />
          </div>
          <div class="form-group">
            <label class="form-label">Confirm Password</label>
            <input class="form-control" type="password" [(ngModel)]="confirmPassword" placeholder="Repeat new password" />
          </div>
          <button class="btn btn-primary btn-full btn-lg" (click)="resetPassword()" [disabled]="loading()">
            <span class="spinner" *ngIf="loading()"></span>
            Reset Password
          </button>
        </div>

        <p style="margin-top: 24px; text-align: center">
          <a routerLink="/auth/login" style="color: var(--primary); text-decoration: none; font-size: 0.9rem">← Back to Login</a>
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
      max-width: 440px;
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
      margin-bottom: 28px;
    }

    .brand-icon { font-size: 2rem; }

    .brand-name {
      font-family: var(--font-display);
      font-size: 1.8rem;
      color: var(--primary);
    }

    .auth-header {
      text-align: center;
      margin-bottom: 24px;
    }

    .auth-header h2 {
      font-family: var(--font-display);
      font-size: 1.8rem;
      color: var(--text-primary);
      margin-bottom: 4px;
    }

    .auth-header p { color: var(--text-muted); font-size: 0.9rem; }

    .method-options {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .method-card {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 14px 16px;
      border: 2px solid var(--border);
      border-radius: var(--radius-md);
      cursor: pointer;
      transition: all var(--transition);
      position: relative;
    }

    .method-card:hover { border-color: var(--primary-200); background: var(--primary-100); }

    .method-card.selected {
      border-color: var(--primary);
      background: var(--primary-100);
    }

    .method-icon { font-size: 1.4rem; flex-shrink: 0; }

    .method-title { font-weight: 600; font-size: 0.9rem; margin-bottom: 2px; }

    .method-desc { font-size: 0.78rem; color: var(--text-muted); }

    .method-check {
      margin-left: auto;
      color: var(--primary);
      font-weight: 700;
      font-size: 1rem;
    }

    .otp-input {
      font-size: 1.4rem;
      letter-spacing: 0.4em;
      text-align: center;
      font-weight: 600;
    }

    .resend-row {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      margin-top: 8px;
    }

    .btn-row { display: flex; gap: 12px; }
  `]
})
export class RecoverComponent {
  step = signal(1);
  method = signal<'questions' | 'otp'>('questions');
  loading = signal(false);
  error = signal('');
  success = signal('');

  usernameOrEmail = '';
  questions = signal<any[]>([]);
  answers: string[] = [];
  otpCode = '';
  newPassword = '';
  confirmPassword = '';
  resendCooldown = signal(0);

  // Store verified user id for OTP path
  private verifiedUserId: number | null = null;
  private cooldownTimer: any;

  constructor(private authService: AuthService, private router: Router) {}

  lookupUser(): void {
    if (!this.usernameOrEmail) { this.error.set('Please enter your username or email.'); return; }
    this.loading.set(true);
    this.error.set('');

    if (this.method() === 'questions') {
      this.authService.getSecurityQuestions(this.usernameOrEmail).subscribe({
        next: qs => {
          this.questions.set(qs);
          this.answers = new Array(qs.length).fill('');
          this.step.set(2);
          this.loading.set(false);
        },
        error: () => { this.error.set('Account not found.'); this.loading.set(false); }
      });
    } else {
      // OTP flow: get profile to find user, then send OTP via the send-verification-code endpoint
      // We need to login-less OTP send — use a dedicated endpoint approach:
      // Call the backend to send OTP for account recovery (uses sendVerificationCode which logs to console)
      this.authService.sendRecoveryOtp(this.usernameOrEmail).subscribe({
        next: (res) => {
          console.log('OTP sent for recovery. Check Spring Boot console for the code.');
          this.step.set(2);
          this.loading.set(false);
          this.startCooldown();
        },
        error: () => { this.error.set('Account not found or OTP could not be sent.'); this.loading.set(false); }
      });
    }
  }

  verifyAnswers(): void {
    if (this.answers.some(a => !a.trim())) { this.error.set('Please answer all questions.'); return; }
    this.error.set('');
    this.step.set(3);
  }

  verifyOtp(): void {
    if (!this.otpCode || this.otpCode.length < 6) { this.error.set('Please enter the 6-digit OTP code.'); return; }
    this.loading.set(true);
    this.error.set('');
    this.authService.validateRecoveryOtp(this.usernameOrEmail, this.otpCode).subscribe({
      next: res => {
        if (res.valid) {
          this.step.set(3);
          this.loading.set(false);
        } else {
          this.error.set('Invalid or expired OTP. Please try again.');
          this.loading.set(false);
        }
      },
      error: () => { this.error.set('OTP verification failed.'); this.loading.set(false); }
    });
  }

  resendOtp(): void {
    this.loading.set(true);
    this.authService.sendRecoveryOtp(this.usernameOrEmail).subscribe({
      next: () => {
        this.success.set('New OTP sent! Check the application console.');
        setTimeout(() => this.success.set(''), 3000);
        this.loading.set(false);
        this.startCooldown();
      },
      error: () => { this.error.set('Failed to resend OTP.'); this.loading.set(false); }
    });
  }

  startCooldown(): void {
    this.resendCooldown.set(30);
    clearInterval(this.cooldownTimer);
    this.cooldownTimer = setInterval(() => {
      const current = this.resendCooldown();
      if (current <= 1) {
        this.resendCooldown.set(0);
        clearInterval(this.cooldownTimer);
      } else {
        this.resendCooldown.set(current - 1);
      }
    }, 1000);
  }

  resetPassword(): void {
    if (this.newPassword.length < 8) { this.error.set('Password must be at least 8 characters.'); return; }
    if (this.newPassword !== this.confirmPassword) { this.error.set('Passwords do not match.'); return; }
    this.loading.set(true);
    this.error.set('');

    if (this.method() === 'questions') {
      const data = {
        usernameOrEmail: this.usernameOrEmail,
        newPassword: this.newPassword,
        answers: this.questions().map((q, i) => ({
          questionId: q.id,
          question: q.question,
          answer: this.answers[i]
        }))
      };
      this.authService.recoverPassword(data).subscribe({
        next: () => {
          this.success.set('Password reset successfully! Redirecting...');
          setTimeout(() => this.router.navigate(['/auth/login']), 2000);
          this.loading.set(false);
        },
        error: err => { this.error.set(err.error?.message || 'Recovery failed. Check your answers.'); this.loading.set(false); }
      });
    } else {
      // OTP path — use a dedicated OTP reset endpoint
      this.authService.recoverPasswordViaOtp(this.usernameOrEmail, this.otpCode, this.newPassword).subscribe({
        next: () => {
          this.success.set('Password reset successfully! Redirecting...');
          setTimeout(() => this.router.navigate(['/auth/login']), 2000);
          this.loading.set(false);
        },
        error: err => { this.error.set(err.error?.message || 'Password reset failed.'); this.loading.set(false); }
      });
    }
  }
}
