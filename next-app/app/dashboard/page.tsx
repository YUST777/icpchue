'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Lock, Shirt, Pencil } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { countryName } from '@/lib/auth/online';
import { getDisplayName } from '@/lib/utils';
import type { UserProfile } from '@/lib/types';
import { camps } from '@/lib/sessionData';
import { fetchWithCache } from '@/lib/cache/api-cache';
import { useDashboardStats, type CalendarDay, type CurrentSheet } from '@/hooks/useDashboardStats';
import { useArena } from '@/hooks/useArena';
import { useMyRank } from '@/hooks/useMyRank';
import { PARTS, ROOM, useRoom, type Part } from '@/hooks/useRoom';
import { BadgeShelf } from '@/components/dashboard/BadgeShelf';
import { RoomArt, RoomPiece } from '@/components/dashboard/RoomArt';
import { Fact } from '@/components/dashboard/Fact';
import { SideArt } from '@/components/dashboard/SideArt';
import DashboardOnboardingTour from '@/components/onboarding/DashboardOnboardingTour';

interface Problem { letter: string; title: string; userStatus: 'SOLVED' | 'ATTEMPTED' | null }

/** What to solve next on a sheet: a problem you already tried, or else the first untouched one. Null when all are solved, undefined until known. */
function useNextProblem(sheet: CurrentSheet | null) {
    const url = sheet && `/api/curriculum/details/${sheet.levelSlug}/${sheet.slug}`;
    const [next, setNext] = useState<Problem | null>();
    useEffect(() => {
        if (!url) return;
        let gone = false;
        fetchWithCache<{ problems: Problem[] }>(url, {}, 30)
            .then(({ problems }) => { if (!gone) setNext(problems.find((p) => p.userStatus === 'ATTEMPTED') ?? problems.find((p) => p.userStatus !== 'SOLVED') ?? null); })
            .catch(() => { /* the button still opens the sheet */ });
        return () => { gone = true; };
    }, [url]);
    return next;
}

// The newest camp comes first, and its newest session last
const camp = camps[0];
const session = camp.sessions[camp.sessions.length - 1];


const ROLES: Record<string, string> = { owner: 'Founder', instructor: 'Instructor', mentor: 'Mentor', admin: 'Admin' };

const muted = 'text-[var(--color-text-secondary)]';
const side = 'px-4 md:px-8 lg:px-[calc(2rem/var(--zoom))]';
/** A part of the page. Thin lines keep the parts apart, there are no boxes. */
const part = `group relative overflow-hidden border-t border-[var(--color-line)] py-6 ${side}`;
/** The fire stops growing here. */
const FULL_FIRE = 30;
const lift = 'transition-colors hover:bg-white/[0.08] focus-visible:-outline-offset-2';
const big = 'text-2xl font-medium leading-tight lg:text-[28px]';
const shade = (count: number) => (count === 0 ? 'bg-white/[0.08]' : count <= 2 ? 'bg-[var(--color-accent)]/65' : 'bg-[var(--color-accent-hover)]');

/** The last three months, one square per day. Seven rows fill the whole height of the part, and the oldest weeks fade out behind the words. */
function Squares({ weeks, today }: { weeks: CalendarDay[][]; today: string }) {
    const solved = weeks.flat().reduce((sum, day) => sum + day.count, 0);
    return (
        <span role="img" aria-label={`${solved} problems solved in the last three months`} className="absolute inset-y-0 left-0 right-[20%] flex justify-end gap-[3px] overflow-hidden [container-type:size] [mask-image:linear-gradient(90deg,transparent_36%,#000_66%)]">
            {weeks.map((week) => (
                <span key={week[0].date} className="flex shrink-0 flex-col gap-[3px]">
                    {week.map(({ date, count }) => (
                        <span key={date} title={`${count} solved, ${new Date(date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })}`}
                            className={`size-[calc((100cqh-18px)/7)] rounded-[3px] ${shade(count)} ${date === today ? 'ring-2 ring-inset ring-white/80' : ''}`} />
                    ))}
                </span>
            ))}
        </span>
    );
}

/** Dashboard and profile in one page, laid out like the sheets, the sessions and the leaderboard: a scene on the left, the parts of your training on the right. */
export default function DashboardHome() {
    const { user, profile: authProfile } = useAuth();
    const profile = authProfile as unknown as UserProfile | null;
    const { stats, loading, calendarWeeks, todayStr } = useDashboardStats();
    const mine = useMyRank();
    const { room, pick } = useRoom(user?.id);
    const { arena } = useArena();
    const wins = arena?.wins ?? 0;
    const won = useMemo(() => (arena ? { wins: arena.wins, prizes: arena.prizes, flags: arena.flags.map((f) => f.name) } : undefined), [arena]);
    const [editing, setEditing] = useState<Part | null>(null);

    const sheet = stats.currentSheet;
    const next = useNextProblem(sheet);

    const handle = user?.email?.split('@')[0];
    const name = getDisplayName(profile?.name) || handle || 'Member';
    const codeforces = profile?.codeforces_profile?.trim().split('/').filter(Boolean).pop();
    const rating = profile?.codeforces_data?.rating;
    const role = ROLES[(user?.role || profile?.role || '').toLowerCase()] ?? 'Trainee';

    const sheetHref = sheet ? `/dashboard/sheets/${sheet.levelSlug}/${sheet.slug}` : '/dashboard/sheets';
    const main = !loading && !sheet ? { href: sheetHref, action: 'Start solving', note: 'Open the first sheet and solve problem A.' }
        : next === null ? { href: '/dashboard/sheets', action: 'Choose a sheet', note: `You solved all of ${sheet?.name}.` }
        : { href: next ? `${sheetHref}/${next.letter}` : sheetHref, action: 'Continue solving', note: next ? `${next.letter}. ${next.title}` : '' };

    return (
        <div className="room lg:flex">
            <DashboardOnboardingTour delay={1500} />

            <div className="flex min-w-0 flex-col lg:w-[59.2%]">
                <header className={`room-bar max-lg:!gap-y-1 ${side}`}>
                    <h1 className="room-title flex min-w-0 items-center lg:!text-[28px]"><span className="min-w-0 truncate">{name}</span><Link href="/dashboard/settings" aria-label="Change your name or username" title="Change your name or username" className="flex size-11 shrink-0 items-center justify-center rounded-lg text-[var(--color-text-secondary)] hover:text-white"><Pencil size={16} aria-hidden /></Link></h1>
                    <p className={`truncate text-[15px] ${muted}`}><span className="mr-3 text-[var(--color-accent)]">{role}</span>{user?.online ? [user.username && `@${user.username}`, countryName(user.country) ?? 'Online'].filter(Boolean).join(', ') : `@${user?.username ?? (profile?.student_id || handle)}`}{codeforces && `, ${codeforces}${rating ? ` (${rating})` : ''} on Codeforces`}</p>
                </header>

                <div data-tour="room" className="relative h-[290px] shrink-0 lg:h-auto lg:min-h-0 lg:flex-1">
                    {room && <RoomArt room={room} won={won} />}
                    {!editing && <button type="button" onClick={() => setEditing('hat')} className="absolute bottom-4 right-4 flex h-10 items-center gap-2 rounded-[9px] border border-[var(--color-line)] bg-[var(--color-page)] px-4 text-[15px] transition-colors hover:border-[var(--color-accent)]/50 hover:text-[var(--color-accent)]"><Shirt size={17} aria-hidden />Customize</button>}
                </div>

                {editing && room ? (
                    <section aria-label="Customize your room" className={`room-words ${side}`}>
                        <div className="flex items-center justify-between gap-3 max-sm:contents">
                            <div role="group" aria-label="What to change" className="ui-tabs max-sm:!grid max-sm:grid-cols-3">
                                {PARTS.map((p) => <button key={p} type="button" aria-pressed={p === editing} onClick={() => setEditing(p)} className="ui-tab">{ROOM[p].label}</button>)}
                            </div>
                            <button type="button" onClick={() => setEditing(null)} className="ui-button-primary max-sm:order-last max-sm:w-full">Done</button>
                        </div>
                        <div role="group" aria-label={ROOM[editing].label} className="grid min-h-0 flex-1 grid-cols-3 gap-2.5 sm:auto-cols-fr sm:grid-flow-col sm:grid-cols-none">
                            {Object.entries(ROOM[editing].options).map(([id, label]) => {
                                const locked = id === 'crown' && !arena?.prizes.crown, on = room[editing] === id;
                                const look = `group/piece flex min-w-0 flex-col overflow-hidden rounded-[10px] border text-left transition-colors ${on ? 'border-[var(--color-accent)] bg-[var(--color-raised)]' : 'border-[var(--color-line)] bg-[var(--color-surface)] hover:border-white/30'}`;
                                const inside = <>
                                    <span className="relative block h-24 bg-black lg:h-auto lg:min-h-0 lg:flex-1"><RoomPiece part={editing} room={{ ...room, ...((editing === 'colour' || editing === 'look') && { hat: 'none' }), [editing]: id }} />{locked && <span className="absolute inset-0 flex items-start justify-end bg-black/55 p-2"><Lock size={15} aria-hidden /></span>}</span>
                                    <span className={`flex h-10 shrink-0 items-center justify-center px-1.5 text-[15px] ${on ? 'font-medium text-[var(--color-accent)]' : locked ? muted : ''}`}><span className="truncate">{locked ? 'Win a War' : label}</span></span>
                                </>;
                                return locked
                                    ? <Link key={id} href="/dashboard/arena" aria-label="Crown. Win a War in the arena to wear it" className={look}>{inside}</Link>
                                    : <button key={id} type="button" aria-pressed={on} onClick={() => pick(editing, id)} className={look}>{inside}</button>;
                            })}
                        </div>
                    </section>
                ) : (
                    <div className={`room-words ${side}`}>
                        <div className="lg:pt-2">
                            <p className="room-title min-h-9">{mine ? `You are #${mine.rank} of ${mine.of}` : mine === null && 'Solve one problem to enter the leaderboard'}</p>
                            {mine?.next && <p className={`mt-1 text-base ${muted}`}>{mine.next} more {mine.next === 1 ? 'solve' : 'solves'} to take #{mine.rank - 1}</p>}
                            {!loading && !!mine?.solved && (
                                <p className="mt-4 flex gap-10">
                                    <Fact value={mine.solved}>{mine.solved === 1 ? 'problem solved' : 'problems solved'}</Fact>
                                    <Fact value={stats.maxStreak}>{stats.maxStreak === 1 ? 'day, your best streak' : 'days, your best streak'}</Fact>
                                    {wins > 0 && <Link href="/dashboard/arena" className="group/arena hover:text-[var(--color-accent)]"><Fact value={wins}>{wins === 1 ? 'arena win' : 'arena wins'}</Fact></Link>}
                                </p>
                            )}
                        </div>
                        <div data-tour="go" className="room-go">
                            <Link href={main.href} className="ui-button-primary">{main.action}<ArrowRight size={18} aria-hidden="true" /></Link>
                            <span className={`min-h-6 min-w-0 truncate text-[15px] leading-6 ${muted}`}>{main.note}</span>
                        </div>
                    </div>
                )}
            </div>

            <div data-tour="mine" className="flex min-w-0 flex-col lg:flex-1 lg:border-l lg:border-[var(--color-line)]">
                <Link href={sheetHref} className={`${part} ${lift} flex min-h-[160px] items-stretch lg:min-h-0 lg:flex-1 lg:border-t-0`}>
                    {!loading && <>
                        <span className="flex min-w-0 max-w-[72%] flex-1 flex-col justify-between">
                            <span><span className={`block text-base ${muted}`}>Current sheet</span><span className={`mt-1 line-clamp-2 ${big}`}>{sheet?.name ?? 'Choose a sheet'}</span></span>
                            <span className={muted}>{sheet ? `${sheet.solvedCount} of ${sheet.totalProblems} solved` : 'Level 0 is the place to start'}</span>
                        </span>
                        <SideArt kind="letter" text={sheet?.letter ?? 'A'} />
                        {sheet && <span aria-hidden className="absolute bottom-0 left-0 z-10 h-[3px] bg-[var(--color-accent)]" style={{ width: `${(sheet.solvedCount / Math.max(1, sheet.totalProblems)) * 100}%` }} />}
                    </>}
                </Link>

                <section aria-label="Streak" className={`${part} flex min-h-[190px] items-stretch lg:min-h-0 lg:flex-1`}>
                    <Squares weeks={calendarWeeks} today={todayStr} />
                    <span className="pointer-events-none relative flex min-w-0 flex-col justify-between">
                        <span className={`text-base ${muted}`}>Streak</span>
                        <span className={`${big} whitespace-nowrap`}>{!loading && `${stats.streak} ${stats.streak === 1 ? 'day' : 'days'}`}<span className={`block min-h-5 whitespace-normal text-sm font-normal leading-5 ${muted}`}>{!loading && (stats.activity[todayStr] ? 'You solved today' : 'Solve one today')}</span></span>
                    </span>
                    {!loading && <SideArt kind="fire" value={0.24 + 0.76 * Math.min(1, stats.streak / FULL_FIRE)} />}
                </section>

                <section aria-label="Badges" className={`${part} lg:min-h-0 lg:flex-1`}><BadgeShelf signedIn={Boolean(user)} /></section>

                <Link href={`/dashboard/sessions/${camp.slug}/${session.slug}`} className={`${part} ${lift} flex min-h-[140px] flex-col justify-between lg:min-h-0 lg:flex-1`}>
                    <span className={`text-base ${muted}`}>Newest session</span>
                    <span className="max-w-[72%] text-xl font-medium leading-7 lg:text-2xl lg:leading-8">{session.title}</span>
                    <SideArt kind="play" />
                </Link>
            </div>
        </div>
    );
}
