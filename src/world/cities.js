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
    createParkChargerGroup,
    getParkChargerSharedAssets
} from './cityBlocks/parkChargers.js';
import { placeCityHoverbikeChargers } from './cityBlocks/cityChargerPlanner.js';
import { buildCityDecalTiles } from './cityBlocks/decalPainter.js';
import {
    createCityExteriorBuilder,
    getExteriorArchAssets
} from './cityBlocks/exteriors/builder.js';
import {
    buildHouseExterior,
    buildApartmentExterior
} from './cityBlocks/exteriors/residential.js';
import { buildTowerExterior } from './cityBlocks/exteriors/tower.js';
import { isHouseForSale, ownsBuilding, getBuildingKey } from './ownership.js';
import { getCityElevationAt } from './cityStyles/registry.js';
import { buildOverwalkCity3D } from './cityStyles/overwalk/overwalkBuilder.js';
import { pointInPolygon } from './cityStyles/planarGraph.js';
import { subdivideCurbFrontageLots } from './cityStyles/parcelSubdivision.js';
import {
    getBlockPlotOverride,
    planResidentialBlockPlots
} from './cityHall/masterArchitect/plotPlanner.js';
import {
    getCitySemiAxes,
    cityLocalInsideRim,
    cityWorldSignedRimDist
} from './macro/islandMacroGeometry.js';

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
    const nearHw = (x, y, pad) => {
        if (c.roundabouts && c.roundabouts.length) {
            for (let r = 0; r < c.roundabouts.length; r++) {
                const rb = c.roundabouts[r];
                if (Math.hypot(x - rb.x, y - rb.y) < (rb.rOuter || 22) + pad + 2) return true;
            }
            return false;
        }
        return c.hasRoundabout === false ? false : Math.hypot(x, y) < pad + 27;
    };
    const elevAtLocal = (x, y) => getCityElevationAt(c, c.sc + x * ca - y * sa, c.zc + x * sa + y * ca);

    const X = CITY_GRID.X;
    const Y = CITY_GRID.Y;
    const bw = CITY_GRID.BW;
    const bh = CITY_GRID.BH;
    const { rx, ry } = getCitySemiAxes(c);
    const n = Math.ceil((rx * 1.05) / X) + 1;
    const m = Math.ceil((ry * 1.05) / Y) + 1;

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
    const houseBasementCuts = [];
    const yardSignSpecs = [];
    const ext = createCityExteriorBuilder(c);

    const pushBoxCol = (lx, ly, w, dd, relBaseH, relTopH, rotOff = 0, elevOff = 0) => {
        const ws = c.sc + lx * ca - ly * sa;
        const wz = c.zc + lx * sa + ly * ca;
        const effA = c.a + rotOff;
        boxCols.push(ws, wz, w / 2, dd / 2, baseH + elevOff + relBaseH, baseH + elevOff + relTopH, Math.cos(effA), Math.sin(effA));
    };

    const registerBuilding = (meta) => {
        const f = meta.facing;
        const rotOff = meta.rotOff || 0;
        const effElevOff = meta.elevOff != null ? meta.elevOff : (elevAtLocal(meta.lx, meta.ly) - baseH);
        const cb = Math.cos(rotOff);
        const sb = Math.sin(rotOff);
        const fx = meta.lx - (f * (meta.d / 2)) * sb;
        const fy = meta.ly + (f * (meta.d / 2)) * cb;
        const bkx = meta.lx + (f * (meta.d / 2)) * sb;
        const bky = meta.ly - (f * (meta.d / 2)) * cb;
        meta.c = c;
        meta.rotOff = rotOff;
        meta.elevOff = effElevOff;
        meta.baseH = baseH + effElevOff;
        meta.frontS = c.sc + fx * ca - fy * sa;
        meta.frontZ = c.zc + fx * sa + fy * ca;
        meta.backS = c.sc + bkx * ca - bky * sa;
        meta.backZ = c.zc + bkx * sa + bky * ca;
        buildings.push(meta);
        return meta;
    };

    const has = new Set();
    const isClassicOval = !c.planarGraph && !(c.roadPaths && c.roadPaths.length);
    const treeRimPad = isClassicOval ? 27.5 : 4;
    const addTree = (x, y, h, type, okPad) => {
        if (cityLocalInsideRim(c, x, y, treeRimPad) && rv(x, y) > 26 && !nearHw(x, y, okPad)) {
            trees.push([x, y, h, type, elevAtLocal(x, y)]);
        }
    };

    // 1. Deterministic Block & 3D Building Generation from Persistent `c.blocks` Registry
    const activeBlocks = getActiveCityBlocks(c);

    if (c.layoutStyle === 'overwalk_city') {
        buildOverwalkCity3D(c, {
            ca, sa, baseH, terraceR, semiAxes: { rx, ry },
            bld, specials, exitSigns, boxCols, lamps, blockPaintList, ext,
            pushBoxCol, registerBuilding, rv, nearHw, addTree, getCityBlockHandler,
            yardSignSpecs,
            bRndFactory: (bi, bj) => mulberry(((c.seed * 73856093) ^ (bi * 19349663) ^ (bj * 83492791)) >>> 0)
        });
    } else for (let bIdx = 0; bIdx < activeBlocks.length; bIdx++) {
        const blk = activeBlocks[bIdx];
        const { i, j, bx, by, h0, zone } = blk;
        const bRnd = mulberry(((c.seed * 73856093) ^ (i * 19349663) ^ (j * 83492791)) >>> 0);
        has.add(blk.key);

        // Partner block merged into a 2-block Super-Plot (e.g., Solstice Galleria Mall)
        if (zone === 'superblock_part') continue;

        // Registered Custom Commercial / Civic Landmark Blocks (Supermarket, Moving & Storage, Shopping Mall, City Hall, Library)
        const customHandler = getCityBlockHandler(zone);
        if (customHandler && typeof customHandler.build3D === 'function') {
            const padX = blk.superBlock ? blk.superBlock.cx : bx;
            const padY = blk.superBlock ? blk.superBlock.cy : by;
            const blkElevOff = blk.padElevOff != null ? blk.padElevOff : (elevAtLocal(padX, padY) - baseH);
            const bld0 = bld.length;
            const sp0 = specials.length;
            const ex0 = exitSigns.length;
            const bp0 = blockPaintList.length;
            customHandler.build3D(c, blk, {
                ca, sa, baseH: baseH + blkElevOff, terraceR,
                bld, specials, exitSigns, boxCols, lamps, blockPaintList,
                ext,
                pushBoxCol: (lx, ly, w, dd, rb, rt) => pushBoxCol(lx, ly, w, dd, rb, rt, 0, blkElevOff),
                registerBuilding: (meta) => registerBuilding({ ...meta, elevOff: blkElevOff }),
                rv, nearHw
            });
            for (let q = bp0; q < blockPaintList.length; q++) {
                blockPaintList[q].localEdges = blk.localEdges || null;
                blockPaintList[q].curbPts = blk.curbPts || null;
            }
            if (Math.abs(blkElevOff) > 0.001) {
                for (let q = bld0; q < bld.length; q++) bld[q][5] += blkElevOff;
                for (let q = sp0; q < specials.length; q++) specials[q][5] += blkElevOff;
                for (let q = ex0; q < exitSigns.length; q++) exitSigns[q][5] += blkElevOff;
            }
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
            blockPaintList.push({
                kind: 'plot', zone, plot, bx, by, sgn,
                bw: blk.bw || bw, bh: blk.bh || bh, rotOff: blk.rotOff || 0,
                localEdges: blk.localEdges || null,
                curbPts: blk.curbPts || null
            });

            const pRot = blk.rotOff || 0;
            const pCb = Math.cos(pRot);
            const pSb = Math.sin(pRot);
            const pxOff = (blk.bw || bw) / 2 - 9.0;
            const pyOff = (blk.bh || bh) / 2 - 11.0;
            for (const sx of [-1, 1]) {
                for (const sy of [-1, 1]) {
                    const dx = sx * pxOff;
                    const dy = sy * pyOff;
                    const lx = bx + dx * pCb - dy * pSb;
                    const ly = by + dx * pSb + dy * pCb;
                    if (!nearHw(lx, ly, 3) && rv(lx, ly) > 26 && cityLocalInsideRim(c, lx, ly, 4)) {
                        lamps.push([c.sc + lx * ca - ly * sa, c.zc + lx * sa + ly * ca, elevAtLocal(lx, ly)]);
                    }
                }
            }
            continue;
        }

        // Urban Park Block (oval, radial_plaza, meadow_pond, terraced_meadow, or river_greenway)
        if (zone === 'park') {
            const pBW = blk.bw || bw;
            const pBH = blk.bh || bh;
            const pRot = blk.rotOff || 0;
            const pCb = Math.cos(pRot);
            const pSb = Math.sin(pRot);
            const pStyle = blk.parkStyle || 'oval';
            blockPaintList.push({
                kind: 'park', bx, by, bw: pBW, bh: pBH, rotOff: pRot, parkStyle: pStyle,
                charger: null, localEdges: blk.localEdges || null,
                curbPts: blk.curbPts || null
            });
            const curbPoly = blk.curbPts && blk.curbPts.length >= 3 ? blk.curbPts : null;
            const insideCurbSafe = (px, py) => {
                if (!curbPoly) return true;
                if (!pointInPolygon(px, py, curbPoly)) return false;
                // Keep tree trunks >= 4.2 m inside the curb edge so foliage never overhangs the street
                for (let ei = 0; ei < curbPoly.length; ei++) {
                    const a = curbPoly[ei], b = curbPoly[(ei + 1) % curbPoly.length];
                    const ex = b[0] - a[0], ey = b[1] - a[1];
                    const l2 = ex * ex + ey * ey || 1;
                    const t = Math.max(0, Math.min(1, ((px - a[0]) * ex + (py - a[1]) * ey) / l2));
                    if (Math.hypot(px - (a[0] + t * ex), py - (a[1] + t * ey)) < 4.2) return false;
                }
                return true;
            };
            let minPX = bx - pBW * 0.5, maxPX = bx + pBW * 0.5, minPY = by - pBH * 0.5, maxPY = by + pBH * 0.5;
            if (curbPoly) {
                minPX = 1e9; maxPX = -1e9; minPY = 1e9; maxPY = -1e9;
                for (let ci = 0; ci < curbPoly.length; ci++) {
                    if (curbPoly[ci][0] < minPX) minPX = curbPoly[ci][0];
                    if (curbPoly[ci][0] > maxPX) maxPX = curbPoly[ci][0];
                    if (curbPoly[ci][1] < minPY) minPY = curbPoly[ci][1];
                    if (curbPoly[ci][1] > maxPY) maxPY = curbPoly[ci][1];
                }
            }
            const treeCount = pStyle === 'pocket_grove'
                ? Math.max(8, Math.min(46, Math.round((blk.faceArea || (pBW * pBH)) / 145)))
                : pStyle === 'river_greenway'
                    ? 68
                    : pStyle === 'radial_plaza'
                        ? 54
                        : 84;
            const attempts = curbPoly ? treeCount * 2 : treeCount;
            let placed = 0;
            for (let t = 0; t < attempts && placed < treeCount; t++) {
                let tx, ty, dx, dy;
                if (curbPoly) {
                    tx = minPX + bRnd() * (maxPX - minPX);
                    ty = minPY + bRnd() * (maxPY - minPY);
                    if (!insideCurbSafe(tx, ty)) continue;
                    const rx = tx - bx, ry = ty - by;
                    dx = rx * pCb + ry * pSb;
                    dy = -rx * pSb + ry * pCb;
                } else {
                    dx = (bRnd() - 0.5) * (pBW - 10);
                    dy = (bRnd() - 0.5) * (pBH - 10);
                    tx = bx + dx * pCb - dy * pSb;
                    ty = by + dx * pSb + dy * pCb;
                }
                const pine = bRnd() < (pStyle === 'terraced_meadow' ? 0.45 : 0.25);
                if (pStyle === 'radial_plaza' && Math.hypot(dx, dy) < 22) continue;
                if (pStyle === 'meadow_pond' && Math.hypot(dx - 8, dy + 6) < 16) continue;
                if (pStyle !== 'pocket_grove' && (Math.hypot(dx, dy) < 11 || Math.abs(dx) < 2.8 || Math.abs(dy) < 2.8)) continue;
                if (pStyle === 'pocket_grove' && Math.hypot(dx, dy) < 6.5) continue;
                addTree(tx, ty, pine ? 7 + bRnd() * 7 : 5 + bRnd() * 7, pine ? 1 : 0, 4);
                placed++;
            }
            continue;
        }

        // Standard Built City Block (0 = Downtown Towers, 1 = Midrise Apartments, 2 = Houses)
        const blkW = blk.bw || bw;
        const blkH = blk.bh || bh;
        const rotOff = blk.rotOff || 0;
        const cb = Math.cos(rotOff);
        const sb = Math.sin(rotOff);
        const toCity = (dx, dy) => [bx + dx * cb - dy * sb, by + dx * sb + dy * cb];
        const zoneIdx = zone === 'downtown' ? 0 : zone === 'midrise' ? 1 : 2;

        // Planar Road-Graph Cities & ALL Residential Blocks (Single Source of Truth with Master Architect!):
        // Routing every residential block through `planResidentialBlockPlots` guarantees 0 plot-count,
        // plot-index, or house-position drift before and after designing custom houses across all 5 styles!
        const hasPlanarCurb = Boolean(c.planarGraph && blk.curbPts && blk.curbPts.length >= 3);
        const plotOverride = zoneIdx === 2 ? getBlockPlotOverride(c, blk.key) : null;
        if (hasPlanarCurb || zoneIdx === 2) {
            const resPlan = zoneIdx === 2
                ? planResidentialBlockPlots(c, blk, {
                    targetPlotCount: plotOverride ? plotOverride.plotCount : null,
                    clearance: { rv, nearHw, terraceR, isPlanar: hasPlanarCurb }
                })
                : null;
            const lots = resPlan
                ? resPlan.lots
                : subdivideCurbFrontageLots(blk, { zoneIdx, bRnd, rv, nearHw, terraceR });
            if (zoneIdx === 2) blk.plotCount = lots.length;
            const blockDriveways = [];
            const alleyCut = (!hasPlanarCurb && resPlan && resPlan.alleyCut != null) ? resPlan.alleyCut : -1;
            const gridCw = hasPlanarCurb
                ? undefined
                : (alleyCut >= 0 && resPlan && resPlan.defaultCw
                    ? resPlan.defaultCw
                    : (blkW - 7) / Math.max(1, Math.ceil(lots.length / 2)));
            blockPaintList.push({
                kind: 'zone', zoneIdx, bx, by, bw: blkW, bh: blkH,
                rotOff: hasPlanarCurb ? 0 : rotOff,
                curbFrontage: hasPlanarCurb,
                cw: gridCw,
                cut: alleyCut,
                driveways: blockDriveways,
                localEdges: blk.localEdges || null,
                curbPts: blk.curbPts || null
            });
            if (alleyCut >= 0 && gridCw) {
                const cxLocal = -(blkW - 7) / 2 + (alleyCut + 0.5) * gridCw;
                for (let t = 0; t < 6; t++) {
                    for (const sd of [-1, 1]) {
                        if (t !== 2 && t !== 3) {
                            const [tx, ty] = toCity(cxLocal + sd * (gridCw / 2 - 2.5), (t - 2.5) * 17);
                            addTree(tx, ty, 5 + bRnd() * 3, 0, 4);
                        }
                    }
                }
            }

            for (let li = 0; li < lots.length; li++) {
                const lot = lots[li];
                const f = lot.facing;
                const lRot = lot.rotOff;
                const col = PAL[zoneIdx][bRnd() * PAL[zoneIdx].length | 0];
                const bSeed = Math.abs((c.seed * 193) ^ (i * 73856093) ^ (j * 2654435761) ^ (lot.edgeIdx * 19349663) ^ (lot.q * 83492791) ^ (li * 1337));
                const mBStart = bld.length;
                const mTStart = towerBld.length;
                const mSStart = specials.length;
                const mEStart = exitSigns.length;
                const colStart = boxCols.length;
                const bElevOff = blk.padElevOff != null ? blk.padElevOff : (elevAtLocal(lot.lx, lot.ly) - baseH);

                let h, floors, floorH, type, label, roofCol = null, garageMeta = null;
                if (zoneIdx === 0) {
                    type = 'tower';
                    floorH = 4.0;
                    floors = 8 + Math.floor(Math.pow(bRnd(), 1.6) * 13);
                    h = floors * floorH;
                    label = `Tower (${floors}F)`;
                    pushBoxCol(lot.lx, lot.ly, lot.w, lot.dd, 0, h, lRot, bElevOff);
                    exitSigns.push([lot.exLoc[0], lot.exLoc[1], 0.85, 0.14, 0.30, 2.65 + bElevOff, lRot]);
                } else if (zoneIdx === 1) {
                    type = 'apartment';
                    floorH = 3.4;
                    floors = 3 + Math.floor(bRnd() * 4);
                    h = floors * floorH;
                    label = `Apartments (${floors}F)`;
                    pushBoxCol(lot.lx, lot.ly, lot.w, lot.dd, 0, h, lRot, bElevOff);
                    exitSigns.push([lot.exLoc[0], lot.exLoc[1], 0.80, 0.14, 0.28, 2.58 + bElevOff, lRot]);
                } else {
                    type = 'house';
                    floorH = 3.2;
                    // Draw default floor & roof randoms unconditionally so customizing 1 plot
                    // never shifts PRNG state or flips neighboring houses' floor counts/roofs!
                    const defFloors = bRnd() < 0.55 ? 2 : 1;
                    roofCol = ROOFS[bRnd() * ROOFS.length | 0];
                    const defRh = 2.2 + bRnd() * 1.3;
                    floors = lot.customPlan ? lot.customPlan.floors : defFloors;
                    h = floors * floorH + 0.1;
                    label = lot.customPlan
                        ? `Custom ${floors}-Story House`
                        : (floors === 2 ? '2-Story House' : '1-Story House');

                    pushBoxCol(lot.lx, lot.ly, lot.w, lot.dd, 0, h, lRot, bElevOff);
                    // Classic blueprints & default houses get a real pitched hip roof pyramid;
                    // Modern stepped blueprints (`roofStyle === 'modern_parapet'`) emit clean modern parapet caps!
                    if (!(lot.customPlan && lot.customPlan.roofStyle === 'modern_parapet')) {
                        roofs.push([lot.lx, lot.ly, lot.w + 0.9, lot.dd + 0.9, defRh, h + bElevOff, roofCol, lRot]);
                        pushBoxCol(lot.lx, lot.ly, lot.w * 0.65, lot.dd * 0.65, h, h + defRh * 0.55, lRot, bElevOff);
                    }
                    pushBoxCol(lot.gx, lot.gy, lot.gW, lot.gD, 0, lot.gH + 0.24, lRot, bElevOff);

                    garageMeta = { side: lot.gSide, w: lot.gW, d: lot.gD, h: lot.gH, frontProud: 0.30 };
                    if (lot.driveway) blockDriveways.push(lot.driveway);
                    if (!lot.customPlan || lot.customPlan.hasBasement) {
                        // Cut decal strictly 0.08 m inside outer `0.24 m` wall (`w - 0.16`) so
                        // outside grass stays flush to the exterior wall with ZERO green bleed inside the basement!
                        houseBasementCuts.push({ lx: lot.lx, ly: lot.ly, w: lot.w - 0.16, d: lot.dd - 0.16, rotOff: lRot });
                    }
                }

                const bMeta = registerBuilding({
                    seed: bSeed,
                    type,
                    label,
                    blkKey: blk.key,
                    plotIndex: li,
                    customPlan: lot.customPlan || null,
                    lx: lot.lx, ly: lot.ly,
                    w: lot.w, d: lot.dd, h,
                    floors, floorH,
                    rotOff: lRot,
                    elevOff: bElevOff,
                    unloadW: garageMeta ? lot.w + garageMeta.w * 2 + 2 : lot.w,
                    col, roofCol,
                    garage: garageMeta,
                    facing: f,
                    mBIdx: Array.from({ length: bld.length - mBStart }, (_, k2) => mBStart + k2),
                    mTIdx: Array.from({ length: towerBld.length - mTStart }, (_, k2) => mTStart + k2),
                    mSIdx: Array.from({ length: specials.length - mSStart }, (_, k2) => mSStart + k2),
                    mEIdx: Array.from({ length: exitSigns.length - mEStart }, (_, k2) => mEStart + k2),
                    colStart, colEnd: boxCols.length
                });

                if (type === 'house') bMeta.extRanges = buildHouseExterior(ext, bMeta);
                else if (type === 'apartment') bMeta.extRanges = buildApartmentExterior(ext, bMeta);
                else if (type === 'tower') bMeta.extRanges = buildTowerExterior(ext, bMeta);

                if (type === 'house' && lot.yardSign && (isHouseForSale(bMeta) || ownsBuilding(getBuildingKey(bMeta)))) {
                    const [sx, sy] = lot.yardSign;
                    if (cityLocalInsideRim(c, sx, sy, 6) && rv(sx, sy) > 26) {
                        yardSignSpecs.push({
                            bldg: bMeta,
                            ws: c.sc + sx * ca - sy * sa,
                            wz: c.zc + sx * sa + sy * ca,
                            head: (f > 0 ? c.a : c.a + Math.PI) + lRot,
                            baseH: elevAtLocal(sx, sy)
                        });
                    }
                }
                const lotTreeH = (zoneIdx === 1 ? 6 : 5) + bRnd() * 4;
                if (lot.treeSpot) {
                    const [tx, ty] = lot.treeSpot;
                    if (!hasPlanarCurb || pointInPolygon(tx, ty, blk.curbPts)) {
                        addTree(tx, ty, lotTreeH, 0, 4);
                    }
                }
            }
            continue;
        }

        const lw = zoneIdx === 0 ? 44.5 : zoneIdx === 1 ? 22.25 : 15;
        const nx = Math.max(1, Math.round((blkW - 7) / lw));
        const rd = (blkH - 11) / 2;
        const cw = (blkW - 7) / nx;
        const cut = zoneIdx >= 1 && h0 > 0.5 && nx >= 3 ? Math.floor(nx / 2) : -1;
        const blockDriveways = [];

        blockPaintList.push({
            kind: 'zone', zoneIdx, bx, by, bw: blkW, bh: blkH, rotOff, cw, cut,
            driveways: blockDriveways, localEdges: blk.localEdges || null,
            curbPts: blk.curbPts || null
        });

        if (cut >= 0) {
            const cxLocal = -(blkW - 7) / 2 + (cut + 0.5) * cw;
            for (let t = 0; t < 6; t++) {
                for (const sd of [-1, 1]) {
                    if (t !== 2 && t !== 3) {
                        const [tx, ty] = toCity(cxLocal + sd * (cw / 2 - 2.5), (t - 2.5) * 17);
                        addTree(tx, ty, 5 + bRnd() * 3, 0, 4);
                    }
                }
            }
        }

        let gridHouseCount = 0;
        for (let r2 = 0; r2 < 2; r2++) {
            for (let q = 0; q < nx; q++) {
                const lotDX = -(blkW - 7) / 2 + (q + 0.5) * cw;
                const lyLocal = (r2 ? 1 : -1) * (rd / 2 + 2);
                const [testX, testY] = toCity(lotDX, lyLocal);
                const bPad = Math.max(cw, rd) / 2;
                if (
                    q === cut ||
                    rv(testX, testY) < 42 + bPad * 0.45 ||
                    !cityLocalInsideRim(c, testX, testY, bPad + (isClassicOval ? 22 : 8)) ||
                    nearHw(testX, testY, bPad + 4) ||
                    (zoneIdx === 2 && bRnd() < 0.08)
                ) continue;

                let dxLoc = lotDX;
                const f = r2 ? 1 : -1;
                const col = PAL[zoneIdx][bRnd() * PAL[zoneIdx].length | 0];
                const bSeed = Math.abs((c.seed * 193) ^ (i * 73856093) ^ (j * 19349663) ^ (q * 83492791) ^ (r2 * 1337));
                const mBStart = bld.length;
                const mTStart = towerBld.length;
                const mSStart = specials.length;
                const mEStart = exitSigns.length;
                const colStart = boxCols.length;

                let w, dd, h, floors, floorH, type, label, roofCol = null, garageMeta = null;
                let lx, ly, bElevOff;

                if (zoneIdx === 0) {
                    type = 'tower';
                    w = cw - 2;
                    dd = rd * 0.88;
                    floorH = 4.0;
                    floors = 8 + Math.floor(Math.pow(bRnd(), 1.6) * 13);
                    h = floors * floorH;
                    label = `Tower (${floors}F)`;
                    [lx, ly] = toCity(dxLoc, lyLocal);
                    bElevOff = elevAtLocal(lx, ly) - baseH;

                    pushBoxCol(lx, ly, w, dd, 0, h, rotOff, bElevOff);
                    const [exX, exY] = toCity(dxLoc, lyLocal - f * (dd / 2 + 0.26));
                    exitSigns.push([exX, exY, 0.85, 0.14, 0.30, 2.65 + bElevOff, rotOff]);
                } else if (zoneIdx === 1) {
                    type = 'apartment';
                    w = cw - 2.0;
                    dd = rd * 0.74;
                    floorH = 3.4;
                    floors = 3 + Math.floor(bRnd() * 4);
                    h = floors * floorH;
                    label = `Apartments (${floors}F)`;
                    [lx, ly] = toCity(dxLoc, lyLocal);
                    bElevOff = elevAtLocal(lx, ly) - baseH;

                    pushBoxCol(lx, ly, w, dd, 0, h, rotOff, bElevOff);
                    const [exX, exY] = toCity(dxLoc, lyLocal - f * (dd / 2 + 0.26));
                    exitSigns.push([exX, exY, 0.80, 0.14, 0.28, 2.58 + bElevOff, rotOff]);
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
                    dxLoc = lotDX - gSide * 1.85;
                    const gxLoc = dxLoc + gSide * (w / 2 + gW / 2);
                    const frontYLoc = lyLocal + f * (dd / 2);
                    const gFrontYLoc = frontYLoc + f * 0.30;
                    const gyLoc = gFrontYLoc - f * (gD / 2);

                    [lx, ly] = toCity(dxLoc, lyLocal);
                    const [gx, gy] = toCity(gxLoc, gyLoc);
                    bElevOff = elevAtLocal(lx, ly) - baseH;

                    pushBoxCol(lx, ly, w, dd, 0, h, rotOff, bElevOff);
                    const rh = 2.2 + bRnd() * 1.3;
                    roofs.push([lx, ly, w + 0.9, dd + 0.9, rh, h + bElevOff, roofCol, rotOff]);
                    pushBoxCol(lx, ly, w * 0.65, dd * 0.65, h, h + rh * 0.55, rotOff, bElevOff);
                    pushBoxCol(gx, gy, gW, gD, 0, gH + 0.24, rotOff, bElevOff);

                    garageMeta = { side: gSide, w: gW, d: gD, h: gH, frontProud: 0.30 };
                    houseBasementCuts.push({ lx, ly, w: w - 0.72, d: dd - 0.72, rotOff });

                    const curbYLoc = f * (blkH / 2);
                    const swInYLoc = f * (blkH / 2 - 3.5);
                    const [cGX, cGY] = toCity(gxLoc, curbYLoc);
                    if (
                        rv(cGX, cGY) > 26 &&
                        cityLocalInsideRim(c, cGX, cGY, 5) &&
                        !nearHw(cGX, cGY, 2)
                    ) {
                        blockDriveways.push({
                            gx: bx + gxLoc,
                            gFrontY: by + gFrontYLoc,
                            lx: bx + dxLoc,
                            frontY: by + frontYLoc,
                            curbY: by + curbYLoc,
                            swInY: by + swInYLoc,
                            f,
                            gSide
                        });
                    }
                }

                if (type === 'house') gridHouseCount++;
                const bMeta = registerBuilding({
                    seed: bSeed,
                    type,
                    label,
                    blkKey: blk.key,
                    plotIndex: type === 'house' ? gridHouseCount - 1 : undefined,
                    lx, ly,
                    w, d: dd, h,
                    floors, floorH,
                    rotOff,
                    elevOff: bElevOff,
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

                // Emit true 3D architectural exterior shell into city-wide instanced batch (zero interior bloat!)
                if (type === 'house') bMeta.extRanges = buildHouseExterior(ext, bMeta);
                else if (type === 'apartment') bMeta.extRanges = buildApartmentExterior(ext, bMeta);
                else if (type === 'tower') bMeta.extRanges = buildTowerExterior(ext, bMeta);

                // Place a readable 3D Front-Yard Real Estate Sign for every For-Sale or Owned house
                if (type === 'house' && (isHouseForSale(bMeta) || ownsBuilding(getBuildingKey(bMeta)))) {
                    const gSide = garageMeta ? garageMeta.side : 1;
                    const [sx, sy] = toCity(dxLoc - gSide * 3.05, lyLocal + f * (dd / 2 + 3.65));
                    if (cityLocalInsideRim(c, sx, sy, 6) && rv(sx, sy) > 26) {
                        yardSignSpecs.push({
                            bldg: bMeta,
                            ws: c.sc + sx * ca - sy * sa,
                            wz: c.zc + sx * sa + sy * ca,
                            head: (f > 0 ? c.a : c.a + Math.PI) + rotOff,
                            baseH: elevAtLocal(sx, sy)
                        });
                    }
                }

                const sg = r2 ? 1 : -1;
                if (zoneIdx === 2 && bRnd() < 0.72) {
                    const tSide = garageMeta ? -garageMeta.side : (bRnd() < 0.5 ? -1 : 1);
                    const [tx, ty] = toCity(dxLoc + tSide * (1.2 + bRnd() * 2.0), lyLocal + sg * (dd / 2 + 6.4 + bRnd() * 3.0));
                    addTree(tx, ty, 5 + bRnd() * 4, 0, 4);
                }
                if (zoneIdx === 1 && bRnd() < 0.35) {
                    const [tx, ty] = toCity(dxLoc + (bRnd() - 0.5) * (cw - 3), lyLocal + sg * (dd / 2 + 4.0));
                    addTree(tx, ty, 6 + bRnd() * 4, 0, 4);
                }
            }
        }
        if (zoneIdx === 2) blk.plotCount = gridHouseCount;
    }

    // Grand Central Park botanical groves (for `terraced_amphitheater`)
    if (c.centralPark) {
        const cp = c.centralPark;
        const cpRnd = mulberry(c.seed * 521 + 41);
        for (let t = 0; t < 165; t++) {
            const ang = cpRnd() * Math.PI * 2;
            const rr = 0.24 + 0.72 * Math.sqrt(cpRnd());
            const tx = cp.cx + Math.cos(ang) * cp.rx * rr;
            const ty = cp.cy + Math.sin(ang) * cp.ry * rr;
            if (cp.curbPts && cp.curbPts.length >= 3 && !pointInPolygon(tx, ty, cp.curbPts)) continue;
            if (Math.hypot(tx, ty) < 34) continue; // Keep central botanical pond & amphitheater clear!
            if (Math.abs(ty) < 6.5 || Math.abs(tx) < 6.5) continue; // Keep grand cross-park promenades clear!
            const pine = cpRnd() < 0.32;
            addTree(tx, ty, pine ? 7 + cpRnd() * 7 : 5 + cpRnd() * 7, pine ? 1 : 0, 3);
        }
    }

    // Site-clearance guarantee: prune any yard/park tree whose trunk or canopy would intrude
    // into any building, porch, or attached garage footprint (prevents trees inside custom houses!)
    for (let ti = trees.length - 1; ti >= 0; ti--) {
        const tx = trees[ti][0];
        const ty = trees[ti][1];
        let clipped = false;
        for (let bi = 0; bi < buildings.length; bi++) {
            const bm = buildings[bi];
            const dx = tx - bm.lx;
            const dy = ty - bm.ly;
            const cr = Math.cos(-(bm.rotOff || 0));
            const sr = Math.sin(-(bm.rotOff || 0));
            const lx = dx * cr - dy * sr;
            const ly = dx * sr + dy * cr;
            const extraW = bm.garage ? (bm.garage.w || 3.7) : 0;
            const porchPad = bm.type === 'house' ? 2.8 : 1.6;
            const halfW = (bm.w || 8) * 0.5 + extraW + 1.8;
            const halfD = (bm.d || 10) * 0.5 + porchPad;
            if (Math.abs(lx) < halfW && Math.abs(ly) < halfD) {
                clipped = true;
                break;
            }
        }
        if (clipped) trees.splice(ti, 1);
    }

    // LAST-PASS IN-CITY HOVERBIKE RECHARGE STATION PLACEMENT:
    // Placed strictly AFTER all roads, buildings, parks, retaining walls, ramps, stairs, and trees
    // are finalized — maximizing travel-distance coverage with zero road/structure conflicts!
    const { specs: parkChargerSpecs, decalPads: cityChargerPads } = placeCityHoverbikeChargers(c, {
        activeBlocks, buildings, trees, terraceR, rv, nearHw, elevAtLocal, bw, bh
    });

    // Street grid lines & crosswalks (use Overwalk Tier L grid lines for canal bridges when active!)
    const vxs = [];
    const hys = [];
    if (c.layoutStyle === 'overwalk_city') {
        for (let i = 0; i < (c.overwalkGridX || []).length; i++) vxs.push(c.overwalkGridX[i]);
        for (let j = 0; j < (c.overwalkGridY || []).length; j++) hys.push([c.overwalkGridY[j], 8.4]);
        if (!hys.some(h => Math.abs(h[0]) < 0.5)) hys.push([0, 8.4]);
    } else {
        for (let i = -n; i <= n + 1; i++) vxs.push(i * X);
        for (let j = -m - 1; j <= m; j++) hys.push([streetLineY(j), j === -1 ? 17.2 : 14]);
    }

    // 2. Crisp 2x2 Tiled Curved City Decals (delegated to `cityBlocks/decalPainter.js`)
    const grp = new THREE.Group();
    const decalMats = buildCityDecalTiles(c, grp, {
        blockPaintList, cityChargerPads, houseBasementCuts, vxs, hys, has, terraceR, hs, baseH, n, m
    });

    // Perimeter lamps & ornamental trees on all active roundabouts (`c.roundabouts` or central default)
    const activeRoundabouts = (c.roundabouts && c.roundabouts.length)
        ? c.roundabouts
        : (c.hasRoundabout !== false ? [{ x: 0, y: 0, rOuter: 24.0, rIsland: 10.2, isMain: true }] : []);

    for (let rbi = 0; rbi < activeRoundabouts.length; rbi++) {
        const rb = activeRoundabouts[rbi];
        const rbElev = elevAtLocal(rb.x, rb.y);
        const lampR = (rb.rOuter || 24.0) + 2.6;
        const treeR = (rb.rIsland || 10.2) * 0.74;
        for (let k2 = 0; k2 < 4; k2++) {
            const ang = (k2 * Math.PI) / 2 + Math.PI / 4;
            const lx = rb.x + Math.cos(ang) * lampR;
            const ly = rb.y + Math.sin(ang) * lampR;
            if (rv(lx, ly) > 26 && cityLocalInsideRim(c, lx, ly, 4)) {
                lamps.push([c.sc + lx * ca - ly * sa, c.zc + lx * sa + ly * ca, elevAtLocal(lx, ly)]);
            }
            if (rb.isMain) {
                const tx = rb.x + Math.cos(ang) * treeR;
                const ty = rb.y + Math.sin(ang) * treeR;
                trees.push([tx, ty, 6.2, 0, rbElev + 0.35]);
            }
        }
    }

    // Surrounding woodland & forested Interlocking Valley Spur fringes
    const V = c.V;
    const wRnd = mulberry(c.seed * 7 + 913);
    for (let t = 0, wc = 0; t < 1800 && wc < 820; t++) {
        const ang = wRnd() * 6.283;
        const padOut = 140 + 780 * Math.sqrt(wRnd());
        const x = Math.cos(ang) * (rx + padOut);
        const y = Math.sin(ang) * (ry + padOut);
        const s = c.sc + x * ca - y * sa;
        const z = c.zc + x * sa + y * ca;
        const fd = forestD(c.rs, s, z);
        const gH = terrainH(V, s, z);
        // Encourage lush forested crowns on Interlocking Valley Spurs (gH > 16 m)!
        if (Math.abs(s) > 2060 || (gH < 16 && fd < 0.56 && wRnd() > 0.04)) continue;
        if (gH < -0.3 || cityWorldSignedRimDist(c, s, z) < 135 || wildBlocked(V, s, z)) continue;
        const pine = (fd > 0.64 || gH > 14) && wRnd() < 0.62;
        trees.push([x, y, pine ? 9 + wRnd() * 9 : 6 + wRnd() * 7, pine ? 1 : 0, gH]);
        wc++;
    }

    const dum = new THREE.Object3D();
    const col = new THREE.Color();
    const put = (mesh, idx, x, y, bs, sx, sy, sz, color, rotOff = 0) => {
        const s = c.sc + x * ca - y * sa;
        const z = c.zc + x * sa + y * ca;
        const th = c.thv + s / R;
        const rr = R - (baseH + bs);
        dum.position.set(Math.sin(th) * rr, -Math.cos(th) * rr, z);
        dum.rotation.set(0, -(c.a + rotOff), th, 'ZYX');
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
    bld.forEach((b, i) => put(mB, i, b[0], b[1], b[5], b[2], b[4], b[3], b[6], b[7] || 0));
    towerBld.forEach((b, i) => put(mT, i, b[0], b[1], b[5], b[2], b[4], b[3], b[6], b[7] || 0));
    roofs.forEach((r, i) => put(mR, i, r[0], r[1], r[5], r[2], r[4], r[3], r[6], r[7] || 0));
    specials.forEach((sp, i) => put(mS, i, sp[0], sp[1], sp[5], sp[2], sp[4], sp[3], sp[6], sp[7] || 0));
    if (mE) {
        exitSigns.forEach((es, i) => {
            const s = c.sc + es[0] * ca - es[1] * sa;
            const z = c.zc + es[0] * sa + es[1] * ca;
            const th = c.thv + s / R;
            const rr = R - (baseH + es[5]);
            dum.position.set(Math.sin(th) * rr, -Math.cos(th) * rr, z);
            dum.rotation.set(0, -(c.a + (es[6] || 0)), th, 'ZYX');
            dum.scale.set(es[2], es[4], es[3]);
            dum.updateMatrix();
            mE.setMatrixAt(i, dum.matrix);
        });
    }

    // Compile & attach city-wide architectural exterior shells (~520 m spatial LOD sectors!)
    const extCompiled = ext.compile();
    grp.add(extCompiled.grp);

    // Spawn 3D Front-Yard Real Estate Signs grouped into ~520 m spatial sectors so distant signs
    // (> 3 blocks away) are culled cleanly (cuts ~4,000 draw calls per frame in large cities!)
    const yardSigns = [];
    const signSectorMap = new Map();
    const SIGN_SEC = 520;
    for (let i = 0; i < yardSignSpecs.length; i++) {
        const sp = yardSignSpecs[i];
        const spBaseH = sp.baseH != null ? sp.baseH : baseH;
        const signGrp = createYardSignGroup(sp.bldg);
        positionOnCylinder(signGrp, c.thv + sp.ws / R, sp.wz, spBaseH + 0.10, sp.head);

        const sKey = Math.floor((sp.bldg.lx || 0) / SIGN_SEC) + ',' + Math.floor((sp.bldg.ly || 0) / SIGN_SEC);
        let sSec = signSectorMap.get(sKey);
        if (!sSec) {
            const sx = Math.floor((sp.bldg.lx || 0) / SIGN_SEC);
            const sy = Math.floor((sp.bldg.ly || 0) / SIGN_SEC);
            const cxL = (sx + 0.5) * SIGN_SEC;
            const cyL = (sy + 0.5) * SIGN_SEC;
            const sg = new THREE.Group();
            grp.add(sg);
            sSec = {
                s: c.sc + cxL * ca - cyL * sa,
                z: c.zc + cxL * sa + cyL * ca,
                grp: sg
            };
            signSectorMap.set(sKey, sSec);
        }
        sSec.grp.add(signGrp);

        yardSigns.push({
            cyl: c.cyl,
            thv: c.thv,
            s: sp.ws,
            z: sp.wz,
            baseH: spBaseH,
            bldg: sp.bldg,
            group: signGrp,
            board: signGrp.userData.board,
            hitMesh: signGrp.userData.hitMesh
        });
    }
    const signSectors = Array.from(signSectorMap.values());

    // Spawn 3D City Park Hoverbike Recharge Stations (1 per park, clear of walkways & trees)
    const parkChargers = [];
    for (let i = 0; i < parkChargerSpecs.length; i++) {
        const sp = parkChargerSpecs[i];
        const chBaseH = sp.baseH != null ? sp.baseH : baseH;
        const chGrp = createParkChargerGroup();
        positionOnCylinder(chGrp, c.thv + sp.ws / R, sp.wz, chBaseH + 0.10, sp.head);
        grp.add(chGrp);

        const chCs = Math.cos(sp.head);
        const chSn = Math.sin(sp.head);
        const toChW = (lx, lz) => [sp.ws + lx * chCs - lz * chSn, sp.wz + lx * chSn + lz * chCs];

        // Compact colliders strictly for the side charging pedestal & rear canopy posts (pad stays 100% open!)
        const [pedS, pedZ] = toChW(-0.35, 1.38);
        boxCols.push(pedS, pedZ, 0.28, 0.24, chBaseH, chBaseH + 1.65, chCs, chSn);
        for (const pz of [-1.24, 1.24]) {
            const [pS, pZ] = toChW(-1.62, pz);
            boxCols.push(pS, pZ, 0.12, 0.12, chBaseH, chBaseH + 2.75, chCs, chSn);
        }

        parkChargers.push({
            id: sp.id,
            label: sp.label || undefined,
            cyl: c.cyl,
            thv: c.thv,
            s: sp.ws,
            z: sp.wz,
            pedS,
            pedZ,
            head: sp.head,
            baseH: chBaseH,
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

    if (activeRoundabouts.length) {
        const mIsland = mkInst(grp, A.cyl, A.rMat, activeRoundabouts.length * 3);
        for (let rbi = 0; rbi < activeRoundabouts.length; rbi++) {
            const rb = activeRoundabouts[rbi];
            const rbBaseH = elevAtLocal(rb.x, rb.y);
            const rbS = c.sc + rb.x * ca - rb.y * sa;
            const rbZ = c.zc + rb.x * sa + rb.y * ca;
            const rIsl = rb.rIsland || 10.2;
            const rPed = Math.max(2.6, rIsl * 0.35);
            const rOb = Math.max(0.85, rIsl * 0.11);
            placeAt(mIsland, rbi * 3 + 0, c.thv, rbS, rbZ, rbBaseH - 0.06, rIsl, 0.44, rIsl, 0, '#4d9a52');
            placeAt(mIsland, rbi * 3 + 1, c.thv, rbS, rbZ, rbBaseH + 0.35, rPed, 0.65, rPed, 0, '#cbd5e1');
            placeAt(mIsland, rbi * 3 + 2, c.thv, rbS, rbZ, rbBaseH + 0.95, rOb, 3.2, rOb, 0, '#94a3b8');
            cylCols.push(rbS, rbZ, rIsl, rbBaseH, rbBaseH + 0.38);
            cylCols.push(rbS, rbZ, rPed, rbBaseH + 0.35, rbBaseH + 1.0);
            cylCols.push(rbS, rbZ, rOb + 0.05, rbBaseH + 0.95, rbBaseH + 4.15);
        }
    }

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
    c.extMeshes = extCompiled.meshes;
    c.extDisposables = extCompiled.disposables;
    c.lodSectors = extCompiled.sectors;
    c.signSectors = signSectors;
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
    const extShared = getExteriorArchAssets();
    const sharedMats = new Set([
        A.rMat, A.bMat, A.towerMat, A.tMat, A.cMat, A.metalMat, A.glassMat,
        A.poleMat, A.headMat, A.glowMat, A.roadMat, A.apronMat, A.padMat,
        A.trailMat, A.cyanGlow, A.greenGlow, A.orangeGlow, A.limeGlow,
        ...signShared.mats,
        ...chargerShared.mats,
        ...extShared.sharedMats
    ]);
    const sharedGeos = new Set([...signShared.geos, ...chargerShared.geos, ...extShared.sharedGeos]);
    if (c.extDisposables) {
        for (let i = 0; i < c.extDisposables.length; i++) {
            c.extDisposables[i].dispose && c.extDisposables[i].dispose();
        }
    }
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
    c.extMeshes = null;
    c.extDisposables = null;
    c.lodSectors = null;
    c.signSectors = null;
    c.buildings = null;
    c.yardSigns = null;
    c.parkChargers = null;
    c.canalOutfalls = [];
}