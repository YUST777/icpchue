'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ArrowRight, Award } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useDashboardStats } from '@/hooks/useDashboardStats';
import { MonthPicker } from '@/components/leaderboard/MonthPicker';
import { PodiumArt } from '@/components/leaderboard/PodiumArt';
import { fetchWithCache } from '@/lib/cache/api-cache';
import { addCacheBust } from '@/lib/cache/cache-version';
import { countryName } from '@/lib/auth/online';
import type { MonthlyPodium } from '@/lib/leaderboard/monthly';

const PodiumRewards = dynamic(() => import('@/components/leaderboard/PodiumRewards'), { ssr: false });

type Board = 'monthly' | 'level0' | 'level1' | 'codeforces' | 'countries' | 'online';
interface Row { key: string; name: string; score: number; note?: string; href?: string; me: boolean }

/** The parts of the overall board. The monthly race is apart. */
const BOARDS: { id: Board; label: string; about: string }[] = [
    { id: 'level0', label: 'Level 0', about: 'Level 0 is the newcomers and mentors.' },
    { id: 'level1', label: 'Level 1', about: 'Level 1 is the ECPC qualification teams.' },
    { id: 'codeforces', label: 'Codeforces', about: 'Your rating on Codeforces, after your first rated contest.' },
];
/** Online members have boards of their own. `level0` is where everybody's own board opens. */
const ONLINE_BOARDS: typeof BOARDS = [
    { id: 'level0', label: 'World', about: 'Everyone who joined with Google, from anywhere.' },
    { id: 'countries', label: 'Countries', about: 'The solves of everyone from a country, together. Pick yours in the settings.' },
    { id: 'codeforces', label: 'Codeforces', about: 'Your rating on Codeforces, after your first rated contest.' },
];
/** Only the owner and the instructors see this one from the Horus side. */
const STAFF_BOARD: (typeof BOARDS)[number] = { id: 'online', label: 'Online', about: 'Members who joined with Google. They do not see this side.' };

/** The board with everybody's solves added up by country, best first. */
function byCountry(rows: Row[], mine?: string): Row[] {
    const sums = new Map<string, { score: number; people: number }>();
    for (const { note, score } of rows) if (note) { const c = sums.get(note) ?? { score: 0, people: 0 }; sums.set(note, { score: c.score + score, people: c.people + 1 }); }
    return [...sums].map(([name, { score, people }]) => ({ key: name, name, score, note: people === 1 ? '1 member' : `${people} members`, me: name === mine })).sort((a, b) => b.score - a.score);
}
const PLACE_INK = ['text-[var(--color-accent)]', 'text-[#d3d8e0]', 'text-[#dc9a6a]'];

const muted = 'text-[var(--color-text-secondary)]';
const line = 'border-[var(--color-line)]';
const side = 'px-4 md:px-8 lg:px-[calc(2rem/var(--zoom))]';
const handleOf = (value?: string | null) => value?.trim().split('/').filter(Boolean).pop()?.toLowerCase();

/** The rows of a board, best first. `undefined` while loading, `null` when it did not load. */
function useBoard(board: Board | undefined, userId?: number, handle?: string) {
    const [loaded, setLoaded] = useState<{ board: Board; rows: Row[] | null }>();
    useEffect(() => {
        if (!board || board === 'monthly' || board === 'countries') return;
        let gone = false;
        const url = board === 'codeforces' ? '/api/leaderboard' : `/api/leaderboard/sheets?level=${board === 'online' ? 'online' : board === 'level1' ? 1 : 0}`;
        fetchWithCache<{ leaderboard?: { userId?: number; username?: string; studentId?: string | null; country?: string; solvedCount?: number; handle?: string; name?: string; rating?: number }[] }>(board === 'codeforces' ? addCacheBust(url) : url, { credentials: 'include' }, 300)
            .then(({ leaderboard }) => {
                const rows = (leaderboard ?? []).map((r): Row => board === 'codeforces'
                    ? { key: r.handle!, name: r.handle!, note: r.name, score: r.rating!, href: `https://codeforces.com/profile/${r.handle}`, me: !!handle && r.handle?.toLowerCase() === handle }
                    : { key: String(r.userId), name: r.username!, note: r.country, score: r.solvedCount!, href: r.studentId ? `/dashboard/profile/${r.studentId}` : undefined, me: Number(r.userId) === Number(userId) });
                if (!gone) setLoaded({ board, rows });
            })
            .catch(() => { if (!gone) setLoaded({ board, rows: null }); });
        return () => { gone = true; };
    }, [board, userId, handle]);
    return loaded?.board === board ? loaded?.rows : undefined;
}

/** A name that opens the person's profile, when they have a public one. */
function Person({ row, className = '', children }: { row: Pick<Row, 'href'>; className?: string; children: ReactNode }) {
    if (!row.href) return <span className={className}>{children}</span>;
    const outside = row.href.startsWith('http');
    return <Link href={row.href} {...(outside && { target: '_blank', rel: 'noopener noreferrer' })} className={className}>{children}</Link>;
}

export default function LeaderboardPage() {
    const { user, profile } = useAuth();
    const handle = handleOf(profile?.codeforces_data?.handle ?? profile?.codeforces_profile);
    const [picked, setPicked] = useState<Board>();
    const [months, setMonths] = useState<MonthlyPodium[] | null>();
    const [month, setMonth] = useState<string>();
    const [prizes, setPrizes] = useState(false);
    const { stats } = useDashboardStats();

    // It opens on your own board: a member of an ECPC team is only on Level 1
    const first = useBoard('level0', user?.id, handle);
    const second = useBoard(first && !first.some((r) => r.me) ? 'level1' : undefined, user?.id, handle);
    const own: Board | undefined = !first ? (first === null ? 'level0' : undefined) : first.some((r) => r.me) || second === null || (second && !second.some((r) => r.me)) ? 'level0' : second ? 'level1' : undefined;
    const board = picked ?? own;
    const monthly = board === 'monthly';
    const listed = useBoard(board, user?.id, handle);
    const online = !!user?.online;
    const boards = online ? ONLINE_BOARDS : user?.role === 'owner' || user?.role === 'instructor' ? [...BOARDS, STAFF_BOARD] : BOARDS;
    const countries = board === 'countries';
    const overall = countries ? first && byCountry(first, countryName(user?.country)) : listed;

    useEffect(() => {
        let gone = false;
        fetchWithCache<{ months?: MonthlyPodium[] }>('/api/leaderboard/monthly', { credentials: 'include' }, 300)
            .then((data) => { if (!gone) setMonths(data.months ?? []); })
            .catch(() => { if (!gone) setMonths(null); });
        return () => { gone = true; };
    }, []);

    const rated = board === 'codeforces';

    const race = monthly ? months?.find((m) => m.month === month) ?? months?.[0] : undefined;
    const rows = !monthly ? overall : months && (race?.ranking.map((p): Row => ({ key: String(p.userId), name: p.username, note: p.country, score: p.solved, href: p.studentId ? `/dashboard/profile/${p.studentId}` : undefined, me: p.userId === Number(user?.id) })) ?? []);
    const winners = (rows ?? []).filter((r) => r.score > 0).slice(0, 3);
    const daysLeft = race && !race.complete ? new Date(Number(race.month.slice(0, 4)), Number(race.month.slice(5)), 0).getDate() - new Date().getDate() + 1 : 0;

    const at = rows?.findIndex((r) => r.me) ?? -1;
    const me = at < 0 ? undefined : rows![at];
    // In the monthly race the third place is where the badges start
    const toBadge = me && monthly && at > 2 && !race?.complete ? rows![2].score - me.score + 1 : 0;

    const points = (n: number) => `${n} more ${rated ? (n === 1 ? 'point' : 'points') : n === 1 ? 'solve' : 'solves'}`;
    const headline = !me ? (countries ? 'Pick your country to play for it' : board === 'online' ? `${rows?.length} online members` : race?.complete ? 'You solved nothing that month' : rated ? 'You have no rating here yet' : board === 'level1' ? 'This board is for the ECPC teams' : own === 'level1' ? (monthly ? 'This race is for Level 0' : 'Your own board is Level 1') : 'Solve one problem to enter')
        : race?.complete ? `You finished #${at + 1} of ${rows!.length}`
        : !me.score && !countries ? 'Solve one problem to climb'
        : countries ? `${me.name} is #${at + 1} of ${rows!.length}` : `You are #${at + 1} of ${rows!.length}`;
    const above = me && at > 0 && !race?.complete ? `${points(rows![at - 1].score - me.score + 1)} to take #${at}` : '';
    const sheet = stats.currentSheet;
    const play = countries && !me ? { href: '/welcome', text: 'Pick your country' } : rated ? { href: 'https://codeforces.com/contests', text: 'Find a contest' } : { href: sheet ? `/dashboard/sheets/${sheet.levelSlug}/${sheet.slug}` : '/dashboard/sheets', text: sheet ? `Continue sheet ${sheet.letter}` : 'Start solving' };

    // The list opens on your own place
    const box = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const list = box.current, row = list?.children[at] as HTMLElement | undefined;
        if (list && row) list.scrollTop = at * row.offsetHeight - list.clientHeight / 2;
    }, [board, race?.month, at]);

    return (
        <div className="room lg:flex">
            <div className="flex min-w-0 flex-col lg:w-[59.2%]">
                <div className={`room-bar ${side}`}>
                    <div role="group" aria-label="Leaderboard" className="ui-tabs">
                        {[{ on: !monthly, label: 'Overall', go: own }, { on: monthly, label: 'Monthly', go: 'monthly' as const }].map((b) => (
                            <button key={b.label} type="button" aria-pressed={b.on} onClick={() => { setPicked(b.go); }} className="ui-tab">{b.label}</button>
                        ))}
                    </div>
                    <p className={`text-[15px] ${muted}`}>{!monthly ? (rated ? 'Rating today' : 'Every solve this season') : !race ? '' : race.complete ? `${race.label}, finished` : `${race.label.split(' ')[0]}, ${daysLeft === 1 ? 'last day' : `${daysLeft} days left`}`}</p>
                </div>

                    <div className="relative h-[250px] shrink-0 lg:h-auto lg:min-h-0 lg:flex-1"><PodiumArt filled={Math.min(3, winners.length)} /></div>
                    <div className="flex shrink-0 flex-col lg:h-[var(--words)]">
                    <ol className={`grid min-h-[72px] shrink-0 grid-cols-3 items-center border-t text-center ${line}`}>
                        {[1, 0, 2].map((i) => (
                            <li key={i} style={{ order: i === 0 ? 1 : i === 1 ? 0 : 2 }} className="min-w-0 px-2 py-2">
                                {winners[i] ? (
                                    <Person row={winners[i]} className="group block">
                                        <span className={`block truncate text-[15px] font-medium group-hover:underline lg:text-[17px] ${PLACE_INK[i]}`}><span className="sr-only">Place {i + 1}: </span>{winners[i].name}</span>
                                        <span className={`block text-sm tabular-nums ${muted}`}>{winners[i].score}{!rated && ' solved'}</span>
                                    </Person>
                                ) : <span className={`text-sm ${muted}`}>{rows ? 'Still free' : ''}</span>}
                            </li>
                        ))}
                    </ol>
                    <div className={`room-words lg:!h-auto lg:flex-1 ${side}`}>
                        <p className="min-h-[60px] min-w-0">{!!rows?.length && <><span className="room-title">{headline}</span><span className={`block text-base ${muted}`}>{[above, toBadge > 0 && `${toBadge} to a podium badge`].filter(Boolean).join(', ')}</span></>}</p>
                        <div className="room-go"><Link href={play.href} {...(rated && { target: '_blank', rel: 'noopener noreferrer' })} className="ui-button-primary">{play.text}<ArrowRight size={16} aria-hidden /></Link></div>
                    </div>
                    </div>
            </div>

            <section aria-label="Ranking" className={`flex min-w-0 flex-col border-t lg:flex-1 lg:border-l lg:border-t-0 ${line}`}>
                <div className="room-bar px-4 md:px-8 lg:px-7">
                    <h1 className="text-2xl font-medium">Leaderboard</h1>
                    {monthly ? (
                        <span className="flex items-center gap-2">
                            {race && <MonthPicker months={months!} value={race.month} onPick={(m) => { setMonth(m); }} />}
                            <button type="button" onClick={() => setPrizes(true)} className={`flex h-12 items-center gap-2 rounded-[9px] border bg-[var(--color-surface)] px-4 text-[15px] transition-colors hover:border-[var(--color-accent)]/50 hover:text-[var(--color-accent)] ${line}`}><Award size={17} aria-hidden />Win badges</button>
                        </span>
                    ) : (
                        <div role="group" aria-label="Board" className="ui-tabs">
                            {boards.map((b) => (
                                <button key={b.id} type="button" aria-pressed={b.id === board} onClick={() => { setPicked(b.id); }} className="ui-tab">{b.label}</button>
                            ))}
                        </div>
                    )}
                </div>
                <div ref={box} className="scrollbar-hide relative min-h-0 flex-1 lg:overflow-y-auto">
                    {/* Your own row never leaves the list: it stops at the edge you scroll it over */}
                    {rows?.map((r, i) => (
                        <Person key={r.key} row={r} className={`room-row px-4 transition-colors md:px-8 lg:px-7 ${r.me ? 'sticky bottom-[72px] top-14 z-10 bg-[#1B1B1B] md:bottom-0 md:top-16 lg:top-0' : 'relative hover:bg-white/[0.08]'}`}>
                            <span className={`flex w-9 shrink-0 text-2xl font-medium tabular-nums ${r.me ? 'text-[var(--color-accent)]' : 'text-[#5596FB]'}`}>
                                {i + 1}
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className={`block truncate text-[17px] font-medium leading-6 ${r.me ? 'text-[var(--color-accent)]' : ''}`}>{r.name}{r.me && !countries && ' (you)'}</span>
                                {r.note && <span className={`block truncate text-[13px] leading-4 ${muted}`}>{r.note}</span>}
                            </span>
                            <span className="text-lg font-medium tabular-nums">{r.score}</span>
                        </Person>
                    ))}
                    {(rows === null || rows?.length === 0) && (
                        <div className="px-4 py-16 md:px-8 lg:px-7">
                            <p className="text-2xl font-medium">{rows ? 'Nobody is here yet' : 'The board did not load'}</p>
                            <p className={`mt-2 text-base ${muted}`}>{rows ? 'It fills up with the first solve.' : 'Check your connection and refresh the page.'}</p>
                        </div>
                    )}
                </div>
                <p className={`shrink-0 border-t px-4 py-3 text-sm md:px-8 lg:px-7 ${rows?.length ? '' : 'max-lg:hidden'} ${line} ${muted}`}>{monthly ? `${online ? '' : 'Level 0 only. '}Everyone starts again from 0 on the 1st.` : boards.find((b) => b.id === board)?.about ?? ' '}</p>
            </section>
            {prizes && <PodiumRewards onClose={() => setPrizes(false)} />}
        </div>
    );
}
