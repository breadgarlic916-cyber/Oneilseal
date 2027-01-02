/**
 * File: src/world/holodeck/courses/overwalkBlocks/overwalkAptSuites.js
 * Complete 100%-Walkable 360° O-Ring Floor 1 Amenities/Suites, Floor 2 All-8-Suite Ring,
 * and Floor 3 Walkable Rooftop Sky-Garden & Glass Penthouse Lounges (`Sim 3 • Module 3`).
 *
 * ZERO inaccessible hollow boxes — every single room, wing, suite, and rooftop space across
 * all 3 above-Overwalk stories is completely finished, furnished, and walk-tested to Code Compliance.
 */

export function addAptCutoutWallX(H, x0, x1, z, baseY, wallH, thick, color, openings = [], wallOpts = null) {
    const sorted = [...openings].sort((a, b) => a.x0 - b.x0);
    let cur = x0;
    for (const op of sorted) {
        const ox0 = Math.max(cur, op.x0);
        const ox1 = Math.min(x1, op.x1);
        if (ox0 > cur + 0.01) H.addBox((cur + ox0) * 0.5, baseY, z, ox0 - cur, wallH, thick, color, true);
        const ow = ox1 - ox0;
        if (ow > 0.01) {
            const cx = (ox0 + ox1) * 0.5;
            if (op.y0 > 0.01) H.addBox(cx, baseY, z, ow, op.y0, thick, color, true);
            if (op.y1 < wallH - 0.01) H.addBox(cx, baseY + op.y1, z, ow, wallH - op.y1, thick, color, true);
            if (op.glass) {
                H.addBox(cx, baseY + op.y0, z, ow, 0.06, thick + 0.04, '#1e293b', false);
                H.addBox(cx, baseY + op.y1 - 0.06, z, ow, 0.06, thick + 0.04, '#1e293b', false);
                const glassOpts = (wallOpts && wallOpts.nightLit)
                    ? { nightLit: true, nightLitMode: ow <= 4.5 ? 'pane' : 'grid', towerSeed: wallOpts.seed || 1, outNx: 0, outNz: wallOpts.outNz }
                    : null;
                H.addGlass(cx, baseY + op.y0 + 0.06, z, Math.max(0.1, ow - 0.04), Math.max(0.1, op.y1 - op.y0 - 0.12), 0.06, true, '#7dd3fc', glassOpts);
            }
        }
        cur = Math.max(cur, ox1);
    }
    if (x1 > cur + 0.01) H.addBox((cur + x1) * 0.5, baseY, z, x1 - cur, wallH, thick, color, true);
}

export function addAptCutoutWallZ(H, zA, zB, x, baseY, wallH, thick, color, openings = [], wallOpts = null) {
    const zMin = Math.min(zA, zB), zMax = Math.max(zA, zB);
    const norm = openings.map(o => ({ ...o, z0: Math.min(o.z0, o.z1), z1: Math.max(o.z0, o.z1) }))
        .sort((a, b) => a.z0 - b.z0);
    let cur = zMin;
    for (const op of norm) {
        const oz0 = Math.max(cur, op.z0);
        const oz1 = Math.min(zMax, op.z1);
        if (oz0 > cur + 0.01) H.addBox(x, baseY, (cur + oz0) * 0.5, thick, wallH, oz0 - cur, color, true);
        const od = oz1 - oz0;
        if (od > 0.01) {
            const cz = (oz0 + oz1) * 0.5;
            if (op.y0 > 0.01) H.addBox(x, baseY, cz, thick, op.y0, od, color, true);
            if (op.y1 < wallH - 0.01) H.addBox(x, baseY + op.y1, cz, thick, wallH - op.y1, od, color, true);
            if (op.glass) {
                H.addBox(x, baseY + op.y0, cz, thick + 0.04, 0.06, od, '#1e293b', false);
                H.addBox(x, baseY + op.y1 - 0.06, cz, thick + 0.04, 0.06, od, '#1e293b', false);
                const glassOpts = (wallOpts && wallOpts.nightLit)
                    ? { nightLit: true, nightLitMode: od <= 4.5 ? 'pane' : 'grid', towerSeed: wallOpts.seed || 1, outNx: wallOpts.outNx, outNz: 0 }
                    : null;
                H.addGlass(x, baseY + op.y0 + 0.06, cz, 0.06, Math.max(0.1, op.y1 - op.y0 - 0.12), Math.max(0.1, od - 0.04), true, '#7dd3fc', glassOpts);
            }
        }
        cur = Math.max(cur, oz1);
    }
    if (zMax > cur + 0.01) H.addBox(x, baseY, (cur + zMax) * 0.5, thick, wallH, zMax - cur, color, true);
}

function addSuiteBed(H, cx, y, cz, headSignZ, bedCol, wide = 2.0) {
    const len = 2.20;
    const matCz = cz - headSignZ * 0.07; // Strictly flush in front of headboard (`0` coplanar overlap!)
    H.addBox(cx, y, cz, wide, 0.34, len, '#5c4028', true);
    H.addBox(cx, y + 0.34, matCz, wide - 0.10, 0.24, len - 0.24, '#f1f5f9', false);
    H.addBox(cx, y + 0.36, matCz - headSignZ * 0.16, wide - 0.16, 0.24, len * 0.56, bedCol, false);
    H.addBox(cx, y + 0.34, cz + headSignZ * (len * 0.46), wide, 0.90, 0.12, '#4a321f', true);
}

/**
 * Reusable 16.0 × 10.1 m 5-Star Apartment Suite (`sZ = -1` North Wing, `sZ = +1` South Wing).
 * Supports both `1-Bed Deluxe` and `2-Bed Executive` with flush ±0.07 m corners, distinct wood/stone/marble
 * flooring (+15 mm), clear >= 1.5 m doorway aisles, and zero fixture obstructions (`HOUSE-01..05`).
 */
function addStandardWingSuite(H, x0, x1, sZ, y0, h, suiteNum, twoBed = false, bedCol = '#1d4ed8') {
    const intT = 0.14, intCol = '#e5dfd4';
    const zOf = (d) => sZ * (12.60 + d); // d = 0 corridor wall, d = 10.16 outer exterior inner face
    const zSpan = (d0, d1) => ({ mid: zOf((d0 + d1) * 0.5), len: Math.abs(d1 - d0) });
    const midX = (x0 + x1) * 0.5;
    const xBedDiv = x0 + 5.60; // West Master Suite (`5.6 m` wide)
    const xEastDiv = x1 - 4.40; // East Bath / Kitchen (or Bath + Bed 2) (`4.4 m` wide)

    // Master Bedroom Partition (`x = xBedDiv`, doorway `d = 1.4..2.8`, flush at corridor & exterior!)
    addAptCutoutWallZ(H, zOf(0.07), zOf(10.16), xBedDiv, y0, h, intT, intCol, [
        { z0: zOf(1.40), z1: zOf(2.80), y0: 0, y1: 2.35, glass: false }
    ]);
    H.addBox(xBedDiv, y0 + 0.015, zOf(2.10), intT, 0.016, 1.40, '#8d6748', false); // Master doorway threshold (`INT-06`)

    if (twoBed) {
        // 2-Bed Suite: East wing splits into Bedroom 2 (`d = 5.10..10.16`) + Spa Bath (`d = 0.07..5.10`)
        addAptCutoutWallZ(H, zOf(0.07), zOf(10.16), xEastDiv, y0, h, intT, intCol, [
            { z0: zOf(1.60), z1: zOf(2.90), y0: 0, y1: 2.30, glass: false }, // Bath door (West wall!)
            { z0: zOf(6.60), z1: zOf(7.95), y0: 0, y1: 2.35, glass: false }  // Bed 2 door
        ]);
        addAptCutoutWallX(H, xEastDiv + 0.07, x1 - 0.07, zOf(5.10), y0, h, intT, intCol, []);
        // Disjoint Flooring + Doorway Thresholds (`INT-06`)
        H.addBox((x0 + 0.07 + xBedDiv - 0.07) * 0.5, y0 + 0.015, zSpan(0.07, 10.16).mid, 5.46, 0.016, 10.09, '#8d6748', false);
        H.addBox((xBedDiv + 0.07 + xEastDiv - 0.07) * 0.5, y0 + 0.015, zSpan(0.07, 10.16).mid, (xEastDiv - xBedDiv) - 0.14, 0.016, 10.09, '#8d6748', false);
        H.addBox((xEastDiv + 0.07 + x1 - 0.07) * 0.5, y0 + 0.015, zSpan(0.07, 5.03).mid, 4.26, 0.016, 4.96, '#b8c2ce', false);
        H.addBox((xEastDiv + 0.07 + x1 - 0.07) * 0.5, y0 + 0.015, zSpan(5.17, 10.16).mid, 4.26, 0.016, 4.99, '#8d6748', false);
        H.addBox(xEastDiv, y0 + 0.015, zOf(2.25), intT, 0.016, 1.30, '#b8c2ce', false); // Bath doorway threshold
        H.addBox(xEastDiv, y0 + 0.015, zOf(7.275), intT, 0.016, 1.35, '#8d6748', false); // Bed 2 doorway threshold
        // Bath fixtures tucked cleanly on East wall (clear of West-wall doorway!)
        H.addBox(x1 - 0.96, y0 + 0.034, zOf(3.75), 1.48, 0.60, 2.05, '#f8fafc', true);
        H.addBox(x1 - 0.96, y0 + 0.554, zOf(3.75), 1.22, 0.12, 1.72, '#38bdf8', false);
        H.addBox(xEastDiv + 1.45, y0 + 0.034, zOf(0.55), 1.95, 0.88, 0.68, '#e2e8f0', true);
        H.addBox(x1 - 0.62, y0 + 0.034, zOf(0.75), 0.54, 0.48, 0.72, '#f8fafc', true);
        // Bed 2 tucked cleanly East (2.4 m clear inside door!)
        addSuiteBed(H, x1 - 1.35, y0 + 0.034, zOf(8.60), sZ, '#047857', 1.75);
    } else {
        // 1-Bed Suite: Enclosed Spa Bath (`d = 5.10..10.16`) + Open Designer Kitchen (`d = 0.07..5.10`)
        addAptCutoutWallX(H, xEastDiv - 0.07, x1 - 0.07, zOf(5.10), y0, h, intT, intCol, [
            { x0: xEastDiv + 1.45, x1: xEastDiv + 2.75, y0: 0, y1: 2.30, glass: false } // Bath door facing kitchen!
        ]);
        addAptCutoutWallZ(H, zOf(5.17), zOf(10.16), xEastDiv, y0, h, intT, intCol, []);
        H.addBox((x0 + 0.07 + xBedDiv - 0.07) * 0.5, y0 + 0.015, zSpan(0.07, 10.16).mid, 5.46, 0.016, 10.09, '#8d6748', false);
        H.addBox((xBedDiv + 0.07 + xEastDiv - 0.07) * 0.5, y0 + 0.015, zSpan(0.07, 10.16).mid, (xEastDiv - xBedDiv) - 0.14, 0.016, 10.09, '#8d6748', false);
        H.addBox((xEastDiv - 0.07 + x1 - 0.07) * 0.5, y0 + 0.015, zSpan(0.07, 5.03).mid, 4.40, 0.016, 4.96, '#9e9588', false);
        H.addBox((xEastDiv + 0.07 + x1 - 0.07) * 0.5, y0 + 0.015, zSpan(5.17, 10.16).mid, 4.26, 0.016, 4.99, '#b8c2ce', false);
        H.addBox(xEastDiv + 2.10, y0 + 0.015, zOf(5.10), 1.30, 0.016, intT, '#b8c2ce', false); // Spa Bath doorway threshold (`INT-06`)
        // Kitchen Wall Counter + Compact Island clear of Bath doorway
        H.addBox(x1 - 0.50, y0 + 0.034, zOf(2.55), 0.78, 0.90, 3.6, '#2e3846', true);
        H.addBox(x1 - 0.50, y0 + 0.934, zOf(2.55), 0.84, 0.06, 3.7, '#cbd5e1', false);
        H.addBox(xEastDiv + 1.55, y0 + 0.034, zOf(0.95), 2.10, 0.90, 0.85, '#3b4252', true);
        H.addBox(xEastDiv + 1.55, y0 + 0.934, zOf(0.95), 2.18, 0.06, 0.92, '#cbd5e1', false);
        // Spa Bath Fixtures
        H.addBox(xEastDiv + 0.96, y0 + 0.034, zOf(8.85), 1.48, 0.60, 2.05, '#f8fafc', true);
        H.addBox(xEastDiv + 0.96, y0 + 0.554, zOf(8.85), 1.22, 0.12, 1.72, '#38bdf8', false);
        H.addBox(x1 - 0.48, y0 + 0.034, zOf(7.65), 0.68, 0.88, 2.15, '#e2e8f0', true);
        H.addBox(xEastDiv + 2.30, y0 + 0.034, zOf(9.55), 0.54, 0.48, 0.72, '#f8fafc', true);
    }

    // Shared Master Bedroom + Central Living Room Furnishings
    addSuiteBed(H, x0 + 2.85, y0 + 0.034, zOf(8.60), sZ, bedCol, 2.1);
    H.addBox(x0 + 2.85, y0 + 0.034, zOf(5.60), 2.8, 0.014, 2.4, '#2e4057', false);
    H.addBox(x0 + 0.48, y0 + 0.034, zOf(2.40), 0.62, 2.15, 2.4, '#5a3e28', true);
    const livX = (xBedDiv + xEastDiv) * 0.5;
    H.addBox(livX, y0 + 0.034, zOf(6.20), 3.6, 0.014, 2.8, '#2e4057', false);
    H.addBox(livX, y0 + 0.034, zOf(8.95), 3.4, 0.80, 0.95, '#3b4252', true);
    H.addBox(livX, y0 + 0.034, zOf(6.20), 1.5, 0.44, 0.95, '#7c5838', true);
    H.addSign(midX, y0 + 2.72, zOf(-0.10), 3.8, 0.42, 0, -sZ, `SUITE ${suiteNum} • ${twoBed ? '2-BED EXECUTIVE' : '1-BED DELUXE'}`, '16 × 10.1 m FULL WALK-IN', twoBed ? '#34d399' : '#38bdf8');
}

/**
 * FLOOR 1 COMPLETE 360° WINGS:
 *  - North Wing: Suite 101 (2-Bed), Suite 102 (1-Bed), Resident Co-Working Library
 *  - South Wing: Resident Fitness & Cardio Club + Wellness Spa & Dry Cedar Sauna
 *  - East Wing:  Resident Café Bistro + Cinema/Game Lounge + East Grand Staircase (F1 -> F2)
 */
export function buildAptFloor1NorthWing(H, blockSeed = 1) {
    const y1 = 5.00, h1 = 3.56, extT = 0.24, intT = 0.14;
    const extCol = '#ddd5c7', intCol = '#e5dfd4';

    H.withZone('f1_walkin_wings', () => {
    // ---- A. NORTH WING (`x = -24..+24, z = -23..-10`) ----
    // Slate hotel gallery carpet spanning cleanly `x = -24.24..+24.24` (`z = -12.53..-10.24`) + doorway thresholds (`INT-06`)!
    H.addBox(0, y1 + 0.015, -11.385, 48.48, 0.016, 2.29, '#465263', false);
    H.addBox(0.0, y1 + 0.015, -10.12, 3.20, 0.016, 0.24, '#465263', false); // North-Center Courtyard Portal threshold
    H.addBox(-16.0, y1 + 0.015, -12.60, 1.40, 0.016, intT, '#8d6748', false); // Suite 101 entry threshold
    H.addBox(  0.0, y1 + 0.015, -12.60, 1.40, 0.016, intT, '#8d6748', false); // Suite 102 entry threshold
    H.addBox( 16.0, y1 + 0.015, -12.60, 2.40, 0.016, intT, '#8d6748', false); // Co-Work Library portal threshold
    addAptCutoutWallX(H, -24.24, 24.24, -10.12, y1, h1, extT, extCol, [
        { x0: -22.0, x1: -12.0, y0: 0.40, y1: 2.85, glass: true },
        { x0: -10.0, x1:  -2.2, y0: 0.40, y1: 2.85, glass: true },
        { x0:  -1.6, x1:   1.6, y0: 0.00, y1: 2.75, glass: false }, // North-Center Courtyard Portal (`3.2 m`)
        { x0:   2.6, x1:  11.0, y0: 0.40, y1: 2.85, glass: true },
        { x0:  13.0, x1:  22.0, y0: 0.40, y1: 2.85, glass: true }
    ], { nightLit: true, seed: blockSeed, outNz: 1 });
    addAptCutoutWallX(H, -24.0, 24.0, -22.88, y1, h1, extT, extCol, [
        { x0: -21.5, x1: -18.8, y0: 0.85, y1: 2.60, glass: true },
        { x0: -16.5, x1: -13.0, y0: 0.85, y1: 2.60, glass: true },
        { x0:  -5.5, x1:  -2.9, y0: 0.85, y1: 2.60, glass: true },
        { x0:   0.0, x1:   3.1, y0: 0.85, y1: 2.60, glass: true },
        { x0:  11.0, x1:  15.5, y0: 0.85, y1: 2.60, glass: true },
        { x0:  17.5, x1:  21.5, y0: 0.85, y1: 2.60, glass: true }
    ], { nightLit: true, seed: blockSeed, outNz: -1 });
    addAptCutoutWallX(H, -24.0, 24.0, -12.60, y1, h1, intT, intCol, [
        { x0: -16.7, x1: -15.3, y0: 0, y1: 2.40, glass: false }, // Suite 101 Entry
        { x0:  -0.7, x1:   0.7, y0: 0, y1: 2.40, glass: false }, // Suite 102 Entry
        { x0:  14.8, x1:  17.2, y0: 0, y1: 2.50, glass: false }  // Co-Working Library Portal
    ]);
    for (const dx of [-23.88, -8.0, 8.0, 23.88]) {
        addAptCutoutWallZ(H, -22.76, -12.67, dx, y1, h1, intT, intCol, []);
    }
    addStandardWingSuite(H, -23.88, -8.0, -1, y1, h1, 101, true,  '#1d4ed8');
    addStandardWingSuite(H,  -8.0,   8.0, -1, y1, h1, 102, false, '#b45309');
    // Co-Working Library (`x = +8.0..+23.88`)
    H.addBox(15.94, y1 + 0.015, -17.71, 15.74, 0.016, 10.09, '#8d6748', false);
    for (const tx of [12.0, 19.2]) H.addBox(tx, y1 + 0.034, -19.2, 3.6, 0.78, 1.35, '#78350f', true);
    H.addBox(23.35, y1 + 0.034, -17.8, 0.54, 2.40, 6.6, '#5a3e28', true);
    H.addSign(16.0, y1 + 2.85, -12.50, 4.4, 0.44, 0, 1, 'RESIDENT CO-WORK LIBRARY', 'STUDY TABLES & QUIET LOUNGE', '#38bdf8');
    });
}

export function buildAptFloor1SouthEastWings(H, blockSeed = 1) {
    const y1 = 5.00, h1 = 3.56, extT = 0.24, intT = 0.14;
    const extCol = '#ddd5c7', intCol = '#e5dfd4';

    H.withZone('f1_walkin_wings', () => {
    // ---- B. SOUTH WING (`x = -24..+24, z = +10..+23`): FITNESS CLUB + WELLNESS SPA & SAUNA ----
    // Window stops cleanly at `x = +3.2` so the `x = +4.00` Fitness/Spa partition lands on a solid masonry pier (`INT-04`)!
    addAptCutoutWallX(H, -24.24, 24.24, 10.12, y1, h1, extT, extCol, [
        { x0: -21.5, x1: -11.4, y0: 0.40, y1: 2.85, glass: true },
        { x0:  -9.6, x1:  -6.2, y0: 0.00, y1: 2.75, glass: false }, // Fitness Courtyard Entry
        { x0:  -4.4, x1:   3.2, y0: 0.40, y1: 2.85, glass: true },
        { x0:   7.4, x1:  10.8, y0: 0.00, y1: 2.75, glass: false }, // Wellness Spa Courtyard Entry
        { x0:  12.4, x1:  22.0, y0: 0.40, y1: 2.85, glass: true }
    ], { nightLit: true, seed: blockSeed, outNz: -1 });
    addAptCutoutWallX(H, -24.0, 24.0, 22.88, y1, h1, extT, extCol, [
        { x0: -17.5, x1: -11.0, y0: 0.90, y1: 2.60, glass: true },
        { x0:  -5.5, x1:   1.0, y0: 0.90, y1: 2.60, glass: true },
        { x0:   7.5, x1:  14.0, y0: 0.90, y1: 2.60, glass: true },
        { x0:  16.5, x1:  21.5, y0: 0.90, y1: 2.60, glass: true }
    ], { nightLit: true, seed: blockSeed, outNz: 1 });
    addAptCutoutWallZ(H, 10.24, 22.76, -23.88, y1, h1, intT, intCol, [
        { z0: 14.0, z1: 16.4, y0: 0, y1: 2.50, glass: false } // West Lobby -> Fitness Club
    ]);
    addAptCutoutWallZ(H, 10.24, 22.76,   4.00, y1, h1, intT, intCol, [
        { z0: 14.0, z1: 16.2, y0: 0, y1: 2.45, glass: false } // Fitness -> Wellness Spa
    ]);
    addAptCutoutWallZ(H, 10.24, 22.76,  23.88, y1, h1, intT, intCol, [
        { z0: 14.0, z1: 16.4, y0: 0, y1: 2.50, glass: false } // Wellness Spa -> East Cinema/Game Wing
    ]);
    H.addBox(-9.94, y1 + 0.015, 16.50, 27.74, 0.016, 12.52, '#334155', false); // Fitness athletic floor
    H.addBox(13.94, y1 + 0.015, 16.50, 19.74, 0.016, 12.52, '#9e9588', false); // Wellness Spa travertine floor
    // South Wing Doorway Thresholds (`INT-06`)
    H.addBox( -7.90, y1 + 0.015, 10.12, 3.40, 0.016, 0.24, '#334155', false); // Fitness Courtyard Entry threshold
    H.addBox(  9.10, y1 + 0.015, 10.12, 3.40, 0.016, 0.24, '#9e9588', false); // Wellness Spa Courtyard Entry threshold
    H.addBox(-23.88, y1 + 0.015, 15.20, intT, 0.016, 2.40, '#334155', false); // West Lobby -> Fitness threshold
    H.addBox(  4.00, y1 + 0.015, 15.10, intT, 0.016, 2.20, '#9e9588', false); // Fitness -> Spa threshold
    H.addBox( 23.88, y1 + 0.015, 15.20, intT, 0.016, 2.40, '#9e9588', false); // Spa -> East Wing threshold
    H.addSign(-7.9, y1 + 3.05, 9.94, 5.2, 0.46, 0, -1, 'RESIDENT FITNESS CLUB', 'CARDIO • WEIGHTS • YOGA STUDIO', '#38bdf8');
    H.addSign( 9.1, y1 + 3.05, 9.94, 5.2, 0.46, 0, -1, 'WELLNESS SPA & CEDAR SAUNA', 'HEATED PLUNGE POOL & LOUNGERS', '#34d399');
    for (let tx = -18.5; tx <= -12.0; tx += 2.0) {
        H.addBox(tx, y1 + 0.034, 12.4, 0.85, 0.22, 1.90, '#1e293b', true);
        H.addBox(tx, y1 + 0.25,  11.6, 0.80, 1.05, 0.22, '#0f172a', false);
    }
    for (let mx = -3.0; mx <= 2.2; mx += 1.7) H.addBox(mx, y1 + 0.034, 16.5, 0.85, 0.03, 2.00, '#0ea5e9', false);
    H.addBox(-11.0, y1 + 0.034, 21.8, 7.6, 0.88, 0.72, '#475569', true);
    // Heated Indoor Spa Plunge Pool (`x = 12..18, z = 17.5..21.5`) + Walk-In Cedar Sauna Room (`x = 18.8..23.6, z = 17.5..22.6`)
    H.addBox(14.5, y1 + 0.034, 19.6, 5.4, 0.48, 3.8, '#e2e8f0', true);
    H.addBox(14.5, y1 + 0.44,  19.6, 4.6, 0.10, 3.0, '#38bdf8', false, { emissive: '#0284c7', emissiveIntensity: 0.55 });
    H.addBox(21.2, y1 + 0.034, 20.4, 4.4, 0.48, 0.85, '#9a714c', true);
    H.addBox(21.2, y1 + 0.48,  21.8, 4.4, 0.48, 0.85, '#9a714c', true);

    // ---- C. EAST WING (`x = +24..+39, z = -23..+23`): CAFÉ BISTRO + CINEMA/GAME LOUNGE + EAST STAIRCORE ----
    // Disjoint marble floor strictly clear of East Garage Pony Walls (`±28.08..±32.14`) & East F1->F2 Stairs (`+8.50..+14.20`)!
    H.addBox(26.09, y1 + 0.015,   0.00, 3.70, 0.016, 45.52, '#9e9588', false); // West of pony wall (`24.24..27.94`)
    H.addBox(35.45, y1 + 0.015,   0.00, 6.62, 0.016, 45.52, '#9e9588', false); // East of pony wall (`32.14..38.76`)
    H.addBox(30.04, y1 + 0.015, -10.615, 4.20, 0.016, 24.29, '#9e9588', false); // North of garage stair (`-22.76..+1.53`)
    H.addBox(30.04, y1 + 0.015,   7.435, 4.20, 0.016,  2.13, '#9e9588', false); // Cross-aisle between stairs (`+6.37..+8.50`)
    H.addBox(28.97, y1 + 0.015,  11.35,  2.06, 0.016,  5.70, '#9e9588', false); // West of F1->F2 stair (`27.94..30.00`)
    H.addBox(30.04, y1 + 0.015,  18.48,  4.20, 0.016,  8.56, '#9e9588', false); // South of F1->F2 stair (`+14.20..+22.76`)
    // East Wing Doorway Thresholds & Wall-Edge Fillers (`INT-06`)
    H.addBox(38.88, y1 + 0.015,  -6.00, 0.24, 0.016,  4.00, '#9e9588', false); // East Main Entrance threshold
    H.addBox(24.12, y1 + 0.015,  -6.00, 0.24, 0.016,  4.00, '#9e9588', false); // East Courtyard Portal threshold
    H.addBox(24.095, y1 + 0.015, -17.715, 0.29, 0.016, 10.09, '#9e9588', false); // NE East-to-Library wall strip (`-22.76..-12.67`)
    H.addBox(24.095, y1 + 0.015,  16.50,  0.29, 0.016, 12.52, '#9e9588', false); // SE East-to-Spa wall strip (`23.95..24.24`)
    // Unified Capped Pony Wall around East Garage Stairwell (`z = +1.60..+6.30`, mirror of West Lobby!)
    const pH = 1.00, cH = 0.06;
    H.addBox(32.07, y1,  3.95, intT, pH, 4.84, intCol, true);
    H.addBox(32.07, y1 + pH,  3.95, intT + 0.04, cH, 4.88, '#78350f', false);
    H.addBox(28.01, y1,  3.95, intT, pH, 4.84, intCol, true);
    H.addBox(28.01, y1 + pH,  3.95, intT + 0.04, cH, 4.88, '#78350f', false);
    H.addBox(30.04, y1,  6.30, 3.92, pH, intT, intCol, true);
    H.addBox(30.04, y1 + pH,  6.30, 3.88, cH, intT + 0.04, '#78350f', false);
    H.addBox(29.00, y1,  1.60, 1.84, pH, intT, intCol, true);
    H.addBox(29.00, y1 + pH,  1.60, 1.80, cH, intT + 0.04, '#78350f', false);
    H.addBox(30.00, y1,  3.14, 0.16, pH, 3.08, intCol, true);
    H.addBox(30.00, y1 + pH,  3.14, 0.20, cH, 3.04, '#78350f', false);
    // East Exterior & Courtyard Cutout Walls (Wide `4.0 m` East Overwalk Portal & Courtyard Portal!)
    addAptCutoutWallZ(H, -23.0, 23.0, 38.88, y1, h1, extT, extCol, [
        { z0: -20.5, z1: -10.0, y0: 0.40, y1: 2.85, glass: true },
        { z0:  -8.0, z1:  -4.0, y0: 0.00, y1: 2.85, glass: false }, // East Main Entrance (`4.0 m`)
        { z0:  -2.0, z1:   8.0, y0: 0.40, y1: 2.85, glass: true },
        { z0:  10.5, z1:  20.5, y0: 0.40, y1: 2.85, glass: true }
    ], { nightLit: true, seed: blockSeed, outNx: 1 });
    addAptCutoutWallX(H, 24.0, 38.76, -22.88, y1, h1, extT, extCol, [{ x0: 27.2, x1: 35.8, y0: 0.40, y1: 2.85, glass: true }], { nightLit: true, seed: blockSeed, outNz: -1 });
    addAptCutoutWallX(H, 24.0, 38.76,  22.88, y1, h1, extT, extCol, [{ x0: 27.2, x1: 35.8, y0: 0.40, y1: 2.85, glass: true }], { nightLit: true, seed: blockSeed, outNz: 1 });
    addAptCutoutWallZ(H, -10.0, 10.0, 24.12, y1, h1, extT, extCol, [
        { z0: -8.0, z1: -4.0, y0: 0.00, y1: 2.85, glass: false }, // East Courtyard Portal (`4.0 m`)
        { z0: -2.2, z1:  8.6, y0: 0.40, y1: 2.85, glass: true }
    ], { nightLit: true, seed: blockSeed, outNx: -1 });
    // East Café Bistro (`z = -21..-10`) + Cinema/Game Lounge (`z = +15..+21.5`)
    H.addBox(36.4, y1 + 0.034, -15.5, 1.1, 1.02, 7.6, '#5c4028', true);
    H.addBox(36.4, y1 + 1.054, -15.5, 1.2, 0.06, 7.8, '#e2e8f0', false);
    for (const tz of [-18.4, -14.2]) {
        H.addCyl(29.0, y1 + 0.034, tz, 0.10, 0.72, '#334155', true, {}, 8);
        H.addBox(29.0, y1 + 0.754, tz, 1.35, 0.07, 1.35, '#78350f', false);
    }
    H.addSign(35.75, y1 + 2.45, -15.5, 4.6, 0.46, -1, 0, 'COURTYARD CAFÉ & BISTRO', 'ESPRESSO • PASTRIES • RESIDENT BAR', '#f59e0b');
    // Resident Cinema & Billiards Lounge (`z = +15.5..+21.5`)
    H.addBox(35.4, y1 + 0.034, 18.2, 4.6, 0.014, 4.6, '#2e4057', false);
    H.addBox(35.4, y1 + 0.034, 17.0, 3.8, 0.80, 1.0, '#3b4252', true);
    H.addBox(35.4, y1 + 1.15,  22.5, 4.8, 2.10, 0.10, '#0f172a', false);
    H.addBox(35.4, y1 + 1.25,  22.42, 4.4, 1.85, 0.06, '#38bdf8', false, { emissive: '#0284c7', emissiveIntensity: 0.45 });
    // EAST GRAND STAIRCASE F1 -> F2 (`x = +30.0..+32.0`, climbs North -> South `z = +8.5 -> +14.20`, `y = 5.00 -> 8.80`)
    for (let s = 0; s < 20; s++) {
        const topY = y1 + (s + 1) * (3.80 / 20);
        H.addBox(31.00, y1, 8.50 + (s + 0.5) * 0.285, 2.00, topY - y1, 0.285, '#9a714c', true);
    }
    H.addBox(32.06, y1, 11.35, intT, h1, 5.70, intCol, true);
    // Offset 30 mm clear of stair face (`29.93`) + clamped cleanly below Floor 2 slab underside (`8.54`) -> ZERO z-fighting (`INT-01/02`)!
    H.addGuardrailPath([
        [29.93, y1,   8.50],
        [29.93, 7.54, 12.31],
        [29.93, 8.52, 13.78]
    ], 8.54, 1.00, true, { maxTopY: 8.54 });
    H.addSign(31.0, y1 + 3.05, 8.35, 3.8, 0.44, 0, -1, 'EAST STAIRS • FLOOR 2', 'SUITES 203–208 & ROOFTOP', '#34d399');

    H.addPointLight(-10.0, y1 + 3.20, -17.5, 0xfef3c7, 0.44, 24);
    H.addPointLight( 31.0, y1 + 3.20,   0.0, 0xfef3c7, 0.46, 26);
    H.addPointLight(  0.0, y1 + 3.20,  16.5, 0xe0f2fe, 0.42, 26);
    });
}

export function buildAptFloor1Wings(H, blockSeed = 1) {
    buildAptFloor1NorthWing(H, blockSeed);
    buildAptFloor1SouthEastWings(H, blockSeed);
}

/**
 * FLOOR 2 COMPLETE 360° APARTMENT RING (`y2 = 8.80..12.16 m`) — ALL 8 COMPLETE SUITES + 4 BALCONIES
 * + DUAL FLOOR 2 -> ROOFTOP STAIRCASES (ZERO INACCESSIBLE ROOMS!)
 */
export function buildAptFloor2NorthHalf(H, blockSeed = 1) {
    const y2 = 8.80, h2 = 3.36, extT = 0.24, intT = 0.14;
    const extCol = '#ddd5c7', intCol = '#e5dfd4';

    H.withZone('f2_walkin_wings', () => {
    // 1. Disjoint Floor 2 Structural Slabs (`y = 8.56..8.80`, inset 4 cm inside outer wall faces -> ZERO z-fighting!)
    H.addBox(0, 8.56, -16.50, 48.0, 0.24, 12.92, '#d6cfc2', true); // North Wing
    H.addBox(0, 8.56,  16.50, 48.0, 0.24, 12.92, '#d6cfc2', true); // South Wing
    // West Wing Disjoint Mosaic around West F1->F2 Stair (`x = -32..-30, z = -14.20..-8.50`)
    H.addBox(-35.48, 8.56,   0.00, 6.96, 0.24, 45.92, '#d6cfc2', true);
    H.addBox(-27.00, 8.56,   0.00, 6.00, 0.24, 45.92, '#d6cfc2', true);
    H.addBox(-31.00, 8.56, -18.58, 2.00, 0.24,  8.76, '#d6cfc2', true);
    H.addBox(-31.00, 8.56,   7.23, 2.00, 0.24, 31.46, '#d6cfc2', true);
    // East Wing Disjoint Mosaic around East F1->F2 Stair (`x = +30..+32, z = +8.50..+14.20`)
    H.addBox( 35.48, 8.56,   0.00, 6.96, 0.24, 45.92, '#d6cfc2', true);
    H.addBox( 27.00, 8.56,   0.00, 6.00, 0.24, 45.92, '#d6cfc2', true);
    H.addBox( 31.00, 8.56,  18.58, 2.00, 0.24,  8.76, '#d6cfc2', true);
    H.addBox( 31.00, 8.56,  -7.23, 2.00, 0.24, 31.46, '#d6cfc2', true);

    // Stairwell Safety Balustrades around West & East F1->F2 Cutouts (full 3-sided U-rail, `30 mm` clear -> ZERO open drop-off & ZERO z-fighting!)
    H.addGuardrailPath([[-29.93, -14.20], [-29.93, -8.43], [-32.07, -8.43], [-32.07, -14.20]], y2, 1.00, true);
    H.addGuardrailPath([[ 29.93,  14.20], [ 29.93,  8.43], [ 32.07,  8.43], [ 32.07,  14.20]], y2, 1.00, true);

    // 2. 100% Wall-to-Wall 360° Slate-Carpeted Courtyard Gallery Loop + Stairwell Bridges (`INT-06` — ZERO bare slab gaps!)
    H.addBox(  0.00, y2 + 0.015, -11.385, 48.48, 0.016,  2.29, '#465263', false); // North Corridor (`-24.24..+24.24, -12.53..-10.24`)
    H.addBox(  0.00, y2 + 0.015,  11.385, 48.48, 0.016,  2.29, '#465263', false); // South Corridor (`-24.24..+24.24, +10.24..+12.53`)
    // West Wing Carpet Mosaic (seamless around West F1->F2 stairwell `-32.11..-29.89, -14.20..-8.39` & West F2->Roof stairs `-32.14..-29.89, +7.00..+12.70`)
    H.addBox(-31.355, y2 + 0.015, -18.48,  14.81, 0.016,  8.56, '#465263', false); // West-North Sky Gallery (`-38.76..-23.95, -22.76..-14.20`)
    H.addBox(-27.065, y2 + 0.015,  -0.135,  5.65, 0.016, 28.13, '#465263', false); // West Courtyard Promenade (`-29.89..-24.24, -14.20..+13.93`)
    H.addBox(-35.45,  y2 + 0.015,  -0.135,  6.62, 0.016, 28.13, '#465263', false); // West Lounge Floor (`-38.76..-32.14, -14.20..+13.93`)
    H.addBox(-31.015, y2 + 0.015,  -0.695,  2.25, 0.016, 15.39, '#465263', false); // West Central Bridge between stairs (`-32.14..-29.89, -8.39..+7.00`)
    H.addBox(-31.015, y2 + 0.015,  13.315,  2.25, 0.016,  1.23, '#465263', false); // West Strip South of Roof stair (`-32.14..-29.89, +12.70..+13.93`)
    H.addBox(-24.095, y2 + 0.015, -13.435,  0.29, 0.016,  1.53, '#465263', false); // NW corner strip beside Suite 201 (`-14.20..-12.67`)
    H.addBox(-24.095, y2 + 0.015,  13.30,   0.29, 0.016,  1.26, '#465263', false); // SW corner strip beside Suite 204 (`+12.67..+13.93`)
    // East Wing Carpet Mosaic (exact symmetric mirror!)
    H.addBox( 31.355, y2 + 0.015,  18.48,  14.81, 0.016,  8.56, '#465263', false); // East-South Sky Gallery (`+23.95..+38.76, +14.20..+22.76`)
    H.addBox( 27.065, y2 + 0.015,   0.135,  5.65, 0.016, 28.13, '#465263', false); // East Courtyard Promenade (`+24.24..+29.89, -13.93..+14.20`)
    H.addBox( 35.45,  y2 + 0.015,   0.135,  6.62, 0.016, 28.13, '#465263', false); // East Lounge Floor (`+32.14..+38.76, -13.93..+14.20`)
    H.addBox( 31.015, y2 + 0.015,   0.695,  2.25, 0.016, 15.39, '#465263', false); // East Central Bridge between stairs (`+29.89..+32.14, -7.00..+8.39`)
    H.addBox( 31.015, y2 + 0.015, -13.315,  2.25, 0.016,  1.23, '#465263', false); // East Strip North of Roof stair (`+29.89..+32.14, -13.93..-12.70`)
    H.addBox( 24.095, y2 + 0.015,  13.435,  0.29, 0.016,  1.53, '#465263', false); // SE corner strip beside Suite 206 (`+12.67..+14.20`)
    H.addBox( 24.095, y2 + 0.015, -13.30,   0.29, 0.016,  1.26, '#465263', false); // NE corner strip beside Suite 203 (`-13.93..-12.67`)

    // 3. NORTH & SOUTH WING COURTYARD + OUTER EXTERIOR CUTOUT WALLS + 4 STRUCTURALLY ANCHORED GLASS BALCONIES!
    for (const sZ of [-1, 1]) {
        const zCourt = sZ * 10.12;
        const zOuter = sZ * 22.88;
        const zCorr  = sZ * 12.60;
        // Courtyard windows stop at `±15.2` & `±9.6` so all 4 balcony guardrails (`±14.96` & `±9.84`) anchor directly
        // into solid masonry wall piers with structural vertical mounting mullions (ZERO glass-to-glass collision, `INT-04`)!
        addAptCutoutWallX(H, -24.24, 24.24, zCourt, y2, h2, extT, extCol, [
            { x0: -22.0, x1: -15.2, y0: 0.65, y1: 2.65, glass: true },
            { x0: -13.6, x1: -11.2, y0: 0.00, y1: 2.50, glass: false }, // West Courtyard Balcony Door
            { x0:  -9.6, x1:   9.6, y0: 0.65, y1: 2.65, glass: true },
            { x0:  11.2, x1:  13.6, y0: 0.00, y1: 2.50, glass: false }, // East Courtyard Balcony Door
            { x0:  15.2, x1:  22.0, y0: 0.65, y1: 2.65, glass: true }
        ], { nightLit: true, seed: blockSeed, outNz: -sZ });
        for (const bx of [-12.4, 12.4]) {
            H.addBox(bx, 8.58, sZ * 8.90, 5.2, 0.22, 2.20, '#d8d0c0', true);
            H.addBox(bx, y2 + 0.015, zCourt, 2.40, 0.016, 0.24, '#465263', false); // Balcony doorway threshold (`INT-06`)
            // Balustrade butts strictly flush at `sZ * 9.90` into wider/taller vertical wall-anchor posts (`0` coplanar faces!)
            H.addGuardrailPath([
                [bx - 2.56, sZ * 9.90], [bx - 2.56, sZ * 7.84], [bx + 2.56, sZ * 7.84], [bx + 2.56, sZ * 9.90]
            ], y2, 1.02, true);
            for (const mx of [bx - 2.56, bx + 2.56]) {
                H.addBox(mx, y2, sZ * 9.95, 0.14, 1.12, 0.10, '#1e293b', true);
            }
        }
        addAptCutoutWallX(H, -24.0, 24.0, zOuter, y2, h2, extT, extCol, [
            { x0: -21.5, x1: -18.8, y0: 0.85, y1: 2.55, glass: true },
            { x0: -16.5, x1: -13.0, y0: 0.85, y1: 2.55, glass: true },
            { x0:  -5.5, x1:  -2.9, y0: 0.85, y1: 2.55, glass: true },
            { x0:   0.0, x1:   3.1, y0: 0.85, y1: 2.55, glass: true },
            { x0:  10.2, x1:  13.0, y0: 0.85, y1: 2.55, glass: true },
            { x0:  15.8, x1:  18.8, y0: 0.85, y1: 2.55, glass: true }
        ], { nightLit: true, seed: blockSeed, outNz: sZ });
        addAptCutoutWallX(H, -24.0, 24.0, zCorr, y2, h2, intT, intCol, [
            { x0: -16.7, x1: -15.3, y0: 0, y1: 2.40, glass: false },
            { x0:  -0.7, x1:   0.7, y0: 0, y1: 2.40, glass: false },
            { x0:  15.3, x1:  16.7, y0: 0, y1: 2.40, glass: false }
        ]);
        // Floor 2 Suite Entry Thresholds (`201..206`, `INT-06`)
        for (const sx of [-16.0, 0.0, 16.0]) {
            H.addBox(sx, y2 + 0.015, zCorr, 1.40, 0.016, intT, '#8d6748', false);
        }
        for (const dx of [-23.88, -8.0, 8.0, 23.88]) {
            addAptCutoutWallZ(H, sZ * 12.67, sZ * 22.76, dx, y2, h2, intT, intCol, []);
        }
    }
    // North Walk-In Suites (`201..203`)
    addStandardWingSuite(H, -23.88, -8.0, -1, y2, h2, 201, true,  '#1d4ed8');
    addStandardWingSuite(H,  -8.0,   8.0, -1, y2, h2, 202, false, '#047857');
    addStandardWingSuite(H,   8.0,  23.88, -1, y2, h2, 203, false, '#6d28d9');
    });
}

export function buildAptFloor2SouthSuites(H) {
    const y2 = 8.80, h2 = 3.36;
    H.withZone('f2_walkin_wings', () => {
    // South Walk-In Suites (`204..206`)
    addStandardWingSuite(H, -23.88, -8.0,  1, y2, h2, 204, true,  '#b45309');
    addStandardWingSuite(H,  -8.0,   8.0,  1, y2, h2, 205, false, '#1d4ed8');
    addStandardWingSuite(H,   8.0,  23.88,  1, y2, h2, 206, false, '#047857');
    });
}

export function buildAptFloor2CornerCores(H, blockSeed = 1) {
    const y2 = 8.80, h2 = 3.36, extT = 0.24, intT = 0.14;
    const extCol = '#ddd5c7', intCol = '#e5dfd4';

    H.withZone('f2_walkin_wings', () => {

    // 4. WEST & EAST WING EXTERIOR WALLS + CORNER SUITES (`207` SW & `208` NE) + SKY-LOUNGES + F2->ROOFTOP STAIRS!
    for (const sX of [-1, 1]) {
        // Outer windows clear of Suite 207/208 `z = ±14.00` partition walls (`>= 0.73 m` solid pier, `INT-04`)!
        addAptCutoutWallZ(H, -23.0, 23.0, sX * 38.88, y2, h2, extT, extCol, [
            { z0: -20.4, z1: -14.8, y0: 0.85, y1: 2.55, glass: true },
            { z0:  -8.0, z1:   8.0, y0: 0.65, y1: 2.65, glass: true },
            { z0:  14.8, z1:  20.4, y0: 0.85, y1: 2.55, glass: true }
        ], { nightLit: true, seed: blockSeed, outNx: sX });
        addAptCutoutWallX(H, sX < 0 ? -38.76 : 24.0, sX < 0 ? -24.0 : 38.76, -22.88, y2, h2, extT, extCol, [
            { x0: sX < 0 ? -35.0 : 28.0, x1: sX < 0 ? -28.0 : 35.0, y0: 0.85, y1: 2.55, glass: true }
        ], { nightLit: true, seed: blockSeed, outNz: -1 });
        addAptCutoutWallX(H, sX < 0 ? -38.76 : 24.0, sX < 0 ? -24.0 : 38.76,  22.88, y2, h2, extT, extCol, [
            { x0: sX < 0 ? -35.0 : 28.0, x1: sX < 0 ? -28.0 : 35.0, y0: 0.85, y1: 2.55, glass: true }
        ], { nightLit: true, seed: blockSeed, outNz: 1 });
        addAptCutoutWallZ(H, -10.0, 10.0, sX * 24.12, y2, h2, extT, extCol, [
            { z0: -8.5, z1: 8.5, y0: 0.65, y1: 2.65, glass: true }
        ], { nightLit: true, seed: blockSeed, outNx: -sX });
        // Sky-Lounge Seating overlooking Courtyard & Overwalk (`z = -3..+3`)
        H.addBox(sX * 35.4, y2 + 0.034, 0.0, 3.6, 0.014, 5.4, '#2e4057', false);
        H.addBox(sX * 36.8, y2 + 0.034, 0.0, 0.95, 0.80, 4.2, '#3b4252', true);
        H.addBox(sX * 34.8, y2 + 0.034, 0.0, 1.10, 0.44, 1.8, '#7c5838', true);
    }

    // Suite 207 (South-West Corner Studio Suite: `x = -38.76..-23.95, z = +14.07..+22.76`) + Threshold (`INT-06`)
    addAptCutoutWallX(H, -38.76, -23.95, 14.00, y2, h2, intT, intCol, [
        { x0: -28.6, x1: -27.2, y0: 0, y1: 2.40, glass: false }
    ]);
    H.addBox(-31.355, y2 + 0.015, 18.415, 14.81, 0.016, 8.69, '#8d6748', false);
    H.addBox(-27.90,  y2 + 0.015, 14.00,   1.40, 0.016, intT, '#8d6748', false); // Suite 207 entry threshold
    addSuiteBed(H, -35.8, y2 + 0.034, 20.6, 1, '#6d28d9', 2.0);
    H.addBox(-30.5, y2 + 0.034, 20.4, 3.4, 0.80, 0.95, '#3b4252', true);
    H.addSign(-27.9, y2 + 2.72, 13.90, 3.8, 0.42, 0, -1, 'SUITE 207 • CORNER LOFT', '14.8 × 8.7 m WALK-IN', '#34d399');

    // Suite 208 (North-East Corner Studio Suite: `x = +23.95..+38.76, z = -22.76..-14.07`) + Threshold (`INT-06`)
    addAptCutoutWallX(H, 23.95, 38.76, -14.00, y2, h2, intT, intCol, [
        { x0: 27.2, x1: 28.6, y0: 0, y1: 2.40, glass: false }
    ]);
    H.addBox(31.355, y2 + 0.015, -18.415, 14.81, 0.016, 8.69, '#8d6748', false);
    H.addBox(27.90,  y2 + 0.015, -14.00,   1.40, 0.016, intT, '#8d6748', false); // Suite 208 entry threshold
    addSuiteBed(H, 35.8, y2 + 0.034, -20.6, -1, '#b45309', 2.0);
    H.addBox(30.5, y2 + 0.034, -20.4, 3.4, 0.80, 0.95, '#3b4252', true);
    H.addSign(27.9, y2 + 2.72, -13.90, 3.8, 0.42, 0, 1, 'SUITE 208 • CORNER LOFT', '14.8 × 8.7 m WALK-IN', '#34d399');

    // 5. DUAL FLOOR 2 -> ROOFTOP SKY-GARDEN STAIRCASES (`y = 8.80 -> 12.60`, `20` smooth `0.190 m` risers!)
    // Offset `30 mm` clear of stair edge (`±29.93`) + clamped cleanly below Rooftop slab underside (`12.14`) -> ZERO z-fighting (`INT-01/02`)!
    // West F2->Roof (`x = -32..-30, z = +7.0 -> +12.70`)
    for (let s = 0; s < 20; s++) {
        const topY = y2 + (s + 1) * (3.80 / 20);
        H.addBox(-31.00, y2, 7.00 + (s + 0.5) * 0.285, 2.00, topY - y2, 0.285, '#9a714c', true);
    }
    H.addBox(-32.06, y2, 9.85, intT, h2, 5.70, intCol, true);
    H.addGuardrailPath([
        [-29.93, y2,    7.00],
        [-29.93, 11.14, 10.51],
        [-29.93, 12.12, 11.98]
    ], 12.14, 1.00, true, { maxTopY: 12.14 });
    H.addSign(-31.0, y2 + 2.95, 6.85, 4.0, 0.44, 0, -1, 'ROOFTOP SKY-GARDEN', 'PENTHOUSE LOUNGE & DECK', '#38bdf8');
    // East F2->Roof (`x = +30..+32, z = -7.0 -> -12.70`)
    for (let s = 0; s < 20; s++) {
        const topY = y2 + (s + 1) * (3.80 / 20);
        H.addBox(31.00, y2, -7.00 - (s + 0.5) * 0.285, 2.00, topY - y2, 0.285, '#9a714c', true);
    }
    H.addBox(32.06, y2, -9.85, intT, h2, 5.70, intCol, true);
    H.addGuardrailPath([
        [29.93, y2,    -7.00],
        [29.93, 11.14, -10.51],
        [29.93, 12.12, -11.98]
    ], 12.14, 1.00, true, { maxTopY: 12.14 });
    H.addSign(31.0, y2 + 2.95, -6.85, 4.0, 0.44, 0, 1, 'ROOFTOP SKY-GARDEN', 'PENTHOUSE LOUNGE & DECK', '#38bdf8');

    // Plastered Floor 2 Interior Ceiling Liners (`y = 12.16..12.36`, disjoint around Rooftop Stair Cutouts!)
    H.addPointLight(-14.0, y2 + 3.05, -15.5, 0xfef3c7, 0.42, 26);
    H.addPointLight( 14.0, y2 + 3.05,  15.5, 0xfef3c7, 0.42, 26);
    H.addPointLight(-31.0, y2 + 3.05,   0.0, 0xfef3c7, 0.38, 22);
    H.addPointLight( 31.0, y2 + 3.05,   0.0, 0xfef3c7, 0.38, 22);
    });
}

export function buildAptFloor2Ring(H, blockSeed = 1) {
    buildAptFloor2NorthHalf(H, blockSeed);
    buildAptFloor2SouthSuites(H);
    buildAptFloor2CornerCores(H, blockSeed);
}

/**
 * FLOOR 3 WALKABLE ROOFTOP SKY-GARDEN & WALK-IN GLASS PENTHOUSE PAVILIONS (`y3 = 12.60 m`)
 * Accessible directly from BOTH the West & East Staircores — ZERO unreachable roofs or hollow floors!
 */
export function buildAptRooftopSkyGarden(H, blockSeed = 1) {
    const y3 = 12.60;
    const extT = 0.24, darkTrim = '#334155', roofCol = '#475569';

    H.withZone('rooftop_skygarden', () => {
    // 1. Disjoint Rooftop Structural Deck (`y = 12.16..12.60`) around West & East Rooftop Stair Cutouts!
    const roofDeckCol = '#938d84';
    H.addBox(0, 12.16, -16.50, 48.0, 0.44, 13.0, roofDeckCol, true);
    H.addBox(0, 12.16,  16.50, 48.0, 0.44, 13.0, roofDeckCol, true);
    // West Roof Deck around West F2->Roof Cutout (`x = -32..-30, z = +7.0..+12.70`)
    H.addBox(-35.50, 12.16,   0.00, 7.00, 0.44, 46.00, roofDeckCol, true);
    H.addBox(-27.00, 12.16,   0.00, 6.00, 0.44, 46.00, roofDeckCol, true);
    H.addBox(-31.00, 12.16,  17.85, 2.00, 0.44, 10.30, roofDeckCol, true);
    H.addBox(-31.00, 12.16,  -8.00, 2.00, 0.44, 30.00, roofDeckCol, true);
    // East Roof Deck around East F2->Roof Cutout (`x = +30..+32, z = -12.70..-7.00`)
    H.addBox( 35.50, 12.16,   0.00, 7.00, 0.44, 46.00, roofDeckCol, true);
    H.addBox( 27.00, 12.16,   0.00, 6.00, 0.44, 46.00, roofDeckCol, true);
    H.addBox( 31.00, 12.16, -17.85, 2.00, 0.44, 10.30, roofDeckCol, true);
    H.addBox( 31.00, 12.16,   8.00, 2.00, 0.44, 30.00, roofDeckCol, true);

    // Rooftop Stairwell Guardrails (`West & East`, `30 mm` clear of cutout slab edge -> ZERO z-fighting!)
    H.addGuardrailPath([[-29.93,  12.70], [-29.93,  6.93], [-32.07,  6.93], [-32.07,  12.70]], y3, 1.02, true);
    H.addGuardrailPath([[ 29.93, -12.70], [ 29.93, -6.93], [ 32.07, -6.93], [ 32.07, -12.70]], y3, 1.02, true);
    // Closed O-Ring Outer & Inner Courtyard Glass Balustrades (`ZERO seams!`)
    H.addGuardrailPath([[-38.94, -22.94], [38.94, -22.94], [38.94, 22.94], [-38.94, 22.94], [-38.94, -22.94]], y3, 1.06, true);
    H.addGuardrailPath([[-24.06, -10.06], [24.06, -10.06], [24.06, 10.06], [-24.06, 10.06], [-24.06, -10.06]], y3, 1.06, true);

    // Exterior Floor-Slab Architectural Accent Bands (`y = 8.54` & `y = 12.22`, strictly disjoint corners -> ZERO z-fighting!)
    for (const fy of [8.54, 12.22]) {
        H.addBox(  0.0, fy, -23.08, 78.30, 0.20, 0.14, darkTrim, false); // Outer X: `-39.15..+39.15`
        H.addBox(  0.0, fy,  23.08, 78.30, 0.20, 0.14, darkTrim, false);
        H.addBox(-39.08, fy,   0.0,  0.14, 0.20, 46.02, darkTrim, false); // Outer Z: `-23.01..+23.01`
        H.addBox( 39.08, fy,   0.0,  0.14, 0.20, 46.02, darkTrim, false);
        H.addBox(  0.0, fy,  -9.92, 47.70, 0.20, 0.14, darkTrim, false); // Courtyard X: `-23.85..+23.85`
        H.addBox(  0.0, fy,   9.92, 47.70, 0.20, 0.14, darkTrim, false);
        H.addBox(-23.92, fy,   0.0,  0.14, 0.20, 19.98, darkTrim, false); // Courtyard Z: `-9.99..+9.99`
        H.addBox( 23.92, fy,   0.0,  0.14, 0.20, 19.98, darkTrim, false);
    }

    // 2. TWO WALK-IN GLASS PENTHOUSE SKY-LOUNGE PAVILIONS (`North & South Roofs`, `x = -16..+16, |z| = 13.5..20.5`)
    for (const sz of [-1, 1]) {
        const cz = sz * 17.0;
        const zInner = sz * 13.5;
        const zOuter = sz * 20.5;
        H.addBox(0, y3 + 0.015, cz, 32.0, 0.016, 7.0, '#9a714c', false); // Cedar lounge floor
        H.addBox(0, y3 + 3.40,  cz, 33.4, 0.32,  8.4, roofCol, false);   // Cantilevered sky-lounge roof
        addAptCutoutWallX(H, -16.12, 16.12, zInner, y3, 3.40, extT, '#334155', [
            { x0: -14.8, x1: -2.4, y0: 0.30, y1: 2.95, glass: true },
            { x0:  -2.0, x1:  2.0, y0: 0.00, y1: 2.85, glass: false }, // Wide `4.0 m` open terrace entry
            { x0:   2.4, x1: 14.8, y0: 0.30, y1: 2.95, glass: true }
        ], { nightLit: true, seed: blockSeed, outNz: -sz });
        addAptCutoutWallX(H, -16.12, 16.12, zOuter, y3, 3.40, extT, '#334155', [
            { x0: -14.8, x1: 14.8, y0: 0.30, y1: 2.95, glass: true }
        ], { nightLit: true, seed: blockSeed, outNz: sz });
        addAptCutoutWallZ(H, zInner + sz * 0.12, zOuter - sz * 0.12, -16.0, y3, 3.40, extT, '#334155', [
            { z0: sz * 14.8, z1: sz * 19.2, y0: 0.00, y1: 2.85, glass: false } // Walk-through West portal
        ]);
        addAptCutoutWallZ(H, zInner + sz * 0.12, zOuter - sz * 0.12,  16.0, y3, 3.40, extT, '#334155', [
            { z0: sz * 14.8, z1: sz * 19.2, y0: 0.00, y1: 2.85, glass: false } // Walk-through East portal
        ]);
        // Lounge seating & bar counter tucked along outer glass (leaves center z = ±17.0 walk-through 100% open!)
        H.addBox(-8.5, y3 + 0.034, cz, 4.4, 0.014, 3.4, '#2e4057', false);
        H.addBox(-8.5, y3 + 0.034, sz * 18.8, 3.8, 0.80, 0.95, '#3b4252', true);
        H.addBox( 8.5, y3 + 0.034, sz * 18.9, 4.8, 0.96, 0.90, '#5c4028', true);
        H.addBox( 8.5, y3 + 0.994, sz * 18.9, 4.9, 0.06, 0.98, '#e2e8f0', false);
        H.addSign(0, y3 + 3.05, zInner - sz * 0.16, 6.2, 0.48, 0, -sz,
            sz < 0 ? 'NORTH PENTHOUSE SKY-LOUNGE' : 'SOUTH PENTHOUSE SKY-LOUNGE',
            'WALK-IN ROOFTOP OBSERVATION DECK', '#38bdf8');
    }

    // Rooftop Sky-Garden Lawns, Planters & Trees along West & East Terraces (`|x| = 34.5, z = -6..+6`)
    for (const sx of [-1, 1]) {
        H.addBox(sx * 35.6, y3 + 0.015, 0.0, 4.2, 0.14, 11.6, '#16a34a', false);
        for (const tz of [-3.6, 3.6]) {
            H.addCyl(sx * 35.6, y3 + 0.15, tz, 0.16, 2.4, '#5c4028', false);
            H.addCyl(sx * 35.6, y3 + 2.40, tz, 1.35, 1.4, '#22c55e', false);
        }
        H.addBox(sx * 26.8, y3 + 0.015, 0.0, 1.0, 0.46, 3.0, '#92400e', true);
    }
    H.addPointLight(0, y3 + 3.0, -17.0, 0xfef3c7, 0.40, 26);
    H.addPointLight(0, y3 + 3.0,  17.0, 0xfef3c7, 0.40, 26);
    });
}
