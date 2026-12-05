'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Award } from 'lucide-react';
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
export default function MonthlyPodium() {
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
                <div className="flex items-center gap-1.5 overflow-x-auto max-w-full">
                    {months.length > 1 && (
                        <select aria-label="Choose month" value={selected ?? ''} onChange={e => setSelected(e.target.value)}
                            className="shrink-0 h-7 rounded-lg bg-white/[0.08] px-2 text-xs text-white outline-none cursor-pointer">
                            {months.map(m => <option key={m.month} value={m.month} className="bg-[#121212]">{m.label}</option>)}
                        </select>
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
            <ul className="mt-4 space-y-1 border-t border-white/5 pt-3 text-[11px] leading-relaxed text-white/45 list-disc pl-4">
                <li>Rank is the number of different Level 0 problems you solve inside the calendar month (Cairo time). Counts start again from 0 on the 1st.</li>
                <li>Tie: whoever reached that count first ranks higher.</li>
                <li>When the month ends, the top 3 each get their own badge for that month. Every month has its own badges.</li>
                <li>Level 1 team members and hidden accounts are not counted.</li>
            </ul>
            {rewardsOpen && <PodiumRewards onClose={() => setRewardsOpen(false)} />}
        </div>
    );
}
