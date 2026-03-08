import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { User } from '../../core/models';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="profile page-enter">
      <div class="profile-header">
        <h1>Profile Settings</h1>
        <p>Manage your account information and security preferences.</p>
      </div>

      <div class="profile-grid">

        <!-- Personal Info -->
        <div class="card">
          <div class="card-header"><h3>👤 Personal Information</h3></div>
          <div class="card-body">
            <div class="alert alert-success" *ngIf="profileSuccess()">{{profileSuccess()}}</div>
            <div class="alert alert-error"   *ngIf="profileError()">{{profileError()}}</div>
            <div class="avatar-section">
              <div class="big-avatar">{{getInitial()}}</div>
              <div>
                <div class="avatar-name">{{user()?.username}}</div>
                <div class="avatar-email">{{user()?.email}}</div>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Full Name</label>
              <input class="form-control" type="text" [(ngModel)]="profileForm.fullName" placeholder="Your full name" />
            </div>
            <div class="form-group">
              <label class="form-label">Email Address</label>
              <input class="form-control" type="email" [(ngModel)]="profileForm.email" placeholder="your@email.com" />
            </div>
            <div class="form-group">
              <label class="form-label">Phone Number</label>
              <input class="form-control" type="tel" [(ngModel)]="profileForm.phoneNumber" placeholder="+1 234 567 8900" />
            </div>
            <button class="btn btn-primary btn-full" (click)="saveProfile()" [disabled]="savingProfile()">
              <span class="spinner" *ngIf="savingProfile()"></span>
              {{savingProfile() ? 'Saving...' : 'Save Changes'}}
            </button>
          </div>
        </div>

        <!-- Change / Forgot Master Password -->
        <div class="card">
          <div class="card-header">
            <h3>🔑 Change Master Password</h3>
            <div class="pw-tabs" *ngIf="!pwSuccess() && !recoverSuccess()">
              <button class="pw-tab" [class.active]="pwMode() === 'change'" (click)="switchMode('change')">Change</button>
              <button class="pw-tab" [class.active]="pwMode() === 'forgot'" (click)="switchMode('forgot')">Forgot?</button>
            </div>
          </div>
          <div class="card-body">

            <!-- CHANGE MODE -->
            <ng-container *ngIf="pwMode() === 'change'">
              <div class="alert alert-success" *ngIf="pwSuccess()">{{pwSuccess()}}</div>
              <div class="alert alert-error"   *ngIf="pwError()">{{pwError()}}</div>
              <div class="form-group">
                <label class="form-label">Current Master Password</label>
                <input class="form-control" type="password" [(ngModel)]="pwForm.currentPassword" placeholder="Current password" />
              </div>
              <div class="form-group">
                <label class="form-label">New Master Password</label>
                <input class="form-control" type="password" [(ngModel)]="pwForm.newPassword" placeholder="Min. 8 characters" />
              </div>
              <div class="form-group">
                <label class="form-label">Confirm New Password</label>
                <input class="form-control" type="password" [(ngModel)]="pwForm.confirmPassword" placeholder="Repeat new password" />
              </div>
              <button class="btn btn-primary btn-full" (click)="changePassword()" [disabled]="savingPw()">
                <span class="spinner" *ngIf="savingPw()"></span>
                {{savingPw() ? 'Updating...' : 'Update Password'}}
              </button>
            </ng-container>

            <!-- FORGOT MODE -->
            <ng-container *ngIf="pwMode() === 'forgot'">
              <div class="alert alert-success" *ngIf="recoverSuccess()">{{recoverSuccess()}}</div>
              <div class="alert alert-error"   *ngIf="recoverError()">{{recoverError()}}</div>

              <!-- Step 1: pick method -->
              <ng-container *ngIf="recoverStep() === 1 && !recoverSuccess()">
                <p class="step-hint">Choose how you'd like to verify your identity.</p>
                <div class="method-options">
                  <label class="method-card" [class.selected]="recoverMethod() === 'questions'" (click)="recoverMethod.set('questions')">
                    <span class="method-icon">🔒</span>
                    <div>
                      <div class="method-title">Security Questions</div>
                      <div class="method-desc">Answer the questions set at registration</div>
                    </div>
                    <span class="method-check" *ngIf="recoverMethod() === 'questions'">✓</span>
                  </label>
                  <label class="method-card" [class.selected]="recoverMethod() === 'otp'" (click)="recoverMethod.set('otp')">
                    <span class="method-icon">📲</span>
                    <div>
                      <div class="method-title">OTP Code</div>
                      <div class="method-desc">A one-time code printed to the app console</div>
                    </div>
                    <span class="method-check" *ngIf="recoverMethod() === 'otp'">✓</span>
                  </label>
                </div>
                <button class="btn btn-primary btn-full" style="margin-top:16px" (click)="startRecovery()" [disabled]="recoverLoading()">
                  <span class="spinner" *ngIf="recoverLoading()"></span>
                  Continue
                </button>
              </ng-container>

              <!-- Step 2a: security questions -->
              <ng-container *ngIf="recoverStep() === 2 && recoverMethod() === 'questions' && !recoverSuccess()">
                <p class="step-hint">Answer your security questions to confirm your identity.</p>
                <div class="form-group" *ngFor="let q of recoverQuestions(); let i = index">
                  <label class="form-label">{{q.question}}</label>
                  <input class="form-control" type="text" [(ngModel)]="recoverAnswers[i]" placeholder="Your answer" />
                </div>
                <div class="btn-row">
                  <button class="btn btn-outline" (click)="recoverStep.set(1)">← Back</button>
                  <button class="btn btn-primary flex-1" (click)="verifyQuestions()" [disabled]="recoverLoading()">
                    <span class="spinner" *ngIf="recoverLoading()"></span>
                    Verify Answers
                  </button>
                </div>
              </ng-container>

              <!-- Step 2b: OTP entry -->
              <ng-container *ngIf="recoverStep() === 2 && recoverMethod() === 'otp' && !recoverSuccess()">
                <div class="alert alert-info" style="margin-bottom:16px">
                  📋 OTP sent! Check the Spring Boot console for your 6-digit code.
                </div>
                <div class="form-group">
                  <label class="form-label">Enter OTP Code</label>
                  <input class="form-control otp-input" type="text" [(ngModel)]="recoverOtp" placeholder="6-digit code" maxlength="6" />
                </div>
                <div class="resend-row">
                  <span style="font-size:0.8rem;color:var(--text-muted)">Didn't get it?</span>
                  <button class="btn btn-ghost btn-sm" (click)="resendOtp()" [disabled]="otpCooldown() > 0">
                    {{otpCooldown() > 0 ? 'Resend in ' + otpCooldown() + 's' : 'Resend OTP'}}
                  </button>
                </div>
                <div class="btn-row" style="margin-top:14px">
                  <button class="btn btn-outline" (click)="recoverStep.set(1)">← Back</button>
                  <button class="btn btn-primary flex-1" (click)="verifyOtp()" [disabled]="recoverLoading()">
                    <span class="spinner" *ngIf="recoverLoading()"></span>
                    Verify OTP
                  </button>
                </div>
              </ng-container>

              <!-- Step 3: set new password -->
              <ng-container *ngIf="recoverStep() === 3 && !recoverSuccess()">
                <p class="step-hint">Identity verified ✓ — set your new master password.</p>
                <div class="form-group">
                  <label class="form-label">New Master Password</label>
                  <input class="form-control" type="password" [(ngModel)]="recoverNewPw" placeholder="Min. 8 characters" />
                </div>
                <div class="form-group">
                  <label class="form-label">Confirm New Password</label>
                  <input class="form-control" type="password" [(ngModel)]="recoverConfirmPw" placeholder="Repeat new password" />
                </div>
                <button class="btn btn-primary btn-full" (click)="resetRecoveredPassword()" [disabled]="recoverLoading()">
                  <span class="spinner" *ngIf="recoverLoading()"></span>
                  Reset Password
                </button>
              </ng-container>

            </ng-container>

          </div>
        </div>

        <!-- Account Info -->
        <div class="card">
          <div class="card-header"><h3>ℹ️ Account Information</h3></div>
          <div class="card-body">
            <div class="info-row"><span class="info-label">Username</span><span class="info-value">{{user()?.username}}</span></div>
            <div class="info-row"><span class="info-label">Member Since</span><span class="info-value">{{formatDate(user()?.createdAt)}}</span></div>
            <div class="info-row"><span class="info-label">Account Status</span><span class="badge badge-very-strong">Active</span></div>
          </div>
        </div>

      </div>
    </div>
  `,
  styles: [`
    .profile { max-width: 900px; }
    .profile-header { margin-bottom: 28px; }
    .profile-header h1 { font-size: 1.8rem; margin-bottom: 4px; }
    .profile-header p { color: var(--text-muted); }
    .profile-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; }

    .avatar-section { display: flex; align-items: center; gap: 16px; margin-bottom: 24px; padding: 16px; background: var(--primary-100); border-radius: var(--radius-md); }
    .big-avatar { width: 64px; height: 64px; border-radius: 50%; background: var(--primary); color: white; display: flex; align-items: center; justify-content: center; font-size: 1.6rem; font-weight: 700; flex-shrink: 0; }
    .avatar-name { font-weight: 600; font-size: 1rem; margin-bottom: 2px; }
    .avatar-email { font-size: 0.85rem; color: var(--text-muted); }

    .pw-tabs { display: flex; background: var(--primary-100); border-radius: 8px; padding: 3px; gap: 2px; }
    .pw-tab { padding: 5px 14px; border: none; border-radius: 6px; font-size: 0.8rem; font-weight: 600; cursor: pointer; background: transparent; color: var(--text-muted); transition: all 0.2s; }
    .pw-tab.active { background: white; color: var(--primary); box-shadow: var(--shadow-sm); }

    .step-hint { font-size: 0.85rem; color: var(--text-muted); margin-bottom: 16px; line-height: 1.5; }
    .method-options { display: flex; flex-direction: column; gap: 10px; }
    .method-card { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border: 2px solid var(--border); border-radius: var(--radius-md); cursor: pointer; transition: all 0.2s; }
    .method-card:hover { border-color: var(--primary-200); background: var(--primary-100); }
    .method-card.selected { border-color: var(--primary); background: var(--primary-100); }
    .method-icon { font-size: 1.3rem; flex-shrink: 0; }
    .method-title { font-weight: 600; font-size: 0.87rem; margin-bottom: 2px; }
    .method-desc { font-size: 0.76rem; color: var(--text-muted); }
    .method-check { margin-left: auto; color: var(--primary); font-weight: 700; }
    .otp-input { font-size: 1.4rem; letter-spacing: 0.4em; text-align: center; font-weight: 600; }
    .resend-row { display: flex; align-items: center; justify-content: center; gap: 8px; margin-top: 6px; }
    .btn-row { display: flex; gap: 12px; }

    .info-row { display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid var(--border-light); }
    .info-row:last-child { border-bottom: none; }
    .info-label { font-size: 0.85rem; color: var(--text-muted); }
    .info-value { font-weight: 500; font-size: 0.9rem; }

    @media (max-width: 768px) { .profile-grid { grid-template-columns: 1fr; } }
  `]
})
export class ProfileComponent implements OnInit {
  user = signal<User | null>(null);
  profileForm = { fullName: '', email: '', phoneNumber: '' };
  pwForm = { currentPassword: '', newPassword: '', confirmPassword: '' };

  profileSuccess = signal('');  profileError = signal('');
  pwSuccess = signal('');       pwError = signal('');
  savingProfile = signal(false); savingPw = signal(false);

  pwMode = signal<'change' | 'forgot'>('change');

  recoverStep     = signal(1);
  recoverMethod   = signal<'questions' | 'otp'>('questions');
  recoverLoading  = signal(false);
  recoverError    = signal('');
  recoverSuccess  = signal('');
  recoverQuestions = signal<any[]>([]);
  recoverAnswers: string[] = [];
  recoverOtp      = '';
  recoverNewPw    = '';
  recoverConfirmPw = '';
  otpCooldown     = signal(0);
  private cooldownTimer: any;

  constructor(private authService: AuthService) {}

  ngOnInit(): void {
    this.authService.getProfile().subscribe({
      next: u => {
        this.user.set(u);
        this.profileForm = { fullName: u.fullName || '', email: u.email, phoneNumber: u.phoneNumber || '' };
      }
    });
  }

  getInitial(): string {
    const u = this.user();
    return (u?.fullName || u?.username || 'U').charAt(0).toUpperCase();
  }

  switchMode(mode: 'change' | 'forgot'): void {
    this.pwMode.set(mode);
    this.pwError.set(''); this.pwSuccess.set('');
    this.recoverError.set(''); this.recoverSuccess.set('');
    this.recoverStep.set(1);
    this.recoverMethod.set('questions');
    this.recoverOtp = ''; this.recoverNewPw = ''; this.recoverConfirmPw = '';
  }

  saveProfile(): void {
    this.savingProfile.set(true); this.profileError.set(''); this.profileSuccess.set('');
    this.authService.updateProfile(this.profileForm).subscribe({
      next: () => { this.profileSuccess.set('Profile updated!'); this.savingProfile.set(false); },
      error: err => { this.profileError.set(err.error?.message || 'Failed to update.'); this.savingProfile.set(false); }
    });
  }

  changePassword(): void {
    if (this.pwForm.newPassword !== this.pwForm.confirmPassword) { this.pwError.set('Passwords do not match.'); return; }
    if (this.pwForm.newPassword.length < 8) { this.pwError.set('Must be at least 8 characters.'); return; }
    this.savingPw.set(true); this.pwError.set(''); this.pwSuccess.set('');
    this.authService.changePassword(this.pwForm.currentPassword, this.pwForm.newPassword).subscribe({
      next: () => {
        this.pwSuccess.set('Password changed successfully!');
        this.savingPw.set(false);
        this.pwForm = { currentPassword: '', newPassword: '', confirmPassword: '' };
      },
      error: err => { this.pwError.set(err.error?.message || 'Incorrect current password.'); this.savingPw.set(false); }
    });
  }

  startRecovery(): void {
    const username = this.user()?.username || '';
    this.recoverLoading.set(true); this.recoverError.set('');

    if (this.recoverMethod() === 'questions') {
      this.authService.getSecurityQuestions(username).subscribe({
        next: qs => {
          this.recoverQuestions.set(qs);
          this.recoverAnswers = new Array(qs.length).fill('');
          this.recoverStep.set(2);
          this.recoverLoading.set(false);
        },
        error: () => { this.recoverError.set('Could not load security questions.'); this.recoverLoading.set(false); }
      });
    } else {
      this.authService.sendRecoveryOtp(username).subscribe({
        next: () => { this.recoverStep.set(2); this.recoverLoading.set(false); this.startOtpCooldown(); },
        error: () => { this.recoverError.set('Failed to send OTP.'); this.recoverLoading.set(false); }
      });
    }
  }

  verifyQuestions(): void {
    if (this.recoverAnswers.some(a => !a.trim())) { this.recoverError.set('Please answer all questions.'); return; }
    this.recoverError.set('');
    this.recoverStep.set(3);
  }

  verifyOtp(): void {
    if (!this.recoverOtp || this.recoverOtp.length < 6) { this.recoverError.set('Enter the 6-digit OTP.'); return; }
    this.recoverLoading.set(true); this.recoverError.set('');
    const username = this.user()?.username || '';
    this.authService.validateRecoveryOtp(username, this.recoverOtp).subscribe({
      next: res => {
        if (res.valid) { this.recoverStep.set(3); this.recoverLoading.set(false); }
        else { this.recoverError.set('Invalid or expired OTP.'); this.recoverLoading.set(false); }
      },
      error: () => { this.recoverError.set('OTP verification failed.'); this.recoverLoading.set(false); }
    });
  }

  resendOtp(): void {
    this.authService.sendRecoveryOtp(this.user()?.username || '').subscribe({
      next: () => { this.recoverError.set(''); this.startOtpCooldown(); },
      error: () => this.recoverError.set('Failed to resend OTP.')
    });
  }

  resetRecoveredPassword(): void {
    if (this.recoverNewPw.length < 8) { this.recoverError.set('At least 8 characters required.'); return; }
    if (this.recoverNewPw !== this.recoverConfirmPw) { this.recoverError.set('Passwords do not match.'); return; }
    this.recoverLoading.set(true); this.recoverError.set('');
    const username = this.user()?.username || '';

    if (this.recoverMethod() === 'questions') {
      const data = {
        usernameOrEmail: username,
        newPassword: this.recoverNewPw,
        answers: this.recoverQuestions().map((q, i) => ({
          questionId: q.id, question: q.question, answer: this.recoverAnswers[i]
        }))
      };
      this.authService.recoverPassword(data).subscribe({
        next: () => { this.recoverSuccess.set('Password reset successfully!'); this.recoverLoading.set(false); },
        error: err => { this.recoverError.set(err.error?.message || 'Reset failed. Check your answers.'); this.recoverLoading.set(false); }
      });
    } else {
      this.authService.recoverPasswordViaOtp(username, this.recoverOtp, this.recoverNewPw).subscribe({
        next: () => { this.recoverSuccess.set('Password reset successfully!'); this.recoverLoading.set(false); },
        error: err => { this.recoverError.set(err.error?.message || 'Reset failed.'); this.recoverLoading.set(false); }
      });
    }
  }

  startOtpCooldown(): void {
    this.otpCooldown.set(30);
    clearInterval(this.cooldownTimer);
    this.cooldownTimer = setInterval(() => {
      const c = this.otpCooldown();
      if (c <= 1) { this.otpCooldown.set(0); clearInterval(this.cooldownTimer); }
      else { this.otpCooldown.set(c - 1); }
    }, 1000);
  }

  formatDate(d?: string): string {
    if (!d) return '';
    return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  }
}
