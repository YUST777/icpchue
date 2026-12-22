'use client';

import { useEffect, useRef } from 'react';
import { hash } from '@/components/landing/home/ascii';
import { runSketch, type Draw } from '@/components/landing/home/sketch';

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

const bars = (g: CanvasRenderingContext2D, n: number) => [0, 1, 2].forEach((i) => block(g, 76 + i * 60, 118 - i * 40, 48, 40 + i * 40, i === n - 1 ? GOLD : i < n ? LIT : DIM));

const FREQUENCIES = [3, 6, 2, 8, 5, 9, 4, 7];
const SHUFFLED = [5, 2, 8, 1, 7, 4, 9, 3, 6];

const level = (n: number): Draw => (g, t, family) => {
    write(g, 'LEVEL', 112, 94, 54, LIT, family);
    write(g, String(n), 258, 90, 104, GOLD, family);
    for (let i = 0; i < 3; i++) block(g, 40 + i * 82, 146, 72, 10, i <= n ? LIT : DIM);
    if (Math.sin(t * 5) > -0.4) block(g, 40 + Math.min(n, 2) * 82, 146, 72, 10, GOLD);
};

const pictures = {
    level0: level(0),
    level1: level(1),
    level2: level(2),
    /** Stops on a winding road, walked one at a time. */
    roadmap: (g, t) => {
        const stops = [[34, 140], [92, 62], [160, 118], [226, 46], [288, 96]];
        const on = Math.floor(t * 1.2) % (stops.length + 1);
        g.lineWidth = 11;
        g.strokeStyle = MID;
        g.beginPath();
        stops.forEach(([x, y]) => g.lineTo(x, y));
        g.stroke();
        stops.forEach(([x, y], i) => { g.fillStyle = i < on ? GOLD : LIT; g.beginPath(); g.arc(x, y, 19, 0, 7); g.fill(); });
    },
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
    /** A function: something goes in, something else comes out. */
    functions: (g, t, family) => {
        const at = (t * 0.45) % 1;
        block(g, 108, 42, 104, 96, DIM);
        write(g, 'f(x)', 160, 92, 46, LIT, family);
        const x = 20 + at * 280;
        if (x < 100) block(g, x - 11, 79, 22, 22, GOLD);
        if (x > 220) { g.fillStyle = GOLD; g.beginPath(); g.arc(x, 90, 13, 0, 7); g.fill(); }
        block(g, 12, 112, 84, 7, DIM);
        block(g, 224, 112, 84, 7, DIM);
    },
    /** A triangle with its angle swept. */
    math: (g, t, family) => {
        g.lineWidth = 13; g.lineJoin = 'round';
        g.strokeStyle = LIT;
        g.beginPath(); g.moveTo(56, 148); g.lineTo(232, 148); g.lineTo(232, 34); g.closePath(); g.stroke();
        g.strokeStyle = GOLD; g.lineWidth = 10;
        g.beginPath(); g.arc(56, 148, 62, -0.57 * (0.55 + 0.45 * Math.sin(t * 1.6)), 0); g.stroke();
        write(g, 'π', 276, 86, 62, MID, family);
    },
    /** A box in a box in a box. */
    recursion: (g, t) => {
        const on = Math.floor(t * 2.2) % 5;
        for (let i = 0; i < 5; i++) {
            const w = 236 * 0.66 ** i, h = 146 * 0.66 ** i;
            g.lineWidth = 11 - i * 1.4;
            g.strokeStyle = i === on ? GOLD : i % 2 ? MID : LIT;
            g.strokeRect(160 - w / 2, 90 - h / 2, w, h);
        }
    },
    /** One, two or three bars of difficulty. */
    easy: (g) => bars(g, 1),
    medium: (g) => bars(g, 2),
    hard: (g) => bars(g, 3),
    /** Halving the range until one is left. */
    search: (g, t) => {
        const step = Math.floor(t * 1.1) % 5;
        let from = 0, to = 16;
        for (let i = 0; i < step; i++) { const middle = (from + to) / 2; if (i % 2) from = middle; else to = middle; }
        for (let i = 0; i < 16; i++) {
            const inside = i >= from && i < to;
            block(g, 18 + i * 18, 58, 14, 64, inside ? (to - from === 1 ? GOLD : LIT) : DIM);
        }
        block(g, 18 + from * 18, 136, 14, 14, GOLD);
        block(g, 18 + (to - 1) * 18, 136, 14, 14, GOLD);
    },
    /** Bits, switched on by a counter. */
    bits: (g, t, family) => {
        const n = Math.floor(t * 2.5 + 37) % 64;
        for (let i = 0; i < 6; i++) {
            const on = (n >> (5 - i)) & 1;
            block(g, 16 + i * 49, 52, 43, 76, on ? 'rgb(0 0 110)' : 'rgb(0 0 40)');
            write(g, String(on), 38 + i * 49, 92, 60, on ? GOLD : MID, family);
        }
    },
    /** A window sliding over a row of numbers. */
    window: (g, t) => {
        const at = 1 + (Math.sin(t * 0.9) * 0.5 + 0.5) * 5;
        [3, 5, 2, 7, 4, 6, 3, 5, 2, 4].forEach((n, i) => block(g, 17 + i * 29, 132 - n * 12, 23, n * 12, i >= at - 0.5 && i < at + 3 ? LIT : DIM));
        g.lineWidth = 8; g.strokeStyle = GOLD;
        g.strokeRect(12 + at * 29, 32, 91, 110);
    },
    /** Growth of n against n squared. */
    complexity: (g, t) => {
        block(g, 34, 22, 8, 138, DIM); block(g, 34, 152, 260, 8, DIM);
        const reach = 0.35 + 0.65 * smooth((t % 4) / 2.4);
        const curve = (f: (x: number) => number, ink: string) => {
            g.lineWidth = 12; g.strokeStyle = ink; g.lineJoin = 'round';
            g.beginPath();
            for (let x = 0; x <= reach; x += 0.04) g.lineTo(46 + x * 236, 146 - f(x) * 120);
            g.stroke();
        };
        curve((x) => x * 0.42, LIT);
        curve((x) => Math.min(1, x * x * 1.7), GOLD);
    },
    /** A graph with a path lighting up. */
    graph: (g, t) => {
        const spots = [[42, 90], [116, 38], [122, 142], [198, 78], [214, 150], [282, 48]];
        const on = Math.floor(t * 1.6) % 5;
        const join = (a: number, b: number, ink: string, thick: number) => { g.lineWidth = thick; g.strokeStyle = ink; g.beginPath(); g.moveTo(spots[a][0], spots[a][1]); g.lineTo(spots[b][0], spots[b][1]); g.stroke(); };
        [[0, 1], [0, 2], [1, 3], [2, 3], [2, 4], [3, 5], [4, 5]].forEach(([a, b]) => join(a, b, DIM, 9));
        const way = [0, 1, 3, 5];
        way.slice(0, on + 1).forEach((a, i) => i && join(way[i - 1], a, GOLD, 9));
        spots.forEach(([x, y], i) => { g.fillStyle = way.indexOf(i) >= 0 && way.indexOf(i) <= on ? GOLD : LIT; g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill(); });
    },
    /** A table filled cell by cell. */
    dp: (g, t) => {
        const on = Math.floor(t * 6) % 32;
        for (let i = 0; i < 32; i++) block(g, 24 + (i % 8) * 34, 24 + Math.floor(i / 8) * 34, 29, 29, i === on ? GOLD : i < on ? LIT : DIM);
    },
    /** A tree. */
    tree: (g, t) => {
        const on = Math.floor(t * 1.8) % 4;
        const at = (row: number, i: number) => [160 + (i - (2 ** row - 1) / 2) * (296 / 2 ** row), 28 + row * 60];
        g.lineWidth = 8;
        for (let row = 0; row < 2; row++) for (let i = 0; i < 2 ** row; i++) for (const child of [i * 2, i * 2 + 1]) { g.strokeStyle = DIM; g.beginPath(); g.lineTo(...at(row, i) as [number, number]); g.lineTo(...at(row + 1, child) as [number, number]); g.stroke(); }
        for (let row = 0; row < 3; row++) for (let i = 0; i < 2 ** row; i++) { const [x, y] = at(row, i); g.fillStyle = row === 2 ? (i === on ? GOLD : MID) : LIT; g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill(); }
    },
    /** A clock running out during a contest. */
    contest: (g, t) => {
        g.lineWidth = 15; g.strokeStyle = LIT;
        g.beginPath(); g.arc(160, 96, 62, 0, 7); g.stroke();
        block(g, 148, 8, 24, 18, MID);
        g.lineCap = 'round'; g.lineWidth = 11; g.strokeStyle = GOLD;
        const a = t * 0.9 - 0.6;
        g.beginPath(); g.moveTo(160, 96); g.lineTo(160 + Math.cos(a) * 42, 96 + Math.sin(a) * 42); g.stroke();
        g.lineCap = 'butt';
    },
} satisfies Record<string, Draw>;

export type Picture = keyof typeof pictures;

/** The picture that fits a title or a topic. */
const TOPICS: [RegExp, Picture][] = [
    [/^level 0/i, 'level0'], [/^level 1/i, 'level1'], [/^level 2/i, 'level2'],
    [/contest.*upsolve|upsolve/i, 'upsolve'], [/contest|exam/i, 'contest'],
    [/sliding|two pointers/i, 'window'], [/binary search/i, 'search'], [/prefix/i, 'prefix'], [/bitmask|number theory/i, 'bits'],
    [/complexity/i, 'complexity'], [/recursion/i, 'recursion'], [/function/i, 'functions'], [/string/i, 'strings'],
    [/stl containers|practice problems/i, 'practice'], [/stl|vector/i, 'containers'], [/array/i, 'arrays'],
    [/math|geometry/i, 'math'], [/easy/i, 'easy'], [/medium/i, 'medium'], [/hard/i, 'hard'],
    [/loop|control flow/i, 'loops'], [/graph|path|dsu/i, 'graph'], [/tree|mst/i, 'tree'], [/dynamic|dp/i, 'dp'],
    [/basics|data types|condition|revision/i, 'basics'], [/standard sheet/i, 'containers'], [/practice/i, 'practice'],
];
const pictureFor = (text: string): Picture => TOPICS.find(([topic]) => topic.test(text))?.[1] ?? 'basics';

/**
 * A small picture of what something teaches, drawn in code characters.
 * Name the `picture`, or give the title it is `about`. With `still` it moves only while the link or row around it is pointed at.
 */
export default function Art({ picture: named, about = '', still, className = '' }: { picture?: Picture; about?: string; still?: boolean; className?: string }) {
    const ref = useRef<HTMLCanvasElement>(null);
    const picture = named ?? pictureFor(about);

    useEffect(() => {
        const canvas = ref.current;
        if (!canvas) return;
        const draw: Draw = pictures[picture];
        if (!still) return runSketch(canvas, { width: 320, height: 180 }, draw);
        let moving = false;
        let clock = 2.1;
        let last = 0;
        const around = canvas.closest('a, button, li') ?? canvas;
        const start = () => { moving = true; };
        const stop = () => { moving = false; };
        around.addEventListener('pointerenter', start);
        around.addEventListener('pointerleave', stop);
        const end = runSketch(canvas, { width: 320, height: 180 }, (g, t, family) => {
            if (moving) clock += t - last;
            last = t;
            draw(g, clock, family);
        }, 300);
        return () => {
            around.removeEventListener('pointerenter', start);
            around.removeEventListener('pointerleave', stop);
            end();
        };
    }, [picture, still]);

    return <span aria-hidden className={`ui-art ${className}`}><canvas ref={ref} /></span>;
}

const FADE = 0.45;

/**
 * The same picture standing on code that fills the whole space and thins out at the bottom.
 * When `about` changes one picture melts into the next on the same canvas: a new canvas starts black, and that flashed.
 * While it is `resting` it stands still and costs nothing.
 */
export function ArtWall({ about, resting = false, className = '' }: { about: string; resting?: boolean; className?: string }) {
    const ref = useRef<HTMLCanvasElement>(null);
    const picture = pictureFor(about);
    const wanted = useRef(picture);
    const rest = useRef(resting);
    useEffect(() => { wanted.current = picture; rest.current = resting; }, [picture, resting]);

    useEffect(() => {
        const canvas = ref.current;
        if (!canvas) return;
        let w = 0, h = 0, drawn = false;
        let shown = wanted.current, before = shown, since = -FADE;
        return runSketch(canvas, () => { w = canvas.clientWidth; h = canvas.clientHeight; drawn = false; return { width: w, height: h, floor: 99999 }; }, (g, t, family) => {
            if (rest.current && drawn && wanted.current === shown && t - since >= FADE * 1.5) return false;
            drawn = true;
            const cw = 3.2, ch = 5, thin = h * 0.3;
            g.fillStyle = 'rgb(0 0 36)'; g.fillRect(0, 0, w, h);
            g.fillStyle = '#000';
            for (let y = h - thin; y < h; y += ch) for (let x = 0; x < w; x += cw * 3) if (hash(Math.round(x / cw), Math.round(y / ch)) > (h - y) / thin) g.fillRect(x, y, cw * 3, ch);
            // A change waits for the one before it to end, so nothing ever jumps
            if (wanted.current !== shown && t - since >= FADE) { before = shown; shown = wanted.current; since = t; }
            const k = smooth((t - since) / FADE);
            const size = Math.min((w * 0.8) / 320, (h * 0.78) / 180);
            const place = (name: Picture, alpha: number) => {
                g.save();
                g.globalAlpha = alpha;
                g.translate(w / 2 - 160 * size, h * 0.46 - 90 * size); g.scale(size, size);
                (pictures[name] as Draw)(g, t, family);
                g.restore();
            };
            if (k < 1) place(before, 1 - k);
            place(shown, k);
        }, 9999, 20);
    }, []);

    return <span aria-hidden className={`ui-art !bg-transparent ${className}`}><canvas ref={ref} /></span>;
}
