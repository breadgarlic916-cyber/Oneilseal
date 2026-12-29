/**
 * File: src/world/holodeck/holodeckBuilder.js
 * Clean Cartesian 3D Scene Builder for Holodeck Simulation Stages
 *
 * Provides crisp architectural primitives (floors, walls, ceilings, columns, glass,
 * luminous holodeck grid, floating spatial labels, glowing portals, lights, AABB colliders,
 * and invisible walk-through trigger zones) with automatic GPU resource cleanup.
 */

import * as THREE from 'three';

export function createHolodeckBuilder() {
    const group = new THREE.Group();
    const colliders = [];
    const triggers = [];
    const disposables = [];
    const matCache = new Map();

    const getMat = (color, opts = {}) => {
        const key = `${color}|${opts.rough ?? 0.72}|${opts.metal ?? 0.08}|${opts.emissive ?? ''}|${opts.emissiveIntensity ?? 0}|${opts.opacity ?? 1}`;
        let mat = matCache.get(key);
        if (!mat) {
            const params = {
                color: new THREE.Color(color),
                roughness: opts.rough ?? 0.72,
                metalness: opts.metal ?? 0.08
            };
            if (opts.emissive) {
                params.emissive = new THREE.Color(opts.emissive);
                params.emissiveIntensity = opts.emissiveIntensity ?? 0.8;
            }
            if (opts.opacity != null && opts.opacity < 1) {
                params.transparent = true;
                params.opacity = opts.opacity;
            }
            mat = new THREE.MeshStandardMaterial(params);
            matCache.set(key, mat);
            disposables.push(mat);
        }
        return mat;
    };

    const trackGeo = (geo) => {
        disposables.push(geo);
        return geo;
    };

    const addCollider = (x0, x1, y0, y1, z0, z1) => {
        const col = {
            x0: Math.min(x0, x1),
            x1: Math.max(x0, x1),
            y0: Math.min(y0, y1),
            y1: Math.max(y0, y1),
            z0: Math.min(z0, z1),
            z1: Math.max(z0, z1),
            disabled: false
        };
        colliders.push(col);
        return col;
    };

    /**
     * Add an axis-aligned box with bottom face at `y0` (height `h`).
     */
    const addBox = (cx, y0, cz, w, h, d, color, solid = true, opts = {}) => {
        const geo = trackGeo(new THREE.BoxGeometry(w, h, d));
        const mat = getMat(color, opts);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(cx, y0 + h * 0.5, cz);
        group.add(mesh);
        if (solid) {
            mesh.userData.collider = addCollider(cx - w * 0.5, cx + w * 0.5, y0, y0 + h, cz - d * 0.5, cz + d * 0.5);
        }
        return mesh;
    };

    /**
     * Add a vertical cylinder with bottom face at `y0`.
     */
    const addCyl = (cx, y0, cz, radius, h, color, solid = true, opts = {}, segs = 20) => {
        const geo = trackGeo(new THREE.CylinderGeometry(radius, radius, h, segs));
        const mat = getMat(color, opts);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(cx, y0 + h * 0.5, cz);
        group.add(mesh);
        if (solid) {
            addCollider(cx - radius, cx + radius, y0, y0 + h, cz - radius, cz + radius);
        }
        return mesh;
    };

    /**
     * Add a translucent architectural glass pane.
     */
    const addGlass = (cx, y0, cz, w, h, d, solid = true, tint = '#bae6fd') => {
        return addBox(cx, y0, cz, w, h, d, tint, solid, {
            rough: 0.12,
            metal: 0.15,
            opacity: 0.34,
            emissive: '#0284c7',
            emissiveIntensity: 0.12
        });
    };

    /**
     * Add a crisp luminous Holodeck architectural floor grid (`y = y0`).
     */
    const addHolodeckFloor = (size = 64, y0 = 0, bgCol = '#0b1220', lineCol = '#38bdf8') => {
        const geo = trackGeo(new THREE.PlaneGeometry(size, size));
        const mat = getMat(bgCol, { rough: 0.85, metal: 0.1 });
        const floor = new THREE.Mesh(geo, mat);
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = y0;
        group.add(floor);

        const grid = new THREE.GridHelper(size, Math.round(size / 2), lineCol, '#1e3a5f');
        grid.position.y = y0 + 0.008;
        if (grid.geometry) disposables.push(grid.geometry);
        if (Array.isArray(grid.material)) grid.material.forEach(m => disposables.push(m));
        else if (grid.material) disposables.push(grid.material);
        group.add(grid);
    };

    /**
     * Add a crisp canvas-textured architectural sign/plaque facing `(nx, nz)`.
     */
    const addSign = (cx, cy, cz, w, h, nx, nz, title, subtitle = '', accent = '#38bdf8', bg = '#0f172a') => {
        if (typeof document === 'undefined') return null;
        const cvs = document.createElement('canvas');
        cvs.width = 1024;
        cvs.height = 256;
        const ctx = cvs.getContext('2d');
        if (!ctx) return null;

        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 1024, 256);
        ctx.strokeStyle = accent;
        ctx.lineWidth = 8;
        ctx.strokeRect(10, 10, 1004, 236);
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 54px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(title, 512, subtitle ? 98 : 128);
        if (subtitle) {
            ctx.fillStyle = accent;
            ctx.font = '600 32px monospace';
            ctx.fillText(subtitle, 512, 174);
        }

        const tex = new THREE.CanvasTexture(cvs);
        tex.anisotropy = 4;
        const geo = trackGeo(new THREE.PlaneGeometry(w, h));
        const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
        disposables.push(tex, mat);

        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(cx, cy, cz);
        mesh.rotation.y = Math.atan2(nx, nz);
        group.add(mesh);
        return mesh;
    };

    /**
     * Add a glowing holographic Module Transition Portal ring on the floor.
     */
    const addPortal = (cx, y0, cz, label, color = '#22d3ee') => {
        addCyl(cx, y0, cz, 1.25, 0.06, '#0f172a', false, { rough: 0.4, metal: 0.5 });
        const ringGeo = trackGeo(new THREE.TorusGeometry(1.12, 0.06, 12, 36));
        const ringMat = getMat(color, { emissive: color, emissiveIntensity: 1.4, rough: 0.2 });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(cx, y0 + 0.08, cz);
        group.add(ring);

        // Translucent vertical shimmer beacon cylinder
        addCyl(cx, y0 + 0.06, cz, 0.96, 2.5, color, false, {
            emissive: color,
            emissiveIntensity: 0.65,
            opacity: 0.16,
            rough: 0.2
        }, 24);

        if (label) {
            addSign(cx, y0 + 2.85, cz, 2.5, 0.58, 0, 1, label, 'WALK IN TO CONTINUE', color);
        }
    };

    /**
     * Add a PointLight to the stage group.
     */
    const addPointLight = (x, y, z, color = 0xffffff, intensity = 1.2, distance = 18) => {
        const light = new THREE.PointLight(color, intensity, distance, 1.5);
        light.position.set(x, y, z);
        group.add(light);
        return light;
    };

    /**
     * Register an invisible 3D spatial walk-through trigger box (defaults to ground-floor vertical band `y ∈ [-0.5, 2.6]`).
     */
    const addTrigger = (id, cx, cz, halfW, halfD, onEnter, once = true, yMin = -0.5, yMax = 2.6) => {
        triggers.push({
            id,
            x0: cx - halfW,
            x1: cx + halfW,
            z0: cz - halfD,
            z1: cz + halfD,
            yMin,
            yMax,
            once,
            onEnter
        });
    };

    return {
        group,
        colliders,
        triggers,
        disposables,
        addBox,
        addCyl,
        addGlass,
        addHolodeckFloor,
        addSign,
        addPortal,
        addPointLight,
        addTrigger,
        addCollider
    };
}
