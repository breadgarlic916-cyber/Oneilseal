/**
 * File: src/world/macro/islandMacroGeometry.js
 * Single-Source-of-Truth Macro Geometry & Land-Use Rules for Island Three's Overhauled 32 × 4.19 km Strips
 *
 * Implements all locked-in Hall 1A Master Plan geometry cleanly in one shared module:
 *  1. Elongated Oval City Footprint Math (`rx = 1380 m` × `ry = 860 m` -> `2.76 × 1.72 km`, ~2× area!)
 *     with exact signed perimeter distance, rim sampling, and 100% circular fallback compatibility.
 *  2. 350 m Hard Window-Boundary River Rule (`WINDOW_RIVER_SETBACK = 350 m`).
 *  3. 3 Pairs of Staggered Interlocking Valley Spurs (`~50 m` forested foothills hiding neighboring
 *     cities along the straight 32 km strip while keeping the meandering river strictly flat at y = 0!).
 *  4. 28% Food-Secure Balanced Agricultural Belts (Staple Grains 18%, Foothill Orchards 5%,
 *     City-Edge Hydroponic Greenhouses 3%, Fallow Soil-Rotation Reserve 2%).
 *  5. Continuous 32 km End-to-End Greenway Trail spline with 3 Cedar Arch river crossings &
 *     automatic Dual-Side Natural Screening flags near cylinder windows and close city edges.
 */

import { VALLEY_W } from '../../config.js';
import { riverS, sstep, mulberry, corridorDist } from '../../math.js';

export const MACRO_CONST = {
    CITY_COUNT: 4,
    OVAL_RX: 1380,            // 2.76 km long along cylinder axis (c.a)
    OVAL_RY: 860,             // 1.72 km wide across 4.19 km valley
    WINDOW_RIVER_SETBACK: 350 // Hard no-river setback from cylinder glass windows
};

/**
 * Return `{ rx, ry }` semi-axes in meters for city `c` (fully backwards-compatible with circular cities).
 */
export function getCitySemiAxes(c) {
    const tr = c ? (c.terraceR || c.r * 1.20) : 800;
    const rx = (c && c.rx) ? c.rx : tr;
    const ry = (c && c.ry) ? c.ry : tr;
    return { rx, ry };
}

/**
 * Exact signed distance (meters) from city-local point `(lx, ly)` to the city's smooth oval/circular rim.
 * Negative inside, 0 on rim, positive outside.
 */
export function cityLocalSignedRimDist(c, lx, ly) {
    const { rx, ry } = getCitySemiAxes(c);
    if (Math.abs(rx - ry) < 1.0) {
        return Math.hypot(lx, ly) - rx;
    }
    const nx = lx / rx;
    const ny = ly / ry;
    const norm = Math.hypot(nx, ny);
    if (norm < 1e-6) return -Math.min(rx, ry);
    // First-order Newton distance to ellipse boundary: exact on rim & smooth everywhere
    const gradLen = Math.hypot(lx / (rx * rx), ly / (ry * ry)) || (1 / Math.min(rx, ry));
    return (norm - 1.0) * (norm / gradLen);
}

/**
 * Exact signed distance (meters) from cylinder valley coordinates `(s, z)` to city `c`'s perimeter rim.
 */
export function cityWorldSignedRimDist(c, s, z) {
    const dx = s - c.sc;
    const dz = z - c.zc;
    const ca = Math.cos(c.a);
    const sa = Math.sin(c.a);
    const lx = dx * ca + dz * sa;
    const ly = -dx * sa + dz * ca;
    return cityLocalSignedRimDist(c, lx, ly);
}

/**
 * True if city-local `(lx, ly)` lies at least `margin` meters inside city `c`'s oval/circular perimeter.
 */
export function cityLocalInsideRim(c, lx, ly, margin = 0) {
    return cityLocalSignedRimDist(c, lx, ly) <= -margin;
}

/**
 * True if world `(s, z)` lies at least `margin` meters inside city `c`'s oval/circular perimeter.
 */
export function isInsideCityFootprint(c, s, z, margin = 0) {
    return cityWorldSignedRimDist(c, s, z) <= -margin;
}

/**
 * Parametric point, outward unit normal, and tangent wall heading on city `c`'s oval/circular perimeter
 * at local parameter angle `ang` (`0` = +X highway gate, `PI` = -X highway gate).
 */
export function ovalRimPoint(c, ang, radialPad = 0) {
    const { rx, ry } = getCitySemiAxes(c);
    const a = rx + radialPad;
    const b = ry + radialPad;
    const ca = Math.cos(c.a);
    const sa = Math.sin(c.a);
    const cosT = Math.cos(ang);
    const sinT = Math.sin(ang);

    const lx = a * cosT;
    const ly = b * sinT;
    const s = c.sc + lx * ca - ly * sa;
    const z = c.zc + lx * sa + ly * ca;

    // Exact tangent in city-local space: (-a*sinT, b*cosT)
    const tlx = -a * sinT;
    const tly = b * cosT;
    const tLen = Math.hypot(tlx, tly) || 1;
    const txW = (tlx * ca - tly * sa) / tLen;
    const tzW = (tlx * sa + tly * ca) / tLen;

    // Outward unit normal in world space: (+b*cosT, +a*sinT) rotated by c.a
    const nlx = b * cosT;
    const nly = a * sinT;
    const nLen = Math.hypot(nlx, nly) || 1;
    const outS = (nlx * ca - nly * sa) / nLen;
    const outZ = (nlx * sa + nly * ca) / nLen;

    return {
        lx, ly, s, z,
        outS, outZ,
        wallHead: Math.atan2(tzW, txW),
        dsPerRad: tLen
    };
}

/**
 * Plan 3 pairs of Staggered Interlocking Valley Spurs strictly inside the 3 open valleys between
 * our 4 Elongated Oval cities (`cs` sorted ascending by `zc`).
 * Each spur projects from one cylinder glass edge (`±2094 m`) toward the river, stopping strictly
 * clear of the flat river floodplain so the river winds in an S-bend pass at y = 0 while blocking
 * direct city-to-city sightlines along the ruler-straight 32 km strip!
 */
export function planInterlockingSpurs(cs, rs) {
    const spurs = [];
    const halfW = VALLEY_W * 0.5; // ~2094 m

    for (let i = 0; i < cs.length - 1; i++) {
        const A = cs[i];
        const B = cs[i + 1];
        const zMid = (A.zc + B.zc) * 0.5;
        const gapZ = (B.zc - (B.rx || B.terraceR)) - (A.zc + (A.rx || A.terraceR));
        if (gapZ < 1600) continue;

        // Place two staggered overlapping spurs projecting from OPPOSITE cylinder edges
        const staggerZ = Math.min(720, gapZ * 0.19);
        const firstSide = (i % 2 === 0) ? -1 : 1; // Alternate West/East rhythm down the island
        const pairSpecs = [
            { z: zMid - staggerZ, side: firstSide, idx: i * 2 },
            { z: zMid + staggerZ, side: -firstSide, idx: i * 2 + 1 }
        ];

        for (const sp of pairSpecs) {
            const rivAtZ = riverS(sp.z, rs);
            // Project from outer window edge (`side * halfW`) inward to within 195 m of the river!
            const toeS = rivAtZ + sp.side * 195;
            const rootS = sp.side * (halfW - 90);
            const spanS = Math.abs(rootS - toeS);
            if (spanS < 520) continue;

            spurs.push({
                id: `SPUR-${i + 1}-${sp.side < 0 ? 'W' : 'E'}`,
                passIdx: i,
                side: sp.side,       // -1 = West window root, +1 = East window root
                z: sp.z,
                halfZ: Math.min(680, gapZ * 0.18),
                toeS,                // River-side toe (stays well clear of flat river channel)
                rootS,               // Window-side root
                peakH: 48 + ((i + (sp.side > 0 ? 1 : 0)) % 2) * 8 // 48..56 m wooded foothill ridge!
            });
        }
    }
    return spurs;
}

/**
 * Evaluate smooth analytic elevation (meters above valley floor) added by Interlocking Valley Spurs
 * at `(s, z)`. Strictly zeroed near the flat river channel and outside the spur footprints.
 */
export function evalInterlockingSpursH(V, s, z) {
    if (!V || !V.spurs || !V.spurs.length) return 0;
    const halfW = VALLEY_W * 0.5;
    let bestH = 0;

    for (let i = 0; i < V.spurs.length; i++) {
        const sp = V.spurs[i];
        const dz = Math.abs(z - sp.z);
        if (dz >= sp.halfZ) continue;

        // Longitudinal smooth bell along Z
        const envZ = 1 - sstep(sp.halfZ * 0.18, sp.halfZ, dz);
        if (envZ <= 0.001) continue;

        // Lateral ramp rising smoothly from `toeS` (near river) up to crest and tapering softly at window edge
        const inward = (s - sp.toeS) * sp.side; // > 0 moving from river toe toward outer window edge
        if (inward <= 0) continue;
        const span = Math.max(240, Math.abs(sp.rootS - sp.toeS));
        const riseT = sstep(0, Math.min(460, span * 0.42), inward);
        const winTaper = 1 - sstep(halfW - 220, halfW - 35, Math.abs(s));

        const h = sp.peakH * envZ * riseT * winTaper;
        if (h > bestH) bestH = h;
    }
    return bestH;
}

function subtractInterval(intervals, cut0, cut1) {
    if (cut1 <= cut0) return intervals;
    const out = [];
    for (let i = 0; i < intervals.length; i++) {
        const [a, b] = intervals[i];
        if (cut1 <= a || cut0 >= b) {
            out.push([a, b]);
        } else {
            if (cut0 > a) out.push([a, cut0]);
            if (cut1 < b) out.push([cut1, b]);
        }
    }
    return out;
}

function isFarmBoxClear(V, sc, zb, wS, dZ, {
    cityPad = 165,
    trailPad = 72,
    lakePad = 185,
    hwPad = 95,
    rivPad = 115
} = {}) {
    const hw = wS * 0.5;
    const hd = dZ * 0.5;
    const halfW = VALLEY_W * 0.5;
    if (Math.abs(sc) + hw > halfW - 140) return false;

    const obbPointDist = (ps, pz) => {
        const dx = Math.max(0, Math.abs(ps - sc) - hw);
        const dz = Math.max(0, Math.abs(pz - zb) - hd);
        return Math.hypot(dx, dz);
    };

    // 1. No legacy standalone spawn exclusion (Trailhead Plazas sit at z = ±15,500 m!)

    // 2. River meander along full [zb - hd .. zb + hd] span
    for (let z = zb - hd - 40; z <= zb + hd + 40; z += 90) {
        if (Math.max(0, Math.abs(riverS(z, V.rs) - sc) - hw) < rivPad) return false;
    }

    // 3. Lakes (strict OBB-vs-Circle edge distance clearing full water sheet + sandy beach + wide green meadow!)
    if (V.lakes) {
        for (let i = 0; i < V.lakes.length; i++) {
            const L = V.lakes[i];
            if (obbPointDist(L.s, L.z) < L.r * 1.55 + lakePad) return false;
        }
    }

    // 4. 32 km Greenway Trail (strict OBB-vs-segment clearance — ZERO trail through farmland!)
    if (V.greenway && V.greenway.pts && V.greenway.pts.length) {
        const pts = V.greenway.pts;
        for (let i = 0; i < pts.length; i++) {
            const p = pts[i];
            if (Math.abs(p.z - zb) > hd + trailPad + 110) continue;
            if (obbPointDist(p.s, p.z) < trailPad) return false;
            if (i + 1 < pts.length) {
                const q = pts[i + 1];
                const ms = (p.s + q.s) * 0.5;
                const mz = (p.z + q.z) * 0.5;
                if (obbPointDist(ms, mz) < trailPad) return false;
            }
        }
    }

    // 5. Cities (check full 3x3 OBB grid against signed Elongated Oval rim!)
    if (V.cs) {
        for (let ci = 0; ci < V.cs.length; ci++) {
            const c = V.cs[ci];
            if (Math.abs(zb - c.zc) > (c.rx || c.terraceR) + hd + cityPad + 120) continue;
            for (const sx of [-1, 0, 1]) {
                for (const sz of [-1, 0, 1]) {
                    if (cityWorldSignedRimDist(c, sc + sx * hw, zb + sz * hd) < cityPad) return false;
                }
            }
        }
    }

    // 6. Highways & Maglev corridors
    if (V.segs) {
        for (let si = 0; si < V.segs.length; si++) {
            const sg = V.segs[si];
            if (sg.bb && (zb + hd + hwPad < sg.bb[1] || zb - hd - hwPad > sg.bb[3])) continue;
            const list = sg.pc || sg.pts;
            if (!list) continue;
            for (let pi = 0; pi < list.length; pi++) {
                const q = list[pi];
                if (Math.abs(q[1] - zb) > hd + hwPad + 90) continue;
                if (obbPointDist(q[0], q[1]) < hwPad) return false;
            }
        }
    }

    // 7. DCs, Interactive Farms, EV Rest Stops & Hydro Pumps
    if (V.dcs && V.dcs.some(dc => obbPointDist(dc.s, dc.z) < 185)) return false;
    if (V.farms && V.farms.some(fm => obbPointDist(fm.s, fm.z) < 155)) return false;
    if (V.stops && V.stops.some(st => obbPointDist(st.s, st.z) < 140)) return false;
    if (V.hydro && V.hydro.pumps && V.hydro.pumps.some(pm => obbPointDist(pm.s, pm.z) < 115)) return false;

    return true;
}

/**
 * Plan sweeping 28% Food-Secure Balanced Agricultural Belts across the sunlit valley aprons:
 *  - Staple Grain Belts (18%, `#b49228`) on wide flat valley floors
 *  - Foothill Orchards & Pastures (5%, `#6b9436`) hugging sunny spur slopes & valley edges
 *  - City-Edge Hydroponic Greenhouses (3%, `#67e8f9`) beside each city's Utility flank
 *  - Fallow Soil-Rotation Reserve (2%, `#8c6a32`) ensuring resilient centuries-long fertility
 *
 * Strictly carves around the 32 km Greenway Trail (`>= 72 m` greenbelt buffer), EVERY Lake
 * (`>= L.r * 1.35 + 90 m` shoreline buffer), Rivers, Highways, Cities, DCs, and Farms!
 */
export function planMacroFarmZones(V) {
    const zones = [];
    const rnd = mulberry(V.rs * 419 + 19);
    const halfW = VALLEY_W * 0.5;

    // 1. Wide Valley-Floor Staple Grain, Orchard & Fallow Belts between & beyond cities
    const zBands = [-14200, -9000, -7600, -6200, -1400, 1400, 6200, 7600, 9000, 14200];
    let fallowPlaced = 0;

    for (let bi = 0; bi < zBands.length; bi++) {
        const zb = zBands[bi];
        const dZ = 980 + Math.round(rnd() * 260);
        const hd = dZ * 0.5;

        // Compute worst-case river meander across the full Z-band so river curves never clip farm corners
        let rivMinS = 1e9;
        let rivMaxS = -1e9;
        for (let z = zb - hd - 40; z <= zb + hd + 40; z += 90) {
            const rsZ = riverS(z, V.rs);
            if (rsZ < rivMinS) rivMinS = rsZ;
            if (rsZ > rivMaxS) rivMaxS = rsZ;
        }

        for (const side of [-1, 1]) {
            const rawMin = side < 0 ? -(halfW - 175) : (rivMaxS + 135);
            const rawMax = side < 0 ? (rivMinS - 135) : (halfW - 175);
            if (rawMax - rawMin < 240) continue;

            // Carve out exact exclusion strips for the 32 km Trail, Lakes, Highways, DCs, Farms & Stops
            let intervals = [[rawMin, rawMax]];

            if (V.greenway && V.greenway.pts) {
                const pts = V.greenway.pts;
                for (let i = 0; i < pts.length; i++) {
                    const p = pts[i];
                    if (Math.abs(p.z - zb) <= hd + 90) {
                        intervals = subtractInterval(intervals, p.s - 84, p.s + 84);
                    }
                    if (i + 1 < pts.length) {
                        const q = pts[i + 1];
                        const mz = (p.z + q.z) * 0.5;
                        if (Math.abs(mz - zb) <= hd + 90) {
                            const ms = (p.s + q.s) * 0.5;
                            intervals = subtractInterval(intervals, ms - 84, ms + 84);
                        }
                    }
                }
            }
            if (V.lakes) {
                for (let i = 0; i < V.lakes.length; i++) {
                    const L = V.lakes[i];
                    const rExcl = L.r * 1.55 + 195;
                    const dz = Math.max(0, Math.abs(L.z - zb) - hd);
                    if (dz < rExcl) {
                        const halfSpan = Math.sqrt(Math.max(0, rExcl * rExcl - dz * dz));
                        intervals = subtractInterval(intervals, L.s - halfSpan, L.s + halfSpan);
                    }
                }
            }
            if (V.segs) {
                for (let si = 0; si < V.segs.length; si++) {
                    const list = V.segs[si].pc || V.segs[si].pts;
                    if (!list) continue;
                    for (let pi = 0; pi < list.length; pi++) {
                        const q = list[pi];
                        if (Math.abs(q[1] - zb) <= hd + 105) {
                            intervals = subtractInterval(intervals, q[0] - 105, q[0] + 105);
                        }
                    }
                }
            }
            if (V.dcs) {
                V.dcs.forEach(dc => {
                    if (Math.abs(dc.z - zb) <= hd + 195) intervals = subtractInterval(intervals, dc.s - 195, dc.s + 195);
                });
            }
            if (V.farms) {
                V.farms.forEach(fm => {
                    if (Math.abs(fm.z - zb) <= hd + 165) intervals = subtractInterval(intervals, fm.s - 165, fm.s + 165);
                });
            }
            if (V.stops) {
                V.stops.forEach(st => {
                    if (Math.abs(st.z - zb) <= hd + 150) intervals = subtractInterval(intervals, st.s - 150, st.s + 150);
                });
            }

            // Pick the widest clean sub-interval on this valley side
            let bestIv = null;
            let bestLen = 0;
            for (let iv = 0; iv < intervals.length; iv++) {
                const len = intervals[iv][1] - intervals[iv][0];
                if (len > bestLen) { bestLen = len; bestIv = intervals[iv]; }
            }
            if (!bestIv || bestLen < 220) continue;

            const wS = Math.min(820, bestLen - 16);
            const sc = (bestIv[0] + bestIv[1]) * 0.5;

            if (!isFarmBoxClear(V, sc, zb, wS, dZ)) continue;

            const spurH = evalInterlockingSpursH(V, sc, zb);
            if (spurH > 28) continue; // Keep steep forest crowns wild; gentle slopes become orchards!

            let kind = 'grain';
            if (spurH > 6 || (bi % 3 === 1 && side > 0)) {
                kind = 'orchard';
            } else if (fallowPlaced < 2 && bi >= 3 && bi <= 6 && side < 0) {
                kind = 'fallow';
                fallowPlaced++;
            }

            zones.push({
                id: `AGRI-${V.cyl}-${V.v + 1}-${zones.length + 1}`,
                kind, // 'grain' | 'orchard' | 'fallow'
                s: sc,
                z: zb,
                wS,
                dZ,
                cropHue: rnd()
            });
        }
    }

    // 2. City-Edge Year-Round Hydroponic Greenhouse Clusters (3% food security right beside each city,
    //    preferring the OPPOSITE valley flank from the scenic 32 km trail and staying >= 260 m clear of it!)
    for (let ci = 0; ci < V.cs.length; ci++) {
        const c = V.cs[ci];
        let trailSide = c.sc >= 0 ? -1 : 1;
        if (V.greenway && V.greenway.pts && V.greenway.pts.length) {
            let sumS = 0, cnt = 0;
            for (let pi = 0; pi < V.greenway.pts.length; pi++) {
                const pt = V.greenway.pts[pi];
                if (Math.abs(pt.z - c.zc) < 600) { sumS += pt.s; cnt++; }
            }
            if (cnt > 0) trailSide = (sumS / cnt) >= c.sc ? 1 : -1;
        }
        const prefSide = -trailSide;
        const ryBase = c.ry || c.terraceR;
        let placedHydro = null;

        const zOffsets = ci % 2 === 0
            ? [180, -180, 480, -480, 780, -780, 0]
            : [-180, 180, -480, 480, -780, 780, 0];
        const lateralPads = [215, 290, 380, 480, 580, 680];

        outerHydro:
        for (const sideSign of [prefSide, -prefSide]) {
            for (const latPad of lateralPads) {
                for (const zOff of zOffsets) {
                    const gs = c.sc + sideSign * (ryBase + latPad);
                    const gz = c.zc + zOff;
                    if (isFarmBoxClear(V, gs, gz, 170, 240, {
                        cityPad: 95,
                        trailPad: 260,
                        lakePad: 185,
                        hwPad: 95,
                        rivPad: 115
                    })) {
                        placedHydro = { gs, gz };
                        break outerHydro;
                    }
                }
            }
        }
        if (placedHydro) {
            zones.push({
                id: `HYDRO-${V.cyl}-${V.v + 1}-${ci + 1}`,
                kind: 'hydroponic',
                s: placedHydro.gs,
                z: placedHydro.gz,
                wS: 170,
                dZ: 240,
                cityIdx: ci
            });
        }
    }

    return zones;
}

/**
 * Plan the Continuous 32 km End-to-End Linear Greenway Park & Trail across the entire island
 * (`z = -15,500 .. +15,500 m`), weaving smoothly on the scenic side clear of cities/highways,
 * crossing the river at 3 signature Cedar Arch Bridges, and marking Dual-Side Screening segments
 * wherever the trail passes close to cylinder glass windows OR close to a city terrace!
 */
export function planGreenwayTrail32km(V) {
    const halfW = VALLEY_W * 0.5;
    const zMin = -15500;
    const zMax = 15500;
    const stepZ = 100;
    const rawPts = [];

    // Pre-commit ONE consistent wide bypass side per city (NEVER flips sign mid-city -> zero city intrusion!)
    const sortedCities = [...V.cs].sort((a, b) => a.zc - b.zc);
    const cityWaypoints = sortedCities.map((c) => {
        const { rx, ry } = getCitySemiAxes(c);
        const spacePos = (halfW - 140) - (c.sc + ry);
        const spaceNeg = (halfW - 140) + (c.sc - ry);
        const side = spacePos >= spaceNeg ? 1 : -1;
        // Aim smoothly down the middle of the wide open valley flank (>= 295 m clear of city rim!)
        const rawBypass = c.sc + side * (ry + 315);
        const bypassS = Math.max(-(halfW - 165), Math.min(halfW - 165, rawBypass));
        return { c, rx, ry, side, bypassS, zStart: c.zc - (rx + 420), zEnd: c.zc + (rx + 420) };
    });

    // Smooth piecewise-Hermite spine connecting all city bypass corridors with natural S-curves across the river!
    const evalSpineS = (z) => {
        if (!cityWaypoints.length) return 900 * Math.sin(z / 4800 + V.rs * 0.45);
        if (z <= cityWaypoints[0].zEnd) return cityWaypoints[0].bypassS;
        const last = cityWaypoints[cityWaypoints.length - 1];
        if (z >= last.zStart) return last.bypassS;

        for (let i = 0; i < cityWaypoints.length; i++) {
            const cw = cityWaypoints[i];
            if (z >= cw.zStart && z <= cw.zEnd) return cw.bypassS;
            if (i < cityWaypoints.length - 1) {
                const nxt = cityWaypoints[i + 1];
                if (z > cw.zEnd && z < nxt.zStart) {
                    const u = sstep(cw.zEnd, nxt.zStart, z);
                    const baseS = cw.bypassS + (nxt.bypassS - cw.bypassS) * u;
                    // Gentle organic park weave strictly in the open inter-city valley
                    const env = Math.sin(Math.PI * u);
                    const weave = 165 * Math.sin(z / 1350 + V.rs * 0.7) * env;
                    return baseS + weave;
                }
            }
        }
        return last.bypassS;
    };

    // Pre-commit consistent bypass sides for Lakes, DCs, Farms, and Maglev stations so the trail
    // NEVER flips side mid-obstacle and stays silky-smooth end-to-end!
    const obstacleGuards = [];
    const addObs = (s, z, rad) => {
        const spS = evalSpineS(z);
        const side = spS >= s ? 1 : -1;
        obstacleGuards.push({ s, z, rad, side });
    };
    if (V.lakes) V.lakes.forEach(L => addObs(L.s, L.z, L.r + 80));
    if (V.dcs) V.dcs.forEach(dc => addObs(dc.s, dc.z, 225));
    if (V.farms) V.farms.forEach(fm => addObs(fm.s, fm.z, 175));
    if (V.segs) {
        for (const sg of V.segs) {
            if (!sg.st) continue;
            sg.st.forEach(st => addObs(st.p[0], st.p[1], 84));
        }
    }

    const enforceAllClearances = (sIn, z, minRim = 245) => {
        let s = sIn;
        for (let ci = 0; ci < cityWaypoints.length; ci++) {
            const cw = cityWaypoints[ci];
            const distRim = cityWorldSignedRimDist(cw.c, s, z);
            if (distRim < minRim) {
                const pushNeed = (minRim + 15) - distRim;
                s += cw.side * pushNeed;
            }
        }
        for (let oi = 0; oi < obstacleGuards.length; oi++) {
            const ob = obstacleGuards[oi];
            const dz = Math.abs(z - ob.z);
            if (dz >= ob.rad) continue;
            // Smooth circular push strictly toward the pre-committed `ob.side`!
            const halfSpanS = Math.sqrt(Math.max(0, ob.rad * ob.rad - dz * dz));
            const targetS = ob.s + ob.side * (halfSpanS + 14);
            if ((s - targetS) * ob.side < 0) {
                s = targetS;
            }
        }
        return Math.max(-(halfW - 125), Math.min(halfW - 125, s));
    };

    for (let z = zMin; z <= zMax; z += stepZ) {
        rawPts.push([enforceAllClearances(evalSpineS(z), z, 265), z]);
    }

    // 5-pass Laplacian smoothing along S so every curve around cities, DCs, lakes & farms is silky-smooth
    for (let pass = 0; pass < 5; pass++) {
        for (let i = 1; i < rawPts.length - 1; i++) {
            rawPts[i][0] = rawPts[i - 1][0] * 0.25 + rawPts[i][0] * 0.5 + rawPts[i + 1][0] * 0.25;
        }
    }

    // Final hard clearance pass + 4 gentle polish passes preserving >= 235 m city clearance!
    for (let i = 0; i < rawPts.length; i++) {
        rawPts[i][0] = enforceAllClearances(rawPts[i][0], rawPts[i][1], 245);
    }
    for (let pass = 0; pass < 4; pass++) {
        for (let i = 1; i < rawPts.length - 1; i++) {
            const sm = rawPts[i - 1][0] * 0.25 + rawPts[i][0] * 0.5 + rawPts[i + 1][0] * 0.25;
            let okCity = true;
            for (let ci = 0; ci < cityWaypoints.length; ci++) {
                if (cityWorldSignedRimDist(cityWaypoints[ci].c, sm, rawPts[i][1]) < 235) {
                    okCity = false;
                    break;
                }
            }
            if (okCity) rawPts[i][0] = sm;
        }
    }

    // Detect Dual-Side Screening metadata + curved-trail arc-length `cum`!
    const pts = [];
    let cum = 0;
    for (let i = 0; i < rawPts.length; i++) {
        const [s, z] = rawPts[i];
        if (i > 0) cum += Math.hypot(s - rawPts[i - 1][0], z - rawPts[i - 1][1]);

        // Determine if West (`-1`) or East (`+1`) side needs 3-Layer Natural Screening
        // (within 320 m of a cylinder glass window OR within 280 m of a city terrace rim!)
        let screenWest = (halfW + s) < 320;
        let screenEast = (halfW - s) < 320;
        for (let ci = 0; ci < V.cs.length; ci++) {
            const c = V.cs[ci];
            const dRim = cityWorldSignedRimDist(c, s, z);
            if (dRim < 280) {
                if (c.sc < s) screenWest = true;
                else screenEast = true;
            }
        }

        pts.push({ s, z, cum, screenWest, screenEast });
    }

    // Exact piecewise-linear sampler along `pts` by arc-length `cum`
    const samplePtsAtCum = (targetCum) => {
        if (!pts.length) return { s: 0, z: 0 };
        if (targetCum <= pts[0].cum) return { s: pts[0].s, z: pts[0].z };
        const last = pts[pts.length - 1];
        if (targetCum >= last.cum) return { s: last.s, z: last.z };
        let lo = 0, hi = pts.length - 1;
        while (lo + 1 < hi) {
            const mid = (lo + hi) >> 1;
            if (pts[mid].cum <= targetCum) lo = mid; else hi = mid;
        }
        const a = pts[lo], b = pts[hi];
        const span = Math.max(1e-5, b.cum - a.cum);
        const f = (targetCum - a.cum) / span;
        return { s: a.s + (b.s - a.s) * f, z: a.z + (b.z - a.z) * f };
    };

    // Detect exact curved-trail River-Crossing Bridges strictly along `pts` arc-length `cum`!
    const bridges = [];
    for (let i = 1; i < pts.length; i++) {
        const prev = pts[i - 1];
        const cur = pts[i];
        const d0 = prev.s - riverS(prev.z, V.rs);
        const d1 = cur.s - riverS(cur.z, V.rs);
        if ((d0 <= 0 && d1 >= 0) || (d0 >= 0 && d1 <= 0)) {
            const frac = Math.abs(d0) / (Math.abs(d0) + Math.abs(d1) || 1);
            const crossCum = prev.cum + (cur.cum - prev.cum) * frac;
            const bz = prev.z + (cur.z - prev.z) * frac;
            if (!bridges.length || Math.abs(bz - bridges[bridges.length - 1].z) > 600) {
                // Walk outward along the ACTUAL curved trail `pts` until clearing the water channel
                // & immediate shoreline (`|s - riverS| >= 30.0 m`) on both banks!
                const findBankCum = (dir) => {
                    for (let du = 16; du <= 150; du += 2) {
                        const p = samplePtsAtCum(crossCum + dir * du);
                        if (Math.abs(p.s - riverS(p.z, V.rs)) >= 30.0) return crossCum + dir * du;
                    }
                    return crossCum + dir * 75;
                };
                let cumStart = findBankCum(-1) - 4.0;
                let cumEnd = findBankCum(1) + 4.0;
                const rawSpan = cumEnd - cumStart;
                if (rawSpan < 68) {
                    const pad = (68 - rawSpan) * 0.5;
                    cumStart -= pad;
                    cumEnd += pad;
                } else if (rawSpan > 180) {
                    const midC = (cumStart + cumEnd) * 0.5;
                    cumStart = midC - 90;
                    cumEnd = midC + 90;
                }
                const cumMid = (cumStart + cumEnd) * 0.5;
                const midPt = samplePtsAtCum(cumMid);
                const pA = samplePtsAtCum(cumMid - 4);
                const pB = samplePtsAtCum(cumMid + 4);
                bridges.push({
                    id: `GWB-${V.cyl}-${V.v + 1}-${bridges.length + 1}`,
                    s: midPt.s,
                    z: midPt.z,
                    head: Math.atan2(pB.z - pA.z, pB.s - pA.s),
                    cumStart,
                    cumEnd,
                    cumMid,
                    spanLen: cumEnd - cumStart
                });
            }
        }
    }

    // Divide into 2 km streamable chunks for high-FPS 3D greenway rendering near the player
    const chunks = [];
    const CHUNK_PTS = 20; // 20 * 100 m = 2 km per chunk
    for (let i = 0; i < pts.length - 1; i += CHUNK_PTS) {
        const end = Math.min(pts.length - 1, i + CHUNK_PTS);
        const sub = pts.slice(i, end + 1);
        const mid = sub[Math.floor(sub.length * 0.5)];
        const zStart = sub[0].z;
        const zEnd = sub[sub.length - 1].z;
        const cumStartCh = sub[0].cum;
        const cumEndCh = sub[sub.length - 1].cum;
        const isStartChunk = i === 0;
        const isLastChunk = end >= pts.length - 1;
        // Half-open ownership by `cumMid` guarantees ZERO duplicate bridges at chunk seams!
        const chunkBridges = bridges.filter(b => b.cumMid >= cumStartCh && (isLastChunk ? b.cumMid <= cumEndCh : b.cumMid < cumEndCh));
        // Wider proximity list so adjacent chunks smoothly lift their path ribbons onto seam-border bridges
        const approachBridges = bridges.filter(b => b.cumEnd + 45 >= cumStartCh && b.cumStart - 45 <= cumEndCh);
        chunks.push({
            id: `GW-${V.cyl}-${V.v + 1}-${chunks.length}`,
            cyl: V.cyl,
            v: V.v,
            thv: V.thv,
            V,
            pts: sub,
            isStartChunk,
            isEndChunk: isLastChunk,
            bridges: chunkBridges,
            approachBridges,
            midS: mid.s,
            midZ: mid.z,
            bb: [
                Math.min(...sub.map(p => p.s)) - (isStartChunk || isLastChunk ? 140 : 120),
                sub[0].z - (isStartChunk ? 140 : 120),
                Math.max(...sub.map(p => p.s)) + (isStartChunk || isLastChunk ? 140 : 120),
                sub[sub.length - 1].z + (isLastChunk ? 140 : 120)
            ],
            built: null,
            boxCols: null,
            cylCols: null
        });
    }

    return {
        pts,
        coarse: rawPts.filter((_, idx) => idx % 2 === 0 || idx === rawPts.length - 1),
        bridges,
        chunks,
        totalLen: cum
    };
}
