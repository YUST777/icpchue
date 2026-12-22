import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/auth/auth';
import { rateLimit } from '@/lib/cache/rate-limit';
import { Judge0Token, Judge0SubmissionResult } from '@/lib/types';
import { z } from 'zod';

export const maxDuration = 60;
const JUDGE_POLL_BUDGET_MS = 25_000;

// Primary: optional isolated Lambda runner (LAMBDA_JUDGE_URL + LAMBDA_JUDGE_SECRET).
// Fallback: Judge0 API (defaults to public Judge0 CE at https://ce.judge0.com).
const LAMBDA_JUDGE_URL = process.env.LAMBDA_JUDGE_URL;
const LAMBDA_JUDGE_SECRET = process.env.LAMBDA_JUDGE_SECRET;

const JUDGE0_API_URL = process.env.JUDGE0_API_URL || 'https://ce.judge0.com';
const JUDGE0_AUTH_TOKEN = process.env.JUDGE0_AUTH_TOKEN;
const JUDGE0_RAPIDAPI_KEY = process.env.JUDGE0_RAPIDAPI_KEY;
const JUDGE0_RAPIDAPI_HOST = process.env.JUDGE0_RAPIDAPI_HOST;

function judge0Headers(): Record<string, string> {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (JUDGE0_AUTH_TOKEN) h['X-Judge0-Token'] = JUDGE0_AUTH_TOKEN;
    if (JUDGE0_RAPIDAPI_KEY) h['X-RapidAPI-Key'] = JUDGE0_RAPIDAPI_KEY;
    if (JUDGE0_RAPIDAPI_HOST) h['X-RapidAPI-Host'] = JUDGE0_RAPIDAPI_HOST;
    return h;
}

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

const JUDGE0_LANGUAGE_MAP: Record<string, number> = {
    c: 50,
    cpp: 54,
    cpp17: 54,
    java: 62,
    python: 71,
    python3: 71,
    javascript: 63,
    node: 63,
    csharp: 51,
    kotlin: 78,
    go: 60,
    rust: 73,
};

const COMPILER_OPTIONS: Record<number, string> = {
    50: '-O2',
    54: '-std=c++17 -O2',
    52: '-std=c++17 -O2',
    53: '-std=c++17 -O2',
};

function compareOutputs(expected: string, actual: string): boolean {
    if (!expected.trim()) return true;
    if (!actual) return false;

    const tokensExp = expected.trim().split(/\s+/);
    const tokensAct = actual.trim().split(/\s+/);
    if (tokensExp.length !== tokensAct.length) return false;

    for (let i = 0; i < tokensExp.length; i++) {
        const tExp = tokensExp[i];
        const tAct = tokensAct[i];
        if (tExp === tAct) continue;

        try {
            if (BigInt(tExp) === BigInt(tAct)) continue;
            return false;
        } catch {
            // Fall through to floating-point comparison
        }

        const fExp = parseFloat(tExp);
        const fAct = parseFloat(tAct);
        if (!isNaN(fExp) && !isNaN(fAct) && Math.abs(fExp - fAct) < 1e-5) continue;

        return false;
    }
    return true;
}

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

        // Try Lambda runner first if configured
        if (LAMBDA_JUDGE_URL && LAMBDA_JUDGE_SECRET) {
            try {
                const res = await fetch(LAMBDA_JUDGE_URL, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'X-Judge-Secret': LAMBDA_JUDGE_SECRET },
                    body: JSON.stringify(parsed.data),
                    signal: AbortSignal.timeout(55_000),
                });
                const data = await res.json().catch(() => null);
                if (res.ok && data) return NextResponse.json(data);
            } catch {
                // Fall through to Judge0
            }
        }

        const { sourceCode, language, testCases, timeLimit, memoryLimit } = parsed.data;
        const judgeLanguageId = JUDGE0_LANGUAGE_MAP[language] || 54;
        const compilerOpts = COMPILER_OPTIONS[judgeLanguageId];

        const batchPayload = {
            submissions: testCases.map(tc => ({
                source_code: Buffer.from(sourceCode).toString('base64'),
                language_id: judgeLanguageId,
                stdin: Buffer.from(tc.input).toString('base64'),
                expected_output: Buffer.from(tc.output).toString('base64'),
                cpu_time_limit: (timeLimit || 2000) / 1000,
                memory_limit: (memoryLimit || 256) * 1024,
                ...(compilerOpts && { compiler_options: compilerOpts }),
            })),
        };

        const batchResponse = await fetch(`${JUDGE0_API_URL}/submissions/batch?base64_encoded=true`, {
            method: 'POST',
            headers: judge0Headers(),
            body: JSON.stringify(batchPayload),
            signal: AbortSignal.timeout(15_000),
        });

        if (!batchResponse.ok) {
            return NextResponse.json({ error: 'Judge service temporarily unavailable' }, { status: 503 });
        }

        const batchTokens = await batchResponse.json();
        const validTokens = (Array.isArray(batchTokens) ? batchTokens : []).filter((t: Judge0Token) => t.token);
        if (validTokens.length === 0) {
            return NextResponse.json({ error: 'Failed to submit code for judging' }, { status: 500 });
        }

        const tokenString = validTokens.map((t: Judge0Token) => t.token).join(',');
        let submissions: Judge0SubmissionResult[] = [];
        const pollDeadline = Date.now() + JUDGE_POLL_BUDGET_MS;

        while (Date.now() < pollDeadline) {
            await new Promise(r => setTimeout(r, 1250));

            const resultsResponse = await fetch(
                `${JUDGE0_API_URL}/submissions/batch?tokens=${tokenString}&base64_encoded=true&fields=token,stdout,stderr,status_id,time,memory,compile_output`,
                { headers: judge0Headers(), signal: AbortSignal.timeout(10_000) }
            );
            if (!resultsResponse.ok) continue;

            const pollData = await resultsResponse.json();
            submissions = pollData.submissions || [];
            if (submissions.length === validTokens.length && submissions.every((s: Judge0SubmissionResult) => s.status_id >= 3)) {
                break;
            }
        }

        const results = [];
        let allPassed = true;
        let totalTimeMs = 0;
        let maxMemoryKb = 0;

        for (let i = 0; i < submissions.length; i++) {
            const result = submissions[i];
            const testCase = testCases[i];

            const stdout = result.stdout ? Buffer.from(result.stdout, 'base64').toString('utf-8').trim() : '';
            const stderr = result.stderr ? Buffer.from(result.stderr, 'base64').toString('utf-8') : '';
            const compileOutput = result.compile_output ? Buffer.from(result.compile_output, 'base64').toString('utf-8') : '';

            if (result.time) totalTimeMs += parseFloat(result.time) * 1000;
            if (result.memory && result.memory > maxMemoryKb) maxMemoryKb = result.memory;

            let verdict: string;
            let passed = false;

            switch (result.status_id) {
                case 3:
                    if (compareOutputs(testCase.output, stdout)) {
                        verdict = 'Accepted';
                        passed = true;
                    } else {
                        verdict = 'Wrong Answer';
                        allPassed = false;
                    }
                    break;
                case 4:
                    verdict = 'Wrong Answer';
                    allPassed = false;
                    break;
                case 5:
                    verdict = 'Time Limit Exceeded';
                    allPassed = false;
                    break;
                case 6:
                    verdict = 'Compilation Error';
                    allPassed = false;
                    break;
                case 7:
                case 8:
                case 9:
                case 10:
                case 11:
                case 12:
                case 14:
                    verdict = 'Runtime Error';
                    allPassed = false;
                    break;
                case 13:
                    verdict = 'Internal Error';
                    allPassed = false;
                    break;
                case 1:
                case 2:
                    verdict = 'Judge Timeout';
                    allPassed = false;
                    break;
                default:
                    verdict = 'Unknown';
                    allPassed = false;
            }

            results.push({
                testCase: i + 1,
                verdict,
                passed,
                time: result.time ? `${result.time}s` : null,
                memory: result.memory ? `${Math.round(result.memory)}KB` : null,
                output: stdout,
                expectedOutput: testCase.output,
                actualOutput: stdout,
                ...(verdict === 'Compilation Error' && { compileError: compileOutput }),
                ...(verdict === 'Runtime Error' && { runtimeError: stderr }),
            });
        }

        const finalVerdict = allPassed ? 'Accepted' : results.find(r => !r.passed)?.verdict || 'Unknown';
        const passedCount = results.filter(r => r.passed).length;

        return NextResponse.json({
            success: true,
            verdict: finalVerdict,
            passed: allPassed,
            testsPassed: passedCount,
            totalTests: testCases.length,
            time: `${Math.round(totalTimeMs)}ms`,
            memory: `${Math.round(maxMemoryKb)}KB`,
            results,
        });
    } catch {
        return NextResponse.json({ error: 'Judge service temporarily unavailable' }, { status: 503 });
    }
}
