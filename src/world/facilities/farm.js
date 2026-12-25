/**
 * Streaming 3D Builder & Disposal for Agricultural Farms (`buildFarm`, `disposeFarm`)
 *
 * Extracted from `src/world/facilities.js`:
 *  - Paved farmyard, flush segmented driveway apron, crop pickup bay & striped crop fields
 *  - Walk-in Red Agri-Barn, 3 Metallic Grain Silos & 3 Walk-In Hydroponic Greenhouses
 */

import * as THREE from 'three';
import { facToWorld } from '../../math.js';
import { getCityAssets, placeAt, mkInst, mkLamps } from '../assets.js';
import { unloadInteriorsForSource } from '../interiors.js';

export function buildFarm(fm, parent) {
    const A = getCityAssets();
    const grp = new THREE.Group();
    const bH = fm.baseH || 0;
    const boxes = [];
    const cyls = [];
    const lamps = [];
    const glasses = [];

    const putB = (lx, lz, sx, sy, sz, bs, col, hOff = 0) => {
        const w = facToWorld(fm, lx, lz);
        boxes.push([w[0], w[1], sx, sy, sz, bH + bs, fm.head + hOff, col]);
    };
    const putC = (lx, lz, r, h, bs, col) => {
        const w = facToWorld(fm, lx, lz);
        cyls.push([w[0], w[1], r, h, r, bH + bs, fm.head, col]);
    };

    // Tiled gravel/concrete farmyard (top cleanly at bH + 0.18, front edge at lz = -57.5)
    for (let tx = -40; tx <= 40; tx += 40) {
        putB(tx, -34, 41.5, 0.24, 47, -0.06, '#646b73');
    }

    // Flush segmented driveway apron connecting farmyard front edge (-57.5) cleanly to highway asphalt
    const latDist = fm.latDist || 86;
    const hwEdgeZ = -(latDist - 8.15);
    const yardFrontZ = -57.5;
    const drvLen = Math.max(8, yardFrontZ - hwEdgeZ);
    const drvSegs = Math.max(2, Math.ceil(drvLen / 7.2));
    const segL = drvLen / drvSegs;
    const fmTileW = 28 / 3;
    for (let k = 0; k < drvSegs; k++) {
        const cz = yardFrontZ - (k + 0.5) * segL;
        for (let tx = -1; tx <= 1; tx++) {
            putB(tx * fmTileW, cz, fmTileW, 0.22, segL, 0.178 - 0.22, '#555b63');
        }
    }

    // Lime-green Crop Pickup Loading Bay
    putB(0, -32, 24, 0.06, 11, 0.18, '#84cc16');
    putB(0, -32, 21.5, 0.07, 8.6, 0.18, '#36413b');

    // Red Agri-Barn + White Trim + Barn Doors
    const barnIdxStart = boxes.length;
    putB(-34, -22, 28, 12, 18, 0.18, '#b91c1c');
    putB(-34, -22, 30, 1.5, 20, 12.15, '#e2e8f0');
    putB(-34, -31.1, 4.6, 3.6, 0.35, 0.18, '#7c2d12');
    putB(-34, -12.9, 2.0, 2.5, 0.35, 0.18, '#991b1b');
    const barnIdxEnd = boxes.length;

    // 3 Metallic Grain Silos
    for (let k = 0; k < 3; k++) {
        putC(32 + k * 12, -22, 4.6, 22, 0.18, '#cbd5e1');
        putC(32 + k * 12, -22, 4.9, 1.4, 22.15, '#64748b');
    }

    // 3 Hydroponic Greenhouses
    const ghMeta = [];
    for (let k = 0; k < 3; k++) {
        const gx = -56 + k * 56;
        const bStart = boxes.length;
        putB(gx, 14, 42, 1.2, 18, 0.18, '#4d7c0f');
        putB(gx, 3.9, 3.6, 2.85, 0.35, 0.18, '#334155');
        putB(gx, 24.1, 2.4, 2.6, 0.35, 0.18, '#b91c1c');
        const bEnd = boxes.length;
        const gIdx = glasses.length;
        const gw = facToWorld(fm, gx, 14);
        glasses.push([gw[0], gw[1], 44, 6.5, 20, bH + 0.18, fm.head]);
        ghMeta.push({ k, gx, gw, bStart, bEnd, gIdx });
    }

    // Striped Raised Crop Field Rows
    const rowColors = ['#65a30d', '#4d7c0f', '#84cc16', '#ca8a04'];
    const cropCol = rowColors[fm.cropIdx % rowColors.length];
    for (let r = 0; r < 8; r++) {
        for (let sx = -56; sx <= 56; sx += 56) {
            putB(sx, 38 + r * 8, 56, 0.65, 4.5, 0.08, r % 2 ? cropCol : '#3f6212');
        }
    }

    lamps.push(
        [...facToWorld(fm, -28, -50), bH + 0.18],
        [...facToWorld(fm, 28, -50), bH + 0.18],
        [...facToWorld(fm, 0, -14), bH + 0.18]
    );

    const mB = mkInst(grp, A.box, A.rMat, boxes.length);
    boxes.forEach((b, i) => placeAt(mB, i, fm.thv, b[0], b[1], b[5], b[2], b[3], b[4], b[6], b[7]));
    const mC = mkInst(grp, A.cyl, A.metalMat, cyls.length);
    cyls.forEach((c, i) => placeAt(mC, i, fm.thv, c[0], c[1], c[5], c[2], c[3], c[4], c[6], c[7]));
    const mG = mkInst(grp, A.box, A.glassMat, glasses.length);
    glasses.forEach((g, i) => placeAt(mG, i, fm.thv, g[0], g[1], g[5], g[2], g[3], g[4], g[6]));
    mkLamps(grp, fm.thv, lamps, bH + 0.18);

    const fBoxes = [];
    const fCyls = [];
    const fInteriors = [];
    const fCs = Math.cos(fm.head);
    const fSn = Math.sin(fm.head);

    const barnColStart = fBoxes.length;
    const barnW = facToWorld(fm, -34, -22);
    fBoxes.push(barnW[0], barnW[1], 14.5, 9.5, bH, bH + 13.7, fCs, fSn);
    const barnColEnd = fBoxes.length;
    const barnFront = facToWorld(fm, -34, -31.2);
    const barnBack = facToWorld(fm, -34, -12.8);
    fInteriors.push({
        type: 'farm_barn',
        label: fm.name + ' Barn',
        seed: Math.round(Math.abs(fm.s + fm.z)) + 11,
        cropIdx: fm.cropIdx,
        cyl: fm.cyl,
        thv: fm.thv,
        baseH: bH,
        originS: barnW[0],
        originZ: barnW[1],
        rot: fm.head,
        facing: -1,
        w: 28, d: 18, h: 12, floors: 1, floorH: 12,
        frontS: barnFront[0], frontZ: barnFront[1],
        backS: barnBack[0], backZ: barnBack[1],
        extMeshes: [{ mesh: mB, indices: Array.from({ length: barnIdxEnd - barnIdxStart }, (_, q) => barnIdxStart + q) }],
        colSource: fm,
        colStart: barnColStart,
        colEnd: barnColEnd
    });

    for (let k = 0; k < 3; k++) {
        const sw = facToWorld(fm, 32 + k * 12, -22);
        fCyls.push(sw[0], sw[1], 4.9, bH, bH + 23.6);

        const gm = ghMeta[k];
        const ghColStart = fBoxes.length;
        fBoxes.push(gm.gw[0], gm.gw[1], 22, 10, bH, bH + 6.75, fCs, fSn);
        const ghColEnd = fBoxes.length;
        const ghFront = facToWorld(fm, gm.gx, 3.8);
        const ghBack = facToWorld(fm, gm.gx, 24.2);
        fInteriors.push({
            type: 'farm_greenhouse',
            label: fm.name + ` Greenhouse #${k + 1}`,
            seed: Math.round(Math.abs(fm.s + fm.z)) + 31 + k,
            cropIdx: fm.cropIdx,
            cyl: fm.cyl,
            thv: fm.thv,
            baseH: bH,
            originS: gm.gw[0],
            originZ: gm.gw[1],
            rot: fm.head,
            facing: -1,
            w: 44, d: 20, h: 6.5, floors: 1, floorH: 6.5,
            frontS: ghFront[0], frontZ: ghFront[1],
            backS: ghBack[0], backZ: ghBack[1],
            extMeshes: [
                { mesh: mB, indices: Array.from({ length: gm.bEnd - gm.bStart }, (_, q) => gm.bStart + q) },
                { mesh: mG, indices: [gm.gIdx] }
            ],
            colSource: fm,
            colStart: ghColStart,
            colEnd: ghColEnd
        });
    }

    fm.boxCols = new Float32Array(fBoxes);
    fm.cylCols = new Float32Array(fCyls);
    fm.interiors = fInteriors;
    fm.built = grp;
    parent.add(grp);
}

export function disposeFarm(fm) {
    const g = fm.built;
    if (!g) return;
    unloadInteriorsForSource(fm);
    g.parent.remove(g);
    fm.boxCols = null;
    fm.cylCols = null;
    fm.interiors = null;
    fm.built = null;
}