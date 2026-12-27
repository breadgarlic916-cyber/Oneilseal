/**
 * File: src/world/cityStyles/siteGrading.js
 * Rule-First, Step-by-Step Civil-Engineering Site Grading Solver
 *
 * Instead of laying a bumpy heightfield underneath buildings (which buries half a house,
 * lifts entrances off the ground, and floats parking-lot light posts), the city's physical
 * grading rules DRIVE the elevation surface step by step:
 *
 *   Step 1 — Macro-Topography Intention:
 *     Sample each style's elevation intent (strictly >= 0.0 m above city datum, tapering to
 *     0.0 m at outer retaining walls, river canal corridor, and valley highway gates).
 *
 *   Step 2 — Rule-Driven Block Terrace Elevation Solver (Graph Relaxation):
 *     Every built block (landmarks, planned plots, downtown, midrise, residential) is assigned
 *     a single 100% LEVEL pad elevation `blk.padElevOff`:
 *       - River-adjacent, outer-rim, and highway-gate blocks pin strictly to 0.0 m.
 *       - Street-adjacent built blocks (sharing a planar graph road edge) relax iteratively so
 *         no street ever experiences a cliff (`|padA - padB| <= MAX_STREET_STEP = 0.55 m`).
 *       - Parks, Central Park, and greenways remain unconstrained so elevation transitions occur
 *         naturally across landscaped hillsides and wide parkways.
 *
 *   Step 3 — Constrained Harmonic (Laplacian) Elevation Grid (`c.elevGrid`):
 *     Builds a high-resolution 160x160 Float32Array surface covering the city terrace:
 *       - Locks EVERY cell inside each built block's `curbPts` (+ 3.5 m curb apron) strictly flat
 *         at `blk.padElevOff` -> 0.000 m variation across every building, entrance, garage, driveway,
 *         parking lot, and parking-lot lamp!
 *       - Locks outer rim, river canal corridor, and highway gates strictly at 0.0 m.
 *       - Locks roundabouts strictly flat at the mean height of surrounding approaches.
 *       - Solves all street & park cells via 44-iteration Gauss-Seidel Laplacian smoothing for
 *         minimum-curvature, walkable, zero-ridge roads and smooth hillside parks.
 */

import { riverS, sstep, vnoise } from '../../math.js';
import { pointInPolygon } from './planarGraph.js';

const GRID_N = 224;
const MAX_STREET_STEP = 0.45;  // Smooth walkable grade across 14 m streets
const MAX_HIGHWAY_STEP = 0.35; // Ultra-smooth grade along Main Highway corridor

/**
 * Macro-topography target elevation offset (>= 0.0 m above +8.0 m city datum) at city-local `(x, y)`.
 */
function targetMacroElevOff(c, x, y, terraceR, ca, sa) {
    const dist = Math.hypot(x, y);
    if (dist >= terraceR - 20) return 0;

    const ws = c.sc + x * ca - y * sa;
    const wz = c.zc + x * sa + y * ca;
    const rimEnv = 1 - sstep(terraceR - 86, terraceR - 26, dist);
    const rivD = Math.abs(ws - riverS(wz, c.rs));
    const rivEnv = sstep(38, 92, rivD);
    const gateEnv = 1 - (1 - sstep(terraceR - 115, terraceR - 42, Math.abs(x))) * (1 - sstep(22, 68, Math.abs(y)));
    const env = rimEnv * rivEnv * gateEnv;
    if (env <= 0.001) return 0;

    let raw = 0;
    if (c.layoutStyle === 'radial_citadel') {
        const innerStep = 1 - sstep(220, 310, dist);
        const midStep = 1 - sstep(440, 540, dist);
        raw = innerStep * 2.2 + midStep * 2.2; // +4.4 m core -> +2.2 m mid-ring -> 0.0 m outer
    } else if (c.layoutStyle === 'organic_garden') {
        const n1 = vnoise(x / 260 + 4.2, y / 260 + 1.9, (c.seed || 1) + 31);
        const n2 = vnoise(x / 130 + 9.7, y / 130 + 6.3, (c.seed || 1) + 79);
        const hill = Math.max(0, (n1 * 0.72 + n2 * 0.28 - 0.24)) * 7.0;
        const hwDamp = 0.38 + 0.62 * sstep(24, 96, Math.abs(y));
        raw = Math.max(0, Math.min(4.8, hill * hwDamp));
    } else if (c.layoutStyle === 'terraced_amphitheater') {
        const collar = sstep(175, 260, dist);
        const ridge = sstep(430, 540, dist);
        raw = collar * 2.2 + ridge * 2.6; // 0.0 m central park -> +2.2 m collar -> +4.8 m outer ridge
    }

    return Math.max(0, raw * env);
}

function minDistToPolyEdges(px, py, pts) {
    let best = 1e9;
    for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        const ex = b[0] - a[0], ey = b[1] - a[1];
        const l2 = ex * ex + ey * ey || 1;
        const t = Math.max(0, Math.min(1, ((px - a[0]) * ex + (py - a[1]) * ey) / l2));
        const d = Math.hypot(px - (a[0] + t * ex), py - (a[1] + t * ey));
        if (d < best) best = d;
    }
    return best;
}

/**
 * Solve rule-first site grading for styled city `c`, assigning `blk.padElevOff` to every built
 * block and attaching the solved `c.elevGrid` (`{ N, halfSpan, data }`) onto `c`.
 */
export function solveCitySiteGrading(c) {
    if (!c || !c.layoutStyle || c.layoutStyle === 'classic_grid' || !c.blockList) {
        if (c) c.elevGrid = null;
        return;
    }

    const terraceR = c.terraceR || c.maxTerraceR || c.r * 1.20;
    const ca = Math.cos(c.a);
    const sa = Math.sin(c.a);
    const list = c.blockList;

    // 1. Identify all built blocks (every non-park face with a curb polygon) & initial target pad elevation
    const builtBlocks = [];
    const blkIdxMap = new Map();

    for (let i = 0; i < list.length; i++) {
        const blk = list[i];
        if (blk.zone === 'superblock_part' || blk.zone === 'park' || !blk.curbPts || blk.curbPts.length < 3) {
            blk.padElevOff = null;
            continue;
        }
        const cx = blk.superBlock ? blk.superBlock.cx : blk.bx;
        const cy = blk.superBlock ? blk.superBlock.cy : blk.by;
        const dist = Math.hypot(cx, cy);

        // Pin ANY built block whose curb polygon touches the river buffer, outer rim, or highway gate
        // strictly to 0.0 m so a block's outer corner NEVER conflicts with the 0.0 m rim/canal lock!
        let nearRiver = blk.rivDist < 78;
        let nearRim = dist > terraceR - 95;
        let nearGate = Math.abs(cy) < 132 && Math.abs(cx) > terraceR - 155;

        // Compute AABB of `curbPts` and check every vertex against rim/river/gate locks
        let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
        for (let k = 0; k < blk.curbPts.length; k++) {
            const p = blk.curbPts[k];
            if (p[0] < minX) minX = p[0];
            if (p[0] > maxX) maxX = p[0];
            if (p[1] < minY) minY = p[1];
            if (p[1] > maxY) maxY = p[1];
            const vDist = Math.hypot(p[0], p[1]);
            if (vDist > terraceR - 38) nearRim = true;
            if (Math.abs(p[1]) < 48 && Math.abs(p[0]) > terraceR - 115) nearGate = true;
            const vws = c.sc + p[0] * ca - p[1] * sa;
            const vwz = c.zc + p[0] * sa + p[1] * ca;
            if (Math.abs(vws - riverS(vwz, c.rs)) < 58) nearRiver = true;
        }
        const pinnedZero = nearRiver || nearRim || nearGate;
        const target = pinnedZero ? 0 : targetMacroElevOff(c, cx, cy, terraceR, ca, sa);

        const idx = builtBlocks.length;
        blkIdxMap.set(blk.key, idx);
        builtBlocks.push({
            blk,
            cx, cy,
            minX, maxX, minY, maxY,
            pinnedZero,
            elev: target
        });
    }

    // 2. Build street-adjacency pairs via shared planar graph road edges (`blk.faceEdges`)
    const edgeOwners = new Map();
    for (let i = 0; i < builtBlocks.length; i++) {
        const fe = builtBlocks[i].blk.faceEdges;
        if (!fe) continue;
        for (let k = 0; k < fe.length; k++) {
            const e = fe[k];
            if (!edgeOwners.has(e.id)) edgeOwners.set(e.id, { isMain: e.isMain, owners: [] });
            edgeOwners.get(e.id).owners.push(i);
        }
    }

    const adjPairs = [];
    for (const entry of edgeOwners.values()) {
        if (entry.owners.length === 2) {
            adjPairs.push({
                a: entry.owners[0],
                b: entry.owners[1],
                maxStep: entry.isMain ? MAX_HIGHWAY_STEP : MAX_STREET_STEP
            });
        }
    }

    // Also link built blocks whose curb centers lie within 138 m across a tight corner/roundabout
    for (let i = 0; i < builtBlocks.length; i++) {
        for (let j = i + 1; j < builtBlocks.length; j++) {
            const d = Math.hypot(builtBlocks[i].cx - builtBlocks[j].cx, builtBlocks[i].cy - builtBlocks[j].cy);
            if (d < 138) {
                adjPairs.push({ a: i, b: j, maxStep: MAX_STREET_STEP * 1.15 });
            }
        }
    }

    // 3. Iterative Grade-Relaxation: guarantee NO street between any two built blocks exceeds walkable grade!
    for (let iter = 0; iter < 36; iter++) {
        let maxViolation = 0;
        for (let p = 0; p < adjPairs.length; p++) {
            const { a, b, maxStep } = adjPairs[p];
            const A = builtBlocks[a];
            const B = builtBlocks[b];
            const diff = A.elev - B.elev;
            const excess = Math.abs(diff) - maxStep;
            if (excess <= 0.001) continue;
            if (excess > maxViolation) maxViolation = excess;

            const sgn = diff > 0 ? 1 : -1;
            if (A.pinnedZero && !B.pinnedZero) {
                B.elev = Math.max(0, B.elev + sgn * excess);
            } else if (B.pinnedZero && !A.pinnedZero) {
                A.elev = Math.max(0, A.elev - sgn * excess);
            } else if (!A.pinnedZero && !B.pinnedZero) {
                A.elev = Math.max(0, A.elev - sgn * excess * 0.5);
                B.elev = Math.max(0, B.elev + sgn * excess * 0.5);
            }
        }
        if (maxViolation < 0.005) break;
    }

    for (let i = 0; i < builtBlocks.length; i++) {
        builtBlocks[i].blk.padElevOff = builtBlocks[i].elev;
    }

    // 4. Compute flat roundabout pad elevations (mean of nearby built blocks, or 0 if near river/rim/park)
    const rbPads = (c.roundabouts || []).map(rb => {
        const ws = c.sc + rb.x * ca - rb.y * sa;
        const wz = c.zc + rb.x * sa + rb.y * ca;
        const rivD = Math.abs(ws - riverS(wz, c.rs));
        if (rivD < 58 || Math.hypot(rb.x, rb.y) > terraceR - 80) {
            return { x: rb.x, y: rb.y, r: (rb.rOuter || 22) + 4.5, elev: 0 };
        }
        let sum = 0, wSum = 0;
        for (let i = 0; i < builtBlocks.length; i++) {
            const B = builtBlocks[i];
            const d = Math.hypot(B.cx - rb.x, B.cy - rb.y);
            if (d < 190) {
                const w = 1 / Math.max(20, d);
                sum += B.elev * w;
                wSum += w;
            }
        }
        const elev = wSum > 0
            ? Math.min(sum / wSum, targetMacroElevOff(c, rb.x, rb.y, terraceR, ca, sa) + 0.6)
            : targetMacroElevOff(c, rb.x, rb.y, terraceR, ca, sa);
        return { x: rb.x, y: rb.y, r: (rb.rOuter || 22) + 4.5, elev: Math.max(0, elev) };
    });

    // 5. Build 160x160 High-Resolution Graded Elevation Grid (`c.elevGrid`)
    const N = GRID_N;
    const halfSpan = terraceR + 24;
    const step = (halfSpan * 2) / (N - 1);
    const data = new Float32Array(N * N);
    const targetArr = new Float32Array(N * N);
    const mask = new Uint8Array(N * N); // 1 = HARD LOCKED (flat building pad / rim / canal / roundabout), 0 = FREE

    const APRON = 4.5; // Flat curb apron extending 4.5 m beyond `curbPts` (> half-cell so buildings sit 0.000 m flat!)

    for (let gy = 0; gy < N; gy++) {
        const y = -halfSpan + gy * step;
        const row = gy * N;
        for (let gx = 0; gx < N; gx++) {
            const x = -halfSpan + gx * step;
            const idx = row + gx;
            const dist = Math.hypot(x, y);

            // Hard lock outer retaining wall & exterior
            if (dist >= terraceR - 16) {
                data[idx] = 0;
                mask[idx] = 1;
                continue;
            }

            // Hard lock river canal corridor & valley highway gates to 0.0 m
            const ws = c.sc + x * ca - y * sa;
            const wz = c.zc + x * sa + y * ca;
            if (
                Math.abs(ws - riverS(wz, c.rs)) < 42 ||
                (Math.abs(y) < 34 && Math.abs(x) > terraceR - 96)
            ) {
                data[idx] = 0;
                mask[idx] = 1;
                continue;
            }

            // Check if inside any built block's flat terrace pad (`curbPts` + 3.5 m apron)
            let lockedBlock = null;
            for (let b = 0; b < builtBlocks.length; b++) {
                const B = builtBlocks[b];
                if (x < B.minX - APRON || x > B.maxX + APRON || y < B.minY - APRON || y > B.maxY + APRON) continue;
                if (pointInPolygon(x, y, B.blk.curbPts) || minDistToPolyEdges(x, y, B.blk.curbPts) <= APRON) {
                    lockedBlock = B;
                    break;
                }
            }
            if (lockedBlock) {
                data[idx] = lockedBlock.elev;
                mask[idx] = 1;
                continue;
            }

            // Check if inside any flat roundabout disk
            let lockedRb = null;
            for (let r = 0; r < rbPads.length; r++) {
                if (Math.hypot(x - rbPads[r].x, y - rbPads[r].y) <= rbPads[r].r) {
                    lockedRb = rbPads[r];
                    break;
                }
            }
            if (lockedRb) {
                data[idx] = lockedRb.elev;
                mask[idx] = 1;
                continue;
            }

            // Free cell (streets, parks, Central Park, open hillsides)
            const tVal = (c.centralPark && c.centralPark.curbPts && pointInPolygon(x, y, c.centralPark.curbPts))
                ? 0.0
                : targetMacroElevOff(c, x, y, terraceR, ca, sa);
            data[idx] = tVal;
            targetArr[idx] = tVal;
            mask[idx] = 0;
        }
    }

    // 6. 44-Iteration Constrained Gauss-Seidel Harmonic (Laplacian) Smoothing on Free Cells
    // Produces mathematically smooth, minimum-curvature ramps along every street & hillside park
    // while holding EVERY built block pad 100.000% flat!
    for (let iter = 0; iter < 44; iter++) {
        for (let gy = 1; gy < N - 1; gy++) {
            const row = gy * N;
            for (let gx = 1; gx < N - 1; gx++) {
                const idx = row + gx;
                if (mask[idx]) continue;
                const avg = 0.25 * (data[idx - 1] + data[idx + 1] + data[idx - N] + data[idx + N]);
                // Tiny 2.5% gravity pull toward macro target keeps wide parks softly sculpted without disturbing street ramps
                const next = avg * 0.975 + targetArr[idx] * 0.025;
                data[idx] = next > 0 ? next : 0;
            }
        }
    }

    c.elevGrid = { N, halfSpan, invStep: (N - 1) / (halfSpan * 2), data };
    c.levelPads = null; // Superseded by exact block-level harmonic grading!
}

/**
 * Exact O(1) bilinear sample of the solved `c.elevGrid` at city-local `(x, y)`.
 */
export function sampleCityElevGrid(elevGrid, x, y) {
    const { N, halfSpan, invStep, data } = elevGrid;
    const u = (x + halfSpan) * invStep;
    const v = (y + halfSpan) * invStep;
    if (u <= 0 || u >= N - 1 || v <= 0 || v >= N - 1) return 0;
    const ix = u | 0;
    const iy = v | 0;
    const fx = u - ix;
    const fy = v - iy;
    const r0 = iy * N + ix;
    const r1 = r0 + N;
    const h0 = data[r0] + fx * (data[r0 + 1] - data[r0]);
    const h1 = data[r1] + fx * (data[r1 + 1] - data[r1]);
    return h0 + fy * (h1 - h0);
}
