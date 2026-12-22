import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db/db';
import { verifyAuth } from '@/lib/auth/auth';
import { hostToReturn, siteOrigin } from '@/lib/auth/google';
import crypto from 'crypto';

const CLIENT_ID = process.env.NEXT_PUBLIC_CF_CLIENT_ID;
const CLIENT_SECRET = process.env.CF_CLIENT_SECRET;

export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const code = searchParams.get('code');
    const error = searchParams.get('error');
    const state = searchParams.get('state');

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://icpchue.com';
    const REDIRECT_URI = `${siteUrl}/api/auth/callback/codeforces`;

    // Back to the host they left from: their login and the state cookie are there. The checks below run on that side
    const origin = siteOrigin(req.nextUrl.origin), back = hostToReturn(origin, state);
    if (back) return NextResponse.redirect(new URL(req.nextUrl.pathname + req.nextUrl.search, back));

    // Validate OAuth state parameter to prevent CSRF
    const storedState = req.cookies.get('cf_oauth_state')?.value;
    if (!state || !storedState || state.length !== storedState.length ||
        !crypto.timingSafeEqual(Buffer.from(state), Buffer.from(storedState))) {
        return NextResponse.redirect(new URL('/login?error=invalid_state', origin));
    }

    // Codeforces is connected to an account, it does not sign anybody in
    const authUser = await verifyAuth(req);
    if (!authUser) return NextResponse.redirect(new URL('/login', origin));

    if (error) {
        return NextResponse.json({ error: 'Codeforces OAuth was cancelled or failed.' }, { status: 400 });
    }

    if (!code || !CLIENT_ID || !CLIENT_SECRET) {
        return NextResponse.json({ error: 'Missing code or credentials' }, { status: 400 });
    }

    try {
        // 1. Exchange Code for Token
        const params = new URLSearchParams();
        params.append('grant_type', 'authorization_code');
        params.append('code', code);
        params.append('client_id', CLIENT_ID);
        params.append('client_secret', CLIENT_SECRET);
        params.append('redirect_uri', REDIRECT_URI);

        const tokenRes = await fetch('https://codeforces.com/oauth/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: params,
        });

        const tokenText = await tokenRes.text();

        let tokenData;
        try {
            tokenData = JSON.parse(tokenText);
        } catch {
            return NextResponse.json({ error: 'Invalid response from Codeforces' }, { status: 500 });
        }

        if (tokenData.error || !tokenRes.ok) {
            console.error('[Codeforces Callback] OAuth error:', tokenData);
            return NextResponse.json({ error: 'Codeforces OAuth Error' }, { status: 400 });
        }

        // 2. Extract Handle from ID Token
        const idToken = tokenData.id_token;
        if (!idToken) {
            return NextResponse.json({ error: 'No id_token returned' }, { status: 400 });
        }

        const [, payload] = idToken.split('.');
        const decoded: any = JSON.parse(Buffer.from(payload, 'base64url').toString());
        const handle = decoded?.handle;

        if (!handle) {
            return NextResponse.json({ error: 'No handle found in id_token' }, { status: 400 });
        }

        // 3. A Codeforces account belongs to one member. They just proved it is theirs, so an online account that only claimed it lets go
        const taken = await query<{ id: string; claimed: boolean }>(
            `SELECT u.id, (u.codeforces_access_token IS NULL AND o.user_id IS NOT NULL) AS claimed FROM users u LEFT JOIN online_members o ON o.user_id = u.id
              WHERE LOWER(u.codeforces_handle) = LOWER($1) AND u.id <> $2`, [handle, authUser.id]);
        const claims = taken.rows.filter((r) => r.claimed).map((r) => r.id);
        if (claims.length) await query('UPDATE users SET codeforces_handle = NULL, codeforces_data = NULL WHERE id = ANY($1::bigint[])', [claims]);
        if (taken.rows.length > claims.length) return NextResponse.redirect(new URL('/dashboard/settings?codeforces=taken', origin));

        await query(
            `UPDATE users 
             SET codeforces_handle = $1, 
                 codeforces_access_token = $2, 
                 codeforces_refresh_token = $3
             WHERE id = $4`,
            [handle, tokenData.access_token, tokenData.refresh_token, authUser.id]
        );

        // Sync to applications table if linked
        if (authUser.applicationId) {
            await query(
                `UPDATE applications SET codeforces_profile = $1 WHERE id = $2`,
                [handle, authUser.applicationId]
            );
        }

        // Perform initial scrape to show stats immediately
        try {
            const { scrapeCodeforces } = await import('@/lib/services/codeforces');
            const codeforcesData = await scrapeCodeforces(handle);
            if (codeforcesData) {
                await query(
                    'UPDATE users SET codeforces_data = $1 WHERE id = $2',
                    [JSON.stringify(codeforcesData), authUser.id]
                );
            }
        } catch (scrapeError) {
            console.error('[Codeforces Callback] Initial scrape failed:', scrapeError);
        }

        // Invalidate profile cache
        const { invalidateCache, invalidateCachePrefix } = await import('@/lib/cache/cache');
        await invalidateCache(`user:${authUser.id}:profile`);
        await invalidateCache(`user:${authUser.id}:dashboard_stats`);
        await invalidateCache(`user:${authUser.id}:roadmap`);
        await invalidateCache(`user:${authUser.id}:curriculum_progress`);
        await invalidateCachePrefix('leaderboard:codeforces:');

        const completionUrl = new URL('/dashboard/settings?codeforces=linked', origin);
        return NextResponse.redirect(completionUrl);

    } catch (e: any) {
        console.error('[Codeforces Callback Error]:', e);
        return NextResponse.json({ error: 'Authentication failed' }, { status: 500 });
    }
}
