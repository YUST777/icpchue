'use client';

import React, { useMemo, useState, useEffect, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { Flame } from 'lucide-react';

const emptySubscribe = () => () => {};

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

    const { calendarGrid, totalSolves, monthLabels, activeDays } = useMemo(() => {
        const dataMap = new Map<string, number>();
        let sum = 0;
        let active = 0;
        (data || []).forEach(d => {
            dataMap.set(d.date, d.count);
            sum += d.count;
            if (d.count > 0) active++;
        });

        // 52 full weeks for an expansive full-width grid
        const today = new Date();
        const days: { date: string; count: number; dayOfWeek: number; month: string }[] = [];
        const monthMap = new Map<string, number>();

        for (let i = 363; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(today.getDate() - i);
            const dateStr = d.toISOString().slice(0, 10);
            const count = dataMap.get(dateStr) || 0;
            const monthName = d.toLocaleDateString('en-US', { month: 'short' });

            days.push({
                date: dateStr,
                count,
                dayOfWeek: d.getDay(),
                month: monthName,
            });
        }

        const weeks: { date: string; count: number }[][] = [];
        let currentWeek: { date: string; count: number }[] = [];
        days.forEach((day, idx) => {
            currentWeek.push(day);
            if (currentWeek.length === 7 || idx === days.length - 1) {
                weeks.push(currentWeek);
                const firstDayMonth = currentWeek[0]?.date ? new Date(currentWeek[0].date).toLocaleDateString('en-US', { month: 'short' }) : '';
                if (firstDayMonth && !monthMap.has(firstDayMonth)) {
                    monthMap.set(firstDayMonth, weeks.length - 1);
                }
                currentWeek = [];
            }
        });

        const labels = Array.from(monthMap.entries()).map(([name, colIndex]) => ({ name, colIndex }));

        return { 
            calendarGrid: weeks, 
            totalSolves: sum, 
            monthLabels: labels,
            activeDays: active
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
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) return dateStr;
        return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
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
                <div className="min-w-[720px] relative">
                    {/* Month labels along the top */}
                    <div className="flex text-[10px] text-[var(--color-text-secondary)] font-mono mb-1 pl-6 justify-between pr-2">
                        {monthLabels.map((m, i) => (
                            <span key={i}>{m.name}</span>
                        ))}
                    </div>

                    <div className="flex items-center gap-2">
                        {/* Day labels */}
                        <div className="flex flex-col justify-between text-[8px] text-[var(--color-text-secondary)] h-24 pr-1 font-mono shrink-0">
                            <span>Mon</span>
                            <span>Wed</span>
                            <span>Fri</span>
                            <span>Sun</span>
                        </div>

                        {/* 52-week full-width grid */}
                        <div className="grid grid-flow-col auto-cols-fr gap-1 w-full">
                            {calendarGrid.map((week, wIdx) => (
                                <div key={wIdx} className="flex flex-col gap-1">
                                    {week.map((day) => (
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
                                    ))}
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
