import { blue, box, disc, gold, shape, stroke, wear } from '@/components/dashboard/RoomArt';
import { hash } from '@/components/landing/home/ascii';
import { FEET, HAND, person } from '@/components/landing/home/person';
import type { Room } from '@/hooks/useRoom';
import type { Recap } from '@/lib/recap/recap';

type G = CanvasRenderingContext2D;
/** Draws one scene on a sheet W wide and 600 high. `s` is the seconds since it opened. */
export type Scene = (o: { g: G; s: number; t: number; W: number; font: string; recap: Recap; room: Room }) => void;

const ease = (x: number) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;
const GROUND = 520;

/** The member, standing with their feet on (x, y). */
function me(g: G, room: Room, x: number, y: number, size: number, t: number, raised = false, stride = 0) {
    g.save();
    g.translate(x, y - FEET * size);
    g.scale(size, size);
    person(g, room.look, 2.2, room.colour === 'gold' ? true : room.colour === 'blue' ? false : room.colour, raised, stride);
    wear(g, room.hat, room.colour === 'gold' || room.colour === 'bronze' ? blue : gold, t);
    g.restore();
}

function stars(g: G, W: number, t: number, low = 380) {
    for (let i = 0; i < 46; i++) if (Math.sin(t * 1.3 + i * 2.1) > -0.6) box(g, blue(70 + hash(i, 5) * 130), hash(i, 1) * W, hash(i, 2) * low, 6, 6);
}

function floor(g: G, W: number) {
    box(g, blue(120), 0, GROUND, W, 9);
    box(g, blue(40), 0, GROUND + 9, W, 600 - GROUND);
}

/** The year in big digits, and the member walking on top of it. */
const opening: Scene = ({ g, s, t, W, font, recap, room }) => {
    stars(g, W, t, 200);
    const size = Math.min(300, W * 0.4), rise = (1 - ease(s / 1.1)) * 190;
    g.save();
    g.beginPath(); g.rect(0, 0, W, GROUND); g.clip();
    g.font = `800 ${size}px ${font}`;
    g.fillStyle = blue(215);
    g.fillText(String(recap.year), W / 2, GROUND - size * 0.36 + rise);
    g.restore();
    floor(g, W);
    // It walks along the top of the digits, and stops on the third
    const walk = ease((s - 0.7) / 2.2), end = W / 2 + size * 0.3;
    me(g, room, -60 + (end + 60) * walk, GROUND - size * 0.71 + rise, 0.4, t, walk > 0.99 && t % 4 > 2, walk < 0.97 ? Math.sin(s * 9) * 0.3 : 0);
};

/** One tower for each month, and the member on the tallest. */
const months: Scene = ({ g, s, t, W, font, recap, room }) => {
    stars(g, W, t, 200);
    const top = Math.max(...recap.months), best = recap.months.indexOf(top), wide = (W * 0.9) / 12, left = W * 0.05;
    recap.months.forEach((n, i) => {
        const tall = (n ? 26 + (n / top) * 244 : 7) * ease((s - i * 0.06) / 0.9), x = left + i * wide, mine = i === best;
        box(g, (mine ? gold : blue)(mine ? 215 : 165), x + wide * 0.1, GROUND - tall, wide * 0.8, tall);
        for (let y = GROUND - tall + 16; y < GROUND - 16; y += 24) for (const side of [0.24, 0.56]) if (hash(i * 9 + side * 10, Math.round((GROUND - y) / 24)) > 0.35) box(g, '#000', x + wide * side, y, wide * 0.2, 11);
        g.font = `700 ${Math.min(34, wide * 0.62)}px ${font}`;
        g.fillStyle = (mine ? gold : blue)(mine ? 255 : 190);
        g.fillText('JFMAMJJASOND'[i], x + wide / 2, GROUND + 42);
        if (mine) me(g, room, x + wide / 2, GROUND - tall + 4, 0.36, t, s > 1.2 && t % 3 > 1.4);
    });
    box(g, blue(120), 0, GROUND, W, 9);
};

/** The year as a calendar, a row for each month. The days with work on them light up in the order they came. */
const days: Scene = ({ g, s, t, W, font, recap }) => {
    const left = W * 0.09, wide = (W * 0.87) / 31, tall = 42, up = 58, worked = new Set(recap.days), shown = ease(s / 2) * 366, last = recap.days.at(-1);
    let day = 0;
    for (let month = 0; month < 12; month++) {
        g.font = `700 26px ${font}`;
        g.fillStyle = blue(200);
        g.fillText('JFMAMJJASOND'[month], W * 0.05, up + (month + 0.5) * tall);
        for (let d = 0; d < new Date(Date.UTC(recap.year, month + 1, 0)).getUTCDate(); d++, day++) {
            const on = worked.has(day) && day <= shown, beat = on && day === last ? Math.sin(t * 4) * 0.5 + 0.5 : 1;
            box(g, on ? gold(120 + 135 * beat) : blue(66), left + d * wide, up + month * tall + 4, wide * 0.76, tall - 10);
        }
    }
};

/** The day as a sky with a bar for each hour, under the sun or moon of the busiest one. */
const hours: Scene = ({ g, s, t, W, font, recap }) => {
    const top = Math.max(1, ...recap.hours), best = recap.hours.indexOf(top), day = best >= 6 && best < 18, wide = (W * 0.92) / 24, left = W * 0.04;
    const x = Math.min(W - 90, Math.max(90, left + (best + 0.5) * wide)), y = 108 + (1 - ease(s / 1.2)) * 260;
    if (!day) stars(g, W, t, 230);
    disc(g, gold(245), x, y, 58);
    if (day) for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6 + t * 0.12; stroke(g, gold(200), 8, [x + Math.cos(a) * 76, y + Math.sin(a) * 76, x + Math.cos(a) * 96, y + Math.sin(a) * 96]); }
    else disc(g, '#000', x + 27, y - 13, 48);
    recap.hours.forEach((n, i) => {
        const tall = (n ? 14 + (n / top) * 246 : 5) * ease((s - 0.2 - i * 0.03) / 0.8), mine = i === best;
        box(g, (mine ? gold : blue)(mine ? 235 : 95 + (n / top) * 130), left + i * wide + wide * 0.12, GROUND - tall, wide * 0.76, tall);
    });
    box(g, blue(120), 0, GROUND, W, 9);
    g.font = `700 32px ${font}`;
    g.fillStyle = blue(190);
    for (const hour of [0, 6, 12, 18, 23]) g.fillText(String(hour), left + (hour + 0.5) * wide, GROUND + 44);
};

/** A staircase with a step for each try, and a flag at the top. */
const climb: Scene = ({ g, s, t, W, font, recap, room }) => {
    stars(g, W, t, 260);
    const steps = Math.min(12, recap.toughest?.tries ?? 1), wide = (W * 0.86) / steps, left = W * 0.04, rise = Math.min(42, 230 / steps);
    const at = Math.min(steps - 1, Math.max(0, (s - 0.5) * (steps / 3))), step = Math.floor(at), hop = at - step;
    for (let i = 0; i < steps; i++) {
        const last = i === steps - 1, tall = (i + 1) * rise + 18, x = left + i * wide;
        box(g, last ? gold(205) : blue(i <= step ? 185 : 85), x, GROUND + 20 - tall, wide - 5, tall);
        g.font = `800 ${Math.min(30, wide * 0.5)}px ${font}`;
        g.fillStyle = '#000';
        g.fillText(String((recap.toughest?.tries ?? steps) - steps + i + 1), x + wide / 2 - 2, GROUND + 20 - tall + Math.min(24, rise * 0.6 + 6));
    }
    const pole = left + steps * wide - 16, peak = GROUND + 20 - steps * rise - 18, done = at >= steps - 1;
    stroke(g, blue(230), 7, [pole, peak, pole, peak - 226]);
    const wave = Math.sin(t * 3) * 7;
    shape(g, [pole - 3, peak - 226, pole - 78, peak - 201 + wave, pole - 3, peak - 176]);
    g.fillStyle = done ? gold(255) : blue(110);
    g.fill();
    const size = 0.29, ground = GROUND + 24 - (step + 1) * rise - 18 - hop * rise - Math.sin(hop * Math.PI) * 20;
    me(g, room, left + (at + 0.42) * wide - (done ? wide * 0.12 : 0), ground, size, t, done && t % 3 > 1, done ? 0 : Math.sin(s * 12) * 0.25);
};

/** Everyone who solved this year as a crowd. The people with fewer solves stand behind the member. */
const crowd: Scene = ({ g, s, t, W, recap, room }) => {
    const share = recap.behind / Math.max(1, recap.people - 1), rows = 5;
    for (let r = 0; r < rows; r++) {
        const size = 0.17 + r * 0.045, gap = 170 * size + 8, y = 250 + r * 62, count = Math.ceil(W / gap) + 1;
        for (let i = 0; i < count; i++) {
            const x = (i + (r % 2) * 0.5) * gap, come = ease((s - hash(i, r) * 0.8) / 0.7);
            g.save();
            g.translate(x, y - FEET * size + (1 - come) * 60 + Math.sin(t * 1.6 + hash(r, i) * 6) * 2);
            g.scale(size, size);
            person(g, (['plain', 'short', 'long', 'hijab'] as const)[Math.floor(hash(i, r + 9) * 4)], (0.45 + r * 0.12) * come, false, false);
            g.restore();
        }
    }
    // Left of the member is everyone they passed
    const x = Math.min(W - 80, Math.max(80, W * (0.12 + share * 0.76))), up = ease((s - 0.7) / 0.8);
    disc(g, '#000', x, 402, 88, 190);
    disc(g, gold(110), x, 566, 92, 17);
    me(g, room, x, 572 + (1 - up) * 340, 0.68, t, up === 1 && t % 4 > 2);
};

/** A big clock whose hands race, and the member beside it. */
const time: Scene = ({ g, s, t, W, room }) => {
    stars(g, W, t, 200);
    floor(g, W);
    const r = Math.min(190, W * 0.33), x = W * 0.58, y = GROUND - r - 26, turn = ease(s / 3) * Math.PI * 14 + t * 0.4;
    for (const side of [-1, 1]) stroke(g, blue(170), 16, [x + side * r * 0.55, y + r * 0.8, x + side * r * 0.75, GROUND]);
    disc(g, blue(225), x, y, r); disc(g, '#000', x, y, r - 16);
    for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; stroke(g, blue(i % 3 ? 130 : 230), i % 3 ? 6 : 11, [x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72, x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r * 0.82]); }
    // The part of the face the long hand has passed
    g.fillStyle = gold(70); g.beginPath(); g.moveTo(x, y); g.arc(x, y, r * 0.64, -Math.PI / 2, -Math.PI / 2 + (turn % (Math.PI * 2))); g.fill();
    for (const [long, wide, a] of [[0.62, 11, turn], [0.4, 17, turn / 12]]) stroke(g, gold(255), wide, [x, y, x + Math.sin(a) * r * long, y - Math.cos(a) * r * long]);
    disc(g, gold(255), x, y, 13);
    me(g, room, Math.max(50, x - r - Math.min(76, W * 0.1)), GROUND + 24, 0.5, t, t % 4 > 2);
};

/** Every submission as a brick in one of three piles: accepted, wrong, and refused by the compiler. */
const verdicts: Scene = ({ g, s, t, W, font, recap, room }) => {
    stars(g, W, t, 200);
    const piles = [{ n: recap.accepted, ink: gold }, { n: recap.wrong, ink: blue }, { n: recap.compile, ink: blue }], most = Math.max(1, ...piles.map((p) => p.n));
    const across = most > 160 ? 12 : most > 70 ? 8 : 5, wide = (W * 0.82) / 3, rows = Math.ceil(most / across), tall = Math.min(24, 290 / rows), brick = (wide * 0.82) / across;
    piles.forEach(({ n, ink }, i) => {
        const left = W * 0.09 + i * wide + wide * 0.09, shown = Math.min(n, Math.floor(ease((s - i * 0.25) / 1.6) * n)), mid = left + (brick * across) / 2;
        for (let k = 0; k < shown; k++) box(g, ink(i === 1 ? 225 : i ? 110 : 215), left + (k % across) * brick + 1, GROUND - (Math.floor(k / across) + 1) * tall, brick * 0.84, tall * 0.78);
        const top = GROUND - Math.ceil(shown / across) * tall;
        g.font = `800 ${Math.min(52, wide * 0.32)}px ${font}`;
        g.fillStyle = ink(255);
        g.fillText(String(shown), mid, GROUND + 46);
        if (!i) me(g, room, mid, top + 4, 0.34, t, s > 2 && t % 3 > 1.4);
    });
    box(g, blue(120), 0, GROUND, W, 9);
};

/** A long print of code coming out over the floor, and the member reading it. */
const code: Scene = ({ g, s, t, W, room }) => {
    const wide = Math.min(W * 0.46, 330), left = W * 0.5 - (W > 600 ? wide * 0.2 : wide * 0.1), roll = ease(s / 3.4) * 900 + t * 9, line = 21;
    stars(g, W, t, 200);
    box(g, blue(50), left, 0, wide, GROUND);
    box(g, blue(190), left - 9, 0, 9, GROUND); box(g, blue(190), left + wide, 0, 9, GROUND);
    for (let i = Math.floor(roll / line); i < (roll + GROUND) / line; i++) {
        const y = i * line - roll, inset = [0, 1, 2, 2, 1, 0, 1][i % 7] * 24, long = (wide - 60 - inset) * (0.3 + hash(i, 4) * 0.7);
        if (i % 7 === 5 || y < 0) continue;
        box(g, i % 7 === 2 ? gold(225) : blue(205), left + 26 + inset, y, long, 9);
    }
    disc(g, blue(150), left + wide / 2, GROUND, wide / 2 + 26, 22); disc(g, blue(235), left + wide / 2, GROUND - 5, wide / 2 + 18, 13);
    floor(g, W);
    me(g, room, Math.max(54, left - Math.min(110, W * 0.15)), GROUND + 24, 0.56, t, t % 5 > 3);
};

/** The picture people keep: the member under their year. */
const ending: Scene = ({ g, s, t, W, font, recap, room }) => {
    for (let i = 0; i < 70; i++) {
        const y = ((hash(i, 3) * 640 + t * (34 + hash(i, 4) * 40)) % 640) - 20;
        box(g, i % 3 ? blue(130 + hash(i, 6) * 110) : gold(210), hash(i, 1) * W + Math.sin(t + i) * 9, y, 9, 9);
    }
    const size = Math.min(190, W * 0.34);
    g.font = `800 ${size}px ${font}`;
    g.lineWidth = 22; g.strokeStyle = '#000'; g.lineJoin = 'round';
    g.strokeText(String(recap.year), W / 2, 122);
    g.fillStyle = blue(225);
    g.fillText(String(recap.year), W / 2, 122);
    const jump = s % 5 < 0.6 ? Math.sin(((s % 5) / 0.6) * Math.PI) * 26 : 0;
    disc(g, '#000', W / 2, 400, 86, 190);
    disc(g, blue(215), W / 2, 556, 150, 28); disc(g, '#000', W / 2, 556, 134, 21); disc(g, blue(110), W / 2, 556, 122, 16);
    me(g, room, W / 2, 562 - jump, 0.72, t, true);
};

/** The share picture: the member on top of a mountain with a flag, and a step on the way up for each active day, 60 at most. The sheet is 1080 by 840. */
export const summit = (g: G, recap: Recap, room: Room) => {
    const x = 700, top = 440, size = 0.62;
    const fill = (style: string | CanvasGradient, points: number[]) => { shape(g, points); g.fillStyle = style; g.fill(); };
    const slope = (from: string, to: string, y0: number, y1: number) => { const shade = g.createLinearGradient(0, y0, 0, y1); shade.addColorStop(0, from); shade.addColorStop(1, to); return shade; };
    for (let i = 0; i < 80; i++) {
        const sx = hash(i, 1) * 1080, sy = hash(i, 2) * 520;
        // No stars behind the big number
        if (sx > 580 || sy > 330) box(g, i % 5 ? blue(80 + hash(i, 5) * 130) : gold(190), sx, sy, 9, 11);
    }
    fill(slope(blue(70), blue(30), top, 840), [-20, 840, -20, 640, 90, 570, 190, 620, 330, 520, 520, 680, 700, 840]);
    fill(slope(blue(80), blue(36), top, 840), [620, 840, 860, 600, 960, 540, 1100, 640, 1100, 840]);
    fill(slope(blue(235), blue(85), top, 840), [130, 840, 300, 730, 380, 680, 470, 600, 540, 570, 610, 480, x - 44, top, x + 48, top, 770, 520, 850, 600, 900, 680, 1010, 770, 1060, 840]);
    fill('rgb(0 0 0 / 0.42)', [x + 48, top, 770, 520, 850, 600, 900, 680, 1010, 770, 1060, 840, 760, 840, 800, 740, 720, 640, 745, 550, x + 5, top]);

    const way = [[210, 825], [330, 760], [300, 730], [430, 680], [540, 650], [500, 600], [600, 570], [650, 520], [630, 485], [690, 452]];
    const parts = way.slice(1).map((to, i) => Math.hypot(to[0] - way[i][0], to[1] - way[i][1])), far = parts.reduce((a, b) => a + b);
    const steps = Math.min(60, recap.days.length);
    for (let i = 0; i < steps; i++) {
        let left = (far * (i + 1)) / steps, part = 0;
        while (part < parts.length - 1 && left > parts[part]) left -= parts[part++];
        const [ax, ay] = way[part], [bx, by] = way[part + 1], at = left / parts[part];
        box(g, gold(250), ax + (bx - ax) * at - 7, ay + (by - ay) * at - 6, 15, 12);
    }
    box(g, slope('rgb(0 0 0 / 0)', '#000', 710, 835), 0, 710, 1080, 130);

    const hx = x + HAND.x * size, hy = top - (FEET - HAND.y) * size;
    box(g, blue(220), hx - 5, hy - 190, 10, 250);
    fill(gold(255), [hx + 5, hy - 190, hx + 165, hy - 150, hx + 5, hy - 100]);
    me(g, room, x, top + 6, size, 0, true);
};

/** 2026 becomes 2027: the member jumps on the last digit until it goes through the ground, and a gold 7 lands in its place. */
export const update = ({ g, s, t, W, font, room }: Omit<Parameters<Scene>[0], 'recap'>) => {
    const size = Math.min(300, W * 0.4), y = GROUND - size * 0.36, top = GROUND - size * 0.71, step = size * 0.6, last = W / 2 + step * 1.5;
    const HIT = 1.5, LAND = 2.35, shake = s > LAND && s < LAND + 0.35 ? Math.sin(s * 90) * 7 * (1 - (s - LAND) / 0.35) : 0;
    stars(g, W, t, 200);
    g.save();
    g.translate(0, shake);
    g.save();
    g.beginPath(); g.rect(0, -700, W, 700 + GROUND); g.clip();
    g.font = `800 ${size}px ${font}`;
    const digit = (text: string, i: number, down: number, ink: string) => { g.fillStyle = ink; g.fillText(text, W / 2 + (i - 1.5) * step, y + down); };
    '202'.split('').forEach((d, i) => digit(d, i, (1 - ease((s - i * 0.08) / 0.6)) * 260, blue(215)));
    if (s < LAND) digit('6', 3, s < HIT ? (1 - ease((s - 0.24) / 0.6)) * 260 : ((s - HIT) / 0.5) ** 2 * 300, blue(215));
    const fall = Math.min(1, Math.max(0, (s - LAND + 0.45) / 0.45));
    if (fall > 0) digit('7', 3, -(1 - fall ** 2) * 640, gold(225 + 30 * Math.sin(t * 3)));
    g.restore();
    floor(g, W);
    // Up in the air over the 6, down on it, up again while the digits change, then standing on the 7
    const x = last - size * 0.02, high = s < HIT ? 420 * (1 - Math.min(1, Math.max(0, (s - 0.9) / (HIT - 0.9))) ** 2) : s < LAND + 0.5 ? Math.sin(((s - HIT) / (LAND + 0.5 - HIT)) * Math.PI) * 190 : 0;
    if (s > 0.9) me(g, room, x, top - high, 0.4, t, high > 20 || t % 3 > 1.2);
    // Everything that breaks off when the 7 lands, and after that a slow fall of confetti
    const after = s - LAND;
    if (after > 0) for (let i = 0; i < 60; i++) {
        const a = -Math.PI * hash(i, 1), far = 260 + hash(i, 2) * 520, px = last + Math.cos(a) * far * after, py = GROUND - 30 + Math.sin(a) * far * after + 620 * after * after;
        if (after < 1.6 && py < GROUND) box(g, i % 3 ? gold(230) : blue(220), px, py, 11, 11);
        const slow = after - 0.7 - hash(i, 7) * 2;
        if (slow > 0) box(g, i % 3 ? blue(150 + hash(i, 6) * 90) : gold(215), hash(i, 3) * W + Math.sin(t + i) * 9, ((slow * (40 + hash(i, 4) * 40)) % 540) - 20, 9, 9);
    }
    g.restore();
};

export const SCENES = { opening, months, days, time, hours, verdicts, code, climb, crowd, ending };
export type SceneName = keyof typeof SCENES;
