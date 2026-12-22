'use client';

import { yearLabel } from '@/lib/utils/levels';

import React from 'react';
import { Phone, Send, ShieldAlert, CheckCircle2, ExternalLink, AlertTriangle } from 'lucide-react';
import { SiCodeforces } from 'react-icons/si';

interface TraineeProfileCardProps {
    /** Code-integrity verdict (Cheating Flags tab); null = clean or not checked yet. */
    integrity?: 'likely' | 'suspicious' | null;
    profile: {
        id: number;
        name: string;
        student_id: string;
        academic_level: string;
        training_level?: string | null;
        faculty: string;
        phone?: string;
        email?: string;
        telegram?: string;
        codeforces_handle?: string;
        created_at?: string;
        last_login_at?: string | null;
        cheating_flags?: number;
        is_shadow_banned?: boolean;
        whatsapp_group?: string | null;
        whatsapp_mentor_name?: string | null;
        whatsapp_status?: 'joined' | 'opened' | 'never_opened';
        whatsapp_open_count?: number;
        whatsapp_join_clicks?: number;
    };
    metrics?: {
        problems_solved?: number;
        solved_percentage?: number;
        attempted?: number;
        attempted_percentage?: number;
        not_started?: number;
        not_started_percentage?: number;
        current_streak?: number;
        max_streak?: number;
        total_submissions?: number;
        submissions_last_7_days?: number;
        time_spent_str?: string;
        last_solve_at?: string | null;
    };
}

export function TraineeProfileCard({ profile, metrics = {}, integrity = null }: TraineeProfileCardProps) {
    const formatDate = (isoString?: string | null) => {
        if (!isoString) return 'Never';
        const d = new Date(isoString);
        if (isNaN(d.getTime())) return 'Never';
        return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
    };

    const isFlagged = (profile.cheating_flags !== undefined && profile.cheating_flags > 0) || profile.is_shadow_banned;
    const sanitizedTg = (profile.telegram || '').replace(/^@+/, '').trim();

    const solved = metrics.problems_solved ?? 0;
    const solvedPct = metrics.solved_percentage ?? 0;
    const attempted = metrics.attempted ?? 0;
    const attemptedPct = metrics.attempted_percentage ?? 0;
    const notStarted = metrics.not_started ?? 0;
    const notStartedPct = metrics.not_started_percentage ?? 0;
    const currentStreak = metrics.current_streak ?? 0;
    const maxStreak = metrics.max_streak ?? 0;
    const totalSubs = metrics.total_submissions ?? 0;
    const last7d = metrics.submissions_last_7_days ?? 0;
    const timeSpent = metrics.time_spent_str || '0h 0m';

    const kpiMetrics = [
        {
            title: 'Problems Solved',
            mobileTitle: 'Solved',
            mobileSubtext: `${solvedPct}% solved`,
            value: solved.toString(),
            subtext: `${solvedPct}% of curriculum`,
            subtextColor: 'text-[#E8C15A]',
        },
        {
            title: 'Attempted',
            mobileTitle: 'Attempted',
            mobileSubtext: `${attemptedPct}% pending`,
            value: attempted.toString(),
            subtext: `${attemptedPct}% pending`,
            subtextColor: 'text-amber-400',
        },
        {
            title: 'Not Started',
            mobileTitle: 'Remaining',
            mobileSubtext: `${notStartedPct}% left`,
            value: notStarted.toString(),
            subtext: `${notStartedPct}% remaining`,
            subtextColor: 'text-[var(--color-text-secondary)]',
        },
        {
            title: 'Current Streak',
            mobileTitle: 'Streak',
            mobileSubtext: `Best ${maxStreak}d`,
            value: `${currentStreak}d`,
            subtext: `Best: ${maxStreak}d`,
            subtextColor: 'text-[#E8C15A]',
        },
        {
            title: 'Submissions',
            mobileTitle: 'Submitted',
            mobileSubtext: `7d: ${last7d}`,
            value: totalSubs.toString(),
            subtext: `7d: ${last7d}`,
            subtextColor: 'text-blue-400',
        },
        {
            title: 'Time Spent',
            mobileTitle: 'Study time',
            mobileSubtext: 'This season',
            value: timeSpent,
            subtext: 'This season',
            subtextColor: 'text-purple-400',
        },
    ];

    return (
        <div className="min-w-0 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[12px] p-3 sm:p-4 md:p-5 flex flex-col space-y-3 sm:space-y-4">
            {/* Top Row: Identity Info & Navigation */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-1">
                <div className="w-full min-w-0 flex-1">
                    {/* Name & Primary Badges */}
                    <div className="flex flex-wrap items-center gap-2">
                        <h1 className="w-full min-w-0 break-words !text-base sm:w-auto sm:!text-lg font-medium text-white !leading-snug tracking-tight">
                            {profile.name}
                        </h1>
                        <span className="font-mono text-[11px] text-[var(--color-text-secondary)] bg-white/[0.04] px-2 py-0.5 rounded-md border border-[var(--color-line)]">
                            {profile.student_id}
                        </span>
                        <span className="text-[10px] font-medium text-[var(--color-text-secondary)] bg-white/[0.08] px-2.5 py-0.5 rounded-full">
                            {yearLabel(profile.academic_level)}{profile.training_level != null ? ` · Training Lv ${profile.training_level}` : ''}
                        </span>
                        {profile.whatsapp_group && (
                            <span className="max-w-full break-words text-[10px] font-medium text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/25">
                                {profile.whatsapp_group}{profile.whatsapp_mentor_name ? ` · ${profile.whatsapp_mentor_name}` : ''}
                            </span>
                        )}
                        {profile.whatsapp_status === 'joined' ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/25" title={`Tapped Join WhatsApp (${profile.whatsapp_join_clicks || 1} clicks)`}>
                                <CheckCircle2 size={10} className="text-emerald-400" /> WhatsApp Joined
                            </span>
                        ) : profile.whatsapp_status === 'opened' ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-400 bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/25" title={`Opened /group ${profile.whatsapp_open_count || 1} times, not joined yet`}>
                                <AlertTriangle size={10} className="text-amber-400" /> Opened /group ({profile.whatsapp_open_count}x)
                            </span>
                        ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-red-400/80 bg-red-500/10 px-2.5 py-0.5 rounded-full border border-red-500/20" title="Never visited /group">
                                Never Opened /group
                            </span>
                        )}
                        {integrity ? (
                            <span className={`inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full border ${integrity === 'likely' ? 'text-red-400 bg-red-500/10 border-red-500/25' : 'text-amber-400 bg-amber-500/10 border-amber-500/25'}`}>
                                <ShieldAlert size={10} /> {integrity === 'likely' ? 'Likely cheated' : 'Suspicious code'}
                            </span>
                        ) : isFlagged ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-red-400 bg-red-500/10 border border-red-500/25 px-2 py-0.5 rounded-full">
                                <ShieldAlert size={10} /> {profile.cheating_flags ? `${profile.cheating_flags} Flags` : 'Shadow Banned'}
                            </span>
                        ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[var(--color-text-secondary)] bg-white/[0.08] px-2 py-0.5 rounded-full">
                                <CheckCircle2 size={10} /> Clean
                            </span>
                        )}
                    </div>

                    {/* Secondary Contact & Faculty Details */}
                    <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs text-[var(--color-text-secondary)] mt-1.5">
                        <span className="max-w-full break-words sm:max-w-[260px] sm:truncate">{profile.faculty}</span>
                        {profile.codeforces_handle && (
                            <a
                                href={`https://codeforces.com/profile/${profile.codeforces_handle}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex min-w-0 max-w-full items-center gap-1 text-[var(--color-text-secondary)] hover:text-white transition-colors font-medium [&>svg]:shrink-0"
                            >
                                <SiCodeforces className="text-red-400" size={11} />
                                <span className="truncate">{profile.codeforces_handle}</span>
                                <ExternalLink size={9} className="text-[var(--color-text-secondary)]" />
                            </a>
                        )}
                        {profile.phone && !/^[0-9a-fA-F]{30,}$/.test(profile.phone) && (
                            <span className="inline-flex items-center gap-1">
                                <Phone size={10} className="text-[#E8C15A]" /> {profile.phone}
                            </span>
                        )}
                        {sanitizedTg && (
                            <a 
                                href={`https://t.me/${sanitizedTg}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex min-w-0 max-w-full items-center gap-1 break-all text-blue-400 hover:text-blue-300 transition-colors [&>svg]:shrink-0"
                            >
                                <Send size={10} /> @{sanitizedTg}
                            </a>
                        )}
                    </div>
                </div>

                {/* Right: Last Solve Date */}
                <div className="shrink-0 self-end sm:self-center text-xs">
                    <div className="text-right text-[11px] text-[var(--color-text-secondary)] font-mono">
                        <span>Last solve: <strong className="text-[#E8C15A] font-medium">{formatDate(metrics.last_solve_at)}</strong></span>
                    </div>
                </div>
            </div>

            {/* Subtle Divider */}
            <div className="border-t border-[var(--color-line)]" />

            {/* Bottom Row: 6 KPI Metric Blocks (Clean Typographic Minimalist, No SVGs) */}
            <div className="grid grid-cols-2 min-[360px]:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-2.5">
                {kpiMetrics.map((card) => (
                    <div
                        key={card.title}
                        className="min-w-0 bg-black/30 border border-[var(--color-line-subtle)] hover:border-[var(--color-line)] rounded-[9px] p-2 sm:p-3 flex flex-col justify-between transition-[color,background-color,border-color,opacity,transform] group"
                    >
                        <span className="text-[9px] sm:text-[10px] font-medium sm:tracking-wider text-[var(--color-text-secondary)] truncate block mb-1">
                            <span className="sm:hidden">{card.mobileTitle}</span>
                            <span className="hidden sm:inline">{card.title}</span>
                        </span>
                        <div>
                            <div className="break-words text-base sm:text-xl font-medium text-white tracking-tight">
                                {card.value}
                            </div>
                            <div className={`text-[10px] font-mono ${card.subtextColor} mt-0.5 truncate`}>
                                <span className="sm:hidden">{card.mobileSubtext}</span>
                                <span className="hidden sm:inline">{card.subtext}</span>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
