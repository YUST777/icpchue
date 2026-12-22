import 'server-only';

import crypto from 'crypto';
import { query, withTransaction } from '@/lib/db/db';
import { createAdminClient, findAuthUserByEmail } from '@/lib/supabase/admin';
import { createBlindIndex, encrypt } from '@/lib/security/encryption';
import { invalidateCachePrefix } from '@/lib/cache/cache';
import { cleanName } from '@/lib/auth/online';
import type { GooglePerson } from '@/lib/auth/google';

export type Arrival =
    | { uid: string; userId: number; isNew: boolean }
    /** `horus`: a student without an account, who registers as one. `password`: the email has an account Google cannot vouch for. */
    | { stop: 'horus' | 'password' };

async function find(person: GooglePerson): Promise<Arrival | null> {
    const known = await query<{ id: string; uid: string }>(
        'SELECT u.id, u.supabase_uid AS uid FROM online_members o JOIN users u ON u.id = o.user_id WHERE o.google_sub = $1 AND u.supabase_uid IS NOT NULL', [person.sub]);
    if (known.rows[0]) return { uid: known.rows[0].uid, userId: Number(known.rows[0].id), isNew: false };

    const auth = await findAuthUserByEmail(person.email);
    const same = await query<{ id: string; uid: string | null; sub: string | null }>(
        `SELECT u.id, u.supabase_uid AS uid, o.google_sub AS sub FROM users u LEFT JOIN online_members o ON o.user_id = u.id
          WHERE u.email_blind_index = $1 OR u.supabase_uid = $2 ORDER BY (u.supabase_uid = $2) DESC NULLS LAST LIMIT 1`, [createBlindIndex(person.email), auth?.id ?? null]);
    const account = same.rows[0];
    if (!account) return null;
    // The same Google account can turn up here too: another tab made it a moment after the first look
    const theirs = person.owns || account.sub === person.sub;
    return theirs && account.uid ? { uid: account.uid, userId: Number(account.id), isNew: false } : { stop: 'password' };
}

/** The account of somebody who came back from Google. Makes an online one when they have none. */
export async function arrive(person: GooglePerson): Promise<Arrival> {
    const found = await find(person);
    if (found) return found;
    if (person.email.endsWith('@horus.edu.eg')) return { stop: 'horus' };

    const admin = createAdminClient();
    const attributes = { password: crypto.randomBytes(32).toString('base64url'), email_confirm: true, user_metadata: { icpchue_registration: false, online: true } };
    const made = (await findAuthUserByEmail(person.email)) ? null : (await admin.auth.admin.createUser({ email: person.email, ...attributes })).data.user;
    const uid = made?.id ?? (await findAuthUserByEmail(person.email))?.id;
    if (!uid) throw new Error('login not made');
    // A login without an account is a sign-up nobody finished, or another tab of theirs. Its password may be a stranger's, so it is replaced
    if (!made) {
        const { error } = await admin.auth.admin.updateUserById(uid, attributes);
        if (error) throw error;
    }
    try {
        const userId = await withTransaction(async (client) => {
            const { rows: [user] } = await client.query('INSERT INTO users (email, email_blind_index, supabase_uid) VALUES ($1, $2, $3) RETURNING id', [encrypt(person.email), createBlindIndex(person.email), uid]);
            await client.query('INSERT INTO online_members (user_id, google_sub, display_name) VALUES ($1, $2, $3)', [user.id, person.sub, cleanName(person.name) ?? 'Member']);
            return Number(user.id);
        });
        // They are on the board of the online members right away
        await invalidateCachePrefix('leaderboard:sheets:online');
        return { uid, userId, isNew: true };
    } catch (error) {
        if ((error as { code?: string }).code !== '23505') throw error;
        const again = await find(person);
        if (again) return again;
        throw error;
    }
}
