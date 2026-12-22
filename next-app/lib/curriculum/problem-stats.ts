import { query } from '@/lib/db/db';
import { sideClause } from '@/lib/auth/online';
import { getCachedData } from '@/lib/cache/cache';

/**
 * Real difficulty for curriculum problems, from our own trainees. Group
 * contest problems have no Codeforces rating, so the old stored numbers were
 * guesses (e.g. 2700 on a Level 0 problem).
 *
 * tried  = submitted, has progress, or spent 60s+ active time on it
 * solved = has an Accepted / SOLVED progress
 * median_solve_seconds = median active time before the first Accepted
 * Staff and online members are excluded.
 */
export interface ProblemStats {
    tried: number;
    solved: number;
    solveRate: number;              // 0..100
    medianSolveSeconds: number | null;
}

// Below this many trainees a percentage says more about noise than difficulty.
export const MIN_TRIED_FOR_STATS = 5;
const MIN_TIMED_FOR_MEDIAN = 3;

export async function getContestProblemStats(contestId: string): Promise<Map<string, ProblemStats>> {
    return new Map(await getCachedData(`curriculum:problem-stats:${contestId}`, 600, () => readContestProblemStats(contestId)));
}

async function readContestProblemStats(contestId: string): Promise<[string, ProblemStats][]> {
    const { rows } = await query(`
        WITH staff AS (SELECT id FROM users WHERE role IN ('mentor', 'instructor', 'owner') UNION SELECT user_id FROM online_members),
        tried AS (
            SELECT user_id, UPPER(split_part(problem_id, ':', 2)) AS letter
              FROM user_progress
             WHERE split_part(problem_id, ':', 1) = $1 AND status IN ('SOLVED', 'ATTEMPTED')
            UNION
            SELECT user_id, UPPER(TRIM(problem_index)) FROM submissions WHERE contest_id::text = $1
            UNION
            SELECT user_id, problem_index FROM problem_time_sessions WHERE contest_id = $1 AND active_seconds >= 60
        ),
        solved AS (
            SELECT user_id, UPPER(split_part(problem_id, ':', 2)) AS letter
              FROM user_progress
             WHERE split_part(problem_id, ':', 1) = $1 AND status = 'SOLVED'
            UNION
            SELECT user_id, UPPER(TRIM(problem_index)) FROM submissions
             WHERE contest_id::text = $1 AND (verdict ILIKE '%accepted%' OR LOWER(verdict) IN ('ok', 'ac'))
        ),
        first_ac AS (
            SELECT user_id, UPPER(TRIM(problem_index)) AS letter, MIN(submitted_at) AS ac_at
              FROM submissions
             WHERE contest_id::text = $1 AND (verdict ILIKE '%accepted%' OR LOWER(verdict) IN ('ok', 'ac'))
             GROUP BY 1, 2
        ),
        solve_time AS (
            SELECT t.user_id, t.problem_index AS letter, SUM(t.active_seconds) AS secs
              FROM problem_time_sessions t
              JOIN first_ac f ON f.user_id = t.user_id AND f.letter = t.problem_index
             WHERE t.contest_id = $1 AND t.started_at <= f.ac_at
               AND t.user_id NOT IN (SELECT id FROM staff)
             GROUP BY 1, 2
        )
        SELECT tr.letter,
               COUNT(DISTINCT tr.user_id)::int AS tried,
               COUNT(DISTINCT s.user_id)::int AS solved,
               (SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY st.secs) FROM solve_time st WHERE st.letter = tr.letter) AS median_secs,
               (SELECT COUNT(*) FROM solve_time st WHERE st.letter = tr.letter)::int AS timed
          FROM tried tr
          LEFT JOIN solved s ON s.user_id = tr.user_id AND s.letter = tr.letter
         WHERE tr.user_id NOT IN (SELECT id FROM staff)
         GROUP BY tr.letter
    `, [contestId]);

    const data = new Map<string, ProblemStats>();
    for (const r of rows) {
        if (!r.letter || r.tried < MIN_TRIED_FOR_STATS) continue;
        data.set(String(r.letter), {
            tried: r.tried,
            solved: r.solved,
            solveRate: Math.round((r.solved / r.tried) * 100),
            medianSolveSeconds: r.timed >= MIN_TIMED_FOR_MEDIAN && r.median_secs != null ? Math.round(Number(r.median_secs)) : null,
        });
    }
    return [...data];
}

/** How many trainees solved how many problems of a sheet: [solved, people]. */
export interface SheetCrowd { started: number; finished: number; solved: [number, number][] }

/** Every sheet's crowd by sheet id. Staff and online members are excluded. */
export async function getSheetCrowds(): Promise<Record<string, SheetCrowd>> {
    return getCachedData('curriculum:crowds', 600, async () => {
        const { rows } = await query(`
            WITH mine AS (
                SELECT s.id, s.total_problems AS total, up.user_id, COUNT(DISTINCT p.id)::int AS solved
                  FROM curriculum_sheets s
                  JOIN curriculum_problems p ON p.sheet_id = s.id
                  JOIN user_progress up ON up.problem_id = (s.contest_id || ':' || p.problem_letter) AND up.status = 'SOLVED'
                  JOIN users u ON u.id = up.user_id AND u.role NOT IN ('mentor', 'instructor', 'owner') ${sideClause(false)}
                 GROUP BY s.id, s.total_problems, up.user_id
            )
            SELECT id, total, solved, COUNT(*)::int AS people FROM mine GROUP BY id, total, solved
        `);
        const crowds: Record<string, SheetCrowd> = {};
        for (const { id, total, solved, people } of rows) {
            const crowd = (crowds[id] ??= { started: 0, finished: 0, solved: [] });
            crowd.started += people;
            if (solved >= Number(total)) crowd.finished += people;
            crowd.solved.push([solved, people]);
        }
        return crowds;
    });
}
