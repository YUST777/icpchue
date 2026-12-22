import { query } from '@/lib/db/db';
import { shownName } from '@/lib/auth/online';
import { formatDisplayName } from '@/lib/names';
import { decryptName } from '@/lib/leaderboard/cohort';
import { codeforcesYear } from './codeforces';

export const RECAP_YEAR = 2026;

export interface Recap {
    year: number;
    name: string;
    solved: number;
    /** How many of them on Codeforces itself. Null when Codeforces did not answer, so they are missing. */
    codeforces: number | null;
    /** Solved problems in each month, January first. */
    months: number[];
    submissions: number;
    accepted: number;
    wrong: number;
    /** Submissions the compiler refused. */
    compile: number;
    /** Lines and characters of code sent this year. */
    lines: number;
    /** Minutes: on problem pages, on recorded session pages, and in live sessions. Problem pages count since October 2026. */
    minutes: { problems: number; recordings: number; live: number };
    /** Submissions on each day of the week, Monday first. */
    week: number[];
    /** Days of the year with a submission or a solve, 0 is January 1. */
    days: number[];
    /** Submissions on each of those days, at least 1. */
    busy: number[];
    longestRun: number;
    /** Submissions in each hour of the day, Cairo time. */
    hours: number[];
    /** The problem that took the most tries before it was accepted. */
    toughest: { title: string; tries: number } | null;
    /** People who solved something on the site this year, and how many of them solved fewer problems. */
    people: number;
    behind: number;
}

/** The longest run of days in a row in a sorted list. */
export function longestRun(days: number[]): number {
    let best = 0, run = 0;
    days.forEach((day, i) => { run = i && day === days[i - 1] + 1 ? run + 1 : 1; best = Math.max(best, run); });
    return best;
}

const inYear = (column: string) => `${column} >= make_timestamptz(${RECAP_YEAR}, 1, 1, 0, 0, 0, 'Africa/Cairo') AND ${column} < make_timestamptz(${RECAP_YEAR + 1}, 1, 1, 0, 0, 0, 'Africa/Cairo')`;
const cairo = (column: string) => `(${column} AT TIME ZONE 'Africa/Cairo')`;

/** Everything sent this year, here ($1) and on Codeforces ($2, as JSON). What the site already imported from Codeforces counts once. */
const CF = `(SELECT * FROM json_to_recordset($2::json) AS c(id bigint, at bigint, contest text, index text, title text, verdict text, solve boolean)
              WHERE NOT EXISTS (SELECT 1 FROM submissions m WHERE m.user_id = $1 AND m.cf_submission_id = c.id))`;
const SENT = `(SELECT submitted_at, verdict, contest_id, TRIM(problem_index) AS problem_index, source_code, NULL AS title FROM submissions WHERE user_id = $1 AND ${inYear('submitted_at')}
               UNION ALL SELECT to_timestamp(c.at), c.verdict, c.contest, c.index, NULL, c.title FROM ${CF} c)`;
const SOLVED = `(SELECT MIN(solved_at) AS solved_at, FALSE AS codeforces FROM user_progress WHERE user_id = $1 AND status = 'SOLVED' AND ${inYear('solved_at')} GROUP BY problem_id
                 UNION ALL SELECT to_timestamp(c.at), TRUE FROM ${CF} c WHERE c.solve
                    AND NOT EXISTS (SELECT 1 FROM submissions m WHERE m.user_id = $1 AND m.contest_id = c.contest AND TRIM(m.problem_index) = c.index AND m.verdict = 'Accepted'))`;

/** A member's year. Null when nothing was solved in it. */
export async function getRecap(userId: number): Promise<Recap | null> {
    const elsewhere = await codeforcesYear(userId, RECAP_YEAR), both = [userId, JSON.stringify(Array.isArray(elsewhere) ? elsewhere : [])];
    const [me, months, tries, days, toughest, place, code, week, time] = await Promise.all([
        query(`SELECT ${shownName()} AS name FROM users u LEFT JOIN applications a ON a.id = u.application_id LEFT JOIN online_members om ON om.user_id = u.id WHERE u.id = $1`, [userId]),
        query(`SELECT EXTRACT(MONTH FROM ${cairo('solved_at')})::int AS month, COUNT(*)::int AS n, COUNT(*) FILTER (WHERE codeforces)::int AS cf FROM ${SOLVED} s GROUP BY 1`, both),
        query(`SELECT EXTRACT(HOUR FROM ${cairo('submitted_at')})::int AS hour, COUNT(*)::int AS n, COUNT(*) FILTER (WHERE verdict = 'Accepted')::int AS ok FROM ${SENT} s GROUP BY 1`, both),
        query(`SELECT EXTRACT(DOY FROM ${cairo('at')})::int - 1 AS day, GREATEST(1, SUM(sent))::int AS n
                 FROM (SELECT submitted_at AS at, 1 AS sent FROM ${SENT} s UNION ALL SELECT solved_at, 0 FROM ${SOLVED} p) d GROUP BY 1 ORDER BY 1`, both),
        query(`SELECT t.tries, t.problem_index, COALESCE(t.title, (SELECT p.title FROM curriculum_problems p WHERE p.contest_id = t.contest_id AND TRIM(p.problem_letter) = t.problem_index LIMIT 1)) AS title
                 FROM (SELECT contest_id, problem_index, MAX(title) AS title, COUNT(*) FILTER (WHERE submitted_at <= first_ok)::int AS tries, MIN(first_ok) AS first_ok
                         FROM (SELECT *, MIN(submitted_at) FILTER (WHERE verdict = 'Accepted') OVER (PARTITION BY contest_id, problem_index) AS first_ok FROM ${SENT} q) s
                        WHERE first_ok IS NOT NULL GROUP BY contest_id, problem_index) t
                ORDER BY t.tries DESC, t.first_ok DESC LIMIT 1`, both),
        query(`WITH solvers AS (
                 SELECT up.user_id, COUNT(DISTINCT up.problem_id) AS n FROM user_progress up JOIN users u ON u.id = up.user_id
                  WHERE up.status = 'SOLVED' AND u.is_shadow_banned IS NOT TRUE AND ${inYear('up.solved_at')}
                    AND EXISTS (SELECT 1 FROM online_members o WHERE o.user_id = u.id) = EXISTS (SELECT 1 FROM online_members o WHERE o.user_id = $1)
                  GROUP BY up.user_id)
               SELECT COUNT(*)::int AS people, COUNT(*) FILTER (WHERE n < (SELECT n FROM solvers WHERE user_id = $1))::int AS behind FROM solvers`, [userId]),
        query(`SELECT COUNT(*) FILTER (WHERE verdict = 'Wrong Answer')::int AS wrong, COUNT(*) FILTER (WHERE verdict = 'Compilation Error')::int AS compile,
                      COALESCE(SUM(LENGTH(source_code) - LENGTH(REPLACE(source_code, E'\\n', '')) + 1), 0)::int AS lines
                 FROM ${SENT} s`, both),
        query(`SELECT EXTRACT(ISODOW FROM ${cairo('submitted_at')})::int AS day, COUNT(*)::int AS n FROM ${SENT} s GROUP BY 1`, both),
        // A problem left open in another tab counts for at most half an hour a visit, the time to write it in your own editor
        query(`SELECT (SELECT COALESCE(SUM(active_seconds + idle_seconds + LEAST(away_seconds, 1800)), 0) / 60 FROM problem_time_sessions WHERE user_id = $1 AND ${inYear('started_at')})::int AS problems,
                      (SELECT COALESCE(SUM(GREATEST(page_seconds, watched_seconds)), 0) / 60 FROM session_watch WHERE user_id = $1 AND ${inYear('last_beat_at')})::int AS recordings,
                      (SELECT COALESCE(SUM(minutes), 0) FROM live_attendance WHERE user_id = $1 AND ${inYear('first_join')})::int AS live`, [userId]),
    ]);
    if (!months.rows.length) return null;

    const perMonth = Array<number>(12).fill(0), perHour = Array<number>(24).fill(0), perDay = Array<number>(7).fill(0);
    for (const row of week.rows) perDay[row.day - 1] = row.n;
    for (const row of months.rows) perMonth[row.month - 1] = row.n;
    for (const row of tries.rows) perHour[row.hour] = row.n;
    const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
    const active = days.rows.map((row) => Number(row.day));
    const hard = toughest.rows[0];
    return {
        year: RECAP_YEAR,
        name: formatDisplayName(decryptName(me.rows[0]?.name ?? null) ?? '') || 'Member',
        solved: sum(perMonth),
        codeforces: elsewhere === 'failed' ? null : sum(months.rows.map((row) => Number(row.cf))),
        months: perMonth,
        submissions: sum(perHour),
        accepted: sum(tries.rows.map((row) => Number(row.ok))),
        wrong: code.rows[0].wrong,
        compile: code.rows[0].compile,
        lines: code.rows[0].lines,
        minutes: time.rows[0],
        week: perDay,
        days: active,
        busy: days.rows.map((row) => Number(row.n)),
        longestRun: longestRun(active),
        hours: perHour,
        toughest: hard?.tries > 1 ? { title: hard.title ?? `Problem ${hard.problem_index}`, tries: hard.tries } : null,
        people: place.rows[0].people,
        behind: place.rows[0].behind,
    };
}
