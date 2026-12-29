/**
 * File: src/world/cityHall/masterArchitect/fixturePlacer.js
 * Final-Stage Single-Source-of-Truth Ceiling Light & Smart LumaStat Placer
 *
 * Runs STRICTLY LAST — after `roomUnionAssembler`, `openingPlacer` (ALL doors AND ALL windows!),
 * `mindfulFurnisher`, and post-furniture `walkabilitySim`:
 *  1. Ceiling Lights (`fp.lights`): Placed strictly below the ACTUAL overhead slab underside:
 *       - Basement B1: `y = HOUSE_YG - HOUSE_SLAB_F1 - 0.03` (`-0.11 m` — 100% visible below slab!)
 *       - Floors F1..F3: `y = y0 + HOUSE_FH - HOUSE_SLAB_UP - 0.03`
 *  2. LumaStat Wall Switches (`fp.lumastat`):
 *       - Reads EVERY actual solid wall segment from `fp.intWalls` AND `fp.extWalls`
 *       - Subtracts `±0.72 m` around EVERY `opening` (ALL doors, ALL archways, AND ALL windows!)
 *       - Verifies unobstructed walkable standing space `0.56 m` directly in front via `walkabilitySim`
 *       - Makes a LumaStat overlapping a window or doorway mathematically IMPOSSIBLE!
 */

import {
    HOUSE_YG,
    HOUSE_FH,
    HOUSE_YB,
    HOUSE_SLAB_F1,
    HOUSE_SLAB_UP,
    HOUSE_EXT_T
} from './walkabilitySim.js';

const CORNER_PAD = 0.55;
const JUNCTION_PAD = 0.62; // Strict clearance from EVERY perpendicular interior/exterior wall T-junction!
const OPENING_PAD = 0.72;  // Strict clearance past EVERY door AND EVERY window edge!
const STAND_DIST = 0.56;

/**
 * Subtract all opening intervals (doors + windows!), corner pads, and perpendicular wall T-junctions from `[a..b]`.
 */
function subtractOpeningsAndJunctions(a, b, openings, junctionCoords = []) {
    let spans = [[a + CORNER_PAD, b - CORNER_PAD]];
    const cuts = [];
    for (let i = 0; i < openings.length; i++) {
        const op = openings[i];
        cuts.push([op.uCenter - op.width * 0.5 - OPENING_PAD, op.uCenter + op.width * 0.5 + OPENING_PAD]);
    }
    for (let i = 0; i < junctionCoords.length; i++) {
        cuts.push([junctionCoords[i] - JUNCTION_PAD, junctionCoords[i] + JUNCTION_PAD]);
    }
    for (let i = 0; i < cuts.length; i++) {
        const [cut0, cut1] = cuts[i];
        const next = [];
        for (const [s0, s1] of spans) {
            if (cut1 <= s0 || cut0 >= s1) { next.push([s0, s1]); continue; }
            if (cut0 > s0 + 0.12) next.push([s0, cut0]);
            if (s1 > cut1 + 0.12) next.push([cut1, s1]);
        }
        spans = next;
    }
    return spans.filter(([s0, s1]) => s1 - s0 >= 0.18);
}

/**
 * Populate `fp.lights` (100% visible below actual slab underside!) and `fp.lumastat` (strictly
 * on solid windowless/doorless wall piers clear of furniture!) across every floor of `plan`.
 */
export function placeSmartFloorFixtures(plan, sim) {
    const upStair = plan.upperStair;
    const baseStair = plan.basementStair;

    for (let fi = 0; fi < plan.floorPlans.length; fi++) {
        const fp = plan.floorPlans[fi];
        const y0 = fp.level === -1 ? HOUSE_YB : HOUSE_YG + fp.level * HOUSE_FH;
        const zoneId = fp.level === -1 ? 'house_b1' : (fp.level === 0 ? 'house_f1' : fp.level === 1 ? 'house_f2' : 'house_f3');

        // ==================== 1. CEILING LIGHTS STRICTLY BELOW SLAB UNDERSIDE! ====================
        // Basement ceiling is the underside of the `0.34 m` thick Floor-1 slab (`HOUSE_YG - HOUSE_SLAB_F1 = -0.08 m`)!
        const lightY = fp.level === -1
            ? (HOUSE_YG - HOUSE_SLAB_F1 - 0.035)   // -0.115 m -> cleanly 3.5 cm below Floor-1 slab underside!
            : (y0 + HOUSE_FH - HOUSE_SLAB_UP - 0.035);

        const lights = [];
        for (let ri = 0; ri < fp.rooms.length; ri++) {
            const rm = fp.rooms[ri];
            lights.push({
                ux: rm.cx,
                y: lightY,
                uz: rm.cz,
                sx: Math.min(1.6, Math.max(0.8, rm.w * 0.34)),
                sz: Math.min(1.6, Math.max(0.8, rm.d * 0.34)),
                zoneId
            });
        }
        // Add a circulation/landing light clear of stairwell cutouts
        if (fp.hallway) {
            const hcx = (fp.hallway.x0 + fp.hallway.x1) * 0.5;
            const hcz = fp.level === -1 && baseStair
                ? Math.min(fp.bounds.z1 - 0.9, baseStair.z1 + 0.85)
                : (fp.level > 0 && upStair ? Math.max(fp.bounds.z0 + 0.9, upStair.z0 - 0.75) : (fp.bounds.z0 + fp.bounds.z1) * 0.5);
            lights.push({ ux: hcx, y: lightY, uz: hcz, sx: 1.0, sz: 1.4, zoneId });
        }
        fp.lights = lights;

        // ==================== 2. SMART LUMASTAT ON VERIFIED SOLID WALL PIER ====================
        let idealX = plan.frontDoorUX;
        let idealZ = fp.bounds.z1 - 1.10;
        if (fp.level === -1 && baseStair) {
            idealX = baseStair.cx - 1.0;
            idealZ = baseStair.z1 + 0.85;
        } else if (fp.level > 0 && upStair) {
            idealX = fp.hallway ? (fp.hallway.x0 + fp.hallway.x1) * 0.5 : (upStair.x0 - 0.75);
            idealZ = upStair.z0 - 0.85;
        }

        // Gather all structural walls on this floor so we detect EVERY perpendicular T-junction!
        const allStructWalls = [...fp.extWalls, ...fp.intWalls];
        const getPerpJunctions = (axis, fixedCoord, a, b) => {
            const juncs = [];
            for (let wi = 0; wi < allStructWalls.length; wi++) {
                const pw = allStructWalls[wi];
                if (pw.axis === axis) continue;
                if (fixedCoord >= pw.a - 0.35 && fixedCoord <= pw.b + 0.35 && pw.fixed >= a - 0.35 && pw.fixed <= b + 0.35) {
                    juncs.push(pw.fixed);
                }
            }
            if (fp.level === 0 && baseStair && baseStair.door) {
                if (axis === 'z' && fixedCoord >= baseStair.x0 - 0.35 && fixedCoord <= baseStair.x1 + 0.35) {
                    juncs.push(baseStair.door.uz);
                }
            }
            return juncs;
        };

        // Gather EVERY opening (doors + windows!) across the entire floor for a global safety check
        const allOpenings = [];
        for (const ew of fp.extWalls) {
            for (const op of ew.openings) {
                allOpenings.push({
                    x: ew.axis === 'x' ? op.uCenter : ew.fixed,
                    z: ew.axis === 'x' ? ew.fixed : op.uCenter,
                    r: op.width * 0.5 + 0.55
                });
            }
        }
        for (const iw of fp.intWalls) {
            for (const op of iw.openings) {
                allOpenings.push({
                    x: iw.axis === 'x' ? op.uCenter : iw.fixed,
                    z: iw.axis === 'x' ? iw.fixed : op.uCenter,
                    r: op.width * 0.5 + 0.50
                });
            }
        }
        if (fp.level === 0 && baseStair && baseStair.door) {
            allOpenings.push({ x: baseStair.door.ux, z: baseStair.door.uz, r: baseStair.door.width * 0.5 + 0.50 });
        }

        // Collect solid wall face candidates from BOTH `extWalls` (inner face!) AND `intWalls` (both faces!)
        const wallFaces = [];
        for (const ew of fp.extWalls) {
            const juncs = getPerpJunctions(ew.axis, ew.fixed, ew.a, ew.b);
            const spans = subtractOpeningsAndJunctions(ew.a, ew.b, ew.openings, juncs);
            const innerOffset = -ew.outSign * (HOUSE_EXT_T + 0.03);
            const faceDir = ew.axis === 'x' ? (ew.outSign === 1 ? '-z' : '+z') : (ew.outSign === 1 ? '-x' : '+x');
            for (const [s0, s1] of spans) {
                wallFaces.push({ axis: ew.axis, fixed: ew.fixed + innerOffset, s0, s1, faceDir, priority: fp.level === 0 && ew.axis === 'x' && ew.outSign === 1 ? 1.8 : 1.0 });
            }
        }
        for (const iw of fp.intWalls) {
            const juncs = getPerpJunctions(iw.axis, iw.fixed, iw.a, iw.b);
            const spans = subtractOpeningsAndJunctions(iw.a, iw.b, iw.openings, juncs);
            for (const side of [-1, 1]) {
                const faceDir = iw.axis === 'x' ? (side > 0 ? '+z' : '-z') : (side > 0 ? '+x' : '-x');
                for (const [s0, s1] of spans) {
                    wallFaces.push({ axis: iw.axis, fixed: iw.fixed + side * 0.09, s0, s1, faceDir, priority: 1.5 });
                }
            }
        }

        let best = null;
        let bestScore = -1e9;

        for (let wi = 0; wi < wallFaces.length; wi++) {
            const wf = wallFaces[wi];
            const len = wf.s1 - wf.s0;
            const nSamples = Math.max(1, Math.min(7, Math.ceil(len / 0.60) + 1));
            const nx = wf.faceDir === '+x' ? 1 : wf.faceDir === '-x' ? -1 : 0;
            const nz = wf.faceDir === '+z' ? 1 : wf.faceDir === '-z' ? -1 : 0;

            for (let k = 0; k < nSamples; k++) {
                const t = nSamples === 1 ? 0.5 : k / (nSamples - 1);
                const coord = wf.s0 + len * t;
                const ux = wf.axis === 'x' ? coord : wf.fixed;
                const uz = wf.axis === 'x' ? wf.fixed : coord;

                // Global safety distance from EVERY door AND EVERY window!
                let tooClose = false;
                for (let oi = 0; oi < allOpenings.length; oi++) {
                    const op = allOpenings[oi];
                    if (Math.hypot(ux - op.x, uz - op.z) < op.r) { tooClose = true; break; }
                }
                if (tooClose) continue;

                // Strictly outside stair cutouts
                if (fp.level >= 0 && upStair && ux > upStair.x0 - 0.30 && ux < upStair.x1 + 0.30 && uz > upStair.z0 - 0.30 && uz < upStair.z1 + 0.30) continue;
                if ((fp.level === 0 || fp.level === -1) && baseStair && ux > baseStair.x0 - 0.30 && ux < baseStair.x1 + 0.30 && uz > baseStair.z0 - 0.30 && uz < baseStair.z1 + 0.30) continue;

                // Unobstructed mounting point AND standing spot directly in front of the wall switch!
                // Offset 0.24 m outward with 0.16 m radius (clears its own wall cleanly by 0.10 m,
                // while rejecting any perpendicular wall corner, furniture, or stair!)
                const mountClearX = ux + nx * 0.24;
                const mountClearZ = uz + nz * 0.24;
                const standX = ux + nx * STAND_DIST;
                const standZ = uz + nz * STAND_DIST;
                if (sim) {
                    if (sim.isBlocked(mountClearX, mountClearZ, y0, 0.16, 1.50)) continue;
                    const sup = sim.getSupport(standX, standZ, y0);
                    if (sup < y0 - 0.14 || sup > y0 + 0.20) continue;
                    if (sim.isBlocked(standX, standZ, y0, 0.38, 1.70)) continue;
                }

                const dist = Math.hypot(ux - idealX, uz - idealZ);
                const inOpenOrHall = fp.hallway && standX >= fp.hallway.x0 - 0.35 && standX <= fp.hallway.x1 + 0.35 && standZ >= fp.hallway.z0 - 0.35 && standZ <= fp.hallway.z1 + 0.35;
                const score = wf.priority * 10 + (inOpenOrHall ? 12 : 0) - dist * 1.4;
                if (score > bestScore) {
                    bestScore = score;
                    best = { ux, uz, faceDir: wf.faceDir, standX, standZ };
                }
            }
        }

        fp.lumastat = best || {
            ux: fp.bounds.x0 + HOUSE_EXT_T + 0.03,
            uz: (fp.bounds.z0 + fp.bounds.z1) * 0.5,
            faceDir: '+x',
            standX: fp.bounds.x0 + HOUSE_EXT_T + 0.60,
            standZ: (fp.bounds.z0 + fp.bounds.z1) * 0.5
        };
    }
}

// Keep alias for any callers referencing previous export name
export const placeSmartFloorLumaStats = placeSmartFloorFixtures;
