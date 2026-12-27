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

export function createCityMapController(canvas, mapData, { onSelect, onHover } = {}) {
    const ctx = canvas.getContext('2d');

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
        // 1. Check built structures first (highest precision)
        if (state.layers.buildings) {
            const pad = Math.max(2.0, 6.0 / state.zoom);
            for (let i = mapData.buildings.length - 1; i >= 0; i--) {
                const b = mapData.buildings[i];
                if (
                    Math.abs(cxCity - b.x) <= b.w * 0.5 + pad &&
                    Math.abs(cyCity - b.y) <= b.d * 0.5 + pad
                ) {
                    return b;
                }
            }
        }
        // 2. Check Urban Parks
        if (state.layers.parks) {
            for (let i = 0; i < mapData.parks.length; i++) {
                const pk = mapData.parks[i];
                if (
                    Math.abs(cxCity - pk.x) <= pk.w * 0.5 &&
                    Math.abs(cyCity - pk.y) <= pk.d * 0.5
                ) {
                    return pk;
                }
            }
        }
        // 3. Check Planned Empty Lots
        if (state.layers.plots) {
            for (let i = 0; i < mapData.plots.length; i++) {
                const pl = mapData.plots[i];
                if (
                    Math.abs(cxCity - pl.x) <= pl.w * 0.5 &&
                    Math.abs(cyCity - pl.y) <= pl.d * 0.5
                ) {
                    return pl;
                }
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

        // Outer terrace rim & base ground
        ctx.beginPath();
        ctx.arc(0, 0, R, 0, Math.PI * 2);
        ctx.fillStyle = '#0f1c2e';
        ctx.fill();
        ctx.save();
        ctx.clip();

        // 1. District Zoning Blocks
        if (state.layers.districts) {
            for (let i = 0; i < mapData.blocks.length; i++) {
                const blk = mapData.blocks[i];
                if (blk.zone === 'park' && !state.layers.parks) continue;
                const dm = DISTRICT_META[blk.district] || DISTRICT_META.residential;
                ctx.fillStyle = dm.fill;
                ctx.fillRect(blk.bx - blk.w * 0.5, blk.by - blk.h * 0.5, blk.w, blk.h);
                ctx.strokeStyle = dm.stroke;
                ctx.globalAlpha = 0.25;
                ctx.lineWidth = 1.2 / scale;
                ctx.strokeRect(blk.bx - blk.w * 0.5, blk.by - blk.h * 0.5, blk.w, blk.h);
                ctx.globalAlpha = 1.0;
            }
        }

        // 2. Street Grid, Main Highway Avenue & Central Roundabout
        if (state.layers.roads) {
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
            // Main Boulevard centerline highlight
            ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(-R, 0);
            ctx.lineTo(R, 0);
            ctx.stroke();

            // Central Roundabout
            ctx.fillStyle = '#334155';
            ctx.beginPath();
            ctx.arc(0, 0, 24.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#1b4d32';
            ctx.beginPath();
            ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 1.2 / scale;
            ctx.beginPath();
            ctx.arc(0, 0, 24.5, 0, Math.PI * 2);
            ctx.stroke();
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

        // 4. Urban Parks (oval walkways & central fountain icon)
        if (state.layers.parks) {
            for (let i = 0; i < mapData.parks.length; i++) {
                const pk = mapData.parks[i];
                const isSel = pk.id === state.selectedId;
                const isHov = pk.id === state.hoveredId;
                ctx.fillStyle = isSel ? '#15803d' : isHov ? '#166534' : '#14532d';
                ctx.fillRect(pk.x - pk.w * 0.5, pk.y - pk.d * 0.5, pk.w, pk.d);

                ctx.strokeStyle = 'rgba(209, 250, 229, 0.55)';
                ctx.lineWidth = 2.2;
                ctx.beginPath();
                ctx.ellipse(pk.x, pk.y, pk.w * 0.36, pk.d * 0.36, 0, 0, Math.PI * 2);
                ctx.stroke();

                ctx.fillStyle = '#38bdf8';
                ctx.beginPath();
                ctx.arc(pk.x, pk.y, 4.5, 0, Math.PI * 2);
                ctx.fill();

                if (isSel || isHov) {
                    ctx.strokeStyle = isSel ? '#fde047' : '#a7f3d0';
                    ctx.lineWidth = 2.5 / scale;
                    ctx.strokeRect(pk.x - pk.w * 0.5, pk.y - pk.d * 0.5, pk.w, pk.d);
                }
            }
        }

        // 5. Planned Empty Development Plots
        if (state.layers.plots) {
            for (let i = 0; i < mapData.plots.length; i++) {
                const pl = mapData.plots[i];
                const isSel = pl.id === state.selectedId;
                const isHov = pl.id === state.hoveredId;
                ctx.save();
                ctx.strokeStyle = isSel ? '#fde047' : (pl.plot?.accent || '#38bdf8');
                ctx.lineWidth = (isSel || isHov ? 2.4 : 1.3) / scale;
                ctx.setLineDash([6 / scale, 4 / scale]);
                ctx.strokeRect(pl.x - pl.w * 0.5, pl.y - pl.d * 0.5, pl.w, pl.d);
                ctx.restore();
            }
        }

        // 6. All Built Structures
        if (state.layers.buildings) {
            for (let i = 0; i < mapData.buildings.length; i++) {
                const b = mapData.buildings[i];
                const st = BUILDING_STYLE[b.type] || { fill: '#94a3b8', stroke: '#f8fafc' };
                const isSel = b.id === state.selectedId;
                const isHov = b.id === state.hoveredId;

                ctx.fillStyle = isSel ? '#fde047' : isHov ? '#ffffff' : st.fill;
                ctx.globalAlpha = isSel || isHov ? 0.95 : 0.84;
                ctx.fillRect(b.x - b.w * 0.5, b.y - b.d * 0.5, b.w, b.d);
                ctx.globalAlpha = 1.0;

                ctx.strokeStyle = isSel ? '#ffffff' : st.stroke;
                ctx.lineWidth = (isSel || isHov ? 2.2 : 0.9) / scale;
                ctx.strokeRect(b.x - b.w * 0.5, b.y - b.d * 0.5, b.w, b.d);
            }
        }

        ctx.restore(); // end circular terrace clip

        // Crisp +8.0 m Terrace Rim Ring
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.2 / scale;
        ctx.beginPath();
        ctx.arc(0, 0, R, 0, Math.PI * 2);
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
                const all = [...mapData.buildings, ...mapData.parks, ...mapData.plots];
                const found = all.find(it => it.id === id);
                if (found) {
                    state.panX = found.x;
                    state.panY = found.y;
                    state.zoom = Math.max(state.zoom, 2.4);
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