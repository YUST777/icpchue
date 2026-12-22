import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/auth/auth';
import { query } from '@/lib/db/db';
import { rateLimit } from '@/lib/cache/rate-limit';
import { invalidateCache } from '@/lib/cache/cache';
import { cleanCountry, cleanName } from '@/lib/auth/online';

/** An online member picks the name and the country others see. */
export async function PUT(req: NextRequest) {
    const user = await verifyAuth(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (!user.online) return NextResponse.json({ error: 'Your name comes from your registration.' }, { status: 403 });
    if (!(await rateLimit(`online:${user.id}`, 10, 3600)).success) return NextResponse.json({ error: 'Too many changes. Try again in an hour.' }, { status: 429 });

    const body = await req.json().catch(() => null);
    const name = cleanName(body?.name);
    if (!name) return NextResponse.json({ error: 'Write your name with letters only, 2 to 40 of them.' }, { status: 400 });
    try {
        await query('UPDATE online_members SET display_name = $1, country = $2 WHERE user_id = $3', [name, cleanCountry(body?.country), user.id]);
        await Promise.all([`public-profile:v8:${user.publicId}`, 'leaderboard:sheets:online:v2', 'leaderboard:monthly:online:v1', 'leaderboard:codeforces:online:v1'].map(invalidateCache));
        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('[Online member] save failed:', error instanceof Error ? error.message : error);
        return NextResponse.json({ error: 'That was not saved. Try again.' }, { status: 500 });
    }
}
