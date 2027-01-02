/**
 * 2x2 High-Resolution Curved City Ground Decal Painter
 *
 * Extracted from `cities.js` so street markings, parks, empty planned development plots,
 * residential driveways, roundabout geometry, and urban river canal cutouts stay isolated
 * from 3D building streaming. Custom commercial/civic blocks delegate cleanly through
 * `getCityBlockHandler()`.
 */

import * as THREE from 'three';
import { CONFIG } from '../../config.js';
import { riverS } from '../../math.js';
import { CITY_GRID, streetLineY } from '../cityPlan.js';
import { getCityBlockHandler } from './registry.js';
import { paintParkChargerPad } from './parkChargers.js';
import { getCityElevationAt, DEFAULT_CITY_STYLE } from '../cityStyles/registry.js';
import { computeCleanRoadMarkings } from '../cityStyles/roadMarkings.js';
import { paintOverwalkGroundDecal } from '../cityStyles/overwalk/overwalkDecals.js';
import { getCitySemiAxes } from '../macro/islandMacroGeometry.js';

/**
 * Paint and attach the 2x2 curved ground decal tiles for city `c`, returning their materials.
 */
export function buildCityDecalTiles(c, grp, { blockPaintList, cityChargerPads = [], houseBasementCuts = [], vxs, hys, has, terraceR, hs, baseH, n, m }) {
    const R = CONFIG.RADIUS;
    const X = CITY_GRID.X;
    const Y = CITY_GRID.Y;
    const bw = CITY_GRID.BW;
    const bh = CITY_GRID.BH;
    const { rx, ry } = getCitySemiAxes(c);
    const e = rx;

    const decalMats = [];
    const tileN = 1536;
    const tileHS = hs * 0.5;
    const tileSize = hs;
    const tileK = tileN / tileSize;
    const patchR = R - (baseH + 0.10);
    const TRK = '#3a3e45';
    const WALK = '#c2bba6';

    // Precompute clean road markings ONLY for legacy non-planar styled paths (planarGraph draws
    // every unique edge directly in 1 pass with zero duplicates and zero intersection overlap!)
    const cleanRoadMarkings = (!c.planarGraph && c.roadPaths && c.roadPaths.length)
        ? computeCleanRoadMarkings(c, blockPaintList, { bw, bh, X })
        : null;

    const paintTile = (ctx, tileCenterS, tileCenterZ) => {
        const base = () => {
            ctx.setTransform(tileK, 0, 0, -tileK, tileN / 2, tileN / 2);
            ctx.translate(-tileCenterS, -tileCenterZ);
        };
        const rot = () => {
            ctx.setTransform(tileK, 0, 0, -tileK, tileN / 2, tileN / 2);
            ctx.translate(c.sc - tileCenterS, c.zc - tileCenterZ);
            ctx.rotate(c.a);
        };
        const rr = (x, y, w, h, r, stroke) => {
            ctx.beginPath();
            ctx.moveTo(x + r, y);
            ctx.arcTo(x + w, y, x + w, y + h, r);
            ctx.arcTo(x + w, y + h, x, y + h, r);
            ctx.arcTo(x, y + h, x, y, r);
            ctx.arcTo(x, y, x + w, y, r);
            ctx.closePath();
            stroke ? ctx.stroke() : ctx.fill();
        };

        ctx.save();
        rot();
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.clip();

        const isPlanar = Boolean(c.planarGraph && c.planarGraph.edges && c.planarGraph.edges.length);
        const isStyled = isPlanar || Boolean(c.roadPaths && c.roadPaths.length) || c.layoutStyle === 'overwalk_city';
        ctx.fillStyle = isStyled ? '#548d4d' : '#5c9352';
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = c.canalStyle === 'esplanade' ? '#c8bfb0' : '#9ea5af';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx - 3.5, ry - 3.5, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Helper: trace a closed polygon `pts`
        const tracePoly = (pts) => {
            ctx.beginPath();
            for (let i = 0; i < pts.length; i++) {
                i === 0 ? ctx.moveTo(pts[i][0], pts[i][1]) : ctx.lineTo(pts[i][0], pts[i][1]);
            }
            ctx.closePath();
        };

        // LAYER 0 (The Overwalk City): Dedicated Tier L Sunken Street Grid + Green Rim Collar
        if (c.layoutStyle === 'overwalk_city') {
            paintOverwalkGroundDecal(ctx, c, { rx, ry });
        } else if (isPlanar) {
            if (c.canalStyle === 'greenway') {
                base();
                ctx.strokeStyle = '#488c4b';
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.lineWidth = 104;
                ctx.beginPath();
                for (let z = c.zc - hs; z <= c.zc + hs; z += 24) {
                    const s = riverS(z, c.rs);
                    z === c.zc - hs ? ctx.moveTo(s, z) : ctx.lineTo(s, z);
                }
                ctx.stroke();
                ctx.strokeStyle = WALK;
                ctx.lineWidth = 3.0;
                for (const side of [-1, 1]) {
                    ctx.beginPath();
                    for (let z = c.zc - hs; z <= c.zc + hs; z += 24) {
                        const s = riverS(z, c.rs) + side * 30 + Math.sin(z / 55) * 3.5;
                        z === c.zc - hs ? ctx.moveTo(s, z) : ctx.lineTo(s, z);
                    }
                    ctx.stroke();
                }
                rot();
            }

            // Paint Central Park strictly inside its exact Oval Parkway curb polygon
            if (c.centralPark) {
                const cp = c.centralPark;
                ctx.save();
                if (cp.curbPts && cp.curbPts.length >= 3) {
                    tracePoly(cp.curbPts);
                    ctx.fillStyle = '#47914c';
                    ctx.fill();
                    ctx.strokeStyle = '#aab0b8';
                    ctx.lineWidth = 3.2;
                    ctx.stroke();
                    ctx.clip();
                } else {
                    ctx.fillStyle = '#47914c';
                    ctx.beginPath();
                    ctx.ellipse(cp.cx, cp.cy, cp.rx, cp.ry, 0, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.strokeStyle = WALK;
                ctx.lineWidth = 4.0;
                ctx.beginPath();
                ctx.ellipse(cp.cx, cp.cy, cp.rx * 0.78, cp.ry * 0.78, 0, 0, Math.PI * 2);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(cp.cx - cp.rx + 4, cp.cy); ctx.lineTo(cp.cx + cp.rx - 4, cp.cy);
                ctx.moveTo(cp.cx, cp.cy - cp.ry + 4); ctx.lineTo(cp.cx, cp.cy + cp.ry - 4);
                ctx.stroke();
                ctx.fillStyle = '#d6cfc0';
                ctx.beginPath(); ctx.ellipse(cp.cx, cp.cy, 34, 28, 0, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#3886c8';
                ctx.beginPath(); ctx.ellipse(cp.cx, cp.cy, 22, 17, 0, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#d6cfc0';
                ctx.beginPath(); ctx.arc(cp.cx, cp.cy, 6.5, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
            }

            // LAYER 2A: Single-Pass Planar Road Graph Asphalt (ZERO overlaps, ZERO dead-end stubs!)
            const { nodes, edges } = c.planarGraph;
            // Paint paved stone arrival plazas at monumental staircase landings (Master Terraces)
            if (c.terraceStairs && c.terraceStairs.length) {
                ctx.fillStyle = '#d4ccb8';
                for (let si = 0; si < c.terraceStairs.length; si++) {
                    const st = c.terraceStairs[si];
                    const yMin = Math.min(st.lowerY, st.upperY) - 6;
                    const yMax = Math.max(st.lowerY, st.upperY) + 6;
                    ctx.fillRect(st.cx - st.cutoutHalfW - 1, yMin, (st.cutoutHalfW + 1) * 2, yMax - yMin);
                }
            }
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.strokeStyle = TRK;
            for (let i = 0; i < edges.length; i++) {
                const e = edges[i];
                const nu = nodes[e.u], nv = nodes[e.v];
                ctx.lineWidth = e.width;
                ctx.beginPath();
                ctx.moveTo(nu.x, nu.y);
                ctx.lineTo(nv.x, nv.y);
                ctx.stroke();
            }

            // LAYER 2B: Single-Pass Trimmed Yellow Centerlines (continuous on smooth degree-2 curves,
            // cleanly cleared outside every degree >= 3 intersection & every roundabout!)
            const rbs = c.roundabouts || [];
            const nodeRbRadius = (nd) => {
                for (let r = 0; r < rbs.length; r++) {
                    if (Math.hypot(nd.x - rbs[r].x, nd.y - rbs[r].y) < rbs[r].rOuter + 6) {
                        return rbs[r].rOuter + 3.5;
                    }
                }
                return 0;
            };
            ctx.save();
            ctx.setLineDash([5, 7]);
            ctx.strokeStyle = '#d9d28a';
            ctx.lineWidth = 0.55;
            ctx.lineCap = 'butt';
            for (let i = 0; i < edges.length; i++) {
                const e = edges[i];
                const nu = nodes[e.u], nv = nodes[e.v];
                const dx = nv.x - nu.x, dy = nv.y - nu.y;
                const len = Math.hypot(dx, dy);
                if (len < 10) continue;
                const rbU = nodeRbRadius(nu);
                const rbV = nodeRbRadius(nv);
                const trimU = rbU > 0 ? rbU : (nu.degree >= 3 ? nu.maxW * 0.5 + 2.5 : 0);
                const trimV = rbV > 0 ? rbV : (nv.degree >= 3 ? nv.maxW * 0.5 + 2.5 : 0);
                if (trimU + trimV >= len - 4) continue;
                const ux = dx / len, uy = dy / len;
                ctx.beginPath();
                ctx.moveTo(nu.x + ux * trimU, nu.y + uy * trimU);
                ctx.lineTo(nv.x - ux * trimV, nv.y - uy * trimV);
                ctx.stroke();
            }
            ctx.restore();
        } else if (isStyled) {
            if (c.layoutStyle === 'radial_citadel') {
                ctx.strokeStyle = 'rgba(226, 214, 194, 0.35)';
                ctx.lineWidth = 3.5;
                ctx.beginPath(); ctx.arc(0, 0, 270, 0, Math.PI * 2); ctx.stroke();
                ctx.beginPath(); ctx.arc(0, 0, 495, 0, Math.PI * 2); ctx.stroke();
            } else if (c.layoutStyle === 'terraced_amphitheater') {
                ctx.strokeStyle = 'rgba(203, 213, 225, 0.30)';
                ctx.lineWidth = 3.5;
                ctx.beginPath(); ctx.arc(0, 0, 485, 0, Math.PI * 2); ctx.stroke();
            }

            // Continuous riverside greenbelt lawn along both canal banks in greenway styles
            if (c.canalStyle === 'greenway') {
                base();
                ctx.strokeStyle = '#488c4b';
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.lineWidth = 104;
                ctx.beginPath();
                for (let z = c.zc - hs; z <= c.zc + hs; z += 24) {
                    const s = riverS(z, c.rs);
                    z === c.zc - hs ? ctx.moveTo(s, z) : ctx.lineTo(s, z);
                }
                ctx.stroke();
                ctx.strokeStyle = WALK;
                ctx.lineWidth = 3.0;
                for (const side of [-1, 1]) {
                    ctx.beginPath();
                    for (let z = c.zc - hs; z <= c.zc + hs; z += 24) {
                        const s = riverS(z, c.rs) + side * 30 + Math.sin(z / 55) * 3.5;
                        z === c.zc - hs ? ctx.moveTo(s, z) : ctx.lineTo(s, z);
                    }
                    ctx.stroke();
                }
                rot();
            }

            // Paint Central Park strictly INSIDE the Oval Parkway inner curb (NEVER on highway!)
            if (c.centralPark) {
                const cp = c.centralPark;
                ctx.fillStyle = '#47914c';
                ctx.beginPath();
                ctx.ellipse(cp.cx, cp.cy, cp.rx, cp.ry, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#8f949b';
                ctx.lineWidth = 3.0;
                ctx.stroke();
                ctx.strokeStyle = WALK;
                ctx.lineWidth = 4.0;
                ctx.beginPath();
                ctx.ellipse(cp.cx, cp.cy, cp.rx * 0.78, cp.ry * 0.78, 0, 0, Math.PI * 2);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(cp.cx - cp.rx + 4, cp.cy); ctx.lineTo(cp.cx + cp.rx - 4, cp.cy);
                ctx.moveTo(cp.cx, cp.cy - cp.ry + 4); ctx.lineTo(cp.cx, cp.cy + cp.ry - 4);
                ctx.stroke();
                ctx.fillStyle = '#d6cfc0';
                ctx.beginPath(); ctx.ellipse(cp.cx, cp.cy, 34, 28, 0, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#3886c8';
                ctx.beginPath(); ctx.ellipse(cp.cx, cp.cy, 22, 17, 0, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#d6cfc0';
                ctx.beginPath(); ctx.arc(cp.cx, cp.cy, 6.5, 0, Math.PI * 2); ctx.fill();
            }

            // LAYER 2A: Asphalt Road Underlay — Active Non-Redundant Block Local Streets (`bp.localEdges`)
            // Skips redundant parallel streets when a block side already fronts an arterial/parkway,
            // eliminating merged double-road slabs and sliver triangles!
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            for (let bIdx = 0; c.layoutStyle !== 'overwalk_city' && bIdx < blockPaintList.length; bIdx++) {
                const bp = blockPaintList[bIdx];
                if (bp.localEdges) {
                    ctx.strokeStyle = TRK;
                    ctx.lineWidth = 14.0;
                    for (let e = 0; e < bp.localEdges.length; e++) {
                        const seg = bp.localEdges[e];
                        ctx.beginPath();
                        ctx.moveTo(seg[0][0], seg[0][1]);
                        ctx.lineTo(seg[1][0], seg[1][1]);
                        ctx.stroke();
                    }
                } else {
                    const pbw = bp.isSuperBlock ? (bp.superBW || (bw + X)) : (bp.bw || bw);
                    const pbh = bp.isSuperBlock ? (bp.superBH || bh) : (bp.bh || bh);
                    const rotOff = bp.rotOff || 0;
                    ctx.save();
                    if (rotOff) {
                        ctx.translate(bp.bx, bp.by);
                        ctx.rotate(rotOff);
                        ctx.translate(-bp.bx, -bp.by);
                    }
                    ctx.fillStyle = TRK;
                    rr(bp.bx - pbw / 2 - 14.0, bp.by - pbh / 2 - 14.0, pbw + 28.0, pbh + 28.0, 12);
                    ctx.restore();
                }
            }

            // LAYER 2B: Arterial, Ring, Oval Parkway & Connector Asphalt Ribbons
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            for (let ri = 0; ri < c.roadPaths.length; ri++) {
                const rp = c.roadPaths[ri];
                if (!rp.pts || rp.pts.length < 2) continue;
                ctx.strokeStyle = TRK;
                ctx.lineWidth = rp.width;
                ctx.beginPath();
                for (let p = 0; p < rp.pts.length; p++) {
                    p === 0 ? ctx.moveTo(rp.pts[p][0], rp.pts[p][1]) : ctx.lineTo(rp.pts[p][0], rp.pts[p][1]);
                }
                ctx.stroke();
            }

            // LAYER 2C: Clean Deduplicated & Intersection-Cleared Yellow Road Centerlines
            if (cleanRoadMarkings && cleanRoadMarkings.length) {
                ctx.save();
                ctx.setLineDash([5, 7]);
                ctx.strokeStyle = '#d9d28a';
                ctx.lineWidth = 0.55;
                ctx.lineCap = 'butt';
                ctx.lineJoin = 'round';
                for (let mi = 0; mi < cleanRoadMarkings.length; mi++) {
                    const line = cleanRoadMarkings[mi];
                    if (line.length < 2) continue;
                    ctx.beginPath();
                    for (let p = 0; p < line.length; p++) {
                        p === 0 ? ctx.moveTo(line[p][0], line[p][1]) : ctx.lineTo(line[p][0], line[p][1]);
                    }
                    ctx.stroke();
                }
                ctx.restore();
            }
        } else {
            ctx.fillStyle = TRK;
            ctx.fillRect(-terraceR - 10, -9, (terraceR + 10) * 2, 18);
        }

        // Helper: paint a single residential concrete driveway + flared curb apron + front porch walkway
        const paintSingleDriveway = (dw) => {
            const yStart = dw.gFrontY - dw.f * 0.25;
            const ySw = dw.swInY;
            const yCurb = dw.curbY;
            const yMin = Math.min(yStart, ySw);
            const lenMain = Math.abs(ySw - yStart);

            ctx.fillStyle = '#8b929c';
            ctx.fillRect(dw.gx - 2.05, yMin, 4.10, lenMain);
            ctx.fillStyle = '#c5cad2';
            ctx.fillRect(dw.gx - 1.85, yMin, 3.70, lenMain);

            ctx.fillStyle = '#b9c0ca';
            ctx.beginPath();
            ctx.moveTo(dw.gx - 1.85, ySw);
            ctx.lineTo(dw.gx + 1.85, ySw);
            ctx.lineTo(dw.gx + 2.45, yCurb);
            ctx.lineTo(dw.gx - 2.45, yCurb);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = 'rgba(100, 116, 139, 0.35)';
            for (let step = 4.0; step < lenMain - 1.0; step += 4.2) {
                ctx.fillRect(dw.gx - 1.85, yStart + dw.f * step, 3.70, 0.16);
            }

            const walkY = dw.frontY + dw.f * 3.0;
            const x0 = Math.min(dw.lx, dw.gx);
            const x1 = Math.max(dw.lx, dw.gx);
            ctx.fillStyle = '#d1d5db';
            ctx.fillRect(dw.lx - 0.62, Math.min(dw.frontY + dw.f * 2.1, walkY), 1.24, Math.abs(walkY - (dw.frontY + dw.f * 2.1)) + 0.62);
            ctx.fillRect(x0 - 0.62, walkY - 0.62, (x1 - x0) + 0.62, 1.24);
        };

        const superBlocksToPaint = [];

        for (let bIdx = 0; c.layoutStyle !== 'overwalk_city' && bIdx < blockPaintList.length; bIdx++) {
            const bp = blockPaintList[bIdx];
            if (bp.isSuperBlock) {
                superBlocksToPaint.push(bp);
                continue;
            }
            const { bx, by } = bp;
            const pbw = bp.bw || bw;
            const pbh = bp.bh || bh;
            const rotOff = bp.rotOff || 0;

            const hasCurbPoly = isPlanar && bp.curbPts && bp.curbPts.length >= 3;

            // In Planar Road-Graph cities, paint the block's EXACT polygonal sidewalk & base fill
            // (`bp.curbPts`) so trapezoidal, curved-ring & angled faces sit 100% flush to every road!
            if (hasCurbPoly) {
                tracePoly(bp.curbPts);
                ctx.fillStyle = '#aab0b8';
                ctx.fill();
                ctx.strokeStyle = '#8f949b';
                ctx.lineWidth = 0.8;
                ctx.stroke();

                ctx.save();
                tracePoly(bp.curbPts);
                ctx.clip();
                ctx.fillStyle = bp.kind === 'park'
                    ? '#4d9a52'
                    : bp.kind === 'zone' && bp.zoneIdx === 2
                        ? '#6aa35c'
                        : bp.kind === 'plot'
                            ? (bp.zone === 'plot_infra' ? '#6f7782' : bp.zone === 'plot_commercial' ? '#737982' : '#5e9c58')
                            : '#9a9da3';
                ctx.fillRect(bx - 240, by - 240, 480, 480);
                // Crisp outer sidewalk rim following exact face polygon
                tracePoly(bp.curbPts);
                ctx.strokeStyle = '#aab0b8';
                ctx.lineWidth = 6.5;
                ctx.stroke();
                ctx.restore();
            }

            ctx.save();
            // Clip interior details strictly inside the face polygon so nothing ever bleeds onto asphalt!
            if (hasCurbPoly) {
                tracePoly(bp.curbPts);
                ctx.clip();
            }

            // Planar curb-frontage zone blocks: lawn/plaza & sidewalk already match `bp.curbPts` 1:1;
            // paint each house's curb-aligned driveway flush to its own bounding street edge!
            if (bp.kind === 'zone' && bp.curbFrontage) {
                if (bp.zoneIdx === 2 && bp.driveways && bp.driveways.length) {
                    for (let di = 0; di < bp.driveways.length; di++) {
                        const dw = bp.driveways[di];
                        ctx.save();
                        ctx.translate(dw.ox, dw.oy);
                        ctx.rotate(dw.rot);
                        paintSingleDriveway(dw);
                        ctx.restore();
                    }
                }
                ctx.restore();
                continue;
            }

            if (rotOff) {
                ctx.translate(bx, by);
                ctx.rotate(rotOff);
                ctx.translate(-bx, -by);
            }

            if (!isStyled) {
                ctx.fillStyle = TRK;
                ctx.fillRect(bx - X / 2, by - Y / 2, X, Y);
            }
            if (!hasCurbPoly) {
                ctx.fillStyle = '#8f949b';
                rr(bx - pbw / 2 - 0.4, by - pbh / 2 - 0.4, pbw + 0.8, pbh + 0.8, 7);
                ctx.fillStyle = '#aab0b8';
                rr(bx - pbw / 2, by - pbh / 2, pbw, pbh, 6.5);
            }

            const customHandler = getCityBlockHandler(bp.kind);
            if (customHandler && typeof customHandler.paintDecal === 'function') {
                customHandler.paintDecal(ctx, bp, { Y, bw: pbw, bh: pbh, TRK, rr });
            } else if (bp.kind === 'plot') {
                const { plot, zone, sgn } = bp;
                const isComm = zone === 'plot_commercial';
                const isInfra = zone === 'plot_infra';

                ctx.fillStyle = isInfra ? '#6f7782' : isComm ? '#737982' : '#5e9c58';
                rr(bx - pbw / 2 + 3.5, by - pbh / 2 + 3.5, pbw - 7, pbh - 7, 3);

                if (isComm) {
                    ctx.fillStyle = TRK;
                    // Flush driveway apron from outer curb inward into the commercial lot (never sticks into grass!)
                    const apronY = sgn > 0 ? (by - pbh / 2 - 1) : (by + pbh / 2 - 11);
                    ctx.fillRect(bx - 14, apronY, 28, 12);
                }

                const padX = bx - pbw / 2 + 9.5;
                const padY = by - pbh / 2 + 11.5;
                const padW = pbw - 19;
                const padH = pbh - 23;
                ctx.fillStyle = isInfra ? '#8d96a3' : isComm ? '#9da4af' : '#c2c8d1';
                rr(padX, padY, padW, padH, 4);

                ctx.save();
                ctx.strokeStyle = plot.accent;
                ctx.lineWidth = 2.2;
                ctx.setLineDash([6, 4]);
                rr(padX + 2.5, padY + 2.5, padW - 5, padH - 5, 3, true);
                ctx.restore();

                ctx.strokeStyle = 'rgba(30, 41, 59, 0.20)';
                ctx.lineWidth = 0.8;
                ctx.beginPath();
                ctx.moveTo(padX + 8, by); ctx.lineTo(padX + padW - 8, by);
                ctx.moveTo(bx, padY + 8); ctx.lineTo(bx, padY + padH - 8);
                ctx.stroke();

                ctx.save();
                ctx.translate(bx, by);
                ctx.scale(-1, -1);
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';

                const catTag = isInfra ? 'INFRASTRUCTURE' : isComm ? 'COMMERCIAL ZONE' : 'CIVIC DISTRICT';
                ctx.fillStyle = isInfra ? '#0f766e' : isComm ? '#b45309' : '#0369a1';
                ctx.font = 'bold 5.2px Inter, sans-serif';
                ctx.fillText(catTag, 0, -14.5);

                ctx.fillStyle = '#0f172a';
                ctx.font = 'bold 7.2px Inter, sans-serif';
                ctx.fillText(plot.label, 0, -2.5);

                ctx.fillStyle = '#334155';
                ctx.font = '600 4.6px Inter, sans-serif';
                ctx.fillText(plot.sublabel, 0, 7.5);

                ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
                ctx.font = 'bold 4.2px monospace';
                ctx.fillText('[ EMPTY PLOT ]', 0, 16.5);
                ctx.restore();
            } else if (bp.kind === 'park') {
                const pStyle = bp.parkStyle || 'oval';
                ctx.fillStyle = pStyle === 'terraced_meadow' ? '#489352' : '#4d9a52';
                rr(bx - pbw / 2 + 3.5, by - pbh / 2 + 3.5, pbw - 7, pbh - 7, 3);
                if (pStyle === 'radial_plaza') {
                    // Formal Radial Sandstone Plaza Park
                    ctx.strokeStyle = '#d8d0c0';
                    ctx.lineWidth = 3.2;
                    for (let a = 0; a < 4; a++) {
                        const ang = (a * Math.PI) / 4;
                        const rx = Math.cos(ang) * (pbw * 0.44);
                        const ry = Math.sin(ang) * (pbh * 0.44);
                        ctx.beginPath(); ctx.moveTo(bx - rx, by - ry); ctx.lineTo(bx + rx, by + ry); ctx.stroke();
                    }
                    ctx.fillStyle = '#d8d0c0'; ctx.beginPath(); ctx.arc(bx, by, 17, 0, 7); ctx.fill();
                    ctx.strokeStyle = '#c5bca9'; ctx.lineWidth = 2.4;
                    ctx.beginPath(); ctx.arc(bx, by, 28, 0, 7); ctx.stroke();
                    ctx.fillStyle = '#3b82c4'; ctx.beginPath(); ctx.arc(bx, by, 8.5, 0, 7); ctx.fill();
                } else if (pStyle === 'meadow_pond' || pStyle === 'terraced_meadow') {
                    // Organic Winding Meadow Trail & Botanical Pond
                    ctx.strokeStyle = WALK;
                    ctx.lineWidth = 2.8;
                    ctx.beginPath();
                    ctx.moveTo(bx - pbw / 2 + 5, by - pbh * 0.25);
                    ctx.bezierCurveTo(bx - 12, by + 18, bx + 14, by - 22, bx + pbw / 2 - 5, by + pbh * 0.22);
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.moveTo(bx - pbw * 0.15, by - pbh / 2 + 5);
                    ctx.bezierCurveTo(bx + 18, by - 8, bx - 16, by + 12, bx + pbw * 0.18, by + pbh / 2 - 5);
                    ctx.stroke();
                    ctx.fillStyle = '#c8c2b4';
                    ctx.beginPath(); ctx.ellipse(bx + 8, by - 6, 13, 9.5, 0.35, 0, 7); ctx.fill();
                    ctx.fillStyle = '#3886c8';
                    ctx.beginPath(); ctx.ellipse(bx + 8, by - 6, 11.2, 7.8, 0.35, 0, 7); ctx.fill();
                } else if (pStyle === 'pocket_grove') {
                    // Compact triangular/wedge pocket park with gentle paved garden path & central stone bench pad
                    const pr = Math.max(4, Math.min(pbw, pbh) * 0.24);
                    ctx.strokeStyle = WALK;
                    ctx.lineWidth = 2.2;
                    ctx.beginPath();
                    ctx.moveTo(bx - pbw * 0.36, by);
                    ctx.quadraticCurveTo(bx, by + pbh * 0.16, bx + pbw * 0.36, by - pbh * 0.08);
                    ctx.stroke();
                    ctx.fillStyle = '#d6cfc0';
                    ctx.beginPath();
                    ctx.arc(bx, by, pr * 0.55, 0, Math.PI * 2);
                    ctx.fill();
                } else if (pStyle === 'river_greenway') {
                    // Continuous Riverfront Greenway Grove
                    ctx.strokeStyle = WALK;
                    ctx.lineWidth = 2.6;
                    ctx.beginPath();
                    ctx.moveTo(bx - pbw / 2 + 4, by - pbh * 0.2);
                    ctx.quadraticCurveTo(bx, by + pbh * 0.22, bx + pbw / 2 - 4, by - pbh * 0.15);
                    ctx.stroke();
                } else {
                    ctx.strokeStyle = WALK;
                    ctx.lineWidth = 2.6;
                    ctx.beginPath();
                    ctx.ellipse(bx, by, pbw / 2 - 13, pbh / 2 - 13, 0, 0, 7);
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.moveTo(bx - pbw / 2 + 3.5, by); ctx.lineTo(bx + pbw / 2 - 3.5, by);
                    ctx.moveTo(bx, by - pbh / 2 + 3.5); ctx.lineTo(bx, by + pbh / 2 - 3.5);
                    ctx.stroke();
                    ctx.fillStyle = WALK; ctx.beginPath(); ctx.arc(bx, by, 9, 0, 7); ctx.fill();
                    ctx.fillStyle = '#3b82c4'; ctx.beginPath(); ctx.arc(bx, by, 4.2, 0, 7); ctx.fill();
                }
                if (bp.charger) paintParkChargerPad(ctx, bp.charger);
            } else {
                ctx.fillStyle = bp.zoneIdx === 2 ? '#6aa35c' : '#9a9da3';
                rr(bx - pbw / 2 + 3.5, by - pbh / 2 + 3.5, pbw - 7, pbh - 7, 3);
                if (bp.cut >= 0) {
                    const cxq = bx - (pbw - 7) / 2 + (bp.cut + 0.5) * bp.cw;
                    ctx.fillStyle = '#62a85d'; ctx.fillRect(cxq - bp.cw / 2, by - pbh / 2 + 3.5, bp.cw, pbh - 7);
                    ctx.fillStyle = WALK; ctx.fillRect(bx - pbw / 2 + 3.5, by - 2, pbw - 7, 4); ctx.fillRect(cxq - 2, by - pbh / 2 + 3.5, 4, pbh - 7);
                } else {
                    ctx.fillStyle = WALK;
                    ctx.fillRect(bx - pbw / 2 + 3.5, by - 2, pbw - 7, 4);
                }

                if (bp.zoneIdx === 2 && bp.driveways && bp.driveways.length) {
                    for (let di = 0; di < bp.driveways.length; di++) {
                        paintSingleDriveway(bp.driveways[di]);
                    }
                }
            }
            ctx.restore();
        }

        // Orthogonal Street Grid Lines & Crosswalks (Classic Orbital Grid — clean green lawn margin to oval rim,
        // NO outer perimeter ring road decal colliding with canal bridges!)
        if (!isStyled) {
            const gridRx = Math.max(60, rx - 14.0);
            const gridRy = Math.max(60, ry - 14.0);

            ctx.save();
            ctx.beginPath();
            ctx.ellipse(0, 0, gridRx, gridRy, 0, 0, Math.PI * 2);
            ctx.clip();

            ctx.lineCap = 'butt';
            ctx.strokeStyle = TRK;
            vxs.forEach(x => { if (Math.abs(x) < gridRx) { ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(x, -gridRy); ctx.lineTo(x, gridRy); ctx.stroke(); } });
            hys.forEach(([y, w]) => { if (Math.abs(y) < gridRy) { ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(-gridRx, y); ctx.lineTo(gridRx, y); ctx.stroke(); } });
            ctx.setLineDash([5, 7]);
            ctx.strokeStyle = '#d9d28a';
            ctx.lineWidth = 0.5;
            vxs.forEach(x => { if (Math.abs(x) < gridRx) { ctx.beginPath(); ctx.moveTo(x, -gridRy); ctx.lineTo(x, gridRy); ctx.stroke(); } });
            hys.forEach(([y]) => { if (Math.abs(y) < gridRy) { ctx.beginPath(); ctx.moveTo(-gridRx, y); ctx.lineTo(gridRx, y); ctx.stroke(); } });
            ctx.setLineDash([]);

            for (let ii = -n; ii <= n + 1; ii++) {
                for (let jj = -m - 1; jj <= m; jj++) {
                    const x = ii * X;
                    const y = streetLineY(jj);
                    const w = jj === -1 ? 17.2 : 14;
                    const sw = has.has((ii - 1) + ',' + jj);
                    const se = has.has(ii + ',' + jj);
                    const nw = has.has((ii - 1) + ',' + (jj + 1));
                    const ne = has.has(ii + ',' + (jj + 1));
                    if (!(sw || se || nw || ne)) continue;
                    const seamSouth = Boolean(c.superBlockSeams && c.superBlockSeams.has(ii + ',' + jj));
                    const seamNorth = Boolean(c.superBlockSeams && c.superBlockSeams.has(ii + ',' + (jj + 1)));
                    ctx.fillStyle = TRK;
                    ctx.fillRect(x - 7, y - w / 2, 14, w);
                    ctx.fillStyle = '#e8e8e8';
                    const cn = Math.floor((w - 1.6) / 1.9) + 1;
                    const y0 = y - ((cn - 1) * 1.9 + 1) / 2;
                    if (se && ne) for (let q = 0; q < cn; q++) ctx.fillRect(x + 8, y0 + q * 1.9, 3, 1);
                    if (sw && nw) for (let q = 0; q < cn; q++) ctx.fillRect(x - 11, y0 + q * 1.9, 3, 1);
                    if (nw && ne && !seamNorth) for (let q = 0; q < 7; q++) ctx.fillRect(x - 6.2 + q * 1.9, y + w / 2 + 1, 1, 3);
                    if (sw && se && !seamSouth) for (let q = 0; q < 7; q++) ctx.fillRect(x - 6.2 + q * 1.9, y - w / 2 - 4, 1, 3);
                }
            }
            ctx.restore();

            // Extend the Main Highway Avenue (`y = 0`) cleanly to both ±rx Highway Gates!
            const gateSpan = (rx - gridRx) + 8.0;
            ctx.fillStyle = WALK;
            ctx.fillRect(-rx, -11.5, gateSpan, 23.0);
            ctx.fillRect(rx - gateSpan, -11.5, gateSpan, 23.0);
            ctx.fillStyle = TRK;
            ctx.fillRect(-rx, -8.6, gateSpan, 17.2);
            ctx.fillRect(rx - gateSpan, -8.6, gateSpan, 17.2);
            ctx.setLineDash([5, 7]);
            ctx.strokeStyle = '#d9d28a';
            ctx.lineWidth = 0.55;
            ctx.beginPath();
            ctx.moveTo(-rx, 0); ctx.lineTo(-gridRx + 6, 0);
            ctx.moveTo(gridRx - 6, 0); ctx.lineTo(rx, 0);
            ctx.stroke();
            ctx.setLineDash([]);

            // Re-stamp crisp outer retaining wall coping border on top
            ctx.strokeStyle = c.canalStyle === 'esplanade' ? '#c8bfb0' : '#9ea5af';
            ctx.lineWidth = 6.5;
            ctx.beginPath();
            ctx.ellipse(0, 0, rx - 3.25, ry - 3.25, 0, 0, Math.PI * 2);
            ctx.stroke();
        }

        // Paint 2-block Commercial/Civic Super-Plots AFTER the street grid so the vacated center
        // cross-street seamlessly becomes continuous private mall grounds & parking courts!
        for (let sIdx = 0; sIdx < superBlocksToPaint.length; sIdx++) {
            const bp = superBlocksToPaint[sIdx];
            const sbw = bp.superBW || (bw + X);
            const sbh = bp.superBH || bh;
            ctx.fillStyle = '#8f949b';
            rr(bp.bx - sbw / 2 - 0.4, bp.by - sbh / 2 - 0.4, sbw + 0.8, sbh + 0.8, 7);
            ctx.fillStyle = '#aab0b8';
            rr(bp.bx - sbw / 2, bp.by - sbh / 2, sbw, sbh, 6.5);
            const customHandler = getCityBlockHandler(bp.kind);
            if (customHandler && typeof customHandler.paintDecal === 'function') {
                customHandler.paintDecal(ctx, bp, { Y, bw: sbw, bh: sbh, TRK, rr });
            }
        }

        // Architectural Roundabouts (`c.roundabouts` for styled cities, or central default for classic_grid)
        const paintRoundabouts = c.layoutStyle === 'overwalk_city'
            ? []
            : ((c.roundabouts && c.roundabouts.length)
                ? c.roundabouts
                : (c.hasRoundabout !== false ? [{ x: 0, y: 0, rOuter: 24.0, rIsland: 10.2, isMain: true }] : []));

        for (let rbi = 0; rbi < paintRoundabouts.length; rbi++) {
            const rb = paintRoundabouts[rbi];
            const rx = rb.x, ry = rb.y;
            const rOut = rb.rOuter || 24.0;
            const rIsl = rb.rIsland || 10.2;
            const rLane = (rOut + rIsl) * 0.5;

            ctx.fillStyle = '#8f949b'; ctx.beginPath(); ctx.arc(rx, ry, rOut + 1.4, 0, 7); ctx.fill();
            ctx.fillStyle = TRK;       ctx.beginPath(); ctx.arc(rx, ry, rOut, 0, 7); ctx.fill();
            ctx.save();
            ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 0.6; ctx.setLineDash([4.5, 5.5]);
            ctx.beginPath(); ctx.arc(rx, ry, rLane, 0, 7); ctx.stroke();
            ctx.restore();
            if (rb.isMain) {
                ctx.fillStyle = '#e8e8e8';
                ctx.fillRect(rx + rOut + 0.2, ry - 7.4, 1.4, 14.8);
                ctx.fillRect(rx - rOut - 1.6, ry - 7.4, 1.4, 14.8);
            }
            ctx.fillStyle = '#cbd5e1'; ctx.beginPath(); ctx.arc(rx, ry, rIsl + 1.0, 0, 7); ctx.fill();
            ctx.fillStyle = '#4d9a52'; ctx.beginPath(); ctx.arc(rx, ry, rIsl, 0, 7); ctx.fill();
            ctx.fillStyle = '#d6cfc0'; ctx.beginPath(); ctx.arc(rx, ry, rIsl * 0.62, 0, 7); ctx.fill();
            ctx.fillStyle = '#3b82c4'; ctx.beginPath(); ctx.arc(rx, ry, rIsl * 0.35, 0, 7); ctx.fill();
        }

        // Paint last-pass city-wide Hoverbike Recharge Station stone aprons in exact city-local coords
        if (cityChargerPads && cityChargerPads.length) {
            for (let ci = 0; ci < cityChargerPads.length; ci++) {
                paintParkChargerPad(ctx, cityChargerPads[ci]);
            }
        }

        // Sealed Basement Interior Cutouts (strictly 0.36 m inside every house's solid perimeter walls —
        // 100% hidden by opaque foundation slabs from outside, cleanly open inside basement stairwells!)
        if (houseBasementCuts && houseBasementCuts.length) {
            ctx.save();
            ctx.globalCompositeOperation = 'destination-out';
            ctx.fillStyle = '#000';
            for (let hi = 0; hi < houseBasementCuts.length; hi++) {
                const hc = houseBasementCuts[hi];
                ctx.save();
                ctx.translate(hc.lx, hc.ly);
                if (hc.rotOff) ctx.rotate(hc.rotOff);
                ctx.fillRect(-hc.w * 0.5, -hc.d * 0.5, hc.w, hc.d);
                ctx.restore();
            }
            ctx.restore();
        }

        // Canal cutout:
        //  - Classic cities: cut open +-21.25 m river canal trench through the decal.
        //  - Overwalk City: river flows UNDERGROUND beneath solid Level 0 roads! Cut ONLY the interior
        //    83.8 x 51.8 m basins of Sunken Sanctuary Park blocks so you look down into the -1.80 m oasis!
        if (c.layoutStyle === 'overwalk_city') {
            if (c.overwalkParkBasins && c.overwalkParkBasins.length) {
                rot();
                ctx.globalCompositeOperation = 'destination-out';
                ctx.fillStyle = '#000';
                for (let pk = 0; pk < c.overwalkParkBasins.length; pk++) {
                    const pb = c.overwalkParkBasins[pk];
                    // Expand cutout by +2.4 m (still 1.70 m strictly inside the 4.10 m concrete perimeter walls)
                    // so bilinear + mipmap filtering on the 1536 px decal canvas NEVER bleeds a fringe inside the park!
                    const hw = pb.hw + 2.4;
                    const hd = pb.hd + 2.4;
                    ctx.fillRect(pb.bx - hw, pb.by - hd, hw * 2, hd * 2);
                }
                ctx.globalCompositeOperation = 'source-over';
            }
        } else {
            base();
            ctx.globalCompositeOperation = 'destination-out';
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.lineWidth = 42.5;
            ctx.beginPath();
            for (let z = c.zc - hs; z <= c.zc + hs; z += 24) {
                const s = riverS(z, c.rs);
                z === c.zc - hs ? ctx.moveTo(s, z) : ctx.lineTo(s, z);
            }
            ctx.stroke();
            ctx.globalCompositeOperation = 'source-over';
        }
        ctx.restore();
    };

    const hasElevProfile = Boolean(c.layoutStyle && c.layoutStyle !== DEFAULT_CITY_STYLE && c.layoutStyle !== 'overwalk_city');
    // Master Terraces uses 160x160 (`4.875 m` grid, `6.89 m` max diagonal < `7.2 m` analytical step inset)
    // so BOTH lower-tier ground and upper-crest roads stay mathematically 0.0000 m flat!
    const segsR = c.masterElevModel ? 160 : (hasElevProfile ? 96 : 40);
    const segsZ = c.masterElevModel ? 160 : (hasElevProfile ? 96 : 1);

    for (const qz of [0, 1]) {
        for (const qx of [0, 1]) {
            const tileCenterS = c.sc + (qx === 0 ? -tileHS : tileHS);
            const tileCenterZ = c.zc + (qz === 0 ? -tileHS : tileHS);
            const cv = document.createElement('canvas');
            cv.width = cv.height = tileN;
            paintTile(cv.getContext('2d'), tileCenterS, tileCenterZ);

            const tex = new THREE.CanvasTexture(cv);
            tex.wrapS = THREE.ClampToEdgeWrapping;
            tex.wrapT = THREE.ClampToEdgeWrapping;
            tex.anisotropy = 8;

            const patch = new THREE.CylinderGeometry(
                patchR, patchR, tileSize, segsR, segsZ, true,
                c.thv + (tileCenterS - tileHS) / R,
                tileSize / R
            );
            patch.rotateX(Math.PI / 2);

            // Displace subdivided tile vertices smoothly to match in-city hills, bowls & terraced tiers!
            if (hasElevProfile) {
                const pos = patch.attributes.position;
                for (let vi = 0; vi < pos.count; vi++) {
                    const vx = pos.getX(vi);
                    const vy = pos.getY(vi);
                    const vz = pos.getZ(vi) + tileCenterZ;
                    const vTh = Math.atan2(vx, -vy);
                    let dTh = vTh - c.thv;
                    while (dTh > Math.PI) dTh -= Math.PI * 2;
                    while (dTh < -Math.PI) dTh += Math.PI * 2;
                    const vS = dTh * R;
                    const hAtV = getCityElevationAt(c, vS, vz) + 0.10;
                    const targetR = R - hAtV;
                    const curR = Math.hypot(vx, vy) || patchR;
                    const scale = targetR / curR;
                    pos.setXY(vi, vx * scale, vy * scale);
                }
                pos.needsUpdate = true;
                patch.computeVertexNormals();
            }

            const mat = new THREE.MeshStandardMaterial({
                map: tex,
                alphaTest: 0.5,
                transparent: false,
                roughness: 0.95,
                metalness: 0,
                side: THREE.DoubleSide,
                depthWrite: true
            });
            const dm = new THREE.Mesh(patch, mat);
            dm.position.z = tileCenterZ;
            dm.renderOrder = 1;
            grp.add(dm);
            decalMats.push(mat);
        }
    }

    return decalMats;
}