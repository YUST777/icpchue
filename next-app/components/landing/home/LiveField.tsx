'use client';

import { useEffect, useRef, useState } from 'react';
import type { LandingStats } from '@/lib/services/landing-stats';
import { hash, motion, runScene, sizeCanvas } from './ascii';
import { copy as t } from './content';
import styles from './landing.module.css';

const INKS = ['#12397f', '#1a5cd6', '#4a8df8', '#9cc4ff'];
const GOLDS = ['#8a6d22', '#c9a23f', '#e8c15a', '#f3cd68'];
/** The picture changes patch by patch: patch size in pixels, seconds until the last one turns, seconds each one glows. */
const PATCH = 76;
const TURN = 1.5;
const GLOW = 0.45;
/** Seconds each view stays before the next one, until the visitor picks one. */
const STAY = 9;

/** Marks in a flat list: x, y, spacing, and 1 for a yellow one. */
type Marks = Float32Array;
type Layout = (width: number, height: number) => Marks;

interface View {
    tab: string;
    big: string;
    count: number;
    label: string;
    note: string;
    layout: Layout;
}

/** One mark for each, in the largest grid that holds them all. */
const each = (count: number): Layout => (width, height) => {
    let cols = Math.max(1, Math.ceil(Math.sqrt((count * width) / height)));
    while (Math.ceil(count / cols) * (width / cols) > height) cols++;
    const step = width / cols;
    return Float32Array.from({ length: count * 4 }, (_, k) => {
        const i = k >> 2;
        return [((i % cols) + 0.5) * step, (Math.floor(i / cols) + 0.5) * step, step, 0][k & 3];
    });
};

/** Columns of marks standing on the bottom edge. The highlighted column is yellow. */
const columns = (values: number[], thick: number, gap: number, highlight: number): Layout => (width, height) => {
    const step = width / (values.length * (thick + gap) - gap);
    const rows = Math.floor(height / step);
    const top = Math.max(1, ...values);
    const marks: number[] = [];
    values.forEach((value, i) => {
        const tall = Math.ceil((value / top) * rows);
        for (let r = 0; r < tall; r++) {
            for (let c = 0; c < thick; c++) marks.push((i * (thick + gap) + c + 0.5) * step, height - (r + 0.5) * step, step, i === highlight ? 1 : 0);
        }
    });
    return Float32Array.from(marks);
};

function buildViews({ accepted, holders, days, lines, practice, submissions }: LandingStats): View[] {
    const count = (n: number) => ({ count: n, big: n.toLocaleString('en-US') });
    let sum = Math.max(0, submissions - days.reduce((all, n) => all + n, 0));
    const grown = days.map((n) => (sum += n));
    return [
        { ...t.live.lines, ...count(lines), layout: each(Math.round(lines / 100)) },
        { ...t.live.submissions, ...count(submissions), layout: columns(grown, 1, 0, days.length - 1) },
        { ...t.live.solutions, ...count(accepted), layout: each(accepted) },
        { ...t.live.practice, ...count(practice), layout: each(practice) },
        { ...t.live.members, ...count(holders.total), layout: each(holders.total) },
    ];
}

/** The site's live numbers in square marks. Views change patch by patch, on their own until one is picked. */
export default function LiveField({ stats }: { stats: LandingStats }) {
    const [views] = useState(() => buildViews(stats));
    const [view, setView] = useState(0);
    const wanted = useRef(0);
    const picked = useRef(false);
    const redraw = useRef(() => {});
    const ref = useRef<HTMLCanvasElement>(null);
    const number = useRef<HTMLElement>(null);
    const strip = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const canvas = ref.current;
        const label = number.current;
        if (!canvas || !label) return;
        const pointer = { x: -999, y: -999 };
        const move = (e: PointerEvent) => {
            const box = canvas.getBoundingClientRect();
            pointer.x = e.clientX - box.left;
            pointer.y = e.clientY - box.top;
        };
        const leave = () => { pointer.x = pointer.y = -999; };
        canvas.addEventListener('pointermove', move);
        canvas.addEventListener('pointerleave', leave);

        // Waits until the field is really in view, so nobody scrolls down to a finished one
        let inView = false;
        const seen = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) inView = true;
        }, { threshold: 0.35 });
        seen.observe(canvas);

        let shown = -1;
        let began = 0;
        const stop = runScene(canvas, () => {
            const { width, height, dpr } = sizeCanvas(canvas);
            const ctx = canvas.getContext('2d');
            if (!ctx || !width || !height) return null;
            const none: Marks = new Float32Array();
            let now: Marks = shown < 0 ? none : views[shown].layout(width, height);
            let before: Marks = none;
            let drawn = new Uint16Array();
            const reach = Math.hypot(width, height) / 2;

            const frame = (time: number) => {
                redraw.current = () => frame(time);
                if ((inView || motion.paused) && shown !== wanted.current) {
                    before = now;
                    shown = wanted.current;
                    now = views[shown].layout(width, height);
                    began = time;
                }
                if (shown < 0) label.textContent = '0';
                else {
                    const { count } = views[shown];
                    const run = motion.paused ? 1 : Math.min(1, (time - began) / TURN);
                    const text = Math.round(count * (1 - (1 - run) ** 3)).toLocaleString('en-US');
                    if (label.textContent !== text) label.textContent = text;
                    // The line over the open view fills until the next one
                    strip.current?.style.setProperty('--run', String(picked.current ? 1 : Math.min(1, (time - began) / STAY)));
                    if (!picked.current && time - began > STAY) {
                        wanted.current = (shown + 1) % views.length;
                        setView(wanted.current);
                    }
                }

                ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
                const age = motion.paused ? TURN + GLOW : time - began;
                // While patches turn everything is drawn; after that only marks that change, which is far less work
                const turning = age < TURN + GLOW || motion.paused || drawn.length !== now.length / 4;
                if (turning) {
                    ctx.clearRect(0, 0, width, height);
                    drawn = new Uint16Array(now.length / 4);
                }
                /** Seconds since the patch at this point turned to the new view. Patches near the middle go first. */
                const turned = (x: number, y: number) => {
                    const c = Math.floor(x / PATCH);
                    const r = Math.floor(y / PATCH);
                    const out = Math.hypot((c + 0.5) * PATCH - width / 2, (r + 0.5) * PATCH - height / 2) / reach;
                    return age - Math.min(1, out * 0.55 + hash(c, r) * 0.45) * (TURN - GLOW);
                };
                const draw = (marks: Marks, isNew: boolean) => {
                    for (let i = 0; i < marks.length; i += 4) {
                        const x = marks[i];
                        const y = marks[i + 1];
                        const step = marks[i + 2];
                        const since = age >= TURN ? GLOW : turned(x, y);
                        if (since >= 0 !== isNew) continue;
                        const wave = Math.sin(x * 0.006 + time * 0.6) + Math.sin(y * 0.014 - time * 0.45) + hash(x, y) * 1.6;
                        const near = Math.max(0, 1 - Math.hypot(x - pointer.x, y - pointer.y) / 70);
                        const glow = isNew ? Math.max(0, 1 - since / GLOW) : 0;
                        const size = Math.min(step, step * (0.26 + Math.max(0, wave) * 0.1 + Math.max(near * 0.3, glow * 0.45)));
                        const inks = marks[i + 3] || near > 0.05 ? GOLDS : INKS;
                        const ink = near > 0.05 ? 3 : Math.max(0, Math.min(3, Math.round(wave)));
                        const side = Math.round(size * dpr);
                        if (isNew) {
                            const look = (side << 3) | (inks === GOLDS ? 4 : 0) | ink;
                            if (!turning && drawn[i >> 2] === look) continue;
                            drawn[i >> 2] = look;
                            if (!turning) ctx.clearRect(x - step / 2, y - step / 2, step, step);
                        }
                        ctx.fillStyle = glow > 0.35 ? '#ffffff' : inks[ink];
                        ctx.fillRect(x - side / dpr / 2, y - side / dpr / 2, side / dpr, side / dpr);
                    }
                };
                if (age < TURN) draw(before, false);
                draw(now, true);
            };
            return frame;
        }, 24);

        return () => {
            stop();
            seen.disconnect();
            canvas.removeEventListener('pointermove', move);
            canvas.removeEventListener('pointerleave', leave);
        };
    }, [views]);

    const pick = (i: number) => {
        picked.current = true;
        wanted.current = i;
        setView(i);
        // No frame comes while the page is paused
        if (motion.paused) redraw.current();
    };
    const { big, label, note } = views[view];
    return (
        <section className={`${styles.section} ${styles.live}`}>
            <div className={styles.count}>
                {/* The hidden full number keeps the width, so the text beside it stays still while it counts */}
                <b role="img" aria-label={big}><i aria-hidden>{big}</i><em ref={number} aria-hidden /></b>
                <p>{label}<br /><span>{note}</span></p>
            </div>
            <canvas ref={ref} role="img" aria-label={`${big} ${label}`} className={styles.field} />
            <div ref={strip} className={styles.views} role="group" aria-label={t.live.group}>
                {views.map((item, i) => (
                    <button key={item.tab} type="button" aria-pressed={i === view} onClick={() => pick(i)}><b>{item.big}</b> {item.tab}</button>
                ))}
            </div>
        </section>
    );
}
