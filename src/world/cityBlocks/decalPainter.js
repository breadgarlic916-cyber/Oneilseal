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

/**
 * Paint and attach the 2x2 curved ground decal tiles for city `c`, returning their materials.
 */
export function buildCityDecalTiles(c, grp, { blockPaintList, vxs, hys, has, terraceR, hs, baseH, n, m }) {
    const R = CONFIG.RADIUS;
    const X = CITY_GRID.X;
    const Y = CITY_GRID.Y;
    const bw = CITY_GRID.BW;
    const bh = CITY_GRID.BH;
    const e = terraceR;

    const decalMats = [];
    const tileN = 1536;
    const tileHS = hs * 0.5;
    const tileSize = hs;
    const tileK = tileN / tileSize;
    const patchR = R - (baseH + 0.10);
    const TRK = '#3a3e45';
    const WALK = '#c2bba6';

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
        ctx.arc(0, 0, terraceR, 0, Math.PI * 2);
        ctx.clip();

        ctx.fillStyle = '#5c9352';
        ctx.beginPath();
        ctx.arc(0, 0, terraceR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#9ea5af';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(0, 0, terraceR - 3.5, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = TRK;
        ctx.fillRect(-terraceR - 10, -9, (terraceR + 10) * 2, 18);

        const superBlocksToPaint = [];

        for (let bIdx = 0; bIdx < blockPaintList.length; bIdx++) {
            const bp = blockPaintList[bIdx];
            if (bp.isSuperBlock) {
                superBlocksToPaint.push(bp);
                continue;
            }
            const { bx, by } = bp;

            ctx.fillStyle = TRK;
            ctx.fillRect(bx - X / 2, by - Y / 2, X, Y);
            ctx.fillStyle = '#8f949b';
            rr(bx - bw / 2 - 0.4, by - bh / 2 - 0.4, bw + 0.8, bh + 0.8, 7);
            ctx.fillStyle = '#aab0b8';
            rr(bx - bw / 2, by - bh / 2, bw, bh, 6.5);

            const customHandler = getCityBlockHandler(bp.kind);
            if (customHandler && typeof customHandler.paintDecal === 'function') {
                customHandler.paintDecal(ctx, bp, { Y, bw, bh, TRK, rr });
            } else if (bp.kind === 'plot') {
                const { plot, zone, sgn } = bp;
                const isComm = zone === 'plot_commercial';
                const isInfra = zone === 'plot_infra';

                ctx.fillStyle = isInfra ? '#6f7782' : isComm ? '#737982' : '#5e9c58';
                rr(bx - bw / 2 + 3.5, by - bh / 2 + 3.5, bw - 7, bh - 7, 3);

                if (isComm) {
                    ctx.fillStyle = TRK;
                    ctx.fillRect(bx - 14, sgn > 0 ? by - Y / 2 - 2 : by + bh / 2 - 2, 28, 18);
                }

                const padX = bx - bw / 2 + 9.5;
                const padY = by - bh / 2 + 11.5;
                const padW = bw - 19;
                const padH = bh - 23;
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
                ctx.fillStyle = '#4d9a52';
                rr(bx - bw / 2 + 3.5, by - bh / 2 + 3.5, bw - 7, bh - 7, 3);
                ctx.strokeStyle = WALK;
                ctx.lineWidth = 2.6;
                ctx.beginPath();
                ctx.ellipse(bx, by, bw / 2 - 13, bh / 2 - 13, 0, 0, 7);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(bx - bw / 2 + 3.5, by); ctx.lineTo(bx + bw / 2 - 3.5, by);
                ctx.moveTo(bx, by - bh / 2 + 3.5); ctx.lineTo(bx, by + bh / 2 - 3.5);
                ctx.stroke();
                if (bp.charger) paintParkChargerPad(ctx, bp.charger);
                ctx.fillStyle = WALK; ctx.beginPath(); ctx.arc(bx, by, 9, 0, 7); ctx.fill();
                ctx.fillStyle = '#3b82c4'; ctx.beginPath(); ctx.arc(bx, by, 4.2, 0, 7); ctx.fill();
            } else {
                ctx.fillStyle = bp.zoneIdx === 2 ? '#6aa35c' : '#9a9da3';
                rr(bx - bw / 2 + 3.5, by - bh / 2 + 3.5, bw - 7, bh - 7, 3);
                if (bp.cut >= 0) {
                    const cxq = bx - (bw - 7) / 2 + (bp.cut + 0.5) * bp.cw;
                    ctx.fillStyle = '#62a85d'; ctx.fillRect(cxq - bp.cw / 2, by - bh / 2 + 3.5, bp.cw, bh - 7);
                    ctx.fillStyle = WALK; ctx.fillRect(bx - bw / 2 + 3.5, by - 2, bw - 7, 4); ctx.fillRect(cxq - 2, by - bh / 2 + 3.5, 4, bh - 7);
                } else {
                    ctx.fillStyle = WALK;
                    ctx.fillRect(bx - bw / 2 + 3.5, by - 2, bw - 7, 4);
                }

                if (bp.zoneIdx === 2 && bp.driveways && bp.driveways.length) {
                    for (let di = 0; di < bp.driveways.length; di++) {
                        const dw = bp.driveways[di];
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
                    }
                }
            }
        }

        // Street grid lines & crosswalks
        ctx.lineCap = 'butt';
        ctx.strokeStyle = TRK;
        vxs.forEach(x => { if (Math.abs(x) < terraceR) { ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(x, -e); ctx.lineTo(x, e); ctx.stroke(); } });
        hys.forEach(([y, w]) => { if (Math.abs(y) < terraceR) { ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(-e, y); ctx.lineTo(e, y); ctx.stroke(); } });
        ctx.setLineDash([5, 7]);
        ctx.strokeStyle = '#d9d28a';
        ctx.lineWidth = 0.5;
        vxs.forEach(x => { if (Math.abs(x) < terraceR) { ctx.beginPath(); ctx.moveTo(x, -e); ctx.lineTo(x, e); ctx.stroke(); } });
        hys.forEach(([y]) => { if (Math.abs(y) < terraceR) { ctx.beginPath(); ctx.moveTo(-e, y); ctx.lineTo(e, y); ctx.stroke(); } });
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

        // Central roundabout
        ctx.fillStyle = '#8f949b'; ctx.beginPath(); ctx.arc(0, 0, 25.4, 0, 7); ctx.fill();
        ctx.fillStyle = TRK; ctx.beginPath(); ctx.arc(0, 0, 24.0, 0, 7); ctx.fill();
        ctx.save();
        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 0.6; ctx.setLineDash([4.5, 5.5]);
        ctx.beginPath(); ctx.arc(0, 0, 17.5, 0, 7); ctx.stroke();
        ctx.restore();
        ctx.fillStyle = '#e8e8e8';
        ctx.fillRect(24.2, -7.8, 1.4, 15.6);
        ctx.fillRect(-25.6, -7.8, 1.4, 15.6);
        ctx.fillRect(-6.5, 24.2, 13.0, 1.4);
        ctx.fillRect(-6.5, -25.6, 13.0, 1.4);
        ctx.fillStyle = '#cbd5e1'; ctx.beginPath(); ctx.arc(0, 0, 11.2, 0, 7); ctx.fill();
        ctx.fillStyle = '#4d9a52'; ctx.beginPath(); ctx.arc(0, 0, 10.2, 0, 7); ctx.fill();
        ctx.fillStyle = '#d6cfc0'; ctx.beginPath(); ctx.arc(0, 0, 6.4, 0, 7); ctx.fill();
        ctx.fillStyle = '#3b82c4'; ctx.beginPath(); ctx.arc(0, 0, 3.6, 0, 7); ctx.fill();

        // Canal cutout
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
        ctx.restore();
    };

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
                patchR, patchR, tileSize, 40, 1, true,
                c.thv + (tileCenterS - tileHS) / R,
                tileSize / R
            );
            patch.rotateX(Math.PI / 2);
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