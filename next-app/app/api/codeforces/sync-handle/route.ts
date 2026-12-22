import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db/db';
import { verifyAuth } from '@/lib/auth/auth';
import { scrapeCodeforces } from '@/lib/services/codeforces';
import { invalidateCache, invalidateCachePrefix } from '@/lib/cache/cache';
import { rateLimit } from '@/lib/cache/rate-limit';

export async function POST(req: NextRequest) {
    try {
        const authUser = await verifyAuth(req);
        if (!authUser) {
            return NextResponse.json({ error: 'Unauthorized: Please log in to sync your Codeforces handle' }, { status: 401 });
        }

        const userId = authUser.id;
        const rl = await rateLimit(`sync-cf-handle:${userId}`, 15, 60);
        if (!rl.success) {
            return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
        }

        const body = await req.json().catch(() => ({}));
        const rawHandle = String(body.handle || '').trim();

        if (!rawHandle || !/^[A-Za-z0-9_.-]{1,24}$/.test(rawHandle)) {
            return NextResponse.json({ error: 'Invalid Codeforces handle format' }, { status: 400 });
        }

        const userRes = await query(
            'SELECT codeforces_handle, codeforces_data FROM users WHERE id = $1',
            [userId]
        );
        const user = userRes.rows[0];
        if (!user) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        if (user.codeforces_handle?.toLowerCase() !== rawHandle.toLowerCase()) {
            return NextResponse.json({
                error: 'Link or change your handle through Codeforces sign-in.',
                code: 'CODEFORCES_LINK_REQUIRED'
            }, { status: 409 });
        }

        let cfData = user.codeforces_data;
        const lastUpdated = Date.parse(cfData?.lastUpdated ?? '');
        if (cfData?.handle?.toLowerCase() !== rawHandle.toLowerCase()
            || !Number.isFinite(lastUpdated)
            || Date.now() - lastUpdated > 2 * 60 * 60 * 1000) {
            cfData = await scrapeCodeforces(rawHandle);
            if (!cfData) {
                return NextResponse.json({ error: 'Failed to refresh Codeforces data' }, { status: 502 });
            }

            const update = await query(
                'UPDATE users SET codeforces_data = $1, updated_at = NOW() WHERE id = $2 AND codeforces_handle = $3',
                [JSON.stringify(cfData), userId, user.codeforces_handle]
            );
            if (update.rowCount === 0) {
                return NextResponse.json({ error: 'Codeforces link changed during refresh' }, { status: 409 });
            }
        }

        // Invalidate caches
        await Promise.all([
            invalidateCache(`user:${userId}:profile`),
            invalidateCachePrefix('leaderboard:codeforces:')
        ]);

        return NextResponse.json({
            success: true,
            handle: rawHandle,
            rating: cfData?.rating || 0,
            rank: cfData?.rank || 'unrated',
            maxRating: cfData?.maxRating || 0,
            synced: true
        });

    } catch (error: any) {
        console.error('[SyncHandle Route Error]', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
