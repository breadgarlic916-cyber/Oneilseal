/**
 * Highway EV SuperStop Rest Area — Slip Ramps, 3-Bay Semi Megacharger Canopy,
 * Outdoor Hoverbike Inductive Recharge Station & Walk-In Convenience Store Shell
 *
 * Extracted from `src/world/facilities.js` so highway rest-area geometry stays compact
 * and modular alongside the walk-in interior in `src/world/interiors/evConvenienceStore.js`.
 */

import * as THREE from 'three';
import { CONFIG } from '../../config.js';
import { facToWorld, segAt } from '../../math.js';
import { renderedTerrainH } from '../terrain.js';
import { getCityAssets, placeAt, positionOnCylinder, mkInst, addTrees } from '../assets.js';
import { createParkChargerGroup } from '../cityBlocks/parkChargers.js';

/**
 * Build an elevation-following curved cylindrical ribbon along highway segment `sg`
 * where lateral offsets `lat0Fn(u)` / `lat1Fn(u)` vary smoothly with progress `u in [0, 1]`.
 */
export function buildCurvedApronRibbon(grp, sg, tStart, tEnd, lat0Fn, lat1Fn, mat, vScale = 16, yOff = 0.14) {
    const R = CONFIG.RADIUS;
    const V = sg.A ? sg.A.V : null;
    const t0 = Math.max(0, Math.min(sg.L, tStart));
    const t1 = Math.max(0, Math.min(sg.L, tEnd));
    const len = t1 - t0;
    if (len < 1) return;

    const steps = Math.max(8, Math.ceil(len / 3));
    const P = [];
    const Nm = [];
    const UV = [];
    const IDX = [];

    for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const t = t0 + len * u;
        const l0 = lat0Fn(u);
        const l1 = lat1Fn(u);
        const q0 = segAt(sg, t, l0);
        const q1 = segAt(sg, t, l1);
        const qM = segAt(sg, t, (l0 + l1) * 0.5);
        const baseH = V
            ? Math.max(
                renderedTerrainH(V, q0[0], q0[1]),
                renderedTerrainH(V, qM[0], qM[1]),
                renderedTerrainH(V, q1[0], q1[1])
            )
            : 0;
        const rr = R - (baseH + yOff);

        [q0, q1].forEach((q, k) => {
            const th = sg.thv + q[0] / R;
            P.push(Math.sin(th) * rr, -Math.cos(th) * rr, q[1]);
            Nm.push(-Math.sin(th), Math.cos(th), 0);
            UV.push(k, (t - t0) / vScale);
        });
        if (i > 0) {
            const a = (i - 1) * 2;
            IDX.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(Nm, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
    geo.setIndex(IDX);
    grp.add(new THREE.Mesh(geo, mat));
}

export function buildEVStop(st, grp, lamps, boxCols, sg, segInteriors, hoverbikeChargers) {
    const A = getCityAssets();
    const bH = st.baseH || 0;
    const boxes = [];
    const glows = [];
    const trees = [];

    const putB = (lx, lz, sx, sy, sz, bs, col) => {
        const w = facToWorld(st, lx, lz);
        boxes.push([w[0], w[1], sx, sy, sz, bH + bs, st.head, col]);
    };
    const putG = (lx, lz, sx, sy, sz, bs) => {
        const w = facToWorld(st, lx, lz);
        glows.push([w[0], w[1], sx, sy, sz, bH + bs, st.head]);
    };

    const sCurve = u => u * u * (3 - 2 * u);
    const tC = st.t;

    // 1. 3-Stage Interstate EV Rest Area Slip Ramps (Deceleration Taper -> S-Curve -> Plaza Fan-Out)
    buildCurvedApronRibbon(
        grp, sg, tC - 175, tC - 135,
        () => -7.8,
        u => -8.0 - 12.0 * sCurve(u),
        A.apronMat, 14, 0.156
    );
    buildCurvedApronRibbon(
        grp, sg, tC - 157, tC - 135,
        u => -12.0 - 8.0 * sCurve(u),
        u => -12.0 - 8.0 * sCurve(u) - 1.25 * sCurve(u),
        A.padMat, 6, 0.164
    );

    const slipIn = u => -7.8 - 19.2 * sCurve(u);
    const slipOut = u => -20.0 - 20.0 * sCurve(u);
    buildCurvedApronRibbon(grp, sg, tC - 135, tC - 82, slipIn, slipOut, A.apronMat, 14, 0.156);
    buildCurvedApronRibbon(grp, sg, tC - 135, tC - 82, slipOut, u => slipOut(u) - 1.25, A.padMat, 6, 0.164);
    buildCurvedApronRibbon(
        grp, sg, tC - 118, tC - 82,
        u => {
            const p = (17 + 36 * u) / 53;
            return slipIn(p) + 1.15 * sCurve(u);
        },
        u => {
            const p = (17 + 36 * u) / 53;
            return slipIn(p);
        },
        A.padMat, 6, 0.164
    );

    const fanIn = u => -27.0 + 2.0 * sCurve(u);
    const fanOut = u => -40.0 - 16.0 * sCurve(u);
    buildCurvedApronRibbon(grp, sg, tC - 82, tC - 56, fanIn, fanOut, A.apronMat, 14, 0.156);
    buildCurvedApronRibbon(grp, sg, tC - 82, tC - 56, fanOut, u => fanOut(u) - 1.35, A.padMat, 6, 0.164);
    buildCurvedApronRibbon(grp, sg, tC - 82, tC - 56, u => fanIn(u) + 1.15, fanIn, A.padMat, 6, 0.164);

    // Main pull-through charging plaza + highway-side curb + spacious convenience store walkway apron
    buildCurvedApronRibbon(grp, sg, tC - 56, tC + 56, () => -25.0, () => -56.0, A.apronMat, 14, 0.156);
    buildCurvedApronRibbon(grp, sg, tC - 56, tC + 56, () => -23.85, () => -25.0, A.padMat, 6, 0.164);
    buildCurvedApronRibbon(grp, sg, tC - 56, tC + 56, () => -56.0, () => -57.35, A.padMat, 6, 0.164);
    buildCurvedApronRibbon(grp, sg, tC - 44, tC + 44, () => -56.0, () => -77.0, A.padMat, 6, 0.164);

    // Exit Acceleration Slip Ramp (mirror of entry)
    buildCurvedApronRibbon(grp, sg, tC + 56, tC + 82, u => fanIn(1 - u), u => fanOut(1 - u), A.apronMat, 14, 0.156);
    buildCurvedApronRibbon(grp, sg, tC + 56, tC + 82, u => fanOut(1 - u), u => fanOut(1 - u) - 1.35, A.padMat, 6, 0.164);
    buildCurvedApronRibbon(grp, sg, tC + 56, tC + 82, u => fanIn(1 - u) + 1.15, u => fanIn(1 - u), A.padMat, 6, 0.164);

    buildCurvedApronRibbon(grp, sg, tC + 82, tC + 135, u => slipIn(1 - u), u => slipOut(1 - u), A.apronMat, 14, 0.156);
    buildCurvedApronRibbon(grp, sg, tC + 82, tC + 135, u => slipOut(1 - u), u => slipOut(1 - u) - 1.25, A.padMat, 6, 0.164);
    buildCurvedApronRibbon(
        grp, sg, tC + 82, tC + 118,
        u => {
            const p = (17 + 36 * (1 - u)) / 53;
            return slipIn(p) + 1.15 * sCurve(1 - u);
        },
        u => {
            const p = (17 + 36 * (1 - u)) / 53;
            return slipIn(p);
        },
        A.padMat, 6, 0.164
    );

    buildCurvedApronRibbon(
        grp, sg, tC + 135, tC + 175,
        () => -7.8,
        u => -8.0 - 12.0 * sCurve(1 - u),
        A.apronMat, 14, 0.156
    );
    buildCurvedApronRibbon(
        grp, sg, tC + 135, tC + 157,
        u => -12.0 - 8.0 * sCurve(1 - u),
        u => -12.0 - 8.0 * sCurve(1 - u) - 1.25 * sCurve(1 - u),
        A.padMat, 6, 0.164
    );

    // 2. 3-Bay Electric Semi Megacharger Canopy & Islands
    putB(0, 0, 44, 0.9, 32, 7.6, '#0f172a');
    putG(0, 0, 45, 0.4, 32.6, 7.2);
    for (const cx of [-19, 19]) {
        for (const cz of [-14.2, -4.75, 4.75, 14.2]) {
            putB(cx, cz, 1.0, 7.6, 1.0, 0.16, '#94a3b8');
        }
    }

    for (const lz of [9.5, 0, -9.5]) {
        putB(0, lz, 32, 0.08, 4.8, 0.16, '#0284c7');
        putB(0, lz, 30.5, 0.10, 4.0, 0.16, '#1e293b');
    }
    for (const iz of [-4.75, 4.75, -14.2]) {
        putB(0, iz, 28, 0.28, 1.6, 0.16, '#cbd5e1');
        for (const cx of [-9, 9]) {
            putB(cx, iz, 1.4, 2.8, 1.1, 0.44, '#e2e8f0');
            putG(cx, iz, 1.55, 0.7, 1.25, 2.35);
        }
    }

    // 3. Resized 34 m x 14 m x 5.4 m Travel Center Convenience Store Exterior Shell
    const storeW = 34;
    const storeD = 14;
    const storeH = 5.4;
    const storeLz = -26.5;
    const storeBStart = boxes.length;
    putB(0, storeLz, storeW, storeH, storeD, 0.18, '#e2e8f0');
    putB(0, storeLz + storeD * 0.5 + 1.0, storeW + 0.4, 0.30, 2.2, 3.65, '#1e293b');
    putB(0, storeLz + storeD * 0.5 + 0.08, 3.4, 2.85, 0.22, 0.20, '#0ea5e9');
    putB(-9.4, storeLz + storeD * 0.5 + 0.08, 11.4, 2.42, 0.18, 0.92, '#1e3a5f');
    putB(9.4, storeLz + storeD * 0.5 + 0.08, 11.4, 2.42, 0.18, 0.92, '#1e3a5f');
    putB(storeW * 0.5 + 0.08, storeLz + 1.8, 0.18, 2.20, 6.4, 1.05, '#1e3a5f');
    putB(14.5, storeLz - storeD * 0.5 - 0.08, 1.8, 2.45, 0.20, 0.20, '#b91c1c');
    const storeBEnd = boxes.length;

    const storeGStart = glows.length;
    putG(0, storeLz + storeD * 0.5 + 0.15, storeW + 0.4, 0.52, 0.35, 4.72);
    const storeGEnd = glows.length;

    // Outdoor benches, shade trees & twin highway pylon signs
    putB(-23.5, -22.5, 2.4, 0.48, 0.85, 0.18, '#7a5c3a');
    putB(-23.5, -25.5, 2.4, 0.48, 0.85, 0.18, '#7a5c3a');
    putB(29.5, -24.0, 2.4, 0.48, 0.85, 0.18, '#7a5c3a');
    for (const tx of [-35, -29, 34, 39]) {
        const tw = facToWorld(st, tx, -31.5);
        trees.push([tw[0], tw[1], 7.5, 0, bH]);
    }
    for (const px of [-66, 66]) {
        putB(px, 14.5, 1.1, 22, 1.1, 0.16, '#64748b');
        putB(px, 14.5, 2.0, 4.4, 7.6, 19.5, '#0f172a');
        putG(px, 14.5, 2.2, 3.1, 7.9, 20.1);
    }

    lamps.push(
        [...facToWorld(st, -48, -16), bH],
        [...facToWorld(st, 48, -16), bH],
        [...facToWorld(st, -28, -33), bH],
        [...facToWorld(st, 28, -33), bH]
    );

    const mB = mkInst(grp, A.box, A.rMat, boxes.length);
    boxes.forEach((b, i) => placeAt(mB, i, st.thv, b[0], b[1], b[5], b[2], b[3], b[4], b[6], b[7]));
    const mG = mkInst(grp, A.box, A.cyanGlow, glows.length);
    glows.forEach((g, i) => placeAt(mG, i, st.thv, g[0], g[1], g[5], g[2], g[3], g[4], g[6]));
    addTrees(grp, st.thv, trees);

    // 4. Outdoor Hoverbike Inductive Recharge Station beside the East storefront window
    const chW = facToWorld(st, 22.5, -22.5);
    const chHead = st.head + Math.PI * 0.5;
    const chGrp = createParkChargerGroup();
    positionOnCylinder(chGrp, st.thv + chW[0] / CONFIG.RADIUS, chW[1], bH + 0.17, chHead);
    grp.add(chGrp);

    const chCs = Math.cos(chHead);
    const chSn = Math.sin(chHead);
    const toChW = (lx, lz) => [chW[0] + lx * chCs - lz * chSn, chW[1] + lx * chSn + lz * chCs];
    const [pedS, pedZ] = toChW(-0.35, 1.38);

    if (hoverbikeChargers) {
        hoverbikeChargers.push({
            id: `${st.id}|hb_charger`,
            label: `${st.name} • Hoverbike Charger`,
            subtitle: 'Highway Travel Center • Free Inductive Hoverbike Bay',
            cyl: st.cyl,
            thv: st.thv,
            s: chW[0],
            z: chW[1],
            pedS,
            pedZ,
            head: chHead,
            baseH: bH + 0.08,
            group: chGrp,
            hitMesh: chGrp.userData.hitMesh,
            ringMat: chGrp.userData.ringMat,
            statusMat: chGrp.userData.statusMat,
            outerRing: chGrp.userData.outerRing
        });
    }

    let storeColStart = 0;
    let storeColEnd = 0;
    const storeWPos = facToWorld(st, 0, storeLz);
    if (boxCols) {
        const cs = Math.cos(st.head);
        const sn = Math.sin(st.head);
        boxCols.push(st.s, st.z, 22.5, 16.3, bH + 7.2, bH + 8.5, cs, sn);
        for (const cx of [-19, 19]) {
            for (const cz of [-14.2, -4.75, 4.75, 14.2]) {
                const cw = facToWorld(st, cx, cz);
                boxCols.push(cw[0], cw[1], 0.48, 0.48, bH, bH + 7.6, cs, sn);
            }
        }
        storeColStart = boxCols.length;
        boxCols.push(storeWPos[0], storeWPos[1], storeW * 0.5, storeD * 0.5, bH, bH + storeH + 0.25, cs, sn);
        storeColEnd = boxCols.length;

        boxCols.push(pedS, pedZ, 0.28, 0.24, bH, bH + 1.65, chCs, chSn);
        for (const pz of [-1.24, 1.24]) {
            const [pS, pZ] = toChW(-1.62, pz);
            boxCols.push(pS, pZ, 0.12, 0.12, bH, bH + 2.75, chCs, chSn);
        }

        for (const px of [-66, 66]) {
            const pw = facToWorld(st, px, 14.5);
            boxCols.push(pw[0], pw[1], 0.7, 0.7, bH, bH + 22, cs, sn);
        }
    }

    // 5. Register Walk-In Travel Center Convenience Store Interior Target
    if (segInteriors) {
        const frontW = facToWorld(st, 0, storeLz + storeD * 0.5);
        const backW = facToWorld(st, 14.5, storeLz - storeD * 0.5);
        segInteriors.push({
            type: 'ev_convenience_store',
            label: `${st.name} Convenience Store`,
            stationName: st.name,
            seed: Math.round(Math.abs(st.s * 13 + st.z * 7)) + 91,
            cyl: st.cyl,
            thv: st.thv,
            baseH: bH,
            originS: storeWPos[0],
            originZ: storeWPos[1],
            rot: st.head,
            facing: 1,
            w: storeW,
            d: storeD,
            h: storeH,
            floors: 1,
            floorH: storeH,
            unloadW: storeW + 8,
            unloadD: storeD + 8,
            frontS: frontW[0],
            frontZ: frontW[1],
            backS: backW[0],
            backZ: backW[1],
            extMeshes: [
                { mesh: mB, indices: Array.from({ length: storeBEnd - storeBStart }, (_, q) => storeBStart + q) },
                { mesh: mG, indices: Array.from({ length: storeGEnd - storeGStart }, (_, q) => storeGStart + q) }
            ],
            colSource: sg,
            colStart: storeColStart,
            colEnd: storeColEnd
        });
    }
}