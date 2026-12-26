/**
 * File: src/world/cityBlocks/cityHall.js
 * City Hall — 2-Story Civic Landmark Exterior Shell, Raised +1.20 m Terrace & Civic Plaza Decal
 *
 * Seated on Civic Lot 01 (`civic_01`) in every city's Civic District:
 *  - Elevated `+1.20 m` Travertine Civic Terrace (`68 m × 56.5 m`) with monumental `15.6 m`
 *    front stairs, flanking ADA ramps, rear stairs, corner planters & ceremonial civic obelisks
 *  - Stately `58 m × 44 m × 10.28 m` warm limestone & glass 2-story civic hall
 *  - Grand 6-column ceremonial front portico & raised `14.4 m × 14.4 m` skylight rotunda drum
 *  - Formal lower Civic Forecourt with twin symmetrical sky-blue reflecting pools & medallion
 */

import { buildCityHallExterior } from './exteriors/landmarks.js';

/**
 * Emit the 3D exterior shell, raised terrace, portico, skylight drum, colliders, lamps,
 * and walk-in interior registration for City Hall on Civic Lot 01.
 */
export function buildCityHallBlock3D(c, blk, ctx) {
    const {
        ca, sa, baseH, terraceR,
        bld, specials, exitSigns, boxCols, lamps, blockPaintList, ext,
        pushBoxCol, registerBuilding, rv, nearHw
    } = ctx;
    const { j, bx, by } = blk;
    const sgn = j >= 0 ? 1 : -1;
    const hallFacing = -sgn; // Grand portico faces toward Downtown / Main Boulevard

    blockPaintList.push({ kind: 'city_hall', bx, by, sgn });

    const w = 58;
    const d = 44;
    const floors = 2;
    const floorH = 5.0;
    const terraceH = 1.20;
    const bodyH = 10.28;
    const h = terraceH + bodyH; // 11.48 m total elevation above city street level
    // Shift building slightly back (`by + sgn * 12`) to open a generous front terrace & reflecting-pool forecourt
    const bldgY = by + sgn * 12;

    const mBStart = bld.length;
    const mSStart = specials.length;
    const mEStart = exitSigns.length;
    const colStart = boxCols.length;
    const terraceW = 68.0;
    const terraceD = 56.5;
    const terraceY = bldgY + hallFacing * 2.75;
    const rearY = bldgY - hallFacing * (d / 2);

    // Keep rear glowing EXIT sign + solid colliders; emit full architectural exterior via `ext`!
    exitSigns.push([bx, rearY - hallFacing * 0.32, 0.9, 0.16, 0.32, terraceH + 3.00]);
    pushBoxCol(bx, terraceY, terraceW, terraceD, 0, terraceH);
    pushBoxCol(bx, bldgY, w, d, terraceH, h + 2.4);

    const bMeta = registerBuilding({
        seed: c.seed * 613 + 37,
        type: 'city_hall',
        label: 'City Hall',
        lx: bx,
        ly: bldgY,
        w,
        d,
        h,
        terraceH,
        floors,
        floorH,
        unloadW: 78,
        unloadD: 78,
        col: '#e6e2d8',
        roofCol: '#334155',
        facing: hallFacing,
        mBIdx: Array.from({ length: bld.length - mBStart }, (_, q) => mBStart + q),
        mSIdx: Array.from({ length: specials.length - mSStart }, (_, q) => mSStart + q),
        mEIdx: [mEStart],
        colStart,
        colEnd: boxCols.length
    });
    if (ext) {
        bMeta.extRanges = buildCityHallExterior(ext, bMeta);
    }

    // Ceremonial Civic Plaza perimeter lamps (strictly clear of raised terrace, stairs, ramps & pools)
    const lampSpots = [
        [bx - 30, by - sgn * 51],
        [bx - 11, by - sgn * 51],
        [bx + 11, by - sgn * 51],
        [bx + 30, by - sgn * 51],
        [bx - 36, by + sgn * 46],
        [bx + 36, by + sgn * 46]
    ];
    for (let i = 0; i < lampSpots.length; i++) {
        const [px, py] = lampSpots[i];
        if (!nearHw(px, py, 3) && rv(px, py) > 26 && Math.hypot(px, py) < terraceR - 4) {
            lamps.push([c.sc + px * ca - py * sa, c.zc + px * sa + py * ca, baseH]);
        }
    }
}

/**
 * Paint City Hall's landscaped Civic Plaza, travertine arrival promenade, twin forecourt
 * reflecting pools, and ceremonial forecourt medallion onto the curved city ground decal.
 */
export function paintCityHallBlock(ctx, bp, { bw, bh, rr }) {
    const { bx, by, sgn } = bp;

    // Landscaped emerald civic lawn framing the stone plaza
    ctx.fillStyle = '#4e9150';
    rr(bx - bw / 2 + 3, by - bh / 2 + 3, bw - 6, bh - 6, 4);

    // Warm travertine stone civic plaza covering the terrace footprint & front forecourt
    ctx.fillStyle = '#cfc9bc';
    rr(bx - 36, by - bh / 2 + 6, 72, bh - 12, 4);

    // Grand central pedestrian walkway leading straight from the front sidewalk to the monumental stairs
    const frontEdgeY = sgn > 0 ? by - bh / 2 + 1 : by + bh / 2 - 26;
    ctx.fillStyle = '#dfd9cc';
    ctx.fillRect(bx - 11, frontEdgeY, 22, 25);

    // Formal Lower Civic Forecourt (`by - sgn * 50 .. by - sgn * 28`) cleanly in front of the +1.20 m terrace stairs
    const courtY0 = Math.min(by - sgn * 50, by - sgn * 28);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 0.85;
    rr(bx - 32, courtY0 + 1, 64, 20, 3, true);

    // Twin symmetrical sky-blue reflecting pools (`16 m × 14 m`) flanking the central arrival promenade
    const poolY = Math.min(by - sgn * 47, by - sgn * 33);
    for (const side of [-1, 1]) {
        const px = side < 0 ? bx - 29 : bx + 13;
        ctx.fillStyle = '#94a3b8';
        rr(px - 0.8, poolY - 0.8, 17.6, 15.6, 2);
        ctx.fillStyle = '#3886c8';
        rr(px, poolY, 16.0, 14.0, 1.5);
    }

    // Subtle civic medallion right in the center of the lower forecourt approach (`by - sgn * 40`)
    const medY = by - sgn * 40;
    ctx.fillStyle = '#b9b2a4';
    ctx.beginPath();
    ctx.arc(bx, medY, 5.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.arc(bx, medY, 4.2, 0, Math.PI * 2);
    ctx.stroke();
}