import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** The keys of the old hero video, in a row that fits the footer. */
const KEYS = [
    { text: 'C++', x: -1.75, y: 0.1 },
    { text: 'ICPC', x: 0, y: -0.08 },
    { text: '</>', x: 1.75, y: 0.1 },
];
const HEIGHT = 0.8;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** How far the top of a key sinks at a point: keycaps are dished for the fingertip. */
const dish = (x: number, z: number) => 0.07 * Math.max(0, 1 - (x * x + z * z) / 0.16);

/** A sculpted keycap: a rounded block, narrower at the top, with a dished face. */
function capGeometry() {
    const box = new THREE.BoxGeometry(1, HEIGHT, 1, 18, 14, 18);
    const at = box.attributes.position;
    const r = 0.11;
    const p = new THREE.Vector3();
    const core = new THREE.Vector3();
    const inner = new THREE.Vector3(0.5 - r, HEIGHT / 2 - r, 0.5 - r);
    for (let i = 0; i < at.count; i++) {
        p.fromBufferAttribute(at, i);
        core.copy(p).clamp(inner.clone().negate(), inner);
        p.sub(core).normalize().multiplyScalar(r).add(core);
        const t = p.y / HEIGHT + 0.5;
        const width = mix(1, 0.72, t);
        p.x *= width;
        p.z *= width;
        if (t > 0.97) p.y -= dish(p.x, p.z);
        at.setXYZ(i, p.x, p.y, p.z);
    }
    // Without shared vertices the normals would show a seam along every edge
    box.deleteAttribute('uv');
    box.deleteAttribute('normal');
    const geometry = mergeVertices(box, 1e-4);
    geometry.computeVertexNormals();
    return geometry;
}

function legend(text: string, family: string) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const g = canvas.getContext('2d')!;
    // The only saturated colour in the scene: the page draws it in yellow characters
    g.fillStyle = '#ffb000';
    g.font = `800 100px ${family}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    // Every text fills the cap: as wide as it goes, and tall enough to survive as characters
    const wide = 244 / g.measureText(text).width;
    g.translate(128, 136);
    g.scale(wide, Math.max(wide, 1.7));
    g.fillText(text, 0, 0);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const plane = new THREE.PlaneGeometry(0.7, 0.7, 12, 12).rotateX(-Math.PI / 2);
    const at = plane.attributes.position;
    for (let i = 0; i < at.count; i++) at.setY(i, HEIGHT / 2 + 0.008 - dish(at.getX(i), at.getZ(i)));
    return new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false }));
}

export interface Keycaps {
    canvas: HTMLCanvasElement;
    /** Size in pixels, and the shape it will be shown in. */
    resize(width: number, height: number, aspect: number): void;
    /** `pointer` is the cursor from the canvas centre, in half canvas heights, y up. Null: the keys turn on their own. */
    render(seconds: number, pointer: { x: number; y: number } | null): void;
    dispose(): void;
}

/** Three keys that float and turn. */
export function createKeycaps(family: string): Keycaps {
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);

    const geometry = capGeometry();
    // Drawn for characters, not for realism: dark cap, sides lit from above, and a bright line along every edge
    const plastic = new THREE.ShaderMaterial({
        vertexShader: `
            varying vec3 own; varying vec3 seen;
            void main() {
                own = normal;
                seen = normalMatrix * normal;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }`,
        fragmentShader: `
            varying vec3 own; varying vec3 seen;
            void main() {
                vec3 n = normalize(own);
                float cap = smoothstep(0.86, 0.93, n.y);
                float lit = 0.16 + 0.5 * max(0.0, dot(normalize(seen), normalize(vec3(-0.35, 0.9, 0.25))));
                float rim = smoothstep(0.46, 0.56, n.y) * (1.0 - cap);
                float corner = smoothstep(0.34, 0.5, min(abs(n.x), abs(n.z)));
                gl_FragColor = vec4(vec3(mix(max(lit, max(rim, corner * 0.8)), 0.1, cap)), 1.0);
            }`,
    });
    const keys = KEYS.map(({ text, x, y }) => {
        const cap = new THREE.Mesh(geometry, plastic);
        cap.add(legend(text, family));
        // The cap's top faces the camera, and the holder turns it
        cap.rotation.x = Math.PI / 2;
        const holder = new THREE.Group();
        holder.add(cap);
        holder.position.set(x, y, 0);
        holder.scale.setScalar(1.3);
        scene.add(holder);
        return { holder, x, y };
    });
    const aim = new THREE.Vector3();
    let follow = 0;

    return {
        canvas: renderer.domElement,
        resize(width, height, aspect) {
            renderer.setSize(width, height, false);
            camera.aspect = aspect;
            const tan = Math.tan((camera.fov * Math.PI) / 360);
            camera.position.z = Math.max(2.3 / (2 * tan), 5.6 / (2 * tan * camera.aspect)) + 0.5;
            camera.updateProjectionMatrix();
        },
        render(seconds, pointer) {
            const reach = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
            if (pointer) aim.lerp(new THREE.Vector3(pointer.x * reach, pointer.y * reach, 0), 0.35);
            follow += ((pointer ? 1 : 0) - follow) * 0.12;
            // Every key faces the cursor and leans toward it; with no cursor each turns on its own clock
            const { lerp, clamp } = THREE.MathUtils;
            keys.forEach(({ holder, x, y }, i) => {
                const dx = aim.x - x;
                const dy = aim.y - y;
                const near = Math.max(1, Math.hypot(dx, dy));
                const phase = i * 2.1;
                holder.rotation.set(
                    lerp(0.44 + Math.sin(seconds * 0.55 + phase) * 0.2, clamp(-Math.atan2(dy, 2.6), -0.36, 0.42), follow),
                    lerp(Math.sin(seconds * 0.45 + phase * 1.3) * 0.55, clamp(Math.atan2(dx, 2.6), -0.5, 0.5), follow),
                    Math.sin(seconds * 0.37 + phase * 0.7) * 0.12 * (1 - follow),
                );
                holder.position.x = x + (dx / near) * 0.32 * follow;
                holder.position.y = y + Math.sin(seconds * 0.8 + phase) * 0.06 + (dy / near) * 0.24 * follow;
            });
            renderer.render(scene, camera);
        },
        dispose() {
            scene.traverse((object) => {
                if (!(object instanceof THREE.Mesh)) return;
                object.geometry.dispose();
                (object.material as THREE.MeshBasicMaterial).map?.dispose();
                object.material.dispose();
            });
            renderer.dispose();
            renderer.forceContextLoss();
        },
    };
}
