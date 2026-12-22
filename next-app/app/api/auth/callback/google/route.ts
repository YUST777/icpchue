import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { createServerClient } from '@supabase/ssr';
import { query } from '@/lib/db/db';
import { rateLimit } from '@/lib/cache/rate-limit';
import { getClientIp } from '@/lib/security/request';
import { createAdminClient } from '@/lib/supabase/admin';
import { askGoogle, GOOGLE_CALLBACK, GOOGLE_COOKIE, googleReady, safePath, siteOrigin, type Trip } from '@/lib/auth/google';
import { arrive } from '@/lib/auth/online-account';
import { ACHIEVEMENTS, grantAchievement } from '@/lib/services/achievements';

const same = (a: string, b: string) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Google sends people back here. It signs them in, and makes their account the first time. */
export async function GET(req: NextRequest) {
    const origin = siteOrigin(req.nextUrl.origin);
    const go = (path: string) => {
        const response = NextResponse.redirect(new URL(path, origin));
        response.headers.set('Cache-Control', 'no-store');
        response.cookies.set(GOOGLE_COOKIE, '', { maxAge: 0, path: GOOGLE_CALLBACK });
        return response;
    };
    const params = req.nextUrl.searchParams, code = params.get('code');
    if (!googleReady) return go('/login?error=google_off');
    if (params.get('error')) return go('/login'); // they pressed cancel at Google

    let trip: Trip | null = null;
    try { trip = JSON.parse(req.cookies.get(GOOGLE_COOKIE)?.value ?? ''); } catch { /* no trip started here */ }
    if (!code || typeof trip?.state !== 'string' || !same(params.get('state') ?? '', trip.state)) return go('/login?error=google_failed');

    try {
        // A whole campus can share one address, so this only stops a flood
        if (!(await rateLimit(`google:${getClientIp(req)}`, 300, 3600)).success) return go('/login?error=google_busy');

        const account = await arrive(await askGoogle(code, trip, origin));
        if ('stop' in account) return go(account.stop === 'horus' ? '/register?from=google' : '/login?error=use_password');

        const admin = createAdminClient().auth.admin;
        const { data: login } = await admin.getUserById(account.uid);
        const { data: link, error } = await admin.generateLink({ type: 'magiclink', email: login.user?.email ?? '' });
        if (error) throw error;

        const response = go(account.isNew ? '/welcome' : safePath(trip.to));
        const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
            cookies: { getAll: () => req.cookies.getAll(), setAll: (list) => list.forEach(({ name, value, options }) => response.cookies.set(name, value, options)) },
        });
        const { error: refused } = await supabase.auth.verifyOtp({ token_hash: link.properties.hashed_token, type: 'magiclink' });
        if (refused) throw refused;

        await query('UPDATE users SET last_login_at = NOW() WHERE id = $1', [account.userId]);
        if (account.isNew) await grantAchievement(account.userId, ACHIEVEMENTS.WELCOME);
        return response;
    } catch (error) {
        console.error('[Google sign-in]', error instanceof Error ? error.message : error);
        return go('/login?error=google_failed');
    }
}
