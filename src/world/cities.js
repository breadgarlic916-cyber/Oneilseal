/**
 * Streaming procedural elevated cities (+8.0 m terraces, curved roundabout, custom commercial
 * & civic blocks via `cityBlocks/`, planned development plots, 2x2 high-res tiled decals,
 * 3D front-yard Real Estate signs, buildings/roofs, woodland) with urban river canal cutouts.
 */

import * as THREE from 'three';
import { CONFIG, PAL, ROOFS } from '../config.js';
import { mulberry, riverS, forestD, terrainH } from '../math.js';
import { getCityAssets, placeAt, positionOnCylinder, mkInst, addTrees } from './assets.js';
import { wildBlocked } from './planner.js';
import { unloadInteriorsForSource } from './interiors.js';
import { buildCityTerrace } from './cityTerrace.js';
import { buildSpawn } from './spawnPlaza.js';
import { CITY_GRID, getActiveCityBlocks, streetLineY } from './cityPlan.js';
import { getCityBlockHandler } from './cityBlocks/index.js';
import {
    createYardSignGroup,
    refreshCityYardSigns,
    getYardSignSharedAssets
} from './cityBlocks/yardSigns.js';
import {
    pickParkChargerSpot,
    createParkChargerGroup,
    getParkChargerSharedAssets
} from './cityBlocks/parkChargers.js';
import { buildCityDecalTiles } from './cityBlocks/decalPainter.js';
import { isHouseForSale, ownsBuilding, getBuildingKey } from './ownership.js';

export { buildSpawn, refreshCityYardSigns };

export function buildCity(c, parent) {
    const R = CONFIG.RADIUS;
    const A = getCityAssets();
    const baseH = c.baseH || 0;
    const terraceR = c.terraceR || c.r * 1.20;
    const hs = terraceR + 24;
    const ca = Math.cos(c.a);
    const sa = Math.sin(c.a);

    const rv = (x, y) => Math.abs(c.sc + x * ca - y * sa - riverS(c.zc + x * sa + y * ca, c.rs));
    const nearHw = (x, y, pad) => Math.hypot(x, y) < pad + 27;

    const X = CITY_GRID.X;
    const Y = CITY_GRID.Y;
    const bw = CITY_GRID.BW;
    const bh = CITY_GRID.BH;
    const n = Math.ceil((terraceR * 1.05) / X) + 1;
    const m = Math.ceil((terraceR * 1.05) / Y) + 1;

    const bld = [];
    const towerBld = [];
    const roofs = [];
    const trees = [];
    const boxCols = [];
    const cylCols = [];
    const lamps = [];
    const specials = [];
    const exitSigns = [];
    const buildings = [];
    const blockPaintList = [];
    const yardSignSpecs = [];
    const parkChargerSpecs = [];

    const pushBoxCol = (lx, ly, w, dd, relBaseH, relTopH) => {
        const ws = c.sc + lx * ca - ly * sa;
        const wz = c.zc + lx * sa + ly * ca;
        boxCols.push(ws, wz, w / 2, dd / 2, baseH + relBaseH, baseH + relTopH, ca, sa);
    };

    const registerBuilding = (meta) => {
        const f = meta.facing;
        const frontY = meta.ly + f * (meta.d / 2);
        const backY = meta.ly - f * (meta.d / 2);
        meta.c = c;
        meta.baseH = baseH;
        meta.frontS = c.sc + meta.lx * ca - frontY * sa;
        meta.frontZ = c.zc + meta.lx * sa + frontY * ca;
        meta.backS = c.sc + meta.lx * ca - backY * sa;
        meta.backZ = c.zc + meta.lx * sa + backY * ca;
        buildings.push(meta);
        return meta;
    };

    const has = new Set();
    const addTree = (x, y, h, type, okPad) => {
        if (Math.hypot(x, y) < terraceR - 4 && rv(x, y) > 26 && !nearHw(x, y, okPad)) {
            trees.push([x, y, h, type, baseH]);
        }
    };

    // 1. Deterministic Block & 3D Building Generation from Persistent `c.blocks` Registry
    const activeBlocks = getActiveCityBlocks(c);

    for (let bIdx = 0; bIdx < activeBlocks.length; bIdx++) {
        const blk = activeBlocks[bIdx];
        const { i, j, bx, by, h0, zone } = blk;
        const bRnd = mulberry(((c.seed * 73856093) ^ (i * 19349663) ^ (j * 83492791)) >>> 0);
        has.add(blk.key);

        // Partner block merged into a 2-block Super-Plot (e.g., Solstice Galleria Mall)
        if (zone === 'superblock_part') continue;

        // Registered Custom Commercial / Civic Landmark Blocks (Supermarket, Moving & Storage, Shopping Mall, etc.)
        const customHandler = getCityBlockHandler(zone);
        if (customHandler && typeof customHandler.build3D === 'function') {
            customHandler.build3D(c, blk, {
                ca, sa, baseH, terraceR,
                bld, specials, exitSigns, boxCols, lamps, blockPaintList,
                pushBoxCol, registerBuilding, rv, nearHw
            });
            continue;
        }

        // Empty Planned Development Plots (Civic, Infrastructure & Commercial Districts)
        if (zone === 'plot_civic' || zone === 'plot_infra' || zone === 'plot_commercial' || zone === 'civic_reserved') {
            const plot = blk.plot || {
                category: 'civic',
                label: 'CIVIC PLAZA',
                sublabel: 'Reserved Lot',
                accent: '#38bdf8'
            };
            const sgn = j >= 0 ? 1 : -1;
            blockPaintList.push({ kind: 'plot', zone, plot, bx, by, sgn });

            const pxOff = bw / 2 - 9.0;
            const pyOff = bh / 2 - 11.0;
            for (const sx of [-1, 1]) {
                for (const sy of [-1, 1]) {
                    const lx = bx + sx * pxOff;
                    const ly = by + sy * pyOff;
                    if (!nearHw(lx, ly, 3) && rv(lx, ly) > 26 && Math.hypot(lx, ly) < terraceR - 4) {
                        lamps.push([c.sc + lx * ca - ly * sa, c.zc + lx * sa + ly * ca, baseH]);
                    }
                }
            }
            continue;
        }

        // Urban Park Block (with a compact Hoverbike Solar Recharge Station off the entrance walkway)
        if (zone === 'park') {
            const chSpot = pickParkChargerSpot(bx, by, bw, bh, rv, nearHw, terraceR);
            blockPaintList.push({ kind: 'park', bx, by, charger: chSpot });
            if (chSpot) {
                const ws = c.sc + chSpot.lx * ca - chSpot.ly * sa;
                const wz = c.zc + chSpot.lx * sa + chSpot.ly * ca;
                parkChargerSpecs.push({
                    id: `${c.cyl}|${c.seed}|park|${i},${j}`,
                    ws,
                    wz,
                    head: c.a + chSpot.headOff
                });
            }
            for (let t = 0; t < 90; t++) {
                const tx = bx + (bRnd() - 0.5) * (bw - 10);
                const ty = by + (bRnd() - 0.5) * (bh - 10);
                const pine = bRnd() < 0.25;
                if (Math.hypot(tx - bx, ty - by) < 11 || Math.abs(tx - bx) < 2.5 || Math.abs(ty - by) < 2.5) continue;
                if (chSpot && Math.hypot(tx - chSpot.lx, ty - chSpot.ly) < 7.8) continue;
                addTree(tx, ty, pine ? 7 + bRnd() * 7 : 5 + bRnd() * 7, pine ? 1 : 0, 4);
            }
            continue;
        }

        // Standard Built City Block (0 = Downtown Towers, 1 = Midrise Apartments, 2 = Houses)
        const zoneIdx = zone === 'downtown' ? 0 : zone === 'midrise' ? 1 : 2;
        const lw = zoneIdx === 0 ? 44.5 : zoneIdx === 1 ? 22.25 : 15;
        const nx = Math.round((bw - 7) / lw);
        const rd = (bh - 11) / 2;
        const cw = (bw - 7) / nx;
        const cut = zoneIdx >= 1 && h0 > 0.5 ? Math.floor(nx / 2) : -1;
        const blockDriveways = [];

        blockPaintList.push({ kind: 'zone', zoneIdx, bx, by, cw, cut, driveways: blockDriveways });

        if (cut >= 0) {
            const cxq = bx - (bw - 7) / 2 + (cut + 0.5) * cw;
            for (let t = 0; t < 6; t++) {
                for (const sd of [-1, 1]) {
                    if (t !== 2 && t !== 3) addTree(cxq + sd * (cw / 2 - 2.5), by + (t - 2.5) * 17, 5 + bRnd() * 3, 0, 4);
                }
            }
        }

        for (let r2 = 0; r2 < 2; r2++) {
            for (let q = 0; q < nx; q++) {
                const lotX = bx - (bw - 7) / 2 + (q + 0.5) * cw;
                const ly = by + (r2 ? 1 : -1) * (rd / 2 + 2);
                const bPad = Math.max(cw, rd) / 2;
                if (
                    q === cut ||
                    rv(lotX, ly) < 42 + bPad * 0.45 ||
                    Math.hypot(lotX, ly) + bPad > terraceR - 8 ||
                    nearHw(lotX, ly, bPad + 4) ||
                    (zoneIdx === 2 && bRnd() < 0.08)
                ) continue;

                let lx = lotX;
                const f = r2 ? 1 : -1;
                const col = PAL[zoneIdx][bRnd() * PAL[zoneIdx].length | 0];
                const bSeed = Math.abs((c.seed * 193) ^ (i * 73856093) ^ (j * 19349663) ^ (q * 83492791) ^ (r2 * 1337));
                const mBStart = bld.length;
                const mTStart = towerBld.length;
                const mSStart = specials.length;
                const mEStart = exitSigns.length;
                const colStart = boxCols.length;

                let w, dd, h, floors, floorH, type, label, roofCol = null, garageMeta = null;

                if (zoneIdx === 0) {
                    type = 'tower';
                    w = cw - 2;
                    dd = rd * 0.88;
                    floorH = 4.0;
                    floors = 8 + Math.floor(Math.pow(bRnd(), 1.6) * 13);
                    h = floors * floorH;
                    label = `Tower (${floors}F)`;

                    const tTint = ['#e6f0f8', '#dbeafe', '#e2ecf5', '#d5e6f2', '#ecf3f8'][Math.floor(bRnd() * 5)];
                    towerBld.push([lx, ly, w, dd, h, 0, tTint]);
                    pushBoxCol(lx, ly, w, dd, 0, h);
                    if (h > 56) {
                        const topH = Math.round((h * 0.25) / 4) * 4;
                        towerBld.push([lx, ly, w * 0.68, dd * 0.68, topH, h, tTint]);
                        pushBoxCol(lx, ly, w * 0.68, dd * 0.68, h, h + topH);
                    }
                    specials.push([lx, ly + f * (dd / 2 + 1.3), 8.0, 2.6, 0.28, 3.6, '#334155']);
                    specials.push([lx, ly + f * (dd / 2 + 0.12), 3.6, 0.28, 2.8, 0, '#1e3a5f']);
                    specials.push([lx, ly - f * (dd / 2 + 0.12), 2.0, 0.28, 2.4, 0, '#b91c1c']);
                    exitSigns.push([lx, ly - f * (dd / 2 + 0.26), 0.85, 0.14, 0.30, 2.65]);
                } else if (zoneIdx === 1) {
                    type = 'apartment';
                    w = cw - 2.0;
                    dd = rd * 0.74;
                    floorH = 3.4;
                    floors = 3 + Math.floor(bRnd() * 4);
                    h = floors * floorH;
                    label = `Apartments (${floors}F)`;

                    bld.push([lx, ly, w, dd, h, 0, col]);
                    pushBoxCol(lx, ly, w, dd, 0, h);

                    specials.push([lx, ly + f * (dd / 2 + 1.05), 4.6, 2.1, 0.24, 3.05, '#334155']);
                    specials.push([lx, ly + f * (dd / 2 + 0.12), 2.3, 0.26, 2.45, 0, '#1e3a5f']);
                    specials.push([lx, ly - f * (dd / 2 + 0.12), 1.85, 0.26, 2.35, 0, '#b91c1c']);
                    exitSigns.push([lx, ly - f * (dd / 2 + 0.26), 0.80, 0.14, 0.28, 2.58]);

                    for (let fl = 1; fl < floors; fl++) {
                        const fy = fl * floorH;
                        specials.push([lx, ly + f * (dd / 2 + 1.05), w + 0.3, 2.1, 0.20, fy, '#64748b']);
                        specials.push([lx, ly + f * (dd / 2 + 2.05), w + 0.3, 0.12, 0.95, fy + 0.20, '#334155']);
                    }
                } else {
                    type = 'house';
                    w = 8.4;
                    dd = 13.5 + bRnd() * 4.0;
                    floorH = 3.2;
                    floors = bRnd() < 0.55 ? 2 : 1;
                    h = floors * floorH + 0.1;
                    roofCol = ROOFS[bRnd() * ROOFS.length | 0];
                    label = floors === 2 ? '2-Story House' : '1-Story House';

                    const gSide = (q + r2) % 2 === 0 ? 1 : -1;
                    const gW = 3.70;
                    const gD = 6.50;
                    const gH = 3.15;
                    lx = lotX - gSide * 1.85;
                    const gx = lx + gSide * (w / 2 + gW / 2);
                    const frontY = ly + f * (dd / 2);
                    const gFrontY = frontY + f * 0.30;
                    const gy = gFrontY - f * (gD / 2);

                    bld.push([lx, ly, w, dd, h, 0, col]);
                    pushBoxCol(lx, ly, w, dd, 0, h);
                    const rh = 2.2 + bRnd() * 1.3;
                    roofs.push([lx, ly, w + 0.9, dd + 0.9, rh, h, roofCol]);
                    pushBoxCol(lx, ly, w * 0.65, dd * 0.65, h, h + rh * 0.55);

                    bld.push([gx, gy, gW, gD, gH, 0, col]);
                    pushBoxCol(gx, gy, gW, gD, 0, gH + 0.24);
                    specials.push([gx + gSide * 0.04, gy, gW + 0.16, gD + 0.24, 0.24, gH, roofCol]);
                    specials.push([gx, gFrontY + f * 0.04, 3.06, 0.10, 2.40, 0.04, '#334155']);
                    specials.push([gx, gFrontY + f * 0.09, 2.90, 0.06, 2.30, 0.06, '#e2e8f0']);
                    specials.push([gx, gFrontY + f * 0.13, 2.55, 0.04, 0.36, 1.88, '#1e3a5f']);

                    const pw = Math.min(w * 0.64, 5.1);
                    specials.push([lx, frontY + f * 1.15, pw, 2.2, 0.22, 0, '#94a3b8']);
                    specials.push([lx, frontY + f * 1.15, pw + 0.2, 2.35, 0.20, 2.75, roofCol]);
                    specials.push([lx, frontY + f * 0.12, 1.50, 0.24, 2.35, 0.1, '#7c3f2a']);
                    specials.push([lx, ly - f * (dd / 2 + 0.12), 1.65, 0.24, 2.35, 0.1, '#475569']);

                    garageMeta = { side: gSide, w: gW, d: gD, h: gH, frontProud: 0.30 };

                    const curbY = by + f * (bh / 2);
                    const swInY = by + f * (bh / 2 - 3.5);
                    if (
                        rv(gx, curbY) > 26 &&
                        Math.hypot(gx, curbY) < terraceR - 5 &&
                        !nearHw(gx, curbY, 2)
                    ) {
                        blockDriveways.push({
                            gx,
                            gFrontY,
                            lx,
                            frontY,
                            curbY,
                            swInY,
                            f,
                            gSide
                        });
                    }
                }

                const bMeta = registerBuilding({
                    seed: bSeed,
                    type,
                    label,
                    lx, ly,
                    w, d: dd, h,
                    floors, floorH,
                    unloadW: garageMeta ? w + garageMeta.w * 2 + 2 : w,
                    col, roofCol,
                    garage: garageMeta,
                    facing: f,
                    mBIdx: Array.from({ length: bld.length - mBStart }, (_, k2) => mBStart + k2),
                    mTIdx: Array.from({ length: towerBld.length - mTStart }, (_, k2) => mTStart + k2),
                    mSIdx: Array.from({ length: specials.length - mSStart }, (_, k2) => mSStart + k2),
                    mEIdx: Array.from({ length: exitSigns.length - mEStart }, (_, k2) => mEStart + k2),
                    colStart, colEnd: boxCols.length
                });

                // Place a readable 3D Front-Yard Real Estate Sign for every For-Sale or Owned house
                if (type === 'house' && (isHouseForSale(bMeta) || ownsBuilding(getBuildingKey(bMeta)))) {
                    const gSide = garageMeta ? garageMeta.side : 1;
                    const sx = lx - gSide * 3.05;
                    const sy = ly + f * (dd / 2 + 3.65);
                    if (Math.hypot(sx, sy) < terraceR - 6 && rv(sx, sy) > 26) {
                        yardSignSpecs.push({
                            bldg: bMeta,
                            ws: c.sc + sx * ca - sy * sa,
                            wz: c.zc + sx * sa + sy * ca,
                            head: f > 0 ? c.a : c.a + Math.PI
                        });
                    }
                }

                const sg = r2 ? 1 : -1;
                if (zoneIdx === 2 && bRnd() < 0.72) {
                    const tSide = garageMeta ? -garageMeta.side : (bRnd() < 0.5 ? -1 : 1);
                    addTree(lx + tSide * (1.2 + bRnd() * 2.0), ly + sg * (dd / 2 + 6.4 + bRnd() * 3.0), 5 + bRnd() * 4, 0, 4);
                }
                if (zoneIdx === 1 && bRnd() < 0.35) addTree(lx + (bRnd() - 0.5) * (cw - 3), ly + sg * (dd / 2 + 4.0), 6 + bRnd() * 4, 0, 4);
            }
        }
    }

    // Street grid lines & crosswalks
    const vxs = [];
    const hys = [];
    for (let i = -n; i <= n + 1; i++) vxs.push(i * X);
    for (let j = -m - 1; j <= m; j++) hys.push([streetLineY(j), j === -1 ? 17.2 : 14]);

    // 2. Crisp 2x2 Tiled Curved City Decals (delegated to `cityBlocks/decalPainter.js`)
    const grp = new THREE.Group();
    const decalMats = buildCityDecalTiles(c, grp, {
        blockPaintList, vxs, hys, has, terraceR, hs, baseH, n, m
    });

    // 4 perimeter lamps & 4 ornamental trees on the roundabout island
    for (let k2 = 0; k2 < 4; k2++) {
        const ang = (k2 * Math.PI) / 2 + Math.PI / 4;
        const lx = Math.cos(ang) * 26.8;
        const ly = Math.sin(ang) * 26.8;
        lamps.push([c.sc + lx * ca - ly * sa, c.zc + lx * sa + ly * ca, baseH]);
        const tx = Math.cos(ang) * 7.9;
        const ty = Math.sin(ang) * 7.9;
        trees.push([tx, ty, 6.5, 0, baseH + 0.35]);
    }

    // Surrounding woodland
    const V = c.V;
    const wRnd = mulberry(c.seed * 7 + 913);
    for (let t = 0, wc = 0; t < 1500 && wc < 700; t++) {
        const ang = wRnd() * 6.283;
        const rr2 = terraceR + 130 + 620 * Math.sqrt(wRnd());
        const x = Math.cos(ang) * rr2;
        const y = Math.sin(ang) * rr2;
        const s = c.sc + x * ca - y * sa;
        const z = c.zc + x * sa + y * ca;
        const fd = forestD(c.rs, s, z);
        if (Math.abs(s) > 2060 || (fd < 0.58 && wRnd() > 0.04)) continue;
        const gH = terrainH(V, s, z);
        if (gH < -0.3 || wildBlocked(V, s, z)) continue;
        const pine = (fd > 0.66 || gH > 5) && wRnd() < 0.55;
        trees.push([x, y, pine ? 8 + wRnd() * 8 : 6 + wRnd() * 7, pine ? 1 : 0, gH]);
        wc++;
    }

    const dum = new THREE.Object3D();
    const col = new THREE.Color();
    const put = (mesh, idx, x, y, bs, sx, sy, sz, color) => {
        const s = c.sc + x * ca - y * sa;
        const z = c.zc + x * sa + y * ca;
        const th = c.thv + s / R;
        const rr = R - (baseH + bs);
        dum.position.set(Math.sin(th) * rr, -Math.cos(th) * rr, z);
        dum.rotation.set(0, -c.a, th, 'ZYX');
        dum.scale.set(sx, sy, sz);
        dum.updateMatrix();
        mesh.setMatrixAt(idx, dum.matrix);
        mesh.setColorAt(idx, col.set(color));
    };

    const mB = mkInst(grp, A.box, A.bMat, bld.length);
    const mT = mkInst(grp, A.box, A.towerMat, towerBld.length);
    const mR = mkInst(grp, A.roof, A.rMat, roofs.length);
    const mS = mkInst(grp, A.box, A.rMat, specials.length);
    const mE = mkInst(grp, A.box, A.greenGlow, exitSigns.length);
    bld.forEach((b, i) => put(mB, i, b[0], b[1], b[5], b[2], b[4], b[3], b[6]));
    towerBld.forEach((b, i) => put(mT, i, b[0], b[1], b[5], b[2], b[4], b[3], b[6]));
    roofs.forEach((r, i) => put(mR, i, r[0], r[1], r[5], r[2], r[4], r[3], r[6]));
    specials.forEach((sp, i) => put(mS, i, sp[0], sp[1], sp[5], sp[2], sp[4], sp[3], sp[6]));
    if (mE) {
        exitSigns.forEach((es, i) => {
            const s = c.sc + es[0] * ca - es[1] * sa;
            const z = c.zc + es[0] * sa + es[1] * ca;
            const th = c.thv + s / R;
            const rr = R - (baseH + es[5]);
            dum.position.set(Math.sin(th) * rr, -Math.cos(th) * rr, z);
            dum.rotation.set(0, -c.a, th, 'ZYX');
            dum.scale.set(es[2], es[4], es[3]);
            dum.updateMatrix();
            mE.setMatrixAt(i, dum.matrix);
        });
    }

    // Spawn 3D Front-Yard Real Estate Signs (shared geometries & cached readable textures)
    const yardSigns = [];
    for (let i = 0; i < yardSignSpecs.length; i++) {
        const sp = yardSignSpecs[i];
        const signGrp = createYardSignGroup(sp.bldg);
        positionOnCylinder(signGrp, c.thv + sp.ws / R, sp.wz, baseH + 0.10, sp.head);
        grp.add(signGrp);
        yardSigns.push({
            cyl: c.cyl,
            thv: c.thv,
            s: sp.ws,
            z: sp.wz,
            baseH,
            bldg: sp.bldg,
            group: signGrp,
            board: signGrp.userData.board,
            hitMesh: signGrp.userData.hitMesh
        });
    }

    // Spawn 3D City Park Hoverbike Recharge Stations (1 per park, clear of walkways & trees)
    const parkChargers = [];
    for (let i = 0; i < parkChargerSpecs.length; i++) {
        const sp = parkChargerSpecs[i];
        const chGrp = createParkChargerGroup();
        positionOnCylinder(chGrp, c.thv + sp.ws / R, sp.wz, baseH + 0.10, sp.head);
        grp.add(chGrp);

        const chCs = Math.cos(sp.head);
        const chSn = Math.sin(sp.head);
        const toChW = (lx, lz) => [sp.ws + lx * chCs - lz * chSn, sp.wz + lx * chSn + lz * chCs];

        // Compact colliders strictly for the side charging pedestal & rear canopy posts (pad stays 100% open!)
        const [pedS, pedZ] = toChW(-0.35, 1.38);
        boxCols.push(pedS, pedZ, 0.28, 0.24, baseH, baseH + 1.65, chCs, chSn);
        for (const pz of [-1.24, 1.24]) {
            const [pS, pZ] = toChW(-1.62, pz);
            boxCols.push(pS, pZ, 0.12, 0.12, baseH, baseH + 2.75, chCs, chSn);
        }

        parkChargers.push({
            id: sp.id,
            cyl: c.cyl,
            thv: c.thv,
            s: sp.ws,
            z: sp.wz,
            pedS,
            pedZ,
            head: sp.head,
            baseH,
            group: chGrp,
            hitMesh: chGrp.userData.hitMesh,
            ringMat: chGrp.userData.ringMat,
            statusMat: chGrp.userData.statusMat,
            outerRing: chGrp.userData.outerRing
        });
    }

    addTrees(grp, c.thv, trees.map(t => [c.sc + t[0] * ca - t[1] * sa, c.zc + t[0] * sa + t[1] * ca, t[2], t[3] || 0, t[4] || 0]));
    trees.forEach(t => {
        const ws = c.sc + t[0] * ca - t[1] * sa;
        const wz = c.zc + t[0] * sa + t[1] * ca;
        const g0 = t[4] || 0;
        cylCols.push(ws, wz, 0.42, g0, g0 + t[2]);
    });

    const mIsland = mkInst(grp, A.cyl, A.rMat, 3);
    placeAt(mIsland, 0, c.thv, c.sc, c.zc, baseH - 0.06, 10.2, 0.44, 10.2, 0, '#4d9a52');
    placeAt(mIsland, 1, c.thv, c.sc, c.zc, baseH + 0.35, 3.6, 0.65, 3.6, 0, '#cbd5e1');
    placeAt(mIsland, 2, c.thv, c.sc, c.zc, baseH + 0.95, 1.1, 3.4, 1.1, 0, '#94a3b8');
    cylCols.push(c.sc, c.zc, 10.2, baseH, baseH + 0.38);
    cylCols.push(c.sc, c.zc, 3.6, baseH + 0.35, baseH + 1.0);
    cylCols.push(c.sc, c.zc, 1.15, baseH + 0.95, baseH + 4.35);

    buildCityTerrace(c, grp, vxs, hys, boxCols, lamps);

    c.colRad = terraceR + 820;
    c.decalMats = decalMats;
    c.boxCols = new Float32Array(boxCols);
    c.cylCols = new Float32Array(cylCols);
    c.mB = mB;
    c.mT = mT;
    c.mR = mR;
    c.mS = mS;
    c.mE = mE;
    c.buildings = buildings;
    c.yardSigns = yardSigns;
    c.parkChargers = parkChargers;
    c.built = grp;
    parent.add(grp);
}

export function disposeCity(c) {
    const g = c.built;
    if (!g) return;
    unloadInteriorsForSource(c);
    const A = getCityAssets();
    const signShared = getYardSignSharedAssets();
    const chargerShared = getParkChargerSharedAssets();
    const sharedMats = new Set([
        A.rMat, A.bMat, A.towerMat, A.tMat, A.cMat, A.metalMat, A.glassMat,
        A.poleMat, A.headMat, A.glowMat, A.roadMat, A.apronMat, A.padMat,
        A.trailMat, A.cyanGlow, A.greenGlow, A.orangeGlow, A.limeGlow,
        ...signShared.mats,
        ...chargerShared.mats
    ]);
    const sharedGeos = new Set([...signShared.geos, ...chargerShared.geos]);
    g.parent.remove(g);
    g.traverse(o => {
        if (o.isInstancedMesh) o.dispose && o.dispose();
        else if (o.isMesh) {
            if (o.geometry && !sharedGeos.has(o.geometry)) o.geometry.dispose();
            const mats = Array.isArray(o.material) ? o.material : [o.material];
            for (const mat of mats) {
                if (mat && !sharedMats.has(mat)) {
                    if (mat.map) mat.map.dispose();
                    mat.dispose();
                }
            }
        }
    });
    c.built = null;
    c.decalMats = null;
    c.boxCols = null;
    c.cylCols = null;
    c.mB = null;
    c.mT = null;
    c.mR = null;
    c.mS = null;
    c.mE = null;
    c.buildings = null;
    c.yardSigns = null;
    c.parkChargers = null;
    c.canalOutfalls = [];
}