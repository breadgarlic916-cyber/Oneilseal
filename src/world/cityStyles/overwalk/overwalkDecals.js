/**
 * File: src/world/cityStyles/overwalk/overwalkDecals.js
 * Ground Decal Painter for The Overwalk City (`92 × 60 m` Tier L Sunken Arterial Grid,
 * Level 1 `5.5 m` Curbed Sidewalks, Smooth Perimeter Collector Loop & Green Rim Collar)
 */

import { OVERWALK_GRID } from './overwalkPlanner.js';

/**
 * Paint the crisp Level 0 sunken street network, Level 1 curbwalks, Green Rim Collar,
 * and West/East entry roundabouts for an `overwalk_city` inside `decalPainter.js`.
 */
export function paintOverwalkGroundDecal(ctx, c, { rx, ry }) {
    const { BW, BD, CURB, ROAD, PX, PY } = OVERWALK_GRID;
    const ASPH = '#232b38';
    const WALK = '#c8c2b4';
    const activeBlocks = (c.blockList || []).filter(b => b.zone !== 'superblock_part');

    // 1. Lush Emerald Green Rim Collar Lawn filling the entire curved oval perimeter
    ctx.fillStyle = '#478b4b';
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp outer terrace limestone parapet trim
    ctx.strokeStyle = '#c8bfb0';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx - 3.2, ry - 3.2, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 2. Smooth Curved Perimeter Collector Loop connecting all terminating Level 0 streets (ZERO ugly stubs!)
    ctx.strokeStyle = ASPH;
    ctx.lineWidth = ROAD;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx - 24, ry - 24, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 3. Level 0 Sunken Two-Lane Arterial Roads along the exact Tier L grid pitch
    const gx = c.overwalkGridX || [];
    const gy = c.overwalkGridY || [];
    ctx.fillStyle = ASPH;
    // Main Highway Boulevard straight along `y = 0` from West Gate to East Gate
    ctx.fillRect(-rx, -ROAD * 0.5, rx * 2, ROAD);
    for (let i = 0; i < gx.length; i++) {
        const x = gx[i];
        const halfY = Math.sqrt(Math.max(0, 1 - (x / (rx - 24)) ** 2)) * (ry - 24);
        if (halfY > 10) ctx.fillRect(x - ROAD * 0.5, -halfY, ROAD, halfY * 2);
    }
    for (let j = 0; j < gy.length; j++) {
        const y = gy[j];
        if (Math.abs(y) < 0.1) continue;
        const halfX = Math.sqrt(Math.max(0, 1 - (y / (ry - 24)) ** 2)) * (rx - 24);
        if (halfX > 10) ctx.fillRect(-halfX, y - ROAD * 0.5, halfX * 2, ROAD);
    }

    // 4. Broken Yellow Centerlines along Main Boulevard & Orthogonal Streets (`INT-01` clean dashed lines!)
    ctx.save();
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 0.28;
    ctx.setLineDash([4.5, 4.5]);
    ctx.beginPath();
    ctx.moveTo(-rx + 12, 0);
    ctx.lineTo(rx - 12, 0);
    for (let i = 0; i < gx.length; i++) {
        const x = gx[i];
        const halfY = Math.sqrt(Math.max(0, 1 - (x / (rx - 26)) ** 2)) * (ry - 26);
        if (halfY > 12) { ctx.moveTo(x, -halfY); ctx.lineTo(x, halfY); }
    }
    for (let j = 0; j < gy.length; j++) {
        const y = gy[j];
        if (Math.abs(y) < 0.1) continue;
        const halfX = Math.sqrt(Math.max(0, 1 - (y / (ry - 26)) ** 2)) * (rx - 26);
        if (halfX > 12) { ctx.moveTo(-halfX, y); ctx.lineTo(halfX, y); }
    }
    ctx.stroke();
    ctx.restore();

    // 5. Level 1 `5.50 m` Curbed Sidewalks framing every built Tier L Block & Super-Podium!
    for (let k = 0; k < activeBlocks.length; k++) {
        const blk = activeBlocks[k];
        const w = (blk.bw || BW) + CURB * 2;
        const d = (blk.bh || BD) + CURB * 2;
        ctx.fillStyle = WALK;
        ctx.fillRect(blk.bx - w * 0.5, blk.by - d * 0.5, w, d);
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 0.6;
        ctx.strokeRect(blk.bx - w * 0.5 + 0.3, blk.by - d * 0.5 + 0.3, w - 0.6, d - 0.6);

        // Dark garage / semi-truck entry apron strips on West & East curbwalks
        if (blk.zone !== 'overwalk_park') {
            ctx.fillStyle = '#334155';
            const hw = (blk.bw || BW) * 0.5;
            ctx.fillRect(blk.bx - hw - CURB, blk.by - 3.4, CURB, 6.8);
            ctx.fillRect(blk.bx + hw, blk.by - 3.4, CURB, 6.8);
        }
    }

    // 6. West & East Highway Entry Convex Roundabouts inside the Green Rim Collar
    const rbs = c.roundabouts || [];
    for (let i = 0; i < rbs.length; i++) {
        const rb = rbs[i];
        ctx.fillStyle = ASPH;
        ctx.beginPath();
        ctx.arc(rb.x, rb.y, rb.rOuter, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#478b4b';
        ctx.beginPath();
        ctx.arc(rb.x, rb.y, rb.rIsland, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 0.8;
        ctx.stroke();
    }
}
