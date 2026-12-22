'use client';

import { useEffect, useRef, useState } from 'react';
import { hash } from './ascii';
import { board, copy as t, mentors } from './content';
import { CODE } from './eye';
import { FEET, HAND, person } from './person';
import { runSketch } from './sketch';
import styles from './landing.module.css';

const PHONE = '(max-width: 700px)';
/** Where people stand; everything is drawn with feet on this line. */
const GROUND = 322;
const WIDE = { width: 1000, height: 430, floor: GROUND + 4 };
/** On phones the mentors get a row of their own, in front. */
const TALL = { width: 440, height: 650, floor: GROUND + 4 };

const half = mentors.length / 2;
const family = [...mentors.slice(0, half), ...board, ...mentors.slice(half)].map((who, i) => {
    const seat = i - half;
    const onBoard = seat >= 0 && seat < board.length;
    const mentor = seat < 0 ? i : i - board.length;
    const middle = (board.length - 1) / 2;
    return {
        ...who,
        balloon: onBoard,
        // Nobody is exactly as tall as the next one
        size: (onBoard ? 0.45 : 0.42) * (0.95 + hash(i, 5) * 0.08),
        wide: { x: onBoard ? 500 + (seat - middle) * 92 : 500 + Math.sign(seat) * (184 + 108 + (seat < 0 ? half - 1 - i : mentor - half) * 96), y: GROUND },
        tall: { x: onBoard ? 212 + (seat - middle) * 86 : 220 + (mentor - (mentors.length - 1) / 2) * 98, y: onBoard ? GROUND : GROUND + 228 },
    };
});

function balloon(g: CanvasRenderingContext2D, x: number, y: number, light: number, gold: boolean) {
    const ink = (v: number) => `rgb(${gold ? 255 : 0} 0 ${Math.round(255 * v * light)})`;
    g.strokeStyle = ink(0.45);
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(x, y + 60);
    g.quadraticCurveTo(x + 10, (y + HAND.y) / 2 + 30, HAND.x, HAND.y);
    g.stroke();
    g.fillStyle = ink(gold ? 1 : 0.9);
    g.beginPath();
    g.ellipse(x, y, 50, 60, 0, 0, 7);
    g.fill();
    // Shade on the lower right makes it round
    g.fillStyle = ink(0.35);
    g.beginPath();
    g.ellipse(x + 12, y + 14, 30, 36, 0, 0, 7);
    g.fill();
}

/** The board and the mentors as one group photo. Pointing at someone lights them up and writes their name under everyone. */
export default function Board() {
    const ref = useRef<HTMLCanvasElement>(null);
    const title = useRef<HTMLElement>(null);
    const wanted = useRef(-1);
    const [active, setActive] = useState(-1);

    useEffect(() => {
        const canvas = ref.current;
        if (!canvas) return;
        const phone = window.matchMedia(PHONE);
        const lights = family.map(() => 1);
        return runSketch(canvas, () => (phone.matches ? TALL : WIDE), (g, time) => {
            const on = wanted.current;
            family.forEach(({ look, balloon: holds, size, wide, tall }, i) => {
                lights[i] += ((on < 0 || on === i ? 1 : 0.4) - lights[i]) * 0.3;
                const { x, y } = phone.matches ? tall : wide;
                const sway = Math.sin(time * 0.9 + i * 1.7);
                g.save();
                g.translate(x, y - FEET * size);
                g.scale(size, size);
                if (holds) balloon(g, 62 + sway * 9, -122 + Math.sin(time * 1.2 + i * 2.3) * 7, lights[i], on === i);
                person(g, look, lights[i], on === i, holds);
                g.restore();
            });
        }, 560);
    }, []);

    // The name decodes out of code characters, left to right
    useEffect(() => {
        const element = title.current;
        if (!element) return;
        const text = active < 0 ? t.boardAll : family[active].name;
        const begin = performance.now();
        let raf = 0;
        const step = (now: number) => {
            const run = Math.min(1, (now - begin) / 420);
            element.textContent = Array.from(text, (letter, i) => (letter === ' ' || i < run * text.length ? letter : CODE[Math.floor(hash(i, Math.floor(now / 45)) * CODE.length)])).join('');
            if (run < 1) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
        return () => cancelAnimationFrame(raf);
    }, [active]);

    const show = (i: number) => {
        wanted.current = i;
        setActive(i);
    };
    return (
        <section className={`${styles.section} ${styles.screen}`}>
            <div className={styles.head}>
                <h2>{t.boardTitle}</h2>
                <p>{t.boardNote}</p>
            </div>
            <div className={styles.board} onPointerLeave={() => show(-1)}>
                <canvas ref={ref} aria-hidden className={styles.ascii} />
                <div className={styles.crowd}>
                {family.map(({ name, role, wide, tall }, i) => (
                    <button
                        key={name}
                        type="button"
                        aria-label={`${name}, ${role}`}
                        style={{ '--x': wide.x / WIDE.width, '--y': wide.y / WIDE.height, '--tx': tall.x / TALL.width, '--ty': tall.y / TALL.height } as React.CSSProperties}
                        onPointerEnter={() => show(i)}
                        onClick={() => show(i)}
                        onFocus={() => show(i)}
                        onBlur={() => show(-1)}
                    />
                ))}
                </div>
                <p aria-hidden className={styles.who}><b ref={title}>{t.boardAll}</b><span>{active < 0 ? '' : family[active].role}</span></p>
            </div>
        </section>
    );
}
