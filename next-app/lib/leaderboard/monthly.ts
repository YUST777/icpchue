import { query } from '@/lib/db/db';
import { formatDisplayName } from '@/lib/names';
import { grantAchievement } from '@/lib/services/achievements';
import { countryName, shownName, usernameOf } from '@/lib/auth/online';
import { LEVEL_2_USER_IDS, cohortClause, decryptName, ecpcTeamUserIds, publicStudentId } from '@/lib/leaderboard/cohort';

// The Level 0 intake started training in October 2026; earlier months belong to the previous season.
const LEVEL0_MONTHLY_START = '2026-10-01';
const CAIRO = 'Africa/Cairo';

export interface PodiumEntry {
    rank: number;
    userId: number;
    username: string;
    /** What their profile link carries: the username, or the ID. */
    studentId: string | null;
    country?: string;
    solved: number;
}

export interface MonthlyPodium {
    month: string;       // YYYY-MM
    label: string;       // October 2026
    complete: boolean;   // false while the month is still running
    /** Everyone who solved something that month, best first. The first three are the podium. */
    ranking: PodiumEntry[];
}

function monthLabel(month: string): string {
    const [y, m] = month.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, 1)).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

/**
 * Everyone ranked by the distinct problems they solved in each month, among the
 * Level 0 cohort (everyone not on a Level 1 team), or among the online members. Finished months also award a podium badge.
 */
export async function getMonthlyPodiums(online: boolean): Promise<MonthlyPodium[]> {
    const teamIds = await ecpcTeamUserIds();
    const result = await query(
        `SELECT up.user_id AS id,
                to_char(date_trunc('month', up.solved_at AT TIME ZONE '${CAIRO}'), 'YYYY-MM') AS month,
                COUNT(DISTINCT up.problem_id) AS solved,
                MAX(up.solved_at) AS last_solve,
                u.email, u.profile_visibility, u.show_public_profile, ${shownName('up.user_id')} AS name, ${usernameOf('up.user_id')} AS username, a.student_id, om.public_id, om.country
         FROM user_progress up
         JOIN users u ON u.id = up.user_id
         LEFT JOIN applications a ON a.id = u.application_id
         LEFT JOIN online_members om ON om.user_id = u.id
         WHERE up.status = 'SOLVED'
           AND up.solved_at IS NOT NULL
           AND up.solved_at >= ($2::timestamp AT TIME ZONE '${CAIRO}')
           AND (u.is_shadow_banned = FALSE OR u.is_shadow_banned IS NULL)
           AND (u.show_on_sheets_leaderboard = TRUE OR u.show_on_sheets_leaderboard IS NULL)
           ${cohortClause(online ? 'online' : 0)}
         GROUP BY up.user_id, month, u.email, u.profile_visibility, u.show_public_profile, a.name, a.student_id, om.display_name, om.public_id, om.country
         ORDER BY month DESC, solved DESC, last_solve ASC`,
        [teamIds, LEVEL0_MONTHLY_START]
    );

    const currentMonth = (await query(`SELECT to_char(now() AT TIME ZONE '${CAIRO}', 'YYYY-MM') AS m`)).rows[0].m as string;
    const byMonth = new Map<string, PodiumEntry[]>();

    // Always include the running month so the podium resets to zero on the 1st,
    // even before anyone has solved a problem in the new month.
    if (currentMonth >= LEVEL0_MONTHLY_START.slice(0, 7)) {
        byMonth.set(currentMonth, []);
    }

    for (const row of result.rows) {
        if (LEVEL_2_USER_IDS.has(Number(row.id))) continue;
        const list = byMonth.get(row.month) ?? [];
        const isPublic = row.profile_visibility !== 'private' && row.show_public_profile !== false;
        const studentId = isPublic ? row.username ?? row.public_id ?? publicStudentId(row.email, row.student_id) : null;
        const raw = decryptName(row.name);
        list.push({
            rank: list.length + 1,
            userId: Number(row.id),
            username: raw ? formatDisplayName(raw) : 'Member',
            studentId,
            country: countryName(row.country),
            solved: Number(row.solved),
        });
        byMonth.set(row.month, list);
    }

    const podiums: MonthlyPodium[] = [...byMonth.entries()].map(([month, ranking]) => ({
        month,
        label: monthLabel(month),
        complete: month < currentMonth,
        ranking,
    })).sort((a, b) => b.month.localeCompare(a.month));

    // Finished months award their podium badges (idempotent).
    for (const podium of podiums) {
        if (!podium.complete) continue;
        for (const entry of podium.ranking.slice(0, 3)) await grantAchievement(entry.userId, `podium-${podium.month}-${entry.rank}`);
    }
    return podiums;
}
