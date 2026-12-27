/**
 * File: src/world/cityTerrace/quays.js
 * Urban River Canal Quay Seawalls, Recessed Quay Storm Outfalls & Circular City Retaining Wall
 *
 * Extracted from `src/world/cityTerrace.js` so waterfront quay engineering and perimeter
 * retaining wall / trail-gateway clipping stay cleanly separated from bridges and flumes.
 */

import { riverS } from '../../math.js';
import { DATUM, renderedTerrainH } from '../terrain.js';
import { riverHeadingAt } from '../hydrologyPlan.js';
import {
    QUAY_WALL_DIST,
    QUAY_RAIL_DIST,
    perpRiverDist,
    pointInAnyBridge
} from './bridges.js';

/**
 * Build full-height concrete canal quay seawalls, flush backing slabs, recessed +3.6 m
 * quay stormwater outfall portals, quay lamps, and exact bridge-trimmed waterfront railings.
 */
export function buildCityCanalQuays(c, terraceR, baseH, canalBridges, pushBox, boxCols, lamps) {
    c.canalOutfalls = [];
    const rivMidDist = Math.abs(c.sc - riverS(c.zc, c.rs));
    if (rivMidDist >= terraceR + 240) return;

    const zMin = c.zc - terraceR - 42;
    const zMax = c.zc + terraceR + 42;
    let outfallDistAccum = 60;
    let lampDistAccum = 18;

    const canalStyle = c.canalStyle || 'concrete';
    const wallUpperCol = canalStyle === 'esplanade' ? '#cfc7b8' : canalStyle === 'greenway' ? '#a6a095' : '#94a3b8';
    const railBodyCol  = canalStyle === 'esplanade' ? '#e5decf' : canalStyle === 'greenway' ? '#d4cbbd' : '#cbd5e1';
    const railCapCol   = canalStyle === 'esplanade' ? '#78716c' : canalStyle === 'greenway' ? '#5c4028' : '#475569';

    const inBridgeOpening = (ws, wz) => pointInAnyBridge(ws, wz, canalBridges, 2.0, 1.98);

    for (let z = zMin; z <= zMax; z += 6) {
        const rs0 = riverS(z, c.rs);
        if (Math.hypot(rs0 - c.sc, z - c.zc) > terraceR + 36) continue;

        const rHead = riverHeadingAt(z, c.rs);
        const cs = Math.cos(rHead);
        const sn = Math.sin(rHead);
        const nx = -sn;
        const nz = cs;
        const stepLen = 6.0 / Math.max(0.55, Math.abs(sn));

        outfallDistAccum += 6;
        lampDistAccum += 6;
        const doOutfall = outfallDistAccum >= 132;
        const doLamp = lampDistAccum >= 42;
        if (doOutfall) outfallDistAccum = 0;
        if (doLamp) lampDistAccum = 0;

        for (const side of [-1, 1]) {
            const wallS = rs0 + nx * (side * QUAY_WALL_DIST);
            const wallZ = z + nz * (side * QUAY_WALL_DIST);
            const wallDistC = Math.hypot(wallS - c.sc, wallZ - c.zc);
            if (wallDistC > terraceR + 1.2) continue;

            // Trim boundary quay wall boxes cleanly so they reach EXACTLY to terraceR
            let wS = wallS;
            let wZ = wallZ;
            let wLen = stepLen + 1.0;
            const dA = Math.hypot((wallS - cs * stepLen * 0.5) - c.sc, (wallZ - sn * stepLen * 0.5) - c.zc);
            const dB = Math.hypot((wallS + cs * stepLen * 0.5) - c.sc, (wallZ + sn * stepLen * 0.5) - c.zc);
            if (dA > terraceR + 0.4 || dB > terraceR + 0.4) {
                let t0 = -stepLen * 0.5;
                let t1 = stepLen * 0.5;
                const inRim = (t) => Math.hypot((wallS + cs * t) - c.sc, (wallZ + sn * t) - c.zc) <= terraceR + 0.35;
                if (!inRim(t0) && inRim(t1)) {
                    let lo = t0, hi = t1;
                    for (let it = 0; it < 6; it++) {
                        const m = (lo + hi) * 0.5;
                        if (inRim(m)) hi = m; else lo = m;
                    }
                    t0 = hi;
                } else if (inRim(t0) && !inRim(t1)) {
                    let lo = t0, hi = t1;
                    for (let it = 0; it < 6; it++) {
                        const m = (lo + hi) * 0.5;
                        if (inRim(m)) lo = m; else hi = m;
                    }
                    t1 = lo;
                } else if (!inRim(t0) && !inRim(t1)) {
                    continue;
                }
                const tm = (t0 + t1) * 0.5;
                wS = wallS + cs * tm;
                wZ = wallZ + sn * tm;
                wLen = Math.max(1.2, (t1 - t0) + 0.6);
            }

            const railS = rs0 + nx * (side * QUAY_RAIL_DIST);
            const railZ = z + nz * (side * QUAY_RAIL_DIST);
            const atBridge =
                pointInAnyBridge(wS, wZ, canalBridges, 2.2, 2.2) ||
                pointInAnyBridge(railS, railZ, canalBridges, 2.2, 2.2);

            // Dark submerged lower quay wall (-7.5 m -> -0.4 m) & upper concrete/sandstone seawall
            pushBox(wS, wZ, wLen, 7.1, 2.4, -7.5, rHead, '#475569', true);
            const upperTop = atBridge ? (baseH - 0.80) : (baseH + 0.04);
            const upperH = Math.max(0.25, upperTop - (-0.4));
            pushBox(wS, wZ, wLen, upperH, 2.2, -0.4, rHead, wallUpperCol, true);

            // Flush backing slab bridging hidden bank slope strictly INSIDE terraceR - 1.5
            const roomOut = (terraceR - 1.5) - wallDistC;
            if (roomOut > 1.8) {
                const slabW = Math.min(40.0, roomOut);
                const deckOff = 21.8 + slabW * 0.5;
                const deckS = rs0 + nx * (side * deckOff);
                const deckZ = z + nz * (side * deckOff);
                pushBox(deckS, deckZ, wLen + 0.4, 0.88, slabW, baseH - 0.92, rHead, '#7c8591', false);
                boxCols.push(deckS, deckZ, (wLen + 0.4) * 0.5, slabW * 0.5, baseH - 0.92, baseH, cs, sn);
            }

            if (!atBridge) {
                if (doLamp) {
                    const lpS = rs0 + nx * (side * 22.8);
                    const lpZ = z + nz * (side * 22.8);
                    if (Math.hypot(lpS - c.sc, lpZ - c.zc) < terraceR - 4.0) {
                        lamps.push([lpS, lpZ, baseH + 0.08]);
                    }
                }

                // Recessed +3.6 m Stormwater Outfall Portal built directly into the quay seawall
                if (doOutfall && wallDistC < terraceR - 14.0) {
                    const fH = DATUM.STORM_TUNNEL_FLOOR_H; // +3.6 m
                    const rH = DATUM.STORM_TUNNEL_ROOF_H;  // +6.8 m
                    const tH = rH - fH;
                    const faceS = rs0 + nx * (side * 19.95);
                    const faceZ = z + nz * (side * 19.95);
                    pushBox(faceS, faceZ, 4.4, tH, 0.45, fH, rHead, '#0f172a', false);
                    pushBox(faceS, faceZ, 5.2, 0.42, 0.72, rH, rHead, '#cbd5e1', false);
                    pushBox(faceS, faceZ, 5.2, 0.36, 0.72, fH - 0.36, rHead, '#cbd5e1', false);
                    for (let gx = -1.5; gx <= 1.51; gx += 0.75) {
                        const gs = faceS + cs * gx - nx * (side * 0.18);
                        const gz = faceZ + sn * gx - nz * (side * 0.18);
                        pushBox(gs, gz, 0.10, tH, 0.12, fH, rHead, '#64748b', false);
                    }
                    c.canalOutfalls.push({
                        s: faceS,
                        z: faceZ,
                        head: rHead,
                        side,
                        outDx: -side * nx,
                        outDz: -side * nz,
                        floorH: fH
                    });
                }
            }

            // Exact-trimmed waterfront safety railings binary-clipped right into every bridge's Corner Newel Post
            const nSub = 3;
            const subL = stepLen / nSub;
            for (let sIdx = 0; sIdx < nSub; sIdx++) {
                let t0 = -stepLen * 0.5 + sIdx * subL;
                let t1 = t0 + subL;

                const isBlocked = (t) => {
                    const ps = railS + cs * t;
                    const pz = railZ + sn * t;
                    if (Math.hypot(ps - c.sc, pz - c.zc) > terraceR - 0.2) return true;
                    return inBridgeOpening(ps, pz);
                };

                const b0 = isBlocked(t0);
                const b1 = isBlocked(t1);
                if (b0 && b1) continue;

                if (b0 && !b1) {
                    let lo = t0, hi = t1;
                    for (let it = 0; it < 7; it++) {
                        const m = (lo + hi) * 0.5;
                        if (isBlocked(m)) lo = m; else hi = m;
                    }
                    t0 = hi;
                } else if (!b0 && b1) {
                    let lo = t0, hi = t1;
                    for (let it = 0; it < 7; it++) {
                        const m = (lo + hi) * 0.5;
                        if (isBlocked(m)) hi = m; else lo = m;
                    }
                    t1 = lo;
                }

                const segLen = t1 - t0;
                if (segLen < 0.12) continue;
                const tm = (t0 + t1) * 0.5;
                const rrS = railS + cs * tm;
                const rrZ = railZ + sn * tm;
                pushBox(rrS, rrZ, segLen + 0.10, 0.92, 0.36, baseH + 0.08, rHead, railBodyCol, true);
                pushBox(rrS, rrZ, segLen + 0.10, 0.14, 0.44, baseH + 1.00, rHead, railCapCol, false);
            }
        }
    }
}

/**
 * Build the circular full-height perimeter retaining wall & overlook parapet around `terraceR`,
 * opening cleanly for the Main Highway Avenue, Spawn Trail pedestrian promenade, and River Canal.
 */
export function buildCityPerimeterWall(c, terraceR, baseH, pushBox) {
    if (baseH <= DATUM.VALLEY_H + 0.5) return;

    const trailEnd = c.V && c.V.path ? c.V.path[c.V.path.length - 1] : null;
    const nSegs = Math.max(140, Math.round((2 * Math.PI * terraceR) / 9));
    const dAng = (2 * Math.PI) / nSegs;
    const hwGateAng = 16.0 / terraceR;
    const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

    let trailGateAng = null;
    const trailGateHalfAng = 6.2 / terraceR;
    if (c.V && c.V.path && c.V.path.length >= 2 && trailEnd) {
        if (Math.hypot(trailEnd[0] - c.sc, trailEnd[1] - c.zc) < terraceR + 24) {
            const P = c.V.path;
            for (let pi = P.length - 1; pi > 0; pi--) {
                const a = P[pi];
                const b = P[pi - 1];
                const da = Math.hypot(a[0] - c.sc, a[1] - c.zc);
                const db = Math.hypot(b[0] - c.sc, b[1] - c.zc);
                if (da <= terraceR && db >= terraceR) {
                    const frac = (terraceR - da) / Math.max(0.001, db - da);
                    const csP = a[0] + (b[0] - a[0]) * frac;
                    const czP = a[1] + (b[1] - a[1]) * frac;
                    trailGateAng = Math.atan2(czP - c.zc, csP - c.sc);
                    break;
                }
            }
            if (trailGateAng === null) {
                trailGateAng = Math.atan2(trailEnd[1] - c.zc, trailEnd[0] - c.sc);
            }
        }
    }

    const rvAtAng = (ang) => {
        const ps = c.sc + Math.cos(ang) * terraceR;
        const pz = c.zc + Math.sin(ang) * terraceR;
        return perpRiverDist(ps, pz, c.rs);
    };

    // Frame the Spawn Trail terrace entrance with twin architectural Gateway Pillars & cyan lantern caps
    if (trailGateAng !== null) {
        for (const gSide of [-1, 1]) {
            const pAng = trailGateAng + gSide * (trailGateHalfAng + 0.45 / terraceR);
            const dH1 = Math.abs(angDiff(pAng, c.a));
            const dH2 = Math.abs(angDiff(pAng, c.a + Math.PI));
            if (dH1 < hwGateAng || dH2 < hwGateAng || rvAtAng(pAng) < QUAY_WALL_DIST + 2.0) continue;
            const gpS = c.sc + Math.cos(pAng) * terraceR;
            const gpZ = c.zc + Math.sin(pAng) * terraceR;
            const gpHead = pAng + Math.PI * 0.5;
            pushBox(gpS, gpZ, 1.55, 2.75, 1.55, baseH - 0.30, gpHead, '#cbd5e1', true);
            pushBox(gpS, gpZ, 1.80, 0.22, 1.80, baseH + 2.45, gpHead, '#475569', false);
            pushBox(gpS, gpZ, 0.92, 0.44, 0.92, baseH + 2.67, gpHead, '#38bdf8', false);
            pushBox(gpS, gpZ, 1.18, 0.16, 1.18, baseH + 3.11, gpHead, '#334155', false);
        }
    }

    if (!c.canalOutfalls) c.canalOutfalls = [];
    let perimOutfallAccum = 64; // Prime accumulator so even a shorter grazing riverfront gets >= 1 storm drain

    for (let k = 0; k < nSegs; k++) {
        const ang0 = k * dAng;
        const ang1 = (k + 1) * dAng;
        const midAng = (ang0 + ang1) * 0.5;

        const dA1 = Math.abs(angDiff(midAng, c.a));
        const dA2 = Math.abs(angDiff(midAng, c.a + Math.PI));
        if (dA1 < hwGateAng || dA2 < hwGateAng) continue;

        const d0 = rvAtAng(ang0);
        const dm = rvAtAng(midAng);
        const d1 = rvAtAng(ang1);
        if (d0 < QUAY_WALL_DIST && dm < QUAY_WALL_DIST && d1 < QUAY_WALL_DIST) continue;

        let aStart = ang0;
        let aEnd = ang1;
        let portalCornerAng = null;

        if (trailGateAng !== null) {
            const td0 = angDiff(aStart, trailGateAng);
            const td1 = angDiff(aEnd, trailGateAng);
            if (Math.abs(td0) < 0.25 && Math.abs(td1) < 0.25) {
                if (td0 >= -trailGateHalfAng && td1 <= trailGateHalfAng) continue;
                if (td0 < -trailGateHalfAng && td1 > -trailGateHalfAng) {
                    aEnd = aStart + (-trailGateHalfAng - td0);
                } else if (td0 < trailGateHalfAng && td1 > trailGateHalfAng) {
                    aStart = aEnd - (td1 - trailGateHalfAng);
                }
            }
        }

        if (d0 < QUAY_WALL_DIST && d1 >= QUAY_WALL_DIST) {
            let lo = ang0, hi = ang1;
            for (let it = 0; it < 7; it++) {
                const m = (lo + hi) * 0.5;
                if (rvAtAng(m) < QUAY_WALL_DIST) lo = m; else hi = m;
            }
            aStart = Math.max(aStart, hi);
            portalCornerAng = hi;
        } else if (d0 >= QUAY_WALL_DIST && d1 < QUAY_WALL_DIST) {
            let lo = ang0, hi = ang1;
            for (let it = 0; it < 7; it++) {
                const m = (lo + hi) * 0.5;
                if (rvAtAng(m) >= QUAY_WALL_DIST) lo = m; else hi = m;
            }
            aEnd = Math.min(aEnd, lo);
            portalCornerAng = lo;
        }

        if (portalCornerAng !== null) {
            const cpS = c.sc + Math.cos(portalCornerAng) * terraceR;
            const cpZ = c.zc + Math.sin(portalCornerAng) * terraceR;
            const cpHead = portalCornerAng + Math.PI * 0.5;
            pushBox(cpS, cpZ, 2.8, 7.1, 2.8, -7.5, cpHead, '#475569', true);
            pushBox(cpS, cpZ, 2.6, (baseH + 1.12) - (-0.4), 2.6, -0.4, cpHead, '#94a3b8', true);
            pushBox(cpS, cpZ, 2.8, 0.18, 2.8, baseH + 1.12, cpHead, '#475569', false);
        }

        const segAng = aEnd - aStart;
        if (segAng * terraceR < 0.6) continue;

        const cAng = (aStart + aEnd) * 0.5;
        const chordLen = 2 * terraceR * Math.sin(segAng * 0.5) + 0.35;
        const ps = c.sc + Math.cos(cAng) * terraceR;
        const pz = c.zc + Math.sin(cAng) * terraceR;
        const wallHead = cAng + Math.PI * 0.5;

        const minRivD = Math.min(rvAtAng(aStart), rvAtAng(cAng), rvAtAng(aEnd));
        const gTer = c.V ? renderedTerrainH(c.V, ps, pz) : DATUM.VALLEY_H;
        if (minRivD < 68) {
            pushBox(ps, pz, chordLen, 7.1, 1.55, -7.5, wallHead, '#475569', true);
            pushBox(ps, pz, chordLen, (baseH + 0.12) - (-0.4), 1.35, -0.4, wallHead, '#8a93a0', true);
        } else {
            const skirtBot = Math.min(baseH - 1.4, gTer - 2.2);
            const skirtH = Math.max(1.4, (baseH + 0.12) - skirtBot);
            pushBox(ps, pz, chordLen, skirtH, 1.15, skirtBot, wallHead, '#8a93a0', false);
        }

        pushBox(ps, pz, chordLen, 0.96, 0.45, baseH + 0.12, wallHead, '#cbd5e1', true);
        pushBox(ps, pz, chordLen, 0.12, 0.52, baseH + 1.08, wallHead, '#475569', false);

        const nearTrailGate = trailGateAng !== null && Math.abs(angDiff(cAng, trailGateAng)) < trailGateHalfAng + 4.0 / terraceR;
        let placedPerimOutfall = false;

        // Riverfront Perimeter Stormwater Outfalls: when the river grazes or borders the outer city
        // terrace seawall without cutting an interior canal, embed the same recessed grated storm
        // drains directly into the river-facing outer seawall (and wire live rainstorm runoff!).
        if (minRivD < 44.0 && chordLen >= 6.0 && !nearTrailGate) {
            perimOutfallAccum += chordLen;
            if (perimOutfallAccum >= 96.0) {
                const outS = Math.cos(cAng);
                const outZ = Math.sin(cAng);
                const faceS = c.sc + outS * (terraceR + 0.72);
                const faceZ = c.zc + outZ * (terraceR + 0.72);
                let tooClose = false;
                for (let oi = 0; oi < c.canalOutfalls.length; oi++) {
                    if (Math.hypot(faceS - c.canalOutfalls[oi].s, faceZ - c.canalOutfalls[oi].z) < 42.0) {
                        tooClose = true;
                        break;
                    }
                }
                if (!tooClose) {
                    const fH = DATUM.STORM_TUNNEL_FLOOR_H;
                    const rH = DATUM.STORM_TUNNEL_ROOF_H;
                    const tH = rH - fH;
                    const tS = Math.cos(wallHead);
                    const tZ = Math.sin(wallHead);
                    pushBox(faceS, faceZ, 4.4, tH, 0.45, fH, wallHead, '#0f172a', false);
                    pushBox(faceS, faceZ, 5.2, 0.42, 0.72, rH, wallHead, '#cbd5e1', false);
                    pushBox(faceS, faceZ, 5.2, 0.36, 0.72, fH - 0.36, wallHead, '#cbd5e1', false);
                    for (let gx = -1.5; gx <= 1.51; gx += 0.75) {
                        const gs = faceS + tS * gx + outS * 0.18;
                        const gz = faceZ + tZ * gx + outZ * 0.18;
                        pushBox(gs, gz, 0.10, tH, 0.12, fH, wallHead, '#64748b', false);
                    }
                    c.canalOutfalls.push({
                        s: faceS,
                        z: faceZ,
                        head: wallHead,
                        side: 1,
                        outDx: outS,
                        outDz: outZ,
                        floorH: fH
                    });
                    perimOutfallAccum = 0;
                    placedPerimOutfall = true;
                }
            }
        }

        if (k % 6 === 0 && minRivD > 24.5 && !nearTrailGate && !placedPerimOutfall) {
            const bs = c.sc + Math.cos(cAng) * (terraceR + 0.7);
            const bz = c.zc + Math.sin(cAng) * (terraceR + 0.7);
            const bBot = minRivD < 68 ? -0.4 : (baseH - 1.0);
            pushBox(bs, bz, 1.8, (baseH + 1.0) - bBot, 1.2, bBot, wallHead, '#64748b', false);
        }
    }
}