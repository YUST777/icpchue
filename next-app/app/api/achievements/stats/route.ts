import { NextResponse } from 'next/server';
import { getServerHolderStats } from '@/lib/achievements/stats-server';

/** How many members hold each badge, out of all members. Cached for 10 minutes. */
export async function GET() {
    try {
        const data = await getServerHolderStats();
        return NextResponse.json(data, {
            headers: { 'Cache-Control': 'public, max-age=120, s-maxage=600, stale-while-revalidate=3600' }
        });
    } catch {
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
