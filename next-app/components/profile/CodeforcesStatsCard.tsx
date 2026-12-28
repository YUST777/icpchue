'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, ExternalLink } from 'lucide-react';
import { Skeleton } from '@/components/ui/Skeleton';
import { fetchWithCache, invalidatePath } from '@/lib/cache/api-cache';
import type { CodeforcesProfileStats } from '@/lib/services/cf-profile-stats';
import {
    ActivityPanel,
    DifficultyAndTagsPanel,
    MilestonesPanel,
    RatingHistoryPanel,
    cfTierHex,
    cfTierLabel,
} from './CodeforcesStatsPanels';

type TabKey = 'activity' | 'breakdown' | 'rating' | 'milestones';

const TABS: ReadonlyArray<{ key: TabKey; label: string }> = [
    { key: 'activity', label: 'Activity' },
    { key: 'breakdown', label: 'Difficulty & Tags' },
    { key: 'rating', label: 'Rating History' },
    { key: 'milestones', label: 'Milestones' },
];

interface CfStatsApiResponse {
    success: boolean;
    stats: CodeforcesProfileStats | null;
    unavailable?: boolean;
}

interface FetchState {
    studentId: string;
    loading: boolean;
    stats: CodeforcesProfileStats | null;
    unavailable: boolean;
}

const CARD = 'rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] p-4 md:p-5 col-span-2 md:col-span-4';
const LABEL = 'text-[10px] font-mono text-[var(--color-text-secondary)]';

function formatDelta(delta: number | null): string {
    if (delta === null) return '—';
    return delta > 0 ? `+${delta}` : String(delta);
}

function StatsSkeleton({ handle }: { handle: string }) {
    return (
        <div className={`${CARD} space-y-4`} role="status" aria-label="Loading Codeforces insights">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <span className={LABEL}>Codeforces Insights</span>
                    <span className="text-[11px] font-mono text-[var(--color-text-secondary)]">@{handle}</span>
                </div>
                <div className="flex gap-1.5">
                    <Skeleton className="h-7 w-16 rounded-lg" />
                    <Skeleton className="h-7 w-28 rounded-lg" />
                    <Skeleton className="h-7 w-24 rounded-lg" />
                    <Skeleton className="h-7 w-20 rounded-lg" />
                </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="rounded-[9px] border border-[var(--color-line)] bg-black/25 p-3.5 space-y-2">
                        <Skeleton className="h-2.5 w-20 rounded" />
                        <Skeleton className="h-7 w-16 rounded" />
                        <Skeleton className="h-2.5 w-28 rounded" />
                    </div>
                ))}
            </div>

            <div className="rounded-[9px] border border-[var(--color-line)] bg-black/25 p-4 space-y-3">
                <div className="flex items-center justify-between">
                    <Skeleton className="h-3.5 w-36 rounded" />
                    <Skeleton className="h-3 w-24 rounded" />
                </div>
                <Skeleton className="h-28 w-full rounded-lg" />
            </div>
        </div>
    );
}

export default function CodeforcesStatsCard({
    studentId,
    handle,
}: {
    studentId: string;
    handle: string;
}) {
    const [tab, setTab] = useState<TabKey>('activity');
    const [state, setState] = useState<FetchState>({
        studentId,
        loading: true,
        stats: null,
        unavailable: false,
    });

    useEffect(() => {
        const controller = new AbortController();
        let active = true;
        const url = `/api/profile/${encodeURIComponent(studentId)}/codeforces`;

        const load = async (retried = false): Promise<void> => {
            try {
                const data = await fetchWithCache<CfStatsApiResponse>(
                    url,
                    { signal: controller.signal },
                    300,
                );
                if (!active) return;

                if (data.unavailable) {
                    invalidatePath(url);
                }

                setState({
                    studentId,
                    loading: false,
                    stats: data.stats ?? null,
                    unavailable: Boolean(data.unavailable),
                });
            } catch (err) {
                if (!active || controller.signal.aborted) return;
                // In React StrictMode, an aborted prior mount can reject a shared
                // in-flight fetchWithCache entry; retry once on a clean controller.
                if (!retried && err instanceof Error && err.name === 'AbortError') {
                    await Promise.resolve();
                    if (active && !controller.signal.aborted) {
                        await load(true);
                    }
                    return;
                }
                invalidatePath(url);
                setState({
                    studentId,
                    loading: false,
                    stats: null,
                    unavailable: true,
                });
            }
        };

        void load();
        return () => {
            active = false;
            controller.abort();
        };
    }, [studentId]);

    const isLoading = state.loading || state.studentId !== studentId;

    if (isLoading) {
        return <StatsSkeleton handle={handle} />;
    }

    if (state.unavailable) {
        return (
            <div className={`${CARD} flex flex-wrap items-center justify-between gap-3`}>
                <div className="flex items-center gap-2.5 min-w-0">
                    <AlertTriangle size={15} className="text-[#E8C15A] shrink-0" />
                    <div className="min-w-0">
                        <div className={LABEL}>Codeforces Insights</div>
                        <div className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                            Live Codeforces stats are temporarily unavailable. Try refreshing shortly.
                        </div>
                    </div>
                </div>
                <a
                    href={`https://codeforces.com/profile/${encodeURIComponent(handle)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[9px] border border-[var(--color-line)] bg-white/[0.04] text-xs text-white hover:border-[#E8C15A]/40 transition-colors shrink-0"
                >
                    <span className="font-mono">{handle}</span>
                    <ExternalLink size={12} />
                </a>
            </div>
        );
    }

    const stats = state.stats;
    if (!stats) {
        return null;
    }

    const unlockedMilestones = stats.milestones.filter((m) => m.unlocked).length;

    return (
        <div className={`${CARD} space-y-4`}>
            {/* Header & Tabs */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-center gap-2 flex-wrap">
                    <span className={LABEL}>Codeforces Insights</span>
                    <a
                        href={`https://codeforces.com/profile/${encodeURIComponent(stats.handle)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border border-[var(--color-line)] bg-white/[0.04] px-2 py-0.5 text-[11px] font-mono text-[var(--color-text-secondary)] hover:text-white hover:border-[#E8C15A]/40 transition-colors"
                    >
                        <span>{stats.handle}</span>
                        <ExternalLink size={10} />
                    </a>
                </div>

                <div
                    role="tablist"
                    aria-label="Codeforces insight sections"
                    className="inline-flex flex-wrap gap-1 rounded-[9px] border border-[var(--color-line)] bg-black/30 p-1"
                >
                    {TABS.map((t) => {
                        const selected = tab === t.key;
                        return (
                            <button
                                key={t.key}
                                type="button"
                                role="tab"
                                aria-selected={selected}
                                onClick={() => setTab(t.key)}
                                className={`h-7 px-2.5 rounded-[7px] text-xs font-medium transition-colors cursor-pointer ${
                                    selected
                                        ? 'bg-white/[0.12] text-white'
                                        : 'text-[var(--color-text-secondary)] hover:text-white'
                                }`}
                            >
                                {t.label}
                                {t.key === 'milestones' && (
                                    <span className="ml-1.5 font-mono text-[10px] text-[#E8C15A] tabular-nums">
                                        {unlockedMilestones}/{stats.milestones.length}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* KPI Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                <div className="rounded-[9px] border border-[var(--color-line)] bg-black/25 px-3.5 py-3 flex flex-col justify-between gap-1.5">
                    <span className={LABEL}>CF Solved</span>
                    <div>
                        <div className="text-2xl font-medium text-white tabular-nums leading-none">
                            {stats.totalSolved.toLocaleString()}
                        </div>
                        <div className="mt-1.5 text-[11px] text-[var(--color-text-secondary)] tabular-nums">
                            {stats.acceptanceRate}% AC · {stats.totalSubmissions.toLocaleString()} subs
                        </div>
                    </div>
                </div>

                <div className="rounded-[9px] border border-[var(--color-line)] bg-black/25 px-3.5 py-3 flex flex-col justify-between gap-1.5">
                    <span className={LABEL}>Contests</span>
                    <div>
                        <div className="text-2xl font-medium text-white tabular-nums leading-none">
                            {stats.contestsCount.toLocaleString()}
                        </div>
                        <div className="mt-1.5 text-[11px] text-[var(--color-text-secondary)] tabular-nums truncate">
                            {stats.contestsCount > 0 ? (
                                <>
                                    Best #{stats.bestRank?.toLocaleString()} · Max{' '}
                                    <span
                                        style={{
                                            color:
                                                stats.maxRatingGain !== null && stats.maxRatingGain > 0
                                                    ? '#4ADE80'
                                                    : undefined,
                                        }}
                                    >
                                        {formatDelta(stats.maxRatingGain)}
                                    </span>
                                </>
                            ) : (
                                'No rated contests yet'
                            )}
                        </div>
                    </div>
                </div>

                <div className="rounded-[9px] border border-[var(--color-line)] bg-black/25 px-3.5 py-3 flex flex-col justify-between gap-1.5">
                    <span className={LABEL}>Active Days</span>
                    <div>
                        <div className="text-2xl font-medium text-white tabular-nums leading-none">
                            {stats.activeDays.toLocaleString()}
                            <span className="ml-1 text-sm text-[var(--color-text-secondary)]">days</span>
                        </div>
                        <div className="mt-1.5 text-[11px] text-[var(--color-text-secondary)] tabular-nums">
                            Best streak {stats.maxStreak}d
                            {stats.currentStreak > 0 ? ` · ${stats.currentStreak}d current` : ''}
                        </div>
                    </div>
                </div>

                <div className="rounded-[9px] border border-[var(--color-line)] bg-black/25 px-3.5 py-3 flex flex-col justify-between gap-1.5">
                    <span className={LABEL}>Hardest Solved</span>
                    <div>
                        <div
                            className="text-2xl font-medium tabular-nums leading-none"
                            style={{ color: cfTierHex(stats.maxProblemRating) }}
                        >
                            {stats.maxProblemRating ?? '—'}
                        </div>
                        <div className="mt-1.5 text-[11px] text-[var(--color-text-secondary)]">
                            {stats.maxProblemRating ? cfTierLabel(stats.maxProblemRating) : 'No rated solves yet'}
                        </div>
                    </div>
                </div>
            </div>

            {/* Active Tab Panel */}
            <div role="tabpanel">
                {tab === 'activity' && <ActivityPanel heatmap={stats.heatmap} />}
                {tab === 'breakdown' && (
                    <DifficultyAndTagsPanel
                        difficultyDistribution={stats.difficultyDistribution}
                        topTags={stats.topTags}
                    />
                )}
                {tab === 'rating' && <RatingHistoryPanel ratingHistory={stats.ratingHistory} />}
                {tab === 'milestones' && <MilestonesPanel milestones={stats.milestones} />}
            </div>
        </div>
    );
}
