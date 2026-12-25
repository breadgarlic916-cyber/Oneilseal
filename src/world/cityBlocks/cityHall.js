/**
 * File: src/world/cityBlocks/cityHall.js
 * City Hall — First Civic Landmark Exterior Shell & Ceremonial Civic Plaza Decal
 *
 * Seated on Civic Lot 01 (`purpose: 'city_hall'`) inside every city's Civic District:
 *  - Dignified 2-Story Modern-Classical Limestone & Glass Civic Hall (`58 m x 44 m x 10.28 m`)
 *  - Raised Central Skylight Rotunda Drum (`18 m x 18 m`, rises +2.2 m above the roofline)
 *  - Grand 6-Column Front Portico, wide ceremonial stone steps & subtle cyan civic fascia accents
 *  - Landscaped Civic Plaza with flanking reflecting pools, stone promenades & perimeter lamps
 */

/**
 * Emit the 3D exterior shell, portico colonnade, skylight rotunda crown, colliders, lamps
 * & interior registration for City Hall on Civic Lot 01.
 */
export function buildCityHallBlock3D(c, blk, ctx) {
    const {
        ca, sa, baseH, terraceR,
        bld, specials, exitSigns, boxCols, lamps, blockPaintList,
        pushBoxCol, registerBuilding, rv, nearHw
    } = ctx;
    const { j, bx, by } = blk;
    // Face toward the main boulevard / city center (`-sgn`) with a grand front civic plaza
    const sgn = j >= 0 ? 1 : -1;
    const hallFacing = -sgn;

    blockPaintList.push({ kind: 'city_hall', bx, by, sgn });

    const w = 58;
    const d = 44;
    const floors = 2;
    const floorH = 5.0;
    const h = 10.28;
    // Shift building slightly back (`by + sgn * 12`) to open a generous 42 m ceremonial front plaza
    const bldgY = by + sgn * 12;

    const mBStart = bld.length;
    const mSStart = specials.length;
    const mEStart = exitSigns.length;
    const colStart = boxCols.length;

    // 1. Main 2-Story Warm Limestone Civic Volume
    bld.push([bx, bldgY, w, d, h, 0, '#e6e2d8']);

    // Mid-story slate architectural belt & dark civic roofline cornice on all 4 facades
    specials.push([bx, bldgY + hallFacing * (d / 2 + 0.18), w + 0.8, 0.45, 0.42, 5.15, '#334155']);
    specials.push([bx, bldgY + hallFacing * (d / 2 + 0.24), w + 1.2, 0.65, 0.92, 9.65, '#1e293b']);
    specials.push([bx, bldgY - hallFacing * (d / 2 + 0.24), w + 1.2, 0.65, 0.92, 9.65, '#1e293b']);
    specials.push([bx - w / 2 - 0.24, bldgY, 0.65, d + 0.8, 0.92, 9.65, '#1e293b']);
    specials.push([bx + w / 2 + 0.24, bldgY, 0.65, d + 0.8, 0.92, 9.65, '#1e293b']);

    // Subtle illuminated civic sky-blue frieze & roof signboard ("CITY HALL")
    specials.push([bx, bldgY + hallFacing * (d / 2 + 0.42), 28.0, 0.80, 1.95, 10.45, '#0f172a']);
    specials.push([bx, bldgY + hallFacing * (d / 2 + 0.84), 24.0, 0.20, 0.36, 11.25, '#38bdf8']);

    // Raised Central Skylight Rotunda Drum (`14.4 m x 14.4 m`, synced with interior `rotH = 7.0`)
    specials.push([bx, bldgY, 14.4, 14.4, 2.20, h, '#334155']);
    specials.push([bx, bldgY, 12.6, 12.6, 0.28, h + 2.20, '#7dd3fc']);
    specials.push([bx, bldgY, 14.8, 0.42, 0.36, h + 2.32, '#1e293b']);
    specials.push([bx, bldgY, 0.42, 14.8, 0.36, h + 2.32, '#1e293b']);

    // 2. Grand Front Ceremonial Portico (6 Limestone Columns + Pediment Canopy + Steps)
    const frontY = bldgY + hallFacing * (d / 2);
    specials.push([bx, frontY + hallFacing * 2.2, 22.0, 4.4, 0.34, 4.75, '#1e293b']);
    specials.push([bx, frontY + hallFacing * 4.3, 21.2, 0.22, 0.24, 4.72, '#38bdf8']);
    specials.push([bx, frontY + hallFacing * 2.2, 22.4, 4.6, 0.28, 0, '#cbd5e1']);
    for (const cxOff of [-9.5, -5.7, -2.4, 2.4, 5.7, 9.5]) {
        specials.push([bx + cxOff, frontY + hallFacing * 3.8, 0.65, 0.65, 4.75, 0.28, '#e6e2d8']);
    }

    // Front Panoramic Entrance Glass & Upper Council Chamber Windows (strictly clear of ±11.5 interior wing walls!)
    specials.push([bx, frontY + hallFacing * 0.14, 4.8, 0.32, 3.1, 0, '#1e3a5f']);
    specials.push([bx - 20.1, frontY + hallFacing * 0.14, 11.6, 0.24, 3.2, 5.8, '#1e3a5f']);
    specials.push([bx + 20.1, frontY + hallFacing * 0.14, 11.6, 0.24, 3.2, 5.8, '#1e3a5f']);
    specials.push([bx, frontY + hallFacing * 0.14, 12.0, 0.24, 3.2, 5.8, '#1e3a5f']);

    // Rear Service / Fire Exit door & glowing green EXIT sign
    const rearY = bldgY - hallFacing * (d / 2);
    specials.push([bx, rearY - hallFacing * 0.16, 2.2, 0.35, 2.55, 0, '#b91c1c']);
    exitSigns.push([bx, rearY - hallFacing * 0.32, 0.9, 0.16, 0.32, 2.80]);

    pushBoxCol(bx, bldgY, w, d, 0, h + 2.4);

    registerBuilding({
        seed: c.seed * 613 + 37,
        type: 'city_hall',
        label: 'City Hall',
        lx: bx,
        ly: bldgY,
        w,
        d,
        h,
        floors,
        floorH,
        unloadW: w + 10,
        unloadD: d + 12,
        col: '#e6e2d8',
        roofCol: '#334155',
        facing: hallFacing,
        mBIdx: [mBStart],
        mSIdx: Array.from({ length: specials.length - mSStart }, (_, q) => mSStart + q),
        mEIdx: Array.from({ length: exitSigns.length - mEStart }, (_, q) => mEStart + q),
        colStart,
        colEnd: boxCols.length
    });

    // Ceremonial Civic Plaza perimeter lamps
    const lampSpots = [
        [bx - 30, by - sgn * 48],
        [bx - 12, by - sgn * 48],
        [bx + 12, by - sgn * 48],
        [bx + 30, by - sgn * 48],
        [bx - 34, by + sgn * 44],
        [bx + 34, by + sgn * 44]
    ];
    for (let i = 0; i < lampSpots.length; i++) {
        const [px, py] = lampSpots[i];
        if (!nearHw(px, py, 3) && rv(px, py) > 26 && Math.hypot(px, py) < terraceR - 4) {
            lamps.push([c.sc + px * ca - py * sa, c.zc + px * sa + py * ca, baseH]);
        }
    }
}

/**
 * Paint City Hall's Ceremonial Stone Civic Plaza, twin reflecting pools, landscaped lawn
 * borders, and wide boulevard pedestrian approach onto the curved city decal.
 */
export function paintCityHallBlock(ctx, bp, { bw, bh, rr }) {
    const { bx, by, sgn } = bp;

    // Landscaped civic turf border framing the stone plaza
    ctx.fillStyle = '#589454';
    rr(bx - bw / 2 + 3.0, by - bh / 2 + 3.0, bw - 6.0, bh - 6.0, 4);

    // Ceremonial warm travertine stone plaza across the civic grounds
    ctx.fillStyle = '#cfc9bc';
    rr(bx - 36, by - bh / 2 + 6, 72, bh - 12, 4);

    // Grand central pedestrian walkway leading straight from the front sidewalk to the portico
    const frontEdgeY = sgn > 0 ? by - bh / 2 + 1 : by + bh / 2 - 19;
    ctx.fillStyle = '#dfd9cc';
    ctx.fillRect(bx - 11, frontEdgeY, 22, 18);

    // Formal Front Civic Forecourt (`by - sgn * 44 .. by - sgn * 14`) with twin reflecting pools
    const courtY0 = Math.min(by - sgn * 44, by - sgn * 14);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 0.85;
    rr(bx - 32, courtY0 + 2, 64, 26, 3, true);

    // Twin symmetrical sky-blue reflecting pools flanking the central civic promenade
    const poolY = Math.min(by - sgn * 38, by - sgn * 22);
    for (const side of [-1, 1]) {
        const px = side < 0 ? bx - 29 : bx + 13;
        ctx.fillStyle = '#94a3b8';
        rr(px - 0.8, poolY - 0.8, 17.6, 17.6, 2);
        ctx.fillStyle = '#3886c8';
        rr(px, poolY, 16.0, 16.0, 1.5);
    }

    // Subtle civic medallion right in the center of the front approach
    const medY = by - sgn * 30;
    ctx.fillStyle = '#b9b2a4';
    ctx.beginPath();
    ctx.arc(bx, medY, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.arc(bx, medY, 4.6, 0, Math.PI * 2);
    ctx.stroke();
}