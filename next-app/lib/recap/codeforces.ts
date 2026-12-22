import { getCachedData } from '@/lib/cache/cache';
import { query } from '@/lib/db/db';
import { extractUsername, type CFSubmission } from '@/lib/services/codeforces';
import { normalizeVerdict } from '@/lib/services/codeforces-backfill';

/** One submission on Codeforces. `solve` marks the first time ever that its problem was accepted. */
export interface Sent { id: number; at: number; contest: string; index: string; title: string; verdict: string; solve: boolean }

/** What someone sent on Codeforces in a year, out of their whole history: a problem first solved in an earlier year is not solved again. */
export function sentInYear(history: CFSubmission[], from: number, to: number): Sent[] {
    const solved = new Set<string>(), sent: Sent[] = [];
    for (const s of [...history].sort((a, b) => a.creationTimeSeconds - b.creationTimeSeconds || a.id - b.id)) {
        // No verdict yet means it is still being tested
        if (!s.verdict || s.verdict === 'TESTING' || !s.problem?.index) continue;
        // Div. 1 and Div. 2 share problems under two numbers, so a problem goes by its name and rating
        const problem = `${s.problem.name}|${s.problem.rating ?? ''}`, solve = s.verdict === 'OK' && !solved.has(problem);
        if (solve) solved.add(problem);
        if (s.creationTimeSeconds < from || s.creationTimeSeconds >= to) continue;
        sent.push({ id: s.id, at: s.creationTimeSeconds, contest: String(s.contestId ?? ''), index: s.problem.index, title: s.problem.name, verdict: normalizeVerdict(s.verdict), solve });
    }
    return sent;
}

/** A member's public year on Codeforces. 'none' without a proven account, 'failed' when Codeforces does not answer. */
export async function codeforcesYear(userId: number, year: number): Promise<Sent[] | 'none' | 'failed'> {
    // Anyone can type a handle on the form. It counts once its owner logged in to Codeforces, the same rule as the leaderboard
    const { rows: [row] } = await query<{ handle: string; from: string; to: string }>(
        `SELECT codeforces_handle AS handle, EXTRACT(EPOCH FROM make_timestamptz($2, 1, 1, 0, 0, 0, 'Africa/Cairo')) AS from, EXTRACT(EPOCH FROM make_timestamptz($2 + 1, 1, 1, 0, 0, 0, 'Africa/Cairo')) AS to
           FROM users u WHERE id = $1 AND codeforces_handle <> ''
            AND (codeforces_access_token IS NOT NULL OR EXISTS (SELECT 1 FROM submissions s WHERE s.user_id = u.id AND s.group_id IS NOT NULL))`, [userId, year]);
    const handle = row && extractUsername(row.handle, 'codeforces');
    if (!handle) return 'none';
    try {
        return await getCachedData(`recap-codeforces:v1:${year}:${handle.toLowerCase()}`, 3600, async () => {
            const res = await fetch(`https://codeforces.com/api/user.status?handle=${encodeURIComponent(handle)}&from=1&count=10000`, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
            const data = await res.json();
            if (data.status !== 'OK' || !Array.isArray(data.result)) throw new Error(String(data.comment ?? res.status));
            return sentInYear(data.result, Number(row.from), Number(row.to));
        });
    } catch (error) {
        // A renamed or deleted account will not answer later either
        if (/not found/i.test(String(error))) return 'none';
        console.error('[Recap] Codeforces did not answer:', error instanceof Error ? error.message : error);
        return 'failed';
    }
}
