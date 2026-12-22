import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/auth/auth';
import { usernameProblem } from '@/lib/auth/online';
import { invalidateCache, invalidateCachePrefix } from '@/lib/cache/cache';
import { rateLimit } from '@/lib/cache/rate-limit';
import { query } from '@/lib/db/db';
import { getIdentity } from '@/lib/profile/identity';

const failed = (error: unknown) => {
    console.error('[Identity] failed:', error instanceof Error ? error.message : error);
    return NextResponse.json({ error: 'That did not work. Try again.' }, { status: 500 });
};

export async function GET(req: NextRequest) {
    const user = await verifyAuth(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    try {
        const { username, names, name } = await getIdentity(user.id);
        return NextResponse.json({ username, names, name });
    } catch (error) { return failed(error); }
}

/** Saves the username and the shown name together. An empty username brings the ID back. */
export async function PUT(req: NextRequest) {
    const user = await verifyAuth(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (!(await rateLimit(`identity:${user.id}`, 10, 3600)).success) return NextResponse.json({ error: 'Too many changes. Try again in an hour.' }, { status: 429 });

    const body = await req.json().catch(() => null);
    if (typeof body?.username !== 'string') return NextResponse.json({ error: 'Write a username.' }, { status: 400 });
    const username = body.username.trim().replace(/^@/, '').toLowerCase();
    try {
        const now = await getIdentity(user.id);
        // Someone who already has it keeps it, even when the rules change
        const problem = username && username !== now.username ? usernameProblem(username) : null;
        if (problem) return NextResponse.json({ error: problem }, { status: 400 });
        // Only names from their own registration, so nobody can call themselves someone else
        const name = now.names.length && typeof body.name === 'string' && body.name.length <= 80 ? now.own(body.name) : null;
        if (now.names.length && !name) return NextResponse.json({ field: 'name', error: `Write two or three of your own names in this order: ${now.names.join(', ')}. Start with ${now.names[0]}.` }, { status: 400 });

        await query(
            `INSERT INTO member_names (user_id, username, shown_name) VALUES ($1, $2, $3)
             ON CONFLICT (user_id) DO UPDATE SET username = EXCLUDED.username, shown_name = EXCLUDED.shown_name, updated_at = now()`,
            [user.id, username || null, name && name !== now.usual ? name : null]);
        await Promise.all([
            invalidateCache(`public-profile:v8:${user.publicId}`), now.publicId && invalidateCache(`public-profile:v8:${now.publicId}`),
            ...['leaderboard:sheets:', 'leaderboard:monthly:', 'leaderboard:codeforces:'].map(invalidateCachePrefix),
        ]);
        return NextResponse.json({ success: true, username, name: name ?? '' });
    } catch (error) {
        if ((error as { code?: string }).code === '23505') return NextResponse.json({ error: `@${username} is taken. Try another one.` }, { status: 409 });
        return failed(error);
    }
}
