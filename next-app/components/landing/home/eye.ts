export const CODE = '#include<bits/stdc++.h>usingnamespacestd;intmain(){intn;cin>>n;vector<int>a(n);for(auto&x:a)cin>>x;sort(a.begin(),a.end());cout<<a[n-1];}';

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** The Eye of Horus in its own units (x -150..205, y -115..122). Blue channel = line, red channel = yellow pupil. */
export function drawEye(g: CanvasRenderingContext2D, lid: number, gx: number, gy: number, t: number) {
    const blue = (v: number) => `rgb(0,0,${Math.round(v * 255)})`;
    g.lineCap = 'round';
    g.lineJoin = 'round';

    // Brow
    g.fillStyle = blue(0.85);
    g.beginPath();
    g.moveTo(-152, -40);
    g.bezierCurveTo(-90, -118, 60, -124, 172, -50);
    g.lineTo(166, -34);
    g.bezierCurveTo(60, -100, -76, -94, -140, -30);
    g.fill();

    // Tear mark
    g.beginPath();
    g.moveTo(-46, 50);
    g.lineTo(-14, 54);
    g.bezierCurveTo(-18, 82, -24, 102, -36, 124);
    g.bezierCurveTo(-46, 100, -50, 76, -46, 50);
    g.fill();

    // Tail and its spiral
    g.strokeStyle = blue(0.9);
    g.lineWidth = 10;
    g.beginPath();
    g.moveTo(18, 54);
    g.bezierCurveTo(40, 100, 84, 118, 132, 112);
    for (let i = 0; i <= 60; i++) {
        const a = Math.PI / 2 - (i / 60) * Math.PI * 2.7;
        const r = mix(34, 7, i / 60);
        g.lineTo(132 + Math.cos(a) * r, 78 + Math.sin(a) * r);
    }
    g.stroke();

    // Eyeball: the upper lid's curve drops onto the lower one to blink
    const ball = new Path2D();
    ball.moveTo(-125, 8);
    ball.bezierCurveTo(-70, mix(-74, 58, lid), 60, mix(-78, 60, lid), 135, 6);
    ball.bezierCurveTo(60, 62, -60, 60, -125, 8);
    g.save();
    g.clip(ball);
    g.fillStyle = blue(0.13);
    g.fillRect(-160, -90, 320, 180);
    g.translate(5 + gx * 34, -4 + gy * 13);
    g.fillStyle = blue(0.36);
    g.beginPath();
    g.arc(0, 0, 45, 0, 7);
    g.fill();
    g.strokeStyle = blue(0.8);
    g.lineWidth = 3;
    for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2 + t * 0.25;
        g.beginPath();
        g.moveTo(Math.cos(a) * 27, Math.sin(a) * 27);
        g.lineTo(Math.cos(a) * 41, Math.sin(a) * 41);
        g.stroke();
    }
    g.lineWidth = 5;
    g.beginPath();
    g.arc(0, 0, 43, 0, 7);
    g.stroke();
    g.fillStyle = 'rgb(0,0,0)';
    g.beginPath();
    g.arc(0, 0, 29, 0, 7);
    g.fill();
    g.fillStyle = 'rgb(255,0,0)';
    g.beginPath();
    g.arc(0, 0, 20, 0, 7);
    g.fill();
    g.restore();

    g.strokeStyle = blue(1);
    g.lineWidth = 10;
    g.stroke(ball);
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(135, 6);
    g.quadraticCurveTo(170, 14, 204, 8);
    g.stroke();
}
