'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight, Heart, Search, Skull } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useArena } from '@/hooks/useArena';
import { useDashboardStats } from '@/hooks/useDashboardStats';
import { useRoom } from '@/hooks/useRoom';
import { runSketch } from '@/components/landing/home/sketch';
import type { ArenaState, Fight, Move } from '@/lib/leaderboard/arena';
import { FIGHTS, kindOf, type FightKind } from '@/lib/leaderboard/fight';
import { PRIZE, ended, fighting, letters, looks, waiting, type Cast } from './scenes';
import { useRivals, type Rival } from './useRivals';
import { markSeen, seen as saw, TRAILER_KEY, WELCOME_SEEN, welcomeWaits } from '@/lib/welcome';
import dynamic from 'next/dynamic';

const Trailer = dynamic(() => import('./Trailer'), { ssr: false });

const muted = 'text-[var(--color-text-secondary)]';
const line = 'border-[var(--color-line)]';
const side = 'px-5 sm:px-8';
const title = 'text-[28px] font-medium leading-tight sm:text-[36px]';
const button = 'ui-button-primary !min-h-[52px] !px-7 !text-base max-sm:w-full';
const quiet = `min-h-11 text-base ${muted} hover:text-white disabled:opacity-50`;
const first = (name: string) => name.split(' ')[0];

type Draw = (g: CanvasRenderingContext2D, t: number, W: number, family: string) => void;
/** A drawing that fills its place. It reads the newest `draw`, so a change does not start it again. */
function Art({ draw, high = 600 }: { draw: Draw; high?: number }) {
    const ref = useRef<HTMLCanvasElement>(null), latest = useRef(draw);
    useEffect(() => { latest.current = draw; }, [draw]);
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const wide = () => (el.clientWidth / el.clientHeight) * high;
        return runSketch(el, () => ({ width: wide(), height: high, floor: 99999 }), (g, t, family) => latest.current(g, t, wide(), family), 9999, 16);
    }, [high]);
    return <span aria-hidden className="ui-art !absolute inset-0 !bg-transparent"><canvas ref={ref} /></span>;
}

/** What a side has left. Many hearts become one heart and a bar. */
function Hearts({ name, left, all, mine }: { name: string; left: number; all: number; mine: boolean }) {
    const ink = mine ? 'fill-[var(--color-accent)] text-[var(--color-accent)]' : 'fill-[var(--color-blue)] text-[var(--color-blue)]';
    return (
        <div className={`min-w-0 flex-1 ${mine ? '' : 'text-right'}`}>
            <p className={`mb-1.5 truncate text-lg font-medium sm:mb-2 sm:text-2xl ${mine ? 'text-[var(--color-accent)]' : ''}`}>{name}</p>
            <div role="img" aria-label={`${left} of ${all} hearts`} className={`flex items-center gap-[2px] sm:gap-1.5 ${mine ? '' : 'flex-row-reverse'}`}>
                {all <= 10
                    ? Array.from({ length: all }, (_, i) => <Heart key={i} strokeWidth={1.8} className={`size-[13px] transition-[color,fill,transform] duration-500 sm:size-6 lg:size-[30px] ${i < left ? ink : 'scale-90 text-white/25'}`} />)
                    : <><Heart className={`size-5 shrink-0 sm:size-7 ${ink}`} /><span className="text-lg font-medium tabular-nums sm:text-2xl">{left}</span><span className={`mx-1 flex h-3 max-w-[300px] flex-1 overflow-hidden rounded-[4px] bg-white/[0.1] ${mine ? '' : 'justify-end'}`}><span className={`rounded-[4px] transition-[width] duration-700 ${mine ? 'bg-[var(--color-accent)]' : 'bg-[var(--color-blue)]'}`} style={{ width: `${(left / all) * 100}%` }} /></span></>}
            </div>
        </div>
    );
}

/** A full picture with words over its lower edge. */
function Scene({ draw, top, heading, gold, about, actions, error }: { draw: Draw; top?: ReactNode; heading: string; gold?: boolean; about: ReactNode; actions: ReactNode; error: string }) {
    return (
        <div className="relative flex min-h-0 flex-1 flex-col">
            {/* On a phone the words stand under the picture, not on it */}
            <div className="relative min-h-0 flex-1 max-lg:order-1 lg:absolute lg:inset-0"><Art draw={draw} /></div>
            {top && <div className={`relative bg-gradient-to-b from-black via-black/80 to-transparent pb-3 pt-4 lg:pb-8 ${side}`}>{top}</div>}
            <div className={`relative flex flex-wrap items-end justify-between gap-x-8 gap-y-3 pb-7 pt-4 max-lg:order-2 lg:mt-auto lg:bg-gradient-to-t lg:from-black lg:via-black/90 lg:to-transparent lg:pt-20 ${side}`}>
                <div aria-live="polite" className="min-w-0 max-w-[60ch]"><h1 className={`${title} ${gold ? 'text-[var(--color-accent)]' : ''}`}>{heading}</h1><p className="mt-1 text-base leading-6 text-white/80 sm:text-lg">{about}</p>{error && <p role="alert" className="mt-2 text-base text-[var(--color-bad)]">{error}</p>}</div>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 max-sm:w-full">{actions}</div>
            </div>
        </div>
    );
}

const ago = (at: string) => { const m = Math.round((Date.now() - +new Date(at)) / 6e4); return m < 2 ? 'just now' : m < 60 ? `${m} minutes ago` : m < 120 ? 'an hour ago' : m < 1440 ? `${Math.round(m / 60)} hours ago` : m < 2880 ? 'yesterday' : `${Math.round(m / 1440)} days ago`; };
const left = (f: Fight) => (f.daysLeft === 1 ? 'Last day' : `${f.daysLeft} days`);

/** The three fights as cards with what they bring. */
const PRIZE_ART = Object.fromEntries(FIGHTS.map((f) => [f.prize, ((g, t, W, family) => { g.translate(W / 2, 150); const fit = Math.min(1, W / 290); g.scale(fit, fit); PRIZE[f.prize](g, t, family); }) as Draw])) as Record<FightKind['prize'], Draw>;
function Choose({ rival, busy, error, onBack, onAsk }: { rival: Rival; busy: boolean; error: string; onBack: () => void; onAsk: (fight: FightKind['id']) => void }) {
    const [picked, setPicked] = useState<FightKind['id']>('quick');
    const name = first(rival.name);
    return (
        <div className={`flex min-h-0 flex-1 flex-col pb-7 pt-5 max-lg:overflow-y-auto ${side}`}>
            <h1 className={title}>What do you fight {name} for?</h1>
            <div role="radiogroup" aria-label="Fight" className="mt-5 grid shrink-0 gap-3 lg:min-h-0 lg:flex-1 lg:shrink lg:grid-cols-3 lg:gap-5">
                {FIGHTS.map((f) => {
                    const on = f.id === picked;
                    return (
                        <button key={f.id} type="button" role="radio" aria-checked={on} onClick={() => setPicked(f.id)} className={`flex overflow-hidden rounded-[14px] border text-left transition-colors lg:min-h-0 lg:flex-col ${on ? 'border-[var(--color-accent)] bg-[var(--color-raised)]' : `${line} bg-[var(--color-surface)] hover:border-white/30`}`}>
                            <span className="relative block w-[112px] shrink-0 bg-black lg:min-h-0 lg:w-full lg:flex-1"><Art draw={PRIZE_ART[f.prize]} high={300} /></span>
                            <span className="min-w-0 flex-1 px-4 py-4 lg:flex-none lg:px-6 lg:py-5">
                                <span className="flex flex-wrap items-baseline justify-between gap-x-3"><span className={`text-xl font-medium lg:text-2xl ${on ? 'text-[var(--color-accent)]' : ''}`}>{f.name}</span><span className={`flex items-center gap-1.5 text-[15px] ${muted}`}><Heart size={16} className="fill-current" aria-hidden /><span className="sr-only">Hearts: </span>{f.hearts}, {f.time}</span></span>
                                <span className="mt-1 block text-base lg:text-[17px]">Win {f.win}</span>
                            </span>
                        </button>
                    );
                })}
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                <button type="button" disabled={busy} onClick={() => onAsk(picked)} className={button}>{busy ? 'Sending' : `Challenge ${name}`}</button>
                <button type="button" onClick={onBack} className={quiet}>Someone else</button>
                {error ? <p role="alert" className="text-base text-[var(--color-bad)]">{error}</p> : <p className={`max-w-[68ch] text-[15px] leading-6 ${muted}`}>Every new problem you solve takes a heart from {name}. The first without hearts loses, and the winner takes the other one&apos;s flag. It starts only if {name} accepts.</p>}
            </div>
        </div>
    );
}

/** One skull is easier than you, two is about your level, three is harder. */
function Level({ level }: { level: Rival['level'] }) {
    const name = ['Easier than you', 'About your level', 'Harder than you'][level - 1];
    return <span role="img" aria-label={name} title={name} className="flex gap-1">{[1, 2, 3].map((i) => <Skull key={i} size={18} strokeWidth={1.8} className={i <= level ? 'text-[var(--color-blue)]' : 'text-white/15'} />)}</span>;
}

/** Who you can fight, and the fights that run now. */
function Rivals({ arena, onRival }: { arena: ArenaState; onRival: (rival: Rival) => void }) {
    const { user } = useAuth();
    const rivals = useRivals(user?.id);
    const [find, setFind] = useState('');
    const [fights, setFights] = useState(false);
    const word = find.trim().toLowerCase();
    const found = rivals?.filter((m) => m.name.toLowerCase().includes(word));
    const empty = (text: string) => <p className={`px-5 py-12 text-base sm:px-7 ${muted}`}>{text}</p>;
    return (
        <aside className={`flex min-h-0 flex-col max-lg:flex-1 max-lg:border-t lg:w-[40.8%] lg:border-l ${line}`}>
            <div className={`flex h-16 shrink-0 items-center gap-3 border-b px-5 sm:px-7 lg:h-[var(--bar)] ${line}`}>
                <div role="group" aria-label="Show" className="ui-tabs !w-auto shrink-0">
                    {['Rivals', 'Fights'].map((name, i) => <button key={name} type="button" aria-pressed={fights === !!i} onClick={() => setFights(!!i)} className="ui-tab !flex-none">{name}</button>)}
                </div>
                {!fights && <label className="flex h-full min-w-0 flex-1 items-center gap-3 lg:pl-3"><Search size={18} aria-hidden className={`shrink-0 ${muted}`} />
                    <input type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find a member" aria-label="Find a member" className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-[var(--color-text-secondary)]" />
                </label>}
            </div>
            <div className="scrollbar-hide min-h-0 flex-1 overflow-y-auto">
                {fights ? (arena.fights.length + arena.past.length ? (
                    [{ name: 'Running now', list: arena.fights }, { name: 'Your finished fights', list: arena.past }].map(({ name, list }) => !!list.length && <section key={name}>
                        <h2 className={`border-b px-5 pb-2 pt-4 text-sm sm:px-7 ${line} ${muted}`}>{name}</h2>
                        <ul>{list.map((f) => (
                            <li key={f.id} className={`flex min-h-[72px] items-center justify-between gap-4 border-b px-5 py-3 sm:px-7 ${line}`}>
                                <span className="min-w-0"><span className="block truncate text-base font-medium">{f.a.me ? 'You' : f.a.name} and {f.b.name}</span><span className={`block text-sm ${muted}`}>{kindOf(f.hearts).name}{f.result ? '' : `, ${left(f).toLowerCase()}`}{f.daysLeft && f.daysLeft > 1 ? ' left' : ''}</span></span>
                                <span className="shrink-0 text-right"><span className="block text-lg font-medium tabular-nums">{f.a.solved} : {f.b.solved}</span>{f.result && <span className={`block text-sm ${f.result === 'won' ? 'text-[var(--color-accent)]' : muted}`}>{{ won: 'Won', lost: 'Lost', draw: 'Draw' }[f.result]}</span>}</span>
                            </li>
                        ))}</ul>
                    </section>)
                ) : empty('No fights yet. Pick a rival and start the first one.'))
                    : rivals === undefined ? null : !found?.length ? empty(rivals ? user?.online ? 'Nobody with that name.' : 'Nobody with that name. Only members who solved something are here.' : 'The members did not load. Refresh the page.') : (
                        <ul>{found.map((m) => {
                            const busy = arena.busy.includes(m.id), holds = arena.holders.includes(m.id);
                            return (
                                <li key={m.id}><button type="button" disabled={busy} onClick={() => onRival(m)} className={`group flex min-h-[72px] w-full lg:min-h-[var(--row)] items-center justify-between gap-4 border-b px-5 text-left transition-colors focus-visible:-outline-offset-2 enabled:hover:bg-white/[0.08] disabled:opacity-50 sm:px-7 ${line}`}>
                                    <span className="min-w-0"><span className="block truncate text-[17px] font-medium group-enabled:group-hover:text-[var(--color-accent)]">{m.name}</span><span className={`block text-sm ${muted}`}>{m.solved} solved</span></span>
                                    <span className="flex shrink-0 items-center gap-3 text-sm">{busy ? <span className={muted}>In a fight</span> : holds && <span className="text-[var(--color-accent)]">Has your flag</span>}<Level level={m.level} /></span>
                                </button></li>
                            );
                        })}</ul>
                    )}
            </div>
        </aside>
    );
}

const SEEN = 'icpchue-arena-seen';
/** The last result this browser showed. */
function useSeen(userId?: number) {
    const [seen, setSeen] = useState<number>();
    const key = `${SEEN}-${userId}`;
    useEffect(() => {
        if (!userId) return;
        let at = 0;
        try { at = Number(localStorage.getItem(key)) || 0; } catch { /* it shows the result once more */ }
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setSeen(at);
    }, [key, userId]);
    return [seen, useCallback((id: number) => { try { localStorage.setItem(key, String(id)); } catch { /* only for this visit then */ } setSeen(id); }, [key])] as const;
}

export default function Arena() {
    const { user, profile } = useAuth();
    const { room } = useRoom(user?.id);
    const { arena, move, busy, error, clearError } = useArena();
    const { stats } = useDashboardStats();
    const [rival, setRival] = useState<Rival>();
    const [quitting, setQuitting] = useState(false);
    const [seen, see] = useSeen(user?.id);
    const [trailer, setTrailer] = useState(false);
    // The first visit starts with the trailer. The new year welcome comes before it
    useEffect(() => {
        const show = () => { if (!saw(TRAILER_KEY) && !welcomeWaits()) setTrailer(true); };
        show();
        window.addEventListener(WELCOME_SEEN, show);
        return () => window.removeEventListener(WELCOME_SEEN, show);
    }, []);
    const how = <button type="button" onClick={() => setTrailer(true)} className={quiet}>How it works</button>;
    const sheet = stats.currentSheet, solve = sheet ? `/dashboard/sheets/${sheet.levelSlug}/${sheet.slug}` : '/dashboard/sheets';

    const cast = (f?: Fight): Cast => ({ mine: looks(room?.look), theirs: f && looks(f.b.look) });
    const pick = (next?: Rival) => { clearError(); setRival(next); };
    const send = async (what: Move) => { if (await move(what)) { setRival(undefined); setQuitting(false); } };

    let screen: ReactNode = null;
    if (arena === null) screen = <div className={`flex flex-1 flex-col justify-center ${side}`}><h1 className={title}>The arena did not load</h1><p className={`mt-2 text-lg ${muted}`}>Check your connection and refresh the page.</p></div>;
    else if (arena && room && seen !== undefined) {
        const { mine, asked, incoming: [call], past: [last] } = arena, result = last && last.id !== seen ? last : undefined;
        if (result) {
            const name = first(result.b.name), kind = kindOf(result.hearts), won = result.result === 'won', flag = result.paid ? letters(won ? result.b.name : profile?.name ?? 'Me') : undefined, players = cast(result);
            const winner = won ? 'me' as const : result.result === 'lost' ? 'them' as const : null;
            screen = <Scene key="end" draw={(g, t, W, f) => ended(g, t, W, f, players, winner, flag)} gold={won} error=""
                heading={won ? `You beat ${name}` : winner ? `${name} beat you` : `You and ${name} are level`}
                about={!result.paid ? `${result.a.solved} hits to ${result.b.solved}. ${winner ? 'A prize needs at least half of the hearts.' : 'Nobody takes a flag.'}` : won ? `You won ${kind.win}. ${name}'s flag hangs in your room.${kind.prize === 'crown' ? ' Put the crown on in Customize.' : ''}` : `${name} took your flag. Beat them and it comes back.`}
                actions={<>
                    <button type="button" onClick={() => see(result.id)} className={quiet}>Back to the arena</button>
                    {won ? <Link href="/dashboard" onClick={() => see(result.id)} className={button}>See your room<ArrowRight size={18} aria-hidden /></Link>
                        : <button type="button" onClick={() => { see(result.id); if (!mine && !arena.busy.includes(result.b.id)) pick({ id: result.b.id, name: result.b.name, solved: 0, level: 2 }); }} className={button}>Fight back<ArrowRight size={18} aria-hidden /></button>}
                </>} />;
        } else if (mine) {
            const name = first(mine.b.name), toWin = mine.hearts - mine.a.solved, players = cast(mine);
            screen = <Scene key="fight" draw={(g, t, W, f) => fighting(g, t, W, f, players)} error={error}
                top={<div className="flex items-start justify-between gap-3"><Hearts name="You" left={mine.hearts - mine.b.solved} all={mine.hearts} mine /><div className="shrink-0 text-center"><p className="text-xl font-medium leading-7 sm:text-3xl sm:leading-8">{left(mine)}</p>{mine.daysLeft !== 1 && <p className={`text-sm sm:text-base ${muted}`}>left</p>}</div><Hearts name={mine.b.name.split(' ').slice(0, 2).join(' ')} left={toWin} all={mine.hearts} mine={false} /></div>}
                heading={quitting ? 'Give up?' : `${toWin} more ${toWin === 1 ? 'hit' : 'hits'} to win`}
                about={quitting ? `${name} wins this fight at once.` : arena.hit ? `${arena.hit.me ? 'You' : name} solved ${arena.hit.title} ${ago(arena.hit.at)}. ${arena.hit.me ? name : 'You'} lost a heart.` : 'Solve a new problem to take the first heart.'}
                actions={quitting ? <><button type="button" onClick={() => setQuitting(false)} className={quiet}>Keep fighting</button><button type="button" disabled={busy} onClick={() => send({ action: 'quit', id: mine.id })} className={button}>Yes, give up</button></>
                    : <><button type="button" onClick={() => setQuitting(true)} className={quiet}>Give up</button><Link href={solve} className={button}>Solve and hit<ArrowRight size={18} aria-hidden /></Link></>} />;
        } else if (rival) screen = <Choose rival={rival} busy={busy} error={error} onBack={() => pick()} onAsk={(fight) => send({ action: 'ask', rival: rival.id, fight })} />;
        else if (call) {
            const kind = kindOf(call.hearts), players = cast(call);
            screen = <Scene key="call" draw={(g, t, W, f) => waiting(g, t, W, f, players)} error={error} heading={`${call.b.name} challenges you`}
                about={`${kind.name}: ${kind.hearts} hearts each, ${kind.time}. The winner gets ${kind.prize === 'crown' ? 'the crown' : `a ${kind.prize}`} and the other one's flag. It starts only if you accept.`}
                actions={<>{how}<button type="button" disabled={busy} onClick={() => send({ action: 'refuse', id: call.id })} className={quiet}>Refuse</button><button type="button" disabled={busy} onClick={() => send({ action: 'accept', id: call.id })} className={button}>Accept the fight</button></>} />;
        } else if (asked) {
            const name = first(asked.b.name), kind = kindOf(asked.hearts), players = cast(asked);
            screen = <Scene key="asked" draw={(g, t, W, f) => waiting(g, t, W, f, { ...players, theirs: undefined })} error={error} heading={`Waiting for ${name}`}
                about={`${kind.name}, ${kind.hearts} hearts each. It starts only if ${name} accepts. They have 7 days to answer.`}
                actions={<button type="button" disabled={busy} onClick={() => send({ action: 'cancel', id: asked.id })} className="ui-button-secondary !min-h-[52px] max-sm:w-full">Take it back</button>} />;
        } else {
            const mineOnly = cast();
            screen = <div className="flex min-h-0 flex-1 max-lg:flex-col">
                <div className="relative h-[230px] shrink-0 lg:h-auto lg:min-w-0 lg:flex-1"><Art draw={(g, t, W, f) => waiting(g, t, W, f, mineOnly)} /><div className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/85 to-transparent pb-4 pt-14 lg:pb-7 lg:pt-20 ${side}`}><h1 className={title}>Who do you want to fight?</h1>{how}</div></div>
                <Rivals arena={arena} onRival={pick} />
            </div>;
        }
    }

    return (
        // Always the size of the window: a phone also has the bar at the bottom
        <div className="h-[calc(100dvh-9.5rem)] overflow-hidden md:h-[calc(100dvh-4rem)]">
            <div className="room flex !h-full flex-col">{screen}</div>
            {trailer && room && <Trailer cast={{ mine: looks(room.look), theirs: 'short' }} onClose={() => { markSeen(TRAILER_KEY); setTrailer(false); }} />}
        </div>
    );
}
