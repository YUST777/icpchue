'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowRight, ChevronsLeft, Users } from 'lucide-react';
import { ArtWall } from '@/components/ui/Art';
import { Fact } from '@/components/dashboard/Fact';
import { MOVE, Swap, useSettled } from '@/components/dashboard/Swap';
import { useAuth } from '@/contexts/AuthContext';
import { fetchWithCache, getCachedData } from '@/lib/cache/api-cache';
import { getDisplayName } from '@/lib/utils';

const SheetSubmissions = dynamic(() => import('./SheetSubmissions').then((m) => m.SheetSubmissions), { ssr: false });

interface Sheet {
    id: string; letter: string; name: string; slug: string; description: string | null; totalProblems: number; solvedCount: number;
    /** How the other trainees are doing. Missing when it could not be counted. */
    crowd?: { started: number; finished: number; behind: number } | null;
}
interface Problem { id: string; letter: string; title: string; solvedCount: number; userStatus: 'SOLVED' | 'ATTEMPTED' | null }
interface Details { problems?: Problem[] }

const LEVELS = [0, 1, 2];
const muted = 'text-[var(--color-text-secondary)]';
const line = 'border-[var(--color-line)]';
const side = 'px-4 md:px-8 lg:px-[calc(2rem/var(--zoom))]';
const isDone = (sheet: Sheet) => sheet.totalProblems > 0 && sheet.solvedCount >= sheet.totalProblems;
const people = (n: number) => `${n} ${n === 1 ? 'person' : 'people'}`;

/** Sizes on a laptop. With a sheet open its name stands on top and the problems take everything under it. */
const SIZES = {
    '--beside': 'calc(64px + var(--panel) * 256px + var(--list) * (40.8cqw - 64px))',
    '--stage': 'calc(var(--room) - 104px - var(--list) * (var(--words) - 104px))',
};

/** One true line about where you stand, that makes the next problem worth solving. */
function push(sheet: Sheet) {
    const { crowd } = sheet;
    const left = sheet.totalProblems - sheet.solvedCount;
    if (isDone(sheet)) return crowd?.finished ? `${people(crowd.finished)} finished this sheet.` : '';
    if (!crowd) return sheet.solvedCount ? `${left} left to finish it.` : '';
    if (!crowd.started) return 'Nobody has solved a problem here yet. Be the first.';
    if (!crowd.finished) return sheet.solvedCount ? `Nobody has finished it yet. ${left} more and you are the first.` : 'Nobody has finished it yet. You could be the first.';
    return sheet.solvedCount ? `${left} more and you join the ${people(crowd.finished)} who finished it.` : `${people(crowd.finished)} already finished it.`;
}

/** The sheets of a level, or beside an open sheet a strip of their letters. */
function List({ sheets, level, on, open, small, wide, onPoint, onOpen, onToggle }: {
    sheets?: Sheet[]; level: number; on?: Sheet; open?: Sheet; small: boolean; wide: boolean; onPoint?: (s: Sheet) => void; onOpen: (s: Sheet) => void; onToggle: () => void;
}) {
    const box = useRef<HTMLDivElement>(null);
    const marked = useRef<HTMLAnchorElement>(null);
    // Level 1 has more sheets than fit, so the open one is brought into view
    useEffect(() => {
        if (open && box.current && marked.current) box.current.scrollTop = marked.current.offsetTop - box.current.clientHeight / 2;
    }, [open]);
    const fade = `transition-opacity duration-300 ${wide ? '' : 'opacity-0'}`;
    return (
        <>
            {small ? (
                <div className={`room-bar !flex-nowrap !justify-start !gap-3 px-[14px]`}>
                    <button type="button" onClick={onToggle} aria-expanded={wide} aria-label={wide ? 'Close the list' : 'Open the list'} className={`flex h-10 w-10 -mx-0.5 shrink-0 items-center justify-center rounded-lg hover:bg-white/[0.08] hover:text-white ${muted}`}>
                        <ChevronsLeft size={20} aria-hidden className={`transition-transform duration-500 ${wide ? 'rotate-180' : ''}`} />
                    </button>
                    <h2 className={`text-lg font-medium ${fade}`}>Sheets</h2>
                </div>
            ) : (
                <div className="room-bar px-4 md:px-8 lg:px-7">
                    <h1 className="text-2xl font-medium">Sheets</h1>
                    <nav aria-label="Level" className="ui-tabs">
                        {LEVELS.map((n) => (
                            <Link key={n} replace scroll={false} href={n ? `/dashboard/sheets?level=${n}` : '/dashboard/sheets'} aria-current={n === level ? 'page' : undefined} className="ui-tab">
                                Level {n}
                            </Link>
                        ))}
                    </nav>
                </div>
            )}
            <div ref={box} className="scrollbar-hide relative min-h-0 flex-1 lg:overflow-y-auto" data-scroll>
                <div className="flex flex-col lg:min-h-full">
                    {sheets?.map((s) => {
                        const about = level > 0 ? (s.description?.startsWith('Problems from') ? '' : s.description) : !s.crowd ? '' : s.crowd.finished ? `${people(s.crowd.finished)} finished it` : s.crowd.started ? `${s.crowd.started} started, nobody finished yet` : 'Nobody started it yet';
                        return (
                            <Link key={s.id} ref={s === on ? marked : undefined} href={`/dashboard/sheets/level-${level}/${s.slug}`} scroll={false} title={wide ? undefined : s.name} onNavigate={(e) => { e.preventDefault(); onOpen(s); }} onPointerEnter={() => onPoint?.(s)} onFocus={() => onPoint?.(s)} aria-current={s === open ? 'page' : undefined} className={`room-row relative transition-colors duration-300 hover:bg-white/[0.08] focus-visible:-outline-offset-2 ${small ? 'px-[18px]' : 'px-4 md:px-8 lg:px-7'} ${s === on ? 'bg-white/[0.04]' : ''}`}>
                                <span className={`w-7 shrink-0 font-medium transition-colors duration-300 ${small ? 'text-center text-xl' : 'text-2xl'} ${s === on ? 'text-[var(--color-accent)]' : 'text-[#5596FB]'}`}>{s.letter}</span>
                                <span className={`min-w-0 flex-1 ${fade}`}>
                                    <span className={`block truncate font-medium ${small ? 'text-[15px] leading-5' : 'text-[17px] leading-6'}`}>{s.name}</span>
                                    {/* After Level 0 many sheets share a name, and the topic is in the description */}
                                    {about && !small && <span className={`block truncate text-sm ${muted}`}>{about}</span>}
                                </span>
                                <span className={`shrink-0 text-sm tabular-nums ${fade} ${isDone(s) ? 'text-[var(--color-accent)]' : muted}`}>{isDone(s) ? 'Done' : `${s.solvedCount} of ${s.totalProblems}`}</span>
                                {s.solvedCount > 0 && <span aria-hidden className="absolute bottom-0 left-0 h-[2px] bg-[var(--color-accent)]" style={{ width: `${Math.min(100, (s.solvedCount / s.totalProblems) * 100)}%` }} />}
                            </Link>
                        );
                    })}
                </div>
            </div>
            {!small && (
                <p className={`border-t px-4 py-3 text-sm md:px-8 lg:px-7 ${line} ${muted}`}>
                    Based on the sheets by <a href="https://www.facebook.com/icpcassiutt/" target="_blank" rel="noopener noreferrer" className="text-white hover:underline">ICPC Assiut University</a>
                </p>
            )}
        </>
    );
}

/** The problems as cards: green is solved, red is tried and not solved yet. */
function Problems({ problems, base }: { problems: Problem[]; base: string }) {
    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 }} className={`scrollbar-hide relative min-h-[60vh] bg-[var(--color-page)] py-5 lg:absolute lg:inset-0 lg:min-h-0 lg:overflow-y-auto lg:py-7 ${side}`}>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 lg:gap-4">
                {problems.map((p) => {
                    const solved = p.userStatus === 'SOLVED';
                    const tried = p.userStatus === 'ATTEMPTED';
                    return (
                        <Link key={p.id} href={`${base}/${p.letter.trim()}`} title={p.title} className={`group relative flex min-h-[102px] flex-col items-center justify-center rounded-[12px] border p-3 text-center transition-colors lg:min-h-[132px] ${solved ? 'border-green-500/30 bg-green-500/10 hover:border-green-500/60 hover:bg-green-500/15' : tried ? 'border-red-500/30 bg-red-500/10 hover:border-red-500/60 hover:bg-red-500/15' : 'border-[var(--color-line)] bg-[var(--color-surface)] hover:border-[var(--color-accent)]/40'}`}>
                            <span title={`${people(p.solvedCount)} solved it`} className={`absolute left-3 top-2.5 flex items-center gap-1.5 font-mono text-[13px] ${solved ? 'text-green-400/70' : tried ? 'text-red-400/80' : 'text-[var(--color-text-secondary)]'}`}><Users size={13} aria-hidden />{p.solvedCount}<span className="sr-only"> solved it</span></span>
                            <span className={`mb-1.5 text-[32px] font-medium leading-none transition-colors ${solved ? 'text-green-400' : tried ? 'text-red-400' : 'text-white group-hover:text-[var(--color-accent)]'}`}>{p.letter}</span>
                            <span className={`w-full truncate text-[13px] leading-5 ${solved ? 'text-green-400/80' : tried ? 'text-red-400/90' : muted}`}>{p.title}</span>
                            {(solved || tried) && <span className="sr-only">{solved ? 'Solved' : 'Tried'}</span>}
                        </Link>
                    );
                })}
            </div>
        </motion.div>
    );
}

/** The sheets list and an open sheet as one place: opening one slides the list to a strip of letters, and its problems take the picture's place. */
export function SheetsRoom({ children }: { children: ReactNode }) {
    const pathname = usePathname();
    const router = useRouter();
    const { profile } = useAuth();
    const leave = useRef(0);
    const { level: levelSlug, sheet: slug, problem } = useParams<{ level?: string; sheet?: string; problem?: string }>();
    const query = useSearchParams().get('level');
    const asked = Number(levelSlug?.replace('level-', '') ?? query);
    const level = LEVELS.includes(asked) ? asked : 0;

    const [loaded, setLoaded] = useState<{ level: number; sheets?: Sheet[] }>();
    const [details, setDetails] = useState<{ url: string; problems?: Problem[] }>();
    const [picked, setPicked] = useState<string>();
    // The sheet just clicked. The movement starts at once and its page follows
    const [going, setGoing] = useState<string>();
    const [panelOn, setPanelOn] = useState(false);
    const [tab, setTab] = useState<'problems' | 'submissions'>('problems');
    const [at, setAt] = useState(pathname);
    if (at !== pathname) {
        setAt(pathname);
        setGoing(undefined);
        setPanelOn(false);
        setTab('problems');
    }

    useEffect(() => {
        let gone = false;
        fetchWithCache<{ sheets?: Sheet[] }>(`/api/curriculum/sheets/level-${level}`, { credentials: 'include' }, 60)
            .then((data) => { if (!gone) setLoaded({ level, sheets: data?.sheets?.map((s) => ({ ...s, solvedCount: Number(s.solvedCount) || 0, totalProblems: Number(s.totalProblems) || 0 })) }); })
            .catch(() => { if (!gone) setLoaded({ level }); });
        return () => { gone = true; };
    }, [level, slug]);

    const openSlug = going ?? slug;
    const opened = !!openSlug;
    const detailsUrl = `/api/curriculum/details/level-${level}/${openSlug}`;
    useEffect(() => {
        if (!openSlug || problem) return;
        let gone = false;
        // Offline, what was seen last time still shows
        fetchWithCache<Details>(detailsUrl, {}, 60)
            .then((data) => { if (!gone) setDetails({ url: detailsUrl, problems: data?.problems ?? [] }); })
            .catch(() => { if (!gone) setDetails({ url: detailsUrl, problems: getCachedData<Details>(detailsUrl)?.problems }); });
        return () => { gone = true; };
    }, [detailsUrl, openSlug, problem]);

    const failed = loaded?.level === level && !loaded.sheets;
    const ready = details?.url === detailsUrl ? details : undefined;
    const solvedNow = ready?.problems?.filter((p) => p.userStatus === 'SOLVED').length;
    const sheets = loaded?.level === level ? loaded.sheets : undefined;
    const open = sheets?.find((s) => s.slug === openSlug);
    // Until you point at one: the sheet you are in the middle of, or the first you have not finished
    const on = sheets?.find((s) => s.slug === picked) ?? sheets?.findLast((s) => s.solvedCount > 0 && !isDone(s)) ?? sheets?.find((s) => !isDone(s)) ?? sheets?.[0];
    const settled = useSettled(on);
    const resting = useSettled(opened, 2500);
    const shown = opened ? open : (settled && sheets?.includes(settled) ? settled : on);
    // The header counts the same problems the grid shows
    const current = open && solvedNow !== undefined ? { ...open, solvedCount: solvedNow } : open;
    const panelOpen = opened && panelOn;

    useEffect(() => { if (opened && innerWidth < 1024) scrollTo({ top: 0 }); }, [opened, openSlug]);
    useEffect(() => () => clearTimeout(leave.current), [pathname]);

    if (problem) return <>{children}</>;

    const go = (sheet: Sheet) => {
        const to = `/dashboard/sheets/level-${level}/${sheet.slug}`;
        setPanelOn(false);
        setPicked(sheet.slug);
        clearTimeout(leave.current);
        if (to === pathname) return setGoing(undefined);
        setGoing(sheet.slug);
        router.prefetch(to);
        leave.current = window.setTimeout(() => router.push(to, { scroll: false }), opened ? 350 : MOVE.duration * 1000);
    };
    const about = shown && (level ? `${shown.description ?? ''} ${shown.name}` : shown.name);

    return (
        <motion.div
            initial={false}
            animate={{ '--list': opened ? 0 : 1, '--panel': panelOpen ? 1 : 0 } as Record<string, number>}
            transition={MOVE}
            className="room [container-type:inline-size]"
        >
            <div className="lg:flex lg:h-full" style={SIZES as CSSProperties}>
                <div className="relative min-w-0 lg:flex-1 lg:overflow-hidden">
                    {opened && (
                        <motion.div key="head" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4, delay: 0.25 }} className={`relative flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-b py-4 lg:h-[104px] lg:flex-nowrap lg:py-0 ${side} ${line}`}>
                            {current && (
                                <>
                                    <Swap id={current.id} className="min-w-0">
                                        <span className="block text-[15px] text-[var(--color-accent)]">{isDone(current) && profile?.name ? `${getDisplayName(profile.name)} solved` : `Level ${level}, sheet ${current.letter},`} {isDone(current) ? `all ${current.totalProblems}` : `${current.solvedCount} of ${current.totalProblems} solved`}</span>
                                        <span role="heading" aria-level={1} className="block text-[28px] font-medium leading-9 lg:truncate">{isDone(current) ? `Sheet ${current.letter}, ` : ''}{current.name}</span>
                                        <span className={`block text-[15px] ${muted}`}>{push(current)}</span>
                                    </Swap>
                                    <div role="tablist" aria-label="Show" className="ui-tabs shrink-0 max-lg:w-full">
                                        {(['problems', 'submissions'] as const).map((t) => (
                                            <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className="ui-tab max-lg:flex-1">{t === 'problems' ? 'Problems' : 'My submissions'}</button>
                                        ))}
                                    </div>
                                    <span aria-hidden className="absolute -bottom-px left-0 z-10 h-[2px] bg-[var(--color-accent)] transition-[width] duration-700" style={{ width: `${(current.solvedCount / Math.max(1, current.totalProblems)) * 100}%` }} />
                                </>
                            )}
                        </motion.div>
                    )}
                    <div className={`relative w-full overflow-hidden lg:h-[var(--stage)] ${opened && !current && !failed ? 'max-lg:hidden' : ''} ${opened ? 'min-h-[60vh] lg:min-h-0' : 'h-[230px]'}`}>
                        {about !== undefined && <ArtWall about={about} resting={opened && resting} className="!absolute inset-0" />}
                        {opened && !going && tab === 'problems' && !!ready?.problems?.length && <Problems key={detailsUrl} problems={ready.problems} base={pathname} />}
                        {opened && !going && tab === 'submissions' && open && <div className="relative min-h-[60vh] overflow-y-auto bg-[var(--color-page)] lg:absolute lg:inset-0 lg:min-h-0"><SheetSubmissions key={open.id} sheetId={open.id} /></div>}
                        {opened && !going && (failed || (ready && !ready.problems?.length) || (sheets && !open)) && (
                            <div className={`relative flex min-h-[60vh] flex-col justify-center bg-[var(--color-page)] lg:absolute lg:inset-0 lg:min-h-0 ${side}`}>
                                <p className="text-3xl font-medium">This sheet did not load</p>
                                <p className={`mt-3 text-base ${muted}`}>Refresh the page, or go back to <Link href="/dashboard/sheets" className="text-white underline">all sheets</Link>.</p>
                            </div>
                        )}
                        {!opened && shown && <Link href={`/dashboard/sheets/level-${level}/${shown.slug}`} scroll={false} onNavigate={(e) => { e.preventDefault(); go(shown); }} tabIndex={-1} aria-hidden className="absolute inset-0" />}
                    </div>
                    {!opened && (shown ? (
                        <motion.div key="text" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className={`room-words ${side}`}>
                            {/* One height for every sheet, so nothing under it moves */}
                            <Swap id={shown.id}>
                                <span className="block text-[15px] text-[var(--color-accent)]">Sheet {shown.letter}, {isDone(shown) ? `all ${shown.totalProblems}` : `${shown.solvedCount} of ${shown.totalProblems}`} solved</span>
                                <span className="room-title lg:truncate">{shown.name}</span>
                                <span className={`line-clamp-2 text-base leading-6 lg:line-clamp-1 ${muted}`}>{shown.description}</span>
                                {!!shown.crowd?.started && (
                                    <span className="mt-3 flex gap-10">
                                        <Fact value={shown.crowd.finished}>finished it</Fact>
                                        <Fact value={shown.crowd.started}>started it</Fact>
                                        {shown.crowd.behind > 0 && <Fact value={shown.crowd.behind}>solved less than you</Fact>}
                                    </span>
                                )}
                            </Swap>
                            <div className="room-go">
                            <Link href={`/dashboard/sheets/level-${level}/${shown.slug}`} scroll={false} onNavigate={(e) => { e.preventDefault(); go(shown); }} className="ui-button-primary">{isDone(shown) ? 'Open' : shown.solvedCount ? 'Continue' : 'Start'} sheet {shown.letter}<ArrowRight size={16} aria-hidden /></Link>
                                <span className={`line-clamp-2 min-w-0 text-[15px] leading-5 max-lg:order-first ${muted}`}>{push(shown)}</span>
                            </div>
                        </motion.div>
                    ) : failed && (
                        <div className={`pb-16 ${side}`}><p className="text-3xl font-medium">The sheets did not load</p><p className={`mt-3 text-base ${muted}`}>Check your connection and refresh the page.</p></div>
                    ))}
                    {children}
                </div>
                {/* On a phone it is under the text, so it waits for it instead of being pushed down */}
                <aside className={`shrink-0 overflow-hidden lg:block lg:w-[var(--beside)] ${opened || !loaded ? 'hidden' : ''}`}>
                    <div className={`flex h-full flex-col border-t lg:w-[max(100%,320px)] lg:border-l lg:border-t-0 ${line}`}>
                        <List sheets={sheets} level={level} on={opened ? open : on} open={open} small={opened} wide={!opened || panelOpen} onPoint={opened ? undefined : (s) => setPicked(s.slug)} onOpen={go} onToggle={() => setPanelOn(!panelOpen)} />
                    </div>
                </aside>
            </div>
        </motion.div>
    );
}
