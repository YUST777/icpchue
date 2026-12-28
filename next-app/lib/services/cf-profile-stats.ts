export interface CfHeatmapPoint {
    date: string;
    count: number;
}

export interface CfDifficultyBucket {
    rating: number;
    count: number;
}

export interface CfTagStat {
    tag: string;
    count: number;
    percent: number;
}

export interface CfRatingPoint {
    contestId: number;
    contestName: string;
    rank: number;
    oldRating: number;
    newRating: number;
    delta: number;
    date: string;
}

export interface CfMilestone {
    id: string;
    title: string;
    subtitle: string;
    category: 'solved' | 'contests' | 'streak' | 'difficulty';
    unlocked: boolean;
    current: number;
    target: number;
}

export interface CodeforcesProfileStats {
    handle: string;
    totalSolved: number;
    totalSubmissions: number;
    acceptanceRate: number;
    contestsCount: number;
    bestRank: number | null;
    maxRatingGain: number | null;
    maxProblemRating: number | null;
    currentStreak: number;
    maxStreak: number;
    activeDays: number;
    heatmap: CfHeatmapPoint[];
    difficultyDistribution: CfDifficultyBucket[];
    topTags: CfTagStat[];
    ratingHistory: CfRatingPoint[];
    milestones: CfMilestone[];
    fetchedAt: string;
}

interface RawCfProblem {
    contestId?: number;
    index: string;
    name: string;
    rating?: number;
    tags?: string[];
}

interface RawCfSubmission {
    id: number;
    creationTimeSeconds: number;
    problem: RawCfProblem;
    verdict?: string;
}

interface RawCfRatingChange {
    contestId: number;
    contestName: string;
    rank: number;
    ratingUpdateTimeSeconds: number;
    oldRating: number;
    newRating: number;
}

interface CfApiEnvelope<T> {
    status: string;
    comment?: string;
    result?: T;
}

const CF_API_BASE = 'https://codeforces.com/api';
const REQUEST_TIMEOUT_MS = 12_000;
const SEQUENTIAL_GAP_MS = 500;
const RETRY_DELAY_MS = 1_500;
const MAX_DIFFICULTY_BUCKET = 2400;
const MIN_DIFFICULTY_BUCKET = 800;

const cairoDateFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
});

function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function toCairoDateString(date: Date): string {
    const parts = cairoDateFormatter.formatToParts(date);
    let year = '';
    let month = '';
    let day = '';
    for (const part of parts) {
        if (part.type === 'year') year = part.value;
        else if (part.type === 'month') month = part.value;
        else if (part.type === 'day') day = part.value;
    }
    return `${year}-${month}-${day}`;
}

function dateStringToDayIndex(dateStr: string): number {
    const [yearStr, monthStr, dayStr] = dateStr.split('-');
    return Math.floor(Date.UTC(Number(yearStr), Number(monthStr) - 1, Number(dayStr)) / 86_400_000);
}

function isRetryableStatus(status: number): boolean {
    return status === 429 || status === 503;
}

async function fetchCfEndpoint<T>(url: string): Promise<T> {
    let lastError: Error = new Error('Codeforces API request failed');

    for (let attempt = 0; attempt < 2; attempt++) {
        if (attempt > 0) {
            await sleep(RETRY_DELAY_MS);
        }

        try {
            const res = await fetch(url, {
                cache: 'no-store',
                signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
                headers: {
                    Accept: 'application/json',
                    'User-Agent': 'ICPCHUE/1.0 (Profile Codeforces Insights)',
                },
            });

            if (isRetryableStatus(res.status)) {
                lastError = new Error(`Codeforces API HTTP ${res.status}`);
                continue;
            }

            const payload = (await res.json().catch(() => null)) as CfApiEnvelope<T> | null;
            const comment = payload?.comment || `Codeforces API HTTP ${res.status}`;

            if (!res.ok) {
                if (/call limit exceeded/i.test(comment) && attempt === 0) {
                    lastError = new Error(comment);
                    continue;
                }
                throw new Error(comment);
            }

            if (!payload || payload.status !== 'OK' || !Array.isArray(payload.result)) {
                if (/call limit exceeded/i.test(comment) && attempt === 0) {
                    lastError = new Error(comment);
                    continue;
                }
                throw new Error(comment || 'Invalid Codeforces API payload');
            }

            return payload.result;
        } catch (err) {
            lastError = err instanceof Error ? err : new Error('Codeforces API request failed');
            if (attempt === 0 && /timeout|abort|limit exceeded|429|503/i.test(lastError.message)) {
                continue;
            }
            throw lastError;
        }
    }

    throw lastError;
}

function buildMilestones(
    totalSolved: number,
    contestsCount: number,
    maxStreak: number,
    maxProblemRating: number | null,
): CfMilestone[] {
    const hardest = maxProblemRating ?? 0;

    return [
        // Problem Solver tiers
        {
            id: 'cf-solved-50',
            title: '50 Problems',
            subtitle: 'Solve 50 unique problems on Codeforces',
            category: 'solved',
            unlocked: totalSolved >= 50,
            current: totalSolved,
            target: 50,
        },
        {
            id: 'cf-solved-100',
            title: 'Centurion',
            subtitle: 'Solve 100 unique problems on Codeforces',
            category: 'solved',
            unlocked: totalSolved >= 100,
            current: totalSolved,
            target: 100,
        },
        {
            id: 'cf-solved-250',
            title: '250 Club',
            subtitle: 'Solve 250 unique problems on Codeforces',
            category: 'solved',
            unlocked: totalSolved >= 250,
            current: totalSolved,
            target: 250,
        },
        {
            id: 'cf-solved-500',
            title: '500 Legend',
            subtitle: 'Solve 500 unique problems on Codeforces',
            category: 'solved',
            unlocked: totalSolved >= 500,
            current: totalSolved,
            target: 500,
        },
        // Contest Veteran tiers
        {
            id: 'cf-contests-5',
            title: 'Contest Regular',
            subtitle: 'Compete in 5 rated Codeforces contests',
            category: 'contests',
            unlocked: contestsCount >= 5,
            current: contestsCount,
            target: 5,
        },
        {
            id: 'cf-contests-10',
            title: 'Contest Veteran',
            subtitle: 'Compete in 10 rated Codeforces contests',
            category: 'contests',
            unlocked: contestsCount >= 10,
            current: contestsCount,
            target: 10,
        },
        {
            id: 'cf-contests-25',
            title: 'Arena Grinder',
            subtitle: 'Compete in 25 rated Codeforces contests',
            category: 'contests',
            unlocked: contestsCount >= 25,
            current: contestsCount,
            target: 25,
        },
        // Consistency Streak tiers
        {
            id: 'cf-streak-7',
            title: '7-Day Streak',
            subtitle: 'Solve on Codeforces 7 days in a row',
            category: 'streak',
            unlocked: maxStreak >= 7,
            current: maxStreak,
            target: 7,
        },
        {
            id: 'cf-streak-14',
            title: '14-Day Streak',
            subtitle: 'Solve on Codeforces 14 days in a row',
            category: 'streak',
            unlocked: maxStreak >= 14,
            current: maxStreak,
            target: 14,
        },
        {
            id: 'cf-streak-30',
            title: '30-Day Streak',
            subtitle: 'Solve on Codeforces 30 days in a row',
            category: 'streak',
            unlocked: maxStreak >= 30,
            current: maxStreak,
            target: 30,
        },
        // Hard Hitter tiers
        {
            id: 'cf-diff-1400',
            title: '1400+ Breaker',
            subtitle: 'Solve a 1400+ rated Codeforces problem',
            category: 'difficulty',
            unlocked: hardest >= 1400,
            current: hardest,
            target: 1400,
        },
        {
            id: 'cf-diff-1600',
            title: '1600+ Breaker',
            subtitle: 'Solve a 1600+ rated Codeforces problem',
            category: 'difficulty',
            unlocked: hardest >= 1600,
            current: hardest,
            target: 1600,
        },
        {
            id: 'cf-diff-2000',
            title: '2000+ Breaker',
            subtitle: 'Solve a 2000+ rated Codeforces problem',
            category: 'difficulty',
            unlocked: hardest >= 2000,
            current: hardest,
            target: 2000,
        },
    ];
}

export async function fetchCodeforcesProfileStats(handle: string): Promise<CodeforcesProfileStats> {
    const cleanHandle = handle.trim();
    const encodedHandle = encodeURIComponent(cleanHandle);

    const submissions = await fetchCfEndpoint<RawCfSubmission[]>(
        `${CF_API_BASE}/user.status?handle=${encodedHandle}&from=1&count=10000`,
    );

    await sleep(SEQUENTIAL_GAP_MS);

    const ratingChanges = await fetchCfEndpoint<RawCfRatingChange[]>(
        `${CF_API_BASE}/user.rating?handle=${encodedHandle}`,
    );

    const now = new Date();
    const todayCairo = toCairoDateString(now);
    const todayDayIndex = dateStringToDayIndex(todayCairo);
    const heatmapStartDayIndex = todayDayIndex - 364;

    const totalSubmissions = submissions.length;
    let acceptedSubmissions = 0;

    const solvedProblems = new Map<string, RawCfProblem>();
    const dailySolvedKeys = new Map<string, Set<string>>();
    const allOkDayIndices = new Set<number>();

    for (const sub of submissions) {
        if (sub.verdict !== 'OK' || !sub.problem) continue;
        acceptedSubmissions += 1;

        const problem = sub.problem;
        const problemKey = `${problem.contestId ?? 'na'}:${problem.index ?? ''}:${problem.name ?? ''}`;
        if (!solvedProblems.has(problemKey)) {
            solvedProblems.set(problemKey, problem);
        }

        if (Number.isFinite(sub.creationTimeSeconds) && sub.creationTimeSeconds > 0) {
            const cairoDate = toCairoDateString(new Date(sub.creationTimeSeconds * 1000));
            const dayIndex = dateStringToDayIndex(cairoDate);
            allOkDayIndices.add(dayIndex);

            if (dayIndex >= heatmapStartDayIndex && dayIndex <= todayDayIndex) {
                let daySet = dailySolvedKeys.get(cairoDate);
                if (!daySet) {
                    daySet = new Set<string>();
                    dailySolvedKeys.set(cairoDate, daySet);
                }
                daySet.add(problemKey);
            }
        }
    }

    const totalSolved = solvedProblems.size;
    const acceptanceRate = totalSubmissions > 0
        ? Math.round((acceptedSubmissions / totalSubmissions) * 1000) / 10
        : 0;

    // Streaks & active days from unique Africa/Cairo OK dates
    const sortedDayIndices = Array.from(allOkDayIndices).sort((a, b) => a - b);
    const activeDays = sortedDayIndices.length;
    let maxStreak = 0;
    let run = 0;

    for (let i = 0; i < sortedDayIndices.length; i++) {
        if (i === 0 || sortedDayIndices[i] === sortedDayIndices[i - 1] + 1) {
            run += 1;
        } else {
            run = 1;
        }
        if (run > maxStreak) maxStreak = run;
    }

    const lastDayIndex = sortedDayIndices[sortedDayIndices.length - 1];
    const currentStreak = lastDayIndex !== undefined && (lastDayIndex === todayDayIndex || lastDayIndex === todayDayIndex - 1)
        ? run
        : 0;

    const heatmap: CfHeatmapPoint[] = Array.from(dailySolvedKeys.entries())
        .map(([date, set]) => ({ date, count: set.size }))
        .sort((a, b) => a.date.localeCompare(b.date));

    // Difficulty distribution & top tags across unique solved problems
    const bucketCounts = new Map<number, number>();
    const tagCounts = new Map<string, number>();
    let maxProblemRating: number | null = null;
    let minPopulatedBucket = MAX_DIFFICULTY_BUCKET;
    let maxPopulatedBucket = MIN_DIFFICULTY_BUCKET;

    for (const problem of solvedProblems.values()) {
        if (typeof problem.rating === 'number' && Number.isFinite(problem.rating) && problem.rating >= MIN_DIFFICULTY_BUCKET) {
            if (maxProblemRating === null || problem.rating > maxProblemRating) {
                maxProblemRating = problem.rating;
            }
            const bucket = Math.min(MAX_DIFFICULTY_BUCKET, Math.floor(problem.rating / 100) * 100);
            bucketCounts.set(bucket, (bucketCounts.get(bucket) ?? 0) + 1);
            if (bucket < minPopulatedBucket) minPopulatedBucket = bucket;
            if (bucket > maxPopulatedBucket) maxPopulatedBucket = bucket;
        }

        if (Array.isArray(problem.tags)) {
            for (const tag of problem.tags) {
                if (!tag) continue;
                tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
            }
        }
    }

    const difficultyDistribution: CfDifficultyBucket[] = [];
    if (bucketCounts.size > 0) {
        const startBucket = Math.min(MIN_DIFFICULTY_BUCKET, minPopulatedBucket);
        for (let r = startBucket; r <= maxPopulatedBucket; r += 100) {
            difficultyDistribution.push({ rating: r, count: bucketCounts.get(r) ?? 0 });
        }
    }

    const topTags: CfTagStat[] = Array.from(tagCounts.entries())
        .sort((a, b) => (b[1] - a[1]) || a[0].localeCompare(b[0]))
        .slice(0, 8)
        .map(([tag, count]) => ({
            tag,
            count,
            percent: totalSolved > 0 ? Math.round((count / totalSolved) * 1000) / 10 : 0,
        }));

    // Rating history & contest aggregates
    const sortedRatings = [...ratingChanges].sort(
        (a, b) => a.ratingUpdateTimeSeconds - b.ratingUpdateTimeSeconds,
    );

    const ratingHistory: CfRatingPoint[] = sortedRatings.map((entry) => ({
        contestId: entry.contestId,
        contestName: entry.contestName,
        rank: entry.rank,
        oldRating: entry.oldRating,
        newRating: entry.newRating,
        delta: entry.newRating - entry.oldRating,
        date: new Date(entry.ratingUpdateTimeSeconds * 1000).toISOString(),
    }));

    const contestsCount = ratingHistory.length;
    let bestRank: number | null = null;
    let maxRatingGain: number | null = null;

    for (const entry of ratingHistory) {
        if (bestRank === null || entry.rank < bestRank) {
            bestRank = entry.rank;
        }
        if (maxRatingGain === null || entry.delta > maxRatingGain) {
            maxRatingGain = entry.delta;
        }
    }

    const milestones = buildMilestones(totalSolved, contestsCount, maxStreak, maxProblemRating);

    return {
        handle: cleanHandle,
        totalSolved,
        totalSubmissions,
        acceptanceRate,
        contestsCount,
        bestRank,
        maxRatingGain,
        maxProblemRating,
        currentStreak,
        maxStreak,
        activeDays,
        heatmap,
        difficultyDistribution,
        topTags,
        ratingHistory,
        milestones,
        fetchedAt: now.toISOString(),
    };
}
