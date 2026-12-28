import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db/db';
import { createBlindIndex } from '@/lib/security/encryption';
import { getClientIp } from '@/lib/security/request';
import { rateLimit } from '@/lib/cache/rate-limit';
import { getCachedData } from '@/lib/cache/cache';
import { normalizeCfHandle } from '@/lib/codeforces';
import { extractUsername } from '@/lib/services/codeforces';
import {
    fetchCodeforcesProfileStats,
    type CodeforcesProfileStats,
} from '@/lib/services/cf-profile-stats';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

type ProfileCfUserRow = {
    id: number;
    profile_visibility: string | null;
    show_public_profile: boolean | null;
    codeforces_handle: string | null;
    codeforces_data: { handle?: string } | null;
    is_shadow_banned: boolean | null;
    cheating_flags: number | string | null;
};

const CACHE_TTL_SECONDS = 7200; // 2 hours

export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ studentId: string }> },
) {
    const { studentId } = await params;

    if (!/^\d{7,10}$/.test(studentId || '')) {
        return NextResponse.json({ error: 'Invalid student ID' }, { status: 400 });
    }

    const rl = await rateLimit(`profile_cf_stats:${getClientIp(req)}`, 20, 60);
    if (!rl.success) {
        return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }

    try {
        const email = `${studentId}@horus.edu.eg`;
        const bi = createBlindIndex(email);

        const userResult = await query<ProfileCfUserRow>(
            `SELECT u.id, u.profile_visibility, u.show_public_profile,
                    u.codeforces_handle, u.codeforces_data,
                    u.is_shadow_banned, u.cheating_flags
             FROM users u
             LEFT JOIN auth.users au ON au.id = u.supabase_uid
             LEFT JOIN applications a ON a.id = u.application_id
             WHERE u.email_blind_index = $1
                OR lower(au.email) = lower($2)
                OR a.student_id = $3
             ORDER BY (u.email_blind_index = $1 OR lower(au.email) = lower($2)) DESC,
                      (a.student_id = $3) DESC, u.id
             LIMIT 1`,
            [bi, email, studentId],
        );

        if (userResult.rows.length === 0) {
            return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
        }

        const user = userResult.rows[0];
        if (user.profile_visibility === 'private' || user.show_public_profile === false) {
            return NextResponse.json({ error: 'This profile is private' }, { status: 403 });
        }

        const hideWork = user.is_shadow_banned === true || Number(user.cheating_flags) > 0;
        const rawHandle = user.codeforces_handle || user.codeforces_data?.handle || null;
        const handle = rawHandle ? extractUsername(rawHandle, 'codeforces') : null;

        if (hideWork || !handle) {
            return NextResponse.json({ success: true, stats: null });
        }

        const normalizedHandle = normalizeCfHandle(handle);
        if (!normalizedHandle) {
            return NextResponse.json({ success: true, stats: null });
        }

        try {
            const stats = await getCachedData<CodeforcesProfileStats>(
                `cf:profile-stats:v1:${normalizedHandle}`,
                CACHE_TTL_SECONDS,
                () => fetchCodeforcesProfileStats(handle),
            );
            return NextResponse.json({ success: true, stats });
        } catch (cfError) {
            console.warn(
                `[Profile CF Stats] Upstream unavailable for ${normalizedHandle}:`,
                cfError instanceof Error ? cfError.message : cfError,
            );
            return NextResponse.json({ success: true, stats: null, unavailable: true });
        }
    } catch (error) {
        console.error('[Profile CF Stats] Route error:', error);
        return NextResponse.json({ error: 'Server error' }, { status: 500 });
    }
}
