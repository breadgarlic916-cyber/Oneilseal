/**
 * File: src/world/cityTerrace/bridges.js
 * Automatic 3D City Street Bridges over Urban River Canals
 *
 * Extracted from `src/world/cityTerrace.js`:
 *  - Exact perpendicular distance helper (`perpRiverDist`) shared by quays & outfalls
 *  - Bank-to-bank city street crossing scanner (`detectCityCanalBridges`) verifying dry-terrace
 *    landings on both banks
 *  - Skew-complete bridge decks, sidewalks, exact quay-joined guardrails, Corner Newel Posts,
 *    deeply anchored channel piers, and bridge lamps
 */

import { riverS } from '../../math.js';
import { riverHeadingAt } from '../hydrologyPlan.js';
import {
    cityLocalInsideRim,
    cityWorldSignedRimDist
} from '../macro/islandMacroGeometry.js';

export const QUAY_WALL_DIST = 21.2;
export const QUAY_RAIL_DIST = 20.5;

/**
 * Exact perpendicular Euclidean distance from world point (ws, wz) to the river centerline.
 * Uses 2-iteration closest-point projection onto riverS(z, rs) for < 1 cm accuracy on bends.
 */
export function perpRiverDist(ws, wz, rs) {
    let z = wz;
    for (let it = 0; it < 2; it++) {
        const ds = ws - riverS(z, rs);
        const slope = (riverS(z + 4, rs) - riverS(z - 4, rs)) * 0.125;
        const num = ds * slope + (wz - z);
        const den = slope * slope + 1;
        z += num / den;
    }
    return Math.hypot(ws - riverS(z, rs), wz - z);
}

/**
 * Evaluate world position `(ws, wz)` and local tangent `(head, cs, sn)` along bridge `br` at signed
 * arc-length offset `u` from its center (`u = 0`). Works seamlessly for BOTH straight grid bridges
 * and curved / polyline-following ring & avenue bridges!
 */
function sampleBridgeAt(br, u) {
    const pts = br.curvePts;
    if (!pts || pts.length < 2) {
        return {
            ws: br.ws + u * br.cs,
            wz: br.wz + u * br.sn,
            head: br.head,
            cs: br.cs,
            sn: br.sn
        };
    }
    const n = pts.length;
    if (u <= pts[0].u) {
        const du = u - pts[0].u;
        return {
            ws: pts[0].ws + du * pts[0].cs,
            wz: pts[0].wz + du * pts[0].sn,
            head: pts[0].head,
            cs: pts[0].cs,
            sn: pts[0].sn
        };
    }
    if (u >= pts[n - 1].u) {
        const pLast = pts[n - 1];
        const du = u - pLast.u;
        return {
            ws: pLast.ws + du * pLast.cs,
            wz: pLast.wz + du * pLast.sn,
            head: pLast.head,
            cs: pLast.cs,
            sn: pLast.sn
        };
    }
    let lo = 0, hi = n - 1;
    while (lo + 1 < hi) {
        const mid = (lo + hi) >> 1;
        if (pts[mid].u <= u) lo = mid; else hi = mid;
    }
    const a = pts[lo], b = pts[hi];
    const span = b.u - a.u || 1;
    const f = (u - a.u) / span;
    const ws = a.ws + (b.ws - a.ws) * f;
    const wz = a.wz + (b.wz - a.wz) * f;
    const dx = b.ws - a.ws;
    const dz = b.wz - a.wz;
    const len = Math.hypot(dx, dz) || 1;
    const cs = dx / len;
    const sn = dz / len;
    return { ws, wz, head: Math.atan2(sn, cs), cs, sn };
}

/**
 * Find exact intervals `[uStart, uEnd]` along a curve parallel to bridge `br` at lateral offset `latOff`
 * where perpendicular distance to the river is `<= targetDist` (refined to < 1 cm via binary search).
 */
function findBridgeQuayIntervals(br, latOff, rs, targetDist) {
    const ptAt = (u) => {
        const p = sampleBridgeAt(br, u);
        return [p.ws - latOff * p.sn, p.wz + latOff * p.cs];
    };
    const inDist = (u) => {
        const [ps, pz] = ptAt(u);
        return perpRiverDist(ps, pz, rs) <= targetDist;
    };

    const lim = br.spanLen * 0.62;
    const step = 1.0;
    const intervals = [];
    let inside = false;
    let uStart = 0;

    for (let u = -lim; u <= lim; u += step) {
        const cur = inDist(u);
        if (cur && !inside) {
            let lo = u - step;
            let hi = u;
            if (u === -lim) {
                uStart = u;
            } else {
                for (let it = 0; it < 8; it++) {
                    const m = (lo + hi) * 0.5;
                    if (inDist(m)) hi = m; else lo = m;
                }
                uStart = hi;
            }
            inside = true;
        } else if (!cur && inside) {
            let lo = u - step;
            let hi = u;
            for (let it = 0; it < 8; it++) {
                const m = (lo + hi) * 0.5;
                if (inDist(m)) lo = m; else hi = m;
            }
            if (lo - uStart > 1.5) intervals.push([uStart, lo]);
            inside = false;
        }
    }
    if (inside && lim - uStart > 1.5) intervals.push([uStart, lim]);
    return intervals;
}

/**
 * Scan city street grid lines (`vxs`, `hys`) to detect every complete crossing over the urban
 * river canal, rejecting any secondary bridge whose landing bank would fall outside `terraceR`.
 */
function detectCityCanalBridges(c, vxs, hys, terraceR) {
    const ca = Math.cos(c.a);
    const sa = Math.sin(c.a);
    const toW = (x, y) => [c.sc + x * ca - y * sa, c.zc + x * sa + y * ca];
    const rvAt = (x, y) => {
        const [ws, wz] = toW(x, y);
        return perpRiverDist(ws, wz, c.rs);
    };

    const bridges = [];
    const scanLine = (isVert, fixedCoord, width) => {
        const scanLim = terraceR + 72;
        const isMainAve = !isVert && Math.abs(fixedCoord) < 1.0;
        let inSpan = false;
        let startU = 0;

        const finishSpan = (endU) => {
            const rawLen = endU - startU;
            if (rawLen < 12) return;

            const midU = (startU + endU) * 0.5;
            const mx = isVert ? fixedCoord : midU;
            const my = isVert ? midU : fixedCoord;
            if (!cityLocalInsideRim(c, mx, my, 14) || Math.hypot(mx, my) < 28) return;

            const [ws, wz] = toW(mx, my);
            const head = isVert ? c.a + Math.PI * 0.5 : c.a;
            const rHead = riverHeadingAt(wz, c.rs);
            const sinCross = Math.abs(Math.sin(head - rHead));

            if (!isMainAve && (sinCross < 0.45 || rawLen > 92)) return;

            const cosCross = Math.sqrt(Math.max(0, 1 - sinCross * sinCross));
            const skewExtra = (width * 0.5 + 3.0) * (cosCross / Math.max(0.45, sinCross));
            const spanLen = rawLen + 8.0 + skewExtra * 2.0;

            const cand = {
                ws, wz,
                head,
                spanLen,
                width,
                isVert,
                isMainAve,
                cs: Math.cos(head),
                sn: Math.sin(head)
            };

            if (!isMainAve) {
                const startX = isVert ? fixedCoord : startU - 6.0;
                const startY = isVert ? startU - 6.0 : fixedCoord;
                const endX = isVert ? fixedCoord : endU + 6.0;
                const endY = isVert ? endU + 6.0 : fixedCoord;
                if (
                    !cityLocalInsideRim(c, startX, startY, 4.0) ||
                    !cityLocalInsideRim(c, endX, endY, 4.0)
                ) {
                    return;
                }

                const edgeLat = width * 0.5 + 2.2;
                for (const side of [-1, 1]) {
                    const latOff = side * edgeLat;
                    const ivs = findBridgeQuayIntervals(cand, latOff, c.rs, QUAY_WALL_DIST + 0.5);
                    if (!ivs.length) return;
                    const uFirst = ivs[0][0] - 2.5;
                    const uLast = ivs[ivs.length - 1][1] + 2.5;
                    for (const uEnd of [uFirst, uLast]) {
                        const pS = cand.ws + uEnd * cand.cs - latOff * cand.sn;
                        const pZ = cand.wz + uEnd * cand.sn + latOff * cand.cs;
                        if (cityWorldSignedRimDist(c, pS, pZ) > -3.5) {
                            return;
                        }
                        if (perpRiverDist(pS, pZ, c.rs) <= QUAY_WALL_DIST) {
                            return;
                        }
                    }
                }
            }

            bridges.push(cand);
        };

        for (let u = -scanLim; u <= scanLim; u += 2) {
            const x = isVert ? fixedCoord : u;
            const y = isVert ? u : fixedCoord;
            const overCanal = rvAt(x, y) < 22.4;
            if (overCanal && !inSpan) {
                inSpan = true;
                startU = u;
            } else if (!overCanal && inSpan) {
                inSpan = false;
                finishSpan(u);
            }
        }
        if (inSpan) finishSpan(scanLim);
    };

    for (let i = 0; i < vxs.length; i++) {
        if (Math.abs(vxs[i]) < terraceR - 20) scanLine(true, vxs[i], 14.0);
    }
    for (let j = 0; j < hys.length; j++) {
        if (Math.abs(hys[j][0]) < terraceR - 20) scanLine(false, hys[j][0], hys[j][1]);
    }
    return bridges;
}

function pointInBridge(ws, wz, br, padLen, padW) {
    const dxC = ws - br.ws;
    const dzC = wz - br.wz;
    const maxR = br.spanLen * 0.65 + padLen + br.width;
    if (dxC * dxC + dzC * dzC > maxR * maxR) return false;

    const segs = br.curveSegs;
    if (!segs || !segs.length) {
        const lx = dxC * br.cs + dzC * br.sn;
        const lz = -dxC * br.sn + dzC * br.cs;
        return Math.abs(lx) < br.spanLen * 0.5 + padLen && Math.abs(lz) < br.width * 0.5 + padW;
    }

    const halfW = br.width * 0.5 + padW;
    const lastIdx = segs.length - 1;
    for (let k = 0; k < segs.length; k++) {
        const sg = segs[k];
        const dx = ws - sg.ms;
        const dz = wz - sg.mz;
        const lx = dx * sg.cs + dz * sg.sn;
        const lz = -dx * sg.sn + dz * sg.cs;
        const pNeg = k === 0 ? padLen : 0.45;
        const pPos = k === lastIdx ? padLen : 0.45;
        if (lx >= -(sg.halfL + pNeg) && lx <= sg.halfL + pPos && Math.abs(lz) < halfW) {
            return true;
        }
    }
    return false;
}

export function pointInAnyBridge(ws, wz, bridges, padLen = 3, padW = 2.5) {
    for (let i = 0; i < bridges.length; i++) {
        if (pointInBridge(ws, wz, bridges[i], padLen, padW)) return true;
    }
    return false;
}

function pointInOtherBridgeRoad(ws, wz, bridges, selfIdx, padLen = 1.5, padW = 2.0) {
    for (let i = 0; i < bridges.length; i++) {
        if (i === selfIdx) continue;
        if (pointInBridge(ws, wz, bridges[i], padLen, padW)) return true;
    }
    return false;
}

/**
 * Scan arbitrary organic/curved/radial street polylines (`c.roadPaths`) to detect every complete
 * crossing over the urban river canal, verifying dry-terrace landings on both banks and preserving
 * the exact curved centerline spline (`curvePts`) so circular ring parkways & curved boulevards
 * build smooth curved 3D bridges matching the road 1:1!
 */
export function detectPolylineCanalBridges(c, roadPaths, terraceR) {
    const ca = Math.cos(c.a);
    const sa = Math.sin(c.a);
    const toW = (x, y) => [c.sc + x * ca - y * sa, c.zc + x * sa + y * ca];
    const bridges = [];

    for (let rIdx = 0; rIdx < roadPaths.length; rIdx++) {
        const rp = roadPaths[rIdx];
        let pts = rp.pts;
        if (!pts || pts.length < 2) continue;
        const width = rp.width || 14.0;
        const isMainAve = Boolean(rp.isMain);

        // If this polyline is a closed ring/loop and starts over the canal, rotate it to a dry vertex
        // so no ring crossing is ever chopped in half at vertex 0!
        const isClosedLoop = Boolean(rp.isLoop) ||
            (pts.length >= 4 && Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 1.5);
        if (isClosedLoop && pts.length >= 4) {
            const [s0, z0] = toW(pts[0][0], pts[0][1]);
            if (perpRiverDist(s0, z0, c.rs) < 28.0) {
                const openPts = Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 1.5
                    ? pts.slice(0, -1)
                    : pts.slice();
                let dryStart = -1;
                let bestD = -1;
                for (let i = 0; i < openPts.length; i++) {
                    const [ws, wz] = toW(openPts[i][0], openPts[i][1]);
                    const d = perpRiverDist(ws, wz, c.rs);
                    if (d > bestD) { bestD = d; dryStart = i; }
                }
                if (dryStart >= 0 && bestD > 28.0) {
                    pts = [...openPts.slice(dryStart), ...openPts.slice(0, dryStart), openPts[dryStart]];
                }
            }
        }

        // Densify polyline into ~2.5 m samples for exact canal entry/exit & curve tracking
        const samples = [];
        let acc = 0;
        for (let i = 0; i < pts.length - 1; i++) {
            const ax = pts[i][0], ay = pts[i][1];
            const bx = pts[i + 1][0], by = pts[i + 1][1];
            const segL = Math.hypot(bx - ax, by - ay);
            if (segL < 0.1) continue;
            const steps = Math.max(1, Math.ceil(segL / 2.5));
            for (let k = 0; k < steps; k++) {
                const f = k / steps;
                const lx = ax + (bx - ax) * f;
                const ly = ay + (by - ay) * f;
                const [ws, wz] = toW(lx, ly);
                samples.push({ lx, ly, ws, wz, u: acc + segL * f });
            }
            acc += segL;
        }
        const last = pts[pts.length - 1];
        const [lws, lwz] = toW(last[0], last[1]);
        samples.push({ lx: last[0], ly: last[1], ws: lws, wz: lwz, u: acc });

        let inSpan = false;
        let startIdx = 0;
        const finishSpan = (endIdx) => {
            const sA = samples[startIdx];
            const sB = samples[Math.min(samples.length - 1, endIdx)];
            const rawLen = sB.u - sA.u;
            if (rawLen < 10 || rawLen > 135) return;

            const midIdx = Math.floor((startIdx + endIdx) * 0.5);
            const mid = samples[midIdx];
            if (Math.hypot(mid.lx, mid.ly) > terraceR - 12) return;

            // Only skip if an actual dry roundabout sits on this spot (NEVER skip Main Highway over river!)
            if (!isMainAve && c.roundabouts && c.roundabouts.length) {
                for (let rb = 0; rb < c.roundabouts.length; rb++) {
                    const rObj = c.roundabouts[rb];
                    if (Math.hypot(mid.lx - rObj.x, mid.ly - rObj.y) < (rObj.radius || 22) + 4) return;
                }
            }

            // Compute local road crossing chord direction
            const head = Math.atan2(sB.wz - sA.wz, sB.ws - sA.ws);
            const rHead = riverHeadingAt(mid.wz, c.rs);
            const sinCross = Math.abs(Math.sin(head - rHead));
            if (!isMainAve && (sinCross < 0.36 || rawLen > 125)) return;

            // Deduplicate against already-detected bridges within 26 m
            for (let b = 0; b < bridges.length; b++) {
                if (Math.hypot(mid.ws - bridges[b].ws, mid.wz - bridges[b].wz) < 26) return;
            }

            const cosCross = Math.sqrt(Math.max(0, 1 - sinCross * sinCross));
            const skewExtra = (width * 0.5 + 3.2) * (cosCross / Math.max(0.36, sinCross));
            const approachPad = 6.0 + skewExtra;
            const uCenter = (sA.u + sB.u) * 0.5;
            const uLo = sA.u - approachPad;
            const uHi = sB.u + approachPad;

            // Extract exact curved centerline samples covering [uLo .. uHi] along the road polyline
            let loIdx = startIdx;
            while (loIdx > 0 && samples[loIdx].u > uLo) loIdx--;
            let hiIdx = Math.min(samples.length - 1, endIdx);
            while (hiIdx < samples.length - 1 && samples[hiIdx].u < uHi) hiIdx++;

            const rawCurve = [];
            for (let k = loIdx; k <= hiIdx; k++) {
                const sp = samples[k];
                if (rawCurve.length === 0 || sp.u - rawCurve[rawCurve.length - 1].u >= 3.2 || k === hiIdx) {
                    rawCurve.push({ ws: sp.ws, wz: sp.wz, u: sp.u - uCenter });
                }
            }
            if (rawCurve.length < 2) return;

            // Compute unit tangents at each curve point & chord OBBs (`curveSegs`) for exact quay clipping
            const curvePts = [];
            const curveSegs = [];
            for (let k = 0; k < rawCurve.length; k++) {
                const pPrev = rawCurve[Math.max(0, k - 1)];
                const pNext = rawCurve[Math.min(rawCurve.length - 1, k + 1)];
                const dx = pNext.ws - pPrev.ws;
                const dz = pNext.wz - pPrev.wz;
                const len = Math.hypot(dx, dz) || 1;
                const cs = dx / len;
                const sn = dz / len;
                curvePts.push({ ws: rawCurve[k].ws, wz: rawCurve[k].wz, u: rawCurve[k].u, head: Math.atan2(sn, cs), cs, sn });
                if (k > 0) {
                    const a = rawCurve[k - 1], b = rawCurve[k];
                    const sdx = b.ws - a.ws, sdz = b.wz - a.wz;
                    const sLen = Math.hypot(sdx, sdz);
                    if (sLen > 0.2) {
                        curveSegs.push({
                            ms: (a.ws + b.ws) * 0.5,
                            mz: (a.wz + b.wz) * 0.5,
                            halfL: sLen * 0.5,
                            cs: sdx / sLen,
                            sn: sdz / sLen
                        });
                    }
                }
            }

            const spanLen = Math.max(rawLen + 8.0 + skewExtra * 2.0, uHi - uLo);

            const cand = {
                ws: mid.ws,
                wz: mid.wz,
                head,
                spanLen,
                width,
                isVert: rIdx % 2 === 1,
                isMainAve,
                cs: Math.cos(head),
                sn: Math.sin(head),
                curvePts,
                curveSegs
            };

            if (!isMainAve) {
                const edgeLat = width * 0.5 + 2.2;
                for (const side of [-1, 1]) {
                    const latOff = side * edgeLat;
                    const ivs = findBridgeQuayIntervals(cand, latOff, c.rs, QUAY_WALL_DIST + 0.5);
                    if (!ivs.length) return;
                    const uFirst = ivs[0][0] - 2.0;
                    const uLast = ivs[ivs.length - 1][1] + 2.0;
                    for (const uEnd of [uFirst, uLast]) {
                        const p = sampleBridgeAt(cand, uEnd);
                        const pS = p.ws - latOff * p.sn;
                        const pZ = p.wz + latOff * p.cs;
                        if (Math.hypot(pS - c.sc, pZ - c.zc) > terraceR - 1.2) return;
                        if (perpRiverDist(pS, pZ, c.rs) <= QUAY_WALL_DIST) return;
                    }
                }
            }

            bridges.push(cand);
        };

        for (let i = 0; i < samples.length; i++) {
            const overCanal = perpRiverDist(samples[i].ws, samples[i].wz, c.rs) < 22.4;
            if (overCanal && !inSpan) {
                inSpan = true;
                startIdx = i;
            } else if (!overCanal && inSpan) {
                inSpan = false;
                finishSpan(i);
            }
        }
        if (inSpan) finishSpan(samples.length - 1);
    }

    return bridges;
}

/**
 * Detect and emit all valid bank-to-bank 3D City Street Bridges across any river canal inside `c`.
 * Supports BOTH straight grid bridges and curved/polyline-following ring & avenue bridges!
 * Returns the `canalBridges` array for quay trimming in `./quays.js`.
 */
export function buildCityCanalBridges(c, vxs, hys, terraceR, baseH, pushBox, lamps) {
    const canalBridges = c.roadPaths && c.roadPaths.length
        ? detectPolylineCanalBridges(c, c.roadPaths, terraceR)
        : detectCityCanalBridges(c, vxs, hys, terraceR);
    const placedPiers = [];

    for (let i = 0; i < canalBridges.length; i++) {
        const br = canalBridges[i];
        const deckW = br.width;
        const totalW = deckW + 4.4;
        const segs = Math.max(8, Math.ceil(br.spanLen / 3.4));
        const segL = br.spanLen / segs;
        const baseDeckTop = baseH + (br.isVert ? 0.112 : 0.118); // 6 mm stagger prevents intersection z-fighting
        const rimMargin = br.isMainAve ? 1.0 : -1.0;

        for (let k = 0; k < segs; k++) {
            const locX = -br.spanLen * 0.5 + (k + 0.5) * segL;
            const p = sampleBridgeAt(br, locX);
            if (cityWorldSignedRimDist(c, p.ws, p.wz) > rimMargin) continue;

            const edgeL = perpRiverDist(p.ws + deckW * 0.5 * p.sn, p.wz - deckW * 0.5 * p.cs, c.rs);
            const edgeR = perpRiverDist(p.ws - deckW * 0.5 * p.sn, p.wz + deckW * 0.5 * p.cs, c.rs);
            const edgeC = perpRiverDist(p.ws, p.wz, c.rs);
            if (Math.min(edgeL, edgeC, edgeR) > 24.5) continue;

            // 1 mm alternating stagger eliminates coplanar z-fighting on curved overlap wedges
            const deckTop = baseDeckTop + ((k & 1) ? 0.001 : 0);
            pushBox(p.ws, p.wz, segL + 0.42, 0.90, deckW, deckTop - 0.90, p.head, '#3a3e45', true);
            if (edgeC < 21.8 && !pointInOtherBridgeRoad(p.ws, p.wz, canalBridges, i, 2.0, 2.0)) {
                pushBox(p.ws, p.wz, segL * 0.52, 0.015, 0.32, deckTop + 0.004, p.head, '#d9d28a', false);
            }
        }

        // Exact-span Bridge Sidewalks & Guardrails joining flush into Corner Newel Posts at QUAY_RAIL_DIST
        for (const side of [-1, 1]) {
            const swOff = side * (deckW * 0.5 + 1.1);
            const rOff = side * (totalW * 0.5 - 0.22);

            const swIntervals = findBridgeQuayIntervals(br, swOff, c.rs, QUAY_WALL_DIST + 0.5);
            for (let iv = 0; iv < swIntervals.length; iv++) {
                const [uA, uB] = swIntervals[iv];
                const nS = Math.max(4, Math.ceil((uB - uA) / 2.8));
                const sL = (uB - uA) / nS;
                for (let k = 0; k < nS; k++) {
                    const u = uA + (k + 0.5) * sL;
                    const p = sampleBridgeAt(br, u);
                    const swS = p.ws - swOff * p.sn;
                    const swZ = p.wz + swOff * p.cs;
                    if (
                        cityWorldSignedRimDist(c, swS, swZ) > rimMargin ||
                        pointInOtherBridgeRoad(swS, swZ, canalBridges, i, 1.5, 1.8)
                    ) continue;
                    const swTopOff = (k & 1) ? 0.001 : 0;
                    pushBox(swS, swZ, sL + 0.24, 1.02, 2.2, baseH - 0.80 + swTopOff, p.head, '#b8bec7', true);
                }
            }

            const rIntervals = findBridgeQuayIntervals(br, rOff, c.rs, QUAY_RAIL_DIST);
            for (let iv = 0; iv < rIntervals.length; iv++) {
                const [uA, uB] = rIntervals[iv];
                const nR = Math.max(4, Math.ceil((uB - uA) / 2.5));
                const rL = (uB - uA) / nR;

                for (let k = 0; k < nR; k++) {
                    const u = uA + (k + 0.5) * rL;
                    const p = sampleBridgeAt(br, u);
                    const rS = p.ws - rOff * p.sn;
                    const rZ = p.wz + rOff * p.cs;
                    if (
                        cityWorldSignedRimDist(c, rS, rZ) > rimMargin ||
                        pointInOtherBridgeRoad(rS, rZ, canalBridges, i, 1.6, 2.25)
                    ) continue;
                    pushBox(rS, rZ, rL + 0.14, 0.92, 0.44, baseH + 0.22, p.head, '#cbd5e1', true);
                    pushBox(rS, rZ, rL + 0.14, 0.14, 0.52, baseH + 1.14, p.head, '#475569', false);
                }

                // Architectural Corner Newel Posts tying bridge guardrails & canal quay railings together
                for (const uEnd of [uA, uB]) {
                    const p = sampleBridgeAt(br, uEnd);
                    const pS = p.ws - rOff * p.sn;
                    const pZ = p.wz + rOff * p.cs;
                    if (
                        cityWorldSignedRimDist(c, pS, pZ) > rimMargin ||
                        pointInOtherBridgeRoad(pS, pZ, canalBridges, i, 1.5, 2.15)
                    ) continue;
                    pushBox(pS, pZ, 0.68, 1.98, 0.68, baseH - 0.80, p.head, '#cbd5e1', true);
                    pushBox(pS, pZ, 0.78, 0.16, 0.78, baseH + 1.18, p.head, '#475569', false);
                }
            }
        }

        // Deeply anchored concrete bridge piers (-7.5 m) inside open river channel (deduplicated)
        const pierOffsets = br.spanLen > 62
            ? [-br.spanLen * 0.26, 0, br.spanLen * 0.26]
            : [-br.spanLen * 0.18, br.spanLen * 0.18];
        for (let pIdx = 0; pIdx < pierOffsets.length; pIdx++) {
            const locX = pierOffsets[pIdx];
            const p = sampleBridgeAt(br, locX);
            for (const side of [-1, 1]) {
                const lat = side * (deckW * 0.36);
                const ps = p.ws - lat * p.sn;
                const pz = p.wz + lat * p.cs;
                if (
                    cityWorldSignedRimDist(c, ps, pz) > -4.0 ||
                    perpRiverDist(ps, pz, c.rs) > 18.8
                ) continue;
                let tooClose = false;
                for (let q = 0; q < placedPiers.length; q++) {
                    if (Math.hypot(ps - placedPiers[q][0], pz - placedPiers[q][1]) < 4.5) {
                        tooClose = true;
                        break;
                    }
                }
                if (tooClose) continue;
                placedPiers.push([ps, pz]);
                const pierH = (baseH - 0.76) - (-7.5);
                pushBox(ps, pz, 2.4, pierH, 2.4, -7.5, p.head, '#8f98a6', true);
            }
        }

        // Bridge lamps seated strictly over the open canal span & clear of intersecting roadways
        for (const locX of [-br.spanLen * 0.22, br.spanLen * 0.22]) {
            const p = sampleBridgeAt(br, locX);
            const lat = deckW * 0.5 + 1.2;
            const ls = p.ws - lat * p.sn;
            const lz = p.wz + lat * p.cs;
            if (
                cityWorldSignedRimDist(c, ls, lz) < -4.0 &&
                perpRiverDist(ls, lz, c.rs) < 20.0 &&
                !pointInOtherBridgeRoad(ls, lz, canalBridges, i, 2.5, 2.8)
            ) {
                lamps.push([ls, lz, baseH + 0.22, 'bridge']);
            }
        }
    }

    return canalBridges;
}