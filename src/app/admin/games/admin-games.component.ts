import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AdminApiService, GameRow, TeamOption } from '../services/admin-api.service';

@Component({
  selector: 'app-admin-games',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './admin-games.component.html',
  styleUrl: './admin-games.component.scss',
})
export class AdminGamesComponent implements OnInit {
  private api = inject(AdminApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  private games = signal<GameRow[]>([]);
  teams = signal<TeamOption[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);

  search = signal('');
  /** Mirrors the `team` query param, which is what the Teams page links to. */
  teamId = signal('');
  status = signal('');
  order = signal<'asc' | 'desc'>('asc');
  page = signal(1);
  readonly limit = 50;

  teamName = computed(() => {
    const id = this.teamId();
    if (!id) return null;
    return this.teams().find(t => t.id === id)?.name ?? id;
  });

  private filtered = computed(() => {
    const term = this.search().trim().toLowerCase();
    const teamId = this.teamId();
    const status = this.status();
    const dir = this.order() === 'asc' ? 1 : -1;

    return this.games()
      .filter(g =>
        (!teamId || g.teamId === teamId)
        && (!status || g.status === status)
        && (!term || [g.teamName, g.opponent, g.venue].some(f => f.toLowerCase().includes(term))))
      .sort((a, b) => {
        // Undated games go last whichever way the list runs.
        if (!a.date) return b.date ? 1 : 0;
        if (!b.date) return -1;
        return (a.date.getTime() - b.date.getTime()) * dir;
      });
  });

  total = computed(() => this.filtered().length);
  totalPages = computed(() => Math.max(1, Math.ceil(this.total() / this.limit)));
  rangeStart = computed(() => (this.total() ? (this.page() - 1) * this.limit + 1 : 0));
  rangeEnd = computed(() => Math.min(this.page() * this.limit, this.total()));
  rows = computed(() => this.filtered().slice((this.page() - 1) * this.limit, this.page() * this.limit));

  ngOnInit(): void {
    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(params => {
        this.teamId.set(params.get('team') ?? '');
        this.page.set(1);
      });

    this.api.getGames()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => { this.games.set(res.games); this.teams.set(res.teams); this.loading.set(false); },
        error: () => { this.error.set('Failed to load games'); this.loading.set(false); },
      });
  }

  /** Goes through the URL so the filtered view can be linked to and survives a reload. */
  selectTeam(id: string): void {
    this.router.navigate([], { relativeTo: this.route, queryParams: { team: id || null } });
  }

  setSearch(value: string): void { this.search.set(value); this.page.set(1); }
  setStatus(value: string): void { this.status.set(value); this.page.set(1); }
  setOrder(value: 'asc' | 'desc'): void { this.order.set(value); this.page.set(1); }

  prevPage(): void { if (this.page() > 1) this.page.update(p => p - 1); }
  nextPage(): void { if (this.page() < this.totalPages()) this.page.update(p => p + 1); }
}
