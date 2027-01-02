/**
 * File: src/world/architecture/houseRoomModules/roomItems.js
 * Built-In Modular Room Item Types (`window`, `bed`, `rug`, `dresser`, `wardrobe`, `desk`, `chair`, `door`)
 * + Host-Wall Window Carving Compiler (`buildWallWithWindowItems`)
 *
 * Every `window` item carries `carvesHostWall: true` and `getCutout(placement)` as a property
 * of the window item itself, so host walls are ALWAYS carved cleanly around placed windows
 * with zero solid wall left inside the glass — and swapping window styles (e.g. modern vs.
 * colonial) lives strictly inside the window item definition!
 */

import { registerRoomItem, resolveRoomItemForPlacement } from './itemRegistry.js';

// ============================================================================
// 1. WINDOW ITEM TYPES (Intrinsic Host-Wall Carving Property!)
// ============================================================================

function defaultWindowCutout(placement) {
    return {
        u0: Math.min(placement.u0, placement.u1),
        u1: Math.max(placement.u0, placement.u1),
        y0: placement.y0,
        y1: placement.y1
    };
}

/**
 * Modern Architectural Picture Window (`modern_picture`):
 * Sleek dark slate sill & header framing with full-width sky-tinted glass.
 */
registerRoomItem('window', 'modern_picture', {
    label: 'Modern Picture Window',
    carvesHostWall: true,
    frameColor: '#1e293b',
    glassColor: '#7dd3fc',
    frameH: 0.06,
    getCutout: defaultWindowCutout,
    build(H, placement, wallCtx) {
        const { axis, fixedCoord, baseY, wallThick } = wallCtx;
        const { u0, u1, y0, y1 } = defaultWindowCutout(placement);
        const span = u1 - u0;
        const h = y1 - y0;
        if (span < 0.10 || h < 0.16) return;
        const uc = (u0 + u1) * 0.5;
        const frameCol = placement.frameColor || this.frameColor;
        const glassCol = placement.glassColor || this.glassColor;
        const fh = this.frameH;

        const nightOpts = (wallCtx.outNx != null || wallCtx.outNz != null)
            ? { nightLit: true, nightLitMode: 'pane', towerSeed: wallCtx.blockSeed || 1, outNx: wallCtx.outNx || 0, outNz: wallCtx.outNz || 0 }
            : null;

        if (axis === 'x') {
            H.addBox(uc, baseY + y0,          fixedCoord, span, fh, wallThick + 0.04, frameCol, false);
            H.addBox(uc, baseY + y1 - fh,     fixedCoord, span, fh, wallThick + 0.04, frameCol, false);
            H.addGlass(uc, baseY + y0 + fh,   fixedCoord, Math.max(0.1, span - 0.04), Math.max(0.1, h - fh * 2), 0.06, true, glassCol, nightOpts);
        } else {
            H.addBox(fixedCoord, baseY + y0,        uc, wallThick + 0.04, fh, span, frameCol, false);
            H.addBox(fixedCoord, baseY + y1 - fh,   uc, wallThick + 0.04, fh, span, frameCol, false);
            H.addGlass(fixedCoord, baseY + y0 + fh, uc, 0.06, Math.max(0.1, h - fh * 2), Math.max(0.1, span - 0.04), true, glassCol, nightOpts);
        }
    }
});

/**
 * Classic Colonial Mullioned Window (`colonial_grid`):
 * Ready-to-swap traditional white-cased divided-light window — zero changes needed in room modules!
 */
registerRoomItem('window', 'colonial_grid', {
    label: 'Colonial Divided-Light Window',
    carvesHostWall: true,
    frameColor: '#f1f5f9',
    glassColor: '#93c5fd',
    frameT: 0.07,
    getCutout: defaultWindowCutout,
    build(H, placement, wallCtx) {
        const { axis, fixedCoord, baseY, wallThick } = wallCtx;
        const { u0, u1, y0, y1 } = defaultWindowCutout(placement);
        const span = u1 - u0;
        const h = y1 - y0;
        if (span < 0.20 || h < 0.24) return;
        const uc = (u0 + u1) * 0.5;
        const ft = this.frameT;
        const innerSpan = Math.max(0.10, span - ft * 2);
        const innerH = Math.max(0.10, h - ft * 2);
        const frameCol = placement.frameColor || this.frameColor;
        const glassCol = placement.glassColor || this.glassColor;
        const vCols = Math.max(2, Math.round(innerSpan / 0.95));
        const nightOpts = (wallCtx.outNx != null || wallCtx.outNz != null)
            ? { nightLit: true, nightLitMode: 'pane', towerSeed: wallCtx.blockSeed || 1, outNx: wallCtx.outNx || 0, outNz: wallCtx.outNz || 0 }
            : null;

        if (axis === 'x') {
            H.addBox(uc, baseY + y0,          fixedCoord, span, ft, wallThick + 0.05, frameCol, false);
            H.addBox(uc, baseY + y1 - ft,     fixedCoord, span, ft, wallThick + 0.05, frameCol, false);
            H.addBox(u0 + ft * 0.5, baseY + y0 + ft, fixedCoord, ft, innerH, wallThick + 0.04, frameCol, false);
            H.addBox(u1 - ft * 0.5, baseY + y0 + ft, fixedCoord, ft, innerH, wallThick + 0.04, frameCol, false);
            H.addGlass(uc, baseY + y0 + ft, fixedCoord, innerSpan, innerH, 0.04, true, glassCol, nightOpts);
            // Proud horizontal meeting rail + vertical muntin bars (offset cleanly clear of glass!)
            for (const dz of [-0.042, 0.042]) {
                H.addBox(uc, baseY + y0 + h * 0.5 - 0.02, fixedCoord + dz, innerSpan, 0.04, 0.02, frameCol, false);
                for (let c = 1; c < vCols; c++) {
                    const mx = (u0 + ft) + (innerSpan * c) / vCols;
                    H.addBox(mx, baseY + y0 + ft, fixedCoord + dz, 0.035, innerH, 0.02, frameCol, false);
                }
            }
        } else {
            H.addBox(fixedCoord, baseY + y0,        uc, wallThick + 0.05, ft, span, frameCol, false);
            H.addBox(fixedCoord, baseY + y1 - ft,   uc, wallThick + 0.05, ft, span, frameCol, false);
            H.addBox(fixedCoord, baseY + y0 + ft, u0 + ft * 0.5, wallThick + 0.04, innerH, ft, frameCol, false);
            H.addBox(fixedCoord, baseY + y0 + ft, u1 - ft * 0.5, wallThick + 0.04, innerH, ft, frameCol, false);
            H.addGlass(fixedCoord, baseY + y0 + ft, uc, 0.04, innerH, innerSpan, true, glassCol, nightOpts);
            for (const dx of [-0.042, 0.042]) {
                H.addBox(fixedCoord + dx, baseY + y0 + h * 0.5 - 0.02, uc, 0.02, 0.04, innerSpan, frameCol, false);
                for (let c = 1; c < vCols; c++) {
                    const mz = (u0 + ft) + (innerSpan * c) / vCols;
                    H.addBox(fixedCoord + dx, baseY + y0 + ft, mz, 0.02, innerH, 0.035, frameCol, false);
                }
            }
        }
    }
});

/**
 * Build a solid X- or Z-spanning host wall while automatically carving out openings declared
 * by every `window` item placed on that wall (`item.carvesHostWall === true`), then invoking
 * each window item's own `build()` inside its carved opening!
 */
export function buildWallWithWindowItems(H, wallSpec, windowPlacements = [], itemOverrides = null, extraOpenings = []) {
    const { axis, uStart, uEnd, fixedCoord, baseY, wallH, wallThick, color, outNx, outNz, blockSeed } = wallSpec;
    const uMin = Math.min(uStart, uEnd);
    const uMax = Math.max(uStart, uEnd);

    // 1. Collect host-wall cutouts from every placed window item (`carvesHostWall: true`) + any door openings
    const carved = [];
    for (let i = 0; i < extraOpenings.length; i++) {
        const op = extraOpenings[i];
        carved.push({
            item: null,
            placement: null,
            u0: Math.min(op.u0, op.u1),
            u1: Math.max(op.u0, op.u1),
            y0: op.y0,
            y1: op.y1
        });
    }
    for (let i = 0; i < windowPlacements.length; i++) {
        const pl = windowPlacements[i];
        const item = resolveRoomItemForPlacement({ type: 'window', id: pl.id || 'modern_picture' }, itemOverrides);
        if (!item) continue;
        if (item.carvesHostWall && item.getCutout) {
            const cut = item.getCutout(pl);
            carved.push({ item, placement: pl, u0: cut.u0, u1: cut.u1, y0: cut.y0, y1: cut.y1 });
        }
    }
    carved.sort((a, b) => a.u0 - b.u0);

    // 2. Emit solid wall piers, spandrels (below window), and headers (above window) — ZERO wall inside glass!
    let cur = uMin;
    for (let i = 0; i < carved.length; i++) {
        const op = carved[i];
        const ou0 = Math.max(cur, op.u0);
        const ou1 = Math.min(uMax, op.u1);
        if (ou0 > cur + 0.01) {
            const seg = ou0 - cur;
            const uc = (cur + ou0) * 0.5;
            if (axis === 'x') H.addBox(uc, baseY, fixedCoord, seg, wallH, wallThick, color, true);
            else H.addBox(fixedCoord, baseY, uc, wallThick, wallH, seg, color, true);
        }
        const ow = ou1 - ou0;
        if (ow > 0.01) {
            const uc = (ou0 + ou1) * 0.5;
            if (op.y0 > 0.01) {
                if (axis === 'x') H.addBox(uc, baseY, fixedCoord, ow, op.y0, wallThick, color, true);
                else H.addBox(fixedCoord, baseY, uc, wallThick, op.y0, ow, color, true);
            }
            if (op.y1 < wallH - 0.01) {
                if (axis === 'x') H.addBox(uc, baseY + op.y1, fixedCoord, ow, wallH - op.y1, wallThick, color, true);
                else H.addBox(fixedCoord, baseY + op.y1, uc, wallThick, wallH - op.y1, ow, color, true);
            }
            // 3. Delegate window frame, trim, mullions & glass strictly to the window item itself!
            if (op.item && op.item.build) {
                op.item.build(H, { ...op.placement, u0: ou0, u1: ou1 }, { axis, fixedCoord, baseY, wallH, wallThick, outNx, outNz, blockSeed });
            }
        }
        cur = Math.max(cur, ou1);
    }
    if (uMax > cur + 0.01) {
        const seg = uMax - cur;
        const uc = (cur + uMax) * 0.5;
        if (axis === 'x') H.addBox(uc, baseY, fixedCoord, seg, wallH, wallThick, color, true);
        else H.addBox(fixedCoord, baseY, uc, wallThick, wallH, seg, color, true);
    }
}

// ============================================================================
// 2. DOOR ITEM TYPE
// ============================================================================

registerRoomItem('door', 'panel_wood', {
    label: 'Framed Wood Panel Door',
    carvesHostWall: true,
    leafColor: '#8b5e3c',
    frameColor: '#5c4028',
    handleColor: '#d4af37',
    build(H, placement) {
        if (typeof H.addSwingDoor !== 'function') return;
        H.addSwingDoor({
            x: placement.x,
            y0: placement.y0,
            z: placement.z,
            width: placement.width,
            height: placement.height,
            wallThick: placement.wallThick,
            alongX: placement.alongX,
            swingSign: placement.swingSign,
            label: placement.label || 'Door',
            leafColor: placement.leafColor || this.leafColor,
            frameColor: placement.frameColor || this.frameColor,
            handleColor: placement.handleColor || this.handleColor,
            slotId: placement.slotId || null,
            moduleId: placement.moduleId || null
        });
    }
});

/**
 * Grand Estate Front Entry Door (`front_entry_door`) with Flanking Glass Sidelights:
 * Fills the full `2.20 × 2.45 m` exterior front opening cleanly (`0.52 m` sidelights + `1.16 m` door).
 */
registerRoomItem('door', 'front_entry_door', {
    label: 'Walnut Front Entry Door w/ Sidelights',
    carvesHostWall: true,
    leafColor: '#6b4226',
    frameColor: '#452814',
    handleColor: '#d4af37',
    mullionColor: '#1e293b',
    glassColor: '#7dd3fc',
    build(H, placement, houseCtx = null) {
        const { x, y0, z, width = 2.20, height = 2.45, wallThick = 0.24, swingSign = 1 } = placement;
        const doorW = Math.min(1.16, width);
        const sideW = Math.max(0, (width - doorW) * 0.5);
        const mulCol = placement.mullionColor || this.mullionColor;
        const glassCol = placement.glassColor || this.glassColor;
        const frameD = wallThick + 0.04;
        const sideNightOpts = (houseCtx && houseCtx.faceDir != null)
            ? { nightLit: true, nightLitMode: 'pane', towerSeed: houseCtx.blockSeed || 1, outNx: 0, outNz: houseCtx.faceDir }
            : null;

        // Twin flanking architectural sidelight panels (solid kickplate + dark frame + clear glass)
        if (sideW > 0.12) {
            const kickH = 0.56;
            const barH = 0.06;
            const glassH = Math.max(0.20, height - kickH - barH * 2);
            for (const sx of [-1, 1]) {
                const scx = x + sx * (doorW * 0.5 + sideW * 0.5);
                H.addBox(scx, y0,                   z, sideW, kickH,  wallThick, mulCol, true);
                H.addBox(scx, y0 + kickH,           z, sideW, barH,   frameD,    mulCol, false);
                H.addBox(scx, y0 + height - barH,   z, sideW, barH,   frameD,    mulCol, false);
                H.addBox(scx + sx * (sideW * 0.5 - 0.03), y0 + kickH + barH, z, 0.06, glassH, frameD, mulCol, true);
                H.addGlass(scx - sx * 0.03, y0 + kickH + barH, z, Math.max(0.08, sideW - 0.06), glassH, 0.06, true, glassCol, sideNightOpts);
            }
        }

        if (typeof H.addSwingDoor === 'function') {
            H.addSwingDoor({
                x,
                y0,
                z,
                width: doorW,
                height,
                wallThick,
                alongX: true,
                swingSign,
                label: placement.label || 'Front Door',
                leafColor: placement.leafColor || this.leafColor,
                frameColor: placement.frameColor || this.frameColor,
                handleColor: placement.handleColor || this.handleColor,
                slotId: 'front_door',
                moduleId: placement.moduleId || null
            });
        }
    }
});

// ============================================================================
// 3. FURNITURE & ROOM OBJECT ITEM TYPES (`bed`, `rug`, `dresser`, `wardrobe`, `desk`, `chair`)
// ============================================================================

const itemX = (pl, ctx) => (ctx && ctx.xOf ? ctx.xOf(pl.x) : pl.x);

registerRoomItem('bed', 'platform_bed', {
    label: 'Platform Bed',
    build(H, pl, ctx) {
        const y = ctx.floorY;
        const cx = itemX(pl, ctx);
        const cz = ctx.zOf(pl.d);
        const headAlongX = (pl.headAlongX || 0) * (ctx.mX || 1);
        const wide = pl.wide || 2.0;
        const len = pl.len || 2.20;
        const bedCol = pl.color || '#1d4ed8';
        const frameCol = pl.frameColor || '#5c4028';
        const headCol = pl.headColor || '#4a321f';
        const w = headAlongX ? len : wide;
        const d = headAlongX ? wide : len;
        H.addBox(cx, y, cz, w, 0.34, d, frameCol, true);
        H.addBox(cx, y + 0.34, cz, w - 0.10, 0.24, d - 0.10, '#f1f5f9', false);
        H.addBox(cx, y + 0.36, cz, w - 0.16, 0.24, d * 0.62, bedCol, false);
        if (headAlongX) {
            const hx = cx + (headAlongX < 0 ? -len * 0.46 : len * 0.46);
            H.addBox(hx, y + 0.34, cz, 0.12, 0.88, wide, headCol, true);
        } else {
            H.addBox(cx, y + 0.34, cz, wide, 0.88, 0.12, headCol, true);
        }
    }
});

registerRoomItem('rug', 'woven_rug', {
    label: 'Woven Area Rug',
    build(H, pl, ctx) {
        H.addBox(itemX(pl, ctx), ctx.floorY, ctx.zOf(pl.d), pl.w || 2.6, 0.014, pl.len || 2.6, pl.color || '#2e4057', false);
    }
});

registerRoomItem('dresser', 'wood_dresser', {
    label: 'Wood Dresser',
    build(H, pl, ctx) {
        H.addBox(itemX(pl, ctx), ctx.floorY, ctx.zOf(pl.d), pl.w || 0.60, pl.h || 0.90, pl.len || 2.20, pl.color || '#6b4c32', true);
    }
});

registerRoomItem('wardrobe', 'tall_wardrobe', {
    label: 'Tall Wardrobe Closet',
    build(H, pl, ctx) {
        H.addBox(itemX(pl, ctx), ctx.floorY, ctx.zOf(pl.d), pl.w || 2.40, pl.h || 2.20, pl.len || 0.62, pl.color || '#5a3e28', true);
    }
});

registerRoomItem('desk', 'writing_desk', {
    label: 'Wood Writing Desk',
    build(H, pl, ctx) {
        const y = ctx.floorY;
        const cx = itemX(pl, ctx);
        const cz = ctx.zOf(pl.d);
        const w = pl.w || 1.60;
        const d = pl.len || 0.78;
        const h = pl.h || 0.76;
        const col = pl.color || '#78350f';
        const legCol = pl.legColor || '#4a321f';
        H.addBox(cx, y + h - 0.06, cz, w, 0.06, d, col, true);
        for (const sx of [-1, 1]) {
            for (const sz of [-1, 1]) {
                H.addBox(cx + sx * (w * 0.5 - 0.06), y, cz + sz * (d * 0.5 - 0.06), 0.08, h - 0.06, 0.08, legCol, true);
            }
        }
    }
});

registerRoomItem('chair', 'wood_chair', {
    label: 'Wood Desk Chair',
    build(H, pl, ctx) {
        const y = ctx.floorY;
        const cx = itemX(pl, ctx);
        const cz = ctx.zOf(pl.d);
        const w = pl.w || 0.52;
        const d = pl.len || 0.52;
        const seatH = 0.45;
        const backH = 0.44;
        const col = pl.color || '#5c4028';
        const faceDirZ = pl.faceDirZ || 1;
        H.addBox(cx, y + seatH - 0.05, cz, w, 0.05, d, col, true);
        for (const sx of [-1, 1]) {
            for (const sz of [-1, 1]) {
                H.addBox(cx + sx * (w * 0.5 - 0.04), y, cz + sz * (d * 0.5 - 0.04), 0.06, seatH - 0.05, 0.06, col, true);
            }
        }
        H.addBox(cx, y + seatH, cz - faceDirZ * (d * 0.5 - 0.04), w, backH, 0.06, col, true);
    }
});

registerRoomItem('bookcase', 'tall_bookcase', {
    label: 'Tall Wood Bookcase',
    build(H, pl, ctx) {
        H.addBox(itemX(pl, ctx), ctx.floorY, ctx.zOf(pl.d), pl.w || 0.44, pl.h || 2.20, pl.len || 3.20, pl.color || '#5c4028', true);
    }
});

registerRoomItem('bench', 'wood_bench', {
    label: 'Entry / Nook Bench',
    build(H, pl, ctx) {
        H.addBox(itemX(pl, ctx), ctx.floorY, ctx.zOf(pl.d), pl.w || 1.60, pl.h || 0.48, pl.len || 0.48, pl.color || '#78350f', true);
    }
});

registerRoomItem('porch_set', 'cedar_porch', {
    label: 'Covered Cedar Entry Porch',
    build(H, pl, ctx) {
        const y0 = ctx.y1;
        const xOf = ctx.xOf || ((x) => x);
        const pw = pl.w || (ctx.bw * 0.82);
        const faceDir = ctx.faceDir;
        const zFront = ctx.zOf(0);
        const deckCol = pl.deckColor || '#9a714c';
        const roofCol = pl.roofColor || '#475569';
        const postCol = pl.postColor || '#5c4028';
        H.addBox(xOf(0), y0, zFront + faceDir * 1.09, pw, 0.14, 1.90, deckCol, true);
        H.addBox(xOf(0), y0 + 3.20, zFront + faceDir * 1.15, pw + 0.24, 0.16, 2.10, roofCol, false);
        for (const px of [-pw * 0.46, -pw * 0.16, pw * 0.16, pw * 0.46]) {
            H.addBox(xOf(px), y0 + 0.14, zFront + faceDir * 1.92, 0.16, 3.06, 0.16, postCol, false);
        }
    }
});
