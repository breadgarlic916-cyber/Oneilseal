/**
 * File: src/world/cityHall/planDraw.js
 * Pure 2D CAD Architectural Blueprint, Exterior Site Plan, Park & Lot Survey Drawing Primitives
 *
 * Extracted from `planRenderer.js` so all stateless Canvas 2D geometry rendering lives cleanly
 * apart from pan/zoom state, pointer input, and HUD overlays.
 */

/**
 * Draw the dark blueprint backdrop and adaptive 1 m / 2 m / 5 m engineering grid.
 */
export function drawCadGrid(ctx, cw, ch, { scale, ox, oy }, options) {
    ctx.fillStyle = '#061222';
    ctx.fillRect(0, 0, cw, ch);
    if (!options || !options.grid) return;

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

/**
 * Draw a standard CAD door symbol (overhead roll-up, double sliding glass, or 90° hinged swing).
 */
export function drawDoorSymbol(ctx, d, tx, ty, scale) {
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

    // Standard / Fire Exit hinged swing door with exact 3D-matched CAD 90° swing arc
    const col = d.isFireExit ? '#f87171' : d.accessTag ? '#fbbf24' : '#38bdf8';
    const sg = d.swingSign < 0 ? -1 : 1;
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.6;
    if (d.alongX) {
        const hx = cx - sg * wPx * 0.5;
        ctx.beginPath();
        ctx.moveTo(hx, cy);
        ctx.lineTo(hx, cy - sg * wPx);
        ctx.stroke();
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        if (sg > 0) ctx.arc(hx, cy, wPx, -Math.PI * 0.5, 0);
        else ctx.arc(hx, cy, wPx, Math.PI * 0.5, Math.PI);
        ctx.stroke();
        ctx.restore();
    } else {
        const hy = cy - sg * wPx * 0.5;
        ctx.beginPath();
        ctx.moveTo(cx, hy);
        ctx.lineTo(cx + sg * wPx, hy);
        ctx.stroke();
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        if (sg > 0) ctx.arc(cx, hy, wPx, 0, Math.PI * 0.5);
        else ctx.arc(cx, hy, wPx, Math.PI, Math.PI * 1.5);
        ctx.stroke();
        ctx.restore();
    }
}

/**
 * Draw Exterior Site Plan ground hardscape, turf, pools, parking stalls, and lot lines.
 */
function drawSitePlanGround(ctx, slice, tx, ty, scale) {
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

/**
 * Draw Exterior Site Plan ornamental trees and perimeter street lamps.
 */
function drawSitePlanLandscape(ctx, slice, tx, ty, scale) {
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

/**
 * Render a sliced 2D architectural floor plan OR exterior site plan for any building.
 */
export function drawBuildingBlueprint(ctx, slice, { scale, ox, oy }, options) {
    const tx = (x) => ox + x * scale;
    const ty = (y) => oy + y * scale;

    // 0. Exterior Site Plan ground zones & markings
    if (slice.isSitePlan) {
        drawSitePlanGround(ctx, slice, tx, ty, scale);
    }

    // 1. Floor Slabs (terraces, balconies, floor decks & loading docks)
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

    // Shade main building footprint massing on Exterior Site Plans so exterior grounds pop
    if (slice.isSitePlan && slice.buildingFootprints) {
        for (let i = 0; i < slice.buildingFootprints.length; i++) {
            const fp = slice.buildingFootprints[i];
            ctx.fillStyle = 'rgba(15, 36, 62, 0.68)';
            ctx.fillRect(tx(fp.cx - fp.w * 0.5), ty(fp.cy - fp.d * 0.5), fp.w * scale, fp.d * scale);
        }
    }

    // 2. Interior / Exterior Fixtures & Furniture
    if (options && options.fixtures && slice.fixtures) {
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

    // 3. Staircases (CAD treads + UP/DN arrow) & ADA Ramps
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

        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        if (st.axis === 'z') {
            const mx = sx + sw * 0.5;
            const ay0 = ty(st.fromY);
            const ay1 = ty(st.toY);
            const dir = ay1 >= ay0 ? 1 : -1;
            ctx.moveTo(mx, ay0);
            ctx.lineTo(mx, ay1);
            ctx.moveTo(mx - 4, ay1 - dir * 5);
            ctx.lineTo(mx, ay1);
            ctx.lineTo(mx + 4, ay1 - dir * 5);
        } else {
            const my = sy + sh * 0.5;
            const ax0 = tx(st.fromX);
            const ax1 = tx(st.toX);
            const dir = ax1 >= ax0 ? 1 : -1;
            ctx.moveTo(ax0, my);
            ctx.lineTo(ax1, my);
            ctx.moveTo(ax1 - dir * 5, my - 4);
            ctx.lineTo(ax1, my);
            ctx.lineTo(ax1 - dir * 5, my + 4);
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

    // 4. Elevators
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

    // 6. Open Archways (dashed header lines — zero solid wall)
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

    // 7. Windows & Glass Partitions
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

    // 9. Solid Architectural Walls (true meter-thickness CAD wall poché)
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

    // 10. Structural Columns, Doors & Exterior Site Trees/Lamps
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
        drawDoorSymbol(ctx, slice.doors[i], tx, ty, scale);
    }

    if (slice.isSitePlan) {
        drawSitePlanLandscape(ctx, slice, tx, ty, scale);
    }

    // 11. Subtle Architectural Room / Site Labels
    if (options && options.labels && slice.annotations) {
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

/**
 * Render a 2D Urban Park Site Plan (promenade, cross-paths, central fountain & solar charger).
 */
export function drawParkSitePlan(ctx, entity, { scale, ox, oy }, options) {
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

    ctx.strokeStyle = 'rgba(226, 232, 240, 0.65)';
    ctx.lineWidth = Math.max(2.5, 2.6 * scale);
    ctx.beginPath();
    ctx.ellipse(tx(0), ty(0), (w * 0.5 - 10) * scale, (d * 0.5 - 10) * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(tx(-w * 0.5), ty(0)); ctx.lineTo(tx(w * 0.5), ty(0));
    ctx.moveTo(tx(0), ty(-d * 0.5)); ctx.lineTo(tx(0), ty(d * 0.5));
    ctx.stroke();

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

    if (options && options.labels) {
        ctx.fillStyle = '#d1fae5';
        ctx.font = 'bold 10px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('CENTRAL FOUNTAIN', tx(0), ty(0) - 11 * scale);
    }
}

/**
 * Render a 2D Survey Plan for an empty planned development lot.
 */
export function drawLotSurvey(ctx, entity, { scale, ox, oy }) {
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