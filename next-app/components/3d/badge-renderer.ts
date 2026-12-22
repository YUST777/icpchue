import { cdn } from '@/lib/cdn';
import * as THREE from 'three';
import { GLTFLoader, DRACOLoader } from 'three-stdlib';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/**
 * One WebGL renderer draws every badge on the page. Browsers allow only ~16
 * WebGL contexts, so a page of 45 badges with one canvas each had to swap the
 * extras for pictures. Here each badge owns a plain 2D canvas and the shared
 * renderer copies its frame into it, so every badge stays a live 3D model.
 */

const MAX_DPR = 1.5;
const MAX_FPS_TILES = 14;

interface Shared {
    renderer: THREE.WebGLRenderer;
    env: THREE.Texture | null;
    size: number;
}

let shared: Shared | null = null;
let rafId = 0;
const tiles = new Set<TileImpl>();
const models = new Map<string, Promise<THREE.Group>>();
let gltfLoader: GLTFLoader | null = null;

function getShared(): Shared | null {
    if (shared) return shared;
    try {
        const canvas = document.createElement('canvas');
        const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
        renderer.setClearColor(0x000000, 0);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.setPixelRatio(1);
        renderer.setSize(256, 256, false);
        const s: Shared = { renderer, env: null, size: 256 };
        canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); shared = null; });
        // A plain studio room: metal backs reflect soft light, not the street photo.
        const pmrem = new THREE.PMREMGenerator(renderer);
        s.env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        pmrem.dispose();
        shared = s;
        return s;
    } catch {
        return null;
    }
}

function loadModelScene(url: string): Promise<THREE.Group> {
    let pending = models.get(url);
    if (!pending) {
        if (!gltfLoader) {
            const draco = new DRACOLoader();
            draco.setDecoderPath('/draco/');
            gltfLoader = new GLTFLoader();
            gltfLoader.setDRACOLoader(draco);
        }
        const loader = gltfLoader;
        pending = new Promise<THREE.Group>((resolve, reject) => {
            loader.load(cdn(url), gltf => resolve(gltf.scene), undefined, reject);
        });
        pending.catch(() => models.delete(url));
        models.set(url, pending);
    }
    return pending;
}

export interface Tile {
    setVisible(v: boolean): void;
    setSpin(s: boolean): void;
    dispose(): void;
}

interface Options {
    canvas: HTMLCanvasElement;
    url: string;
    scale: number;
    spin: boolean;
    /** Turns freely in every direction under a finger, with momentum (used where the page does not scroll). */
    free?: boolean;
    /** Every badge at one size, whatever the size of its model. */
    fit?: boolean;
    /** Moves only while spinning, so a shelf of badges costs nothing at rest. */
    calm?: boolean;
    onReady: () => void;
    onError: () => void;
}

class TileImpl implements Tile {
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(45, 1, 2.5, 9);
    holder = new THREE.Group();
    sway = new THREE.Group();
    visible = false;
    ready = false;
    disposed = false;
    dragY = 0;
    dragX = 0;
    velX = 0;
    velY = 0;
    private lastMove = 0;
    spinY = 0;
    phase = Math.random() * 6;
    lastDraw = 0;
    drawnWidth = 0;
    ctx: CanvasRenderingContext2D | null;
    private dragging = false;
    private last = { x: 0, y: 0 };
    private cleanup: Array<() => void> = [];

    constructor(readonly o: Options) {
        this.ctx = o.canvas.getContext('2d');
        this.camera.position.set(0, 0, 5);
        this.scene.add(new THREE.AmbientLight(0xffffff, 1.5));
        const spot = new THREE.SpotLight(0xffffff, 2, 0, 0.25, 1);
        spot.position.set(10, 10, 10);
        this.scene.add(spot);
        const point = new THREE.PointLight(0xffffff, 1);
        point.position.set(-10, -10, -10);
        this.scene.add(point);
        this.scene.add(this.sway);
        this.sway.add(this.holder);
        if (shared?.env) this.scene.environment = shared.env;

        loadModelScene(o.url).then(src => {
            if (this.disposed) return;
            const model = src.clone();
            const box = new THREE.Box3().setFromObject(model);
            const center = box.getCenter(new THREE.Vector3());
            model.position.sub(center);
            const wrap = new THREE.Group();
            wrap.add(model);
            const size = box.getSize(new THREE.Vector3());
            // 3.5 units fill the view with a little room for the sway
            wrap.scale.setScalar(o.fit ? 3.5 / Math.max(size.x, size.y) : o.scale * 1.45);
            this.holder.add(wrap);
            this.ready = true;
            if (this.visible) start();
            o.onReady();
        }).catch(() => { if (!this.disposed) o.onError(); });

        const c = o.canvas;
        const down = (e: PointerEvent) => { this.dragging = true; this.velX = 0; this.velY = 0; this.lastMove = performance.now(); this.last = { x: e.clientX, y: e.clientY }; c.setPointerCapture(e.pointerId); };
        const move = (e: PointerEvent) => {
            if (!this.dragging) return;
            const now = performance.now();
            const ms = Math.max(1, now - this.lastMove);
            const turn = this.o.free ? 0.014 : 0.012;
            const tilt = this.o.free ? 0.012 : 0.008;
            const ry = (e.clientX - this.last.x) * turn;
            const rx = (e.clientY - this.last.y) * tilt;
            const lim = this.o.free ? 1.2 : 0.5;
            this.dragY += ry;
            this.dragX = Math.max(-lim, Math.min(lim, this.dragX + rx));
            this.velY = ry / ms * 1000;
            this.velX = rx / ms * 1000;
            this.lastMove = now;
            this.last = { x: e.clientX, y: e.clientY };
        };
        const up = () => { this.dragging = false; };
        c.addEventListener('pointerdown', down);
        c.addEventListener('pointermove', move);
        c.addEventListener('pointerup', up);
        c.addEventListener('pointercancel', up);
        this.cleanup.push(() => {
            c.removeEventListener('pointerdown', down);
            c.removeEventListener('pointermove', move);
            c.removeEventListener('pointerup', up);
            c.removeEventListener('pointercancel', up);
        });
    }

    setVisible(v: boolean) {
        this.visible = v;
        if (v) start();
    }

    setSpin(s: boolean) {
        this.o.spin = s;
        if (s) start();
    }

    /** True once a calm badge has been drawn facing forward and has nothing left to do. */
    get resting() {
        return Boolean(this.o.calm) && !this.o.spin && !this.dragging && this.ctx !== null && this.o.canvas.width === this.drawnWidth
            && Math.abs(Math.sin(this.spinY / 2)) < 0.002;
    }

    update(t: number, dt: number) {
        // After the finger lifts the badge keeps turning and slows down, like a physical object.
        if (!this.dragging && (Math.abs(this.velY) > 0.01 || Math.abs(this.velX) > 0.01)) {
            const lim = this.o.free ? 1.2 : 0.5;
            this.dragY += this.velY * dt;
            this.dragX = Math.max(-lim, Math.min(lim, this.dragX + this.velX * dt));
            const decay = Math.exp(-dt * 3.2);
            this.velY *= decay;
            this.velX *= decay;
        }
        if (this.o.spin) {
            this.spinY += dt * 0.7;
        } else if (Math.abs(this.spinY) > 0.001) {
            // Smoothly ease towards the nearest full rotation to face forward cleanly
            const fullTurns = Math.round(this.spinY / (Math.PI * 2));
            const targetY = fullTurns * Math.PI * 2;
            this.spinY += (targetY - this.spinY) * Math.min(1, dt * 2.5);
        }
        const sway = this.o.spin || this.o.calm ? 0 : Math.sin(t * 0.5 + this.phase) * 0.2;
        this.holder.rotation.y = this.spinY + sway + this.dragY;
        this.holder.rotation.x = this.dragX;
        // Gentle float, like the old scene.
        if (!this.o.calm) this.sway.position.y = Math.sin(t * 2 + this.phase) * 0.05;
    }

    dispose() {
        this.disposed = true;
        tiles.delete(this);
        this.cleanup.forEach(fn => fn());
    }
}

let lastT = 0;
function frame(now: number) {
    rafId = 0;
    const s = getShared();
    const active = [...tiles].filter(t => t.visible && t.ready && !t.disposed && !t.resting);
    if (!s || active.length === 0) return;
    const dt = Math.min(0.1, (now - lastT) / 1000 || 0.016);
    lastT = now;
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);

    // Least recently drawn first, so a busy page shares the frame budget instead of starving some badges.
    active.sort((a, b) => a.lastDraw - b.lastDraw);
    let drawn = 0;
    for (const t of active) {
        if (drawn >= MAX_FPS_TILES) break;
        t.lastDraw = now;
        const c = t.o.canvas;
        const w = Math.max(2, Math.round(c.clientWidth * dpr));
        const h = Math.max(2, Math.round(c.clientHeight * dpr));
        const need = Math.max(w, h);
        if (need > s.size) { s.size = need; s.renderer.setSize(need, need, false); }
        if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
        // After a lost context the shared renderer is rebuilt with a fresh environment map.
        if (s.env && t.scene.environment !== s.env) t.scene.environment = s.env;
        t.update(now / 1000, dt);
        t.camera.aspect = w / h;
        t.camera.updateProjectionMatrix();
        s.renderer.setViewport(0, 0, w, h);
        s.renderer.setScissor(0, 0, w, h);
        s.renderer.setScissorTest(true);
        s.renderer.clear();
        s.renderer.render(t.scene, t.camera);
        // Viewport origin is the bottom-left of the shared canvas.
        t.ctx?.clearRect(0, 0, w, h);
        t.ctx?.drawImage(s.renderer.domElement, 0, s.size - h, w, h, 0, 0, w, h);
        t.drawnWidth = w;
        drawn++;
    }
    rafId = requestAnimationFrame(frame);
}

function start() {
    if (!rafId) rafId = requestAnimationFrame(frame);
}

export function acquireTile(o: Options): Tile {
    if (!getShared()) {
        // No usable WebGL: let the badge show its picture instead of an empty canvas.
        queueMicrotask(o.onError);
        return { setVisible() {}, setSpin() {}, dispose() {} };
    }
    const impl = new TileImpl(o);
    tiles.add(impl);
    return impl;
}
