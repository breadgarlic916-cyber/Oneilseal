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
import {
    getCitySemiAxes,
    cityWorldSignedRimDist,
    ovalRimPoint
} from '../macro/islandMacroGeometry.js';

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
        if (cityWorldSignedRimDist(c, rs0, z) > 48) continue;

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
            const wallRimDist = cityWorldSignedRimDist(c, wallS, wallZ);
            if (wallRimDist > 1.2) continue;

            // Trim boundary quay wall boxes cleanly so they reach EXACTLY to the oval/circular rim
            let wS = wallS;
            let wZ = wallZ;
            let wLen = stepLen + 1.0;
            const dA = cityWorldSignedRimDist(c, wallS - cs * stepLen * 0.5, wallZ - sn * stepLen * 0.5);
            const dB = cityWorldSignedRimDist(c, wallS + cs * stepLen * 0.5, wallZ + sn * stepLen * 0.5);
            if (dA > 0.4 || dB > 0.4) {
                let t0 = -stepLen * 0.5;
                let t1 = stepLen * 0.5;
                const inRim = (t) => cityWorldSignedRimDist(c, wallS + cs * t, wallZ + sn * t) <= 0.35;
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

            // Flush backing slab bridging hidden bank slope strictly INSIDE oval rim - 1.5 (all 4 corners checked!)
            const roomOut = -wallRimDist - 1.5;
            if (roomOut > 1.8) {
                let slabW = Math.min(40.0, roomOut);
                const halfWL = (wLen + 0.4) * 0.5;
                while (slabW >= 1.8) {
                    const deckOff = 21.8 + slabW * 0.5;
                    const deckS = rs0 + nx * (side * deckOff);
                    const deckZ = z + nz * (side * deckOff);
                    const hwS = slabW * 0.5;
                    let allInside = true;
                    for (const sx of [-1, 0, 1]) {
                        for (const sz of [-1, 1]) {
                            const ps = deckS + cs * (sx * halfWL) + nx * (side * sz * hwS);
                            const pz = deckZ + sn * (sx * halfWL) + nz * (side * sz * hwS);
                            if (cityWorldSignedRimDist(c, ps, pz) > -0.8) {
                                allInside = false;
                                break;
                            }
                        }
                        if (!allInside) break;
                    }
                    if (allInside) {
                        pushBox(deckS, deckZ, wLen + 0.4, 0.88, slabW, baseH - 0.92, rHead, '#7c8591', false);
                        boxCols.push(deckS, deckZ, halfWL, hwS, baseH - 0.92, baseH, cs, sn);
                        break;
                    }
                    slabW -= 2.5;
                }
            }

            if (!atBridge) {
                if (doLamp) {
                    const lpS = rs0 + nx * (side * 22.8);
                    const lpZ = z + nz * (side * 22.8);
                    if (cityWorldSignedRimDist(c, lpS, lpZ) < -4.0) {
                        lamps.push([lpS, lpZ, baseH + 0.08]);
                    }
                }

                // Recessed +3.6 m Stormwater Outfall Portal built directly into the quay seawall
                if (doOutfall && wallRimDist < -14.0) {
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
                    if (cityWorldSignedRimDist(c, ps, pz) > -0.2) return true;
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
 * Build the smooth Elongated Oval (or Circular) full-height perimeter retaining wall & overlook
 * parapet around city `c`, opening cleanly for the Main Highway Avenue (`ang = 0, PI`),
 * Spawn Trail pedestrian promenade, and River Canal.
 */
export function buildCityPerimeterWall(c, terraceR, baseH, pushBox) {
    if (baseH <= DATUM.VALLEY_H + 0.5) return;

    const { rx, ry } = getCitySemiAxes(c);
    const approxPerim = Math.PI * (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry)));
    const nSegs = Math.max(180, Math.round(approxPerim / 9.5));
    const dAng = (2 * Math.PI) / nSegs;
    const hwGateAng = 16.5 / Math.max(200, ry);
    const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
    const ca = Math.cos(c.a);
    const sa = Math.sin(c.a);

    const trailEnd = c.V && c.V.path ? c.V.path[c.V.path.length - 1] : null;
    let trailGateAng = null;
    const trailGateHalfAng = 6.5 / Math.max(200, Math.min(rx, ry));
    if (c.V && c.V.path && c.V.path.length >= 2 && trailEnd) {
        if (cityWorldSignedRimDist(c, trailEnd[0], trailEnd[1]) < 30) {
            const P = c.V.path;
            let hitPt = trailEnd;
            for (let pi = P.length - 1; pi > 0; pi--) {
                const a = P[pi], b = P[pi - 1];
                const da = cityWorldSignedRimDist(c, a[0], a[1]);
                const db = cityWorldSignedRimDist(c, b[0], b[1]);
                if (da <= 0 && db >= 0) {
                    const frac = (-da) / Math.max(0.001, db - da);
                    hitPt = [a[0] + (b[0] - a[0]) * frac, a[1] + (b[1] - a[1]) * frac];
                    break;
                }
            }
            const dx = hitPt[0] - c.sc, dz = hitPt[1] - c.zc;
            const lx = dx * ca + dz * sa;
            const ly = -dx * sa + dz * ca;
            trailGateAng = Math.atan2(ly / ry, lx / rx);
        }
    }

    const rvAtAng = (ang) => {
        const pt = ovalRimPoint(c, ang);
        return perpRiverDist(pt.s, pt.z, c.rs);
    };

    // Frame the Spawn Trail terrace entrance with twin architectural Gateway Pillars & cyan lantern caps
    if (trailGateAng !== null) {
        for (const gSide of [-1, 1]) {
            const pAng = trailGateAng + gSide * (trailGateHalfAng + 0.45 / Math.min(rx, ry));
            if (Math.abs(angDiff(pAng, 0)) < hwGateAng || Math.abs(angDiff(pAng, Math.PI)) < hwGateAng) continue;
            if (rvAtAng(pAng) < QUAY_WALL_DIST + 2.0) continue;
            const gp = ovalRimPoint(c, pAng);
            pushBox(gp.s, gp.z, 1.55, 2.75, 1.55, baseH - 0.30, gp.wallHead, '#cbd5e1', true);
            pushBox(gp.s, gp.z, 1.80, 0.22, 1.80, baseH + 2.45, gp.wallHead, '#475569', false);
            pushBox(gp.s, gp.z, 0.92, 0.44, 0.92, baseH + 2.67, gp.wallHead, '#38bdf8', false);
            pushBox(gp.s, gp.z, 1.18, 0.16, 1.18, baseH + 3.11, gp.wallHead, '#334155', false);
        }
    }

    if (!c.canalOutfalls) c.canalOutfalls = [];
    let perimOutfallAccum = 64;

    // Helper for `overwalk_city`: seal any full OR partial river-crossing perimeter segment `[a0, a1]`
    // with the overhead concrete culvert portal header, a full-depth watertight dark tunnel bulkhead,
    // and a heavy industrial steel river intake grate extending all the way down to `-7.50 m` (deep
    // below the riverbed) so you can NEVER see or swim under the Overwalk City canal!
    const emitOverwalkCulvertSpan = (a0, a1) => {
        const pA = ovalRimPoint(c, a0);
        const pB = ovalRimPoint(c, a1);
        const chord = Math.hypot(pB.s - pA.s, pB.z - pA.z);
        if (chord < 0.20) return;
        const segL = chord + 0.55;
        const ms = (pA.s + pB.s) * 0.5;
        const mz = (pA.z + pB.z) * 0.5;
        const mHead = Math.atan2(pB.z - pA.z, pB.s - pA.s);
        const pMid = ovalRimPoint(c, (a0 + a1) * 0.5);
        const outS = pMid.outS;
        const outZ = pMid.outZ;
        const tS = Math.cos(mHead);
        const tZ = Math.sin(mHead);

        const headerBot = baseH - 2.60;
        const grateBot = -7.50; // Deeply buried 2-4 m below the carved riverbed (-3.5..-5.5 m)
        const grateH = headerBot - grateBot;

        // 1. Concrete Culvert Portal Header Beam + Top Overlook Parapet & Coping Cap
        pushBox(ms, mz, segL, 2.80, 3.60, headerBot, mHead, '#475569', true);
        pushBox(ms, mz, segL, 0.96, 0.45, baseH + 0.12, mHead, '#cbd5e1', true);
        pushBox(ms, mz, segL, 0.12, 0.52, baseH + 1.08, mHead, '#475569', false);

        // 2. Full-Depth Solid Recessed Dark Culvert Bulkhead (`y = -7.50 .. headerBot`)
        //    Completely blocks all sightlines under the city slab & riverbed (above AND below water!)
        pushBox(ms - outS * 0.85, mz - outZ * 0.85, segL + 0.20, grateH, 1.40, grateBot, mHead, '#09111f', true);

        // 3. Heavy Industrial Steel Culvert Intake Grate (`y = -7.50 .. headerBot`)
        //    Tight `1.05 m` bar pitch (`0.83 m` clear < `0.90 m` player diameter) + horizontal cross-ties!
        const barBaseS = ms + outS * 0.50;
        const barBaseZ = mz + outZ * 0.50;
        const nBars = Math.max(1, Math.round(chord / 1.05));
        const pitch = chord / nBars;
        for (let bi = 0; bi < nBars; bi++) {
            const u = -chord * 0.5 + (bi + 0.5) * pitch;
            pushBox(barBaseS + tS * u, barBaseZ + tZ * u, 0.22, grateH, 0.28, grateBot, mHead, '#475569', true);
        }
        const tieS = ms + outS * 0.72;
        const tieZ = mz + outZ * 0.72;
        for (let ty = grateBot + 1.90; ty < headerBot - 0.55; ty += 2.20) {
            pushBox(tieS, tieZ, segL, 0.26, 0.20, ty, mHead, '#334155', true);
        }
    };

    for (let k = 0; k < nSegs; k++) {
        const ang0 = k * dAng;
        const ang1 = (k + 1) * dAng;
        const midAng = (ang0 + ang1) * 0.5;

        // Open clean Highway Gates at local `ang = 0` (+rx) and `ang = PI` (-rx)
        if (Math.abs(angDiff(midAng, 0)) < hwGateAng || Math.abs(angDiff(midAng, Math.PI)) < hwGateAng) continue;

        const d0 = rvAtAng(ang0);
        const dm = rvAtAng(midAng);
        const d1 = rvAtAng(ang1);
        if (d0 < QUAY_WALL_DIST && dm < QUAY_WALL_DIST && d1 < QUAY_WALL_DIST) {
            if (c.layoutStyle === 'overwalk_city') {
                emitOverwalkCulvertSpan(ang0, ang1);
            }
            continue;
        }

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
            if (c.layoutStyle === 'overwalk_city') {
                emitOverwalkCulvertSpan(ang0, hi);
            }
            aStart = Math.max(aStart, hi);
            portalCornerAng = hi;
        } else if (d0 >= QUAY_WALL_DIST && d1 < QUAY_WALL_DIST) {
            let lo = ang0, hi = ang1;
            for (let it = 0; it < 7; it++) {
                const m = (lo + hi) * 0.5;
                if (rvAtAng(m) >= QUAY_WALL_DIST) lo = m; else hi = m;
            }
            if (c.layoutStyle === 'overwalk_city') {
                emitOverwalkCulvertSpan(lo, ang1);
            }
            aEnd = Math.min(aEnd, lo);
            portalCornerAng = lo;
        }

        if (portalCornerAng !== null) {
            const cp = ovalRimPoint(c, portalCornerAng);
            pushBox(cp.s, cp.z, 2.8, 7.1, 2.8, -7.5, cp.wallHead, '#475569', true);
            pushBox(cp.s, cp.z, 2.6, (baseH + 1.12) - (-0.4), 2.6, -0.4, cp.wallHead, '#94a3b8', true);
            pushBox(cp.s, cp.z, 2.8, 0.18, 2.8, baseH + 1.12, cp.wallHead, '#475569', false);
        }

        const pA = ovalRimPoint(c, aStart);
        const pB = ovalRimPoint(c, aEnd);
        const chordLen = Math.hypot(pB.s - pA.s, pB.z - pA.z) + 0.35;
        if (chordLen < 0.95) continue;

        const cAng = (aStart + aEnd) * 0.5;
        const pC = ovalRimPoint(c, cAng);
        const ps = pC.s;
        const pz = pC.z;
        const wallHead = pC.wallHead;

        const minRivD = Math.min(rvAtAng(aStart), rvAtAng(cAng), rvAtAng(aEnd));
        const gTer = c.V ? renderedTerrainH(c.V, ps, pz) : DATUM.VALLEY_H;
        if (minRivD < 118) {
            pushBox(ps, pz, chordLen, 7.1, 1.55, -7.5, wallHead, '#475569', true);
            pushBox(ps, pz, chordLen, (baseH + 0.12) - (-0.4), 1.35, -0.4, wallHead, '#8a93a0', true);
        } else {
            // True full-height engineered concrete city terrace retaining wall grounded cleanly into valley datum!
            const skirtBot = Math.min(DATUM.VALLEY_H - 1.8, gTer - 2.5);
            const skirtH = Math.max(3.5, (baseH + 0.12) - skirtBot);
            pushBox(ps, pz, chordLen, skirtH, 1.35, skirtBot, wallHead, '#8a93a0', true);
        }
        // Continuous solid inward terrace deck backing slab around the oval perimeter,
        // STRICTLY clipped so ZERO corners ever protrude past QUAY_WALL_DIST into the open river canal!
        const boxClearsCanal = (bs, bz, bLen, bWid, bHead, minRivDist) => {
            const bCs = Math.cos(bHead), bSn = Math.sin(bHead);
            const hl = bLen * 0.5, hw = bWid * 0.5;
            for (const sx of [-1, 0, 1]) {
                for (const sz of [-1, 0, 1]) {
                    const qx = bs + bCs * (sx * hl) - bSn * (sz * hw);
                    const qz = bz + bSn * (sx * hl) + bCs * (sz * hw);
                    if (perpRiverDist(qx, qz, c.rs) < minRivDist) return false;
                }
            }
            return true;
        };
        const inSFull = ps - pC.outS * 2.8;
        const inZFull = pz - pC.outZ * 2.8;
        if (boxClearsCanal(inSFull, inZFull, chordLen + 0.4, 5.2, wallHead, QUAY_WALL_DIST + 0.9)) {
            pushBox(inSFull, inZFull, chordLen + 0.4, 0.92, 5.2, baseH - 0.90, wallHead, '#7c8591', true);
        } else {
            const inSTrim = ps - pC.outS * 1.25;
            const inZTrim = pz - pC.outZ * 1.25;
            if (boxClearsCanal(inSTrim, inZTrim, chordLen + 0.2, 2.0, wallHead, QUAY_WALL_DIST + 0.9)) {
                pushBox(inSTrim, inZTrim, chordLen + 0.2, 0.92, 2.0, baseH - 0.90, wallHead, '#7c8591', true);
            }
        }

        pushBox(ps, pz, chordLen, 0.96, 0.45, baseH + 0.12, wallHead, '#cbd5e1', true);
        pushBox(ps, pz, chordLen, 0.12, 0.52, baseH + 1.08, wallHead, '#475569', false);

        const nearTrailGate = trailGateAng !== null && Math.abs(angDiff(cAng, trailGateAng)) < trailGateHalfAng + 4.0 / Math.min(rx, ry);
        let placedPerimOutfall = false;

        if (minRivD < 44.0 && chordLen >= 6.0 && !nearTrailGate) {
            perimOutfallAccum += chordLen;
            if (perimOutfallAccum >= 96.0) {
                const faceS = ps + pC.outS * 0.72;
                const faceZ = pz + pC.outZ * 0.72;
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
                        const gs = faceS + tS * gx + pC.outS * 0.18;
                        const gz = faceZ + tZ * gx + pC.outZ * 0.18;
                        pushBox(gs, gz, 0.10, tH, 0.12, fH, wallHead, '#64748b', false);
                    }
                    c.canalOutfalls.push({
                        s: faceS,
                        z: faceZ,
                        head: wallHead,
                        side: 1,
                        outDx: pC.outS,
                        outDz: pC.outZ,
                        floorH: fH
                    });
                    perimOutfallAccum = 0;
                    placedPerimOutfall = true;
                }
            }
        }

        if (k % 6 === 0 && minRivD > 24.5 && !nearTrailGate && !placedPerimOutfall) {
            const bs = ps + pC.outS * 0.72;
            const bz = pz + pC.outZ * 0.72;
            const bBot = minRivD < 118 ? -0.4 : Math.min(DATUM.VALLEY_H - 1.2, gTer - 2.0);
            pushBox(bs, bz, 1.8, (baseH + 1.0) - bBot, 1.25, bBot, wallHead, '#64748b', false);
        }
    }
}