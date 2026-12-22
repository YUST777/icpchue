import { query } from '@/lib/db/db';
import { getCachedData } from '@/lib/cache/cache';
import { decrypt, createBlindIndex } from '@/lib/security/encryption';
import { sideClause } from '@/lib/auth/online';

/**
 * Detect if a string looks like encrypted data (any of the 3 formats):
 * - Legacy CryptoJS: starts with "U2FsdGVk"
 * - Legacy GCM: starts with "aes256gcm:"
 * - Cryptr (hex): long hex-only string (64+ chars)
 */
export function isEncrypted(value: string): boolean {
    if (value.startsWith('U2FsdGVk')) return true;
    if (value.startsWith('aes256gcm:')) return true;
    // Cryptr outputs hex strings, typically 64+ chars with only hex characters
    if (value.length >= 64 && /^[0-9a-f]+$/i.test(value)) return true;
    return false;
}

/**
 * Try to decrypt a name, falling back to null if decryption fails.
 */
export function decryptName(name: string | null): string | null {
    if (!name) return null;
    if (!isEncrypted(name)) return name;
    return decrypt(name);
}

export type Level = 0 | 1;
/** Online members have one board of their own. */
export type Board = Level | 'online';

// Students who are past Level 1 (Level 2 training) and so rank on neither board.
// Comma-separated user ids in LEVEL_2_USER_IDS.
export const LEVEL_2_USER_IDS = new Set<number>(
    (process.env.LEVEL_2_USER_IDS ?? '').split(',').map(s => Number(s.trim())).filter(n => Number.isInteger(n) && n > 0)
);

/**
 * Level 0: every member who is not on a Level 1 team (and not Level 2).
 * Level 1: the students who entered the ECPC qualification as a team (/team).
 * $1 is the list from ecpcTeamUserIds.
 */
export function cohortClause(board: Board): string {
    if (board !== 1) return `AND NOT (u.id = ANY($1::bigint[])) ${sideClause(board === 'online')}`;
    return 'AND u.id = ANY($1::bigint[])';
}

/** Account ids of everyone listed on a registered ECPC team (student ID or ICPC HUE email). */
export async function ecpcTeamUserIds(): Promise<number[]> {
    return getCachedData('ecpc:team:user_ids:v3', 600, async () => {
        const teams = await query(
            `SELECT member1_student_id, member2_student_id, member3_student_id,
                    member1_icpc_email, member2_icpc_email, member3_icpc_email
             FROM team_registrations
             WHERE season_year = (SELECT year FROM seasons WHERE is_current LIMIT 1)`
        );
        const emails = new Set<string>();
        for (const row of teams.rows) {
            for (const n of [1, 2, 3]) {
                const studentId = (safeDecrypt(row[`member${n}_student_id`]) || '').replace(/\D/g, '');
                if (studentId) emails.add(`${studentId}@horus.edu.eg`);
                const icpcEmail = (safeDecrypt(row[`member${n}_icpc_email`]) || '').trim().toLowerCase();
                if (icpcEmail) emails.add(icpcEmail);
            }
        }
        if (emails.size === 0) return [];

        const blindIndexes = [...emails].map(e => createBlindIndex(e)).filter((h): h is string => Boolean(h));
        const matched = await query(`SELECT u.id FROM users u WHERE u.email_blind_index = ANY($1::text[]) ${sideClause(false)}`, [blindIndexes]);
        return matched.rows.map((r: { id: string }) => Number(r.id));
    });
}

export function safeDecrypt(value: string | null): string | null {
    if (!value) return null;
    try { return decrypt(value); } catch { return value; }
}

/**
 * The student ID a leaderboard row links to. The verified login email wins: application
 * IDs are typed by hand (typos, IDs shared by two accounts), and the profile lookup
 * resolves the same way, so a link always opens the member it was drawn for.
 */
export function publicStudentId(encryptedEmail: string | null, applicationStudentId: unknown): string | null {
    const local = (safeDecrypt(encryptedEmail) || '').split('@')[0];
    if (/^\d{7,10}$/.test(local)) return local;
    const app = String(applicationStudentId ?? '');
    return /^\d{7,10}$/.test(app) ? app : null;
}

