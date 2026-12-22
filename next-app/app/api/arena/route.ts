import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/auth/auth';
import { getArena, play, readMove } from '@/lib/leaderboard/arena';
import { PRACTICE, practiceArena, practicePlay } from '@/lib/leaderboard/practice';

const fresh = { headers: { 'Cache-Control': 'private, no-store' } };

/** The arena: the running fights and your own place in it. */
export async function GET(req: NextRequest) {
    const user = await verifyAuth(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    try {
        const id = Number(user.id);
        return NextResponse.json(PRACTICE ? practiceArena(id) : await getArena(id), fresh);
    } catch (error) {
        console.error('[Arena] Load failed:', error instanceof Error ? error.message : error);
        return NextResponse.json({ error: 'The arena did not load.' }, { status: 500 });
    }
}

/** Challenge someone, answer, take a challenge back, or give up. */
export async function POST(req: NextRequest) {
    const user = await verifyAuth(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const move = readMove(await req.json().catch(() => null));
    if (!move) return NextResponse.json({ error: 'That did not work. Refresh the page.' }, { status: 400 });
    try {
        const id = Number(user.id);
        const wrong = await (PRACTICE ? practicePlay : play)(id, move);
        if (wrong) return NextResponse.json({ error: wrong }, { status: 409 });
        return NextResponse.json(PRACTICE ? practiceArena(id) : await getArena(id), fresh);
    } catch (error) {
        console.error('[Arena] Move failed:', error instanceof Error ? error.message : error);
        return NextResponse.json({ error: 'That did not work. Try again.' }, { status: 500 });
    }
}
