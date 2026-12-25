/**
 * File: src/world/interiors/cityHallTerrace.js
 * City Hall Exterior Raised +1.20 m Civic Terrace, Monumental Stairs, ADA Ramps & Architectural Columns
 *
 * Extracted from `src/world/interiors/cityHall.js` so exterior grounds, terrace stairs,
 * balustrades, planters, obelisks, and column geometry can be iterated independently.
 */

/**
 * Multi-tiered Classical Civic Column (square plinth, molded collar, cylindrical shaft,
 * necking ring, and flared abacus capital — zero coplanar faces).
 */
export function addCivicColumn(B, ux, y0, uz, totalH) {
    const plinthH = 0.24;
    const baseRingH = 0.14;
    const neckH = 0.12;
    const capH = 0.22;
    const shaftY0 = y0 + plinthH + baseRingH;
    const shaftH = Math.max(0.6, totalH - plinthH - baseRingH - neckH - capH);

    B.addBox(ux, y0, uz, 1.02, plinthH, 1.02, '#cbd5e1', true);
    B.addCyl(ux, y0 + plinthH, uz, 0.44, baseRingH, '#e2e8f0', false);
    B.addCyl(ux, shaftY0, uz, 0.36, shaftH, '#e6e2d8', true);
    B.addCyl(ux, shaftY0 + shaftH, uz, 0.42, neckH, '#e2e8f0', false);
    B.addBox(ux, y0 + totalH - capH, uz, 1.02, capH, 1.02, '#cbd5e1', false);
}

/**
 * Build the walkable exterior +1.20 m Civic Terrace, monumental stairs, flanking ADA ramps,
 * rear service stairs, balustrades, corner planters, obelisks, benches, bollards & portico.
 */
export function buildCivicTerraceExterior(B, { yTerrace, y1, innerH1, hd }) {
    // Main +1.20 m Raised Travertine Civic Terrace Plinth (`68 m × 56.5 m`, uz: -25.5 .. +31.0)
    B.addFloorSlab(0, yTerrace, 2.75, 68.0, 56.5, 'concrete', yTerrace + 0.08, true);
    B.addBox(0, 0.50, 31.04, 68.12, 0.18, 0.08, '#475569', false);
    B.addBox(0, 0.50, -25.54, 68.12, 0.18, 0.08, '#475569', false);
    B.addBox(-34.04, 0.50, 2.75, 0.08, 0.18, 56.58, '#475569', false);
    B.addBox(34.04, 0.50, 2.75, 0.08, 0.18, 56.58, '#475569', false);

    // Grand Monumental 15.6 m Front Staircase rising from Lower Plaza (+0.04 m) up to Terrace (+1.20 m)
    B.addStaircaseZ(0, 35.8, 31.0, 0.04, yTerrace, 15.6, '#d6d0c4', 0, true);

    for (const side of [-1, 1]) {
        // Stepped Limestone Cheek Walls & Glowing Civic Lantern Caps flanking the grand stairs
        B.addBox(side * 8.15, 0.04, 33.4, 0.68, 1.46, 4.85, '#cbd5e1', true);
        B.addBox(side * 8.15, 1.50, 35.55, 0.50, 0.28, 0.50, '#38bdf8', false);
        B.addBox(side * 8.15, 1.78, 35.55, 0.58, 0.08, 0.58, '#334155', false);

        // Smooth Sloped Limestone ADA Ramps + Flush Top Landings flanking the grand stairs
        B.addFloorSlab(side * 9.65, yTerrace, 32.2, 2.35, 2.40, 'concrete', yTerrace + 0.08, true);
        B.addRampX(side * 20.4, side * 10.82, 32.2, 0.04, yTerrace, 2.20, '#cbd5e1', 2);

        // Front Landing Guardrail
        B.addBox(side * 9.65, yTerrace, 33.32, 2.30, 0.14, 0.12, '#64748b', true, true);
        B.addGlass(side * 9.65, yTerrace + 0.14, 33.32, 2.26, 0.86, 0.06, true);
        B.addBox(side * 9.65, yTerrace + 1.00, 33.32, 2.34, 0.07, 0.12, '#334155', false, true);
    }

    // Rear Service Staircase descending cleanly from Rear Terrace (-25.5) down to Rear Plaza (-28.9)
    B.addStaircaseZ(0, -28.9, -25.5, 0.04, yTerrace, 3.6, '#cbd5e1', 2, true);

    // Non-Overlapping Perimeter Terrace Glass-and-Steel Balustrades
    const addRailX = (x0, x1, uz) => {
        const len = Math.abs(x1 - x0);
        const cx = (x0 + x1) * 0.5;
        B.addBox(cx, yTerrace, uz, len, 0.14, 0.14, '#64748b', true, true);
        B.addGlass(cx, yTerrace + 0.14, uz, len, 0.86, 0.06, true);
        B.addBox(cx, yTerrace + 1.00, uz, len, 0.07, 0.14, '#334155', false, true);
    };
    const addRailZ = (z0, z1, ux) => {
        const len = Math.abs(z1 - z0);
        const cz = (z0 + z1) * 0.5;
        B.addBox(ux, yTerrace, cz, 0.14, 0.14, len, '#64748b', true, true);
        B.addGlass(ux, yTerrace + 0.14, cz, 0.06, 0.86, len, true);
        B.addBox(ux, yTerrace + 1.00, cz, 0.14, 0.07, len, '#334155', false, true);
    };
    addRailX(-33.75, -10.88, 30.85);
    addRailX(10.88, 33.75, 30.85);
    addRailX(-33.75, -1.90, -25.35);
    addRailX(1.90, 33.75, -25.35);
    addRailZ(-25.25, 30.75, -33.85);
    addRailZ(-25.25, 30.75, 33.85);
    for (const sx of [-33.85, 33.85]) {
        for (const sz of [-25.35, 30.85]) {
            B.addBox(sx, yTerrace, sz, 0.22, 1.10, 0.22, '#334155', true, true);
        }
    }

    // 4 Corner Stone Planter Beds, 2 Ceremonial Civic Obelisk Flagpoles, 4 Benches & 6 Bollards
    for (const side of [-1, 1]) {
        for (const pz of [28.2, -22.8]) {
            const px = side * 31.0;
            B.addBox(px, yTerrace, pz, 2.8, 0.72, 2.8, '#cbd5e1', true);
            B.addBox(px, yTerrace + 0.72, pz, 2.96, 0.10, 2.96, '#e2e8f0', false);
            B.addBox(px, yTerrace + 0.68, pz, 2.35, 0.08, 2.35, '#4a3728', false);
            B.addCyl(px, yTerrace + 0.76, pz, 0.18, 1.25, '#5c4033', true);
            B.addCyl(px, yTerrace + 1.75, pz, 1.02, 1.55, '#3d7d47', false);
            B.addCyl(px, yTerrace + 2.85, pz, 0.66, 0.95, '#4d9454', false);
        }

        const ox = side * 15.2;
        B.addBox(ox, yTerrace, 28.4, 1.38, 0.78, 1.38, '#cbd5e1', true);
        B.addBox(ox, yTerrace + 0.78, 28.4, 1.50, 0.10, 1.50, '#475569', false);
        B.addCyl(ox, yTerrace + 0.88, 28.4, 0.11, 6.0, '#94a3b8', true);
        B.addBox(ox, yTerrace + 6.88, 28.4, 0.40, 0.40, 0.40, '#38bdf8', false);

        B.addBench(side * 23.2, yTerrace, 28.6, 3.6, true, { color: '#7a5c3a' });
        B.addBench(side * 31.6, yTerrace, 4.0, 3.6, false, { color: '#7a5c3a' });

        for (const [bxB, bzB] of [[12.8, 25.4], [20.4, 25.4], [12.8, 29.5]]) {
            B.addBox(side * bxB, yTerrace, bzB, 0.24, 0.88, 0.24, '#334155', true, true);
            B.addBox(side * bxB, yTerrace + 0.88, bzB, 0.26, 0.18, 0.26, '#38bdf8', false);
            B.addBox(side * bxB, yTerrace + 1.06, bzB, 0.30, 0.08, 0.30, '#1e293b', false, true);
        }
    }

    // Preserve Exterior Portico Canopy, 6 Columns & Roof Signboard while inside
    B.addBox(0, yTerrace + 10.45, hd + 0.42, 28.0, 1.95, 0.80, '#0f172a', false);
    B.addBox(0, yTerrace + 11.25, hd + 0.84, 24.0, 0.36, 0.20, '#38bdf8', false);
    B.addBox(0, y1 + innerH1, hd + 2.2, 22.0, 0.34, 4.4, '#1e293b', false, true);
    B.addBox(0, y1 + innerH1 - 0.03, hd + 4.3, 21.2, 0.24, 0.22, '#38bdf8', false);
    B.addFloorSlab(0, y1, hd + 2.2, 22.4, 4.6, 'concrete', 0.22, true);
    for (const cxOff of [-9.5, -5.7, -2.4, 2.4, 5.7, 9.5]) {
        B.addBox(cxOff, y1, hd + 3.8, 0.65, innerH1, 0.65, '#e6e2d8', true);
    }
}