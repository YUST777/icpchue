import { query } from '@/lib/db/db';
import { getCachedData } from '@/lib/cache/cache';
import { UNCOUNTED_USER_IDS } from '@/lib/achievements/factory';
import { getServerHolderStats, type ServerHolderStats } from '@/lib/achievements/stats-server';

export interface LandingStats {
    problems: number;
    trainees: number;
    submissions: number;
    accepted: number;
    /** Submissions on each of the last 90 days in Cairo, today last. */
    days: number[];
    /** Lines in all the source code members submitted. */
    lines: number;
    /** Hours members spent working on problems on the site. */
    practice: number;
    holders: ServerHolderStats;
}

/** Live numbers for the home page, cached for 10 minutes. Null when the database cannot be reached. */
export async function getLandingStats(): Promise<LandingStats | null> {
    try {
        const [site, holders] = await Promise.all([
            getCachedData('landing:stats:v4', 600, async () => {
                const [totals, podium, days] = await Promise.all([
                    query(
                        `SELECT (SELECT COUNT(*)::int FROM curriculum_problems) AS problems,
                                (SELECT COUNT(DISTINCT student_id)::int FROM mentor_trainees) AS trainees,
                                (SELECT COUNT(*)::int FROM submissions s
                                 JOIN users u ON u.id = s.user_id
                                 WHERE s.submitted_at >= '2025-11-28'
                                   AND u.is_shadow_banned IS NOT TRUE AND u.id <> ALL($1::int[])) AS submissions,
                                (SELECT COUNT(*)::int FROM submissions s
                                 JOIN users u ON u.id = s.user_id
                                 WHERE s.verdict = 'Accepted'
                                   AND u.is_shadow_banned IS NOT TRUE AND u.id <> ALL($1::int[])) AS accepted,
                                (SELECT COALESCE(SUM(length(s.source_code) - length(replace(s.source_code, chr(10), '')) + 1), 0)::int FROM submissions s
                                 JOIN users u ON u.id = s.user_id
                                 WHERE u.is_shadow_banned IS NOT TRUE AND u.id <> ALL($1::int[])) AS lines,
                                (SELECT COALESCE(SUM(p.active_seconds) / 3600, 0)::int FROM problem_time_sessions p
                                 JOIN users u ON u.id = p.user_id
                                 WHERE u.is_shadow_banned IS NOT TRUE AND u.id <> ALL($1::int[])) AS practice`,
                        [UNCOUNTED_USER_IDS]
                    ),
                    // Podium badges are stored once per month; the shelf shows one per place
                    query(
                        `SELECT 'podium-' || right(ua.achievement_id, 1) AS id, COUNT(DISTINCT ua.user_id)::int AS n
                         FROM user_achievements ua JOIN users u ON u.id = ua.user_id
                         WHERE ua.achievement_id LIKE 'podium-%'
                           AND u.is_shadow_banned IS NOT TRUE AND u.id <> ALL($1::int[])
                         GROUP BY 1`,
                        [UNCOUNTED_USER_IDS]
                    ),
                    query(
                        `SELECT day::int AS slot, COUNT(u.id)::int AS n
                         FROM generate_series(0, 89) AS day
                         LEFT JOIN submissions s
                           ON (s.submitted_at AT TIME ZONE 'Africa/Cairo')::date = (NOW() AT TIME ZONE 'Africa/Cairo')::date - (89 - day)
                         LEFT JOIN users u ON u.id = s.user_id AND u.is_shadow_banned IS NOT TRUE AND u.id <> ALL($1::int[])
                         GROUP BY day ORDER BY day`,
                        [UNCOUNTED_USER_IDS]
                    ),
                ]);
                return {
                    problems: totals.rows[0].problems as number,
                    trainees: totals.rows[0].trainees as number,
                    submissions: totals.rows[0].submissions as number,
                    accepted: totals.rows[0].accepted as number,
                    lines: totals.rows[0].lines as number,
                    practice: totals.rows[0].practice as number,
                    days: days.rows.map((row) => row.n as number),
                    podium: Object.fromEntries(podium.rows.map((row) => [row.id, row.n])) as Record<string, number>,
                };
            }),
            getServerHolderStats(),
        ]);
        const { podium, ...totals } = site;
        return { ...totals, holders: { total: holders.total, counts: { ...holders.counts, ...podium } } };
    } catch (error) {
        console.error('[LandingStats]', error instanceof Error ? error.message : error);
        return null;
    }
}
