/**
 * File: src/world/holodeck/courses/overwalkBlocks/overwalkAptExteriorShell.js
 * Sealed Exterior Architecture Shell (`'lod_shell'` & Tier 1 Walkable `'shell'`) for
 * Sim 3 • Module 3: Tier L 5-Star Courtyard Apartment Block (`92 × 60 m`)
 *
 * Matches the full 1:1 walk-in O-ring facade, window cutouts, 4 courtyard balconies,
 * floor-slab accent bands, rooftop sky-garden lawns/trees, and dual glass penthouse
 * sky-lounge pavilions millimeter-for-millimeter while omitting heavy indoor suites,
 * furniture, and 112-stall garage interiors until the player approaches within `18 m`!
 */

import { addAptCutoutWallX, addAptCutoutWallZ } from './overwalkAptSuites.js';

/**
 * Emit the complete 3-story sealed exterior O-ring facade, courtyard balconies,
 * and rooftop sky-garden pavilions for M3 Apartments (`apt_lod_shell` zone).
 */
export function buildAptExteriorShellFacade(H, { isLodOnly = false, blockSeed = 1 } = {}) {
    const y1 = 5.00, h1 = 3.56;
    const y2 = 8.80, h2 = 3.36;
    const y3 = 12.60;
    const extT = 0.24;
    const extCol = '#ddd5c7';
    const darkTrim = '#334155';
    const roofCol = '#475569';
    const roofDeckCol = '#938d84';
    const backCol = '#2a3444';

    H.withZone('apt_lod_shell', () => {
        // 0. Shaded interior depth backing planes tucked safely inside the O-ring (`>= 1.2 m` clear of walls)
        //    so distant/shell views never show hollow sky through opposite windows!
        H.addBox(-31.5, y1 + 0.10,   0.0, 11.4, 7.00, 42.4, backCol, false);
        H.addBox( 31.5, y1 + 0.10,   0.0, 11.4, 7.00, 42.4, backCol, false);
        H.addBox(  0.0, y1 + 0.10, -16.5, 51.6, 7.00,  9.6, backCol, false);
        H.addBox(  0.0, y1 + 0.10,  16.5, 51.6, 7.00,  9.6, backCol, false);

        // =========================================================================
        // 1. FLOOR 1 EXTERIOR O-RING WALLS, WINDOWS & ARRIVAL CANOPY (`y = 5.00..8.56`)
        // =========================================================================
        // West Lobby Outer & Courtyard Facades
        addAptCutoutWallZ(H, -23.0, 23.0, -38.88, y1, h1, extT, extCol, [
            { z0: -20.5, z1: -11.5, y0: 0.40, y1: 2.85, glass: true },
            { z0:  -9.5, z1:  -1.5, y0: 0.40, y1: 2.85, glass: true },
            { z0:   4.0, z1:   8.0, y0: 0.00, y1: 2.85, glass: false },
            { z0:  10.0, z1:  20.5, y0: 0.40, y1: 2.85, glass: true }
        ], { nightLit: true, seed: blockSeed, outNx: -1 });
        H.addBox(-40.6, y1 + 3.10, 6.0, 3.4, 0.20, 7.6, '#334155', false);
        for (const cz of [2.6, 9.4]) H.addBox(-42.0, y1, cz, 0.22, 3.10, 0.22, '#475569', true);
        if (!isLodOnly) {
            H.addSign(-42.34, y1 + 3.48, 6.0, 7.4, 0.62, -1, 0, 'THE OVERWALK RESIDENCES • TIER L', '5-STAR COURTYARD APARTMENTS • 92 × 60 m', '#34d399');
        }
        addAptCutoutWallX(H, -38.76, -24.0, -22.88, y1, h1, extT, extCol, [{ x0: -35.8, x1: -27.2, y0: 0.40, y1: 2.85, glass: true }], { nightLit: true, seed: blockSeed, outNz: -1 });
        addAptCutoutWallX(H, -38.76, -24.0,  22.88, y1, h1, extT, extCol, [{ x0: -35.8, x1: -27.2, y0: 0.40, y1: 2.85, glass: true }], { nightLit: true, seed: blockSeed, outNz: 1 });
        addAptCutoutWallZ(H, -10.0, 10.0, -24.12, y1, h1, extT, extCol, [
            { z0: -8.6, z1: 2.2, y0: 0.40, y1: 2.85, glass: true },
            { z0:  4.0, z1: 8.0, y0: 0.00, y1: 2.85, glass: false }
        ], { nightLit: true, seed: blockSeed, outNx: 1 });

        // North Wing Outer & Courtyard Facades
        addAptCutoutWallX(H, -24.24, 24.24, -10.12, y1, h1, extT, extCol, [
            { x0: -22.0, x1: -12.0, y0: 0.40, y1: 2.85, glass: true },
            { x0: -10.0, x1:  -2.2, y0: 0.40, y1: 2.85, glass: true },
            { x0:  -1.6, x1:   1.6, y0: 0.00, y1: 2.75, glass: false },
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

        // South Wing Outer & Courtyard Facades
        addAptCutoutWallX(H, -24.24, 24.24, 10.12, y1, h1, extT, extCol, [
            { x0: -21.5, x1: -11.4, y0: 0.40, y1: 2.85, glass: true },
            { x0:  -9.6, x1:  -6.2, y0: 0.00, y1: 2.75, glass: false },
            { x0:  -4.4, x1:   3.2, y0: 0.40, y1: 2.85, glass: true },
            { x0:   7.4, x1:  10.8, y0: 0.00, y1: 2.75, glass: false },
            { x0:  12.4, x1:  22.0, y0: 0.40, y1: 2.85, glass: true }
        ], { nightLit: true, seed: blockSeed, outNz: -1 });
        addAptCutoutWallX(H, -24.0, 24.0, 22.88, y1, h1, extT, extCol, [
            { x0: -17.5, x1: -11.0, y0: 0.90, y1: 2.60, glass: true },
            { x0:  -5.5, x1:   1.0, y0: 0.90, y1: 2.60, glass: true },
            { x0:   7.5, x1:  14.0, y0: 0.90, y1: 2.60, glass: true },
            { x0:  16.5, x1:  21.5, y0: 0.90, y1: 2.60, glass: true }
        ], { nightLit: true, seed: blockSeed, outNz: 1 });

        // East Wing Outer & Courtyard Facades
        addAptCutoutWallZ(H, -23.0, 23.0, 38.88, y1, h1, extT, extCol, [
            { z0: -20.5, z1: -10.0, y0: 0.40, y1: 2.85, glass: true },
            { z0:  -8.0, z1:  -4.0, y0: 0.00, y1: 2.85, glass: false },
            { z0:  -2.0, z1:   8.0, y0: 0.40, y1: 2.85, glass: true },
            { z0:  10.5, z1:  20.5, y0: 0.40, y1: 2.85, glass: true }
        ], { nightLit: true, seed: blockSeed, outNx: 1 });
        addAptCutoutWallX(H, 24.0, 38.76, -22.88, y1, h1, extT, extCol, [{ x0: 27.2, x1: 35.8, y0: 0.40, y1: 2.85, glass: true }], { nightLit: true, seed: blockSeed, outNz: -1 });
        addAptCutoutWallX(H, 24.0, 38.76,  22.88, y1, h1, extT, extCol, [{ x0: 27.2, x1: 35.8, y0: 0.40, y1: 2.85, glass: true }], { nightLit: true, seed: blockSeed, outNz: 1 });
        addAptCutoutWallZ(H, -10.0, 10.0, 24.12, y1, h1, extT, extCol, [
            { z0: -8.0, z1: -4.0, y0: 0.00, y1: 2.85, glass: false },
            { z0: -2.2, z1:  8.6, y0: 0.40, y1: 2.85, glass: true }
        ], { nightLit: true, seed: blockSeed, outNx: -1 });

        // =========================================================================
        // 2. FLOOR 2 O-RING SLABS, EXTERIOR WALLS & 4 COURTYARD BALCONIES (`y = 8.56..12.16`)
        // =========================================================================
        H.addBox(  0.0, 8.56, -16.50, 48.0, 0.24, 12.92, '#d6cfc2', true);
        H.addBox(  0.0, 8.56,  16.50, 48.0, 0.24, 12.92, '#d6cfc2', true);
        H.addBox(-31.5, 8.56,   0.00, 14.92, 0.24, 45.92, '#d6cfc2', true);
        H.addBox( 31.5, 8.56,   0.00, 14.92, 0.24, 45.92, '#d6cfc2', true);

        for (const sZ of [-1, 1]) {
            addAptCutoutWallX(H, -24.24, 24.24, sZ * 10.12, y2, h2, extT, extCol, [
                { x0: -22.0, x1: -15.2, y0: 0.65, y1: 2.65, glass: true },
                { x0: -13.6, x1: -11.2, y0: 0.00, y1: 2.50, glass: false },
                { x0:  -9.6, x1:   9.6, y0: 0.65, y1: 2.65, glass: true },
                { x0:  11.2, x1:  13.6, y0: 0.00, y1: 2.50, glass: false },
                { x0:  15.2, x1:  22.0, y0: 0.65, y1: 2.65, glass: true }
            ], { nightLit: true, seed: blockSeed, outNz: -sZ });
            for (const bx of [-12.4, 12.4]) {
                H.addBox(bx, 8.58, sZ * 8.90, 5.2, 0.22, 2.20, '#d8d0c0', true);
                if (!isLodOnly) {
                    H.addGuardrailPath([
                        [bx - 2.56, sZ * 9.90], [bx - 2.56, sZ * 7.84], [bx + 2.56, sZ * 7.84], [bx + 2.56, sZ * 9.90]
                    ], y2, 1.02, true);
                } else {
                    H.addGlass(bx, y2, sZ * 7.84, 5.12, 1.02, 0.08, false, '#bae6fd');
                }
                for (const mx of [bx - 2.56, bx + 2.56]) {
                    H.addBox(mx, y2, sZ * 9.95, 0.14, 1.12, 0.10, '#1e293b', false);
                }
            }
            addAptCutoutWallX(H, -24.0, 24.0, sZ * 22.88, y2, h2, extT, extCol, [
                { x0: -21.5, x1: -18.8, y0: 0.85, y1: 2.55, glass: true },
                { x0: -16.5, x1: -13.0, y0: 0.85, y1: 2.55, glass: true },
                { x0:  -5.5, x1:  -2.9, y0: 0.85, y1: 2.55, glass: true },
                { x0:   0.0, x1:   3.1, y0: 0.85, y1: 2.55, glass: true },
                { x0:  10.2, x1:  13.0, y0: 0.85, y1: 2.55, glass: true },
                { x0:  15.8, x1:  18.8, y0: 0.85, y1: 2.55, glass: true }
            ], { nightLit: true, seed: blockSeed, outNz: sZ });
        }

        for (const sX of [-1, 1]) {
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
        }

        // =========================================================================
        // 3. FLOOR 3 ROOFTOP SKY-GARDEN SHELL & GLASS PENTHOUSE PAVILIONS (`y = 12.16..16.32`)
        // =========================================================================
        H.addBox(  0.0, 12.16, -16.50, 48.0, 0.44, 13.0, roofDeckCol, true);
        H.addBox(  0.0, 12.16,  16.50, 48.0, 0.44, 13.0, roofDeckCol, true);
        H.addBox(-31.5, 12.16,   0.00, 15.0, 0.44, 46.0, roofDeckCol, true);
        H.addBox( 31.5, 12.16,   0.00, 15.0, 0.44, 46.0, roofDeckCol, true);

        if (!isLodOnly) {
            H.addGuardrailPath([[-38.94, -22.94], [38.94, -22.94], [38.94, 22.94], [-38.94, 22.94], [-38.94, -22.94]], y3, 1.06, true);
            H.addGuardrailPath([[-24.06, -10.06], [24.06, -10.06], [24.06, 10.06], [-24.06, 10.06], [-24.06, -10.06]], y3, 1.06, true);
        } else {
            H.addGlass(  0.0, y3, -22.94, 77.88, 1.06, 0.08, false, '#bae6fd');
            H.addGlass(  0.0, y3,  22.94, 77.88, 1.06, 0.08, false, '#bae6fd');
            H.addGlass(-38.94, y3,  0.0,   0.08, 1.06, 45.88, false, '#bae6fd');
            H.addGlass( 38.94, y3,  0.0,   0.08, 1.06, 45.88, false, '#bae6fd');
        }

        for (const fy of [8.54, 12.22]) {
            H.addBox(  0.0, fy, -23.08, 78.30, 0.20, 0.14, darkTrim, false);
            H.addBox(  0.0, fy,  23.08, 78.30, 0.20, 0.14, darkTrim, false);
            H.addBox(-39.08, fy,   0.0,  0.14, 0.20, 46.02, darkTrim, false);
            H.addBox( 39.08, fy,   0.0,  0.14, 0.20, 46.02, darkTrim, false);
            H.addBox(  0.0, fy,  -9.92, 47.70, 0.20, 0.14, darkTrim, false);
            H.addBox(  0.0, fy,   9.92, 47.70, 0.20, 0.14, darkTrim, false);
            H.addBox(-23.92, fy,   0.0,  0.14, 0.20, 19.98, darkTrim, false);
            H.addBox( 23.92, fy,   0.0,  0.14, 0.20, 19.98, darkTrim, false);
        }

        for (const sz of [-1, 1]) {
            const cz = sz * 17.0;
            const zInner = sz * 13.5;
            const zOuter = sz * 20.5;
            H.addBox(0, y3 + 3.40, cz, 33.4, 0.32, 8.4, roofCol, true);
            addAptCutoutWallX(H, -16.12, 16.12, zInner, y3, 3.40, extT, darkTrim, [
                { x0: -14.8, x1: -2.4, y0: 0.30, y1: 2.95, glass: true },
                { x0:  -2.0, x1:  2.0, y0: 0.00, y1: 2.85, glass: false },
                { x0:   2.4, x1: 14.8, y0: 0.30, y1: 2.95, glass: true }
            ], { nightLit: true, seed: blockSeed, outNz: -sz });
            addAptCutoutWallX(H, -16.12, 16.12, zOuter, y3, 3.40, extT, darkTrim, [
                { x0: -14.8, x1: 14.8, y0: 0.30, y1: 2.95, glass: true }
            ], { nightLit: true, seed: blockSeed, outNz: sz });
            addAptCutoutWallZ(H, zInner + sz * 0.12, zOuter - sz * 0.12, -16.0, y3, 3.40, extT, darkTrim, [
                { z0: sz * 14.8, z1: sz * 19.2, y0: 0.00, y1: 2.85, glass: false }
            ]);
            addAptCutoutWallZ(H, zInner + sz * 0.12, zOuter - sz * 0.12,  16.0, y3, 3.40, extT, darkTrim, [
                { z0: sz * 14.8, z1: sz * 19.2, y0: 0.00, y1: 2.85, glass: false }
            ]);
        }

        for (const sx of [-1, 1]) {
            H.addBox(sx * 35.6, y3 + 0.015, 0.0, 4.2, 0.14, 11.6, '#16a34a', false);
            for (const tz of [-3.6, 3.6]) {
                H.addCyl(sx * 35.6, y3 + 0.15, tz, 0.16, 2.4, '#5c4028', false);
                H.addCyl(sx * 35.6, y3 + 2.40, tz, 1.35, 1.4, '#22c55e', false);
            }
        }
    });
}
