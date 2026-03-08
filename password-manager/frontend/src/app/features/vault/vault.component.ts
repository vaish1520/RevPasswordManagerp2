import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { PasswordService } from '../../core/services/password.service';
import { AuthService } from '../../core/services/auth.service';
import { PasswordEntry, PasswordEntryDetail, CreatePasswordEntry, Category } from '../../core/models';

@Component({
  selector: 'app-vault',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="vault page-enter">
      <!-- Header -->
      <div class="vault-header">
        <div>
          <h1>{{isFavoritesPage ? 'Favorites' : 'Password Vault'}}</h1>
          <p>{{filteredEntries().length}} {{filteredEntries().length === 1 ? 'entry' : 'entries'}}</p>
        </div>
        <button class="btn btn-primary" (click)="openAddModal()">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          Add Password
        </button>
      </div>

      <!-- Filters bar -->
      <div class="filters-bar card" *ngIf="!isFavoritesPage">
        <div class="search-box">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
          </svg>
          <input type="text" placeholder="Search by name, website, username..."
                 [(ngModel)]="searchQuery" (ngModelChange)="onSearch()" class="search-input" />
        </div>

        <div class="filter-group">
          <select [(ngModel)]="selectedCategory" (ngModelChange)="onFilter()" class="filter-select">
            <option value="">All Categories</option>
            <option value="SOCIAL_MEDIA">Social Media</option>
            <option value="BANKING">Banking</option>
            <option value="EMAIL">Email</option>
            <option value="SHOPPING">Shopping</option>
            <option value="WORK">Work</option>
            <option value="OTHER">Other</option>
          </select>

          <select [(ngModel)]="sortBy" (ngModelChange)="onFilter()" class="filter-select">
            <option value="date">Date Added</option>
            <option value="name">Name</option>
            <option value="modified">Last Modified</option>
          </select>

          <button class="btn btn-ghost btn-icon" (click)="viewMode.set(viewMode() === 'grid' ? 'list' : 'grid')"
                  [title]="viewMode() === 'grid' ? 'Switch to list' : 'Switch to grid'">
            <svg *ngIf="viewMode() === 'grid'" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/>
              <line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>
            </svg>
            <svg *ngIf="viewMode() === 'list'" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
              <rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
            </svg>
          </button>
        </div>
      </div>

      <!-- Loading -->
      <div class="loading-state" *ngIf="loading()">
        <div class="spinner spinner-dark" style="width: 28px; height: 28px; border-width: 3px;"></div>
        <p>Loading vault...</p>
      </div>

      <!-- Empty state -->
      <div class="empty-state" *ngIf="!loading() && filteredEntries().length === 0">
        <div class="icon">{{isFavoritesPage ? '⭐' : '🔒'}}</div>
        <h3>{{isFavoritesPage ? 'No favorites yet' : (searchQuery ? 'No results found' : 'Your vault is empty')}}</h3>
        <p>{{isFavoritesPage ? 'Star passwords to add them here.' : (searchQuery ? 'Try different search terms.' : 'Add your first password to get started.')}}</p>
        <button class="btn btn-primary" *ngIf="!searchQuery" (click)="openAddModal()" style="margin-top: 16px">
          + Add Password
        </button>
      </div>

      <!-- Grid view -->
      <div class="entries-grid" *ngIf="!loading() && filteredEntries().length > 0 && viewMode() === 'grid'">
        <div class="entry-card" *ngFor="let entry of filteredEntries()"
             (click)="viewEntry(entry)">
          <div class="card-top">
            <div class="entry-avatar">{{getCategoryIcon(entry.category)}}</div>
            <div class="card-actions" (click)="$event.stopPropagation()">
              <button class="btn btn-ghost btn-icon btn-sm" (click)="toggleFavorite(entry)"
                      [title]="entry.isFavorite ? 'Remove from favorites' : 'Add to favorites'">
                {{entry.isFavorite ? '⭐' : '☆'}}
              </button>
              <button class="btn btn-ghost btn-icon btn-sm" (click)="openEditModal(entry)">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                </svg>
              </button>
              <button class="btn btn-ghost btn-icon btn-sm" style="color: var(--danger)" (click)="confirmDelete(entry)">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
                </svg>
              </button>
            </div>
          </div>
          <div class="entry-body">
            <h4 class="entry-name">{{entry.accountName}}</h4>
            <p class="entry-username">{{entry.usernameOrEmail || '—'}}</p>
            <p class="entry-url" *ngIf="entry.websiteUrl">{{entry.websiteUrl}}</p>
          </div>
          <div class="card-footer">
            <span class="cat-badge">{{formatCategory(entry.category)}}</span>
            <span class="badge" [class]="getStrengthBadge(entry.passwordStrength)">
              {{formatStrength(entry.passwordStrength)}}
            </span>
          </div>
        </div>
      </div>

      <!-- List view -->
      <div class="entries-list card" *ngIf="!loading() && filteredEntries().length > 0 && viewMode() === 'list'">
        <div class="list-item" *ngFor="let entry of filteredEntries()" (click)="viewEntry(entry)">
          <div class="entry-avatar small">{{getCategoryIcon(entry.category)}}</div>
          <div class="entry-info">
            <div class="entry-name">{{entry.accountName}}</div>
            <div class="entry-sub">{{entry.usernameOrEmail || entry.websiteUrl || '—'}}</div>
          </div>
          <span class="cat-badge">{{formatCategory(entry.category)}}</span>
          <span class="badge" [class]="getStrengthBadge(entry.passwordStrength)">{{formatStrength(entry.passwordStrength)}}</span>
          <div class="list-actions" (click)="$event.stopPropagation()">
            <button class="btn btn-ghost btn-icon btn-sm" (click)="toggleFavorite(entry)">{{entry.isFavorite ? '⭐' : '☆'}}</button>
            <button class="btn btn-ghost btn-icon btn-sm" (click)="openEditModal(entry)">✏️</button>
            <button class="btn btn-ghost btn-icon btn-sm" (click)="confirmDelete(entry)">🗑️</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Add/Edit Modal -->
    <div class="modal-overlay" *ngIf="showEntryModal()" (click)="closeModal($event)">
      <div class="modal">
        <div class="modal-header">
          <h3>{{editingEntry() ? 'Edit Password' : 'Add New Password'}}</h3>
          <button class="btn btn-ghost btn-icon" (click)="showEntryModal.set(false)">✕</button>
        </div>
        <div class="modal-body">
          <div class="alert alert-error" *ngIf="modalError()">{{modalError()}}</div>

          <div class="form-group">
            <label class="form-label">Account Name *</label>
            <input class="form-control" type="text" [(ngModel)]="entryForm.accountName"
                   placeholder="e.g. Facebook, Netflix..." />
          </div>
          <div class="form-group">
            <label class="form-label">Website URL</label>
            <input class="form-control" type="url" [(ngModel)]="entryForm.websiteUrl"
                   placeholder="https://example.com" />
          </div>
          <div class="form-group">
            <label class="form-label">Username / Email</label>
            <input class="form-control" type="text" [(ngModel)]="entryForm.usernameOrEmail"
                   placeholder="your@email.com" />
          </div>
          <div class="form-group">
            <label class="form-label">Password *</label>
            <div class="password-field">
              <input class="form-control" [type]="showModalPw() ? 'text' : 'password'"
                     [(ngModel)]="entryForm.password" (ngModelChange)="checkModalStrength($event)"
                     placeholder="Enter password" style="padding-right: 88px" />
              <div class="pw-actions">
                <button type="button" class="btn btn-ghost btn-icon btn-sm" (click)="showModalPw.set(!showModalPw())">
                  {{showModalPw() ? '🙈' : '👁'}}
                </button>
                <button type="button" class="btn btn-ghost btn-icon btn-sm" (click)="generateForModal()"
                        title="Generate password">⚡</button>
              </div>
            </div>
            <div class="strength-bar" *ngIf="entryForm.password" [class]="modalStrength().toLowerCase()">
              <div class="fill"></div>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Category</label>
              <select class="form-control" [(ngModel)]="entryForm.category">
                <option value="SOCIAL_MEDIA">Social Media</option>
                <option value="BANKING">Banking</option>
                <option value="EMAIL">Email</option>
                <option value="SHOPPING">Shopping</option>
                <option value="WORK">Work</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Favorite</label>
              <label class="toggle" style="margin-top: 11px">
                <input type="checkbox" [(ngModel)]="entryForm.isFavorite">
                <span class="slider"></span>
              </label>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Notes</label>
            <textarea class="form-control" [(ngModel)]="entryForm.notes" rows="3"
                      placeholder="Additional notes..."></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-outline" (click)="showEntryModal.set(false)">Cancel</button>
          <button class="btn btn-primary" (click)="saveEntry()" [disabled]="savingEntry()">
            <span class="spinner" *ngIf="savingEntry()"></span>
            {{savingEntry() ? 'Saving...' : (editingEntry() ? 'Update' : 'Add Password')}}
          </button>
        </div>
      </div>
    </div>

    <!-- View Password Modal (requires master password) -->
    <div class="modal-overlay" *ngIf="showViewModal()" (click)="closeModal($event)">
      <div class="modal">
        <div class="modal-header">
          <h3>{{selectedEntry()?.accountName}}</h3>
          <button class="btn btn-ghost btn-icon" (click)="showViewModal.set(false)">✕</button>
        </div>
        <div class="modal-body">
          <div *ngIf="!masterPasswordVerified()">
            <p class="text-muted mb-4">Enter your master password to view the password.</p>
            <div class="alert alert-error" *ngIf="viewError()">{{viewError()}}</div>
            <div class="form-group">
              <label class="form-label">Master Password</label>
              <input class="form-control" type="password" [(ngModel)]="masterPasswordInput"
                     placeholder="Enter master password" (keyup.enter)="verifyAndView()" />
            </div>
            <button class="btn btn-primary btn-full" (click)="verifyAndView()" [disabled]="verifying()">
              <span class="spinner" *ngIf="verifying()"></span>
              {{verifying() ? 'Verifying...' : 'Reveal Password'}}
            </button>
          </div>

          <div *ngIf="masterPasswordVerified() && entryDetail()">
            <div class="detail-grid">
              <div class="detail-row" *ngIf="entryDetail()!.usernameOrEmail">
                <span class="detail-label">Username/Email</span>
                <div class="detail-value-row">
                  <span class="detail-value">{{entryDetail()!.usernameOrEmail}}</span>
                  <button class="btn btn-ghost btn-sm" (click)="copy(entryDetail()!.usernameOrEmail)">📋 Copy</button>
                </div>
              </div>
              <div class="detail-row">
                <span class="detail-label">Password</span>
                <div class="detail-value-row">
                  <span class="detail-value mono">{{showDetailPw() ? entryDetail()!.password : '••••••••••••'}}</span>
                  <button class="btn btn-ghost btn-sm" (click)="showDetailPw.set(!showDetailPw())">{{showDetailPw() ? '🙈 Hide' : '👁 Show'}}</button>
                  <button class="btn btn-ghost btn-sm" (click)="copy(entryDetail()!.password)">📋 Copy</button>
                </div>
              </div>
              <div class="detail-row" *ngIf="entryDetail()!.websiteUrl">
                <span class="detail-label">Website</span>
                <span class="detail-value">{{entryDetail()!.websiteUrl}}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Category</span>
                <span class="detail-value">{{formatCategory(entryDetail()!.category)}}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Strength</span>
                <span class="badge" [class]="getStrengthBadge(entryDetail()!.passwordStrength)">
                  {{formatStrength(entryDetail()!.passwordStrength)}}
                </span>
              </div>
              <div class="detail-row" *ngIf="entryDetail()!.notes">
                <span class="detail-label">Notes</span>
                <span class="detail-value">{{entryDetail()!.notes}}</span>
              </div>
            </div>

            <div class="copy-alert" *ngIf="copied()">✅ Copied to clipboard!</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Delete Confirm Modal -->
    <div class="modal-overlay" *ngIf="showDeleteModal()" (click)="closeModal($event)">
      <div class="modal" style="max-width: 400px">
        <div class="modal-header">
          <h3>Delete Password</h3>
          <button class="btn btn-ghost btn-icon" (click)="showDeleteModal.set(false)">✕</button>
        </div>
        <div class="modal-body">
          <p>Are you sure you want to delete <strong>{{deletingEntry()?.accountName}}</strong>? This action cannot be undone.</p>
        </div>
        <div class="modal-footer">
          <button class="btn btn-outline" (click)="showDeleteModal.set(false)">Cancel</button>
          <button class="btn btn-primary" style="background: var(--danger)" (click)="deleteEntry()" [disabled]="deleting()">
            <span class="spinner" *ngIf="deleting()"></span>
            {{deleting() ? 'Deleting...' : 'Delete'}}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .vault { max-width: 1100px; }
    .vault-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 24px;
      h1 { font-size: 1.8rem; margin-bottom: 4px; }
      p { color: var(--text-muted); font-size: 0.9rem; }
    }

    .filters-bar {
      display: flex; align-items: center; gap: 12px; padding: 12px 16px; margin-bottom: 24px; flex-wrap: wrap;
    }

    .search-box {
      flex: 1; display: flex; align-items: center; gap: 10px; min-width: 200px;
      svg { color: var(--text-muted); flex-shrink: 0; }
    }

    .search-input {
      border: none; outline: none; width: 100%; font-family: var(--font-body);
      font-size: 0.9rem; color: var(--text-primary); background: transparent;
      &::placeholder { color: var(--text-muted); }
    }

    .filter-group { display: flex; align-items: center; gap: 8px; }

    .filter-select {
      padding: 8px 12px; border: 1.5px solid var(--border); border-radius: var(--radius-md);
      font-family: var(--font-body); font-size: 0.85rem; color: var(--text-primary);
      background: white; cursor: pointer; outline: none;
      &:focus { border-color: var(--primary); }
    }

    .entries-grid {
      display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 16px;
    }

    .entry-card {
      background: white; border-radius: var(--radius-lg); border: 1px solid var(--border-light);
      padding: 20px; cursor: pointer; transition: all var(--transition);
      &:hover { border-color: var(--primary-200); box-shadow: var(--shadow-md); transform: translateY(-2px); }
    }

    .card-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }

    .entry-avatar {
      width: 44px; height: 44px; background: var(--primary-100); border-radius: var(--radius-md);
      display: flex; align-items: center; justify-content: center; font-size: 1.3rem;

      &.small { width: 36px; height: 36px; font-size: 1rem; flex-shrink: 0; }
    }

    .card-actions { display: flex; gap: 2px; opacity: 0; transition: opacity var(--transition); }
    .entry-card:hover .card-actions { opacity: 1; }

    .entry-body { margin-bottom: 16px; }
    .entry-name { font-weight: 600; font-size: 0.95rem; margin-bottom: 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .entry-username { font-size: 0.82rem; color: var(--text-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .entry-url { font-size: 0.78rem; color: var(--primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

    .card-footer { display: flex; align-items: center; gap: 8px; }

    .entries-list { overflow: hidden; }
    .list-item {
      display: flex; align-items: center; gap: 16px; padding: 14px 24px;
      border-bottom: 1px solid var(--border-light); cursor: pointer; transition: background var(--transition);
      &:hover { background: var(--primary-100); }
      &:last-child { border-bottom: none; }
    }

    .entry-info { flex: 1; min-width: 0; }
    .entry-sub { font-size: 0.82rem; color: var(--text-muted); }
    .list-actions { display: flex; gap: 4px; opacity: 0; transition: opacity var(--transition); }
    .list-item:hover .list-actions { opacity: 1; }

    .password-field { position: relative; }
    .pw-actions { position: absolute; right: 8px; top: 50%; transform: translateY(-50%); display: flex; gap: 2px; }

    .form-row { display: grid; grid-template-columns: 1fr auto; gap: 16px; align-items: start; }

    .detail-grid { display: flex; flex-direction: column; gap: 16px; }
    .detail-row { display: flex; flex-direction: column; gap: 6px; padding: 12px; background: var(--primary-100); border-radius: var(--radius-md); }
    .detail-label { font-size: 0.78rem; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; }
    .detail-value { font-size: 0.95rem; color: var(--text-primary); word-break: break-all; }
    .detail-value-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .mono { font-family: 'Courier New', monospace; letter-spacing: 0.1em; }

    .copy-alert { margin-top: 16px; padding: 10px; background: #f0fdf4; border-radius: var(--radius-md); color: #166534; text-align: center; font-size: 0.9rem; }

    .loading-state { display: flex; flex-direction: column; align-items: center; gap: 16px; padding: 80px 20px; color: var(--text-muted); }

    .mb-4 { margin-bottom: 16px; }

    textarea.form-control { resize: vertical; min-height: 80px; }

    @media (max-width: 768px) {
      .entries-grid { grid-template-columns: 1fr; }
      .vault-header { flex-direction: column; gap: 12px; }
    }
  `]
})
export class VaultComponent implements OnInit {
  private route = inject(ActivatedRoute);

  entries = signal<PasswordEntry[]>([]);
  filteredEntries = signal<PasswordEntry[]>([]);
  loading = signal(true);
  viewMode = signal<'grid' | 'list'>('grid');
  searchQuery = '';
  selectedCategory = '';
  sortBy = 'date';
  isFavoritesPage = false;

  showEntryModal = signal(false);
  editingEntry = signal<PasswordEntry | null>(null);
  entryForm: Partial<CreatePasswordEntry> & { isFavorite?: boolean, notes?: string } = this.emptyForm();
  modalError = signal('');
  savingEntry = signal(false);
  modalStrength = signal('');
  showModalPw = signal(false);

  showViewModal = signal(false);
  selectedEntry = signal<PasswordEntry | null>(null);
  entryDetail = signal<PasswordEntryDetail | null>(null);
  masterPasswordInput = '';
  masterPasswordVerified = signal(false);
  verifying = signal(false);
  viewError = signal('');
  showDetailPw = signal(false);
  copied = signal(false);

  showDeleteModal = signal(false);
  deletingEntry = signal<PasswordEntry | null>(null);
  deleting = signal(false);

  constructor(private passwordService: PasswordService, private authService: AuthService) {}

  ngOnInit(): void {
    this.isFavoritesPage = this.route.snapshot.routeConfig?.path === 'favorites';
    this.loadEntries();
  }

  loadEntries(): void {
    this.loading.set(true);
    const obs = this.isFavoritesPage
      ? this.passwordService.getFavorites()
      : this.passwordService.getAll(this.searchQuery, this.selectedCategory, this.sortBy);

    obs.subscribe({
      next: data => { this.entries.set(data); this.filteredEntries.set(data); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  onSearch(): void { this.loadEntries(); }
  onFilter(): void { this.loadEntries(); }

  emptyForm(): any { return { accountName: '', websiteUrl: '', usernameOrEmail: '', password: '', category: 'OTHER' as Category, notes: '', isFavorite: false }; }

  openAddModal(): void {
    this.editingEntry.set(null);
    this.entryForm = this.emptyForm();
    this.modalError.set('');
    this.modalStrength.set('');
    this.showEntryModal.set(true);
  }

  openEditModal(entry: PasswordEntry): void {
    this.editingEntry.set(entry);
    this.entryForm = {
      accountName: entry.accountName,
      websiteUrl: entry.websiteUrl,
      usernameOrEmail: entry.usernameOrEmail,
      password: '',
      category: entry.category,
      notes: entry.notes,
      isFavorite: entry.isFavorite
    };
    this.modalError.set('');
    this.showEntryModal.set(true);
  }

  checkModalStrength(pw: string): void {
    let score = 0;
    if (pw.length >= 8) score++;
    if (pw.length >= 12) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/[a-z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    if (score <= 2) this.modalStrength.set('WEAK');
    else if (score <= 3) this.modalStrength.set('MEDIUM');
    else if (score <= 5) this.modalStrength.set('STRONG');
    else this.modalStrength.set('VERY_STRONG');
  }

  generateForModal(): void {
    this.passwordService.generatePassword({
      length: 16, includeUppercase: true, includeLowercase: true,
      includeNumbers: true, includeSpecial: true, excludeSimilar: false
    }).subscribe(r => {
      this.entryForm.password = r.password;
      this.checkModalStrength(r.password);
    });
  }

  saveEntry(): void {
    if (!this.entryForm.accountName?.trim()) { this.modalError.set('Account name is required.'); return; }
    if (!this.editingEntry() && !this.entryForm.password?.trim()) { this.modalError.set('Password is required.'); return; }

    this.savingEntry.set(true);
    this.modalError.set('');

    const entry = this.editingEntry();
    const obs = entry
      ? this.passwordService.update(entry.id, this.entryForm as any)
      : this.passwordService.create(this.entryForm as CreatePasswordEntry);

    obs.subscribe({
      next: () => { this.showEntryModal.set(false); this.loadEntries(); this.savingEntry.set(false); },
      error: err => { this.modalError.set(err.error?.message || 'Failed to save.'); this.savingEntry.set(false); }
    });
  }

  viewEntry(entry: PasswordEntry): void {
    this.selectedEntry.set(entry);
    this.masterPasswordVerified.set(false);
    this.entryDetail.set(null);
    this.masterPasswordInput = '';
    this.viewError.set('');
    this.showDetailPw.set(false);
    this.showViewModal.set(true);
  }

  verifyAndView(): void {
    this.verifying.set(true);
    this.viewError.set('');

    this.authService.verifyMasterPassword(this.masterPasswordInput).subscribe({
      next: res => {
        if (res.valid) {
          const e = this.selectedEntry();
          if (!e) return;
          this.passwordService.getDetail(e.id).subscribe({
            next: detail => { this.entryDetail.set(detail); this.masterPasswordVerified.set(true); this.verifying.set(false); },
            error: () => { this.viewError.set('Failed to load details.'); this.verifying.set(false); }
          });
        } else {
          this.viewError.set('Incorrect master password.');
          this.verifying.set(false);
        }
      },
      error: () => { this.viewError.set('Verification failed.'); this.verifying.set(false); }
    });
  }

  toggleFavorite(entry: PasswordEntry): void {
    this.passwordService.toggleFavorite(entry.id, !entry.isFavorite).subscribe({
      next: () => this.loadEntries()
    });
  }

  confirmDelete(entry: PasswordEntry): void {
    this.deletingEntry.set(entry);
    this.showDeleteModal.set(true);
  }

  deleteEntry(): void {
    const entry = this.deletingEntry();
    if (!entry) return;
    this.deleting.set(true);
    this.passwordService.delete(entry.id).subscribe({
      next: () => { this.showDeleteModal.set(false); this.deleting.set(false); this.loadEntries(); },
      error: () => this.deleting.set(false)
    });
  }

  copy(text: string): void {
    navigator.clipboard.writeText(text).then(() => {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    });
  }

  closeModal(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal-overlay')) {
      this.showEntryModal.set(false);
      this.showViewModal.set(false);
      this.showDeleteModal.set(false);
    }
  }

  getCategoryIcon(cat: string): string {
    const map: any = { SOCIAL_MEDIA: '📱', BANKING: '🏦', EMAIL: '📧', SHOPPING: '🛒', WORK: '💼', OTHER: '🔐' };
    return map[cat] || '🔐';
  }

  formatCategory(cat: string): string {
    const map: any = { SOCIAL_MEDIA: 'Social', BANKING: 'Banking', EMAIL: 'Email', SHOPPING: 'Shopping', WORK: 'Work', OTHER: 'Other' };
    return map[cat] || cat;
  }

  formatStrength(s: string): string {
    if (!s) return '';
    return s.replace('_', ' ').replace(/\w\S*/g, t => t.charAt(0).toUpperCase() + t.slice(1).toLowerCase());
  }

  getStrengthBadge(s: string): string {
    const map: any = { WEAK: 'badge badge-weak', MEDIUM: 'badge badge-medium', STRONG: 'badge badge-strong', VERY_STRONG: 'badge badge-very-strong' };
    return map[s] || 'badge';
  }
}
