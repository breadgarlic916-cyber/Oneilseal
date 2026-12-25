/**
 * Orbital Vault Moving & Storage — 3-Story Commercial Exterior Shell & Boulevard Decals
 *
 * Seated on each city's prime Commercial Boulevard lot (`COMMERCIAL LOT 01`):
 *  - Modern 3-Story climate-controlled storage building (`66 m x 48 m x 14.0 m`, 3 floors x 4.6 m)
 *  - Floor 1: Glass Leasing Lobby & Single-Home Vaults
 *  - Floor 2: Amber-accented Estate Vaults level
 *  - Floor 3: Panoramic glass-walled Sovereign Penthouse VIP Vault crown
 *  - Spacious 49 m front customer parking & moving-van loading court facing the Main Boulevard
 */

/**
 * Emit the 3-story 3D exterior shell, signage, architectural floor bands, colliders, lamps
 * & interior registration for Orbital Vault Moving & Storage on a city block.
 */
export function buildStorageBlock3D(c, blk, ctx) {
    const {
        ca, sa, baseH, terraceR,
        bld, specials, exitSigns, boxCols, lamps, blockPaintList,
        pushBoxCol, registerBuilding, rv, nearHw
    } = ctx;
    const { j, bx, by } = blk;
    const sgn = j >= 0 ? 1 : -1;

    blockPaintList.push({ kind: 'moving_storage', bx, by, sgn });

    const w = 66;
    const d = 48;
    const floors = 3;
    const floorH = 4.6;
    const h = 14.08;
    const bldgY = by + sgn * 16;   // Front wall at `by - sgn * 8` (49 m front court); rear wall at `by + sgn * 40`
    const stFacing = -sgn;         // Front glass leasing lobby faces Main Boulevard (`-sgn`)

    const mBStart = bld.length;
    const mSStart = specials.length;
    const mEStart = exitSigns.length;
    const colStart = boxCols.length;

    // 1. Main 3-Story Commercial Moving & Storage Hull
    bld.push([bx, bldgY, w, d, h, 0, '#e2e8f0']);

    // Floor 1 -> Floor 2 crisp slate architectural divider band + signature orange accent stripe
    specials.push([bx, bldgY + stFacing * (d / 2 + 0.20), w + 0.8, 0.5, 0.55, 4.65, '#334155']);
    specials.push([bx, bldgY + stFacing * (d / 2 + 0.28), w + 1.0, 0.4, 0.35, 9.25, '#f97316']);

    // Floor 3 Panoramic Executive Penthouse dark-glass crown band around the top floor
    specials.push([bx, bldgY + stFacing * (d / 2 + 0.14), w - 6.0, 0.25, 2.75, 10.15, '#1e3a5f']);
    specials.push([bx, bldgY - stFacing * (d / 2 + 0.14), w - 8.0, 0.25, 2.75, 10.15, '#1e3a5f']);
    specials.push([bx - w / 2 - 0.14, bldgY, 0.25, d - 10.0, 2.75, 10.15, '#1e3a5f']);
    specials.push([bx + w / 2 + 0.14, bldgY, 0.25, d - 10.0, 2.75, 10.15, '#1e3a5f']);

    // Deep Navy Roof Parapet Fascia + Illuminated Roof Sign Board ("ORBITAL VAULT • MOVING & STORAGE")
    specials.push([bx, bldgY + stFacing * (d / 2 + 0.32), w + 1.2, 0.85, 1.35, 12.95, '#0f172a']);
    specials.push([bx, bldgY + stFacing * (d / 2 + 0.42), 38, 0.95, 2.5, 14.2, '#0f172a']);
    specials.push([bx, bldgY + stFacing * (d / 2 + 0.92), 34, 0.24, 0.55, 15.1, '#38bdf8']);

    // Front Glass Lobby Canopy & Automatic Sliding Entrance Frame
    specials.push([bx, bldgY + stFacing * (d / 2 + 1.65), 11.0, 3.3, 0.28, 3.65, '#334155']);
    specials.push([bx, bldgY + stFacing * (d / 2 + 0.14), 4.4, 0.32, 3.0, 0, '#1e3a5f']);

    // Rear Fire Exit door & green EXIT sign
    specials.push([bx, bldgY - stFacing * (d / 2 + 0.16), 2.2, 0.35, 2.55, 0, '#b91c1c']);
    exitSigns.push([bx, bldgY - stFacing * (d / 2 + 0.32), 0.9, 0.16, 0.32, 2.8]);

    pushBoxCol(bx, bldgY, w, d, 0, h);

    registerBuilding({
        seed: c.seed * 733 + 51,
        type: 'moving_storage',
        label: 'Orbital Vault Moving & Storage',
        lx: bx,
        ly: bldgY,
        w,
        d,
        h,
        floors,
        floorH,
        unloadW: w + 8,
        unloadD: d + 10,
        col: '#e2e8f0',
        roofCol: '#475569',
        facing: stFacing,
        mBIdx: [mBStart],
        mSIdx: Array.from({ length: specials.length - mSStart }, (_, q) => mSStart + q),
        mEIdx: [mEStart],
        colStart,
        colEnd: boxCols.length
    });

    // Lot perimeter lamps clear of the front driveway and moving-van loading zone
    const lampSpots = [
        [bx - 36, by - sgn * 50],
        [bx + 36, by - sgn * 50],
        [bx - 36, by + sgn * 48],
        [bx + 36, by + sgn * 48]
    ];
    for (let i = 0; i < lampSpots.length; i++) {
        const [px, py] = lampSpots[i];
        if (!nearHw(px, py, 3) && rv(px, py) > 26 && Math.hypot(px, py) < terraceR - 4) {
            lamps.push([c.sc + px * ca - py * sa, c.zc + px * sa + py * ca, baseH]);
        }
    }
}

/**
 * Paint Orbital Vault Moving & Storage's asphalt lot, boulevard driveway cut, customer parking,
 * and orange-striped moving-truck loading bays onto the curved city decal.
 */
export function paintStorageBlock(ctx, bp, { Y, bw, bh, TRK, rr }) {
    const { bx, by, sgn } = bp;

    // Paved commercial asphalt lot
    ctx.fillStyle = '#434952';
    rr(bx - bw / 2 + 2, by - bh / 2 + 2, bw - 4, bh - 4, 4);

    // Wide Main Boulevard Driveway Cut (26 m wide)
    ctx.fillStyle = TRK;
    ctx.fillRect(bx - 13, sgn > 0 ? by - Y / 2 - 2 : by + bh / 2 - 2, 26, 18);

    // Front Customer Parking Stalls (left half of front court)
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.72)';
    ctx.lineWidth = 0.45;
    for (let px = -34; px <= -14; px += 4.5) {
        const y0 = by - sgn * 46;
        const y1 = by - sgn * 38;
        ctx.beginPath();
        ctx.moveTo(bx + px, y0);
        ctx.lineTo(bx + px, y1);
        ctx.stroke();
    }

    // Orange-Striped Moving Van & Freight Loading Zone (right front court)
    const padY = Math.min(by - sgn * 32, by - sgn * 10);
    ctx.fillStyle = '#5c6470';
    ctx.fillRect(bx + 11, padY, 22, 22);
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 0.9;
    ctx.strokeRect(bx + 12, padY + 1, 20, 20);
}