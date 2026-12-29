/**
 * City Fresh Market Supermarket — Placement, 3D Exterior Shell, Rear Loading Dock
 * & Off-Street Truck Service Court Decal Painting
 *
 * Layout inside the 90 m x 114 m block (where `-sgn` faces the Main Boulevard and `+sgn` is the rear):
 *  - Front Customer Parking Lot (`28 m` deep) facing the Main Boulevard
 *  - Fresh Market Storefront (`64 m x 42 m x 11 m`, centered at `by - sgn * 8`)
 *  - Side Truck Service Lane (`10 m` wide on the `+X` side) + Wide Rear Service Entrance
 *  - Dedicated Private Rear Receiving Yard (`44 m` deep!) with a raised `+1.22 m` 2-Bay
 *    Concrete Loading Dock, rubber bumpers, steel canopy & side stairs — so unloading 53-ft
 *    semi-trailers sit 100% off the street with 17+ m of maneuvering room to spare!
 */

import { MKT_NAMES } from '../config.js';
import { riverS } from '../math.js';
import { cityLocalInsideRim } from './macro/islandMacroGeometry.js';

/**
 * Choose the optimal Commercial Boulevard block for city `c`'s Fresh Market Supermarket
 * and anchor its Semi delivery point squarely inside the private Rear Loading Dock Yard.
 */
export function planCitySupermarket(c, idx, v, rs) {
    const ca = Math.cos(c.a);
    const sa = Math.sin(c.a);
    const cands = [[2, 0], [-3, 0], [2, -1], [-3, -1], [1, 0], [-2, 0], [1, -1], [-2, -1]];
    let bestCand = [2, 0];
    let bestScore = -1e9;

    for (const [mi, mj] of cands) {
        const bx = (mi + 0.5) * 104;
        const by = (mj + 0.5) * 128 + (mj >= 0 ? 1.6 : -1.6);
        if (!cityLocalInsideRim(c, bx, by, 72)) continue;
        const ws = c.sc + bx * ca - by * sa;
        const wz = c.zc + bx * sa + by * ca;
        const rd = Math.abs(ws - riverS(wz, rs));
        const score = (rd > 68 ? 1000 : rd) + Math.min(220, rd) - (Math.abs(mi) <= 1 ? 60 : 0);
        if (score > bestScore) {
            bestScore = score;
            bestCand = [mi, mj];
        }
    }

    const [mi, mj] = bestCand;
    const sgn = mj >= 0 ? 1 : -1;
    const bx = (mi + 0.5) * 104;
    const by = (mj + 0.5) * 128 + (mj >= 0 ? 1.6 : -1.6);
    // Rear Receiving Dock Yard center (`by + sgn * 31`): 14 m behind the dock bumpers and
    // 26 m inside the rear street curb so semi + 53-ft trailer sit 100% off the street!
    const dockX = bx;
    const dockY = by + sgn * 31;
    return {
        name: MKT_NAMES[(idx + v * 2) % MKT_NAMES.length] + ' #' + (idx + 1),
        mi,
        mj,
        dockS: c.sc + dockX * ca - dockY * sa,
        dockZ: c.zc + dockX * sa + dockY * ca
    };
}

/**
 * Emit the 3D exterior shell, signage, rear raised concrete loading dock platform, bumpers,
 * dock canopy, lamps, colliders, and interior registration for a city's Supermarket block.
 */
export function buildSupermarketBlock3D(c, blk, ctx) {
    const {
        ca, sa, baseH, terraceR,
        bld, specials, exitSigns, boxCols, lamps, blockPaintList,
        pushBoxCol, registerBuilding, rv, nearHw
    } = ctx;
    const { j, bx, by } = blk;
    const sgn = j >= 0 ? 1 : -1;

    blockPaintList.push({ kind: 'supermarket', bx, by, sgn });

    const w = 64;
    const d = 42;
    const bldgY = by - sgn * 8;   // Front wall at `by - sgn * 29` (28 m front lot); rear wall at `by + sgn * 13` (44 m rear dock court!)
    const mktFacing = -sgn;       // Front glass entrance faces the Main Boulevard (`-sgn`)

    const mBStart = bld.length;
    const mSStart = specials.length;
    const mEStart = exitSigns.length;
    const colStart = boxCols.length;

    // 1. Main Storefront Building Shell & Front Signage
    bld.push([bx, bldgY, w, d, 11, 0, '#f8fafc']);
    specials.push([bx, bldgY + mktFacing * 21.5, 52, 1.4, 2.2, 8.2, '#f97316']);
    specials.push([bx, bldgY + mktFacing * 22.2, 32, 1.2, 3.2, 11, '#22c55e']);
    specials.push([bx, bldgY + mktFacing * 21.1, 4.4, 0.35, 3.0, 0, '#1e3a5f']);

    // 2. Rear Raised Concrete Loading Dock Platform (`+1.22 m` flush with 53-ft trailer decks!)
    const rearWallY = bldgY - mktFacing * 21.0; // `by + sgn * 13`
    const dockPlatY = rearWallY + sgn * 1.8;    // spans `by + sgn * 13 .. by + sgn * 16.6`
    specials.push([bx, dockPlatY, 24.0, 3.6, 1.22, 0, '#94a3b8']);
    // Protective cantilevered steel dock canopy overhead (clears 4.1 m trailers easily!)
    specials.push([bx, dockPlatY + sgn * 0.2, 24.4, 4.0, 0.32, 5.45, '#334155']);
    // 2 Dark Steel Roll-Up Receiving Dock Doors & Heavy Rubber Dock Bumpers
    for (const dx of [-5.5, 5.5]) {
        specials.push([bx + dx, rearWallY + sgn * 0.16, 3.6, 0.35, 3.85, 1.22, '#1e293b']);
        specials.push([bx + dx - 1.85, rearWallY + sgn * 3.65, 0.36, 0.42, 1.15, 0.10, '#0f172a']);
        specials.push([bx + dx + 1.85, rearWallY + sgn * 3.65, 0.36, 0.42, 1.15, 0.10, '#0f172a']);
        // Yellow exterior safety bollards flanking the rear dock skirt
        specials.push([bx + dx - 2.35, rearWallY + sgn * 3.95, 0.28, 0.28, 1.25, 0, '#facc15']);
        specials.push([bx + dx + 2.35, rearWallY + sgn * 3.95, 0.28, 0.28, 1.25, 0, '#facc15']);
    }
    // Concrete personnel dock steps on the left end of the raised dock skirt
    specials.push([bx - 13.4, dockPlatY, 2.8, 3.2, 0.62, 0, '#cbd5e1']);

    // 3. Rear Personnel / Fire Exit safely separated to the left of the truck dock bays (`ux = -22`)
    specials.push([bx - 22, rearWallY + sgn * 0.16, 2.2, 0.35, 2.5, 0, '#b91c1c']);
    exitSigns.push([bx - 22, rearWallY + sgn * 0.32, 0.9, 0.16, 0.32, 2.75]);

    // Building & raised rear dock platform colliders (swapped automatically when walk-in interior loads)
    pushBoxCol(bx, bldgY, w, d, 0, 11);
    pushBoxCol(bx, dockPlatY, 24.0, 3.6, 0, 1.22);

    registerBuilding({
        seed: c.seed * 911 + 77,
        type: 'supermarket',
        label: c.mkt.name,
        lx: bx,
        ly: bldgY,
        w,
        d,
        h: 11,
        floors: 1,
        floorH: 11,
        unloadW: w + 6,
        unloadD: d + 12,
        col: '#f8fafc',
        roofCol: '#cbd5e1',
        facing: mktFacing,
        mBIdx: [mBStart],
        mSIdx: Array.from({ length: specials.length - mSStart }, (_, q) => mSStart + q),
        mEIdx: [mEStart],
        colStart,
        colEnd: boxCols.length
    });

    // Perimeter lot lamps kept strictly clear of both the front entrance & rear truck dock court
    const lampSpots = [
        [bx - 32, by - sgn * 52],
        [bx + 32, by - sgn * 52],
        [bx - 36, by + sgn * 52],
        [bx + 36, by + sgn * 52]
    ];
    for (let i = 0; i < lampSpots.length; i++) {
        const [px, py] = lampSpots[i];
        if (!nearHw(px, py, 3) && rv(px, py) > 26 && cityLocalInsideRim(c, px, py, 4)) {
            lamps.push([c.sc + px * ca - py * sa, c.zc + px * sa + py * ca, baseH]);
        }
    }
}

/**
 * Paint the Supermarket front customer lot, side truck service lane, rear street entrance,
 * and off-street Rear Loading Dock Yard markings directly onto the curved city decal tile.
 */
export function paintSupermarketBlock(ctx, bp, { Y, bw, bh, TRK, rr }) {
    const { bx, by, sgn } = bp;

    // Paved asphalt commercial lot filling the block interior
    ctx.fillStyle = '#474c54';
    rr(bx - bw / 2 + 2, by - bh / 2 + 2, bw - 4, bh - 4, 4);

    // 1. Front Customer Boulevard Entrance Cut (`width = 24 m` connecting to Main Avenue)
    ctx.fillStyle = TRK;
    ctx.fillRect(bx - 12, sgn > 0 ? by - Y / 2 - 2 : by + bh / 2 - 2, 24, 18);

    // 2. Wide Dedicated Rear Service Truck Entrance Cut (`width = 24 m` off Rear Cross-Street)
    ctx.fillRect(bx - 12, sgn > 0 ? by + bh / 2 - 4 : by - Y / 2 - 14, 24, 18);

    // 3. Dedicated 10 m Side Truck Service Lane wrapping cleanly around the +X side of the store
    ctx.fillStyle = '#3f444c';
    ctx.fillRect(bx + 33, by - bh / 2 + 4, 10, bh - 8);
    ctx.fillStyle = '#d9d28a';
    for (let dy = -bh / 2 + 12; dy < bh / 2 - 10; dy += 8) {
        ctx.fillRect(bx + 37.8, by + dy, 0.45, 4.0);
    }

    // 4. Front Customer Parking Stalls (`by - sgn * 48 .. by - sgn * 34`)
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.72)';
    ctx.lineWidth = 0.45;
    for (let px = -30; px <= 24; px += 4.5) {
        if (Math.abs(px) < 9.5) continue; // keep main entrance aisle wide open
        const y0 = by - sgn * 48;
        const y1 = by - sgn * 41;
        ctx.beginPath();
        ctx.moveTo(bx + px, y0);
        ctx.lineTo(bx + px, y1);
        ctx.stroke();
    }

    // 5. Private Off-Street Rear Concrete Receiving Apron & Orange 2-Bay Dock Zone (`by + sgn * 16.6 .. 41`)
    const apronY0 = Math.min(by + sgn * 16.6, by + sgn * 40.6);
    ctx.fillStyle = '#646c78';
    ctx.fillRect(bx - 15, apronY0, 30, 24);

    // Orange unloading zone perimeter & twin trailer bay backing lines (-5.5 m, +5.5 m)
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 1.1;
    ctx.strokeRect(bx - 11.5, Math.min(by + sgn * 17.2, by + sgn * 39.2), 23, 22);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 0.65;
    for (const dx of [-5.5, 5.5]) {
        for (const side of [-2.1, 2.1]) {
            ctx.beginPath();
            ctx.moveTo(bx + dx + side, by + sgn * 17.2);
            ctx.lineTo(bx + dx + side, by + sgn * 38.5);
            ctx.stroke();
        }
    }
}