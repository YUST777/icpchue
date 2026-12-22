import { query } from '@/lib/db/db';
import { createBlindIndex, decrypt } from '@/lib/security/encryption';
import { countryName, isPublicId, isUsername, usernameOf } from '@/lib/auth/online';
import { idOfUsername } from './identity';
import { getCachedData } from '@/lib/cache/cache';
import { formatDisplayName } from '@/lib/names';
import { getAchievementMeta } from '@/lib/achievements/catalog';
import { UNCOUNTED_USER_IDS, SERIAL_CTE, factoryNumber } from '@/lib/achievements/factory';
import { getServerHolderStats } from '@/lib/achievements/stats-server';
import { rarityFromShare, type Rarity } from '@/lib/achievements/rarity';
import { getTrophies } from '@/lib/leaderboard/arena';
import { cleanSocials, toHandle, type SocialLinks } from './socials';

export interface PublicSheetProblem {
    letter: string;
    title: string;
    url: string | null;
}

export interface PublicSheet {
    id: string;
    letter: string;
    name: string;
    levelNumber: number;
    levelName: string;
    solved: number;
    total: number;
    problems: PublicSheetProblem[];
}

export interface PublicAchievement {
    id: string;
    name: string;
    description: string;
    rarity: Rarity;
    share?: number | null;
    earnedAt: string;
    serial?: number;
    factory?: string;
}

export interface PublicProfile {
    /** What the link carries: the username, or the ID of a member without one. */
    studentId: string;
    username: string | null;
    name: string;
    role: string;
    /** Signed up with Google from outside Horus. */
    online: boolean;
    country?: string;
    faculty: string | null;
    studentLevel: string | null;
    joinedAt: string | null;
    picture: string | null;
    codeforces: { handle: string; rating?: number; maxRating?: number; rank?: string } | null;
    leetcode: string | null;
    socials: SocialLinks;
    stats: { solved: number; sheetsStarted: number; sheetsDone: number; currentStreak: number; maxStreak: number; activeDays: number };
    sheets: PublicSheet[];
    achievements: PublicAchievement[];
    /** Their room as they saved it, and what they won in the arena. Flags carry only letters. */
    room: string;
    won: { wins: number; prizes: { sword: number; shield: number; crown: number }; flags: string[] } | null;
}

export type PublicProfileResult =
    | { status: 'ok'; profile: PublicProfile }
    | { status: 'private' }
    | { status: 'not_found' };


const RARITY_ORDER: Record<Rarity, number> = { legendary: 4, epic: 3, rare: 2, common: 1 };

/**
 * Everything the public profile page, its API and its share image show.
 * Profiles flagged for cheating keep their identity but never list solved work.
 */
// The first three digits of a Horus student ID are the intake year
// (824 = 2024 intake). For the 2026/27 year that maps to these levels.
const INTAKE_LEVEL: Record<string, string> = { '824': 'Level 3', '825': 'Level 2', '826': 'Level 1' };
function yearFromStudentId(studentId: string): string | null {
    return INTAKE_LEVEL[studentId.slice(0, 3)] ?? null;
}

/** `handle` is a username or an ID. Links with an ID keep working after someone picks a username. */
export async function getPublicProfile(handle: string): Promise<PublicProfileResult> {
    const asked = handle.toLowerCase();
    const studentId = isPublicId(asked) ? asked : isUsername(asked) ? await idOfUsername(asked) : null;
    if (!studentId) return { status: 'not_found' };

    return getCachedData(`public-profile:v8:${studentId}`, 60, async (): Promise<PublicProfileResult> => {
        const email = `${studentId}@horus.edu.eg`;
        const bi = createBlindIndex(email);
        const columns = `u.id, u.role, u.profile_visibility, u.show_public_profile, u.created_at, u.application_id,
                    u.profile_picture, u.codeforces_data, u.codeforces_handle, u.is_shadow_banned, u.cheating_flags,
                    to_jsonb(u) -> 'social_links' AS social_links,
                    ${usernameOf()} AS username, (SELECT mn.shown_name FROM member_names mn WHERE mn.user_id = u.id) AS shown_name`;
        const userResult = await (studentId[0] === 'g' ? query(
            `SELECT ${columns}, o.display_name, o.country FROM online_members o JOIN users u ON u.id = o.user_id WHERE o.public_id = $1`, [studentId]
        ) : query(
            `SELECT ${columns}
             FROM users u
             LEFT JOIN auth.users au ON au.id = u.supabase_uid
             LEFT JOIN applications a ON a.id = u.application_id
             WHERE u.email_blind_index = $1
                OR lower(au.email) = lower($2)
                OR a.student_id = $3
             ORDER BY (u.email_blind_index = $1 OR lower(au.email) = lower($2)) DESC,
                      (a.student_id = $3) DESC, u.id
             LIMIT 1`,
            [bi, email, studentId]
        ));

        if (userResult.rows.length === 0) return { status: 'not_found' };

        const user = userResult.rows[0];
        if (user.profile_visibility === 'private' || user.show_public_profile === false) return { status: 'private' };

        const appResult = await query(
            'SELECT name, faculty, student_level, leetcode_profile FROM applications WHERE id = $1',
            [user.application_id]
        );
        const application = appResult.rows[0] || {};
        const hideWork = user.is_shadow_banned === true || Number(user.cheating_flags) > 0;

        const [progressResult, streakResult, activeDaysResult, achievementResult, roomResult, trophies] = await Promise.all([
            hideWork ? Promise.resolve({ rows: [] }) : query(
                `SELECT s.id AS sheet_id, s.sheet_letter, s.name AS sheet_name, s.total_problems,
                        l.level_number, l.name AS level_name,
                        p.problem_letter, p.title, p.codeforces_url
                 FROM (SELECT DISTINCT sheet_id, problem_id FROM user_progress
                        WHERE user_id = $1 AND status = 'SOLVED') up
                 JOIN curriculum_sheets s ON s.id::text = up.sheet_id
                 JOIN curriculum_levels l ON l.id = s.level_id
                 JOIN curriculum_problems p ON p.sheet_id = s.id
                      AND p.contest_id || ':' || p.problem_letter = up.problem_id
                 ORDER BY l.level_number, s.sheet_letter, p.problem_letter`,
                [user.id]
            ),
            hideWork ? Promise.resolve({ rows: [] }) : query(
                'SELECT COALESCE(MAX(current_streak) FILTER (WHERE public.is_streak_alive(last_solve_date)), 0) AS current_streak, COALESCE(MAX(max_streak), 0) AS max_streak FROM user_streaks WHERE user_id = $1',
                [user.id]
            ),
            hideWork ? Promise.resolve({ rows: [] }) : query(
                'SELECT COUNT(DISTINCT solve_date) AS days FROM daily_solves WHERE user_id = $1',
                [user.id]
            ),
            query(
                `WITH ${SERIAL_CTE('$2')}
                 SELECT ua.id, ua.achievement_id, ua.earned_at, r.serial
                 FROM user_achievements ua LEFT JOIN ranked r ON r.id = ua.id WHERE ua.user_id = $1`,
                [user.id, UNCOUNTED_USER_IDS]
            ),
            query(`SELECT value FROM user_preferences WHERE user_id = $1 AND key = 'room'`, [user.id]),
            // A profile must open even when the arena does not
            hideWork ? null : getTrophies(Number(user.id)).catch(() => null),
        ]);

        const sheetMap = new Map<string, PublicSheet>();
        for (const row of progressResult.rows) {
            let sheet = sheetMap.get(row.sheet_id);
            if (!sheet) {
                sheet = {
                    id: String(row.sheet_id),
                    letter: row.sheet_letter,
                    name: row.sheet_name,
                    levelNumber: Number(row.level_number),
                    levelName: row.level_name,
                    solved: 0,
                    total: Number(row.total_problems),
                    problems: [],
                };
                sheetMap.set(row.sheet_id, sheet);
            }
            sheet.solved += 1;
            sheet.problems.push({ letter: row.problem_letter, title: row.title, url: row.codeforces_url || null });
        }
        const sheets = [...sheetMap.values()];

        const cf = user.codeforces_data as { handle?: string; rating?: number; maxRating?: number; rank?: string } | null;
        const cfHandle: string | null = user.codeforces_handle || cf?.handle || null;

        let holderStats: { total: number; counts: Record<string, number> } | null = null;
        try {
            holderStats = await getServerHolderStats();
        } catch {
            holderStats = null;
        }

        const achievements: PublicAchievement[] = (achievementResult.rows as { id: number; achievement_id: string; earned_at: string; serial: number | null }[])
            .flatMap(r => {
                const meta = getAchievementMeta(r.achievement_id);
                if (!meta) return [];
                const count = holderStats?.counts[r.achievement_id] ?? 0;
                const share = (holderStats && holderStats.total > 0) ? (count / holderStats.total) * 100 : null;
                const dynamicRarity: Rarity = share !== null ? rarityFromShare(share) : meta.tier;
                return [{
                    id: r.achievement_id,
                    name: meta.name,
                    description: meta.desc,
                    rarity: dynamicRarity,
                    share,
                    earnedAt: new Date(r.earned_at).toISOString(),
                    ...(r.serial != null && !/^podium-/.test(r.achievement_id) ? { serial: r.serial, factory: factoryNumber(r.id) } : {})
                }];
            })
            .sort((a, b) => RARITY_ORDER[b.rarity] - RARITY_ORDER[a.rarity]);

        let name = user.display_name ?? user.shown_name ?? '';
        if (!name) try { name = decrypt(application.name) || ''; } catch { name = ''; }
        let leetcode: string | null = null;
        try { leetcode = decrypt(application.leetcode_profile) || null; } catch { leetcode = null; }

        return {
            status: 'ok',
            profile: {
                studentId: user.username ?? studentId,
                username: user.username ?? null,
                // The browser saves the room, so a crown nobody won is taken off here
                room: String(roomResult.rows[0]?.value ?? '').replace('"crown"', trophies?.prizes.crown ? '"crown"' : '"none"'),
                won: trophies && { wins: trophies.wins, prizes: trophies.prizes, flags: trophies.flags.slice(0, 2).map((f) => f.name.split(' ').slice(0, 2).map((w) => w[0]).join(' ')) },
                name: name ? formatDisplayName(name) : '',
                role: user.role,
                online: Boolean(user.display_name),
                country: countryName(user.country),
                faculty: application.faculty || null,
                studentLevel: yearFromStudentId(studentId) || application.student_level || null,
                joinedAt: user.created_at ? new Date(user.created_at).toISOString() : null,
                picture: user.profile_picture || null,
                codeforces: cfHandle ? { handle: cfHandle, rating: cf?.rating, maxRating: cf?.maxRating, rank: cf?.rank } : null,
                leetcode,
                socials: { ...(leetcode && toHandle(leetcode) ? { leetcode: toHandle(leetcode)! } : {}), ...cleanSocials(user.social_links) },
                stats: {
                    solved: sheets.reduce((n, s) => n + s.solved, 0),
                    sheetsStarted: sheets.length,
                    sheetsDone: sheets.filter(s => s.total > 0 && s.solved >= s.total).length,
                    currentStreak: Number(streakResult.rows[0]?.current_streak || 0),
                    maxStreak: Number(streakResult.rows[0]?.max_streak || 0),
                    activeDays: Number(activeDaysResult.rows[0]?.days || 0),
                },
                sheets,
                achievements,
            },
        };
    });
}
