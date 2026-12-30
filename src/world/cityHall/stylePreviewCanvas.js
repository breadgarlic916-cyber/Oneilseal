/**
 * File: src/world/cityHall/stylePreviewCanvas.js
 * Dry-Run City Layout Concept Previewer for City Hall's Municipal Planning Office
 *
 * Clones the current city's exact coordinates, seed, and river canal into a zero-side-effect
 * preview object, runs `planCityBlocks(previewCity)` for any candidate style, and renders an
 * accurate 2D concept map (elevation shading, connected wrap-around streets, deduplicated road
 * centerlines, river canal, parks, districts & landmark locations) BEFORE the user applies it!
 */

import { riverS } from '../../math.js';
import { CITY_GRID, planCityBlocks, streetLineY } from '../cityPlan.js';
import { getCityElevationAt, DEFAULT_CITY_STYLE } from '../cityStyles/registry.js';
import { computeCleanRoadMarkings } from '../cityStyles/roadMarkings.js';
import { DISTRICT_META, worldToCityLocal } from './cityMapData.js';
import { getCitySemiAxes } from '../macro/islandMacroGeometry.js';

const PREVIEW_CACHE = new Map();

/**
 * Build (or fetch cached) zero-side-effect planned preview snapshot of `city` in `styleId`.
 */
export function buildStylePreviewSnapshot(city, styleId) {
    if (!city) return null;
    const key = `${city.cyl}|${city.seed}|${city.terraceR}|${styleId}`;
    if (PREVIEW_CACHE.has(key)) return PREVIEW_CACHE.get(key);

    const previewCity = {
        cyl: city.cyl,
        v: city.v,
        rs: city.rs,
        r: city.r,
        tier: city.tier || 3,
        tierRadii: city.tierRadii,
        terraceR: city.terraceR,
        maxTerraceR: city.maxTerraceR,
        rx: city.rx,
        ry: city.ry,
        zc: city.zc,
        sc: city.sc,
        a: city.a,
        seed: city.seed,
        thv: city.thv,
        baseH: city.baseH != null ? city.baseH : 8.0,
        mkt: city.mkt ? { ...city.mkt } : null,
        layoutStyle: styleId
    };

    planCityBlocks(previewCity);

    const bw = CITY_GRID.BW;
    const bh = CITY_GRID.BH;
    const X = CITY_GRID.X;
    const Y = CITY_GRID.Y;
    const terraceR = previewCity.terraceR || previewCity.r * 1.20;
    const activeBlocks = (previewCity.blockList || []).filter(b => b.zone !== 'superblock_part');

    const blockPaintList = activeBlocks.map(blk => {
        const sb = blk.superBlock || null;
        return {
            isSuperBlock: Boolean(sb),
            bx: sb ? sb.cx : blk.bx,
            by: sb ? sb.cy : blk.by,
            bw: sb ? sb.superBW : (blk.bw || bw),
            bh: sb ? sb.superBH : (blk.bh || bh),
            superBW: sb ? sb.superBW : null,
            superBH: sb ? sb.superBH : null,
            rotOff: blk.rotOff || 0,
            localEdges: blk.localEdges || null
        };
    });

    const cleanMarkings = (!previewCity.planarGraph && previewCity.roadPaths && previewCity.roadPaths.length)
        ? computeCleanRoadMarkings(previewCity, blockPaintList, { bw, bh, X })
        : null;

    // Sample river canal polyline in city-local coordinates
    const riverPts = [];
    for (let z = previewCity.zc - terraceR - 90; z <= previewCity.zc + terraceR + 90; z += 22) {
        const rs = riverS(z, previewCity.rs);
        const loc = worldToCityLocal(previewCity, rs, z);
        if (Math.hypot(loc.x, loc.y) < terraceR + 95) riverPts.push(loc);
    }

    // Precompute coarse elevation samples inside terrace for smooth topography tinting
    const ca = Math.cos(previewCity.a);
    const sa = Math.sin(previewCity.a);
    const elevCells = [];
    let minE = 999;
    let maxE = -999;
    const step = 46;
    if (styleId !== DEFAULT_CITY_STYLE) {
        for (let x = -terraceR; x <= terraceR; x += step) {
            for (let y = -terraceR; y <= terraceR; y += step) {
                if (Math.hypot(x, y) > terraceR) continue;
                const ws = previewCity.sc + x * ca - y * sa;
                const wz = previewCity.zc + x * sa + y * ca;
                const e = getCityElevationAt(previewCity, ws, wz);
                if (e < minE) minE = e;
                if (e > maxE) maxE = e;
                elevCells.push({ x, y, off: e - previewCity.baseH });
            }
        }
    } else {
        minE = maxE = previewCity.baseH;
    }

    const n = Math.ceil((terraceR * 1.05) / X) + 1;
    const m = Math.ceil((terraceR * 1.05) / Y) + 1;
    const vxs = [];
    for (let i = -n; i <= n + 1; i++) if (Math.abs(i * X) < terraceR) vxs.push(i * X);
    const hys = [];
    for (let j = -m - 1; j <= m; j++) {
        const hy = streetLineY(j);
        if (Math.abs(hy) < terraceR) hys.push({ y: hy, width: j === -1 ? 17.2 : 14 });
    }

    const parksCount = activeBlocks.filter(b => b.zone === 'park' || b.zone === 'overwalk_park').length + (previewCity.centralPark ? 1 : 0);
    const { rx, ry } = getCitySemiAxes(previewCity);
    const snap = {
        previewCity,
        styleId,
        terraceR,
        rx,
        ry,
        activeBlocks,
        cleanMarkings,
        riverPts,
        elevCells,
        elevStep: step,
        minE,
        maxE,
        vxs,
        hys,
        parksCount
    };

    PREVIEW_CACHE.set(key, snap);
    return snap;
}

/**
 * Render the 2D layout preview snapshot onto `canvas`.
 */
export function renderStylePreviewCanvas(canvas, snap, { showElevation = true } = {}) {
    if (!canvas || !snap) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const R = snap.terraceR;
    const rx = snap.rx || R;
    const ry = snap.ry || R;
    const scale = (Math.min(w, h) * 0.44) / Math.max(rx, ry, 800);
    const cx = w * 0.5;
    const cy = h * 0.5;
    const c = snap.previewCity;
    const bw = CITY_GRID.BW;
    const bh = CITY_GRID.BH;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#07111f';
    ctx.fillRect(0, 0, w, h);

    // Blueprint survey grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.06)';
    ctx.lineWidth = 1;
    const gStep = 36;
    ctx.beginPath();
    for (let x = cx % gStep; x < w; x += gStep) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
    for (let y = cy % gStep; y < h; y += gStep) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
    ctx.stroke();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, -scale);

    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = c.layoutStyle === 'overwalk_city' ? '#143325' : '#0f1c2e';
    ctx.fill();
    ctx.save();
    ctx.clip();

    // 1. Optional Elevation Topography Tint (warmer amber/rose glow = higher terraces/hills!)
    if (showElevation && snap.elevCells.length) {
        const s = snap.elevStep + 2;
        const maxOff = Math.max(5.5, snap.maxE - snap.minE);
        for (let i = 0; i < snap.elevCells.length; i++) {
            const cell = snap.elevCells[i];
            if (cell.off <= 0.15) continue;
            const t = Math.min(1, cell.off / maxOff);
            ctx.fillStyle = `rgba(251, 191, 36, ${(t * 0.28).toFixed(3)})`;
            ctx.fillRect(cell.x - s * 0.5, cell.y - s * 0.5, s, s);
        }
    }

    const tracePoly = (pts) => {
        ctx.beginPath();
        for (let i = 0; i < pts.length; i++) {
            i === 0 ? ctx.moveTo(pts[i][0], pts[i][1]) : ctx.lineTo(pts[i][0], pts[i][1]);
        }
        ctx.closePath();
    };

    // 2. Road Network (Overwalk Tier L Grid, Planar Road-Graph OR Classic Grid)
    if (c.layoutStyle === 'overwalk_city') {
        // Curved Green Rim Collar perimeter collector loop + orthogonal 92×60 m Tier L roads
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx - 24, ry - 24, 0, 0, Math.PI * 2);
        ctx.stroke();
        for (const gx of (c.overwalkGridX || [])) {
            ctx.beginPath(); ctx.moveTo(gx, -ry); ctx.lineTo(gx, ry); ctx.stroke();
        }
        for (const gy of (c.overwalkGridY || [])) {
            ctx.beginPath(); ctx.moveTo(-rx, gy); ctx.lineTo(rx, gy); ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.50)';
        ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.moveTo(-rx, 0); ctx.lineTo(rx, 0); ctx.stroke();
        // Glowing white Level 2 Pedestrian Sky-Bridge mesh connecting blocks
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
        ctx.lineWidth = 4.2;
        for (const br of (c.overwalkBridges || [])) {
            ctx.beginPath();
            if (br.axis === 'x') {
                ctx.moveTo(br.cx - br.span * 0.5, br.cy);
                ctx.lineTo(br.cx + br.span * 0.5, br.cy);
            } else {
                ctx.moveTo(br.cx, br.cy - br.span * 0.5);
                ctx.lineTo(br.cx, br.cy + br.span * 0.5);
            }
            ctx.stroke();
        }
    } else if (c.planarGraph && c.planarGraph.edges && c.planarGraph.edges.length) {
        const { nodes, edges } = c.planarGraph;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 0; i < edges.length; i++) {
            const e = edges[i];
            const nu = nodes[e.u], nv = nodes[e.v];
            ctx.strokeStyle = e.isMain ? '#3b4658' : '#2b3443';
            ctx.lineWidth = e.width || 14;
            ctx.beginPath();
            ctx.moveTo(nu.x, nu.y);
            ctx.lineTo(nv.x, nv.y);
            ctx.stroke();
        }
        // Single-pass trimmed yellow centerlines (matches 3D `decalPainter.js` 1:1!)
        const rbs = c.roundabouts || [];
        const nodeRbRadius = (nd) => {
            for (let r = 0; r < rbs.length; r++) {
                if (Math.hypot(nd.x - rbs[r].x, nd.y - rbs[r].y) < (rbs[r].rOuter || 22) + 6) {
                    return (rbs[r].rOuter || 22) + 3.5;
                }
            }
            return 0;
        };
        ctx.save();
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
        ctx.lineWidth = 1.6;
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
    } else if (c.roadPaths && c.roadPaths.length) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#2b3443';
        ctx.lineWidth = 14;
        for (let i = 0; i < snap.activeBlocks.length; i++) {
            const blk = snap.activeBlocks[i];
            if (blk.localEdges) {
                for (let e = 0; e < blk.localEdges.length; e++) {
                    const seg = blk.localEdges[e];
                    ctx.beginPath();
                    ctx.moveTo(seg[0][0], seg[0][1]);
                    ctx.lineTo(seg[1][0], seg[1][1]);
                    ctx.stroke();
                }
            }
        }
        for (let i = 0; i < c.roadPaths.length; i++) {
            const rp = c.roadPaths[i];
            if (!rp.pts || rp.pts.length < 2) continue;
            ctx.strokeStyle = rp.isMain ? '#3b4658' : '#2b3443';
            ctx.lineWidth = rp.width || 14;
            ctx.beginPath();
            for (let p = 0; p < rp.pts.length; p++) {
                p === 0 ? ctx.moveTo(rp.pts[p][0], rp.pts[p][1]) : ctx.lineTo(rp.pts[p][0], rp.pts[p][1]);
            }
            ctx.stroke();
        }
        if (snap.cleanMarkings) {
            ctx.save();
            ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
            ctx.lineWidth = 1.6;
            for (let i = 0; i < snap.cleanMarkings.length; i++) {
                const ln = snap.cleanMarkings[i];
                ctx.beginPath();
                for (let p = 0; p < ln.length; p++) {
                    p === 0 ? ctx.moveTo(ln[p][0], ln[p][1]) : ctx.lineTo(ln[p][0], ln[p][1]);
                }
                ctx.stroke();
            }
            ctx.restore();
        }
    } else {
        ctx.strokeStyle = '#334155';
        ctx.lineCap = 'butt';
        for (let i = 0; i < snap.vxs.length; i++) {
            ctx.lineWidth = 14;
            ctx.beginPath(); ctx.moveTo(snap.vxs[i], -R); ctx.lineTo(snap.vxs[i], R); ctx.stroke();
        }
        for (let i = 0; i < snap.hys.length; i++) {
            ctx.lineWidth = snap.hys[i].width;
            ctx.beginPath(); ctx.moveTo(-R, snap.hys[i].y); ctx.lineTo(R, snap.hys[i].y); ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
        ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.moveTo(-R, 0); ctx.lineTo(R, 0); ctx.stroke();
    }

    // 3. Central Park & All Architectural Roundabouts
    if (c.centralPark) {
        const cp = c.centralPark;
        ctx.fillStyle = '#15803d';
        if (cp.curbPts && cp.curbPts.length >= 3) {
            tracePoly(cp.curbPts);
        } else {
            ctx.beginPath(); ctx.ellipse(cp.cx, cp.cy, cp.rx, cp.ry, 0, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.strokeStyle = '#6ee7b7';
        ctx.lineWidth = 2.2 / scale;
        ctx.stroke();
        ctx.fillStyle = '#0ea5e9';
        ctx.beginPath(); ctx.ellipse(cp.cx, cp.cy, 24, 18, 0, 0, Math.PI * 2); ctx.fill();
    }
    const prevRbs = (c.roundabouts && c.roundabouts.length)
        ? c.roundabouts
        : (c.hasRoundabout !== false ? [{ x: 0, y: 0, rOuter: 24.5, rIsland: 10.5 }] : []);
    for (let rbi = 0; rbi < prevRbs.length; rbi++) {
        const rb = prevRbs[rbi];
        ctx.fillStyle = '#3b4658';
        ctx.beginPath(); ctx.arc(rb.x, rb.y, rb.rOuter || 24.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#15803d';
        ctx.beginPath(); ctx.arc(rb.x, rb.y, rb.rIsland || 10.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.4 / scale;
        ctx.beginPath(); ctx.arc(rb.x, rb.y, rb.rOuter || 24.5, 0, Math.PI * 2); ctx.stroke();
    }

    // 4. Blocks & Districts
    const landmarkBadges = [];
    for (let i = 0; i < snap.activeBlocks.length; i++) {
        const blk = snap.activeBlocks[i];
        const sb = blk.superBlock;
        const bx = sb ? sb.cx : blk.bx;
        const by = sb ? sb.cy : blk.by;
        const pbw = sb ? sb.superBW : (blk.bw || bw);
        const pbh = sb ? sb.superBH : (blk.bh || bh);
        const distKey = (blk.zone === 'park' || blk.zone === 'overwalk_park') ? 'park' : (blk.district || 'residential');
        const dm = DISTRICT_META[distKey] || DISTRICT_META.residential;
        const isLandmark = Boolean(blk.landmark);

        ctx.save();
        if (blk.curbPts && blk.curbPts.length >= 3) {
            tracePoly(blk.curbPts);
            ctx.fillStyle = isLandmark ? dm.stroke : dm.fill;
            ctx.globalAlpha = isLandmark ? 0.72 : 0.88;
            ctx.fill();
            ctx.globalAlpha = 1.0;
            ctx.strokeStyle = isLandmark ? '#ffffff' : dm.stroke;
            ctx.lineWidth = (isLandmark ? 1.8 : 0.9) / scale;
            ctx.stroke();
        } else {
            ctx.translate(bx, by);
            if (blk.rotOff) ctx.rotate(blk.rotOff);
            ctx.fillStyle = isLandmark ? dm.stroke : dm.fill;
            ctx.globalAlpha = isLandmark ? 0.72 : 0.88;
            ctx.fillRect(-pbw * 0.5, -pbh * 0.5, pbw, pbh);
            ctx.globalAlpha = 1.0;
            ctx.strokeStyle = isLandmark ? '#ffffff' : dm.stroke;
            ctx.lineWidth = (isLandmark ? 1.8 : 0.9) / scale;
            ctx.strokeRect(-pbw * 0.5, -pbh * 0.5, pbw, pbh);
        }
        ctx.restore();

        if (isLandmark) {
            const labelMap = {
                city_hall: 'CITY HALL',
                library: 'LIBRARY',
                shopping_mall: 'GALLERIA',
                moving_storage: 'VAULT',
                supermarket: 'MARKET'
            };
            if (labelMap[blk.landmark]) {
                landmarkBadges.push({ x: bx, y: by, text: labelMap[blk.landmark], civic: blk.district === 'civic' });
            }
        }
    }

    // 5. Urban River Canal
    if (snap.riverPts.length >= 2) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#0ea5e9';
        ctx.globalAlpha = 0.82;
        ctx.lineWidth = 42;
        ctx.beginPath();
        for (let i = 0; i < snap.riverPts.length; i++) {
            i === 0 ? ctx.moveTo(snap.riverPts[i].x, snap.riverPts[i].y) : ctx.lineTo(snap.riverPts[i].x, snap.riverPts[i].y);
        }
        ctx.stroke();
        ctx.restore();
    }

    // 5B. Engineered Stepped Retaining Walls, Vehicle Ramps & Monumental Staircases (Master Terraces)
    if (c.terraceWalls && c.terraceWalls.length) {
        ctx.save();
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        for (let i = 0; i < c.terraceWalls.length; i++) {
            const w = c.terraceWalls[i];
            ctx.beginPath();
            ctx.moveTo(w.ax, w.ay);
            ctx.lineTo(w.bx, w.by);
            ctx.stroke();
        }
        ctx.restore();
    }
    if (c.terraceRamps && c.terraceRamps.length) {
        ctx.save();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 4.2;
        ctx.setLineDash([8, 6]);
        for (let i = 0; i < c.terraceRamps.length; i++) {
            const r = c.terraceRamps[i];
            ctx.beginPath();
            if (r.kind === 'parallel_slip') {
                ctx.moveTo(r.ax, r.yLower);
                ctx.lineTo(r.ax, r.ySlip);
                ctx.lineTo(r.bx, r.ySlip);
                ctx.lineTo(r.bx, r.yUpper);
            } else {
                ctx.moveTo(r.ax, r.ay);
                ctx.lineTo(r.bx, r.by);
            }
            ctx.stroke();
        }
        ctx.restore();
    }
    if (c.terraceStairs && c.terraceStairs.length) {
        ctx.save();
        ctx.fillStyle = '#e2e8f0';
        for (let i = 0; i < c.terraceStairs.length; i++) {
            const st = c.terraceStairs[i];
            ctx.fillRect(st.cx - 6, st.wallY - 6, 12, 12);
        }
        ctx.restore();
    }

    ctx.restore(); // end circular clip

    // Outer Terrace Ring
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.0 / scale;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 6. Screen-Space Landmark Callout Pills & Central Park Label
    ctx.save();
    ctx.font = 'bold 9px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (c.centralPark) {
        landmarkBadges.push({ x: 0, y: 0, text: 'CENTRAL PARK', park: true });
    }
    for (let i = 0; i < landmarkBadges.length; i++) {
        const b = landmarkBadges[i];
        const sx = cx + b.x * scale;
        const sy = cy - b.y * scale;
        const tw = ctx.measureText(b.text).width + 8;
        ctx.fillStyle = 'rgba(7, 17, 31, 0.88)';
        ctx.fillRect(sx - tw * 0.5, sy - 7, tw, 14);
        ctx.strokeStyle = b.park ? '#34d399' : b.civic ? '#22d3ee' : '#f59e0b';
        ctx.lineWidth = 1;
        ctx.strokeRect(sx - tw * 0.5, sy - 7, tw, 14);
        ctx.fillStyle = b.park ? '#a7f3d0' : b.civic ? '#67e8f9' : '#fde68a';
        ctx.fillText(b.text, sx, sy + 0.5);
    }

    // Bottom telemetry strip
    const elevTxt = snap.maxE > snap.minE + 0.1
        ? `ELEV +${snap.minE.toFixed(1)}m..+${snap.maxE.toFixed(1)}m`
        : `FLAT +${snap.minE.toFixed(1)}m`;
    const statTxt = `${snap.activeBlocks.length} BLOCKS  •  ${snap.parksCount} PARKS  •  ${elevTxt}`;
    ctx.fillStyle = 'rgba(7, 17, 31, 0.84)';
    ctx.fillRect(10, h - 26, w - 20, 18);
    ctx.fillStyle = '#bae6fd';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(statTxt, w * 0.5, h - 16.5);
    ctx.restore();
}
