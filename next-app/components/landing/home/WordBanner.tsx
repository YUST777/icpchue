'use client';

import { useEffect, useRef } from 'react';
import { BLUE_MAX, INKS, RAMP, hash, makeGrid, runScene } from './ascii';
import styles from './landing.module.css';

/** Words built from characters. Snow falls past them, settles on top and piles up as pixel ice below; sparks rise instead. The pointer pushes the wind. */
export default function WordBanner({ words, effect }: { words: string[]; effect: 'snow' | 'sparks' }) {
    const ref = useRef<HTMLCanvasElement>(null);
    const joined = words.join('\n');

    useEffect(() => {
        const canvas = ref.current;
        if (!canvas) return;
        let wind = 0;
        const move = (e: PointerEvent) => {
            const box = canvas.getBoundingClientRect();
            wind = ((e.clientX - box.left) / box.width - 0.5) * 2;
        };
        canvas.addEventListener('pointermove', move);

        const stop = runScene(canvas, () => {
            const small = canvas.clientWidth < 700;
            const grid = makeGrid(canvas, RAMP + '01', small ? 3.5 : 8, small ? 5.5 : 13);
            if (!grid) return null;
            const { ctx, width, height, dpr, cols, rows, cw, ch } = grid;

            const mask = document.createElement('canvas');
            mask.width = cols;
            mask.height = rows;
            const g = mask.getContext('2d', { willReadFrequently: true })!;
            g.scale(1 / cw, 1 / ch);
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillStyle = '#fff';
            const text = joined.split('\n');
            const face = `700 100px ${getComputedStyle(document.body).fontFamily}`;
            g.font = face;
            const widest = Math.max(...text.map((s) => g.measureText(s).width));
            const size = Math.min((width * 0.88 * 100) / widest, (height * 0.84) / Math.max(2, text.length));
            g.font = face.replace('100px', `${size}px`);
            text.forEach((s, i) => g.fillText(s, width / 2, height * 0.53 + (i - (text.length - 1) / 2) * size * 0.94));
            const px = g.getImageData(0, 0, cols, rows).data;
            const solid = (c: number, r: number) => r >= 0 && r < rows && px[(r * cols + c) * 4 + 3] > 110;

            const grain = Float32Array.from({ length: cols * rows }, (_, i) => hash(Math.floor(i / cols), i % cols) * 9);

            // On phones the letters are only a few cells wide, so snow inside them would close their gaps
            const sheltered = (c: number, r: number) => small && [1, 2, 3, 4, 5].some((up) => solid(c, r - up));

            const flakes = Array.from({ length: Math.round((cols * rows) / 26) }, (_, i) => ({
                x: hash(i, 3) * cols, y: hash(i, 7) * rows, v: 2.5 + hash(i, 11) * 6, s: hash(i, 13),
            }));
            let last = 0;

            // The pile: one height per column of small square pixels, never higher than the free space under the words
            const q = small ? 3 : 5;
            const heap = new Float32Array(Math.ceil(width / q));
            let lowest = rows - 1;
            while (lowest > 0 && !Array.from({ length: cols }, (_, c) => c).some((c) => solid(c, lowest))) lowest--;
            const room = ((rows - lowest - 1) * ch) / q;
            const limit = (i: number) => room * (0.62 + 0.2 * Math.sin(i * 0.045) + 0.14 * Math.sin(i * 0.13 + 2));
            if (effect === 'snow') heap.forEach((_, i) => { heap[i] = 1 + Math.round(hash(i, 21) * 1.4); });
            const land = (x: number) => {
                for (let n = 0; n < 5; n++) {
                    let i = Math.max(0, Math.min(heap.length - 1, Math.floor(x + (Math.random() - 0.5) * 9)));
                    // A pixel rolls down to the lower side until it lies flat
                    for (;;) {
                        const left = i > 0 ? heap[i - 1] : Infinity;
                        const right = i < heap.length - 1 ? heap[i + 1] : Infinity;
                        if (Math.min(left, right) >= heap[i]) break;
                        i += left < right ? -1 : 1;
                    }
                    if (heap[i] < limit(i)) {
                        heap[i]++;
                        stack(i);
                    }
                }
            };
            // The pile is kept as a picture, and only columns that grew are drawn again
            const pile = document.createElement('canvas');
            pile.width = canvas.width;
            pile.height = Math.ceil(room * q * dpr);
            const p = pile.getContext('2d')!;
            const side = Math.round((q - 1) * dpr);
            const lay = (g: CanvasRenderingContext2D, bottom: number, i: number, k: number, ink: number) => {
                g.fillStyle = INKS[ink];
                g.fillRect(Math.round(i * q * dpr), Math.round(bottom - (k + 1) * q * dpr), side, side);
            };
            const stack = (i: number) => {
                for (let k = 0; k < heap[i]; k++) {
                    const under = heap[i] - 1 - k;
                    lay(p, pile.height, i, k, under === 0 ? 9 : Math.max(3, Math.round(8 - under * 0.55 - hash(i, k) * 1.8)));
                }
            };
            if (effect === 'snow') heap.forEach((_, i) => stack(i));

            return (t) => {
                const dt = Math.min(0.1, Math.max(0, t - last));
                last = t;
                const depth = effect === 'snow' ? Math.min(1, t / 14) : 0;
                for (let r = 0; r < rows; r++) {
                    for (let c = 0; c < cols; c++) {
                        if (solid(c, r)) {
                            const v = 0.62 + 0.24 * Math.sin(c * 0.12 - r * 0.3 - t * 1.3) - (r / rows) * 0.12;
                            grid.put(c, r, hash(c, r + Math.floor(t * 0.8 + grain[r * cols + c])) > 0.5 ? '1' : '0', Math.max(3, Math.round(v * BLUE_MAX)));
                        } else if (!sheltered(c, r) && ((solid(c, r + 1) && hash(c, 5) < depth) || (solid(c, r + 2) && hash(c, 9) < depth - 0.5))) {
                            grid.put(c, r, '*', BLUE_MAX);
                        }
                    }
                }
                for (const f of flakes) {
                    f.y += (effect === 'snow' ? f.v : -f.v) * dt;
                    f.x += (wind * 7 * (0.4 + f.s) + Math.sin(t + f.s * 9) * 0.9) * dt;
                    if (effect === 'snow') {
                        const x = (((f.x + cols) % cols) * cw) / q;
                        if (f.y * ch > height - heap[Math.min(heap.length - 1, Math.floor(x))] * q) {
                            land(x);
                            f.y = -1;
                        }
                    }
                    if (f.y > rows) f.y = -1;
                    if (f.y < -1) f.y = rows;
                    f.x = (f.x + cols) % cols;
                    const c = Math.floor(f.x);
                    const r = Math.floor(f.y);
                    if (r >= 0 && r < rows && !solid(c, r)) grid.put(c, r, f.s > 0.75 ? '*' : f.s > 0.4 ? '+' : '.', 2 + Math.round(f.s * 5));
                }
                grid.flush();
                if (effect !== 'snow') return;
                ctx.drawImage(pile, 0, canvas.height - pile.height);
                // A few pixels of the ice catch the light
                for (let n = 0; n < heap.length / 12; n++) {
                    const beat = Math.floor(t * 3 + n * 0.37);
                    const i = Math.floor(hash(n, beat) * heap.length);
                    lay(ctx, canvas.height, i, Math.floor(hash(beat, n) * heap[i]), 9);
                }
            };
        }, 20);

        return () => {
            stop();
            canvas.removeEventListener('pointermove', move);
        };
    }, [joined, effect]);

    return <canvas ref={ref} role="img" aria-label={words.join(' ')} className={`${styles.ascii} ${styles.snow}`} />;
}
