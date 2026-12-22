'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Play, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useRoom, type Room } from '@/hooks/useRoom';
import { runSketch } from '@/components/landing/home/sketch';
import { update } from '@/components/recap/scenes';
import { fetchWithCache } from '@/lib/cache/api-cache';
import { countView, markSeen, SHOW_WELCOME, START_TOUR, TOUR_KEY, WELCOME_KEY } from '@/lib/welcome';

function YearArt({ room }: { room: Room }) {
    const ref = useRef<HTMLCanvasElement>(null);
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        let opened = 0;
        const width = () => (el.clientWidth / el.clientHeight) * 600;
        return runSketch(el, () => ({ width: width(), height: 600, floor: 99999 }), (g, _t, font) => {
            const t = (performance.now() - (opened ||= performance.now())) / 1000;
            update({ g, s: t, t, W: width(), font, room });
        }, 9999, 24);
    }, [room]);
    return <span aria-hidden className="ui-art !absolute inset-0 !bg-transparent"><canvas ref={ref} /></span>;
}

/** What a member sees the first time they open the new dashboard: 2026 becomes 2027, then a tour or their year. */
export default function Welcome() {
    const { user } = useAuth();
    const { room } = useRoom(user?.id);
    const router = useRouter();
    const pathname = usePathname();
    const [open, setOpen] = useState(true);
    // The button is there until we know this member has no year to show
    const [hasRecap, setHasRecap] = useState(true);
    const box = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const show = () => setOpen(true);
        window.addEventListener(SHOW_WELCOME, show);
        return () => window.removeEventListener(SHOW_WELCOME, show);
    }, []);

    const close = useCallback((tour: boolean) => {
        markSeen(WELCOME_KEY);
        setOpen(false);
        if (!tour) return markSeen(TOUR_KEY);
        try { localStorage.removeItem(TOUR_KEY); } catch { /* storage is blocked */ }
        if (pathname === '/dashboard') window.dispatchEvent(new Event(START_TOUR));
        else router.push('/dashboard');
    }, [pathname, router]);

    const showing = open && !!user && !!room;
    useEffect(() => {
        if (!showing) return;
        countView('update', '2027');
        const before = document.activeElement as HTMLElement | null, overflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        box.current?.focus();
        fetchWithCache<{ recap: unknown }>('/api/recap?v=4', { credentials: 'include' }, 300).then(({ recap }) => setHasRecap(!!recap)).catch(() => { /* the recap page says what went wrong */ });
        const key = (e: KeyboardEvent) => {
            if (e.key === 'Escape') return close(false);
            if (e.key !== 'Tab') return;
            const stops = [...box.current!.querySelectorAll<HTMLElement>('a, button')], here = stops.indexOf(document.activeElement as HTMLElement);
            e.preventDefault();
            stops[(here + (e.shiftKey ? -1 : 1) + stops.length) % stops.length]?.focus();
        };
        window.addEventListener('keydown', key);
        return () => { window.removeEventListener('keydown', key); document.body.style.overflow = overflow; before?.focus?.(); };
    }, [showing, close]);

    return (
        <AnimatePresence>
            {showing && (
                <motion.div
                    ref={box} role="dialog" aria-modal="true" aria-labelledby="welcome-title" tabIndex={-1}
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    // It leaves like a curtain, with the new dashboard behind it
                    exit={{ clipPath: 'inset(0 0 100% 0)' }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} style={{ clipPath: 'inset(0 0 0% 0)' }}
                    className="fixed inset-0 z-[10000] flex h-[100dvh] flex-col overflow-hidden bg-[var(--color-page)] text-white outline-none lg:flex-row-reverse"
                >
                    <div className="relative min-h-0 flex-1"><YearArt room={room} /></div>
                    <div className="flex shrink-0 flex-col px-6 pb-7 pt-5 sm:px-10 lg:w-[41%] lg:border-r lg:border-[var(--color-line)] lg:px-12 lg:py-10">
                        <div className="flex items-center justify-between max-lg:absolute max-lg:inset-x-6 max-lg:top-4">
                            <span className="flex items-center gap-3 text-base font-medium"><Image src="/icons/icpchue.svg" alt="" width={32} height={32} />ICPC HUE</span>
                            <button type="button" onClick={() => close(false)} aria-label="Close" className="-mr-2.5 flex h-11 w-11 items-center justify-center rounded-lg text-white/70 hover:bg-white/[0.08] hover:text-white"><X size={22} aria-hidden /></button>
                        </div>
                        <div className="welcome-in flex flex-1 flex-col lg:justify-center">
                            <p className="text-lg text-[var(--color-accent)] lg:text-xl">The new year update</p>
                            <h2 id="welcome-title" className="mt-1 text-[36px] font-medium leading-[1.06] tracking-tight [text-wrap:balance] lg:text-[56px]">Everything here is new</h2>
                            <p className="mt-4 max-w-[36ch] text-lg leading-7 text-[var(--color-text-secondary)] lg:text-xl lg:leading-8">Your profile, the sheets, the sessions and the leaderboard. {hasRecap ? 'And your 2026 is ready to watch.' : ''}</p>
                            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                                <button type="button" onClick={() => close(true)} className="ui-button-primary !min-h-[52px] !text-base sm:flex-1">Show me around<ArrowRight size={18} aria-hidden /></button>
                                {/* Back from the recap, the tour is still waiting on the profile */}
                                {hasRecap && <Link href="/recap" onClick={() => markSeen(WELCOME_KEY)} className="ui-button-secondary !min-h-[52px] !text-base sm:flex-1">Watch my 2026<Play size={16} aria-hidden /></Link>}
                            </div>
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
