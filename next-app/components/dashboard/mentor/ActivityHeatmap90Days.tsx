'use client';

import React, { useMemo, useState, useEffect, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { Flame } from 'lucide-react';

const emptySubscribe = () => () => {};

const DAY_MS = 86_400_000;
const cairoDateFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
});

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

function parseUtcDate(dateStr: string): Date {
    const [year, month, day] = dateStr.split('-').map(Number);
    return new Date(Date.UTC(year, month - 1, day));
}

function formatMonthShortUtc(d: Date): string {
    return d.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
}

interface HeatmapCell {
    date: string;
    count: number;
    hidden: boolean;
}

interface ActivityHeatmapProps {
    data: { date: string; count: number }[];
    title?: string;
    subtitle?: string;
    unitLabel?: string;
    embedded?: boolean;
}

interface HoveredDayInfo {
    date: string;
    count: number;
    x: number;
    y: number;
}

export function ActivityHeatmap90Days({
    data,
    title = 'Yearly Practice Consistency',
    subtitle,
    unitLabel = 'Solves',
    embedded = false,
}: ActivityHeatmapProps) {
    const [hoveredDay, setHoveredDay] = useState<HoveredDayInfo | null>(null);
    const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
    const calendarRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (window.matchMedia('(max-width: 639px)').matches && calendarRef.current) {
            calendarRef.current.scrollLeft = calendarRef.current.scrollWidth;
        }
    }, []);

    const { calendarGrid, totalSolves, monthLabelByCol, activeDays } = useMemo(() => {
        const dataMap = new Map<string, number>();
        (data || []).forEach((d) => {
            dataMap.set(d.date, (dataMap.get(d.date) ?? 0) + d.count);
        });

        // Build calendar weeks aligned Mon (row 0) -> Sun (row 6) in Africa/Cairo time
        const todayStr = toCairoDateString(new Date());
        const todayUtc = parseUtcDate(todayStr);
        const todayMs = todayUtc.getTime();
        const windowStartMs = todayMs - 364 * DAY_MS;

        const windowStartUtc = new Date(windowStartMs);
        const leadingPad = (windowStartUtc.getUTCDay() + 6) % 7;
        const trailingPad = 6 - ((todayUtc.getUTCDay() + 6) % 7);

        const gridStartMs = windowStartMs - leadingPad * DAY_MS;
        const gridEndMs = todayMs + trailingPad * DAY_MS;

        const weeks: HeatmapCell[][] = [];
        let sum = 0;
        let active = 0;

        for (let weekMs = gridStartMs; weekMs <= gridEndMs; weekMs += 7 * DAY_MS) {
            const week: HeatmapCell[] = [];
            for (let row = 0; row < 7; row++) {
                const cellMs = weekMs + row * DAY_MS;
                const cellDate = new Date(cellMs);
                const dateStr = cellDate.toISOString().slice(0, 10);
                const hidden = cellMs < windowStartMs || cellMs > todayMs;
                const count = hidden ? 0 : (dataMap.get(dateStr) ?? 0);
                if (!hidden && count > 0) {
                    sum += count;
                    active += 1;
                }
                week.push({ date: dateStr, count, hidden });
            }
            weeks.push(week);
        }

        // Key months by YYYY-MM so previous-year Dec and current-year Dec both render at their actual week columns
        const labelMap = new Map<number, string>();
        const seenMonths = new Set<string>();
        const firstNewMonthCol = weeks.findIndex((week) =>
            week.some((cell) => !cell.hidden && cell.date.endsWith('-01')),
        );

        weeks.forEach((week, colIdx) => {
            const firstOfMonth = week.find((cell) => !cell.hidden && cell.date.endsWith('-01'));
            if (firstOfMonth) {
                const ym = firstOfMonth.date.slice(0, 7);
                if (!seenMonths.has(ym)) {
                    seenMonths.add(ym);
                    labelMap.set(colIdx, formatMonthShortUtc(parseUtcDate(firstOfMonth.date)));
                }
                return;
            }
            if (colIdx === 0 && (firstNewMonthCol === -1 || firstNewMonthCol >= 2)) {
                const firstVisible = week.find((cell) => !cell.hidden);
                if (firstVisible) {
                    const ym = firstVisible.date.slice(0, 7);
                    seenMonths.add(ym);
                    labelMap.set(0, formatMonthShortUtc(parseUtcDate(firstVisible.date)));
                }
            }
        });

        return {
            calendarGrid: weeks,
            totalSolves: sum,
            monthLabelByCol: labelMap,
            activeDays: active,
        };
    }, [data]);

    const getIntensityClass = (count: number) => {
        if (count === 0) return 'bg-white/[0.04] border border-[var(--color-line-subtle)]';
        if (count === 1) return 'bg-[#E8C15A]/25 border border-[#E8C15A]/35';
        if (count <= 3) return 'bg-[#E8C15A]/55 border border-[#E8C15A]/65';
        if (count <= 6) return 'bg-[#E8C15A]/85 border border-[#E8C15A]';
        return 'bg-[#E8C15A] border border-[#E8C15A]';
    };

    const formatTooltipDate = (dateStr?: string) => {
        if (!dateStr) return '';
        const d = parseUtcDate(dateStr);
        if (isNaN(d.getTime())) return dateStr;
        return d.toLocaleDateString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            timeZone: 'UTC',
        });
    };

    const normalizedUnit = unitLabel.trim().toLowerCase() || 'solves';
    const singularUnit = normalizedUnit.endsWith('s') && normalizedUnit.length > 1
        ? normalizedUnit.slice(0, -1)
        : normalizedUnit;

    const tooltipElement = (hoveredDay && mounted) ? createPortal(
        <div
            style={{
                position: 'fixed',
                left: `${hoveredDay.x}px`,
                top: `${hoveredDay.y - 12}px`,
                transform: 'translate(-50%, -100%)',
                pointerEvents: 'none',
                zIndex: 999999,
            }}
            className="bg-[var(--color-raised)] border border-white/20 rounded-[9px] px-3 py-1.5 shadow-[0_12px_28px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.15)] flex flex-col items-center gap-0.5"
        >
            <div className="text-[11px] font-medium font-mono">
                {hoveredDay.count > 0 ? (
                    <span className="text-[#E8C15A]">{hoveredDay.count} {hoveredDay.count === 1 ? singularUnit : normalizedUnit}</span>
                ) : (
                    <span className="text-[var(--color-text-secondary)]">No practice</span>
                )}
            </div>
            <div className="text-[10px] text-[var(--color-text-secondary)] font-mono whitespace-nowrap">
                {formatTooltipDate(hoveredDay.date)}
            </div>
            {/* Pointer arrow */}
            <div className="w-2 h-2 bg-[var(--color-raised)] border-r border-b border-white/20 rotate-45 -mb-2 mt-0.5" />
        </div>,
        document.body
    ) : null;

    return (
        <div className={embedded ? 'min-w-0 flex flex-col w-full' : 'min-w-0 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[12px] p-4 flex flex-col w-full'}>
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between pb-3 mb-2 border-b border-[var(--color-line)] gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-6 h-6 rounded-lg text-[var(--color-text-secondary)] flex items-center justify-center shrink-0">
                        <Flame size={13} />
                    </div>
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
                        <h2 className="!text-xs !leading-tight font-medium text-white tracking-tight">
                            {title}
                        </h2>
                        {subtitle && (
                            <span className="text-[10px] font-mono text-[var(--color-text-secondary)]">
                                {subtitle}
                            </span>
                        )}
                    </div>
                </div>

                <div className="flex items-center gap-4 text-xs">
                    <div className="flex items-center gap-1.5 font-mono">
                        <span className="text-[var(--color-text-secondary)] text-[10px]">{unitLabel}:</span>
                        <span className="text-[#E8C15A] font-medium">{totalSolves}</span>
                    </div>
                    <div className="flex items-center gap-1.5 font-mono">
                        <span className="text-[var(--color-text-secondary)] text-[10px]">Active:</span>
                        <span className="text-white font-medium">{activeDays}d</span>
                    </div>
                </div>
            </div>

            {/* Expansive Full-Width Heatmap Grid */}
            <div ref={calendarRef} role="region" aria-label="Yearly practice calendar, scroll to view all dates" tabIndex={0} onScroll={() => setHoveredDay(null)} className="min-w-0 w-full overflow-x-auto overscroll-x-contain [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C15A]/70">
                <div className="min-w-[720px] pr-3 relative">
                    {/* Month labels aligned 1:1 with their starting week columns */}
                    <div className="flex items-center gap-2 mb-1.5">
                        <span className="text-[8px] pr-1 font-mono shrink-0 invisible select-none" aria-hidden="true">Mon</span>
                        <div className="grid grid-flow-col auto-cols-fr gap-1 w-full">
                            {calendarGrid.map((_, wIdx) => {
                                const monthLabel = monthLabelByCol.get(wIdx);
                                return (
                                    <div key={wIdx} className="relative h-3.5">
                                        {monthLabel && (
                                            <span className="absolute left-0 top-0 text-[10px] text-[var(--color-text-secondary)] font-mono leading-none whitespace-nowrap">
                                                {monthLabel}
                                            </span>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className="flex items-stretch gap-2">
                        {/* Day labels aligned with rows 0 (Mon) through 6 (Sun) */}
                        <div className="grid grid-rows-7 gap-1 text-[8px] text-[var(--color-text-secondary)] pr-1 font-mono shrink-0">
                            <span className="flex items-center leading-none">Mon</span>
                            <span aria-hidden="true" />
                            <span className="flex items-center leading-none">Wed</span>
                            <span aria-hidden="true" />
                            <span className="flex items-center leading-none">Fri</span>
                            <span aria-hidden="true" />
                            <span className="flex items-center leading-none">Sun</span>
                        </div>

                        {/* 52/53-week calendar-aligned grid */}
                        <div className="grid grid-flow-col auto-cols-fr gap-1 w-full">
                            {calendarGrid.map((week, wIdx) => (
                                <div key={wIdx} className="grid grid-rows-7 gap-1">
                                    {week.map((day) =>
                                        day.hidden ? (
                                            <div
                                                key={day.date}
                                                aria-hidden="true"
                                                className="aspect-square w-full min-w-[10px] max-w-[14px] pointer-events-none opacity-0"
                                            />
                                        ) : (
                                            <div
                                                key={day.date}
                                                onMouseEnter={(e) => {
                                                    const rect = e.currentTarget.getBoundingClientRect();
                                                    setHoveredDay({
                                                        date: day.date,
                                                        count: day.count,
                                                        x: rect.left + rect.width / 2,
                                                        y: rect.top,
                                                    });
                                                }}
                                                onMouseLeave={() => setHoveredDay(null)}
                                                className={`aspect-square w-full min-w-[10px] max-w-[14px] rounded-xs transition-transform cursor-pointer ${getIntensityClass(day.count)}`}
                                            />
                                        ),
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Minimalist Legend */}
            <div className="flex flex-wrap items-center justify-between gap-2 mt-2 pt-2 border-t border-[var(--color-line)] text-[10px] text-[var(--color-text-secondary)] font-mono sm:justify-end">
                <span className="sm:hidden">Swipe for earlier activity</span>
                <div className="flex items-center gap-1.5">
                    <span>Less</span>
                    <div className="w-2.5 h-2.5 rounded-xs bg-white/[0.04] border border-[var(--color-line)]" />
                    <div className="w-2.5 h-2.5 rounded-xs bg-[#E8C15A]/25 border border-[#E8C15A]/35" />
                    <div className="w-2.5 h-2.5 rounded-xs bg-[#E8C15A]/55 border border-[#E8C15A]/65" />
                    <div className="w-2.5 h-2.5 rounded-xs bg-[#E8C15A]/85 border border-[#E8C15A]" />
                    <div className="w-2.5 h-2.5 rounded-xs bg-[#E8C15A]" />
                    <span>More</span>
                </div>
            </div>

            {/* Portal-rendered Tooltip (Immune to parent backdrop-blur / overflow containing block traps) */}
            {tooltipElement}
        </div>
    );
}
