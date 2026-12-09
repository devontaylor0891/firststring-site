import { Component, Injector, OnInit, afterNextRender, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminApiService, UserRow } from '../services/admin-api.service';
import { joinName, nameProblem, normalizeName } from './user-names';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-users.component.html',
  styleUrl: './admin-users.component.scss',
})
export class AdminUsersComponent implements OnInit {
  private api = inject(AdminApiService);
  private injector = inject(Injector);

  users = signal<UserRow[]>([]);
  total = signal(0);
  loading = signal(true);
  error = signal<string | null>(null);
  hasSplitNames = computed(() => this.users().some(u => u.nameFromFull));

  readonly splitHint = 'Split from full name: no matching first and last name saved on this account';

  /** The user whose name is being edited, if any. One row at a time. */
  editingId = signal<string | null>(null);
  editFirst = '';
  editLast = '';
  saving = signal(false);
  editError = signal<string | null>(null);

  search = '';
  page = 1;
  readonly limit = 25;

  ngOnInit(): void { this.load(); }

  load(): void {
    this.cancelEdit();
    this.loading.set(true);
    const params: Record<string, string> = { page: String(this.page), limit: String(this.limit) };
    if (this.search) params['search'] = this.search;

    this.api.getUsers(params).subscribe({
      next: (res) => { this.users.set(res.users); this.total.set(res.total); this.loading.set(false); },
      error: () => { this.error.set('Failed to load users'); this.loading.set(false); },
    });
  }

  onSearch(): void { this.page = 1; this.load(); }
  prevPage(): void { if (this.page > 1) { this.page--; this.load(); } }
  nextPage(): void { if (this.page * this.limit < this.total()) { this.page++; this.load(); } }
  get totalPages(): number { return Math.ceil(this.total() / this.limit); }

  formatTeams(user: UserRow): string {
    if (!user.teams.length) return '—';
    return user.teams
      .map(t => `${t.teamName} · ${t.roles.join(', ')}`)
      .join('\n');
  }

  // ── Edit name ──────────────────────────────────────────────────────────────

  /** Opens the row's name for editing, starting from what the table shows. */
  startEdit(user: UserRow): void {
    this.editingId.set(user.id);
    this.editFirst = user.firstName;
    this.editLast = user.lastName;
    this.editError.set(null);
    afterNextRender(() => document.getElementById(`edit-first-${user.id}`)?.focus(), { injector: this.injector });
  }

  cancelEdit(): void {
    if (this.saving()) return;
    this.editingId.set(null);
    this.editError.set(null);
  }

  /**
   * The full name the edit would save, when it differs from the current one,
   * so the page can say so before Save. Null when only the split changes.
   */
  fullNameChange(user: UserRow): string | null {
    const next = joinName(this.editFirst, this.editLast);
    return next && next !== normalizeName(user.name) ? next : null;
  }

  async saveEdit(user: UserRow): Promise<void> {
    if (this.saving()) return;
    const problem = nameProblem(this.editFirst, this.editLast);
    if (problem) { this.editError.set(problem); return; }

    this.saving.set(true);
    this.editError.set(null);
    try {
      const saved = await this.api.updateUserName(user.id, this.editFirst, this.editLast);
      this.users.update(list => list.map(u => u.id !== user.id ? u : {
        ...u,
        firstName: saved.firstName,
        lastName: saved.lastName,
        name: saved.fullName,
        nameFromFull: false,
      }));
      this.saving.set(false);
      this.cancelEdit();
    } catch {
      this.saving.set(false);
      this.editError.set('Could not save the name. Check your connection and try again.');
    }
  }
}
