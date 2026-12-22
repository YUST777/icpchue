import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/auth/auth';
import { getCachedData } from '@/lib/cache/cache';
import { getMonthlyPodiums } from '@/lib/leaderboard/monthly';

export async function GET(req: NextRequest) {
    // Names and student IDs: members only, never the open internet.
    const user = await verifyAuth(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    try {
        const podiums = await getCachedData(user.online ? 'leaderboard:monthly:online:v1' : 'leaderboard:monthly:level0:v7', 600, () => getMonthlyPodiums(user.online));
        return NextResponse.json({ success: true, months: podiums }, { headers: { 'Cache-Control': 'private, max-age=60' } });
    } catch (error) {
        console.error('[MonthlyLeaderboard] Error:', error);
        return NextResponse.json({ success: false, months: [] }, { status: 500 });
    }
}
