/**
 * Vertical Datum Stack, Approach B Terraced River Carving, Road-Driven Terrain Grading
 * & Exact Triangle-Matched Terrain Heightmap Lookup (`renderedTerrainH`)
 *
 * Single source of truth for elevation across the O'Neill Cylinder:
 *   - Riverbed (6 terraced reaches):  -3.5 m -> -5.5 m
 *   - Normal River Surface:           -1.0 m -> -3.0 m (swells +0.4 m during storms)
 *   - Valley Floor / Highways / DCs:  +0.0 m (Drop 2B) -> +3.0 m (Drop 3)
 *   - Sub-City Utility / Basements:   +3.4 m -> +7.5 m (storm tunnels at +3.6 m, basements at +4.8 m)
 *   - Elevated City Terrace Grade:    +8.0 m (flat out to terraceR + 28 m so terrace edges never sag!)
 */

import { CONFIG, VALLEY_W } from '../config.js';
import { activeCylGroup } from '../state.js';
import { wrapAngle, riverS, sstep, segDist, vnoise, corridorDist } from '../math.js';
import { getCityElevationAt } from './cityStyles/registry.js';

export const DATUM = {
    // Locked-in vertical datum stack (+12.0 m elevated city terrace -> spacious basement + storm-tunnel stack!)
    TARGET_VALLEY_H: 3.0,
    TARGET_CITY_H: 12.0,
    BASEMENT_FLOOR_H: 9.0,
    STORM_TUNNEL_FLOOR_H: 4.2,
    STORM_TUNNEL_ROOF_H: 7.4,

    // Approach B 6-reach terraced river parameters
    RIVER_UPPER_SURFACE_H: -1.0,
    RIVER_LOWER_SURFACE_H: -3.0,
    RIVER_BED_DEPTH: 2.5,
    RIVER_CHANNEL_HW: 52.0,
    RIVER_BANK_HW: 74.0,

    // City embankment & smooth road ramp geometry (scaled cleanly for +9.0 m valley-to-city climb)
    CITY_SHELF_PAD: 28.0,   // Keeps outer terrace vertices dead-flat at +12.0 m around terraceR
    CITY_SLOPE_LEN: 120.0,  // Smooth S-curve embankment descending from +12.0 m to valley floor
    BRIDGE_DECK_H: 5.5,     // Arched 3D highway river bridge deck (+6.5..8.5 m clearance above river)
    RAMP_LENGTH: 185.0,     // 9.0 m climb over 185 m = 4.86% smooth semi-truck grade

    // Active surface elevations
    VALLEY_H: 3.0,
    CITY_H: 12.0,
    CARVE_RIVER_UNDER_BRIDGES: true
};

let basementGroundHook = null;
/**
 * Register a runtime subterranean-floor hook `(theta, z) -> absElev | null` (set by `interiors.js`)
 * so players walking inside a loaded house basement can descend cleanly below city surface grade.
 */
export function setBasementGroundHook(fn) {
    basementGroundHook = typeof fn === 'function' ? fn : null;
}

/**
 * Find the active terraced river reach at axial coordinate `z` (zero allocations).
 */
export function getReachAtZ(hydro, z) {
    if (!hydro || !hydro.reaches || hydro.reaches.length === 0) return null;
    const reaches = hydro.reaches;
    for (let i = 0; i < reaches.length; i++) {
        const r = reaches[i];
        if (z <= r.zEnd || i === reaches.length - 1) return r;
    }
    return reaches[reaches.length - 1];
}

/**
 * Live river water surface elevation at axial coordinate `z`.
 */
export function getRiverSurfaceAt(V, z) {
    const reach = V && V.hydro ? getReachAtZ(V.hydro, z) : null;
    if (!reach) return DATUM.RIVER_UPPER_SURFACE_H;
    const span = Math.max(1, reach.zEnd - reach.zStart);
    const frac = Math.min(1, Math.max(0, (z - reach.zStart) / span));
    const baseSurf = reach.surfaceTopH + (reach.surfaceBotH - reach.surfaceTopH) * frac;
    return baseSurf + (reach.waterOffset || 0);
}

/**
 * Carved riverbed floor elevation at axial coordinate `z` (6 terraced reaches).
 */
export function getRiverBedAt(V, z) {
    const reach = V && V.hydro ? getReachAtZ(V.hydro, z) : null;
    if (!reach) return DATUM.RIVER_UPPER_SURFACE_H - DATUM.RIVER_BED_DEPTH;
    const span = Math.max(1, reach.zEnd - reach.zStart);
    const frac = Math.min(1, Math.max(0, (z - reach.zStart) / span));
    const baseSurf = reach.surfaceTopH + (reach.surfaceBotH - reach.surfaceTopH) * frac;
    return baseSurf - reach.bedDepth;
}

/**
 * Exact highway deck elevation along highway segment `sg` at arclength `t`.
 * Dynamically tracks `sg.tStart` / `sg.tEnd` so 4% city approach ramps shift cleanly
 * outward whenever either endpoint city expands from Tier 1 -> Tier 2 -> Tier 3!
 */
export function getHighwayElevation(sg, t) {
    const valleyH = DATUM.VALLEY_H;
    const cityH = DATUM.CITY_H;
    const shelf = DATUM.CITY_SHELF_PAD;
    const tStart = sg.tStart || 0;
    const tEnd = sg.tEnd != null ? sg.tEnd : sg.L;
    const activeL = Math.max(10, tEnd - tStart);
    const rampL = Math.min(DATUM.RAMP_LENGTH, activeL * 0.35);

    if (t <= tStart || t >= tEnd) return cityH;

    const tRelA = t - tStart;
    const tRelB = tEnd - t;

    let h = valleyH;
    if (cityH > valleyH) {
        if (tRelA < shelf + rampL) {
            const u = sstep(shelf, shelf + rampL, tRelA);
            h = cityH + (valleyH - cityH) * u;
        } else if (tRelB < shelf + rampL) {
            const u = sstep(shelf, shelf + rampL, tRelB);
            h = cityH + (valleyH - cityH) * u;
        }
    }

    if (DATUM.CARVE_RIVER_UNDER_BRIDGES && sg.bridges && sg.bridges.length) {
        for (let i = 0; i < sg.bridges.length; i++) {
            const br = sg.bridges[i];
            const halfClear = br.spanLen * 0.5 + 58;
            const dt = Math.abs(t - br.t);
            if (dt < halfClear) {
                const arch = 1 - sstep(br.spanLen * 0.5, halfClear, dt);
                const brH = Math.max(h, valleyH + (DATUM.BRIDGE_DECK_H - valleyH) * arch);
                if (brH > h) h = brH;
            }
        }
    }

    return h;
}

/**
 * Continuous analytic terrain height (meters radially inward toward the cylinder axis).
 * Used to displace the 128x512 cylinder land mesh vertices in `cylinder.js`.
 */
export function terrainH(V, s, z) {
    const as = Math.abs(s);
    if (as >= VALLEY_W / 2) return 0;

    const valleyH = DATUM.VALLEY_H;
    const cityH = DATUM.CITY_H;

    // 1. Base rolling wilderness hills (0 -> +60 m above valley floor)
    const n = vnoise(s / 450, z / 600, V.rs) * 0.7 + vnoise(s / 160, z / 210, V.rs + 5) * 0.3;
    let hillH = Math.max(0, n - 0.45) * 60;
    let hillMask = 1 - sstep(1800, 2094, as);

    // Track proximity to cities for hill flattening & +8.0 m flat engineered city terrace plateaus
    // Flat shelf extends +28 m past terraceR so every terrain triangle touching the city rim is 100% level!
    let cityPlateau = 0;
    let urbanCanalBlend = 0;
    for (let i = 0; i < V.cs.length; i++) {
        const c = V.cs[i];
        const dc = Math.hypot(s - c.sc, z - c.zc);
        const terraceR = c.terraceR || c.r * 1.20;
        const slopeStartR = terraceR + DATUM.CITY_SHELF_PAD;
        const slopeOutR = slopeStartR + DATUM.CITY_SLOPE_LEN;
        hillMask = Math.min(hillMask, sstep(slopeOutR + 40, c.r * 2.9 + 110, dc));
        if (dc < terraceR + 30) {
            const ucb = 1 - sstep(terraceR - 10, terraceR + 30, dc);
            if (ucb > urbanCanalBlend) urbanCanalBlend = ucb;
        }
        if (cityH > valleyH && dc < slopeOutR) {
            const p = 1 - sstep(slopeStartR, slopeOutR, dc);
            if (p > cityPlateau) cityPlateau = p;
        }
    }

    // Flatten hills around Distribution Centers (expanded 240 m x 192 m regional yard), Farms, EV Stops & Pumps
    if (V.dcs) {
        for (let i = 0; i < V.dcs.length; i++) {
            const dc = V.dcs[i];
            hillMask = Math.min(hillMask, sstep(255, 385, Math.hypot(s - dc.s, z - dc.z)));
        }
    }
    if (V.farms) {
        for (let i = 0; i < V.farms.length; i++) {
            const fm = V.farms[i];
            hillMask = Math.min(hillMask, sstep(195, 315, Math.hypot(s - fm.s, z - fm.z)));
        }
    }
    if (V.stops) {
        for (let i = 0; i < V.stops.length; i++) {
            const st = V.stops[i];
            const dStop = st.rampA && st.rampB
                ? segDist(s, z, st.rampA[0], st.rampA[1], st.rampB[0], st.rampB[1])
                : Math.hypot(s - st.s, z - st.z);
            hillMask = Math.min(hillMask, sstep(115, 230, dStop));
        }
    }
    if (V.hydro && V.hydro.pumps) {
        for (let i = 0; i < V.hydro.pumps.length; i++) {
            const pm = V.hydro.pumps[i];
            hillMask = Math.min(hillMask, sstep(85, 175, Math.hypot(s - pm.s, z - pm.z)));
        }
    }

    // Flatten hills along highways & maglev corridors
    const hwDist = corridorDist(V, s, z);
    hillMask = Math.min(hillMask, sstep(115, 240, hwDist));

    // Flatten hills around Spawn Plaza & meandering trail
    if (V.v === 0) hillMask = Math.min(hillMask, sstep(250, 500, Math.hypot(s, z)));
    let trailDist = 1e9;
    if (V.pathC) {
        for (let i = 0; i < V.pathC.length - 1; i++) {
            const dTr = segDist(s, z, V.pathC[i][0], V.pathC[i][1], V.pathC[i + 1][0], V.pathC[i + 1][1]);
            if (dTr < trailDist) trailDist = dTr;
        }
        hillMask = Math.min(hillMask, sstep(55, 140, trailDist));
    }

    // Flatten hills along the river valley floodplain
    const rvDist = Math.abs(s - riverS(z, V.rs));
    hillMask = Math.min(hillMask, sstep(78, 210, rvDist));

    // Smoothly level hills into the +3.0 m valley datum approaching both cylinder end-cap bulkheads
    const absZ = Math.abs(z);
    if (absZ > 15350) {
        hillMask = Math.min(hillMask, 1 - sstep(15350, 15880, absZ));
    }

    // Combine base valley floor, hills, and elevated +8.0 m city terrace plateau
    let h = valleyH + hillH * hillMask;
    if (cityPlateau > 0) {
        h = h * (1 - cityPlateau) + cityH * cityPlateau;
    }

    // 2. Carve Natural Lakes below valley datum
    for (let i = 0; i < V.lakes.length; i++) {
        const L = V.lakes[i];
        const lk = 1 - sstep(0.75, 1.25, Math.hypot(s - L.s, z - L.z) / L.r);
        if (lk > 0) {
            const lakeBed = valleyH - 4.2;
            h = h * (1 - lk) + lakeBed * lk;
        }
    }

    // 3. Approach B — Carve the 6-Reach Sloped River Canyon
    // Keep the coarse 128x512 macro terrain submerged well beneath the +-80 m high-res
    // wilderness riverbank mesh (52 m channel / 74 m bank) so coarse diagonal triangles
    // can NEVER protrude through the water or smooth sandy shoreline!
    const channelHW = DATUM.RIVER_CHANNEL_HW * (1 - urbanCanalBlend) + 38.0 * urbanCanalBlend;
    const bankHW = DATUM.RIVER_BANK_HW * (1 - urbanCanalBlend) + 58.0 * urbanCanalBlend;
    if (rvDist < bankHW) {
        const carveBlend = 1 - sstep(channelHW, bankHW, rvDist);

        if (carveBlend > 0) {
            let bedH = getRiverBedAt(V, z) - (1 - urbanCanalBlend) * 0.85;

            if (!DATUM.CARVE_RIVER_UNDER_BRIDGES && urbanCanalBlend < 0.05) {
                const nearRoad = 1 - sstep(32, 66, hwDist);
                const nearTrail = 1 - sstep(14, 34, trailDist);
                const keepMask = Math.max(nearRoad, nearTrail);
                if (keepMask > 0) {
                    bedH = bedH * (1 - keepMask) + Math.max(bedH, valleyH - 0.55) * keepMask;
                }
            }

            h = h * (1 - carveBlend) + bedH * carveBlend;
        }
    }

    // Smoothly taper valley edges back toward hull seam
    if (as > 2020) {
        const edgeT = sstep(2020, VALLEY_W / 2, as);
        h *= (1 - edgeT);
    }

    return h;
}

/**
 * Exact triangle-interpolated height of the rendered 128x512 cylinder terrain mesh at (s, z).
 * Matches the actual GPU triangles of Three.js CylinderGeometry to the millimeter so walkways,
 * highways, benches, lamps, trees, and player feet NEVER sink below coarse terrain triangles!
 * Runs in O(1) (4 array reads) once `shapeTerrain()` caches `V.hGrid`.
 */
export function renderedTerrainH(V, s, z) {
    if (!V || !V.hGrid) return V ? terrainH(V, s, z) : 0;
    const cols = V.hCols;
    const rows = V.hRows;
    const halfW = VALLEY_W * 0.5;
    if (s <= -halfW || s >= halfW) return 0;

    const uRaw = ((s + halfW) / VALLEY_W) * (cols - 1);
    const vRaw = ((CONFIG.LENGTH * 0.5 - z) / CONFIG.LENGTH) * (rows - 1);
    const u = Math.max(0, Math.min(cols - 1.00001, uRaw));
    const v = Math.max(0, Math.min(rows - 1.00001, vRaw));

    const ix = Math.floor(u);
    const iy = Math.floor(v);
    const fx = u - ix;
    const fy = v - iy;

    const g = V.hGrid;
    const r0 = iy * cols + ix;
    const r1 = r0 + cols;
    const ha = g[r0];       // (0, 0)
    const hd = g[r0 + 1];   // (1, 0)
    const hb = g[r1];       // (0, 1)
    const hc = g[r1 + 1];   // (1, 1)

    // Matches Three.js CylinderGeometry quad diagonal (b=(0,1) <-> d=(1,0))
    if (fx + fy <= 1) {
        return ha + fx * (hd - ha) + fy * (hb - ha);
    }
    return hc + (1 - fx) * (hb - hc) + (1 - fy) * (hd - hc);
}

/**
 * Single-source-of-truth smooth riverbank cross-section profile shared between the high-resolution
 * visual riverbank mesh (`hydrology.js`) and physics (`groundAt`).
 * Guarantees smooth curved shorelines with zero coarse-grid zig-zags and exact water-edge tuck.
 */
export function computeRiverBankProfile(absLat, bedH, surfH, bankTopH, pumpT = 0) {
    const innerW = 16.5;
    const shoreW = 24.5 - pumpT * 2.9;  // 24.5 m wild waterline -> 21.6 m at pump wing walls
    const crestW = 33.5 - pumpT * 9.8;  // 33.5 m wild bank shoulder -> 23.7 m behind pump wing walls
    const outerW = 54.0 - pumpT * 18.0; // blends smoothly to full valley datum

    if (absLat <= innerW) return bedH;
    if (absLat <= shoreW) {
        return bedH + (surfH - bedH) * sstep(innerW, shoreW, absLat);
    }
    const midH = Math.min(bankTopH, Math.max(surfH + 1.45, DATUM.VALLEY_H - 0.8));
    if (absLat <= crestW) {
        return surfH + (midH - surfH) * sstep(shoreW, crestW, absLat);
    }
    if (absLat <= outerW) {
        return midH + (bankTopH - midH) * sstep(crestW, outerW, absLat);
    }
    return bankTopH;
}

/**
 * Evaluate exact rendered ground elevation at cylinder coordinates (theta, z) inside active cylinder.
 */
export function groundAt(theta, z) {
    const g = activeCylGroup();
    if (!g || !g.userData || !g.userData.valleys) return 0;
    const V = g.userData.valleys[((Math.round(theta / (2 * Math.PI / 3)) % 3) + 3) % 3];
    const d = wrapAngle(theta - V.thv);
    const s = d * CONFIG.RADIUS;
    let h = renderedTerrainH(V, s, z);

    // Inside an elevated city terrace (outside the open +-21.2 m river canal),
    // the engineered terrace slab & decal provide a flat +8.0 m surface right up to the quay walls.
    let insideCity = false;
    if (DATUM.CITY_H > DATUM.VALLEY_H && V.cs) {
        for (let i = 0; i < V.cs.length; i++) {
            const c = V.cs[i];
            const terraceR = c.terraceR || c.r * 1.20;
            if (Math.hypot(s - c.sc, z - c.zc) <= terraceR) {
                insideCity = true;
                if (Math.abs(s - riverS(z, c.rs)) > 21.1) {
                    const cb = getCityElevationAt(c, s, z);
                    if (cb > h) h = cb;
                }
                if (basementGroundHook) {
                    const bFloor = basementGroundHook(theta, z);
                    if (bFloor != null && bFloor < h) h = bFloor;
                }
                break;
            }
        }
    }

    // Outside cities, match the smooth high-resolution visual riverbank so players walking
    // down to the river's edge stay planted cleanly on the smooth shoreline
    if (!insideCity && V.hydro) {
        const rvApprox = Math.abs(s - riverS(z, V.rs));
        if (rvApprox < 88) {
            // Exact perpendicular distance to meandering river centerline
            let zr = z;
            for (let it = 0; it < 2; it++) {
                const ds = s - riverS(zr, V.rs);
                const slope = (riverS(zr + 4, V.rs) - riverS(zr - 4, V.rs)) * 0.125;
                zr += (ds * slope + (z - zr)) / (slope * slope + 1);
            }
            const perpD = Math.hypot(s - riverS(zr, V.rs), z - zr);
            if (perpD < 80) {
                let pumpT = 0;
                if (V.hydro.pumps) {
                    for (let pi = 0; pi < V.hydro.pumps.length; pi++) {
                        const dzP = Math.abs(z - V.hydro.pumps[pi].z);
                        if (dzP < 78) {
                            const pt = 1 - sstep(28, 78, dzP);
                            if (pt > pumpT) pumpT = pt;
                        }
                    }
                }
                const bedH = getRiverBedAt(V, z);
                const surfH = getRiverSurfaceAt(V, z);
                const bankTopH = Math.max(DATUM.VALLEY_H, h);
                const smoothH = computeRiverBankProfile(perpD, bedH, surfH, bankTopH, pumpT);
                if (smoothH > h) h = smoothH;
            }
        }
    }

    return h;
}