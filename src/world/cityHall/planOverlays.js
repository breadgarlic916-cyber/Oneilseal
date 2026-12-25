/**
 * File: src/world/cityHall/planOverlays.js
 * 2D CAD Blueprint Engineering Overlays (Hitbox Clearance Probe, Tape Measure, Scale Bar & Title)
 *
 * Extracted from `planRenderer.js` so measurement tools, true-scale Player/Hoverbike hitbox
 * indicators, and HUD chrome stay modular and easy to extend.
 */

export const PLAYER_HITBOX_R = 0.45; // Matches `collision.js` on-foot radius (Ø 0.90 m)
export const BIKE_HITBOX_R = 1.00;   // Matches `hoverbike/physics.js` collision radius (Ø 2.00 m)

/**
 * Draw all interactive CAD overlays & HUD bars on top of the active blueprint canvas.
 */
export function drawPlanOverlays(ctx, cw, ch, state, { scale, ox, oy, b }) {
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

    // 5. Bottom-Right Front Entrance / Approach Orientation Tag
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