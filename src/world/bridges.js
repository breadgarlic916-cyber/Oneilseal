/**
 * Automatic 3D Highway River Bridges & Smooth Sloped Approach Embankments
 *
 * Spans every highway river crossing planned by `hydrologyPlan.js`:
 *  - Continuous, smooth sloped 3D concrete approach embankments & box-girder decks
 *    hugging `getHighwayElevation(sg, t)` strictly underneath the +0.14 m highway ribbon
 *    (zero horizontal stair-steps poking through the asphalt!)
 *  - Continuous smooth sloped concrete parapets, steel top rails & lane separator curbs
 *  - Bank abutments & deep river piers anchored down to -7.5 m in the carved riverbed
 *  - Full 3D box colliders for walking, hovering underneath, and driving loaded 53-ft semis across
 */

import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { riverS, segAt } from '../math.js';
import { DATUM, getHighwayElevation, renderedTerrainH } from './terrain.js';
import { getCityAssets, placeAt, mkInst } from './assets.js';

const RAMP_LEN = 58.0;

/**
 * Append a smooth, sloped 3D rectangular extrusion following highway segment `sg`
 * from `tStart` to `tEnd` across lateral offsets `[lat0, lat1]` and vertical bounds
 * `[yBotFn(t), yTopFn(t)]` into non-indexed triangle array `verts`.
 */
function appendSlopedBeam(verts, sg, tStart, tEnd, lat0, lat1, yBotFn, yTopFn, stepM = 4.0) {
    const R = CONFIG.RADIUS;
    const len = tEnd - tStart;
    if (len < 0.5) return;
    const n = Math.max(2, Math.ceil(len / stepM));

    const cylPt = (s, z, h) => {
        const th = sg.thv + s / R;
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
    for (let i = 0; i <= n; i++) {
        const t = tStart + (len * i) / n;
        const qL = segAt(sg, t, lat0);
        const qR = segAt(sg, t, lat1);
        const yb = yBotFn(t, qL, qR);
        const yt = yTopFn(t, qL, qR);
        rings.push([
            cylPt(qL[0], qL[1], yb), // 0: BL
            cylPt(qR[0], qR[1], yb), // 1: BR
            cylPt(qR[0], qR[1], yt), // 2: TR
            cylPt(qL[0], qL[1], yt)  // 3: TL
        ]);
    }

    for (let i = 0; i < n; i++) {
        const r0 = rings[i];
        const r1 = rings[i + 1];
        // Top (+UP), Bottom (-UP), Left (-L), Right (+L)
        pushQuad(r0[3], r0[2], r1[2], r1[3]);
        pushQuad(r0[0], r1[0], r1[1], r0[1]);
        pushQuad(r0[0], r0[3], r1[3], r1[0]);
        pushQuad(r0[1], r1[1], r1[2], r0[2]);
    }

    // Start cap (-T) and End cap (+T)
    const rStart = rings[0];
    const rEnd = rings[n];
    pushQuad(rStart[0], rStart[1], rStart[2], rStart[3]);
    pushQuad(rEnd[0], rEnd[3], rEnd[2], rEnd[1]);
}

function addExtrudedMesh(grp, verts, colorHex) {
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
    grp.add(new THREE.Mesh(geo, mat));
}

export function buildHighwayBridges(sg, grp, lamps, boxCols) {
    if (!sg.bridges || !sg.bridges.length) return;
    const A = getCityAssets();
    const V = sg.A ? sg.A.V : null;
    const hTer = (s, z) => (V ? renderedTerrainH(V, s, z) : DATUM.VALLEY_H);

    // Smooth sloped geometry vertex buckets (shared across all bridges on this segment)
    const fillVerts = [];
    const girderVerts = [];
    const parapetVerts = [];
    const railCapVerts = [];
    const curbVerts = [];

    // Vertical structural elements (abutments, pier caps, deep river piers)
    const boxes = [];
    const pushBox = (s, z, sx, sy, sz, yBase, head, col, collide = false) => {
        boxes.push([s, z, sx, sy, sz, yBase, head, col]);
        if (collide && boxCols) {
            boxCols.push(s, z, sx * 0.5, sz * 0.5, yBase, yBase + sy, Math.cos(head), Math.sin(head));
        }
    };

    for (let i = 0; i < sg.bridges.length; i++) {
        const br = sg.bridges[i];
        const spanHalf = br.spanLen * 0.5;
        const totalHalf = spanHalf + RAMP_LEN;
        const t0 = Math.max(4, br.t - totalHalf);
        const t1 = Math.min(sg.L - 4, br.t + totalHalf);
        const tSpan0 = Math.max(t0, br.t - spanHalf);
        const tSpan1 = Math.min(t1, br.t + spanHalf);
        if (t1 - t0 < 10) continue;

        // 1. Smooth Sloped Approach Embankment Fills (strictly below the +0.14 highway ribbon!)
        const embBotFn = (t, qL, qR) => {
            const qM = segAt(sg, t, 2.0);
            return Math.min(hTer(qL[0], qL[1]), hTer(qM[0], qM[1]), hTer(qR[0], qR[1])) - 1.25;
        };
        const embTopFn = (t) => getHighwayElevation(sg, t) + 0.02;

        if (tSpan0 - t0 > 1) {
            appendSlopedBeam(fillVerts, sg, t0, tSpan0 + 0.5, -12.0, 16.0, embBotFn, embTopFn, 4.0);
        }
        if (t1 - tSpan1 > 1) {
            appendSlopedBeam(fillVerts, sg, tSpan1 - 0.5, t1, -12.0, 16.0, embBotFn, embTopFn, 4.0);
        }

        // 2. Smooth Continuous Open-Span Box-Girder Deck (sits cleanly beneath the +0.14 road ribbon)
        appendSlopedBeam(
            girderVerts, sg, tSpan0, tSpan1, -12.05, 16.05,
            (t) => getHighwayElevation(sg, t) - 1.15,
            (t) => getHighwayElevation(sg, t) + 0.04,
            4.0
        );

        // 3. Smooth Sloped Concrete Parapets & Dark-Steel Top Rails (zero stair-steps!)
        const tRail0 = Math.min(tSpan0, t0 + 10);
        const tRail1 = Math.max(tSpan1, t1 - 10);
        const railHeightAt = (t) => {
            const rise = Math.max(0, getHighwayElevation(sg, t) - DATUM.VALLEY_H);
            const frac = Math.min(1, rise / Math.max(0.5, DATUM.BRIDGE_DECK_H - DATUM.VALLEY_H));
            return 0.34 + 0.68 * frac;
        };

        for (const [r0, r1] of [[-12.05, -11.55], [15.55, 16.05]]) {
            appendSlopedBeam(
                parapetVerts, sg, tRail0, tRail1, r0, r1,
                (t) => getHighwayElevation(sg, t) - 0.05,
                (t) => getHighwayElevation(sg, t) + 0.16 + railHeightAt(t),
                4.0
            );
            appendSlopedBeam(
                railCapVerts, sg, tRail0, tRail1, r0 - 0.04, r1 + 0.04,
                (t) => getHighwayElevation(sg, t) + 0.16 + railHeightAt(t),
                (t) => getHighwayElevation(sg, t) + 0.29 + railHeightAt(t),
                4.0
            );
        }

        // Smooth Pedestrian Sidewalk Separator Curb over the open river span
        appendSlopedBeam(
            curbVerts, sg, tSpan0, tSpan1, 11.75, 12.15,
            (t) => getHighwayElevation(sg, t) + 0.02,
            (t) => getHighwayElevation(sg, t) + 0.34,
            4.0
        );

        // 4. Invisible 3D Deck & Parapet Colliders for smooth driving & walking across the bridge
        if (boxCols) {
            const cSegs = Math.max(10, Math.ceil((t1 - t0) / 6.0));
            const cLen = (t1 - t0) / cSegs;
            for (let k = 0; k < cSegs; k++) {
                const t = t0 + (k + 0.5) * cLen;
                const deckY = getHighwayElevation(sg, t);
                const qC = segAt(sg, t, 2.0);
                const cs = Math.cos(qC[2]);
                const sn = Math.sin(qC[2]);
                boxCols.push(qC[0], qC[1], cLen * 0.55, 14.0, deckY - 1.15, deckY + 0.08, cs, sn);

                if (t >= tRail0 && t <= tRail1) {
                    const rh = railHeightAt(t);
                    for (const rl of [-11.8, 15.8]) {
                        const qR = segAt(sg, t, rl);
                        boxCols.push(qR[0], qR[1], cLen * 0.55, 0.32, deckY + 0.12, deckY + 0.28 + rh, cs, sn);
                    }
                }
            }
        }

        // 5. Heavy Concrete Bank Abutments cleanly underneath both ends of the open river span
        for (const endSign of [-1, 1]) {
            const tAb = Math.max(4, Math.min(sg.L - 4, br.t + endSign * (spanHalf - 1.4)));
            const deckY = getHighwayElevation(sg, tAb);
            const qAb = segAt(sg, tAb, 2.0);
            const abH = (deckY - 1.05) - (-7.5);
            pushBox(qAb[0], qAb[1], 4.2, abH, 27.6, -7.5, qAb[2], '#64748b', true);
        }

        // 6. Deep Concrete River Piers & Horizontal Pier Cap Beams anchored down to -7.5 m
        const pierTList = br.spanLen > 105
            ? [br.t - spanHalf * 0.48, br.t, br.t + spanHalf * 0.48]
            : [br.t - spanHalf * 0.34, br.t + spanHalf * 0.34];

        for (let p = 0; p < pierTList.length; p++) {
            const pt = pierTList[p];
            const deckY = getHighwayElevation(sg, pt);
            const qCap = segAt(sg, pt, 2.0);
            pushBox(qCap[0], qCap[1], 2.8, 0.85, 24.5, deckY - 1.92, qCap[2], '#94a3b8', true);

            for (const lat of [-7.0, 9.5]) {
                const qp = segAt(sg, pt, lat);
                const pierH = (deckY - 1.88) - (-7.5);
                pushBox(qp[0], qp[1], 2.5, pierH, 2.5, -7.5, qp[2], '#8f98a6', true);
            }
        }

        // 7. Bridge Street Lamps cleanly seated inside the parapets along the raised bridge deck
        for (let t = t0 + 22; t <= t1 - 18; t += 38) {
            const deckY = getHighwayElevation(sg, t);
            const lampY = deckY + 0.16;
            for (const lat of [-10.5, 14.3]) {
                const ql = segAt(sg, t, lat);
                if (Math.abs(ql[0] - riverS(ql[1], V ? V.rs : 0)) < 120) {
                    lamps.push([ql[0], ql[1], lampY]);
                }
            }
        }
    }

    addExtrudedMesh(grp, fillVerts, '#8a93a0');
    addExtrudedMesh(grp, girderVerts, '#7c8591');
    addExtrudedMesh(grp, parapetVerts, '#cbd5e1');
    addExtrudedMesh(grp, railCapVerts, '#475569');
    addExtrudedMesh(grp, curbVerts, '#94a3b8');

    if (boxes.length) {
        const mBr = mkInst(grp, A.box, A.rMat, boxes.length);
        boxes.forEach((b, i) => placeAt(mBr, i, sg.thv, b[0], b[1], b[5], b[2], b[3], b[4], b[6], b[7]));
    }
}