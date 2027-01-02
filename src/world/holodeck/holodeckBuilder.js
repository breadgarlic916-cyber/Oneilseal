/**
 * File: src/world/holodeck/holodeckBuilder.js
 * Clean Cartesian 3D Scene Builder for Holodeck Simulation Stages
 *
 * Provides crisp architectural primitives (floors, walls, ceilings, columns, glass,
 * luminous holodeck grid, floating spatial labels, glowing portals, lights, AABB colliders,
 * and invisible walk-through trigger zones) with automatic GPU resource cleanup.
 */

import * as THREE from 'three';
import {
    resolveHolodeckTextureSpec,
    getHolodeckTexture,
    applyWorldBoxUVs
} from './holodeckTextures.js';
import { EXTERIOR_NIGHT_UNIFORM } from '../cityBlocks/exteriors/builder.js';

// Global shared GPU material & sign-texture caches: prevents recreating & destroying
// identical materials and redrawing HTML5 `<canvas>` sign textures on every block stream!
const SHARED_MAT_CACHE = new Map();
const SHARED_SIGN_MAT_CACHE = new Map();
const MAX_SHARED_SIGN_CACHE = 256;
let NIGHT_LIT_TOWER_GLASS_MAT = null;

/**
 * Shared live night-reactive skyscraper curtain-wall glass material:
 *  - Daytime (`uNight = 0`): Crisp sky-tinted transparent architectural glass (`alpha = 0.24`).
 *  - Nighttime (`uNight = 1`): Outward-facing perimeter window faces illuminate ~68% of office bays
 *    in warm golden-amber / soft ivory light matching distant `extGlassMat` 1:1 (so skyscraper windows
 *    NEVER snap off when walking close!), while interior-facing panes stay clear when looking out!
 */
function getNightLitTowerGlassMat() {
    if (NIGHT_LIT_TOWER_GLASS_MAT) return NIGHT_LIT_TOWER_GLASS_MAT;
    NIGHT_LIT_TOWER_GLASS_MAT = new THREE.ShaderMaterial({
        uniforms: {
            uNight: EXTERIOR_NIGHT_UNIFORM
        },
        vertexShader: `
            #include <common>
            #include <logdepthbuf_pars_vertex>
            varying vec3 vLocalPos;
            varying vec3 vLocalNormal;
            varying vec2 vWinData;

            void main() {
                vLocalPos = position;
                vLocalNormal = normal;
                vWinData = uv;
                vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                gl_Position = projectionMatrix * mvPosition;
                #include <logdepthbuf_vertex>
            }
        `,
        fragmentShader: `
            #include <common>
            #include <logdepthbuf_pars_fragment>
            uniform float uNight;
            varying vec3 vLocalPos;
            varying vec3 vLocalNormal;
            varying vec2 vWinData;

            float hash21(vec2 p) {
                p = fract(p * vec2(234.34, 435.345));
                p += dot(p, p + 34.23);
                return fract(p.x * p.y);
            }

            void main() {
                float isOuter = step(0.5, vWinData.y);
                float isPaneMode = step(1.5, vWinData.y);
                float horiz = abs(vLocalNormal.x) > 0.5 ? vLocalPos.z : vLocalPos.x;
                float sideId = abs(vLocalNormal.x) > 0.5
                    ? (vLocalNormal.x > 0.0 ? 1.0 : 2.0)
                    : (vLocalNormal.z > 0.0 ? 3.0 : 4.0);
                vec2 cellCoord = vec2(horiz / 3.6, max(0.0, vLocalPos.y - 5.0) / 4.4);
                vec2 cellId = floor(cellCoord);
                vec2 cellUv = fract(cellCoord);

                float hLitGrid = hash21(cellId + vec2(vWinData.x * 97.3 + sideId * 17.1, 13.7));
                float hColGrid = hash21(cellId + vec2(29.1, vWinData.x * 61.9 + sideId * 11.3));
                float hLitPane = hash21(vec2(vWinData.x * 131.7 + 7.3, 19.4));
                float hColPane = hash21(vec2(41.9, vWinData.x * 89.3 + 5.1));

                float hLit = mix(hLitGrid, hLitPane, isPaneMode);
                float hCol = mix(hColGrid, hColPane, isPaneMode);
                float isLit = step(0.30, hLit);

                float paneVert = fract(max(0.0, vLocalPos.y - 5.0) / 3.6);
                vec3 warmRoom = mix(vec3(1.0, 0.78, 0.42), vec3(1.0, 0.93, 0.78), hCol);
                float grad = mix(0.74, 1.12, smoothstep(0.08, 0.88, mix(cellUv.y, paneVert, isPaneMode)));
                vec3 nightLitCol = warmRoom * grad;

                vec3 dayGlass = vec3(0.70, 0.86, 0.98);
                vec3 darkNightGlass = vec3(0.08, 0.14, 0.22);

                float litAmt = uNight * isLit * isOuter;
                vec3 baseGlass = mix(dayGlass, darkNightGlass, uNight * isOuter);
                vec3 col = mix(baseGlass, nightLitCol, litAmt);
                float alpha = mix(0.24, 0.88, litAmt);

                gl_FragColor = vec4(col, alpha);
                #include <logdepthbuf_fragment>
            }
        `,
        transparent: true,
        side: THREE.FrontSide,
        depthWrite: false
    });
    NIGHT_LIT_TOWER_GLASS_MAT.userData.shared = true;
    return NIGHT_LIT_TOWER_GLASS_MAT;
}

export function createHolodeckBuilder() {
    const group = new THREE.Group();
    const zones = new Map();
    let activeParent = group;
    let activeZoneName = 'root';
    let inPortalBuild = false;
    const colliders = [];
    const triggers = [];
    const doors = [];
    const moduleVolumes = [];
    const disposables = [];
    const virtualLights = [];
    const primitives = [];
    let baseFloorY = 0;

    /**
     * Route all meshes & lights created inside `fn` into a named visibility zone sub-group
     * so stages can cull entire vertical tiers (e.g., garage vs. Commons vs. house interiors)
     * in O(1) per frame with zero allocations.
     */
    const withZone = (zoneName, fn) => {
        let zGroup = zones.get(zoneName);
        if (!zGroup) {
            zGroup = new THREE.Group();
            zGroup.name = `zone_${zoneName}`;
            group.add(zGroup);
            zones.set(zoneName, zGroup);
        }
        const prev = activeParent;
        const prevZone = activeZoneName;
        activeParent = zGroup;
        activeZoneName = zoneName;
        try {
            fn(zGroup);
        } finally {
            activeParent = prev;
            activeZoneName = prevZone;
        }
        return zGroup;
    };

    const getMat = (color, opts = {}, texSpec = null) => {
        const texKind = texSpec ? texSpec.kind : '';
        const effColor = texSpec ? texSpec.tint : color;
        const effRough = opts.rough ?? (texSpec ? texSpec.rough : 0.78);
        const effMetal = opts.metal ?? (texSpec ? texSpec.metal : 0.06);
        const key = `${effColor}|${texKind}|${effRough}|${effMetal}|${opts.emissive ?? ''}|${opts.emissiveIntensity ?? 0}|${opts.opacity ?? 1}`;
        let mat = SHARED_MAT_CACHE.get(key);
        if (!mat) {
            const isTransparent = opts.opacity != null && opts.opacity < 1;
            const useFastLambert = !isTransparent && effRough >= 0.50 && effMetal <= 0.15;
            const params = {
                color: new THREE.Color(effColor)
            };
            if (!useFastLambert) {
                params.roughness = effRough;
                params.metalness = effMetal;
            }
            if (texKind) {
                const map = getHolodeckTexture(texKind);
                if (map) params.map = map;
            }
            if (opts.emissive) {
                params.emissive = new THREE.Color(opts.emissive);
                params.emissiveIntensity = opts.emissiveIntensity ?? 0.8;
            }
            if (isTransparent) {
                params.transparent = true;
                params.opacity = opts.opacity;
                params.depthWrite = false;
            }
            mat = useFastLambert
                ? new THREE.MeshLambertMaterial(params)
                : new THREE.MeshStandardMaterial(params);
            mat.userData.shared = true;
            SHARED_MAT_CACHE.set(key, mat);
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
        const cy = y0 + h * 0.5;
        const texSpec = (!opts.emissive && (opts.opacity == null || opts.opacity >= 1))
            ? resolveHolodeckTextureSpec(color, w, h, d)
            : null;
        if (texSpec) {
            applyWorldBoxUVs(geo, cx, cy, cz, w, h, d, texSpec.tileSize);
        }
        const mat = getMat(color, opts, texSpec);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(cx, cy, cz);
        activeParent.add(mesh);
        if (solid) {
            mesh.userData.collider = addCollider(cx - w * 0.5, cx + w * 0.5, y0, y0 + h, cz - d * 0.5, cz + d * 0.5);
        }
        if (!inPortalBuild && activeZoneName !== 'street_level') {
            primitives.push({
                kind: 'box', zone: activeZoneName, cx, y0, cz, w, h, d, color,
                isGlass: Boolean(opts.opacity != null && opts.opacity < 1),
                isEmissive: Boolean(opts.emissive && !(opts.opacity != null && opts.opacity < 1))
            });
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
        activeParent.add(mesh);
        if (solid) {
            addCollider(cx - radius, cx + radius, y0, y0 + h, cz - radius, cz + radius);
        }
        if (!inPortalBuild && activeZoneName !== 'street_level') {
            primitives.push({
                kind: 'cyl', zone: activeZoneName, cx, y0, cz, r: radius, h, color,
                isGlass: Boolean(opts.opacity != null && opts.opacity < 1),
                isEmissive: Boolean(opts.emissive && !(opts.opacity != null && opts.opacity < 1))
            });
        }
        return mesh;
    };

    /**
     * Add a translucent architectural glass pane.
     * Pass `{ nightLitTower: true }` for skyscraper perimeter curtain walls so exterior panes stay
     * warmly illuminated at night up close while remaining transparent when viewed from inside!
     */
    const addGlass = (cx, y0, cz, w, h, d, solid = true, tint = '#bae6fd', extraOpts = null) => {
        if (extraOpts && (extraOpts.nightLitTower || extraOpts.nightLit)) {
            const geo = trackGeo(new THREE.BoxGeometry(w, h, d));
            const cy = y0 + h * 0.5;
            // Encode static per-building/per-window seed in `uv.x` and exact outward-face mode in `uv.y`
            // (`0` = clear interior/edge, `1` = curtain-wall bay grid, `2` = whole cohesive room pane).
            const uvAttr = geo.attributes.uv;
            const normAttr = geo.attributes.normal;
            if (uvAttr && normAttr) {
                const seedInt = ((extraOpts.towerSeed ?? extraOpts.seed ?? 1) | 0);
                const isPane = extraOpts.nightLitMode === 'pane';
                const rawHash = isPane
                    ? (((seedInt * 73856093) ^ (Math.round(cx * 2) * 19349663) ^ (Math.round(y0 * 2) * 83492791) ^ (Math.round(cz * 2) * 2654435761)) >>> 0)
                    : ((seedInt * 2654435761) >>> 0);
                const seedFrac = (rawHash & 0xffffff) / 16777216;
                const hasOutDir = extraOpts.outNx != null || extraOpts.outNz != null;
                const outNx = extraOpts.outNx || 0;
                const outNz = extraOpts.outNz || 0;
                const outModeVal = isPane ? 2.0 : 1.0;
                for (let ui = 0; ui < uvAttr.count; ui++) {
                    const nx = normAttr.getX(ui);
                    const nz = normAttr.getZ(ui);
                    const isOut = hasOutDir
                        ? ((nx * outNx + nz * outNz) > 0.5)
                        : ((nx * cx + nz * cz) > 0.1);
                    uvAttr.setXY(ui, seedFrac, isOut ? outModeVal : 0.0);
                }
                uvAttr.needsUpdate = true;
            }
            const mat = getNightLitTowerGlassMat();
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.set(cx, cy, cz);
            activeParent.add(mesh);
            if (solid) {
                mesh.userData.collider = addCollider(cx - w * 0.5, cx + w * 0.5, y0, y0 + h, cz - d * 0.5, cz + d * 0.5);
            }
            if (!inPortalBuild && activeZoneName !== 'street_level') {
                primitives.push({
                    kind: 'box', zone: activeZoneName, cx, y0, cz, w, h, d, color: tint,
                    isGlass: true,
                    isEmissive: false
                });
            }
            return mesh;
        }
        return addBox(cx, y0, cz, w, h, d, tint, solid, {
            rough: 0.12,
            metal: 0.15,
            opacity: 0.34,
            emissive: '#0284c7',
            emissiveIntensity: 0.12
        });
    };

    /**
     * Build ONE continuous, mathematically mitered glass balustrade + bronze top handrail
     * along ANY 2D (`[x, z]`) or 3D (`[x, y, z]`) polyline (straight, 90° corners, smooth
     * curves, AND sloped stair-to-flat transitions) with ZERO internal end-cap polygons,
     * ZERO gaps, and ZERO double-opaque glass overlap at any joint!
     */
    const addGuardrailPath = (rawPts, yDefault = 0, height = 1.02, solid = true, opts = {}) => {
        if (!Array.isArray(rawPts) || rawPts.length < 2) return null;
        const pts = rawPts.map(p => (p.length >= 3
            ? { x: p[0], y: p[1], z: p[2] }
            : { x: p[0], y: yDefault, z: p[1] }));
        const n = pts.length;
        const tint = opts.tint || '#bae6fd';
        const railColor = opts.railColor || '#78350f';
        const railH = opts.railH ?? 0.06;

        // Horizontal segment unit normals in XZ (`left = (-dz, dx) / len`)
        const segN = [];
        for (let i = 0; i < n - 1; i++) {
            const dx = pts[i + 1].x - pts[i].x;
            const dz = pts[i + 1].z - pts[i].z;
            const len = Math.hypot(dx, dz) || 1;
            segN.push({ x: -dz / len, z: dx / len, len });
        }
        // Exact 2D XZ miter vectors at every vertex (supports open runs AND seamless closed loops!)
        const isClosed = n >= 4
            && Math.hypot(pts[0].x - pts[n - 1].x, pts[0].z - pts[n - 1].z) < 0.01
            && Math.abs(pts[0].y - pts[n - 1].y) < 0.01;
        const computeMiter = (a, b) => {
            let bx = a.x + b.x;
            let bz = a.z + b.z;
            const bl = Math.hypot(bx, bz);
            if (bl < 1e-4) return { x: b.x, z: b.z };
            bx /= bl;
            bz /= bl;
            const dot = Math.max(0.45, bx * b.x + bz * b.z);
            const scale = Math.min(2.2, 1 / dot);
            return { x: bx * scale, z: bz * scale };
        };
        const miters = [];
        for (let i = 0; i < n; i++) {
            if (i === 0) {
                miters.push(isClosed ? computeMiter(segN[n - 2], segN[0]) : { x: segN[0].x, z: segN[0].z });
            } else if (i === n - 1) {
                miters.push(isClosed ? computeMiter(segN[n - 2], segN[0]) : { x: segN[n - 2].x, z: segN[n - 2].z });
            } else {
                miters.push(computeMiter(segN[i - 1], segN[i]));
            }
        }

        const buildSweptRibbon = (halfT, yOffBot, yOffTop, includeTop, includeBot, maxTopY = Infinity, skipAtMax = false) => {
            const positions = [];
            const pushQuad = (a, b, c, d) => {
                positions.push(
                    a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2],
                    a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2]
                );
            };
            const Lbot = [], Rbot = [], Ltop = [], Rtop = [];
            const clamped = [];
            for (let i = 0; i < n; i++) {
                const p = pts[i];
                const m = miters[i];
                const lx = p.x + m.x * halfT, lz = p.z + m.z * halfT;
                const rx = p.x - m.x * halfT, rz = p.z - m.z * halfT;
                const yb = Math.min(p.y + yOffBot, maxTopY);
                const yt = Math.min(p.y + yOffTop, maxTopY);
                clamped.push(p.y + yOffBot >= maxTopY - 0.005);
                Lbot.push([lx, yb, lz]);
                Rbot.push([rx, yb, rz]);
                Ltop.push([lx, yt, lz]);
                Rtop.push([rx, yt, rz]);
            }
            for (let i = 0; i < n - 1; i++) {
                if (skipAtMax && (clamped[i] || clamped[i + 1])) continue;
                // Outward-wound left wall (+M side) & right wall (-M side)
                pushQuad(Lbot[i], Lbot[i + 1], Ltop[i + 1], Ltop[i]);
                pushQuad(Rbot[i + 1], Rbot[i], Rtop[i], Rtop[i + 1]);
                if (includeTop) pushQuad(Ltop[i], Ltop[i + 1], Rtop[i + 1], Rtop[i]);
                if (includeBot) pushQuad(Rbot[i], Rbot[i + 1], Lbot[i + 1], Lbot[i]);
            }
            // End caps ONLY on open paths (closed loops have ZERO end-cap polygons!)
            if (!isClosed) {
                if (!(skipAtMax && clamped[0])) pushQuad(Rbot[0], Lbot[0], Ltop[0], Rtop[0]);
                if (!(skipAtMax && clamped[n - 1])) pushQuad(Lbot[n - 1], Rbot[n - 1], Rtop[n - 1], Ltop[n - 1]);
            }

            const geo = trackGeo(new THREE.BufferGeometry());
            geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
            geo.computeVertexNormals();
            return geo;
        };

        // 1) Unified seamless glass sheet (0.08 m thick, optional maxTopY ceiling clamp to prevent upper-rail overlap!)
        const maxTopY = opts.maxTopY ?? Infinity;
        const glassGeo = buildSweptRibbon(0.04, 0, height, false, true, maxTopY, false);
        const glassMat = getMat(tint, { rough: 0.12, metal: 0.15, opacity: 0.34, emissive: '#0284c7', emissiveIntensity: 0.12 });
        const glassMesh = new THREE.Mesh(glassGeo, glassMat);
        activeParent.add(glassMesh);

        // 2) Unified continuous mitered bronze handrail (`0.11 × 0.06 m`, stops cleanly at maxTopY ceiling underside!)
        const railGeo = buildSweptRibbon(0.055, height, height + railH, true, true, maxTopY + railH, maxTopY < Infinity);
        const railMat = getMat(railColor);
        const railMesh = new THREE.Mesh(railGeo, railMat);
        activeParent.add(railMesh);

        // 3) Safety AABB colliders for BOTH horizontal AND sloped stair guardrail segments (`INT-02`)
        if (solid) {
            for (let i = 0; i < n - 1; i++) {
                const a = pts[i], b = pts[i + 1];
                const dx = Math.abs(b.x - a.x);
                const dz = Math.abs(b.z - a.z);
                const dy = Math.abs(b.y - a.y);

                if (dy > 0.05) {
                    // Sloped stair guardrail: stepped solid AABB slices along the incline so the player
                    // can NEVER walk sideways through a stair rail or wedge underneath an upper floor slab!
                    const hLen = Math.hypot(b.x - a.x, b.z - a.z);
                    const slices = Math.max(4, Math.ceil(hLen / 0.45));
                    for (let s = 0; s < slices; s++) {
                        const t0 = s / slices;
                        const t1 = (s + 1) / slices;
                        const sx0 = a.x + (b.x - a.x) * t0;
                        const sy0 = a.y + (b.y - a.y) * t0;
                        const sz0 = a.z + (b.z - a.z) * t0;
                        const sx1 = a.x + (b.x - a.x) * t1;
                        const sy1 = a.y + (b.y - a.y) * t1;
                        const sz1 = a.z + (b.z - a.z) * t1;
                        addCollider(
                            Math.min(sx0, sx1) - 0.09,
                            Math.max(sx0, sx1) + 0.09,
                            Math.min(sy0, sy1) - 0.12,
                            Math.max(sy0, sy1) + height + 0.12,
                            Math.min(sz0, sz1) - 0.04,
                            Math.max(sz0, sz1) + 0.04
                        );
                    }
                    continue;
                }

                if (dx > 0.05 && dz > 0.05) continue; // diagonal/curved horizontal segments handled explicitly if needed
                const x0 = Math.min(a.x, b.x) - (dx < 0.05 ? 0.04 : 0);
                const x1 = Math.max(a.x, b.x) + (dx < 0.05 ? 0.04 : 0);
                const z0 = Math.min(a.z, b.z) - (dz < 0.05 ? 0.04 : 0);
                const z1 = Math.max(a.z, b.z) + (dz < 0.05 ? 0.04 : 0);
                addCollider(x0, x1, a.y, a.y + height, z0, z1);
            }
        }
        return glassMesh;
    };

    /**
     * Convenience wrapper for a standalone sloped stair guardrail (delegates cleanly to addGuardrailPath).
     */
    const addStairRail = (x0, y0, z0, x1, y1, z1, height = 1.02, tint = '#bae6fd', railColor = '#78350f') => {
        return addGuardrailPath([[x0, y0, z0], [x1, y1, z1]], y0, height, false, { tint, railColor });
    };

    /**
     * Add a crisp luminous Holodeck architectural floor grid (`y = y0`).
     */
    const addHolodeckFloor = (size = 64, y0 = 0, bgCol = '#0b1220', lineCol = '#38bdf8') => {
        baseFloorY = y0;
        const geo = trackGeo(new THREE.PlaneGeometry(size, size));
        const mat = getMat(bgCol, { rough: 0.85, metal: 0.1 });
        const floor = new THREE.Mesh(geo, mat);
        floor.userData.isHolodeckFloor = true;
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = y0;
        group.add(floor);

        const grid = new THREE.GridHelper(size, Math.round(size / 2), lineCol, '#1e3a5f');
        grid.userData.isHolodeckFloor = true;
        grid.position.y = y0 + 0.008;
        if (grid.geometry) disposables.push(grid.geometry);
        if (Array.isArray(grid.material)) grid.material.forEach(m => disposables.push(m));
        else if (grid.material) disposables.push(grid.material);
        group.add(grid);
    };

    /**
     * Add a crisp canvas-textured architectural sign/plaque facing `(nx, nz)`.
     * Automatically matches canvas aspect ratio to `w / h` and dynamically scales/wraps text
     * via `measureText()` so characters NEVER stretch or clip off the left/right edges.
     */
    const addSign = (cx, cy, cz, w, h, nx, nz, title, subtitle = '', accent = '#38bdf8', bg = '#0f172a') => {
        if (typeof document === 'undefined') return null;
        const aspect = Math.max(2.0, Math.min(8.5, w / Math.max(0.2, h)));
        const signKey = `${aspect.toFixed(2)}|${title}|${subtitle}|${accent}|${bg}`;
        let mat = SHARED_SIGN_MAT_CACHE.get(signKey);
        if (!mat) {
            const cvsH = 256;
            const cvsW = Math.round(cvsH * aspect);
            const cvs = document.createElement('canvas');
            cvs.width = cvsW;
            cvs.height = cvsH;
            const ctx = cvs.getContext('2d');
            if (!ctx) return null;

            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, cvsW, cvsH);
            ctx.strokeStyle = accent;
            ctx.lineWidth = 8;
            ctx.strokeRect(10, 10, cvsW - 20, cvsH - 20);

            const padX = Math.max(38, Math.round(cvsW * 0.045));
            const maxW = cvsW - padX * 2;
            const cxCvs = cvsW * 0.5;

            const fitFont = (text, weight, family, startPx, minPx) => {
                let sz = startPx;
                while (sz > minPx) {
                    ctx.font = `${weight} ${sz}px ${family}`;
                    if (ctx.measureText(text).width <= maxW) break;
                    sz -= 2;
                }
                ctx.font = `${weight} ${sz}px ${family}`;
                return sz;
            };

            const splitBalanced = (text) => {
                // Prefer splitting near the middle on a bullet separator (` • `) if present, else space
                const mid = text.length * 0.5;
                let bestIdx = -1;
                let bestDist = Infinity;
                let sepLen = 1;
                for (let i = 0; i < text.length; i++) {
                    if (text.slice(i, i + 3) === ' • ') {
                        const d = Math.abs(i - mid);
                        if (d < bestDist) { bestDist = d; bestIdx = i; sepLen = 3; }
                    }
                }
                if (bestIdx === -1) {
                    for (let i = 0; i < text.length; i++) {
                        if (text[i] === ' ') {
                            const d = Math.abs(i - mid);
                            if (d < bestDist) { bestDist = d; bestIdx = i; sepLen = 1; }
                        }
                    }
                }
                if (bestIdx === -1) return [text];
                return [text.slice(0, bestIdx).trim(), text.slice(bestIdx + sepLen).trim()];
            };

            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            // Decide if subtitle wants 2 crisp lines so it stays large and super legible
            let subLines = [];
            if (subtitle) {
                ctx.font = '600 32px monospace';
                if (ctx.measureText(subtitle).width > maxW * 1.18 && subtitle.length > 26) {
                    subLines = splitBalanced(subtitle);
                } else {
                    subLines = [subtitle];
                }
            }

            // Draw Title (auto-fitted, zero clipping)
            ctx.fillStyle = '#f8fafc';
            fitFont(title, 'bold', 'Inter, system-ui, sans-serif', subLines.length > 1 ? 60 : 66, 24);
            const titleY = !subtitle ? 128 : (subLines.length > 1 ? 74 : 94);
            ctx.fillText(title, cxCvs, titleY, maxW);

            // Draw Subtitle (1 or 2 auto-fitted lines, zero clipping)
            if (subLines.length === 1) {
                ctx.fillStyle = accent;
                fitFont(subLines[0], '600', 'monospace', 36, 18);
                ctx.fillText(subLines[0], cxCvs, 174, maxW);
            } else if (subLines.length === 2) {
                ctx.fillStyle = accent;
                const s0 = fitFont(subLines[0], '600', 'monospace', 32, 16);
                const s1 = fitFont(subLines[1], '600', 'monospace', 32, 16);
                const unifiedSz = Math.min(s0, s1);
                ctx.font = `600 ${unifiedSz}px monospace`;
                ctx.fillText(subLines[0], cxCvs, 152, maxW);
                ctx.fillText(subLines[1], cxCvs, 196, maxW);
            }

            const tex = new THREE.CanvasTexture(cvs);
            tex.anisotropy = 4;
            mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
            if (SHARED_SIGN_MAT_CACHE.size < MAX_SHARED_SIGN_CACHE) {
                mat.userData.shared = true;
                SHARED_SIGN_MAT_CACHE.set(signKey, mat);
            } else {
                disposables.push(tex, mat);
            }
        }

        const geo = trackGeo(new THREE.PlaneGeometry(w, h));
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(cx, cy, cz);
        mesh.rotation.y = Math.atan2(nx, nz);
        activeParent.add(mesh);
        return mesh;
    };

    /**
     * Add a glowing holographic Module Transition Portal ring on the floor.
     */
    const addPortal = (cx, y0, cz, label, color = '#22d3ee', signNx = 0, signNz = 1) => {
        const pGrp = new THREE.Group();
        pGrp.userData.isHolodeckPortal = true;
        activeParent.add(pGrp);
        const prevParent = activeParent;
        activeParent = pGrp;
        inPortalBuild = true;
        try {
            addCyl(cx, y0, cz, 1.25, 0.06, '#0f172a', false, { rough: 0.4, metal: 0.5 });
            const ringGeo = trackGeo(new THREE.TorusGeometry(1.12, 0.06, 12, 36));
            const ringMat = getMat(color, { emissive: color, emissiveIntensity: 1.4, rough: 0.2 });
            const ring = new THREE.Mesh(ringGeo, ringMat);
            ring.rotation.x = Math.PI / 2;
            ring.position.set(cx, y0 + 0.08, cz);
            activeParent.add(ring);

            // Translucent vertical shimmer beacon cylinder
            addCyl(cx, y0 + 0.06, cz, 0.96, 2.5, color, false, {
                emissive: color,
                emissiveIntensity: 0.65,
                opacity: 0.16,
                rough: 0.2
            }, 24);

            if (label) {
                addSign(cx, y0 + 2.85, cz, 2.5, 0.58, signNx, signNz, label, 'WALK IN TO CONTINUE', color);
            }
        } finally {
            inPortalBuild = false;
            activeParent = prevParent;
        }
    };

    /**
     * Register a virtual PointLight managed by HolodeckEngine's fixed-slot 4-light GPU pool (`PERF-05`).
     * Eliminates GLSL shader recompilations on zone toggles and caps per-pixel light loops to O(1)!
     */
    const addPointLight = (x, y, z, color = 0xffffff, intensity = 1.2, distance = 18) => {
        const vl = {
            x,
            y,
            z,
            color: new THREE.Color(color),
            intensity: intensity * 0.52,
            distance,
            parent: activeParent
        };
        virtualLights.push(vl);
        return vl;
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

    /**
     * Merge static axis-aligned meshes sharing the exact same material inside each visibility zone
     * (and root group) into single batched draw calls — covers opaque boxes, UV-less handrail ribbons,
     * AND depthWrite-false translucent glass panes (`PERF-05`)!
     */
    const optimizeStaticZones = () => {
        const mergeInParent = (parent) => {
            const buckets = new Map();
            for (const ch of parent.children) {
                if (!ch.isMesh || !ch.geometry || !ch.material || Array.isArray(ch.material)) continue;
                if (ch.material.transparent && ch.material.depthWrite !== false) continue;
                if (ch.rotation.x !== 0 || ch.rotation.y !== 0 || ch.rotation.z !== 0) continue;
                if (ch.scale.x !== 1 || ch.scale.y !== 1 || ch.scale.z !== 1) continue;
                const a = ch.geometry.attributes;
                if (!a || !a.position || !a.normal) continue;
                const hasUv = Boolean(a.uv);
                let subMap = buckets.get(ch.material);
                if (!subMap) {
                    subMap = { uv: [], noUv: [] };
                    buckets.set(ch.material, subMap);
                }
                (hasUv ? subMap.uv : subMap.noUv).push(ch);
            }
            for (const [mat, subMap] of buckets.entries()) {
                for (const [withUv, list] of [[true, subMap.uv], [false, subMap.noUv]]) {
                    if (list.length < 2) continue;
                    let totalVerts = 0;
                    for (const m of list) {
                        const idx = m.geometry.index;
                        totalVerts += idx ? idx.count : m.geometry.attributes.position.count;
                    }
                    const posArr = new Float32Array(totalVerts * 3);
                    const normArr = new Float32Array(totalVerts * 3);
                    const uvArr = withUv ? new Float32Array(totalVerts * 2) : null;
                    let vOff = 0;
                    for (const m of list) {
                        const g = m.geometry;
                        const pAttr = g.attributes.position;
                        const nAttr = g.attributes.normal;
                        const uAttr = withUv ? g.attributes.uv : null;
                        const idx = g.index;
                        const ox = m.position.x, oy = m.position.y, oz = m.position.z;
                        const count = idx ? idx.count : pAttr.count;
                        for (let i = 0; i < count; i++) {
                            const vi = idx ? idx.getX(i) : i;
                            const p3 = vOff * 3;
                            posArr[p3]     = pAttr.getX(vi) + ox;
                            posArr[p3 + 1] = pAttr.getY(vi) + oy;
                            posArr[p3 + 2] = pAttr.getZ(vi) + oz;
                            normArr[p3]     = nAttr.getX(vi);
                            normArr[p3 + 1] = nAttr.getY(vi);
                            normArr[p3 + 2] = nAttr.getZ(vi);
                            if (withUv) {
                                const p2 = vOff * 2;
                                uvArr[p2]     = uAttr.getX(vi);
                                uvArr[p2 + 1] = uAttr.getY(vi);
                            }
                            vOff++;
                        }
                        parent.remove(m);
                        g.dispose();
                    }
                    const merged = trackGeo(new THREE.BufferGeometry());
                    merged.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
                    merged.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
                    if (withUv) merged.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
                    merged.computeBoundingSphere();
                    const batchMesh = new THREE.Mesh(merged, mat);
                    batchMesh.frustumCulled = false;
                    parent.add(batchMesh);
                }
            }
        };
        mergeInParent(group);
        for (const zGroup of zones.values()) {
            mergeInParent(zGroup);
        }
    };

    /**
     * Add a framed, hinged swinging interior door inside a wall cutout opening (`x, y0, z`).
     * The door leaf & handle sit inside a `THREE.Group` pivot so live Overwalk City can swing it
     * interactively via `[E]` while `optimizeStaticZones()` keeps the pivot untouched!
     */
    const addSwingDoor = ({
        x, y0, z,
        width = 1.30, height = 2.35, wallThick = 0.14,
        alongX = true, swingSign = 1,
        label = 'Bedroom Door',
        leafColor = '#8b5e3c', frameColor = '#5c4028', handleColor = '#d4af37',
        slotId = null, moduleId = null
    }) => {
        const frameT = 0.055;
        const frameD = wallThick + 0.04;
        const eps = 0.003;
        const innerW = Math.max(0.50, width - frameT * 2 - eps * 2);
        const innerH = Math.max(1.80, height - frameT - eps);
        const leafClearY = 0.032; // Clears +31 mm hardwood flooring cleanly (zero z-fighting!)
        const leafW = innerW - 0.016;
        const leafH = innerH - leafClearY - 0.012;
        const leafThick = 0.052;

        // 3-piece interior wood door casing strictly inside the opening (0 wall face overlap!)
        if (alongX) {
            const jOff = width * 0.5 - frameT * 0.5 - eps;
            addBox(x - jOff, y0 + leafClearY, z, frameT, height - leafClearY - eps, frameD, frameColor, false);
            addBox(x + jOff, y0 + leafClearY, z, frameT, height - leafClearY - eps, frameD, frameColor, false);
            addBox(x, y0 + height - frameT - eps, z, innerW, frameT, frameD, frameColor, false);
        } else {
            const jOff = width * 0.5 - frameT * 0.5 - eps;
            addBox(x, y0 + leafClearY, z - jOff, frameD, height - leafClearY - eps, frameT, frameColor, false);
            addBox(x, y0 + leafClearY, z + jOff, frameD, height - leafClearY - eps, frameT, frameColor, false);
            addBox(x, y0 + height - frameT - eps, z, frameD, frameT, innerW, frameColor, false);
        }

        // Hinged door leaf + dual-sided recessed brass lever handle
        const pivot = new THREE.Group();
        pivot.name = `door_pivot_${slotId || 'room'}`;
        const leafMat = getMat(leafColor, { rough: 0.72, metal: 0.06, textureSpec: false });
        const handleMat = getMat(handleColor, { rough: 0.28, metal: 0.78, textureSpec: false });
        const leafGeo = trackGeo(new THREE.BoxGeometry(
            alongX ? leafW : leafThick,
            leafH,
            alongX ? leafThick : leafW
        ));
        const leafMesh = new THREE.Mesh(leafGeo, leafMat);
        leafMesh.frustumCulled = false;

        const handleGeo = trackGeo(new THREE.BoxGeometry(
            alongX ? 0.14 : (leafThick + 0.08),
            0.045,
            alongX ? (leafThick + 0.08) : 0.14
        ));
        const handleMesh = new THREE.Mesh(handleGeo, handleMat);
        handleMesh.frustumCulled = false;

        if (alongX) {
            pivot.position.set(x - leafW * 0.5, y0 + leafClearY, z);
            leafMesh.position.set(leafW * 0.5, leafH * 0.5, 0);
            handleMesh.position.set(leafW - 0.16, 0.98, 0);
        } else {
            pivot.position.set(x, y0 + leafClearY, z - leafW * 0.5);
            leafMesh.position.set(0, leafH * 0.5, leafW * 0.5);
            handleMesh.position.set(0, 0.98, leafW - 0.16);
        }
        pivot.add(leafMesh, handleMesh);
        activeParent.add(pivot);

        doors.push({
            lx: x,
            lz: z,
            y0,
            width,
            height,
            wallThick,
            alongX,
            swingSign,
            isExterior: Boolean(slotId === 'front_door'),
            label,
            pivot,
            slotId,
            moduleId
        });
        return pivot;
    };

    /**
     * Add a functional roll-up sectional overhead garage door (animates smoothly upward in
     * `interiors.js` via `isOverhead`, `overheadBaseY`, and `overheadTravel` with dynamic collision).
     */
    const addOverheadDoor = ({
        x, y0, z, width = 8.62, height = 3.24, thickness = 0.16, alongX = true,
        label = 'Garage Door', panelColor = '#1e293b', ribColor = '#475569',
        slotId = 'garage_bay', moduleId = null
    }) => {
        const pivot = new THREE.Group();
        pivot.name = `overhead_door_${slotId || 'garage'}`;
        pivot.position.set(x, y0, z);

        const bodyMat = getMat(panelColor, { rough: 0.58, metal: 0.24, textureSpec: false });
        const ribMat  = getMat(ribColor,   { rough: 0.48, metal: 0.35, textureSpec: false });
        const winMat  = getMat('#64748b',  { rough: 0.22, metal: 0.45, textureSpec: false });

        const bodyGeo = trackGeo(new THREE.BoxGeometry(
            alongX ? width : thickness,
            height,
            alongX ? thickness : width
        ));
        const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
        bodyMesh.position.set(0, height * 0.5, 0);
        bodyMesh.frustumCulled = false;
        pivot.add(bodyMesh);

        // Horizontal sectional panel ribs on both exterior & interior faces (zero z-fighting!)
        const ribGeo = trackGeo(new THREE.BoxGeometry(
            alongX ? (width - 0.18) : (thickness + 0.04),
            0.055,
            alongX ? (thickness + 0.04) : (width - 0.18)
        ));
        for (let ry = 0.54; ry < height - 0.30; ry += 0.54) {
            const rib = new THREE.Mesh(ribGeo, ribMat);
            rib.position.set(0, ry, 0);
            rib.frustumCulled = false;
            pivot.add(rib);
        }

        // Upper frosted glass transom lites along the top panel section
        const liteCount = Math.max(2, Math.floor(width / 1.55));
        const liteW = (width - 0.60) / liteCount - 0.16;
        const liteGeo = trackGeo(new THREE.BoxGeometry(
            alongX ? liteW : (thickness + 0.03),
            0.34,
            alongX ? (thickness + 0.03) : liteW
        ));
        for (let li = 0; li < liteCount; li++) {
            const u = -width * 0.5 + 0.30 + (li + 0.5) * ((width - 0.60) / liteCount);
            const lite = new THREE.Mesh(liteGeo, winMat);
            lite.position.set(alongX ? u : 0, height - 0.36, alongX ? 0 : u);
            lite.frustumCulled = false;
            pivot.add(lite);
        }

        activeParent.add(pivot);
        doors.push({
            lx: x,
            lz: z,
            y0,
            width,
            height,
            wallThick: thickness + 0.10,
            alongX,
            swingSign: 1,
            isOverhead: true,
            overheadBaseY: y0,
            overheadTravel: Math.max(0.5, height - 0.24),
            isExterior: true,
            label,
            pivot,
            slotId,
            moduleId
        });
        return pivot;
    };

    /**
     * Add a smooth, solid 6-face sloped architectural ramp running along the Z axis
     * (`zStart` at `yStart` -> `zEnd` at `yEnd`, bottom seated flush at `yBase`), with
     * analytical outward normals, world-space tile UVs (zero step seams!), and fine
     * micro-stepped AABB colliders for buttery-smooth walking & riding.
     */
    const addRampZ = ({
        cx, width, zStart, zEnd, yStart, yEnd,
        yBase = Math.min(yStart, yEnd),
        color = '#d6cfc2',
        solid = true,
        colliderSteps = 32
    }) => {
        const x0 = cx - width * 0.5;
        const x1 = cx + width * 0.5;
        const za = Math.min(zStart, zEnd);
        const zb = Math.max(zStart, zEnd);
        const ya = zStart <= zEnd ? yStart : yEnd;
        const yb = zStart <= zEnd ? yEnd : yStart;
        const dz = zb - za;
        const dy = yb - ya;
        const maxH = Math.max(0.05, Math.max(ya, yb) - yBase);
        const texSpec = resolveHolodeckTextureSpec(color, width, maxH, dz);
        const tile = texSpec ? texSpec.tileSize : 3.0;

        const B00 = [x0, yBase, za], B10 = [x1, yBase, za];
        const B11 = [x1, yBase, zb], B01 = [x0, yBase, zb];
        const T00 = [x0, ya, za],    T10 = [x1, ya, za];
        const T11 = [x1, yb, zb],    T01 = [x0, yb, zb];

        const pos = [];
        const norm = [];
        const uv = [];
        const pushTri = (a, b, c, nx, ny, nz, uvA, uvB, uvC) => {
            pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
            norm.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
            uv.push(uvA[0], uvA[1], uvB[0], uvB[1], uvC[0], uvC[1]);
        };
        const pushQuad = (a, b, c, d, nx, ny, nz, uvA, uvB, uvC, uvD) => {
            pushTri(a, b, c, nx, ny, nz, uvA, uvB, uvC);
            pushTri(a, c, d, nx, ny, nz, uvA, uvC, uvD);
        };

        // 1. Top sloped walking deck (outward normal points +Y & downhill)
        const slopeLen = Math.hypot(dz, dy);
        const tNy = dz / Math.max(1e-6, slopeLen);
        const tNz = -dy / Math.max(1e-6, slopeLen);
        pushQuad(
            T00, T01, T11, T10, 0, tNy, tNz,
            [x0 / tile, 0], [x0 / tile, slopeLen / tile], [x1 / tile, slopeLen / tile], [x1 / tile, 0]
        );

        // 2. Bottom base face (-Y)
        pushQuad(
            B00, B10, B11, B01, 0, -1, 0,
            [x0 / tile, za / tile], [x1 / tile, za / tile], [x1 / tile, zb / tile], [x0 / tile, zb / tile]
        );

        // 3. West side face (x = x0, -X) — skip degenerate triangle at zero-height toe
        if (yb > yBase + 1e-4) {
            pushTri(B00, B01, T01, -1, 0, 0, [za / tile, yBase / tile], [zb / tile, yBase / tile], [zb / tile, yb / tile]);
        }
        if (ya > yBase + 1e-4) {
            pushTri(B00, T01, T00, -1, 0, 0, [za / tile, yBase / tile], [zb / tile, yb / tile], [za / tile, ya / tile]);
        }

        // 4. East side face (x = x1, +X)
        if (ya > yBase + 1e-4) {
            pushTri(B11, B10, T10, 1, 0, 0, [zb / tile, yBase / tile], [za / tile, yBase / tile], [za / tile, ya / tile]);
        }
        if (yb > yBase + 1e-4) {
            pushTri(B11, T10, T11, 1, 0, 0, [zb / tile, yBase / tile], [za / tile, ya / tile], [zb / tile, yb / tile]);
        }

        // 5. Vertical end abutment faces (-Z at za, +Z at zb) where height > 0
        if (ya > yBase + 1e-4) {
            pushQuad(
                B10, B00, T00, T10, 0, 0, -1,
                [x1 / tile, yBase / tile], [x0 / tile, yBase / tile], [x0 / tile, ya / tile], [x1 / tile, ya / tile]
            );
        }
        if (yb > yBase + 1e-4) {
            pushQuad(
                B01, B11, T11, T01, 0, 0, 1,
                [x0 / tile, yBase / tile], [x1 / tile, yBase / tile], [x1 / tile, yb / tile], [x0 / tile, yb / tile]
            );
        }

        const geo = trackGeo(new THREE.BufferGeometry());
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        geo.computeBoundingSphere();

        const mat = getMat(color, {}, texSpec);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.frustumCulled = false;
        activeParent.add(mesh);

        // Smooth micro-stepped invisible AABB colliders along the exact ramp slope
        if (solid) {
            const steps = Math.max(8, colliderSteps);
            for (let s = 0; s < steps; s++) {
                const z0s = zStart + (s / steps) * (zEnd - zStart);
                const z1s = zStart + ((s + 1) / steps) * (zEnd - zStart);
                const topYs = yStart + ((s + 1) / steps) * (yEnd - yStart);
                addCollider(x0, x1, yBase, topYs, z0s, z1s);
            }
        }

        // True sloped distant-shell (> 48 m) ramp primitive (rendered as 1 instanced wedge per ramp!)
        if (!inPortalBuild && activeZoneName !== 'street_level') {
            primitives.push({
                kind: 'rampZ',
                zone: activeZoneName,
                cx,
                cz: (za + zb) * 0.5,
                y0: yBase,
                w: width,
                h: maxH,
                d: dz,
                zStart,
                zEnd,
                yStart,
                yEnd,
                yBase,
                color,
                isGlass: false,
                isEmissive: false
            });
        }

        return mesh;
    };

    /**
     * Register a 3D architectural module bounding volume (used by Module Explore outlines & HUD).
     */
    const addModuleVolume = ({ key, id, slotId, houseKey, moduleId, isEmpty = false, defaultHouseModuleId = null, label, tier = 'room', parentId = null, x0, x1, y0, y1, z0, z1 }) => {
        const vol = {
            key: key || `${parentId ? parentId + ':' : ''}${id || moduleId}`,
            id: id || moduleId,
            slotId: slotId || id || moduleId,
            houseKey: houseKey || parentId || id,
            moduleId: moduleId != null ? moduleId : null,
            isEmpty: Boolean(isEmpty),
            defaultHouseModuleId,
            label: label || id || moduleId,
            tier,
            parentId,
            x0: Math.min(x0, x1),
            x1: Math.max(x0, x1),
            y0: Math.min(y0, y1),
            y1: Math.max(y0, y1),
            z0: Math.min(z0, z1),
            z1: Math.max(z0, z1)
        };
        moduleVolumes.push(vol);
        return vol;
    };

    return {
        get baseFloorY() { return baseFloorY; },
        group,
        zones,
        withZone,
        optimizeStaticZones,
        colliders,
        triggers,
        doors,
        moduleVolumes,
        disposables,
        virtualLights,
        primitives,
        addBox,
        addRampZ,
        addCyl,
        addGlass,
        addSwingDoor,
        addOverheadDoor,
        addModuleVolume,
        addGuardrailPath,
        addStairRail,
        addHolodeckFloor,
        addSign,
        addPortal,
        addPointLight,
        addTrigger,
        addCollider
    };
}
