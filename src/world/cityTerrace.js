/**
 * Engineered +8.0 m City Terrace, Urban River Canal Quays, Stormwater Outfall Portals
 * and Automatic 3D City Street Bridges
 *
 * Keeps `cities.js` lean while delivering:
 *  1. Full-height concrete perimeter retaining walls & overlook parapets around `c.terraceR`
 *     (extending down to -7.5 m across the river canyon so zero hollow underside is ever visible)
 *  2. Full-height concrete Riverfront Quay Seawalls sealed seamlessly into Canal Portal Corner Piers
 *  3. Recessed +3.6 m Stormwater Outfall Portals embedded in quay seawalls AND cleanly daylighted
 *     out of the outer embankment slope (with culvert barrel, steel grates, wing walls & curved flume)
 *  4. Automatic segmented 3D City Street Bridges verified to land solidly on dry city terrace on
 *     BOTH banks (zero half-built dead-end bridges over water!) with exact Corner Newel Posts
 */

import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { riverS, corridorDist, segDist, sstep } from '../math.js';
import {
    DATUM,
    renderedTerrainH,
    getRiverSurfaceAt,
    getRiverBedAt,
    computeRiverBankProfile
} from './terrain.js';
import { riverHeadingAt } from './hydrologyPlan.js';
import { getCityAssets, placeAt, mkInst, mkLamps } from './assets.js';

const QUAY_WALL_DIST = 21.2;
const QUAY_RAIL_DIST = 20.5;

/**
 * Exact perpendicular Euclidean distance from world point (ws, wz) to the river centerline.
 * Uses 2-iteration closest-point projection onto riverS(z, rs) for < 1 cm accuracy on bends.
 */
function perpRiverDist(ws, wz, rs) {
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
 * river canal. Scans across the full river width (past `terraceR`) so crossings near the city
 * rim are never artificially split mid-river, and rejects any secondary bridge whose far landing
 * bank or skewed guardrail corners would fall outside the circular city terrace!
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

            // Suppress awkward lengthwise viaducts where a secondary street slices along the canal
            // at a very shallow angle (< 27 deg); keep the Main Highway Avenue and clean cross-bridges
            if (!isMainAve && (sinCross < 0.45 || rawLen > 92)) return;

            // Compute exact skew overhang so skewed bridges ALWAYS cover both outer corners of the
            // canal cutout on both banks (zero missing triangular road wedges)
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

            // Verify BOTH landing banks sit solidly on dry terrace inside the circular city rim!
            // If the far side of the river would land outside (or jam right into) the retaining wall,
            // skip the bridge so the street terminates cleanly at the continuous waterfront railing.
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

                // Also verify ALL 4 skewed sidewalk/guardrail landing corners land inside `terraceR - 3.5`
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

function pointInAnyBridge(ws, wz, bridges, padLen = 3, padW = 2.5) {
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
 * Append a continuous, smoothly sloped & curved 3D concrete beam following drainage channel points
 * `pts[kStart..kEnd]` along per-point lateral normals `(pt.nx, pt.nz)` and vertical bounds
 * `[yBotFn, yTopFn]` (non-indexed quads for crisp architectural concrete shading and zero stair-steps).
 */
function appendFlumeBeam(verts, pts, kStart, kEnd, thv, lat0, lat1, yBotFn, yTopFn) {
    const R = CONFIG.RADIUS;
    const cylPt = (s, z, h) => {
        const th = thv + s / R;
        const rr = R - h;
        return [Math.sin(th) * rr, -Math.cos(th) * rr, z];
    };
    const pushQuad = (a, b, c, d) => {
        verts.push(
            a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2],
            a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2]
        );
    };

    const rings = [];
    for (let k = kStart; k <= kEnd; k++) {
        const pt = pts[k];
        const sL = pt.s + pt.nx * lat0;
        const zL = pt.z + pt.nz * lat0;
        const sR = pt.s + pt.nx * lat1;
        const zR = pt.z + pt.nz * lat1;
        const yb = yBotFn(pt);
        const yt = yTopFn(pt);
        rings.push([
            cylPt(sL, zL, yb), // 0: BL
            cylPt(sR, zR, yb), // 1: BR
            cylPt(sR, zR, yt), // 2: TR
            cylPt(sL, zL, yt)  // 3: TL
        ]);
    }

    for (let i = 0; i < rings.length - 1; i++) {
        const r0 = rings[i];
        const r1 = rings[i + 1];
        pushQuad(r0[3], r0[2], r1[2], r1[3]);
        pushQuad(r0[0], r1[0], r1[1], r0[1]);
        pushQuad(r0[0], r0[3], r1[3], r1[0]);
        pushQuad(r0[1], r1[1], r1[2], r0[2]);
    }

    const rStart = rings[0];
    const rEnd = rings[rings.length - 1];
    pushQuad(rStart[0], rStart[1], rStart[2], rStart[3]);
    pushQuad(rEnd[0], rEnd[3], rEnd[2], rEnd[1]);
}

function addFlumeMesh(grp, verts, colorHex) {
    if (!verts.length) return;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({
        color: colorHex,
        roughness: 0.88,
        metalness: 0.06,
        side: THREE.DoubleSide
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    grp.add(mesh);
}

export function buildCityTerrace(c, grp, vxs, hys, boxCols, lamps) {
    const A = getCityAssets();
    const baseH = c.baseH || 0;
    const terraceR = c.terraceR || c.r * 1.20;

    const boxes = [];
    const placedPiers = [];
    const flumeFloorVerts = [];
    const flumeWallVerts = [];
    const flumeCapVerts = [];
    const pushBox = (s, z, sx, sy, sz, yBase, head, col, collide = false) => {
        boxes.push([s, z, sx, sy, sz, yBase, head, col]);
        if (collide) {
            boxCols.push(s, z, sx * 0.5, sz * 0.5, yBase, yBase + sy, Math.cos(head), Math.sin(head));
        }
    };

    // 1. Detect all valid bank-to-bank 3D City Street Bridges across any river canal inside this city
    const canalBridges = detectCityCanalBridges(c, vxs, hys, terraceR);

    // 2. Build 3D City Street Bridges (skew-complete decks, exact quay-joined guardrails & Corner Newel Posts)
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

            // Only emit asphalt segments that touch or approach the canal cutout
            const edgeL = perpRiverDist(ps + deckW * 0.5 * br.sn, pz - deckW * 0.5 * br.cs, c.rs);
            const edgeR = perpRiverDist(ps - deckW * 0.5 * br.sn, pz + deckW * 0.5 * br.cs, c.rs);
            const edgeC = perpRiverDist(ps, pz, c.rs);
            if (Math.min(edgeL, edgeC, edgeR) > 24.5) continue;

            pushBox(ps, pz, segL + 0.30, 0.90, deckW, deckTop - 0.90, br.head, '#3a3e45', true);
            if (edgeC < 21.8 && !pointInOtherBridgeRoad(ps, pz, canalBridges, i, 2.0, 2.0)) {
                pushBox(ps, pz, segL * 0.52, 0.015, 0.32, deckTop + 0.004, br.head, '#d9d28a', false);
            }
        }

        // Exact-span Bridge Sidewalks & Guardrails joining flush into Corner Newel Posts at QUAY_RAIL_DIST (20.50 m)
        for (const side of [-1, 1]) {
            const swOff = side * (deckW * 0.5 + 1.1);
            const rOff = side * (totalW * 0.5 - 0.22); // deckW * 0.5 + 1.98

            // Sidewalk extends cleanly to QUAY_WALL_DIST + 0.5 (21.7 m) so it seats solidly onto the quay cap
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

            // Guardrail terminates at the EXACT millimeter of the 20.50 m quay railing line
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

                // Architectural Corner Newel Posts tying bridge guardrails & canal quay railings cleanly together!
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

        // Concrete bridge piers anchored deeply (-7.5 m) inside open river channel (deduplicated at intersections)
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

    // 3. Urban River Canal: Concrete Quay Seawalls (sealed right to terraceR), Exact-Trimmed Railings & Storm Outfalls
    c.canalOutfalls = [];
    c.embankmentOutfalls = [];
    const rivMidDist = Math.abs(c.sc - riverS(c.zc, c.rs));
    if (rivMidDist < terraceR + 240) {
        const zMin = c.zc - terraceR - 42;
        const zMax = c.zc + terraceR + 42;
        let outfallDistAccum = 60;
        let lampDistAccum = 18;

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

                // Trim boundary quay wall boxes cleanly so they reach EXACTLY to terraceR without jutting past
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

                // Dark submerged lower quay wall (-7.5 m -> -0.4 m)
                pushBox(wS, wZ, wLen, 7.1, 2.4, -7.5, rHead, '#475569', true);

                // Upper quay wall: stops cleanly UNDER bridge decks (baseH - 0.80) as an abutment;
                // otherwise flush below city decal (baseH + 0.04)
                const upperTop = atBridge ? (baseH - 0.80) : (baseH + 0.04);
                const upperH = Math.max(0.25, upperTop - (-0.4));
                pushBox(wS, wZ, wLen, upperH, 2.2, -0.4, rHead, '#94a3b8', true);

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

                // Exact-trimmed waterfront safety railings: binary-clipped right into every bridge's
                // Corner Newel Post (zero open gap AND zero overlapping '+' rail collision!)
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
                    pushBox(rrS, rrZ, segLen + 0.10, 0.92, 0.36, baseH + 0.08, rHead, '#cbd5e1', true);
                    pushBox(rrS, rrZ, segLen + 0.10, 0.14, 0.44, baseH + 1.00, rHead, '#475569', false);
                }
            }
        }
    }

    // 4. Full-Height Perimeter Retaining Wall & Overlook Parapet around `terraceR`
    //    Seals the entire underside down to -7.5 m near the river canyon and trims cleanly to Canal Portal Corner Piers!
    if (baseH > DATUM.VALLEY_H + 0.5) {
        const trailEnd = c.V && c.V.path ? c.V.path[c.V.path.length - 1] : null;
        const nSegs = Math.max(140, Math.round((2 * Math.PI * terraceR) / 9));
        const dAng = (2 * Math.PI) / nSegs;
        const hwGateAng = 16.0 / terraceR; // Exact 32 m gateway for 24 m highway + 4 m sidewalk
        const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

        // Exact angular crossing where Valley 0's Spawn Trail enters this city's terrace rim
        let trailGateAng = null;
        const trailGateHalfAng = 6.2 / terraceR; // Wide 12.4 m unobstructed pedestrian promenade gateway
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

        for (let k = 0; k < nSegs; k++) {
            const ang0 = k * dAng;
            const ang1 = (k + 1) * dAng;
            const midAng = (ang0 + ang1) * 0.5;

            // Leave exact open gateways for main highway avenue (c.a and c.a + PI)
            const dA1 = Math.abs(angDiff(midAng, c.a));
            const dA2 = Math.abs(angDiff(midAng, c.a + Math.PI));
            if (dA1 < hwGateAng || dA2 < hwGateAng) continue;

            // Check both endpoints against the exact 21.2 m perpendicular quay wall line
            const d0 = rvAtAng(ang0);
            const dm = rvAtAng(midAng);
            const d1 = rvAtAng(ang1);
            if (d0 < QUAY_WALL_DIST && dm < QUAY_WALL_DIST && d1 < QUAY_WALL_DIST) continue;

            let aStart = ang0;
            let aEnd = ang1;
            let portalCornerAng = null;

            // Exact angular clip against the Spawn Trail pedestrian gateway (zero overhanging wall!)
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
                let lo = ang0;
                let hi = ang1;
                for (let it = 0; it < 7; it++) {
                    const m = (lo + hi) * 0.5;
                    if (rvAtAng(m) < QUAY_WALL_DIST) lo = m; else hi = m;
                }
                aStart = Math.max(aStart, hi);
                portalCornerAng = hi;
            } else if (d0 >= QUAY_WALL_DIST && d1 < QUAY_WALL_DIST) {
                let lo = ang0;
                let hi = ang1;
                for (let it = 0; it < 7; it++) {
                    const m = (lo + hi) * 0.5;
                    if (rvAtAng(m) >= QUAY_WALL_DIST) lo = m; else hi = m;
                }
                aEnd = Math.min(aEnd, lo);
                portalCornerAng = lo;
            }

            // Place a heavy Canal Portal Corner Pier right where the perimeter wall meets the quay seawall!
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

            // Top safety parapet + dark steel cap rail
            pushBox(ps, pz, chordLen, 0.96, 0.45, baseH + 0.12, wallHead, '#cbd5e1', true);
            pushBox(ps, pz, chordLen, 0.12, 0.52, baseH + 1.08, wallHead, '#475569', false);

            const nearTrailGate = trailGateAng !== null && Math.abs(angDiff(cAng, trailGateAng)) < trailGateHalfAng + 4.0 / terraceR;
            if (k % 6 === 0 && minRivD > 24.5 && !nearTrailGate) {
                const bs = c.sc + Math.cos(cAng) * (terraceR + 0.7);
                const bz = c.zc + Math.sin(cAng) * (terraceR + 0.7);
                const bBot = minRivD < 68 ? -0.4 : (baseH - 1.0);
                pushBox(bs, bz, 1.8, (baseH + 1.0) - bBot, 1.2, bBot, wallHead, '#64748b', false);
            }
        }

        // Cities that already have a river canal passing through them drain directly into the canal;
        // omit outer-embankment storm drains & exterior drainage channels on all canal cities.
        let hasUrbanCanal = c.canalOutfalls.length > 0;
        if (!hasUrbanCanal) {
            for (let zTest = c.zc - terraceR; zTest <= c.zc + terraceR; zTest += 16) {
                const rsTest = riverS(zTest, c.rs);
                if (Math.hypot(rsTest - c.sc, zTest - c.zc) < terraceR + 22) {
                    hasUrbanCanal = true;
                    break;
                }
            }
        }

        // 5. Daylighted Outer-Embankment Stormwater Outfall Headwalls (inland non-canal cities only)
        if (!hasUrbanCanal && c.outfalls && c.outfalls.length && c.V) {
            const fH = DATUM.STORM_TUNNEL_FLOOR_H; // +3.6 m
            const rH = DATUM.STORM_TUNNEL_ROOF_H;  // +6.8 m
            const tunnelH = rH - fH;               // 3.2 m

            for (let i = 0; i < c.outfalls.length; i++) {
                const ofp = c.outfalls[i];
                const dx = Math.cos(ofp.outAngle);
                const dz = Math.sin(ofp.outAngle);
                const head = ofp.outAngle + Math.PI * 0.5;
                const tX = Math.cos(head);
                const tZ = Math.sin(head);

                let faceR = terraceR + DATUM.CITY_SHELF_PAD + DATUM.CITY_SLOPE_LEN * 0.62;
                for (let rTest = terraceR + 36; rTest <= terraceR + 128; rTest += 4) {
                    const ts = c.sc + dx * rTest;
                    const tz = c.zc + dz * rTest;
                    if (renderedTerrainH(c.V, ts, tz) <= fH - 0.25) {
                        faceR = rTest;
                        break;
                    }
                }

                const faceS = c.sc + dx * faceR;
                const faceZ = c.zc + dz * faceR;
                if (trailEnd && Math.hypot(faceS - trailEnd[0], faceZ - trailEnd[1]) < 34) continue;

                const barrelLen = Math.max(10.0, faceR - terraceR + 2.0);
                const barrelS = faceS - dx * (barrelLen * 0.5 - 0.3);
                const barrelZ = faceZ - dz * (barrelLen * 0.5 - 0.3);
                pushBox(barrelS, barrelZ, 6.4, tunnelH + 1.0, barrelLen, fH - 0.45, head, '#94a3b8', true);

                // Horizontal box-girder connector beam tying the storm drain headwall cleanly back to the city terrace wall
                const beamSpan = Math.max(2.0, faceR - terraceR);
                const beamMidR = terraceR + beamSpan * 0.5;
                for (const side of [-1, 1]) {
                    const bS = c.sc + dx * beamMidR + tX * (side * 2.35);
                    const bZ = c.zc + dz * beamMidR + tZ * (side * 2.35);
                    pushBox(bS, bZ, 0.72, 0.82, beamSpan + 0.6, fH - 0.35, head, '#7c8591', true);
                }

                // Vertical concrete support columns & footings under the headwall & barrel
                const colFootBase = -7.5;
                for (const side of [-1, 1]) {
                    const fColS = faceS + dx * 0.15 + tX * (side * 3.15);
                    const fColZ = faceZ + dz * 0.15 + tZ * (side * 3.15);
                    pushBox(fColS, fColZ, 0.95, (fH - 0.45) - colFootBase, 0.95, colFootBase, head, '#64748b', true);

                    const mColS = faceS - dx * Math.min(4.8, barrelLen * 0.55) + tX * (side * 2.75);
                    const mColZ = faceZ - dz * Math.min(4.8, barrelLen * 0.55) + tZ * (side * 2.75);
                    const mTer = renderedTerrainH(c.V, mColS, mColZ);
                    const mBot = mTer < DATUM.VALLEY_H - 0.6 ? colFootBase : Math.min(fH - 0.45, mTer - 1.2);
                    pushBox(mColS, mColZ, 0.85, (fH - 0.45) - mBot, 0.85, mBot, head, '#64748b', true);
                }

                pushBox(faceS, faceZ, 7.4, 0.65, 0.9, rH + 0.05, head, '#cbd5e1', true);
                pushBox(faceS + tX * 2.72, faceZ + tZ * 2.72, 1.4, tunnelH + 0.6, 0.9, fH - 0.45, head, '#cbd5e1', true);
                pushBox(faceS - tX * 2.72, faceZ - tZ * 2.72, 1.4, tunnelH + 0.6, 0.9, fH - 0.45, head, '#cbd5e1', true);

                const mouthS = faceS + dx * 0.22;
                const mouthZ = faceZ + dz * 0.22;
                pushBox(mouthS, mouthZ, 4.04, tunnelH, 0.45, fH, head, '#0f172a', false);
                for (let gx = -1.44; gx <= 1.45; gx += 0.72) {
                    const bs = mouthS + tX * gx + dx * 0.24;
                    const bz = mouthZ + tZ * gx + dz * 0.24;
                    pushBox(bs, bz, 0.10, tunnelH, 0.12, fH, head, '#64748b', false);
                }

                // Cast-in-place splash apron & stepped wing walls aligned dead-flush to the +-2.28 m flume walls
                const apronLen = 4.8;
                const apronS = faceS + dx * (apronLen * 0.5);
                const apronZ = faceZ + dz * (apronLen * 0.5);
                const apronTer = renderedTerrainH(c.V, apronS, apronZ);
                const apronBase = apronTer < DATUM.VALLEY_H - 0.6
                    ? colFootBase
                    : Math.min(fH - 0.72, apronTer - 1.2);
                pushBox(apronS, apronZ, 5.08, fH - apronBase, apronLen, apronBase, head, '#5c6470', true);
                for (const side of [-1, 1]) {
                    const w1S = faceS + dx * 1.05 + tX * (side * 2.28);
                    const w1Z = faceZ + dz * 1.05 + tZ * (side * 2.28);
                    pushBox(w1S, w1Z, 0.52, 1.55, 2.1, fH, head, '#cbd5e1', true);
                    pushBox(w1S, w1Z, 0.60, 0.10, 2.14, fH + 1.55, head, '#64748b', false);
                    const w2S = faceS + dx * 3.4 + tX * (side * 2.28);
                    const w2Z = faceZ + dz * 3.4 + tZ * (side * 2.28);
                    pushBox(w2S, w2Z, 0.52, 0.64, 2.8, fH, head, '#aeb6c2', true);
                    pushBox(w2S, w2Z, 0.60, 0.08, 2.84, fH + 0.64, head, '#64748b', false);
                }

                const dropEndS = faceS + dx * 6.4;
                const dropEndZ = faceZ + dz * 6.4;
                const dropEndTer = renderedTerrainH(c.V, dropEndS, dropEndZ);

                // 6. Smooth Curved Downhill Concrete Stormwater Flume (Hermite Spline + Ground-Clearance Check)
                const pStartS = faceS + dx * (apronLen - 0.02);
                const pStartZ = faceZ + dz * (apronLen - 0.02);
                let zRiv = Math.max(-15940, Math.min(15940, pStartZ));
                for (let it = 0; it < 3; it++) {
                    const dsr = pStartS - riverS(zRiv, c.rs);
                    const slp = (riverS(zRiv + 6, c.rs) - riverS(zRiv - 6, c.rs)) / 12;
                    zRiv = Math.max(-15940, Math.min(15940, zRiv + (dsr * slp + (pStartZ - zRiv)) / (slp * slp + 1)));
                }
                const sRivC = riverS(zRiv, c.rs);
                const vToStartS = pStartS - sRivC;
                const vToStartZ = pStartZ - zRiv;
                const distToRiv = Math.hypot(vToStartS, vToStartZ);
                const endDirS = -vToStartS / Math.max(1, distToRiv);
                const endDirZ = -vToStartZ / Math.max(1, distToRiv);
                const dirDot = dx * endDirS + dz * endDirZ;

                let channelData = null;
                if (distToRiv > 26.0 && distToRiv < 1250.0 && dirDot > 0.12) {
                    const pEndS = sRivC - endDirS * 22.8;
                    const pEndZ = zRiv - endDirZ * 22.8;
                    const chordLen = Math.hypot(pEndS - pStartS, pEndZ - pStartZ);
                    const endSurfH = getRiverSurfaceAt(c.V, pEndZ);
                    const endBedH = getRiverBedAt(c.V, pEndZ);

                    const tanScale = Math.min(chordLen * 0.44, 88.0);
                    const hermiteAt = (u) => {
                        const u2 = u * u;
                        const u3 = u2 * u;
                        const h00 = 2 * u3 - 3 * u2 + 1;
                        const h10 = u3 - 2 * u2 + u;
                        const h01 = -2 * u3 + 3 * u2;
                        const h11 = u3 - u2;
                        return [
                            h00 * pStartS + h10 * (dx * tanScale) + h01 * pEndS + h11 * (endDirS * tanScale),
                            h00 * pStartZ + h10 * (dz * tanScale) + h01 * pEndZ + h11 * (endDirZ * tanScale)
                        ];
                    };

                    const exactSurfaceAt = (ps, pz) => {
                        const th = renderedTerrainH(c.V, ps, pz);
                        const dR = perpRiverDist(ps, pz, c.rs);
                        if (dR >= 94.0) return th;
                        const bankTopH = Math.max(DATUM.VALLEY_H, th);
                        if (dR >= 79.0) return Math.max(th, bankTopH + 0.055);
                        const bH = getRiverBedAt(c.V, pz);
                        const sH = getRiverSurfaceAt(c.V, pz);
                        const prof = computeRiverBankProfile(dR, bH, sH, bankTopH, 0) + (dR >= 54.0 ? 0.04 : 0);
                        return Math.max(th, prof);
                    };

                    const isBlockedForOpenFlume = (ps, pz) => {
                        if (corridorDist(c.V, ps, pz) < 24) return true;
                        if (c.V.dcs && c.V.dcs.some(dc => Math.hypot(ps - dc.s, pz - dc.z) < 108)) return true;
                        if (c.V.farms && c.V.farms.some(fm => Math.hypot(ps - fm.s, pz - fm.z) < 118)) return true;
                        if (c.V.stops && c.V.stops.some(st => Math.hypot(ps - st.s, pz - st.z) < 88)) return true;
                        if (c.V.cs && c.V.cs.some(oc => oc !== c && Math.hypot(ps - oc.sc, pz - oc.zc) < (oc.terraceR || oc.r * 1.2) + 24)) return true;
                        if (c.V.lakes && c.V.lakes.some(lk => Math.hypot(ps - lk.s, pz - lk.z) < lk.r * 1.08)) return true;
                        if (c.V.v === 0 && Math.hypot(ps, pz - 26) < 42) return true;
                        if (c.V.pathC) {
                            for (let pi = 0; pi < c.V.pathC.length - 1; pi++) {
                                if (segDist(ps, pz, c.V.pathC[pi][0], c.V.pathC[pi][1], c.V.pathC[pi + 1][0], c.V.pathC[pi + 1][1]) < 9) {
                                    return true;
                                }
                            }
                        }
                        return false;
                    };

                    const nSteps = Math.max(8, Math.ceil(chordLen / 4.2));
                    const rawPts = [];
                    let totalLen = 0;
                    for (let k = 0; k <= nSteps; k++) {
                        const [ps, pz] = hermiteAt(k / nSteps);
                        if (k > 0) {
                            totalLen += Math.hypot(ps - rawPts[k - 1].s, pz - rawPts[k - 1].z);
                        }
                        rawPts.push({ s: ps, z: pz, cum: totalLen });
                    }

                    const crestDist = Math.max(10.0, totalLen - 32.0);
                    const pts = [];

                    for (let k = 0; k <= nSteps; k++) {
                        const cur = rawPts[k];
                        let tx, tz;
                        if (k === 0) {
                            tx = dx;
                            tz = dz;
                        } else if (k === nSteps) {
                            tx = endDirS;
                            tz = endDirZ;
                        } else {
                            const prev = rawPts[k - 1];
                            const next = rawPts[k + 1];
                            const dl = Math.hypot(next.s - prev.s, next.z - prev.z) || 1;
                            tx = (next.s - prev.s) / dl;
                            tz = (next.z - prev.z) / dl;
                        }
                        const nx = -tz;
                        const nz = tx;
                        const ptHead = Math.atan2(tz, tx);

                        const dRiv = perpRiverDist(cur.s, cur.z, c.rs);
                        const surfC = exactSurfaceAt(cur.s, cur.z);
                        const surfL = exactSurfaceAt(cur.s + nx * 2.15, cur.z + nz * 2.15);
                        const surfR = exactSurfaceAt(cur.s - nx * 2.15, cur.z - nz * 2.15);
                        const groundMax = Math.max(surfC, surfL, surfR);

                        const uFlat = Math.min(1, cur.cum / crestDist);
                        const yFlat = (fH - 0.04) + ((DATUM.VALLEY_H + 0.24) - (fH - 0.04)) * uFlat;
                        let yBed = yFlat;

                        if (dRiv < 54.0) {
                            const bankProfile = computeRiverBankProfile(dRiv, endBedH, endSurfH, yFlat, 0);
                            const proudLift = 0.16 * sstep(24.0, 31.0, dRiv);
                            const mouthDip = 0.16 * (1 - sstep(22.6, 25.4, dRiv));
                            yBed = Math.max(bankProfile, groundMax) + proudLift - mouthDip;
                        }

                        if (k > 0 && yBed > pts[k - 1].y) {
                            yBed = pts[k - 1].y;
                        }

                        const terrainClipsFloor = k > 0 && dRiv >= 25.5 && groundMax > yBed - 0.01;
                        pts.push({
                            s: cur.s,
                            z: cur.z,
                            y: yBed,
                            nx,
                            nz,
                            head: ptHead,
                            covered: k > 0 && (isBlockedForOpenFlume(cur.s, cur.z) || terrainClipsFloor)
                        });
                    }

                    for (let k = 1; k < nSteps; k++) {
                        if (!pts[k].covered && pts[k - 1].covered && pts[k + 1].covered) {
                            pts[k].covered = true;
                        }
                    }

                    let runStart = -1;
                    const emitOpenRun = (kA, kB) => {
                        if (kB <= kA) return;
                        appendFlumeBeam(
                            flumeFloorVerts, pts, kA, kB, c.thv,
                            -2.10, 2.10,
                            (pt) => pt.y - 0.72,
                            (pt) => pt.y + 0.04
                        );
                        for (const [w0, w1] of [[-2.54, -2.02], [2.02, 2.54]]) {
                            appendFlumeBeam(
                                flumeWallVerts, pts, kA, kB, c.thv,
                                w0, w1,
                                (pt) => pt.y - 0.72,
                                (pt) => pt.y + 0.68
                            );
                            appendFlumeBeam(
                                flumeCapVerts, pts, kA, kB, c.thv,
                                w0 - 0.04, w1 + 0.04,
                                (pt) => pt.y + 0.68,
                                (pt) => pt.y + 0.76
                            );
                        }
                        for (let k = kA; k < kB; k++) {
                            const a = pts[k];
                            const b = pts[k + 1];
                            const ms = (a.s + b.s) * 0.5;
                            const mz = (a.z + b.z) * 0.5;
                            const my = (a.y + b.y) * 0.5;
                            const segL = Math.hypot(b.s - a.s, b.z - a.z);
                            const sHead = Math.atan2(b.z - a.z, b.s - a.s);
                            const sCos = Math.cos(sHead);
                            const sSin = Math.sin(sHead);
                            const sNx = -sSin;
                            const sNz = sCos;
                            for (const side of [-1, 1]) {
                                boxCols.push(
                                    ms + sNx * (side * 2.28),
                                    mz + sNz * (side * 2.28),
                                    segL * 0.55,
                                    0.28,
                                    my - 0.5,
                                    my + 0.76,
                                    sCos,
                                    sSin
                                );
                            }
                        }
                    };

                    for (let k = 0; k <= nSteps; k++) {
                        if (!pts[k].covered) {
                            if (runStart < 0) runStart = k;
                        } else if (runStart >= 0) {
                            emitOpenRun(runStart, k - 1);
                            runStart = -1;
                        }
                    }
                    if (runStart >= 0) emitOpenRun(runStart, nSteps);

                    for (let k = 0; k < nSteps; k++) {
                        const a = pts[k];
                        const b = pts[k + 1];
                        if (a.covered !== b.covered) {
                            const p = a.covered ? b : a;
                            pushBox(p.s, p.z, 0.90, 1.35, 5.2, p.y - 0.35, p.head, '#cbd5e1', true);
                            pushBox(p.s, p.z, 1.00, 0.74, 3.85, p.y + 0.04, p.head, '#0f172a', false);
                        }
                    }

                    const lastP = pts[nSteps];
                    channelData = {
                        pts,
                        head: lastP.head,
                        width: 3.92,
                        endS: lastP.s,
                        endZ: lastP.z,
                        endY: endSurfH
                    };
                }

                c.embankmentOutfalls.push({
                    s: mouthS,
                    z: mouthZ,
                    outDx: dx,
                    outDz: dz,
                    head: ofp.outAngle,
                    floorH: fH,
                    dropH: channelData ? 0.04 : Math.max(0.8, fH - Math.max(-2.5, dropEndTer)),
                    channel: channelData
                });
            }
        }
    }

    addFlumeMesh(grp, flumeFloorVerts, '#5c6470');
    addFlumeMesh(grp, flumeWallVerts, '#aeb6c2');
    addFlumeMesh(grp, flumeCapVerts, '#64748b');

    const mTerrace = mkInst(grp, A.box, A.rMat, boxes.length);
    boxes.forEach((b, i) => placeAt(mTerrace, i, c.thv, b[0], b[1], b[5], b[2], b[3], b[4], b[6], b[7]));
    mkLamps(grp, c.thv, lamps, baseH);
}