import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/auth/auth';
import { rateLimit } from '@/lib/cache/rate-limit';
import { z } from 'zod';

export const maxDuration = 60;

// Code runs in an isolated AWS Lambda (see LAMBDA_JUDGE_URL); this route only authenticates and forwards.
const LAMBDA_JUDGE_URL = process.env.LAMBDA_JUDGE_URL;
const LAMBDA_JUDGE_SECRET = process.env.LAMBDA_JUDGE_SECRET;

const RequestSchema = z.object({
    sourceCode: z.string().min(1).max(64 * 1024),
    language: z.string().max(20).optional().default('cpp'),
    testCases: z.array(z.object({
        input: z.string().max(100000),
        output: z.string().max(100000),
    })).min(1).max(20),
    timeLimit: z.number().min(100).max(10000).optional().default(2000),
    memoryLimit: z.number().min(16).max(512).optional().default(256),
});

export async function POST(req: NextRequest) {
    try {
        const user = await verifyAuth(req);
        if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const ratelimit = await rateLimit(`judge_test:${user.id}`, 10, 60);
        if (!ratelimit.success) return NextResponse.json({ error: 'Too many requests' }, { status: 429 });

        const parsed = RequestSchema.safeParse(await req.json());
        if (!parsed.success) {
            return NextResponse.json({ error: 'Invalid request', details: parsed.error.issues.map(i => i.message).join(', ') }, { status: 400 });
        }

        if (!LAMBDA_JUDGE_URL || !LAMBDA_JUDGE_SECRET) {
            return NextResponse.json({ error: 'Judge service not configured' }, { status: 503 });
        }

        const res = await fetch(LAMBDA_JUDGE_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-Judge-Secret': LAMBDA_JUDGE_SECRET },
            body: JSON.stringify(parsed.data),
            signal: AbortSignal.timeout(55_000),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data) {
            return NextResponse.json({ error: 'Judge service temporarily unavailable' }, { status: 503 });
        }
        return NextResponse.json(data);
    } catch {
        return NextResponse.json({ error: 'Judge service temporarily unavailable' }, { status: 503 });
    }
}
