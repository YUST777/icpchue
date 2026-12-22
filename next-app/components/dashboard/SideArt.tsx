'use client';

import { useEffect, useRef } from 'react';
import { hash } from '@/components/landing/home/ascii';
import { runSketch } from '@/components/landing/home/sketch';

/** A fire with three tongues, standing on (50, 96). `sway` moves the tips. */
const fire = (g: CanvasRenderingContext2D, color: string, size: number, sway: number) => {
    g.save();
    g.translate(50, 96);
    g.scale(size, size);
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(-20, 0);
    g.quadraticCurveTo(-46, -20, -36, -60 + sway);
    g.quadraticCurveTo(-26, -44, -18, -44);
    g.quadraticCurveTo(-20, -74, 6 + sway, -96);
    g.quadraticCurveTo(6, -66, 20, -48);
    g.quadraticCurveTo(28, -54, 30, -72 - sway);
    g.quadraticCurveTo(50, -24, 20, 0);
    g.fill();
    g.restore();
};

type SideArtProps =
    | { kind: 'letter'; text: string }
    /** `value` from 0 to 1 is how tall the fire is. */
    | { kind: 'fire'; value: number }
    | { kind: 'play' }
    /** A cup with the number of badges under it. */
    | { kind: 'cup'; text: string };

/** A strip of code on the right of a part of the page, from its top to its bottom, with one thing standing in it. */
export function SideArt(props: SideArtProps & { /** Fills its parent instead of a strip of the page part. */ wide?: boolean }) {
    const { kind } = props;
    const text = props.kind === 'letter' || props.kind === 'cup' ? props.text : '';
    const value = props.kind === 'fire' ? props.value : 0;
    const ref = useRef<HTMLCanvasElement>(null);
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        let w = 0, h = 0;
        return runSketch(el, () => { w = el.clientWidth; h = el.clientHeight; return { width: w, height: h, floor: 99999 }; }, (g, t, family) => {
            const cw = 3.2, ch = 5, thin = Math.min(w * 0.5, 110);
            g.fillStyle = 'rgb(0 0 36)'; g.fillRect(0, 0, w, h);
            g.fillStyle = '#000';
            for (let x = 0; x < thin; x += cw * 3) for (let y = 0; y < h; y += ch) if (hash(Math.round(x / cw), Math.round(y / ch)) > x / thin) g.fillRect(x, y, cw * 3, ch);
            const mid = w * 0.56;
            if (kind === 'letter') {
                g.font = `800 ${Math.min(h * 0.72, w * 1.05)}px ${family}`;
                g.fillStyle = 'rgb(0 0 255)'; g.fillText(text, mid, h * 0.52);
            } else if (kind === 'fire') {
                const tall = (h * 0.96 * value) / 96, wide = Math.min(tall, (w * 0.98) / 96);
                for (const [ink, size, sway] of [['rgb(255 0 235)', 1, Math.sin(t * 5) * 7], ['rgb(0 0 255)', 0.45, Math.sin(t * 6 + 1) * 9]] as const) {
                    g.save(); g.translate(mid - 50 * wide, h - 96 * tall); g.scale(wide, tall); fire(g, ink, size, sway); g.restore();
                }
            } else if (kind === 'cup') {
                const u = Math.min(w * 0.0044, h * 0.0027), gold = (v: number) => `rgb(255 0 ${v})`;
                g.save();
                g.translate(mid, h * 0.25);
                g.scale(u, u);
                g.strokeStyle = gold(150); g.lineWidth = 11;
                g.beginPath(); g.ellipse(0, -22, 52, 25, 0, 0, 7); g.stroke();
                g.fillStyle = gold(225);
                g.beginPath(); g.moveTo(-38, -56); g.lineTo(38, -56); g.quadraticCurveTo(37, 22, 0, 30); g.quadraticCurveTo(-37, 22, -38, -56); g.fill();
                g.fillRect(-7, 26, 14, 24); g.fillRect(-32, 48, 64, 15);
                // A light that crosses the cup now and then
                const shine = ((t % 4) / 0.9) * 76 - 38;
                if (shine < 38) { g.fillStyle = gold(255); g.fillRect(shine, -54, 13, 56); }
                g.restore();
                g.font = `800 ${Math.min(h * 0.52, w * (text.length > 1 ? 0.64 : 1))}px ${family}`;
                g.fillStyle = 'rgb(0 0 255)'; g.fillText(text, mid, h * 0.67);
            } else {
                const r = Math.min(w * 0.3, h * 0.3) * (1 + Math.sin(t * 2.2) * 0.05);
                g.fillStyle = 'rgb(255 0 235)'; g.beginPath(); g.moveTo(mid - r * 0.7, h / 2 - r); g.lineTo(mid + r, h / 2); g.lineTo(mid - r * 0.7, h / 2 + r); g.fill();
            }
        }, 9999, 14);
    }, [kind, text, value]);
    return <span aria-hidden className={`ui-art !absolute inset-y-0 right-0 !bg-transparent transition-[filter] group-hover:brightness-150 ${props.wide ? 'w-full' : 'w-[24%] lg:w-[22%]'}`}><canvas ref={ref} /></span>;
}
