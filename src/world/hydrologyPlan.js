/**
 * Approach B Hydrology Macro Planner
 *
 * Plans for each 32 km O'Neill Cylinder valley:
 *  1. 6 Terraced River Reaches (~5.2 km each) sloping gently from -1.0 m down to -3.0 m
 *  2. Automatic River Bridge Crossings wherever highways, maglev lines, or trails cross the river
 *  3. Clip-Free Hydro-Pump & Spillway Station sites validated against SpatialRegistry
 *     (snapping each reach boundary to the validated pump station so waterfalls align to the mm!)
 *  4. City Terrace Stormwater Outfall Portal anchors facing the river canyon
 */

import { CONFIG, VALLEY_W } from '../config.js';
import { riverS, segAt } from '../math.js';
import { DATUM } from './terrain.js';

const REACH_COUNT = 6;
const RIVER_Z_MIN = -15996;
const RIVER_Z_MAX = 15996;

/**
 * Compute tangent heading (radians in s-z plane, where cos=ds, sin=dz) of the river at `z`.
 */
export function riverHeadingAt(z, rs) {
    const dz = 10;
    const ds = riverS(z + dz, rs) - riverS(z - dz, rs);
    return Math.atan2(dz * 2, ds);
}

/**
 * Detect exact arclengths where a highway segment `sg` (at lateral offset `lat`) crosses the river.
 */
function findSegmentRiverCrossings(sg, rs, lat = 0) {
    const hits = [];
    const step = 16;
    let prevT = 0;
    let prevQ = segAt(sg, 0, lat);
    let prevDiff = prevQ[0] - riverS(prevQ[1], rs);

    for (let t = step; t <= sg.L; t += step) {
        const q = segAt(sg, t, lat);
        const diff = q[0] - riverS(q[1], rs);

        if ((prevDiff <= 0 && diff >= 0) || (prevDiff >= 0 && diff <= 0)) {
            // Binary refine crossing to < 0.5 m accuracy
            let lo = prevT;
            let hi = t;
            let loDiff = prevDiff;
            for (let k = 0; k < 6; k++) {
                const mid = (lo + hi) * 0.5;
                const mq = segAt(sg, mid, lat);
                const md = mq[0] - riverS(mq[1], rs);
                if ((loDiff <= 0 && md <= 0) || (loDiff >= 0 && md >= 0)) {
                    lo = mid;
                    loDiff = md;
                } else {
                    hi = mid;
                }
            }
            const tCross = (lo + hi) * 0.5;
            // Avoid duplicate detections within 90 m
            if (!hits.length || Math.abs(tCross - hits[hits.length - 1].t) > 90) {
                const cq = segAt(sg, tCross, lat);
                const rHead = riverHeadingAt(cq[1], rs);
                const skewSin = Math.max(0.42, Math.abs(Math.sin(cq[2] - rHead)));
                const spanLen = Math.min(180, Math.max(76, Math.ceil((74 / skewSin) / 6) * 6));
                hits.push({
                    t: tCross,
                    s: cq[0],
                    z: cq[1],
                    head: cq[2],
                    riverHead: rHead,
                    spanLen,
                    lat
                });
            }
        }
        prevT = t;
        prevDiff = diff;
    }
    return hits;
}

/**
 * Find the closest clear, zero-clip river coordinate near `zNominal` for a Hydro-Pump Station.
 */
function findClearPumpSite(V, zNominal, zMinAllowed, zMaxAllowed) {
    const sp = V.spatial;
    const limS = VALLEY_W / 2 - 110;
    const pumpHW = 28; // along river
    const pumpHD = 42; // across river (turbine hall + spillway + service apron)
    const ignore = ['river'];

    // Test outward in 90 m increments from zNominal
    let bestFallback = null;
    let bestScore = -1e9;

    for (let step = 0; step <= 16; step++) {
        const offsets = step === 0 ? [0] : [step * 90, -step * 90];
        for (let k = 0; k < offsets.length; k++) {
            const z = zNominal + offsets[k];
            if (z < zMinAllowed || z > zMaxAllowed) continue;

            const s = riverS(z, V.rs);
            if (Math.abs(s) > limS) continue;

            const head = riverHeadingAt(z, V.rs);
            if (sp.isClearOBB(s, z, pumpHW, pumpHD, head, 18, ignore)) {
                return { s, z, head, shifted: Math.abs(offsets[k]) };
            }

            // Track best fallback clearance just in case a valley is unusually tight
            const cDist = Math.min(
                sp.minClearanceToTag(s, z, 'city'),
                sp.minClearanceToTag(s, z, 'highway'),
                sp.minClearanceToTag(s, z, 'bridge'),
                sp.minClearanceToTag(s, z, 'dc'),
                sp.minClearanceToTag(s, z, 'farm'),
                sp.minClearanceToTag(s, z, 'ev_stop'),
                sp.minClearanceToTag(s, z, 'lake')
            );
            const score = cDist - Math.abs(offsets[k]) * 0.015;
            if (score > bestScore) {
                bestScore = score;
                bestFallback = { s, z, head, shifted: Math.abs(offsets[k]) };
            }
        }
    }

    if (bestFallback) return bestFallback;
    const s = riverS(zNominal, V.rs);
    return { s, z: zNominal, head: riverHeadingAt(zNominal, V.rs), shifted: 0 };
}

/**
 * Plan complete Approach B hydrology for valley `V`:
 *  - River bridges (registered in V.spatial BEFORE pumps so pumps never clip bridges)
 *  - 6 Terraced River Reaches + 5 Interior Hydro-Pump Stations + 2 End-Cap Return Stations
 *  - Per-city river-facing Stormwater Outfall anchors
 */
export function planValleyHydrology(V) {
    const bridges = [];
    const pumps = [];
    const outfalls = [];

    // 1. Detect all Highway & Maglev River Bridge Crossings and register them in SpatialRegistry
    for (let i = 0; i < V.segs.length; i++) {
        const sg = V.segs[i];
        sg.bridges = [];
        const roadCrossings = findSegmentRiverCrossings(sg, V.rs, 0);

        for (let j = 0; j < roadCrossings.length; j++) {
            const hit = roadCrossings[j];
            const bridge = {
                id: `BR-${V.cyl}-${V.v + 1}-${i + 1}-${j + 1}`,
                cyl: V.cyl,
                v: V.v,
                thv: V.thv,
                seg: sg,
                t: hit.t,
                s: hit.s,
                z: hit.z,
                head: hit.head,
                riverHead: hit.riverHead,
                spanLen: hit.spanLen,
                deckH: DATUM.BRIDGE_DECK_H,
                built: null
            };
            sg.bridges.push(bridge);
            bridges.push(bridge);

            // Reserve bridge + parallel Maglev span footprint in SpatialRegistry
            V.spatial.addOBB('bridge', hit.s, hit.z, hit.spanLen * 0.5 + 16, 36, hit.head, bridge);
        }
    }

    // 2. Plan 5 Interior Hydro-Pump & Spillway Stations along the 32 km river (defining 6 terraced reaches)
    const reachNominalLen = (RIVER_Z_MAX - RIVER_Z_MIN) / REACH_COUNT; // 5200 m
    const boundaries = [RIVER_Z_MIN];

    for (let k = 1; k < REACH_COUNT; k++) {
        const zNom = RIVER_Z_MIN + k * reachNominalLen;
        const zMin = boundaries[k - 1] + 2400;
        const zMax = RIVER_Z_MAX - (REACH_COUNT - k) * 2400;
        const site = findClearPumpSite(V, zNom, zMin, zMax);

        const pump = {
            id: `PUMP-${V.cyl}-${V.v + 1}-${k}`,
            name: `Hydro-Pump Station ${V.cyl}${V.v + 1}-${k}`,
            kind: 'weir_lift',
            cyl: V.cyl,
            v: V.v,
            thv: V.thv,
            reachUpIdx: k - 1,
            reachDownIdx: k,
            s: site.s,
            z: site.z,
            head: site.head,
            liftM: DATUM.RIVER_UPPER_SURFACE_H - DATUM.RIVER_LOWER_SURFACE_H, // +2.0 m lift
            built: null,
            boxCols: null
        };
        pumps.push(pump);
        boundaries.push(site.z);

        // Register pump station so woodland trees & future structures never clip it
        V.spatial.addOBB('pump', pump.s, pump.z, 30, 44, pump.head, pump);
    }
    boundaries.push(RIVER_Z_MAX);

    // Add End-Cap Axial Return Intake (+Z bulkhead) and Headworks Outfall (-Z bulkhead)
    const headSite = findClearPumpSite(V, RIVER_Z_MIN + 64, RIVER_Z_MIN + 36, RIVER_Z_MIN + 420);
    const tailSite = findClearPumpSite(V, RIVER_Z_MAX - 64, RIVER_Z_MAX - 420, RIVER_Z_MAX - 36);

    const headworks = {
        id: `PUMP-${V.cyl}-${V.v + 1}-HEAD`,
        name: `Valley ${V.cyl}-${V.v + 1} Headworks Outfall`,
        kind: 'headworks',
        cyl: V.cyl,
        v: V.v,
        thv: V.thv,
        s: headSite.s,
        z: headSite.z,
        head: headSite.head,
        liftM: 0,
        built: null,
        boxCols: null
    };
    const returnIntake = {
        id: `PUMP-${V.cyl}-${V.v + 1}-RETURN`,
        name: `Valley ${V.cyl}-${V.v + 1} Sub-Hull Return Pump`,
        kind: 'return_intake',
        cyl: V.cyl,
        v: V.v,
        thv: V.thv,
        s: tailSite.s,
        z: tailSite.z,
        head: tailSite.head,
        liftM: 2.0,
        built: null,
        boxCols: null
    };
    pumps.push(headworks, returnIntake);
    V.spatial.addOBB('pump', headworks.s, headworks.z, 26, 38, headworks.head, headworks);
    V.spatial.addOBB('pump', returnIntake.s, returnIntake.z, 26, 38, returnIntake.head, returnIntake);

    // 3. Build the 6 Terraced River Reaches aligned exactly to the validated pump station boundaries
    const reaches = [];
    for (let i = 0; i < REACH_COUNT; i++) {
        reaches.push({
            idx: i,
            cyl: V.cyl,
            v: V.v,
            thv: V.thv,
            rs: V.rs,
            zStart: boundaries[i],
            zEnd: boundaries[i + 1],
            surfaceTopH: DATUM.RIVER_UPPER_SURFACE_H, // -1.0 m
            surfaceBotH: DATUM.RIVER_LOWER_SURFACE_H, // -3.0 m
            bedDepth: DATUM.RIVER_BED_DEPTH,          // 2.5 m
            channelHW: DATUM.RIVER_CHANNEL_HW,
            // Live 1D hydrology simulation state (updated in Drop 3)
            waterOffset: 0,
            flowSpeed: 1.0,
            runoffInflow: 0
        });
    }

    // 4. Reserve 2 Stormwater Outfall Portal anchors on each city's river-facing terrace rim
    //    (sits at +3.6 m floor height in Drop 2 so future walkable storm-drain tunnels open right out!)
    for (let i = 0; i < V.cs.length; i++) {
        const c = V.cs[i];
        const rivS = riverS(c.zc, V.rs);
        const dirToRiver = Math.atan2(0, rivS - c.sc); // 0 if river is +s, PI if river is -s
        const cityOutfalls = [];

        for (const angOff of [-0.36, 0.36]) {
            const ang = dirToRiver + angOff;
            const rimDist = c.r * 1.15;
            const os = c.sc + Math.cos(ang) * rimDist;
            const oz = c.zc + Math.sin(ang) * rimDist;
            // Skip if too close to highway entry along c.a
            const dAngle = Math.abs(Math.atan2(Math.sin(ang - c.a), Math.cos(ang - c.a)));
            if (dAngle < 0.25 || Math.abs(dAngle - Math.PI) < 0.25) continue;

            const portal = {
                id: `OUTFALL-${V.cyl}-${V.v + 1}-${i + 1}-${cityOutfalls.length + 1}`,
                city: c,
                cyl: V.cyl,
                v: V.v,
                thv: V.thv,
                s: os,
                z: oz,
                outAngle: ang,
                floorH: DATUM.STORM_TUNNEL_FLOOR_H, // +3.6 m
                roofH: DATUM.STORM_TUNNEL_ROOF_H    // +6.8 m
            };
            cityOutfalls.push(portal);
            outfalls.push(portal);
        }
        c.outfalls = cityOutfalls;
    }

    return {
        cyl: V.cyl,
        v: V.v,
        thv: V.thv,
        rs: V.rs,
        reaches,
        pumps,
        bridges,
        outfalls,
        lengthM: CONFIG.LENGTH
    };
}