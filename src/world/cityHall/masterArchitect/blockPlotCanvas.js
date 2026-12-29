/**
 * File: src/world/cityHall/masterArchitect/blockPlotCanvas.js
 * Master Architect — Interactive 2D Residential Block & Plot Subdivision Canvas
 *
 * Renders an architectural survey view of a single selected Residential Block:
 *  - Surrounding street asphalt, concrete curb/sidewalk edge, and block yard polygon
 *  - Exact dashed plot parcel boundaries (`lot.parcelPoly`) showing how the block is cut
 *  - Every readjusted house footprint, attached garage, roof ridge, and flush street driveway
 *  - Plot numbering (`P1 .. PN`), parcel widths, and side-yard spacing callouts
 */

import { pointInPolygon } from '../../cityStyles/planarGraph.js';

function getBlockPlotTransform(canvas, plan) {
    const W = canvas.width;
    const H = canvas.height;
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    for (let i = 0; i < plan.curbPts.length; i++) {
        const [px, py] = plan.curbPts[i];
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (py < minY) minY = py;
        if (py > maxY) maxY = py;
    }
    const spanX = Math.max(40, maxX - minX);
    const spanY = Math.max(40, maxY - minY);
    const padM = 18;
    const scale = Math.min((W - 44) / (spanX + padM * 2), (H - 52) / (spanY + padM * 2));
    return { W, H, spanX, scale, midX: (minX + maxX) * 0.5, midY: (minY + maxY) * 0.5, cx: W * 0.5, cy: H * 0.5 };
}

/**
 * Hit-test which residential plot (`0 .. lots.length - 1`) lies under mouse coordinates `(clientX, clientY)`
 * on the 2D Block Subdivision Canvas, returning `-1` if none.
 */
export function hitTestBlockPlot(canvas, plan, clientX, clientY) {
    if (!canvas || !plan || !plan.curbPts || !plan.lots) return -1;
    const rect = canvas.getBoundingClientRect();
    const sx = (clientX - rect.left) * (canvas.width / Math.max(1, rect.width));
    const sy = (clientY - rect.top) * (canvas.height / Math.max(1, rect.height));
    const { scale, midX, midY, cx, cy } = getBlockPlotTransform(canvas, plan);
    const wx = midX + (sx - cx) / scale;
    const wy = midY - (sy - cy) / scale;

    for (let i = 0; i < plan.lots.length; i++) {
        const lot = plan.lots[i];
        if (lot.parcelPoly && lot.parcelPoly.length >= 3 && pointInPolygon(wx, wy, lot.parcelPoly)) {
            return i;
        }
    }
    // Fallback nearest house center within 10 m
    let best = -1, bestD = 10.0;
    for (let i = 0; i < plan.lots.length; i++) {
        const d = Math.hypot(wx - plan.lots[i].lx, wy - plan.lots[i].ly);
        if (d < bestD) { bestD = d; best = i; }
    }
    return best;
}

/**
 * Draw the complete 2D block plot subdivision blueprint onto `canvas` for `plan`
 * (returned by `planResidentialBlockPlots`).
 */
export function renderBlockPlotCanvas(
    canvas,
    plan,
    { isPreviewDirty = false, selectedPlotIndex = -1, hoveredPlotIndex = -1, designedPlotSet = null, ownedPlotSet = null } = {}
) {
    if (!canvas || !plan || !plan.curbPts || plan.curbPts.length < 3) return;
    const ctx = canvas.getContext('2d');
    const { W, H, spanX, scale, midX, midY, cx, cy } = getBlockPlotTransform(canvas, plan);

    const toScreen = (x, y) => [cx + (x - midX) * scale, cy - (y - midY) * scale];
    const tracePoly = (pts) => {
        ctx.beginPath();
        for (let i = 0; i < pts.length; i++) {
            i === 0 ? ctx.moveTo(pts[i][0], pts[i][1]) : ctx.lineTo(pts[i][0], pts[i][1]);
        }
        ctx.closePath();
    };

    // 1. Dark architectural blueprint backdrop + 10 m survey grid
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#07111f';
    ctx.fillRect(0, 0, W, H);

    const gridStep = 10 * scale;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.lineWidth = 1;
    const gx0 = ((cx - midX * scale) % gridStep + gridStep) % gridStep;
    const gy0 = ((cy + midY * scale) % gridStep + gridStep) % gridStep;
    ctx.beginPath();
    for (let x = gx0; x < W; x += gridStep) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
    for (let y = gy0; y < H; y += gridStep) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
    ctx.stroke();

    // 2. City-local world space transform (+X right, +Y up)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, -scale);
    ctx.translate(-midX, -midY);

    // 2A. Surrounding street roadway band outside the block curb
    ctx.save();
    tracePoly(plan.curbPts);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#243041';
    ctx.lineWidth = 22;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.25)';
    ctx.lineWidth = 0.8;
    ctx.setLineDash([4.5, 4.5]);
    ctx.stroke();
    ctx.restore();

    // 2B. Block sidewalk rim & interior yard turf
    tracePoly(plan.curbPts);
    ctx.fillStyle = '#143225';
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3.2;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Crisp outer curb edge highlight
    tracePoly(plan.curbPts);
    ctx.strokeStyle = isPreviewDirty ? '#38bdf8' : '#34d399';
    ctx.lineWidth = 1.4 / scale;
    ctx.stroke();

    // 2C. Plot Parcel Subdivisions (clipped neatly to the block curb polygon!)
    ctx.save();
    tracePoly(plan.curbPts);
    ctx.clip();

    const lots = plan.lots || [];
    for (let i = 0; i < lots.length; i++) {
        const lot = lots[i];
        if (!lot.parcelPoly || lot.parcelPoly.length < 3) continue;
        const isSel = i === selectedPlotIndex;
        const isHov = i === hoveredPlotIndex;
        const isOwned = Boolean(ownedPlotSet && ownedPlotSet.has(i));
        const hasDesign = Boolean(designedPlotSet && designedPlotSet.has(i));
        tracePoly(lot.parcelPoly);
        ctx.fillStyle = isOwned
            ? 'rgba(16, 185, 129, 0.34)'
            : isSel
                ? 'rgba(250, 204, 21, 0.24)'
                : isHov
                    ? 'rgba(56, 189, 248, 0.24)'
                    : hasDesign
                        ? 'rgba(168, 85, 247, 0.20)'
                        : (i % 2 === 0 ? 'rgba(16, 185, 129, 0.14)' : 'rgba(56, 189, 248, 0.12)');
        ctx.fill();
        ctx.strokeStyle = isSel
            ? '#fde047'
            : isOwned
                ? '#34d399'
                : isHov
                    ? '#67e8f9'
                    : hasDesign
                        ? '#c084fc'
                        : (isPreviewDirty ? 'rgba(56, 189, 248, 0.85)' : 'rgba(110, 231, 183, 0.80)');
        ctx.lineWidth = (isSel || isOwned ? 2.6 : isHov ? 2.1 : 1.5) / scale;
        ctx.setLineDash(isSel || isOwned ? [] : [4.5 / scale, 3.0 / scale]);
        ctx.stroke();
        ctx.setLineDash([]);
    }

    // 2D. Flush Concrete Driveways connecting every garage straight to the curb
    for (let i = 0; i < lots.length; i++) {
        const lot = lots[i];
        const dw = lot.driveway;
        if (!dw) continue;
        ctx.save();
        if (dw.worldOriented) {
            ctx.translate(dw.ox, dw.oy);
            ctx.rotate(dw.rot);
            const yMin = Math.min(dw.gFrontY, dw.curbY);
            const yMax = Math.max(dw.gFrontY, dw.curbY);
            ctx.fillStyle = '#64748b';
            ctx.fillRect(dw.gx - 1.85, yMin, 3.70, yMax - yMin);
            // Front entry walkway
            const wyMin = Math.min(dw.frontY, dw.swInY);
            const wyMax = Math.max(dw.frontY, dw.swInY);
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(dw.lx - 0.70, wyMin, 1.40, wyMax - wyMin);
        } else {
            const yMin = Math.min(dw.gFrontY, dw.curbY);
            const yMax = Math.max(dw.gFrontY, dw.curbY);
            ctx.fillStyle = '#64748b';
            ctx.fillRect(dw.gx - 1.85, yMin, 3.70, yMax - yMin);
            const wyMin = Math.min(dw.frontY, dw.swInY);
            const wyMax = Math.max(dw.frontY, dw.swInY);
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(dw.lx - 0.70, wyMin, 1.40, wyMax - wyMin);
        }
        ctx.restore();
    }

    // 2E. House Footprints + Attached Garages + Roof Ridge Lines (facing indicators)
    for (let i = 0; i < lots.length; i++) {
        const lot = lots[i];

        // Attached Garage
        ctx.save();
        ctx.translate(lot.gx, lot.gy);
        if (lot.rotOff) ctx.rotate(lot.rotOff);
        ctx.fillStyle = '#3b82f6';
        ctx.fillRect(-lot.gW * 0.5, -lot.gD * 0.5, lot.gW, lot.gD);
        ctx.strokeStyle = '#bfdbfe';
        ctx.lineWidth = 1.2 / scale;
        ctx.strokeRect(-lot.gW * 0.5, -lot.gD * 0.5, lot.gW, lot.gD);
        ctx.restore();

        // Main House Footprint
        ctx.save();
        ctx.translate(lot.lx, lot.ly);
        if (lot.rotOff) ctx.rotate(lot.rotOff);
        ctx.fillStyle = '#0ea5e9';
        ctx.fillRect(-lot.w * 0.5, -lot.dd * 0.5, lot.w, lot.dd);
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 1.5 / scale;
        ctx.strokeRect(-lot.w * 0.5, -lot.dd * 0.5, lot.w, lot.dd);

        // Roof ridge line + subtle front entrance notch facing the street
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.72)';
        ctx.lineWidth = 1.1 / scale;
        ctx.beginPath();
        ctx.moveTo(0, -lot.dd * 0.44);
        ctx.lineTo(0, lot.dd * 0.44);
        ctx.stroke();

        const frontY = (lot.facing || 1) * (lot.dd * 0.5);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(-1.1, frontY - (lot.facing || 1) * 0.55, 2.2, 0.55);
        ctx.restore();
    }

    ctx.restore(); // end curb clip
    ctx.restore(); // back to screen pixel space

    // 3. Crisp Screen-Space Plot Badges (`P1 .. PN`) & Lot Width Callouts
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < lots.length; i++) {
        const lot = lots[i];
        const [sx, sy] = toScreen(lot.lx, lot.ly);
        const isSel = i === selectedPlotIndex;
        const isOwned = Boolean(ownedPlotSet && ownedPlotSet.has(i));
        const hasDesign = Boolean(designedPlotSet && designedPlotSet.has(i));
        const tag = isOwned
            ? `P${i + 1} HOME${hasDesign ? '★' : ''}`
            : (hasDesign ? `P${i + 1}★` : `P${i + 1}`);
        ctx.font = 'bold 10px monospace';
        const tw = ctx.measureText(tag).width + 8;
        ctx.fillStyle = isOwned
            ? 'rgba(6, 95, 70, 0.95)'
            : isSel
                ? 'rgba(234, 179, 8, 0.92)'
                : 'rgba(7, 17, 31, 0.88)';
        ctx.fillRect(sx - tw * 0.5, sy - 8, tw, 16);
        ctx.strokeStyle = isOwned ? '#fbbf24' : isSel ? '#fef08a' : hasDesign ? '#c084fc' : (isPreviewDirty ? '#38bdf8' : '#34d399');
        ctx.lineWidth = isOwned ? 1.6 : 1;
        ctx.strokeRect(sx - tw * 0.5, sy - 8, tw, 16);
        ctx.fillStyle = isOwned ? '#fef08a' : isSel ? '#0f172a' : '#f8fafc';
        ctx.fillText(tag, sx, sy + 0.5);

        if (lots.length <= 16 && lot.parcelW) {
            ctx.font = '600 9px monospace';
            ctx.fillStyle = '#bae6fd';
            ctx.fillText(`${lot.parcelW.toFixed(1)}m`, sx, sy + 16);
        }
    }

    // 4. Scale Bar & Status Legend
    const barM = spanX > 130 ? 20 : 10;
    const barPx = barM * scale;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    ctx.fillRect(12, H - 34, Math.max(82, barPx + 22), 22);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(20, H - 18);
    ctx.lineTo(20 + barPx, H - 18);
    ctx.stroke();
    ctx.fillStyle = '#bae6fd';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${barM} m`, 20, H - 25);

    const statusTag = isPreviewDirty ? 'PREVIEW • UNSAVED CHANGES' : 'LIVE BLOCK LAYOUT';
    ctx.font = 'bold 9.5px monospace';
    const sw = ctx.measureText(statusTag).width + 16;
    ctx.fillStyle = isPreviewDirty ? 'rgba(14, 165, 233, 0.22)' : 'rgba(16, 185, 129, 0.22)';
    ctx.fillRect(W - sw - 12, 12, sw, 20);
    ctx.strokeStyle = isPreviewDirty ? '#38bdf8' : '#34d399';
    ctx.lineWidth = 1;
    ctx.strokeRect(W - sw - 12, 12, sw, 20);
    ctx.fillStyle = isPreviewDirty ? '#bae6fd' : '#a7f3d0';
    ctx.textAlign = 'right';
    ctx.fillText(statusTag, W - 20, 22.5);
    ctx.restore();
}
