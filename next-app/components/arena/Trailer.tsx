'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Pause, Play, X } from 'lucide-react';
import { runSketch } from '@/components/landing/home/sketch';
import { TRAILER, type Cast } from './scenes';

/** The words of each scene in TRAILER, and how many seconds it stays. */
const WORDS = [
    { time: 6, title: 'Challenge anyone', text: 'Pick a member and send a challenge. The fight starts only if they accept.' },
    { time: 7, title: 'Solve a problem, take a heart', text: 'Each problem you solve for the first time takes a heart from your rival. Their solves take yours.' },
    { time: 6, title: 'No hearts left, you lose', text: 'If the time runs out first, whoever solved more wins.' },
    { time: 7, title: 'Choose the size of the fight', text: 'Quick fight: 5 hearts, 1 week. Duel: 10 hearts, 1 week. War: 25 hearts, 1 month.' },
    { time: 7, title: 'Win, and take their flag', text: 'It hangs in your room with your prize. Lose, and they take yours. The winner must take at least half of the hearts.' },
];

/** How the arena works, as a short film over the page. It moves by itself, and the buttons move it too. */
export default function Trailer({ cast, onClose }: { cast: Cast; onClose: () => void }) {
    const box = useRef<HTMLDialogElement>(null), canvas = useRef<HTMLCanvasElement>(null), bar = useRef<HTMLSpanElement>(null), next = useRef<HTMLButtonElement>(null);
    const [step, setStep] = useState(0);
    const [paused, setPaused] = useState(false);
    // What the drawing reads: it runs outside of React
    const now = useRef({ step: 0, at: 0, paused: false, cast });
    useEffect(() => { now.current.cast = cast; now.current.paused = paused; }, [cast, paused]);
    const go = useCallback((to: number) => { now.current.step = to; now.current.at = 0; setStep(to); }, []);
    const last = step === WORDS.length - 1, { title, text } = WORDS[step];

    useEffect(() => { box.current?.showModal(); next.current?.focus(); }, []);
    useEffect(() => {
        let raf = 0, before = performance.now();
        const tick = (at: number) => {
            const n = now.current, { time } = WORDS[n.step];
            // A tab in the background does not skip ahead
            if (!n.paused) n.at += Math.min(at - before, 100) / 1000;
            before = at;
            if (bar.current) bar.current.style.transform = `scaleX(${Math.min(1, n.at / time)})`;
            if (n.at >= time && n.step < WORDS.length - 1) go(n.step + 1);
            raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [go]);
    useEffect(() => {
        const el = canvas.current;
        if (!el) return;
        const wide = () => (el.clientWidth / el.clientHeight) * 600;
        return runSketch(el, () => ({ width: wide(), height: 600, floor: 99999 }), (g, _t, family) => TRAILER[now.current.step](g, now.current.at, wide(), family, now.current.cast), 9999, 24);
    }, []);

    return (
        <dialog ref={box} aria-labelledby="trailer-title" onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) box.current?.close(); }}
            className="m-auto h-[min(680px,calc(100dvh-32px))] w-[min(960px,calc(100vw-24px))] max-w-none overflow-hidden rounded-[18px] border border-[var(--color-line)] bg-[var(--color-page)] p-0 text-white backdrop:bg-black/80">
            <div className="flex h-full flex-col">
                <div className="flex shrink-0 items-center gap-2 py-2 pl-5 pr-2 sm:pl-7">
                    <div aria-hidden className="flex flex-1 gap-1.5">{WORDS.map((w, i) => <span key={w.title} className="h-1 flex-1 overflow-hidden rounded-full bg-white/15"><span ref={i === step ? bar : undefined} className="block h-full origin-left bg-[var(--color-accent)]" style={{ transform: `scaleX(${i < step ? 1 : 0})` }} /></span>)}</div>
                    <button type="button" onClick={() => setPaused(!paused)} aria-label={paused ? 'Play' : 'Pause'} className="ml-2 flex size-11 items-center justify-center rounded-lg text-white/70 hover:bg-white/[0.08] hover:text-white">{paused ? <Play size={18} aria-hidden /> : <Pause size={18} aria-hidden />}</button>
                    <button type="button" onClick={() => box.current?.close()} aria-label="Close" className="flex size-11 items-center justify-center rounded-lg text-white/70 hover:bg-white/[0.08] hover:text-white"><X size={20} aria-hidden /></button>
                </div>
                <div className="relative min-h-0 flex-1"><span aria-hidden className="ui-art !absolute inset-0 !bg-transparent"><canvas ref={canvas} /></span></div>
                <div className="flex shrink-0 flex-wrap items-end justify-between gap-x-8 gap-y-4 border-t border-[var(--color-line)] px-5 pb-6 pt-5 sm:px-7">
                    <div aria-live="polite" className="min-h-[132px] min-w-0 flex-[1_1_300px] sm:min-h-[104px]">
                        <h2 id="trailer-title" className="text-[26px] font-medium leading-tight tracking-tight sm:text-[34px]">{title}</h2>
                        <p className="mt-2 max-w-[56ch] text-base leading-6 text-[var(--color-text-secondary)] sm:text-lg sm:leading-7">{text}</p>
                    </div>
                    <div className="flex items-center gap-5 max-sm:w-full">
                        {step > 0 && <button type="button" onClick={() => go(step - 1)} className="min-h-11 text-base text-[var(--color-text-secondary)] hover:text-white">Back</button>}
                        <button ref={next} type="button" onClick={() => (last ? box.current?.close() : go(step + 1))} className="ui-button-primary !min-h-[52px] !px-7 !text-base max-sm:flex-1">{last ? 'Enter the arena' : 'Next'}<ArrowRight size={18} aria-hidden /></button>
                    </div>
                </div>
            </div>
        </dialog>
    );
}
