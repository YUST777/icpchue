'use client';

import { useEffect, useRef } from 'react';
import { hash } from '@/components/landing/home/ascii';
import { FEET, person } from '@/components/landing/home/person';
import { runSketch } from '@/components/landing/home/sketch';

const METAL = [
    { paint: (v: number) => `rgb(255 0 ${v})`, kind: true },
    { paint: (v: number) => `rgb(0 255 ${v})`, kind: 'silver' },
    { paint: (v: number) => `rgb(255 255 ${v})`, kind: 'bronze' },
] as const;

/** Second, first and third, each in a third of the width. The names under the picture use the same thirds. */
const STEPS = [
    { place: 2, x: 1 / 6, tall: 0.33 },
    { place: 1, x: 1 / 2, tall: 0.45 },
    { place: 3, x: 5 / 6, tall: 0.24 },
];

/** Three steps of gold, silver and bronze on a wall of code with the winners standing on them. A step with nobody yet stays dark. */
export function PodiumArt({ filled }: { filled: number }) {
    const ref = useRef<HTMLCanvasElement>(null);
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        let w = 0, h = 0;
        return runSketch(el, () => { w = el.clientWidth; h = el.clientHeight; return { width: w, height: h, floor: 99999 }; }, (g, t, family) => {
            g.fillStyle = 'rgb(0 0 30)'; g.fillRect(0, 0, w, h);
            // The code thins out towards the top
            g.fillStyle = '#000';
            const cw = 3.2, ch = 5, thin = h * 0.45;
            for (let y = 0; y < thin; y += ch) for (let x = 0; x < w; x += cw * 3) if (hash(Math.round(x / cw), Math.round(y / ch)) > y / thin) g.fillRect(x, y, cw * 3, ch);
            // Light on the winner
            if (filled) {
                const glow = g.createRadialGradient(w / 2, h * 0.4, 0, w / 2, h * 0.4, h * 0.75);
                glow.addColorStop(0, 'rgb(0 0 255 / 0.14)'); glow.addColorStop(1, 'rgb(0 0 255 / 0)');
                g.fillStyle = glow; g.fillRect(0, 0, w, h);
                // Confetti
                for (let i = 0; i < 26; i++) {
                    const fall = (hash(i, 3) + t * (0.05 + hash(i, 5) * 0.07)) % 1;
                    g.fillStyle = i % 3 ? 'rgb(0 0 190)' : 'rgb(255 0 230)';
                    g.fillRect(hash(i, 1) * w + Math.sin(t + i) * 9, fall * h, 7, 9);
                }
            }
            for (const { place, x, tall } of STEPS) {
                const on = place <= filled, top = h * (1 - tall), wide = Math.min(w * 0.29, 210), cx = w * x;
                const metal = METAL[place - 1];
                g.fillStyle = on ? metal.paint(36) : 'rgb(0 0 44)';
                g.fillRect(cx - wide / 2, top, wide, h);
                g.fillStyle = on ? metal.paint(255) : 'rgb(0 0 90)';
                g.fillRect(cx - wide / 2, top, wide, 9);
                g.font = `800 ${h * tall * 0.86}px ${family}`;
                g.fillText(String(place), cx, top + (h * tall) / 2 + 9);
                if (!on) continue;
                const s = (h * 0.46) / 530, hop = place === 1 ? Math.max(0, Math.sin(t * 3.2)) * 9 : 0;
                // A dark space around the person, so they stand out from the wall
                const dark = g.createRadialGradient(cx, top - h * 0.2, h * 0.08, cx, top - h * 0.2, h * 0.3);
                dark.addColorStop(0, 'rgb(0 0 0)'); dark.addColorStop(1, 'rgb(0 0 0 / 0)');
                g.save(); g.beginPath(); g.rect(0, 0, w, top); g.clip(); g.fillStyle = dark; g.fillRect(cx - h * 0.3, 0, h * 0.6, h); g.restore();
                g.save();
                g.translate(cx, top - FEET * s - hop); g.scale(s, s);
                person(g, 'plain', 2.2, metal.kind, place === 1 || Math.sin(t * 1.3 + place * 2) > 0.5);
                g.restore();
            }
        }, 9999, 16);
    }, [filled]);
    return <span aria-hidden className="ui-art !absolute inset-0"><canvas ref={ref} /></span>;
}
