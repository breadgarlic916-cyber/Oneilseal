/**
 * File: src/world/cityHall/planRenderer.js
 * Interactive 2D CAD Architectural Floor Plan & Park Site Plan Engine
 *
 * Renders true-to-geometry 2D blueprints directly from `blueprintExtractor.js`:
 *  - Structural walls at real wall thickness with crisp CAD poché
 *  - Open archways (wall jambs + dashed overhead lintel — e.g. City Hall's 5 m wing arches!)
 *  - Windows, glass curtain walls & balcony/atrium glass balustrades
 *  - Authentic CAD door symbols (90° swing arcs, double-sliding arrows, overhead garage tracks, fire exits)
 *  - Staircases with exact tread lines & UP/DN arrows, ADA ramps, and elevator shafts
 *  - Structural columns & real interior fixtures/furniture footprints
 *  - Permanent 1:1 True-Scale Player Hitbox Reference (`Ø 0.90 m • r = 0.45 m`)
 *  - Interactive Cursor Hitbox Clearance Probe (Player `Ø 0.90 m` / Hoverbike `Ø 2.00 m`)
 *  - Smooth Pan, Zoom-to-Cursor & Click-Drag CAD Tape Measure tool!
 */

import { mulberry } from '../../math.js';
import {
    extractBuildingBlueprint,
    sliceBuildingFloor,
    testHitboxClearance
} from './blueprintExtractor.js';

export const PLAYER_HITBOX_RADIUS = 0.45; // Matches `isBlocked3D(..., pad = 0.45)` in collision.js!
export const BIKE_HITBOX_RADIUS = 1.00;   // Matches `updateBike(..., pad = 1.00)` in hoverbike/physics.js!

/**
 * Return the list of navigable floor labels for any selected entity.
 */
export function getEntityFloorLabels(entity) {
    if (!entity || entity.kind !== 'building') {
        return entity?.kind === 'park' ? ['Site Plan'] : ['Lot Survey'];
    }
    const bp = extractBuildingBlueprint(entity.bldg);
    if (bp && bp.floorDefs && bp.floorDefs.length) {
        return bp.floorDefs.map(f => f.label);
    }
    return ['Floor 1 • Main Level'];
}

/**
 * Create an interactive 2D CAD Blueprint & Park Site Plan canvas controller.
 */
export function createPlanCanvasController(canvas, { onTelemetry } = {}) {
    const ctx = canvas.getContext('2d');

    const state = {
        entity: null,
        bpData: null,
        slice: null,
        floorIdx: 0,
        zoom: 1.0,
        panX: 0, // blueprint meters offset
        panY: 0,
        layers: {
            fixtures: true,
            labels: true,
            grid: true,
            hitboxMode: 'player', // 'player' | 'bike' | 'off'
            measureMode: false
        },
        hoverPt: null,          // { x, y } in blueprint meters
        hoverClearance: null,   // { blocked, hitLabel }
        dragging: false,
        lastClientX: 0,
        lastClientY: 0,
        measureStart: null,
        measureEnd: null,
        destroyed: false
    };

    function getActiveBounds() {
        if (state.slice && state.slice.bounds) return state.slice.bounds;
        const w = state.entity ? Math.max(10, state.entity.w || 20) : 20;
        const d = state.entity ? Math.max(10, state.entity.d || 20) : 20;
        return { minX: -w * 0.5, maxX: w * 0.5, minY: -d * 0.5, maxY: d * 0.5, w, d };
    }

    function getTransform() {
        const cw = canvas.width;
        const ch = canvas.height;
        const b = getActiveBounds();
        const padX = 56;
        const padY = 66;
        const baseScale = Math.min(
            (cw - padX * 2) / Math.max(6, b.w + 2),
            (ch - padY * 2) / Math.max(6, b.d + 2)
        );
        const scale = baseScale * state.zoom;
        const midX = (b.minX + b.maxX) * 0.5;
        const midY = (b.minY + b.maxY) * 0.5;
        const ox = cw * 0.5 - (midX + state.panX) * scale;
        const oy = ch * 0.5 + 8 - (midY + state.panY) * scale;
        return { scale, ox, oy };
    }

    function toScreen(px, py) {
        const { scale, ox, oy } = getTransform();
        return { sx: ox + px * scale, sy: oy + py * scale };
    }

    function toMeters(sx, sy) {
        const { scale, ox, oy } = getTransform();
        return { x: (sx - ox) / scale, y: (sy - oy) / scale };
    }

    function emitTelemetry() {
        if (!onTelemetry) return;
        const fDef = state.slice ? state.slice.floorDef : null;
        const distM = state.measureStart && state.measureEnd
            ? Math.hypot(state.measureEnd.x - state.measureStart.x, state.measureEnd.y - state.measureStart.y)
            : null;
        onTelemetry({
            hoverPt: state.hoverPt,
            clearance: state.hoverClearance,
            floorDef: fDef,
            zoom: state.zoom,
            measureDist: distM,
            hitboxMode: state.layers.hitboxMode
        });
    }

    function renderBuildingBlueprint(slice, { scale, ox, oy }) {
        const tx = (x) => ox + x * scale;
        const ty = (y) => oy + y * scale;

        // 1. Floor Slabs (exact shape including atrium/stairwell voids, balconies & docks!)
        for (let i = 0; i < slice.slabs.length; i++) {
            const s = slice.slabs[i];
            const sx = tx(s.cx - s.w * 0.5);
            const sy = ty(s.cy - s.d * 0.5);
            const sw = s.w * scale;
            const sh = s.d * scale;
            if (s.style === 'wood') ctx.fillStyle = 'rgba(120, 82, 48, 0.24)';
            else if (s.style === 'concrete') ctx.fillStyle = 'rgba(71, 85, 105, 0.34)';
            else if (s.style === 'tile') ctx.fillStyle = 'rgba(30, 58, 95, 0.32)';
            else ctx.fillStyle = 'rgba(51, 65, 85, 0.28)';
            ctx.fillRect(sx, sy, sw, sh);

            if (!s.isOverlay) {
                ctx.strokeStyle = 'rgba(125, 211, 252, 0.25)';
                ctx.lineWidth = 1;
                ctx.strokeRect(sx, sy, sw, sh);
            }
        }

        // 2. Interior Fixtures & Furniture (drawn under walls so walls always read razor-clean!)
        if (state.layers.fixtures) {
            for (let i = 0; i < slice.fixtures.length; i++) {
                const fx = slice.fixtures[i];
                if (fx.kind === 'cyl') {
                    const cx = tx(fx.cx);
                    const cy = ty(fx.cy);
                    const rPx = Math.max(1.5, fx.r * scale);
                    ctx.beginPath();
                    ctx.arc(cx, cy, rPx, 0, Math.PI * 2);
                    ctx.fillStyle = fx.collide ? 'rgba(56, 189, 248, 0.16)' : 'rgba(148, 163, 184, 0.10)';
                    ctx.fill();
                    ctx.strokeStyle = fx.collide ? 'rgba(125, 211, 252, 0.55)' : 'rgba(148, 163, 184, 0.30)';
                    ctx.lineWidth = 1;
                    ctx.stroke();
                } else {
                    const sx = tx(fx.cx - fx.w * 0.5);
                    const sy = ty(fx.cy - fx.d * 0.5);
                    const sw = fx.w * scale;
                    const sh = fx.d * scale;
                    if (sw < 1.2 && sh < 1.2) continue;
                    ctx.fillStyle = fx.isLowFloorDeco
                        ? 'rgba(56, 189, 248, 0.08)'
                        : fx.collide
                            ? 'rgba(56, 189, 248, 0.16)'
                            : 'rgba(148, 163, 184, 0.10)';
                    ctx.fillRect(sx, sy, sw, sh);
                    ctx.strokeStyle = fx.isLowFloorDeco
                        ? 'rgba(125, 211, 252, 0.20)'
                        : fx.collide
                            ? 'rgba(125, 211, 252, 0.52)'
                            : 'rgba(148, 163, 184, 0.28)';
                    ctx.lineWidth = 0.9;
                    ctx.strokeRect(sx, sy, sw, sh);
                }
            }
        }

        // 3. Staircases & ADA Ramps (with exact tread lines & UP/DN directional arrows)
        for (let i = 0; i < slice.stairs.length; i++) {
            const st = slice.stairs[i];
            const sx0 = tx(st.x0);
            const sx1 = tx(st.x1);
            const sy0 = ty(st.y0);
            const sy1 = ty(st.y1);
            const sw = sx1 - sx0;
            const sh = sy1 - sy0;

            ctx.fillStyle = 'rgba(148, 163, 184, 0.20)';
            ctx.fillRect(sx0, sy0, sw, sh);
            ctx.strokeStyle = 'rgba(226, 232, 240, 0.72)';
            ctx.lineWidth = 1.2;
            ctx.strokeRect(sx0, sy0, sw, sh);

            const lenM = st.axis === 'z' ? (st.y1 - st.y0) : (st.x1 - st.x0);
            const nTreads = Math.max(4, Math.min(18, Math.round(lenM / 0.34)));
            ctx.strokeStyle = 'rgba(203, 213, 225, 0.52)';
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            for (let t = 1; t < nTreads; t++) {
                const frac = t / nTreads;
                if (st.axis === 'z') {
                    const yy = sy0 + sh * frac;
                    ctx.moveTo(sx0, yy);
                    ctx.lineTo(sx1, yy);
                } else {
                    const xx = sx0 + sw * frac;
                    ctx.moveTo(xx, sy0);
                    ctx.lineTo(xx, sy1);
                }
            }
            ctx.stroke();

            // Center directional walk arrow
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            if (st.axis === 'z') {
                const mx = (sx0 + sx1) * 0.5;
                ctx.moveTo(mx, ty(st.fromY));
                ctx.lineTo(mx, ty(st.toY));
            } else {
                const my = (sy0 + sy1) * 0.5;
                ctx.moveTo(tx(st.fromX), my);
                ctx.lineTo(tx(st.toX), my);
            }
            ctx.stroke();

            if (Math.min(sw, sh) > 16) {
                ctx.fillStyle = '#f8fafc';
                ctx.font = 'bold 9px monospace';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(st.dirTag, (sx0 + sx1) * 0.5, (sy0 + sy1) * 0.5);
            }
        }

        for (let i = 0; i < slice.ramps.length; i++) {
            const rp = slice.ramps[i];
            const sx = tx(rp.x0);
            const sy = ty(rp.y0);
            const sw = (rp.x1 - rp.x0) * scale;
            const sh = (rp.y1 - rp.y0) * scale;
            ctx.fillStyle = 'rgba(148, 163, 184, 0.18)';
            ctx.fillRect(sx, sy, sw, sh);
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 1.1;
            ctx.strokeRect(sx, sy, sw, sh);
        }

        // 4. Elevators
        for (let i = 0; i < slice.elevators.length; i++) {
            const el = slice.elevators[i];
            const sx = tx(el.cx - el.hw);
            const sy = ty(el.cy - el.hd);
            const sw = el.hw * 2 * scale;
            const sh = el.hd * 2 * scale;
            ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
            ctx.fillRect(sx, sy, sw, sh);
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 1.2;
            ctx.strokeRect(sx, sy, sw, sh);
            ctx.beginPath();
            ctx.moveTo(sx, sy); ctx.lineTo(sx + sw, sy + sh);
            ctx.moveTo(sx + sw, sy); ctx.lineTo(sx, sy + sh);
            ctx.stroke();
            ctx.fillStyle = '#e0f2fe';
            ctx.font = 'bold 9px monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(el.label, sx + sw * 0.5, sy + sh * 0.5);
        }

        // 5. Glass Railings & Balcony Balustrades
        for (let i = 0; i < slice.glassRails.length; i++) {
            const gr = slice.glassRails[i];
            const sx = tx(gr.cx - gr.w * 0.5);
            const sy = ty(gr.cy - gr.d * 0.5);
            ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
            ctx.fillRect(sx, sy, Math.max(2, gr.w * scale), Math.max(2, gr.d * scale));
            ctx.strokeStyle = '#7dd3fc';
            ctx.lineWidth = 1;
            ctx.strokeRect(sx, sy, Math.max(2, gr.w * scale), Math.max(2, gr.d * scale));
        }

        // 6. OPEN ARCHWAYS (wall openings with NO door — crisp dashed overhead lintel + jamb ticks!)
        for (let i = 0; i < slice.archways.length; i++) {
            const a = slice.archways[i];
            const ax = tx(a.x0);
            const ay = ty(a.y0);
            const bx = tx(a.x1);
            const by = ty(a.y1);
            const halfT = Math.max(1.8, a.thick * scale * 0.5);

            ctx.save();
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 1.2;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            if (a.alongX) {
                ctx.moveTo(ax, ay - halfT); ctx.lineTo(bx, by - halfT);
                ctx.moveTo(ax, ay + halfT); ctx.lineTo(bx, by + halfT);
            } else {
                ctx.moveTo(ax - halfT, ay); ctx.lineTo(bx - halfT, by);
                ctx.moveTo(ax + halfT, ay); ctx.lineTo(bx + halfT, by);
            }
            ctx.stroke();
            ctx.setLineDash([]);

            // Crisp architectural end-jamb caps on both sides of the archway
            ctx.strokeStyle = '#e0f2fe';
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            if (a.alongX) {
                ctx.moveTo(ax, ay - halfT - 1); ctx.lineTo(ax, ay + halfT + 1);
                ctx.moveTo(bx, by - halfT - 1); ctx.lineTo(bx, by + halfT + 1);
            } else {
                ctx.moveTo(ax - halfT - 1, ay); ctx.lineTo(ax + halfT + 1, ay);
                ctx.moveTo(bx - halfT - 1, by); ctx.lineTo(bx + halfT + 1, by);
            }
            ctx.stroke();
            ctx.restore();
        }

        // 7. Windows & Skyscraper Curtain Walls (double-line architectural glazing!)
        for (let i = 0; i < slice.windows.length; i++) {
            const win = slice.windows[i];
            const ax = tx(win.x0);
            const ay = ty(win.y0);
            const bx = tx(win.x1);
            const by = ty(win.y1);
            const halfT = Math.max(1.8, win.thick * scale * 0.5);

            ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
            if (win.alongX) {
                ctx.fillRect(Math.min(ax, bx), ay - halfT, Math.abs(bx - ax), halfT * 2);
            } else {
                ctx.fillRect(ax - halfT, Math.min(ay, by), halfT * 2, Math.abs(by - ay));
            }
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();

            ctx.strokeStyle = 'rgba(186, 230, 253, 0.65)';
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            if (win.alongX) {
                ctx.moveTo(ax, ay - halfT); ctx.lineTo(bx, by - halfT);
                ctx.moveTo(ax, ay + halfT); ctx.lineTo(bx, by + halfT);
            } else {
                ctx.moveTo(ax - halfT, ay); ctx.lineTo(bx - halfT, by);
                ctx.moveTo(ax + halfT, ay); ctx.lineTo(bx + halfT, by);
            }
            ctx.stroke();
        }

        for (let i = 0; i < slice.curtainWalls.length; i++) {
            const cw = slice.curtainWalls[i];
            const ax = tx(cw.x0);
            const ay = ty(cw.y0);
            const bx = tx(cw.x1);
            const by = ty(cw.y1);
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = Math.max(2.5, 0.24 * scale);
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();

            // Mullion tick marks
            const nP = Math.min(32, cw.paneCols || 1);
            ctx.strokeStyle = '#e0f2fe';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            for (let k = 0; k <= nP; k++) {
                const frac = k / nP;
                const mx = ax + (bx - ax) * frac;
                const my = ay + (by - ay) * frac;
                if (cw.alongX) {
                    ctx.moveTo(mx, my - 2.5); ctx.lineTo(mx, my + 2.5);
                } else {
                    ctx.moveTo(mx - 2.5, my); ctx.lineTo(mx + 2.5, my);
                }
            }
            ctx.stroke();
        }

        // 8. TRUE SOLID STRUCTURAL WALLS (exact architectural thickness + poché fill!)
        for (let i = 0; i < slice.walls.length; i++) {
            const w = slice.walls[i];
            const ax = tx(w.x0);
            const ay = ty(w.y0);
            const bx = tx(w.x1);
            const by = ty(w.y1);
            const tPx = Math.max(2.4, w.thick * scale);

            ctx.fillStyle = '#dbeafe';
            ctx.strokeStyle = '#f8fafc';
            ctx.lineWidth = 0.8;
            if (w.alongX) {
                const x = Math.min(ax, bx);
                const len = Math.abs(bx - ax);
                ctx.fillRect(x, ay - tPx * 0.5, len, tPx);
                ctx.strokeRect(x, ay - tPx * 0.5, len, tPx);
            } else {
                const y = Math.min(ay, by);
                const len = Math.abs(by - ay);
                ctx.fillRect(ax - tPx * 0.5, y, tPx, len);
                ctx.strokeRect(ax - tPx * 0.5, y, tPx, len);
            }
        }

        // 9. Structural Columns / Pillars (solid architectural poché!)
        for (let i = 0; i < slice.columns.length; i++) {
            const col = slice.columns[i];
            ctx.fillStyle = '#e0f2fe';
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 1.0;
            if (col.kind === 'cyl') {
                ctx.beginPath();
                ctx.arc(tx(col.cx), ty(col.cy), Math.max(2, col.r * scale), 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
            } else {
                const sw = Math.max(3, col.w * scale);
                const sh = Math.max(3, col.d * scale);
                ctx.fillRect(tx(col.cx) - sw * 0.5, ty(col.cy) - sh * 0.5, sw, sh);
                ctx.strokeRect(tx(col.cx) - sw * 0.5, ty(col.cy) - sh * 0.5, sw, sh);
            }
        }

        // 10. Authentic CAD Door Symbols (Swing Arc / Double-Slider / Overhead Roll-Up / Fire Exit)
        for (let i = 0; i < slice.doors.length; i++) {
            const d = slice.doors[i];
            const cx = tx(d.cx);
            const cy = ty(d.cy);
            const wPx = d.width * scale;
            const col = d.isFireExit
                ? '#f87171'
                : d.accessTag === 'tower_boss' || d.accessTag === 'mall_store_closed'
                    ? '#fb7185'
                    : d.isExterior
                        ? '#34d399'
                        : '#fbbf24';

            ctx.save();
            if (d.isOverhead) {
                // Overhead sectional / roll-up door: bold bar + dashed ceiling track box
                ctx.strokeStyle = col;
                ctx.lineWidth = 2.6;
                ctx.beginPath();
                if (d.alongX) {
                    ctx.moveTo(cx - wPx * 0.5, cy); ctx.lineTo(cx + wPx * 0.5, cy);
                } else {
                    ctx.moveTo(cx, cy - wPx * 0.5); ctx.lineTo(cx, cy + wPx * 0.5);
                }
                ctx.stroke();
                ctx.setLineDash([3, 3]);
                ctx.lineWidth = 1.1;
                if (d.alongX) {
                    ctx.strokeRect(cx - wPx * 0.5, cy - Math.min(wPx * 0.7, 2.2 * scale), wPx, Math.min(wPx * 0.7, 2.2 * scale));
                } else {
                    ctx.strokeRect(cx - Math.min(wPx * 0.7, 2.2 * scale) * 0.5, cy - wPx * 0.5, Math.min(wPx * 0.7, 2.2 * scale), wPx);
                }
            } else if (d.isSliding) {
                // Double automatic sliding door: offset twin panels + crisp sliding indicator
                ctx.strokeStyle = col;
                ctx.lineWidth = 2.0;
                const off = 2.2;
                ctx.beginPath();
                if (d.alongX) {
                    ctx.moveTo(cx - wPx * 0.48, cy - off); ctx.lineTo(cx + wPx * 0.04, cy - off);
                    ctx.moveTo(cx - wPx * 0.04, cy + off); ctx.lineTo(cx + wPx * 0.48, cy + off);
                } else {
                    ctx.moveTo(cx - off, cy - wPx * 0.48); ctx.lineTo(cx - off, cy + wPx * 0.04);
                    ctx.moveTo(cx + off, cy - wPx * 0.04); ctx.lineTo(cx + off, cy + wPx * 0.48);
                }
                ctx.stroke();
            } else {
                // Standard hinged swing door: crisp leaf + 90° quarter-circle swing arc!
                const rPx = Math.min(wPx * 0.92, 1.55 * scale);
                ctx.strokeStyle = col;
                ctx.lineWidth = 2.0;
                if (d.alongX) {
                    const hx = cx - wPx * 0.5;
                    ctx.beginPath();
                    ctx.moveTo(hx, cy);
                    ctx.lineTo(hx, cy - rPx);
                    ctx.stroke();
                    ctx.lineWidth = 1.0;
                    ctx.setLineDash([3, 2]);
                    ctx.beginPath();
                    ctx.arc(hx, cy, rPx, -Math.PI * 0.5, 0);
                    ctx.stroke();
                } else {
                    const hy = cy - wPx * 0.5;
                    ctx.beginPath();
                    ctx.moveTo(cx, hy);
                    ctx.lineTo(cx + rPx, hy);
                    ctx.stroke();
                    ctx.lineWidth = 1.0;
                    ctx.setLineDash([3, 2]);
                    ctx.beginPath();
                    ctx.arc(cx, hy, rPx, 0, Math.PI * 0.5);
                    ctx.stroke();
                }
            }
            ctx.restore();
        }

        // 11. Subtle Architectural Room Labels
        if (state.layers.labels && slice.annotations.length) {
            ctx.save();
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            for (let i = 0; i < slice.annotations.length; i++) {
                const n = slice.annotations[i];
                const sx = tx(n.cx);
                const sy = ty(n.cy);
                const fontSize = Math.max(8, Math.min(11, Math.round(scale * 0.72 + 5)));
                ctx.font = `bold ${fontSize}px Inter, sans-serif`;
                const tw = ctx.measureText(n.label).width + 8;
                ctx.fillStyle = 'rgba(7, 17, 31, 0.72)';
                ctx.fillRect(sx - tw * 0.5, sy - 7, tw, n.sub ? 22 : 14);
                ctx.fillStyle = '#e0f2fe';
                ctx.fillText(n.label, sx, sy);
                if (n.sub) {
                    ctx.fillStyle = '#7dd3fc';
                    ctx.font = '8px monospace';
                    ctx.fillText(n.sub, sx, sy + 10);
                }
            }
            ctx.restore();
        }
    }

    function renderParkSitePlan(pk, { scale, ox, oy }) {
        const tx = (x) => ox + x * scale;
        const ty = (y) => oy + y * scale;
        const hw = pk.w * 0.5;
        const hd = pk.d * 0.5;

        const sx = tx(-hw);
        const sy = ty(-hd);
        ctx.fillStyle = 'rgba(20, 83, 45, 0.45)';
        ctx.fillRect(sx, sy, pk.w * scale, pk.d * scale);
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 2;
        ctx.strokeRect(sx, sy, pk.w * scale, pk.d * scale);

        // Cross-walkways & oval loop
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.68)';
        ctx.lineWidth = Math.max(3, 2.6 * scale);
        ctx.beginPath();
        ctx.moveTo(tx(-hw), ty(0)); ctx.lineTo(tx(hw), ty(0));
        ctx.moveTo(tx(0), ty(-hd)); ctx.lineTo(tx(0), ty(hd));
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(tx(0), ty(0), (hw - 10) * scale, (hd - 10) * scale, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Central Fountain Plaza
        ctx.fillStyle = 'rgba(203, 213, 225, 0.42)';
        ctx.beginPath(); ctx.arc(tx(0), ty(0), 9 * scale, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.arc(tx(0), ty(0), 4.2 * scale, 0, Math.PI * 2); ctx.fill();

        // Deterministic Tree Canopy Symbols
        const rnd = mulberry(((pk.block?.i || 1) * 19349663) ^ ((pk.block?.j || 1) * 83492791));
        ctx.fillStyle = 'rgba(74, 222, 128, 0.28)';
        ctx.strokeStyle = 'rgba(134, 239, 172, 0.62)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 48; i++) {
            const ux = (rnd() - 0.5) * (pk.w - 10);
            const uz = (rnd() - 0.5) * (pk.d - 10);
            if (Math.hypot(ux, uz) < 11.5 || Math.abs(ux) < 3.5 || Math.abs(uz) < 3.5) continue;
            ctx.beginPath();
            ctx.arc(tx(ux), ty(uz), (1.8 + rnd() * 1.6) * scale, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        }

        if (pk.charger) {
            const cx = pk.charger.x - pk.x;
            const cy = -(pk.charger.y - pk.y);
            ctx.fillStyle = 'rgba(56, 189, 248, 0.36)';
            ctx.fillRect(tx(cx - 2.0), ty(cy - 1.5), 4.0 * scale, 3.0 * scale);
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(tx(cx - 2.0), ty(cy - 1.5), 4.0 * scale, 3.0 * scale);
            if (state.layers.labels) {
                ctx.fillStyle = '#e0f2fe';
                ctx.font = 'bold 9px monospace';
                ctx.textAlign = 'center';
                ctx.fillText('⚡ HOVERBIKE PAD', tx(cx), ty(cy) - 2.2 * scale);
            }
        }

        if (state.layers.labels) {
            ctx.fillStyle = '#e0f2fe';
            ctx.font = 'bold 11px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('CENTRAL FOUNTAIN', tx(0), ty(0) + 12 * scale);
        }
    }

    function renderPlotSurvey(pl, { scale, ox, oy }) {
        const tx = (x) => ox + x * scale;
        const ty = (y) => oy + y * scale;
        const hw = pl.w * 0.5;
        const hd = pl.d * 0.5;
        ctx.fillStyle = 'rgba(30, 41, 59, 0.42)';
        ctx.fillRect(tx(-hw), ty(-hd), pl.w * scale, pl.d * scale);
        ctx.save();
        ctx.strokeStyle = pl.plot?.accent || '#38bdf8';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.strokeRect(tx(-hw), ty(-hd), pl.w * scale, pl.d * scale);
        ctx.restore();
        ctx.fillStyle = '#e0f2fe';
        ctx.font = 'bold 14px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(pl.name, tx(0), ty(0) - 8);
        ctx.fillStyle = '#7dd3fc';
        ctx.font = '11px monospace';
        ctx.fillText('RESERVED EMPTY DEVELOPMENT PLOT', tx(0), ty(0) + 12);
    }

    function render() {
        if (state.destroyed) return;
        const cw = canvas.width;
        const ch = canvas.height;
        const { scale, ox, oy } = getTransform();

        // 1. Deep Blueprint CAD Backdrop
        ctx.clearRect(0, 0, cw, ch);
        ctx.fillStyle = '#071526';
        ctx.fillRect(0, 0, cw, ch);

        // 2. Real-World Metric CAD Engineering Grid (1 m minor / 5 m major)
        if (state.layers.grid) {
            const minorStepM = scale >= 12 ? 1 : scale >= 4.5 ? 2 : 5;
            const majorStepM = minorStepM * 5;
            const mMinX = Math.floor(-ox / scale / minorStepM) * minorStepM;
            const mMaxX = Math.ceil((cw - ox) / scale / minorStepM) * minorStepM;
            const mMinY = Math.floor(-oy / scale / minorStepM) * minorStepM;
            const mMaxY = Math.ceil((ch - oy) / scale / minorStepM) * minorStepM;

            for (let gx = mMinX; gx <= mMaxX; gx += minorStepM) {
                const isMajor = Math.abs(gx % majorStepM) < 0.001;
                const sx = ox + gx * scale;
                ctx.strokeStyle = isMajor ? 'rgba(56, 189, 248, 0.16)' : 'rgba(56, 189, 248, 0.06)';
                ctx.lineWidth = isMajor ? 1.1 : 0.8;
                ctx.beginPath();
                ctx.moveTo(sx, 0);
                ctx.lineTo(sx, ch);
                ctx.stroke();
            }
            for (let gy = mMinY; gy <= mMaxY; gy += minorStepM) {
                const isMajor = Math.abs(gy % majorStepM) < 0.001;
                const sy = oy + gy * scale;
                ctx.strokeStyle = isMajor ? 'rgba(56, 189, 248, 0.16)' : 'rgba(56, 189, 248, 0.06)';
                ctx.lineWidth = isMajor ? 1.1 : 0.8;
                ctx.beginPath();
                ctx.moveTo(0, sy);
                ctx.lineTo(cw, sy);
                ctx.stroke();
            }
        }

        // 3. Draw True Building Floor Slice, Park Site Plan, or Lot Survey
        if (state.entity) {
            if (state.entity.kind === 'building' && state.slice) {
                renderBuildingBlueprint(state.slice, { scale, ox, oy });
            } else if (state.entity.kind === 'park') {
                renderParkSitePlan(state.entity, { scale, ox, oy });
            } else if (state.entity.kind === 'plot') {
                renderPlotSurvey(state.entity, { scale, ox, oy });
            }
        }

        // 4. Live Interactive Player / Hoverbike Hitbox Clearance Probe at Cursor!
        if (state.hoverPt && state.layers.hitboxMode !== 'off') {
            const isBike = state.layers.hitboxMode === 'bike';
            const rM = isBike ? BIKE_HITBOX_RADIUS : PLAYER_HITBOX_RADIUS;
            const rPx = rM * scale;
            const { sx, sy } = toScreen(state.hoverPt.x, state.hoverPt.y);
            const blocked = Boolean(state.hoverClearance && state.hoverClearance.blocked);
            const col = blocked ? '#fb7185' : isBike ? '#fbbf24' : '#34d399';

            ctx.save();
            // Square OBB pad envelope (matches `isBlocked3D` pad expansion!)
            ctx.strokeStyle = col;
            ctx.globalAlpha = 0.35;
            ctx.lineWidth = 1;
            ctx.setLineDash([3, 3]);
            ctx.strokeRect(sx - rPx, sy - rPx, rPx * 2, rPx * 2);
            ctx.setLineDash([]);

            // True circular hitbox footprint
            ctx.globalAlpha = 0.24;
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.arc(sx, sy, Math.max(2.5, rPx), 0, Math.PI * 2);
            ctx.fill();

            ctx.globalAlpha = 0.95;
            ctx.strokeStyle = col;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.arc(sx, sy, Math.max(2.5, rPx), 0, Math.PI * 2);
            ctx.stroke();

            // Center crosshair dot
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(sx, sy, 2, 0, Math.PI * 2);
            ctx.fill();

            // Compact floating clearance badge right beside cursor
            const tag = blocked
                ? `BLOCKED (${state.hoverClearance.hitLabel})`
                : isBike ? 'BIKE Ø2.0m • CLEAR' : 'PLAYER Ø0.9m • CLEAR';
            ctx.font = 'bold 9px monospace';
            const tw = ctx.measureText(tag).width + 10;
            const bx = Math.min(cw - tw - 8, sx + Math.max(12, rPx + 6));
            const by = Math.max(44, sy - 10);
            ctx.fillStyle = 'rgba(7, 17, 31, 0.90)';
            ctx.fillRect(bx, by - 8, tw, 16);
            ctx.strokeStyle = col;
            ctx.lineWidth = 1;
            ctx.strokeRect(bx, by - 8, tw, 16);
            ctx.fillStyle = col;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(tag, bx + 5, by);
            ctx.restore();
        }

        // 5. CAD Tape Measure Line (when Measure Mode is active)
        if (state.measureStart && state.measureEnd) {
            const pA = toScreen(state.measureStart.x, state.measureStart.y);
            const pB = toScreen(state.measureEnd.x, state.measureEnd.y);
            const distM = Math.hypot(state.measureEnd.x - state.measureStart.x, state.measureEnd.y - state.measureStart.y);

            ctx.save();
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(pA.sx, pA.sy);
            ctx.lineTo(pB.sx, pB.sy);
            ctx.stroke();

            for (const p of [pA, pB]) {
                ctx.fillStyle = '#fde047';
                ctx.beginPath();
                ctx.arc(p.sx, p.sy, 3.5, 0, Math.PI * 2);
                ctx.fill();
            }

            const mx = (pA.sx + pB.sx) * 0.5;
            const my = (pA.sy + pB.sy) * 0.5;
            const label = `${distM.toFixed(2)} m (${(distM / (PLAYER_HITBOX_RADIUS * 2)).toFixed(1)}× player)`;
            ctx.font = 'bold 10px monospace';
            const tw = ctx.measureText(label).width + 12;
            ctx.fillStyle = 'rgba(7, 17, 31, 0.92)';
            ctx.fillRect(mx - tw * 0.5, my - 10, tw, 18);
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 1;
            ctx.strokeRect(mx - tw * 0.5, my - 10, tw, 18);
            ctx.fillStyle = '#fef08a';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(label, mx, my - 1);
            ctx.restore();
        }

        // 6. Top CAD Blueprint Header Bar
        if (state.entity) {
            const floorTitle = state.slice
                ? state.slice.floorDef.label
                : state.entity.kind === 'park' ? '2D Park Site Plan' : '2D Lot Survey';
            const b = getActiveBounds();

            ctx.fillStyle = 'rgba(7, 17, 31, 0.90)';
            ctx.fillRect(10, 8, cw - 20, 26);
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
            ctx.lineWidth = 1;
            ctx.strokeRect(10, 8, cw - 20, 26);

            ctx.fillStyle = '#e0f2fe';
            ctx.font = 'bold 11px Inter, sans-serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(`${state.entity.name.toUpperCase()}  —  ${floorTitle}`, 20, 21);

            ctx.fillStyle = '#7dd3fc';
            ctx.font = '10px monospace';
            ctx.textAlign = 'right';
            ctx.fillText(`TRUE 2D CAD • ${b.w.toFixed(1)}m × ${b.d.toFixed(1)}m`, cw - 20, 21);
        }

        // 7. Bottom HUD Strip: Scale Bar + Permanent 1:1 Player Hitbox Reference + Legend + Entrance Arrow
        const barM = scale > 24 ? 1 : scale > 12 ? 2 : scale > 5.5 ? 5 : 10;
        const barPx = barM * scale;
        const pRadPx = Math.max(2.5, PLAYER_HITBOX_RADIUS * scale);
        const refBoxW = Math.max(150, pRadPx * 2 + 128);

        // Scale bar box
        ctx.fillStyle = 'rgba(7, 17, 31, 0.88)';
        ctx.fillRect(10, ch - 36, barPx + 48, 26);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.40)';
        ctx.lineWidth = 1;
        ctx.strokeRect(10, ch - 36, barPx + 48, 26);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(18, ch - 21);
        ctx.lineTo(18 + barPx, ch - 21);
        ctx.stroke();
        ctx.fillStyle = '#bae6fd';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${barM} m`, 24 + barPx, ch - 21);

        // Permanent 1:1 True-Scale Player Hitbox Reference Stamp (updates dynamically as you zoom!)
        const refX = 66 + barPx;
        ctx.fillStyle = 'rgba(7, 17, 31, 0.88)';
        ctx.fillRect(refX, ch - 36, refBoxW, 26);
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
        ctx.lineWidth = 1;
        ctx.strokeRect(refX, ch - 36, refBoxW, 26);

        const dotX = refX + 12 + Math.min(10, pRadPx);
        const dotY = ch - 23;
        const drawR = Math.min(10.5, pRadPx);
        ctx.fillStyle = 'rgba(52, 211, 153, 0.28)';
        ctx.beginPath();
        ctx.arc(dotX, dotY, drawR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        ctx.fillStyle = '#a7f3d0';
        ctx.font = 'bold 9.5px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(
            pRadPx > 10.5 ? `1:1 PLAYER Ø0.90m (ZOOMED)` : `1:1 PLAYER HITBOX Ø0.90m`,
            dotX + drawR + 7,
            dotY
        );

        // CAD Symbol Legend & Front Entrance Callout (Bottom-Right)
        if (state.entity && state.entity.kind === 'building') {
            ctx.fillStyle = 'rgba(7, 17, 31, 0.86)';
            ctx.fillRect(cw - 246, ch - 36, 236, 26);
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
            ctx.lineWidth = 1;
            ctx.strokeRect(cw - 246, ch - 36, 236, 26);
            ctx.fillStyle = '#34d399';
            ctx.font = 'bold 9.5px monospace';
            ctx.textAlign = 'right';
            ctx.fillText('▼ FRONT ENTRANCE (WALK UP IN)', cw - 18, ch - 23);
        }
    }

    /* ---- Pointer & Zoom Handlers ---- */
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
        if (state.layers.measureMode || e.shiftKey) {
            const pt = toMeters(sx, sy);
            state.measureStart = pt;
            state.measureEnd = pt;
            state.dragging = true;
            render();
            emitTelemetry();
            return;
        }
        state.dragging = true;
        state.lastClientX = e.clientX;
        state.lastClientY = e.clientY;
        canvas.style.cursor = 'grabbing';
    };

    const onMouseMove = (e) => {
        const { sx, sy } = getCanvasXY(e);
        const pt = toMeters(sx, sy);
        state.hoverPt = pt;

        if (state.dragging) {
            if (state.layers.measureMode || state.measureStart) {
                state.measureEnd = pt;
                render();
                emitTelemetry();
                return;
            }
            const dx = e.clientX - state.lastClientX;
            const dy = e.clientY - state.lastClientY;
            state.lastClientX = e.clientX;
            state.lastClientY = e.clientY;

            const rect = canvas.getBoundingClientRect();
            const scaleX = canvas.width / Math.max(1, rect.width);
            const { scale } = getTransform();
            state.panX -= (dx * scaleX) / scale;
            state.panY -= (dy * scaleX) / scale;
        }

        if (state.slice && state.layers.hitboxMode !== 'off') {
            const rM = state.layers.hitboxMode === 'bike' ? BIKE_HITBOX_RADIUS : PLAYER_HITBOX_RADIUS;
            state.hoverClearance = testHitboxClearance(state.slice, pt.x, pt.y, rM);
        } else {
            state.hoverClearance = null;
        }

        canvas.style.cursor = state.layers.measureMode ? 'crosshair' : state.dragging ? 'grabbing' : 'grab';
        render();
        emitTelemetry();
    };

    const onMouseUp = () => {
        if (!state.dragging) return;
        state.dragging = false;
        canvas.style.cursor = state.layers.measureMode ? 'crosshair' : 'grab';
        render();
    };

    const onMouseLeave = () => {
        state.hoverPt = null;
        state.hoverClearance = null;
        render();
        emitTelemetry();
    };

    const onWheel = (e) => {
        e.preventDefault();
        const { sx, sy } = getCanvasXY(e);
        const before = toMeters(sx, sy);
        const factor = e.deltaY < 0 ? 1.20 : 1 / 1.20;
        state.zoom = Math.max(0.65, Math.min(14.0, state.zoom * factor));
        const after = toMeters(sx, sy);
        // Zoom cleanly toward cursor position!
        state.panX += before.x - after.x;
        state.panY += before.y - after.y;
        render();
        emitTelemetry();
    };

    canvas.addEventListener('mousedown', onMouseDown);
    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('mouseleave', onMouseLeave);
    window.addEventListener('mouseup', onMouseUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });

    return {
        setEntity(entity, floorIdx = 0, resetCamera = true) {
            state.entity = entity;
            state.floorIdx = floorIdx;
            state.measureStart = null;
            state.measureEnd = null;
            if (entity && entity.kind === 'building') {
                state.bpData = extractBuildingBlueprint(entity.bldg);
                state.slice = state.bpData ? sliceBuildingFloor(state.bpData, floorIdx) : null;
            } else {
                state.bpData = null;
                state.slice = null;
            }
            if (resetCamera) {
                state.zoom = 1.0;
                state.panX = 0;
                state.panY = 0;
            }
            render();
            emitTelemetry();
        },
        setFloor(floorIdx) {
            state.floorIdx = floorIdx;
            if (state.bpData) {
                state.slice = sliceBuildingFloor(state.bpData, floorIdx);
            }
            render();
            emitTelemetry();
        },
        setOption(key, value) {
            state.layers[key] = value;
            if (key === 'measureMode' && !value) {
                state.measureStart = null;
                state.measureEnd = null;
            }
            canvas.style.cursor = state.layers.measureMode ? 'crosshair' : 'grab';
            render();
            emitTelemetry();
        },
        zoomBy(factor) {
            state.zoom = Math.max(0.65, Math.min(14.0, state.zoom * factor));
            render();
            emitTelemetry();
        },
        resetView() {
            state.zoom = 1.0;
            state.panX = 0;
            state.panY = 0;
            state.measureStart = null;
            state.measureEnd = null;
            render();
            emitTelemetry();
        },
        render,
        destroy() {
            state.destroyed = true;
            canvas.removeEventListener('mousedown', onMouseDown);
            canvas.removeEventListener('mousemove', onMouseMove);
            canvas.removeEventListener('mouseleave', onMouseLeave);
            window.removeEventListener('mouseup', onMouseUp);
            canvas.removeEventListener('wheel', onWheel);
        }
    };
}