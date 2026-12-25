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

/**
 * Emit the 3D exterior shell, raised terrace, portico, skylight drum, colliders, lamps,
 * and walk-in interior registration for City Hall on Civic Lot 01.
 */
export function buildCityHallBlock3D(c, blk, ctx) {
    const {
        ca, sa, baseH, terraceR,
        bld, specials, exitSigns, boxCols, lamps, blockPaintList,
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

    // 0. Raised +1.20 m Travertine Civic Terrace Plinth (`68 m × 56.5 m`), Monumental Front Stairs,
    //    Flanking ADA Ramps, Rear Stairs, Corner Planters & Civic Obelisks (mirrors walk-in interior)
    const terraceW = 68.0;
    const terraceD = 56.5;
    const terraceY = bldgY + hallFacing * 2.75; // canonical uz: -25.5 .. +31.0
    specials.push([bx, terraceY, terraceW, terraceD, terraceH, 0, '#d8d2c5']);
    specials.push([bx, terraceY, terraceW + 0.16, terraceD + 0.16, 0.18, 0.50, '#475569']);

    // Monumental 15.6 m Front Staircase (`uz = +31.0 .. +35.8`) + Cheek Walls & Lanterns
    for (let st = 0; st < 4; st++) {
        const stepH = terraceH * (1 - st / 4);
        const stepU = 31.6 + st * 1.2;
        specials.push([bx, bldgY + hallFacing * stepU, 15.6, 1.25, stepH, 0, '#d6d0c4']);
    }
    for (const side of [-1, 1]) {
        specials.push([bx + side * 8.15, bldgY + hallFacing * 33.4, 0.68, 4.85, 1.50, 0, '#cbd5e1']);
        specials.push([bx + side * 8.15, bldgY + hallFacing * 35.55, 0.50, 0.50, 0.28, 1.50, '#38bdf8']);
        // Flanking ADA ramp top landings & sloped limestone ramp wedges
        specials.push([bx + side * 9.65, bldgY + hallFacing * 32.2, 2.35, 2.40, terraceH, 0, '#cbd5e1']);
        specials.push([bx + side * 15.6, bldgY + hallFacing * 32.2, 9.6, 2.20, terraceH * 0.55, 0, '#cbd5e1']);
        // Ceremonial Civic Obelisk Flagpoles (`ux = ±15.2, uz = +28.4`)
        specials.push([bx + side * 15.2, bldgY + hallFacing * 28.4, 1.35, 1.35, 0.78, terraceH, '#cbd5e1']);
        specials.push([bx + side * 15.2, bldgY + hallFacing * 28.4, 0.22, 0.22, 6.10, terraceH + 0.78, '#94a3b8']);
        specials.push([bx + side * 15.2, bldgY + hallFacing * 28.4, 0.42, 0.42, 0.42, terraceH + 6.88, '#38bdf8']);
        // 4 Corner Raised Stone Planter Beds & Ornamental Shrubs
        for (const pz of [28.2, -22.8]) {
            specials.push([bx + side * 31.0, bldgY + hallFacing * pz, 2.8, 2.8, 0.72, terraceH, '#cbd5e1']);
            specials.push([bx + side * 31.0, bldgY + hallFacing * pz, 2.0, 2.0, 1.65, terraceH + 0.72, '#3d7d47']);
        }
    }
    // Rear service stairs (`uz = -25.5 .. -28.9`)
    specials.push([bx, bldgY - hallFacing * 27.2, 3.6, 3.4, terraceH * 0.55, 0, '#cbd5e1']);

    // 1. Main 2-Story Warm Limestone Civic Volume seated cleanly atop the +1.20 m terrace
    bld.push([bx, bldgY, w, d, bodyH, terraceH, '#e6e2d8']);

    // Mid-story slate architectural belt & dark civic roofline cornice on all 4 facades
    specials.push([bx, bldgY + hallFacing * (d / 2 + 0.18), w + 0.8, 0.45, 0.42, terraceH + 5.15, '#334155']);
    specials.push([bx, bldgY + hallFacing * (d / 2 + 0.24), w + 1.2, 0.65, 0.92, terraceH + 9.65, '#1e293b']);
    specials.push([bx, bldgY - hallFacing * (d / 2 + 0.24), w + 1.2, 0.65, 0.92, terraceH + 9.65, '#1e293b']);
    specials.push([bx - w / 2 - 0.24, bldgY, 0.65, d + 0.8, 0.92, terraceH + 9.65, '#1e293b']);
    specials.push([bx + w / 2 + 0.24, bldgY, 0.65, d + 0.8, 0.92, terraceH + 9.65, '#1e293b']);

    // Subtle illuminated civic sky-blue frieze & roof signboard ("CITY HALL")
    specials.push([bx, bldgY + hallFacing * (d / 2 + 0.42), 28.0, 0.80, 1.95, terraceH + 10.45, '#0f172a']);
    specials.push([bx, bldgY + hallFacing * (d / 2 + 0.84), 24.0, 0.20, 0.36, terraceH + 11.25, '#38bdf8']);

    // Raised Central Skylight Rotunda Drum (`14.4 m × 14.4 m`, synced with interior `rotH = 7.0`)
    specials.push([bx, bldgY, 14.4, 14.4, 2.20, h, '#334155']);
    specials.push([bx, bldgY, 12.6, 12.6, 0.28, h + 2.20, '#7dd3fc']);
    specials.push([bx, bldgY, 14.8, 0.42, 0.36, h + 2.32, '#1e293b']);
    specials.push([bx, bldgY, 0.42, 14.8, 0.36, h + 2.32, '#1e293b']);

    // 2. Grand Front Ceremonial Portico (6 Limestone Columns + Pediment Canopy + Portico Threshold)
    const frontY = bldgY + hallFacing * (d / 2);
    specials.push([bx, frontY + hallFacing * 2.2, 22.0, 4.4, 0.34, terraceH + 4.94, '#1e293b']);
    specials.push([bx, frontY + hallFacing * 4.3, 21.2, 0.22, 0.24, terraceH + 4.91, '#38bdf8']);
    specials.push([bx, frontY + hallFacing * 2.2, 22.4, 4.6, 0.22, terraceH, '#cbd5e1']);
    for (const cxOff of [-9.5, -5.7, -2.4, 2.4, 5.7, 9.5]) {
        specials.push([bx + cxOff, frontY + hallFacing * 3.8, 0.65, 0.65, 4.74, terraceH + 0.20, '#e6e2d8']);
    }

    // Front Panoramic Entrance Glass & Upper Council Chamber Windows (strictly clear of ±11.5 interior wing walls)
    specials.push([bx, frontY + hallFacing * 0.14, 4.8, 0.32, 3.1, terraceH + 0.20, '#1e3a5f']);
    specials.push([bx - 20.1, frontY + hallFacing * 0.14, 11.6, 0.24, 3.2, terraceH + 5.95, '#1e3a5f']);
    specials.push([bx + 20.1, frontY + hallFacing * 0.14, 11.6, 0.24, 3.2, terraceH + 5.95, '#1e3a5f']);
    specials.push([bx, frontY + hallFacing * 0.14, 12.0, 0.24, 3.2, terraceH + 5.95, '#1e3a5f']);

    // Rear Service / Fire Exit door & glowing green EXIT sign
    const rearY = bldgY - hallFacing * (d / 2);
    specials.push([bx, rearY - hallFacing * 0.16, 2.2, 0.35, 2.55, terraceH + 0.20, '#b91c1c']);
    exitSigns.push([bx, rearY - hallFacing * 0.32, 0.9, 0.16, 0.32, terraceH + 3.00]);

    pushBoxCol(bx, terraceY, terraceW, terraceD, 0, terraceH);
    pushBoxCol(bx, bldgY, w, d, terraceH, h + 2.4);

    registerBuilding({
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
        mBIdx: [mBStart],
        mSIdx: Array.from({ length: specials.length - mSStart }, (_, q) => mSStart + q),
        mEIdx: Array.from({ length: exitSigns.length - mEStart }, (_, q) => mEStart + q),
        colStart,
        colEnd: boxCols.length
    });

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