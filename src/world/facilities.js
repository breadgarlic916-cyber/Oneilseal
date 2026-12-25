/**
 * Streaming 3D builders for Distribution Centers, Farm Areas, Elevation-Following Highways,
 * Maglev Stations, and Highway Rest Area EV SuperStops — with 3D collision & interior hooks.
 *
 * Fixes:
 *  - Highway & sidewalk ribbons follow `renderedTerrainH` smoothly every 8 m straight up the
 *    city embankments to the +8.0 m city gates (zero stair-steps, zero buried roads!)
 *  - Maglev stations & guideway sync cleanly to `sg.st[0].t` / `sg.st[1].t` (safely clear of embankments)
 *  - DC & Farm driveways use flush, segmented aprons meeting the highway edge cleanly (zero clipping!)
 *  - Highway street lamps automatically skip DC & Farm driveway entrances
 */

import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { truck } from '../state.js';
import { facToWorld, segAt, riverS } from '../math.js';
import { DATUM, getHighwayElevation, renderedTerrainH } from './terrain.js';
import { getCityAssets, placeAt, positionOnCylinder, mkInst, mkLamps, addTrees } from './assets.js';
import { createSemiMesh, createTrailerMesh } from '../vehicles/semiMeshes.js';
import { unloadInteriorsForSource } from './interiors.js';
import { buildHighwayBridges } from './bridges.js';
import {
    attachDCExteriorOps,
    detachDCExteriorOps
} from '../logistics/dcOps.js';
import {
    attachDCYardDogs,
    detachDCYardDogs
} from '../vehicles/yardDog.js';
/**
 * Helper: Build an elevation-following curved cylindrical ribbon along highway segment `sg`
 * where lateral offsets `latFn(u)` vary smoothly with normalized progress u in [0, 1].
 */
function buildCurvedApronRibbon(grp, sg, tStart, tEnd, lat0Fn, lat1Fn, mat, vScale = 16, yOff = 0.14) {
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

    // Open Dual-Lane Highway Entry & Exit Aprons (NO guard shack — open orbital access!)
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
        // Subtle painted lane centerline stripe guiding semis & yard traffic
        putB(laneCx, yardFrontZ - drvLen * 0.5, 0.35, 0.02, drvLen - 2, 0.182, '#e2e8f0');
    }

    // Open Overhead Welcome Gantry Arch across the West Inbound Lane (zero gatehouse/guardshack!)
    putB(-50, -93.5, 1.1, 7.8, 1.1, 0.18, '#64748b');
    putB(-22, -93.5, 1.1, 7.8, 1.1, 0.18, '#64748b');
    putB(-36, -93.5, 29.6, 1.4, 1.2, 7.2, '#0f172a');
    putG(-36, -93.5, 24.0, 0.45, 1.32, 7.65);

    // 2. 16 Numbered Trailer Parking Stalls (2 opposing rows: North Y-01..Y-08, South Y-09..Y-16)
    // Distinct vertical layers (+0.205 stripe, +0.218 inner pad, +0.236 per-stall dolly pad) -> zero z-fighting!
    for (let row = 0; row < 2; row++) {
        const stallCenterZ = row === 0 ? -78.0 : -34.0;
        for (let k = 0; k < 8; k++) {
            const sx = 12 + k * 12;
            const isSemiRow = row === 0 && k < 4;
            putB(sx, stallCenterZ, 5.6, 0.025, 18.5, 0.18, isSemiRow ? '#f59e0b' : '#94a3b8');
            putB(sx, stallCenterZ, 4.7, 0.038, 17.6, 0.18, '#3b424c');
            // Segmented concrete dolly landing pad per stall so it hugs cylinder curvature cleanly above asphalt
            putB(sx, stallCenterZ + 2.5, 12.05, 0.056, 3.2, 0.18, '#cbd5e1');
        }
    }

    // 3. West Yard: Electric Semi Home Lot + Yard Dog Fleet Apron + Semi Receiving Apron
    // Emerald Semi Home Lot + EV Megacharger
    putB(-84, -62, 22, 0.05, 12, 0.18, '#10b981');
    putB(-84, -62, 19.6, 0.06, 9.6, 0.18, '#1e293b');
    putB(-98, -62, 1.5, 3.4, 1.5, 0.18, '#06b6d4');
    putG(-98, -62, 1.65, 0.7, 1.65, 2.5);

    // Yard Dog (Terminal Tractor) Fleet Staging Apron (3 stalls with amber markings & EV pedestals)
    for (let k = 0; k < 3; k++) {
        const yx = -62 + k * 8.0;
        putB(yx, -62, 5.2, 0.05, 10.5, 0.18, '#f59e0b');
        putB(yx, -62, 4.4, 0.06, 9.6, 0.18, '#262f3b');
        putB(yx, -68.2, 0.9, 2.2, 0.9, 0.18, '#475569');
        putG(yx, -68.2, 1.0, 0.4, 1.0, 1.75);
    }

    // Semi Receiving Dock Bay Ground Marking (for existing Semi Dispatch deliveries)
    putB(-46, 10, 22, 0.05, 10, 0.18, '#0284c7');
    putB(-46, 10, 20, 0.06, 8, 0.18, '#334155');

    // 4. 6 Active Numbered Dock Aprons (D-01..D-03 Inbound Cyan, D-04..D-06 Outbound Amber)
    const dockXs = [-25, -13, -1, 11, 23, 35];
    for (let k = 0; k < dockXs.length; k++) {
        const dx = dockXs[k];
        const stripeCol = k < 3 ? '#0284c7' : '#f59e0b';
        // Painted guide lanes from lz = +4 .. +24
        putB(dx - 2.3, 14, 0.35, 0.04, 19.5, 0.18, stripeCol);
        putB(dx + 2.3, 14, 0.35, 0.04, 19.5, 0.18, stripeCol);
        // Heavy rubber dock bumper blocks along the warehouse apron
        putB(dx - 1.6, 23.75, 0.36, 1.15, 0.45, 0.18, '#1e293b');
        putB(dx + 1.6, 23.75, 0.36, 1.15, 0.45, 0.18, '#1e293b');
    }

    // 5. Expanded 120 m x 58 m x 15 m Regional Logistics Warehouse (recorded for walk-in interior swap!)
    const whIdxStart = boxes.length;
    putB(0, 53, 120, 15.0, 58, 0.18, '#e2e8f0');
    putB(0, 23.6, 122, 2.2, 1.2, 12.8, '#0284c7'); // cyan logistics roof stripe
    putB(0, 23.3, 44, 3.0, 1.0, 15.2, '#0ea5e9');  // center DC header sign
    // Exterior Shipping & Receiving Paperwork Office glass windows (front-left)
    putB(-49, 23.85, 17.5, 3.0, 0.25, 2.1, '#3b5878');
    // Personnel Entrance & raised concrete entry platform
    putB(-48, 23.8, 3.2, 2.9, 0.35, 1.22, '#0ea5e9');
    putB(-48, 22.0, 7.6, 1.04, 3.4, 0.18, '#94a3b8');
    // 6 Roll-Up Dock Doors on exterior shell
    for (let k = 0; k < dockXs.length; k++) {
        putB(dockXs[k], 23.82, 3.5, 3.85, 0.45, 1.22, '#1e293b');
    }
    // Rear Fire Exit door
    putB(0, 82.1, 2.4, 2.6, 0.35, 1.22, '#b91c1c');
    const whIdxEnd = boxes.length;

    // Perimeter Yard Flood Lamps (spaced cleanly around the expanded 240 m x 192 m lot)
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

    // Exterior Dock Status Light Beacons (red = locked/work, amber = paperwork, green = ready pull)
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

    // Spawn the parked Electric Semi in the Home Lot (hidden while the player is driving this semi)
    const semiMesh = createSemiMesh(false);
    positionOnCylinder(semiMesh, dc.thv + dc.homeLot.s / CONFIG.RADIUS, dc.homeLot.z, bH + 0.20, dc.homeLot.head);
    semiMesh.visible = !(truck.active && truck.homeDc === dc);
    dc.parkedSemiMesh = semiMesh;
    grp.add(semiMesh);

    // Attach live DC Operations exterior trailers, dock lights & 3 live Electric Yard Dogs (2 NPC + 1 Player)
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

    // Flush, segmented driveway apron connecting farmyard front edge (-57.5) cleanly to highway asphalt!
    // Split into 3 narrow parallel tiles across width (sagitta < 3 mm) at +0.178 m so zero edges ever z-fight the 0.14 m sidewalk!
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

export function buildEVStop(st, grp, lamps, boxCols, sg) {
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

    // Clean 3-stage Interstate EV Rest Area Slip Ramps (parallel taper -> constant-width 12 m S-curve -> smooth fan-out)
    // Stage 1: Parallel Deceleration Taper (tC - 175 -> tC - 135, peels cleanly off highway asphalt at -7.8 m -> -20.0 m)
    buildCurvedApronRibbon(
        grp, sg, tC - 175, tC - 135,
        () => -7.8,
        u => -8.0 - 12.0 * sCurve(u),
        A.apronMat, 14, 0.156
    );
    // Outer curb begins smoothly once taper clears highway sidewalk edge (-12.0 m)
    buildCurvedApronRibbon(
        grp, sg, tC - 157, tC - 135,
        u => -12.0 - 8.0 * sCurve(u),
        u => -12.0 - 8.0 * sCurve(u) - 1.25 * sCurve(u),
        A.padMat, 6, 0.164
    );

    // Stage 2: Constant 12 m Wide S-Curve Slip Lane (tC - 135 -> tC - 82, smooth transition away from highway)
    const slipIn = u => -7.8 - 19.2 * sCurve(u);   // -7.8 -> -27.0
    const slipOut = u => -20.0 - 20.0 * sCurve(u); // -20.0 -> -40.0
    buildCurvedApronRibbon(grp, sg, tC - 135, tC - 82, slipIn, slipOut, A.apronMat, 14, 0.156);
    buildCurvedApronRibbon(grp, sg, tC - 135, tC - 82, slipOut, u => slipOut(u) - 1.25, A.padMat, 6, 0.164);
    // Inner gore curb begins cleanly once inner edge clears highway sidewalk (-12.0 m)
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

    // Stage 3: Smooth Plaza Fan-Out (tC - 82 -> tC - 56, opens cleanly into the 3-stall charging plaza)
    const fanIn = u => -27.0 + 2.0 * sCurve(u);    // -27.0 -> -25.0
    const fanOut = u => -40.0 - 16.0 * sCurve(u);  // -40.0 -> -56.0
    buildCurvedApronRibbon(grp, sg, tC - 82, tC - 56, fanIn, fanOut, A.apronMat, 14, 0.156);
    buildCurvedApronRibbon(grp, sg, tC - 82, tC - 56, fanOut, u => fanOut(u) - 1.35, A.padMat, 6, 0.164);
    buildCurvedApronRibbon(grp, sg, tC - 82, tC - 56, u => fanIn(u) + 1.15, fanIn, A.padMat, 6, 0.164);

    // Main pull-through charging plaza + highway-side curb + lounge walkway apron
    buildCurvedApronRibbon(grp, sg, tC - 56, tC + 56, () => -25.0, () => -56.0, A.apronMat, 14, 0.156);
    buildCurvedApronRibbon(grp, sg, tC - 56, tC + 56, () => -23.85, () => -25.0, A.padMat, 6, 0.164);
    buildCurvedApronRibbon(grp, sg, tC - 56, tC + 56, () => -56.0, () => -57.35, A.padMat, 6, 0.164);
    buildCurvedApronRibbon(grp, sg, tC - 42, tC + 42, () => -56.0, () => -74.0, A.padMat, 6, 0.164);

    // Exit Acceleration Slip Ramp (exact mirror of 3-stage entry: Plaza Fan-In -> Constant S-Curve -> Parallel Merge)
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

    putB(0, -24.5, 36, 5.4, 11, 0.18, '#cbd5e1');
    putG(0, -18.9, 36.4, 0.55, 0.4, 4.6);
    for (const bx of [-24, 24]) {
        putB(bx, -22, 2.4, 0.48, 0.85, 0.18, '#7a5c3a');
        putB(bx, -24.5, 2.4, 0.48, 0.85, 0.18, '#7a5c3a');
    }
    for (const tx of [-34, -26, 26, 34]) {
        const tw = facToWorld(st, tx, -29);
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
        [...facToWorld(st, -28, -28), bH],
        [...facToWorld(st, 28, -28), bH]
    );

    const mB = mkInst(grp, A.box, A.rMat, boxes.length);
    boxes.forEach((b, i) => placeAt(mB, i, st.thv, b[0], b[1], b[5], b[2], b[3], b[4], b[6], b[7]));
    const mG = mkInst(grp, A.box, A.cyanGlow, glows.length);
    glows.forEach((g, i) => placeAt(mG, i, st.thv, g[0], g[1], g[5], g[2], g[3], g[4], g[6]));
    addTrees(grp, st.thv, trees);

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
        const lw = facToWorld(st, 0, -24.5);
        boxCols.push(lw[0], lw[1], 18, 5.5, bH, bH + 5.6, cs, sn);
        for (const px of [-66, 66]) {
            const pw = facToWorld(st, px, 14.5);
            boxCols.push(pw[0], pw[1], 0.7, 0.7, bH, bH + 22, cs, sn);
        }
    }
}

export function buildSeg(sg, parent) {
    const R = CONFIG.RADIUS;
    const A = getCityAssets();
    const grp = new THREE.Group();
    const L = sg.L;
    const lamps = [];
    const boxCols = [];
    const segInteriors = [];
    const V = sg.A ? sg.A.V : null;

    const hAt = (s, z) => (V ? renderedTerrainH(V, s, z) : DATUM.VALLEY_H);
    const inBridgeZone = (t) =>
        Boolean(sg.bridges && sg.bridges.some(br => Math.abs(t - br.t) <= br.spanLen * 0.5 + 58));
    const inBridgeSpan = (t) =>
        Boolean(sg.bridges && sg.bridges.some(br => Math.abs(t - br.t) <= br.spanLen * 0.5 + 4));

    // Elevation-following highway & sidewalk ribbon: glides smoothly over +8.0 m city ramps
    // AND arched +5.5 m 3D highway river bridges without ever dipping into the carved riverbed!
    const ribbon = (ta, tb, l0, l1, mat, vl, yOff = 0.14) => {
        const t0 = Math.max(0, Math.min(L, ta));
        const t1 = Math.max(0, Math.min(L, tb));
        const len = t1 - t0;
        if (len < 0.5) return;
        const n = Math.max(2, Math.ceil(len / 6));
        const P = [];
        const Nm = [];
        const UV = [];
        const IDX = [];
        for (let i = 0; i <= n; i++) {
            const t = t0 + (len * i) / n;
            const q0 = segAt(sg, t, l0);
            const q1 = segAt(sg, t, l1);
            const qM = segAt(sg, t, (l0 + l1) * 0.5);
            const hRoad = getHighwayElevation(sg, t);
            const hSec = inBridgeSpan(t)
                ? hRoad
                : Math.max(hRoad, hAt(q0[0], q0[1]), hAt(qM[0], qM[1]), hAt(q1[0], q1[1]));
            const rr = R - (hSec + yOff);

            [q0, q1].forEach((q, k) => {
                const th = sg.thv + q[0] / R;
                P.push(Math.sin(th) * rr, -Math.cos(th) * rr, q[1]);
                Nm.push(-Math.sin(th), Math.cos(th), 0);
                UV.push(k, (t - t0) / vl);
            });
            if (i) {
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
    };

    // Sync Maglev station positions directly with planner.js (safely clear of city embankments!)
    const tA = sg.st[0] ? sg.st[0].t : 175;
    const tB = sg.st[1] ? sg.st[1].t : L - 175;
    const tRoadStart = Math.max(0, (sg.tStart || 0) - 0.5);
    const tRoadEnd = Math.min(L, (sg.tEnd != null ? sg.tEnd : L) + 0.5);

    ribbon(tRoadStart, tRoadEnd, -12, 12, A.roadMat, 16, 0.14);
    ribbon(tRoadStart, tRoadEnd, 12, 16, A.padMat, 4, 0.15);
    [tA, tB].forEach(t => ribbon(t - 50, t + 50, 16, 38, A.padMat, 4, 0.15));

    // Highway street lamps (skip EV Rest Area ramps, DC/Farm driveway mouths & 3D River Bridges)
    for (let t = tRoadStart + 20; t < tRoadEnd - 10; t += 48) {
        if (inBridgeZone(t)) continue;
        for (const sd of [-1, 1]) {
            if (sd === -1 && sg.stops && sg.stops.some(ev => Math.abs(t - ev.t) < 182)) continue;
            if (sg.driveways && sg.driveways.some(dw => dw.sideSign === sd && Math.abs(t - dw.t) < dw.halfW)) continue;
            const q = segAt(sg, t, 10 * sd);
            const hLamp = Math.max(getHighwayElevation(sg, t), hAt(q[0], q[1]));
            lamps.push([q[0], q[1], hLamp]);
        }
    }

    // Elevated Maglev Guideway (pylons over carved river canyons anchor deeply down to -7.5 m!)
    const gStart = Math.max(18, tA - 36);
    const gEnd = Math.min(L - 18, tB + 36);
    const cnt = Math.max(0, Math.floor((gEnd - gStart) / 36));
    const mD = mkInst(grp, A.box, A.rMat, cnt);
    const mP = mkInst(grp, A.box, A.rMat, cnt + 1);
    const deckBase = sg.baseH || DATUM.VALLEY_H;
    for (let i = 0; i <= cnt; i++) {
        const q = segAt(sg, gStart + i * 36, 24);
        const nearRiv = V && Math.abs(q[0] - riverS(q[1], V.rs)) < 38;
        const pyGround = nearRiv ? -7.5 : Math.min(deckBase, hAt(q[0], q[1]) - 0.5);
        const pyH = (deckBase + 6.0) - pyGround;
        placeAt(mP, i, sg.thv, q[0], q[1], pyGround, 2.2, pyH, 3.2, q[2], '#8f96a1');
        boxCols.push(q[0], q[1], 1.15, 1.65, pyGround, deckBase + 6.0, Math.cos(q[2]), Math.sin(q[2]));
        if (i < cnt) {
            const m = segAt(sg, gStart + i * 36 + 18, 24);
            placeAt(mD, i, sg.thv, m[0], m[1], deckBase + 6.0, 36.5, 1.2, 6.5, m[2], '#c6cbd3');
            boxCols.push(m[0], m[1], 18.25, 3.25, deckBase + 6.0, deckBase + 7.2, Math.cos(m[2]), Math.sin(m[2]));
        }
    }

    // Maglev Stations (seated on flat valley ground safely past city embankments)
    sg.st.forEach((st, stIdx) => {
        const s = st.p[0];
        const z = st.p[1];
        const h = st.head;
        const stH = deckBase;
        const cs = Math.cos(h);
        const sn = Math.sin(h);
        const at = (d, c) => [s + cs * d - sn * c, z + sn * d + cs * c];

        const hall = mkInst(grp, A.box, A.bMat, 1);
        placeAt(hall, 0, sg.thv, s, z, stH, 26, 5.5, 14, h, '#c9d3de');
        const hallColStart = boxCols.length;
        boxCols.push(s, z, 13.0, 7.0, stH, stH + 5.5, cs, sn);
        const hallColEnd = boxCols.length;

        const doorFrames = mkInst(grp, A.box, A.rMat, 2);
        const df1 = at(-2.0, -7.12);
        const df2 = at(-2.0, 7.12);
        placeAt(doorFrames, 0, sg.thv, df1[0], df1[1], stH, 3.6, 2.85, 0.32, h, '#0284c7');
        placeAt(doorFrames, 1, sg.thv, df2[0], df2[1], stH, 3.6, 2.85, 0.32, h, '#0284c7');

        const top = mkInst(grp, A.box, A.rMat, 5);
        placeAt(top, 0, sg.thv, s, z, stH + 12, 62, 0.6, 12, h, '#dfe5ec');
        boxCols.push(s, z, 31.0, 6.0, stH + 12.0, stH + 12.6, cs, sn);

        [[-26, -4.5], [-26, 4.5], [26, -4.5], [26, 4.5]].forEach(([d, c], i) => {
            const q = at(d, c);
            placeAt(top, i + 1, sg.thv, q[0], q[1], stH + 7.1, 0.9, 4.9, 0.9, h, '#aeb5bf');
            boxCols.push(q[0], q[1], 0.5, 0.5, stH + 7.1, stH + 12.0, cs, sn);
        });
        lamps.push(
            [...at(-20, 17), stH],
            [...at(20, 17), stH],
            [...at(-20, 31), stH],
            [...at(20, 31), stH]
        );

        const target = {
            type: 'maglev_station',
            label: `Maglev Station (${stIdx === 0 ? 'South' : 'North'})`,
            cyl: sg.cyl,
            thv: sg.thv,
            baseH: stH,
            originS: s,
            originZ: z,
            rot: h,
            facing: 1,
            w: 26, d: 14, h: 12, floors: 2, floorH: 7.1,
            unloadW: 48, unloadD: 18,
            frontS: df1[0], frontZ: df1[1],
            backS: df2[0], backZ: df2[1],
            extMeshes: [
                { mesh: hall, indices: [0] },
                { mesh: doorFrames, indices: [0, 1] }
            ],
            colSource: sg,
            colStart: hallColStart,
            colEnd: hallColEnd
        };
        st.interiorTarget = target;
        segInteriors.push(target);
    });

    if (sg.stops) {
        sg.stops.forEach(ev => buildEVStop(ev, grp, lamps, boxCols, sg));
    }

    // Engineered 3D Highway River Bridges & Approach Embankments
    buildHighwayBridges(sg, grp, lamps, boxCols);

    mkLamps(grp, sg.thv, lamps, deckBase);
    sg.boxCols = new Float32Array(boxCols);
    sg.interiors = segInteriors;
    sg.built = grp;
    parent.add(grp);
}

export function disposeSeg(sg) {
    const g = sg.built;
    if (!g) return;
    unloadInteriorsForSource(sg);
    g.parent.remove(g);
    g.traverse(o => {
        if (o.isInstancedMesh) o.dispose && o.dispose();
        else if (o.isMesh) o.geometry.dispose();
    });
    sg.st.forEach(st => { st.interiorTarget = null; });
    sg.boxCols = null;
    sg.interiors = null;
    sg.built = null;
}