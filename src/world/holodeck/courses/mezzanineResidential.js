/**
 * File: src/world/holodeck/courses/mezzanineResidential.js
 * Hall 1D Concept Lab — The Overwalk • Module 4: Residential Courtyard & Private Bay Stair
 *
 * Proves the complete Overwalk residential model at the 5.00 m standard:
 *  - Level 0 (`x = -16..-8, y = 0.08`): Sunken two-lane roadway
 *  - Level 1 (`x = -8..-2.5, y = 0.32`): 5.5 m roadside sidewalk + Shared Resident Parking Garage
 *    extending cleanly underneath the entire residential courtyard (`y = 0.32..4.76 m`)
 *  - Level 2 Public Overwalk (`x = -2.5..+1.6, y = 5.00`): Street-edge pedestrian promenade
 *  - Landscaped Privacy Buffer & Timber Neighborhood Gateway (`x = +1.6..+4.2`)
 *  - Car-Free Elevated Green Courtyard (`x = +4.2..+24.5, y = 5.00`): Ringed by 2-story Overwalk
 *    townhouses with real front porches. The East Focal Townhouse is WALKABLE inside—step through
 *    its front door and walk straight down its Private Interior Staircase (`5.00 m → 0.32 m`)
 *    directly into Private Reserved Garage Bay #04 beneath the courtyard!
 */

import { createHolodeckBuilder } from '../holodeckBuilder.js';

function addCourtyardTownhouse(H, cx, cz, rotDeg, wallCol, roofCol) {
    const y0 = 5.00;
    const bw = 5.4;
    const bd = 5.4;

    H.addBox(cx, y0, cz, bw, 6.2, bd, wallCol, true);
    H.addBox(cx, y0 + 6.2, cz, bw + 0.36, 0.34, bd + 0.36, roofCol, false);
    H.addBox(cx, y0 + 3.10, cz, bw + 0.14, 0.14, bd + 0.14, '#334155', false);

    const dir = rotDeg === 0 ? 1 : -1; // +1 faces +Z, -1 faces -Z
    const faceZ = cz + dir * (bd * 0.5);
    H.addBox(cx, y0, faceZ + dir * 0.72, 4.4, 0.16, 1.44, '#b48a60', true);
    H.addBox(cx, y0 + 2.86, faceZ + dir * 0.82, 4.6, 0.16, 1.68, roofCol, false);
    for (const px of [-1.95, 1.95]) {
        H.addBox(cx + px, y0 + 0.16, faceZ + dir * 1.32, 0.14, 2.70, 0.14, '#5c4028', false);
    }
    H.addBox(cx - 0.85, y0 + 0.16, faceZ + dir * 0.04, 1.05, 2.18, 0.08, '#78350f', false);
    H.addBox(cx - 0.10, y0 + 2.15, faceZ + dir * 0.10, 0.16, 0.24, 0.16, '#fef08a', false, { emissive: '#fbbf24', emissiveIntensity: 1.5 });
    H.addGlass(cx + 1.05, y0 + 0.95, faceZ + dir * 0.04, 1.65, 1.45, 0.08, false, '#fef3c7');
    H.addGlass(cx - 1.15, y0 + 3.85, faceZ + dir * 0.04, 1.55, 1.55, 0.08, false, '#fef3c7');
    H.addGlass(cx + 1.15, y0 + 3.85, faceZ + dir * 0.04, 1.55, 1.55, 0.08, false, '#fef3c7');
}

export function buildMezzanineResidentialStage(api) {
    const H = createHolodeckBuilder();
    H.addHolodeckFloor(76, 0, '#070e1a', '#1e293b');

    // ---- LEVEL 0 SUNKEN ROADWAY (`x = -16.0..-8.0, z = -16..+16, y = 0.08 m`) ----
    H.addBox(-12.0, 0.00, 0, 8.0, 0.08, 32.0, '#1e293b', true);
    H.addBox(-12.0, 0.09, 0, 0.14, 0.015, 31.6, '#facc15', false, { emissive: '#eab308', emissiveIntensity: 0.65 });
    H.addBox(-14.0, 0.22, -4.0, 1.82, 0.68, 4.0, '#38bdf8', true);
    H.addBox(-14.0, 0.90, -4.1, 1.54, 0.48, 2.0, '#0f172a', false);

    // ---- LEVEL 1 ROADSIDE SIDEWALK + WALKABLE UNDER-COURTYARD RESIDENT SHARED GARAGE (`y = 0.32..4.76 m`) ----
    H.addBox(-5.25, 0.00, 0, 5.50, 0.32, 32.0, '#cbd5e1', true);
    H.addBox(-7.90, 0.325, 3.0, 0.20, 0.015, 24.0, '#94a3b8', false);
    H.addBox(-5.25, 0.325, -10.5, 5.48, 0.015, 4.2, '#334155', false);
    H.addBox(-5.25, 0.342, -10.5, 5.10, 0.010, 0.14, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 0.7 });

    // Concrete Under-Courtyard Resident Garage Floor (`x = -2.50..+24.50, z = -15.0..+15.0, y = 0.00..0.32 m`, disjoint from sidewalk!)
    H.addBox(11.00, 0.00, 0, 27.00, 0.32, 30.00, '#334155', true);
    // Garage Exterior Walls (`y = 0.32..4.76 m`) with open street-side Vehicle Entry (`z = -12.6..-8.4`) + Ped Exit (`z = -3.6..-1.4`)
    H.addBox(-2.30, 0.32, 6.80, 0.40, 4.44, 16.40, '#64748b', true);  // z = -1.4..+15.0
    H.addBox(-2.30, 0.32, -6.00, 0.40, 4.44, 4.80, '#64748b', true);  // z = -8.4..-3.6
    H.addBox(-2.30, 0.32, -13.80, 0.40, 4.44, 2.40, '#64748b', true); // z = -15.0..-12.6
    H.addBox(-2.30, 3.80, -10.5, 0.40, 0.96, 4.2, '#475569', true);
    H.addBox(-2.30, 2.92, -2.5, 0.40, 1.84, 2.2, '#475569', true);
    H.addBox(24.30, 0.32, 0, 0.40, 4.44, 30.0, '#475569', true);      // East garage wall
    H.addBox(11.00, 0.32, 14.80, 27.0, 4.44, 0.40, '#475569', true);  // South garage wall
    H.addBox(11.00, 0.32, -14.80, 27.0, 4.44, 0.40, '#475569', true); // North garage wall
    H.addSign(-2.55, 4.30, -10.5, 4.4, 0.56, -1, 0, 'SHARED RESIDENT GARAGE', 'PRIVATE BAYS DIRECTLY BELOW HOMES', '#f59e0b');
    H.addSign(-2.55, 3.30, -2.5, 3.2, 0.48, -1, 0, 'RESIDENT PEDESTRIAN EXIT', 'TO COURTYARD STAIRS', '#34d399');

    // Interior Garage Structural Columns + Ceiling Strips + PRIVATE RESERVED BAY #04 right at the bottom of the private stair!
    for (const cx of [3.5, 10.5, 16.5]) {
        for (const cz of [-7.5, 2.5, 10.5]) {
            H.addBox(cx, 0.32, cz, 0.55, 4.44, 0.55, '#64748b', true);
        }
    }
    for (const gz of [-12.2, -3.5, 6.0]) {
        H.addBox(11.0, 4.70, gz, 22.0, 0.06, 0.26, '#e0f2fe', false, { emissive: '#bae6fd', emissiveIntensity: 1.2 });
    }
    // Reserved Private Bay #04 (`x = 18.0..23.8, z = -14.4..-11.2`) directly greeting you at the bottom of your house stair!
    H.addBox(20.9, 0.33, -12.8, 5.6, 0.015, 3.2, '#1e3a5f', false);
    H.addBox(22.4, 0.44, -12.8, 1.82, 0.68, 4.0, '#38bdf8', true);
    H.addBox(22.4, 1.12, -12.8, 1.54, 0.48, 2.0, '#0f172a', false);
    H.addBox(23.95, 1.20, -12.8, 0.22, 0.72, 0.36, '#0f172a', false);
    H.addBox(23.82, 1.48, -12.8, 0.04, 0.22, 0.22, '#34d399', false, { emissive: '#10b981', emissiveIntensity: 1.5 });
    H.addSign(20.6, 3.05, -14.52, 4.2, 0.56, 0, 1, 'PRIVATE BAY #04 • UNIT E1', 'DIRECT STAIR ACCESS TO TOWNHOUSE ABOVE', '#34d399');

    // ---- EXTERIOR 24-STEP WALL-HUGGING STAIRWAY (`x = -4.63..-2.50`, 1 cm clear of glass rail at `-4.68`!) ----
    for (let s = 0; s < 24; s++) {
        const topY = 0.32 + (s + 1) * 0.195;
        const rz = 2.57 + s * 0.38;
        H.addBox(-3.565, 0.32, rz, 2.13, topY - 0.32, 0.38, '#d6cfc2', true);
    }

    // ---- LEVEL 2 PUBLIC OVERWALK + ELEVATED COURTYARD DECK (`y = 4.76..5.00 m`, 4 STRICTLY DISJOINT SLABS -> 0 OVERLAPS!) ----
    H.addBox(8.15, 4.76, 0, 21.30, 0.24, 30.00, '#e5ded0', true);
    H.addBox(22.75, 4.76, 0, 3.50, 0.24, 30.00, '#e5ded0', true);
    H.addBox(19.90, 4.76, 6.50, 2.20, 0.24, 17.00, '#e5ded0', true);
    H.addBox(19.90, 4.76, -13.06, 2.20, 0.24, 3.88, '#e5ded0', true);
    H.addBox(-3.60, 4.76, 13.00, 2.20, 0.24, 3.00, '#e5ded0', true);
    // ONE unified continuous mitered guardrail: Stair Sloped -> Landing Outer -> 90° Back Cap!
    H.addGuardrailPath([
        [-4.68, 0.32, 2.38], [-4.68, 5.00, 11.50], [-4.68, 5.00, 14.48], [-2.52, 5.00, 14.48]
    ], 5.00, 1.02, true);

    // ---- PRIVATE INTERIOR TOWNHOUSE STAIRCASE DOWN TO RESERVED BAY #04 (`x = 18.80..21.00, z = -2.00 → -11.12`) ----
    for (let s = 0; s < 24; s++) {
        const topY = 0.32 + (s + 1) * 0.195;
        const rz = -10.93 + s * 0.38;
        H.addBox(19.90, 0.32, rz, 2.20, topY - 0.32, 0.38, '#d6cfc2', true);
    }
    H.addGlass(18.78, 5.00, -6.56, 0.08, 2.60, 9.12, true, '#bae6fd');
    H.addBox(18.78, 7.60, -6.56, 0.14, 0.18, 9.20, '#5c4028', false);
    H.addBox(21.06, 5.00, -6.56, 0.16, 2.78, 9.20, '#ebe3d3', true);
    H.addBox(19.92, 7.62, -6.56, 2.38, 0.16, 9.24, '#334155', false);
    H.addGlass(19.90, 5.00, -11.14, 2.20, 2.60, 0.08, true, '#bae6fd');

    // West Street-Edge Overwalk Glass Balustrade (`x = -2.52`, leaving `z = +11.50..+14.50` 100% OPEN for stairs!)
    H.addGuardrailPath([[-2.52, -15.00], [-2.52, 11.50]], 5.00, 1.02, true);
    for (const lz of [-10.0, -3.5, 3.5, 10.0]) {
        H.addCyl(-1.95, 5.00, lz, 0.06, 3.1, '#334155', false);
        H.addBox(-1.95, 8.10, lz, 0.24, 0.14, 0.24, '#fde68a', false, { emissive: '#fbbf24', emissiveIntensity: 1.4 });
    }

    // ---- LANDSCAPED PRIVACY BUFFER & TIMBER NEIGHBORHOOD GATEWAY (`x = +1.8..+4.2`) ----
    for (const sz of [-1, 1]) {
        H.addBox(2.90, 5.00, sz * 8.50, 1.70, 0.55, 12.20, '#94a3b8', true);
        H.addBox(2.90, 5.55, sz * 8.50, 1.35, 0.95, 11.80, '#15803d', true);
        H.addCyl(2.90, 6.45, sz * 4.2, 0.16, 1.9, '#5c4028', false);
        H.addCyl(2.90, 8.20, sz * 4.2, 1.15, 1.3, '#22c55e', false);
    }
    for (const pz of [-2.35, 2.35]) {
        H.addBox(2.90, 5.00, pz, 0.38, 3.60, 0.38, '#78350f', true);
    }
    H.addBox(2.90, 8.60, 0, 0.52, 0.36, 5.30, '#78350f', false);
    H.addSign(2.60, 8.78, 0, 5.0, 0.62, -1, 0, 'OVERWALK COURTYARD COMMONS', 'CAR-FREE LEVEL 2 NEIGHBORHOOD GREEN', '#34d399');

    // ---- CAR-FREE ELEVATED RESIDENTIAL COURTYARD PARK (`x = +4.2..+17.5, z = -7.0..+7.0`) ----
    for (const sz of [-1, 1]) {
        H.addBox(10.6, 5.00, sz * 4.5, 11.2, 0.14, 4.0, '#16a34a', false);
        for (const tx of [7.2, 14.0]) {
            H.addCyl(tx, 5.14, sz * 4.6, 0.15, 2.1, '#5c4028', false);
            H.addCyl(tx, 7.05, sz * 4.6, 1.25, 1.35, '#22c55e', false);
        }
        H.addBox(10.6, 5.00, sz * 2.30, 2.2, 0.46, 0.55, '#92400e', true);
        H.addBox(10.6, 5.46, sz * 2.52, 2.2, 0.42, 0.10, '#78350f', false);
        H.addBox(10.6, 5.00, sz * 2.02, 12.6, 0.08, 0.12, '#cbd5e1', false);
    }

    // ---- 4 COURTYARD TOWNHOUSES + 1 WALKABLE EAST FOCAL TOWNHOUSE WITH PRIVATE GARAGE FOYER ----
    addCourtyardTownhouse(H, 8.6, -11.8, 0, '#f1e7d8', '#475569');
    addCourtyardTownhouse(H, 15.2, -11.8, 0, '#e6dcd0', '#334155');
    addCourtyardTownhouse(H, 8.6, 11.8, 180, '#e8dfd1', '#334155');
    addCourtyardTownhouse(H, 15.2, 11.8, 180, '#f3eadc', '#475569');

    // Walkable East Focal Townhouse (`x = 18.6..24.2, z = -2.2..+3.6`): open front doorway straight into Private Bay Stair!
    H.addBox(17.90, 5.00, 0.70, 1.40, 0.14, 5.6, '#b48a60', true);     // Covered Front Porch (`0.14 m` smooth step up)
    H.addBox(17.85, 7.86, 0.70, 1.65, 0.16, 5.8, '#334155', false);    // Porch roof canopy
    for (const pz of [-1.95, 3.35]) {
        H.addBox(17.30, 5.14, pz, 0.14, 2.72, 0.14, '#5c4028', false);
    }
    // Open Foyer Walls leaving `x = 18.6, z = -1.4..+1.4` WIDE OPEN to enter and `z = -2.0, x = 18.8..21.0` OPEN to stairs!
    H.addBox(18.60, 5.00, 2.50, 0.24, 3.20, 2.20, '#efe5d6', true);    // South front wall beside doorway
    H.addBox(18.60, 7.60, 0.00, 0.24, 0.60, 2.80, '#efe5d6', true);    // Front doorway header
    H.addBox(22.65, 5.00, 0.70, 3.10, 6.20, 5.80, '#efe5d6', true);    // Rear living block (`x = 21.1..24.2`)
    H.addBox(19.90, 5.00, 3.50, 2.60, 6.20, 0.24, '#efe5d6', true);    // South foyer wall
    H.addBox(21.40, 8.20, 0.70, 5.80, 3.00, 5.80, '#efe5d6', false);   // Second-floor overhang above foyer
    H.addBox(21.40, 11.20, 0.70, 6.10, 0.34, 6.10, '#334155', false);  // Roof parapet
    H.addGlass(18.56, 8.95, -0.70, 0.08, 1.55, 1.75, false, '#fef3c7');
    H.addGlass(18.56, 8.95, 2.10, 0.08, 1.55, 1.75, false, '#fef3c7');
    H.addSign(18.42, 7.90, 0.0, 3.6, 0.56, -1, 0, 'UNIT E1 • WALK INSIDE', 'PRIVATE STAIR TO RESERVED BAY #04 BELOW', '#34d399');

    // Lighting & Signage
    H.addSign(11.0, 9.6, -14.6, 10.6, 1.15, 0, 1, 'MODULE 4 • OVERWALK RESIDENTIAL COURTYARD', 'WALK INTO UNIT E1 TO DESCEND PRIVATE STAIR TO BAY #04', '#34d399');
    H.addPointLight(-1.0, 8.6, 0, 0xe0f2fe, 1.6, 28);
    H.addPointLight(10.8, 10.0, 0, 0xfef3c7, 2.2, 36);
    H.addPointLight(19.9, 7.2, 0.0, 0xfde68a, 1.5, 16);  // warm foyer light
    H.addPointLight(20.2, 3.8, -12.2, 0xe0f2fe, 1.8, 22);// bright Private Bay #04 garage light!
    H.addPointLight(10.0, 3.8, -8.0, 0xfef3c7, 1.4, 24);

    // Next Module Portal cleanly on the South-East Courtyard Spur (`x = 16.5, z = +5.2`) so `z = 0` stays 100% open to Unit E1!
    H.addPortal(16.8, 5.00, 6.2, 'MODULE 5 • PRIVATE BAY STUDY', '#22d3ee');
    H.addTrigger('ump_m4_next', 16.8, 6.2, 1.4, 1.4, () => api.nextStage(), true, 4.4, 7.6);

    return {
        ...H,
        skyColor: 0x0b1628,
        ambientColor: 0xdbeafe,
        ambientIntensity: 0.66,
        spawn: { x: -0.5, y: 5.00, z: 0.0, yaw: Math.PI / 2, pitch: -0.04 },
        objective: 'Walk through the Courtyard straight into Unit E1 ahead, descend its Private Staircase down to Reserved Bay #04 in the shared garage below, then return to the Module 5 portal.',
        openingDialogue: [
            {
                speaker: 'Concept Lab • The Overwalk — Module 4: Residential Courtyard & Private Bay',
                text: 'Upgraded to the 5.0 m Overwalk standard with a real walkable Private Bay Stair: walk straight down the courtyard into Unit E1 ahead and descend its interior staircase directly to your reserved parking bay #04 inside the shared garage beneath!'
            }
        ]
    };
}
