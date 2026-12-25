/**
 * File: src/world/cityHall/planRenderer.js
 * Interactive 2D CAD Architectural Blueprint, Exterior Site Plan & Park Site Plan Renderer
 *
 * Features:
 *  - True wall-thickness poché, cyan glass glazing, dashed open archways, CAD door swing/sliding/
 *    overhead symbols, staircases with UP/DN tread arrows, ramps, elevators, columns & fixtures
 *  - Full Exterior Site Plan layers (lot lines, streets, sidewalks, plazas, reflecting pools,
 *    parking stalls, freight dock zones, trees & street lamps)
 *  - Permanent 1:1 true-scale Player Hitbox Reference (`Ø 0.90 m`) synced dynamically to zoom
 *  - Live Player (`Ø 0.90 m`) / Hoverbike (`Ø 2.00 m`) Hitbox Clearance Probe (`CLEAR` vs `BLOCKED`)
 *  - Scroll-wheel zoom-to-cursor, drag-to-pan, 1 m CAD grid, and Click-Drag / Shift+Drag Tape Measure
 */

import {
    extractBuildingBlueprint,
    sliceBuildingFloor,
    testHitboxClearance
} from './blueprintExtractor.js';

const PLAYER_HITBOX_R = 0.45; // Matches `collision.js` on-foot radius (Ø 0.90 m)
const BIKE_HITBOX_R = 1.00;   // Matches `hoverbike/physics.js` collision radius (Ø 2.00 m)

/**
 * Return ordered sheet/floor labels for any city entity (building, park, or planned empty lot).
 */
export function getEntityFloorLabels(entity) {
    if (!entity) return ['Main Level'];
    if (entity.kind === 'park') return ['Site Plan • Urban Park'];
    if (entity.kind === 'plot') return ['Survey Plan • Reserved Lot'];
    if (entity.kind === 'building' && entity.bldg) {
        const bp = extractBuildingBlueprint(entity.bldg);
        if (bp && bp.floorDefs && bp.floorDefs.length) {
            return bp.floorDefs.map(f => f.label);
        }
    }
    return ['Floor 1 • Main Level'];
}

/**
 * Create an interactive 2D CAD Blueprint & Site Plan controller bound to `canvas`.
 */
export function createPlanCanvasController(canvas, { onTelemetry } = {}) {
    const ctx = canvas.getContext('2d');

    const state = {
        entity: null,
        bpData: null,
        slice: null,
        floorIdx: 0,
        zoom: 1.0,
        panX: 0,
        panY: 0,
        options: {
            fixtures: true,
            labels: true,
            grid: true,
            hitboxMode: 'player', // 'player' | 'bike' | 'off'
            measureMode: false
        },
        hoverPt: null,
        clearance: null,
        measureA: null,
        measureB: null,
        draggingPan: false,
        draggingMeasure: false,
        lastClientX: 0,
        lastClientY: 0,
        destroyed: false
    };

    function getActiveBounds() {
        if (state.slice && state.slice.bounds) return state.slice.bounds;
        if (state.entity) {
            const w = state.entity.w || 80;
            const d = state.entity.d || 100;
            return { minX: -w * 0.5, maxX: w * 0.5, minY: -d * 0.5, maxY: d * 0.5, w, d };
        }
        return { minX: -20, maxX: 20, minY: -20, maxY: 20, w: 40, d: 40 };
    }

    function getTransform() {
        const cw = canvas.width;
        const ch = canvas.height;
        const b = getActiveBounds();
        const padX = 56;
        const padTop = 44;
        const padBot = 50;
        const availW = Math.max(120, cw - padX * 2);
        const availH = Math.max(120, ch - padTop - padBot);
        const baseScale = Math.min(availW / Math.max(4, b.w), availH / Math.max(4, b.d));
        const scale = baseScale * state.zoom;
        const midX = (b.minX + b.maxX) * 0.5;
        const midY = (b.minY + b.maxY) * 0.5;
        const ox = cw * 0.5 - (midX + state.panX) * scale;
        const oy = padTop + availH * 0.5 - (midY + state.panY) * scale;
        return { scale, ox, oy, b };
    }

    function screenToPlan(sx, sy) {
        const { scale, ox, oy } = getTransform();
        return { x: (sx - ox) / scale, y: (sy - oy) / scale };
    }

    function emitTelemetry() {
        if (!onTelemetry) return;
        let measureDist = null;
        if (state.measureA && state.measureB) {
            measureDist = Math.hypot(state.measureB.x - state.measureA.x, state.measureB.y - state.measureA.y);
        }
        onTelemetry({
            floorDef: state.slice ? state.slice.floorDef : null,
            zoom: state.zoom,
            hoverPt: state.hoverPt,
            clearance: state.clearance,
            hitboxMode: state.options.hitboxMode,
            measureDist
        });
    }

    /* ========================================================================
     * CAD GRID & PRIMITIVE RENDERERS
     * ======================================================================== */
    function drawGrid({ scale, ox, oy }) {
        const cw = canvas.width;
        const ch = canvas.height;
        ctx.fillStyle = '#061222';
        ctx.fillRect(0, 0, cw, ch);
        if (!state.options.grid) return;

        const stepM = scale >= 14 ? 1 : scale >= 5.5 ? 2 : 5;
        const majorM = stepM === 1 ? 5 : stepM === 2 ? 10 : 20;
        const xMinM = Math.floor((0 - ox) / scale / stepM) * stepM;
        const xMaxM = Math.ceil((cw - ox) / scale / stepM) * stepM;
        const yMinM = Math.floor((0 - oy) / scale / stepM) * stepM;
        const yMaxM = Math.ceil((ch - oy) / scale / stepM) * stepM;

        for (let xm = xMinM; xm <= xMaxM; xm += stepM) {
            const sx = ox + xm * scale;
            const isMajor = Math.abs(xm % majorM) < 0.001;
            ctx.strokeStyle = isMajor ? 'rgba(56, 189, 248, 0.14)' : 'rgba(56, 189, 248, 0.05)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(sx, 0);
            ctx.lineTo(sx, ch);
            ctx.stroke();
        }
        for (let ym = yMinM; ym <= yMaxM; ym += stepM) {
            const sy = oy + ym * scale;
            const isMajor = Math.abs(ym % majorM) < 0.001;
            ctx.strokeStyle = isMajor ? 'rgba(56, 189, 248, 0.14)' : 'rgba(56, 189, 248, 0.05)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(0, sy);
            ctx.lineTo(cw, sy);
            ctx.stroke();
        }
    }

    function drawDoorSymbol(d, tx, ty, scale) {
        const cx = tx(d.cx);
        const cy = ty(d.cy);
        const wPx = d.width * scale;
        const tPx = Math.max(2, (d.wallThick || 0.22) * scale);

        if (d.isOverhead) {
            ctx.fillStyle = '#071426';
            if (d.alongX) ctx.fillRect(cx - wPx * 0.5, cy - tPx * 0.65, wPx, tPx * 1.3);
            else ctx.fillRect(cx - tPx * 0.65, cy - wPx * 0.5, tPx * 1.3, wPx);
            ctx.save();
            ctx.strokeStyle = '#fb923c';
            ctx.lineWidth = 2;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            if (d.alongX) {
                ctx.moveTo(cx - wPx * 0.5, cy);
                ctx.lineTo(cx + wPx * 0.5, cy);
            } else {
                ctx.moveTo(cx, cy - wPx * 0.5);
                ctx.lineTo(cx, cy + wPx * 0.5);
            }
            ctx.stroke();
            ctx.restore();
            return;
        }

        if (d.isSliding) {
            const col = d.isExterior ? '#34d399' : '#facc15';
            ctx.fillStyle = '#071426';
            if (d.alongX) ctx.fillRect(cx - wPx * 0.5, cy - tPx * 0.6, wPx, tPx * 1.2);
            else ctx.fillRect(cx - tPx * 0.6, cy - wPx * 0.5, tPx * 1.2, wPx);
            ctx.strokeStyle = col;
            ctx.lineWidth = 2.2;
            const half = wPx * 0.5;
            const off = Math.max(2, tPx * 0.32);
            ctx.beginPath();
            if (d.alongX) {
                ctx.moveTo(cx - half, cy - off);
                ctx.lineTo(cx + 2, cy - off);
                ctx.moveTo(cx - 2, cy + off);
                ctx.lineTo(cx + half, cy + off);
            } else {
                ctx.moveTo(cx - off, cy - half);
                ctx.lineTo(cx - off, cy + 2);
                ctx.moveTo(cx + off, cy - 2);
                ctx.lineTo(cx + off, cy + half);
            }
            ctx.stroke();
            return;
        }

        // Standard / Fire Exit hinged swing door with CAD 90° arc
        const col = d.isFireExit ? '#f87171' : d.accessTag ? '#fbbf24' : '#38bdf8';
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.6;
        if (d.alongX) {
            const hx = cx - wPx * 0.5;
            ctx.beginPath();
            ctx.moveTo(hx, cy);
            ctx.lineTo(hx, cy - wPx);
            ctx.stroke();
            ctx.save();
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.arc(hx, cy, wPx, -Math.PI * 0.5, 0);
            ctx.stroke();
            ctx.restore();
        } else {
            const hy = cy - wPx * 0.5;
            ctx.beginPath();
            ctx.moveTo(cx, hy);
            ctx.lineTo(cx + wPx, hy);
            ctx.stroke();
            ctx.save();
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.arc(cx, hy, wPx, 0, Math.PI * 0.5);
            ctx.stroke();
            ctx.restore();
        }
    }

    function renderBuildingBlueprint(slice, { scale, ox, oy }) {
        const tx = (x) => ox + x * scale;
        const ty = (y) => oy + y * scale;

        // 0. Exterior Site Plan Ground Layers (streets, sidewalks, lawns, plazas, pools, parking)
        if (slice.isSitePlan) {
            if (slice.groundZones) {
                for (let i = 0; i < slice.groundZones.length; i++) {
                    const gz = slice.groundZones[i];
                    if (gz.kind === 'street') ctx.fillStyle = 'rgba(30, 41, 59, 0.72)';
                    else if (gz.kind === 'sidewalk') ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
                    else if (gz.kind === 'turf') ctx.fillStyle = 'rgba(22, 101, 52, 0.34)';
                    else if (gz.kind === 'plaza') ctx.fillStyle = 'rgba(203, 213, 225, 0.20)';
                    else if (gz.kind === 'asphalt') ctx.fillStyle = 'rgba(51, 65, 85, 0.45)';
                    else if (gz.kind === 'concrete') ctx.fillStyle = 'rgba(148, 163, 184, 0.30)';
                    else if (gz.kind === 'water') ctx.fillStyle = 'rgba(14, 165, 233, 0.42)';
                    else if (gz.kind === 'dock_zone') ctx.fillStyle = 'rgba(249, 115, 22, 0.16)';
                    else ctx.fillStyle = 'rgba(51, 65, 85, 0.28)';

                    if (gz.r != null) {
                        ctx.beginPath();
                        ctx.arc(tx(gz.cx), ty(gz.cy), gz.r * scale, 0, Math.PI * 2);
                        ctx.fill();
                    } else {
                        const sx = tx(gz.cx - gz.w * 0.5);
                        const sy = ty(gz.cy - gz.d * 0.5);
                        ctx.fillRect(sx, sy, gz.w * scale, gz.d * scale);
                        if (gz.kind === 'water' || gz.kind === 'dock_zone') {
                            ctx.strokeStyle = gz.kind === 'water' ? '#38bdf8' : '#fb923c';
                            ctx.lineWidth = 1.2;
                            ctx.strokeRect(sx, sy, gz.w * scale, gz.d * scale);
                        }
                    }
                }
            }
            if (slice.siteLines) {
                for (let i = 0; i < slice.siteLines.length; i++) {
                    const ln = slice.siteLines[i];
                    ctx.save();
                    if (ln.kind === 'lot') {
                        ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
                        ctx.lineWidth = 1.4;
                        ctx.setLineDash([7, 5]);
                    } else if (ln.kind === 'bay') {
                        ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
                        ctx.lineWidth = 1.2;
                    } else if (ln.kind === 'medallion') {
                        ctx.strokeStyle = '#38bdf8';
                        ctx.lineWidth = 1.1;
                        ctx.beginPath();
                        ctx.arc(tx(ln.cx), ty(ln.cy), ln.r * scale, 0, Math.PI * 2);
                        ctx.stroke();
                        ctx.restore();
                        continue;
                    } else {
                        ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
                        ctx.lineWidth = 0.9;
                    }
                    ctx.beginPath();
                    ctx.moveTo(tx(ln.x0), ty(ln.y0));
                    ctx.lineTo(tx(ln.x1), ty(ln.y1));
                    ctx.stroke();
                    ctx.restore();
                }
            }
        }

        // 1. Floor Slabs (exact shape including voids, balconies, terraces & loading docks)
        for (let i = 0; i < slice.slabs.length; i++) {
            const s = slice.slabs[i];
            const sx = tx(s.cx - s.w * 0.5);
            const sy = ty(s.cy - s.d * 0.5);
            const sw = s.w * scale;
            const sh = s.d * scale;
            if (s.style === 'wood') ctx.fillStyle = 'rgba(120, 82, 48, 0.24)';
            else if (s.style === 'concrete') ctx.fillStyle = slice.isSitePlan ? 'rgba(148, 163, 184, 0.34)' : 'rgba(71, 85, 105, 0.34)';
            else if (s.style === 'tile') ctx.fillStyle = 'rgba(30, 58, 95, 0.32)';
            else ctx.fillStyle = 'rgba(51, 65, 85, 0.28)';
            ctx.fillRect(sx, sy, sw, sh);

            if (!s.isOverlay) {
                ctx.strokeStyle = slice.isSitePlan ? 'rgba(186, 230, 253, 0.58)' : 'rgba(125, 211, 252, 0.25)';
                ctx.lineWidth = slice.isSitePlan ? 1.3 : 1;
                ctx.strokeRect(sx, sy, sw, sh);
            }
        }

        // On Exterior Site Plans, shade the main building footprint massing so exterior grounds pop
        if (slice.isSitePlan && slice.buildingFootprints) {
            for (let i = 0; i < slice.buildingFootprints.length; i++) {
                const fp = slice.buildingFootprints[i];
                ctx.fillStyle = 'rgba(15, 36, 62, 0.68)';
                ctx.fillRect(tx(fp.cx - fp.w * 0.5), ty(fp.cy - fp.d * 0.5), fp.w * scale, fp.d * scale);
            }
        }

        // 2. Interior / Exterior Fixtures & Furniture (optional toggle)
        if (state.options.fixtures && slice.fixtures) {
            for (let i = 0; i < slice.fixtures.length; i++) {
                const fx = slice.fixtures[i];
                const cx = tx(fx.cx);
                const cy = ty(fx.cy);
                ctx.fillStyle = fx.collide ? 'rgba(56, 189, 248, 0.14)' : 'rgba(148, 163, 184, 0.08)';
                ctx.strokeStyle = fx.collide ? 'rgba(125, 211, 252, 0.50)' : 'rgba(148, 163, 184, 0.28)';
                ctx.lineWidth = 1;
                if (fx.kind === 'cyl') {
                    const rPx = Math.max(1.5, fx.r * scale);
                    ctx.beginPath();
                    ctx.arc(cx, cy, rPx, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.stroke();
                } else {
                    const sw = fx.w * scale;
                    const sh = fx.d * scale;
                    ctx.fillRect(cx - sw * 0.5, cy - sh * 0.5, sw, sh);
                    ctx.strokeRect(cx - sw * 0.5, cy - sh * 0.5, sw, sh);
                }
            }
        }

        // 3. Staircases (individual CAD tread lines + UP/DN arrow) & Ramps
        for (let i = 0; i < slice.stairs.length; i++) {
            const st = slice.stairs[i];
            const sx = tx(st.x0);
            const sy = ty(st.y0);
            const sw = (st.x1 - st.x0) * scale;
            const sh = (st.y1 - st.y0) * scale;

            ctx.fillStyle = 'rgba(100, 116, 139, 0.30)';
            ctx.fillRect(sx, sy, sw, sh);
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 1.2;
            ctx.strokeRect(sx, sy, sw, sh);

            ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
            ctx.lineWidth = 1;
            const steps = Math.max(5, Math.min(14, Math.round(Math.max(sw, sh) / 5)));
            ctx.beginPath();
            if (st.axis === 'z') {
                for (let k = 1; k < steps; k++) {
                    const yy = sy + (sh * k) / steps;
                    ctx.moveTo(sx, yy);
                    ctx.lineTo(sx + sw, yy);
                }
            } else {
                for (let k = 1; k < steps; k++) {
                    const xx = sx + (sw * k) / steps;
                    ctx.moveTo(xx, sy);
                    ctx.lineTo(xx, sy + sh);
                }
            }
            ctx.stroke();

            // Direction arrow
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            if (st.axis === 'z') {
                const mx = sx + sw * 0.5;
                ctx.moveTo(mx, ty(st.fromY));
                ctx.lineTo(mx, ty(st.toY));
            } else {
                const my = sy + sh * 0.5;
                ctx.moveTo(tx(st.fromX), my);
                ctx.lineTo(tx(st.toX), my);
            }
            ctx.stroke();

            if (sw >= 18 && sh >= 14) {
                ctx.fillStyle = '#e0f2fe';
                ctx.font = 'bold 8.5px monospace';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(st.dirTag || 'STAIR', sx + sw * 0.5, sy + sh * 0.5);
            }
        }

        for (let i = 0; i < slice.ramps.length; i++) {
            const rp = slice.ramps[i];
            const sx = tx(rp.x0);
            const sy = ty(rp.y0);
            const sw = (rp.x1 - rp.x0) * scale;
            const sh = (rp.y1 - rp.y0) * scale;
            ctx.fillStyle = 'rgba(148, 163, 184, 0.24)';
            ctx.fillRect(sx, sy, sw, sh);
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 1.2;
            ctx.strokeRect(sx, sy, sw, sh);
            if (rp.fromX != null && rp.toX != null) {
                const my = sy + sh * 0.5;
                ctx.strokeStyle = '#38bdf8';
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.moveTo(tx(rp.fromX), my);
                ctx.lineTo(tx(rp.toX), my);
                ctx.stroke();
            }
        }

        // 4. Elevators (crossed shaft cab CAD symbol)
        for (let i = 0; i < slice.elevators.length; i++) {
            const el = slice.elevators[i];
            const sx = tx(el.cx - el.hw);
            const sy = ty(el.cy - el.hd);
            const sw = el.hw * 2 * scale;
            const sh = el.hd * 2 * scale;
            ctx.fillStyle = 'rgba(14, 165, 233, 0.16)';
            ctx.fillRect(sx, sy, sw, sh);
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 1.4;
            ctx.strokeRect(sx, sy, sw, sh);
            ctx.beginPath();
            ctx.moveTo(sx, sy); ctx.lineTo(sx + sw, sy + sh);
            ctx.moveTo(sx + sw, sy); ctx.lineTo(sx, sy + sh);
            ctx.stroke();
            ctx.fillStyle = '#e0f2fe';
            ctx.font = 'bold 9px monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(el.label || 'ELEV', sx + sw * 0.5, sy + sh * 0.5);
        }

        // 5. Glass Railings / Balustrades
        for (let i = 0; i < slice.glassRails.length; i++) {
            const gr = slice.glassRails[i];
            const sx = tx(gr.cx - gr.w * 0.5);
            const sy = ty(gr.cy - gr.d * 0.5);
            ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
            ctx.fillRect(sx, sy, Math.max(2, gr.w * scale), Math.max(2, gr.d * scale));
            ctx.strokeStyle = '#7dd3fc';
            ctx.lineWidth = 1;
            ctx.strokeRect(sx, sy, Math.max(2, gr.w * scale), Math.max(2, gr.d * scale));
        }

        // 6. Open Archways (dashed CAD header lines — zero solid wall!)
        for (let i = 0; i < slice.archways.length; i++) {
            const ar = slice.archways[i];
            const tPx = Math.max(2, ar.thick * scale * 0.45);
            ctx.save();
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 1.4;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            if (ar.alongX) {
                ctx.moveTo(tx(ar.x0), ty(ar.y0) - tPx);
                ctx.lineTo(tx(ar.x1), ty(ar.y1) - tPx);
                ctx.moveTo(tx(ar.x0), ty(ar.y0) + tPx);
                ctx.lineTo(tx(ar.x1), ty(ar.y1) + tPx);
            } else {
                ctx.moveTo(tx(ar.x0) - tPx, ty(ar.y0));
                ctx.lineTo(tx(ar.x1) - tPx, ty(ar.y1));
                ctx.moveTo(tx(ar.x0) + tPx, ty(ar.y0));
                ctx.lineTo(tx(ar.x1) + tPx, ty(ar.y1));
            }
            ctx.stroke();
            ctx.restore();
        }

        // 7. Windows & Glass Interior Partitions (double cyan glazing lines)
        for (let i = 0; i < slice.windows.length; i++) {
            const wn = slice.windows[i];
            const tPx = Math.max(2.5, wn.thick * scale);
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = tPx;
            ctx.lineCap = 'butt';
            ctx.beginPath();
            ctx.moveTo(tx(wn.x0), ty(wn.y0));
            ctx.lineTo(tx(wn.x1), ty(wn.y1));
            ctx.stroke();

            ctx.strokeStyle = '#0c4a6e';
            ctx.lineWidth = Math.max(1, tPx * 0.45);
            ctx.beginPath();
            ctx.moveTo(tx(wn.x0), ty(wn.y0));
            ctx.lineTo(tx(wn.x1), ty(wn.y1));
            ctx.stroke();
        }

        // 8. Skyscraper Curtain Walls
        for (let i = 0; i < slice.curtainWalls.length; i++) {
            const cw = slice.curtainWalls[i];
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = Math.max(3, 0.26 * scale);
            ctx.beginPath();
            ctx.moveTo(tx(cw.x0), ty(cw.y0));
            ctx.lineTo(tx(cw.x1), ty(cw.y1));
            ctx.stroke();
        }

        // 9. Solid Architectural Walls (crisp white CAD wall poché at true meter thickness!)
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineCap = 'square';
        for (let i = 0; i < slice.walls.length; i++) {
            const wl = slice.walls[i];
            ctx.lineWidth = Math.max(2.2, wl.thick * scale);
            ctx.beginPath();
            ctx.moveTo(tx(wl.x0), ty(wl.y0));
            ctx.lineTo(tx(wl.x1), ty(wl.y1));
            ctx.stroke();
        }

        // 10. Structural Columns & Doors
        for (let i = 0; i < slice.columns.length; i++) {
            const col = slice.columns[i];
            const cx = tx(col.cx);
            const cy = ty(col.cy);
            ctx.fillStyle = '#e0f2fe';
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 1.4;
            if (col.kind === 'cyl') {
                const rPx = Math.max(2.5, col.r * scale);
                ctx.beginPath();
                ctx.arc(cx, cy, rPx, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
            } else {
                const sw = Math.max(3.5, col.w * scale);
                const sh = Math.max(3.5, col.d * scale);
                ctx.fillRect(cx - sw * 0.5, cy - sh * 0.5, sw, sh);
                ctx.strokeRect(cx - sw * 0.5, cy - sh * 0.5, sw, sh);
            }
        }

        for (let i = 0; i < slice.doors.length; i++) {
            drawDoorSymbol(slice.doors[i], tx, ty, scale);
        }

        // 10B. Exterior Site Trees & Street Lamps (Site Plan only)
        if (slice.isSitePlan) {
            if (slice.siteTrees) {
                for (let i = 0; i < slice.siteTrees.length; i++) {
                    const tr = slice.siteTrees[i];
                    const cx = tx(tr.cx);
                    const cy = ty(tr.cy);
                    const rPx = Math.max(3, tr.r * scale);
                    ctx.fillStyle = 'rgba(52, 211, 153, 0.26)';
                    ctx.strokeStyle = 'rgba(134, 239, 172, 0.72)';
                    ctx.lineWidth = 1.1;
                    ctx.beginPath();
                    ctx.arc(cx, cy, rPx, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.stroke();
                    ctx.fillStyle = '#a7f3d0';
                    ctx.beginPath();
                    ctx.arc(cx, cy, 1.8, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            if (slice.siteLamps) {
                for (let i = 0; i < slice.siteLamps.length; i++) {
                    const lp = slice.siteLamps[i];
                    const cx = tx(lp.cx);
                    const cy = ty(lp.cy);
                    ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
                    ctx.beginPath();
                    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = '#fde047';
                    ctx.beginPath();
                    ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }

        // 11. Subtle Architectural Room / Site Labels
        if (state.options.labels && slice.annotations) {
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            for (let i = 0; i < slice.annotations.length; i++) {
                const nt = slice.annotations[i];
                const sx = tx(nt.cx);
                const sy = ty(nt.cy);
                ctx.font = 'bold 9.5px Inter, system-ui, sans-serif';
                const tw = Math.max(ctx.measureText(nt.label).width, nt.sub ? ctx.measureText(nt.sub).width * 0.85 : 0) + 10;
                const bh = nt.sub ? 24 : 15;
                ctx.fillStyle = 'rgba(6, 18, 34, 0.82)';
                ctx.fillRect(sx - tw * 0.5, sy - bh * 0.5, tw, bh);
                ctx.fillStyle = '#e0f2fe';
                ctx.fillText(nt.label, sx, nt.sub ? sy - 4 : sy);
                if (nt.sub) {
                    ctx.font = '8px monospace';
                    ctx.fillStyle = '#7dd3fc';
                    ctx.fillText(nt.sub, sx, sy + 6);
                }
            }
        }
    }

    function renderParkSitePlan(entity, { scale, ox, oy }) {
        const tx = (x) => ox + x * scale;
        const ty = (y) => oy + y * scale;
        const w = entity.w || 84;
        const d = entity.d || 108;

        const sx = tx(-w * 0.5);
        const sy = ty(-d * 0.5);
        ctx.fillStyle = 'rgba(22, 101, 52, 0.36)';
        ctx.fillRect(sx, sy, w * scale, d * scale);
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2;
        ctx.strokeRect(sx, sy, w * scale, d * scale);

        // Oval promenade & cross paths
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.65)';
        ctx.lineWidth = Math.max(2.5, 2.6 * scale);
        ctx.beginPath();
        ctx.ellipse(tx(0), ty(0), (w * 0.5 - 10) * scale, (d * 0.5 - 10) * scale, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(tx(-w * 0.5), ty(0)); ctx.lineTo(tx(w * 0.5), ty(0));
        ctx.moveTo(tx(0), ty(-d * 0.5)); ctx.lineTo(tx(0), ty(d * 0.5));
        ctx.stroke();

        // Central plaza & fountain
        ctx.fillStyle = 'rgba(203, 213, 225, 0.30)';
        ctx.beginPath();
        ctx.arc(tx(0), ty(0), 9.0 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(14, 165, 233, 0.55)';
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(tx(0), ty(0), 4.2 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Solar Hoverbike Charger Station (if installed in this park)
        if (entity.charger) {
            const cx = tx(entity.charger.x - entity.x);
            const cy = ty(-(entity.charger.y - entity.y));
            ctx.fillStyle = 'rgba(56, 189, 248, 0.30)';
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 1.5;
            ctx.fillRect(cx - 2.0 * scale, cy - 1.5 * scale, 4.0 * scale, 3.0 * scale);
            ctx.strokeRect(cx - 2.0 * scale, cy - 1.5 * scale, 4.0 * scale, 3.0 * scale);
            ctx.fillStyle = '#bae6fd';
            ctx.font = 'bold 9px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('⚡ CHARGER', cx, cy - 2.3 * scale);
        }

        if (state.options.labels) {
            ctx.fillStyle = '#d1fae5';
            ctx.font = 'bold 10px Inter, system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('CENTRAL FOUNTAIN', tx(0), ty(0) - 11 * scale);
        }
    }

    function renderLotSurvey(entity, { scale, ox, oy }) {
        const tx = (x) => ox + x * scale;
        const ty = (y) => oy + y * scale;
        const w = entity.w || 80;
        const d = entity.d || 104;
        const accent = entity.plot?.accent || '#38bdf8';

        ctx.fillStyle = 'rgba(30, 41, 59, 0.45)';
        ctx.fillRect(tx(-w * 0.5), ty(-d * 0.5), w * scale, d * scale);
        ctx.save();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 5]);
        ctx.strokeRect(tx(-w * 0.5), ty(-d * 0.5), w * scale, d * scale);
        ctx.restore();

        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 13px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(entity.name || 'RESERVED LOT', tx(0), ty(0) - 8);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '10px monospace';
        ctx.fillText(`AVAILABLE PARCEL • ${Math.round(w)}m × ${Math.round(d)}m`, tx(0), ty(0) + 10);
    }

    function renderOverlays({ scale, ox, oy, b }) {
        const cw = canvas.width;
        const ch = canvas.height;
        const tx = (x) => ox + x * scale;
        const ty = (y) => oy + y * scale;

        // 1. Live Hover Hitbox Clearance Probe (1:1 scale Player Ø 0.90 m or Hoverbike Ø 2.00 m)
        if (state.hoverPt && state.options.hitboxMode !== 'off') {
            const probeR = state.options.hitboxMode === 'bike' ? BIKE_HITBOX_R : PLAYER_HITBOX_R;
            const blocked = Boolean(state.clearance && state.clearance.blocked);
            const px = tx(state.hoverPt.x);
            const py = ty(state.hoverPt.y);
            const rPx = Math.max(3, probeR * scale);

            ctx.fillStyle = blocked ? 'rgba(244, 63, 94, 0.30)' : 'rgba(52, 211, 153, 0.25)';
            ctx.strokeStyle = blocked ? '#fb7185' : '#34d399';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.arc(px, py, rPx, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Center crosshair dot
            ctx.fillStyle = blocked ? '#fda4af' : '#a7f3d0';
            ctx.beginPath();
            ctx.arc(px, py, 2, 0, Math.PI * 2);
            ctx.fill();
        }

        // 2. Active Click-Drag Tape Measure Ruler
        if (state.measureA && state.measureB) {
            const ax = tx(state.measureA.x);
            const ay = ty(state.measureA.y);
            const bx = tx(state.measureB.x);
            const by = ty(state.measureB.y);
            const dist = Math.hypot(state.measureB.x - state.measureA.x, state.measureB.y - state.measureA.y);

            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();

            for (const [px, py] of [[ax, ay], [bx, by]]) {
                ctx.fillStyle = '#fbbf24';
                ctx.beginPath();
                ctx.arc(px, py, 3.5, 0, Math.PI * 2);
                ctx.fill();
            }

            const mx = (ax + bx) * 0.5;
            const my = (ay + by) * 0.5 - 12;
            const label = `${dist.toFixed(2)} m`;
            ctx.font = 'bold 10px monospace';
            const tw = ctx.measureText(label).width + 10;
            ctx.fillStyle = 'rgba(7, 17, 31, 0.92)';
            ctx.fillRect(mx - tw * 0.5, my - 8, tw, 16);
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 1;
            ctx.strokeRect(mx - tw * 0.5, my - 8, tw, 16);
            ctx.fillStyle = '#fde68a';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(label, mx, my);
        }

        // 3. Top Header Banner
        ctx.fillStyle = 'rgba(7, 17, 31, 0.88)';
        ctx.fillRect(10, 8, cw - 20, 26);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.lineWidth = 1;
        ctx.strokeRect(10, 8, cw - 20, 26);

        if (state.entity) {
            const floorTitle = state.slice && state.slice.floorDef
                ? state.slice.floorDef.label
                : (state.entity.kind === 'park' ? 'Urban Park Site Plan' : 'Lot Survey');
            ctx.fillStyle = '#e0f2fe';
            ctx.font = 'bold 11px Inter, system-ui, sans-serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(`${state.entity.name.toUpperCase()} — ${floorTitle}`, 20, 21);

            ctx.fillStyle = '#7dd3fc';
            ctx.font = '10px monospace';
            ctx.textAlign = 'right';
            const planTag = state.slice && state.slice.isSitePlan ? 'EXTERIOR SITE PLAN' : 'TRUE 2D CAD';
            ctx.fillText(`${planTag} • ${b.w.toFixed(1)}m × ${b.d.toFixed(1)}m`, cw - 20, 21);
        }

        // 4. Bottom-Left Engineering Scale Bar + Permanent 1:1 Scale Player Hitbox Reference (Ø 0.90 m)
        const metersBar = scale >= 24 ? 2 : scale >= 10 ? 5 : scale >= 4 ? 10 : 20;
        const barPx = metersBar * scale;
        const scaleBoxW = Math.max(82, barPx + 24);
        ctx.fillStyle = 'rgba(7, 17, 31, 0.88)';
        ctx.fillRect(10, ch - 36, scaleBoxW, 26);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.strokeRect(10, ch - 36, scaleBoxW, 26);

        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(20, ch - 20);
        ctx.lineTo(20 + barPx, ch - 20);
        ctx.stroke();
        ctx.fillStyle = '#bae6fd';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${metersBar} m`, 20 + barPx + 6, ch - 23);

        // 1:1 Player Hitbox Reference Pill
        const hbX = 16 + scaleBoxW;
        const hbR = Math.max(2.5, Math.min(10, PLAYER_HITBOX_R * scale));
        const hbW = 162;
        ctx.fillStyle = 'rgba(7, 17, 31, 0.88)';
        ctx.fillRect(hbX, ch - 36, hbW, 26);
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
        ctx.strokeRect(hbX, ch - 36, hbW, 26);

        ctx.fillStyle = 'rgba(52, 211, 153, 0.28)';
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(hbX + 16, ch - 23, hbR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#a7f3d0';
        ctx.font = 'bold 9.5px monospace';
        ctx.fillText('1:1 PLAYER HITBOX Ø0.90m', hbX + 30, ch - 23);

        // 5. Bottom-Right Front Entrance Orientation Tag
        if (state.entity && state.entity.kind === 'building') {
            ctx.fillStyle = 'rgba(7, 17, 31, 0.88)';
            ctx.fillRect(cw - 246, ch - 36, 236, 26);
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
            ctx.lineWidth = 1;
            ctx.strokeRect(cw - 246, ch - 36, 236, 26);
            ctx.fillStyle = '#34d399';
            ctx.font = 'bold 9.5px monospace';
            ctx.textAlign = 'right';
            ctx.fillText(
                state.slice && state.slice.isSitePlan
                    ? '▼ FRONT STREET / APPROACH'
                    : '▼ FRONT ENTRANCE (WALK UP IN)',
                cw - 18,
                ch - 23
            );
        }
    }

    function render() {
        if (state.destroyed) return;
        const tf = getTransform();
        drawGrid(tf);

        if (state.entity) {
            if (state.entity.kind === 'building' && state.slice) {
                renderBuildingBlueprint(state.slice, tf);
            } else if (state.entity.kind === 'park') {
                renderParkSitePlan(state.entity, tf);
            } else if (state.entity.kind === 'plot') {
                renderLotSurvey(state.entity, tf);
            }
        }

        renderOverlays(tf);
    }

    /* ========================================================================
     * POINTER & WHEEL INTERACTION (ZOOM-TO-CURSOR, PAN, HITBOX PROBE & RULER)
     * ======================================================================== */
    const getCanvasXY = (e) => {
        const rect = canvas.getBoundingClientRect();
        return {
            sx: (e.clientX - rect.left) * (canvas.width / Math.max(1, rect.width)),
            sy: (e.clientY - rect.top) * (canvas.height / Math.max(1, rect.height))
        };
    };

    const onMouseDown = (e) => {
        if (e.button !== 0) return;
        const { sx, sy } = getCanvasXY(e);
        const pt = screenToPlan(sx, sy);
        if (state.options.measureMode || e.shiftKey) {
            state.draggingMeasure = true;
            state.measureA = pt;
            state.measureB = pt;
            render();
            emitTelemetry();
            return;
        }
        state.draggingPan = true;
        state.lastClientX = e.clientX;
        state.lastClientY = e.clientY;
        canvas.style.cursor = 'grabbing';
    };

    const onMouseMove = (e) => {
        const { sx, sy } = getCanvasXY(e);
        if (state.draggingPan) {
            const dx = e.clientX - state.lastClientX;
            const dy = e.clientY - state.lastClientY;
            state.lastClientX = e.clientX;
            state.lastClientY = e.clientY;
            const rect = canvas.getBoundingClientRect();
            const scaleX = canvas.width / Math.max(1, rect.width);
            const { scale } = getTransform();
            state.panX -= (dx * scaleX) / scale;
            state.panY -= (dy * scaleX) / scale;
            render();
            emitTelemetry();
            return;
        }

        const pt = screenToPlan(sx, sy);
        if (state.draggingMeasure) {
            state.measureB = pt;
            state.hoverPt = pt;
            render();
            emitTelemetry();
            return;
        }

        state.hoverPt = pt;
        if (state.slice && state.options.hitboxMode !== 'off') {
            const r = state.options.hitboxMode === 'bike' ? BIKE_HITBOX_R : PLAYER_HITBOX_R;
            state.clearance = testHitboxClearance(state.slice, pt.x, pt.y, r);
        } else {
            state.clearance = null;
        }
        canvas.style.cursor = state.options.measureMode ? 'crosshair' : 'grab';
        render();
        emitTelemetry();
    };

    const onMouseUp = () => {
        state.draggingPan = false;
        state.draggingMeasure = false;
        canvas.style.cursor = state.options.measureMode ? 'crosshair' : 'grab';
    };

    const onMouseLeave = () => {
        if (!state.draggingPan && !state.draggingMeasure) {
            state.hoverPt = null;
            state.clearance = null;
            render();
            emitTelemetry();
        }
    };

    const onWheel = (e) => {
        e.preventDefault();
        const { sx, sy } = getCanvasXY(e);
        const before = screenToPlan(sx, sy);
        const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
        state.zoom = Math.max(0.65, Math.min(12.0, state.zoom * factor));
        const after = screenToPlan(sx, sy);
        state.panX += before.x - after.x;
        state.panY += before.y - after.y;
        render();
        emitTelemetry();
    };

    canvas.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    canvas.addEventListener('mouseleave', onMouseLeave);
    canvas.addEventListener('wheel', onWheel, { passive: false });

    return {
        setEntity(entity, floorIdx = 0, resetViewFlag = true) {
            state.entity = entity;
            state.floorIdx = floorIdx;
            state.bpData = entity && entity.kind === 'building' && entity.bldg
                ? extractBuildingBlueprint(entity.bldg)
                : null;
            state.slice = state.bpData ? sliceBuildingFloor(state.bpData, floorIdx) : null;
            state.measureA = null;
            state.measureB = null;
            if (resetViewFlag) {
                state.zoom = 1.0;
                state.panX = 0;
                state.panY = 0;
            }
            render();
            emitTelemetry();
        },
        setFloor(floorIdx) {
            state.floorIdx = floorIdx;
            state.slice = state.bpData ? sliceBuildingFloor(state.bpData, floorIdx) : null;
            state.clearance = state.slice && state.hoverPt && state.options.hitboxMode !== 'off'
                ? testHitboxClearance(
                    state.slice,
                    state.hoverPt.x,
                    state.hoverPt.y,
                    state.options.hitboxMode === 'bike' ? BIKE_HITBOX_R : PLAYER_HITBOX_R
                )
                : null;
            render();
            emitTelemetry();
        },
        setOption(key, val) {
            state.options[key] = val;
            if (key === 'measureMode' && !val) {
                state.measureA = null;
                state.measureB = null;
            }
            render();
            emitTelemetry();
        },
        zoomBy(factor) {
            state.zoom = Math.max(0.65, Math.min(12.0, state.zoom * factor));
            render();
            emitTelemetry();
        },
        resetView() {
            state.zoom = 1.0;
            state.panX = 0;
            state.panY = 0;
            state.measureA = null;
            state.measureB = null;
            render();
            emitTelemetry();
        },
        destroy() {
            state.destroyed = true;
            canvas.removeEventListener('mousedown', onMouseDown);
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseup', onMouseUp);
            canvas.removeEventListener('mouseleave', onMouseLeave);
            canvas.removeEventListener('wheel', onWheel);
        }
    };
}