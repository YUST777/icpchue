import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/auth/auth';
import { rateLimit } from '@/lib/cache/rate-limit';
import { query } from '@/lib/db/db';
import { FEEDBACK_TOPIC, MESSAGE_MAX, MOODS } from '@/lib/feedback';

const failed = (error: unknown) => {
    console.error('[Feedback] failed:', error instanceof Error ? error.message : error);
    return NextResponse.json({ error: 'That was not sent. Try again.' }, { status: 500 });
};

/** If this member already answered, on any of their devices. */
export async function GET(req: NextRequest) {
    const user = await verifyAuth(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    try {
        return NextResponse.json({ answered: !!(await query('SELECT 1 FROM feedback WHERE user_id = $1 AND topic = $2', [user.id, FEEDBACK_TOPIC])).rowCount });
    } catch (error) { return failed(error); }
}

export async function POST(req: NextRequest) {
    const user = await verifyAuth(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (!(await rateLimit(`feedback:${user.id}`, 10, 3600)).success) return NextResponse.json({ error: 'Too many messages. Try again in an hour.' }, { status: 429 });
    const body = await req.json().catch(() => null);
    if (!MOODS.includes(body?.mood)) return NextResponse.json({ error: 'Pick how you feel first.' }, { status: 400 });
    const message = typeof body.message === 'string' ? body.message.replaceAll('\0', '').trim() : '';
    if ([...message].length > MESSAGE_MAX) return NextResponse.json({ error: `Keep it under ${MESSAGE_MAX} characters.` }, { status: 400 });
    try {
        await query(
            // The mood is saved first and the message after it, so an answer without a message keeps the one that is there
            `INSERT INTO feedback (user_id, topic, mood, message, page) VALUES ($1, $2, $3, $4, $5)
             ON CONFLICT (user_id, topic) DO UPDATE SET mood = EXCLUDED.mood, message = COALESCE(EXCLUDED.message, feedback.message), page = EXCLUDED.page, created_at = now()`,
            [user.id, FEEDBACK_TOPIC, body.mood, message || null, typeof body.page === 'string' ? body.page.replaceAll('\0', '').slice(0, 200) : null]);
        return NextResponse.json({ success: true });
    } catch (error) { return failed(error); }
}
