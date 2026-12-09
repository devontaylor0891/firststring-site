import { Injectable } from '@angular/core';
import {
  collection,
  collectionGroup,
  doc,
  updateDoc,
  serverTimestamp,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  getCountFromServer,
  getAggregateFromServer,
  sum,
  Timestamp,
  QueryConstraint,
} from 'firebase/firestore';
import { from, Observable } from 'rxjs';
import { db } from '../firebase';
import { joinName, normalizeName } from '../users/user-names';

// ── Types ────────────────────────────────────────────────────────────────────

export interface TeamMembership {
  teamId: string;
  teamName: string;
  roles: string[];
}

export interface UserRow {
  id: string;
  email: string;
  name: string;
  firstName: string;
  lastName: string;
  /** True when firstName/lastName were split from fullName rather than read from the account. */
  nameFromFull: boolean;
  /** Formatted for display, e.g. "(306) 555-1234". */
  phone: string;
  /** As stored: digits only. */
  phoneDigits: string;
  createdAt: string;
  lastLogin: string | null;
  teams: TeamMembership[];
}

export interface GameRow {
  id: string;
  teamId: string;
  teamName: string;
  opponent: string;
  date: Date | null;
  isPast: boolean;
  venue: string;
  homeAway: string;
  status: string;
  ourScore: number | null;
  theirScore: number | null;
  confirmedCount: number | null;
}

export interface TeamOption {
  id: string;
  name: string;
}

export interface TeamRow {
  id: string;
  name: string;
  managerUid: string;
  managerName: string;
  managerEmail: string;
  sport: string;
  memberCount: number;
  createdAt: string;
}

export interface PaymentRow {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  amountCents: number;
  status: string;
  description: string;
  stripePaymentId: string;
  createdAt: string;
}

export interface SignupRow {
  id: string;
  email: string;
  name: string | null;
  source: string;
  createdAt: string;
}

export interface StatsResponse {
  kpis: {
    totalUsers: number;
    totalTeams: number;
    totalMembers: number;
    totalRevenueCents: number;
    totalSignups: number;
    newSignupsThisMonth: number;
  };
  signupTrend: { day: string; count: number }[];
  revenueTrend: { month: string; total: number }[];
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function toDate(val: unknown): string | null {
  if (!val) return null;
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return null;
}

function startOfMonth(): Date {
  const d = new Date(); d.setDate(1); d.setHours(0, 0, 0, 0); return d;
}

function daysAgo(n: number): Date {
  const d = new Date(); d.setDate(d.getDate() - n); d.setHours(0, 0, 0, 0); return d;
}

function toYMD(date: Date): string {
  return date.toISOString().split('T')[0];
}

function toYM(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function matchesSearch(search: string, ...fields: (string | null | undefined)[]): boolean {
  if (!search) return true;
  const term = search.toLowerCase();
  return fields.some(f => f?.toLowerCase().includes(term));
}

function str(val: unknown): string {
  return typeof val === 'string' ? val.trim() : '';
}

function num(val: unknown): number | null {
  return typeof val === 'number' && Number.isFinite(val) ? val : null;
}

// The app writes fullName, not displayName or name. Those are kept as
// fallbacks for documents that predate it.
function userName(d: Record<string, unknown>): string {
  return str(d['fullName'])
    || str(d['displayName'])
    || str(d['name'])
    || str(d['email']);
}

/**
 * First and last name for the admin list.
 *
 * Before 2.14 the app wrote firstName/lastName only at email sign-up:
 * Complete Profile (Google and Apple accounts) and Edit Profile wrote fullName
 * alone. From 2.14 every profile save writes all three, as does Edit name on
 * the Users page. Older accounts can still have no pair, or a stale one after
 * a rename, so the pair is used only while it still spells fullName. Otherwise
 * fullName is split at its first space, and flagged so the page can say so.
 */
function splitName(d: Record<string, unknown>): { firstName: string; lastName: string; nameFromFull: boolean } {
  const squash = (s: string) => s.replace(/\s+/g, ' ').trim();
  const full = squash(str(d['fullName']));
  const first = squash(str(d['firstName']));
  const last = squash(str(d['lastName']));

  if ((first || last) && (!full || squash(`${first} ${last}`) === full)) {
    return { firstName: first, lastName: last, nameFromFull: false };
  }
  if (!full) return { firstName: '', lastName: '', nameFromFull: false };

  const [head, ...rest] = full.split(' ');
  return { firstName: head, lastName: rest.join(' '), nameFromFull: true };
}

// Stored digits-only (the Firestore rules enforce it). Ten digits, or eleven
// with a leading 1, are North American and get the usual punctuation; anything
// else is shown as stored rather than guessed at.
function formatPhone(digits: string): string {
  const d = digits.replace(/\D/g, '');
  if (d.length === 10) return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
  if (d.length === 11 && d.startsWith('1')) return `+1 (${d.slice(1, 4)}) ${d.slice(4, 7)}-${d.slice(7)}`;
  return d;
}

// ── Base data loader ─────────────────────────────────────────────────────────

type BaseUser = Omit<UserRow, 'teams'>;

interface BaseData {
  userMap: Map<string, BaseUser>;
  teamMap: Map<string, { id: string; name: string; managerUid: string; sport: string; createdAt: string }>;
  membersByUser: Map<string, TeamMembership[]>;
  memberCountByTeam: Map<string, number>;
}

async function loadBaseData(): Promise<BaseData> {
  const [usersSnap, teamsSnap, membersSnap] = await Promise.all([
    getDocs(collection(db, 'users')),
    getDocs(collection(db, 'teams')),
    getDocs(collectionGroup(db, 'members')),
  ]);

  const userMap = new Map<string, BaseUser>();
  usersSnap.forEach(doc => {
    const d = doc.data();
    const phoneDigits = str(d['phone']).replace(/\D/g, '');
    userMap.set(doc.id, {
      id: doc.id,
      email:     str(d['email']),
      name:      userName(d),
      ...splitName(d),
      phone:     formatPhone(phoneDigits),
      phoneDigits,
      createdAt: toDate(d['createdAt']) ?? '',
      lastLogin: toDate(d['lastLogin'] ?? d['lastSignIn'] ?? d['lastLogin']),
    });
  });

  const teamMap = new Map<string, { id: string; name: string; managerUid: string; sport: string; createdAt: string }>();
  teamsSnap.forEach(doc => {
    const d = doc.data();
    teamMap.set(doc.id, {
      id:         doc.id,
      name:       (d['name']       as string) ?? '(Unnamed Team)',
      managerUid: (d['managerUid'] as string) ?? '',
      sport:      (d['sport']      as string) ?? '',
      createdAt:  toDate(d['createdAt']) ?? '',
    });
  });

  // Build membership maps from members subcollection
  const membersByUser = new Map<string, TeamMembership[]>();
  const memberCountByTeam = new Map<string, number>();

  membersSnap.forEach(doc => {
    const d = doc.data();
    const status = (d['status'] as string) ?? '';
    if (status !== 'active') return;

    const teamId = doc.ref.parent.parent?.id ?? '';
    const userUid = (d['userUid'] as string) ?? doc.id;
    const roles = (d['roles'] as string[]) ?? [];

    if (teamId) {
      memberCountByTeam.set(teamId, (memberCountByTeam.get(teamId) ?? 0) + 1);
    }

    if (userUid && teamId) {
      const team = teamMap.get(teamId);
      const list = membersByUser.get(userUid) ?? [];
      list.push({ teamId, teamName: team?.name ?? teamId, roles });
      membersByUser.set(userUid, list);
    }
  });

  return { userMap, teamMap, membersByUser, memberCountByTeam };
}

// ── Service ──────────────────────────────────────────────────────────────────

@Injectable({ providedIn: 'root' })
export class AdminApiService {

  // ── Stats ──────────────────────────────────────────────────────────────────

  getStats(): Observable<StatsResponse> {
    return from(this._loadStats());
  }

  private async _loadStats(): Promise<StatsResponse> {
    const signupsRef = collection(db, 'signups');
    const paymentsRef = collection(db, 'payments');
    const monthStart = Timestamp.fromDate(startOfMonth());
    const sixMonthsAgo = Timestamp.fromDate(daysAgo(180));

    const [
      totalUsers,
      totalTeams,
      totalMembers,
      revenueSnap,
      totalSignups,
      newSignupsThisMonth,
    ] = await Promise.all([
      getCountFromServer(collection(db, 'users')).then(s => s.data().count),
      getCountFromServer(collection(db, 'teams')).then(s => s.data().count),
      getCountFromServer(collectionGroup(db, 'members')).then(s => s.data().count),
      getAggregateFromServer(
        query(paymentsRef, where('status', '==', 'succeeded')),
        { total: sum('amountCents') }
      ).catch(() => ({ data: () => ({ total: 0 }) })),
      getCountFromServer(signupsRef).then(s => s.data().count).catch(() => 0),
      getCountFromServer(query(signupsRef, where('createdAt', '>=', monthStart))).then(s => s.data().count).catch(() => 0),
    ]);

    // Signup trend (last 30 days)
    const signupTrend: { day: string; count: number }[] = [];
    try {
      const recentSignups = await getDocs(
        query(signupsRef, where('createdAt', '>=', Timestamp.fromDate(daysAgo(30))), orderBy('createdAt'))
      );
      const byDay: Record<string, number> = {};
      recentSignups.forEach(doc => {
        const ts = doc.data()['createdAt'] as Timestamp | undefined;
        if (ts) { const d = toYMD(ts.toDate()); byDay[d] = (byDay[d] ?? 0) + 1; }
      });
      signupTrend.push(...Object.entries(byDay).map(([day, count]) => ({ day, count })));
    } catch { /* signups collection may not exist yet */ }

    // Revenue trend (last 6 months)
    const revenueTrend: { month: string; total: number }[] = [];
    try {
      const recentPayments = await getDocs(
        query(paymentsRef, where('status', '==', 'succeeded'), where('createdAt', '>=', sixMonthsAgo), orderBy('createdAt'))
      );
      const byMonth: Record<string, number> = {};
      recentPayments.forEach(doc => {
        const ts = doc.data()['createdAt'] as Timestamp | undefined;
        const amt = (doc.data()['amountCents'] as number) ?? 0;
        if (ts) { const m = toYM(ts.toDate()); byMonth[m] = (byMonth[m] ?? 0) + amt; }
      });
      revenueTrend.push(...Object.entries(byMonth).map(([month, total]) => ({ month, total })));
    } catch { /* payments collection may not exist yet */ }

    return {
      kpis: {
        totalUsers,
        totalTeams,
        totalMembers,
        totalRevenueCents: (revenueSnap as { data: () => { total: number } }).data().total ?? 0,
        totalSignups,
        newSignupsThisMonth,
      },
      signupTrend,
      revenueTrend,
    };
  }

  // ── Users ──────────────────────────────────────────────────────────────────

  getUsers(params: { search?: string; page?: number; limit?: number } = {}):
    Observable<{ users: UserRow[]; total: number; page: number; limit: number }> {
    return from(this._loadUsers(params));
  }

  private async _loadUsers(params: { search?: string; page?: number; limit?: number }) {
    const { search = '', page = 1, limit: pageSize = 25 } = params;
    const { userMap, membersByUser } = await loadBaseData();

    let users: UserRow[] = Array.from(userMap.values()).map(u => ({
      ...u,
      teams: membersByUser.get(u.id) ?? [],
    }));

    if (search) {
      // Phones are stored as digits, so "(306) 555" should still find them.
      const digits = search.replace(/\D/g, '');
      users = users.filter(u =>
        matchesSearch(search, u.name, u.email, u.firstName, u.lastName)
        || (digits.length >= 3 && u.phoneDigits.includes(digits)));
    }

    users.sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));

    const total = users.length;
    users = users.slice((page - 1) * pageSize, page * pageSize);
    return { users, total, page, limit: pageSize };
  }

  /**
   * Saves a user's first and last name, with fullName set to the two joined,
   * as the app's profile save does from 2.14. Check the names with nameProblem
   * first. firestore.rules lets the admin account write any user document.
   *
   * Team rosters keep their own copy of each member's name, which managers can
   * edit, so they don't change. Nor does the sign-in account's display name:
   * only the Admin SDK can set another user's.
   */
  async updateUserName(uid: string, firstName: string, lastName: string):
    Promise<{ firstName: string; lastName: string; fullName: string }> {
    const saved = {
      firstName: normalizeName(firstName),
      lastName:  normalizeName(lastName),
      fullName:  joinName(firstName, lastName),
    };
    await updateDoc(doc(db, 'users', uid), { ...saved, updatedAt: serverTimestamp() });
    return saved;
  }

  // ── Teams ──────────────────────────────────────────────────────────────────

  getTeams(params: { search?: string; sport?: string; page?: number; limit?: number } = {}):
    Observable<{ teams: TeamRow[]; total: number; page: number; limit: number }> {
    return from(this._loadTeams(params));
  }

  private async _loadTeams(params: { search?: string; sport?: string; page?: number; limit?: number }) {
    const { search = '', sport = '', page = 1, limit: pageSize = 25 } = params;
    const { userMap, teamMap, memberCountByTeam } = await loadBaseData();

    let teams: TeamRow[] = Array.from(teamMap.values()).map(t => {
      const manager = userMap.get(t.managerUid);
      return {
        id:           t.id,
        name:         t.name,
        managerUid:   t.managerUid,
        managerName:  manager?.name  ?? t.managerUid,
        managerEmail: manager?.email ?? '',
        sport:        t.sport,
        memberCount:  memberCountByTeam.get(t.id) ?? 0,
        createdAt:    t.createdAt,
      };
    });

    if (sport)  teams = teams.filter(t => t.sport === sport);
    if (search) teams = teams.filter(t => matchesSearch(search, t.name, t.managerName, t.managerEmail));

    teams.sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));

    const total = teams.length;
    teams = teams.slice((page - 1) * pageSize, page * pageSize);
    return { teams, total, page, limit: pageSize };
  }

  // ── Games ──────────────────────────────────────────────────────────────────

  /**
   * Every game, unsorted, plus the teams to filter them by. Filtering, sorting
   * and paging happen in the page: the whole collection is read once per visit
   * instead of again on every keystroke.
   */
  getGames(): Observable<{ games: GameRow[]; teams: TeamOption[] }> {
    return from(this._loadGames());
  }

  private async _loadGames(): Promise<{ games: GameRow[]; teams: TeamOption[] }> {
    const [gamesSnap, teamsSnap] = await Promise.all([
      getDocs(collection(db, 'games')),
      getDocs(collection(db, 'teams')),
    ]);

    const teamNames = new Map<string, string>();
    teamsSnap.forEach(doc => teamNames.set(doc.id, str(doc.data()['name']) || '(Unnamed Team)'));

    const now = Date.now();
    const games: GameRow[] = gamesSnap.docs.map(doc => {
      const d = doc.data();
      const teamId = str(d['teamId']);
      const date = d['date'] instanceof Timestamp ? d['date'].toDate() : null;
      return {
        id:             doc.id,
        teamId,
        teamName:       teamNames.get(teamId) ?? '(Deleted team)',
        opponent:       str(d['opponent']),
        date,
        isPast:         date !== null && date.getTime() < now,
        venue:          str(d['venue']),
        homeAway:       str(d['homeAway']),
        status:         str(d['status']),
        ourScore:       num(d['ourScore']),
        theirScore:     num(d['theirScore']),
        confirmedCount: num(d['confirmedYesCount']),
      };
    });

    // A game can outlive its team document, and it should still be filterable.
    const options = new Map(teamNames);
    games.forEach(g => { if (g.teamId && !options.has(g.teamId)) options.set(g.teamId, `(Deleted team) ${g.teamId}`); });
    const teams = Array.from(options, ([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));

    return { games, teams };
  }

  // ── Payments ───────────────────────────────────────────────────────────────

  getPayments(params: { search?: string; status?: string; page?: number; limit?: number } = {}):
    Observable<{ payments: PaymentRow[]; total: number; totalRevenueCents: number; page: number; limit: number }> {
    return from(this._loadPayments(params));
  }

  private async _loadPayments(params: { search?: string; status?: string; page?: number; limit?: number }) {
    const { search = '', status = '', page = 1, limit: pageSize = 25 } = params;

    const constraints: QueryConstraint[] = [orderBy('createdAt', 'desc')];
    if (status) constraints.push(where('status', '==', status));

    let snap;
    try {
      snap = await getDocs(query(collection(db, 'payments'), ...constraints, limit(1000)));
    } catch {
      return { payments: [], total: 0, totalRevenueCents: 0, page, limit: pageSize };
    }

    let payments: PaymentRow[] = snap.docs.map(doc => {
      const d = doc.data();
      return {
        id:              doc.id,
        userId:          (d['userId']          as string) ?? '',
        userName:        (d['userName']        as string) ?? '',
        userEmail:       (d['userEmail']       as string) ?? '',
        amountCents:     (d['amountCents']     as number) ?? 0,
        status:          (d['status']          as string) ?? 'succeeded',
        description:     (d['description']     as string) ?? '',
        stripePaymentId: (d['stripePaymentId'] as string) ?? '',
        createdAt:       toDate(d['createdAt']) ?? '',
      };
    }).filter(p => matchesSearch(search, p.userName, p.userEmail));

    const totalRevenueCents = payments.filter(p => p.status === 'succeeded').reduce((a, p) => a + p.amountCents, 0);
    const total = payments.length;
    payments = payments.slice((page - 1) * pageSize, page * pageSize);
    return { payments, total, totalRevenueCents, page, limit: pageSize };
  }

  // ── Sign-ups ───────────────────────────────────────────────────────────────

  getSignups(params: { search?: string; source?: string; page?: number; limit?: number } = {}):
    Observable<{ signups: SignupRow[]; total: number; bySource: { source: string; count: number }[]; trend: { day: string; count: number }[]; page: number; limit: number }> {
    return from(this._loadSignups(params));
  }

  private async _loadSignups(params: { search?: string; source?: string; page?: number; limit?: number }) {
    const { search = '', source = '', page = 1, limit: pageSize = 25 } = params;

    let snap;
    try {
      const constraints: QueryConstraint[] = [orderBy('createdAt', 'desc')];
      if (source) constraints.push(where('source', '==', source));
      snap = await getDocs(query(collection(db, 'signups'), ...constraints, limit(2000)));
    } catch {
      return { signups: [], total: 0, bySource: [], trend: [], page, limit: pageSize };
    }

    const all: SignupRow[] = snap.docs.map(doc => {
      const d = doc.data();
      return {
        id:        doc.id,
        email:     (d['email']  as string)         ?? '',
        name:      (d['name']   as string | null)  ?? null,
        source:    (d['source'] as string)         ?? 'marketing_site',
        createdAt: toDate(d['createdAt'])          ?? '',
      };
    });

    const sourceCounts: Record<string, number> = {};
    all.forEach(s => { sourceCounts[s.source] = (sourceCounts[s.source] ?? 0) + 1; });
    const bySource = Object.entries(sourceCounts).map(([src, count]) => ({ source: src, count })).sort((a, b) => b.count - a.count);

    const cutoff = daysAgo(60);
    const trendByDay: Record<string, number> = {};
    all.forEach(s => {
      if (!s.createdAt) return;
      const d = new Date(s.createdAt);
      if (d >= cutoff) { const day = toYMD(d); trendByDay[day] = (trendByDay[day] ?? 0) + 1; }
    });
    const trend = Object.entries(trendByDay).map(([day, count]) => ({ day, count })).sort((a, b) => a.day.localeCompare(b.day));

    let filtered = all.filter(s => matchesSearch(search, s.email, s.name));
    const total = filtered.length;
    filtered = filtered.slice((page - 1) * pageSize, page * pageSize);
    return { signups: filtered, total, bySource, trend, page, limit: pageSize };
  }
}
