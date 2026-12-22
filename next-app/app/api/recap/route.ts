import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/auth/auth';
import { getRecap } from '@/lib/recap/recap';

/** Your own year. Nobody can ask for another member's. */
export async function GET(req: NextRequest) {
    const user = await verifyAuth(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    try {
        return NextResponse.json({ recap: await getRecap(Number(user.id)) }, { headers: { 'Cache-Control': 'private, max-age=300' } });
    } catch (error) {
        console.error('[Recap] Load failed:', error instanceof Error ? error.message : error);
        return NextResponse.json({ error: 'The recap did not load.' }, { status: 500 });
    }
}
