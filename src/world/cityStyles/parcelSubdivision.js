/**
 * File: src/world/cityStyles/parcelSubdivision.js
 * Curb-Frontage Parcel & Flush-Driveway Subdivision for Polygonal Planar City Blocks
 *
 * Places houses, midrise apartments, and downtown towers DIRECTLY along the real street-curb
 * edges of any polygonal `blk.curbPts` face (rectangular, trapezoidal, curved ring sector, or
 * angled organic quarter) so:
 *  - Every building faces its own bounding street parallel to the curb (`rotOff = atan2(-ty, -tx)`).
 *  - Every residential driveway connects 0.00 m flush from the garage door straight to the sidewalk
 *    and asphalt curb (never terminating in mid-grass!).
 *  - Exact 2D OBB-vs-OBB SAT checks + polygon containment checks guarantee zero overlapping homes
 *    and zero buildings poking outside angled/wedge curbs.
 */

import { pointInPolygon } from './planarGraph.js';

/**
 * Exact 2D Separating Axis Theorem (SAT) overlap test between two Oriented Bounding Boxes
 * `{ cx, cy, hw, hd, cb, sb }` expanded by `pad` meters on each side.
 */
export function obbOverlaps(a, b, pad = 0) {
    const dx = b.cx - a.cx;
    const dy = b.cy - a.cy;
    const axes = [
        [a.cb, a.sb],
        [-a.sb, a.cb],
        [b.cb, b.sb],
        [-b.sb, b.cb]
    ];
    for (let i = 0; i < 4; i++) {
        const ax = axes[i][0], ay = axes[i][1];
        const dist = Math.abs(dx * ax + dy * ay);
        const projA = (a.hw + pad) * Math.abs(a.cb * ax + a.sb * ay)
            + (a.hd + pad) * Math.abs(-a.sb * ax + a.cb * ay);
        const projB = (b.hw + pad) * Math.abs(b.cb * ax + b.sb * ay)
            + (b.hd + pad) * Math.abs(-b.sb * ax + b.cb * ay);
        if (dist > projA + projB) return false;
    }
    return true;
}

/**
 * Distance from point `(px, py)` to segment `(a -> b)`.
 */
function distToSeg(px, py, a, b) {
    const ex = b[0] - a[0], ey = b[1] - a[1];
    const l2 = ex * ex + ey * ey || 1;
    const t = Math.max(0, Math.min(1, ((px - a[0]) * ex + (py - a[1]) * ey) / l2));
    return Math.hypot(px - (a[0] + t * ex), py - (a[1] + t * ey));
}

/**
 * Verify every corner of an OBB (expanded slightly by `insetMargin`) lies inside `curbPts` and
 * stays at least `otherEdgeClear` meters away from every curb edge OTHER than its own front edge.
 */
export function obbFitsCurbPolygon(obb, curbPts, frontEdgeIdx, otherEdgeClear = 3.2) {
    const corners = [
        [obb.cx + obb.hw * obb.cb - obb.hd * obb.sb, obb.cy + obb.hw * obb.sb + obb.hd * obb.cb],
        [obb.cx - obb.hw * obb.cb - obb.hd * obb.sb, obb.cy - obb.hw * obb.sb + obb.hd * obb.cb],
        [obb.cx - obb.hw * obb.cb + obb.hd * obb.sb, obb.cy - obb.hw * obb.sb - obb.hd * obb.cb],
        [obb.cx + obb.hw * obb.cb + obb.hd * obb.sb, obb.cy + obb.hw * obb.sb - obb.hd * obb.cb]
    ];
    for (let c = 0; c < 4; c++) {
        const px = corners[c][0], py = corners[c][1];
        if (!pointInPolygon(px, py, curbPts)) return false;
        for (let ei = 0; ei < curbPts.length; ei++) {
            if (ei === frontEdgeIdx) continue;
            const a = curbPts[ei];
            const b = curbPts[(ei + 1) % curbPts.length];
            if (distToSeg(px, py, a, b) < otherEdgeClear) return false;
        }
    }
    return true;
}

/**
 * Subdivide every straight/chord curb edge of polygonal block `blk.curbPts` into flush,
 * street-facing building parcels with guaranteed zero-gap driveways.
 *
 * Returns an array of lot specs:
 * `{ lx, ly, w, dd, rotOff, facing: 1, gSide, gx, gy, gW, gD, gH, driveway, yardSign, treeSpot, q, edgeIdx }`
 */
export function subdivideCurbFrontageLots(blk, { zoneIdx, bRnd, rv, nearHw, terraceR }) {
    const curbPts = blk.curbPts;
    if (!curbPts || curbPts.length < 3) return [];

    // Collect candidate edges and process longest frontages first so primary streets own corners cleanly
    const edges = [];
    for (let ei = 0; ei < curbPts.length; ei++) {
        const p = curbPts[ei];
        const q = curbPts[(ei + 1) % curbPts.length];
        const dx = q[0] - p[0], dy = q[1] - p[1];
        const len = Math.hypot(dx, dy);
        if (len < 22) continue;
        edges.push({ ei, p, q, dx, dy, len, tx: dx / len, ty: dy / len });
    }
    edges.sort((a, b) => b.len - a.len);

    // Zone parcel sizing & front-yard setbacks measured directly inward from the street curb (`y = 0`)
    const sidePad = zoneIdx === 0 ? 6.0 : zoneIdx === 1 ? 5.0 : 4.5;
    const lotStep = zoneIdx === 0 ? 44.0 : zoneIdx === 1 ? 23.0 : 15.6;
    const curbSetback = zoneIdx === 0 ? 7.0 : zoneIdx === 1 ? 7.5 : 10.6; // 3.25 m sidewalk + front yard!
    const obbClearPad = zoneIdx === 0 ? 2.4 : zoneIdx === 1 ? 2.2 : 1.75;

    const placedOBBs = [];
    const lots = [];

    for (let k = 0; k < edges.length; k++) {
        const E = edges[k];
        const usable = E.len - sidePad * 2;
        if (usable < (zoneIdx === 0 ? 26 : zoneIdx === 1 ? 16 : 13.5)) continue;

        const nx = Math.max(1, Math.floor(usable / lotStep));
        const actualStep = usable / nx;

        // For CCW curb edge (tx, ty):
        //  - Outward normal (facing street) = (ty, -tx)
        //  - Building local +Y (facing = +1) maps to (-sb, cb), so set cb = -tx, sb = -ty -> rotOff = atan2(-ty, -tx)!
        const rotOff = Math.atan2(-E.ty, -E.tx);
        const cb = Math.cos(rotOff);
        const sb = Math.sin(rotOff);

        // Local frame helper anchored at edge point `sAlong` on the street curb (`localY = 0` at asphalt curb,
        // `localY < 0` inward into the block, `localX` parallel to curb)
        const toCityAt = (curbX, curbY, locX, locY) => [
            curbX + locX * cb - locY * sb,
            curbY + locX * sb + locY * cb
        ];

        for (let q = 0; q < nx; q++) {
            if (zoneIdx === 2 && bRnd() < 0.06) continue;

            const sAlong = sidePad + (q + 0.5) * actualStep;
            const curbX = E.p[0] + E.tx * sAlong;
            const curbY = E.p[1] + E.ty * sAlong;

            let w, dd, gSide = 1, gW = 0, gD = 0, gH = 0;
            let dxHouse = 0;

            if (zoneIdx === 0) {
                w = Math.min(38, actualStep - 3.5);
                dd = Math.min(34, 24 + bRnd() * 10);
            } else if (zoneIdx === 1) {
                w = Math.min(20.5, actualStep - 2.4);
                dd = 22 + bRnd() * 6;
            } else {
                w = 8.4;
                dd = 13.5 + bRnd() * 3.8;
                gSide = (q + E.ei) % 2 === 0 ? 1 : -1;
                gW = 3.70;
                gD = 6.50;
                gH = 3.15;
                dxHouse = -gSide * 1.85;
            }

            const frontYLoc = -curbSetback;
            const houseYLoc = frontYLoc - dd * 0.5;
            const [lx, ly] = toCityAt(curbX, curbY, dxHouse, houseYLoc);

            // Check terrace, river, and roundabout clearance
            const bPad = Math.max(w + gW, dd) * 0.5;
            if (
                rv(lx, ly) < 38 + bPad * 0.45 ||
                Math.hypot(lx, ly) + bPad > terraceR - 8 ||
                nearHw(lx, ly, bPad + 4) ||
                rv(curbX, curbY) < 28 ||
                nearHw(curbX, curbY, 4)
            ) continue;

            // Combined footprint OBB covering house + attached garage (if residential)
            const totalW = zoneIdx === 2 ? (w + gW) : w;
            const centerXLoc = zoneIdx === 2 ? 0 : 0;
            const [obbCX, obbCY] = toCityAt(curbX, curbY, centerXLoc, houseYLoc);
            const candOBB = {
                cx: obbCX,
                cy: obbCY,
                hw: totalW * 0.5,
                hd: dd * 0.5,
                cb,
                sb
            };

            // Must fit strictly inside `curbPts` and clear every OTHER curb edge cleanly
            if (!obbFitsCurbPolygon(candOBB, curbPts, E.ei, zoneIdx === 2 ? 4.0 : 3.5)) continue;

            // Must not overlap any previously placed building on this or adjacent curb edges!
            let hitsOther = false;
            for (let pIdx = 0; pIdx < placedOBBs.length; pIdx++) {
                if (obbOverlaps(candOBB, placedOBBs[pIdx], obbClearPad)) {
                    hitsOther = true;
                    break;
                }
            }
            if (hitsOther) continue;

            placedOBBs.push(candOBB);

            // Compute exact garage, flush driveway (reaches y = +0.25 at street asphalt!), yard sign, and yard tree
            let gx = lx, gy = ly, driveway = null, yardSign = null, treeSpot = null;

            if (zoneIdx === 2) {
                const gxLoc = dxHouse + gSide * (w * 0.5 + gW * 0.5);
                const gFrontYLoc = frontYLoc + 0.30;
                const gyLoc = gFrontYLoc - gD * 0.5;
                [gx, gy] = toCityAt(curbX, curbY, gxLoc, gyLoc);

                // Driveway anchored at `(curbX, curbY)` in curb-local frame (`rotOff`), reaching straight
                // from garage door (`gFrontYLoc`) across the front yard & sidewalk (`-3.25`) flush to asphalt (`+0.25`)!
                driveway = {
                    worldOriented: true,
                    ox: curbX,
                    oy: curbY,
                    rot: rotOff,
                    gx: gxLoc,
                    gFrontY: gFrontYLoc,
                    lx: dxHouse,
                    frontY: frontYLoc,
                    swInY: -3.25,
                    curbY: 0.25,
                    f: 1,
                    gSide
                };

                const [sx, sy] = toCityAt(curbX, curbY, dxHouse - gSide * 3.05, frontYLoc + 3.45);
                yardSign = [sx, sy];

                if (bRnd() < 0.72) {
                    const [tx, ty] = toCityAt(curbX, curbY, dxHouse - gSide * (1.2 + bRnd() * 1.8), frontYLoc + 4.8 + bRnd() * 1.8);
                    treeSpot = [tx, ty];
                }
            } else if (zoneIdx === 1 && bRnd() < 0.35) {
                const [tx, ty] = toCityAt(curbX, curbY, (bRnd() - 0.5) * (w - 3), frontYLoc + 3.6);
                treeSpot = [tx, ty];
            }

            lots.push({
                lx, ly, w, dd, rotOff, facing: 1,
                gSide, gx, gy, gW, gD, gH,
                driveway, yardSign, treeSpot,
                q, edgeIdx: E.ei,
                exLoc: toCityAt(curbX, curbY, dxHouse, houseYLoc - (dd * 0.5 + 0.26))
            });
        }
    }

    return lots;
}
