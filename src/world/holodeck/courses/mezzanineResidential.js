/**
 * File: src/world/holodeck/courses/mezzanineResidential.js
 * Hall 1D Concept Lab — Module 4: Residential Block & Elevated Courtyard Deck
 *
 * Solves residential blocks in the Two-Tier Mezzanine City cleanly:
 *  - Level 0 (`x = -16..-8, y = 0.08`): Sunken two-lane roadway
 *  - Level 1 (`x = -8..-2.5, y = 0.32`): 5.5 m roadside sidewalk + shared Resident Parking Garage
 *    entry + Resident Pedestrian Exit + exterior wall-hugging stairs up to Level 2
 *  - Level 2 Public Mezzanine (`x = -2.5..+1.6, y = 3.60`): Street-edge pedestrian promenade
 *  - Landscaped Privacy Buffer & Timber Neighborhood Gateway (`x = +1.6..+4.2`): Low hedges,
 *    planters, and a framed archway separating busy public sidewalks from quiet home frontages
 *  - Car-Free Elevated Green Courtyard (`x = +4.2..+24.5, y = 3.60`): Shared shaded garden lawn
 *    ringed on 3 sides by 2-story modern townhouses with real front porches and trees
 */

import { createHolodeckBuilder } from '../holodeckBuilder.js';

function addCourtyardTownhouse(H, cx, cz, rotDeg, wallCol, roofCol) {
    // Axis-aligned 2-story townhouse with covered front porch facing the courtyard center
    // rotDeg: 0 -> porch faces +Z (South), 180 -> porch faces -Z (North), 270 -> porch faces -X (West)
    const y0 = 3.60;
    const isEW = rotDeg === 270;
    const bw = isEW ? 5.2 : 5.4;
    const bd = isEW ? 7.2 : 5.4;

    // Main 2-story volume + crisp architectural parapet roof
    H.addBox(cx, y0, cz, bw, 6.2, bd, wallCol, true);
    H.addBox(cx, y0 + 6.2, cz, bw + 0.36, 0.34, bd + 0.36, roofCol, false);
    H.addBox(cx, y0 + 3.10, cz, bw + 0.14, 0.14, bd + 0.14, '#334155', false);

    if (rotDeg === 0 || rotDeg === 180) {
        const dir = rotDeg === 0 ? 1 : -1; // +1 faces +Z, -1 faces -Z
        const faceZ = cz + dir * (bd * 0.5);
        // Covered Front Porch deck (`1.4 m` deep), canopy roof, and twin timber posts
        H.addBox(cx, y0, faceZ + dir * 0.72, 4.4, 0.16, 1.44, '#b48a60', true);
        H.addBox(cx, y0 + 2.86, faceZ + dir * 0.82, 4.6, 0.16, 1.68, roofCol, false);
        for (const px of [-1.95, 1.95]) {
            H.addBox(cx + px, y0 + 0.16, faceZ + dir * 1.32, 0.14, 2.70, 0.14, '#5c4028', false);
        }
        // Front door + warm porch lantern + ground & upper-floor windows
        H.addBox(cx - 0.85, y0 + 0.16, faceZ + dir * 0.04, 1.05, 2.18, 0.08, '#78350f', false);
        H.addBox(cx - 0.10, y0 + 2.15, faceZ + dir * 0.10, 0.16, 0.24, 0.16, '#fef08a', false, { emissive: '#fbbf24', emissiveIntensity: 1.5 });
        H.addGlass(cx + 1.05, y0 + 0.95, faceZ + dir * 0.04, 1.65, 1.45, 0.08, false, '#fef3c7');
        H.addGlass(cx - 1.15, y0 + 3.85, faceZ + dir * 0.04, 1.55, 1.55, 0.08, false, '#fef3c7');
        H.addGlass(cx + 1.15, y0 + 3.85, faceZ + dir * 0.04, 1.55, 1.55, 0.08, false, '#fef3c7');
    } else {
        // West-facing focal townhouse (`porch faces -X`)
        const faceX = cx - bw * 0.5;
        H.addBox(faceX - 0.72, y0, cz, 1.44, 0.16, 5.2, '#b48a60', true);
        H.addBox(faceX - 0.82, y0 + 2.86, cz, 1.68, 0.16, 5.4, roofCol, false);
        for (const pz of [-2.35, 2.35]) {
            H.addBox(faceX - 1.32, y0 + 0.16, cz + pz, 0.14, 2.70, 0.14, '#5c4028', false);
        }
        H.addBox(faceX - 0.04, y0 + 0.16, cz, 0.08, 2.18, 1.15, '#78350f', false);
        H.addBox(faceX - 0.10, y0 + 2.15, cz + 0.85, 0.16, 0.24, 0.16, '#fef08a', false, { emissive: '#fbbf24', emissiveIntensity: 1.5 });
        for (const wz of [-1.75, 1.75]) {
            H.addGlass(faceX - 0.04, y0 + 0.95, cz + wz, 0.08, 1.45, 1.55, false, '#fef3c7');
            H.addGlass(faceX - 0.04, y0 + 3.85, cz + wz, 0.08, 1.55, 1.75, false, '#fef3c7');
        }
    }
}

export function buildMezzanineResidentialStage(api) {
    const H = createHolodeckBuilder();
    H.addHolodeckFloor(72, 0, '#070e1a', '#1e293b');

    // ---- LEVEL 0 SUNKEN ROADWAY (`x = -16.0..-8.0, z = -16..+16, y = 0.08 m`) ----
    H.addBox(-12.0, 0.00, 0, 8.0, 0.08, 32.0, '#1e293b', true);
    H.addBox(-12.0, 0.09, 0, 0.14, 0.015, 31.6, '#facc15', false, { emissive: '#eab308', emissiveIntensity: 0.65 });
    H.addBox(-14.0, 0.22, -4.0, 1.82, 0.68, 4.0, '#38bdf8', true);
    H.addBox(-14.0, 0.90, -4.1, 1.54, 0.48, 2.0, '#0f172a', false);

    // ---- LEVEL 1 ROADSIDE SIDEWALK + SHARED UNDER-BLOCK RESIDENT GARAGE FACADE (`x = -8.0..-2.5, y = 0.32 m`) ----
    H.addBox(-5.25, 0.00, 0, 5.50, 0.32, 32.0, '#cbd5e1', true);
    H.addBox(-7.90, 0.325, 3.0, 0.20, 0.015, 24.0, '#94a3b8', false);
    H.addBox(-5.25, 0.325, -10.5, 5.48, 0.015, 4.2, '#334155', false); // clear sightline driveway apron
    H.addBox(-5.25, 0.342, -10.5, 5.10, 0.010, 0.14, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 0.7 });

    // Tier-1 → Tier-2 Retaining Wall enclosing the Resident Shared Garage below the Courtyard (`x = -2.30`)
    H.addBox(-2.30, 0.32, 3.3, 0.40, 3.04, 23.4, '#64748b', true);
    H.addBox(-2.30, 0.32, -13.8, 0.40, 3.04, 2.4, '#64748b', true);
    H.addBox(-2.30, 2.68, -10.5, 0.40, 0.68, 4.2, '#475569', true);
    H.addBox(-1.90, 0.32, -10.5, 0.36, 2.36, 4.0, '#0b1220', true);
    H.addSign(-2.55, 3.04, -10.5, 4.0, 0.54, -1, 0, 'SHARED RESIDENT GARAGE', 'ALL CARS KEPT UNDER COURTYARD', '#f59e0b');
    H.addGlass(-2.52, 0.32, -2.5, 0.08, 2.40, 2.2, false, '#bae6fd');
    H.addSign(-2.55, 2.98, -2.5, 3.0, 0.46, -1, 0, 'RESIDENT PEDESTRIAN EXIT', 'TO COURTYARD STAIRS', '#34d399');

    // Exterior Wall-Hugging Stairway (`x = -4.70..-2.50`, climbing `z = +3.50 → +11.50` up to Level 2!)
    for (let s = 0; s < 16; s++) {
        const topY = 0.32 + (s + 1) * 0.205;
        const rz = 3.75 + s * 0.50; // 3.75 .. 11.25 (meets Stair-Top Landing flush at z = 11.50!)
        H.addBox(-3.60, 0.32, rz, 2.20, topY - 0.32, 0.50, '#d6cfc2', true);
        H.addGlass(-4.68, topY, rz, 0.06, 0.96, 0.50, false, '#bae6fd');
    }

    // ---- LEVEL 2 PUBLIC MEZZANINE + ELEVATED RESIDENTIAL COURTYARD DECK (`y = 3.36..3.60`, ZERO OVERLAPS!) ----
    // Main Level 2 Deck (`x = -2.50..+24.50, z = -15.0..+15.0`)
    H.addBox(11.00, 3.36, 0, 27.00, 0.24, 30.00, '#e5ded0', true);
    // Stair-Top Landing (`x = -4.70..-2.50, z = +11.50..+14.50`, meets Main Deck cleanly at x = -2.50!)
    H.addBox(-3.60, 3.36, 13.00, 2.20, 0.24, 3.00, '#e5ded0', true);
    H.addGlass(-4.68, 3.60, 13.00, 0.08, 1.02, 2.96, true, '#bae6fd');
    H.addBox(-4.68, 4.62, 13.00, 0.11, 0.06, 2.96, '#78350f', false);
    H.addGlass(-3.60, 3.60, 14.48, 2.16, 1.02, 0.08, true, '#bae6fd');
    H.addBox(-3.60, 4.62, 14.48, 2.16, 0.06, 0.11, '#78350f', false);

    // West Street-Edge Mezzanine Glass Balustrade (`x = -2.52`, leaving `z = +11.50..+14.50` 100% OPEN for stairs!)
    H.addGlass(-2.52, 3.60, -1.75, 0.08, 1.02, 26.50, true, '#bae6fd');
    H.addBox(-2.52, 4.62, -1.75, 0.11, 0.06, 26.50, '#78350f', false);
    // Mezzanine Streetlamps along the public promenade
    for (const lz of [-10.0, -3.5, 3.5, 10.0]) {
        H.addCyl(-1.95, 3.60, lz, 0.06, 3.1, '#334155', false);
        H.addBox(-1.95, 6.70, lz, 0.24, 0.14, 0.24, '#fde68a', false, { emissive: '#fbbf24', emissiveIntensity: 1.4 });
    }

    // ---- LANDSCAPED PRIVACY BUFFER & TIMBER NEIGHBORHOOD GATEWAY (`x = +1.8..+4.2`) ----
    // Separates public street-edge Mezzanine (`x = -2.5..+1.6`) from the quiet Residential Courtyard (`x = +4.2..+24.5`)!
    for (const sz of [-1, 1]) {
        // Low stone planter walls + lush evergreen privacy hedges flanking the 4.4 m central archway (`|z| = 2.4..14.6`)
        H.addBox(2.90, 3.60, sz * 8.50, 1.70, 0.55, 12.20, '#94a3b8', true);
        H.addBox(2.90, 4.15, sz * 8.50, 1.35, 0.95, 11.80, '#15803d', true);
        // Ornamental gateway trees framing the threshold
        H.addCyl(2.90, 5.05, sz * 4.2, 0.16, 1.9, '#5c4028', false);
        H.addCyl(2.90, 6.80, sz * 4.2, 1.15, 1.3, '#22c55e', false);
    }
    // Framed Timber & Steel Neighborhood Archway (`z = -2.4..+2.4`, 4.4 m wide open threshold!)
    for (const pz of [-2.35, 2.35]) {
        H.addBox(2.90, 3.60, pz, 0.38, 3.60, 0.38, '#78350f', true);
    }
    H.addBox(2.90, 7.20, 0, 0.52, 0.36, 5.30, '#78350f', false);
    H.addSign(2.60, 7.38, 0, 4.8, 0.62, -1, 0, 'COURTYARD COMMONS • RESIDENTS', 'CAR-FREE LEVEL 2 NEIGHBORHOOD GREEN', '#34d399');

    // ---- CAR-FREE ELEVATED RESIDENTIAL COURTYARD PARK (`x = +4.2..+18.0, z = -7.0..+7.0`) ----
    // Central stone garden walk (`z = -1.8..+1.8`) + twin lush raised garden lawns (`|z| = 2.4..6.6`, ZERO z-fighting!)
    for (const sz of [-1, 1]) {
        H.addBox(10.8, 3.60, sz * 4.5, 11.6, 0.14, 4.0, '#16a34a', false);
        // Courtyard shade trees + warm timber benches facing the central walk
        for (const tx of [7.2, 14.2]) {
            H.addCyl(tx, 3.74, sz * 4.6, 0.15, 2.1, '#5c4028', false);
            H.addCyl(tx, 5.65, sz * 4.6, 1.25, 1.35, '#22c55e', false);
        }
        H.addBox(10.8, 3.60, sz * 2.30, 2.2, 0.46, 0.55, '#92400e', true);
        H.addBox(10.8, 4.06, sz * 2.52, 2.2, 0.42, 0.10, '#78350f', false);
    }
    // Crisp decorative garden path edge curbs along the central promenade (`z = ±2.0`)
    for (const sz of [-1, 1]) {
        H.addBox(10.8, 3.60, sz * 2.02, 12.6, 0.08, 0.12, '#cbd5e1', false);
    }

    // ---- 5 MODERN 2-STORY COURTYARD TOWNHOUSES WITH REAL FRONT PORCHES ----
    addCourtyardTownhouse(H, 8.6, -11.8, 0, '#f1e7d8', '#475569');   // NW Townhouse (porch faces +Z)
    addCourtyardTownhouse(H, 15.2, -11.8, 0, '#e6dcd0', '#334155');  // NE Townhouse (porch faces +Z)
    addCourtyardTownhouse(H, 8.6, 11.8, 180, '#e8dfd1', '#334155');  // SW Townhouse (porch faces -Z)
    addCourtyardTownhouse(H, 15.2, 11.8, 180, '#f3eadc', '#475569'); // SE Townhouse (porch faces -Z)
    addCourtyardTownhouse(H, 21.4, 0.0, 270, '#efe5d6', '#334155');  // East Focal Townhouse (porch faces -X)

    // Lighting & Signage
    H.addSign(11.0, 8.2, -14.6, 9.8, 1.15, 0, 1, 'MODULE 4 • RESIDENTIAL COURTYARD BLOCK', 'SHARED GARAGE BELOW • PRIVACY BUFFER • CAR-FREE LEVEL 2 HOMES', '#34d399');
    H.addPointLight(-1.0, 7.2, 0, 0xe0f2fe, 1.6, 26);
    H.addPointLight(10.8, 8.5, 0, 0xfef3c7, 2.1, 34);
    H.addPointLight(11.5, 6.8, -7.5, 0xfde68a, 1.3, 22);
    H.addPointLight(11.5, 6.8, 7.5, 0xfde68a, 1.3, 22);

    // Next Module Portal on the courtyard garden walk (`y = 3.60 m`, strict 3D vertical bounds `3.0..6.2`)
    H.addPortal(15.2, 3.60, 0, 'MODULE 5 • CIVIC PARK & CANAL', '#22d3ee');
    H.addTrigger('ump_m4_next', 15.2, 0, 1.4, 1.4, () => api.nextStage(), true, 3.0, 6.2);

    return {
        ...H,
        skyColor: 0x0b1628,
        ambientColor: 0xdbeafe,
        ambientIntensity: 0.66,
        spawn: { x: -0.5, y: 3.60, z: 0.0, yaw: Math.PI / 2, pitch: -0.04 },
        objective: 'Step through the Timber Neighborhood Gateway from the public Level 2 Mezzanine into the quiet car-free Residential Courtyard, inspect the porches & stairs, then enter Module 5.',
        openingDialogue: [
            {
                speaker: 'Concept Lab • Module 4: Residential Courtyard Block',
                text: 'Proposed residential solution: keep all vehicles in the shared garage beneath Level 2, buffer the busy Mezzanine sidewalk with evergreen hedges and a neighborhood gateway, and open into a quiet car-free Level 2 garden courtyard ringed by front-porch townhouses.'
            }
        ]
    };
}
