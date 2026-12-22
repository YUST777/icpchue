import { NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { query } from '@/lib/db';
import crypto from 'crypto';

export interface AuthUser {
    id: number;
    email: string;
    applicationId?: number;
    role?: string;
    /** Signed up with Google from outside Horus (lib/auth/online.ts). */
    online: boolean;
    /** The id in their profile link. */
    publicId: string;
}

function createSupabaseFromRequest(req: NextRequest) {
    return createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll() {
                    return req.cookies.getAll();
                },
                setAll() {
                    // API routes are read-only for cookies here; 
                    // cookie writes happen in middleware and route responses
                },
            },
        }
    );
}

// ── In-Memory Auth Cache to prevent Supabase API exhaustion during polling ──
// Submissions poll every 2s. Hitting Supabase Auth API + PostgreSQL every 2s exhausts 
// Node.js sockets and DB connection pools. Note: Next.js 'standalone' keeps module state.
// Keep role revocations effective quickly. A long auth cache window would let
// a demoted mentor/admin retain privileged API access after logout/role change.
const CACHE_TTL_MS = 30 * 1000;
const MAX_CACHE_SIZE = 500; // Prevent unbounded growth
const authCache = new Map<string, { user: AuthUser; expiresAt: number }>();

// Cleanup stale entries every 5 mins
setInterval(() => {
    const now = Date.now();
    for (const [key, val] of authCache.entries()) {
        if (val.expiresAt < now) authCache.delete(key);
    }
}, 5 * 60 * 1000);

/**
 * Verify a request's Supabase session and return the application user.
 * Returns the same shape as the old JWT-based verifyAuth so all routes work unchanged.
 */
export async function verifyAuth(req: NextRequest): Promise<AuthUser | null> {
    try {
        // Build a cache key from Supabase auth cookies
        const allCookies = req.cookies.getAll();
        const authCookies = allCookies
            .filter(c => c.name.includes('sb-') && c.name.includes('-auth-token'))
            .sort((a, b) => a.name.localeCompare(b.name));
        
        // If there are no auth cookies, user is definitely not logged in
        if (authCookies.length === 0) return null;

        // Create a short hash key instead of storing full cookie values
        const rawKey = authCookies.map(c => c.value).join('');
        const cacheKey = crypto.createHash('sha256').update(rawKey).digest('hex').slice(0, 32);
        
        // Check cache first
        const cached = authCache.get(cacheKey);
        if (cached && cached.expiresAt > Date.now()) {
            return cached.user;
        }

        const supabase = createSupabaseFromRequest(req);
        const { data: { user: authUser }, error } = await supabase.auth.getUser();

        if (error || !authUser) return null;

        const result = await query(
            `SELECT u.id, u.email, u.application_id, u.role, o.public_id FROM users u LEFT JOIN online_members o ON o.user_id = u.id
              WHERE u.supabase_uid = $1`,
            [authUser.id]
        );

        if (result.rows.length === 0) return null;

        const userRow = result.rows[0];
        const user: AuthUser = {
            id: Number(userRow.id),
            email: authUser.email || '',
            applicationId: userRow.application_id ? Number(userRow.application_id) : undefined,
            role: userRow.role || 'trainee',
            online: Boolean(userRow.public_id),
            publicId: userRow.public_id || (authUser.email || '').split('@')[0],
        };

        // Save to cache (with size limit)
        if (authCache.size >= MAX_CACHE_SIZE) {
            // Evict oldest entry
            const firstKey = authCache.keys().next().value;
            if (firstKey) authCache.delete(firstKey);
        }
        authCache.set(cacheKey, { user, expiresAt: Date.now() + CACHE_TTL_MS });

        return user;
    } catch (err) {
        console.error('[Auth] verifyAuth error:', err);
        return null;
    }
}

/**
 * Verify admin access: Supabase session + DB role check.
 */
export async function verifyAdmin(req: NextRequest): Promise<AuthUser | null> {
    const user = await verifyAuth(req);
    if (!user) return null;

    const role = user.role;
    if (role !== 'owner' && role !== 'instructor') {
        console.warn(`[Admin] User ${user.id} has insufficient role: ${role}`);
        return null;
    }
    return user;
}

/**
 * Verify mentor access: Supabase session + DB role check.
 * Permitted roles: 'mentor', 'instructor', 'owner'.
 */
export async function verifyMentor(req: NextRequest): Promise<AuthUser | null> {
    const user = await verifyAuth(req);
    if (!user) return null;

    const role = user.role;
    if (role !== 'owner' && role !== 'instructor' && role !== 'mentor') {
        console.warn(`[Mentor] User ${user.id} has insufficient role: ${role}`);
        return null;
    }
    return user;
}
