/**
 * File: src/world/cityBlocks/exteriors/builder.js
 * City-Wide Instanced Architectural Exterior Shell Compiler
 *
 * Renders the TRUE exterior architecture of every building inside a streamed city
 * (recessed windows, frames, glass-railed balconies, sky-reflecting skyscraper curtain walls,
 * raised civic terraces, stairs, ramps, canopies & loading docks) WITHOUT building any
 * interior walls, interior doors, rooms, furniture, or interior physics until you walk within 48 m.
 *
 * Batches the entire city into ~7 InstancedMesh draw calls while recording per-building
 * `[bucket, start, end]` ranges so `runtime/pool.js` swaps seamlessly into walk-in interiors.
 */

import * as THREE from 'three';
import { CONFIG } from '../../../config.js';
import { getInteriorMaterials } from '../../interiors/builder/materials.js';

const TMP_OBJ = new THREE.Object3D();
const TMP_COL = new THREE.Color();
const TMP_MAT_LOCAL = new THREE.Matrix4();
const TMP_MAT_FINAL = new THREE.Matrix4();
const TMP_POS = new THREE.Vector3();
const TMP_SCALE = new THREE.Vector3();
const TMP_EULER_LOC = new THREE.Euler(0, 0, 0, 'XYZ');
const TMP_QUAT_LOC = new THREE.Quaternion();
const UNIT_SCALE = new THREE.Vector3(1, 1, 1);

let extAssets = null;

/**
 * Shared live night-glow factor (`0.0` daytime -> `1.0` nighttime), synced every frame by
 * `cylinder.js` via `updateExteriorBackingNightGlow(lightBoost)` so BOTH distant instanced
 * exterior windows AND close-up streamed-in skyscraper curtain walls stay lit seamlessly!
 */
export const EXTERIOR_NIGHT_UNIFORM = { value: 0.0 };

/**
 * Lightweight custom GLSL exterior window shader (zero PointLight loop overhead!):
 *  - Daytime (`uNight = 0`): Crisp clear sky-tinted glass (`alpha = 0.22`) — completely open,
 *    zero window blocking so buildings look clean and architectural from outside.
 *  - Nighttime (`uNight = 1`): Smoothly illuminates ~68% of room cells in organically varied
 *    warm golden-amber, soft incandescent, and ivory interior glow so the entire city sparkles!
 */
function createExteriorWindowMaterial() {
    return new THREE.ShaderMaterial({
        uniforms: {
            uNight: EXTERIOR_NIGHT_UNIFORM
        },
        vertexShader: `
            #include <common>
            #include <logdepthbuf_pars_vertex>
            varying vec2 vUv;
            varying vec2 vWinSize;
            varying float vInstSeed;

            void main() {
                vUv = uv;
                vec4 localPos = vec4(position, 1.0);
                vWinSize = vec2(2.0, 1.5);
                vInstSeed = 0.0;

                #ifdef USE_INSTANCING
                    localPos = instanceMatrix * localPos;
                    float sx = length(instanceMatrix[0].xyz);
                    float sy = length(instanceMatrix[1].xyz);
                    float sz = length(instanceMatrix[2].xyz);
                    vWinSize = vec2(max(sx, sz), sy);
                    vInstSeed = fract(sin(dot(instanceMatrix[3].xyz, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
                #endif

                vec4 mvPosition = viewMatrix * modelMatrix * localPos;
                gl_Position = projectionMatrix * mvPosition;
                #include <logdepthbuf_vertex>
            }
        `,
        fragmentShader: `
            #include <common>
            #include <logdepthbuf_pars_fragment>
            uniform float uNight;
            varying vec2 vUv;
            varying vec2 vWinSize;
            varying float vInstSeed;

            float hash21(vec2 p) {
                p = fract(p * vec2(234.34, 435.345));
                p += dot(p, p + 34.23);
                return fract(p.x * p.y);
            }

            void main() {
                vec2 cells = max(vec2(1.0), floor(vWinSize / vec2(3.6, 3.35) + 0.35));
                vec2 cellCoord = vUv * cells;
                vec2 cellId = floor(cellCoord);
                vec2 cellUv = fract(cellCoord);

                float hLit = hash21(cellId + vec2(vInstSeed * 97.3, 13.7));
                float hCol = hash21(cellId + vec2(29.1, vInstSeed * 61.9));
                float isLit = step(0.32, hLit);

                vec3 warmRoom = mix(vec3(1.0, 0.78, 0.42), vec3(1.0, 0.93, 0.78), hCol);
                float grad = mix(0.72, 1.12, smoothstep(0.08, 0.88, cellUv.y));
                vec3 nightLitCol = warmRoom * grad;

                vec3 dayGlass = vec3(0.70, 0.86, 0.98);
                vec3 darkNightGlass = vec3(0.08, 0.14, 0.22);

                float litAmt = uNight * isLit;
                vec3 baseGlass = mix(dayGlass, darkNightGlass, uNight);
                vec3 col = mix(baseGlass, nightLitCol, litAmt);
                float alpha = mix(0.22, 0.88, litAmt);

                gl_FragColor = vec4(col, alpha);
                #include <logdepthbuf_fragment>
            }
        `,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false
    });
}

/**
 * Build a shared unit right-triangular-prism ramp (`x ∈ [-0.5, 0.5]`, `y ∈ [0, 1]`, `z ∈ [-0.5, 0.5]`)
 * sloping smoothly from `y = 0` at `z = -0.5` up to `y = 1` at `z = +0.5` with outward CCW normals.
 */
function createUnitRampGeo() {
    const B00 = [-0.5, 0, -0.5], B10 = [0.5, 0, -0.5], B11 = [0.5, 0, 0.5], B01 = [-0.5, 0, 0.5];
    const T01 = [-0.5, 1, 0.5],  T11 = [0.5, 1, 0.5];
    const pos = [];
    const pushTri = (a, b, c) => pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    const pushQuad = (a, b, c, d) => { pushTri(a, b, c); pushTri(a, c, d); };
    pushQuad(B00, T01, T11, B10); // Sloped top (+Y, -Z)
    pushQuad(B00, B10, B11, B01); // Flat base (-Y)
    pushQuad(B01, B11, T11, T01); // Tall abutment (+Z)
    pushTri(B00, B01, T01);       // West triangle (-X)
    pushTri(B11, B10, T11);       // East triangle (+X)
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    return geo;
}

/**
 * Return cached shared geometries & materials for city-wide exterior architectural shells.
 */
export function getExteriorArchAssets() {
    if (extAssets) return extAssets;
    const M = getInteriorMaterials();
    const rampGeo = createUnitRampGeo();

    const extGlassMat = createExteriorWindowMaterial();
    const extRailGlassMat = new THREE.MeshBasicMaterial({
        color: 0xbfe6ff,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false
    });
    const extEmissiveMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    extAssets = {
        boxGeo: M.boxGeo,
        cylGeo: M.cylGeo,
        rampGeo,
        solidMat: M.solidMat,
        metalMat: M.metalMat,
        curtainGlassMat: M.extCurtainGlassMat || M.curtainGlassMat,
        extGlassMat,
        extRailGlassMat,
        extEmissiveMat,
        sharedGeos: [M.boxGeo, M.cylGeo, rampGeo],
        sharedMats: [
            M.solidMat,
            M.metalMat,
            M.curtainGlassMat,
            M.extCurtainGlassMat,
            extGlassMat,
            extRailGlassMat,
            extEmissiveMat
        ].filter(Boolean)
    };
    return extAssets;
}

/**
 * Sync city-wide exterior window warm night illumination (`lightBoost = 0` day -> `1` night).
 */
export function updateExteriorBackingNightGlow(lightBoost) {
    EXTERIOR_NIGHT_UNIFORM.value = Math.max(0, Math.min(1, lightBoost));
}

/**
 * Create a city-wide architectural exterior builder that partitions buildings into ~520 m (~5-block)
 * spatial LOD sectors:
 *  - Near (<= ~5 blocks): Full architectural exterior shells (windows, frames, balconies, porches, trim)
 *  - Far  (>  ~5 blocks): Ultra-lightweight 1-box-per-building opaque silhouette massing (10x+ FPS!)
 * Preserves exact per-building `extRanges` keys (`secKey:bucket`) so `runtime/pool.js` hides walk-in
 * building shells seamlessly with zero changes.
 */
export function createCityExteriorBuilder(c) {
    const R = CONFIG.RADIUS;
    const ca = Math.cos(c.a);
    const sa = Math.sin(c.a);
    const baseH = c.baseH || 0;
    const SECTOR_SIZE = 520; // ~5 city blocks per LOD sector

    const bucketNames = ['solid', 'metal', 'cyl', 'ramp', 'glass', 'railGlass', 'curtain', 'emissive'];
    const sectorMap = new Map();

    function getOrCreateSector(lx, ly) {
        const sx = Math.floor(lx / SECTOR_SIZE);
        const sy = Math.floor(ly / SECTOR_SIZE);
        const key = sx + ',' + sy;
        let sec = sectorMap.get(key);
        if (!sec) {
            const cxL = (sx + 0.5) * SECTOR_SIZE;
            const cyL = (sy + 0.5) * SECTOR_SIZE;
            sec = {
                key,
                s: c.sc + cxL * ca - cyL * sa,
                z: c.zc + cxL * sa + cyL * ca,
                buckets: {
                    solid: [],
                    metal: [],
                    cyl: [],
                    ramp: [],
                    glass: [],
                    railGlass: [],
                    curtain: [],
                    emissive: []
                },
                lodBoxes: [] // [bldgMat, lx, yc, lz, sx, sy, sz, col]
            };
            sectorMap.set(key, sec);
        }
        return sec;
    }

    /**
     * Create a canonical building-scoped writer aligned 1:1 with `createInteriorBuilder(bldg, mirror)`.
     * Calling `scope.finish()` returns `extRanges` (`[[secKey:bucket, start, end], ...]`) for `pool.js`.
     */
    function startBuilding(bldg, mirror = 1) {
        const f = bldg.facing || 1;
        const sec = getOrCreateSector(bldg.lx || 0, bldg.ly || 0);
        const buckets = sec.buckets;
        const starts = {};
        for (let i = 0; i < bucketNames.length; i++) {
            const k = bucketNames[i];
            starts[k] = buckets[k].length;
        }

        // Exact rigid building transform matching `positionOnCylinder()` in `runtime/pool.js`
        const originS = c.sc + bldg.lx * ca - bldg.ly * sa;
        const originZ = c.zc + bldg.lx * sa + bldg.ly * ca;
        const bldgTh = c.thv + originS / R;
        const effBaseH = baseH + (bldg.elevOff || 0);
        const effRot = c.a + (bldg.rotOff || 0);
        const rrBase = R - effBaseH;
        const bldgPos = new THREE.Vector3(Math.sin(bldgTh) * rrBase, -Math.cos(bldgTh) * rrBase, originZ);
        const bldgQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -effRot, bldgTh, 'ZYX'));
        const bldgMat = new THREE.Matrix4().compose(bldgPos, bldgQuat, UNIT_SCALE);

        // Register compact distant silhouette massing box for >5-block LOD rendering (classic cities only;
        // Overwalk City renders crisp GPU-instanced detail shells across the entire skyline with zero grey cubes!)
        if (c.layoutStyle !== 'overwalk_city') {
            const bw = Math.max(2, bldg.w || 10);
            const bh = Math.max(3, bldg.h || 6);
            const bd = Math.max(2, bldg.d || 10);
            const bodyCol = bldg.col || bldg.wallCol || (bldg.type === 'tower' ? '#7b93ad' : '#cbd5e1');
            sec.lodBoxes.push([bldgMat, 0, bh * 0.5, 0, bw, bh, bd, bodyCol]);
            if (bldg.type !== 'house') {
                const capCol = bldg.roofCol || (bldg.type === 'tower' ? '#334155' : '#64748b');
                sec.lodBoxes.push([bldgMat, 0, bh + 0.35, 0, bw + 0.3, 0.7, bd + 0.3, capCol]);
            }
        }

        const toLocal = (ux, uz) => [mirror * ux, f * uz];

        // Subtle 0.24 m concrete foundation footing below y = 0 (all graded blocks sit 100% flat!)
        // Skip for Sunken Sanctuary Park (`m10_park`), Sky-Bridges & Highway Gateways (`skipFooting`)!
        if (c.layoutStyle && c.layoutStyle !== 'classic_grid' && bldg.w && bldg.d &&
            bldg.overwalkModuleId !== 'm10_park' && !bldg.skipFooting) {
            buckets.solid.push([bldgMat, 0, -0.12, 0, bldg.w + 0.12, 0.24, bldg.d + 0.12, '#7c8591', 0, 0, 0]);
        }

        function addBox(ux, y0, uz, sx, sy, sz, col, isMetal = false, rx = 0, ry = 0, rz = 0) {
            const ax = Math.abs(sx);
            const ay = Math.abs(sy);
            const az = Math.abs(sz);
            if (ax < 0.005 || ay < 0.005 || az < 0.005) return;
            const [lx, lz] = toLocal(ux, uz);
            (isMetal ? buckets.metal : buckets.solid).push([bldgMat, lx, y0 + ay * 0.5, lz, ax, ay, az, col, rx, ry, rz]);
        }

        function addCyl(ux, y0, uz, r, h, col) {
            const ar = Math.abs(r);
            const ah = Math.abs(h);
            if (ar < 0.005 || ah < 0.005) return;
            const [lx, lz] = toLocal(ux, uz);
            buckets.cyl.push([bldgMat, lx, y0 + ah * 0.5, lz, ar, ah, col]);
        }

        function addRampZ(ux, width, zStart, zEnd, yStart, yEnd, yBase, col) {
            const aw = Math.abs(width);
            const za = Math.min(zStart, zEnd);
            const zb = Math.max(zStart, zEnd);
            const dz = zb - za;
            if (aw < 0.005 || dz < 0.005) return;
            const ya = zStart <= zEnd ? yStart : yEnd;
            const yb = zStart <= zEnd ? yEnd : yStart;
            const yLow = Math.min(ya, yb);
            const yHigh = Math.max(ya, yb);
            const dy = yHigh - yLow;
            const uz = (za + zb) * 0.5;
            if (yLow > yBase + 0.005) {
                addBox(ux, yBase, uz, aw, yLow - yBase, dz, col);
            }
            if (dy > 0.005) {
                const [lx, lz] = toLocal(ux, uz);
                const risesPosZ = (yb >= ya) ? (f >= 0) : (f < 0);
                const ry = risesPosZ ? 0 : Math.PI;
                buckets.ramp.push([bldgMat, lx, yLow, lz, aw, dy, dz, col, ry]);
            }
        }

        function addGlass(ux, y0, uz, sx, sy, sz, isRailing = false) {
            const ax = Math.abs(sx);
            const ay = Math.abs(sy);
            const az = Math.abs(sz);
            if (ax < 0.005 || ay < 0.005 || az < 0.005) return;
            const [lx, lz] = toLocal(ux, uz);
            (isRailing ? buckets.railGlass : buckets.glass).push([bldgMat, lx, y0 + ay * 0.5, lz, ax, ay, az]);
        }

        function addEmissive(ux, y0, uz, sx, sy, sz, col) {
            const ax = Math.abs(sx);
            const ay = Math.abs(sy);
            const az = Math.abs(sz);
            if (ax < 0.005 || ay < 0.005 || az < 0.005) return;
            const [lx, lz] = toLocal(ux, uz);
            buckets.emissive.push([bldgMat, lx, y0 + ay * 0.5, lz, ax, ay, az, col]);
        }

        function addCurtainGlass(ux, y0, uz, width, height, outDir, paneCols = 1, paneRows = 1) {
            const w = Math.abs(width);
            const h = Math.abs(height);
            if (w < 0.05 || h < 0.05) return;
            const [lx, lz] = toLocal(ux, uz);
            let outX = 0;
            let outZ = 0;
            if (outDir === '+z') outZ = f;
            else if (outDir === '-z') outZ = -f;
            else if (outDir === '+x') outX = mirror;
            else outX = -mirror;
            const rotY = Math.atan2(outX, outZ);
            buckets.curtain.push([bldgMat, lx, y0 + h * 0.5, lz, w, h, rotY, Math.max(1, paneCols), Math.max(1, paneRows)]);
        }

        /**
         * Punched exterior X-aligned wall with real recessed window glass & crisp non-z-fighting piers.
         */
        function addWallX(ux0, ux1, uz, y0, height, thick, col, openings = []) {
            const a = Math.min(ux0, ux1);
            const b = Math.max(ux0, ux1);
            if (b - a < 0.02 || height < 0.02) return;
            const ops = (openings || [])
                .map(op => ({ ...op, s0: Math.max(a, op.uCenter - op.width / 2), s1: Math.min(b, op.uCenter + op.width / 2) }))
                .filter(op => op.s1 > op.s0 + 0.02)
                .sort((p, q) => p.s0 - q.s0);

            let cursor = a;
            for (let i = 0; i < ops.length; i++) {
                const op = ops[i];
                if (op.s0 > cursor + 0.01) {
                    addBox((cursor + op.s0) * 0.5, y0, uz, op.s0 - cursor, height, thick, col);
                }
                const opW = op.s1 - op.s0;
                const opC = (op.s0 + op.s1) * 0.5;
                const yb = Math.max(0, Math.min(height, op.yBottom || 0));
                const yt = Math.max(yb, Math.min(height, op.yTop != null ? op.yTop : height));
                if (yb > 0.02) addBox(opC, y0, uz, opW, yb, thick, col);
                if (height - yt > 0.02) addBox(opC, y0 + yt, uz, opW, height - yt, thick, col);
                if (op.glass && yt - yb > 0.05) addGlass(opC, y0 + yb, uz, opW, yt - yb, 0.05);
                cursor = Math.max(cursor, op.s1);
            }
            if (b > cursor + 0.01) {
                addBox((cursor + b) * 0.5, y0, uz, b - cursor, height, thick, col);
            }
        }

        /**
         * Punched exterior Z-aligned wall with real recessed window glass & crisp non-z-fighting piers.
         */
        function addWallZ(uz0, uz1, ux, y0, height, thick, col, openings = []) {
            const a = Math.min(uz0, uz1);
            const b = Math.max(uz0, uz1);
            if (b - a < 0.02 || height < 0.02) return;
            const ops = (openings || [])
                .map(op => ({ ...op, s0: Math.max(a, op.uCenter - op.width / 2), s1: Math.min(b, op.uCenter + op.width / 2) }))
                .filter(op => op.s1 > op.s0 + 0.02)
                .sort((p, q) => p.s0 - q.s0);

            let cursor = a;
            for (let i = 0; i < ops.length; i++) {
                const op = ops[i];
                if (op.s0 > cursor + 0.01) {
                    addBox(ux, y0, (cursor + op.s0) * 0.5, thick, height, op.s0 - cursor, col);
                }
                const opW = op.s1 - op.s0;
                const opC = (op.s0 + op.s1) * 0.5;
                const yb = Math.max(0, Math.min(height, op.yBottom || 0));
                const yt = Math.max(yb, Math.min(height, op.yTop != null ? op.yTop : height));
                if (yb > 0.02) addBox(ux, y0, opC, thick, yb, opW, col);
                if (height - yt > 0.02) addBox(ux, y0 + yt, opC, thick, height - yt, opW, col);
                if (op.glass && yt - yb > 0.05) addGlass(ux, y0 + yb, opC, 0.05, yt - yb, opW);
                cursor = Math.max(cursor, op.s1);
            }
            if (b > cursor + 0.01) {
                addBox(ux, y0, (cursor + b) * 0.5, thick, height, b - cursor, col);
            }
        }

        function addSlidingDoorVisual(ux, y0, uz, width, height, alongX = true, frameCol = '#334155') {
            const frameT = 0.09;
            const depth = 0.34;
            const innerW = Math.max(0.5, width - frameT * 2);
            const jambOff = width * 0.5 - frameT * 0.5;
            if (alongX) {
                addBox(ux - jambOff, y0, uz, frameT, height, depth, frameCol, true);
                addBox(ux + jambOff, y0, uz, frameT, height, depth, frameCol, true);
                addBox(ux, y0 + height - frameT, uz, innerW, frameT, depth, frameCol, true);
                addBox(ux, y0, uz, 0.06, height - frameT, 0.09, '#475569', true);
                addGlass(ux, y0 + 0.08, uz, innerW - 0.02, height - 0.18, 0.05);
            } else {
                addBox(ux, y0, uz - jambOff, depth, height, frameT, frameCol, true);
                addBox(ux, y0, uz + jambOff, depth, height, frameT, frameCol, true);
                addBox(ux, y0 + height - frameT, uz, depth, frameT, innerW, frameCol, true);
                addBox(ux, y0, uz, 0.09, height - frameT, 0.06, '#475569', true);
                addGlass(ux, y0 + 0.08, uz, 0.05, height - 0.18, innerW - 0.02);
            }
        }

        function addSolidDoorVisual(ux, y0, uz, width, height, alongX = true, leafCol = '#475569', frameCol = '#334155') {
            const frameT = 0.08;
            const depth = 0.32;
            const innerW = Math.max(0.5, width - frameT * 2);
            const jambOff = width * 0.5 - frameT * 0.5;
            if (alongX) {
                addBox(ux - jambOff, y0, uz, frameT, height, depth, frameCol);
                addBox(ux + jambOff, y0, uz, frameT, height, depth, frameCol);
                addBox(ux, y0 + height - frameT, uz, innerW, frameT, depth, frameCol);
                addBox(ux, y0 + 0.01, uz, innerW - 0.02, height - frameT - 0.02, 0.08, leafCol);
            } else {
                addBox(ux, y0, uz - jambOff, depth, height, frameT, frameCol);
                addBox(ux, y0, uz + jambOff, depth, height, frameT, frameCol);
                addBox(ux, y0 + height - frameT, uz, depth, frameT, innerW, frameCol);
                addBox(ux, y0 + 0.01, uz, 0.08, height - frameT - 0.02, innerW - 0.02, leafCol);
            }
        }

        function finish() {
            const ranges = [];
            for (let i = 0; i < bucketNames.length; i++) {
                const k = bucketNames[i];
                const st = starts[k];
                const en = buckets[k].length;
                if (en > st) ranges.push([sec.key + ':' + k, st, en]);
            }
            return ranges;
        }

        return {
            mirror,
            facing: f,
            addBox,
            addCyl,
            addRampZ,
            addGlass,
            addEmissive,
            addCurtainGlass,
            addWallX,
            addWallZ,
            addSlidingDoorVisual,
            addSolidDoorVisual,
            finish
        };
    }

    /**
     * Bake all accumulated city exterior shells into ~520 m spatial LOD sectors (Near detail vs Far massing).
     */
    function compile() {
        const A = getExteriorArchAssets();
        const grp = new THREE.Group();
        grp.name = 'CityArchitecturalExteriors';
        const meshes = {};
        const disposables = [];
        const sectors = [];

        const setRigidMatrix = (im, idx, bldgMat, lx, yc, lz, sx, sy, sz, rx = 0, ry = 0, rz = 0) => {
            TMP_POS.set(lx, yc, lz);
            TMP_EULER_LOC.set(rx, ry, rz, 'XYZ');
            TMP_QUAT_LOC.setFromEuler(TMP_EULER_LOC);
            TMP_SCALE.set(sx, sy, sz);
            TMP_MAT_LOCAL.compose(TMP_POS, TMP_QUAT_LOC, TMP_SCALE);
            TMP_MAT_FINAL.multiplyMatrices(bldgMat, TMP_MAT_LOCAL);
            im.setMatrixAt(idx, TMP_MAT_FINAL);
        };

        const bakeColoredBoxes = (targetGrp, meshKey, list, mat) => {
            if (!list.length) return;
            const im = new THREE.InstancedMesh(A.boxGeo, mat, list.length);
            im.frustumCulled = false;
            for (let i = 0; i < list.length; i++) {
                const it = list[i];
                setRigidMatrix(im, i, it[0], it[1], it[2], it[3], it[4], it[5], it[6], it[8] || 0, it[9] || 0, it[10] || 0);
                im.setColorAt(i, TMP_COL.set(it[7]));
            }
            im.instanceMatrix.needsUpdate = true;
            if (im.instanceColor) im.instanceColor.needsUpdate = true;
            targetGrp.add(im);
            if (meshKey) meshes[meshKey] = im;
        };

        sectorMap.forEach((sec) => {
            const { key, buckets, lodBoxes } = sec;
            const detailGrp = new THREE.Group();
            const lodGrp = new THREE.Group();
            lodGrp.visible = false;

            bakeColoredBoxes(detailGrp, key + ':solid', buckets.solid, A.solidMat);
            bakeColoredBoxes(detailGrp, key + ':metal', buckets.metal, A.metalMat);
            bakeColoredBoxes(detailGrp, key + ':emissive', buckets.emissive, A.extEmissiveMat);

            if (buckets.cyl.length) {
                const im = new THREE.InstancedMesh(A.cylGeo, A.solidMat, buckets.cyl.length);
                im.frustumCulled = false;
                for (let i = 0; i < buckets.cyl.length; i++) {
                    const it = buckets.cyl[i];
                    setRigidMatrix(im, i, it[0], it[1], it[2], it[3], it[4] * 2, it[5], it[4] * 2, 0, 0, 0);
                    im.setColorAt(i, TMP_COL.set(it[6]));
                }
                im.instanceMatrix.needsUpdate = true;
                if (im.instanceColor) im.instanceColor.needsUpdate = true;
                detailGrp.add(im);
                meshes[key + ':cyl'] = im;
            }

            if (buckets.ramp.length) {
                const im = new THREE.InstancedMesh(A.rampGeo, A.solidMat, buckets.ramp.length);
                im.frustumCulled = false;
                for (let i = 0; i < buckets.ramp.length; i++) {
                    const it = buckets.ramp[i];
                    setRigidMatrix(im, i, it[0], it[1], it[2], it[3], it[4], it[5], it[6], 0, it[8] || 0, 0);
                    im.setColorAt(i, TMP_COL.set(it[7]));
                }
                im.instanceMatrix.needsUpdate = true;
                if (im.instanceColor) im.instanceColor.needsUpdate = true;
                detailGrp.add(im);
                meshes[key + ':ramp'] = im;
            }

            if (buckets.glass.length) {
                const im = new THREE.InstancedMesh(A.boxGeo, A.extGlassMat, buckets.glass.length);
                im.frustumCulled = false;
                for (let i = 0; i < buckets.glass.length; i++) {
                    const it = buckets.glass[i];
                    setRigidMatrix(im, i, it[0], it[1], it[2], it[3], it[4], it[5], it[6], 0, 0, 0);
                }
                im.instanceMatrix.needsUpdate = true;
                detailGrp.add(im);
                meshes[key + ':glass'] = im;
            }

            if (buckets.railGlass.length) {
                const im = new THREE.InstancedMesh(A.boxGeo, A.extRailGlassMat, buckets.railGlass.length);
                im.frustumCulled = false;
                for (let i = 0; i < buckets.railGlass.length; i++) {
                    const it = buckets.railGlass[i];
                    setRigidMatrix(im, i, it[0], it[1], it[2], it[3], it[4], it[5], it[6], 0, 0, 0);
                }
                im.instanceMatrix.needsUpdate = true;
                detailGrp.add(im);
                meshes[key + ':railGlass'] = im;
            }

            if (buckets.curtain.length) {
                const cGeo = new THREE.PlaneGeometry(1, 1);
                const gridArr = new Float32Array(buckets.curtain.length * 2);
                const imCurtain = new THREE.InstancedMesh(cGeo, A.curtainGlassMat, buckets.curtain.length);
                imCurtain.frustumCulled = false;
                for (let i = 0; i < buckets.curtain.length; i++) {
                    const cp = buckets.curtain[i];
                    setRigidMatrix(imCurtain, i, cp[0], cp[1], cp[2], cp[3], cp[4], cp[5], 1, 0, cp[6], 0);
                    gridArr[i * 2 + 0] = cp[7];
                    gridArr[i * 2 + 1] = cp[8];
                }
                cGeo.setAttribute('aPaneGrid', new THREE.InstancedBufferAttribute(gridArr, 2));
                imCurtain.instanceMatrix.needsUpdate = true;
                detailGrp.add(imCurtain);
                meshes[key + ':curtain'] = imCurtain;
                disposables.push(cGeo);
            }

            // Ultra-lightweight 1-2 box silhouette mesh for buildings > ~5 blocks away
            bakeColoredBoxes(lodGrp, null, lodBoxes, A.solidMat);

            grp.add(detailGrp);
            grp.add(lodGrp);
            sectors.push({
                key,
                s: sec.s,
                z: sec.z,
                detailGrp,
                lodGrp,
                detailOn: true
            });
        });

        return { grp, meshes, disposables, sectors };
    }

    return { startBuilding, compile };
}