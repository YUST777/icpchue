'use client';

import { useEffect, useRef, useState } from 'react';
import { BLUE_MAX, RAMP, hash, makePainter, sizeCanvas, soon } from './ascii';
import styles from './landing.module.css';

/** A photo drawn in blue characters. The pointer flips blocks of it into the real photo, and they flip back behind it; a click or tap opens all of it. */
export default function AsciiPhoto({ src, alt, cols, className = '' }: { src: string; alt: string; cols: number; className?: string }) {
    const ref = useRef<HTMLCanvasElement>(null);
    const [openSrc, setOpenSrc] = useState<string | null>(null);
    const open = openSrc === src;
    const reveal = useRef({ open: false, wake: () => {} });

    useEffect(() => {
        const canvas = ref.current;
        if (!canvas) return;
        // Hides the photo underneath until the characters are there
        canvas.style.background = '#080808';
        let raf = 0;
        let cancelled = false;
        let entered = false;
        const pointer = { x: -9999, y: -9999 };
        const drawn = document.createElement('canvas');
        let flipRaf = 0;
        let blocks = { across: 0, size: 0, heat: new Float32Array(0) };
        const image = new Image();

        const draw = (animate: boolean) => {
            cancelAnimationFrame(raf);
            const { width, height, dpr } = sizeCanvas(canvas);
            const ctx = canvas.getContext('2d');
            if (!ctx || !width || !height) return;
            const cw = width / cols;
            const ch = cw * 1.6;
            const rows = Math.ceil(height / ch);
            const small = document.createElement('canvas');
            small.width = cols;
            small.height = rows;
            const g = small.getContext('2d', { willReadFrequently: true })!;
            const fit = Math.max(width / image.naturalWidth, height / image.naturalHeight);
            const sw = width / fit;
            const sh = height / fit;
            g.drawImage(image, (image.naturalWidth - sw) / 2, (image.naturalHeight - sh) / 2, sw, sh, 0, 0, cols, rows);
            const cells = g.getImageData(0, 0, cols, rows);
            const px = cells.data;
            const light = new Float32Array(cols * rows);
            for (let i = 0; i < light.length; i++) light[i] = px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11;
            // Equalize: a cell's tone is its rank among all cells, so one bright wall cannot use up the whole range
            const seenAt = new Float32Array(257);
            for (const l of light) seenAt[Math.floor(l) + 1]++;
            for (let i = 1; i < 257; i++) seenAt[i] += seenAt[i - 1];
            // Local contrast: compare each cell with its surroundings, so faces survive in front of bright walls
            const blurred = document.createElement('canvas');
            blurred.width = cols;
            blurred.height = rows;
            const b = blurred.getContext('2d', { willReadFrequently: true })!;
            b.filter = `blur(${cols / 14}px)`;
            b.drawImage(small, 0, 0);
            const around = b.getImageData(0, 0, cols, rows).data;
            const tone = light.map((l, i) => {
                const base = around[i * 4 + 3] ? (around[i * 4] * 0.3 + around[i * 4 + 1] * 0.59 + around[i * 4 + 2] * 0.11) : l;
                const rank = (seenAt[Math.floor(l)] + seenAt[Math.floor(l) + 1]) / 2 / light.length;
                return Math.min(1, Math.max(0, rank * 0.62 + (l / 255) * 0.24 + (l - base) / 170));
            });
            // The finished picture is drawn once, out of sight, and the canvas only ever copies from it
            drawn.width = canvas.width;
            drawn.height = canvas.height;
            const out = drawn.getContext('2d')!;
            tone.forEach((v, i) => {
                px.set([26 * v * v * 0.5 + 8 * (1 - v * v * 0.5), 92 * v * v * 0.5 + 8 * (1 - v * v * 0.5), 214 * v * v * 0.5 + 8 * (1 - v * v * 0.5), 255], i * 4);
            });
            g.putImageData(cells, 0, 0);
            out.imageSmoothingEnabled = false;
            out.drawImage(small, 0, 0, cols * cw * dpr, rows * ch * dpr);
            const paint = makePainter(out, RAMP, cw, ch, dpr, getComputedStyle(canvas).fontFamily);
            tone.forEach((v, i) => {
                const n = Math.round(v * 9);
                if (n > 0) paint(RAMP[n], Math.max(1, Math.round(v * BLUE_MAX)), (i % cols) * cw, Math.floor(i / cols) * ch);
            });

            const size = Math.max(9, Math.round(width / 36));
            const across = Math.ceil(width / size);
            const count = across * Math.ceil(height / size);
            const side = size * dpr;
            const finish = () => {
                canvas.style.background = '';
                blocks = { across, size: side, heat: new Float32Array(count) };
                wake();
            };
            if (!animate) return finish();
            const begin = performance.now();
            let before = 0;
            const step = (now: number) => {
                const p = Math.min(1, (now - begin) / 420);
                if (p === 1) return finish();
                for (let i = 0; i < count; i++) {
                    const when = hash(i % across, Math.floor(i / across));
                    if (when < before || when >= p) continue;
                    const x = (i % across) * side;
                    const y = Math.floor(i / across) * side;
                    ctx.drawImage(drawn, x, y, side, side, x, y, side, side);
                }
                before = p;
                raf = requestAnimationFrame(step);
            };
            raf = requestAnimationFrame(step);
        };

        // Each block warms up under the pointer and cools after it; past its own threshold it shows the photo
        const flip = () => {
            flipRaf = 0;
            const { across, size, heat } = blocks;
            const ctx = canvas.getContext('2d');
            if (!ctx || !across) return;
            const radius = 88 * (canvas.width / canvas.clientWidth);
            const ratio = canvas.width / canvas.clientWidth;
            let busy = false;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(drawn, 0, 0);
            for (let i = 0; i < heat.length; i++) {
                const x = (i % across) * size;
                const y = Math.floor(i / across) * size;
                const grain = hash(i % across, Math.floor(i / across));
                const near = Math.hypot(x + size / 2 - pointer.x * ratio, y + size / 2 - pointer.y * ratio) < radius * (0.72 + grain * 0.5);
                const target = reveal.current.open || near ? 1 : 0;
                const before = heat[i];
                heat[i] = target ? Math.min(1, before + 0.06 + grain * 0.16) : Math.max(0, before - 0.018 - grain * 0.03);
                if (heat[i] !== before) busy = true;
                if (heat[i] > 0.55) ctx.clearRect(x, y, size, size);
                else if (heat[i] > 0.2) {
                    // Half-flipped: a solid pixel, yellow on the way in, blue on the way out
                    ctx.fillStyle = target ? '#e8c15a' : '#1a5cd6';
                    ctx.fillRect(x, y, size, size);
                }
            }
            if (busy) flipRaf = requestAnimationFrame(flip);
        };
        const wake = () => { if (!flipRaf) flipRaf = requestAnimationFrame(flip); };
        const link = reveal.current;
        link.wake = wake;
        const move = (e: PointerEvent) => {
            if (e.pointerType !== 'mouse' || !blocks.across) return;
            // Shares the pointer with neighbouring photos, so the effect crosses their edges
            const inside = canvas.parentElement?.parentElement?.contains(e.target as Node);
            const box = canvas.getBoundingClientRect();
            const x = inside ? e.clientX - box.left : -9999;
            const y = inside ? e.clientY - box.top : -9999;
            const reaches = x > -120 && y > -120 && x < box.width + 120 && y < box.height + 120;
            if (!reaches && pointer.x === -9999) return;
            pointer.x = reaches ? x : -9999;
            pointer.y = reaches ? y : -9999;
            wake();
        };
        window.addEventListener('pointermove', move, { passive: true });

        const seen = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting || entered) return;
            entered = true;
            image.src = src;
            Promise.all([image.decode(), document.fonts.ready])
                .then(() => soon(() => { if (!cancelled) { draw(true); resize.observe(canvas); } }))
                // Without the source there is nothing to draw: leave the plain <img> and its alt text.
                .catch(() => { canvas.style.display = 'none'; });
        }, { rootMargin: '80% 0px' });
        let first = true;
        const resize = new ResizeObserver(() => {
            if (first) { first = false; return; }
            draw(false);
        });
        seen.observe(canvas);
        return () => {
            cancelled = true;
            cancelAnimationFrame(raf);
            cancelAnimationFrame(flipRaf);
            window.removeEventListener('pointermove', move);
            link.wake = () => {};
            seen.disconnect();
            resize.disconnect();
        };
    }, [src, cols]);

    useEffect(() => {
        reveal.current.open = open;
        reveal.current.wake();
    }, [open]);

    return (
        <button
            type="button"
            className={`${styles.photo} ${className}`}
            aria-pressed={open}
            aria-label={alt}
            onClick={() => setOpenSrc(open ? null : src)}
        >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" loading="lazy" />
            <canvas ref={ref} aria-hidden="true" className={styles.ascii} />
        </button>
    );
}
