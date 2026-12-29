/**
 * File: src/world/holodeck/courses/overwalkBlocks/overwalkTwoStoryHouse.js
 * Modular Full-Scale 18.0 × 14.0 m Two-Story Overwalk Detached House Builder (504 m² + 252 m² Garage)
 *
 * Strictly complies with City Hall Room 1B Code Compliance (`HOUSE-01..04`, `INT-01..03`, `CORR-02`):
 *  - HOUSE-01: 6 Floor 1 spaces (Entry Foyer, Living Room, Chef's Kitchen & 8-Seat Dining,
 *              Downstairs Home Office/Study, Enclosed Half-Bath/Powder Room, Tiled Garage Mudroom)
 *              + 5 Floor 2 spaces (Master Suite, Bedroom 2, Bedroom 3, Bedroom 4/Loft, Full Bath + Reading Nook)
 *  - HOUSE-02: Full walkable vertical circulation from Under-Block Garage -> Floor 1 (sealed U-Turn Switchback)
 *              and Floor 1 -> Floor 2 (19-step straight gallery stair with real slab cutout & solid under-stair base)
 *  - HOUSE-03: Full 18.0 × 14.0 m detached estate dimensions (`3.42 m` F1 / `3.36 m` F2 ceilings)
 *  - HOUSE-04: True cutout exterior window openings on both floors, distinct hardwood & tile rooms (+15 mm step)
 */

/**
 * Build a solid X-spanning wall (`x0 -> x1`) at fixed `z` with real cutout doors & windows!
 * `openings`: [{ x0, x1, y0, y1, glass }] where y0/y1 are relative to wall base `baseY`.
 */
function addCutoutWallX(H, x0, x1, z, baseY, wallH, thick, color, openings = []) {
    const sorted = [...openings].sort((a, b) => a.x0 - b.x0);
    let cur = x0;
    for (const op of sorted) {
        const ox0 = Math.max(cur, op.x0);
        const ox1 = Math.min(x1, op.x1);
        if (ox0 > cur + 0.01) {
            H.addBox((cur + ox0) * 0.5, baseY, z, ox0 - cur, wallH, thick, color, true);
        }
        const ow = ox1 - ox0;
        if (ow > 0.01) {
            const cx = (ox0 + ox1) * 0.5;
            if (op.y0 > 0.01) H.addBox(cx, baseY, z, ow, op.y0, thick, color, true);
            if (op.y1 < wallH - 0.01) H.addBox(cx, baseY + op.y1, z, ow, wallH - op.y1, thick, color, true);
            if (op.glass) {
                H.addBox(cx, baseY + op.y0, z, ow, 0.06, thick + 0.04, '#1e293b', false);
                H.addBox(cx, baseY + op.y1 - 0.06, z, ow, 0.06, thick + 0.04, '#1e293b', false);
                H.addGlass(cx, baseY + op.y0 + 0.06, z, Math.max(0.1, ow - 0.04), Math.max(0.1, op.y1 - op.y0 - 0.12), 0.06, true, '#7dd3fc');
            }
        }
        cur = Math.max(cur, ox1);
    }
    if (x1 > cur + 0.01) {
        H.addBox((cur + x1) * 0.5, baseY, z, x1 - cur, wallH, thick, color, true);
    }
}

/**
 * Build a solid Z-spanning wall (`zA -> zB`, auto-ordered) at fixed `x` with real cutout doors & windows!
 * `openings`: [{ z0, z1, y0, y1, glass }] (z0/z1 auto-ordered).
 */
function addCutoutWallZ(H, zA, zB, x, baseY, wallH, thick, color, openings = []) {
    const zMin = Math.min(zA, zB), zMax = Math.max(zA, zB);
    const norm = openings.map(o => ({ ...o, z0: Math.min(o.z0, o.z1), z1: Math.max(o.z0, o.z1) }))
        .sort((a, b) => a.z0 - b.z0);
    let cur = zMin;
    for (const op of norm) {
        const oz0 = Math.max(cur, op.z0);
        const oz1 = Math.min(zMax, op.z1);
        if (oz0 > cur + 0.01) {
            H.addBox(x, baseY, (cur + oz0) * 0.5, thick, wallH, oz0 - cur, color, true);
        }
        const od = oz1 - oz0;
        if (od > 0.01) {
            const cz = (oz0 + oz1) * 0.5;
            if (op.y0 > 0.01) H.addBox(x, baseY, cz, thick, op.y0, od, color, true);
            if (op.y1 < wallH - 0.01) H.addBox(x, baseY + op.y1, cz, thick, wallH - op.y1, od, color, true);
            if (op.glass) {
                H.addBox(x, baseY + op.y0, cz, thick + 0.04, 0.06, od, '#1e293b', false);
                H.addBox(x, baseY + op.y1 - 0.06, cz, thick + 0.04, 0.06, od, '#1e293b', false);
                H.addGlass(x, baseY + op.y0 + 0.06, cz, 0.06, Math.max(0.1, op.y1 - op.y0 - 0.12), Math.max(0.1, od - 0.04), true, '#7dd3fc');
            }
        }
        cur = Math.max(cur, oz1);
    }
    if (zMax > cur + 0.01) {
        H.addBox(x, baseY, (cur + zMax) * 0.5, thick, wallH, zMax - cur, color, true);
    }
}

function addExteriorTrimBands(H, cx, cz, bw, bd, yBand, col = '#334155') {
    const h = 0.18, t = 0.10;
    H.addBox(cx, yBand, cz - bd * 0.5 - t * 0.5, bw + t * 2, h, t, col, false);
    H.addBox(cx, yBand, cz + bd * 0.5 + t * 0.5, bw + t * 2, h, t, col, false);
    H.addBox(cx - bw * 0.5 - t * 0.5, yBand, cz, t, h, bd, col, false);
    H.addBox(cx + bw * 0.5 + t * 0.5, yBand, cz, t, h, bd, col, false);
}

function addFramedFacadeWindow(H, x, y, z, w, h, d, axis = 'z') {
    const f = 0.08;
    if (axis === 'z') {
        H.addBox(x, y, z, w + f * 2, h + f * 2, d * 0.7, '#1e293b', false);
        H.addGlass(x, y + f, z, w, h, d, false, '#3b6998');
    } else {
        H.addBox(x, y, z, d * 0.7, h + f * 2, w + f * 2, '#1e293b', false);
        H.addGlass(x, y + f, z, d, h, w, false, '#3b6998');
    }
}

function addBedSet(H, cx, y, cz, headAlongX, bedCol, wide = 2.0) {
    // Wall-flush bed with frame, mattress, pillows & headboard
    const len = 2.20;
    const w = headAlongX ? len : wide;
    const d = headAlongX ? wide : len;
    H.addBox(cx, y, cz, w, 0.34, d, '#5c4028', true);
    H.addBox(cx, y + 0.34, cz, w - 0.10, 0.24, d - 0.10, '#f1f5f9', false);
    H.addBox(cx, y + 0.36, cz, w - 0.16, 0.24, d * 0.62, bedCol, false);
    if (headAlongX) {
        const hx = cx + (headAlongX < 0 ? -len * 0.46 : len * 0.46);
        H.addBox(hx, y + 0.34, cz, 0.12, 0.88, wide, '#4a321f', true);
    } else {
        H.addBox(cx, y + 0.34, cz, wide, 0.88, 0.12, '#4a321f', true);
    }
}

/**
 * Exterior Neighbor Estate (`18.0 × 14.0 m`, 2 full stories `y = 5.00..12.42 m`).
 */
export function addExteriorOverwalkHouse(H, cx, cz, bw, bd, faceSignZ, wallCol, roofCol, accentCol, label) {
    const y0 = 5.00;
    const totalH = 7.00;
    H.addBox(cx, y0, cz, bw, totalH, bd, wallCol, true);
    H.addBox(cx, y0 + totalH, cz, bw + 0.56, 0.42, bd + 0.56, roofCol, false);
    addExteriorTrimBands(H, cx, cz, bw, bd, y0 + 3.52);

    const fz = cz + faceSignZ * (bd * 0.5);
    const bz = cz - faceSignZ * (bd * 0.5);
    const pw = bw * 0.82;
    H.addBox(cx, y0, fz + faceSignZ * 0.96, pw, 0.14, 1.90, '#9a714c', true);
    H.addBox(cx, y0 + 3.20, fz + faceSignZ * 1.06, pw + 0.24, 0.16, 2.10, roofCol, false);
    for (const px of [-pw * 0.46, -pw * 0.16, pw * 0.16, pw * 0.46]) {
        H.addBox(cx + px, y0 + 0.14, fz + faceSignZ * 1.80, 0.16, 3.06, 0.16, '#5c4028', false);
    }
    H.addBox(cx, y0 + 0.14, fz + faceSignZ * 0.05, 1.50, 2.40, 0.08, '#78350f', false);
    for (const wx of [-bw * 0.30, bw * 0.30]) {
        addFramedFacadeWindow(H, cx + wx, y0 + 0.95, fz + faceSignZ * 0.05, 3.4, 1.70, 0.08, 'z');
        addFramedFacadeWindow(H, cx + wx, y0 + 4.45, fz + faceSignZ * 0.05, 3.4, 1.70, 0.08, 'z');
        addFramedFacadeWindow(H, cx + wx, y0 + 0.95, bz - faceSignZ * 0.05, 3.2, 1.65, 0.08, 'z');
        addFramedFacadeWindow(H, cx + wx, y0 + 4.45, bz - faceSignZ * 0.05, 3.2, 1.65, 0.08, 'z');
    }
    addFramedFacadeWindow(H, cx, y0 + 4.45, fz + faceSignZ * 0.05, 2.8, 1.70, 0.08, 'z');
    for (const sx of [-1, 1]) {
        const wxSide = cx + sx * (bw * 0.5 + 0.05);
        for (const wz of [-bd * 0.24, bd * 0.24]) {
            addFramedFacadeWindow(H, wxSide, y0 + 1.05, cz + wz, 2.5, 1.55, 0.08, 'x');
            addFramedFacadeWindow(H, wxSide, y0 + 4.45, cz + wz, 2.5, 1.55, 0.08, 'x');
        }
    }
    if (label) {
        H.addSign(cx, y0 + 6.45, fz + faceSignZ * 0.14, 6.0, 0.58, 0, faceSignZ, label, `${bw.toFixed(1)} × ${bd.toFixed(1)} m (${Math.round(bw * bd * 2)} m² • 2-STORY)`, accentCol);
    }
}

/**
 * Full 1:1 Walk-In 18.0 × 14.0 m 2-Story Overwalk House (`sZ = -1` for N2, `sZ = +1` for S2).
 * World depth mapper: `zOf(d) = sZ * (11.70 + d)` for `d ∈ [0, 14.00]` (`d = 0` = Commons Front, `d = 14` = Outer Overwalk Back).
 */
export function addWalkInOverwalkHouse(H, sZ, label, bayCode, accentCol, houseKey = 'houseN2') {
    const bw = 18.0, bd = 14.0, hw = 9.0;
    const faceDir = -sZ; // points toward central Commons (`z = 0`)
    const zOf = (d) => sZ * (11.70 + d);
    const zSpan = (d0, d1) => ({ mid: zOf((d0 + d1) * 0.5), len: Math.abs(d1 - d0) });

    const y1 = 5.00;
    const h1 = 3.42;          // Floor 1 clear height (`5.00 -> 8.42`)
    const y2 = 8.64;          // Floor 2 deck top (`8.42 -> 8.64` structural slab)
    const h2 = 3.36;          // Floor 2 clear height (`8.64 -> 12.00`)
    const wallT = 0.24;
    const intT = 0.14;
    const extCol = '#d8cfc0';
    const intCol = '#e2dbd0';

    // =========================================================================
    // A & B. OPEN 18 m WIDE 2-CAR PRIVATE GARAGE BAY + SEALED SWITCHBACK STAIR
    //        Routed to `garage_interior` so it culls cleanly when upstairs!
    // =========================================================================
    H.withZone('garage_interior', () => {
    // Side party walls stop flush at rear bay wall (`d = 0..13.90`, `|z| = 11.70..25.60`)
    const baySpan = zSpan(0.00, 13.90);
    for (const sx of [-1, 1]) {
        H.addBox(sx * hw, 0.32, baySpan.mid, 0.32, 4.44, baySpan.len, '#64748b', true);
    }
    // Flush Rear Garage Bay Wall (`d = 13.78`, `|z| = 25.48`) continuous with the back of the
    // switchback stair shaft — eliminates dead empty space behind the stairs (`HOUSE-06`)!
    H.addBox(0, 0.32, zOf(13.78), bw + 0.32, 4.44, 0.24, '#64748b', true);

    H.addBox(0, 3.56, zOf(0), bw + 0.32, 1.20, 0.34, '#475569', true);
    H.addBox(0, 3.48, zOf(0) + faceDir * 0.16, bw - 0.8, 0.08, 0.06, '#34d399', false, { emissive: '#10b981', emissiveIntensity: 1.0 });
    H.addSign(0, 4.18, zOf(0) + faceDir * 0.20, 6.8, 0.58, 0, faceDir, `${bayCode} • OPEN 2-CAR PRIVATE BAY`, 'STAIRS CLIMB INTO FULL 2-STORY 18 × 14 m ESTATE', '#34d399');

    // Epoxy bay mat (+5 mm above garage slab -> zero z-fighting) + 2 EVs + Hoverbike + Workbench flush to rear wall
    H.addBox(-2.0, 0.325, zOf(7.2), 11.4, 0.020, 12.2, '#1e3a5f', false);
    H.addBox(-2.0, 0.348, zOf(1.1), 11.2, 0.010, 0.10, '#34d399', false, { emissive: '#10b981', emissiveIntensity: 0.55 });
    for (const [vx, col] of [[-5.6, '#38bdf8'], [-1.8, '#e2e8f0']]) {
        H.addBox(vx, 0.46, zOf(5.0), 1.92, 0.68, 4.30, col, true);
        H.addBox(vx, 1.14, zOf(5.0), 1.58, 0.48, 2.15, '#0f172a', false);
    }
    H.addBox(-5.6, 0.35, zOf(10.8), 1.8, 0.04, 2.8, '#0f172a', false);
    H.addBox(-5.6, 0.72, zOf(10.8), 0.70, 0.42, 2.1, '#f59e0b', true);
    H.addBox(-1.2, 0.35, zOf(13.24), 4.2, 0.92, 0.76, '#475569', true);
    H.addBox(-1.2, 1.27, zOf(13.24), 4.3, 0.06, 0.82, '#9a714c', false);
    H.addBox(-hw + 0.34, 1.10, zOf(5.0), 0.24, 0.82, 0.44, '#0f172a', true);
    H.addBox(-hw + 0.48, 1.55, zOf(5.0), 0.04, 0.22, 0.22, '#34d399', false, { emissive: '#10b981', emissiveIntensity: 1.4 });

    // Flight A: 12 smooth `0.195 m` risers (`d = 8.80 -> 12.16`, `y = 0.32 -> 2.66`, `x = +5.08..+6.78`)
    for (let s = 0; s < 12; s++) {
        const topY = 0.32 + (s + 1) * 0.195;
        H.addBox(5.93, 0.32, zOf(8.94 + s * 0.28), 1.70, topY - 0.32, 0.28, '#d6cfc2', true);
    }
    H.addGuardrailPath([
        [5.04, 0.32, zOf(8.80)],
        [5.04, 2.66, zOf(12.16)],
        [5.04, 2.66, zOf(13.66)]
    ], 2.66, 0.98, true);

    // Solid Mid-Landing (`d = 12.16..13.66`) + Masonry Base (flush to rear bay wall `d = 13.78`!)
    const midL = zSpan(12.16, 13.66);
    H.addBox(6.88, 2.42, midL.mid, 3.76, 0.24, midL.len, '#e5ded0', true);
    H.addBox(6.88, 0.32, midL.mid, 3.72, 2.10, midL.len - 0.04, '#64748b', true);

    // Center Divider Wall between Flight A (`5.08..6.78`) and Flight B (`6.94..8.76`) up to Floor 1 (`y = 5.00`)
    const flt = zSpan(8.80, 12.16);
    H.addBox(6.86, 0.32, flt.mid, 0.16, 4.68, flt.len, '#64748b', true);

    // Flight B (`d = 12.16 -> 8.80`, `y = 2.66 -> 5.00`) + Solid Masonry Enclosure underneath (`INT-02`)!
    H.addBox(7.85, 0.32, flt.mid, 1.82, 2.10, flt.len, '#64748b', true);
    for (let s = 0; s < 12; s++) {
        const topY = 2.66 + (s + 1) * 0.195;
        H.addBox(7.85, 2.42, zOf(12.02 - s * 0.28), 1.82, topY - 2.42, 0.28, '#d6cfc2', true);
    }
    H.addPointLight(6.0, 4.1, zOf(10.6), 0xfde68a, 0.42, 11);
    });

    // =========================================================================
    // C1. EXTERIOR SHELL (F1 + F2 CUTOUT EXTERIOR WALLS, ROOF, PORCH & SIGNAGE)
    //     Routed to `${houseKey}_shell` (hidden while deep inside garage!)
    // =========================================================================
    const fullZ = zSpan(0.00, 14.00);
    H.withZone(`${houseKey}_shell`, () => {
    // Floor 1 Exterior Walls with REAL CUTOUT WINDOWS & WIDE 2.2 m FRONT DOORWAY (`HOUSE-04`)!
    addCutoutWallX(H, -hw, hw, zOf(0.12), y1, h1, wallT, extCol, [
        { x0: -7.2, x1: -3.2, y0: 0.90, y1: 2.55, glass: true },
        { x0: -1.1, x1:  1.1, y0: 0.00, y1: 2.45, glass: false },
        { x0:  5.2, x1:  8.0, y0: 0.90, y1: 2.55, glass: true }
    ]);
    addCutoutWallX(H, -hw, hw, zOf(13.88), y1, h1, wallT, extCol, [
        { x0: -6.8, x1: -3.4, y0: 1.05, y1: 2.50, glass: true },
        { x0: -2.0, x1:  0.1, y0: 0.90, y1: 2.55, glass: true },
        { x0:  1.8, x1:  3.6, y0: 1.25, y1: 2.45, glass: true }
    ]);
    addCutoutWallZ(H, zOf(0.24), zOf(13.76), -hw + 0.12, y1, h1, wallT, extCol, [
        { z0: zOf(1.8), z1: zOf(5.2), y0: 0.90, y1: 2.55, glass: true },
        { z0: zOf(8.6), z1: zOf(11.8), y0: 1.05, y1: 2.50, glass: true }
    ]);
    addCutoutWallZ(H, zOf(0.24), zOf(13.76),  hw - 0.12, y1, h1, wallT, extCol, [
        { z0: zOf(1.6), z1: zOf(4.6), y0: 0.90, y1: 2.55, glass: true }
    ]);

    // Floor 2 Exterior Walls with REAL CUTOUT WINDOWS on all 4 facades (`HOUSE-04`)!
    addCutoutWallX(H, -hw, hw, zOf(0.12), y2, h2, wallT, extCol, [
        { x0: -7.2, x1: -3.2, y0: 0.90, y1: 2.50, glass: true },
        { x0: -0.6, x1:  2.0, y0: 0.90, y1: 2.50, glass: true },
        { x0:  5.2, x1:  8.0, y0: 0.90, y1: 2.50, glass: true }
    ]);
    addCutoutWallX(H, -hw, hw, zOf(13.88), y2, h2, wallT, extCol, [
        { x0: -7.0, x1: -3.2, y0: 0.90, y1: 2.50, glass: true },
        { x0:  0.0, x1:  2.2, y0: 1.25, y1: 2.45, glass: true },
        { x0:  4.8, x1:  7.8, y0: 0.90, y1: 2.50, glass: true }
    ]);
    addCutoutWallZ(H, zOf(0.24), zOf(13.76), -hw + 0.12, y2, h2, wallT, extCol, [
        { z0: zOf(2.0), z1: zOf(5.2), y0: 0.90, y1: 2.50, glass: true },
        { z0: zOf(9.0), z1: zOf(12.0), y0: 0.90, y1: 2.50, glass: true }
    ]);
    addCutoutWallZ(H, zOf(0.24), zOf(13.76),  hw - 0.12, y2, h2, wallT, extCol, [
        { z0: zOf(1.6), z1: zOf(4.6), y0: 0.90, y1: 2.50, glass: true },
        { z0: zOf(9.8), z1: zOf(12.6), y0: 0.90, y1: 2.50, glass: true }
    ]);

    // Solid Roof Deck + Parapet Overhang + Exterior Floor-Line Trim Bands + Cedar Porch
    H.addBox(0, 12.00, fullZ.mid, bw + 0.56, 0.42, bd + 0.56, '#475569', true);
    addExteriorTrimBands(H, 0, fullZ.mid, bw, bd, 8.44);
    const pw = bw * 0.82;
    H.addBox(0, y1, zOf(0) + faceDir * 1.09, pw, 0.14, 1.90, '#9a714c', true);
    H.addBox(0, y1 + 3.20, zOf(0) + faceDir * 1.15, pw + 0.24, 0.16, 2.10, '#475569', false);
    for (const px of [-pw * 0.46, -pw * 0.16, pw * 0.16, pw * 0.46]) {
        H.addBox(px, y1 + 0.14, zOf(0) + faceDir * 1.92, 0.16, 3.06, 0.16, '#5c4028', false);
    }
    H.addSign(0, y1 + 6.45, zOf(0) + faceDir * 0.14, 7.2, 0.58, 0, faceDir, label, '2-STORY 18 × 14 m (504 m²) • 6 F1 ROOMS + 5 F2 SUITES', accentCol);
    });

    // =========================================================================
    // C2. FLOOR 1 INTERIOR (`${houseKey}_f1_interior`) — 6 PARTITIONED ROOMS + F1->F2 STAIR!
    // =========================================================================
    H.withZone(`${houseKey}_f1_interior`, () => {
    // Unified Floor 1 Garage-Stairwell Drywall Pony Wall (`y = 5.00..6.00`) + Continuous Walnut Cap (`INT-02`):
    // Rises seamlessly from the Center Divider Wall (`x = 6.86`), turns 90° across the open stair edge
    // (`d = 8.80`), and terminates flush into the solid Half-Bath wall at `d = 9.33` (ZERO redundant rail along solid wall!).
    const ponyH = 1.00;
    const capH = 0.06;
    const ponyDiv = zSpan(8.73, 12.16);
    H.addBox(6.86, y1, ponyDiv.mid, 0.16, ponyH, ponyDiv.len, intCol, true);
    H.addBox(6.86, y1 + ponyH, zSpan(8.71, 12.17).mid, 0.20, capH, 12.17 - 8.71, '#78350f', false);
    // Front pony leg (`x = 4.95..6.78` at `d = 8.80`, zero corner overlap on wall OR wood cap!)
    H.addBox((4.95 + 6.78) * 0.5, y1, zOf(8.80), 6.78 - 4.95, ponyH, intT, intCol, true);
    H.addBox((4.97 + 6.76) * 0.5, y1 + ponyH, zOf(8.80), 6.76 - 4.97, capH, intT + 0.04, '#78350f', false);
    // Short West pony return (`x = 4.88`, `d = 8.73..9.33`, meeting the solid Half-Bath wall flush!)
    const ponyWest = zSpan(8.73, 9.33);
    H.addBox(4.88, y1, ponyWest.mid, intT, ponyH, ponyWest.len, intCol, true);
    H.addBox(4.88, y1 + ponyH, zSpan(8.71, 9.33).mid, intT + 0.04, capH, 9.33 - 8.71, '#78350f', false);

    // Distinct Room Floorings (+15 mm above Level 2 deck -> ZERO z-fighting!)
    const f1West = zSpan(0.24, 8.40);
    H.addBox((-8.76 + 4.40) * 0.5, y1 + 0.015, f1West.mid, 13.16, 0.016, f1West.len, '#8d6748', false);
    const f1Din = zSpan(8.40, 13.76);
    H.addBox((-2.60 + 0.60) * 0.5, y1 + 0.015, f1Din.mid, 3.20, 0.016, f1Din.len, '#8d6748', false);
    const f1Study = zSpan(0.24, 5.80);
    H.addBox((4.40 + 8.76) * 0.5, y1 + 0.015, f1Study.mid, 4.36, 0.016, f1Study.len, '#8d6748', false);
    H.addBox((-8.76 + (-2.60)) * 0.5, y1 + 0.015, f1Din.mid, 6.16, 0.016, f1Din.len, '#b8b3aa', false);
    const f1Bath = zSpan(9.40, 13.76);
    H.addBox((0.60 + 4.88) * 0.5, y1 + 0.015, f1Bath.mid, 4.28, 0.016, f1Bath.len, '#cbd5e1', false);
    const f1Mud = zSpan(5.80, 8.76);
    H.addBox((4.40 + 8.76) * 0.5, y1 + 0.015, f1Mud.mid, 4.36, 0.016, f1Mud.len, '#b8b3aa', false);
    const f1Hall = zSpan(8.40, 9.40);
    H.addBox((0.60 + 4.40) * 0.5, y1 + 0.015, f1Hall.mid, 3.80, 0.016, f1Hall.len, '#8d6748', false);
    const f1HallE = zSpan(8.76, 9.40);
    H.addBox((4.40 + 4.88) * 0.5, y1 + 0.015, f1HallE.mid, 0.48, 0.016, f1HallE.len, '#8d6748', false);

    // Floor 1 Real Interior Partition Walls (`HOUSE-01` & `HOUSE-05` — FLUSH outer-to-outer corners, ZERO notches!):
    addCutoutWallZ(H, zOf(0.24), zOf(6.80), -1.60, y1, h1, intT, intCol, [
        { z0: zOf(1.80), z1: zOf(4.60), y0: 0, y1: 2.55, glass: false }
    ]);
    addCutoutWallX(H, -8.76, -4.80, zOf(6.80), y1, h1, intT, intCol, []);
    addCutoutWallZ(H, zOf(0.24), zOf(7.01), 4.40, y1, h1, intT, intCol, []);
    addCutoutWallX(H, 4.47, 8.76, zOf(5.80), y1, h1, intT, intCol, [
        { x0: 5.40, x1: 6.80, y0: 0, y1: 2.35, glass: false }
    ]);
    // Half-Bath: Front wall spans outer-to-outer (`0.53..4.95`), West & East walls butt cleanly at `d = 9.47` -> ZERO corner notches!
    addCutoutWallX(H, 0.53, 4.95, zOf(9.40), y1, h1, intT, intCol, [
        { x0: 2.10, x1: 3.35, y0: 0, y1: 2.30, glass: false }
    ]);
    addCutoutWallZ(H, zOf(9.47), zOf(13.76), 0.60, y1, h1, intT, intCol, []);
    addCutoutWallZ(H, zOf(9.47), zOf(13.76), 4.88, y1, h1, intT, intCol, []);

    // Floor 1 Furnishings (100% Wall-Flush, Wide >= 1.4 m Circulation Aisles):
    H.addBox(-5.2, y1 + 0.034, zOf(3.6), 4.6, 0.014, 3.4, '#2e4057', false);
    H.addBox(-7.8, y1 + 0.034, zOf(3.6), 1.0, 0.80, 3.8, '#3b4252', true);
    H.addBox(-5.2, y1 + 0.034, zOf(5.7), 2.8, 0.80, 0.95, '#3b4252', true);
    H.addBox(-5.2, y1 + 0.034, zOf(3.6), 1.2, 0.44, 1.8, '#7c5838', true);
    H.addBox(-2.1, y1 + 0.034, zOf(0.85), 0.65, 0.68, 0.95, '#5c4028', true);
    H.addBox(-5.6, y1 + 0.034, zOf(13.30), 6.0, 0.90, 0.82, '#3b4252', true);
    H.addBox(-5.6, y1 + 0.934, zOf(13.30), 6.1, 0.06, 0.88, '#e2e8f0', false);
    H.addBox(-8.2, y1 + 0.034, zOf(13.15), 0.95, 2.20, 0.95, '#94a3b8', true);
    H.addBox(-5.6, y1 + 0.034, zOf(10.4), 4.0, 0.90, 1.15, '#2e3846', true);
    H.addBox(-5.6, y1 + 0.934, zOf(10.4), 4.1, 0.06, 1.22, '#e2e8f0', false);
    H.addBox(-1.1, y1 + 0.034, zOf(10.6), 1.5, 0.78, 3.0, '#78350f', true);
    H.addBox(6.8, y1 + 0.034, zOf(2.4), 2.0, 0.78, 0.95, '#78350f', true);
    H.addBox(4.78, y1 + 0.034, zOf(2.8), 0.44, 2.20, 3.2, '#5c4028', true);
    H.addBox(1.12, y1 + 0.034, zOf(11.6), 0.70, 0.86, 2.2, '#f1f5f9', true);
    H.addBox(0.74, y1 + 1.10, zOf(11.6), 0.06, 1.05, 1.8, '#93c5fd', false);
    H.addBox(4.25, y1 + 0.034, zOf(12.9), 0.56, 0.48, 0.74, '#f8fafc', true);
    H.addBox(4.25, y1 + 0.48, zOf(13.4), 0.52, 0.42, 0.26, '#f8fafc', true);
    H.addBox(7.80, y1 + 0.034, zOf(6.18), 1.60, 0.48, 0.48, '#78350f', true);

    // Grand Floor 1 -> Floor 2 Straight Gallery Staircase (19 smooth `0.1916 m` risers, sealed under-stair!)
    for (let s = 0; s < 19; s++) {
        const topY = y1 + (s + 1) * ((y2 - y1) / 19);
        const treadD = 0.29;
        H.addBox(3.40, y1, zOf(1.50 + (s + 0.5) * treadD), 1.84, topY - y1, treadD, '#9a714c', true);
    }
    H.addGuardrailPath([
        [2.44, y1, zOf(1.50)],
        [2.44, y2, zOf(7.01)]
    ], y2, 1.00, true);

    // Single lean Floor 1 warm central light (culled automatically when outside zone -> PERF-03!)
    H.addPointLight(-1.5, y1 + 3.10, zOf(6.8), 0xfef3c7, 0.46, 20);
    });

    // =========================================================================
    // F. FLOOR 2 INTERIOR (`${houseKey}_f2_interior`) — SLAB + 4 SEALED BEDROOMS + FULL BATH!
    // =========================================================================
    H.withZone(`${houseKey}_f2_interior`, () => {
    H.addBox((-hw + 2.40) * 0.5, 8.42, fullZ.mid, 11.40, 0.22, fullZ.len, '#d6cfc2', true);
    H.addBox((4.36 + hw) * 0.5,  8.42, fullZ.mid,  4.64, 0.22, fullZ.len, '#d6cfc2', true);
    const frontStrip = zSpan(0.00, 1.46);
    H.addBox(3.38, 8.42, frontStrip.mid, 1.96, 0.22, frontStrip.len, '#d6cfc2', true);
    const rearStrip = zSpan(7.01, 14.00);
    H.addBox(3.38, 8.42, rearStrip.mid, 1.96, 0.22, rearStrip.len, '#d6cfc2', true);

    H.addGuardrailPath([
        [2.44, zOf(7.01)], [2.44, zOf(1.42)], [4.38, zOf(1.42)]
    ], y2, 1.00, true);

    // Floor 2 Room Flooring (+15 mm above slab): Hardwood everywhere + Tile in Full Bath!
    H.addBox((-8.76 + (-1.40)) * 0.5, y2 + 0.015, zSpan(0.24, 13.76).mid, 7.36, 0.016, 13.52, '#8d6748', false);
    H.addBox((-1.40 + 2.36) * 0.5,    y2 + 0.015, zSpan(0.24, 9.50).mid,  3.76, 0.016,  9.26, '#8d6748', false);
    H.addBox((2.36 + 4.40) * 0.5,     y2 + 0.015, zSpan(7.01, 9.50).mid,  2.04, 0.016,  2.49, '#8d6748', false);
    H.addBox((4.40 + 8.76) * 0.5,     y2 + 0.015, zSpan(0.24, 13.76).mid, 4.36, 0.016, 13.52, '#8d6748', false);
    H.addBox((3.60 + 4.40) * 0.5,     y2 + 0.015, zSpan(9.50, 13.76).mid, 0.80, 0.016,  4.26, '#8d6748', false);
    H.addBox((-1.40 + 3.60) * 0.5,    y2 + 0.015, zSpan(9.50, 13.76).mid, 5.00, 0.016,  4.26, '#cbd5e1', false);

    // Floor 2 Real Sealed Suite Partitions (`HOUSE-01` & `HOUSE-05` — ZERO unsealed corners or notches!):
    addCutoutWallZ(H, zOf(0.24), zOf(13.76), -1.40, y2, h2, intT, intCol, [
        { z0: zOf(5.20), z1: zOf(6.60), y0: 0, y1: 2.35, glass: false },
        { z0: zOf(7.90), z1: zOf(9.30), y0: 0, y1: 2.35, glass: false }
    ]);
    addCutoutWallX(H, -8.76, -1.47, zOf(7.40), y2, h2, intT, intCol, []);
    addCutoutWallX(H, -1.33, 3.53, zOf(9.50), y2, h2, intT, intCol, [
        { x0: 0.50, x1: 1.75, y0: 0, y1: 2.30, glass: false }
    ]);
    // Sealed Bathroom/Bedroom-3 shared wall extended flush to Bedroom 3's front wall (`d = 8.53..13.76`) -> ZERO gap!
    addCutoutWallZ(H, zOf(8.53), zOf(13.76), 3.60, y2, h2, intT, intCol, []);
    addCutoutWallZ(H, zOf(0.24), zOf(6.95), 4.40, y2, h2, intT, intCol, []);
    addCutoutWallX(H, 4.47, 8.76, zOf(6.20), y2, h2, intT, intCol, [
        { x0: 5.30, x1: 6.60, y0: 0, y1: 2.35, glass: false }
    ]);
    addCutoutWallX(H, 3.67, 8.76, zOf(8.60), y2, h2, intT, intCol, [
        { x0: 5.00, x1: 6.30, y0: 0, y1: 2.35, glass: false }
    ]);

    // Floor 2 Furnishings + Bright Plastered Ceiling Liner
    addBedSet(H, -7.45, y2 + 0.034, zOf(3.6), -1, '#1d4ed8', 2.2);
    H.addBox(-5.2, y2 + 0.034, zOf(3.6), 3.2, 0.014, 3.2, '#2e4057', false);
    H.addBox(-2.0, y2 + 0.034, zOf(2.4), 0.60, 0.90, 2.2, '#6b4c32', true);
    H.addBox(-4.8, y2 + 0.034, zOf(6.9), 2.8, 2.20, 0.64, '#5a3e28', true);
    addBedSet(H, -7.45, y2 + 0.034, zOf(10.8), -1, '#047857', 1.9);
    H.addBox(-5.0, y2 + 0.034, zOf(10.8), 2.6, 0.014, 2.6, '#2d4a3e', false);
    H.addBox(-2.8, y2 + 0.034, zOf(13.34), 2.2, 2.15, 0.60, '#5a3e28', true);
    H.addBox(2.55, y2 + 0.034, zOf(12.2), 1.65, 0.62, 2.20, '#f8fafc', true);
    H.addBox(2.55, y2 + 0.56, zOf(12.2), 1.35, 0.12, 1.85, '#38bdf8', false);
    H.addBox(-0.88, y2 + 0.034, zOf(11.8), 0.72, 0.88, 2.60, '#e2e8f0', true);
    H.addBox(-1.24, y2 + 1.10, zOf(11.8), 0.06, 1.05, 2.20, '#93c5fd', false);
    H.addBox(0.80, y2 + 0.034, zOf(13.1), 0.56, 0.48, 0.74, '#f8fafc', true);
    addBedSet(H, 7.45, y2 + 0.034, zOf(11.4), 1, '#b45309', 1.8);
    addBedSet(H, 7.45, y2 + 0.034, zOf(3.0), 1, '#6d28d9', 1.8);
    H.addBox(0.5, y2 + 0.034, zOf(0.85), 2.4, 0.52, 0.76, '#3b4252', true);
    H.addBox(0.5, y2 + 0.034, zOf(2.4), 2.4, 0.014, 2.0, '#2e4057', false);
    H.addBox(0, 11.96, fullZ.mid, bw - wallT * 2, 0.04, bd - wallT * 2, '#dcd6cc', false);

    // Single lean Floor 2 warm central light (culled automatically when outside zone -> PERF-03!)
    H.addPointLight(-0.5, y2 + 3.05, zOf(6.8), 0xfef3c7, 0.46, 20);
    });
}
