import { query } from '@/lib/db/db';
import { shownName } from '@/lib/auth/online';
import { kindOf, FIGHTS } from '@/lib/leaderboard/fight';
import { outcome, stateOf, type ArenaState, type Move, type Row } from '@/lib/leaderboard/arena';

/**
 * The arena on a developer's computer, which reads the real database: fights live in memory, nothing is saved and no member is told.
 * A rival accepts after 4 seconds, both sides solve by themselves for 24 seconds, and the one who challenged is faster.
 * After your first fight the rival challenges you back.
 */
export const PRACTICE = process.env.NODE_ENV === 'development' && process.env.ARENA_REAL !== '1';

const ANSWER = 4000, LONG = 24000, REVENGE = 12000;
interface Try extends Row { id: number; asked: number }
const store = globalThis as typeof globalThis & { arenaPlay?: Map<number, Try[]> };
const triesOf = (user: number) => { const all = (store.arenaPlay ??= new Map<number, Try[]>()); if (!all.has(user)) all.set(user, []); return all.get(user)!; };
const begin = (t: Try, at: number) => { t.state = 'running'; t.started_at = new Date(at); t.ends_at = new Date(at + kindOf(t.hearts).days * 864e5); };
const close = (t: Try, solved: [number, number], winner: 0 | 1 | null, at: number) => Object.assign(t, { state: 'done', challenger_solved: solved[0], rival_solved: solved[1], winner: winner === null ? null : [t.challenger, t.rival][winner], ended: at });
const fresh = (challenger: number, rival: number, names: [string | null, string | null], hearts: number, asked: number): Try =>
    ({ id: asked, challenger, rival, hearts, state: 'asked', started_at: null, ends_at: null, winner: null, challenger_solved: null, rival_solved: null, name_a: names[0], name_b: names[1], times_a: null, times_b: null, asked });

export function practiceArena(user: number): ArenaState {
    const now = Date.now(), tries = triesOf(user);
    for (const t of tries) {
        if (t.state === 'asked' && t.challenger === user && now > t.asked + ANSWER) begin(t, t.asked + ANSWER);
        if (t.state !== 'running') continue;
        const gap = LONG / t.hearts, start = +t.started_at!;
        const solves = (every: number) => Array.from({ length: Math.max(0, Math.floor((now - start) / every)) }, (_, i) => new Date(start + (i + 1) * every));
        t.times_a = solves(gap); t.times_b = solves(gap * 1.5);
        const o = outcome(t);
        if (o.over) close(t, o.solved, o.over.winner, o.over.at);
    }
    const [first] = tries;
    if (tries.length === 1 && first.state === 'done' && now > first.asked + ANSWER + LONG + REVENGE) tries.push(fresh(Number(first.rival), user, [first.name_b, first.name_a], FIGHTS[1].hearts, now));
    const arena = stateOf([...tries].reverse(), user), mine = arena.mine;
    if (mine && mine.a.solved + mine.b.solved) arena.hit = { me: mine.a.solved >= mine.b.solved, title: 'Watermelon', at: new Date().toISOString() };
    return arena;
}

export async function practicePlay(user: number, move: Move): Promise<string | null> {
    const now = practiceArena(user), tries = triesOf(user);
    if (move.action === 'ask') {
        if (move.rival === user) return 'You cannot fight yourself.';
        if (now.mine || now.asked) return 'Finish your fight first.';
        const { rows } = await query<{ id: string; name: string | null }>(`SELECT u.id, ${shownName()} AS name FROM users u LEFT JOIN applications a ON a.id = u.application_id LEFT JOIN online_members om ON om.user_id = u.id WHERE u.id IN ($1, $2)`, [user, move.rival]);
        const raw = (id: number) => rows.find((r) => Number(r.id) === id)?.name ?? null;
        tries.push(fresh(user, move.rival, [raw(user), raw(move.rival)], FIGHTS.find((f) => f.id === move.fight)!.hearts, Date.now()));
        return null;
    }
    const i = tries.findIndex((t) => t.id === move.id), t = tries[i];
    if (!t || t.state === 'done') return 'This challenge is not open any more.';
    if (move.action === 'accept') begin(t, Date.now());
    else if (move.action === 'quit' && now.mine) { const o = outcome(t); close(t, o.solved, t.challenger === user ? 1 : 0, Date.now()); }
    else t.state = 'refused';
    return null;
}
