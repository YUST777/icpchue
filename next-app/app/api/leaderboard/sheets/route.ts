import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db/db';
import { verifyAuth, type AuthUser } from '@/lib/auth/auth';
import { getCachedData } from '@/lib/cache/cache';
import { countryName, shownName, usernameOf } from '@/lib/auth/online';
import { formatDisplayName } from '@/lib/names';
import { type Board, LEVEL_2_USER_IDS, cohortClause, decryptName, ecpcTeamUserIds, publicStudentId } from '@/lib/leaderboard/cohort';

export async function GET(req: NextRequest) {
    try {
        let currentUser: AuthUser | null = null;
        let isShadowBanned = false;

        try {
            currentUser = await verifyAuth(req);
            if (currentUser) {
                const userCheck = await query(
                    `SELECT is_shadow_banned FROM users WHERE id = $1`,
                    [currentUser.id]
                );
                isShadowBanned = userCheck.rows[0]?.is_shadow_banned === true;
            }
        } catch {
            // Unauthenticated
        }

        // Members only: the list carries names and student IDs.
        if (!currentUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        // Everyone sees their own side. Only staff can look at the online board from the Horus side
        const asked = req.nextUrl.searchParams.get('level');
        const staff = currentUser.role === 'owner' || currentUser.role === 'instructor';
        const board: Board = currentUser.online || (asked === 'online' && staff) ? 'online' : asked === '1' ? 1 : 0;

        // Cache the shared view for 10 minutes
        if (isShadowBanned) {
            const data = await fetchLeaderboard(true, board);
            return NextResponse.json(data);
        }

        const data = await getCachedData(board === 'online' ? 'leaderboard:sheets:online:v2' : `leaderboard:sheets:public:v11:level${board}`, 600, async () => {
            return await fetchLeaderboard(false, board);
        });

        return NextResponse.json(data);

    } catch (error) {
        console.error('[SheetsLeaderboard] Error:', error);
        return NextResponse.json({
            success: false,
            leaderboard: [],
            error: 'Failed to fetch leaderboard'
        }, { status: 500 });
    }
}

async function fetchLeaderboard(isShadowBanned: boolean, board: Board) {
    const params = [await ecpcTeamUserIds()];
    const shadowBanClause = isShadowBanned
        ? ''
        : 'AND (u.is_shadow_banned = FALSE OR u.is_shadow_banned IS NULL)';

    // Every online member is on their board from the first day. The Horus boards start with the first solve
    const all = board === 'online';
    const queryStr = `
        SELECT 
            u.id,
            u.email,
            u.profile_visibility,
            u.show_public_profile,
            u.is_shadow_banned,
            ${shownName()} AS name,
            ${usernameOf()} AS username,
            a.student_id,
            om.public_id,
            om.country,
            uss.distinct_solved AS solved_count,
            uss.total_accepted AS accepted_count,
            uss.total_submissions
        FROM users u
        ${all ? 'LEFT' : 'INNER'} JOIN user_solve_stats uss ON u.id = uss.user_id AND uss.season_year = (SELECT year FROM seasons WHERE is_current LIMIT 1)
        LEFT JOIN applications a ON u.application_id = a.id
        LEFT JOIN online_members om ON om.user_id = u.id
        WHERE ${all ? 'TRUE' : 'uss.distinct_solved > 0'}
          ${cohortClause(board)}
          AND (
            u.is_shadow_banned = TRUE 
            OR u.show_on_sheets_leaderboard = TRUE 
            OR u.show_on_sheets_leaderboard IS NULL
          )
          ${shadowBanClause}
        ORDER BY COALESCE(uss.distinct_solved, 0) DESC, uss.total_submissions ASC, uss.last_solve_at ASC, u.id
        LIMIT 200
    `;

    const result = await query(queryStr, params);

    const leaderboard = result.rows
        .filter((row: { id: string | number }) => !LEVEL_2_USER_IDS.has(Number(row.id)))
        .map((row: any) => {
            const rawName = decryptName(row.name);
            const displayName = rawName ? formatDisplayName(rawName) : 'Member';

            const isPublic = row.profile_visibility !== 'private' && row.show_public_profile !== false;
            const studentId = isPublic ? row.username ?? row.public_id ?? publicStudentId(row.email, row.student_id) : null;

            return {
                userId: row.id,
                username: displayName,
                studentId,
                country: countryName(row.country),
                solvedCount: parseInt(row.solved_count) || 0,
                totalSubmissions: parseInt(row.total_submissions) || 0,
                acceptedCount: parseInt(row.accepted_count) || 0,
            };
        });

    return {
        success: true,
        leaderboard
    };
}
