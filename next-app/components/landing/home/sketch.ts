import { BLUE_MAX, RAMP, YELLOW, blueTint, hash, makeGrid, metalTint, runScene } from './ascii';
import { CODE } from './eye';

/** Draws on a sheet of fixed size. The blue channel becomes brightness, and strong red turns the character yellow, strong green silver, and both together bronze. Returning false keeps the last frame. */
export type Draw = (g: CanvasRenderingContext2D, t: number, family: string) => void | false;

/** `floor` is the height where water starts, like the hero's. Without it the empty space gets a grid of dots. */
export interface Sheet { width: number; height: number; floor?: number }

/** Plays a drawing in code characters like the eye, fitted into the canvas. Returns the stop function. */
export function runSketch(canvas: HTMLCanvasElement, getSheet: Sheet | (() => Sheet), draw: Draw, small = 220, fps = 14) {
    return runScene(canvas, () => {
        const tiny = canvas.clientWidth < small;
        const grid = makeGrid(canvas, RAMP + CODE, tiny ? 3.2 : 4.4, tiny ? 5 : 7);
        if (!grid) return null;
        const { width, height, cols, rows, cw, ch } = grid;
        const face = getComputedStyle(document.body).fontFamily;
        const field = document.createElement('canvas');
        field.width = cols;
        field.height = rows;
        const g = field.getContext('2d', { willReadFrequently: true })!;
        const sheet = typeof getSheet === 'function' ? getSheet() : getSheet;
        const fit = Math.min(width / sheet.width, height / sheet.height);
        const shore = sheet.floor === undefined ? rows : Math.round(((height - sheet.height * fit) / 2 + sheet.floor * fit) / ch);

        return (time) => {
            g.setTransform(1, 0, 0, 1, 0, 0);
            g.fillStyle = '#000';
            g.fillRect(0, 0, cols, rows);
            g.setTransform(fit / cw, 0, 0, fit / ch, (width - sheet.width * fit) / 2 / cw, (height - sheet.height * fit) / 2 / ch);
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            if (draw(g, time, face) === false) return;
            const px = g.getImageData(0, 0, cols, rows).data;
            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                    const i = (r * cols + c) * 4;
                    const v = px[i + 2] / 255;
                    if (v < 0.07) {
                        if (r >= shore) {
                            const swell = Math.sin(c * 0.045 + r * 0.3 + time * 1.1) + Math.sin(r * 0.55 - c * 0.02 - time * 0.9);
                            const n = Math.floor((0.12 + Math.max(0, swell) * 0.17) * (0.5 + hash(c, r) * 0.8) * 10);
                            if (n > 0) grid.put(c, r, RAMP[n], n + 1);
                        } else if (sheet.floor === undefined && (c + r * 3) % 7 === 0) grid.put(c, r, '.', 2);
                        continue;
                    }
                    const red = px[i] > 110, green = px[i + 1] > 110;
                    const metal = green ? (red ? 2 : 1) : red ? 0 : -1;
                    grid.put(c, r, CODE[(c + r * 29) % CODE.length], metal >= 0 ? YELLOW + metal * 3 + Math.min(2, Math.floor(v * 3.4)) : Math.max(2, Math.round(v * (BLUE_MAX - 1))), metal >= 0 ? metalTint(metal, v * 0.5) : blueTint(0.08 + v * v * 0.5));
                }
            }
            grid.flush();
        };
    }, fps);
}
