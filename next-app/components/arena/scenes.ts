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

/** A heart around (0, 0), about 40 wide. */
function heart(g: G, x: number, y: number, size: number, style: string) {
    at(g, x, y, size, () => {
        g.beginPath(); g.moveTo(0, 18);
        g.bezierCurveTo(-36, -4, -20, -32, 0, -12); g.bezierCurveTo(20, -32, 36, -4, 0, 18);
        g.closePath(); g.fillStyle = style; g.fill();
    });
}
const ease = (v: number) => { const k = Math.min(1, Math.max(0, v)); return 1 - (1 - k) ** 3; };
const word = (g: G, family: string, text: string, x: number, y: number, size: number, style: string) => { g.font = `800 ${size}px ${family}`; g.fillStyle = style; g.fillText(text, x, y); };

const ALL = 5;
/** On a phone the characters are too big for five small hearts or three prizes next to each other. */
const narrow = (W: number) => W < 760;
/** Both sides with their hearts over them. `mine` and `theirs` tell what is left, and a lost heart falls. */
function duel(g: G, t: number, W: number, family: string, cast: Cast, left: { mine: number; theirs: number }, fell: { mine: number; theirs: number }) {
    const far = Math.min(W * 0.25, 240), beat = Math.max(0, 1 - Math.min(fell.mine, fell.theirs) * 2.2);
    crowd(g, W, t, true, 6); ring(g, W, 462);
    for (const side of [-1, 1] as const) {
        const me = side < 0, ink = me ? gold : blue, hearts = me ? left.mine : left.theirs, since = me ? fell.mine : fell.theirs, x = W / 2 + side * (far - beat * 34);
        disc(g, '#000', x, 390, 84, 170); disc(g, ink(140), x, 543, 95, 16);
        if (hearts) fighter(g, x, 546, 0.62, me, t, true, me ? cast.mine : cast.theirs ?? 'short', beat * 0.5);
        // Down on the floor
        else at(g, x, 520, 0.62, () => { g.translate(0, -FEET / 2); person(g, me ? cast.mine : cast.theirs ?? 'short', 1.5, me, false); }, side * -Math.PI / 2);
        if (narrow(W)) {
            const hx = W / 2 + side * W * 0.25, k = since < 1.1 ? 1 + (1 - since / 1.1) * 0.35 : 1;
            heart(g, hx - 52, 76, 2.5 * k, ink(hearts ? 250 : 70)); word(g, family, String(hearts), hx + 50, 78, 112, ink(hearts ? 250 : 110));
            continue;
        }
        for (let i = 0; i < ALL; i++) {
            const hx = W / 2 + side * (far + (i - (ALL - 1) / 2) * 58), size = 1.25;
            disc(g, '#000', hx, 74, 34, 34);
            heart(g, hx, 78, size, i < hearts ? ink(250) : ink(45));
            if (i === hearts && since < 1.1) heart(g, hx, 78 + since * since * 330, size * (1 - since * 0.4), ink(250 * (1 - since * 0.7)));
        }
    }
    if (beat > 0) for (let i = 0; i < 22; i++) { const a = hash(i, 4) * 6.3, r = 20 + (1 - beat) * 170 * (0.4 + hash(i, 2)); box(g, i % 2 ? gold(240) : silver(230), W / 2 + Math.cos(a) * r, 330 + Math.sin(a) * r * 0.8, 9, 9); }
}

/** How the arena works, one scene after another. `s` counts the seconds of the scene. Its words are in Trailer.tsx. */
export const TRAILER: ((g: G, s: number, W: number, family: string, cast: Cast) => void)[] = [
    // They stand alone, then somebody takes the challenge
    (g, s, W, family, cast) => {
        waiting(g, s, W, family, s < 2.4 ? { mine: cast.mine } : { mine: cast.mine, theirs: cast.theirs ?? 'short' });
        if (s > 2.4) { const k = 1 - ease((s - 2.4) * 2), x = W / 2 + Math.min(W * 0.24, 230); for (let i = 0; k > 0 && i < 26; i++) { const a = hash(i, 7) * 6.3, r = (1 - k) * 230; box(g, blue(240 * k + 15), x + Math.cos(a) * r, 330 + Math.sin(a) * r, 11, 11); } }
    },
    // Three solves: yours, theirs, yours
    (g, s, W, family, cast) => {
        const hits = [1.2, 3.1, 5].map((at) => s - at), mine = hits[1] > 0 ? 4 : 5, theirs = 5 - Number(hits[0] > 0) - Number(hits[2] > 0);
        const since = (list: number[]) => Math.min(9, ...list.filter((v) => v > 0));
        duel(g, s, W, family, cast, { mine, theirs }, { mine: since([hits[1]]), theirs: since([hits[0], hits[2]]) });
        const i = hits.findLastIndex((v) => v > -0.9);
        if (i < 0) return;
        // The solve that hits, over the fighters
        const up = ease((hits[i] + 0.9) * 2.5), y = 214 - (1 - up) * 40, who = i === 1 ? blue : gold, fit = narrow(W) ? W / 400 : 1;
        at(g, W / 2, y, fit, () => { box(g, '#000', -190, -52, 380, 104); box(g, who(200), -176, -44, 352, 88); box(g, '#000', -168, -36, 336, 72); word(g, family, i === 1 ? 'THEY SOLVED' : 'YOU SOLVED', 0, 3, 44, who(255 * up)); });
    },
    // The last heart
    (g, s, W, family, cast) => { const done = s - 1.6; duel(g, s, W, family, cast, { mine: 2, theirs: done > 0 ? 0 : 1 }, { mine: 9, theirs: done > 0 ? done : 9 }); },
    // The three prizes, one after another
    (g, s, W, family) => {
        const one = narrow(W), size = one ? 1.35 : Math.min(1.25, W / 960);
        (['sword', 'shield', 'crown'] as const).forEach((prize, i) => {
            const k = ease((s - 0.2 - i * (one ? 2.2 : 0.7)) * 1.8), x = one ? W / 2 : W * (1 + i * 2) / 6;
            if (k <= 0 || (one && i !== Math.min(2, Math.max(0, Math.floor((s - 0.2) / 2.2))))) return;
            disc(g, blue(34 * k), x, 270, 145 * size, 160 * size);
            at(g, x, 270 + (1 - k) * 60, size * k, () => PRIZE[prize](g, s, family));
            const hearts = [5, 10, 25][i];
            heart(g, x - 52 * size, 508, 1.5 * size, gold(250 * k)); word(g, family, String(hearts), x + 36 * size, 508, 76 * size, gold(250 * k));
        });
    },
    (g, s, W, family, cast) => ended(g, s, W, family, { mine: cast.mine, theirs: cast.theirs ?? 'short' }, 'me', 'NA'),
];
