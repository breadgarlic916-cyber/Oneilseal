/**
 * Streaming 3D Builder & Disposal for Regional Distribution Centers (`buildDC`, `disposeDC`)
 *
 * Extracted from `src/world/facilities.js`:
 *  - Expanded 240 m x 192 m paved yard, dual highway entry aprons & overhead gantry arch
 *  - 16 numbered trailer stalls, Electric Semi Home Lot, Yard Dog charging stalls & 6 active docks
 *  - 120 m x 58 m x 15 m regional warehouse exterior shell with walk-in interior swap hooks
 */

import * as THREE from 'three';
import { CONFIG } from '../../config.js';
import { truck } from '../../state.js';
import { facToWorld } from '../../math.js';
import { getCityAssets, placeAt, positionOnCylinder, mkInst, mkLamps } from '../assets.js';
import { createSemiMesh, createTrailerMesh } from '../../vehicles/semiMeshes.js';
import { unloadInteriorsForSource } from '../interiors.js';
import { attachDCExteriorOps, detachDCExteriorOps } from '../../logistics/dcOps.js';
import { attachDCYardDogs, detachDCYardDogs } from '../../vehicles/yardDog.js';

export function buildDC(dc, parent) {
    const A = getCityAssets();
    const grp = new THREE.Group();
    const bH = dc.baseH || 0;
    const boxes = [];
    const glows = [];
    const lamps = [];

    const putB = (lx, lz, sx, sy, sz, bs, col, hOff = 0) => {
        const w = facToWorld(dc, lx, lz);
        boxes.push([w[0], w[1], sx, sy, sz, bH + bs, dc.head + hOff, col]);
    };
    const putG = (lx, lz, sx, sy, sz, bs, hOff = 0) => {
        const w = facToWorld(dc, lx, lz);
        glows.push([w[0], w[1], sx, sy, sz, bH + bs, dc.head + hOff]);
    };

    // 1. Expanded 240 m x 192 m Paved Regional Distribution Center & Trailer Yard (top flush at bH + 0.18)
    for (let tx = -100; tx <= 100; tx += 40) {
        for (let tz = -76; tz <= 76; tz += 38) {
            putB(tx, tz, 41.2, 0.24, 39.2, -0.06, '#464d57');
        }
    }

    // Open Dual-Lane Highway Entry & Exit Aprons
    const latDist = dc.latDist || 116;
    const hwEdgeZ = -(latDist - 8.15);
    const yardFrontZ = -95.0;
    const drvLen = Math.max(8, yardFrontZ - hwEdgeZ);
    const drvSegs = Math.max(2, Math.ceil(drvLen / 7.0));
    const segL = drvLen / drvSegs;
    for (const laneCx of [-36, 36]) {
        const tileW = 24 / 3;
        for (let k = 0; k < drvSegs; k++) {
            const cz = yardFrontZ - (k + 0.5) * segL;
            for (let tx = -1; tx <= 1; tx++) {
                putB(laneCx + tx * tileW, cz, tileW, 0.22, segL, 0.178 - 0.22, '#3a3f47');
            }
        }
        putB(laneCx, yardFrontZ - drvLen * 0.5, 0.35, 0.02, drvLen - 2, 0.182, '#e2e8f0');
    }

    // Open Overhead Welcome Gantry Arch across the West Inbound Lane
    putB(-50, -93.5, 1.1, 7.8, 1.1, 0.18, '#64748b');
    putB(-22, -93.5, 1.1, 7.8, 1.1, 0.18, '#64748b');
    putB(-36, -93.5, 29.6, 1.4, 1.2, 7.2, '#0f172a');
    putG(-36, -93.5, 24.0, 0.45, 1.32, 7.65);

    // 2. 16 Numbered Trailer Parking Stalls (2 opposing rows: North Y-01..Y-08, South Y-09..Y-16)
    for (let row = 0; row < 2; row++) {
        const stallCenterZ = row === 0 ? -78.0 : -34.0;
        for (let k = 0; k < 8; k++) {
            const sx = 12 + k * 12;
            const isSemiRow = row === 0 && k < 4;
            putB(sx, stallCenterZ, 5.6, 0.025, 18.5, 0.18, isSemiRow ? '#f59e0b' : '#94a3b8');
            putB(sx, stallCenterZ, 4.7, 0.038, 17.6, 0.18, '#3b424c');
            putB(sx, stallCenterZ + 2.5, 12.05, 0.056, 3.2, 0.18, '#cbd5e1');
        }
    }

    // 3. West Yard: Electric Semi Home Lot + Yard Dog Fleet Apron + Semi Receiving Apron
    putB(-84, -62, 22, 0.05, 12, 0.18, '#10b981');
    putB(-84, -62, 19.6, 0.06, 9.6, 0.18, '#1e293b');
    putB(-98, -62, 1.5, 3.4, 1.5, 0.18, '#06b6d4');
    putG(-98, -62, 1.65, 0.7, 1.65, 2.5);

    for (let k = 0; k < 3; k++) {
        const yx = -62 + k * 8.0;
        putB(yx, -62, 5.2, 0.05, 10.5, 0.18, '#f59e0b');
        putB(yx, -62, 4.4, 0.06, 9.6, 0.18, '#262f3b');
        putB(yx, -68.2, 0.9, 2.2, 0.9, 0.18, '#475569');
        putG(yx, -68.2, 1.0, 0.4, 1.0, 1.75);
    }

    putB(-46, 10, 22, 0.05, 10, 0.18, '#0284c7');
    putB(-46, 10, 20, 0.06, 8, 0.18, '#334155');

    // 4. 6 Active Numbered Dock Aprons (D-01..D-03 Inbound Cyan, D-04..D-06 Outbound Amber)
    const dockXs = [-25, -13, -1, 11, 23, 35];
    for (let k = 0; k < dockXs.length; k++) {
        const dx = dockXs[k];
        const stripeCol = k < 3 ? '#0284c7' : '#f59e0b';
        putB(dx - 2.3, 14, 0.35, 0.04, 19.5, 0.18, stripeCol);
        putB(dx + 2.3, 14, 0.35, 0.04, 19.5, 0.18, stripeCol);
        putB(dx - 1.6, 23.75, 0.36, 1.15, 0.45, 0.18, '#1e293b');
        putB(dx + 1.6, 23.75, 0.36, 1.15, 0.45, 0.18, '#1e293b');
    }

    // 5. Expanded 120 m x 58 m x 15 m Regional Logistics Warehouse (recorded for walk-in interior swap!)
    const whIdxStart = boxes.length;
    putB(0, 53, 120, 15.0, 58, 0.18, '#e2e8f0');
    putB(0, 23.6, 122, 2.2, 1.2, 12.8, '#0284c7');
    putB(0, 23.3, 44, 3.0, 1.0, 15.2, '#0ea5e9');
    putB(-49, 23.85, 17.5, 3.0, 0.25, 2.1, '#3b5878');
    putB(-48, 23.8, 3.2, 2.9, 0.35, 1.22, '#0ea5e9');
    putB(-48, 22.0, 7.6, 1.04, 3.4, 0.18, '#94a3b8');
    for (let k = 0; k < dockXs.length; k++) {
        putB(dockXs[k], 23.82, 3.5, 3.85, 0.45, 1.22, '#1e293b');
    }
    putB(0, 82.1, 2.4, 2.6, 0.35, 1.22, '#b91c1c');
    const whIdxEnd = boxes.length;

    // Perimeter Yard Flood Lamps
    for (let lx = -105; lx <= 105; lx += 35) {
        lamps.push([...facToWorld(dc, lx, -90), bH + 0.18]);
        lamps.push([...facToWorld(dc, lx, 88), bH + 0.18]);
    }
    for (const lz of [-52, -8, 42]) {
        lamps.push([...facToWorld(dc, -112, lz), bH + 0.18]);
        lamps.push([...facToWorld(dc, 112, lz), bH + 0.18]);
    }

    const mB = mkInst(grp, A.box, A.rMat, boxes.length);
    boxes.forEach((b, i) => placeAt(mB, i, dc.thv, b[0], b[1], b[5], b[2], b[3], b[4], b[6], b[7]));
    const mG = mkInst(grp, A.box, A.cyanGlow, glows.length);
    glows.forEach((g, i) => placeAt(mG, i, dc.thv, g[0], g[1], g[5], g[2], g[3], g[4], g[6]));
    mkLamps(grp, dc.thv, lamps, bH + 0.18);

    // Exterior Dock Status Light Beacons
    const extDockBeacons = [];
    const bGeo = new THREE.BoxGeometry(0.42, 0.42, 0.22);
    for (let k = 0; k < dockXs.length; k++) {
        const bMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
        const bMesh = new THREE.Mesh(bGeo, bMat);
        const bw = facToWorld(dc, dockXs[k] + 2.35, 23.65);
        positionOnCylinder(bMesh, dc.thv + bw[0] / CONFIG.RADIUS, bw[1], bH + 4.9, dc.head);
        grp.add(bMesh);
        extDockBeacons.push(bMat);
    }

    // Spawn parked trailers for existing Electric Semi Dispatch slots (Y-01..Y-04)
    dc.yardSlots.forEach(sl => {
        const tm = createTrailerMesh(sl.color);
        positionOnCylinder(tm, dc.thv + sl.s / CONFIG.RADIUS, sl.z, bH + 0.20, sl.head);
        tm.visible = sl.occupied;
        sl.mesh = tm;
        grp.add(tm);
    });

    // Spawn parked Electric Semi in the Home Lot
    const semiMesh = createSemiMesh(false);
    positionOnCylinder(semiMesh, dc.thv + dc.homeLot.s / CONFIG.RADIUS, dc.homeLot.z, bH + 0.20, dc.homeLot.head);
    semiMesh.visible = !(truck.active && truck.homeDc === dc);
    dc.parkedSemiMesh = semiMesh;
    grp.add(semiMesh);

    attachDCExteriorOps(dc, grp, extDockBeacons);
    attachDCYardDogs(dc, grp);

    const dcBoxes = [];
    const dcCs = Math.cos(dc.head);
    const dcSn = Math.sin(dc.head);
    const whColStart = dcBoxes.length;
    const whW = facToWorld(dc, 0, 53);
    dcBoxes.push(whW[0], whW[1], 60, 29, bH, bH + 15.25, dcCs, dcSn);
    const whColEnd = dcBoxes.length;
    const chW = facToWorld(dc, -98, -62);
    dcBoxes.push(chW[0], chW[1], 0.85, 0.85, bH, bH + 3.6, dcCs, dcSn);
    for (const gx of [-50, -22]) {
        const gw = facToWorld(dc, gx, -93.5);
        dcBoxes.push(gw[0], gw[1], 0.6, 0.6, bH, bH + 8.0, dcCs, dcSn);
    }
    dc.boxCols = new Float32Array(dcBoxes);

    const whFront = facToWorld(dc, -48, 24.0);
    const whBack = facToWorld(dc, 0, 82.0);
    dc.interiors = [{
        type: 'dc_warehouse',
        label: dc.name + ' Warehouse',
        dc,
        seed: Math.round(Math.abs(dc.s + dc.z)),
        cyl: dc.cyl,
        thv: dc.thv,
        baseH: bH,
        originS: whW[0],
        originZ: whW[1],
        rot: dc.head,
        facing: -1,
        w: 120, d: 58, h: 15, floors: 1, floorH: 15,
        unloadW: 136, unloadD: 94,
        frontS: whFront[0], frontZ: whFront[1],
        backS: whBack[0], backZ: whBack[1],
        extMeshes: [{ mesh: mB, indices: Array.from({ length: whIdxEnd - whIdxStart }, (_, q) => whIdxStart + q) }],
        colSource: dc,
        colStart: whColStart,
        colEnd: whColEnd
    }];

    dc.built = grp;
    parent.add(grp);
}

export function disposeDC(dc) {
    const g = dc.built;
    if (!g) return;
    unloadInteriorsForSource(dc);
    detachDCYardDogs(dc);
    detachDCExteriorOps(dc);
    g.parent.remove(g);
    dc.yardSlots.forEach(sl => { sl.mesh = null; });
    dc.parkedSemiMesh = null;
    dc.boxCols = null;
    dc.dynamicBoxes = null;
    dc.interiors = null;
    dc.built = null;
}