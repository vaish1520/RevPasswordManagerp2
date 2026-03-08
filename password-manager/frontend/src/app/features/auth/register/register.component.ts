import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

const PRESET_QUESTIONS = [
  "What was the name of your first pet?",
  "What city were you born in?",
  "What is your mother's maiden name?",
  "What was the name of your elementary school?",
  "What was your childhood nickname?",
  "What is the name of your favorite childhood friend?",
  "What street did you grow up on?",
  "What was the make of your first car?"
];

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="auth-page">
      <div class="auth-form-container">

        <div class="brand">
          <span class="brand-icon">🛡️</span>
          <span class="brand-name">VaultKeep</span>
        </div>

        <!-- Step indicator -->
        <div class="step-indicator">
          <div class="step-dot" [class.active]="currentStep() === 1" [class.done]="currentStep() > 1">
            <span>{{currentStep() > 1 ? '✓' : '1'}}</span>
          </div>
          <div class="step-line-bar"></div>
          <div class="step-dot" [class.active]="currentStep() === 2">
            <span>2</span>
          </div>
        </div>
        <div class="step-labels">
          <span [class.active-label]="currentStep() === 1">Account Details</span>
          <span [class.active-label]="currentStep() === 2">Security Questions</span>
        </div>

          <!-- Step 1 -->
          <div *ngIf="currentStep() === 1" class="page-enter">
            <div class="auth-header">
              <h2>Create account</h2>
              <p>Step 1 of 2 — Your details</p>
            </div>

            <div class="alert alert-error" *ngIf="error()">{{error()}}</div>

            <div class="form-group">
              <label class="form-label">Username *</label>
              <input class="form-control" type="text" [(ngModel)]="form.username"
                     placeholder="Choose a username" />
            </div>

            <div class="form-group">
              <label class="form-label">Email *</label>
              <input class="form-control" type="email" [(ngModel)]="form.email"
                     placeholder="Your email address" />
            </div>

            <div class="form-group">
              <label class="form-label">Full Name</label>
              <input class="form-control" type="text" [(ngModel)]="form.fullName"
                     placeholder="Your full name" />
            </div>

            <div class="form-group">
              <label class="form-label">Master Password *</label>
              <div style="position: relative">
                <input class="form-control" [type]="showPw() ? 'text' : 'password'"
                       [(ngModel)]="form.masterPassword" placeholder="Min. 8 characters"
                       (ngModelChange)="checkStrength($event)" />
                <button type="button" class="eye-btn" (click)="showPw.set(!showPw())">👁</button>
              </div>
              <div class="strength-bar" *ngIf="form.masterPassword" [class]="strength().toLowerCase()">
                <div class="fill"></div>
              </div>
              <div class="form-hint">Strength: <strong [style.color]="getStrengthColor()">{{strength()}}</strong></div>
            </div>

            <div class="form-group">
              <label class="form-label">Phone Number</label>
              <input class="form-control" type="tel" [(ngModel)]="form.phoneNumber"
                     placeholder="+1 234 567 8900" />
            </div>

            <button type="button" class="btn btn-primary btn-full btn-lg" (click)="nextStep()">
              Continue to Security Questions →
            </button>
          </div>

          <!-- Step 2 -->
          <div *ngIf="currentStep() === 2" class="page-enter">
            <div class="auth-header">
              <h2>Security Questions</h2>
              <p>Step 2 of 2 — Required for password recovery</p>
            </div>

            <div class="alert alert-error" *ngIf="error()">{{error()}}</div>

            <div class="security-info alert alert-info" style="margin-bottom: 20px">
              ℹ️ Set up at least 3 security questions. These will be used to recover your account if you forget your master password.
            </div>

            <div *ngFor="let q of questions(); let i = index" class="question-group">
              <div class="question-header">
                <label class="form-label">Question {{i + 1}}</label>
                <button type="button" class="btn btn-ghost btn-sm" *ngIf="questions().length > 3"
                        (click)="removeQuestion(i)">✕</button>
              </div>
              <select class="form-control" [(ngModel)]="q.question" style="margin-bottom: 8px">
                <option value="">Select a question...</option>
                <option *ngFor="let pq of presetQuestions" [value]="pq">{{pq}}</option>
              </select>
              <input class="form-control" type="text" [(ngModel)]="q.answer"
                     placeholder="Your answer" />
            </div>

            <button type="button" class="btn btn-outline btn-full mb-4" (click)="addQuestion()"
                    *ngIf="questions().length < 6">
              + Add Another Question
            </button>

            <div class="btn-row">
              <button type="button" class="btn btn-outline" (click)="currentStep.set(1)">← Back</button>
              <button type="button" class="btn btn-primary flex-1" (click)="onSubmit()" [disabled]="loading()">
                <span class="spinner" *ngIf="loading()"></span>
                <span *ngIf="!loading()">Create Account 🎉</span>
              </button>
            </div>
          </div>

          <p class="auth-switch">
            Already have an account? <a routerLink="/auth/login">Sign in</a>
          </p>
      </div>
    </div>
  `,
  styles: [`
    .auth-page {
      min-height: 100vh;
      background: var(--bg);
      display: flex;
      align-items: flex-start;
      justify-content: center;
      padding: 40px 20px;
    }

    .auth-form-container {
      width: 100%;
      max-width: 460px;
      background: white;
      border-radius: var(--radius-xl);
      padding: 40px;
      box-shadow: var(--shadow-xl);
      border: 1px solid var(--border-light);
    }

    .brand {
      display: flex; align-items: center; gap: 10px;
      justify-content: center; margin-bottom: 24px;
    }
    .brand-icon { font-size: 2rem; }
    .brand-name { font-family: var(--font-display); font-size: 1.8rem; color: var(--primary); }

    .step-indicator {
      display: flex; align-items: center; gap: 0; margin-bottom: 8px;
    }
    .step-dot {
      width: 32px; height: 32px; border-radius: 50%;
      background: var(--border); color: var(--text-muted);
      display: flex; align-items: center; justify-content: center;
      font-size: 0.82rem; font-weight: 700; flex-shrink: 0; transition: all 0.3s;
    }
    .step-dot.active { background: var(--primary); color: white; }
    .step-dot.done { background: var(--success); color: white; }
    .step-line-bar { flex: 1; height: 2px; background: var(--border); }

    .step-labels {
      display: flex; justify-content: space-between;
      margin-bottom: 24px; padding: 0 4px;
    }
    .step-labels span { font-size: 0.78rem; color: var(--text-muted); font-weight: 500; }
    .step-labels .active-label { color: var(--primary); font-weight: 600; }

    .auth-header { margin-bottom: 20px; }
    .auth-header h2 { font-family: var(--font-display); font-size: 1.8rem; margin-bottom: 4px; }
    .auth-header p { color: var(--text-muted); font-size: 0.9rem; }

    .eye-btn { position: absolute; right: 12px; top: 50%; transform: translateY(-50%); background: none; border: none; cursor: pointer; }

    .question-group { background: var(--primary-100); border-radius: var(--radius-md); padding: 16px; margin-bottom: 16px; }
    .question-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }

    .btn-row { display: flex; gap: 12px; }
    .auth-switch { text-align: center; margin-top: 20px; color: var(--text-muted); font-size: 0.9rem; }
    .auth-switch a { color: var(--primary); font-weight: 600; text-decoration: none; }
  `]
})
export class RegisterComponent {
  currentStep = signal(1);
  loading = signal(false);
  error = signal('');
  showPw = signal(false);
  strength = signal('');
  presetQuestions = PRESET_QUESTIONS;

  form = {
    username: '',
    email: '',
    masterPassword: '',
    fullName: '',
    phoneNumber: ''
  };

  questions = signal([
    { question: '', answer: '' },
    { question: '', answer: '' },
    { question: '', answer: '' }
  ]);

  constructor(private authService: AuthService, private router: Router) {}

  checkStrength(pw: string): void {
    let score = 0;
    if (pw.length >= 8) score++;
    if (pw.length >= 12) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/[a-z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    if (score <= 2) this.strength.set('WEAK');
    else if (score <= 3) this.strength.set('MEDIUM');
    else if (score <= 5) this.strength.set('STRONG');
    else this.strength.set('VERY_STRONG');
  }

  getStrengthColor(): string {
    const map: any = { WEAK: '#E05252', MEDIUM: '#E8A838', STRONG: '#4A90D9', VERY_STRONG: '#4CAF7D' };
    return map[this.strength()] || '';
  }

  nextStep(): void {
    if (!this.form.username || !this.form.email || !this.form.masterPassword) {
      this.error.set('Please fill in all required fields.');
      return;
    }
    if (this.form.masterPassword.length < 8) {
      this.error.set('Master password must be at least 8 characters.');
      return;
    }
    this.error.set('');
    this.currentStep.set(2);
  }

  addQuestion(): void {
    this.questions.update(q => [...q, { question: '', answer: '' }]);
  }

  removeQuestion(i: number): void {
    this.questions.update(q => q.filter((_, idx) => idx !== i));
  }

  onSubmit(): void {
    const qs = this.questions();
    const invalid = qs.some(q => !q.question || !q.answer);
    if (invalid) { this.error.set('Please complete all security questions.'); return; }

    this.loading.set(true);
    this.error.set('');

    this.authService.register({
      ...this.form,
      securityQuestions: qs
    }).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: err => {
        this.error.set(err.error?.message || 'Registration failed. Please try again.');
        this.loading.set(false);
      }
    });
  }
}
