import type { Prize } from '@/lib/leaderboard/fight';
import { blue, box, disc, gold, shape, silver, stroke } from '@/components/dashboard/ink';
import { hash } from '@/components/landing/home/ascii';
import { FEET, HAND, person, type Look } from '@/components/landing/home/person';

type G = CanvasRenderingContext2D;
type Ink = (v: number) => string;
export const looks = (look?: string): Look => (look === 'short' || look === 'long' || look === 'hijab' ? look : 'plain');
/** The letters on someone's flag. */
export const letters = (name: string) => name.split(' ').slice(0, 2).map((w) => w[0] ?? '').join('').toUpperCase();
const at = (g: G, x: number, y: number, size: number, draw: () => void, turn = 0, flip = 1) => { g.save(); g.translate(x, y); g.rotate(turn); g.scale(size * flip, size); draw(); g.restore(); };
const solid = (g: G, style: string, edge = 12) => { g.lineJoin = 'round'; g.lineWidth = edge; g.strokeStyle = '#000'; g.stroke(); g.fillStyle = style; g.fill(); };

/** A sword held at (0, 0), pointing up. */
export function sword(g: G, blade: Ink, hilt: Ink) {
    shape(g, [-11, -22, -11, -190, 0, -218, 11, -190, 11, -22]); solid(g, blade(235), 10);
    box(g, blade(130), 2, -188, 7, 164);
    g.beginPath(); g.rect(-38, -26, 76, 14); solid(g, hilt(255), 8);
    box(g, hilt(170), -7, -12, 14, 38); disc(g, hilt(255), 0, 32, 11);
}
/** A shield around (0, 0), about 170 wide. */
export function shield(g: G, family: string, rim: Ink = gold, face: Ink = blue) {
    const outline = (k: number) => { g.beginPath(); g.moveTo(-84 * k, -92 * k); g.quadraticCurveTo(0, -112 * k, 84 * k, -92 * k); g.quadraticCurveTo(92 * k, 40 * k, 0, 112 * k); g.quadraticCurveTo(-92 * k, 40 * k, -84 * k, -92 * k); g.closePath(); };
    outline(1); solid(g, rim(245)); outline(0.8); g.fillStyle = face(150); g.fill();
    g.save(); outline(0.8); g.clip(); box(g, face(215), 0, -100, 90, 220); g.restore();
    g.font = `800 60px ${family}`; g.fillStyle = '#000'; g.fillText('HUE', 3, -8); g.fillStyle = rim(255); g.fillText('HUE', 0, -12);
}
export function crown(g: G, ink: Ink = gold) {
    shape(g, [-92, 60, -108, -58, -52, 0, 0, -92, 52, 0, 108, -58, 92, 60]); solid(g, ink(235));
    box(g, ink(150), -90, 34, 180, 9);
    for (const [x, y] of [[-108, -66], [0, -100], [108, -66]]) disc(g, ink(255), x, y, 13);
    for (const x of [-52, 0, 52]) disc(g, blue(255), x, 14, 10, 12);
}
/** A flag with a member's letters on it. It hangs from a rod at (0, 0). */
export function banner(g: G, family: string, letters: string, ink: Ink, t: number) {
    const sway = Math.sin(t * 1.3) * 4;
    box(g, silver(200), -76, -10, 152, 10);
    shape(g, [-62, 0, 62, 0, 62 + sway, 160, sway, 128, -62 + sway, 160]); g.fillStyle = ink(190); g.fill();
    box(g, ink(255), -62, 0, 124, 12);
    g.font = `800 58px ${family}`; g.fillStyle = '#000'; g.fillText(letters, sway / 2, 72);
}

/** The people around the ring. */
function crowd(g: G, W: number, t: number, wild: boolean, up = 0) {
    for (let r = 0; r < 3; r++) {
        const size = 0.17 + r * 0.05, gap = 150 * size + 14, y = 330 + up + r * 46;
        for (let i = 0; i < W / gap + 1; i++) at(g, (i + (r % 2) * 0.5) * gap, y - FEET * size - Math.abs(Math.sin(t * (wild ? 6 : 1.6) + hash(i, r) * 6)) * (wild ? 14 : 3), size, () => person(g, (['plain', 'short', 'long', 'hijab'] as const)[Math.floor(hash(i, r + 9) * 4)], 0.34 + r * 0.13, false, hash(i, r + 3) > (wild ? 0.3 : 0.75)));
    }
}
function ring(g: G, W: number, y = 462) {
    box(g, blue(34), 0, y, W, 600 - y);
    box(g, blue(190), 0, y - 6, W, 9);
    for (let i = -9; i <= 9; i++) stroke(g, '#000', 4, [W / 2 + i * 80, y + 4, W / 2 + i * 170, 600]);
}
const fighter = (g: G, x: number, ground: number, size: number, mine: boolean, t: number, armed: boolean, look: Look, swing = 0) => at(g, x, ground - FEET * size, size, () => {
    person(g, look, 2.2, mine, armed, -0.13);
    if (armed) at(g, HAND.x + 2, HAND.y, 0.95, () => sword(g, silver, mine ? gold : blue), 0.42 + swing);
}, 0, mine ? 1 : -1);

export interface Cast { mine: Look; /** Missing while nobody stands there. */ theirs?: Look }
const spot = (g: G, x: number, ink: Ink, light: number) => { disc(g, '#000', x, 320, 92, 180); disc(g, ink(light), x, 497, 95, 17); };

/** Your fighter, and a question mark or the rival you picked. */
export const waiting = (g: G, t: number, W: number, family: string, { mine, theirs }: Cast) => {
    crowd(g, W, t, false, -44); ring(g, W, 420);
    const far = Math.min(W * 0.24, 230);
    spot(g, W / 2 - far, gold, 120); spot(g, W / 2 + far, blue, 90);
    fighter(g, W / 2 - far, 500, 0.7, true, t, true, mine);
    if (theirs) fighter(g, W / 2 + far, 500, 0.7, false, t, true, theirs);
    else { g.font = `800 210px ${family}`; g.fillStyle = blue(120 + 60 * Math.sin(t * 2)); g.fillText('?', W / 2 + far, 330); }
};
/** The two of you, swords crossed. */
export const fighting = (g: G, t: number, W: number, _family: string, { mine, theirs = 'plain' }: Cast) => {
    const beat = Math.max(0, Math.sin(t * 2.4)) ** 6, x = 118 - beat * 12;
    crowd(g, W, t, true, -44); ring(g, W, 420);
    spot(g, W / 2 - x, gold, 150); spot(g, W / 2 + x, blue, 150);
    disc(g, '#000', W / 2, 260, 60, 130);
    fighter(g, W / 2 - x, 500, 0.68, true, t, true, mine, beat * 0.35);
    fighter(g, W / 2 + x, 500, 0.68, false, t, true, theirs, beat * 0.35);
    for (let i = 0; i < 22; i++) { const a = hash(i, 4) * 6.3, far = 20 + ((t * 0.7 + hash(i, 2)) % 1) * 120; box(g, i % 2 ? gold(240) : silver(230), W / 2 + Math.cos(a) * far, 150 + Math.sin(a) * far * 0.8, 9, 9); }
};
/** The winner with the loser's flag, or both without one after a draw. */
export const ended = (g: G, t: number, W: number, family: string, { mine, theirs = 'plain' }: Cast, winner: 'me' | 'them' | null, flag?: string) => {
    if (!winner) return waiting(g, t, W, family, { mine, theirs });
    const me = winner === 'me', ink = me ? blue : gold, x = W / 2, hx = x + HAND.x * 0.72, hy = 500 - (FEET - HAND.y) * 0.72;
    crowd(g, W, t, true, -44); ring(g, W, 420);
    disc(g, '#000', x, 320, 110, 190); disc(g, (me ? gold : blue)(150), x, 497, 110, 18);
    if (flag) {
        const w = Math.sin(t * 3) * 8;
        box(g, silver(220), hx - 5, hy - 130, 10, 300);
        shape(g, [hx + 5, hy - 130, hx + 190, hy - 118 + w, hx + 165, hy - 70 + w, hx + 190, hy - 16 + w, hx + 5, hy - 22]); g.fillStyle = ink(215); g.fill();
        g.font = `800 62px ${family}`; g.fillStyle = '#000'; g.fillText(flag, hx + 86, hy - 72 + w / 2);
    }
    at(g, x, 500 - FEET * 0.72, 0.72, () => person(g, me ? mine : theirs, 2.2, me, true));
    if (me) for (let i = 0; i < 70; i++) box(g, i % 3 ? blue(200) : gold(230), hash(i, 1) * W + Math.sin(t + i) * 9, ((hash(i, 3) * 640 + t * (34 + hash(i, 4) * 40)) % 640) - 20, 9, 10);
};
export const PRIZE: Record<Prize, (g: G, t: number, family: string) => void> = {
    sword: (g) => at(g, -6, 92, 1.02, () => sword(g, silver, gold), 0.5),
    shield: (g, _t, family) => at(g, 0, 0, 1.08, () => shield(g, family)),
    crown: (g, t) => at(g, 0, 18 + Math.sin(t * 2) * 4, 1.15, () => crown(g)),
};
