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
 * Find exact intervals `[uStart, uEnd]` along a line parallel to bridge `br` at lateral offset `latOff`
 * where perpendicular distance to the river is `<= targetDist` (refined to < 1 cm via binary search).
 */
function findBridgeQuayIntervals(br, latOff, rs, targetDist) {
    const ptAt = (u) => [
        br.ws + u * br.cs - latOff * br.sn,
        br.wz + u * br.sn + latOff * br.cs
    ];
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
            if (Math.hypot(mx, my) > terraceR - 14 || Math.hypot(mx, my) < 28) return;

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
                    Math.hypot(startX, startY) > terraceR - 4.0 ||
                    Math.hypot(endX, endY) > terraceR - 4.0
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
                        if (Math.hypot(pS - c.sc, pZ - c.zc) > terraceR - 3.5) {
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

export function pointInAnyBridge(ws, wz, bridges, padLen = 3, padW = 2.5) {
    for (let i = 0; i < bridges.length; i++) {
        const br = bridges[i];
        const dx = ws - br.ws;
        const dz = wz - br.wz;
        const lx = dx * br.cs + dz * br.sn;
        const lz = -dx * br.sn + dz * br.cs;
        if (Math.abs(lx) < br.spanLen * 0.5 + padLen && Math.abs(lz) < br.width * 0.5 + padW) {
            return true;
        }
    }
    return false;
}

function pointInOtherBridgeRoad(ws, wz, bridges, selfIdx, padLen = 1.5, padW = 2.0) {
    for (let i = 0; i < bridges.length; i++) {
        if (i === selfIdx) continue;
        const br = bridges[i];
        const dx = ws - br.ws;
        const dz = wz - br.wz;
        const lx = dx * br.cs + dz * br.sn;
        const lz = -dx * br.sn + dz * br.cs;
        if (Math.abs(lx) < br.spanLen * 0.5 + padLen && Math.abs(lz) < br.width * 0.5 + padW) {
            return true;
        }
    }
    return false;
}

/**
 * Detect and emit all valid bank-to-bank 3D City Street Bridges across any river canal inside `c`.
 * Returns the `canalBridges` array for quay trimming in `./quays.js`.
 */
export function buildCityCanalBridges(c, vxs, hys, terraceR, baseH, pushBox, lamps) {
    const canalBridges = detectCityCanalBridges(c, vxs, hys, terraceR);
    const placedPiers = [];

    for (let i = 0; i < canalBridges.length; i++) {
        const br = canalBridges[i];
        const deckW = br.width;
        const totalW = deckW + 4.4;
        const segs = Math.max(6, Math.ceil(br.spanLen / 4.0));
        const segL = br.spanLen / segs;
        const deckTop = baseH + (br.isVert ? 0.112 : 0.118); // 6 mm stagger prevents intersection z-fighting
        const rimAllow = br.isMainAve ? terraceR + 1.0 : terraceR - 2.0;

        for (let k = 0; k < segs; k++) {
            const locX = -br.spanLen * 0.5 + (k + 0.5) * segL;
            const ps = br.ws + locX * br.cs;
            const pz = br.wz + locX * br.sn;
            if (Math.hypot(ps - c.sc, pz - c.zc) > rimAllow) continue;

            const edgeL = perpRiverDist(ps + deckW * 0.5 * br.sn, pz - deckW * 0.5 * br.cs, c.rs);
            const edgeR = perpRiverDist(ps - deckW * 0.5 * br.sn, pz + deckW * 0.5 * br.cs, c.rs);
            const edgeC = perpRiverDist(ps, pz, c.rs);
            if (Math.min(edgeL, edgeC, edgeR) > 24.5) continue;

            pushBox(ps, pz, segL + 0.30, 0.90, deckW, deckTop - 0.90, br.head, '#3a3e45', true);
            if (edgeC < 21.8 && !pointInOtherBridgeRoad(ps, pz, canalBridges, i, 2.0, 2.0)) {
                pushBox(ps, pz, segL * 0.52, 0.015, 0.32, deckTop + 0.004, br.head, '#d9d28a', false);
            }
        }

        // Exact-span Bridge Sidewalks & Guardrails joining flush into Corner Newel Posts at QUAY_RAIL_DIST
        for (const side of [-1, 1]) {
            const swOff = side * (deckW * 0.5 + 1.1);
            const rOff = side * (totalW * 0.5 - 0.22);

            const swIntervals = findBridgeQuayIntervals(br, swOff, c.rs, QUAY_WALL_DIST + 0.5);
            for (let iv = 0; iv < swIntervals.length; iv++) {
                const [uA, uB] = swIntervals[iv];
                const nS = Math.max(4, Math.ceil((uB - uA) / 3.0));
                const sL = (uB - uA) / nS;
                for (let k = 0; k < nS; k++) {
                    const u = uA + (k + 0.5) * sL;
                    const swS = br.ws + u * br.cs - swOff * br.sn;
                    const swZ = br.wz + u * br.sn + swOff * br.cs;
                    if (
                        Math.hypot(swS - c.sc, swZ - c.zc) > rimAllow ||
                        pointInOtherBridgeRoad(swS, swZ, canalBridges, i, 1.5, 1.8)
                    ) continue;
                    pushBox(swS, swZ, sL + 0.14, 1.02, 2.2, baseH - 0.80, br.head, '#b8bec7', true);
                }
            }

            const rIntervals = findBridgeQuayIntervals(br, rOff, c.rs, QUAY_RAIL_DIST);
            for (let iv = 0; iv < rIntervals.length; iv++) {
                const [uA, uB] = rIntervals[iv];
                const nR = Math.max(4, Math.ceil((uB - uA) / 2.6));
                const rL = (uB - uA) / nR;

                for (let k = 0; k < nR; k++) {
                    const u = uA + (k + 0.5) * rL;
                    const rS = br.ws + u * br.cs - rOff * br.sn;
                    const rZ = br.wz + u * br.sn + rOff * br.cs;
                    if (
                        Math.hypot(rS - c.sc, rZ - c.zc) > rimAllow ||
                        pointInOtherBridgeRoad(rS, rZ, canalBridges, i, 1.6, 2.25)
                    ) continue;
                    pushBox(rS, rZ, rL + 0.06, 0.92, 0.44, baseH + 0.22, br.head, '#cbd5e1', true);
                    pushBox(rS, rZ, rL + 0.06, 0.14, 0.52, baseH + 1.14, br.head, '#475569', false);
                }

                // Architectural Corner Newel Posts tying bridge guardrails & canal quay railings together
                for (const uEnd of [uA, uB]) {
                    const pS = br.ws + uEnd * br.cs - rOff * br.sn;
                    const pZ = br.wz + uEnd * br.sn + rOff * br.cs;
                    if (
                        Math.hypot(pS - c.sc, pZ - c.zc) > rimAllow ||
                        pointInOtherBridgeRoad(pS, pZ, canalBridges, i, 1.5, 2.15)
                    ) continue;
                    pushBox(pS, pZ, 0.68, 1.98, 0.68, baseH - 0.80, br.head, '#cbd5e1', true);
                    pushBox(pS, pZ, 0.78, 0.16, 0.78, baseH + 1.18, br.head, '#475569', false);
                }
            }
        }

        // Deeply anchored concrete bridge piers (-7.5 m) inside open river channel (deduplicated)
        const pierOffsets = br.spanLen > 62
            ? [-br.spanLen * 0.26, 0, br.spanLen * 0.26]
            : [-br.spanLen * 0.18, br.spanLen * 0.18];
        for (let p = 0; p < pierOffsets.length; p++) {
            const locX = pierOffsets[p];
            for (const side of [-1, 1]) {
                const lat = side * (deckW * 0.36);
                const ps = br.ws + locX * br.cs - lat * br.sn;
                const pz = br.wz + locX * br.sn + lat * br.cs;
                if (
                    Math.hypot(ps - c.sc, pz - c.zc) > terraceR - 4.0 ||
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
                pushBox(ps, pz, 2.4, pierH, 2.4, -7.5, br.head, '#8f98a6', true);
            }
        }

        // Bridge lamps seated strictly over the open canal span & clear of intersecting roadways
        for (const locX of [-br.spanLen * 0.22, br.spanLen * 0.22]) {
            const lat = deckW * 0.5 + 1.2;
            const ls = br.ws + locX * br.cs - lat * br.sn;
            const lz = br.wz + locX * br.sn + lat * br.cs;
            if (
                Math.hypot(ls - c.sc, lz - c.zc) < terraceR - 4.0 &&
                perpRiverDist(ls, lz, c.rs) < 20.0 &&
                !pointInOtherBridgeRoad(ls, lz, canalBridges, i, 2.5, 2.8)
            ) {
                lamps.push([ls, lz, baseH + 0.22]);
            }
        }
    }

    return canalBridges;
}