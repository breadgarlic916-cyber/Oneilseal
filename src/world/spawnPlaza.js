/**
 * Arrival Spawn Plaza ("Island Three Welcome Court") & Elevation-Following Woodland Trail
 *
 * Features:
 *  - Paved South Arrival Apron around (0, 0) with glowing welcome bollards & Wayfinder Monolith
 *  - Grand Multi-Tier Orbital Fountain at (0, 26) with underwater cyan accent ring & spray spire
 *  - 3D Raised Stone Planter Beds with layered ornamental shrubs & vibrant flower clusters
 *  - 4 Architectural Timber-and-Steel Shade Pergolas + detailed slatted benches
 *  - Trailhead Welcome Archway framing the woodland walk, milepost markers & rest alcoves
 *  - Polished City Overlook Court seated cleanly inside the +8.0 m city terrace gateway
 */

import * as THREE from 'three';
import { mulberry } from '../math.js';
import { renderedTerrainH } from './terrain.js';
import { getCityAssets, placeAt, mkInst, mkLamps, addTrees, polyRibbon } from './assets.js';

export function buildSpawn(group, V) {
    const A = getCityAssets();
    const g = new THREE.Group();
    const thv = V.thv;
    const C = [0, 26];
    const P = V.path;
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
    const spawnBoxes = [];
    const spawnCyls = [];

    const rnd = mulberry(V.rs * 31 + 3);
    const psi = Math.atan2(P[3][1] - C[1], P[3][0] - C[0]);
    const southAng = -Math.PI / 2;
    const angGap = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    const pol = (r, a) => [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r];
    const away = (a, pad = 0.36) => angGap(a, psi) > pad && angGap(a, southAng) > pad;

    // Helper: Detailed slatted park bench with steel legs, backrest & armrests
    const addBench = (s, z, y0, hd, backDirX, backDirZ) => {
        const cs = Math.cos(hd);
        const sn = Math.sin(hd);
        // Seat & backrest slats
        boxes.push(
            [s, z, 2.35, 0.10, 0.56, y0 + 0.44, hd, '#8c6239'],
            [s + backDirX * 0.25, z + backDirZ * 0.25, 2.35, 0.48, 0.09, y0 + 0.56, hd, '#7a5230']
        );
        // Steel frame legs & side armrests
        for (const lx of [-0.96, 0.96]) {
            const ls = s + cs * lx;
            const lz = z + sn * lx;
            metals.push(
                [ls, lz, 0.10, 0.44, 0.52, y0, hd, '#334155'],
                [ls, lz, 0.08, 0.22, 0.54, y0 + 0.48, hd, '#475569']
            );
        }
        spawnBoxes.push(s, z, 1.22, 0.44, y0, y0 + 0.95, cs, sn);
    };

    // Helper: 3D Raised Stone Flower Planter with rich mulch, sculpted foliage & flower blooms
    const addPlanter = (s, z, y0, r, flowerCol) => {
        cyls.push(
            [s, z, r, 0.46, r, y0, '#b7b09b'],
            [s, z, r + 0.08, 0.09, r + 0.08, y0 + 0.44, '#d8d2bf'],
            [s, z, r - 0.18, 0.48, r - 0.18, y0 + 0.02, '#4a3728']
        );
        spawnCyls.push(s, z, r + 0.06, y0, y0 + 0.54);

        // Layered 3D foliage mound & colorful blooms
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

    // Helper: Sleek glowing solar pathway bollard
    const addBollard = (s, z, y0) => {
        metals.push([s, z, 0.22, 0.92, 0.22, y0, 0, '#334155']);
        glows.push([s, z, 0.24, 0.18, 0.24, y0 + 0.92, 0]);
        metals.push([s, z, 0.28, 0.08, 0.28, y0 + 1.10, 0, '#1e293b']);
        spawnCyls.push(s, z, 0.18, y0, y0 + 1.18);
    };

    // 1. Main Plaza Paving + South Arrival Apron extending smoothly under the player's (0, 0) spawn!
    // Every overlapping ring & runner uses distinct vertical layers (>= 1.0 cm separation) so zero z-fighting occurs.
    discs.push(
        [C[0], C[1], 27.6, cH + 0.110, '#7c7669'],
        // South Arrival Landing Medallion outer border right beneath (0, 0)
        [0, 0, 5.6, cH + 0.125, '#7c7669'],
        [C[0], C[1], 26.4, cH + 0.140, '#cdc6b2'],
        // South Arrival Landing Medallion inner paving (sits cleanly over the runner start at z = 0)
        [0, 0, 4.9, cH + 0.175, '#d8d2bf'],
        [C[0], C[1], 20.8, cH + 0.188, '#bfb7a1'],
        [C[0], C[1], 19.6, cH + 0.200, '#d8d2bf'],
        [C[0], C[1], 14.6, cH + 0.212, '#c4bca6'],
        [C[0], C[1], 13.8, cH + 0.224, '#dfd9c7']
    );
    // Ceremonial South Arrival Runner linking (0, 0) cleanly north into the middle court (z = 0.0 -> 6.2)
    boxes.push(
        [0, 3.0, 6.0, 0.152, 6.0, cH, 0, '#bfb7a1'],
        [0, 3.1, 5.2, 0.162, 6.2, cH, 0, '#d8d2bf']
    );

    // Arrival Entry Bollards flanking the player's starting view toward the fountain
    addBollard(-3.4, 2.8, cH + 0.16);
    addBollard(3.4, 2.8, cH + 0.16);
    addBollard(-3.4, -2.6, cH + 0.16);
    addBollard(3.4, -2.6, cH + 0.16);

    // 2. Island Three Welcome Monolith / Wayfinder Kiosk (to the right of spawn sightline)
    const mS = 5.6;
    const mZ = 6.2;
    const mHead = -0.38;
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
    // Glowing cyan habitat map screen on both front & back of the monolith
    glows.push([mS, mZ, 1.78, 1.85, 0.46, cH + 1.54, mHead]);
    spawnBoxes.push(mS, mZ, 1.32, 0.50, cH, cH + 3.96, mCs, mSn);
    cyls.push(
        [C[0], C[1], 6.75, 0.34, 6.75, cH, '#a69f90'],           // outer step plinth
        [C[0], C[1], 6.25, 0.88, 6.25, cH + 0.12, '#c8c2b3'],    // main basin wall
        [C[0], C[1], 1.25, 1.65, 1.25, cH + 0.85, '#d4cfc2'],    // central pedestal base
        [C[0], C[1], 3.35, 0.42, 3.35, cH + 2.25, '#c8c2b3'],    // lower catch basin
        [C[0], C[1], 0.82, 1.75, 0.82, cH + 2.60, '#dcd7cb'],    // upper fluted column
        [C[0], C[1], 1.95, 0.36, 1.95, cH + 4.15, '#c8c2b3'],    // upper catch basin
        [C[0], C[1], 0.45, 0.85, 0.45, cH + 4.45, '#e2ddd2']     // spire nozzle
    );
    // Sparkling water levels + glowing cyan underwater rim accents
    discs.push(
        [C[0], C[1], 5.65, cH + 0.96, '#2378cc'],
        [C[0], C[1], 3.05, cH + 2.68, '#3898eb'],
        [C[0], C[1], 1.68, cH + 4.52, '#60b5fa']
    );
    // Illuminated cyan water ring lights & translucent central spray plume
    for (let k = 0; k < 8; k++) {
        const fa = (k / 8) * Math.PI * 2;
        const fq = pol(4.6, fa);
        glows.push([fq[0], fq[1], 0.52, 0.08, 0.52, cH + 0.94, fa]);
    }
    glows.push(
        [C[0], C[1], 0.34, 2.45, 0.34, cH + 5.15, 0],
        [C[0], C[1], 0.62, 1.15, 0.62, cH + 4.65, 0]
    );
    spawnCyls.push(C[0], C[1], 6.45, cH, cH + 1.00);
    spawnCyls.push(C[0], C[1], 1.35, cH + 0.90, cH + 5.30);
    spawnCyls.push(C[0], C[1], 3.35, cH + 2.25, cH + 2.75);

    // 4. 3D Raised Stone Flower Planter Beds around the outer court
    const beds = ['#e11d74', '#f59e0b', '#f8fafc', '#8b5cf6', '#f97316', '#38bdf8'];
    for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2 + 0.16;
        if (away(a, 0.34)) {
            const q = pol(22.4, a);
            addPlanter(q[0], q[1], cH + 0.135, 1.75, beds[k % beds.length]);
        }
    }

    // 5. Four Architectural Timber-and-Steel Shade Pergolas (framing the middle court cleanly)
    const pergolaAngles = [0.22, Math.PI - 0.22, -0.58, -Math.PI + 0.58];
    for (let i = 0; i < pergolaAngles.length; i++) {
        const a = pergolaAngles[i];
        if (!away(a, 0.42)) continue;
        const q = pol(17.8, a);
        const hd = a + Math.PI / 2;
        const cs = Math.cos(hd);
        const sn = Math.sin(hd);
        const rx = Math.cos(a);
        const rz = Math.sin(a);

        // 4 sleek dark-steel pergola posts
        for (const px of [-2.3, 2.3]) {
            for (const pz of [-1.25, 1.25]) {
                const ps = q[0] + cs * px + rx * pz;
                const pzW = q[1] + sn * px + rz * pz;
                metals.push([ps, pzW, 0.18, 3.15, 0.18, cH + 0.195, hd, '#334155']);
                spawnBoxes.push(ps, pzW, 0.16, 0.16, cH, cH + 3.35, cs, sn);
            }
        }
        // Steel header beams + warm cedar shade slats overhead
        metals.push(
            [q[0] - rx * 1.25, q[1] - rz * 1.25, 5.1, 0.18, 0.18, cH + 3.31, hd, '#334155'],
            [q[0] + rx * 1.25, q[1] + rz * 1.25, 5.1, 0.18, 0.18, cH + 3.31, hd, '#334155']
        );
        for (let sx = -2.25; sx <= 2.26; sx += 0.56) {
            boxes.push([q[0] + cs * sx, q[1] + sn * sx, 0.14, 0.12, 3.05, cH + 3.46, hd, '#9a6b3e']);
        }
        // Shaded bench facing inward toward the grand fountain
        addBench(q[0] + rx * 0.35, q[1] + rz * 0.35, cH + 0.195, hd, rx, rz);
    }

    // 6. Inner Ring Park Benches & Warm Plaza Street Lamps
    for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3 + 0.52;
        if (!away(a, 0.36)) continue;
        const q = pol(11.4, a);
        const hd = a + Math.PI / 2;
        addBench(q[0], q[1], cH + 0.22, hd, Math.cos(a), Math.sin(a));
    }
    for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4 + 0.39;
        if (away(a, 0.28)) {
            const q = pol(24.6, a);
            lamps.push([q[0], q[1], cH + 0.14]);
        }
    }

    // 7. Trailhead Welcome Archway framing the exit from Spawn Plaza onto the woodland trail
    const archBase = pol(26.2, psi);
    const archHead = psi + Math.PI / 2;
    const aCs = Math.cos(archHead);
    const aSn = Math.sin(archHead);
    for (const side of [-1, 1]) {
        const ps = archBase[0] + aCs * (side * 3.15);
        const pz = archBase[1] + aSn * (side * 3.15);
        boxes.push([ps, pz, 0.85, 1.35, 0.85, cH + 0.10, archHead, '#b7b09b']);
        metals.push([ps, pz, 0.32, 3.15, 0.32, cH + 1.45, archHead, '#334155']);
        glows.push([ps, pz, 0.42, 0.22, 0.42, cH + 4.42, archHead]);
        spawnBoxes.push(ps, pz, 0.48, 0.48, cH, cH + 4.6, aCs, aSn);
    }
    // Overhead cedar-and-steel welcome arch beam (clears 4.3 m for walking or low hoverbiking!)
    metals.push([archBase[0], archBase[1], 7.1, 0.28, 0.55, cH + 4.58, archHead, '#334155']);
    boxes.push([archBase[0], archBase[1], 6.8, 0.16, 0.95, cH + 4.86, archHead, '#8c6239']);

    // 8. Surrounding Park Woodland Ring (strictly keeping South Arrival & Trailhead open!)
    for (let k = 0; k < 18; k++) {
        const a = (k / 18) * Math.PI * 2 + 0.18;
        if (away(a, 0.36)) {
            const q = pol(31.5, a);
            trees.push([q[0], q[1], 9 + rnd() * 3, 0, hAt(q[0], q[1])]);
        }
    }
    for (let k = 0; k < 44; k++) {
        const a = rnd() * Math.PI * 2;
        const q = pol(40 + rnd() * 62, a);
        const pine = rnd() < 0.32;
        if (away(a, 0.44)) {
            trees.push([q[0], q[1], pine ? 8 + rnd() * 7 : 6 + rnd() * 7, pine ? 1 : 0, hAt(q[0], q[1])]);
        }
    }

    // 9. Meandering Woodland Trail Trees, Lamps, Rest Alcoves & Milepost Bollards
    let cum = 0;
    let nt = 8;
    let nl = 24;
    let nb = 95;
    let nm = 140;
    let sd = 1;
    for (let i = 1; i < P.length - 1; i++) {
        cum += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
        const dx = P[i + 1][0] - P[i - 1][0];
        const dz = P[i + 1][1] - P[i - 1][1];
        const dl = Math.hypot(dx, dz) || 1;
        const ux = dx / dl;
        const uz = dz / dl;
        const nx = -uz;
        const nz = ux;
        const at = lat => [P[i][0] + nx * lat, P[i][1] + nz * lat];

        // Avoid cluttering the final 18 m where the trail passes through the City Terrace Gateway
        const distToEnd = Math.hypot(P[i][0] - P[P.length - 1][0], P[i][1] - P[P.length - 1][1]);
        if (distToEnd < 18) continue;

        if (cum > nt) {
            nt = cum + 9 + rnd() * 9;
            const q = at(sd * (5.2 + rnd() * 9));
            const pine = rnd() < 0.3;
            sd = -sd;
            const qH = hAt(q[0], q[1]);
            if (qH >= -0.3) {
                trees.push([q[0], q[1], pine ? 8 + rnd() * 6 : 6 + rnd() * 6, pine ? 1 : 0, qH]);
            }
            if (rnd() < 0.4) {
                const q2 = at(-sd * (6.2 + rnd() * 10));
                const q2H = hAt(q2[0], q2[1]);
                if (q2H >= -0.3) trees.push([q2[0], q2[1], 6 + rnd() * 6, 0, q2H]);
            }
        }
        if (cum > nl) {
            nl = cum + 32;
            const q = at(Math.floor(cum / 32) % 2 ? 3.4 : -3.4);
            lamps.push([q[0], q[1], hAt(q[0], q[1])]);
        }
        if (cum > nb) {
            nb = cum + 115;
            const q = at(3.5);
            const qH = hAt(q[0], q[1]);
            const hd = Math.atan2(uz, ux);
            discs.push([q[0], q[1], 2.2, qH + 0.14, '#c4bca6']);
            addBench(q[0], q[1], qH + 0.14, hd, nx, nz);
        }
        if (cum > nm) {
            nm = cum + 145;
            const q = at(-3.1);
            addBollard(q[0], q[1], hAt(q[0], q[1]));
        }
    }

    // 10. City Terrace Arrival Overlook Court (cleanly seated inside the +8.0 m city terrace!)
    const E = P[P.length - 1];
    const ePrev = P[Math.max(0, P.length - 4)];
    const eAng = Math.atan2(E[1] - ePrev[1], E[0] - ePrev[0]);
    const eH = hAt(E[0], E[1]);
    discs.push(
        [E[0], E[1], 8.6, eH + 0.13, '#8d8576'],
        [E[0], E[1], 7.8, eH + 0.15, '#d8d2bf']
    );
    for (const side of [-1, 1]) {
        const ba = eAng + side * (Math.PI * 0.5);
        const bs = E[0] + Math.cos(ba) * 5.8;
        const bz = E[1] + Math.sin(ba) * 5.8;
        addBench(bs, bz, eH + 0.15, ba + Math.PI * 0.5, Math.cos(ba), Math.sin(ba));

        const pa = eAng + side * 0.72;
        addPlanter(E[0] + Math.cos(pa) * 6.2, E[1] + Math.sin(pa) * 6.2, eH + 0.15, 1.35, beds[side > 0 ? 1 : 5]);
    }
    for (let k = 0; k < 4; k++) {
        const la = eAng + (k * Math.PI) / 2 + Math.PI / 4;
        const lx = E[0] + Math.cos(la) * 7.6;
        const lz = E[1] + Math.sin(la) * 7.6;
        lamps.push([lx, lz, eH + 0.15]);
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

    // Exact triangle-matched trail ribbon (+0.08 m extra lift on top of polyRibbon's +0.12 m = +0.20 m crisp surface)
    polyRibbon(g, thv, P, 2, A.trailMat, 4, (s, z) => hAt(s, z) + 0.08);
    mkLamps(g, thv, lamps, cH);
    addTrees(g, thv, trees);

    // Register all tree trunk colliders & compute exact bounding box across both boxes and cylinders
    trees.forEach(t => spawnCyls.push(t[0], t[1], 0.42, t[4], t[4] + t[2]));

    let minS = C[0] - 120;
    let maxS = C[0] + 120;
    let minZ = C[1] - 120;
    let maxZ = C[1] + 120;
    for (let i = 0; i < spawnCyls.length; i += 5) {
        if (spawnCyls[i] - 8 < minS) minS = spawnCyls[i] - 8;
        if (spawnCyls[i] + 8 > maxS) maxS = spawnCyls[i] + 8;
        if (spawnCyls[i + 1] - 8 < minZ) minZ = spawnCyls[i + 1] - 8;
        if (spawnCyls[i + 1] + 8 > maxZ) maxZ = spawnCyls[i + 1] + 8;
    }
    for (let i = 0; i < spawnBoxes.length; i += 8) {
        if (spawnBoxes[i] - 8 < minS) minS = spawnBoxes[i] - 8;
        if (spawnBoxes[i] + 8 > maxS) maxS = spawnBoxes[i] + 8;
        if (spawnBoxes[i + 1] - 8 < minZ) minZ = spawnBoxes[i + 1] - 8;
        if (spawnBoxes[i + 1] + 8 > maxZ) maxZ = spawnBoxes[i + 1] + 8;
    }
    group.userData.spawnCols = {
        thv,
        bb: [minS, minZ, maxS, maxZ],
        boxes: new Float32Array(spawnBoxes),
        cyls: new Float32Array(spawnCyls)
    };
    group.userData.spawnGroup = g;

    group.add(g);
}

/**
 * Rebuild Spawn Plaza & Trail live if Valley 0's destination city updates.
 */
export function rebuildSpawn(group, V) {
    const old = group && group.userData ? group.userData.spawnGroup : null;
    if (old) {
        if (old.parent) old.parent.remove(old);
        old.traverse(o => {
            if (o.isInstancedMesh) o.dispose && o.dispose();
            else if (o.isMesh && o.geometry) o.geometry.dispose();
        });
        group.userData.spawnGroup = null;
    }
    buildSpawn(group, V);
}