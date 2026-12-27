/**
 * File: src/world/cityBlocks/library.js
 * Central Public Library — 3-Story Civic Landmark Block, Raised +0.80 m Terrace & Reading Garden Decal
 *
 * Seated on Civic Lot 02 (`library`) in every city's Civic District:
 *  - Elevated `+0.80 m` Sandstone Reading Terrace (`64 m × 56 m`) with monumental `14.0 m`
 *    front stairs, flanking ADA ramps, rear service stairs, planters & reading benches
 *  - Stately `56 m × 48 m × 14.0 m` warm sandstone 3-story library with a 2-tier glazed
 *    skylight rotunda drum & lantern rising to `+18.55 m`
 *  - Landscaped Front Reading Garden Court with symmetric botanical beds, walking paths & trees
 */

import { buildLibraryExterior } from './exteriors/library.js';

export function buildLibraryBlock3D(c, blk, ctx) {
    const {
        ca, sa, baseH, terraceR,
        bld, specials, exitSigns, boxCols, lamps, blockPaintList, ext,
        pushBoxCol, registerBuilding, rv, nearHw
    } = ctx;
    const { j, bx, by } = blk;
    const sgn = j >= 0 ? 1 : -1;
    const libFacing = -sgn; // Grand portico faces toward Downtown / Main Boulevard

    blockPaintList.push({ kind: 'library', bx, by, sgn });

    const w = 56;
    const d = 48;
    const floors = 3;
    const floorH = 4.6;
    const terraceH = 0.80;
    const bodyH = floors * floorH + 0.20; // 14.00 m
    const h = terraceH + bodyH;           // 14.80 m above street level
    // Shift building back (`by + sgn * 10`) to open a landscaped front Reading Garden Forecourt
    const bldgY = by + sgn * 10;

    const mBStart = bld.length;
    const mSStart = specials.length;
    const mEStart = exitSigns.length;
    const colStart = boxCols.length;
    const terraceW = 64.0;
    const terraceD = 56.0;
    const terraceY = bldgY + libFacing * 1.5;
    const rearY = bldgY - libFacing * (d / 2);

    exitSigns.push([bx, rearY - libFacing * 0.32, 0.9, 0.16, 0.32, terraceH + 2.95]);
    pushBoxCol(bx, terraceY, terraceW, terraceD, 0, terraceH);
    pushBoxCol(bx, bldgY, w, d, terraceH, h + 3.8);

    const bMeta = registerBuilding({
        seed: c.seed * 641 + 53,
        type: 'library',
        label: 'Central Library',
        lx: bx,
        ly: bldgY,
        w,
        d,
        h,
        terraceH,
        floors,
        floorH,
        unloadW: 76,
        unloadD: 76,
        col: '#ebe3d3',
        roofCol: '#334155',
        facing: libFacing,
        mBIdx: Array.from({ length: bld.length - mBStart }, (_, q) => mBStart + q),
        mSIdx: Array.from({ length: specials.length - mSStart }, (_, q) => mSStart + q),
        mEIdx: [mEStart],
        colStart,
        colEnd: boxCols.length
    });
    if (ext) {
        bMeta.extRanges = buildLibraryExterior(ext, bMeta);
    }

    // Reading Garden perimeter lamps (clear of terrace, stairs, ramps & planting beds)
    const lampSpots = [
        [bx - 30, by - sgn * 50],
        [bx - 11, by - sgn * 50],
        [bx + 11, by - sgn * 50],
        [bx + 30, by - sgn * 50],
        [bx - 35, by + sgn * 45],
        [bx + 35, by + sgn * 45]
    ];
    for (let i = 0; i < lampSpots.length; i++) {
        const [px, py] = lampSpots[i];
        if (!nearHw(px, py, 3) && rv(px, py) > 26 && Math.hypot(px, py) < terraceR - 4) {
            lamps.push([c.sc + px * ca - py * sa, c.zc + px * sa + py * ca, baseH]);
        }
    }
}

/**
 * Paint the Central Library's landscaped Reading Garden Court, sandstone arrival promenade,
 * symmetric botanical lawns, and forecourt medallion onto the curved city ground decal.
 */
export function paintLibraryBlock(ctx, bp, { bw, bh, rr }) {
    const { bx, by, sgn } = bp;

    // Lush emerald garden lawn surrounding the sandstone library grounds
    ctx.fillStyle = '#4a8e4d';
    rr(bx - bw / 2 + 3, by - bh / 2 + 3, bw - 6, bh - 6, 4);

    // Warm sandstone stone plaza beneath the terrace & garden court
    ctx.fillStyle = '#d8d0c0';
    rr(bx - 34, by - bh / 2 + 6, 68, bh - 12, 4);

    // Central pedestrian promenade connecting street sidewalk to monumental front stairs
    const frontEdgeY = sgn > 0 ? by - bh / 2 + 1 : by + bh / 2 - 26;
    ctx.fillStyle = '#e5decf';
    ctx.fillRect(bx - 10, frontEdgeY, 20, 25);

    // Formal Lower Reading Garden Forecourt (`by - sgn * 49 .. by - sgn * 27`)
    const courtY0 = Math.min(by - sgn * 49, by - sgn * 27);
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.45)';
    ctx.lineWidth = 0.85;
    rr(bx - 31, courtY0 + 1, 62, 20, 3, true);

    // Twin symmetrical Reading Garden botanical beds flanking the central promenade
    const bedY = Math.min(by - sgn * 46, by - sgn * 32);
    for (const side of [-1, 1]) {
        const px = side < 0 ? bx - 28.5 : bx + 12.5;
        ctx.fillStyle = '#b9b09f';
        rr(px - 0.8, bedY - 0.8, 17.6, 15.6, 2.5);
        ctx.fillStyle = '#3f8446';
        rr(px, bedY, 16.0, 14.0, 2.0);
        // Inner circular flower/reading court inlay
        ctx.fillStyle = '#d8d0c0';
        ctx.beginPath();
        ctx.arc(px + 8.0, bedY + 7.0, 3.4, 0, Math.PI * 2);
        ctx.fill();
    }

    // Subtle warm bronze-gold forecourt compass medallion at `by - sgn * 39`
    const medY = by - sgn * 39;
    ctx.fillStyle = '#c5bca9';
    ctx.beginPath();
    ctx.arc(bx, medY, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.arc(bx, medY, 3.9, 0, Math.PI * 2);
    ctx.stroke();
}
