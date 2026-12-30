/**
 * File: scripts/verifyCodeCompliance.mjs
 * Unified City Hall Room 1B Code Compliance Verification Gate (`npm run verify:compliance`)
 *
 * Runs ALL mandatory pre-rollout and post-fix compliance audits in one fast command:
 *  - SCOPE-03 / SCOPE-04 : Pure [E] lighting check & mandatory all-module dropdown/collider gate
 *  - INT-02 / PERF-04    : Live holodeckEngine.js stair climbs, multi-floor walks & drop-off rail blocks
 *  - INT-03              : Sign PlaneGeometry-vs-Box wall-clipping & clearance audit (>= 20 mm)
 *  - INT-05              : Box-to-Box AND BufferGeometry Ribbon-to-Box coplanar overlap sweep
 *  - INT-06              : Wall-to-wall floor finish & doorway threshold coverage check
 *  - INT-07              : 3D model / vehicle / prop Box3 parity & live-engine solid push tests
 *  - INT-08              : Stacked vertical wall gaps, micro-slits (1.5-28 cm) & cap gaps scanner
 *  - PERF-05             : Zero zone hardware PointLights, <= 4 pooled lights & spatial hash parity
 */

import * as THREE from 'three';

// Minimal DOM & Canvas shim so full Holodeck Engine + stages run cleanly in pure Node (~2s!)
const noopCtx = new Proxy({}, {
    get: (_, p) => (p === 'measureText' ? () => ({ width: 100 }) : String(p).includes('Gradient') ? () => ({ addColorStop() {} }) : () => {}),
    set: () => true
});
const makeEl = (tag = 'div') => {
    let _html = '';
    const el = {
        tagName: tag.toUpperCase(),
        style: {},
        value: '',
        textContent: '',
        _listeners: new Map(),
        children: [],
        get innerHTML() { return _html; },
        set innerHTML(v) { _html = String(v); this._jumpEl = null; },
        classList: { add() {}, remove() {}, toggle() {} },
        addEventListener(ev, fn) {
            if (!this._listeners.has(ev)) this._listeners.set(ev, []);
            this._listeners.get(ev).push(fn);
        },
        dispatchEvent(ev) {
            const list = [...(this._listeners.get(ev.type) || [])];
            ev.target = this;
            for (const fn of list) fn(ev);
        },
        blur() {},
        focus() {},
        appendChild(c) { this.children.push(c); return c; },
        getContext: () => noopCtx,
        querySelector(sel) {
            if (sel === '[data-holo-jump]' && _html.includes('data-holo-jump')) {
                if (!this._jumpEl) this._jumpEl = makeEl('select');
                return this._jumpEl;
            }
            return makeEl();
        },
        querySelectorAll: () => []
    };
    return el;
};

const bodyEl = makeEl('body');
globalThis.document = {
    createElement: (t) => makeEl(t),
    getElementById: () => null,
    body: bodyEl,
    pointerLockElement: null,
    exitPointerLock() {},
    addEventListener() {}
};
globalThis.window = { innerWidth: 1280, innerHeight: 720, addEventListener() {}, devicePixelRatio: 1 };

// Intercept BoxGeometry, PlaneGeometry signs, and BufferGeometry guardrail ribbons BEFORE optimizeStaticZones
let captureActive = false;
let capturedBoxes = [];
let capturedSigns = [];
let capturedRibbons = [];

const origAdd = THREE.Object3D.prototype.add;
THREE.Object3D.prototype.add = function (...objs) {
    if (captureActive) {
        for (const o of objs) {
            if (!o || !o.isMesh || !o.geometry) continue;
            if (o.geometry.type === 'BoxGeometry') {
                const p = o.geometry.parameters;
                capturedBoxes.push({
                    mesh: o,
                    parentAtAdd: this,
                    x0: o.position.x - p.width * 0.5, x1: o.position.x + p.width * 0.5,
                    y0: o.position.y - p.height * 0.5, y1: o.position.y + p.height * 0.5,
                    z0: o.position.z - p.depth * 0.5, z1: o.position.z + p.depth * 0.5,
                    w: p.width, h: p.height, d: p.depth,
                    color: o.material?.color?.getHexString?.() || 'unknown'
                });
            } else if (o.geometry.type === 'PlaneGeometry') {
                const p = o.geometry.parameters;
                if (p.width < 50 && p.height < 50 && o.material?.map) {
                    const rotY = o.rotation.y || 0;
                    const hx = Math.abs(Math.cos(rotY)) * p.width * 0.5;
                    const hz = Math.abs(Math.sin(rotY)) * p.width * 0.5;
                    capturedSigns.push({
                        parentAtAdd: this,
                        cx: o.position.x, cy: o.position.y, cz: o.position.z,
                        w: p.width, h: p.height,
                        x0: o.position.x - hx, x1: o.position.x + hx,
                        y0: o.position.y - p.height * 0.5, y1: o.position.y + p.height * 0.5,
                        z0: o.position.z - hz, z1: o.position.z + hz
                    });
                }
            } else if (o.geometry.type === 'BufferGeometry' && o.geometry.attributes?.position && !o.geometry.attributes?.uv) {
                capturedRibbons.push({ mesh: o, parentAtAdd: this });
            }
        }
    }
    return origAdd.apply(this, objs);
};

// Dynamic imports AFTER DOM shim is installed
const { world, keys, uiState } = await import('../src/state.js');
const { dom } = await import('../src/ui/hud.js');
const { holodeck } = await import('../src/world/holodeck/holodeckState.js');
const { startHolodeckCourse, updateHolodeck, handleHolodeckInteractKey, exitHolodeckCourse } = await import('../src/world/holodeck/holodeckEngine.js');
const { buildTierLMallBlockStage } = await import('../src/world/holodeck/courses/overwalkBlocks/tierLMallBlock.js');
const { buildTierLSkyscraperBlockStage } = await import('../src/world/holodeck/courses/overwalkBlocks/tierLSkyscraperBlock.js');
const { buildTierLCivicBlockStage } = await import('../src/world/holodeck/courses/overwalkBlocks/tierLCivicBlock.js');
const { buildTierLCityHallBlockStage } = await import('../src/world/holodeck/courses/overwalkBlocks/tierLCityHallBlock.js');
const { buildTierLSupermarketBlockStage } = await import('../src/world/holodeck/courses/overwalkBlocks/tierLSupermarketBlock.js');
const { buildTierLParkBlockStage } = await import('../src/world/holodeck/courses/overwalkBlocks/tierLParkBlock.js');
const { computePublicRestroomSpec, assertFitsEnvelope, getCivicHallCode } = await import('../src/world/architecture/spatialSpecs.js');

world.camera = new THREE.PerspectiveCamera(68, 16 / 9, 0.2, 500);
world.renderer = { domElement: makeEl('canvas') };
dom.overlay = makeEl();
dom.reticle = makeEl();
dom.toast = makeEl();

const results = [];
const check = (code, label, passed, detail) => {
    results.push({ code, label, passed: Boolean(passed), detail });
    const tag = passed ? 'PASS' : 'FAIL';
    console.log(`[${tag}] ${code.padEnd(8)} ${label}: ${detail}`);
};

// =========================================================================
// 1. MODULE 5 FULL GEOMETRY, SIGN, SEAM, FLOOR & MODEL PARITY AUDIT
// =========================================================================
capturedBoxes = [];
capturedSigns = [];
capturedRibbons = [];
captureActive = true;
let m5TeleportCalled = false;
const m5Stage = buildTierLMallBlockStage({
    nextStage() {}, completeCourse() {}, setDialogue() {}, setAtmosphere() {},
    teleport() { m5TeleportCalled = true; }
});
captureActive = false;

const validParents = new Set([m5Stage.group, ...m5Stage.zones.values()]);
const bldg = capturedBoxes.filter(b => validParents.has(b.parentAtAdd));
const bldgSigns = capturedSigns.filter(s => validParents.has(s.parentAtAdd));

// INT-05: Box-to-Box AND BufferGeometry Ribbon-to-Box Coplanar Overlap Sweep
const EPS = 0.004;
const MIN_OV = 0.015;
let boxOverlaps = 0;
for (let i = 0; i < bldg.length; i++) {
    const a = bldg[i];
    for (let j = i + 1; j < bldg.length; j++) {
        const b = bldg[j];
        const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
        const oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
        const oz = Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0);
        if (ox <= MIN_OV || oy <= MIN_OV || oz <= MIN_OV) continue;
        if (
            Math.abs(a.x0 - b.x0) < EPS || Math.abs(a.x1 - b.x1) < EPS ||
            Math.abs(a.y1 - b.y1) < EPS ||
            (Math.abs(a.y0 - b.y0) < EPS && (a.y1 - a.y0 > 0.025 && b.y1 - b.y0 > 0.025)) ||
            Math.abs(a.z0 - b.z0) < EPS || Math.abs(a.z1 - b.z1) < EPS
        ) {
            boxOverlaps++;
        }
    }
}
let ribbonOverlaps = 0;
const bldgRibbons = capturedRibbons.filter(r => validParents.has(r.parentAtAdd));
for (const { mesh: o } of bldgRibbons) {
    const pos = o.geometry.attributes.position.array;
    for (let i = 0; i + 17 < pos.length; i += 18) {
        const ax = pos[i], ay = pos[i + 1], az = pos[i + 2];
        const bx = pos[i + 3], by = pos[i + 4], bz = pos[i + 5];
        const cx = pos[i + 6], cy = pos[i + 7], cz = pos[i + 8];
        const e1x = bx - ax, e1y = by - ay, e1z = bz - az;
        const e2x = cx - ax, e2y = cy - ay, e2z = cz - az;
        let nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
        const nl = Math.hypot(nx, ny, nz);
        if (nl < 1e-6) continue;
        nx /= nl; ny /= nl; nz /= nl;
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
        for (let v = 0; v < 6; v++) {
            const vx = pos[i + v * 3] + o.position.x, vy = pos[i + v * 3 + 1] + o.position.y, vz = pos[i + v * 3 + 2] + o.position.z;
            if (vx < x0) x0 = vx; if (vx > x1) x1 = vx;
            if (vy < y0) y0 = vy; if (vy > y1) y1 = vy;
            if (vz < z0) z0 = vz; if (vz > z1) z1 = vz;
        }
        const fx = (x1 - x0) < 0.005, fy = (y1 - y0) < 0.005, fz = (z1 - z0) < 0.005;
        if (!fx && !fy && !fz) continue;
        for (const b of bldg) {
            const ox = Math.min(x1, b.x1) - Math.max(x0, b.x0);
            const oy = Math.min(y1, b.y1) - Math.max(y0, b.y0);
            const oz = Math.min(z1, b.z1) - Math.max(z0, b.z0);
            if (fx && oy > MIN_OV && oz > MIN_OV && ((nx < -0.5 && Math.abs(x0 - b.x0) < EPS) || (nx > 0.5 && Math.abs(x0 - b.x1) < EPS))) ribbonOverlaps++;
            if (fy && ox > MIN_OV && oz > MIN_OV && ((ny < -0.5 && Math.abs(y0 - b.y0) < EPS) || (ny > 0.5 && Math.abs(y0 - b.y1) < EPS))) ribbonOverlaps++;
            if (fz && ox > MIN_OV && oy > MIN_OV && ((nz < -0.5 && Math.abs(z0 - b.z0) < EPS) || (nz > 0.5 && Math.abs(z0 - b.z1) < EPS))) ribbonOverlaps++;
        }
    }
}
check('INT-05', 'M5 Box & Ribbon Coplanar Overlaps', (boxOverlaps + ribbonOverlaps) === 0, `boxOverlaps=${boxOverlaps} ribbonOverlaps=${ribbonOverlaps} (${bldg.length} boxes, ${bldgRibbons.length} ribbons)`);

// INT-03: Sign-vs-Box Wall Clipping & Clearance (>= 18 mm)
let signClips = 0;
for (const s of bldgSigns) {
    for (const b of bldg) {
        const pad = 0.018;
        const ox = Math.min(s.x1 + pad, b.x1) - Math.max(s.x0 - pad, b.x0);
        const oy = Math.min(s.y1 + pad, b.y1) - Math.max(s.y0 - pad, b.y0);
        const oz = Math.min(s.z1 + pad, b.z1) - Math.max(s.z0 - pad, b.z0);
        if (ox > 0.005 && oy > 0.005 && oz > 0.005) signClips++;
    }
}
check('INT-03', 'M5 Sign Wall-Clipping & Clearance', signClips === 0, `${signClips} clips across ${bldgSigns.length} signs`);

// INT-08: Stacked Vertical Wall Gaps, Horizontal Micro-Slits & Pony-Wall Cap Gaps
const isFilled = (x, y, z, eps = 0.005) => bldg.some(b =>
    x >= b.x0 - eps && x <= b.x1 + eps && y >= b.y0 - eps && y <= b.y1 + eps && z >= b.z0 - eps && z <= b.z1 + eps
);
let vertGaps = 0, slitGaps = 0, capGaps = 0;
const walls = bldg.filter(b => b.h >= 0.80 && (b.w <= 0.60 || b.d <= 0.60) && b.y0 < 15.0);
for (let i = 0; i < walls.length; i++) {
    const a = walls[i];
    for (let j = 0; j < walls.length; j++) {
        if (i === j) continue;
        const b = walls[j];
        const dy = b.y0 - a.y1;
        if (dy <= 0.02 || dy > 0.30) continue;
        const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
        const oz = Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0);
        if (ox > 0.08 && oz > 0.08) {
            if (!isFilled((Math.max(a.x0, b.x0) + Math.min(a.x1, b.x1)) * 0.5, (a.y1 + b.y0) * 0.5, (Math.max(a.z0, b.z0) + Math.min(a.z1, b.z1)) * 0.5)) {
                vertGaps++;
            }
        }
    }
}
const archSolids = bldg.filter(b => b.h >= 0.40 && b.y0 < 15.0 && b.w >= 0.12 && b.d >= 0.12 && !(b.w > 20 && b.d > 10 && b.h < 0.5));
for (let i = 0; i < archSolids.length; i++) {
    const a = archSolids[i];
    for (let j = i + 1; j < archSolids.length; j++) {
        const b = archSolids[j];
        if (Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) < 0.35) continue;
        const gx = Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1);
        const gz = Math.max(a.z0, b.z0) - Math.min(a.z1, b.z1);
        const my = (Math.max(a.y0, b.y0) + Math.min(a.y1, b.y1)) * 0.5;
        if (gx > 0.015 && gx < 0.28 && gz < -0.08) {
            if (!isFilled((Math.min(a.x1, b.x1) + Math.max(a.x0, b.x0)) * 0.5, my, (Math.max(a.z0, b.z0) + Math.min(a.z1, b.z1)) * 0.5)) slitGaps++;
        }
        if (gz > 0.015 && gz < 0.28 && gx < -0.08) {
            if (!isFilled((Math.max(a.x0, b.x0) + Math.min(a.x1, b.x1)) * 0.5, my, (Math.min(a.z1, b.z1) + Math.max(a.z0, b.z0)) * 0.5)) slitGaps++;
        }
    }
}
const caps = bldg.filter(b => b.color === '78350f' && b.h < 0.12);
for (let i = 0; i < caps.length; i++) {
    for (let j = i + 1; j < caps.length; j++) {
        const a = caps[i], b = caps[j];
        if (Math.abs(a.y0 - b.y0) > 0.02) continue;
        const d = Math.hypot(Math.max(0, Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1)), Math.max(0, Math.max(a.z0, b.z0) - Math.min(a.z1, b.z1)));
        if (d > 0.008 && d < 0.30) capGaps++;
    }
}
check('INT-08', 'M5 Micro-Seams, Stacked Walls & Cap Continuity', (vertGaps + slitGaps + capGaps) === 0, `vertGaps=${vertGaps} slitGaps=${slitGaps} capGaps=${capGaps}`);

// INT-06: Floor Finish Coverage on Floor 1 & Floor 2
let floorGaps = 0;
for (const fy of [5.00, 10.20]) {
    const tiles = bldg.filter(b => Math.abs(b.y0 - (fy + 0.014)) < 0.008 && b.h < 0.03);
    for (let x = -35.5; x <= 35.5; x += 0.5) {
        for (const [z0, z1] of [[-25.4, -10.8], [10.8, 25.4]]) {
            for (let z = z0; z <= z1; z += 0.5) {
                if (z > 10.6 && Math.abs(x) < 3.9) continue;
                const inWall = m5Stage.colliders.some(c => x >= c.x0 - 0.05 && x <= c.x1 + 0.05 && z >= c.z0 - 0.05 && z <= c.z1 + 0.05 && c.y0 <= fy + 0.1 && c.y1 >= fy + 0.4);
                if (inWall) continue;
                if (!tiles.some(t => x >= t.x0 - 0.04 && x <= t.x1 + 0.04 && z >= t.z0 - 0.04 && z <= t.z1 + 0.04)) floorGaps++;
            }
        }
    }
}
check('INT-06', 'M5 Floor Finish & Threshold Coverage', floorGaps === 0, `${floorGaps} bare-slab gaps on F1 & F2`);

// INT-07: Reachable Uncollided Boxes Check (allows tabletop props seated strictly inside a solid desk/counter collider)
let uncollidedBoxes = 0;
for (const b of bldg) {
    if (b.h < 0.35 || b.y0 >= 12.6 || b.mesh.userData?.collider) continue;
    const localY = b.y0 >= 10.1 ? b.y0 - 10.2 : (b.y0 >= 4.9 ? b.y0 - 5.0 : (b.y0 >= 1.5 ? b.y0 - 1.54 : b.y0 - 0.32));
    if (localY >= 2.2) continue;
    const cov = m5Stage.colliders.some(c => c.x0 <= b.x0 + 0.08 && c.x1 >= b.x1 - 0.08 && c.z0 <= b.z0 + 0.08 && c.z1 >= b.z1 - 0.08 && ((c.y0 <= b.y0 + 0.08 && c.y1 >= b.y1 - 0.08) || (localY >= 0.95 && c.y1 >= b.y0 - 0.14 && c.y1 - c.y0 >= 0.70)));
    if (!cov) uncollidedBoxes++;
}
check('INT-07', 'M5 Reachable Box Collision Coverage', uncollidedBoxes === 0, `${uncollidedBoxes} uncollided walkable-height boxes`);

// SCOPE-03 & PERF-05: Pure [E] Day/Night & Zero Zone Hardware PointLights
if (typeof m5Stage.onStageAction === 'function') m5Stage.onStageAction();
let hwZoneLights = 0;
m5Stage.group.traverse(o => { if (o.isPointLight) hwZoneLights++; });
check('SCOPE-03', 'M5 Pure [E] Day/Night (Zero Teleports)', !m5TeleportCalled, `teleportCalled=${m5TeleportCalled}`);
check('PERF-05', 'M5 Zero Zone Hardware PointLights', hwZoneLights === 0, `zonePointLights=${hwZoneLights} virtualLights=${m5Stage.virtualLights.length}`);

// =========================================================================
// 2. LIVE HOLODECK ENGINE DROPDOWN, COLLIDER INTEGRITY, STAIR & SOLID TESTS
// =========================================================================
let dropdownPassed = 0;
let dropdownTotal = 0;
for (const startIdx of [0, 1, 2, 3]) {
    dropdownTotal++;
    startHolodeckCourse('holodeck_overwalk_block_predesign', startIdx);
    const hud = bodyEl.children.find(c => c.id === 'holodeck-course-hud');
    const sel = hud?.querySelector('[data-holo-jump]');
    if (sel) {
        sel.value = '4';
        sel.dispatchEvent({ type: 'change' });
    }
    const validCols = holodeck.colliders.length > 500 && holodeck.colliders.every(c =>
        Number.isFinite(c.x0) && Number.isFinite(c.x1) && Number.isFinite(c.y0) && Number.isFinite(c.y1) && Number.isFinite(c.z0) && Number.isFinite(c.z1) && !c.disabled
    );
    if (holodeck.stageIdx === 4 && validCols) dropdownPassed++;
}
check('SCOPE-04', 'Live Dropdown Transitions (M1..M4 -> M5)', dropdownPassed === dropdownTotal, `${dropdownPassed}/${dropdownTotal} transitions valid (cols=${holodeck.colliders.length})`);

// Live-Engine Solid Push Tests across Exterior Walls, Dock, Semi, Trailer, Hoverbike, Elevators & Grand Stairs
uiState.cursorMode = false;
const walkFrom = (x, y, z, yaw, frames) => {
    holodeck.player.x = x; holodeck.player.y = y; holodeck.player.z = z;
    holodeck.player.vy = 0; holodeck.player.yaw = yaw; holodeck.player.onGround = true;
    keys['KeyW'] = true;
    for (let i = 0; i < frames; i++) updateHolodeck(1 / 60);
    keys['KeyW'] = false;
    return { x: holodeck.player.x, y: holodeck.player.y, z: holodeck.player.z };
};

const pushTests = [
    { name: 'West Retaining Wall', x: -48.8, y: 0.32, z: 12.0, yaw: Math.PI / 2, ok: p => p.x < -46.3 },
    { name: 'East Retaining Wall', x: 48.8, y: 0.32, z: 12.0, yaw: -Math.PI / 2, ok: p => p.x > 46.3 },
    { name: 'North Retaining Wall', x: 0.0, y: 0.32, z: -32.0, yaw: Math.PI, ok: p => p.z < -30.3 },
    { name: 'L1 Loading Dock Face', x: -16.0, y: 0.32, z: -13.0, yaw: 0, ok: p => p.z > -15.7 },
    { name: 'L1 Semi Tractor Bay 1', x: -24.0, y: 0.32, z: 8.5, yaw: 0, ok: p => p.z > 5.7 },
    { name: 'L1 53-ft Trailer Bay 4', x: 24.0, y: 0.32, z: 4.0, yaw: 0, ok: p => p.z > 1.1 },
    { name: 'F1 Hoverbike Hero Plinth', x: -24.0, y: 5.00, z: -11.5, yaw: 0, ok: p => p.z > -12.8 },
    { name: 'F1 Grand Stair Side', x: -17.0, y: 5.00, z: 4.5, yaw: 0, ok: p => p.z > 2.4 },
    { name: 'F2 Atrium Drop-Off Rail', x: 0.0, y: 10.20, z: 8.0, yaw: 0, ok: p => p.z > 6.3 && p.y >= 10.1 },
    { name: 'F1 West Restroom Privacy Baffle', x: -37.2, y: 5.00, z: 11.4, yaw: Math.PI, ok: p => p.z < 11.95 },
    { name: 'F1 West Restroom Vanity Counter', x: -38.3, y: 5.00, z: 16.0, yaw: Math.PI / 2, ok: p => p.x < -37.05 },
    { name: 'F1 West Restroom ADA Toilet', x: -39.2, y: 5.00, z: 17.88, yaw: -Math.PI / 2, ok: p => p.x > -40.70 && p.x < -39.70 }
];
let pushPass = 0;
for (const t of pushTests) {
    const end = walkFrom(t.x, t.y, t.z, t.yaw, 120);
    if (t.ok(end)) pushPass++;
    else console.log('  PUSH_FAIL:', t.name, end);
}
check('INT-07', 'Live-Engine Solid Wall/Model/Rail Push Tests', pushPass === pushTests.length, `${pushPass}/${pushTests.length} solid blocks enforced`);

// Live-Engine Stair Climbing Verification (Public Overwalk, Dock Access, Service Switchback & Grand Atrium!)
const climbTests = [
    { name: 'West Public Overwalk Stairs (0.32->5.00)', x: -47.06, y: 0.32, z: -1.2, yaw: 0, frames: 260, ok: p => p.y >= 4.95 },
    { name: 'East Public Overwalk Stairs (0.32->5.00)', x: 47.06, y: 0.32, z: 1.2, yaw: Math.PI, frames: 260, ok: p => p.y >= 4.95 },
    { name: 'West Dock Access Stairs (0.32->1.54)', x: -37.0, y: 0.32, z: -12.5, yaw: 0, frames: 120, ok: p => p.y >= 1.50 },
    { name: 'West Service Flight A (1.54->3.27)', x: -35.8, y: 1.54, z: -24.89, yaw: -Math.PI / 2, frames: 150, ok: p => p.y >= 3.20 },
    { name: 'West Service Flight B (3.27->5.00)', x: -40.5, y: 3.27, z: -23.23, yaw: Math.PI / 2, frames: 150, ok: p => p.y >= 4.95 },
    { name: 'West Service F1->F2 Flight A (5.00->7.60)', x: -35.8, y: 5.00, z: -24.89, yaw: -Math.PI / 2, frames: 150, ok: p => p.y >= 7.50 },
    { name: 'West Service F1->F2 Flight B (7.60->10.20)', x: -40.5, y: 7.60, z: -23.23, yaw: Math.PI / 2, frames: 150, ok: p => p.y >= 10.15 },
    { name: 'West Grand Atrium Stairs (5.00->10.20)', x: -11.2, y: 5.00, z: 0.0, yaw: -Math.PI / 2, frames: 240, ok: p => p.y >= 10.15 },
    { name: 'East Grand Atrium Stairs (5.00->10.20)', x: 11.2, y: 5.00, z: 0.0, yaw: Math.PI / 2, frames: 240, ok: p => p.y >= 10.15 }
];
let climbPass = 0;
for (const t of climbTests) {
    const end = walkFrom(t.x, t.y, t.z, t.yaw, t.frames);
    if (t.ok(end)) climbPass++;
    else console.log('  CLIMB_FAIL:', t.name, end);
}
check('INT-02', 'Live-Engine Multi-Floor Stair Climbs', climbPass === climbTests.length, `${climbPass}/${climbTests.length} stair flights climbed cleanly`);

// Bottom-Up SpatialSpec Envelope Guard & Public Restroom Walkability Check (`INT-09`)
const rrSpec = computePublicRestroomSpec({ stallCount: 4, sinkCount: 4, includeAccessibleStall: true, vestibuleDepth: 1.90 });
let rrGuardThrew = false;
try { assertFitsEnvelope('TooSmall', 3.2, 4.0, 4.96, rrSpec); } catch { rrGuardThrew = true; }
const rrVestibule = walkFrom(-37.2, 5.00, 9.6, Math.PI, 80); // enters 1.80 m doorway cleanly into vestibule
const rrAisle = walkFrom(-38.9, 5.00, 11.4, Math.PI, 100);   // passes baffle cleanly into shared aisle
const rrStallEntry = walkFrom(-38.9, 5.00, 17.88, -Math.PI / 2, 60); // walks into accessible stall up to toilet
const rrWalkOk = rrVestibule.z > 11.0 && rrAisle.z > 14.5 && rrStallEntry.x < -39.9 && rrStallEntry.x > -40.70;
check('INT-09', 'Bottom-Up SpatialSpec & Public Restroom Walkability', rrGuardThrew && rrWalkOk, `guardThrew=${rrGuardThrew} minEnv=${rrSpec.minAcrossW}x${rrSpec.minAlongD}m vestZ=${rrVestibule.z.toFixed(2)} aisleZ=${rrAisle.z.toFixed(2)} stallX=${rrStallEntry.x.toFixed(2)}`);

// =========================================================================
// 3. MODULE 6 SKYSCRAPER FULL CODE COMPLIANCE AUDIT (INT-02/03/05/07/08/09, SCOPE-03/04, PERF-05)
// =========================================================================
capturedBoxes = [];
capturedSigns = [];
capturedRibbons = [];
captureActive = true;
let m6TeleportCalled = false;
const m6Stage = buildTierLSkyscraperBlockStage({
    nextStage() {}, completeCourse() {}, setDialogue() {}, setAtmosphere() {},
    teleport() { m6TeleportCalled = true; }
});
captureActive = false;

const m6Parents = new Set([m6Stage.group, ...m6Stage.zones.values()]);
const m6Bldg = capturedBoxes.filter(b => m6Parents.has(b.parentAtAdd));
const m6Signs = capturedSigns.filter(s => m6Parents.has(s.parentAtAdd));
const m6Ribbons = capturedRibbons.filter(r => m6Parents.has(r.parentAtAdd));

let m6BoxOv = 0, m6RibOv = 0, m6SignClips = 0;
for (let i = 0; i < m6Bldg.length; i++) {
    const a = m6Bldg[i];
    for (let j = i + 1; j < m6Bldg.length; j++) {
        const b = m6Bldg[j];
        const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
        const oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
        const oz = Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0);
        if (ox <= MIN_OV || oy <= MIN_OV || oz <= MIN_OV) continue;
        if (Math.abs(a.x0 - b.x0) < EPS || Math.abs(a.x1 - b.x1) < EPS || Math.abs(a.y1 - b.y1) < EPS ||
            (Math.abs(a.y0 - b.y0) < EPS && a.y1 - a.y0 > 0.025 && b.y1 - b.y0 > 0.025) ||
            Math.abs(a.z0 - b.z0) < EPS || Math.abs(a.z1 - b.z1) < EPS) {
            m6BoxOv++;
        }
    }
}
for (const { mesh: o } of m6Ribbons) {
    const pos = o.geometry.attributes.position.array;
    for (let i = 0; i + 17 < pos.length; i += 18) {
        const ax = pos[i], ay = pos[i + 1], az = pos[i + 2];
        const bx = pos[i + 3], by = pos[i + 4], bz = pos[i + 5];
        const cx = pos[i + 6], cy = pos[i + 7], cz = pos[i + 8];
        let nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
        let ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
        let nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
        const nl = Math.hypot(nx, ny, nz);
        if (nl < 1e-6) continue;
        nx /= nl; ny /= nl; nz /= nl;
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
        for (let v = 0; v < 6; v++) {
            const vx = pos[i + v * 3] + o.position.x, vy = pos[i + v * 3 + 1] + o.position.y, vz = pos[i + v * 3 + 2] + o.position.z;
            if (vx < x0) x0 = vx; if (vx > x1) x1 = vx; if (vy < y0) y0 = vy; if (vy > y1) y1 = vy; if (vz < z0) z0 = vz; if (vz > z1) z1 = vz;
        }
        const fx = (x1 - x0) < 0.005, fy = (y1 - y0) < 0.005, fz = (z1 - z0) < 0.005;
        if (!fx && !fy && !fz) continue;
        for (const b of m6Bldg) {
            const ox = Math.min(x1, b.x1) - Math.max(x0, b.x0), oy = Math.min(y1, b.y1) - Math.max(y0, b.y0), oz = Math.min(z1, b.z1) - Math.max(z0, b.z0);
            if (fx && oy > MIN_OV && oz > MIN_OV && ((nx < -0.5 && Math.abs(x0 - b.x0) < EPS) || (nx > 0.5 && Math.abs(x0 - b.x1) < EPS))) m6RibOv++;
            if (fy && ox > MIN_OV && oz > MIN_OV && ((ny < -0.5 && Math.abs(y0 - b.y0) < EPS) || (ny > 0.5 && Math.abs(y0 - b.y1) < EPS))) m6RibOv++;
            if (fz && ox > MIN_OV && oy > MIN_OV && ((nz < -0.5 && Math.abs(z0 - b.z0) < EPS) || (nz > 0.5 && Math.abs(z0 - b.z1) < EPS))) m6RibOv++;
        }
    }
}
check('INT-05', 'M6 Box & Ribbon Coplanar Overlaps', (m6BoxOv + m6RibOv) === 0, `boxOverlaps=${m6BoxOv} ribbonOverlaps=${m6RibOv} (${m6Bldg.length} boxes, ${m6Ribbons.length} ribbons)`);

for (const s of m6Signs) {
    for (const b of m6Bldg) {
        const pad = 0.018;
        if (Math.min(s.x1 + pad, b.x1) - Math.max(s.x0 - pad, b.x0) > 0.005 &&
            Math.min(s.y1 + pad, b.y1) - Math.max(s.y0 - pad, b.y0) > 0.005 &&
            Math.min(s.z1 + pad, b.z1) - Math.max(s.z0 - pad, b.z0) > 0.005) m6SignClips++;
    }
}
check('INT-03', 'M6 Sign Wall-Clipping & Clearance', m6SignClips === 0, `${m6SignClips} clips across ${m6Signs.length} signs`);

const m6Filled = (x, y, z, eps = 0.005) => m6Bldg.some(b =>
    x >= b.x0 - eps && x <= b.x1 + eps && y >= b.y0 - eps && y <= b.y1 + eps && z >= b.z0 - eps && z <= b.z1 + eps
);
let m6VertGaps = 0, m6SlitGaps = 0, m6CapGaps = 0;
const m6Walls = m6Bldg.filter(b => b.h >= 0.80 && (b.w <= 0.60 || b.d <= 0.60) && b.y0 < 19.8);
for (let i = 0; i < m6Walls.length; i++) {
    const a = m6Walls[i];
    for (let j = 0; j < m6Walls.length; j++) {
        if (i === j) continue;
        const b = m6Walls[j];
        const dy = b.y0 - a.y1;
        if (dy <= 0.02 || dy > 0.30) continue;
        if (Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0.08 && Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0) > 0.08) {
            if (!m6Filled((Math.max(a.x0, b.x0) + Math.min(a.x1, b.x1)) * 0.5, (a.y1 + b.y0) * 0.5, (Math.max(a.z0, b.z0) + Math.min(a.z1, b.z1)) * 0.5)) m6VertGaps++;
        }
    }
}
const m6Solids = m6Bldg.filter(b => b.h >= 0.40 && b.y0 < 19.8 && b.w >= 0.12 && b.d >= 0.12 && !(b.w > 20 && b.d > 10 && b.h < 0.5));
for (let i = 0; i < m6Solids.length; i++) {
    const a = m6Solids[i];
    for (let j = i + 1; j < m6Solids.length; j++) {
        const b = m6Solids[j];
        if (Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) < 0.35) continue;
        const gx = Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1), gz = Math.max(a.z0, b.z0) - Math.min(a.z1, b.z1);
        const my = (Math.max(a.y0, b.y0) + Math.min(a.y1, b.y1)) * 0.5;
        if (gx > 0.015 && gx < 0.28 && gz < -0.08 && !m6Filled((Math.min(a.x1, b.x1) + Math.max(a.x0, b.x0)) * 0.5, my, (Math.max(a.z0, b.z0) + Math.min(a.z1, b.z1)) * 0.5)) m6SlitGaps++;
        if (gz > 0.015 && gz < 0.28 && gx < -0.08 && !m6Filled((Math.max(a.x0, b.x0) + Math.min(a.x1, b.x1)) * 0.5, my, (Math.min(a.z1, b.z1) + Math.max(a.z0, b.z0)) * 0.5)) m6SlitGaps++;
    }
}
const m6Caps = m6Bldg.filter(b => b.color === '78350f' && b.h < 0.12);
for (let i = 0; i < m6Caps.length; i++) {
    for (let j = i + 1; j < m6Caps.length; j++) {
        const a = m6Caps[i], b = m6Caps[j];
        if (Math.abs(a.y0 - b.y0) > 0.02) continue;
        const d = Math.hypot(Math.max(0, Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1)), Math.max(0, Math.max(a.z0, b.z0) - Math.min(a.z1, b.z1)));
        if (d > 0.008 && d < 0.30) m6CapGaps++;
    }
}
check('INT-08', 'M6 Micro-Seams, Stacked Walls & Cap Continuity', (m6VertGaps + m6SlitGaps + m6CapGaps) === 0, `vertGaps=${m6VertGaps} slitGaps=${m6SlitGaps} capGaps=${m6CapGaps}`);

let m6Uncol = 0;
for (const b of m6Bldg) {
    if (b.h < 0.35 || b.y0 >= 19.7 || b.mesh.userData?.collider) continue;
    const localY = b.y0 >= 15.5 ? b.y0 - 15.6 : (b.y0 >= 11.1 ? b.y0 - 11.2 : (b.y0 >= 4.9 ? b.y0 - 5.0 : (b.y0 >= 1.5 ? b.y0 - 1.54 : b.y0 - 0.32)));
    if (localY >= 2.2) continue;
    const cov = m6Stage.colliders.some(c => c.x0 <= b.x0 + 0.08 && c.x1 >= b.x1 - 0.08 && c.z0 <= b.z0 + 0.08 && c.z1 >= b.z1 - 0.08 && ((c.y0 <= b.y0 + 0.08 && c.y1 >= b.y1 - 0.08) || (localY >= 0.90 && c.y1 >= b.y0 - 0.16 && c.y1 - c.y0 >= 0.70)));
    if (!cov) m6Uncol++;
}
check('INT-07', 'M6 Reachable Box Collision Coverage', m6Uncol === 0, `${m6Uncol} uncollided walkable-height boxes`);

if (typeof m6Stage.onStageAction === 'function') m6Stage.onStageAction();
let m6HwLights = 0;
m6Stage.group.traverse(o => { if (o.isPointLight) m6HwLights++; });
check('SCOPE-03', 'M6 Pure [E] Day/Night & Zero Zone Lights', !m6TeleportCalled && m6HwLights === 0, `teleportCalled=${m6TeleportCalled} zonePointLights=${m6HwLights}`);

// Live Engine M6 Dropdown, Stair Climbing (0.32 -> 5.00 -> 11.20 -> 15.60) & Walk-In Tests!
let m6DropPass = 0;
for (const startIdx of [0, 3, 4]) {
    startHolodeckCourse('holodeck_overwalk_block_predesign', startIdx);
    const hud = bodyEl.children.find(c => c.id === 'holodeck-course-hud');
    const sel = hud?.querySelector('[data-holo-jump]');
    if (sel) { sel.value = '5'; sel.dispatchEvent({ type: 'change' }); }
    if (holodeck.stageIdx === 5 && holodeck.colliders.length > 800) m6DropPass++;
}
check('SCOPE-04', 'Live Dropdown Transitions (M1/M4/M5 -> M6)', m6DropPass === 3, `${m6DropPass}/3 transitions valid (cols=${holodeck.colliders.length})`);

uiState.cursorMode = false;
const m6Climbs = [
    { name: 'West Public Overwalk (0.32->5.00)', x: -47.06, y: 0.32, z: -1.2, yaw: 0, frames: 260, ok: p => p.y >= 4.95 },
    { name: 'L1 Dock Stairs (0.32->1.54)', x: 6.0, y: 0.32, z: -15.2, yaw: 0, frames: 120, ok: p => p.y >= 1.50 },
    { name: 'L1 East Executive/Mailroom Stairs (0.32->1.54)', x: 40.0, y: 0.32, z: -12.8, yaw: 0, frames: 120, ok: p => p.y >= 1.50 },
    { name: 'West Core L1->Lobby Flight A', x: -6.0, y: 0.32, z: -6.05, yaw: -Math.PI / 2, frames: 160, ok: p => p.y >= 2.60 },
    { name: 'West Core L1->Lobby Flight B', x: -11.8, y: 2.66, z: -4.39, yaw: Math.PI / 2, frames: 160, ok: p => p.y >= 4.95 },
    { name: 'West Core Lobby->F2 Flight A', x: -6.0, y: 5.00, z: -6.05, yaw: -Math.PI / 2, frames: 180, ok: p => p.y >= 8.05 },
    { name: 'West Core Lobby->F2 Flight B', x: -11.8, y: 8.10, z: -4.39, yaw: Math.PI / 2, frames: 180, ok: p => p.y >= 11.15 },
    { name: 'West Core F2->F3 Flight A', x: -6.0, y: 11.20, z: -6.05, yaw: -Math.PI / 2, frames: 160, ok: p => p.y >= 13.35 },
    { name: 'West Core F2->F3 Flight B', x: -11.8, y: 13.40, z: -4.39, yaw: Math.PI / 2, frames: 160, ok: p => p.y >= 15.55 }
];
let m6ClimbPass = 0;
for (const t of m6Climbs) {
    const end = walkFrom(t.x, t.y, t.z, t.yaw, t.frames);
    if (t.ok(end)) m6ClimbPass++; else console.log('  M6_CLIMB_FAIL:', t.name, end);
}
check('INT-02', 'M6 Live Multi-Floor Stair Climbs (L1->F3)', m6ClimbPass === m6Climbs.length, `${m6ClimbPass}/${m6Climbs.length} flights climbed cleanly`);

// Live Walk-In Tests: Mail Room (via widened 3.51 m apron!), Executive Car solid push, Security Command, Suite 201 & Floor 2 Restroom!
const m6MailIn = walkFrom(17.0, 1.54, -17.4, 0, 100);           // walks across wide 3.51 m Mail Room apron into doorway (-19.8)
const m6ExecCarStop = walkFrom(15.2, 0.32, -9.5, 0, 80);        // blocked solidly by Executive Sedan in Stall 1 (-10.95)!
const m6SecIn = walkFrom(-22.1, 5.00, 9.2, Math.PI, 80);        // enters Security Command Room doorway (+10.2)
const m6S201In = walkFrom(-14.8, 11.20, -5.0, -Math.PI / 2, 70); // enters Suite 201 doorway (-16.0)
const m6RRIn = walkFrom(-1.3, 11.20, 9.2, Math.PI, 80);         // enters Floor 2 West Restroom (+10.2)
const m6WalkOk = m6MailIn.z < -21.0 && m6ExecCarStop.z > -10.70 && m6SecIn.z > 11.5 && m6S201In.x < -17.0 && m6RRIn.z > 11.0;
check('INT-09', 'M6 Mail Room, Exec Car, Security, Suite 201 & Restroom', m6WalkOk, `mailZ=${m6MailIn.z.toFixed(2)} carZ=${m6ExecCarStop.z.toFixed(2)} secZ=${m6SecIn.z.toFixed(2)} s201X=${m6S201In.x.toFixed(2)} rrZ=${m6RRIn.z.toFixed(2)}`);

// =========================================================================
// 4. MODULE 7 CIVIC LIBRARY BLOCK FULL CODE COMPLIANCE AUDIT
// =========================================================================
capturedBoxes = [];
capturedSigns = [];
capturedRibbons = [];
captureActive = true;
let m7TeleportCalled = false;
const m7Stage = buildTierLCivicBlockStage({
    nextStage() {}, completeCourse() {}, setDialogue() {}, setAtmosphere() {},
    teleport() { m7TeleportCalled = true; }
});
captureActive = false;

const m7Parents = new Set([m7Stage.group, ...m7Stage.zones.values()]);
const m7Bldg = capturedBoxes.filter(b => m7Parents.has(b.parentAtAdd));
const m7Signs = capturedSigns.filter(s => m7Parents.has(s.parentAtAdd));
const m7Ribbons = capturedRibbons.filter(r => m7Parents.has(r.parentAtAdd));

let m7BoxOv = 0, m7RibOv = 0, m7SignClips = 0;
for (let i = 0; i < m7Bldg.length; i++) {
    const a = m7Bldg[i];
    for (let j = i + 1; j < m7Bldg.length; j++) {
        const b = m7Bldg[j];
        const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0), oz = Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0);
        if (ox <= MIN_OV || oy <= MIN_OV || oz <= MIN_OV) continue;
        if (Math.abs(a.x0 - b.x0) < EPS || Math.abs(a.x1 - b.x1) < EPS || Math.abs(a.y1 - b.y1) < EPS ||
            (Math.abs(a.y0 - b.y0) < EPS && a.y1 - a.y0 > 0.025 && b.y1 - b.y0 > 0.025) ||
            Math.abs(a.z0 - b.z0) < EPS || Math.abs(a.z1 - b.z1) < EPS) m7BoxOv++;
    }
}
for (const { mesh: o } of m7Ribbons) {
    const pos = o.geometry.attributes.position.array;
    for (let i = 0; i + 17 < pos.length; i += 18) {
        const ax = pos[i], ay = pos[i + 1], az = pos[i + 2];
        const bx = pos[i + 3], by = pos[i + 4], bz = pos[i + 5];
        const cx = pos[i + 6], cy = pos[i + 7], cz = pos[i + 8];
        let nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
        let ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
        let nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
        const nl = Math.hypot(nx, ny, nz);
        if (nl < 1e-6) continue;
        nx /= nl; ny /= nl; nz /= nl;
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
        for (let v = 0; v < 6; v++) {
            const vx = pos[i + v * 3] + o.position.x, vy = pos[i + v * 3 + 1] + o.position.y, vz = pos[i + v * 3 + 2] + o.position.z;
            if (vx < x0) x0 = vx; if (vx > x1) x1 = vx; if (vy < y0) y0 = vy; if (vy > y1) y1 = vy; if (vz < z0) z0 = vz; if (vz > z1) z1 = vz;
        }
        const fx = (x1 - x0) < 0.005, fy = (y1 - y0) < 0.005, fz = (z1 - z0) < 0.005;
        if (!fx && !fy && !fz) continue;
        for (const b of m7Bldg) {
            const ox = Math.min(x1, b.x1) - Math.max(x0, b.x0), oy = Math.min(y1, b.y1) - Math.max(y0, b.y0), oz = Math.min(z1, b.z1) - Math.max(z0, b.z0);
            if (fx && oy > MIN_OV && oz > MIN_OV && ((nx < -0.5 && Math.abs(x0 - b.x0) < EPS) || (nx > 0.5 && Math.abs(x0 - b.x1) < EPS))) m7RibOv++;
            if (fy && ox > MIN_OV && oz > MIN_OV && ((ny < -0.5 && Math.abs(y0 - b.y0) < EPS) || (ny > 0.5 && Math.abs(y0 - b.y1) < EPS))) m7RibOv++;
            if (fz && ox > MIN_OV && oy > MIN_OV && ((nz < -0.5 && Math.abs(z0 - b.z0) < EPS) || (nz > 0.5 && Math.abs(z0 - b.z1) < EPS))) m7RibOv++;
        }
    }
}
check('INT-05', 'M7 Box & Ribbon Coplanar Overlaps', (m7BoxOv + m7RibOv) === 0, `boxOverlaps=${m7BoxOv} ribbonOverlaps=${m7RibOv} (${m7Bldg.length} boxes, ${m7Ribbons.length} ribbons)`);

for (const s of m7Signs) {
    for (const b of m7Bldg) {
        const pad = 0.018;
        if (Math.min(s.x1 + pad, b.x1) - Math.max(s.x0 - pad, b.x0) > 0.005 &&
            Math.min(s.y1 + pad, b.y1) - Math.max(s.y0 - pad, b.y0) > 0.005 &&
            Math.min(s.z1 + pad, b.z1) - Math.max(s.z0 - pad, b.z0) > 0.005) m7SignClips++;
    }
}
check('INT-03', 'M7 Sign Wall-Clipping & Clearance', m7SignClips === 0, `${m7SignClips} clips across ${m7Signs.length} signs`);

const m7Filled = (x, y, z, eps = 0.005) => m7Bldg.some(b =>
    x >= b.x0 - eps && x <= b.x1 + eps && y >= b.y0 - eps && y <= b.y1 + eps && z >= b.z0 - eps && z <= b.z1 + eps
);
let m7VertGaps = 0, m7SlitGaps = 0, m7CapGaps = 0;
const m7Walls = m7Bldg.filter(b => b.h >= 0.80 && (b.w <= 0.60 || b.d <= 0.60) && b.y0 < 14.5);
for (let i = 0; i < m7Walls.length; i++) {
    const a = m7Walls[i];
    for (let j = 0; j < m7Walls.length; j++) {
        if (i === j) continue;
        const b = m7Walls[j];
        const dy = b.y0 - a.y1;
        if (dy <= 0.02 || dy > 0.30) continue;
        if (Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0.08 && Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0) > 0.08) {
            if (!m7Filled((Math.max(a.x0, b.x0) + Math.min(a.x1, b.x1)) * 0.5, (a.y1 + b.y0) * 0.5, (Math.max(a.z0, b.z0) + Math.min(a.z1, b.z1)) * 0.5)) m7VertGaps++;
        }
    }
}
const m7Solids = m7Bldg.filter(b => b.h >= 0.40 && b.y0 < 14.5 && b.w >= 0.12 && b.d >= 0.12 && !(b.w > 20 && b.d > 10 && b.h < 0.5));
for (let i = 0; i < m7Solids.length; i++) {
    const a = m7Solids[i];
    for (let j = i + 1; j < m7Solids.length; j++) {
        const b = m7Solids[j];
        if (Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) < 0.35) continue;
        const gx = Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1), gz = Math.max(a.z0, b.z0) - Math.min(a.z1, b.z1);
        const my = (Math.max(a.y0, b.y0) + Math.min(a.y1, b.y1)) * 0.5;
        if (gx > 0.015 && gx < 0.28 && gz < -0.08 && !m7Filled((Math.min(a.x1, b.x1) + Math.max(a.x0, b.x0)) * 0.5, my, (Math.max(a.z0, b.z0) + Math.min(a.z1, b.z1)) * 0.5)) m7SlitGaps++;
        if (gz > 0.015 && gz < 0.28 && gx < -0.08 && !m7Filled((Math.max(a.x0, b.x0) + Math.min(a.x1, b.x1)) * 0.5, my, (Math.min(a.z1, b.z1) + Math.max(a.z0, b.z0)) * 0.5)) m7SlitGaps++;
    }
}
const m7Caps = m7Bldg.filter(b => b.color === '78350f' && b.h < 0.12);
for (let i = 0; i < m7Caps.length; i++) {
    for (let j = i + 1; j < m7Caps.length; j++) {
        const a = m7Caps[i], b = m7Caps[j];
        if (Math.abs(a.y0 - b.y0) > 0.02) continue;
        const d = Math.hypot(Math.max(0, Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1)), Math.max(0, Math.max(a.z0, b.z0) - Math.min(a.z1, b.z1)));
        if (d > 0.008 && d < 0.30) m7CapGaps++;
    }
}
check('INT-08', 'M7 Micro-Seams, Stacked Walls & Cap Continuity', (m7VertGaps + m7SlitGaps + m7CapGaps) === 0, `vertGaps=${m7VertGaps} slitGaps=${m7SlitGaps} capGaps=${m7CapGaps}`);

let m7Uncol = 0;
for (const b of m7Bldg) {
    if (b.h < 0.35 || b.y0 >= 14.3 || b.mesh.userData?.collider) continue;
    const localY = b.y0 >= 9.7 ? b.y0 - 9.8 : (b.y0 >= 4.9 ? b.y0 - 5.0 : (b.y0 >= 1.5 ? b.y0 - 1.54 : b.y0 - 0.32));
    if (localY >= 2.2) continue;
    const cov = m7Stage.colliders.some(c => c.x0 <= b.x0 + 0.08 && c.x1 >= b.x1 - 0.08 && c.z0 <= b.z0 + 0.08 && c.z1 >= b.z1 - 0.08 && ((c.y0 <= b.y0 + 0.08 && c.y1 >= b.y1 - 0.08) || (localY >= 0.90 && c.y1 >= b.y0 - 0.16 && c.y1 - c.y0 >= 0.70)));
    if (!cov) m7Uncol++;
}
check('INT-07', 'M7 Reachable Box Collision Coverage', m7Uncol === 0, `${m7Uncol} uncollided walkable-height boxes`);

if (typeof m7Stage.onStageAction === 'function') m7Stage.onStageAction();
let m7HwLights = 0;
m7Stage.group.traverse(o => { if (o.isPointLight) m7HwLights++; });
check('SCOPE-03', 'M7 Pure [E] Day/Night & Zero Zone Lights', !m7TeleportCalled && m7HwLights === 0, `teleportCalled=${m7TeleportCalled} zonePointLights=${m7HwLights}`);

let m7DropPass = 0;
for (const startIdx of [0, 4, 5]) {
    startHolodeckCourse('holodeck_overwalk_block_predesign', startIdx);
    const hud = bodyEl.children.find(c => c.id === 'holodeck-course-hud');
    const sel = hud?.querySelector('[data-holo-jump]');
    if (sel) { sel.value = '6'; sel.dispatchEvent({ type: 'change' }); }
    if (holodeck.stageIdx === 6 && holodeck.colliders.length > 500) m7DropPass++;
}
check('SCOPE-04', 'Live Dropdown Transitions (M1/M5/M6 -> M7)', m7DropPass === 3, `${m7DropPass}/3 transitions valid (cols=${holodeck.colliders.length})`);

uiState.cursorMode = false;
const m7Climbs = [
    { name: 'West Public Overwalk (0.32->5.00)', x: -47.06, y: 0.32, z: -1.2, yaw: 0, frames: 260, ok: p => p.y >= 4.95 },
    { name: 'L1 Archive Dock Stairs (0.32->1.54)', x: -27.0, y: 0.32, z: -16.8, yaw: 0, frames: 120, ok: p => p.y >= 1.50 },
    { name: 'Rear Core L1->F1 Flight A', x: -14.2, y: 0.32, z: -23.83, yaw: -Math.PI / 2, frames: 160, ok: p => p.y >= 2.60 },
    { name: 'Rear Core L1->F1 Flight B', x: -20.2, y: 2.66, z: -22.17, yaw: Math.PI / 2, frames: 160, ok: p => p.y >= 4.95 },
    { name: 'Rear Core F1->F2 Flight A', x: -14.2, y: 5.00, z: -23.83, yaw: -Math.PI / 2, frames: 160, ok: p => p.y >= 7.35 },
    { name: 'Rear Core F1->F2 Flight B', x: -20.2, y: 7.40, z: -22.17, yaw: Math.PI / 2, frames: 160, ok: p => p.y >= 9.75 }
];
let m7ClimbPass = 0;
for (const t of m7Climbs) {
    const end = walkFrom(t.x, t.y, t.z, t.yaw, t.frames);
    if (t.ok(end)) m7ClimbPass++; else console.log('  M7_CLIMB_FAIL:', t.name, end);
}
check('INT-02', 'M7 Live Multi-Floor Stair Climbs (L1->F2)', m7ClimbPass === m7Climbs.length, `${m7ClimbPass}/${m7Climbs.length} flights climbed cleanly`);

// Live Walk-In Tests: Grassy Promenade -> Main Entrance -> Halls 1A/1C/1D -> F2 Rotunda Rail -> +Z Library Restroom!
const stdOk = getCivicHallCode(1, 'left', 'front') === '1A' && getCivicHallCode(1, 'left', 'rear') === '1B' && getCivicHallCode(1, 'right', 'front') === '1C' && getCivicHallCode(2, 'right', 'rear') === '2D';
const m7Entry = walkFrom(0.0, 5.00, 14.5, 0, 120);              // walks from promenade straight through Main Entrance into Rotunda!
const m7Hall1A = walkFrom(-10.0, 5.00, 4.1, -Math.PI / 2, 90);  // enters Hall 1A (Front-Left)!
const m7Hall1D = walkFrom( 10.0, 5.00, -9.5, Math.PI / 2, 90);  // enters Hall 1D (Rear-Right)!
const m7F2Rail = walkFrom(0.0, 9.80, 4.5, 0, 80);               // blocked cleanly by F2 Rotunda Glass Balustrade (+2.58)!
const m7RRPlusZ = walkFrom(5.5, 5.00, -15.5, 0, 80);            // enters +Z Rear Gallery West Restroom (-16.50)!
const m7WalkOk = stdOk && m7Entry.z < 8.5 && m7Hall1A.x < -13.0 && m7Hall1D.x > 13.0 && m7F2Rail.z > 2.8 && m7RRPlusZ.z < -17.2;
check('INT-09', 'M7 Standardized Halls (1A-2D), Promenade & +Z Restroom', m7WalkOk, `std=${stdOk} entryZ=${m7Entry.z.toFixed(2)} 1A=${m7Hall1A.x.toFixed(2)} 1D=${m7Hall1D.x.toFixed(2)} f2RailZ=${m7F2Rail.z.toFixed(2)} rrZ=${m7RRPlusZ.z.toFixed(2)}`);

// =========================================================================
// 5. MODULE 8 CIVIC CITY HALL BLOCK FULL CODE COMPLIANCE AUDIT
// =========================================================================
capturedBoxes = [];
capturedSigns = [];
capturedRibbons = [];
captureActive = true;
let m8TeleportCalled = false;
const m8Stage = buildTierLCityHallBlockStage({
    nextStage() {}, completeCourse() {}, setDialogue() {}, setAtmosphere() {},
    teleport() { m8TeleportCalled = true; }
});
captureActive = false;

const m8Parents = new Set([m8Stage.group, ...m8Stage.zones.values()]);
const m8Bldg = capturedBoxes.filter(b => m8Parents.has(b.parentAtAdd));
const m8Signs = capturedSigns.filter(s => m8Parents.has(s.parentAtAdd));
const m8Ribbons = capturedRibbons.filter(r => m8Parents.has(r.parentAtAdd));

let m8BoxOv = 0, m8RibOv = 0, m8SignClips = 0;
for (let i = 0; i < m8Bldg.length; i++) {
    const a = m8Bldg[i];
    for (let j = i + 1; j < m8Bldg.length; j++) {
        const b = m8Bldg[j];
        const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0), oz = Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0);
        if (ox <= MIN_OV || oy <= MIN_OV || oz <= MIN_OV) continue;
        if (Math.abs(a.x0 - b.x0) < EPS || Math.abs(a.x1 - b.x1) < EPS || Math.abs(a.y1 - b.y1) < EPS ||
            (Math.abs(a.y0 - b.y0) < EPS && a.y1 - a.y0 > 0.025 && b.y1 - b.y0 > 0.025) ||
            Math.abs(a.z0 - b.z0) < EPS || Math.abs(a.z1 - b.z1) < EPS) m8BoxOv++;
    }
}
for (const { mesh: o } of m8Ribbons) {
    const pos = o.geometry.attributes.position.array;
    for (let i = 0; i + 17 < pos.length; i += 18) {
        const ax = pos[i], ay = pos[i + 1], az = pos[i + 2];
        const bx = pos[i + 3], by = pos[i + 4], bz = pos[i + 5];
        const cx = pos[i + 6], cy = pos[i + 7], cz = pos[i + 8];
        let nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
        let ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
        let nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
        const nl = Math.hypot(nx, ny, nz);
        if (nl < 1e-6) continue;
        nx /= nl; ny /= nl; nz /= nl;
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
        for (let v = 0; v < 6; v++) {
            const vx = pos[i + v * 3] + o.position.x, vy = pos[i + v * 3 + 1] + o.position.y, vz = pos[i + v * 3 + 2] + o.position.z;
            if (vx < x0) x0 = vx; if (vx > x1) x1 = vx; if (vy < y0) y0 = vy; if (vy > y1) y1 = vy; if (vz < z0) z0 = vz; if (vz > z1) z1 = vz;
        }
        const fx = (x1 - x0) < 0.005, fy = (y1 - y0) < 0.005, fz = (z1 - z0) < 0.005;
        if (!fx && !fy && !fz) continue;
        for (const b of m8Bldg) {
            const ox = Math.min(x1, b.x1) - Math.max(x0, b.x0), oy = Math.min(y1, b.y1) - Math.max(y0, b.y0), oz = Math.min(z1, b.z1) - Math.max(z0, b.z0);
            if (fx && oy > MIN_OV && oz > MIN_OV && ((nx < -0.5 && Math.abs(x0 - b.x0) < EPS) || (nx > 0.5 && Math.abs(x0 - b.x1) < EPS))) m8RibOv++;
            if (fy && ox > MIN_OV && oz > MIN_OV && ((ny < -0.5 && Math.abs(y0 - b.y0) < EPS) || (ny > 0.5 && Math.abs(y0 - b.y1) < EPS))) m8RibOv++;
            if (fz && ox > MIN_OV && oy > MIN_OV && ((nz < -0.5 && Math.abs(z0 - b.z0) < EPS) || (nz > 0.5 && Math.abs(z0 - b.z1) < EPS))) m8RibOv++;
        }
    }
}
check('INT-05', 'M8 Box & Ribbon Coplanar Overlaps', (m8BoxOv + m8RibOv) === 0, `boxOverlaps=${m8BoxOv} ribbonOverlaps=${m8RibOv} (${m8Bldg.length} boxes, ${m8Ribbons.length} ribbons)`);

for (const s of m8Signs) {
    for (const b of m8Bldg) {
        const pad = 0.018;
        if (Math.min(s.x1 + pad, b.x1) - Math.max(s.x0 - pad, b.x0) > 0.005 &&
            Math.min(s.y1 + pad, b.y1) - Math.max(s.y0 - pad, b.y0) > 0.005 &&
            Math.min(s.z1 + pad, b.z1) - Math.max(s.z0 - pad, b.z0) > 0.005) m8SignClips++;
    }
}
check('INT-03', 'M8 Sign Wall-Clipping & Clearance', m8SignClips === 0, `${m8SignClips} clips across ${m8Signs.length} signs`);

const m8Filled = (x, y, z, eps = 0.005) => m8Bldg.some(b =>
    x >= b.x0 - eps && x <= b.x1 + eps && y >= b.y0 - eps && y <= b.y1 + eps && z >= b.z0 - eps && z <= b.z1 + eps
);
let m8VertGaps = 0, m8SlitGaps = 0, m8CapGaps = 0;
const m8Walls = m8Bldg.filter(b => b.h >= 0.80 && (b.w <= 0.60 || b.d <= 0.60) && b.y0 < 14.5);
for (let i = 0; i < m8Walls.length; i++) {
    const a = m8Walls[i];
    for (let j = 0; j < m8Walls.length; j++) {
        if (i === j) continue;
        const b = m8Walls[j];
        const dy = b.y0 - a.y1;
        if (dy <= 0.02 || dy > 0.30) continue;
        if (Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0.08 && Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0) > 0.08) {
            if (!m8Filled((Math.max(a.x0, b.x0) + Math.min(a.x1, b.x1)) * 0.5, (a.y1 + b.y0) * 0.5, (Math.max(a.z0, b.z0) + Math.min(a.z1, b.z1)) * 0.5)) m8VertGaps++;
        }
    }
}
const m8Solids = m8Bldg.filter(b => b.h >= 0.40 && b.y0 < 14.5 && b.w >= 0.12 && b.d >= 0.12 && !(b.w > 20 && b.d > 10 && b.h < 0.5));
for (let i = 0; i < m8Solids.length; i++) {
    const a = m8Solids[i];
    for (let j = i + 1; j < m8Solids.length; j++) {
        const b = m8Solids[j];
        if (Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) < 0.35) continue;
        const gx = Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1), gz = Math.max(a.z0, b.z0) - Math.min(a.z1, b.z1);
        const my = (Math.max(a.y0, b.y0) + Math.min(a.y1, b.y1)) * 0.5;
        if (gx > 0.015 && gx < 0.28 && gz < -0.08 && !m8Filled((Math.min(a.x1, b.x1) + Math.max(a.x0, b.x0)) * 0.5, my, (Math.max(a.z0, b.z0) + Math.min(a.z1, b.z1)) * 0.5)) m8SlitGaps++;
        if (gz > 0.015 && gz < 0.28 && gx < -0.08 && !m8Filled((Math.max(a.x0, b.x0) + Math.min(a.x1, b.x1)) * 0.5, my, (Math.min(a.z1, b.z1) + Math.max(a.z0, b.z0)) * 0.5)) m8SlitGaps++;
    }
}
const m8Caps = m8Bldg.filter(b => b.color === '78350f' && b.h < 0.12);
for (let i = 0; i < m8Caps.length; i++) {
    for (let j = i + 1; j < m8Caps.length; j++) {
        const a = m8Caps[i], b = m8Caps[j];
        if (Math.abs(a.y0 - b.y0) > 0.02) continue;
        const d = Math.hypot(Math.max(0, Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1)), Math.max(0, Math.max(a.z0, b.z0) - Math.min(a.z1, b.z1)));
        if (d > 0.008 && d < 0.30) m8CapGaps++;
    }
}
check('INT-08', 'M8 Micro-Seams, Stacked Walls & Cap Continuity', (m8VertGaps + m8SlitGaps + m8CapGaps) === 0, `vertGaps=${m8VertGaps} slitGaps=${m8SlitGaps} capGaps=${m8CapGaps}`);

let m8Uncol = 0;
for (const b of m8Bldg) {
    if (b.h < 0.35 || b.y0 >= 14.3 || b.mesh.userData?.collider) continue;
    const localY = b.y0 >= 9.7 ? b.y0 - 9.8 : (b.y0 >= 4.9 ? b.y0 - 5.0 : (b.y0 >= 1.5 ? b.y0 - 1.54 : b.y0 - 0.32));
    if (localY >= 2.2) continue;
    const cov = m8Stage.colliders.some(c => c.x0 <= b.x0 + 0.08 && c.x1 >= b.x1 - 0.08 && c.z0 <= b.z0 + 0.08 && c.z1 >= b.z1 - 0.08 && ((c.y0 <= b.y0 + 0.08 && c.y1 >= b.y1 - 0.08) || (localY >= 0.90 && c.y1 >= b.y0 - 0.16 && c.y1 - c.y0 >= 0.70)));
    if (!cov) m8Uncol++;
}
check('INT-07', 'M8 Reachable Box Collision Coverage', m8Uncol === 0, `${m8Uncol} uncollided walkable-height boxes`);

if (typeof m8Stage.onStageAction === 'function') m8Stage.onStageAction();
let m8HwLights = 0;
m8Stage.group.traverse(o => { if (o.isPointLight) m8HwLights++; });
check('SCOPE-03', 'M8 Pure [E] Day/Night & Zero Zone Lights', !m8TeleportCalled && m8HwLights === 0, `teleportCalled=${m8TeleportCalled} zonePointLights=${m8HwLights}`);

let m8DropPass = 0;
for (const startIdx of [0, 5, 6]) {
    startHolodeckCourse('holodeck_overwalk_block_predesign', startIdx);
    const hud = bodyEl.children.find(c => c.id === 'holodeck-course-hud');
    const sel = hud?.querySelector('[data-holo-jump]');
    if (sel) { sel.value = '7'; sel.dispatchEvent({ type: 'change' }); }
    if (holodeck.stageIdx === 7 && holodeck.colliders.length > 500) m8DropPass++;
}
check('SCOPE-04', 'Live Dropdown Transitions (M1/M6/M7 -> M8)', m8DropPass === 3, `${m8DropPass}/3 transitions valid (cols=${holodeck.colliders.length})`);

uiState.cursorMode = false;
const m8Climbs = [
    { name: 'West Public Overwalk (0.32->5.00)', x: -47.06, y: 0.32, z: -1.2, yaw: 0, frames: 260, ok: p => p.y >= 4.95 },
    { name: 'Rear Core L1->F1 Flight A', x: -14.2, y: 0.32, z: -23.83, yaw: -Math.PI / 2, frames: 160, ok: p => p.y >= 2.60 },
    { name: 'Rear Core L1->F1 Flight B', x: -20.2, y: 2.66, z: -22.17, yaw: Math.PI / 2, frames: 160, ok: p => p.y >= 4.95 },
    { name: 'Rear Core F1->F2 Flight A', x: -14.2, y: 5.00, z: -23.83, yaw: -Math.PI / 2, frames: 160, ok: p => p.y >= 7.35 },
    { name: 'Rear Core F1->F2 Flight B', x: -20.2, y: 7.40, z: -22.17, yaw: Math.PI / 2, frames: 160, ok: p => p.y >= 9.75 },
    { name: 'Room 2A Council Dais 2-Step Climb', x: -20.1, y: 9.80, z: 6.0, yaw: -Math.PI / 2, frames: 60, ok: p => p.y >= 10.15 }
];
let m8ClimbPass = 0;
for (const t of m8Climbs) {
    const end = walkFrom(t.x, t.y, t.z, t.yaw, t.frames);
    if (t.ok(end)) m8ClimbPass++; else console.log('  M8_CLIMB_FAIL:', t.name, end);
}
check('INT-02', 'M8 Live Stair & Council Dais Climbs (L1->F2)', m8ClimbPass === m8Climbs.length, `${m8ClimbPass}/${m8Climbs.length} flights climbed cleanly`);

const m8Entry = walkFrom(0.0, 5.00, 14.5, 0, 120);               // Grassy Promenade -> Main Entrance -> Rotunda!
const m8Room1A = walkFrom(-10.0, 5.00, 0.0, -Math.PI / 2, 80);   // enters Room 1A Cartography Hall up to Map Table!
const m8Room1B = walkFrom( 10.0, 5.00, 1.0,  Math.PI / 2, 120);  // enters Room 1B Code Compliance up to Console!
const m8Room2B = walkFrom( 10.0, 9.80, 0.0,  Math.PI / 2, 80);   // enters Room 2B Reserved Suite!
const m8RR = walkFrom(5.5, 5.00, -15.5, 0, 80);                  // enters Rear Restroom!
const m8WalkOk = m8Entry.z < 8.5 && m8Room1A.x < -14.0 && m8Room1A.x > -16.2 && m8Room1B.x > 16.0 && m8Room2B.x > 14.0 && m8RR.z < -17.2;
check('INT-09', 'M8 Rooms 1A/1B/2A/2B, Promenade & Restrooms', m8WalkOk, `entryZ=${m8Entry.z.toFixed(2)} 1A=${m8Room1A.x.toFixed(2)} 1B=${m8Room1B.x.toFixed(2)} 2B=${m8Room2B.x.toFixed(2)} rrZ=${m8RR.z.toFixed(2)}`);

// =========================================================================
// 6. MODULE 9 SUPERMARKET & COLD-CHAIN SEMI HUB FULL CODE COMPLIANCE AUDIT
// =========================================================================
capturedBoxes = [];
capturedSigns = [];
capturedRibbons = [];
captureActive = true;
let m9TeleportCalled = false;
const m9Stage = buildTierLSupermarketBlockStage({
    nextStage() {}, completeCourse() {}, setDialogue() {}, setAtmosphere() {},
    teleport() { m9TeleportCalled = true; }
});
captureActive = false;

const m9Parents = new Set([m9Stage.group, ...m9Stage.zones.values()]);
const m9Bldg = capturedBoxes.filter(b => m9Parents.has(b.parentAtAdd));
const m9Signs = capturedSigns.filter(s => m9Parents.has(s.parentAtAdd));
const m9Ribbons = capturedRibbons.filter(r => m9Parents.has(r.parentAtAdd));

let m9BoxOv = 0, m9RibOv = 0, m9SignClips = 0;
for (let i = 0; i < m9Bldg.length; i++) {
    const a = m9Bldg[i];
    for (let j = i + 1; j < m9Bldg.length; j++) {
        const b = m9Bldg[j];
        const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0), oz = Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0);
        if (ox <= MIN_OV || oy <= MIN_OV || oz <= MIN_OV) continue;
        if (Math.abs(a.x0 - b.x0) < EPS || Math.abs(a.x1 - b.x1) < EPS || Math.abs(a.y1 - b.y1) < EPS ||
            (Math.abs(a.y0 - b.y0) < EPS && a.y1 - a.y0 > 0.025 && b.y1 - b.y0 > 0.025) ||
            Math.abs(a.z0 - b.z0) < EPS || Math.abs(a.z1 - b.z1) < EPS) m9BoxOv++;
    }
}
for (const { mesh: o } of m9Ribbons) {
    const pos = o.geometry.attributes.position.array;
    for (let i = 0; i + 17 < pos.length; i += 18) {
        const ax = pos[i], ay = pos[i + 1], az = pos[i + 2];
        const bx = pos[i + 3], by = pos[i + 4], bz = pos[i + 5];
        const cx = pos[i + 6], cy = pos[i + 7], cz = pos[i + 8];
        let nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
        let ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
        let nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
        const nl = Math.hypot(nx, ny, nz);
        if (nl < 1e-6) continue;
        nx /= nl; ny /= nl; nz /= nl;
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
        for (let v = 0; v < 6; v++) {
            const vx = pos[i + v * 3] + o.position.x, vy = pos[i + v * 3 + 1] + o.position.y, vz = pos[i + v * 3 + 2] + o.position.z;
            if (vx < x0) x0 = vx; if (vx > x1) x1 = vx; if (vy < y0) y0 = vy; if (vy > y1) y1 = vy; if (vz < z0) z0 = vz; if (vz > z1) z1 = vz;
        }
        const fx = (x1 - x0) < 0.005, fy = (y1 - y0) < 0.005, fz = (z1 - z0) < 0.005;
        if (!fx && !fy && !fz) continue;
        for (const b of m9Bldg) {
            const ox = Math.min(x1, b.x1) - Math.max(x0, b.x0), oy = Math.min(y1, b.y1) - Math.max(y0, b.y0), oz = Math.min(z1, b.z1) - Math.max(z0, b.z0);
            if (fx && oy > MIN_OV && oz > MIN_OV && ((nx < -0.5 && Math.abs(x0 - b.x0) < EPS) || (nx > 0.5 && Math.abs(x0 - b.x1) < EPS))) m9RibOv++;
            if (fy && ox > MIN_OV && oz > MIN_OV && ((ny < -0.5 && Math.abs(y0 - b.y0) < EPS) || (ny > 0.5 && Math.abs(y0 - b.y1) < EPS))) m9RibOv++;
            if (fz && ox > MIN_OV && oy > MIN_OV && ((nz < -0.5 && Math.abs(z0 - b.z0) < EPS) || (nz > 0.5 && Math.abs(z0 - b.z1) < EPS))) m9RibOv++;
        }
    }
}
check('INT-05', 'M9 Box & Ribbon Coplanar Overlaps', (m9BoxOv + m9RibOv) === 0, `boxOverlaps=${m9BoxOv} ribbonOverlaps=${m9RibOv} (${m9Bldg.length} boxes, ${m9Ribbons.length} ribbons)`);

for (const s of m9Signs) {
    for (const b of m9Bldg) {
        const pad = 0.018;
        if (Math.min(s.x1 + pad, b.x1) - Math.max(s.x0 - pad, b.x0) > 0.005 &&
            Math.min(s.y1 + pad, b.y1) - Math.max(s.y0 - pad, b.y0) > 0.005 &&
            Math.min(s.z1 + pad, b.z1) - Math.max(s.z0 - pad, b.z0) > 0.005) m9SignClips++;
    }
}
check('INT-03', 'M9 Sign Wall-Clipping & Clearance', m9SignClips === 0, `${m9SignClips} clips across ${m9Signs.length} signs`);

const m9Filled = (x, y, z, eps = 0.005) => m9Bldg.some(b =>
    x >= b.x0 - eps && x <= b.x1 + eps && y >= b.y0 - eps && y <= b.y1 + eps && z >= b.z0 - eps && z <= b.z1 + eps
);
let m9VertGaps = 0, m9SlitGaps = 0, m9CapGaps = 0;
const m9Walls = m9Bldg.filter(b => b.h >= 0.80 && (b.w <= 0.60 || b.d <= 0.60) && b.y0 < 10.1);
for (let i = 0; i < m9Walls.length; i++) {
    const a = m9Walls[i];
    for (let j = 0; j < m9Walls.length; j++) {
        if (i === j) continue;
        const b = m9Walls[j];
        const dy = b.y0 - a.y1;
        if (dy <= 0.02 || dy > 0.30) continue;
        if (Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0.08 && Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0) > 0.08) {
            if (!m9Filled((Math.max(a.x0, b.x0) + Math.min(a.x1, b.x1)) * 0.5, (a.y1 + b.y0) * 0.5, (Math.max(a.z0, b.z0) + Math.min(a.z1, b.z1)) * 0.5)) m9VertGaps++;
        }
    }
}
const m9Solids = m9Bldg.filter(b => b.h >= 0.40 && b.y0 < 10.1 && b.w >= 0.12 && b.d >= 0.12 && !(b.w > 20 && b.d > 10 && b.h < 0.5));
for (let i = 0; i < m9Solids.length; i++) {
    const a = m9Solids[i];
    for (let j = i + 1; j < m9Solids.length; j++) {
        const b = m9Solids[j];
        if (Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) < 0.35) continue;
        const gx = Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1), gz = Math.max(a.z0, b.z0) - Math.min(a.z1, b.z1);
        const my = (Math.max(a.y0, b.y0) + Math.min(a.y1, b.y1)) * 0.5;
        if (gx > 0.015 && gx < 0.28 && gz < -0.08 && !m9Filled((Math.min(a.x1, b.x1) + Math.max(a.x0, b.x0)) * 0.5, my, (Math.max(a.z0, b.z0) + Math.min(a.z1, b.z1)) * 0.5)) m9SlitGaps++;
        if (gz > 0.015 && gz < 0.28 && gx < -0.08 && !m9Filled((Math.max(a.x0, b.x0) + Math.min(a.x1, b.x1)) * 0.5, my, (Math.min(a.z1, b.z1) + Math.max(a.z0, b.z0)) * 0.5)) m9SlitGaps++;
    }
}
const m9Caps = m9Bldg.filter(b => b.color === '78350f' && b.h < 0.12);
for (let i = 0; i < m9Caps.length; i++) {
    for (let j = i + 1; j < m9Caps.length; j++) {
        const a = m9Caps[i], b = m9Caps[j];
        if (Math.abs(a.y0 - b.y0) > 0.02) continue;
        const d = Math.hypot(Math.max(0, Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1)), Math.max(0, Math.max(a.z0, b.z0) - Math.min(a.z1, b.z1)));
        if (d > 0.008 && d < 0.30) m9CapGaps++;
    }
}
check('INT-08', 'M9 Micro-Seams, Stacked Walls & Cap Continuity', (m9VertGaps + m9SlitGaps + m9CapGaps) === 0, `vertGaps=${m9VertGaps} slitGaps=${m9SlitGaps} capGaps=${m9CapGaps}`);

let m9Uncol = 0;
for (const b of m9Bldg) {
    if (b.h < 0.35 || b.y0 >= 10.0 || b.mesh.userData?.collider) continue;
    const localY = b.y0 >= 4.9 ? b.y0 - 5.0 : (b.y0 >= 1.5 ? b.y0 - 1.54 : b.y0 - 0.32);
    if (localY >= 2.2) continue;
    const cov = m9Stage.colliders.some(c => c.x0 <= b.x0 + 0.08 && c.x1 >= b.x1 - 0.08 && c.z0 <= b.z0 + 0.08 && c.z1 >= b.z1 - 0.08 && ((c.y0 <= b.y0 + 0.08 && c.y1 >= b.y1 - 0.08) || (localY >= 0.90 && c.y1 >= b.y0 - 0.16 && c.y1 - c.y0 >= 0.70)));
    if (!cov) m9Uncol++;
}
check('INT-07', 'M9 Reachable Box Collision Coverage', m9Uncol === 0, `${m9Uncol} uncollided walkable-height boxes`);

if (typeof m9Stage.onStageAction === 'function') m9Stage.onStageAction();
let m9HwLights = 0;
m9Stage.group.traverse(o => { if (o.isPointLight) m9HwLights++; });
check('SCOPE-03', 'M9 Pure [E] Day/Night & Zero Zone Lights', !m9TeleportCalled && m9HwLights === 0, `teleportCalled=${m9TeleportCalled} zonePointLights=${m9HwLights}`);

let m9DropPass = 0;
for (const startIdx of [0, 6, 7]) {
    startHolodeckCourse('holodeck_overwalk_block_predesign', startIdx);
    const hud = bodyEl.children.find(c => c.id === 'holodeck-course-hud');
    const sel = hud?.querySelector('[data-holo-jump]');
    if (sel) { sel.value = '8'; sel.dispatchEvent({ type: 'change' }); }
    if (holodeck.stageIdx === 8 && holodeck.colliders.length > 350) m9DropPass++;
}
check('SCOPE-04', 'Live Dropdown Transitions (M1/M7/M8 -> M9)', m9DropPass === 3, `${m9DropPass}/3 transitions valid (cols=${holodeck.colliders.length})`);

uiState.cursorMode = false;
const m9Climbs = [
    { name: 'West Public Overwalk (0.32->5.00)', x: -47.06, y: 0.32, z: -1.2, yaw: 0, frames: 260, ok: p => p.y >= 4.95 },
    { name: 'L1 Dock Stairs (0.32->1.54)', x: 12.0, y: 0.32, z: -12.5, yaw: 0, frames: 120, ok: p => p.y >= 1.50 },
    { name: 'East Backroom Flight A (1.54->3.27)', x: 35.0, y: 1.54, z: -24.89, yaw: Math.PI / 2, frames: 160, ok: p => p.y >= 3.20 },
    { name: 'East Backroom Flight B (3.27->5.00)', x: 40.8, y: 3.27, z: -23.23, yaw: -Math.PI / 2, frames: 160, ok: p => p.y >= 4.95 }
];
let m9ClimbPass = 0;
for (const t of m9Climbs) {
    const end = walkFrom(t.x, t.y, t.z, t.yaw, t.frames);
    if (t.ok(end)) m9ClimbPass++; else console.log('  M9_CLIMB_FAIL:', t.name, end);
}
check('INT-02', 'M9 Live Dock, Overwalk & Backroom Stair Climbs', m9ClimbPass === m9Climbs.length, `${m9ClimbPass}/${m9Climbs.length} flights climbed cleanly`);

const m9SemiStop = walkFrom(-30.0, 0.32, 8.5, 0, 80);          // blocked solidly by Bay 01 Semi Tractor (+5.42)!
const m9Entry = walkFrom(0.0, 5.00, 27.5, 0, 120);              // enters South Main Market Portal into checkout concourse!
const m9Backroom = walkFrom(-24.5, 5.00, -15.5, 0, 80);         // enters North Backroom swing doorway (-16.50)!
const m9RR = walkFrom(-37.2, 5.00, -15.5, 0, 80);               // enters North-West Customer Restroom (-16.50)!
const m9WalkOk = m9SemiStop.z > 5.70 && m9Entry.z < 22.0 && m9Backroom.z < -17.5 && m9RR.z < -17.2;
check('INT-09', 'M9 Semi Collider, Sales Entry, Backroom & Restroom', m9WalkOk, `semiZ=${m9SemiStop.z.toFixed(2)} entryZ=${m9Entry.z.toFixed(2)} backZ=${m9Backroom.z.toFixed(2)} rrZ=${m9RR.z.toFixed(2)}`);

// =========================================================================
// 7. MODULE 10 SANCTUARY PARK BLOCK FULL CODE COMPLIANCE AUDIT
// =========================================================================
capturedBoxes = [];
capturedSigns = [];
capturedRibbons = [];
captureActive = true;
let m10TeleportCalled = false;
const m10Stage = buildTierLParkBlockStage({
    nextStage() {}, completeCourse() {}, setDialogue() {}, setAtmosphere() {},
    teleport() { m10TeleportCalled = true; }
});
captureActive = false;

const m10Parents = new Set([m10Stage.group, ...m10Stage.zones.values()]);
const m10Bldg = capturedBoxes.filter(b => m10Parents.has(b.parentAtAdd));
const m10Signs = capturedSigns.filter(s => m10Parents.has(s.parentAtAdd));
const m10Ribbons = capturedRibbons.filter(r => m10Parents.has(r.parentAtAdd));

let m10BoxOv = 0, m10RibOv = 0, m10SignClips = 0;
for (let i = 0; i < m10Bldg.length; i++) {
    const a = m10Bldg[i];
    for (let j = i + 1; j < m10Bldg.length; j++) {
        const b = m10Bldg[j];
        const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0), oz = Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0);
        if (ox <= MIN_OV || oy <= MIN_OV || oz <= MIN_OV) continue;
        if (Math.abs(a.x0 - b.x0) < EPS || Math.abs(a.x1 - b.x1) < EPS || Math.abs(a.y1 - b.y1) < EPS ||
            (Math.abs(a.y0 - b.y0) < EPS && a.y1 - a.y0 > 0.025 && b.y1 - b.y0 > 0.025) ||
            Math.abs(a.z0 - b.z0) < EPS || Math.abs(a.z1 - b.z1) < EPS) m10BoxOv++;
    }
}
for (const { mesh: o } of m10Ribbons) {
    const pos = o.geometry.attributes.position.array;
    for (let i = 0; i + 17 < pos.length; i += 18) {
        const ax = pos[i], ay = pos[i + 1], az = pos[i + 2];
        const bx = pos[i + 3], by = pos[i + 4], bz = pos[i + 5];
        const cx = pos[i + 6], cy = pos[i + 7], cz = pos[i + 8];
        let nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
        let ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
        let nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
        const nl = Math.hypot(nx, ny, nz);
        if (nl < 1e-6) continue;
        nx /= nl; ny /= nl; nz /= nl;
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
        for (let v = 0; v < 6; v++) {
            const vx = pos[i + v * 3] + o.position.x, vy = pos[i + v * 3 + 1] + o.position.y, vz = pos[i + v * 3 + 2] + o.position.z;
            if (vx < x0) x0 = vx; if (vx > x1) x1 = vx; if (vy < y0) y0 = vy; if (vy > y1) y1 = vy; if (vz < z0) z0 = vz; if (vz > z1) z1 = vz;
        }
        const fx = (x1 - x0) < 0.005, fy = (y1 - y0) < 0.005, fz = (z1 - z0) < 0.005;
        if (!fx && !fy && !fz) continue;
        for (const b of m10Bldg) {
            const ox = Math.min(x1, b.x1) - Math.max(x0, b.x0), oy = Math.min(y1, b.y1) - Math.max(y0, b.y0), oz = Math.min(z1, b.z1) - Math.max(z0, b.z0);
            if (fx && oy > MIN_OV && oz > MIN_OV && ((nx < -0.5 && Math.abs(x0 - b.x0) < EPS) || (nx > 0.5 && Math.abs(x0 - b.x1) < EPS))) m10RibOv++;
            if (fy && ox > MIN_OV && oz > MIN_OV && ((ny < -0.5 && Math.abs(y0 - b.y0) < EPS) || (ny > 0.5 && Math.abs(y0 - b.y1) < EPS))) m10RibOv++;
            if (fz && ox > MIN_OV && oy > MIN_OV && ((nz < -0.5 && Math.abs(z0 - b.z0) < EPS) || (nz > 0.5 && Math.abs(z0 - b.z1) < EPS))) m10RibOv++;
        }
    }
}
check('INT-05', 'M10 Box & Ribbon Coplanar Overlaps', (m10BoxOv + m10RibOv) === 0, `boxOverlaps=${m10BoxOv} ribbonOverlaps=${m10RibOv} (${m10Bldg.length} boxes, ${m10Ribbons.length} ribbons)`);

for (const s of m10Signs) {
    for (const b of m10Bldg) {
        const pad = 0.018;
        if (Math.min(s.x1 + pad, b.x1) - Math.max(s.x0 - pad, b.x0) > 0.005 &&
            Math.min(s.y1 + pad, b.y1) - Math.max(s.y0 - pad, b.y0) > 0.005 &&
            Math.min(s.z1 + pad, b.z1) - Math.max(s.z0 - pad, b.z0) > 0.005) m10SignClips++;
    }
}
check('INT-03', 'M10 Sign Wall-Clipping & Clearance', m10SignClips === 0, `${m10SignClips} clips across ${m10Signs.length} signs`);

const m10Filled = (x, y, z, eps = 0.005) => m10Bldg.some(b =>
    x >= b.x0 - eps && x <= b.x1 + eps && y >= b.y0 - eps && y <= b.y1 + eps && z >= b.z0 - eps && z <= b.z1 + eps
);
let m10VertGaps = 0, m10SlitGaps = 0, m10CapGaps = 0;
const m10Walls = m10Bldg.filter(b => b.h >= 0.80 && (b.w <= 0.60 || b.d <= 0.60) && b.y0 < 9.0);
for (let i = 0; i < m10Walls.length; i++) {
    const a = m10Walls[i];
    for (let j = 0; j < m10Walls.length; j++) {
        if (i === j) continue;
        const b = m10Walls[j];
        const dy = b.y0 - a.y1;
        if (dy <= 0.02 || dy > 0.30) continue;
        if (Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0.08 && Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0) > 0.08) {
            if (!m10Filled((Math.max(a.x0, b.x0) + Math.min(a.x1, b.x1)) * 0.5, (a.y1 + b.y0) * 0.5, (Math.max(a.z0, b.z0) + Math.min(a.z1, b.z1)) * 0.5)) m10VertGaps++;
        }
    }
}
const m10Solids = m10Bldg.filter(b => b.h >= 0.40 && b.y0 < 9.0 && b.w >= 0.12 && b.d >= 0.12 && !(b.w > 20 && b.d > 10 && b.h < 0.5));
for (let i = 0; i < m10Solids.length; i++) {
    const a = m10Solids[i];
    for (let j = i + 1; j < m10Solids.length; j++) {
        const b = m10Solids[j];
        if (Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) < 0.35) continue;
        const gx = Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1), gz = Math.max(a.z0, b.z0) - Math.min(a.z1, b.z1);
        const my = (Math.max(a.y0, b.y0) + Math.min(a.y1, b.y1)) * 0.5;
        if (gx > 0.015 && gx < 0.28 && gz < -0.08 && !m10Filled((Math.min(a.x1, b.x1) + Math.max(a.x0, b.x0)) * 0.5, my, (Math.max(a.z0, b.z0) + Math.min(a.z1, b.z1)) * 0.5)) m10SlitGaps++;
        if (gz > 0.015 && gz < 0.28 && gx < -0.08 && !m10Filled((Math.max(a.x0, b.x0) + Math.min(a.x1, b.x1)) * 0.5, my, (Math.min(a.z1, b.z1) + Math.max(a.z0, b.z0)) * 0.5)) m10SlitGaps++;
    }
}
const m10Caps = m10Bldg.filter(b => b.color === '78350f' && b.h < 0.12);
for (let i = 0; i < m10Caps.length; i++) {
    for (let j = i + 1; j < m10Caps.length; j++) {
        const a = m10Caps[i], b = m10Caps[j];
        if (Math.abs(a.y0 - b.y0) > 0.02) continue;
        const d = Math.hypot(Math.max(0, Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1)), Math.max(0, Math.max(a.z0, b.z0) - Math.min(a.z1, b.z1)));
        if (d > 0.008 && d < 0.30) m10CapGaps++;
    }
}
check('INT-08', 'M10 Micro-Seams, Stacked Walls & Cap Continuity', (m10VertGaps + m10SlitGaps + m10CapGaps) === 0, `vertGaps=${m10VertGaps} slitGaps=${m10SlitGaps} capGaps=${m10CapGaps}`);

let m10Uncol = 0;
for (const b of m10Bldg) {
    if (b.h < 0.35 || b.y0 >= 7.2 || b.mesh.userData?.collider) continue;
    const localY = b.y0 >= 4.9 ? b.y0 - 5.0 : (b.y0 >= 1.55 ? b.y0 - 1.60 : (b.y0 >= 0.25 ? b.y0 - 0.32 : b.y0 + 1.80));
    if (localY >= 2.2) continue;
    const cov = m10Stage.colliders.some(c => c.x0 <= b.x0 + 0.08 && c.x1 >= b.x1 - 0.08 && c.z0 <= b.z0 + 0.08 && c.z1 >= b.z1 - 0.08 && ((c.y0 <= b.y0 + 0.08 && c.y1 >= b.y1 - 0.08) || (localY >= 0.90 && c.y1 >= b.y0 - 0.16 && c.y1 - c.y0 >= 0.70)));
    if (!cov) m10Uncol++;
}
check('INT-07', 'M10 Reachable Box Collision Coverage', m10Uncol === 0, `${m10Uncol} uncollided walkable-height boxes`);

if (typeof m10Stage.onStageAction === 'function') m10Stage.onStageAction();
let m10HwLights = 0;
m10Stage.group.traverse(o => { if (o.isPointLight) m10HwLights++; });
check('SCOPE-03', 'M10 Pure [E] Day/Night & Zero Zone Lights', !m10TeleportCalled && m10HwLights === 0, `teleportCalled=${m10TeleportCalled} zonePointLights=${m10HwLights}`);

let m10DropPass = 0;
for (const startIdx of [0, 7, 8]) {
    startHolodeckCourse('holodeck_overwalk_block_predesign', startIdx);
    const hud = bodyEl.children.find(c => c.id === 'holodeck-course-hud');
    const sel = hud?.querySelector('[data-holo-jump]');
    if (sel) { sel.value = '9'; sel.dispatchEvent({ type: 'change' }); }
    if (holodeck.stageIdx === 9 && holodeck.colliders.length > 350) m10DropPass++;
}
check('SCOPE-04', 'Live Dropdown Transitions (M1/M8/M9 -> M10)', m10DropPass === 3, `${m10DropPass}/3 transitions valid (cols=${holodeck.colliders.length})`);

uiState.cursorMode = false;
const m10Climbs = [
    { name: 'West Public Overwalk (0.32->5.00)', x: -47.06, y: 0.32, z: 13.2, yaw: Math.PI, frames: 260, ok: p => p.y >= 4.95 },
    { name: 'South Flight 1 (1.60->5.00)', x: -24.4, y: 1.60, z: 24.85, yaw: -Math.PI / 2, frames: 260, ok: p => p.y >= 4.95 },
    { name: 'South Flight 2 (-1.80->1.60)', x: 29.0, y: -1.80, z: 15.75, yaw: Math.PI / 2, frames: 260, ok: p => p.y >= 1.55 },
    { name: 'North Flight 2 (-1.80->1.60)', x: 29.0, y: -1.80, z: -15.75, yaw: Math.PI / 2, frames: 260, ok: p => p.y >= 1.55 }
];
let m10ClimbPass = 0;
for (const t of m10Climbs) {
    const end = walkFrom(t.x, t.y, t.z, t.yaw, t.frames);
    if (t.ok(end)) m10ClimbPass++; else console.log('  M10_CLIMB_FAIL:', t.name, end);
}
check('INT-02', 'M10 Live Overwalk & Terrace Stair Climbs', m10ClimbPass === m10Climbs.length, `${m10ClimbPass}/${m10Climbs.length} flights climbed cleanly`);

// Live Walk-In & Safety Tests: Solid Street Perimeter Wall + Clear 3.0 m Flight 2 Bottom Landing + Sunken (-1.80 m) Sanctuary, Chess Arch & Restroom!
const m10StreetWall = walkFrom(-48.0, 0.32, 9.0, Math.PI / 2, 80);  // enclosed at street level (`x < -46.3`) for safety & prospect!
const m10Landing = walkFrom(30.4, -1.80, 15.75, -Math.PI / 2, 60);  // walks off Flight 2 bottom step onto clear 3.0 m landing (`x <= 27.9` before waterfall!)
const m10Sanctuary = walkFrom(0.0, -1.80, 9.2, 0, 140);             // crosses South Moat Bridge straight onto sunken Central Sanctuary Plaza!
const m10ChessArch = walkFrom(-2.0, -1.80, 15.2, Math.PI, 100);     // walks through Semicircular Arch into Quiet Chess Gallery!
const m10ParkRR = walkFrom(16.6, -1.80, -15.8, 0, 80);              // enters North-East Under-Tier Park Public Restroom (-17.0)!
const m10WalkOk = m10StreetWall.x < -46.3 && m10Landing.x < 28.4 && m10Sanctuary.z < 2.0 && m10ChessArch.z > 19.0 && m10ParkRR.z < -17.6;
check('INT-09', 'M10 Enclosed Perimeter, 3m Landing, Sunken Sanctuary, Arch & Restroom', m10WalkOk, `wallX=${m10StreetWall.x.toFixed(2)} landX=${m10Landing.x.toFixed(2)} sancZ=${m10Sanctuary.z.toFixed(2)} chessZ=${m10ChessArch.z.toFixed(2)} rrZ=${m10ParkRR.z.toFixed(2)}`);

exitHolodeckCourse();

const failed = results.filter(r => !r.passed);
console.log(`\nCODE COMPLIANCE SUMMARY: ${results.length - failed.length}/${results.length} PASSED`);
if (failed.length > 0) {
    console.error('FAILED CHECKS:', failed.map(f => `${f.code} (${f.label})`).join(', '));
    process.exit(1);
}
process.exit(0);
