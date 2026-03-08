import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PasswordService } from '../../core/services/password.service';
import { GenerateRequest, GeneratedPassword } from '../../core/models';

@Component({
  selector: 'app-generator',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="generator page-enter">
      <div class="gen-header">
        <h1>Password Generator</h1>
        <p>Create strong, unique passwords with customizable settings.</p>
      </div>

      <div class="gen-layout">
        <!-- Settings panel -->
        <div class="card settings-panel">
          <div class="card-header">
            <h3>⚙️ Settings</h3>
          </div>
          <div class="card-body">

            <div class="form-group">
              <label class="form-label">
                Length: <strong>{{options.length}} characters</strong>
              </label>
              <input type="range" min="8" max="64" [(ngModel)]="options.length"
                     (ngModelChange)="generate()" class="range-slider" />
              <div class="range-labels">
                <span>8</span><span>64</span>
              </div>
            </div>

            <div class="option-list">
              <label class="option-item" *ngFor="let opt of optionItems">
                <div class="option-info">
                  <span class="option-icon">{{opt.icon}}</span>
                  <div>
                    <div class="option-label">{{opt.label}}</div>
                    <div class="option-example">{{opt.example}}</div>
                  </div>
                </div>
                <label class="toggle">
                  <input type="checkbox" [(ngModel)]="options[opt.key]"
                         (ngModelChange)="generate()" />
                  <span class="slider"></span>
                </label>
              </label>
            </div>

            <div class="form-group" style="margin-top: 16px">
              <div style="display: flex; align-items: center; justify-content: space-between">
                <div>
                  <div class="form-label">Exclude Similar Characters</div>
                  <div class="text-sm text-muted">Avoid 0, O, l, 1, I</div>
                </div>
                <label class="toggle">
                  <input type="checkbox" [(ngModel)]="options.excludeSimilar"
                         (ngModelChange)="generate()" />
                  <span class="slider"></span>
                </label>
              </div>
            </div>

          </div>
        </div>

        <!-- Generated password -->
        <div class="gen-right">
          <!-- Single password -->
          <div class="card generated-card" *ngIf="generated()">
            <div class="card-header">
              <h3>Generated Password</h3>
              <div style="display: flex; gap: 8px">
                <button class="btn btn-outline btn-sm" (click)="generate()">🔄 Regenerate</button>
                <button class="btn btn-primary btn-sm" (click)="copyPassword()">
                  {{copied() ? '✅ Copied!' : '📋 Copy'}}
                </button>
              </div>
            </div>
            <div class="card-body">
              <div class="password-display">
                <span class="pw-text">{{generated()!.password}}</span>
              </div>
              <div class="strength-section">
                <div class="strength-row">
                  <span>Strength:</span>
                  <span class="badge" [class]="getStrengthBadge(generated()!.strength)">
                    {{formatStrength(generated()!.strength)}}
                  </span>
                </div>
                <div class="strength-bar" [class]="generated()!.strength.toLowerCase()">
                  <div class="fill"></div>
                </div>
              </div>

              <div style="display: flex; gap: 12px; margin-top: 16px">
                <button class="btn btn-secondary btn-full" (click)="saveToVault()">
                  💾 Save to Vault
                </button>
              </div>
            </div>
          </div>

          <!-- Multiple passwords -->
          <div class="card" style="margin-top: 20px">
            <div class="card-header">
              <h3>Generate Multiple</h3>
              <div style="display: flex; gap: 8px; align-items: center">
                <select [(ngModel)]="multiCount" class="filter-select" style="padding: 6px 10px; border: 1.5px solid var(--border); border-radius: 8px; font-size: 0.85rem">
                  <option [value]="3">3 passwords</option>
                  <option [value]="5">5 passwords</option>
                  <option [value]="10">10 passwords</option>
                </select>
                <button class="btn btn-outline btn-sm" (click)="generateMultiple()" [disabled]="loadingMulti()">
                  <span class="spinner spinner-dark" *ngIf="loadingMulti()" style="width: 14px; height: 14px; border-width: 2px"></span>
                  Generate
                </button>
              </div>
            </div>
            <div class="multi-list" *ngIf="multiPasswords().length > 0">
              <div class="multi-item" *ngFor="let pw of multiPasswords(); let i = index">
                <div class="multi-content">
                  <span class="multi-pw">{{pw.password}}</span>
                  <span class="badge" [class]="getStrengthBadge(pw.strength)">{{formatStrength(pw.strength)}}</span>
                </div>
                <div style="display: flex; gap: 4px">
                  <button class="btn btn-ghost btn-sm btn-icon" (click)="copyText(pw.password)" title="Copy">📋</button>
                  <button class="btn btn-ghost btn-sm btn-icon" (click)="useThisPassword(pw)" title="Use this">✓</button>
                </div>
              </div>
            </div>
            <div class="empty-state" *ngIf="multiPasswords().length === 0" style="padding: 32px">
              <p class="text-muted text-sm">Click "Generate" to create multiple options</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Save to vault modal -->
      <div class="modal-overlay" *ngIf="showSaveModal()" (click)="closeModal($event)">
        <div class="modal">
          <div class="modal-header">
            <h3>Save to Vault</h3>
            <button class="btn btn-ghost btn-icon" (click)="showSaveModal.set(false)">✕</button>
          </div>
          <div class="modal-body">
            <div class="alert alert-error" *ngIf="saveError()">{{saveError()}}</div>
            <div class="password-display" style="margin-bottom: 16px">
              <span class="pw-text" style="font-size: 0.9rem">{{generated()?.password}}</span>
            </div>
            <div class="form-group">
              <label class="form-label">Account Name *</label>
              <input class="form-control" type="text" [(ngModel)]="saveForm.accountName"
                     placeholder="e.g. Google, Netflix..." />
            </div>
            <div class="form-group">
              <label class="form-label">Username / Email</label>
              <input class="form-control" type="text" [(ngModel)]="saveForm.usernameOrEmail"
                     placeholder="your@email.com" />
            </div>
            <div class="form-group">
              <label class="form-label">Category</label>
              <select class="form-control" [(ngModel)]="saveForm.category">
                <option value="SOCIAL_MEDIA">Social Media</option>
                <option value="BANKING">Banking</option>
                <option value="EMAIL">Email</option>
                <option value="SHOPPING">Shopping</option>
                <option value="WORK">Work</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline" (click)="showSaveModal.set(false)">Cancel</button>
            <button class="btn btn-primary" (click)="confirmSave()" [disabled]="saving()">
              <span class="spinner" *ngIf="saving()"></span>
              {{saving() ? 'Saving...' : 'Save to Vault'}}
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .generator { max-width: 900px; }
    .gen-header { margin-bottom: 28px; h1 { font-size: 1.8rem; margin-bottom: 4px; } p { color: var(--text-muted); } }

    .gen-layout { display: grid; grid-template-columns: 320px 1fr; gap: 24px; }

    .range-slider {
      width: 100%; -webkit-appearance: none; height: 6px; border-radius: 99px;
      background: var(--primary-200); outline: none; margin-top: 8px;
      &::-webkit-slider-thumb {
        -webkit-appearance: none; width: 20px; height: 20px; border-radius: 50%;
        background: var(--primary); cursor: pointer; box-shadow: 0 2px 6px rgba(0,0,0,0.2);
      }
    }

    .range-labels { display: flex; justify-content: space-between; font-size: 0.75rem; color: var(--text-muted); margin-top: 4px; }

    .option-list { display: flex; flex-direction: column; gap: 4px; }

    .option-item {
      display: flex; align-items: center; justify-content: space-between;
      padding: 12px; border-radius: var(--radius-md); cursor: pointer;
      transition: background var(--transition);
      &:hover { background: var(--primary-100); }
    }

    .option-info { display: flex; align-items: center; gap: 12px; }
    .option-icon { font-size: 1.2rem; }
    .option-label { font-size: 0.9rem; font-weight: 500; }
    .option-example { font-size: 0.75rem; color: var(--text-muted); font-family: monospace; }

    .generated-card {}

    .password-display {
      background: var(--bg-sidebar); border-radius: var(--radius-md);
      padding: 20px 16px; margin-bottom: 16px; word-break: break-all;
    }

    .pw-text {
      font-family: 'Courier New', monospace; font-size: 1.1rem; color: var(--primary-300);
      letter-spacing: 0.05em; line-height: 1.6;
    }

    .strength-section {}
    .strength-row { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; font-size: 0.9rem; color: var(--text-secondary); }

    .multi-list { padding: 0; }
    .multi-item {
      display: flex; align-items: center; gap: 12px; padding: 12px 24px;
      border-bottom: 1px solid var(--border-light); transition: background var(--transition);
      &:hover { background: var(--primary-100); }
      &:last-child { border-bottom: none; }
    }

    .multi-content { flex: 1; display: flex; align-items: center; gap: 12px; min-width: 0; }
    .multi-pw { font-family: monospace; font-size: 0.85rem; color: var(--text-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1; }

    @media (max-width: 768px) { .gen-layout { grid-template-columns: 1fr; } }
  `]
})
export class GeneratorComponent {
  options: GenerateRequest = {
    length: 16,
    includeUppercase: true,
    includeLowercase: true,
    includeNumbers: true,
    includeSpecial: true,
    excludeSimilar: false
  };

  optionItems = [
    { key: 'includeUppercase' as keyof GenerateRequest, label: 'Uppercase Letters', example: 'A B C D E...', icon: '🔠' },
    { key: 'includeLowercase' as keyof GenerateRequest, label: 'Lowercase Letters', example: 'a b c d e...', icon: '🔡' },
    { key: 'includeNumbers' as keyof GenerateRequest, label: 'Numbers', example: '0 1 2 3 4...', icon: '🔢' },
    { key: 'includeSpecial' as keyof GenerateRequest, label: 'Special Characters', example: '! @ # $ %...', icon: '✨' }
  ];

  generated = signal<GeneratedPassword | null>(null);
  multiPasswords = signal<GeneratedPassword[]>([]);
  loadingMulti = signal(false);
  copied = signal(false);
  multiCount = 5;

  showSaveModal = signal(false);
  saveError = signal('');
  saving = signal(false);
  saveForm = { accountName: '', usernameOrEmail: '', category: 'OTHER' };

  constructor(private passwordService: PasswordService) {
    this.generate();
  }

  generate(): void {
    this.passwordService.generatePassword(this.options).subscribe(r => this.generated.set(r));
  }

  generateMultiple(): void {
    this.loadingMulti.set(true);
    this.passwordService.generateMultiple(this.options, this.multiCount).subscribe({
      next: r => { this.multiPasswords.set(r); this.loadingMulti.set(false); },
      error: () => this.loadingMulti.set(false)
    });
  }

  copyPassword(): void {
    const pw = this.generated()?.password;
    if (pw) {
      navigator.clipboard.writeText(pw).then(() => {
        this.copied.set(true);
        setTimeout(() => this.copied.set(false), 2000);
      });
    }
  }

  copyText(text: string): void {
    navigator.clipboard.writeText(text);
  }

  useThisPassword(pw: GeneratedPassword): void {
    this.generated.set(pw);
  }

  saveToVault(): void {
    this.saveForm = { accountName: '', usernameOrEmail: '', category: 'OTHER' };
    this.saveError.set('');
    this.showSaveModal.set(true);
  }

  confirmSave(): void {
    if (!this.saveForm.accountName.trim()) { this.saveError.set('Account name is required.'); return; }
    this.saving.set(true);
    this.passwordService.create({
      accountName: this.saveForm.accountName,
      usernameOrEmail: this.saveForm.usernameOrEmail,
      password: this.generated()!.password,
      category: this.saveForm.category as any,
      isFavorite: false
    }).subscribe({
      next: () => { this.showSaveModal.set(false); this.saving.set(false); alert('Password saved to vault!'); },
      error: err => { this.saveError.set(err.error?.message || 'Failed to save.'); this.saving.set(false); }
    });
  }

  closeModal(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal-overlay')) {
      this.showSaveModal.set(false);
    }
  }

  getStrengthBadge(s: string): string {
    const map: any = { WEAK: 'badge badge-weak', MEDIUM: 'badge badge-medium', STRONG: 'badge badge-strong', VERY_STRONG: 'badge badge-very-strong' };
    return map[s] || 'badge';
  }

  formatStrength(s: string): string {
    if (!s) return '';
    return s.replace('_', ' ').replace(/\w\S*/g, t => t.charAt(0).toUpperCase() + t.slice(1).toLowerCase());
  }
}
