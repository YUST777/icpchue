'use client';

import { useEffect, useRef } from 'react';
import { blue, box, disc, gold, shape, stroke } from '@/components/dashboard/ink';
import { hash } from '@/components/landing/home/ascii';
import { FEET, person } from '@/components/landing/home/person';
import { runSketch } from '@/components/landing/home/sketch';

type G = CanvasRenderingContext2D;
/** What the drawing shows. It follows the form beside it. */
export type AuthScene =
    /** An open door. The person goes in while you sign in. */
    | { name: 'door'; busy: boolean }
    /** Three steps to a flag, standing on the one you are at. */
    | { name: 'steps'; step: number }
    /** A closed door, until the letter with the link arrives. */
    | { name: 'locked'; sent: boolean }
    /** A padlock that fills as the password gets stronger, 0 to 1. */
    | { name: 'lock'; strength: number; done: boolean };

const GROUND = 520;

function someone(g: G, x: number, y: number, size: number, raised: boolean, stride: number) {
    g.save();
    g.translate(x, y - FEET * size);
    g.scale(size, size);
    person(g, 'short', 2.2, true, raised, stride);
    g.restore();
}

function night(g: G, W: number, t: number) {
    for (let i = 0; i < 46; i++) if (Math.sin(t * 1.3 + i * 2.1) > -0.6) box(g, blue(70 + hash(i, 5) * 130), hash(i, 1) * W, hash(i, 2) * 360, 6, 6);
    box(g, blue(120), 0, GROUND, W, 9);
    box(g, blue(40), 0, GROUND + 9, W, 600 - GROUND);
}

function letter(g: G, x: number, y: number) {
    box(g, blue(235), x - 58, y - 38, 116, 76);
    stroke(g, '#000', 9, [x - 54, y - 32, x, y + 8, x + 54, y - 32]);
    disc(g, gold(255), x, y + 10, 13);
}

function door(g: G, x: number, open: boolean, font: string, t: number) {
    if (open) {
        // Light on the floor
        shape(g, [x - 92, GROUND + 9, x + 92, GROUND + 9, x + 180, 600, x - 210, 600]);
        g.fillStyle = gold(85); g.fill();
    }
    box(g, blue(215), x - 112, 148, 224, GROUND - 148);
    box(g, '#000', x - 94, 166, 188, GROUND - 166);
    if (open) {
        box(g, gold(110 + Math.sin(t * 2) * 12), x - 86, 174, 172, GROUND - 174);
        shape(g, [x + 94, 166, x + 200, 196, x + 200, 566, x + 94, GROUND]);
        g.fillStyle = blue(130); g.fill();
        disc(g, gold(255), x + 178, 372, 9);
    } else {
        box(g, blue(95), x - 86, 174, 172, GROUND - 174);
        for (const top of [196, 352]) box(g, blue(150), x - 62, top, 124, 128);
        disc(g, gold(255), x + 70, 338, 13);
    }
    g.font = `800 50px ${font}`;
    g.fillStyle = blue(255);
    g.fillText('ICPC HUE', x, 112);
}

function draw(g: G, scene: AuthScene, W: number, t: number, font: string, walk: (to: number, from: number, speed: number) => { at: number; moving: boolean }) {
    night(g, W, t);
    if (scene.name === 'door' || scene.name === 'locked') {
        const open = scene.name === 'door', x = W * 0.56;
        door(g, x, open, font, t);
        const { at, moving } = walk(scene.name === 'door' && scene.busy ? x : x - 215, x - 335, 210);
        someone(g, at, GROUND + 22, 0.56, !moving && (open || scene.sent) && t % 4 > 1.6, moving ? Math.sin(t * 9) * 0.3 : 0);
        if (scene.name !== 'locked') return;
        if (scene.sent) letter(g, at + 10, 180 + Math.sin(t * 2) * 8);
        else if (t % 1.6 < 1.2) { g.font = `800 96px ${font}`; g.fillStyle = gold(255); g.fillText('?', at, 180); }
    } else if (scene.name === 'steps') {
        const wide = Math.min(210, W * 0.26), left = W / 2 - wide * 1.5, rise = 84;
        const { at, moving } = walk(scene.step - 1, scene.step - 1, 1.1), on = Math.round(at);
        for (let i = 0; i < 3; i++) {
            const top = GROUND - (i + 1) * rise;
            box(g, (i === on ? gold : blue)(i === on ? 200 : i < on ? 190 : 90), left + i * wide, top, wide - 6, GROUND - top);
            g.font = `800 64px ${font}`;
            g.fillStyle = '#000';
            g.fillText(String(i + 1), left + (i + 0.5) * wide - 3, top + 46);
        }
        const pole = left + wide * 3 - 22, peak = GROUND - rise * 3, wave = Math.sin(t * 3) * 7;
        stroke(g, blue(230), 8, [pole, peak, pole, peak - 210]);
        shape(g, [pole + 4, peak - 210, pole + 88, peak - 180 + wave, pole + 4, peak - 150]);
        g.fillStyle = on === 2 ? gold(255) : blue(130); g.fill();
        const x = left + (at + 0.42) * wide, y = GROUND + 6 - (at + 1) * rise - Math.sin((at % 1) * Math.PI) * 34;
        someone(g, x, y, 0.4, !moving && t % 4 > 2, moving ? Math.sin(t * 11) * 0.28 : 0);
        if (scene.step === 2 && !moving) letter(g, x - 128, y - 150 + Math.sin(t * 2) * 8);
    } else {
        const x = W * 0.6, top = 262, tall = GROUND - top, { at: full } = walk(scene.done ? 1 : scene.strength, 0, 1.2), lift = scene.done ? 0 : 38;
        g.lineCap = 'butt'; g.lineWidth = 34; g.strokeStyle = blue(200);
        g.beginPath(); g.moveTo(x - 82, top + (scene.done ? 6 : -28)); g.lineTo(x - 82, top - 66 - lift); g.arc(x, top - 66 - lift, 82, Math.PI, 0); g.lineTo(x + 82, top + 6); g.stroke();
        box(g, blue(120), x - 140, top, 280, tall);
        box(g, gold(205), x - 140, GROUND - tall * full, 280, tall * full);
        disc(g, '#000', x, top + 104, 32);
        box(g, '#000', x - 13, top + 110, 26, 84);
        someone(g, x - 232, GROUND + 22, 0.56, scene.done || t % 4 > 2.4, 0);
    }
}

export function AuthArt({ scene }: { scene: AuthScene }) {
    const ref = useRef<HTMLCanvasElement>(null);
    const now = useRef(scene);
    useEffect(() => { now.current = scene; });
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const width = () => (el.clientWidth / el.clientHeight) * 600;
        let place: number | undefined, before = 0;
        return runSketch(el, () => ({ width: width(), height: 600, floor: 99999 }), (g, _t, font) => {
            const t = performance.now() / 1000, passed = before && t - before;
            before = t;
            draw(g, now.current, width(), t, font, (to, from, speed) => {
                const left = to - (place ??= from), step = Math.min(Math.abs(left), speed * passed);
                place += Math.sign(left) * step;
                return { at: place, moving: Math.abs(left) > step };
            });
        }, 9999, 24);
    }, []);
    return <span aria-hidden className="ui-art !absolute inset-0"><canvas ref={ref} /></span>;
}
