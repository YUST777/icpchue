/** The small drawing tools of the rooms and the arena. The inks are read by runSketch: blue is brightness, red gold, green silver, both bronze. */
type G = CanvasRenderingContext2D;
export const blue = (v: number) => `rgb(0 0 ${v})`;
export const gold = (v: number) => `rgb(255 0 ${v})`;
export const silver = (v: number) => `rgb(0 255 ${v})`;
export const bronze = (v: number) => `rgb(255 255 ${v})`;

export const box = (g: G, style: string | CanvasGradient, x: number, y: number, w: number, h: number) => { g.fillStyle = style; g.fillRect(x, y, w, h); };
export const disc = (g: G, style: string, x: number, y: number, rx: number, ry = rx) => { g.fillStyle = style; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
export const shape = (g: G, points: number[]) => { g.beginPath(); for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]); g.closePath(); };
export const stroke = (g: G, style: string, width: number, points: number[]) => {
    g.strokeStyle = style; g.lineWidth = width; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]); g.stroke();
};
