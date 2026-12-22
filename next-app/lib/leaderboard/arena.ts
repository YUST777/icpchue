import type { PoolClient } from 'pg';
import { query, withTransaction } from '@/lib/db/db';
import { formatDisplayName } from '@/lib/names';
import { shownName } from '@/lib/auth/online';
import { decryptName } from '@/lib/leaderboard/cohort';
import { FIGHTS, earns, judge, kindOf, terms, type FightKind, type Prize } from '@/lib/leaderboard/fight';

/** A challenge nobody answered in this time is gone. The same time has to pass before asking a person again who refused. */
const WAIT = `interval '7 days'`;
const ASKS_A_DAY = 5;
const LINK = '/dashboard/arena';

export interface Fighter { id: number; name: string; /** Hearts they took from the other. */ solved: number; me: boolean; /** Their hair in their room. */ look?: string }
/** Your own side is always `a`. */
export interface Fight { id: number; a: Fighter; b: Fighter; hearts: number; /** Only while it runs. */ daysLeft?: number; /** Only when it ended. */ result?: 'won' | 'lost' | 'draw'; /** It brought the prize and the flag. */ paid?: boolean }
export interface Trophies {
    /** Wins that count for the cup in your room. */
    wins: number;
    prizes: Record<Prize, number>;
    /** The rivals you beat last time you met, newest first. Their flags hang in your room. */
    flags: { id: number; name: string }[];
    /** The rivals who beat you last time you met, so they have yours. */
    holders: number[];
}
export interface ArenaState extends Trophies {
    /** Everything that is running, yours first. */
    fights: Fight[];
    mine?: Fight;
    /** The newest solve in your fight. */
    hit?: { me: boolean; title: string; at: string };
    /** Your challenge that waits for an answer, and the ones that wait for yours. */
    asked?: Fight;
    incoming: Fight[];
    /** Your finished fights, newest first. */
    past: Fight[];
    /** Members who are in a fight now. */
    busy: number[];
}

export interface Row {
    id: string | number; challenger: string | number; rival: string | number; hearts: number; state: string;
    started_at: Date | null; ends_at: Date | null; winner: string | number | null; challenger_solved: number | null; rival_solved: number | null;
    name_a: string | null; name_b: string | null; look_a?: string | null; look_b?: string | null; times_a: Date[] | null; times_b: Date[] | null;
}

export const nameOf = (raw: string | null) => { const name = decryptName(raw); return name ? formatDisplayName(name) : 'Member'; };
const lookOf = (raw?: string | null) => { try { return String(JSON.parse(raw ?? '{}').look ?? ''); } catch { return ''; } };

/** The times of the problems someone solved for the first time since the fight started. */
const times = (who: string) => `(SELECT array_agg(s.at ORDER BY s.at) FROM (
    SELECT MIN(up.solved_at) AS at FROM user_progress up WHERE up.user_id = ${who} AND up.status = 'SOLVED' GROUP BY up.problem_id HAVING MIN(up.solved_at) >= f.started_at) s)`;
const FIGHT_ROWS = `SELECT f.*, ${shownName('f.challenger', 'na.name', 'oa')} AS name_a, ${shownName('f.rival', 'nb.name', 'ob')} AS name_b, pa.value AS look_a, pb.value AS look_b,
        CASE WHEN f.state = 'running' THEN ${times('f.challenger')} END AS times_a,
        CASE WHEN f.state = 'running' THEN ${times('f.rival')} END AS times_b
    FROM arena_fights f
    JOIN users ua ON ua.id = f.challenger LEFT JOIN applications na ON na.id = ua.application_id LEFT JOIN online_members oa ON oa.user_id = f.challenger
    JOIN users ub ON ub.id = f.rival LEFT JOIN applications nb ON nb.id = ub.application_id LEFT JOIN online_members ob ON ob.user_id = f.rival
    LEFT JOIN user_preferences pa ON pa.user_id = f.challenger AND pa.key = 'room'
    LEFT JOIN user_preferences pb ON pb.user_id = f.rival AND pb.key = 'room'`;

export const outcome = (r: Row) => judge([r.times_a, r.times_b].map((list) => (list ?? []).map((at) => +new Date(at))) as [number[], number[]], r.hearts, +new Date(r.ends_at!), Date.now());

const tell = (client: PoolClient, user: string | number, title: string, message: string) =>
    client.query(`INSERT INTO notifications (user_id, title, message, type, link) VALUES ($1, $2, $3, 'leaderboard', $4)`, [user, title, message, LINK]);

/** Writes the result once and tells both sides. Whoever comes second finds the fight already closed. */
async function finish(client: PoolClient, r: Row, solved: [number, number], winner: 0 | 1 | null, at: number) {
    const ids = [r.challenger, r.rival], names = [nameOf(r.name_a), nameOf(r.name_b)];
    const done = await client.query(
        `UPDATE arena_fights SET state = 'done', finished_at = $2, winner = $3, challenger_solved = $4, rival_solved = $5 WHERE id = $1 AND state = 'running'`,
        [r.id, new Date(at), winner === null ? null : ids[winner], solved[0], solved[1]]
    );
    if (!done.rowCount) return;
    const paid = winner !== null && earns(solved[winner], r.hearts);
    for (const side of [0, 1] as const) {
        const other = side ? 0 : 1, score = `${solved[side]} to ${solved[other]}`;
        await tell(client, ids[side],
            winner === null ? `Your fight with ${names[other]} is a draw` : winner === side ? `You beat ${names[other]}` : `${names[other]} beat you`,
            winner === null || !paid ? `${score}. No prize this time.` : winner === side ? `${score}. You won ${kindOf(r.hearts).win}, and their flag.` : `${score}. They took your flag. Win it back.`);
    }
}

/** What someone sees of the fights in `rows`, which come newest first. */
export function stateOf(rows: Row[], userId: number): ArenaState {
    const view = (r: Row): Fight => {
        const [sa, sb] = r.state === 'running' ? outcome(r).solved : [r.challenger_solved ?? 0, r.rival_solved ?? 0];
        const side = (id: string | number, raw: string | null, solved: number, look?: string | null): Fighter => ({ id: Number(id), name: nameOf(raw), solved, me: Number(id) === userId, look: lookOf(look) || undefined });
        const a = side(r.challenger, r.name_a, sa, r.look_a), b = side(r.rival, r.name_b, sb, r.look_b), won = Number(r.winner);
        return {
            id: Number(r.id), hearts: r.hearts, ...(b.me ? { a: b, b: a } : { a, b }),
            ...(r.state === 'running' && { daysLeft: Math.max(1, Math.ceil((+new Date(r.ends_at!) - Date.now()) / 864e5)) }),
            ...(r.state === 'done' && { result: r.winner === null ? 'draw' as const : won === userId ? 'won' as const : 'lost' as const, paid: r.winner !== null && earns(won === a.id ? sa : sb, r.hearts) }),
        };
    };
    const running = rows.filter((r) => r.state === 'running'), asks = rows.filter((r) => r.state === 'asked');
    const fights = running.map(view).sort((x, y) => Number(y.a.me) - Number(x.a.me));
    const past = rows.filter((r) => r.state === 'done').map(view), paid = past.filter((f) => f.paid);
    const last = paid.filter((f, i) => paid.findIndex((g) => g.b.id === f.b.id) === i), won = paid.filter((f) => f.result === 'won');
    const sent = asks.find((r) => Number(r.challenger) === userId);
    return {
        fights, mine: fights.find((f) => f.a.me), asked: sent && view(sent), incoming: asks.filter((r) => Number(r.rival) === userId).map(view), past,
        wins: won.length,
        prizes: Object.fromEntries(FIGHTS.map((k) => [k.prize, won.filter((f) => f.hearts === k.hearts).length])) as Record<Prize, number>,
        flags: last.filter((f) => f.result === 'won').map((f) => ({ id: f.b.id, name: f.b.name })),
        holders: last.filter((f) => f.result === 'lost').map((f) => f.b.id),
        busy: running.flatMap((r) => [Number(r.challenger), Number(r.rival)]),
    };
}

/** What hangs in someone's room. */
export async function getTrophies(userId: number): Promise<Trophies> {
    const { rows } = await query<Row>(`${FIGHT_ROWS} WHERE $1 IN (f.challenger, f.rival) AND f.state = 'done' ORDER BY f.finished_at DESC`, [userId]);
    const { wins, prizes, flags, holders } = stateOf(rows, userId);
    return { wins, prizes, flags, holders };
}

export async function getArena(userId: number): Promise<ArenaState> {
    const read = async () => (await query<Row>(
        `${FIGHT_ROWS} WHERE (f.state = 'running' AND (oa.user_id IS NULL) = NOT EXISTS (SELECT 1 FROM online_members o WHERE o.user_id = $1)) OR ($1 IN (f.challenger, f.rival) AND (f.state = 'done' OR (f.state = 'asked' AND f.created_at > now() - ${WAIT})))
         ORDER BY COALESCE(f.finished_at, f.created_at) DESC`, [userId])).rows;
    let rows = await read();
    // Nobody rings a bell when the time is up: the first visit after it closes the fight
    const over = rows.filter((r) => r.state === 'running').map((r) => ({ r, o: outcome(r) })).filter(({ o }) => o.over);
    if (over.length) {
        await withTransaction(async (client) => { for (const { r, o } of over) await finish(client, r, o.solved, o.over!.winner, o.over!.at); });
        rows = await read();
    }
    const arena = stateOf(rows, userId), now = arena.mine && rows.find((r) => Number(r.id) === arena.mine!.id);
    if (now) {
        const { rows: [hit] } = await query<{ user_id: string; title: string | null; solved_at: Date }>(
            `SELECT up.user_id, up.solved_at, (SELECT p.title FROM curriculum_sheets s JOIN curriculum_problems p ON p.sheet_id = s.id AND p.problem_letter = split_part(up.problem_id, ':', 2)
                                                WHERE s.contest_id = split_part(up.problem_id, ':', 1) LIMIT 1) AS title
               FROM user_progress up WHERE up.user_id IN ($1, $2) AND up.status = 'SOLVED' AND up.solved_at >= $3 ORDER BY up.solved_at DESC LIMIT 1`, [now.challenger, now.rival, now.started_at]);
        if (hit) arena.hit = { me: Number(hit.user_id) === userId, title: hit.title ?? 'a problem', at: new Date(hit.solved_at).toISOString() };
    }
    return arena;
}

export type Move = { action: 'ask'; rival: number; fight: FightKind['id'] } | { action: 'accept' | 'refuse' | 'cancel' | 'quit'; id: number };

/** Checks what the browser sent. Null when it is not a move. */
export function readMove(body: unknown): Move | null {
    const { action, rival, fight, id } = (body ?? {}) as Record<string, unknown>;
    if (action === 'ask') {
        const known = Number.isSafeInteger(rival) && (rival as number) > 0 && FIGHTS.some((f) => f.id === fight);
        return known ? { action, rival: rival as number, fight: fight as FightKind['id'] } : null;
    }
    if (action === 'accept' || action === 'refuse' || action === 'cancel' || action === 'quit') return Number.isSafeInteger(id) ? { action, id: id as number } : null;
    return null;
}

/** Plays a move. Returns what is wrong with it, in words for the member, or null when it is done. */
export async function play(userId: number, move: Move): Promise<string | null> {
    return withTransaction(async (client) => {
        // One at a time, so nobody ends up in two fights
        await client.query(`SELECT pg_advisory_xact_lock(hashtext('arena'))`);
        const fighting = async (id: number | string) => !!(await client.query(`SELECT 1 FROM arena_fights WHERE state = 'running' AND $1 IN (challenger, rival)`, [id])).rowCount;
        const member = async (id: number | string) => (await client.query(
            `SELECT ${shownName()} AS name, om.user_id IS NOT NULL AS online
               FROM users u LEFT JOIN applications a ON a.id = u.application_id LEFT JOIN online_members om ON om.user_id = u.id
             WHERE u.id = $1 AND u.is_shadow_banned IS NOT TRUE AND u.show_on_sheets_leaderboard IS NOT FALSE`, [id])).rows[0] as { name: string | null; online: boolean } | undefined;

        const me = await member(userId);
        if (move.action === 'ask') {
            const kind = FIGHTS.find((f) => f.id === move.fight)!;
            if (!me) return 'Turn on "Training sheets leaderboard" in the settings to fight.';
            if (move.rival === userId) return 'You cannot fight yourself.';
            const rival = await member(move.rival);
            // Horus students and online members never meet
            if (!rival || rival.online !== me.online) return 'This member cannot be challenged.';
            if (await fighting(userId)) return 'Finish your fight first.';
            if (await fighting(move.rival)) return `${nameOf(rival.name)} is in a fight now. Pick someone else.`;
            const { rows: [mine] } = await client.query(
                `SELECT COUNT(*) FILTER (WHERE state = 'asked' AND created_at > now() - ${WAIT})::int AS open,
                        COUNT(*) FILTER (WHERE created_at > now() - interval '1 day')::int AS today,
                        COUNT(*) FILTER (WHERE rival = $2 AND state IN ('refused', 'cancelled') AND created_at > now() - ${WAIT})::int AS again
                 FROM arena_fights WHERE challenger = $1`, [userId, move.rival]);
            if (mine.open) return 'You already wait for an answer. Take that challenge back first.';
            if (mine.again) return `You asked ${nameOf(rival.name)} this week. Pick someone else.`;
            if (mine.today >= ASKS_A_DAY) return 'That is enough challenges for today.';
            await client.query('INSERT INTO arena_fights (challenger, rival, hearts, days) VALUES ($1, $2, $3, $4)', [userId, move.rival, kind.hearts, kind.days]);
            await tell(client, move.rival, `${nameOf(me.name)} challenges you`, `${terms(kind.hearts)}. It starts only if you accept.`);
            return null;
        }

        const { rows: [r] } = await client.query<Row>(`${FIGHT_ROWS} WHERE f.id = $1 AND $2 IN (f.challenger, f.rival)`, [move.id, userId]);
        const mineToAnswer = Number(r?.rival) === userId;
        const gone = 'This challenge is not open any more.';
        if (move.action === 'quit') {
            if (r?.state !== 'running') return 'This fight is already over.';
            const now = outcome(r);
            // It may have ended before you gave up
            await finish(client, r, now.solved, now.over ? now.over.winner : mineToAnswer ? 0 : 1, now.over?.at ?? Date.now());
            return null;
        }
        if (r?.state !== 'asked' || mineToAnswer === (move.action === 'cancel')) return gone;
        if (move.action !== 'accept') {
            await client.query('UPDATE arena_fights SET state = $2 WHERE id = $1', [r.id, move.action === 'cancel' ? 'cancelled' : 'refused']);
            if (move.action === 'refuse') await tell(client, r.challenger, `${nameOf(r.name_b)} refused your challenge`, 'Pick another rival in the arena.');
            return null;
        }
        if (!me) return 'Turn on "Training sheets leaderboard" in the settings to fight.';
        if (await fighting(userId)) return 'Finish your fight first.';
        if (await fighting(r.challenger)) return `${nameOf(r.name_a)} is in another fight now.`;
        const started = await client.query(
            `UPDATE arena_fights SET state = 'running', started_at = now(), ends_at = now() + make_interval(days => days) WHERE id = $1 AND created_at > now() - ${WAIT}`, [r.id]);
        if (!started.rowCount) return gone;
        // Your own challenge to someone else is off, you are taken now
        await client.query(`UPDATE arena_fights SET state = 'cancelled' WHERE state = 'asked' AND challenger IN ($1, $2)`, [r.challenger, userId]);
        await tell(client, r.challenger, `${nameOf(r.name_b)} accepted`, `The fight is on. Solve a problem to take the first heart.`);
        return null;
    });
}
