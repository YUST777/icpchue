export type Look = 'plain' | 'short' | 'long' | 'hijab';

export const FEET = 470;
export const HAND = { x: 72, y: 62 };

/** One person, head at (0, 0) and feet at (0, FEET). `light` dims them, `gold` picks them out (or `silver`, `bronze`), `raised` lifts an arm, `stride` swings the legs. */
export function person(g: CanvasRenderingContext2D, look: Look, light: number, gold: boolean | 'silver' | 'bronze', raised: boolean, stride = 0) {
    const ink = (v: number) => `rgb(${gold && gold !== 'silver' ? 255 : 0} ${gold && gold !== true ? 255 : 0} ${Math.round(255 * v * light)})`;
    const lit = (left: number, right: number, reach: number) => {
        const shade = g.createLinearGradient(-reach, 0, reach, 0);
        shade.addColorStop(0, ink(left));
        shade.addColorStop(1, ink(right));
        return shade;
    };
    const line = (width: number, style: string, points: number[]) => {
        g.lineCap = 'round';
        g.lineJoin = 'round';
        g.lineWidth = width;
        g.strokeStyle = style;
        g.beginPath();
        for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
        g.stroke();
    };

    if (look === 'long') {
        g.beginPath();
        g.ellipse(0, 22, 52, 82, 0, 0, 7);
        g.fillStyle = ink(0.36);
        g.fill();
    }
    // Legs, or a long skirt
    g.fillStyle = lit(0.6, 0.36, 60);
    g.beginPath();
    if (look === 'hijab') {
        g.moveTo(-46, 210);
        g.lineTo(46, 210);
        g.lineTo(66, FEET - 8);
        g.lineTo(-66, FEET - 8);
        g.fill();
    } else {
        for (const side of [-1, 1]) {
            g.save();
            g.translate(side * 24.5, 214);
            g.rotate(side * stride);
            g.fillRect(-17.5, 0, 35, FEET - 214);
            g.restore();
        }
    }
    // Arms
    line(23, ink(0.55), [-55, 100, -66, 160, -62, 224]);
    line(23, ink(0.42), raised ? [55, 98, 84, 128, HAND.x, HAND.y] : [55, 100, 66, 160, 62, 224]);
    // Body, with a dark gap so the arms stay apart from it
    g.beginPath();
    g.moveTo(-17, 40);
    g.lineTo(17, 40);
    g.quadraticCurveTo(20, 66, 46, 74);
    g.quadraticCurveTo(60, 80, 54, 112);
    g.lineTo(44, 236);
    g.lineTo(-44, 236);
    g.lineTo(-54, 112);
    g.quadraticCurveTo(-60, 80, -46, 74);
    g.quadraticCurveTo(-20, 66, -17, 40);
    g.closePath();
    g.lineWidth = 12;
    g.strokeStyle = '#000';
    g.stroke();
    g.fillStyle = lit(0.9, 0.5, 60);
    g.fill();

    // Head
    if (look === 'hijab') {
        g.beginPath();
        g.ellipse(0, 14, 48, 66, 0, 0, 7);
        g.fillStyle = ink(0.42);
        g.fill();
    }
    g.beginPath();
    g.ellipse(0, 0, look === 'hijab' ? 27 : 36, look === 'hijab' ? 34 : 45, 0, 0, 7);
    g.fillStyle = lit(1, 0.72, 40);
    g.fill();
    if (look === 'short' || look === 'long') {
        g.beginPath();
        g.ellipse(0, -14, 42, 40, 0, Math.PI, 0);
        g.fillStyle = ink(0.36);
        g.fill();
    }
}
