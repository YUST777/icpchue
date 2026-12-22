import { query } from '@/lib/db/db';
import { formatDisplayName, ownName, registeredNames } from '@/lib/names';
import { decryptName, publicStudentId } from '@/lib/leaderboard/cohort';

/** What a member can pick, and what they picked. */
export interface Identity { username: string; /** All the names they registered with. Empty when there is nothing to pick. */ names: string[]; name: string }

interface Row { email: string | null; student_id: string | null; public_id: string | null; name: string | null; username: string | null; shown_name: string | null }
const ROW = `SELECT u.email, a.student_id, om.public_id, a.name, mn.username, mn.shown_name FROM users u
    LEFT JOIN applications a ON a.id = u.application_id LEFT JOIN online_members om ON om.user_id = u.id LEFT JOIN member_names mn ON mn.user_id = u.id`;
const idOf = (row?: Row) => (row ? row.public_id ?? publicStudentId(row.email, row.student_id) : null);

/** The id behind a username: a student ID, or an online member's id. */
export const idOfUsername = async (username: string) => idOf((await query<Row>(`${ROW} WHERE mn.username = $1`, [username])).rows[0]);

export async function getIdentity(userId: number): Promise<Identity & { publicId: string | null; usual: string; own: (typed: string) => string | null }> {
    const row = (await query<Row>(`${ROW} WHERE u.id = $1`, [userId])).rows[0];
    // An online member writes their own name, on /welcome
    const raw = row?.public_id ? null : decryptName(row?.name ?? null), names = registeredNames(raw), usual = names.length ? formatDisplayName(raw) : '';
    return { username: row?.username ?? '', names, name: (names.length && row?.shown_name) || usual, publicId: idOf(row), usual, own: (typed) => ownName(raw, typed) };
}
