'use client';

import { useId, useMemo } from 'react';
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import {
    BarChart2,
    CheckCircle2,
    Flame,
    Lock,
    Tag,
    Target,
    TrendingUp,
    Trophy,
    Zap,
    type LucideIcon,
} from 'lucide-react';
import { ActivityHeatmap90Days } from '@/components/dashboard/mentor/ActivityHeatmap90Days';
import type {
    CfDifficultyBucket,
    CfHeatmapPoint,
    CfMilestone,
    CfRatingPoint,
    CfTagStat,
} from '@/lib/services/cf-profile-stats';

const SUB_CARD = 'rounded-[9px] border border-[var(--color-line)] bg-black/25 p-3.5';
const SUB_LABEL = 'text-[10px] font-mono text-[var(--color-text-secondary)]';

/** Explicit hex colors so globals.css Tailwind palette remapping does not collapse CF tiers. */
export function cfTierHex(rating: number | null | undefined): string {
    if (!rating || rating < 1200) return '#A6A6A6'; // Newbie
    if (rating < 1400) return '#4ADE80';            // Pupil
    if (rating < 1600) return '#03A89E';            // Specialist
    if (rating < 1900) return '#5596FB';            // Expert
    if (rating < 2100) return '#C084FC';            // Candidate Master
    if (rating < 2400) return '#F59E0B';            // Master / IM
    return '#FF5C5C';                               // Grandmaster+
}

export function cfTierLabel(rating: number | null | undefined): string {
    if (!rating) return 'Unrated';
    if (rating >= 3000) return 'Legendary GM';
    if (rating >= 2600) return 'International GM';
    if (rating >= 2400) return 'Grandmaster';
    if (rating >= 2300) return 'International Master';
    if (rating >= 2100) return 'Master';
    if (rating >= 1900) return 'Candidate Master';
    if (rating >= 1600) return 'Expert';
    if (rating >= 1400) return 'Specialist';
    if (rating >= 1200) return 'Pupil';
    return 'Newbie';
}

const ONE_DAY_MS = 86_400_000;

function formatAxisDate(timestamp: number): string {
    const d = new Date(timestamp);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
}

function formatFullDate(iso: string): string {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

interface DifficultyChartItem {
    rating: number;
    label: string;
    count: number;
}

interface DifficultyTooltipProps {
    active?: boolean;
    payload?: ReadonlyArray<{ value?: number; payload?: DifficultyChartItem }>;
}

function DifficultyTooltip({ active, payload }: DifficultyTooltipProps) {
    const item = payload?.[0]?.payload;
    if (!active || !item) return null;

    const color = cfTierHex(item.rating);
    return (
        <div className="bg-[#1B1B1B] border border-[var(--color-line)] px-3 py-2 rounded-lg text-xs shadow-lg">
            <div className="flex items-center gap-1.5 font-mono text-[11px]">
                <span className="inline-block w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
                <span style={{ color }}>{item.label}</span>
                <span className="text-[var(--color-text-secondary)]">· {cfTierLabel(item.rating)}</span>
            </div>
            <div className="mt-1 text-white font-medium tabular-nums">
                {item.count} {item.count === 1 ? 'problem' : 'problems'} solved
            </div>
        </div>
    );
}

interface RatingChartItem extends CfRatingPoint {
    timestamp: number;
}

interface RatingTooltipProps {
    active?: boolean;
    payload?: ReadonlyArray<{ payload?: RatingChartItem }>;
}

function RatingTooltip({ active, payload }: RatingTooltipProps) {
    const item = payload?.[0]?.payload;
    if (!active || !item) return null;

    const deltaColor = item.delta >= 0 ? '#4ADE80' : '#FF7A66';
    const deltaSign = item.delta > 0 ? `+${item.delta}` : String(item.delta);

    return (
        <div className="max-w-[260px] bg-[#1B1B1B] border border-[var(--color-line)] px-3 py-2 rounded-lg text-xs shadow-lg space-y-1">
            <div className="text-white font-medium leading-snug line-clamp-2">{item.contestName}</div>
            <div className="text-[10px] font-mono text-[var(--color-text-secondary)]">
                {formatFullDate(item.date)} · Rank #{item.rank.toLocaleString()}
            </div>
            <div className="flex items-center gap-1.5 font-mono text-xs tabular-nums pt-0.5">
                <span className="text-[var(--color-text-secondary)]">{item.oldRating}</span>
                <span className="text-[var(--color-text-muted)]">→</span>
                <span className="font-medium" style={{ color: cfTierHex(item.newRating) }}>{item.newRating}</span>
                <span className="font-medium" style={{ color: deltaColor }}>({deltaSign})</span>
            </div>
        </div>
    );
}

export function ActivityPanel({ heatmap }: { heatmap: CfHeatmapPoint[] }) {
    return (
        <div className={SUB_CARD}>
            <ActivityHeatmap90Days
                data={heatmap}
                title="Codeforces Activity"
                subtitle="Last 52 weeks (Cairo time)"
                unitLabel="Solves"
                embedded
            />
        </div>
    );
}

export function DifficultyAndTagsPanel({
    difficultyDistribution,
    topTags,
}: {
    difficultyDistribution: CfDifficultyBucket[];
    topTags: CfTagStat[];
}) {
    const chartData = useMemo<DifficultyChartItem[]>(
        () =>
            difficultyDistribution.map((bucket) => ({
                rating: bucket.rating,
                label: bucket.rating >= 2400 ? '2400+' : String(bucket.rating),
                count: bucket.count,
            })),
        [difficultyDistribution],
    );

    const maxTagCount = topTags[0]?.count || 1;

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            {/* Difficulty Histogram */}
            <div className={`${SUB_CARD} lg:col-span-7 flex flex-col`}>
                <div className="flex items-center justify-between gap-2 pb-3 mb-2 border-b border-[var(--color-line)]">
                    <div className="flex items-center gap-2">
                        <BarChart2 size={13} className="text-[#E8C15A]" />
                        <span className="text-xs font-medium text-white">Solved by Difficulty</span>
                    </div>
                    <span className={SUB_LABEL}>CF problem rating</span>
                </div>

                {chartData.length === 0 ? (
                    <div className="flex-1 min-h-[200px] flex items-center justify-center text-xs text-[var(--color-text-secondary)]">
                        No rated Codeforces problems solved yet.
                    </div>
                ) : (
                    <div className="w-full pt-2" style={{ height: 224 }}>
                        <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                            <BarChart data={chartData} margin={{ top: 6, right: 8, bottom: 16, left: -16 }}>
                                <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
                                <XAxis
                                    dataKey="label"
                                    stroke="#666666"
                                    fontSize={10}
                                    tickLine={false}
                                    axisLine={false}
                                    interval="preserveStartEnd"
                                    angle={-25}
                                    dy={8}
                                />
                                <YAxis
                                    stroke="#666666"
                                    fontSize={10}
                                    tickLine={false}
                                    axisLine={false}
                                    allowDecimals={false}
                                />
                                <Tooltip content={<DifficultyTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
                                <Bar dataKey="count" radius={[3, 3, 0, 0]} maxBarSize={28}>
                                    {chartData.map((entry) => (
                                        <Cell key={entry.rating} fill={cfTierHex(entry.rating)} fillOpacity={0.9} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                )}
            </div>

            {/* Top 8 Tags */}
            <div className={`${SUB_CARD} lg:col-span-5 flex flex-col`}>
                <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-[var(--color-line)]">
                    <div className="flex items-center gap-2">
                        <Tag size={13} className="text-[#E8C15A]" />
                        <span className="text-xs font-medium text-white">Top Problem Tags</span>
                    </div>
                    <span className={SUB_LABEL}>Top {topTags.length}</span>
                </div>

                {topTags.length === 0 ? (
                    <div className="flex-1 min-h-[200px] flex items-center justify-center text-xs text-[var(--color-text-secondary)]">
                        No tagged solves yet.
                    </div>
                ) : (
                    <ul className="space-y-2.5">
                        {topTags.map((item) => {
                            const barWidth = Math.max(4, Math.round((item.count / maxTagCount) * 100));
                            return (
                                <li key={item.tag} className="space-y-1">
                                    <div className="flex items-baseline justify-between gap-2 text-xs">
                                        <span className="text-white truncate capitalize">{item.tag}</span>
                                        <span className="text-[11px] font-mono text-[var(--color-text-secondary)] tabular-nums shrink-0">
                                            <span className="text-white">{item.count}</span>
                                            <span className="ml-1">({item.percent}%)</span>
                                        </span>
                                    </div>
                                    <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                                        <div
                                            className="h-full rounded-full bg-[#E8C15A]"
                                            style={{ width: `${barWidth}%` }}
                                        />
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>
        </div>
    );
}

export function RatingHistoryPanel({ ratingHistory }: { ratingHistory: CfRatingPoint[] }) {
    const gradientId = useId().replace(/:/g, '');

    const chartData = useMemo<RatingChartItem[]>(
        () =>
            ratingHistory
                .map((point) => ({
                    ...point,
                    timestamp: Date.parse(point.date),
                }))
                .filter((point) => Number.isFinite(point.timestamp)),
        [ratingHistory],
    );

    if (chartData.length === 0) {
        return (
            <div className={`${SUB_CARD} py-12 flex flex-col items-center justify-center text-center gap-2`}>
                <TrendingUp size={22} className="text-[var(--color-text-secondary)]" />
                <div className="text-xs font-medium text-white">No rated contests yet</div>
                <div className="text-[11px] text-[var(--color-text-secondary)] max-w-sm">
                    Rating progression will appear here after this account competes in its first rated Codeforces contest.
                </div>
            </div>
        );
    }

    const latest = chartData[chartData.length - 1];
    const peak = chartData.reduce((best, p) => (p.newRating > best ? p.newRating : best), chartData[0].newRating);
    const firstTs = chartData[0].timestamp;
    const lastTs = latest.timestamp;
    const isSinglePoint = firstTs === lastTs;
    const xDomain: [number | 'dataMin', number | 'dataMax'] = isSinglePoint
        ? [firstTs - 7 * ONE_DAY_MS, lastTs + 7 * ONE_DAY_MS]
        : ['dataMin', 'dataMax'];

    return (
        <div className={SUB_CARD}>
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-2 border-b border-[var(--color-line)]">
                <div className="flex items-center gap-2">
                    <TrendingUp size={13} className="text-[#E8C15A]" />
                    <span className="text-xs font-medium text-white">Rating Progression</span>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-mono tabular-nums">
                    <span className="text-[var(--color-text-secondary)]">
                        Current <strong className="font-medium" style={{ color: cfTierHex(latest.newRating) }}>{latest.newRating}</strong>
                    </span>
                    <span className="text-[var(--color-text-secondary)]">
                        Peak <strong className="font-medium" style={{ color: cfTierHex(peak) }}>{peak}</strong>
                    </span>
                    <span className="text-[var(--color-text-secondary)]">{chartData.length} contests</span>
                </div>
            </div>

            <div className="w-full pt-2" style={{ height: 240 }}>
                <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                    <AreaChart data={chartData} margin={{ top: 10, right: 12, bottom: 4, left: -12 }}>
                        <defs>
                            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#E8C15A" stopOpacity={0.28} />
                                <stop offset="100%" stopColor="#E8C15A" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                        <XAxis
                            dataKey="timestamp"
                            type="number"
                            scale="time"
                            domain={xDomain}
                            ticks={isSinglePoint ? [firstTs] : undefined}
                            tickFormatter={(value: number) => formatAxisDate(value)}
                            stroke="#666666"
                            fontSize={10}
                            tickLine={false}
                            axisLine={false}
                            minTickGap={36}
                        />
                        <YAxis
                            domain={[
                                (dataMin: number) => Math.max(0, Math.floor((dataMin - 80) / 100) * 100),
                                (dataMax: number) => Math.ceil((dataMax + 80) / 100) * 100,
                            ]}
                            stroke="#666666"
                            fontSize={10}
                            tickLine={false}
                            axisLine={false}
                            width={46}
                        />
                        <Tooltip
                            content={<RatingTooltip />}
                            cursor={{ stroke: 'rgba(232,193,90,0.35)', strokeWidth: 1 }}
                        />
                        <Area
                            type="monotone"
                            dataKey="newRating"
                            stroke="#E8C15A"
                            strokeWidth={2}
                            fill={`url(#${gradientId})`}
                            dot={{ r: 2.5, fill: '#E8C15A', strokeWidth: 0 }}
                            activeDot={{ r: 4.5, fill: '#E8C15A', stroke: '#111111', strokeWidth: 2 }}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}

const CATEGORY_ICON: Record<CfMilestone['category'], LucideIcon> = {
    solved: Target,
    contests: Trophy,
    streak: Flame,
    difficulty: Zap,
};

const CATEGORY_LABEL: Record<CfMilestone['category'], string> = {
    solved: 'Problems',
    contests: 'Contests',
    streak: 'Streak',
    difficulty: 'Difficulty',
};

export function MilestonesPanel({ milestones }: { milestones: CfMilestone[] }) {
    const unlockedCount = milestones.filter((m) => m.unlocked).length;

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={SUB_LABEL}>Effort-based Codeforces milestones</span>
                <span className="text-[11px] font-mono text-[var(--color-text-secondary)] tabular-nums">
                    <span className="text-[#E8C15A]">{unlockedCount}</span> / {milestones.length} unlocked
                </span>
            </div>

            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {milestones.map((m) => {
                    const Icon = CATEGORY_ICON[m.category];
                    const pct = m.target > 0 ? Math.min(100, Math.round((m.current / m.target) * 100)) : 0;

                    return (
                        <li
                            key={m.id}
                            className={`rounded-[9px] border p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                                m.unlocked
                                    ? 'border-[#E8C15A]/45 bg-[#E8C15A]/[0.06]'
                                    : 'border-[var(--color-line)] bg-black/25'
                            }`}
                        >
                            <div className="flex items-start justify-between gap-2.5">
                                <div className="flex items-start gap-2.5 min-w-0">
                                    <div
                                        className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${
                                            m.unlocked
                                                ? 'border-[#E8C15A]/40 bg-[#E8C15A]/15 text-[#E8C15A]'
                                                : 'border-[var(--color-line)] bg-white/[0.04] text-[var(--color-text-secondary)]'
                                        }`}
                                    >
                                        <Icon size={15} />
                                    </div>
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-1.5">
                                            <span className={`text-xs font-medium truncate ${m.unlocked ? 'text-white' : 'text-[var(--color-text-secondary)]'}`}>
                                                {m.title}
                                            </span>
                                        </div>
                                        <div className="text-[11px] text-[var(--color-text-secondary)] leading-snug mt-0.5">
                                            {m.subtitle}
                                        </div>
                                    </div>
                                </div>

                                {m.unlocked ? (
                                    <CheckCircle2 size={15} className="text-[#E8C15A] shrink-0 mt-0.5" aria-label="Unlocked" />
                                ) : (
                                    <Lock size={13} className="text-[var(--color-text-muted)] shrink-0 mt-0.5" aria-label="Locked" />
                                )}
                            </div>

                            {m.unlocked ? (
                                <div className="flex items-center justify-between text-[10px] font-mono pt-1 border-t border-[#E8C15A]/15">
                                    <span className="text-[#E8C15A]">Unlocked</span>
                                    <span className="text-[var(--color-text-secondary)]">{CATEGORY_LABEL[m.category]}</span>
                                </div>
                            ) : (
                                <div className="space-y-1.5 pt-1">
                                    <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-[var(--color-text-secondary)]">
                                        <span>{CATEGORY_LABEL[m.category]}</span>
                                        <span>
                                            {m.current.toLocaleString()} / {m.target.toLocaleString()}
                                        </span>
                                    </div>
                                    <div className="h-1 rounded-full bg-white/[0.08] overflow-hidden">
                                        <div
                                            className="h-full rounded-full bg-[#E8C15A]/80"
                                            style={{ width: `${pct}%` }}
                                        />
                                    </div>
                                </div>
                            )}
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
