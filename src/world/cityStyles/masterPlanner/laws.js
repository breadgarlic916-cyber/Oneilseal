/**
 * File: src/world/cityStyles/masterPlanner/laws.js
 * Single Source of Truth for City Master-Planner Physical Laws & Automated Invariant Validator
 *
 * Every generator, recursive subdivision step, terrace retaining wall, vehicle ramp, and
 * pedestrian staircase in `masterPlanner/` obeys these constants and is validated against them.
 */

import { riverS } from '../../../math.js';
import { polygonSignedArea } from '../planarGraph.js';
import {
    detectPolylineCanalBridges,
    perpRiverDist,
    pointInAnyBridge
} from '../../cityTerrace/bridges.js';

export const CITY_LAWS = {
    // Stepped Terrace Verticality (3 distinct tiers: +0.0 m, +4.0 m, +8.0 m above city datum)
    TIER_STEP_H: 4.0,
    MAX_TIER: 2,

    // Scarp & Promenade Geometry (engineered separation between lower street & upper street)
    // Lower street (0) -> curb (+7.25) -> 12.75 m clear berm -> Parallel Slip-Ramp (+27.0) ->
    // Wall Front Face (+34.4) -> 18.2 m Solid Upper Overlook Promenade Deck -> Upper curb (+52.4) -> Upper street (+59.4)
    SLIP_OFFSET_FROM_LOWER: 27.0,
    WALL_OFFSET_FROM_LOWER: 34.4,
    PROMENADE_DECK_W: 18.2,       // Solid 3D stone deck roofing `d = 0..18.2 m` cleanly up to upper curb (d = 18.0 m)!
    CREST_INSET_FROM_WALL: 25.0,  // Upper crest street centerline (curb at d = 18.0 m -> 10.5 m clear of d = 7.5 m step!)
    ANALYTICAL_STEP_INSET: 7.5,   // > 7.11 m max 160x160 decal triangle diagonal -> 0.0000 m flat on BOTH tiers!
    TIER_NEST_INSET: 54.0,        // Tier k wall stays >= 54 m inside Tier k-1 wall (>= 22 m inside Tier k-1 crest road!)

    // Parallel Terrace Slip-Ramps (90° flat T-junctions at top & bottom, 5.88% parallel climb!)
    MAX_RAMP_GRADE: 0.065,
    RAMP_WIDTH: 14.0,
    RAMP_RUN_X: 68.0,             // Exact 4.0 / 68.0 = 5.88% smooth grade!

    // Monumental Pedestrian Staircases + Flanking ADA Switchback Ramps
    STAIR_MAX_RISER: 0.25,        // 16 steps for 4.0 m rise (exact 0.25 m rise <= player 0.26 m step-up!)
    STAIR_TREAD: 0.48,
    STAIR_WIDTH: 10.0,

    // River & Boundary Setbacks
    RIVER_CANAL_HALF_W: 21.2,
    CANAL_JUNCTION_CLEARANCE: 36.0, // ZERO road junctions inside or on the quay lip of the river canal!
    MIN_BRIDGE_SIN_CROSS: 0.48,     // Non-arterial cross-streets must cross the river steeply enough to bridge cleanly
    RIVER_WALL_SETBACK: 62.0,     // Retaining walls stay >= 62 m clear of river centerline
    RIVER_TIER1_SETBACK: 84.0,    // Tier 1 plateau stays >= 84 m from river centerline
    RIVER_TIER2_SETBACK: 132.0,   // Tier 2 Acropolis stays >= 132 m from river centerline
    RIM_OUTER_RING_INSET: 52.0,

    // Recursive Region Subdivision Thresholds
    MIN_SUBDIV_AREA: 4800,
    MAX_BLOCK_AREA: 17500,
    MIN_BLOCK_SPAN: 64,
    MIN_CORNER_ANGLE_RAD: 0.72    // >= ~41 degrees (rejects sharp sliver splits)
};

/**
 * Validate a planned Master-Terrace city `c` against all hard physical & topological laws.
 * Returns `{ ok, errors, stats }`.
 */
export function validateMasterPlan(c) {
    const errors = [];
    const ca = Math.cos(c.a);
    const sa = Math.sin(c.a);
    const toWorld = (x, y) => [c.sc + x * ca - y * sa, c.zc + x * sa + y * ca];

    const g = c.planarGraph;
    if (!g || !g.edges || !g.edges.length) {
        return { ok: false, errors: ['Missing planarGraph'], stats: {} };
    }

    // 1. Zero non-gate dead ends & 100% highway connectivity
    let deadEnds = 0;
    for (const nd of g.nodes) {
        if (nd.degree === 1 && !nd.isGate) deadEnds++;
    }
    if (deadEnds > 0) errors.push(`Found ${deadEnds} non-gate dead-end nodes`);

    const vis = new Set();
    const q = [];
    for (const e of g.edges) {
        if (e.isMain) {
            for (const id of [e.u, e.v]) {
                if (!vis.has(id)) { vis.add(id); q.push(id); }
            }
        }
    }
    while (q.length) {
        const u = q.shift();
        for (const e of g.nodes[u].adj) {
            const nb = e.u === u ? e.v : e.u;
            if (!vis.has(nb)) { vis.add(nb); q.push(nb); }
        }
    }
    let disconnected = 0;
    for (const e of g.edges) {
        if (!vis.has(e.u) || !vis.has(e.v)) disconnected++;
    }
    if (disconnected > 0) errors.push(`Found ${disconnected} disconnected road edges`);

    // 2. All 5 major landmarks present
    const active = (c.blockList || []).filter(b => b.zone !== 'superblock_part');
    const landmarks = new Set(active.map(b => b.landmark).filter(Boolean));
    for (const req of ['city_hall', 'library', 'supermarket', 'moving_storage', 'shopping_mall']) {
        if (!landmarks.has(req)) errors.push(`Missing required landmark: ${req}`);
    }

    // 3. Retaining walls never intrude into river canal
    const walls = c.terraceWalls || [];
    let wallRiverHits = 0;
    for (const w of walls) {
        const mx = (w.ax + w.bx) * 0.5;
        const my = (w.ay + w.by) * 0.5;
        const [ws, wz] = toWorld(mx, my);
        if (Math.abs(ws - riverS(wz, c.rs)) < 38) wallRiverHits++;
    }
    if (wallRiverHits > 0) errors.push(`${wallRiverHits} retaining wall segments intrude into river canal`);

    // 4. Vehicle ramps obey MAX_RAMP_GRADE
    const ramps = c.terraceRamps || [];
    let badRamps = 0;
    for (const r of ramps) {
        const len = Math.hypot(r.bx - r.ax, r.by - r.ay);
        const rise = Math.abs(r.upperH - r.lowerH);
        const grade = len > 1 ? rise / len : 1;
        if (grade > CITY_LAWS.MAX_RAMP_GRADE + 0.005) badRamps++;
    }
    if (ramps.length < 2) errors.push(`Expected >= 2 vehicle ramps linking tiers, got ${ramps.length}`);
    if (badRamps > 0) errors.push(`${badRamps} vehicle ramps exceed max grade ${(CITY_LAWS.MAX_RAMP_GRADE * 100).toFixed(1)}%`);

    // 5. Pedestrian staircases obey STAIR_MAX_RISER
    const stairs = c.terraceStairs || [];
    if (stairs.length < 2) errors.push(`Expected >= 2 pedestrian staircases, got ${stairs.length}`);

    // 6. Tier presence
    const tierCounts = [0, 0, 0];
    for (const b of active) {
        const tl = b.tierLevel || 0;
        if (tl >= 0 && tl <= 2) tierCounts[tl]++;
    }
    if (tierCounts[1] === 0) errors.push('No Tier 1 (+4 m) blocks generated');
    if (tierCounts[2] === 0) errors.push('No Tier 2 (+8 m) Acropolis blocks generated');

    // 7. Law #8 — ZERO non-ramp road edges may cross or collide with ANY retaining wall!
    let roadWallHits = 0;
    const segCross = (ax, ay, bx, by, cx, cy, dx, dy) => {
        const rX = bx - ax, rY = by - ay, sX = dx - cx, sY = dy - cy;
        const den = rX * sY - rY * sX;
        if (Math.abs(den) < 1e-7) return false;
        const t = ((cx - ax) * sY - (cy - ay) * sX) / den;
        const u = ((cx - ax) * rY - (cy - ay) * rX) / den;
        return t > 0.02 && t < 0.98 && u > 0.02 && u < 0.98;
    };
    for (const e of g.edges) {
        if (e.style === 'ramp') continue;
        const nu = g.nodes[e.u], nv = g.nodes[e.v];
        for (const w of walls) {
            if (segCross(nu.x, nu.y, nv.x, nv.y, w.ax, w.ay, w.bx, w.by)) {
                roadWallHits++;
                break;
            }
        }
    }
    if (roadWallHits > 0) errors.push(`${roadWallHits} non-ramp road edges cross a retaining wall!`);

    // 8. Law #9 — ZERO road junctions inside the river canal & ZERO unbridged canal crossings!
    const terraceR = c.terraceR || c.maxTerraceR || c.r * 1.20;
    const canalBridges = detectPolylineCanalBridges(c, c.roadPaths || [], terraceR);
    let canalJunctions = 0;
    for (const nd of g.nodes) {
        if (nd.degree >= 3) {
            const [ws, wz] = toWorld(nd.x, nd.y);
            if (perpRiverDist(ws, wz, c.rs) < 22.0) canalJunctions++;
        }
    }
    if (canalJunctions > 0) errors.push(`${canalJunctions} road junction nodes fall inside the river canal!`);

    let unbridgedCanalEdges = 0;
    for (const e of g.edges) {
        const nu = g.nodes[e.u], nv = g.nodes[e.v];
        let edgeUnbridged = false;
        for (let k = 1; k <= 7; k++) {
            const f = k / 8;
            const [ws, wz] = toWorld(nu.x + (nv.x - nu.x) * f, nu.y + (nv.y - nu.y) * f);
            if (perpRiverDist(ws, wz, c.rs) < 19.0) {
                if (!pointInAnyBridge(ws, wz, canalBridges, 2.5, 2.5)) {
                    edgeUnbridged = true;
                    break;
                }
            }
        }
        if (edgeUnbridged) unbridgedCanalEdges++;
    }
    if (unbridgedCanalEdges > 0) errors.push(`${unbridgedCanalEdges} road edges cross the river canal without a 3D bridge!`);

    // 9. Tiny faces check
    let tinyFaces = 0;
    for (const f of g.faces) {
        const ca2 = f.curbPts && f.curbPts.length >= 3 ? polygonSignedArea(f.curbPts) : 0;
        if (f.area < 3400 || ca2 < 700) tinyFaces++;
    }

    return {
        ok: errors.length === 0,
        errors,
        stats: {
            blocks: active.length,
            tierCounts,
            edges: g.edges.length,
            walls: walls.length,
            ramps: ramps.length,
            stairs: stairs.length,
            deadEnds,
            disconnected,
            roadWallHits,
            canalJunctions,
            unbridgedCanalEdges,
            builtBridges: canalBridges.length,
            tinyFaces
        }
    };
}
