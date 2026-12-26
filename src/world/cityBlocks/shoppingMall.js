/**
 * Solstice Galleria — 2-Block Super-Plot Indoor Shopping Mall Exterior & Grounds Decal
 *
 * Seated on a merged 2-Block Commercial Boulevard Super-Plot (`194 m x 114 m`):
 *  - Grand 2-Story Limestone & Glass Mall (`104 m x 64 m x 11.08 m`) with raised skylight atrium crown
 *  - Front Main Boulevard Grand Entrance Canopy & Pedestrian Arrival Plaza (`14 m` deep)
 *  - Expansive `45 m`-wide West & East Customer Parking Lots with covered side mall entrances
 *  - Dedicated `36 m`-deep Private Rear Freight & Receiving Yard (`32.4 m` clear truck apron!)
 *    with a `48 m x 3.6 m` Raised `+1.22 m` 3-Bay Concrete Loading Dock, heavy rubber bumpers,
 *    overhead steel dock canopy, safety bollards, and side steps — keeping 53-ft semis 100% off the street!
 */

import { buildMallExterior } from './exteriors/landmarks.js';

/**
 * Emit the 3D exterior shell, skylight roof crown, customer canopies, 3-bay rear raised loading dock,
 * colliders, flood lamps & interior registration for Solstice Galleria Mall.
 */
export function buildMallBlock3D(c, blk, ctx) {
    const {
        ca, sa, baseH, terraceR,
        bld, specials, exitSigns, boxCols, lamps, blockPaintList, ext,
        pushBoxCol, registerBuilding, rv, nearHw
    } = ctx;
    const { j } = blk;
    const sgn = j >= 0 ? 1 : -1;
    const sb = blk.superBlock || null;
    const cx = sb ? sb.cx : blk.bx;
    const cy = sb ? sb.cy : blk.by;
    const superBW = sb ? sb.superBW : 90;
    const superBH = sb ? sb.superBH : 114;

    blockPaintList.push({
        kind: 'shopping_mall',
        isSuperBlock: Boolean(sb),
        bx: cx,
        by: cy,
        superBW,
        superBH,
        sgn
    });

    const w = 104;
    const d = 64;
    const floors = 2;
    const floorH = 5.4;
    const h = 11.08;
    // Shifted toward Main Boulevard: front wall at `cy - sgn * 43` (14 m plaza);
    // rear wall at `cy + sgn * 21` (36 m private Rear Freight & Truck Receiving Yard!)
    const bldgY = cy - sgn * 11;
    const mallFacing = -sgn; // Grand main entrance faces Main Boulevard (`-sgn`)

    const mBStart = bld.length;
    const mSStart = specials.length;
    const mEStart = exitSigns.length;
    const colStart = boxCols.length;
    const rearWallY = bldgY - mallFacing * (d / 2);
    const dockPlatY = rearWallY + sgn * 1.8;

    // Rear Service Fire Exit glowing signs + solid colliders; true 2-story shell builds via `ext`
    for (const ex of [-40, 40]) {
        exitSigns.push([cx + ex, rearWallY + sgn * 0.32, 0.9, 0.16, 0.32, 2.80]);
    }
    pushBoxCol(cx, bldgY, w, d, 0, h + 2.2);
    pushBoxCol(cx, dockPlatY, 48.0, 3.6, 0, 1.22);

    const bMeta = registerBuilding({
        seed: c.seed * 829 + 113,
        type: 'shopping_mall',
        label: 'Solstice Galleria Mall',
        lx: cx,
        ly: bldgY,
        w,
        d,
        h,
        floors,
        floorH,
        unloadW: w + 10,
        unloadD: d + 14,
        col: '#e8e4dc',
        roofCol: '#334155',
        facing: mallFacing,
        mBIdx: Array.from({ length: bld.length - mBStart }, (_, q) => mBStart + q),
        mSIdx: Array.from({ length: specials.length - mSStart }, (_, q) => mSStart + q),
        mEIdx: Array.from({ length: exitSigns.length - mEStart }, (_, q) => mEStart + q),
        colStart,
        colEnd: boxCols.length
    });
    if (ext) {
        bMeta.extRanges = buildMallExterior(ext, bMeta);
    }

    // Lot perimeter flood lamps placed along customer parking wings & rear freight yard corners
    const lampSpots = [
        [cx - 82, cy - sgn * 48],
        [cx - 58, cy - sgn * 48],
        [cx + 58, cy - sgn * 48],
        [cx + 82, cy - sgn * 48],
        [cx - 82, cy + sgn * 10],
        [cx + 82, cy + sgn * 10],
        [cx - 48, cy + sgn * 49],
        [cx + 48, cy + sgn * 49]
    ];
    for (let i = 0; i < lampSpots.length; i++) {
        const [px, py] = lampSpots[i];
        if (!nearHw(px, py, 3) && rv(px, py) > 26 && Math.hypot(px, py) < terraceR - 4) {
            lamps.push([c.sc + px * ca - py * sa, c.zc + px * sa + py * ca, baseH]);
        }
    }
}

/**
 * Paint Solstice Galleria's 194 m x 114 m Super-Plot:
 *  - Grand Boulevard pedestrian arrival plaza & flanking customer driveways
 *  - Expansive West & East customer parking courts (`45 m` wide each!) with entrance walks
 *  - Dedicated Private Rear Freight Receiving Apron, 3-Bay Orange Truck Unloading Zone & wide Rear Truck Entrance
 */
export function paintMallBlock(ctx, bp, { Y, bw, bh, TRK, rr }) {
    const { bx, by, sgn } = bp;
    const hw = bw * 0.5; // 97 m on 2-block super-plot

    // Paved asphalt commercial grounds across the full super-plot
    ctx.fillStyle = '#454b54';
    rr(bx - hw + 2, by - bh / 2 + 2, bw - 4, bh - 4, 4);

    // 1. Main Boulevard Customer Entrance Cuts (West & East parking wings + center drop-off)
    ctx.fillStyle = TRK;
    const frontCutY = sgn > 0 ? by - Y / 2 - 2 : by + bh / 2 - 2;
    ctx.fillRect(bx - 76, frontCutY, 18, 18);
    ctx.fillRect(bx + 58, frontCutY, 18, 18);

    // 2. Wide Dedicated Rear Freight Truck Entrance Cut (`width = 32 m` off Rear Cross-Street)
    const rearCutY = sgn > 0 ? by + bh / 2 - 4 : by - Y / 2 - 14;
    ctx.fillRect(bx - 16, rearCutY, 32, 18);

    // 3. Stone-Paved Front Grand Pedestrian Arrival Plaza facing Main Boulevard (`cy - sgn * 55 .. cy - sgn * 43`)
    const plazaY0 = Math.min(by - sgn * 55, by - sgn * 43);
    ctx.fillStyle = '#c8c3b6';
    rr(bx - 42, plazaY0, 84, 12, 3);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 0.7;
    rr(bx - 40, plazaY0 + 1.4, 80, 9.2, 2, true);

    // 4. West & East Customer Parking Lot Stalls & Side Entrance Walkways (`|x| = 54 .. 94`)
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.72)';
    ctx.lineWidth = 0.45;
    for (const sSide of [-1, 1]) {
        // Side pedestrian sidewalk connecting West/East parking lots straight into side mall doors (`by - sgn * 37.8`)
        const sideWalkX = sSide < 0 ? bx - 64 : bx + 52;
        ctx.fillStyle = '#c8c3b6';
        rr(sideWalkX, by - sgn * 37.8 - 4.0, 12, 8, 2);

        // Twin double-loaded customer parking bays flanking the center drive aisle
        for (const rowOff of [-22, -6, 10]) {
            const ry = by + sgn * rowOff;
            for (let k = 0; k < 7; k++) {
                const px = bx + sSide * (59 + k * 4.8);
                ctx.beginPath();
                ctx.moveTo(px, ry - 4.2);
                ctx.lineTo(px, ry + 4.2);
                ctx.stroke();
            }
            ctx.beginPath();
            ctx.moveTo(bx + sSide * 58, ry);
            ctx.lineTo(bx + sSide * 90, ry);
            ctx.stroke();
        }
    }

    // 5. Private Off-Street Rear Concrete Freight Apron & 3-Bay Loading Dock Markings (`by + sgn * 24.6 .. 52`)
    const apronY0 = Math.min(by + sgn * 24.6, by + sgn * 51.6);
    ctx.fillStyle = '#5e6673';
    ctx.fillRect(bx - 30, apronY0, 60, 27);

    // Orange freight unloading zone border & 3 semi-trailer bay guide stripes (`-16, 0, +16`)
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 1.1;
    ctx.strokeRect(bx - 24, Math.min(by + sgn * 25.2, by + sgn * 48.2), 48, 23);

    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 0.65;
    for (const dx of [-16, 0, 16]) {
        for (const side of [-2.1, 2.1]) {
            ctx.beginPath();
            ctx.moveTo(bx + dx + side, by + sgn * 25.2);
            ctx.lineTo(bx + dx + side, by + sgn * 47.4);
            ctx.stroke();
        }
    }
}