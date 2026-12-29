/**
 * File: src/world/cityHall/masterArchitect/housePlanCanvas.js
 * Master Architect — Live 2D Plot Envelope & Recursive Architectural Floor-Plan Preview Canvas
 *
 * Renders:
 *  - Exact plot parcel dimensions, street curb, driveway across front setback & attached garage
 *  - Dashed amber yard-padding / setback limits (`maxHouseW × maxHouseD`)
 *  - Solved recursive floor plan for any selected level (`B1`, `F1`, `F2`, `F3`):
 *    central & branch hallways, stacked stairs + single Floor-1 Basement Door, walled rooms,
 *    doorway swing arcs, and exact room/variant dimensions!
 */

/**
 * Render the 2D plot & floor-plan blueprint for `solved` (`solveHouseDesign` result) onto `canvas`.
 */
export function renderHousePlanCanvas(canvas, { envelope, plan, activeLevel = 0, plotLabel = 'P1', isDirty = false }) {
    if (!canvas || !envelope) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#07111f';
    ctx.fillRect(0, 0, W, H);

    // Coordinate frame centered on the house footprint `(0, 0)`:
    //  +X = right (garage sits at +houseW/2 .. +houseW/2 + garageW)
    //  +Z = front toward street (drawn DOWN on screen so +Z = street at bottom, -Z = backyard at top!)
    const hw = plan ? plan.houseW * 0.5 : envelope.maxHouseW * 0.5;
    const hd = plan ? plan.houseD * 0.5 : envelope.maxHouseD * 0.5;
    const gW = envelope.garageW || 3.7;
    const gD = envelope.garageD || 6.5;

    // Parcel extents around centered house+garage assembly
    const viewW = Math.max(envelope.parcelW + 4, (hw * 2 + gW) + 6);
    const viewD = Math.max(envelope.parcelD + 4, (hd * 2 + envelope.frontSetback + envelope.rearPad) + 4);
    const scale = Math.min((W - 44) / viewW, (H - 54) / viewD);

    // Center the house+garage assembly visually in the canvas
    const midX = gW * 0.35;
    const midZ = (envelope.frontSetback - envelope.rearPad) * 0.35;
    const cx = W * 0.5;
    const cy = H * 0.5;

    const toScreen = (ux, uz) => [cx + (ux - midX) * scale, cy + (uz - midZ) * scale];

    // 1. 2 m CAD engineering grid
    const gridPx = Math.max(12, 2 * scale);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.07)';
    ctx.lineWidth = 1;
    const gx0 = ((cx - midX * scale) % gridPx + gridPx) % gridPx;
    const gy0 = ((cy - midZ * scale) % gridPx + gridPx) % gridPx;
    ctx.beginPath();
    for (let x = gx0; x < W; x += gridPx) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
    for (let y = gy0; y < H; y += gridPx) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
    ctx.stroke();

    // 2. Plot-local world space (`ux` right, `uz` down toward street)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.translate(-midX, -midZ);

    const parcelX0 = -envelope.maxHouseW * 0.5 - envelope.sidePad;
    const parcelX1 = envelope.maxHouseW * 0.5 + gW + envelope.sidePad;
    const curbZ = hd + envelope.frontSetback;
    const rearZ = curbZ - envelope.parcelD;

    // 2A. Street Asphalt Strip at front (`uz >= curbZ`) + Concrete Sidewalk
    ctx.fillStyle = '#243041';
    ctx.fillRect(parcelX0 - 4, curbZ, (parcelX1 - parcelX0) + 8, 5.5);
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
    ctx.lineWidth = 0.25;
    ctx.setLineDash([1.6, 1.4]);
    ctx.beginPath();
    ctx.moveTo(parcelX0 - 4, curbZ + 2.8);
    ctx.lineTo(parcelX1 + 4, curbZ + 2.8);
    ctx.stroke();
    ctx.setLineDash([]);

    // 2B. Full Plot Parcel Boundary (Grass Yard + Sidewalk edge)
    ctx.fillStyle = activeLevel === -1 ? '#0e1726' : '#133124';
    ctx.fillRect(parcelX0, rearZ, parcelX1 - parcelX0, curbZ - rearZ);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(parcelX0, curbZ - 1.6, parcelX1 - parcelX0, 1.6);
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 1.4 / scale;
    ctx.strokeRect(parcelX0, rearZ, parcelX1 - parcelX0, curbZ - rearZ);

    // 2C. Dashed Amber Buildable Envelope (Padding / Setback Limit)
    const envX0 = -envelope.maxHouseW * 0.5;
    const envZ1 = hd;
    const envZ0 = hd - envelope.maxHouseD;
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
    ctx.lineWidth = 1.2 / scale;
    ctx.setLineDash([4 / scale, 3 / scale]);
    ctx.strokeRect(envX0, envZ0, envelope.maxHouseW, envelope.maxHouseD);
    ctx.setLineDash([]);

    // 2D. Driveway crossing front setback straight from garage to street curb (unaffected by padding!)
    if (activeLevel >= 0) {
        const gFrontZ = hd + 0.30;
        const gBackZ = gFrontZ - gD;
        ctx.fillStyle = '#64748b';
        ctx.fillRect(hw + 0.05, gFrontZ, gW - 0.10, curbZ - gFrontZ + 0.2);

        // Front Entry Walkway & Porch
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(-0.85, hd + 2.2, 1.70, curbZ - (hd + 2.2));
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(-Math.min(hw * 0.64, 2.55), hd, Math.min(hw * 1.28, 5.1), 2.2);

        // Attached Garage on Floor 1
        if (activeLevel === 0) {
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(hw, gBackZ, gW, gD);
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 1.4 / scale;
            ctx.strokeRect(hw, gBackZ, gW, gD);
        }
    }

    if (plan) {
        const fp = plan.floorPlans.find(f => f.level === activeLevel) || plan.floorPlans[0];
        const upStair = plan.upperStair || null;
        const baseStair = plan.basementStair || null;
        const atrium = plan.atriumVoid || null;

        // 2E. True Non-Box Floor Footprint (`fp.slabRects` over ghosted Floor-1 roof outline!)
        const f1FP = plan.floorPlans.find(f => f.level === 0);
        if (activeLevel > 0 && f1FP && f1FP.slabRects) {
            ctx.fillStyle = 'rgba(51, 65, 85, 0.36)';
            for (const sr of f1FP.slabRects) ctx.fillRect(sr.x0, sr.z0, sr.w, sr.d);
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
            ctx.setLineDash([4 / scale, 3 / scale]);
            ctx.lineWidth = 1.2 / scale;
            ctx.strokeRect(-hw, -hd, plan.houseW, plan.houseD);
            ctx.setLineDash([]);
        }
        ctx.fillStyle = activeLevel === -1 ? '#172033' : '#1b283c';
        if (fp && fp.circRects && fp.circRects.length) {
            for (const cr of fp.circRects) ctx.fillRect(cr.x0, cr.z0, cr.w, cr.d);
        } else {
            ctx.fillRect(-hw, -hd, plan.houseW, plan.houseD);
        }

        // Hallway Spine & Branch Corridors
        if (fp && fp.hallway) {
            const h = fp.hallway;
            ctx.fillStyle = activeLevel === -1 ? 'rgba(56, 189, 248, 0.14)' : 'rgba(226, 232, 240, 0.12)';
            ctx.fillRect(h.x0, h.z0, h.x1 - h.x0, h.z1 - h.z0);
        }
        if (fp && fp.branchHalls) {
            for (let i = 0; i < fp.branchHalls.length; i++) {
                const bh = fp.branchHalls[i];
                ctx.fillStyle = 'rgba(226, 232, 240, 0.12)';
                ctx.fillRect(bh.x0, bh.z0, bh.x1 - bh.x0, bh.z1 - bh.z0);
            }
        }

        // Helper to draw a crisp stair flight with treads
        const drawStair = (st, strokeCol) => {
            if (!st) return;
            const z0 = Math.min(st.z0, st.z1), z1 = Math.max(st.z0, st.z1);
            ctx.fillStyle = '#334155';
            ctx.fillRect(st.x0, z0, st.x1 - st.x0, z1 - z0);
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 1.0 / scale;
            const nTreads = 10;
            for (let t = 1; t < nTreads; t++) {
                const tz = z0 + ((z1 - z0) * t) / nTreads;
                ctx.beginPath();
                ctx.moveTo(st.x0, tz);
                ctx.lineTo(st.x1, tz);
                ctx.stroke();
            }
            ctx.strokeStyle = strokeCol;
            ctx.lineWidth = 1.4 / scale;
            ctx.strokeRect(st.x0, z0, st.x1 - st.x0, z1 - z0);
        };

        if (activeLevel >= 0 && upStair) drawStair(upStair, '#fbbf24');
        if ((activeLevel === 0 || activeLevel === -1) && baseStair) {
            drawStair(baseStair, '#34d399');
            if (activeLevel === 0 && baseStair.door) {
                const bd = baseStair.door;
                ctx.strokeStyle = '#34d399';
                ctx.lineWidth = 2.6 / scale;
                ctx.beginPath();
                if (bd.alongX) {
                    ctx.moveTo(bd.ux - bd.width * 0.5, bd.uz);
                    ctx.lineTo(bd.ux + bd.width * 0.5, bd.uz);
                } else {
                    ctx.moveTo(bd.ux, bd.uz - bd.width * 0.5);
                    ctx.lineTo(bd.ux, bd.uz + bd.width * 0.5);
                }
                ctx.stroke();
            }
        }

        // Two-Story Double-Height Atrium Void on Floor 2 (`OPEN TO BELOW`)
        if (activeLevel === 1 && atrium) {
            ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
            ctx.fillRect(atrium.x0, atrium.z0, atrium.x1 - atrium.x0, atrium.z1 - atrium.z0);
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
            ctx.lineWidth = 1.2 / scale;
            ctx.setLineDash([4 / scale, 3 / scale]);
            ctx.strokeRect(atrium.x0, atrium.z0, atrium.x1 - atrium.x0, atrium.z1 - atrium.z0);
            ctx.beginPath();
            ctx.moveTo(atrium.x0, atrium.z0); ctx.lineTo(atrium.x1, atrium.z1);
            ctx.moveTo(atrium.x1, atrium.z0); ctx.lineTo(atrium.x0, atrium.z1);
            ctx.stroke();
            ctx.setLineDash([]);
        }

        // 2F. Every Solved Room Tint + Single-Source-of-Truth Interior Walls & Doors
        if (fp) {
            for (let i = 0; i < fp.rooms.length; i++) {
                const rm = fp.rooms[i];
                ctx.fillStyle = rm.color || '#38bdf8';
                ctx.globalAlpha = rm.isOpenPlan ? 0.16 : 0.22;
                ctx.fillRect(rm.x0, rm.z0, rm.w, rm.d);
                ctx.globalAlpha = 1.0;

                if (rm.isOpenPlan) {
                    ctx.strokeStyle = 'rgba(56, 189, 248, 0.32)';
                    ctx.lineWidth = 0.9 / scale;
                    ctx.setLineDash([3 / scale, 3 / scale]);
                    ctx.strokeRect(rm.x0, rm.z0, rm.w, rm.d);
                    ctx.setLineDash([]);
                }
            }

            // Draw exact deduplicated interior walls from `fp.intWalls` + door gaps/arcs
            if (fp.intWalls) {
                for (const iw of fp.intWalls) {
                    ctx.strokeStyle = '#cbd5e1';
                    ctx.lineWidth = 1.6 / scale;
                    ctx.beginPath();
                    if (iw.axis === 'x') { ctx.moveTo(iw.a, iw.fixed); ctx.lineTo(iw.b, iw.fixed); }
                    else { ctx.moveTo(iw.fixed, iw.a); ctx.lineTo(iw.fixed, iw.b); }
                    ctx.stroke();

                    for (const op of iw.openings || []) {
                        if (op.kind !== 'door') continue;
                        const ux = iw.axis === 'x' ? op.uCenter : iw.fixed;
                        const uz = iw.axis === 'x' ? iw.fixed : op.uCenter;
                        ctx.strokeStyle = '#07111f';
                        ctx.lineWidth = 2.8 / scale;
                        ctx.beginPath();
                        if (iw.axis === 'x') { ctx.moveTo(ux - op.width * 0.5, uz); ctx.lineTo(ux + op.width * 0.5, uz); }
                        else { ctx.moveTo(ux, uz - op.width * 0.5); ctx.lineTo(ux, uz + op.width * 0.5); }
                        ctx.stroke();

                        ctx.strokeStyle = '#fde047';
                        ctx.lineWidth = 1.4 / scale;
                        ctx.beginPath();
                        ctx.arc(ux, uz, op.width * 0.45, 0, Math.PI * 2);
                        ctx.stroke();
                    }
                }
            }

            // Verified Smart LumaStat Indicator Dot
            if (fp.lumastat) {
                ctx.fillStyle = '#38bdf8';
                ctx.beginPath();
                ctx.arc(fp.lumastat.ux, fp.lumastat.uz, 0.22, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // Bold Non-Box Exterior Perimeter Walls + Crisp Cyan Window Ticks!
        if (fp && fp.extWalls && fp.extWalls.length) {
            for (const ew of fp.extWalls) {
                ctx.strokeStyle = activeLevel === -1 ? '#67e8f9' : '#f8fafc';
                ctx.lineWidth = 2.6 / scale;
                ctx.beginPath();
                if (ew.axis === 'x') { ctx.moveTo(ew.a, ew.fixed); ctx.lineTo(ew.b, ew.fixed); }
                else { ctx.moveTo(ew.fixed, ew.a); ctx.lineTo(ew.fixed, ew.b); }
                ctx.stroke();

                for (const op of ew.openings || []) {
                    ctx.strokeStyle = op.kind === 'window' ? '#38bdf8' : '#fb923c';
                    ctx.lineWidth = 3.2 / scale;
                    ctx.beginPath();
                    if (ew.axis === 'x') {
                        ctx.moveTo(op.uCenter - op.width * 0.5, ew.fixed);
                        ctx.lineTo(op.uCenter + op.width * 0.5, ew.fixed);
                    } else {
                        ctx.moveTo(ew.fixed, op.uCenter - op.width * 0.5);
                        ctx.lineTo(ew.fixed, op.uCenter + op.width * 0.5);
                    }
                    ctx.stroke();
                }
            }
        } else {
            ctx.strokeStyle = activeLevel === -1 ? '#67e8f9' : '#f8fafc';
            ctx.lineWidth = 2.6 / scale;
            ctx.strokeRect(-hw, -hd, plan.houseW, plan.houseD);
        }

        // Front Entrance Door Marker on Floor 1 (aligned to Central Hallway `frontDoorUX`)
        if (activeLevel === 0) {
            const fux = plan.frontDoorUX != null ? plan.frontDoorUX : 0;
            ctx.strokeStyle = '#fb923c';
            ctx.lineWidth = 3.2 / scale;
            ctx.beginPath();
            ctx.moveTo(fux - 0.72, hd);
            ctx.lineTo(fux + 0.72, hd);
            ctx.stroke();
        }
    }

    ctx.restore(); // back to screen pixels

    // 3. Crisp Screen-Space Room Labels, Variant Subtitles & Dimensions
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (plan) {
        const fp = plan.floorPlans.find(f => f.level === activeLevel) || plan.floorPlans[0];
        if (fp) {
            for (let i = 0; i < fp.rooms.length; i++) {
                const rm = fp.rooms[i];
                const [sx, sy] = toScreen(rm.cx, rm.cz);
                ctx.font = 'bold 10px Inter, system-ui, sans-serif';
                ctx.fillStyle = '#f8fafc';
                ctx.fillText(rm.name.replace('Basement ', ''), sx, sy - 6);
                ctx.font = '600 8.5px monospace';
                ctx.fillStyle = '#bae6fd';
                ctx.fillText(`${rm.w.toFixed(1)}×${rm.d.toFixed(1)}m`, sx, sy + 6);
            }
            if (fp.hallway) {
                const [hx, hy] = toScreen((fp.hallway.x0 + fp.hallway.x1) * 0.5, 0);
                ctx.font = 'bold 8.5px monospace';
                ctx.fillStyle = 'rgba(186, 230, 253, 0.72)';
                ctx.fillText('HALL', hx, hy);
            }
        }
        if (activeLevel >= 0 && plan.upperStair) {
            const st = plan.upperStair;
            const [stx, sty] = toScreen(st.cx, (st.z0 + st.z1) * 0.5);
            ctx.font = 'bold 8.5px monospace';
            ctx.fillStyle = '#fde047';
            ctx.fillText('STAIR ▲', stx, sty);
        }
        if ((activeLevel === 0 || activeLevel === -1) && plan.basementStair) {
            const bs = plan.basementStair;
            const [bsx, bsy] = toScreen(bs.cx, (bs.z0 + bs.z1) * 0.5);
            ctx.font = 'bold 8.5px monospace';
            ctx.fillStyle = '#34d399';
            ctx.fillText(activeLevel === -1 ? 'UP ▲' : 'BASE ▼', bsx, bsy);
        }
        if (activeLevel === 1 && plan.atriumVoid) {
            const av = plan.atriumVoid;
            const [ax, ay] = toScreen((av.x0 + av.x1) * 0.5, (av.z0 + av.z1) * 0.5);
            ctx.font = 'bold 9px monospace';
            ctx.fillStyle = '#7dd3fc';
            ctx.fillText('OPEN TO LIVING', ax, ay);
        }
        if (activeLevel === 0) {
            const [gx, gy] = toScreen(hw + gW * 0.5, hd + 0.30 - gD * 0.5);
            ctx.font = 'bold 9px monospace';
            ctx.fillStyle = '#cbd5e1';
            ctx.fillText('GARAGE', gx, gy);
        }
    }

    // Street label at bottom
    const [strX, strY] = toScreen(0, curbZ + 2.6);
    ctx.font = 'bold 9px monospace';
    ctx.fillStyle = 'rgba(226, 232, 240, 0.7)';
    ctx.fillText('STREET FRONTAGE & DRIVEWAY', strX, Math.min(H - 12, strY));

    // Top-right Floor & Plot Status Pill
    const lvlTag = activeLevel === -1 ? 'BASEMENT B1' : `FLOOR ${activeLevel + 1}`;
    const pill = `${plotLabel} • ${lvlTag}${isDirty ? ' • UNSAVED' : ''}`;
    ctx.font = 'bold 9.5px monospace';
    const pw = ctx.measureText(pill).width + 16;
    ctx.fillStyle = isDirty ? 'rgba(14, 165, 233, 0.24)' : 'rgba(16, 185, 129, 0.22)';
    ctx.fillRect(W - pw - 12, 12, pw, 20);
    ctx.strokeStyle = isDirty ? '#38bdf8' : '#34d399';
    ctx.lineWidth = 1;
    ctx.strokeRect(W - pw - 12, 12, pw, 20);
    ctx.fillStyle = isDirty ? '#bae6fd' : '#a7f3d0';
    ctx.textAlign = 'right';
    ctx.fillText(pill, W - 20, 22.5);

    // Bottom-left Legend for Setback Padding
    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    ctx.fillRect(12, H - 30, 198, 20);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.7)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(20, H - 20);
    ctx.lineTo(38, H - 20);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`MAX BUILDABLE (${envelope.maxHouseW}×${envelope.maxHouseD}m)`, 44, H - 19.5);
    ctx.restore();
}
