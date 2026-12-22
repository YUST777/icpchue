import { CODE } from '@/components/landing/home/eye';
import type { Room } from '@/hooks/useRoom';
import type { Recap } from '@/lib/recap/recap';
import { summit } from './scenes';

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const totalMinutes = (r: Recap) => r.minutes.problems + r.minutes.recordings + r.minutes.live;
export const hourName = (hour: number) => `${hour % 12 || 12} ${hour < 12 ? 'AM' : 'PM'}`;
export const thousands = (n: number) => n.toLocaleString('en-US');
/** 45 minutes, or 22 hours. */
export const spent = (minutes: number) => { const n = minutes < 90 ? minutes : Math.round(minutes / 60), one = minutes < 90 ? 'minute' : 'hour'; return `${thousands(n)} ${one}${n === 1 ? '' : 's'}`; };

const W = 1080, H = 1350, SIDE = 64, ART = 840, ART_TOP = 120, CELL_W = 6, CELL_H = 10;
/** The dark and light ends of each ink: blue, gold, silver, bronze. */
const INKS = [[[85, 150, 251], [143, 186, 255]], [[232, 193, 90], [255, 231, 160]], [[196, 201, 209], [240, 243, 248]], [[205, 127, 74], [255, 196, 150]]];

/** Draws the scene small, then writes it on the card in code characters, bigger than on the site so they can be read in a post. */
function writeScene(g: CanvasRenderingContext2D, recap: Recap, room: Room, mono: string) {
    const cols = W / CELL_W, rows = ART / CELL_H, small = document.createElement('canvas');
    small.width = cols; small.height = rows;
    const field = small.getContext('2d', { willReadFrequently: true })!;
    field.fillStyle = '#000'; field.fillRect(0, 0, cols, rows);
    field.scale(1 / CELL_W, 1 / CELL_H);
    summit(field, recap, room);
    const px = field.getImageData(0, 0, cols, rows).data;
    // The colour over the page's black
    const ink = (color: number[], light: number) => `rgb(${color.map((c) => Math.round(8 + (c - 8) * light)).join(' ')})`;
    g.save();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 9.5px ${mono}`;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const i = (r * cols + c) * 4, v = px[i + 2] / 255;
        if (v < 0.06) continue;
        const red = px[i] > 110, green = px[i + 1] > 110, [back, front] = INKS[red ? (green ? 3 : 1) : green ? 2 : 0], x = c * CELL_W, y = ART_TOP + r * CELL_H;
        g.fillStyle = ink(back, v * 0.5); g.fillRect(x, y, CELL_W, CELL_H);
        g.fillStyle = ink(front, 0.25 + v * 0.75); g.fillText(CODE[(c + r * 29) % CODE.length], x + CELL_W / 2, y + CELL_H / 2);
    }
    g.restore();
}

/** The whole year on one 1080 by 1350 picture, the size a LinkedIn, Instagram or Facebook post shows in full. */
export async function makeCard(r: Recap, room: Room): Promise<Blob | null> {
    const card = document.createElement('canvas');
    card.width = W; card.height = H;
    const g = card.getContext('2d')!, css = getComputedStyle(document.documentElement), font = getComputedStyle(document.body).fontFamily;
    const ink = (name: string) => css.getPropertyValue(`--color-${name}`).trim();
    const write = (text: string, x: number, y: number, size: number, color: string, weight = 500, room = 9999) => {
        g.fillStyle = ink(color);
        do g.font = `${weight} ${size}px ${font}`; while (g.measureText(text).width > room && --size > 18);
        g.fillText(text, x, y);
    };
    g.fillStyle = ink('page'); g.fillRect(0, 0, W, H);
    writeScene(g, r, room, css.getPropertyValue('--font-mono') || 'monospace');

    const logo = new window.Image();
    logo.src = '/icons/icpchue.svg';
    await logo.decode().then(() => g.drawImage(logo, SIDE, 36, 56, 56)).catch(() => { /* the picture is fine without it */ });
    write('ICPC HUE', SIDE + 72, 74, 30, 'text');
    g.textAlign = 'right';
    write('icpchue.com', W - SIDE, 74, 28, 'text-secondary', 400);
    g.textAlign = 'left';

    write(thousands(r.solved), SIDE - 8, 350, 230, 'accent', 500, 500);
    write(r.solved === 1 ? 'problem solved' : 'problems solved', SIDE, 412, 44, 'text');
    write(r.name, SIDE, 1050, 40, 'text', 500, W - SIDE * 2);
    write(`on ICPC HUE${r.codeforces ? ' and Codeforces' : ''} in ${r.year}`, SIDE, 1094, 28, 'text-secondary', 400);

    const total = totalMinutes(r), wide = (W - SIDE * 2) / 4;
    const facts: [string, string][] = [
        total ? [spent(total), 'on ICPC HUE'] : [thousands(r.accepted), 'accepted'],
        [thousands(r.submissions), r.submissions === 1 ? 'submission' : 'submissions'],
        [thousands(r.lines), r.lines === 1 ? 'line of code' : 'lines of code'],
        [String(r.days.length), r.days.length === 1 ? 'active day' : 'active days'],
    ];
    facts.forEach(([value, label], i) => {
        write(value, SIDE + i * wide, 1210, 46, 'text', 500, wide - 24);
        write(label, SIDE + i * wide, 1248, 24, 'text-secondary', 400, wide - 12);
    });
    return new Promise((done) => card.toBlob(done, 'image/png'));
}
