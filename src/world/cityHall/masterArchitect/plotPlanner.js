/**
 * File: src/world/cityHall/masterArchitect/plotPlanner.js
 * Master Architect (Phase 1) — Residential Block Plot Subdivision & Live House Readjustment Engine
 *
 * Single source of truth shared by BOTH:
 *  - The Master Architect 2D Block Subdivision Inspector (`blockPlotCanvas.js` + `masterArchitectUI.js`)
 *  - The live 3D City Builder (`src/world/cities.js`)
 *
 * Works seamlessly across ALL 5 city styles:
 *  - Classic Orbital Grid rectangular residential blocks (2 opposing street rows)
 *  - Planar Road-Graph polygonal residential blocks (`blk.curbPts`: rectangular, trapezoidal,
 *    curved ring sectors, angled organic quarters, and Cascading Terraces plateau blocks)
 */

import { riverS, mulberry } from '../../../math.js';
import { CITY_GRID } from '../../cityPlan.js';
import { pointInPolygon } from '../../cityStyles/planarGraph.js';
import { obbOverlaps, obbFitsCurbPolygon } from '../../cityStyles/parcelSubdivision.js';
import { computePlotEnvelope } from './roomCatalog.js';
import { solveHouseDesign } from './recursiveHousePlanner.js';
import { cityLocalInsideRim } from '../../macro/islandMacroGeometry.js';

export const RESIDENTIAL_HOUSE_W = 8.4;
export const RESIDENTIAL_GARAGE_W = 3.70;
export const RESIDENTIAL_TOTAL_W = RESIDENTIAL_HOUSE_W + RESIDENTIAL_GARAGE_W; // 12.10 m
export const RESIDENTIAL_GARAGE_D = 6.50;
export const RESIDENTIAL_GARAGE_H = 3.15;
export const RESIDENTIAL_MIN_STEP_PLANAR = 14.2;  // 12.10 m house+garage + 2.10 m min side spacing
export const RESIDENTIAL_MIN_STEP_GRID = 13.8;    // Matches Classic Grid 6-per-row 83/6 = 13.83 m spacing

/**
 * Create standard city-local river & highway/roundabout clearance testers matching `cities.js`.
 */
export function createCityClearanceHelpers(c) {
    const ca = Math.cos(c.a);
    const sa = Math.sin(c.a);
    const terraceR = c.terraceR || c.r * 1.20;
    const isPlanar = Boolean(c.planarGraph && c.planarGraph.edges && c.planarGraph.edges.length);

    const rv = (lx, ly) => {
        const ws = c.sc + lx * ca - ly * sa;
        const wz = c.zc + lx * sa + ly * ca;
        return Math.abs(ws - riverS(wz, c.rs));
    };

    const nearHw = (lx, ly, pad = 0) => {
        if (c.roundabouts && c.roundabouts.length) {
            for (let rbi = 0; rbi < c.roundabouts.length; rbi++) {
                const rb = c.roundabouts[rbi];
                if (Math.hypot(lx - rb.x, ly - rb.y) < (rb.rOuter || 22) + pad + 2) return true;
            }
            return false;
        }
        return c.hasRoundabout === false ? false : Math.hypot(lx, ly) < pad + 27;
    };

    return { rv, nearHw, terraceR, isPlanar };
}

/**
 * Read any saved custom plot override `{ plotCount }` for block `blk.key` on city `c`.
 */
export function getBlockPlotOverride(c, blkKey) {
    if (!c || !c.blockPlotOverrides || !blkKey) return null;
    return c.blockPlotOverrides[blkKey] || null;
}

/**
 * Read any saved Master Architect custom house design `{ program, plan }` for `(blkKey, plotIndex)`.
 */
export function getPlotCustomDesign(c, blkKey, plotIndex) {
    if (!c || !c.plotDesigns || !blkKey) return null;
    return c.plotDesigns[`${blkKey}:${plotIndex}`] || null;
}

/**
 * Return true if ANY plot on block `blkKey` has a saved Master Architect custom house design.
 */
export function hasBlockPlotDesigns(c, blkKey) {
    if (!c || !c.plotDesigns || !blkKey) return false;
    const prefix = `${blkKey}:`;
    return Object.keys(c.plotDesigns).some(k => k.startsWith(prefix));
}

/**
 * Apply a saved Master Architect `customDesign` onto a planned residential `lot` (re-solving
 * against the plot's exact buildable envelope if needed, and updating footprint, garage & driveway!).
 */
function applyCustomDesignToLot(c, blk, lot, isPlanar) {
    const saved = getPlotCustomDesign(c, blk.key, lot.plotIndex);
    if (!saved || !saved.program) return lot;

    const env = computePlotEnvelope(lot);
    let plan = null;
    if (
        saved.plan &&
        saved.plan.floorPlans &&
        saved.plan.blueprintId &&
        saved.plan.blueprintId === saved.program.blueprintId &&
        saved.plan.houseW <= env.maxHouseW + 0.05 &&
        saved.plan.houseD <= env.maxHouseD + 0.05
    ) {
        // Reuse the exact verified hand-crafted blueprint when the lot envelope still fits it cleanly
        plan = saved.plan;
    } else {
        const solved = solveHouseDesign(saved.program, env, { hasGarage: true });
        if (!solved.feasible || !solved.plan) return lot;
        plan = solved.plan;
    }
    const w = plan.houseW;
    const dd = plan.houseD;
    const gSide = lot.gSide;
    const gW = lot.gW;
    const gD = lot.gD;

    if (isPlanar && lot.driveway && lot.driveway.worldOriented) {
        const curbX = lot.driveway.ox;
        const curbY = lot.driveway.oy;
        const cb = Math.cos(lot.rotOff);
        const sb = Math.sin(lot.rotOff);
        const toCityAt = (locX, locY) => [
            curbX + locX * cb - locY * sb,
            curbY + locX * sb + locY * cb
        ];
        const dxHouse = -gSide * (gW * 0.5);
        const frontYLoc = -env.frontSetback;
        const houseYLoc = frontYLoc - dd * 0.5;
        const [lx, ly] = toCityAt(dxHouse, houseYLoc);
        const gxLoc = dxHouse + gSide * (w * 0.5 + gW * 0.5);
        const gFrontYLoc = frontYLoc + 0.30;
        const gyLoc = gFrontYLoc - gD * 0.5;
        const [gx, gy] = toCityAt(gxLoc, gyLoc);
        const [sx, sy] = toCityAt(dxHouse - gSide * Math.min(3.4, w * 0.36), frontYLoc + 3.45);
        // Place front-yard tree strictly OUTSIDE house + porch + driveway (or omit if yard is too tight)
        const treeOffX = dxHouse - gSide * (w * 0.32 + 1.8);
        const treeOffY = frontYLoc + 5.8;
        const treeFits = lot.treeSpot && Math.abs(treeOffX) < lot.parcelW * 0.5 - 1.6 && treeOffY < -2.4;
        const treeSpot = treeFits ? toCityAt(treeOffX, treeOffY) : null;
        return {
            ...lot,
            lx, ly, w, dd, gx, gy,
            floors: plan.floors,
            customPlan: plan,
            driveway: {
                ...lot.driveway,
                gx: gxLoc,
                gFrontY: gFrontYLoc,
                lx: dxHouse,
                frontY: frontYLoc
            },
            yardSign: [sx, sy],
            treeSpot
        };
    }

    // Classic Grid rectangular block lot
    const blkH = blk.bh || CITY_GRID.BH;
    const bx = blk.bx;
    const by = blk.by;
    const cb = Math.cos(lot.rotOff || 0);
    const sb = Math.sin(lot.rotOff || 0);
    const toCity = (dx, dy) => [bx + dx * cb - dy * sb, by + dx * sb + dy * cb];
    const f = lot.facing || 1;
    // Recover parcel center X in block-local coordinates
    const pMidX = lot.parcelPoly && lot.parcelPoly.length >= 2
        ? ((lot.parcelPoly[0][0] + lot.parcelPoly[1][0]) * 0.5 - bx)
        : (lot.lx - bx);
    const dxLoc = pMidX - gSide * (gW * 0.5);
    const frontYLoc = f * (blkH * 0.5 - env.frontSetback);
    const lyLocal = frontYLoc - f * (dd * 0.5);
    const gxLoc = dxLoc + gSide * (w * 0.5 + gW * 0.5);
    const gFrontYLoc = frontYLoc + f * 0.30;
    const gyLoc = gFrontYLoc - f * (gD * 0.5);
    const [lx, ly] = toCity(dxLoc, lyLocal);
    const [gx, gy] = toCity(gxLoc, gyLoc);
    const [sx, sy] = toCity(dxLoc - gSide * Math.min(3.4, w * 0.36), frontYLoc + f * 3.45);
    const treeDX = dxLoc - gSide * (w * 0.32 + 1.8);
    const treeDY = frontYLoc + f * 5.8;
    const curbLimit = blkH * 0.5 - 2.4;
    const treeFits = lot.treeSpot && Math.abs(treeDY) < curbLimit && Math.abs(treeDX - pMidX) < (lot.parcelW || 14) * 0.5 - 1.6;
    const treeSpot = treeFits ? toCity(treeDX, treeDY) : null;

    return {
        ...lot,
        lx, ly, w, dd, gx, gy,
        floors: plan.floors,
        customPlan: plan,
        driveway: lot.driveway
            ? {
                ...lot.driveway,
                gx: bx + gxLoc,
                gFrontY: by + gFrontYLoc,
                lx: bx + dxLoc,
                frontY: by + frontYLoc
            }
            : null,
        yardSign: [sx, sy],
        treeSpot
    };
}

/**
 * Compute residential plot parcels & exact house/garage/driveway placements for a **Polygonal Planar**
 * residential block (`blk.curbPts`). When `targetPlotCount` is provided, distributes those plots
 * cleanly across usable street frontages and evenly readjusts every house & side yard spacing!
 */
function planPolygonalResidentialBlock(c, blk, { targetPlotCount = null, rv, nearHw, terraceR }) {
    const curbPts = blk.curbPts;
    const sidePad = 4.5;
    const curbSetback = 10.6;
    const obbClearPad = 1.75;

    // Gather eligible street-frontage edges sorted longest-first
    const rawEdges = [];
    for (let ei = 0; ei < curbPts.length; ei++) {
        const p = curbPts[ei];
        const q = curbPts[(ei + 1) % curbPts.length];
        const dx = q[0] - p[0], dy = q[1] - p[1];
        const len = Math.hypot(dx, dy);
        if (len < 22) continue;
        const usable = len - sidePad * 2;
        if (usable < 13.5) continue;
        rawEdges.push({
            ei, p, q, dx, dy, len, usable,
            tx: dx / len, ty: dy / len,
            rotOff: Math.atan2(-dy / len, -dx / len)
        });
    }
    rawEdges.sort((a, b) => b.len - a.len);

    // Helper: attempt to lay out `edgeCounts[k]` plots on each edge `rawEdges[k]`, enforcing exact
    // 2D SAT OBB separation and curb-polygon containment!
    const buildLayout = (edgeCounts) => {
        const placedOBBs = [];
        const lots = [];
        const bRnd = mulberry((c.seed || 1) * 313 + (blk.i || 0) * 197 + (blk.j || 0) * 71 + 13);

        for (let k = 0; k < rawEdges.length; k++) {
            const E = rawEdges[k];
            const nx = edgeCounts[k] || 0;
            if (nx <= 0) continue;

            const actualStep = E.usable / nx;
            const cb = Math.cos(E.rotOff);
            const sb = Math.sin(E.rotOff);
            const toCityAt = (curbX, curbY, locX, locY) => [
                curbX + locX * cb - locY * sb,
                curbY + locX * sb + locY * cb
            ];

            for (let q = 0; q < nx; q++) {
                const s0 = sidePad + q * actualStep;
                const s1 = sidePad + (q + 1) * actualStep;
                const sAlong = (s0 + s1) * 0.5;
                const curbX = E.p[0] + E.tx * sAlong;
                const curbY = E.p[1] + E.ty * sAlong;

                const w = RESIDENTIAL_HOUSE_W;
                const dd = 14.0 + bRnd() * 3.0;
                const gSide = (q + E.ei) % 2 === 0 ? 1 : -1;
                const gW = RESIDENTIAL_GARAGE_W;
                const gD = RESIDENTIAL_GARAGE_D;
                const gH = RESIDENTIAL_GARAGE_H;
                const dxHouse = -gSide * 1.85;

                const frontYLoc = -curbSetback;
                const houseYLoc = frontYLoc - dd * 0.5;
                const [lx, ly] = toCityAt(curbX, curbY, dxHouse, houseYLoc);

                const bPad = Math.max(w + gW, dd) * 0.5;
                if (
                    rv(lx, ly) < 38 + bPad * 0.45 ||
                    Math.hypot(lx, ly) + bPad > terraceR - 8 ||
                    nearHw(lx, ly, bPad + 4) ||
                    rv(curbX, curbY) < 28 ||
                    nearHw(curbX, curbY, 4)
                ) continue;

                const [obbCX, obbCY] = toCityAt(curbX, curbY, 0, houseYLoc);
                const candOBB = {
                    cx: obbCX,
                    cy: obbCY,
                    hw: RESIDENTIAL_TOTAL_W * 0.5,
                    hd: dd * 0.5,
                    cb,
                    sb
                };

                if (!obbFitsCurbPolygon(candOBB, curbPts, E.ei, 4.0)) continue;

                let hitsOther = false;
                for (let pIdx = 0; pIdx < placedOBBs.length; pIdx++) {
                    if (obbOverlaps(candOBB, placedOBBs[pIdx], obbClearPad)) {
                        hitsOther = true;
                        break;
                    }
                }
                if (hitsOther) continue;
                placedOBBs.push(candOBB);

                // Compute exact parcel depth inward from curb (capped safely inside the block)
                let parcelDepth = curbSetback + dd + 5.5;
                for (let testD = Math.min(46, Math.max(parcelDepth, 32)); testD >= curbSetback + dd + 2.0; testD -= 2.5) {
                    const [blX, blY] = toCityAt(curbX, curbY, -actualStep * 0.48, -testD);
                    const [brX, brY] = toCityAt(curbX, curbY, actualStep * 0.48, -testD);
                    if (pointInPolygon(blX, blY, curbPts) && pointInPolygon(brX, brY, curbPts)) {
                        parcelDepth = testD;
                        break;
                    }
                }

                // 4-corner Plot Parcel Polygon in city-local space for crisp 2D parcel visualization
                const halfParcelW = actualStep * 0.5;
                const parcelPoly = [
                    toCityAt(curbX, curbY, -halfParcelW, 0),
                    toCityAt(curbX, curbY, halfParcelW, 0),
                    toCityAt(curbX, curbY, halfParcelW, -parcelDepth),
                    toCityAt(curbX, curbY, -halfParcelW, -parcelDepth)
                ];

                const gxLoc = dxHouse + gSide * (w * 0.5 + gW * 0.5);
                const gFrontYLoc = frontYLoc + 0.30;
                const gyLoc = gFrontYLoc - gD * 0.5;
                const [gx, gy] = toCityAt(curbX, curbY, gxLoc, gyLoc);

                const driveway = {
                    worldOriented: true,
                    ox: curbX,
                    oy: curbY,
                    rot: E.rotOff,
                    gx: gxLoc,
                    gFrontY: gFrontYLoc,
                    lx: dxHouse,
                    frontY: frontYLoc,
                    swInY: -3.25,
                    curbY: 0.25,
                    f: 1,
                    gSide
                };

                const [sx, sy] = toCityAt(curbX, curbY, dxHouse - gSide * 3.05, frontYLoc + 3.45);
                const yardSign = [sx, sy];
                const treeSpot = bRnd() < 0.72
                    ? toCityAt(curbX, curbY, dxHouse - gSide * (1.2 + bRnd() * 1.8), frontYLoc + 4.8 + bRnd() * 1.8)
                    : null;

                lots.push({
                    plotIndex: lots.length,
                    lx, ly, w, dd,
                    rotOff: E.rotOff,
                    facing: 1,
                    gSide, gx, gy, gW, gD, gH,
                    driveway, yardSign, treeSpot,
                    parcelW: actualStep,
                    parcelDepth,
                    frontSetback: curbSetback,
                    sideSpacing: Math.max(0, actualStep - RESIDENTIAL_TOTAL_W),
                    parcelPoly,
                    q,
                    edgeIdx: E.ei,
                    exLoc: toCityAt(curbX, curbY, dxHouse, houseYLoc - (dd * 0.5 + 0.26))
                });
            }
        }
        return lots;
    };

    // 1. Measure maximum physical capacity per edge at tightest legal spacing
    const maxEdgeCaps = rawEdges.map(E => Math.max(1, Math.floor(E.usable / RESIDENTIAL_MIN_STEP_PLANAR)));
    const maxLots = buildLayout(maxEdgeCaps);
    const actualEdgeCaps = rawEdges.map(E => maxLots.filter(l => l.edgeIdx === E.ei).length);
    const maxPlots = Math.max(1, maxLots.length);

    // 2. Measure natural default plot count (matching `parcelSubdivision.js` lotStep = 15.6 m)
    const defEdgeCaps = rawEdges.map(E => Math.max(1, Math.floor(E.usable / 15.6)));
    const defaultLots = buildLayout(defEdgeCaps);
    const defaultPlots = Math.max(1, Math.min(maxPlots, defaultLots.length));

    const desired = targetPlotCount == null
        ? defaultPlots
        : Math.max(1, Math.min(maxPlots, Math.round(targetPlotCount)));

    // 3. Distribute `desired` plots proportionally across eligible edges (`actualEdgeCaps`)
    const totalCap = actualEdgeCaps.reduce((s, v) => s + v, 0) || 1;
    const alloc = actualEdgeCaps.map(cap => Math.min(cap, Math.floor((desired * cap) / totalCap)));
    let rem = desired - alloc.reduce((s, v) => s + v, 0);

    // Hand out remaining slots to edges with largest fractional share & longest frontage
    const order = rawEdges
        .map((E, idx) => ({
            idx,
            cap: actualEdgeCaps[idx],
            frac: (desired * actualEdgeCaps[idx]) / totalCap - alloc[idx],
            len: E.len
        }))
        .sort((a, b) => b.frac - a.frac || b.len - a.len);

    for (let pass = 0; pass < 3 && rem > 0; pass++) {
        for (let oi = 0; oi < order.length && rem > 0; oi++) {
            const idx = order[oi].idx;
            if (alloc[idx] < actualEdgeCaps[idx]) {
                alloc[idx]++;
                rem--;
            }
        }
    }

    let lots = buildLayout(alloc);

    // If corner SAT clearance dropped a slot, try topping up any other edge that still has headroom
    if (lots.length < desired) {
        const retryAlloc = alloc.slice();
        for (let oi = 0; oi < order.length && lots.length < desired; oi++) {
            const idx = order[oi].idx;
            if (retryAlloc[idx] < maxEdgeCaps[idx]) {
                retryAlloc[idx]++;
                const cand = buildLayout(retryAlloc);
                if (cand.length > lots.length && cand.length <= desired) {
                    lots = cand;
                } else {
                    retryAlloc[idx]--;
                }
            }
        }
    }

    const totalFrontage = rawEdges.reduce((s, E) => s + E.usable, 0);
    const avgSpacing = lots.length
        ? lots.reduce((s, l) => s + l.sideSpacing, 0) / lots.length
        : 0;

    return {
        kind: 'planar',
        blkKey: blk.key,
        curbPts,
        bx: blk.bx,
        by: blk.by,
        bw: blk.bw || CITY_GRID.BW,
        bh: blk.bh || CITY_GRID.BH,
        rotOff: blk.rotOff || 0,
        minPlots: 1,
        maxPlots,
        defaultPlots,
        plotCount: lots.length,
        requestedPlots: desired,
        totalFrontage,
        avgSpacing,
        lots
    };
}

/**
 * Compute residential plot parcels & exact house/garage/driveway placements for a **Classic Grid**
 * rectangular residential block (`blk.bw × blk.bh` with two opposing street-facing rows).
 */
function planClassicGridResidentialBlock(c, blk, { targetPlotCount = null, rv, nearHw, terraceR }) {
    const blkW = blk.bw || CITY_GRID.BW;
    const blkH = blk.bh || CITY_GRID.BH;
    const bx = blk.bx;
    const by = blk.by;
    const rotOff = blk.rotOff || 0;
    const cb = Math.cos(rotOff);
    const sb = Math.sin(rotOff);
    const toCity = (dx, dy) => [bx + dx * cb - dy * sb, by + dx * sb + dy * cb];

    const usableW = blkW - 7.0;
    const rd = (blkH - 11.0) / 2;
    const maxPerRow = Math.max(1, Math.floor(usableW / RESIDENTIAL_MIN_STEP_GRID));
    const defaultPerRow = Math.max(1, Math.round(usableW / 15.0));

    // Helper: lay out `[nSouth, nNorth]` houses along the two opposing street faces
    // When `respectAlleyCut` is true (default un-subdivided block!), preserves the exact `q === cut`
    // pedestrian alley slot used by `cities.js` so designing a custom house on 1 plot NEVER shifts
    // neighboring houses or moves your purchased home sideways!
    const defaultCut = (blk.h0 > 0.5 && defaultPerRow >= 3) ? Math.floor(defaultPerRow / 2) : -1;
    const buildRows = (nSouth, nNorth, respectAlleyCut = false) => {
        const lots = [];
        const bRnd = mulberry((c.seed || 1) * 313 + (blk.i || 0) * 197 + (blk.j || 0) * 71 + 13);
        const counts = [nSouth, nNorth];

        for (let r2 = 0; r2 < 2; r2++) {
            const nx = counts[r2];
            if (nx <= 0) continue;
            const cw = usableW / nx;
            const f = r2 ? 1 : -1;
            const lyLocal = f * (rd / 2 + 2.0);
            const cutQ = respectAlleyCut && nx === defaultPerRow ? defaultCut : -1;

            for (let q = 0; q < nx; q++) {
                if (q === cutQ) continue;
                const dx0 = -usableW * 0.5 + q * cw;
                const dx1 = dx0 + cw;
                const lotDX = (dx0 + dx1) * 0.5;
                const [testX, testY] = toCity(lotDX, lyLocal);
                const bPad = Math.max(RESIDENTIAL_TOTAL_W, rd) * 0.5;
                if (
                    rv(testX, testY) < 42 + bPad * 0.45 ||
                    !cityLocalInsideRim(c, testX, testY, bPad + 22) ||
                    nearHw(testX, testY, bPad + 4)
                ) continue;

                const w = RESIDENTIAL_HOUSE_W;
                const dd = 14.0 + bRnd() * 3.0;
                const gSide = (q + r2) % 2 === 0 ? 1 : -1;
                const gW = RESIDENTIAL_GARAGE_W;
                const gD = RESIDENTIAL_GARAGE_D;
                const gH = RESIDENTIAL_GARAGE_H;
                const dxLoc = lotDX - gSide * 1.85;
                const gxLoc = dxLoc + gSide * (w * 0.5 + gW * 0.5);
                const frontYLoc = lyLocal + f * (dd * 0.5);
                const gFrontYLoc = frontYLoc + f * 0.30;
                const gyLoc = gFrontYLoc - f * (gD * 0.5);

                const [lx, ly] = toCity(dxLoc, lyLocal);
                const [gx, gy] = toCity(gxLoc, gyLoc);

                const curbYLoc = f * (blkH * 0.5);
                const swInYLoc = f * (blkH * 0.5 - 3.5);
                const [cGX, cGY] = toCity(gxLoc, curbYLoc);
                let driveway = null;
                if (
                    rv(cGX, cGY) > 26 &&
                    cityLocalInsideRim(c, cGX, cGY, 21) &&
                    !nearHw(cGX, cGY, 2)
                ) {
                    driveway = {
                        gx: bx + gxLoc,
                        gFrontY: by + gFrontYLoc,
                        lx: bx + dxLoc,
                        frontY: by + frontYLoc,
                        curbY: by + curbYLoc,
                        swInY: by + swInYLoc,
                        f,
                        gSide
                    };
                }

                // Parcel quad spans from mid-block spine (y = 0) straight to the street curb (y = f * blkH/2)
                const parcelPoly = [
                    toCity(dx0, curbYLoc),
                    toCity(dx1, curbYLoc),
                    toCity(dx1, 0),
                    toCity(dx0, 0)
                ];

                const [sx, sy] = toCity(dxLoc - gSide * 3.05, frontYLoc + f * 3.45);
                const yardSign = [sx, sy];
                const treeSpot = bRnd() < 0.72
                    ? toCity(dxLoc - gSide * (1.2 + bRnd() * 1.8), frontYLoc + f * (4.8 + bRnd() * 1.8))
                    : null;

                lots.push({
                    plotIndex: lots.length,
                    lx, ly, w, dd,
                    rotOff,
                    facing: f,
                    gSide, gx, gy, gW, gD, gH,
                    driveway, yardSign, treeSpot,
                    parcelW: cw,
                    parcelDepth: blkH * 0.5,
                    // Match exact neighborhood street setback (`blkH/2 - frontYLoc`, ~21.5 m on Classic Grid!)
                    // so custom houses sit aligned with neighboring houses instead of hugging the street!
                    frontSetback: Math.max(10.6, Math.round((blkH * 0.5 - Math.abs(frontYLoc)) * 2) / 2),
                    sideSpacing: Math.max(0, cw - RESIDENTIAL_TOTAL_W),
                    parcelPoly,
                    q,
                    edgeIdx: r2
                });
            }
        }
        return lots;
    };

    const maxSouth = buildRows(maxPerRow, 0, false).length;
    const maxNorth = buildRows(0, maxPerRow, false).length;
    const maxPlots = Math.max(1, maxSouth + maxNorth);
    // Pass `defaultPerRow` directly (without clamping by `maxSouth`/`maxNorth`) so `cw = usableW / defaultPerRow`
    // matches `cities.js` 100% bit-for-bit on rim/river blocks (`buildRows` already skips clipped slots!).
    const defaultLots = buildRows(defaultPerRow, defaultPerRow, true);
    const defaultPlots = Math.max(1, Math.min(maxPlots, defaultLots.length));

    const desired = targetPlotCount == null
        ? defaultPlots
        : Math.max(1, Math.min(maxPlots, Math.round(targetPlotCount)));

    // When plot count matches the block's default count (no subdivision override), preserve exact
    // default lot positions (`defaultLots`) so designing 1 custom house NEVER shifts neighbors or moves your home!
    const isDefaultLayout = targetPlotCount == null || desired === defaultPlots;
    let lots;
    if (isDefaultLayout) {
        lots = defaultLots;
    } else {
        let nNorth = Math.min(maxNorth, Math.ceil(desired / 2));
        let nSouth = Math.min(maxSouth, desired - nNorth);
        if (nNorth + nSouth < desired) {
            nNorth = Math.min(maxNorth, desired - nSouth);
        }
        lots = buildRows(nSouth, nNorth, false);
    }
    const curbPts = [
        toCity(-blkW * 0.5, -blkH * 0.5),
        toCity(blkW * 0.5, -blkH * 0.5),
        toCity(blkW * 0.5, blkH * 0.5),
        toCity(-blkW * 0.5, blkH * 0.5)
    ];

    const avgSpacing = lots.length
        ? lots.reduce((s, l) => s + l.sideSpacing, 0) / lots.length
        : 0;

    return {
        kind: 'classic_grid',
        blkKey: blk.key,
        curbPts,
        bx, by,
        bw: blkW,
        bh: blkH,
        rotOff,
        minPlots: 1,
        maxPlots,
        defaultPlots,
        alleyCut: isDefaultLayout ? defaultCut : -1,
        defaultCw: usableW / defaultPerRow,
        plotCount: lots.length,
        requestedPlots: desired,
        totalFrontage: usableW * ((maxSouth > 0 ? 1 : 0) + (maxNorth > 0 ? 1 : 0)),
        avgSpacing,
        lots
    };
}

/**
 * Main Entry Point: Plan residential plot subdivisions & exact house placements for block `blk`
 * in city `c`, using optional `targetPlotCount` (or saved override, or natural default).
 */
export function planResidentialBlockPlots(c, blk, { targetPlotCount = null, clearance = null } = {}) {
    if (!c || !blk) return null;
    const clr = clearance || createCityClearanceHelpers(c);
    const saved = getBlockPlotOverride(c, blk.key);
    const effectiveTarget = targetPlotCount != null
        ? targetPlotCount
        : (saved ? saved.plotCount : null);

    const isPlanarBlock = clr.isPlanar && blk.curbPts && blk.curbPts.length >= 3;
    const result = isPlanarBlock
        ? planPolygonalResidentialBlock(c, blk, { targetPlotCount: effectiveTarget, ...clr })
        : planClassicGridResidentialBlock(c, blk, { targetPlotCount: effectiveTarget, ...clr });

    if (result && result.lots && result.lots.length) {
        result.lots = result.lots.map(lot => applyCustomDesignToLot(c, blk, lot, isPlanarBlock));
    }
    return result;
}
