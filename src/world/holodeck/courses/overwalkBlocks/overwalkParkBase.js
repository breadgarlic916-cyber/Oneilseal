/**
 * File: src/world/holodeck/courses/overwalkBlocks/overwalkParkBase.js
 * Level 0 Sunken Arterial Streets (`y = 0.08 m`), Level 1 Curbwalks (`y = 0.32 m`),
 * Enclosed Monumental Park Retaining Perimeter (safety & prospect — enter via Level 2 Overwalk!),
 * Deep Sub-Road River Culverts (`y = -2.30 m` flowing cleanly BELOW city roads!),
 * Exterior 24-Step Overwalk Stairs (`0.32 → 5.00 m`) & Level 2 Overwalk Ring (`y = 5.00 m`)
 * for Sim 3 • Module 10: Tier L Overwalk Sanctuary Park Block (`92 × 60 m`)
 */

export function addParkStreetAndShell(H) {
    H.withZone('street_level', () => {
        // 4 Strictly Disjoint Level 0 Sunken Arterial Roads (`y = -0.35..0.08`, broken yellow centerlines)
        H.addBox(0, -0.35, -39.7, 119.8, 0.43, 8.40, '#1e293b', true);
        H.addBox(0, -0.35,  39.7, 119.8, 0.43, 8.40, '#1e293b', true);
        H.addBox(-55.7, -0.35, 0, 8.40, 0.43, 71.0, '#1e293b', true);
        H.addBox( 55.7, -0.35, 0, 8.40, 0.43, 71.0, '#1e293b', true);

        for (const sx of [-1, 1]) {
            for (let z = -33.0; z <= 33.01; z += 6.0) {
                H.addBox(sx * 55.7, 0.09, z, 0.16, 0.014, 3.0, '#facc15', false, { emissive: '#eab308', emissiveIntensity: 0.55 });
            }
        }
        for (const sz of [-1, 1]) {
            for (let x = -48.0; x <= 48.01; x += 6.0) {
                H.addBox(x, 0.09, sz * 39.7, 3.0, 0.014, 0.16, '#facc15', false, { emissive: '#eab308', emissiveIntensity: 0.55 });
            }
        }
        // Outer perimeter block curb edges
        H.addBox(0, -0.35, -45.5, 126.2, 0.67, 3.2, '#64748b', true);
        H.addBox(0, -0.35,  45.5, 126.2, 0.67, 3.2, '#64748b', true);
        H.addBox(-61.5, -0.35, 0, 3.2, 0.67, 87.8, '#64748b', true);
        H.addBox( 61.5, -0.35, 0, 3.2, 0.67, 87.8, '#64748b', true);

        // 4 Strictly Disjoint Level 1 Curbwalks (`5.50 m` wide, `y = 0.00..0.32 m`)
        H.addBox(0, 0.00, -32.75, 103.0, 0.32, 5.50, '#cbd5e1', true);
        H.addBox(0, 0.00,  32.75, 103.0, 0.32, 5.50, '#cbd5e1', true);
        H.addBox(-48.75, 0.00, 0, 5.50, 0.32, 60.0, '#cbd5e1', true);
        H.addBox( 48.75, 0.00, 0, 5.50, 0.32, 60.0, '#cbd5e1', true);

        // Warm roadside park-edge planters & street lanterns along the West & East Curbwalks
        for (const sx of [-1, 1]) {
            for (const pz of [-22.0, -8.0, 8.0, 22.0]) {
                if ((sx === -1 && pz === 22.0) || (sx === 1 && pz === -22.0)) continue; // keep stair zones open
                H.addBox(sx * 50.45, 0.32, pz, 1.15, 0.42, 2.40, '#5c4028', true);
                H.addBox(sx * 50.45, 0.74, pz, 0.95, 0.08, 2.10, '#15803d', false);
                H.addCyl(sx * 50.45, 0.82, pz, 0.12, 2.20, '#4a3220', true, {}, 8);
                H.addCyl(sx * 50.45, 3.02, pz, 1.05, 1.10, Math.abs(pz) < 12 ? '#f9a8d4' : '#22c55e', false, {}, 10);
            }
        }
        H.addPointLight(-49, 7.5,  8, 0xfef3c7, 0.65, 30);
        H.addPointLight( 49, 7.5, -8, 0xfef3c7, 0.65, 30);
    });

    // =========================================================================
    // ENCLOSED MONUMENTAL PARK PERIMETER RETAINING SHELL (`92 × 60 m`, `y = -2.04..4.76 m`)
    // Zero street-level openings — pedestrians ascend to Level 2 Overwalk (`5.00 m`) for safety & prospect!
    // =========================================================================
    // Solid North & South Perimeter Walls + Solid 4.10 m Overwalk Earth/Masonry Core (`|z| = 25.90..30.00`)
    H.addBox(0, -2.04, -27.95, 92.00, 6.80, 4.10, '#64748b', true);
    H.addBox(0, -2.04,  27.95, 92.00, 6.80, 4.10, '#64748b', true);

    // West & East Solid Perimeter Retaining Foundations (`x = ±41.90..±46.00`, `z = -25.90..+25.90`)
    // Carves ONLY the Deep Sub-Road River Culvert Tunnel (`z = -3.20..+3.20, y = -3.10..-0.35 m`) BELOW the roads!
    for (const sx of [-1, 1]) {
        const bx = sx * 43.95;
        // Solid North & South Retaining Wings flanking the river culvert (`-25.90..-3.20` & `+3.20..+25.90`)
        H.addBox(bx, -2.04, -14.55, 4.10, 6.80, 22.70, '#64748b', true);
        H.addBox(bx, -2.04,  14.55, 4.10, 6.80, 22.70, '#64748b', true);
        // Solid Bridge Arch Header ABOVE the Deep Sub-Road River Culvert (`y = -0.35..+4.76`, clear below `0.08 m` road!)
        H.addBox(bx, -0.35, 0.00, 4.10, 5.11, 6.40, '#475569', true);
        // Deep dark recessed Sub-Road Culvert Tunnel Void behind the river opening (`z = -3.20..+3.20, y = -3.10..-0.35`)
        H.addBox(sx * 46.15, -3.10, 0.00, 0.30, 2.75, 6.40, '#09111f', true);
        // Glowing cyan water-gate accent strip along the culvert crown inside the sunken park (`x = ±41.90`)
        H.addBox(sx * 41.84, -0.42, 0.00, 0.12, 0.14, 6.10, '#22d3ee', false, { emissive: '#06b6d4', emissiveIntensity: 1.25 });

        // Warm exterior stone sconces flanking the street-level Overwalk stair approach
        for (const lz of [-18.0, -6.0, 6.0, 18.0]) {
            H.addBox(sx * 46.07, 2.85, lz, 0.14, 0.42, 0.22, '#fde68a', true, { emissive: '#f59e0b', emissiveIntensity: 1.35 });
        }

        // Exterior Street-Level Wayfinding Signage directing pedestrians UP to Level 2 Overwalk Prospect!
        H.addSign(sx * 46.12, 3.65, sx < 0 ? 11.0 : -11.0, 6.4, 0.62, sx, 0,
            'SANCTUARY PARK • OVERWALK ENTRY', 'ASCEND TO LEVEL 2 (5.0 M) FOR OVERLOOK & PARK TERRACES', '#34d399');
        // Inward Sub-Road Culvert Signage facing into the sunken `-1.80 m` park (`100 mm` proud of `±41.90`!)
        H.addSign(sx * 41.80, 1.85, 0.00, 6.0, 0.62, -sx, 0,
            sx < 0 ? 'SUB-ROAD RIVER CULVERT INFLOW' : 'SUB-ROAD RIVER CULVERT OUTFLOW',
            'RIVER FLOWS -2.30 M BELOW CITY STREETS & OVERWALK', '#22d3ee');
    }

    // Exterior Architectural Pilasters along North & South Retaining Walls (flush at `±30.00`, `solid = true`)
    for (let px = -40; px <= 40; px += 10) {
        H.addBox(px, 0.32, -30.07, 0.44, 4.44, 0.14, '#475569', true);
        H.addBox(px, 0.32,  30.07, 0.44, 4.44, 0.14, '#475569', true);
    }

    // =========================================================================
    // EXTERIOR 24-STEP PUBLIC OVERWALK STAIRS (`0.32 → 5.00 m`)
    // West Stair (`z = +14.00..+23.12`, climbs South) & East Stair (`z = -14.00..-23.12`, climbs North)
    // =========================================================================
    for (let s = 0; s < 24; s++) {
        const topY = 0.32 + (s + 1) * 0.195;
        H.addBox(-47.065, 0.32,  14.19 + s * 0.38, 2.13, topY - 0.32, 0.38, '#d6cfc2', true);
        H.addBox( 47.065, 0.32, -14.19 - s * 0.38, 2.13, topY - 0.32, 0.38, '#d6cfc2', true);
    }
    // Top Landings (`z = +23.12..+25.62` on West, `z = -25.62..-23.12` on East) + Grounded Corner Piers
    H.addBox(-47.10, 4.76,  24.37, 2.20, 0.24, 2.50, '#d8d0c0', true);
    H.addBox(-47.92, 0.32,  25.34, 0.36, 4.44, 0.36, '#64748b', true);
    H.addBox( 47.10, 4.76, -24.37, 2.20, 0.24, 2.50, '#d8d0c0', true);
    H.addBox( 47.92, 0.32, -25.34, 0.36, 4.44, 0.36, '#64748b', true);

    // =========================================================================
    // LEVEL 2 OVERWALK PROMENADE RING (`4.10 m` wide, `y = 4.76..5.00 m`, strictly disjoint corners)
    // =========================================================================
    H.addBox(  0.00, 4.76, -27.95, 92.00, 0.24,  4.10, '#d8d0c0', true);
    H.addBox(  0.00, 4.76,  27.95, 92.00, 0.24,  4.10, '#d8d0c0', true);
    H.addBox(-43.95, 4.76,   0.00,  4.10, 0.24, 51.80, '#d8d0c0', true);
    H.addBox( 43.95, 4.76,   0.00,  4.10, 0.24, 51.80, '#d8d0c0', true);

    // 2 Unified Continuous 3D Mitered Outer Level 2 + Exterior Stair Balustrades (`INT-02 / INT-05`)
    H.addGuardrailPath([
        [-48.18, 0.32,  14.00], [-48.18, 5.00,  23.12], [-48.18, 5.00,  25.58],
        [-45.96, 5.00,  25.58], [-45.96, 5.00,  29.96], [ 45.96, 5.00,  29.96], [ 45.96, 5.00, -23.12]
    ], 5.00, 1.02, true);
    H.addGuardrailPath([
        [ 48.18, 0.32, -14.00], [ 48.18, 5.00, -23.12], [ 48.18, 5.00, -25.58],
        [ 45.96, 5.00, -25.58], [ 45.96, 5.00, -29.96], [-45.96, 5.00, -29.96], [-45.96, 5.00,  23.12]
    ], 5.00, 1.02, true);

    // Sculptural Timber & Lantern Sky-Vista Gateway Arches atop the West & East Overwalk Bridges (`z = ±3.8`)
    for (const sx of [-1, 1]) {
        const bx = sx * 43.95;
        for (const sz of [-1, 1]) {
            H.addBox(bx - 1.65, 5.00, sz * 3.80, 0.32, 3.60, 0.32, '#451a03', true);
            H.addBox(bx + 1.65, 5.00, sz * 3.80, 0.32, 3.60, 0.32, '#451a03', true);
            H.addBox(bx, 8.60, sz * 3.80, 4.10, 0.28, 0.40, '#78350f', false);
            H.addBox(bx, 8.20, sz * 3.80, 2.98, 0.14, 0.22, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 0.9 });
            H.addBox(bx, 7.62, sz * 3.80, 0.34, 0.44, 0.34, '#fde68a', false, { emissive: '#fbbf24', emissiveIntensity: 1.5 });
        }
    }
}
