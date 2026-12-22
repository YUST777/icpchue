import { person } from './person';
import { hash } from './ascii';
import type { Draw } from './sketch';

/** Every picture is drawn on this sheet. `time` starts at 0 when its slide opens. */
export const FEATURE_SHEET = { width: 560, height: 460 };

const blue = (v: number) => `rgb(0 0 ${Math.round(255 * v)})`;
const gold = (v: number) => `rgb(255 0 ${Math.round(255 * v)})`;
const ease = (t: number) => 1 - (1 - Math.max(0, Math.min(1, t))) ** 3;
type G = CanvasRenderingContext2D;

const box = (g: G, x: number, y: number, w: number, h: number, color: string) => {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
};
const frame = (g: G, x: number, y: number, w: number, h: number, color: string, line = 9) => {
    box(g, x, y, w, h, color);
    box(g, x + line, y + line, w - line * 2, h - line * 2, '#000');
};
const text = (g: G, words: string, x: number, y: number, size: number, color: string, family: string) => {
    g.font = `800 ${size}px ${family}`;
    g.fillStyle = color;
    g.fillText(words, x, y);
};
const path = (g: G, points: number[], width: number, color: string) => {
    g.lineWidth = width;
    g.strokeStyle = color;
    g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
    g.stroke();
};

/** Code types itself, tests run, the verdict lands. Then again. */
const judge: Draw = (g, time) => {
    const t = time % 7;
    frame(g, 60, 50, 440, 270, blue(0.6));
    box(g, 60, 50, 440, 30, blue(0.6));
    for (let i = 0; i < 7; i++) {
        const indent = [0, 0, 34, 34, 68, 34, 0][i];
        const typed = Math.max(0, Math.min(1, t * 3.2 - i * 0.8));
        box(g, 92 + indent, 102 + i * 29, (90 + hash(i, 4) * 150) * typed, 13, blue(0.42 + hash(i, 9) * 0.3));
    }
    for (let i = 0; i < 12; i++) box(g, 60 + i * 37, 348, 30, 44, t > 2.6 + i * 0.11 ? gold(0.85) : blue(0.22));
    const land = ease((t - 4) / 0.35);
    if (land > 0) {
        g.save();
        g.translate(398, 218);
        g.scale(2 - land, 2 - land);
        g.fillStyle = '#000';
        g.beginPath();
        g.arc(0, 0, 88, 0, 7);
        g.fill();
        path(g, [-46, 2, -12, 38, 52, -38], 26, gold(land));
        g.restore();
    }
};

/** Three levels as a staircase, and a marker that climbs it. */
const curriculum: Draw = (g, time, family) => {
    const step = (time * 0.55) % 3.6;
    for (let i = 0; i < 3; i++) {
        const tall = (110 + i * 105) * ease(time * 1.6 - i * 0.25);
        const x = 58 + i * 152;
        const here = Math.min(2, Math.floor(step)) === i;
        box(g, x, 410 - tall, 140, tall, here ? blue(0.62) : blue(0.3));
        box(g, x, 410 - tall, 140, 13, blue(0.95));
        text(g, String(i), x + 70, 410 - tall + 62, 74, '#000', family);
    }
    const i = Math.min(2, Math.floor(step));
    const move = i < 2 ? ease((step - i - 0.65) / 0.35) : 0;
    const x = 128 + (i + move) * 152;
    const y = 410 - (110 + (i + move) * 105) - 40 - Math.sin(move * Math.PI) * 46;
    box(g, x - 24, y - 24, 48, 48, gold(1));
};

/** One mentor in front, and the trainees each line leads to. */
const mentor: Draw = (g, time) => {
    for (let i = 0; i < 5; i++) {
        const x = 72 + i * 104;
        path(g, [280, 224, x, 330], 5, blue(0.34));
        const p = (time * 0.5 + i * 0.21) % 1;
        box(g, 280 + (x - 280) * p - 7, 224 + 106 * p - 7, 14, 14, gold(1));
    }
    g.save();
    g.translate(280, 52);
    g.scale(0.4, 0.4);
    person(g, 'plain', 1, true, false);
    g.restore();
    for (let i = 0; i < 5; i++) {
        g.save();
        g.translate(72 + i * 104, 326 + Math.sin(time * 1.5 + i * 1.3) * 3);
        g.scale(0.25, 0.25);
        person(g, 'plain', 1, false, false);
        g.restore();
    }
};

/** A player: the bar runs along its chapters. */
const sessions: Draw = (g, time) => {
    frame(g, 50, 50, 460, 290, blue(0.65), 10);
    const beat = 1 + Math.sin(time * 2.4) * 0.05;
    g.fillStyle = blue(1);
    g.beginPath();
    g.moveTo(280 - 48 * beat, 195 - 66 * beat);
    g.lineTo(280 + 70 * beat, 195);
    g.lineTo(280 - 48 * beat, 195 + 66 * beat);
    g.fill();
    const chapters = [0, 90, 210, 290, 400, 460];
    const at = ((time * 60) % 520) - 20;
    for (let i = 0; i < 5; i++) {
        const w = chapters[i + 1] - chapters[i] - 9;
        box(g, 50 + chapters[i], 372, w, 26, blue(0.28));
        box(g, 50 + chapters[i], 372, Math.max(0, Math.min(w, at - chapters[i])), 26, gold(0.9));
    }
};

/** Bars overtake each other until one takes first place. */
const leaderboard: Draw = (g, time, family) => {
    [[2, 210, 50], [1, 300, 206], [3, 150, 362]].forEach(([rank, full, x], i) => {
        const tall = full * ease(time * 1.1 - [0.3, 0.6, 0][i]);
        const first = rank === 1;
        const wave = Math.sin(time * 1.6 + i) * 4;
        box(g, x, 410 - tall - wave, 146, tall + wave, first ? gold(0.8) : blue(0.45));
        box(g, x, 410 - tall - wave, 146, 13, first ? gold(1) : blue(1));
        if (tall > 90) text(g, String(rank), x + 73, 410 - tall - wave + 66, 84, '#000', family);
    });
    const up = ease(time * 1.1 - 1.4);
    if (up > 0) {
        const y = 70 - up * 12;
        g.fillStyle = gold(up);
        g.beginPath();
        [[229, y + 30], [221, y - 24], [252, y + 2], [279, y - 38], [306, y + 2], [337, y - 24], [329, y + 30]].forEach(([x, py]) => g.lineTo(x, py));
        g.fill();
    }
};

/** A medal that turns, over a week of the streak filling up. */
const badges: Draw = (g, time) => {
    const turn = Math.cos(time * 1.3);
    path(g, [226, 30, 280, 150, 334, 30], 34, blue(0.45));
    g.save();
    g.translate(280, 204);
    g.scale(Math.max(0.12, Math.abs(turn)), 1);
    g.fillStyle = blue(0.95);
    g.beginPath();
    g.arc(0, 0, 112, 0, 7);
    g.fill();
    g.fillStyle = '#000';
    g.beginPath();
    g.arc(0, 0, 94, 0, 7);
    g.fill();
    g.fillStyle = gold(1);
    g.beginPath();
    for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 32 : 76;
        g.lineTo(Math.sin((i * Math.PI) / 5) * r, -Math.cos((i * Math.PI) / 5) * r);
    }
    g.fill();
    g.restore();
    const day = (time * 1.6) % 10;
    for (let i = 0; i < 7; i++) box(g, 76 + i * 60, 366, 48, 44, i < day ? gold(0.8) : blue(0.24));
};

const SCREENS = [
    { x: 92, y: 88 }, { x: 468, y: 80 }, { x: 70, y: 250 }, { x: 490, y: 262 }, { x: 136, y: 396 }, { x: 410, y: 398, you: true },
];
/** Our screen in the middle feeds every community's. The yellow one is the reader's. */
const yours: Draw = (g, time, family) => {
    SCREENS.forEach(({ x, y, you }, i) => {
        path(g, [280, 230, x, y], 4, you ? gold(0.6) : blue(0.32));
        for (let k = 0; k < 3; k++) {
            const p = (time * 0.32 + i * 0.17 + k / 3) % 1;
            box(g, 280 + (x - 280) * p - 6, 230 + (y - 230) * p - 6, 12, 12, you ? gold(1) : blue(1));
        }
    });
    const screen = (x: number, y: number, w: number, h: number, color: string) => {
        frame(g, x - w / 2, y - h / 2, w, h, color, 7);
        box(g, x - w * 0.07, y + h / 2, w * 0.14, h * 0.16, color);
        box(g, x - w * 0.24, y + h * 0.64, w * 0.48, h * 0.08, color);
    };
    SCREENS.forEach(({ x, y, you }, i) => {
        screen(x, y, 112, 76, you ? gold(0.9) : blue(0.6));
        if (you) return text(g, 'YOU', x, y + 2, 36, gold(1), family);
        for (let r = 0; r < 4; r++) box(g, x - 40, y - 24 + r * 14, (34 + ((i * 7 + r * 13) % 5) * 11) * Math.min(1, ((time * 0.5 + i * 0.8 + r * 0.25) % 2) / 1.2), 7, blue(0.47));
    });
    screen(280, 230, 190, 122, blue(0.7));
    text(g, 'ICPC', 280, 210, 46, blue(1), family);
    text(g, 'HUE', 280, 254, 46, blue(1), family);
};

export const featureArt = { judge, curriculum, mentor, sessions, leaderboard, badges, yours } satisfies Record<string, Draw>;
