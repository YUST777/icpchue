'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Award, Check, ChevronDown, Info } from 'lucide-react';
import PodiumRewards from '@/components/leaderboard/PodiumRewards';
import { fetchWithCache } from '@/lib/cache/api-cache';
import type { MonthlyPodium as Month, PodiumEntry } from '@/lib/leaderboard/monthly';

const MEDAL = {
    1: { height: 'h-16', block: 'bg-[#E8C15A] text-black', label: '1st' },
    2: { height: 'h-11', block: 'bg-[#C4C9D1] text-black', label: '2nd' },
    3: { height: 'h-8', block: 'bg-[#C48A5E] text-black', label: '3rd' },
} as const;

function Place({ rank, entry }: { rank: 1 | 2 | 3; entry: PodiumEntry | undefined; }) {
    const medal = MEDAL[rank];
    if (!entry) {
        return (
            <div className="flex-1 min-w-0 flex flex-col items-center justify-end text-center">
                <div className="text-xs font-medium text-white/25 truncate max-w-full px-1">—</div>
                <div className="text-[11px] text-white/25 tabular-nums mb-1.5">0 solved</div>
                <div className={`${medal.height} w-full max-w-[110px] rounded-t-lg flex items-start justify-center pt-1.5 text-sm font-semibold bg-white/[0.04] text-white/25 border border-b-0 border-white/[0.06]`}>
                    {rank}
                </div>
            </div>
        );
    }
    const name = entry.studentId
        ? <Link href={`/dashboard/profile/${entry.studentId}`} className="hover:text-[#E8C15A] transition-colors">{entry.username}</Link>
        : entry.username;
    return (
        <div className="flex-1 min-w-0 flex flex-col items-center justify-end text-center">
            <div className="text-xs font-medium text-white truncate max-w-full px-1">{name}</div>
            <div className="text-[11px] text-white/40 tabular-nums mb-1.5">{entry.solved} solved</div>
            <div className={`${medal.height} w-full max-w-[110px] rounded-t-lg flex items-start justify-center pt-1.5 text-sm font-semibold ${medal.block}`}>
                {entry.rank}
            </div>
        </div>
    );
}

/** The month's top three on one card, with a month switcher: one widget instead of a row per month. */
const RULES = [
    'Rank is the number of different Level 0 problems you solve inside the calendar month (Cairo time). Counts start again from 0 on the 1st.',
    'Tie: whoever reached that count first ranks higher.',
    'When the month ends, the top 3 each get their own badge for that month. Every month has its own badges.',
    'Level 1 team members and hidden accounts are not counted.',
];

/** Closes the popover on an outside click or Escape. */
function usePopover() {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (!open) return;
        const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
        document.addEventListener('mousedown', onDown);
        document.addEventListener('keydown', onKey);
        return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
    }, [open]);
    return { open, setOpen, ref };
}

export default function MonthlyPodium() {
    const month = usePopover();
    const info = usePopover();
    const [months, setMonths] = useState<Month[]>([]);
    const [selected, setSelected] = useState<string | null>(null);
    const [rewardsOpen, setRewardsOpen] = useState(false);

    useEffect(() => {
        let cancelled = false;
        fetchWithCache<{ months?: Month[] }>('/api/leaderboard/monthly', { credentials: 'include' }, 300)
            .then(data => {
                if (cancelled || !Array.isArray(data.months)) return;
                setMonths(data.months);
                setSelected(data.months[0]?.month ?? null);
            })
            .catch(() => { /* the board works without the podium */ });
        return () => { cancelled = true; };
    }, []);

    const current = months.find(m => m.month === selected);
    if (!current) return null;
    const byRank = (rank: 1 | 2 | 3) => current.top.find(t => t.rank === rank);

    return (
        <div className="rounded-xl border border-white/5 bg-[#121212] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-white">
                        Monthly top 3
                        {!current.complete && <span className="text-[11px] font-normal text-white/40">· so far</span>}
                    </div>
                    <p className="text-[11px] text-white/40 mt-0.5">
                        {current.complete
                            ? `Problems solved in ${current.label}`
                            : `Problems solved in ${current.label} · resets each month`}
                    </p>
                </div>
                <div className="flex items-center gap-1.5 max-w-full">
                    <div ref={info.ref} className="relative">
                        <button type="button" aria-label="How the monthly podium works" aria-expanded={info.open}
                            onClick={() => { info.setOpen(o => !o); month.setOpen(false); }}
                            className="inline-flex size-7 items-center justify-center rounded-lg text-white/50 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer">
                            <Info size={15} />
                        </button>
                        {info.open && (
                            <div role="dialog" className="absolute right-0 top-9 z-30 w-[min(20rem,calc(100vw-3rem))] rounded-xl border border-white/10 bg-[#1a1a1a] p-3.5 shadow-xl">
                                <div className="mb-2 text-xs font-semibold text-white">How the monthly podium works</div>
                                <ul className="space-y-1.5 text-[11px] leading-relaxed text-white/60 list-disc pl-4">
                                    {RULES.map(r => <li key={r}>{r}</li>)}
                                </ul>
                            </div>
                        )}
                    </div>
                    {months.length > 1 && (
                        <div ref={month.ref} className="relative">
                            <button type="button" aria-haspopup="listbox" aria-expanded={month.open}
                                onClick={() => { month.setOpen(o => !o); info.setOpen(false); }}
                                className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-white/[0.08] pl-2.5 pr-2 text-xs text-white hover:bg-white/[0.12] transition-colors cursor-pointer">
                                {current.label}
                                <ChevronDown size={13} className={`text-white/50 transition-transform ${month.open ? 'rotate-180' : ''}`} />
                            </button>
                            {month.open && (
                                <ul role="listbox" className="absolute right-0 top-9 z-30 min-w-40 rounded-xl border border-white/10 bg-[#1a1a1a] p-1 shadow-xl">
                                    {months.map(m => (
                                        <li key={m.month} role="option" aria-selected={m.month === selected}>
                                            <button type="button" onClick={() => { setSelected(m.month); month.setOpen(false); }}
                                                className={`flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${m.month === selected ? 'bg-white/[0.08] text-white' : 'text-white/60 hover:bg-white/[0.06] hover:text-white'}`}>
                                                {m.label}
                                                {m.month === selected && <Check size={13} className="text-[#E8C15A]" />}
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    )}
                    <button type="button" onClick={() => setRewardsOpen(true)}
                        className="shrink-0 inline-flex items-center gap-1.5 h-7 px-3 rounded-lg bg-[#E8C15A] text-black text-xs font-semibold hover:bg-[#d4ad45] transition-colors cursor-pointer">
                        <Award size={13} /> Win badges
                    </button>
                </div>
            </div>
            <div className="flex items-end gap-3 max-w-md mx-auto">
                <Place rank={2} entry={byRank(2)} />
                <Place rank={1} entry={byRank(1)} />
                <Place rank={3} entry={byRank(3)} />
            </div>
            {rewardsOpen && <PodiumRewards onClose={() => setRewardsOpen(false)} />}
        </div>
    );
}
