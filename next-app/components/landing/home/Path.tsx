'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from './ascii';
import { FEET, HAND, person } from './person';
import { copy as t, path } from './content';
import { runSketch } from './sketch';
import styles from './landing.module.css';

const PHONE = '(max-width: 1100px)';
const LAST = path.length - 1;
/** Where each stop is, in parts of the picture: a climb on wide screens, a way down on phones. */
const CLIMB = [[0.07, 0.84], [0.24, 0.77], [0.42, 0.7], [0.6, 0.62], [0.77, 0.53], [0.92, 0.45]];
const DOWN = path.map((_, i) => [0.07, (i + 0.1) / path.length]);

/** Milliseconds on one stop before the walk goes on by itself, longer once the visitor has clicked. */
const READ = 5200;
const READ_AFTER_CLICK = 12000;

/** The sheet the person is drawn on: room for the cup on the right, and `top` units above the head. */
const BOX = { width: 680, height: 800, top: 310 };

/** A cup standing on (0, 0), with a few sparks around it. */
function trophy(g: CanvasRenderingContext2D, time: number) {
    g.fillStyle = g.strokeStyle = 'rgb(255 0 255)';
    g.fillRect(-48, -26, 96, 26);
    g.fillRect(-14, -78, 28, 60);
    g.beginPath();
    g.moveTo(-72, -210);
    g.lineTo(72, -210);
    g.quadraticCurveTo(66, -84, 0, -70);
    g.quadraticCurveTo(-66, -84, -72, -210);
    g.fill();
    g.lineWidth = 17;
    for (const side of [-1, 1]) {
        g.beginPath();
        g.ellipse(side * 74, -160, 34, 36, 0, 0, 7);
        g.stroke();
    }
    [[-150, -190], [-120, -270], [0, -290], [120, -270], [155, -190]].forEach(([x, y], i) => {
        const glow = Math.max(0, Math.sin(time * 3 + i * 2.1));
        g.fillStyle = `rgb(255 0 ${Math.round(255 * glow)})`;
        if (glow > 0.3) g.fillRect(x - 9, y - 12, 18, 24);
    });
}

/** What the ICPC is and how a member gets there. Clicking a stop walks the person to it, and without a click they go on alone. */
export default function Path() {
    const canvas = useRef<HTMLCanvasElement>(null);
    const walker = useRef<HTMLCanvasElement>(null);
    const walk = useRef<(to: number) => void>(() => {});
    const [stop, setStop] = useState(0);
    const [clicked, setClicked] = useState(false);
    const [playing, setPlaying] = useState(false);

    useEffect(() => {
        const element = canvas.current;
        const figure = walker.current;
        if (!element || !figure) return;
        const phone = window.matchMedia(PHONE);
        const spots = () => (phone.matches ? DOWN : CLIMB).map(([x, y]) => [x * element.clientWidth, y * element.clientHeight]);
        /** The point `at` stops along the way. */
        const point = (at: number) => {
            const stops = spots();
            const i = Math.min(LAST - 1, Math.floor(at));
            return [0, 1].map((k) => stops[i][k] + (stops[i + 1][k] - stops[i][k]) * (at - i));
        };
        let shown = 0;
        let target = 0;
        let raf = 0;
        /** 0 while standing, up to 1 in the middle of a walk. */
        let pace = 0;
        // The person has a layer of their own that glides, or they would jump from character to character
        const place = () => {
            const size = Math.min(0.32, element.clientHeight / 1900);
            const [x, y] = point(shown);
            figure.style.width = `${BOX.width * size}px`;
            figure.style.height = `${BOX.height * size}px`;
            figure.style.transform = `translate(${x - (BOX.width / 2) * size}px, ${y - 22 - (BOX.top + FEET) * size - pace * 3}px)`;
        };
        const go = (to: number) => {
            const from = shown;
            const time = 700 + Math.abs(to - from) * (phone.matches ? 350 : 650);
            let start = 0;
            target = to;
            cancelAnimationFrame(raf);
            const tick = (now: number) => {
                start ||= now;
                const part = Math.min(1, (now - start) / time);
                shown = from + (to - from) * (part - Math.sin(part * 2 * Math.PI) / (2 * Math.PI));
                pace = Math.sin(part * Math.PI);
                place();
                if (part < 1) raf = requestAnimationFrame(tick);
            };
            raf = requestAnimationFrame(tick);
        };
        walk.current = go;
        place();
        const resized = new ResizeObserver(place);
        resized.observe(element);
        const seen = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            if (phone.matches) go(LAST);
            setPlaying(true);
            seen.disconnect();
        }, { threshold: 0.35 });
        seen.observe(element);
        const end = runSketch(element, () => ({ width: element.clientWidth, height: element.clientHeight, floor: phone.matches ? undefined : element.clientHeight * 0.96 }), (g, time) => {
            const small = phone.matches;
            const stops = spots();
            const at = Math.min(LAST - 1, Math.floor(shown));
            const line = (points: number[][], color: string, thick: number) => {
                g.lineCap = g.lineJoin = 'round';
                g.lineWidth = thick;
                g.strokeStyle = color;
                g.beginPath();
                points.forEach(([px, py]) => g.lineTo(px, py));
                g.stroke();
            };
            line(stops, 'rgb(0 0 75)', small ? 6 : 10);
            line([...stops.slice(0, at + 1), point(shown)], 'rgb(0 0 235)', small ? 10 : 16);
            stops.forEach(([px, py], i) => {
                const done = shown > i - 0.05;
                const last = i === LAST;
                const next = !small && i === target + 1;
                g.fillStyle = next || (done && last) ? 'rgb(255 0 255)' : done ? 'rgb(0 0 255)' : 'rgb(0 0 120)';
                g.beginPath();
                g.arc(px, py, (small ? 13 : 20) + (next ? 2 + Math.sin(time * 5) * 5 : 0), 0, 7);
                g.fill();
            });
        }, 420, 30);
        const endFigure = runSketch(figure, { ...BOX, floor: BOX.height * 2 }, (g, time) => {
            const won = shown > LAST - 0.05;
            g.translate(BOX.width / 2, BOX.top);
            person(g, 'plain', won ? 0.6 : 1, true, won, Math.sin(time * 9) * 0.2 * pace);
            if (!won) return;
            // The arm reaches out, so the cup stands clear of the head
            g.lineCap = 'round';
            g.lineWidth = 23;
            g.strokeStyle = 'rgb(255 0 110)';
            g.beginPath();
            g.moveTo(HAND.x, HAND.y);
            g.lineTo(148, 40);
            g.stroke();
            g.translate(162, 34);
            trophy(g, time);
        }, 0, 24);
        return () => {
            seen.disconnect();
            resized.disconnect();
            cancelAnimationFrame(raf);
            if (end) end();
            if (endFigure) endFigure();
        };
    }, []);

    useEffect(() => {
        if (!playing || stop === LAST) return;
        const id = setInterval(() => {
            if (motion.paused) return;
            walk.current(stop + 1);
            setStop(stop + 1);
        }, clicked ? READ_AFTER_CLICK : READ);
        return () => clearInterval(id);
    }, [clicked, playing, stop]);

    const go = (i: number) => {
        walk.current(i);
        setClicked(true);
        setStop(i);
    };

    return (
        <section id="path" className={`${styles.section} ${styles.screen}`}>
            <div className={styles.head}>
                <h2>{t.pathTitle}</h2>
                <p className={styles.wideOnly}>{t.pathNote}</p>
            </div>
            <div className={`${styles.climb} ${styles.grow}`}>
                <canvas ref={canvas} aria-hidden className={styles.ascii} />
                <canvas ref={walker} aria-hidden className={`${styles.ascii} ${styles.walker}`} />
                <ol>
                    {path.map(({ name, title, what }, i) => (
                        <li key={name} data-on={i === stop} data-next={i === stop + 1} style={{ '--x': CLIMB[i][0], '--y': CLIMB[i][1], '--ty': DOWN[i][1] } as React.CSSProperties}>
                            <button type="button" aria-pressed={i === stop} onClick={() => go(i)}>{name}</button>
                            <div>
                                <h3>{title}</h3>
                                <p>{what}</p>
                                {i === LAST && <Link href="/register" className={styles.primary}>{t.join}</Link>}
                            </div>
                        </li>
                    ))}
                </ol>
            </div>
        </section>
    );
}
