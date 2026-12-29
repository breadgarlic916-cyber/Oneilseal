/**
 * File: src/world/interiors/libraryTerrace.js
 * Central Library Walkable +0.80 m Sandstone Reading Terrace, Stairs, ADA Ramps & Classical Columns
 *
 * Synced 1:1 with `cityBlocks/exteriors/library.js` so approaching, climbing, and entering
 * the Library transitions seamlessly from exterior shell to walk-in interior.
 */

/**
 * Multi-tiered Classical Sandstone Rotunda Column (square plinth, molded base ring,
 * fluted-look cylindrical shaft, bronze necking band, and flared sandstone capital).
 */
export function addLibraryColumn(B, ux, y0, uz, totalH) {
    const plinthH = 0.24;
    const baseRingH = 0.14;
    const neckH = 0.12;
    const capH = 0.22;
    const shaftY0 = y0 + plinthH + baseRingH;
    const shaftH = Math.max(0.6, totalH - plinthH - baseRingH - neckH - capH);

    B.addBox(ux, y0, uz, 1.00, plinthH, 1.00, '#d6cfc0', true);
    B.addCyl(ux, y0 + plinthH, uz, 0.43, baseRingH, '#e7e0d2', false);
    B.addCyl(ux, shaftY0, uz, 0.35, shaftH, '#ebe3d3', true);
    B.addCyl(ux, shaftY0 + shaftH, uz, 0.41, neckH, '#92400e', false);
    B.addBox(ux, y0 + totalH - capH, uz, 1.00, capH, 1.00, '#d6cfc0', false);
}

/**
 * Build the walkable exterior +0.80 m Sandstone Reading Terrace, monumental stairs, flanking
 * ADA ramps, rear stairs, glass-and-bronze balustrades, planters, benches, bollards & portico.
 */
export function buildLibraryTerraceExterior(B, { yTerrace, y1, innerH1, yRoof, hd }) {
    const trimCol = '#3b332b';
    const goldAcc = '#f59e0b';
    const wallCol = '#ebe3d3';

    // Raised +0.80 m Sandstone Reading Terrace Plinth (64 m × 56 m, uz: -26.5 .. +29.5)
    B.addFloorSlab(0, yTerrace, 1.5, 64.0, 56.0, 'concrete', yTerrace + 0.08, true);
    B.addBox(0, 0.36, 29.54, 64.12, 0.14, 0.08, trimCol, false);
    B.addBox(0, 0.36, -26.54, 64.12, 0.14, 0.08, trimCol, false);
    B.addBox(-32.04, 0.36, 1.5, 0.08, 0.14, 56.08, trimCol, false);
    B.addBox(32.04, 0.36, 1.5, 0.08, 0.14, 56.08, trimCol, false);

    // Monumental 14.0 m Front Staircase rising from Lower Garden Court (+0.04 m) to Terrace (+0.80 m)
    B.addStaircaseZ(0, 33.0, 29.5, 0.04, yTerrace, 14.0, '#d8d0c0', 0, true);

    for (const side of [-1, 1]) {
        // Sandstone Cheek Walls & Warm Amber Lantern Caps flanking the grand stairs
        B.addBox(side * 7.34, 0.04, 31.25, 0.64, 1.12, 3.55, '#d6cfc0', true);
        B.addBox(side * 7.34, 1.16, 32.78, 0.46, 0.24, 0.46, goldAcc, false);
        B.addBox(side * 7.34, 1.40, 32.78, 0.54, 0.08, 0.54, trimCol, false);

        // Smooth Sloped Sandstone ADA Ramps + Flush Top Landings
        B.addFloorSlab(side * 8.68, yTerrace, 30.65, 2.04, 2.30, 'concrete', yTerrace + 0.08, true);
        B.addRampX(side * 17.2, side * 9.70, 30.65, 0.04, yTerrace, 2.10, '#d6cfc0', 2);

        // Landing Guardrail
        B.addBox(side * 8.68, yTerrace, 31.72, 2.00, 0.14, 0.12, '#78716c', true, true);
        B.addGlass(side * 8.68, yTerrace + 0.14, 31.72, 1.96, 0.84, 0.06, true);
        B.addBox(side * 8.68, yTerrace + 0.98, 31.72, 2.04, 0.07, 0.12, trimCol, false, true);
    }

    // Rear Service Staircase descending cleanly from Rear Terrace (-26.5) to Rear Plaza (-29.2)
    B.addStaircaseZ(0, -29.2, -26.5, 0.04, yTerrace, 3.4, '#d1c9ba', 2, true);

    // Non-Overlapping Perimeter Glass-and-Bronze Terrace Balustrades
    const addRailX = (x0, x1, uz) => {
        const len = Math.abs(x1 - x0);
        const cx = (x0 + x1) * 0.5;
        B.addBox(cx, yTerrace, uz, len, 0.14, 0.14, '#78716c', true, true);
        B.addGlass(cx, yTerrace + 0.14, uz, len, 0.84, 0.06, true);
        B.addBox(cx, yTerrace + 0.98, uz, len, 0.07, 0.14, trimCol, false, true);
    };
    const addRailZ = (z0, z1, ux) => {
        const len = Math.abs(z1 - z0);
        const cz = (z0 + z1) * 0.5;
        B.addBox(ux, yTerrace, cz, 0.14, 0.14, len, '#78716c', true, true);
        B.addGlass(ux, yTerrace + 0.14, cz, 0.06, 0.84, len, true);
        B.addBox(ux, yTerrace + 0.98, cz, 0.14, 0.07, len, trimCol, false, true);
    };
    addRailX(-31.75, -9.75, 29.35);
    addRailX(9.75, 31.75, 29.35);
    addRailX(-31.75, -1.80, -26.35);
    addRailX(1.80, 31.75, -26.35);
    addRailZ(-26.25, 29.25, -31.85);
    addRailZ(-26.25, 29.25, 31.85);
    for (const sx of [-31.85, 31.85]) {
        for (const sz of [-26.35, 29.35]) {
            B.addBox(sx, yTerrace, sz, 0.22, 1.08, 0.22, trimCol, true, true);
        }
    }

    // 4 Corner Planters with Ornamental Trees, 4 Reading Benches & 6 Warm Illuminated Bollards
    for (const side of [-1, 1]) {
        for (const pz of [26.8, -23.8]) {
            const px = side * 29.3;
            B.addBox(px, yTerrace, pz, 2.6, 0.70, 2.6, '#d6cfc0', true);
            B.addBox(px, yTerrace + 0.70, pz, 2.76, 0.10, 2.76, '#e7e0d2', false);
            B.addBox(px, yTerrace + 0.66, pz, 2.15, 0.08, 2.15, '#4a3728', false);
            B.addCyl(px, yTerrace + 0.74, pz, 0.17, 1.20, '#5c4033', true);
            B.addCyl(px, yTerrace + 1.70, pz, 0.98, 1.50, '#3d7d47', false);
            B.addCyl(px, yTerrace + 2.76, pz, 0.62, 0.92, '#4d9454', false);
        }

        B.addBench(side * 20.6, yTerrace, 27.2, 3.6, true, { color: '#6b4c32' });
        B.addBench(side * 29.8, yTerrace, 2.0, 3.8, false, { color: '#6b4c32' });

        for (const [bxB, bzB] of [[12.6, 25.8], [18.8, 25.8], [12.6, 28.4]]) {
            B.addBox(side * bxB, yTerrace, bzB, 0.22, 0.84, 0.22, trimCol, true, true);
            B.addBox(side * bxB, yTerrace + 0.84, bzB, 0.24, 0.18, 0.24, '#fbbf24', false);
            B.addBox(side * bxB, yTerrace + 1.02, bzB, 0.28, 0.07, 0.28, '#1e293b', false, true);
        }
    }

    // Preserve Exterior 6-Column Portico Canopy & Roof Signboard while inside
    B.addBox(0, yRoof + 0.10, hd + 0.42, 28.0, 1.85, 0.80, '#1e293b', false);
    B.addBox(0, yRoof + 0.88, hd + 0.84, 24.4, 0.36, 0.20, goldAcc, false);
    B.addBox(0, y1 + innerH1, hd + 2.1, 21.2, 0.34, 4.2, trimCol, false, true);
    B.addBox(0, y1 + innerH1 + 0.06, hd + 4.26, 20.4, 0.22, 0.12, goldAcc, false);
    B.addFloorSlab(0, y1, hd + 2.1, 21.6, 4.4, 'concrete', 0.22, true);
    for (const cxOff of [-9.0, -5.4, -2.2, 2.2, 5.4, 9.0]) {
        B.addCyl(cxOff, y1, hd + 3.6, 0.34, innerH1, wallCol, true);
    }
}
