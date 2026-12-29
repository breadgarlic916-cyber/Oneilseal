/**
 * File: src/world/spawnPlaza.js
 * Greenway Trailhead Landmark Plazas ("Island Three Welcome Courts")
 *
 * Repurposed from the legacy standalone spawn plaza: now placed cleanly at BOTH ends
 * (South & North Trailheads, z = ±15,500 m) of every valley's continuous 32 km Greenway Trail,
 * with NO meandering dirt trail leading to the nearest city!
 *
 * Features:
 *  - Stepped non-z-fighting stone plaza rings (12–15 mm tier offsets)
 *  - Grand Multi-Tier Orbital Fountain with glowing underwater cyan accents & spray spire
 *  - 3D Raised Stone Planter Beds with layered ornamental shrubs & vibrant flower clusters
 *  - 4 Architectural Timber-and-Steel Shade Pergolas + detailed slatted benches
 *  - Wayfinder Monolith Kiosk + wide 13 m Cedar-and-Steel Trailhead Welcome Archway framing
 *    both the limestone stroll promenade and bike ribbon cleanly into the 32 km Greenway
 *  - Surrounding Park Woodland Grove keeping the departing trail sector completely open
 */

import * as THREE from 'three';
import { mulberry } from '../math.js';
import { renderedTerrainH } from './terrain.js';
import { getCityAssets, placeAt, mkInst, mkLamps, addTrees } from './assets.js';

/**
 * Build a complete Greenway Trailhead Landmark Plaza centered at `(centerS, centerZ)` with
 * its Trailhead Welcome Archway opening along `trailHeadAng` (radians in `(s, z)` plane).
 * Appends colliders into `outBoxes` (8 floats/box) and `outCyls` (5 floats/cyl).
 */
export function buildTrailheadPlaza(parentGrp, V, thv, centerS, centerZ, trailHeadAng, seedOffset, outBoxes, outCyls) {
    const A = getCityAssets();
    const g = new THREE.Group();
    const C = [centerS, centerZ];
    const hAt = (s, z) => renderedTerrainH(V, s, z);
    const cH = hAt(C[0], C[1]);

    const trees = [];
    const lamps = [];
    const discs = [];
    const cyls = [];
    const boxes = [];
    const metals = [];
    const glows = [];
    const shrubs = [];

    const rnd = mulberry((V.rs + 1) * 31 + seedOffset * 97 + 3);
    const psi = trailHeadAng;
    const angGap = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    const pol = (r, a) => [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r];
    const away = (a, pad = 0.42) => angGap(a, psi) > pad;

    const addBench = (s, z, y0, hd, backDirX, backDirZ) => {
        const cs = Math.cos(hd);
        const sn = Math.sin(hd);
        boxes.push(
            [s, z, 2.35, 0.10, 0.56, y0 + 0.44, hd, '#8c6239'],
            [s + backDirX * 0.25, z + backDirZ * 0.25, 2.35, 0.48, 0.09, y0 + 0.56, hd, '#7a5230']
        );
        for (const lx of [-0.96, 0.96]) {
            const ls = s + cs * lx;
            const lz = z + sn * lx;
            metals.push(
                [ls, lz, 0.10, 0.44, 0.52, y0, hd, '#334155'],
                [ls, lz, 0.08, 0.22, 0.54, y0 + 0.48, hd, '#475569']
            );
        }
        outBoxes.push(s, z, 1.22, 0.44, y0, y0 + 0.95, cs, sn);
    };

    const addPlanter = (s, z, y0, r, flowerCol) => {
        cyls.push(
            [s, z, r, 0.46, r, y0, '#b7b09b'],
            [s, z, r + 0.08, 0.09, r + 0.08, y0 + 0.44, '#d8d2bf'],
            [s, z, r - 0.18, 0.48, r - 0.18, y0 + 0.02, '#4a3728']
        );
        outCyls.push(s, z, r + 0.06, y0, y0 + 0.54);

        shrubs.push([s, z, y0 + 0.72, r * 0.52, 0.34, r * 0.52, '#2f7d3a']);
        for (let f = 0; f < 5; f++) {
            const fa = f * 1.256 + (s + z) * 0.17;
            const fr = r * 0.44;
            const fs = s + Math.cos(fa) * fr;
            const fz = z + Math.sin(fa) * fr;
            shrubs.push([fs, fz, y0 + 0.68, 0.34, 0.24, 0.34, '#3c8f45']);
            shrubs.push([fs, fz, y0 + 0.92, 0.20, 0.16, 0.20, flowerCol]);
        }
        shrubs.push([s, z, y0 + 1.04, 0.24, 0.18, 0.24, flowerCol]);
    };

    const addBollard = (s, z, y0) => {
        metals.push([s, z, 0.22, 0.92, 0.22, y0, 0, '#334155']);
        glows.push([s, z, 0.24, 0.18, 0.24, y0 + 0.92, 0]);
        metals.push([s, z, 0.28, 0.08, 0.28, y0 + 1.10, 0, '#1e293b']);
        outCyls.push(s, z, 0.18, y0, y0 + 1.18);
    };

    // 1. Stepped Multi-Ring Stone Plaza Paving (>= 12 mm vertical steps -> ZERO z-fighting!)
    discs.push(
        [C[0], C[1], 27.6, cH + 0.115, '#7c7669'],
        [C[0], C[1], 26.4, cH + 0.145, '#cdc6b2'],
        [C[0], C[1], 20.8, cH + 0.188, '#bfb7a1'],
        [C[0], C[1], 19.6, cH + 0.200, '#d8d2bf'],
        [C[0], C[1], 14.6, cH + 0.212, '#c4bca6'],
        [C[0], C[1], 13.8, cH + 0.224, '#dfd9c7']
    );

    // 2. Trailhead Wayfinder Monolith Kiosk flanking the departing trailhead entrance
    const monoAng = psi + 0.44;
    const [mS, mZ] = pol(20.6, monoAng);
    const mHead = monoAng + Math.PI * 0.5;
    const mCs = Math.cos(mHead);
    const mSn = Math.sin(mHead);
    boxes.push(
        [mS, mZ, 2.6, 0.38, 0.95, cH + 0.18, mHead, '#94a3b8'],
        [mS, mZ, 2.2, 3.25, 0.42, cH + 0.56, mHead, '#1e293b']
    );
    metals.push(
        [mS, mZ, 2.34, 0.14, 0.52, cH + 3.81, mHead, '#cbd5e1'],
        [mS - mCs * 1.12, mZ - mSn * 1.12, 0.12, 3.25, 0.48, cH + 0.56, mHead, '#94a3b8'],
        [mS + mCs * 1.12, mZ + mSn * 1.12, 0.12, 3.25, 0.48, cH + 0.56, mHead, '#94a3b8']
    );
    glows.push([mS, mZ, 1.78, 1.85, 0.46, cH + 1.54, mHead]);
    outBoxes.push(mS, mZ, 1.32, 0.50, cH, cH + 3.96, mCs, mSn);

    // 3. Grand Multi-Tier Orbital Fountain at Plaza Center
    cyls.push(
        [C[0], C[1], 6.75, 0.34, 6.75, cH, '#a69f90'],
        [C[0], C[1], 6.25, 0.88, 6.25, cH + 0.12, '#c8c2b3'],
        [C[0], C[1], 1.25, 1.65, 1.25, cH + 0.85, '#d4cfc2'],
        [C[0], C[1], 3.35, 0.42, 3.35, cH + 2.25, '#c8c2b3'],
        [C[0], C[1], 0.82, 1.75, 0.82, cH + 2.60, '#dcd7cb'],
        [C[0], C[1], 1.95, 0.36, 1.95, cH + 4.15, '#c8c2b3'],
        [C[0], C[1], 0.45, 0.85, 0.45, cH + 4.45, '#e2ddd2']
    );
    discs.push(
        [C[0], C[1], 5.65, cH + 0.96, '#2378cc'],
        [C[0], C[1], 3.05, cH + 2.68, '#3898eb'],
        [C[0], C[1], 1.68, cH + 4.52, '#60b5fa']
    );
    for (let k = 0; k < 8; k++) {
        const fa = (k / 8) * Math.PI * 2;
        const fq = pol(4.6, fa);
        glows.push([fq[0], fq[1], 0.52, 0.08, 0.52, cH + 0.94, fa]);
    }
    glows.push(
        [C[0], C[1], 0.34, 2.45, 0.34, cH + 5.15, 0],
        [C[0], C[1], 0.62, 1.15, 0.62, cH + 4.65, 0]
    );
    outCyls.push(C[0], C[1], 6.45, cH, cH + 1.00);
    outCyls.push(C[0], C[1], 1.35, cH + 0.90, cH + 5.30);
    outCyls.push(C[0], C[1], 3.35, cH + 2.25, cH + 2.75);

    // 4. 3D Raised Stone Flower Planter Beds around outer court
    const beds = ['#e11d74', '#f59e0b', '#f8fafc', '#8b5cf6', '#f97316', '#38bdf8'];
    for (let k = 0; k < 10; k++) {
        const a = psi + (k / 10) * Math.PI * 2 + 0.31;
        if (away(a, 0.44)) {
            const q = pol(22.4, a);
            addPlanter(q[0], q[1], cH + 0.145, 1.75, beds[k % beds.length]);
        }
    }

    // 5. Four Architectural Timber-and-Steel Shade Pergolas
    const pergolaOffsets = [0.95, 2.18, -0.95, -2.18];
    for (let i = 0; i < pergolaOffsets.length; i++) {
        const a = psi + pergolaOffsets[i];
        const q = pol(17.8, a);
        const hd = a + Math.PI / 2;
        const cs = Math.cos(hd);
        const sn = Math.sin(hd);
        const rx = Math.cos(a);
        const rz = Math.sin(a);

        for (const px of [-2.3, 2.3]) {
            for (const pz of [-1.25, 1.25]) {
                const ps = q[0] + cs * px + rx * pz;
                const pzW = q[1] + sn * px + rz * pz;
                metals.push([ps, pzW, 0.18, 3.15, 0.18, cH + 0.195, hd, '#334155']);
                outBoxes.push(ps, pzW, 0.16, 0.16, cH, cH + 3.35, cs, sn);
            }
        }
        metals.push(
            [q[0] - rx * 1.25, q[1] - rz * 1.25, 5.1, 0.18, 0.18, cH + 3.31, hd, '#334155'],
            [q[0] + rx * 1.25, q[1] + rz * 1.25, 5.1, 0.18, 0.18, cH + 3.31, hd, '#334155']
        );
        for (let sx = -2.25; sx <= 2.26; sx += 0.56) {
            boxes.push([q[0] + cs * sx, q[1] + sn * sx, 0.14, 0.12, 3.05, cH + 3.46, hd, '#9a6b3e']);
        }
        addBench(q[0] + rx * 0.35, q[1] + rz * 0.35, cH + 0.195, hd, rx, rz);
    }

    // 6. Inner Ring Park Benches & Warm Plaza Street Lamps
    for (let k = 0; k < 6; k++) {
        const a = psi + (k * Math.PI) / 3 + 0.52;
        if (!away(a, 0.42)) continue;
        const q = pol(11.4, a);
        addBench(q[0], q[1], cH + 0.22, a + Math.PI / 2, Math.cos(a), Math.sin(a));
    }
    for (let k = 0; k < 8; k++) {
        const a = psi + (k * Math.PI) / 4 + 0.39;
        if (away(a, 0.34)) {
            const q = pol(24.6, a);
            lamps.push([q[0], q[1], cH + 0.145]);
        }
    }

    // 7. Wide 13.4 m Trailhead Welcome Archway framing BOTH stroll & bike ribbons cleanly into the 32 km Trail!
    const archBase = pol(26.2, psi);
    const archHead = psi + Math.PI / 2;
    const aCs = Math.cos(archHead);
    const aSn = Math.sin(archHead);
    for (const side of [-1, 1]) {
        const ps = archBase[0] + aCs * (side * 6.7);
        const pz = archBase[1] + aSn * (side * 6.7);
        boxes.push([ps, pz, 0.95, 1.35, 0.95, cH + 0.10, archHead, '#b7b09b']);
        metals.push([ps, pz, 0.34, 3.45, 0.34, cH + 1.45, archHead, '#334155']);
        glows.push([ps, pz, 0.44, 0.22, 0.44, cH + 4.72, archHead]);
        outBoxes.push(ps, pz, 0.52, 0.52, cH, cH + 4.9, aCs, aSn);

        // Solar pathway bollards just inside the archway shoulders
        const bs = archBase[0] + aCs * (side * 7.8) - Math.cos(psi) * 2.2;
        const bz = archBase[1] + aSn * (side * 7.8) - Math.sin(psi) * 2.2;
        addBollard(bs, bz, cH + 0.14);
    }
    metals.push([archBase[0], archBase[1], 14.2, 0.30, 0.58, cH + 4.88, archHead, '#334155']);
    boxes.push([archBase[0], archBase[1], 13.8, 0.18, 1.02, cH + 5.18, archHead, '#8c6239']);

    // 8. Surrounding Park Woodland Ring (strictly keeping the departing 32 km trail sector open!)
    for (let k = 0; k < 18; k++) {
        const a = psi + (k / 18) * Math.PI * 2 + 0.20;
        if (away(a, 0.48)) {
            const q = pol(32.5, a);
            trees.push([q[0], q[1], 9 + rnd() * 3, 0, hAt(q[0], q[1])]);
        }
    }
    for (let k = 0; k < 32; k++) {
        const a = rnd() * Math.PI * 2;
        const q = pol(40 + rnd() * 44, a);
        const pine = rnd() < 0.32;
        if (away(a, 0.52)) {
            trees.push([q[0], q[1], pine ? 8 + rnd() * 7 : 6 + rnd() * 7, pine ? 1 : 0, hAt(q[0], q[1])]);
        }
    }

    // Emit instanced geometry batches
    const mD = mkInst(g, A.disc, A.rMat, discs.length);
    discs.forEach((d, i) => placeAt(mD, i, thv, d[0], d[1], d[3], d[2], 1, d[2], 0, d[4]));
    const mC = mkInst(g, A.cyl, A.rMat, cyls.length);
    cyls.forEach((d, i) => placeAt(mC, i, thv, d[0], d[1], d[5], d[2], d[3], d[4], 0, d[6]));
    const mK = mkInst(g, A.pine, A.rMat, 1);
    placeAt(mK, 0, thv, C[0], C[1], cH + 5.2, 0.45, 2.3, 0.45, 0, '#bfe3ff');
    const mB = mkInst(g, A.box, A.rMat, boxes.length);
    boxes.forEach((b, i) => placeAt(mB, i, thv, b[0], b[1], b[5], b[2], b[3], b[4], b[6], b[7]));
    const mM = mkInst(g, A.box, A.metalMat, metals.length);
    metals.forEach((m, i) => placeAt(mM, i, thv, m[0], m[1], m[5], m[2], m[3], m[4], m[6], m[7]));
    const mG = mkInst(g, A.box, A.cyanGlow, glows.length);
    glows.forEach((gl, i) => placeAt(mG, i, thv, gl[0], gl[1], gl[5], gl[2], gl[3], gl[4], gl[6]));
    const mSh = mkInst(g, A.canopy, A.cMat, shrubs.length);
    shrubs.forEach((sh, i) => placeAt(mSh, i, thv, sh[0], sh[1], sh[2], sh[3], sh[4], sh[5], 0, sh[6]));

    mkLamps(g, thv, lamps, cH);
    addTrees(g, thv, trees);
    trees.forEach(t => outCyls.push(t[0], t[1], 0.42, t[4], t[4] + t[2]));

    parentGrp.add(g);
    return g;
}

/**
 * Legacy compatibility exports (the old standalone (0, 26) spawn court & city trail were retired
 * and moved to both ends of the 32 km Greenway Trail via `buildTrailheadPlaza`).
 */
export function buildSpawn(group) {
    if (group && group.userData) {
        group.userData.spawnCols = null;
        group.userData.spawnGroup = null;
    }
}

export function rebuildSpawn(group) {
    const old = group && group.userData ? group.userData.spawnGroup : null;
    if (old) {
        if (old.parent) old.parent.remove(old);
        old.traverse(o => {
            if (o.isInstancedMesh) o.dispose && o.dispose();
            else if (o.isMesh && o.geometry) o.geometry.dispose();
        });
        group.userData.spawnGroup = null;
    }
    if (group && group.userData) group.userData.spawnCols = null;
}
