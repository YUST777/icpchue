'use client';

import { useEffect, useRef } from 'react';
import { hash } from '@/components/landing/home/ascii';
import { FEET, person } from '@/components/landing/home/person';
import { runSketch } from '@/components/landing/home/sketch';
import { banner, letters, shield, sword } from '@/components/arena/scenes';
import type { Prize } from '@/lib/leaderboard/fight';
import type { Part, Room } from '@/hooks/useRoom';
import { blue, box, bronze, disc, gold, shape, silver, stroke } from './ink';

type G = CanvasRenderingContext2D;
export { blue, box, bronze, disc, gold, shape, silver, stroke };

/** A hat on a head at (0, 0), in the person's own measures. A dark edge keeps it apart from the hair. */
export function wear(g: G, hat: Room['hat'], ink: (v: number) => string, t: number) {
    const solid = (style: string) => { g.lineWidth = 12; g.lineJoin = 'round'; g.strokeStyle = '#000'; g.stroke(); g.fillStyle = style; g.fill(); };
    if (hat === 'cap') {
        g.beginPath(); g.ellipse(0, -18, 45, 42, 0, Math.PI, 0); g.closePath(); solid(ink(220));
        g.beginPath(); g.ellipse(48, -17, 42, 9, 0, 0, 7); solid(ink(255));
    } else if (hat === 'cowboy') {
        g.beginPath(); g.moveTo(-42, -30); g.lineTo(-34, -96); g.quadraticCurveTo(0, -72, 34, -96); g.lineTo(42, -30); g.closePath(); solid(ink(190));
        g.beginPath(); g.moveTo(-98, -46); g.quadraticCurveTo(0, 0, 98, -46); g.quadraticCurveTo(0, -30, -98, -46); g.closePath(); solid(ink(255));
    } else if (hat === 'crown') {
        shape(g, [-42, -26, -50, -88, -24, -58, 0, -100, 24, -58, 50, -88, 42, -26]); solid(ink(255));
    } else if (hat === 'headphones') {
        g.beginPath(); g.arc(0, -4, 50, Math.PI, 0); g.lineWidth = 13; g.strokeStyle = ink(230); g.stroke();
        for (const side of [-1, 1]) { g.beginPath(); g.ellipse(side * 47, 4, 14, 25, 0, 0, 7); solid(ink(255)); }
    } else if (hat === 'graduate') {
        g.beginPath(); g.rect(-38, -54, 76, 30); solid(ink(150));
        shape(g, [0, -92, 92, -62, 0, -34, -92, -62]); solid(ink(255));
        stroke(g, ink(255), 7, [72, -60, 76 + Math.sin(t * 2) * 5, -16]);
    }
}

/** What hangs on the wall, around (0, 0) in a space of about 200 by 180. */
const WALL: Record<Room['wall'], (g: G, t: number, family: string) => void> = {
    window(g, t) {
        box(g, blue(215), -100, -90, 200, 180);
        box(g, '#000', -89, -79, 178, 158);
        for (let i = 0; i < 16; i++) if (Math.sin(t * 1.4 + i * 2.1) > -0.5) box(g, blue(200), -82 + hash(i, 1) * 160, -74 + hash(i, 2) * 90, 5, 6);
        disc(g, gold(235), 46, -38, 22);
        for (let i = 0; i < 6; i++) box(g, blue(70 + (i % 2) * 34), -89 + i * 30, 79 - 28 - hash(i, 7) * 50, 28, 28 + hash(i, 7) * 50);
        box(g, blue(215), -5, -90, 10, 180);
        box(g, blue(215), -100, -5, 200, 10);
        box(g, blue(255), -112, 88, 224, 13);
    },
    poster(g, _t, family) {
        box(g, gold(210), -82, -100, 164, 200);
        box(g, '#000', -72, -90, 144, 180);
        g.fillStyle = gold(255); g.font = `800 62px ${family}`; g.fillText('HUE', 0, -34);
        g.fillStyle = blue(255); g.font = `800 40px ${family}`; g.fillText('ICPC', 0, 34);
        box(g, blue(150), -46, 64, 92, 8);
    },
    trophies(g) {
        for (const [i, ink] of [silver, gold, bronze].entries()) {
            const x = (i - 1) * 74, tall = i === 1 ? 1.25 : 1;
            g.save(); g.translate(x, 52); g.scale(tall, tall);
            g.strokeStyle = ink(190); g.lineWidth = 8; g.beginPath(); g.ellipse(0, -66, 32, 15, 0, 0, 7); g.stroke();
            g.fillStyle = ink(250); g.beginPath(); g.moveTo(-23, -88); g.lineTo(23, -88); g.quadraticCurveTo(22, -40, 0, -36); g.quadraticCurveTo(-22, -40, -23, -88); g.fill();
            box(g, ink(210), -5, -38, 10, 24); box(g, ink(250), -20, -15, 40, 15);
            g.restore();
        }
        box(g, blue(235), -122, 52, 244, 13);
        box(g, blue(120), -92, 65, 10, 22); box(g, blue(120), 82, 65, 10, 22);
    },
};

/** A screen that types code, standing on (x, 0). */
function screen(g: G, x: number, w: number, h: number, t: number, seed: number) {
    box(g, blue(225), x - w / 2, -h, w, h);
    box(g, '#000', x - w / 2 + 8, -h + 8, w - 16, h - 16);
    const rows = Math.floor((h - 26) / 13), typed = (t * 2.2 + seed) % (rows + 3);
    for (let i = 0; i < rows; i++) {
        const long = (w - 36) * (0.35 + hash(i, seed) * 0.6), part = Math.min(1, Math.max(0, typed - i));
        if (part) box(g, i % 3 === 1 ? gold(220) : blue(220), x - w / 2 + 16 + (i % 3 ? 10 : 0), -h + 16 + i * 13, (long - 10) * part, 6);
    }
}

/** What stands on the desk. (0, 0) is the middle of the desk top. */
const DESK: Record<Room['desk'], (g: G, t: number) => void> = {
    laptop(g, t) {
        screen(g, 0, 138, 96, t, 3);
        box(g, blue(255), -84, -9, 168, 9);
    },
    screens(g, t) {
        for (const side of [-1, 1]) {
            box(g, blue(150), side * 62 - 6, -26, 12, 26); box(g, blue(190), side * 62 - 26, -7, 52, 7);
            g.save(); g.translate(0, -24); screen(g, side * 62, 116, 92, t, 3 + side); g.restore();
        }
    },
    books(g, t) {
        for (const [i, ink] of [blue(230), gold(215), blue(130), silver(200)].entries()) box(g, ink, -92 + (i % 2) * 11, -24 * (i + 1), 116, 21);
        box(g, gold(240), 52, -40, 36, 40);
        g.strokeStyle = gold(200); g.lineWidth = 7; g.beginPath(); g.arc(90, -21, 11, -1.6, 1.6); g.stroke();
        for (const i of [0, 1]) stroke(g, blue(150), 6, Array.from({ length: 5 }, (_, k) => [62 + i * 16 + Math.sin(t * 2 + k + i) * 5, -52 - k * 11]).flat());
    },
};

/** What stands on the floor in the corner, on (0, 0). */
const CORNER: Record<Room['corner'], (g: G, t: number) => void> = {
    plant(g, t) {
        for (let i = -3; i <= 3; i++) {
            const lean = i * 24 + Math.sin(t * 0.9 + i) * 4, tall = 170 - Math.abs(i) * 24;
            g.fillStyle = blue(i % 2 ? 235 : 150);
            g.beginPath(); g.moveTo(-7, -66); g.quadraticCurveTo(lean * 0.3 - 16, -66 - tall * 0.6, lean * 1.5, -66 - tall); g.quadraticCurveTo(lean * 0.9 + 18, -66 - tall * 0.5, 7, -66); g.fill();
        }
        shape(g, [-44, -72, 44, -72, 31, 0, -31, 0]); g.fillStyle = gold(150); g.fill();
        box(g, gold(235), -50, -80, 100, 17);
    },
    lamp(g, t) {
        const glow = 60 + Math.sin(t * 1.7) * 6;
        shape(g, [-44, -236, 44, -236, 104, 0, -104, 0]); g.fillStyle = gold(glow); g.fill();
        box(g, blue(230), -5, -240, 10, 236); box(g, blue(255), -36, -10, 72, 10);
        shape(g, [-30, -306, 30, -306, 54, -232, -54, -232]); g.fillStyle = gold(250); g.fill();
    },
    cat(g, t) {
        const wag = Math.sin(t * 1.8) * 22;
        g.strokeStyle = blue(200); g.lineWidth = 15; g.lineCap = 'round';
        g.beginPath(); g.moveTo(32, -14); g.quadraticCurveTo(88, -10, 74 + wag * 0.5, -74 + Math.abs(wag) * 0.4); g.stroke();
        disc(g, blue(215), 0, -46, 41, 50);
        disc(g, '#000', 0, -104, 45, 39); disc(g, blue(255), 0, -106, 38, 33);
        for (const side of [-1, 1]) {
            shape(g, [side * 35, -112, side * 33, -160, side * 7, -134]); g.fillStyle = blue(255); g.fill();
            box(g, '#000', side * 15 - 7, -114, 14, t % 4.2 < 0.18 ? 4 : 15);
            disc(g, blue(255), side * 17, -5, 15, 9);
        }
    },
};

/** The member's character, with (0, 0) in the middle of the head. */
function character(g: G, room: Room, t: number, wave = false) {
    person(g, room.look, 2.2, room.colour === 'gold' ? true : room.colour === 'blue' ? false : room.colour, wave);
    wear(g, room.hat, room.hat !== 'crown' && (room.colour === 'gold' || room.colour === 'bronze') ? blue : gold, t);
}

/** One choice in Customize, drawn: the member with it, or the thing itself. */
export function RoomPiece({ room, part }: { room: Room; part: Part }) {
    const ref = useRef<HTMLCanvasElement>(null), latest = useRef(room);
    useEffect(() => { latest.current = room; }, [room]);
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const high = 260, wide = () => (el.clientWidth / el.clientHeight) * high;
        return runSketch(el, () => ({ width: wide(), height: high, floor: 99999 }), (g, t, family) => {
            const now = latest.current, W = wide();
            const at = (y: number, size: number) => { const s = Math.min(size, W / 250); g.translate(W / 2, y); g.scale(s, s); };
            if (part === 'wall') { at(130, 1); WALL[now.wall](g, t, family); }
            else if (part === 'desk') { at(178, 1); DESK[now.desk](g, t); box(g, blue(235), -126, 0, 252, 15); }
            else if (part === 'corner') { at(242, 0.76); CORNER[now.corner](g, t); }
            else { at(130, 1.05); character(g, now, t); }
        }, 9999, 10);
    }, [part]);
    return <span aria-hidden className="ui-art !absolute inset-0 !bg-transparent"><canvas ref={ref} /></span>;
}

/** The arena trophy on its stand, standing on (0, 0). Every win makes it bigger, up to the member's shoulders: bronze, silver from 3 wins, gold from 7. */
function trophy(g: G, wins: number, t: number) {
    const ink = wins < 3 ? bronze : wins < 7 ? silver : gold, size = 0.8 + 0.8 * (1 - 0.86 ** (wins - 1));
    box(g, '#000', -62, -58, 124, 58); box(g, blue(105), -54, -50, 108, 50); box(g, blue(235), -60, -58, 120, 10);
    box(g, ink(230), -26, -36, 52, 20);
    g.save(); g.translate(0, -56); g.scale(size, size);
    g.strokeStyle = '#000'; g.lineWidth = 24; g.beginPath(); g.ellipse(0, -92, 48, 24, 0, 0, 7); g.stroke();
    g.strokeStyle = ink(170); g.lineWidth = 11; g.stroke();
    g.beginPath(); g.moveTo(-36, -130); g.lineTo(36, -130); g.quadraticCurveTo(35, -56, 0, -46); g.quadraticCurveTo(-35, -56, -36, -130); g.closePath();
    g.lineWidth = 12; g.strokeStyle = '#000'; g.stroke(); g.fillStyle = ink(225); g.fill();
    box(g, ink(200), -7, -50, 14, 36); box(g, ink(255), -32, -15, 64, 15);
    // A light that crosses the cup now and then
    const shine = ((t % 5) / 0.9) * 72 - 36;
    if (shine < 24) box(g, ink(255), shine, -127, 12, 56);
    g.restore();
}

/** What someone won in the arena. `flags` are the names of the rivals they beat, newest first. */
export interface Won { wins: number; prizes: Record<Prize, number>; flags: string[] }

/** The member's character at home. It jumps when something new is picked. */
export function RoomArt({ room, won }: { room: Room; won?: Won }) {
    const ref = useRef<HTMLCanvasElement>(null);
    // The drawing reads the newest choice from here, so picking something does not start it again
    const latest = useRef(room), prizes = useRef(won);
    useEffect(() => { latest.current = room; prizes.current = won; }, [room, won]);
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        let shown = latest.current, jumped = -9;
        // The room is always 600 high, and as wide as its place allows
        return runSketch(el, () => ({ width: (el.clientWidth / el.clientHeight) * 600, height: 600, floor: 99999 }), (g, t, family) => {
            const now = latest.current, W = (el.clientWidth / el.clientHeight) * 600, ground = 462;
            if (now !== shown) { shown = now; jumped = t; }

            // Dotted wallpaper, skirting and floor boards
            for (let y = 26, odd = 0; y < ground - 30; y += 46, odd ^= 1) for (let x = odd * 36; x < W; x += 72) box(g, blue(44), x, y, 13, 9);
            box(g, blue(46), 0, ground, W, 600 - ground);
            box(g, blue(125), 0, ground - 13, W, 13);
            for (let i = -8; i <= 8; i++) stroke(g, '#000', 4, [W / 2 + i * 86, ground, W / 2 + i * 150, 600]);

            const at = (x: number, y: number, draw: () => void, size = 1) => { g.save(); g.translate(x, y); g.scale(size, size); draw(); g.restore(); };
            at(W * 0.2, 150, () => WALL[now.wall](g, t, family));
            at(W * 0.14, 520, () => CORNER[now.corner](g, t), 0.86);

            const loot = prizes.current;
            if (loot) {
                if (loot.wins) at(W * 0.31, 522, () => trophy(g, loot.wins, t));
                at(W * 0.36, 170, () => {
                    for (const turn of loot.prizes.shield ? [0.75, -0.75] : [0.6]) if (loot.prizes.sword) { g.save(); g.rotate(turn); g.translate(0, 80); g.scale(0.8, 0.8); sword(g, silver, gold); g.restore(); }
                    if (loot.prizes.shield) shield(g, family);
                }, W < 900 ? 0.58 : 0.78);
                loot.flags.slice(0, 2).forEach((name, i) => at(W * (0.66 + i * 0.13), 66, () => banner(g, family, letters(name), blue, t + i * 2), W < 900 ? 0.55 : 0.8));
            }

            const desk = W * 0.82, top = 372;
            for (const side of [-1, 1]) box(g, blue(140), desk + side * 104 - 8, top, 16, 146);
            at(desk, top, () => DESK[now.desk](g, t));
            box(g, blue(235), desk - 126, top, 252, 15);

            // A rug and the character
            const x = W / 2, size = 0.8, air = t - jumped < 0.5 ? Math.sin(((t - jumped) / 0.5) * Math.PI) * 34 : 0;
            disc(g, blue(235), x, 536, 168, 38); disc(g, '#000', x, 536, 152, 30); disc(g, blue(120), x, 536, 140, 24);
            at(x, 538 - FEET * size - air, () => {
                character(g, now, t, air > 0 || t % 7 > 5.2);
            }, size);
        }, 9999, 16);
    }, []);
    return <span aria-hidden className="ui-art !absolute inset-0 !bg-transparent"><canvas ref={ref} /></span>;
}
