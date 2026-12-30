/**
 * File: src/world/architecture/roomTopology.js
 * Boundary-Snap Wall, Opening & Wall-Mount Topology Helper
 *
 * Eliminates manual centerpoint `±halfT` arithmetic bugs by letting builders place:
 *  - Axis-aligned walls directly by exact span `[start, end]` and face coordinates
 *  - Automatic doorway/window cutouts with solid lintels, sills & flush `INT-06` floor thresholds
 *  - Wall-relative fixtures & signs anchored to a wall's exact inward normal (`INT-03`: zero
 *    backwards signs, zero wall clipping, zero floating gaps!)
 */

import * as THREE from 'three';
import { HUMAN_ENVELOPE } from './spatialSpecs.js';

/**
 * Build an axis-aligned wall along X (`axis: 'x'`) or Z (`axis: 'z'`) from exact `start..end`,
 * automatically cutting rectangular openings `{ s0, s1, y0, y1, thresholdColor? }` and placing
 * flush doorway threshold floor strips (`INT-06`) for any opening reaching `y0 <= wallY0 + 0.05`.
 */
export function addWallSpan(H, {
    axis,              // 'x' (wall runs along X at fixed Z) or 'z' (wall runs along Z at fixed X)
    fixedCoord,        // centerline coordinate on the perpendicular axis
    start,
    end,
    y0,
    h,
    t = 0.18,
    color = '#cbd5e1',
    solid = true,
    openings = [],
    thresholdYOff = 0.014,
    thresholdH = 0.016
}) {
    const sMin = Math.min(start, end);
    const sMax = Math.max(start, end);
    const sorted = [...openings]
        .map(op => ({
            s0: Math.max(sMin, Math.min(op.s0, op.s1)),
            s1: Math.min(sMax, Math.max(op.s0, op.s1)),
            y0: op.y0 ?? y0,
            y1: op.y1 ?? (y0 + Math.min(2.55, h)),
            thresholdColor: op.thresholdColor ?? null
        }))
        .filter(op => op.s1 - op.s0 > 0.02)
        .sort((a, b) => a.s0 - b.s0);

    const emitSeg = (a, b, segY0, segH) => {
        const len = b - a;
        if (len <= 0.005 || segH <= 0.005) return;
        const mid = (a + b) * 0.5;
        if (axis === 'x') {
            H.addBox(mid, segY0, fixedCoord, len, segH, t, color, solid);
        } else {
            H.addBox(fixedCoord, segY0, mid, t, segH, len, color, solid);
        }
    };

    let cur = sMin;
    for (const op of sorted) {
        if (op.s0 > cur + 0.005) emitSeg(cur, op.s0, y0, h);
        // Sill below opening (for windows)
        if (op.y0 > y0 + 0.005) emitSeg(op.s0, op.s1, y0, op.y0 - y0);
        // Lintel above opening (for doors & windows)
        const topY = y0 + h;
        if (topY > op.y1 + 0.005) emitSeg(op.s0, op.s1, op.y1, topY - op.y1);
        // Automatic INT-06 flush doorway floor threshold
        if (op.thresholdColor && op.y0 <= y0 + 0.05) {
            const len = op.s1 - op.s0;
            const mid = (op.s0 + op.s1) * 0.5;
            if (axis === 'x') {
                H.addBox(mid, y0 + thresholdYOff, fixedCoord, len, thresholdH, t, op.thresholdColor, false);
            } else {
                H.addBox(fixedCoord, y0 + thresholdYOff, mid, t, thresholdH, len, op.thresholdColor, false);
            }
        }
        cur = Math.max(cur, op.s1);
    }
    if (sMax > cur + 0.005) emitSeg(cur, sMax, y0, h);
}

/**
 * Create a Wall Face Descriptor so fixtures, counters, mirrors, and signs mount strictly
 * relative to the wall's exact interior face & inward normal (`nx, nz`) — eliminating
 * manual sign-normal math, wall clipping, and floating gaps!
 */
export function makeWallFace({ axis, faceCoord, nx, nz, yBase }) {
    return Object.freeze({ axis, faceCoord, nx, nz, yBase });
}

/**
 * Mount a solid/decorative box strictly flush against (or `proud` meters clear of) a Wall Face.
 *  - `along`: coordinate along the wall axis (`X` if `axis === 'x'`, `Z` if `axis === 'z'`)
 *  - `yOff`: height of bottom face above `wall.yBase`
 *  - `wAlong`: width along the wall
 *  - `h`: vertical height
 *  - `dOut`: depth projecting outward along the wall's inward normal `(nx, nz)`
 */
export function mountBoxOnWall(H, wall, {
    along,
    yOff = 0,
    wAlong,
    h,
    dOut,
    color,
    solid = true,
    proud = 0,
    opts = {}
}) {
    const offset = proud + dOut * 0.5;
    const y0 = wall.yBase + yOff;
    if (wall.axis === 'x') {
        const cz = wall.faceCoord + wall.nz * offset;
        return H.addBox(along, y0, cz, wAlong, h, dOut, color, solid, opts);
    } else {
        const cx = wall.faceCoord + wall.nx * offset;
        return H.addBox(cx, y0, along, dOut, h, wAlong, color, solid, opts);
    }
}

/**
 * Mount a crisp architectural sign strictly proud (`>= 35 mm`, `INT-03`) of a Wall Face,
 * automatically oriented along the wall's exact outward normal `(nx, nz)` (never backwards!).
 */
export function mountSignOnWall(H, wall, {
    along,
    cyOff,
    w,
    h,
    title,
    subtitle = '',
    accent = '#38bdf8',
    bg = '#0f172a',
    proud = HUMAN_ENVELOPE.signMinProudOffset + 0.015
}) {
    const effProud = Math.max(HUMAN_ENVELOPE.signMinProudOffset, proud);
    const cy = wall.yBase + cyOff;
    if (wall.axis === 'x') {
        const cz = wall.faceCoord + wall.nz * effProud;
        return H.addSign(along, cy, cz, w, h, wall.nx, wall.nz, title, subtitle, accent, bg);
    } else {
        const cx = wall.faceCoord + wall.nx * effProud;
        return H.addSign(cx, cy, along, w, h, wall.nx, wall.nz, title, subtitle, accent, bg);
    }
}

/**
 * Lay a flush wall-to-wall interior floor finish panel strictly inside `[x0, x1] × [z0, z1]`,
 * inset by `inset` (`0` when bounded by exact inner wall faces -> 0 gaps, 0 overlaps!).
 */
export function addInteriorFloorFinish(H, {
    x0, x1, z0, z1, yBase,
    color = '#d2d8e0',
    yOff = 0.014,
    thick = 0.016,
    inset = 0
}) {
    const xa = Math.min(x0, x1) + inset;
    const xb = Math.max(x0, x1) - inset;
    const za = Math.min(z0, z1) + inset;
    const zb = Math.max(z0, z1) - inset;
    if (xb - xa <= 0.02 || zb - za <= 0.02) return null;
    return H.addBox((xa + xb) * 0.5, yBase + yOff, (za + zb) * 0.5, xb - xa, thick, zb - za, color, false);
}

/**
 * Add authentic industrial safety-yellow tubular steel handrails on BOTH sides of a straight
 * dock/garage staircase (3 vertical steel posts + continuous sloped top & mid rails matching
 * the exact stair pitch + stepped side safety colliders + optional heavy steel crash bollard).
 */
export function addIndustrialStairHandrails(H, {
    cx,
    stairW = 2.60,
    yFloor = 0.32,
    yDock = 1.54,
    faceZ,
    steps = 7,
    treadD = 0.38,
    railColor = '#f59e0b',
    bollardSide = 0, // -1 (west side), +1 (east side), or 0 (none)
    zoneGroup = null
}) {
    const rise = yDock - yFloor;
    const stepH = rise / steps;
    const zBotCenter = faceZ + (steps - 0.5) * treadD;
    const zMidCenter = faceZ + (Math.floor(steps / 2) + 0.5) * treadD;
    const zTopCenter = faceZ + 0.5 * treadD;
    const yBotTread = yFloor + stepH;
    const yMidTread = yFloor + (steps - Math.floor(steps / 2)) * stepH;
    const yTopTread = yDock;
    const railH = 0.94;
    const midH = 0.48;
    const halfSpan = stairW * 0.5 - 0.06;

    const railMat = new THREE.MeshLambertMaterial({ color: railColor });
    H.disposables.push(railMat);
    const parent = zoneGroup || H.group;
    const up = new THREE.Vector3(0, 1, 0);

    const addSlopedTube = (x, y0, z0, y1, z1, radius) => {
        const a = new THREE.Vector3(x, y0, z0);
        const b = new THREE.Vector3(x, y1, z1);
        const dir = new THREE.Vector3().subVectors(b, a);
        const len = dir.length();
        const geo = new THREE.CylinderGeometry(radius, radius, len, 10);
        H.disposables.push(geo);
        const mesh = new THREE.Mesh(geo, railMat);
        mesh.position.addVectors(a, b).multiplyScalar(0.5);
        mesh.quaternion.setFromUnitVectors(up, dir.normalize());
        parent.add(mesh);
    };

    for (const side of [-1, 1]) {
        const rx = cx + side * halfSpan;
        // 3 vertical steel stanchion posts seated cleanly atop Steps 0, mid & top
        H.addCyl(rx, yBotTread, zBotCenter, 0.032, railH, railColor, false, {}, 10);
        H.addCyl(rx, yMidTread, zMidCenter, 0.032, railH, railColor, false, {}, 10);
        H.addCyl(rx, yTopTread, zTopCenter, 0.032, railH, railColor, false, {}, 10);
        // Continuous sloped top handrail & mid safety knee-rail
        addSlopedTube(rx, yBotTread + railH, zBotCenter + 0.06, yTopTread + railH, zTopCenter - 0.06, 0.034);
        addSlopedTube(rx, yBotTread + midH,  zBotCenter + 0.04, yTopTread + midH,  zTopCenter - 0.04, 0.024);
        // Stepped side safety colliders along the stair incline so players don't walk off the sides
        for (let i = 2; i < steps; i++) {
            const za = faceZ + (steps - i - 1) * treadD;
            const zb = za + treadD;
            const ty = yFloor + (i + 1) * stepH;
            H.addCollider(rx - 0.05, rx + 0.05, ty, ty + railH, za, zb);
        }
    }

    // Optional heavy safety-yellow steel crash bollard shielding the truck-side bottom corner
    if (bollardSide !== 0) {
        const bx = cx + bollardSide * (stairW * 0.5 + 0.22);
        const bz = faceZ + steps * treadD + 0.16;
        H.addCyl(bx, yFloor, bz, 0.11, 1.05, railColor, true, {}, 12);
        H.addCyl(bx, yFloor + 1.05, bz, 0.11, 0.06, '#0f172a', false, {}, 12);
    }
}
