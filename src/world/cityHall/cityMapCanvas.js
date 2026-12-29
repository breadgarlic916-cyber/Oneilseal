/**
 * File: src/world/cityHall/cityMapCanvas.js
 * Interactive 2D City Base Map Canvas Controller
 *
 * Renders the full 2D municipal plan of the current city:
 *  - Circular +8.0 m city terrace boundary, street grid, main avenue & central roundabout
 *  - Urban river canal crossing (when present)
 *  - Color-coded District Zoning overlay (Downtown, Commercial, Civic, Utilities, Midrise, Residential)
 *  - Every built structure (clickable!), every Urban Park (clickable!), and every planned empty lot
 *  - Live pulsing "YOU ARE HERE" pin inside City Hall
 *  - Smooth mouse-wheel zoom, click-drag pan, hover tooltips, and click-to-select hit testing
 */

import { DISTRICT_META, BUILDING_STYLE, getPlayerInCityLocal } from './cityMapData.js';
import { pointInPolygon } from '../cityStyles/planarGraph.js';

export function createCityMapController(canvas, mapData, { onSelect, onHover, blockPicker = null } = {}) {
    const ctx = canvas.getContext('2d');
    const allowedBlockZones = blockPicker && blockPicker.allowedZones
        ? new Set(blockPicker.allowedZones)
        : null;
    const isBlockAllowed = (blk) => Boolean(allowedBlockZones && blk && allowedBlockZones.has(blk.zone));

    const state = {
        zoom: 1.0,
        panX: 0, // city-local meters offset
        panY: 0,
        layers: {
            districts: true,
            roads: true,
            buildings: true,
            parks: true,
            plots: true
        },
        selectedId: null,
        hoveredId: null,
        dragging: false,
        dragMoved: false,
        lastClientX: 0,
        lastClientY: 0,
        destroyed: false
    };

    // Coordinate transform helpers (city-local +X right, +Y up -> screen +Y down)
    function getTransform() {
        const w = canvas.width;
        const h = canvas.height;
        const baseScale = (Math.min(w, h) * 0.45) / (mapData.terraceR || 800);
        const scale = baseScale * state.zoom;
        const cx = w * 0.5 - state.panX * scale;
        const cy = h * 0.5 + state.panY * scale;
        return { scale, cx, cy };
    }

    function cityToScreen(x, y) {
        const { scale, cx, cy } = getTransform();
        return {
            sx: cx + x * scale,
            sy: cy - y * scale
        };
    }

    function screenToCity(sx, sy) {
        const { scale, cx, cy } = getTransform();
        return {
            x: (sx - cx) / scale,
            y: (cy - sy) / scale
        };
    }

    function hitTestEntity(cxCity, cyCity) {
        const hitRect = (it, pad = 0) => {
            const cx0 = it.x != null ? it.x : it.bx;
            const cy0 = it.y != null ? it.y : it.by;
            const rw = it.w;
            const rd = it.d != null ? it.d : it.h;
            const dx = cxCity - cx0;
            const dy = cyCity - cy0;
            if (!it.rotOff) {
                return Math.abs(dx) <= rw * 0.5 + pad && Math.abs(dy) <= rd * 0.5 + pad;
            }
            const cr = Math.cos(-it.rotOff);
            const sr = Math.sin(-it.rotOff);
            const lx = dx * cr - dy * sr;
            const ly = dx * sr + dy * cr;
            return Math.abs(lx) <= rw * 0.5 + pad && Math.abs(ly) <= rd * 0.5 + pad;
        };

        // Block-Picker Mode (Master Architect): ONLY hit-test eligible blocks (e.g. Residential)!
        if (blockPicker) {
            for (let i = 0; i < mapData.blocks.length; i++) {
                const blk = mapData.blocks[i];
                if (!isBlockAllowed(blk)) continue;
                const hit = blk.curbPts && blk.curbPts.length >= 3
                    ? pointInPolygon(cxCity, cyCity, blk.curbPts)
                    : hitRect(blk, 0);
                if (hit) return blk;
            }
            return null;
        }

        // 1. Check built structures first (highest precision)
        if (state.layers.buildings) {
            const pad = Math.max(2.0, 6.0 / state.zoom);
            for (let i = mapData.buildings.length - 1; i >= 0; i--) {
                const b = mapData.buildings[i];
                if (hitRect(b, pad)) return b;
            }
        }
        // 2. Check Urban Parks
        if (state.layers.parks) {
            for (let i = 0; i < mapData.parks.length; i++) {
                const pk = mapData.parks[i];
                if (pk.curbPts && pk.curbPts.length >= 3 ? pointInPolygon(cxCity, cyCity, pk.curbPts) : hitRect(pk, 0)) return pk;
            }
        }
        // 3. Check Planned Empty Lots
        if (state.layers.plots) {
            for (let i = 0; i < mapData.plots.length; i++) {
                const pl = mapData.plots[i];
                if (pl.curbPts && pl.curbPts.length >= 3 ? pointInPolygon(cxCity, cyCity, pl.curbPts) : hitRect(pl, 0)) return pl;
            }
        }
        return null;
    }

    function render() {
        if (state.destroyed) return;
        const w = canvas.width;
        const h = canvas.height;
        const { scale, cx, cy } = getTransform();
        const R = mapData.terraceR;

        // Blueprint dark navy backdrop + faint survey grid
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = '#07111f';
        ctx.fillRect(0, 0, w, h);

        ctx.strokeStyle = 'rgba(56, 189, 248, 0.06)';
        ctx.lineWidth = 1;
        const gridStepPx = Math.max(24, 100 * scale);
        const startX = ((cx % gridStepPx) + gridStepPx) % gridStepPx;
        const startY = ((cy % gridStepPx) + gridStepPx) % gridStepPx;
        ctx.beginPath();
        for (let gx = startX; gx < w; gx += gridStepPx) {
            ctx.moveTo(gx, 0);
            ctx.lineTo(gx, h);
        }
        for (let gy = startY; gy < h; gy += gridStepPx) {
            ctx.moveTo(0, gy);
            ctx.lineTo(w, gy);
        }
        ctx.stroke();

        // Clip everything neatly inside the circular +8.0 m city terrace
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(scale, -scale);

        // Outer terrace rim & base ground (supports both Elongated Oval and Circular cities!)
        const rx = mapData.rx || R;
        const ry = mapData.ry || R;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#0f1c2e';
        ctx.fill();
        ctx.save();
        ctx.clip();

        const tracePoly = (pts) => {
            ctx.beginPath();
            for (let i = 0; i < pts.length; i++) {
                i === 0 ? ctx.moveTo(pts[i][0], pts[i][1]) : ctx.lineTo(pts[i][0], pts[i][1]);
            }
            ctx.closePath();
        };

        // 1. Street Network (Planar Road-Graph single-pass OR Classic Orbital Grid)
        if (state.layers.roads) {
            if (mapData.planarGraph && mapData.planarGraph.edges && mapData.planarGraph.edges.length) {
                const { nodes, edges } = mapData.planarGraph;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                for (let i = 0; i < edges.length; i++) {
                    const e = edges[i];
                    const nu = nodes[e.u], nv = nodes[e.v];
                    ctx.strokeStyle = e.isMain ? '#3b4658' : '#334155';
                    ctx.lineWidth = e.width || 14;
                    ctx.beginPath();
                    ctx.moveTo(nu.x, nu.y);
                    ctx.lineTo(nv.x, nv.y);
                    ctx.stroke();
                    if (e.isMain) {
                        ctx.strokeStyle = 'rgba(250, 204, 21, 0.42)';
                        ctx.lineWidth = 1.8;
                        ctx.stroke();
                    }
                }
            } else if (mapData.roadPaths && mapData.roadPaths.length) {
                // Active non-redundant block local streets (`blk.localEdges`)
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.strokeStyle = '#334155';
                ctx.lineWidth = 14;
                for (let i = 0; i < mapData.blocks.length; i++) {
                    const blk = mapData.blocks[i];
                    if (blk.localEdges) {
                        for (let e = 0; e < blk.localEdges.length; e++) {
                            const seg = blk.localEdges[e];
                            ctx.beginPath();
                            ctx.moveTo(seg[0][0], seg[0][1]);
                            ctx.lineTo(seg[1][0], seg[1][1]);
                            ctx.stroke();
                        }
                    } else {
                        ctx.fillStyle = '#334155';
                        ctx.save();
                        ctx.translate(blk.bx, blk.by);
                        if (blk.rotOff) ctx.rotate(blk.rotOff);
                        ctx.fillRect(-blk.w * 0.5 - 14, -blk.h * 0.5 - 14, blk.w + 28, blk.h + 28);
                        ctx.restore();
                    }
                }

                for (let i = 0; i < mapData.roadPaths.length; i++) {
                    const rp = mapData.roadPaths[i];
                    if (!rp.pts || rp.pts.length < 2) continue;
                    ctx.strokeStyle = '#334155';
                    ctx.lineWidth = rp.width || 14;
                    ctx.beginPath();
                    for (let p = 0; p < rp.pts.length; p++) {
                        p === 0 ? ctx.moveTo(rp.pts[p][0], rp.pts[p][1]) : ctx.lineTo(rp.pts[p][0], rp.pts[p][1]);
                    }
                    ctx.stroke();
                    if (rp.isMain) {
                        ctx.strokeStyle = 'rgba(250, 204, 21, 0.38)';
                        ctx.lineWidth = 1.8;
                        ctx.stroke();
                    }
                }
            } else {
                ctx.strokeStyle = '#334155';
                ctx.lineCap = 'butt';
                for (let i = 0; i < mapData.vxs.length; i++) {
                    const vx = mapData.vxs[i];
                    ctx.lineWidth = 14;
                    ctx.beginPath();
                    ctx.moveTo(vx, -R);
                    ctx.lineTo(vx, R);
                    ctx.stroke();
                }
                for (let i = 0; i < mapData.hys.length; i++) {
                    const hy = mapData.hys[i];
                    ctx.lineWidth = hy.width;
                    ctx.beginPath();
                    ctx.moveTo(-R, hy.y);
                    ctx.lineTo(R, hy.y);
                    ctx.stroke();
                }
                ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.moveTo(-R, 0);
                ctx.lineTo(R, 0);
                ctx.stroke();
            }

            if (mapData.centralPark && state.layers.parks) {
                const cp = mapData.centralPark;
                ctx.fillStyle = '#14532d';
                if (cp.curbPts && cp.curbPts.length >= 3) {
                    tracePoly(cp.curbPts);
                } else {
                    ctx.beginPath();
                    ctx.ellipse(cp.cx, cp.cy, cp.rx, cp.ry, 0, 0, Math.PI * 2);
                }
                ctx.fill();
                ctx.strokeStyle = '#34d399';
                ctx.lineWidth = 1.6 / scale;
                ctx.stroke();
                ctx.fillStyle = '#0ea5e9';
                ctx.beginPath();
                ctx.ellipse(cp.cx, cp.cy, 22, 17, 0, 0, Math.PI * 2);
                ctx.fill();
            }

            const mapRbs = (mapData.roundabouts && mapData.roundabouts.length)
                ? mapData.roundabouts
                : (mapData.hasRoundabout !== false ? [{ x: 0, y: 0, rOuter: 24.5, rIsland: 10.5 }] : []);
            for (let rbi = 0; rbi < mapRbs.length; rbi++) {
                const rb = mapRbs[rbi];
                const rOut = rb.rOuter || 24.5;
                const rIsl = rb.rIsland || 10.5;
                ctx.fillStyle = '#334155';
                ctx.beginPath(); ctx.arc(rb.x, rb.y, rOut, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#1b4d32';
                ctx.beginPath(); ctx.arc(rb.x, rb.y, rIsl, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#38bdf8';
                ctx.lineWidth = 1.2 / scale;
                ctx.beginPath(); ctx.arc(rb.x, rb.y, rOut, 0, Math.PI * 2); ctx.stroke();
            }
        }

        // 2. District Zoning Blocks (exact polygonal curbs for planar styles, or rotated rect!)
        if (state.layers.districts) {
            const overrides = (blockPicker && blockPicker.overrides) || null;
            const ownedBlocks = (blockPicker && blockPicker.ownedBlocks) || null;
            for (let i = 0; i < mapData.blocks.length; i++) {
                const blk = mapData.blocks[i];
                if (blk.zone === 'park' && !state.layers.parks) continue;
                const dm = DISTRICT_META[blk.district] || DISTRICT_META.residential;
                const selectable = !blockPicker || isBlockAllowed(blk);
                const isSel = Boolean(blockPicker && blk.id === state.selectedId);
                const isHov = Boolean(blockPicker && blk.id === state.hoveredId);
                const isOwned = Boolean(ownedBlocks && ownedBlocks.has(blk.key));
                const isEdited = Boolean(overrides && overrides[blk.key]);

                ctx.save();
                const fillAlpha = !selectable ? 0.22 : (isSel || isOwned ? 0.94 : isHov ? 0.85 : (blockPicker ? 0.72 : 1.0));
                const strokeCol = isSel ? '#fde047' : isOwned ? '#fbbf24' : isHov ? '#67e8f9' : isEdited ? '#38bdf8' : dm.stroke;
                const strokeAlpha = !selectable ? 0.14 : (isSel || isOwned || isHov ? 1.0 : isEdited ? 0.92 : (blockPicker ? 0.65 : 0.30));
                const strokeW = (isSel || isOwned ? 3.0 : isHov ? 2.4 : isEdited ? 2.1 : 1.2) / scale;

                if (blk.curbPts && blk.curbPts.length >= 3) {
                    tracePoly(blk.curbPts);
                    ctx.globalAlpha = fillAlpha;
                    ctx.fillStyle = isOwned ? '#245c3f' : isSel ? '#1d4d38' : isHov ? '#1e4a38' : dm.fill;
                    ctx.fill();
                    ctx.strokeStyle = strokeCol;
                    ctx.globalAlpha = strokeAlpha;
                    ctx.lineWidth = strokeW;
                    ctx.stroke();
                } else {
                    ctx.translate(blk.bx, blk.by);
                    if (blk.rotOff) ctx.rotate(blk.rotOff);
                    ctx.globalAlpha = fillAlpha;
                    ctx.fillStyle = isOwned ? '#245c3f' : isSel ? '#1d4d38' : isHov ? '#1e4a38' : dm.fill;
                    ctx.fillRect(-blk.w * 0.5, -blk.h * 0.5, blk.w, blk.h);
                    ctx.strokeStyle = strokeCol;
                    ctx.globalAlpha = strokeAlpha;
                    ctx.lineWidth = strokeW;
                    ctx.strokeRect(-blk.w * 0.5, -blk.h * 0.5, blk.w, blk.h);
                }
                ctx.restore();
                ctx.globalAlpha = 1.0;
            }
        }

        // 3. Urban River Canal
        if (mapData.riverPts.length >= 2) {
            ctx.save();
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.strokeStyle = '#0ea5e9';
            ctx.globalAlpha = 0.78;
            ctx.lineWidth = 42;
            ctx.beginPath();
            for (let i = 0; i < mapData.riverPts.length; i++) {
                const p = mapData.riverPts[i];
                if (i === 0) ctx.moveTo(p.x, p.y);
                else ctx.lineTo(p.x, p.y);
            }
            ctx.stroke();
            ctx.strokeStyle = '#7dd3fc';
            ctx.globalAlpha = 0.45;
            ctx.lineWidth = 2.0 / scale;
            ctx.stroke();
            ctx.restore();
        }

        // 3B. Engineered Stepped Retaining Walls, Vehicle Ramps & Pedestrian Staircases (Master Terraces)
        if (mapData.terraceWalls && mapData.terraceWalls.length) {
            ctx.save();
            ctx.strokeStyle = '#fb7185';
            ctx.lineWidth = Math.max(2.2, 2.4 / scale);
            ctx.lineCap = 'round';
            for (let i = 0; i < mapData.terraceWalls.length; i++) {
                const tw = mapData.terraceWalls[i];
                ctx.beginPath();
                ctx.moveTo(tw.ax, tw.ay);
                ctx.lineTo(tw.bx, tw.by);
                ctx.stroke();
            }
            ctx.restore();
        }
        if (mapData.terraceRamps && mapData.terraceRamps.length) {
            ctx.save();
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = Math.max(2.6, 2.8 / scale);
            ctx.setLineDash([8, 6]);
            for (let i = 0; i < mapData.terraceRamps.length; i++) {
                const r = mapData.terraceRamps[i];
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
        if (mapData.terraceStairs && mapData.terraceStairs.length) {
            ctx.save();
            ctx.fillStyle = '#e2e8f0';
            for (let i = 0; i < mapData.terraceStairs.length; i++) {
                const st = mapData.terraceStairs[i];
                ctx.fillRect(st.cx - 5.5, st.wallY - 5.5, 11, 11);
            }
            ctx.restore();
        }

        // 4. Urban Parks (supports exact polygonal planar faces & rotated park designs!)
        if (state.layers.parks) {
            for (let i = 0; i < mapData.parks.length; i++) {
                const pk = mapData.parks[i];
                const isSel = pk.id === state.selectedId;
                const isHov = pk.id === state.hoveredId;
                ctx.save();
                if (pk.curbPts && pk.curbPts.length >= 3) {
                    tracePoly(pk.curbPts);
                    ctx.fillStyle = isSel ? '#15803d' : isHov ? '#166534' : '#14532d';
                    ctx.fill();
                    if (isSel || isHov) {
                        ctx.strokeStyle = isSel ? '#fde047' : '#a7f3d0';
                        ctx.lineWidth = 2.5 / scale;
                        ctx.stroke();
                    }
                    ctx.clip();
                }
                ctx.translate(pk.x, pk.y);
                if (pk.rotOff) ctx.rotate(pk.rotOff);
                if (!(pk.curbPts && pk.curbPts.length >= 3)) {
                    ctx.fillStyle = isSel ? '#15803d' : isHov ? '#166534' : '#14532d';
                    ctx.fillRect(-pk.w * 0.5, -pk.d * 0.5, pk.w, pk.d);
                }

                if (pk.parkStyle !== 'pocket_grove' && pk.parkStyle !== 'river_greenway') {
                    ctx.strokeStyle = 'rgba(209, 250, 229, 0.55)';
                    ctx.lineWidth = 2.2;
                    ctx.beginPath();
                    ctx.ellipse(0, 0, Math.max(4, pk.w * 0.36), Math.max(4, pk.d * 0.36), 0, 0, Math.PI * 2);
                    ctx.stroke();

                    ctx.fillStyle = '#38bdf8';
                    ctx.beginPath();
                    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
                    ctx.fill();
                }

                if (!(pk.curbPts && pk.curbPts.length >= 3) && (isSel || isHov)) {
                    ctx.strokeStyle = isSel ? '#fde047' : '#a7f3d0';
                    ctx.lineWidth = 2.5 / scale;
                    ctx.strokeRect(-pk.w * 0.5, -pk.d * 0.5, pk.w, pk.d);
                }
                ctx.restore();
            }
        }

        // 5. Planned Empty Development Plots (rotated cleanly to match angled/organic blocks!)
        if (state.layers.plots) {
            for (let i = 0; i < mapData.plots.length; i++) {
                const pl = mapData.plots[i];
                const isSel = pl.id === state.selectedId;
                const isHov = pl.id === state.hoveredId;
                ctx.save();
                ctx.translate(pl.x, pl.y);
                if (pl.rotOff) ctx.rotate(pl.rotOff);
                ctx.strokeStyle = isSel ? '#fde047' : (pl.plot?.accent || '#38bdf8');
                ctx.lineWidth = (isSel || isHov ? 2.4 : 1.3) / scale;
                ctx.setLineDash([6 / scale, 4 / scale]);
                ctx.strokeRect(-pl.w * 0.5, -pl.d * 0.5, pl.w, pl.d);
                ctx.restore();
            }
        }

        // 6. All Built Structures (rotated cleanly by `b.rotOff`!)
        if (state.layers.buildings) {
            for (let i = 0; i < mapData.buildings.length; i++) {
                const b = mapData.buildings[i];
                const st = BUILDING_STYLE[b.type] || { fill: '#94a3b8', stroke: '#f8fafc' };
                const isSel = !blockPicker && b.id === state.selectedId;
                const isHov = !blockPicker && b.id === state.hoveredId;
                const muted = Boolean(blockPicker && b.type !== 'house');

                ctx.save();
                ctx.translate(b.x, b.y);
                if (b.rotOff) ctx.rotate(b.rotOff);
                ctx.fillStyle = isSel ? '#fde047' : isHov ? '#ffffff' : st.fill;
                ctx.globalAlpha = muted ? 0.25 : (isSel || isHov ? 0.95 : 0.84);
                ctx.fillRect(-b.w * 0.5, -b.d * 0.5, b.w, b.d);
                ctx.globalAlpha = muted ? 0.25 : 1.0;

                ctx.strokeStyle = isSel ? '#ffffff' : st.stroke;
                ctx.lineWidth = (isSel || isHov ? 2.2 : 0.9) / scale;
                ctx.strokeRect(-b.w * 0.5, -b.d * 0.5, b.w, b.d);
                ctx.restore();
            }
        }

        ctx.restore(); // end terrace clip

        // Crisp +12.0 m Terrace Rim Ring (Elongated Oval or Circular)
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.2 / scale;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore(); // back to screen pixel space

        // 7. Landmark Callout Labels & Live Player Marker (drawn in crisp screen pixels)
        ctx.save();
        ctx.font = 'bold 10px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const landmarkTypes = new Set(['city_hall', 'library', 'shopping_mall', 'supermarket', 'moving_storage']);
        if (state.layers.buildings) {
            for (let i = 0; i < mapData.buildings.length; i++) {
                const b = mapData.buildings[i];
                if (!landmarkTypes.has(b.type)) continue;
                const { sx, sy } = cityToScreen(b.x, b.y);
                const text = b.type === 'city_hall'
                    ? 'CITY HALL'
                    : b.type === 'library'
                        ? 'LIBRARY'
                        : b.type === 'shopping_mall'
                            ? 'GALLERIA MALL'
                            : b.type === 'moving_storage'
                                ? 'ORBITAL VAULT'
                                : 'SUPERMARKET';
                const isCivic = b.type === 'city_hall' || b.type === 'library';
                const tw = ctx.measureText(text).width + 10;
                ctx.fillStyle = 'rgba(7, 17, 31, 0.86)';
                ctx.fillRect(sx - tw * 0.5, sy - 8, tw, 16);
                ctx.strokeStyle = b.type === 'library' ? '#2dd4bf' : isCivic ? '#22d3ee' : '#f59e0b';
                ctx.lineWidth = 1;
                ctx.strokeRect(sx - tw * 0.5, sy - 8, tw, 16);
                ctx.fillStyle = b.type === 'library' ? '#99f6e4' : isCivic ? '#67e8f9' : '#fde68a';
                ctx.fillText(text, sx, sy + 0.5);
            }
        }

        // Owned House Block Callout Pills (Master Architect Block Picker)
        if (blockPicker && blockPicker.ownedBlocks && blockPicker.ownedBlocks.size) {
            for (let i = 0; i < mapData.blocks.length; i++) {
                const blk = mapData.blocks[i];
                if (!blockPicker.ownedBlocks.has(blk.key)) continue;
                const { sx, sy } = cityToScreen(blk.bx, blk.by);
                const text = 'YOUR HOME';
                const tw = ctx.measureText(text).width + 12;
                ctx.fillStyle = 'rgba(6, 78, 59, 0.94)';
                ctx.fillRect(sx - tw * 0.5, sy - 9, tw, 18);
                ctx.strokeStyle = '#fbbf24';
                ctx.lineWidth = 1.5;
                ctx.strokeRect(sx - tw * 0.5, sy - 9, tw, 18);
                ctx.fillStyle = '#fef08a';
                ctx.fillText(text, sx, sy + 0.5);
            }
        }

        // Live Player "YOU ARE HERE" Pin
        const pLoc = getPlayerInCityLocal(mapData.city);
        if (pLoc) {
            const { sx, sy } = cityToScreen(pLoc.x, pLoc.y);
            ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
            ctx.beginPath();
            ctx.arc(sx, sy, 10, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath();
            ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.5;
            ctx.stroke();
        }

        // Scale bar & North indicator in bottom-left
        const metersBar = state.zoom >= 3.0 ? 50 : state.zoom >= 1.6 ? 100 : 200;
        const barPx = metersBar * scale;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
        ctx.fillRect(12, h - 34, Math.max(78, barPx + 20), 22);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(20, h - 18);
        ctx.lineTo(20 + barPx, h - 18);
        ctx.stroke();
        ctx.fillStyle = '#bae6fd';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`${metersBar} m`, 20, h - 25);
        ctx.restore();
    }

    /* ---- Pointer & Wheel Event Handlers ---- */
    const getCanvasXY = (e) => {
        const rect = canvas.getBoundingClientRect();
        return {
            sx: (e.clientX - rect.left) * (canvas.width / Math.max(1, rect.width)),
            sy: (e.clientY - rect.top) * (canvas.height / Math.max(1, rect.height))
        };
    };

    const onMouseDown = (e) => {
        if (e.button !== 0) return;
        state.dragging = true;
        state.dragMoved = false;
        state.lastClientX = e.clientX;
        state.lastClientY = e.clientY;
    };

    const onMouseMove = (e) => {
        const { sx, sy } = getCanvasXY(e);
        if (state.dragging) {
            const dx = e.clientX - state.lastClientX;
            const dy = e.clientY - state.lastClientY;
            if (Math.hypot(dx, dy) > 3) state.dragMoved = true;
            state.lastClientX = e.clientX;
            state.lastClientY = e.clientY;

            const rect = canvas.getBoundingClientRect();
            const scaleX = canvas.width / Math.max(1, rect.width);
            const { scale } = getTransform();
            state.panX -= (dx * scaleX) / scale;
            state.panY += (dy * scaleX) / scale;
            render();
            return;
        }

        const cPt = screenToCity(sx, sy);
        const hit = hitTestEntity(cPt.x, cPt.y);
        const nextId = hit ? hit.id : null;
        if (nextId !== state.hoveredId) {
            state.hoveredId = nextId;
            canvas.style.cursor = hit ? 'pointer' : 'grab';
            if (onHover) onHover(hit);
            render();
        }
    };

    const onMouseUp = (e) => {
        if (!state.dragging) return;
        const wasDrag = state.dragMoved;
        state.dragging = false;
        if (!wasDrag) {
            const { sx, sy } = getCanvasXY(e);
            const cPt = screenToCity(sx, sy);
            const hit = hitTestEntity(cPt.x, cPt.y);
            state.selectedId = hit ? hit.id : null;
            if (onSelect) onSelect(hit);
            render();
        }
    };

    const onWheel = (e) => {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
        state.zoom = Math.max(0.75, Math.min(8.0, state.zoom * factor));
        render();
    };

    canvas.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });

    render();

    return {
        render,
        setLayer(key, val) {
            state.layers[key] = Boolean(val);
            render();
        },
        setSelected(id, centerOnEntity = false) {
            state.selectedId = id;
            if (centerOnEntity && id) {
                if (blockPicker) {
                    const found = mapData.blocks.find(b => b.id === id || b.key === id);
                    if (found) {
                        state.selectedId = found.id;
                        state.panX = found.bx;
                        state.panY = found.by;
                        state.zoom = Math.max(state.zoom, 2.4);
                    }
                } else {
                    const all = [...mapData.buildings, ...mapData.parks, ...mapData.plots];
                    const found = all.find(it => it.id === id);
                    if (found) {
                        state.panX = found.x;
                        state.panY = found.y;
                        state.zoom = Math.max(state.zoom, 2.4);
                    }
                }
            }
            render();
        },
        zoomBy(factor) {
            state.zoom = Math.max(0.75, Math.min(8.0, state.zoom * factor));
            render();
        },
        resetView() {
            state.zoom = 1.0;
            state.panX = 0;
            state.panY = 0;
            render();
        },
        destroy() {
            state.destroyed = true;
            canvas.removeEventListener('mousedown', onMouseDown);
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseup', onMouseUp);
            canvas.removeEventListener('wheel', onWheel);
        }
    };
}