'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Download, Share2, Volume2, VolumeX, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { runSketch } from '@/components/landing/home/sketch';
import { fetchWithCache } from '@/lib/cache/api-cache';
import { useRoom, type Room } from '@/hooks/useRoom';
import { countView } from '@/lib/welcome';
import type { Recap as Year } from '@/lib/recap/recap';
import { MONTHS, hourName, makeCard, spent, thousands, totalMinutes } from './card';
import { SCENES, type SceneName } from './scenes';
import { playRecap } from './sound';

const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
/** With a decimal, so that the parts add up to the total: 13.5 hours. */
const exact = (minutes: number) => (minutes < 90 ? spent(minutes) : `${(minutes / 60).toFixed(1)} hours`);
const many = (n: number, one: string) => `${thousands(n)} ${one}${n === 1 ? '' : 's'}`;

interface Page { scene: SceneName; lead: string; big: string; text: string }

/** The story, without the parts a member has nothing to show for. */
function pages(r: Year): Page[] {
    const top = Math.max(...r.months), best = MONTHS[r.months.indexOf(top)], busy = Math.max(...r.hours), hour = r.hours.indexOf(busy);
    const part = hour < 5 ? 'after midnight' : hour < 12 ? 'in the morning' : hour < 18 ? 'in the afternoon' : 'at night';
    const total = totalMinutes(r), sessions = r.minutes.recordings + r.minutes.live, matches = Math.round(total / 90), refused = r.submissions - r.accepted;
    const day = WEEK[r.week.indexOf(Math.max(...r.week))], printed = Math.round(r.lines / 50);
    const share = Math.floor((r.behind / Math.max(1, r.people - 1)) * 100);
    return [
        { scene: 'opening', lead: r.name, big: `Your ${r.year}`, text: 'One year of problems and tries. This is what you did with it.' },
        { scene: 'months', lead: 'You solved', big: many(r.solved, 'problem'), text: `${r.codeforces === null ? 'Codeforces did not answer, so only ICPC HUE is counted. Open this again later. ' : r.codeforces === r.solved ? 'All on Codeforces. ' : r.codeforces ? `${thousands(r.solved - r.codeforces)} on ICPC HUE and ${thousands(r.codeforces)} on Codeforces. ` : ''}${top === r.solved ? `All of them in ${best}.` : `${best} was your best month, with ${top} of them.`}` },
        ...(total >= 60 ? [{ scene: 'time', lead: 'You spent', big: spent(total), text: `As long as ${matches > 1 ? `${matches} football matches` : 'a football match'}. ${r.minutes.problems ? `${exact(r.minutes.problems)} on problems${sessions ? ` and ${exact(sessions)} in sessions` : ''}` : 'All of it in sessions'}, counted since October.` }] as Page[] : []),
        ...(r.submissions ? [
            { scene: 'days', lead: 'You showed up on', big: many(r.days.length, 'day'), text: `You sent ${many(r.submissions, 'submission')}, and ${r.accepted} came back accepted.${r.longestRun > 2 ? ` Your longest run was ${r.longestRun} days in a row.` : ''}` },
            { scene: 'hours', lead: `You are busiest ${part}`, big: hourName(hour), text: `${many(busy, 'submission')} came in that hour. No other hour had more. Your day of the week is ${day}.` },
            ...(refused > 0 ? [{ scene: 'verdicts', lead: 'You were refused', big: many(refused, 'time'), text: `${many(r.wrong, 'wrong answer')} and ${many(r.compile, 'compile error')}. You came back for ${r.accepted} accepted.` }] : []),
            ...(r.lines > 99 ? [{ scene: 'code', lead: 'You wrote', big: `${thousands(r.lines)} lines`, text: `Printed, your code on ICPC HUE would fill ${many(printed, 'page')}.` }] : []),
        ] as Page[] : []),
        ...(r.toughest ? [{ scene: 'climb', lead: 'You did not give up on', big: r.toughest.title, text: `It took ${r.toughest.tries} tries. The last one was accepted.` }] as Page[] : []),
        ...(r.behind > 0 ? [{ scene: 'crowd', lead: 'On our sheets, you solved more than', big: many(r.behind, 'member'), text: `${r.people} people solved a problem on ICPC HUE this year.${share >= 50 ? ` You are ahead of ${share}% of them.` : ''}` }] as Page[] : []),
        { scene: 'ending', lead: r.name, big: `That was ${r.year}`, text: 'Your whole year on one picture. Post it, and see who did more.' },
    ];
}

/** The first watch takes about a minute: each page keeps its number back until REVEAL and opens its Next button at HOLD, in seconds. */
const REVEAL = 3.2, HOLD = 6.5;
const seenKey = (r: Year) => `icpchue-recap-seen:${r.year}:${r.name}`;
const watched = (r: Year) => { try { return localStorage.getItem(seenKey(r)) === 'true'; } catch { return false; } };

/** Changing digits over the digits (or narrow signs over every letter, in words without digits), taken away from left to right until REVEAL. */
function cover(text: string, words: boolean, s: number) {
    const digits = !words && /\d/.test(text), hide = digits ? /\d/ : /[\p{L}\d]/u, signs = digits ? '0123456789' : ':;!|/+*-', chars = [...text], all = chars.filter((c) => hide.test(c)).length;
    let k = 0;
    return chars.map((c) => (hide.test(c) && s < REVEAL - 0.9 * (1 - ++k / all) ? signs[Math.floor(Math.random() * signs.length)] : ''));
}

function Hidden({ text, words }: { text: string; words: boolean }) {
    const [signs, setSigns] = useState(() => cover(text, words, 0));
    useEffect(() => {
        const start = performance.now();
        const timer = setInterval(() => {
            const s = (performance.now() - start) / 1000;
            setSigns(cover(text, words, s));
            if (s >= REVEAL) clearInterval(timer);
        }, 60);
        return () => clearInterval(timer);
    }, [text, words]);
    return [...text].map((c, i) => (signs[i]
        // A 1 is much narrower than the digits that cover it
        ? <span key={i} className={/\d/.test(c) ? 'relative inline-block w-[0.6em]' : 'relative'}><span className="opacity-0">{c}</span><span aria-hidden className={`absolute inset-x-0 top-0 text-center text-[var(--color-blue)] ${/\d/.test(c) ? '' : 'leading-[normal]'}`}>{signs[i]}</span></span>
        : c));
}

/** One canvas for the whole story. A new scene wipes over the old one. */
function Stage({ scene, recap, room }: { scene: SceneName; recap: Year; room: Room }) {
    const ref = useRef<HTMLCanvasElement>(null);
    const latest = useRef({ scene, recap, room });
    useEffect(() => { latest.current = { scene, recap, room }; }, [scene, recap, room]);
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        let now = latest.current.scene, before: SceneName | undefined, since = 0, sinceBefore = 0, opened = 0;
        return runSketch(el, () => ({ width: (el.clientWidth / el.clientHeight) * 600, height: 600, floor: 99999 }), (g, _t, font) => {
            // Real time: a slow computer skips frames instead of playing the story in slow motion
            const t = (performance.now() - (opened ||= performance.now())) / 1000;
            const W = (el.clientWidth / el.clientHeight) * 600, { recap, room } = latest.current;
            if (latest.current.scene !== now) { before = now; sinceBefore = since; now = latest.current.scene; since = t; }
            const s = t - since, wipe = before ? Math.min(1, s / 0.55) : 1;
            const draw = (name: SceneName, from: number) => { g.save(); SCENES[name]({ g, s: from, t, W, font, recap, room }); g.restore(); };
            if (before && wipe < 1) {
                draw(before, t - sinceBefore);
                const edge = W * (1 - (1 - wipe) ** 3);
                g.save();
                g.beginPath(); g.rect(0, 0, edge, 600); g.clip();
                box(g, W);
                draw(now, s);
                g.restore();
                g.fillStyle = 'rgb(255 0 255)';
                g.fillRect(edge - 5, 0, 10, 600);
            } else draw(now, s);
        }, 9999, 20);
    }, []);
    return <span aria-hidden className="ui-art !absolute inset-0 !bg-transparent"><canvas ref={ref} /></span>;
}
const box = (g: CanvasRenderingContext2D, W: number) => { g.fillStyle = '#000'; g.fillRect(0, 0, W, 600); };

/** The picture is made before its page opens: a phone only shares a file that is ready when the button is pressed. */
function useCard(recap: Year | null | undefined, room: Room | undefined, wanted: boolean) {
    const [card, setCard] = useState<{ file: File; url: string }>();
    useEffect(() => {
        if (!recap || !room || !wanted) return;
        let gone = false, url = '';
        makeCard(recap, room).then((blob) => {
            if (!blob || gone) return;
            url = URL.createObjectURL(blob);
            setCard({ file: new File([blob], `icpc-hue-${recap.year}.png`, { type: 'image/png' }), url });
        });
        return () => { gone = true; if (url) URL.revokeObjectURL(url); setCard(undefined); };
    }, [recap, room, wanted]);
    return card;
}

const SOUND = 'icpchue-recap-sound';
const quiet = () => { try { return localStorage.getItem(SOUND) === 'off'; } catch { return false; } };

/** The music and the effects of the scene on screen. They wait for the first click, tap or key on the site. */
function useSound(scene: SceneName | undefined, at: number, recap: Year | null | undefined, reveal: number) {
    const [on, setOn] = useState(() => typeof window === 'undefined' || !quiet());
    const [awake, setAwake] = useState(() => typeof navigator !== 'undefined' && !!navigator.userActivation?.hasBeenActive);
    const player = useRef<ReturnType<typeof playRecap>>(null);
    const now = useRef({ scene, at, reveal, since: 0 });
    useEffect(() => {
        if (awake) return;
        const wake = () => setAwake(true), events = ['click', 'touchend', 'keydown'];
        events.forEach((e) => window.addEventListener(e, wake));
        return () => events.forEach((e) => window.removeEventListener(e, wake));
    }, [awake]);
    // Before the player's effect: it starts on the scene kept here, and arriving from another page both run in the same moment
    useEffect(() => {
        const before = now.current;
        if (before.scene === scene && before.at === at) return;
        now.current = { scene, at, reveal, since: performance.now() };
        if (scene && recap && before.scene) player.current?.show(scene, recap, at > before.at, reveal);
    }, [scene, at, recap, reveal]);
    const ready = on && awake && !!recap && !!scene;
    useEffect(() => {
        if (!ready || !recap || !now.current.scene) return;
        const sound = player.current = playRecap({ scene: now.current.scene, recap });
        // The click that wakes the sound is often the one that opens the first scene
        if (now.current.at) sound?.show(now.current.scene, recap, true, Math.max(0, now.current.reveal - (performance.now() - now.current.since) / 1000));
        return () => { player.current = null; sound?.stop(); };
    }, [ready, recap]);
    const toggle = () => { try { localStorage.setItem(SOUND, on ? 'off' : 'on'); } catch { /* it is only for this visit then */ } setOn(!on); };
    return { on, toggle };
}

export default function Recap() {
    const { user } = useAuth();
    const { room } = useRoom(user?.id);
    const [recap, setRecap] = useState<Year | null>();
    const [failed, setFailed] = useState(false);
    const [at, setAt] = useState(0);
    const [first, setFirst] = useState(false);
    /** The last page whose wait is over. */
    const [done, setDone] = useState(0);

    useEffect(() => {
        let gone = false;
        fetchWithCache<{ recap: Year | null }>('/api/recap?v=4', { credentials: 'include' }, 300)
            .then((data) => { if (gone) return; setRecap(data.recap); setFirst(!!data.recap && !watched(data.recap)); if (data.recap) countView('recap', `${data.recap.year}-opened`); })
            .catch(() => { if (!gone) setFailed(true); });
        return () => { gone = true; };
    }, []);

    const story = recap ? pages(recap) : [], last = story.length - 1;
    const waiting = first && at > done && at < last;
    const go = useCallback((step: number) => { if (step < 0 || !waiting) setAt((i) => Math.min(Math.max(0, last), Math.max(0, i + step))); }, [last, waiting]);
    useEffect(() => {
        if (!waiting) return;
        const timer = setTimeout(() => setDone(at), HOLD * 1000);
        return () => clearTimeout(timer);
    }, [waiting, at]);
    useEffect(() => {
        if (!recap || last < 1 || at < last) return;
        countView('recap', `${recap.year}-finished`);
        try { localStorage.setItem(seenKey(recap), 'true'); } catch { /* the next watch is a first one again */ }
    }, [recap, at, last]);
    useEffect(() => {
        const key = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); };
        window.addEventListener('keydown', key);
        return () => window.removeEventListener('keydown', key);
    }, [go]);
    const sound = useSound(story[at]?.scene, at, recap, waiting ? REVEAL : 0);
    const touch = useRef(0);
    const card = useCard(recap, room, last > 0 && (!first || at >= last - 1));
    const canShare = card && typeof navigator.canShare === 'function' && navigator.canShare({ files: [card.file] });

    if (failed || recap === null) return (
        <main className="flex min-h-[100dvh] flex-col items-start justify-center gap-6 bg-[var(--color-page)] px-6 text-white sm:px-16">
            <h1 className="text-4xl font-medium">{failed ? 'Your recap did not load' : 'No 2026 story yet'}</h1>
            <p className="text-lg text-[var(--color-text-secondary)]">{failed ? 'Check your connection and refresh the page.' : 'It needs at least one problem solved in 2026.'}</p>
            <Link href="/dashboard" className="ui-button-primary">Back to your profile</Link>
        </main>
    );

    const page = story[at];
    return (
        <main
            onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
            onTouchEnd={(e) => { const moved = e.changedTouches[0].clientX - touch.current; if (Math.abs(moved) > 60) go(moved < 0 ? 1 : -1); }}
            className="relative flex h-[100dvh] min-h-[560px] flex-col overflow-hidden bg-[var(--color-page)] text-white lg:flex-row-reverse"
        >
            <div className="relative min-h-0 flex-1">
                {recap && room && page && <Stage scene={page.scene} recap={recap} room={room} />}
                {card && recap && at === last && (
                    <div className="recap-in absolute inset-0 flex items-center justify-center bg-[var(--color-page)]/80 p-5 max-lg:pb-1 max-lg:pt-16 lg:p-8">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={card.url} alt={`Your ${recap.year} on ICPC HUE, ready to share`} width={1080} height={1350} className="h-auto max-h-full w-auto max-w-full rounded-[12px] border border-[var(--color-line)]" />
                    </div>
                )}
            </div>

            <div className="flex shrink-0 flex-col px-6 pb-7 pt-5 sm:px-10 lg:w-[41%] lg:border-r lg:border-[var(--color-line)] lg:px-12 lg:py-10">
                <div className="flex items-center justify-between max-lg:absolute max-lg:inset-x-6 max-lg:top-5">
                    <span className="flex items-center gap-3 text-base font-medium"><Image src="/icons/icpchue.svg" alt="" width={32} height={32} />ICPC HUE</span>
                    <span className="-m-2 flex gap-2">
                        {recap && <button type="button" onClick={sound.toggle} aria-label={sound.on ? 'Turn the sound off' : 'Turn the sound on'} className="rounded-lg p-2 text-white/70 hover:text-white">{sound.on ? <Volume2 size={22} aria-hidden /> : <VolumeX size={22} aria-hidden />}</button>}
                        <Link href="/dashboard" aria-label="Close the recap" className="rounded-lg p-2 text-white/70 hover:text-white"><X size={22} aria-hidden /></Link>
                    </span>
                </div>

                {page && recap && (
                    <div key={at} aria-live="polite" className={`recap-in ${waiting ? 'recap-slow' : ''} flex min-h-[196px] flex-1 flex-col lg:justify-center`}>
                        <p className="text-lg text-[var(--color-accent)] lg:text-xl">{page.lead}</p>
                        <h1 className={`mt-1 font-medium leading-[1.04] tracking-tight [text-wrap:balance] ${page.big.length > 16 ? 'text-[36px] lg:text-[52px]' : 'text-[44px] lg:text-[68px]'}`}>{waiting ? <Hidden text={page.big} words={page.scene === 'climb'} /> : page.big}</h1>
                        <p className="mt-4 max-w-[34ch] text-lg leading-7 text-[var(--color-text-secondary)] lg:text-xl lg:leading-8">{page.text}</p>
                    </div>
                )}

                {recap && (
                    <div className="mt-5 flex items-center gap-3">
                        {at > 0 && <button type="button" onClick={() => go(-1)} aria-label="Back" className="ui-button-secondary !px-3"><ArrowLeft size={18} aria-hidden /></button>}
                        {at < last
                            ? <>
                                <button type="button" onClick={() => go(1)} aria-disabled={waiting} className={waiting ? 'recap-wait ui-button-secondary' : 'ui-button-primary'}>{at ? 'Next' : 'Start'}<ArrowRight size={16} aria-hidden /></button>
                                {!first && at === 0 && <a href={card?.url} download={card?.file.name} aria-disabled={!card} className="ui-button-secondary whitespace-nowrap aria-disabled:opacity-50 max-sm:!px-3">Download <span className="-mx-1 max-sm:hidden">your</span> card<Download size={16} aria-hidden /></a>}
                            </>
                            : card && (canShare
                                ? <>
                                    <button type="button" onClick={() => { navigator.share({ files: [card.file] }).catch(() => { /* closed without sharing */ }); }} className="ui-button-primary">Share<Share2 size={16} aria-hidden /></button>
                                    <a href={card.url} download={card.file.name} aria-label="Save the picture" className="ui-button-secondary !px-3"><Download size={18} aria-hidden /></a>
                                </>
                                : <a href={card.url} download={card.file.name} className="ui-button-primary">Save the picture<Download size={16} aria-hidden /></a>)}
                        <span className="ml-auto whitespace-nowrap text-sm tabular-nums text-[var(--color-text-secondary)]">{at + 1} of {story.length}</span>
                    </div>
                )}
            </div>
        </main>
    );
}
