'use client';

import { useEffect, useRef } from 'react';
import { runSketch, type Draw } from './sketch';
import styles from './landing.module.css';

/** Pictures are drawn on a 320 x 180 sheet, in the colours `runSketch` reads. */
const LIT = 'rgb(0 0 255)';
const MID = 'rgb(0 0 150)';
const DIM = 'rgb(0 0 78)';
const GOLD = 'rgb(255 0 230)';

const write = (g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, ink: string, family: string) => {
    g.fillStyle = ink;
    g.font = `800 ${size}px ${family}`;
    g.fillText(text, x, y);
};
const block = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, ink: string) => {
    g.fillStyle = ink;
    g.fillRect(x, y, w, h);
};
const smooth = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };

const FREQUENCIES = [3, 6, 2, 8, 5, 9, 4, 7];
const SHUFFLED = [5, 2, 8, 1, 7, 4, 9, 3, 6];

const pictures = {
    /** The language, with a typing cursor. */
    basics: (g, t, family) => {
        write(g, 'C++', 138, 96, 112, LIT, family);
        if (t % 1.2 < 0.75) block(g, 252, 54, 20, 78, GOLD);
    },
    /** A loop with something running around it. */
    loops: (g, t, family) => {
        const at = t * 1.5;
        g.lineWidth = 17;
        g.strokeStyle = DIM;
        g.beginPath(); g.arc(160, 90, 66, 0, 7); g.stroke();
        g.strokeStyle = LIT;
        g.beginPath(); g.arc(160, 90, 66, at - 2.2, at); g.stroke();
        g.fillStyle = GOLD;
        g.beginPath(); g.arc(160 + Math.cos(at) * 66, 90 + Math.sin(at) * 66, 15, 0, 7); g.fill();
        write(g, 'for', 160, 90, 58, LIT, family);
    },
    /** Solving it after the contest: the check mark gets drawn. */
    upsolve: (g, t) => {
        block(g, 66, 18, 188, 144, DIM);
        block(g, 78, 28, 164, 124, 'rgb(0 0 30)');
        g.lineWidth = 24;
        g.strokeStyle = GOLD;
        g.setLineDash([190]);
        g.lineDashOffset = 190 * (1 - smooth((t % 5) / 1.1));
        g.beginPath(); g.moveTo(108, 92); g.lineTo(146, 126); g.lineTo(214, 52); g.stroke();
        g.setLineDash([]);
    },
    /** Frequency bars, counted one after another. */
    arrays: (g, t) => {
        const on = Math.floor(t * 1.6) % FREQUENCIES.length;
        FREQUENCIES.forEach((n, i) => block(g, 30 + i * 33, 150 - n * 14, 25, n * 14, i === on ? GOLD : n > 5 ? LIT : MID));
        block(g, 24, 156, 272, 8, DIM);
    },
    /** A palindrome, checked from both ends. */
    strings: (g, t, family) => {
        const step = Math.floor(t * 1.1) % 4;
        [...'LEVEL'].forEach((letter, i) => {
            const on = step < 3 && (i === step || i === 4 - step);
            block(g, 16 + i * 59, 52, 52, 76, on ? 'rgb(0 0 110)' : 'rgb(0 0 48)');
            write(g, letter, 42 + i * 59, 92, 60, on || step === 3 ? GOLD : LIT, family);
        });
    },
    /** Prefix sums: every step stands on the ones before it. */
    prefix: (g, t) => {
        const on = Math.floor(t * 1.8) % 11;
        let sum = 0;
        [1, 2, 1, 3, 2, 1, 3, 2].forEach((n, i) => {
            const x = 28 + i * 33;
            block(g, x, 158 - sum * 9, 29, sum * 9, i <= on ? MID : DIM);
            block(g, x, 158 - (sum + n) * 9, 29, n * 9 - 2, i === on ? GOLD : i < on ? LIT : MID);
            sum += n;
        });
    },
    /** A stack with its top moving, beside a vector. */
    containers: (g, t) => {
        const lift = smooth(Math.sin(t * 1.4) * 0.5 + 0.5) * 26;
        [0, 1, 2].forEach((i) => block(g, 34, 132 - i * 28, 92, 23, i === 2 ? LIT : MID));
        block(g, 34, 48 - lift, 92, 23, GOLD);
        const size = 2 + (Math.floor(t * 0.9) % 4);
        for (let i = 0; i < 6; i++) {
            const x = 162 + (i % 3) * 45;
            const y = 62 + Math.floor(i / 3) * 45;
            block(g, x, y, 39, 39, i <= size ? LIT : DIM);
            if (i > size) block(g, x + 8, y + 8, 23, 23, 'rgb(0 0 20)');
        }
    },
    /** sort(): shuffled bars walk to their places. */
    practice: (g, t) => {
        const phase = t % 7;
        const done = phase < 4.5 ? smooth((phase - 1) / 1.8) : 1 - smooth((phase - 5.6) / 1.2);
        SHUFFLED.forEach((n, i) => {
            const x = 22 + (i + (n - 1 - i) * done) * 31;
            block(g, x, 160 - n * 15, 25, n * 15, n === 9 ? GOLD : `rgb(0 0 ${95 + n * 18})`);
        });
    },
} satisfies Record<string, Draw>;

export type Picture = keyof typeof pictures;

/** A small moving picture of what a session teaches, drawn in code characters like the eye. */
export default function SessionArt({ picture }: { picture: Picture }) {
    const ref = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = ref.current;
        if (!canvas) return;
        return runSketch(canvas, { width: 320, height: 180 }, pictures[picture]);
    }, [picture]);

    return <canvas ref={ref} aria-hidden className={styles.ascii} />;
}
