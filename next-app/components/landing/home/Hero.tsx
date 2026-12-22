'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Pause, Play } from 'lucide-react';
import { BLUE_MAX, RAMP, YELLOW, blueTint, goldTint, hash, makeGrid, motion, runScene } from './ascii';
import { copy as t } from './content';
import { CODE, drawEye } from './eye';
import styles from './landing.module.css';

/** One full screen: the eye looks at the pointer, over slow water made of characters. */
export default function Hero() {
    const ref = useRef<HTMLCanvasElement>(null);
    const [paused, setPaused] = useState(false);

    useEffect(() => {
        const canvas = ref.current;
        if (!canvas) return;
        const pointer = { x: 0, y: 0, at: -Infinity };
        const gaze = { x: 0, y: 0 };
        const aim = { x: 0, y: 0 };
        let blinkNow = false;
        const move = (e: PointerEvent) => {
            const box = canvas.getBoundingClientRect();
            pointer.x = e.clientX - box.left;
            pointer.y = e.clientY - box.top;
            pointer.at = performance.now();
        };
        const blink = () => { blinkNow = true; };
        window.addEventListener('pointermove', move, { passive: true });
        canvas.addEventListener('pointerdown', blink);

        const stop = runScene(canvas, () => {
            const small = canvas.clientWidth < 860;
            const grid = makeGrid(canvas, RAMP + CODE, small ? 5 : 8, small ? 8 : 12.5);
            if (!grid) return null;
            const { width, height, cols, rows, cw, ch } = grid;
            const field = document.createElement('canvas');
            field.width = cols;
            field.height = rows;
            const g = field.getContext('2d', { willReadFrequently: true })!;
            // The drawing is 357 x 242 units, from x -152 and y -118
            const scale = small ? Math.min((width * 0.9) / 357, (height * 0.42) / 242) : Math.min((width * 0.54) / 357, (height * 0.8) / 242);
            const cx = small ? width / 2 - 26 * scale : width * 0.98 - 204 * scale;
            const cy = small ? Math.max(64 + 118 * scale, height * 0.33) : height * 0.52;
            // Keeps the characters quiet behind the text
            const quiet = (x: number, y: number) => {
                const edge = small ? (y - (cy + 105 * scale)) / 60 : (width * 0.5 - x) / (width * 0.12);
                return 1 - 0.7 * Math.max(0, Math.min(1, edge));
            };
            const hush = Float32Array.from({ length: cols * rows }, (_, i) => quiet((i % cols) * cw, Math.floor(i / cols) * ch));
            const grain = Float32Array.from(hush, (h, i) => h * (0.5 + hash(i % cols, Math.floor(i / cols)) * 0.8));
            let blinkAt = 5;
            let blinkStart = -1;

            return (time) => {
                if (blinkNow || time > blinkAt) {
                    blinkStart = time;
                    blinkAt = time + 4 + hash(time, 1) * 5;
                    blinkNow = false;
                }
                const b = (time - blinkStart) / 0.42;
                const waking = Math.max(0, 1 - Math.max(0, time - 0.5) / 0.7);
                const lid = Math.max(waking ** 2, blinkStart >= 0 && b < 1 ? Math.sin(b * Math.PI) : 0);

                // Look at the pointer; once it rests, sweep around slowly
                const turn = time * 0.7 + 2.4;
                const following = performance.now() - pointer.at < 3000;
                const tx = following ? pointer.x : cx + Math.cos(turn) * width * 0.5;
                const ty = following ? pointer.y : cy + Math.sin(turn) * height * 0.6;
                aim.x += (tx - aim.x) * 0.14;
                aim.y += (ty - aim.y) * 0.14;
                gaze.x = Math.max(-1, Math.min(1, (aim.x - cx) / (width * 0.3)));
                gaze.y = Math.max(-1, Math.min(1, (aim.y - cy) / (height * 0.4)));

                g.setTransform(1, 0, 0, 1, 0, 0);
                g.fillStyle = '#000';
                g.fillRect(0, 0, cols, rows);
                g.setTransform(scale / cw, 0, 0, scale / ch, cx / cw, cy / ch);
                drawEye(g, lid, gaze.x, gaze.y, time);
                const px = g.getImageData(0, 0, cols, rows).data;

                const ex = cx + scale * (5 + gaze.x * 34);
                const ey = cy + scale * (gaze.y * 13 - 4);
                const opened = time * 1100;
                // Letters change a few times a second, not every frame, so most cells can stay as they are
                const beat = Math.floor(time * 6) / 6;

                for (let r = 0; r < rows; r++) {
                    for (let c = 0; c < cols; c++) {
                        const i = r * cols + c;
                        const x = c * cw;
                        const y = r * ch;
                        const d = Math.hypot(x - ex, y - ey) || 1;
                        if (d > opened) continue;
                        const pupil = px[i * 4] / 255;
                        const line = px[i * 4 + 2] / 255;
                        if (pupil > 0.3 || line > 0.3) {
                            if (pupil > 0.3) grid.put(c, r, CODE[(c * 7 + r * 13) % CODE.length], YELLOW + (pupil > 0.8 ? 2 : 1), goldTint(pupil * 0.35));
                            else {
                                const shimmer = 0.8 + 0.24 * Math.sin(c * 0.3 + r * 0.5 - beat * 3.2);
                                grid.put(c, r, CODE[(c + r * 29 + Math.floor(time * 3)) % CODE.length], Math.max(4, Math.min(BLUE_MAX, Math.round(line * shimmer * BLUE_MAX))), blueTint(line * line * 0.42));
                            }
                            continue;
                        }
                        // Water: three slow swells drifting across the whole screen
                        const swell = Math.sin(c * 0.05 + r * 0.09 + beat * 1.1) + Math.sin(r * 0.21 - c * 0.02 - beat * 0.9) + Math.sin(c * 0.11 - beat * 0.7);
                        const v = (0.15 + Math.max(0, swell) * 0.12) * grain[i] + line * 0.5 * hush[i];
                        const n = Math.min(9, Math.floor(v * 10));
                        if (n > 0) grid.put(c, r, RAMP[n], Math.min(BLUE_MAX, n + 1));
                    }
                }
                grid.flush();
            };
        }, canvas.clientWidth < 860 ? 15 : 24);

        return () => {
            stop();
            window.removeEventListener('pointermove', move);
            canvas.removeEventListener('pointerdown', blink);
        };
    }, []);

    return (
        <header className={styles.hero}>
            <canvas ref={ref} role="img" aria-label={t.eye} className={styles.ascii} />
            <div className={styles.pitch}>
                <h1>{t.h1}</h1>
                <p className={styles.lede}>{t.lede}</p>
                <div className={styles.actions}>
                    <Link href="/register" className={styles.primary}>{t.join}</Link>
                    <a href="#path" className={styles.quiet}>{t.see}</a>
                </div>
            </div>
            <button
                type="button"
                className={`${styles.pill} ${styles.pause}`}
                aria-label={paused ? t.play : t.pause}
                onClick={() => { motion.paused = !paused; setPaused(!paused); }}
            >
                {paused ? <Play size={14} /> : <Pause size={14} />}
            </button>
        </header>
    );
}
