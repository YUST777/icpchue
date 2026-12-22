'use client';

import { createContext, Suspense, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown, ArrowRight, ChevronsLeft, ListVideo, Play } from 'lucide-react';
import { ArtWall } from '@/components/ui/Art';
import { MOVE, Swap, useSettled } from '@/components/dashboard/Swap';
import { youTubeId } from '@/lib/video/videoUtils';
import { useAuth } from '@/contexts/AuthContext';
import { camps, CURRENT_SEASON, SEASONS, type Camp, type Season, type Session } from '@/lib/sessionData';

const muted = 'text-[var(--color-text-secondary)]';
const line = 'border-[var(--color-line)]';
const side = 'px-4 md:px-8 lg:px-[calc(2rem/var(--zoom))]';
const to = (session: Session) => `/dashboard/sessions/${session.campSlug}/${session.slug}`;

/** Sizes on a laptop. The video takes all the width beside a 64px strip of numbers, and never more height than the screen has. */
const SIZES = {
    '--beside': 'calc(64px + var(--panel) * 256px + var(--list) * (40.8cqw - 64px))',
    '--stage': 'calc((1 - var(--video)) * (var(--room) - var(--words)) + var(--video) * min(var(--room), calc((100cqw - var(--beside)) * 9 / 16)))',
};

/** YouTube's own cover, so nothing changes when the player appears over it. Our picture stands in for other hosts. */
const coverOf = (session: Session) => {
    const id = session.videoId && youTubeId(session.videoId);
    return id ? `https://i.ytimg.com/vi/${id}/maxresdefault.jpg` : session.thumbnail;
};

const Stage = createContext<HTMLElement | null>(null);
/** Where a session's page puts its video: on top of the picture. */
export const useStage = () => useContext(Stage);

/** `small` is the panel beside a video. Closed, only its left edge with the numbers shows, so everything else starts after that. */
function List({ list, season, onlyNow, on, playing, small, wide = true, onPoint, onOpen, onToggle, onNotes }: { list: Camp[]; season: Season; onlyNow: boolean; on?: Session; playing?: Session; small?: boolean; wide?: boolean; onPoint?: (s: Session) => void; onOpen: (s: Session) => void; onToggle?: () => void; onNotes?: () => void }) {
    const box = useRef<HTMLDivElement>(null);
    const marked = useRef<HTMLAnchorElement>(null);
    // The newest session is at the bottom, so a long list opens scrolled to the marked one
    useEffect(() => {
        const row = marked.current;
        if (box.current && row) box.current.scrollTop = row.offsetTop - box.current.clientHeight / 2;
    }, [season, playing]);
    const fade = `transition-opacity duration-300 ${wide ? '' : 'opacity-0'}`;
    const pad = small ? 'px-[18px]' : 'px-4 md:px-8 lg:px-7';
    return (
        <>
            {small ? (
                <div className={`room-bar !flex-nowrap !justify-start !gap-3 px-[14px]`}>
                    <button type="button" onClick={onToggle} aria-expanded={wide} aria-label={wide ? 'Close the list' : 'Open the list'} className={`flex h-10 w-10 -mx-0.5 shrink-0 items-center justify-center rounded-lg hover:bg-white/[0.08] hover:text-white ${muted}`}>
                        <ChevronsLeft size={20} aria-hidden className={`transition-transform duration-500 ${wide ? 'rotate-180' : ''}`} />
                    </button>
                    <h2 className={`text-lg font-medium ${fade}`}>Sessions</h2>
                </div>
            ) : (
                <div className="room-bar px-4 md:px-8 lg:px-7">
                    <h1 className="text-2xl font-medium">Sessions</h1>
                    {!onlyNow && <nav aria-label="Season" className="ui-tabs">
                        {SEASONS.map((s) => (
                            <Link key={s} replace scroll={false} href={s === CURRENT_SEASON ? '/dashboard/sessions' : `/dashboard/sessions?season=${s}`} aria-current={s === season ? 'page' : undefined} className="ui-tab">
                                Season {s}
                            </Link>
                        ))}
                    </nav>}
                </div>
            )}
            <div ref={box} className="scrollbar-hide relative min-h-0 flex-1 overflow-y-auto" data-scroll>
                {list.map((camp) => (
                    <div key={camp.slug} className="flex flex-col">
                        {list.length > 1 && <h2 className={`whitespace-nowrap border-b pb-3 pt-5 text-[15px] ${pad} ${line} ${muted}`}><span className={fade}>{camp.title}</span></h2>}
                        {camp.sessions.map((s) => (
                            <Link key={s.id} ref={s === on ? marked : undefined} href={to(s)} scroll={false} title={wide ? undefined : s.title} onNavigate={(e) => { e.preventDefault(); onOpen(s); }} onPointerEnter={() => onPoint?.(s)} onFocus={() => onPoint?.(s)} aria-current={s === playing ? 'page' : undefined} className={`room-row transition-colors duration-300 hover:bg-white/[0.08] focus-visible:-outline-offset-2 ${pad} ${s === on ? 'bg-white/[0.04]' : ''}`}>
                                <span className={`w-7 shrink-0 font-medium tabular-nums transition-colors duration-300 ${small ? 'text-center text-xl' : 'text-2xl'} ${s === on ? 'text-[var(--color-accent)]' : 'text-[#5596FB]'}`}>{s.number}</span>
                                <span className={`min-w-0 flex-1 ${fade}`}>
                                    <span className={`font-medium ${small ? 'line-clamp-2 text-[15px] leading-5' : 'block truncate text-[17px] leading-6'}`}>{s.title}</span>
                                    {!small && <span className={`block text-sm ${muted}`}>{s.tag}</span>}
                                </span>
                                {!small && <ArrowRight size={16} aria-hidden className={`shrink-0 transition-colors duration-300 ${s === on ? 'text-[var(--color-accent)]' : 'text-[var(--color-text-secondary)]'}`} />}
                            </Link>
                        ))}
                    </div>
                ))}
            </div>
            {/* The scrollbar is hidden, so this says there is more under the video */}
            {onNotes && (
                <button type="button" onClick={onNotes} title="Slides and notes" className={`flex h-[56px] shrink-0 items-center gap-5 border-t px-[18px] text-[15px] transition-colors hover:bg-white/[0.08] hover:text-white focus-visible:-outline-offset-2 ${line} ${muted}`}>
                    <span className="flex w-7 shrink-0 justify-center"><ArrowDown size={18} aria-hidden /></span>
                    <span className={`whitespace-nowrap ${fade}`}>Slides and notes</span>
                </button>
            )}
        </>
    );
}

/**
 * The sessions list and the video page as one place. It stays on screen between them: opening a session slides the list
 * down to a strip of numbers, the picture grows into the free space, and the video fades in over it.
 */
export function SessionsRoom({ children }: { children: ReactNode }) {
    const pathname = usePathname();
    const router = useRouter();
    const leave = useRef(0);
    const { campSlug, sessionSlug } = useParams<{ campSlug?: string; sessionSlug?: string }>();
    const [stage, setStage] = useState<HTMLElement | null>(null);
    const column = useRef<HTMLDivElement>(null);
    const about = useRef<HTMLDivElement>(null);
    const [pointed, setPointed] = useState<Session>();
    // The session just clicked. The movement starts at once and its page follows
    const [going, setGoing] = useState<Session>();
    const [listOn, setListOn] = useState(false);
    const [at, setAt] = useState(pathname);
    if (at !== pathname) {
        setAt(pathname);
        setGoing(undefined);
        setPointed(undefined); // back on the list it starts from the newest session again
        setListOn(false);
    }

    const here = camps.find((c) => c.slug === campSlug)?.sessions.find((s) => s.slug === sessionSlug || s.number === sessionSlug);
    const playing = going ?? here;
    const asked = useSearchParams().get('season') as Season;
    // Online members have the lessons of this season only
    const onlyNow = !!useAuth().user?.online;
    const season = onlyNow ? CURRENT_SEASON : camps.find((c) => c.slug === playing?.campSlug)?.season ?? (SEASONS.includes(asked) ? asked : CURRENT_SEASON);
    const list = camps.filter((camp) => camp.dashboardVisible !== false && camp.season === season && camp.sessions.length > 0);
    const newest = list[0]?.sessions.at(-1);
    const on = pointed && list.some((c) => c.slug === pointed.campSlug) ? pointed : newest;
    const settled = useSettled(on);
    const watching = useSettled(!!playing, 2500);
    const shown = playing ?? settled ?? on;
    const camp = camps.find((c) => c.slug === shown?.campSlug);
    // Beside a video the list is a strip until you open it, and picking a session closes it again
    const panelOpen = !!playing && listOn;

    useEffect(() => { column.current?.scrollTo({ top: 0 }); if (innerWidth < 1024) scrollTo({ top: 0 }); }, [playing]);

    const open = (session: Session) => {
        setListOn(false);
        setPointed(session);
        clearTimeout(leave.current);
        if (to(session) === pathname) return setGoing(undefined);
        setGoing(session);
        router.prefetch(to(session));
        // The page comes after the slide: building its notes at the same moment froze the movement
        leave.current = window.setTimeout(() => router.push(to(session), { scroll: false }), MOVE.duration * 1000);
    };
    useEffect(() => () => clearTimeout(leave.current), [pathname]);

    if (sessionSlug && !here) return <>{children}</>;

    const rows = { list, season, onlyNow, onOpen: open };
    return (
        <Stage.Provider value={stage}>
            <motion.div
                initial={false}
                animate={{ '--list': playing ? 0 : 1, '--panel': panelOpen ? 1 : 0, '--video': playing ? 1 : 0 } as Record<string, number>}
                transition={MOVE}
                className="room [container-type:inline-size]"
            >
                <div className="lg:flex lg:h-full" style={SIZES as CSSProperties}>
                    <div ref={column} className={`relative min-w-0 lg:flex-1 scrollbar-hide ${playing ? 'lg:overflow-y-auto' : 'lg:overflow-hidden'}`}>
                        <div className={`relative w-full overflow-hidden lg:aspect-auto lg:h-[var(--stage)] ${playing ? 'aspect-video' : 'h-[230px]'}`}>
                            {shown && <ArtWall about={shown.title} resting={!!playing && watching} className="!absolute inset-0" />}
                            {playing && (
                                <>
                                    {/* The cover is there from the first moment, and the player appears over it */}
                                    <motion.div key={playing.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.7, delay: 0.35 }} className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: coverOf(playing) && `url(${coverOf(playing)})` }} />
                                    <div ref={setStage} className="absolute inset-0" />
                                </>
                            )}
                            {!playing && shown && <Link href={to(shown)} scroll={false} onNavigate={(e) => { e.preventDefault(); open(shown); }} tabIndex={-1} aria-hidden className="absolute inset-0" />}
                        </div>
                        {playing ? (
                            <motion.div key="video" ref={about} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4, delay: 0.25 }} className={`flex flex-wrap items-center justify-between gap-x-6 gap-y-4 border-b py-4 lg:h-[clamp(72px,calc(var(--room)-var(--stage)),120px)] lg:flex-nowrap lg:py-0 ${side} ${line}`}>
                                <Swap id={String(playing.id)} className="min-w-0">
                                    <span className="block text-[15px] text-[var(--color-accent)]">{camp?.title}, session {playing.number}</span>
                                    <span role="heading" aria-level={1} className="block text-2xl font-medium leading-tight lg:truncate">{playing.title}</span>
                                </Swap>
                                <button type="button" aria-expanded={panelOpen} onClick={() => setListOn(true)} className="ui-button-secondary w-full lg:hidden"><ListVideo size={18} aria-hidden />All sessions</button>
                            </motion.div>
                        ) : shown ? (
                            <motion.div key="text" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className={`room-words ${side}`}>
                                <Swap id={String(shown.id)}>
                                    <span className="block text-[15px] text-[var(--color-accent)]">{camp?.title}, session {shown.number}</span>
                                    <span className="room-title">{shown.title}</span>
                                    <span className={`mt-1 line-clamp-2 text-base leading-6 ${muted}`}>{shown.desc}</span>
                                </Swap>
                                <div className="room-go"><Link href={to(shown)} scroll={false} onNavigate={(e) => { e.preventDefault(); open(shown); }} className="ui-button-primary">Watch session<Play size={16} aria-hidden /></Link></div>
                            </motion.div>
                        ) : (
                            <div className={`py-16 ${side}`}>
                                <p className="text-3xl font-medium">Season {season} starts soon</p>
                                <p className={`mt-3 text-base ${muted}`}>Each recording appears here after its session.</p>
                            </div>
                        )}
                        {/* Without this a loading page would blank the whole room for a moment */}
                        <Suspense>{children}</Suspense>
                    </div>
                    <aside className={`shrink-0 overflow-hidden lg:block lg:w-[var(--beside)] ${playing ? 'hidden' : ''}`}>
                        <div className={`flex h-full flex-col border-t lg:w-[max(100%,320px)] lg:border-l lg:border-t-0 ${line}`}>
                            <List {...rows} on={playing ?? on} playing={playing} small={!!playing} wide={!playing || panelOpen} onPoint={playing ? undefined : setPointed} onToggle={() => setListOn(!panelOpen)} onNotes={playing ? () => column.current?.scrollTo({ top: about.current?.offsetTop, behavior: 'smooth' }) : undefined} />
                        </div>
                    </aside>
                </div>
            </motion.div>
            {typeof document !== 'undefined' && createPortal(
                <AnimatePresence>
                    {playing && panelOpen && (
                        <motion.div key="shade" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} onClick={() => setListOn(false)} className="fixed inset-0 z-[60] bg-black/70 lg:hidden" />
                    )}
                    {playing && panelOpen && (
                        <motion.div key="panel" role="dialog" aria-label="Sessions" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ ...MOVE, duration: 0.5 }} className={`fixed inset-y-0 right-0 z-[60] flex w-[min(84vw,340px)] flex-col border-l bg-[var(--color-page)] text-white lg:hidden ${line}`}>
                            <List {...rows} on={playing} playing={playing} small onToggle={() => setListOn(false)} />
                        </motion.div>
                    )}
                </AnimatePresence>,
                document.body,
            )}
        </Stage.Provider>
    );
}
