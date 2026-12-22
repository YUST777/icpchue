/** Shared helpers for the landing page's ASCII canvases. */

export const RAMP = ' .:-=+*#%@';

/** Dark to light blue; index = brightness. Then three steps each of the yellow accent, silver and bronze. */
export const INKS = [
    '#0b1c3d', '#0e2a60', '#113a87', '#1549ad', '#1a5cd6',
    '#2f78f0', '#5596fb', '#82b4ff', '#b3d2ff', '#e6f0ff',
    '#8a6d22', '#c9a23f', '#f3cd68',
    '#737a85', '#aab1bc', '#eef1f5',
    '#84502c', '#c07a48', '#f0a873',
];
export const BLUE_MAX = 9;
export const YELLOW = 10;

export type Painter = (glyph: string, ink: number, x: number, y: number) => void;

const atlases = new Map<string, HTMLCanvasElement>();

/** Every glyph (across) in every ink (down). Drawings of the same cell size share one. */
function makeAtlas(glyphs: string[], w: number, h: number, size: number, family: string) {
    // The fonts' status is part of the key, so nothing drawn before they load is ever reused
    const key = [document.fonts.status, family, size, w, h, glyphs.join('')].join(' ');
    const made = atlases.get(key);
    if (made) return made;
    const atlas = document.createElement('canvas');
    atlas.width = w * glyphs.length;
    atlas.height = h * INKS.length;
    const a = atlas.getContext('2d')!;
    a.font = `500 ${size}px ${family}`;
    a.textAlign = 'center';
    a.textBaseline = 'middle';
    INKS.forEach((ink, row) => {
        a.fillStyle = ink;
        glyphs.forEach((g, i) => a.fillText(g, (i + 0.5) * w, (row + 0.54) * h));
    });
    atlases.set(key, atlas);
    return atlas;
}

/** Pre-renders every glyph in every ink, because fillText is too slow for thousands of cells a frame. */
export function makePainter(ctx: CanvasRenderingContext2D, chars: string, cw: number, ch: number, dpr: number, family: string): Painter {
    const glyphs = [...new Set(chars)].filter((c) => c !== ' ');
    const index = new Map(glyphs.map((c, i) => [c, i]));
    const w = Math.ceil(cw * dpr);
    const h = Math.ceil(ch * dpr);
    const atlas = makeAtlas(glyphs, w, h, ch * dpr * 0.92, family);
    return (glyph, ink, x, y) => {
        const i = index.get(glyph);
        if (i !== undefined) ctx.drawImage(atlas, i * w, ink * h, w, h, x * dpr, y * dpr, w, h);
    };
}

export function sizeCanvas(canvas: HTMLCanvasElement) {
    const { width, height } = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    return { width, height, dpr };
}

const TINT_STEPS = 15;
const TINT_MAX = 0.75;
const TINTS = ['', ...['26 92 214', '232 193 90', '196 201 209', '205 127 74'].flatMap((rgb) => Array.from({ length: TINT_STEPS }, (_, i) => `rgb(${rgb} / ${((i + 1) / TINT_STEPS) * TINT_MAX})`))];
const tint = (alpha: number) => Math.max(0, Math.min(TINT_STEPS, Math.round((alpha / TINT_MAX) * TINT_STEPS)));
/** Background tints for `put`. */
export const blueTint = (alpha: number) => tint(alpha);
export const goldTint = (alpha: number) => metalTint(0, alpha);
/** 0 is gold, 1 silver, 2 bronze. */
export const metalTint = (metal: number, alpha: number) => (tint(alpha) ? TINT_STEPS * (metal + 1) + tint(alpha) : 0);

/**
 * A canvas as a grid of characters. Each frame `put`s its cells, and `flush` redraws only those that differ from the
 * last frame: most of a moving picture stands still, and redrawing all of it made the page lag.
 * Cells are whole device pixels, so clearing one never touches its neighbours.
 */
export function makeGrid(canvas: HTMLCanvasElement, chars: string, cellWidth: number, cellHeight: number) {
    const { width, height, dpr } = sizeCanvas(canvas);
    const ctx = canvas.getContext('2d');
    if (!ctx || !width || !height) return null;
    const w = Math.max(1, Math.round(cellWidth * dpr));
    const h = Math.max(1, Math.round(cellHeight * dpr));
    const cols = Math.ceil(canvas.width / w);
    const rows = Math.ceil(canvas.height / h);
    const glyphs = [...new Set(chars)].filter((c) => c !== ' ');
    const index = new Uint8Array(128);
    glyphs.forEach((c, i) => { index[c.charCodeAt(0)] = i + 1; });
    const atlas = makeAtlas(glyphs, w, h, h * 0.92, getComputedStyle(canvas).fontFamily);
    const shown = new Int32Array(cols * rows);
    const next = new Int32Array(cols * rows);
    return {
        ctx, width, height, dpr, cols, rows, cw: w / dpr, ch: h / dpr,
        put(c: number, r: number, glyph: string, ink: number, background = 0) {
            next[r * cols + c] = (background << 16) | (ink << 8) | index[glyph.charCodeAt(0)];
        },
        flush() {
            for (let i = 0; i < next.length; i++) {
                const cell = next[i];
                if (cell !== shown[i]) {
                    shown[i] = cell;
                    const x = (i % cols) * w;
                    const y = Math.floor(i / cols) * h;
                    ctx.clearRect(x, y, w, h);
                    if (cell >> 16) {
                        ctx.fillStyle = TINTS[cell >> 16];
                        ctx.fillRect(x, y, w, h);
                    }
                    const glyph = cell & 255;
                    if (glyph) ctx.drawImage(atlas, (glyph - 1) * w, ((cell >> 8) & 255) * h, w, h, x, y, w, h);
                }
                next[i] = 0;
            }
        },
    };
}

/**
 * One switch for every canvas on the page, flipped by the pause button in the hero.
 * Deliberately not tied to prefers-reduced-motion: Linux desktops report it whenever window effects are off.
 */
export const motion = { paused: false };

const jobs: (() => void)[] = [];

/** Runs heavy preparation one piece per frame, so a fast scroll past many drawings never waits for all of them. */
export function soon(job: () => void) {
    if (jobs.push(job) > 1) return;
    const run = () => {
        try {
            jobs[0]();
        } finally {
            jobs.shift();
            if (jobs.length) requestAnimationFrame(run);
        }
    };
    requestAnimationFrame(run);
}

type Scene = (seconds: number) => void;

/**
 * Builds a scene for the canvas when it comes near, rebuilds it on resize, and runs it only while it is on screen.
 * While `motion.paused` is true it holds the current frame.
 */
export function runScene(canvas: HTMLCanvasElement, build: () => Scene | null, fps = 24) {
    let scene: Scene | null = null;
    let near = false;
    let visible = false;
    let raf = 0;
    let last = 0;
    let clock = 0;
    let stopped = false;
    let cost = 0;

    const frame = (now: number) => {
        raf = 0;
        if (stopped || !visible) return;
        // A slow computer gets fewer frames, so drawing never takes more than about a third of its time. One where a single
        // frame already holds up a tap gets a picture that barely moves
        if (now - last >= Math.max(1000 / fps - 2, cost * (cost > 25 ? 20 : 3))) {
            if (!motion.paused) {
                clock += Math.min(now - last, 100) / 1000;
                const begin = performance.now();
                scene?.(clock);
                const took = performance.now() - begin;
                cost += (took - cost) * (cost ? 0.2 : 1);
            }
            last = now;
        }
        raf = requestAnimationFrame(frame);
    };
    const start = () => {
        if (!raf && visible) raf = requestAnimationFrame(frame);
    };
    const rebuild = (first = false) => {
        // Far below the screen it only marks itself out of date: building every drawing at once made the page slow to start
        scene = null;
        if (stopped || !near) return;
        scene = build();
        // The first picture is the most work, so it gets a frame of its own. After a resize it cannot wait: the canvas is blank
        if (first) soon(() => { if (!stopped) scene?.(clock); });
        else scene?.(clock);
        start();
    };
    // While the size is changing the old picture stretches. Rebuilding it on every step of an animation would stutter
    let settle = 0;
    const resize = new ResizeObserver(() => {
        clearTimeout(settle);
        if (scene) settle = window.setTimeout(rebuild, 120);
        else rebuild();
    });
    const close = new IntersectionObserver(([entry]) => {
        near = entry.isIntersecting;
        if (near && !scene) soon(() => { if (!scene) rebuild(true); });
    }, { rootMargin: '60% 0px' });
    const seen = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        // A paused scene still gets one frame, or a scene paused before it was seen would stay empty
        if (visible && motion.paused) scene?.(clock);
        start();
    });
    // Glyphs measured before the mono font loads would be drawn in the fallback face.
    document.fonts.ready.then(() => {
        if (stopped) return;
        resize.observe(canvas);
        close.observe(canvas);
        seen.observe(canvas);
    });
    return () => {
        stopped = true;
        cancelAnimationFrame(raf);
        clearTimeout(settle);
        resize.disconnect();
        close.disconnect();
        seen.disconnect();
    };
}

/** Cheap stable pseudo-random number in [0, 1) for a cell. */
export const hash = (x: number, y: number) => {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
};
