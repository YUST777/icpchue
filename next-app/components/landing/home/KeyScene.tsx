'use client';

import { useEffect, useRef } from 'react';
import { BLUE_MAX, RAMP, YELLOW, blueTint, goldTint, hash, makeGrid, runScene } from './ascii';
import { copy as t } from './content';
import { CODE } from './eye';
import type { Keycaps } from './keycaps';
import styles from './landing.module.css';

/** Builds the scene: a small 3D render of the keys, read cell by cell and drawn as code characters over water. */
const build = (canvas: HTMLCanvasElement, caps: Keycaps, cursor: { at: { x: number; y: number } | null }) => () => {
    const small = canvas.clientWidth < 500;
    const grid = makeGrid(canvas, RAMP + CODE, small ? 3.4 : 4.6, small ? 5.4 : 7.4);
    if (!grid) return null;
    const { width, cols, rows, cw, ch } = grid;
    const shore = Math.round(rows * 0.84);
    // Two pixels per character are enough, and reading a small picture back from the GPU is quick
    caps.resize(cols * 2, shore * 2, (cols * cw) / (shore * ch));
    const field = document.createElement('canvas');
    field.width = cols;
    field.height = shore;
    const g = field.getContext('2d', { willReadFrequently: true })!;

    return (time: number) => {
        const box = canvas.getBoundingClientRect();
        const half = (shore * ch) / 2;
        caps.render(time, cursor.at && { x: (cursor.at.x - box.left - width / 2) / half, y: (box.top + half - cursor.at.y) / half });
        g.clearRect(0, 0, cols, shore);
        g.drawImage(caps.canvas, 0, 0, cols, shore);
        const px = g.getImageData(0, 0, cols, shore).data;
        const isText = (i: number) => px[i] - px[i + 2] > 70;

        for (let r = 0; r < shore; r++) {
            for (let c = 0; c < cols; c++) {
                const i = (r * cols + c) * 4;
                if (px[i + 3] < 110) continue;
                const text = isText(i);
                const v = px[i + 1] / 255;
                grid.put(c, r, CODE[(c + r * 29 + Math.floor(time * 4)) % CODE.length], text ? YELLOW + 2 : Math.max(1, Math.min(BLUE_MAX, Math.round(v * BLUE_MAX))), text ? goldTint(0.5) : blueTint(0.04 + v * v * 0.75));
            }
        }

        // Water: the keys upside down, squashed and pushed sideways by the ripples
        for (let r = shore; r < rows; r++) {
            const under = r - shore;
            const from = shore - 1 - Math.floor(under * 2.6);
            const fade = 1 - under / (rows - shore);
            for (let c = 0; c < cols; c++) {
                const bent = c + Math.round(Math.sin(under * 0.9 - time * 1.6) * (0.6 + under * 0.22));
                const seen = from >= 0 && bent >= 0 && bent < cols ? (from * cols + bent) * 4 : -1;
                const solid = seen >= 0 && px[seen + 3] > 110;
                const edge = Math.min(1, c / (cols * 0.25), (cols - c) / (cols * 0.12));
                const swell = Math.max(0, Math.sin(c * 0.09 + under * 0.8 + time * 0.9) + Math.sin(under * 1.1 - c * 0.03 - time * 0.7));
                const v = ((0.2 + swell * 0.17) * (0.5 + hash(c, r) * 0.8) * edge + (solid ? 0.12 + (px[seen + 1] / 255) * 0.4 : 0)) * (0.3 + fade * 0.7);
                const n = Math.min(9, Math.floor(v * 10));
                if (n > 0) grid.put(c, r, RAMP[n], solid && isText(seen) ? YELLOW : Math.min(BLUE_MAX, n + 1));
            }
        }
        grid.flush();
    };
};

/** Three 3D keys, drawn in code characters, floating over water and turning to the cursor. */
export default function KeyScene() {
    const ref = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = ref.current;
        if (!canvas) return;
        const cursor: { at: { x: number; y: number } | null } = { at: null };
        // A finger scrolls the page, so only a mouse or pen leads the keys
        const move = (e: PointerEvent) => { if (e.pointerType !== 'touch') cursor.at = { x: e.clientX, y: e.clientY }; };
        const leave = () => { cursor.at = null; };
        window.addEventListener('pointermove', move);
        document.documentElement.addEventListener('pointerleave', leave);
        let gone = false;
        let cleanup = () => {};
        // three.js is large, so it loads only when the footer is close
        const near = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            near.disconnect();
            Promise.all([import('./keycaps'), document.fonts.ready])
                .then(([{ createKeycaps }]) => {
                    if (gone) return;
                    const caps = createKeycaps(getComputedStyle(canvas.parentElement!).fontFamily);
                    const stop = runScene(canvas, build(canvas, caps, cursor), 30);
                    cleanup = () => { stop(); caps.dispose(); };
                })
                // No WebGL: the footer works without its picture
                .catch(() => { canvas.style.visibility = 'hidden'; });
        }, { rootMargin: '900px' });
        near.observe(canvas);
        return () => {
            gone = true;
            near.disconnect();
            cleanup();
            window.removeEventListener('pointermove', move);
            document.documentElement.removeEventListener('pointerleave', leave);
        };
    }, []);

    return <canvas ref={ref} role="img" aria-label={t.keys} className={styles.ascii} />;
}
