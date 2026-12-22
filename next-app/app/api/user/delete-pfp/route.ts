import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/auth/auth';
import { query } from '@/lib/db/db';
import { rateLimit } from '@/lib/cache/rate-limit';
import { createAdminClient } from '@/lib/supabase/admin';

const PFPS_BUCKET = 'pfps';

function extractBucketObjectPath(pfp: string): string | null {
    const marker = `/storage/v1/object/public/${PFPS_BUCKET}/`;
    const idx = pfp.indexOf(marker);
    if (idx !== -1) return pfp.slice(idx + marker.length);
    return null;
}

export async function DELETE(request: NextRequest) {
    try {
        // Verify authentication
        const authUser = await verifyAuth(request);
        if (!authUser) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const userId = authUser.id;

        // Rate limit: 10 per 60s
        const ratelimit = await rateLimit(`pfp_delete:${userId}`, 10, 60);
        if (!ratelimit.success) {
            return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
        }

        // Get current profile picture
        const result = await query(
            'SELECT profile_picture FROM users WHERE id = $1',
            [userId]
        );

        const currentPfp = result.rows[0]?.profile_picture as string | null | undefined;

        if (!currentPfp) {
            return NextResponse.json({ error: 'No profile picture to delete' }, { status: 404 });
        }

        const objectPath = extractBucketObjectPath(currentPfp);
        if (objectPath) {
            try {
                const admin = createAdminClient();
                await admin.storage.from(PFPS_BUCKET).remove([objectPath]);
            } catch {
                // Continue clearing DB column even if storage cleanup fails
            }
        }

        // Update database
        await query(
            'UPDATE users SET profile_picture = NULL WHERE id = $1',
            [userId]
        );

        return NextResponse.json({ success: true, message: 'Profile picture deleted' });
    } catch {
        return NextResponse.json({ error: 'Server error' }, { status: 500 });
    }
}
