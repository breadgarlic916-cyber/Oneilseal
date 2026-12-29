/**
 * File: src/world/holodeck/courses/mezzanineRimOverlook.js
 * Hall 1D Concept Lab — The Overwalk • Module 7: Outer Rim Overlook Balcony & Highway Gate
 *
 * Clean, spacious prototype of Outer Rim Level 2 Terminations (Decision 2.4):
 *  - Level 0 sunken road exits cleanly underneath a `4.52 m` semi-clearance city gate directly
 *    out onto the open Inter-City Highway and green cylinder valley.
 *  - Level 2 Overwalk sidewalks converge seamlessly into a purposeful Cantilevered Rim Overlook
 *    Balcony with warm cedar vista decking, panoramic glass rail, benches, shade planters, globe
 *    lanterns, and an outer 24-step Rim Trail Stairway descending to the cylinder perimeter trail.
 */

import { createHolodeckBuilder } from '../holodeckBuilder.js';

export function buildOverwalkRimOverlookStage(api) {
    const H = createHolodeckBuilder();
    H.addHolodeckFloor(84, 0, '#070e1a', '#1e293b');

    // ---- LEVEL 0: SUNKEN CITY ROAD EXITING PAST THE RIM ONTO THE OPEN INTER-CITY HIGHWAY ----
    H.addBox(0, 0.00, -7.0, 8.4, 0.08, 42.0, '#1e293b', true); // z = -28..+14
    H.addBox(-0.12, 0.09, -7.0, 0.09, 0.015, 41.6, '#facc15', false, { emissive: '#eab308', emissiveIntensity: 0.65 });
    H.addBox(0.12, 0.09, -7.0, 0.09, 0.015, 41.6, '#facc15', false, { emissive: '#eab308', emissiveIntensity: 0.65 });
    // Sleek EV heading out onto the open cylinder highway
    H.addBox(-2.1, 0.22, -16.5, 1.82, 0.68, 4.1, '#38bdf8', true);
    H.addBox(-2.1, 0.90, -16.3, 1.56, 0.52, 2.1, '#0f172a', false);

    // ---- OPEN CYLINDER VALLEY PARKLAND & OUTER RIM TRAIL OUTSIDE THE CITY TERRACE (`z = -28..-6`) ----
    for (const sx of [-1, 1]) {
        H.addBox(sx * 14.10, 0.00, -12.00, 19.80, 0.32, 12.00, '#cbd5e1', true);
        H.addBox(sx * 16.10, 0.00, -23.00, 23.80, 0.24, 10.00, '#16a34a', false);
        for (const [tx, tz] of [[8.5, -21.5], [14.5, -24.0], [20.5, -20.5], [10.5, -26.2]]) {
            H.addCyl(sx * tx, 0.24, tz, 0.20, 2.8, '#5c4028', false);
            H.addCyl(sx * tx, 2.85, tz, 1.65, 1.9, '#22c55e', false);
        }
        // Inside-City Level 1 Roadside Sidewalk (`|x| = 4.2..9.7, z = -6.0..+14.0, y = 0.00..0.32 m`)
        H.addBox(sx * 6.95, 0.00, 4.00, 5.50, 0.32, 20.00, '#cbd5e1', true);
        // City Retaining Wall & Sculptural Outer Rim Gate Pylons (`z = -6.0, y = 0.32..4.76 m`)
        H.addBox(sx * 9.90, 0.32, 4.00, 0.40, 4.44, 20.00, '#64748b', true);
        H.addBox(sx * 12.00, 0.32, -6.00, 4.60, 4.44, 0.50, '#475569', true);
        H.addCyl(sx * 4.55, 0.32, -7.20, 0.26, 4.28, '#475569', true);
        H.addCyl(sx * 4.55, 0.32, -10.80, 0.26, 4.28, '#475569', true);
        // Rim Overlook Storefront Wings set back cleanly to `z = +3.50..+14.00` so the East Rim Stairway opens onto a generous 3.88 m trailhead plaza!
        H.addBox(sx * 16.10, 0.32, 8.75, 4.20, 4.68, 10.5, '#64748b', true);
        H.addBox(sx * 16.10, 5.00, 8.75, 4.20, 5.4, 10.5, '#ebe3d3', true);
        H.addBox(sx * 16.10, 10.40, 8.75, 4.40, 0.28, 10.7, '#334155', false);
        H.addGlass(sx * 13.96, 5.35, 8.75, 0.08, 3.25, 8.2, false, '#fef3c7');
    }
    // Spacious East Rim Trailhead Plaza (`x = +14.00..+24.00, z = -6.00..+3.50`, `3.88 m` clear step-off in front of stair!)
    H.addBox(19.00, 0.00, -1.25, 10.00, 0.32, 9.50, '#cbd5e1', true);
    H.addBox(21.50, 0.32, 2.20, 2.4, 0.46, 0.60, '#92400e', true); // Trailhead resting bench
    H.addBox(21.50, 0.32, -1.50, 1.8, 0.42, 1.8, '#5c4028', true);
    H.addCyl(21.50, 0.74, -1.50, 0.16, 2.4, '#5c4028', false);
    H.addCyl(21.50, 3.00, -1.50, 1.30, 1.5, '#22c55e', false);
    H.addSign(16.10, 2.25, 3.42, 3.8, 0.54, 0, -1, 'OUTER RIM TRAILHEAD', 'GENEROUS 3.9 m LANDING PLAZA', '#34d399');

    // ---- LEVEL 2 OVERWALK PROMENADES + CANTILEVERED RIM OVERLOOK BALCONY (`y = 4.76..5.00 m`, ZERO OVERLAPS!) ----
    for (const sx of [-1, 1]) {
        H.addBox(sx * 11.85, 4.76, 4.00, 4.30, 0.24, 20.00, '#e5ded0', true);
    }
    H.addBox(0, 4.76, -9.00, 28.00, 0.24, 6.00, '#e5ded0', true);
    H.addBox(0, 4.60, -6.20, 28.00, 0.16, 0.26, '#334155', false);
    H.addBox(0, 4.60, -11.80, 28.00, 0.16, 0.26, '#334155', false);
    H.addBox(0, 5.005, -10.55, 27.60, 0.012, 2.70, '#b48a60', false);

    // Spacious Overlook Seating, Scenic Binoculars, Shade Planters & Globe Lanterns
    for (const sx of [-1, 1]) {
        H.addBox(sx * 11.2, 5.00, -11.45, 2.4, 0.46, 0.56, '#92400e', true);
        H.addBox(sx * 4.4, 5.00, -6.70, 2.4, 0.46, 0.56, '#92400e', true);
        H.addBox(sx * 7.8, 5.00, -6.95, 1.5, 0.48, 1.5, '#5c4028', true);
        H.addCyl(sx * 7.8, 5.48, -6.95, 0.14, 2.1, '#5c4028', false);
        H.addCyl(sx * 7.8, 7.45, -6.95, 1.15, 1.3, '#22c55e', false);
        H.addCyl(sx * 6.0, 5.00, -11.65, 0.07, 2.9, '#334155', false);
        H.addBox(sx * 6.0, 7.92, -11.65, 0.24, 0.22, 0.24, '#fde68a', false, { emissive: '#fbbf24', emissiveIntensity: 1.5 });
        H.addCyl(sx * 3.2, 5.00, -11.55, 0.05, 1.32, '#475569', false);
        H.addBox(sx * 3.2, 6.32, -11.60, 0.28, 0.14, 0.36, '#0f172a', false);
    }

    // ---- EAST RIM PERIMETER 24-STEP STAIRWAY (`x = +14.00..+16.13`, 1 cm clear of glass rail at `16.18`!) ----
    H.addBox(15.10, 4.76, -10.75, 2.20, 0.24, 2.50, '#e5ded0', true);
    for (let s = 0; s < 24; s++) {
        const topY = 0.32 + (s + 1) * 0.195;
        const rz = -0.57 - s * 0.38;
        H.addBox(15.065, 0.32, rz, 2.13, topY - 0.32, 0.38, '#d6cfc2', true);
    }

    // ---- 3 UNIFIED CONTINUOUS MITERED GLASS GUARDRAIL PATHS (ZERO CORNER GAPS OR DOUBLE-GLASS SEAMS!) ----
    // 1) Inner Overwalk U-Rail: West Promenade -> South Bridge Edge -> East Promenade
    H.addGuardrailPath([[-9.72, 14.00], [-9.72, -6.04], [9.72, -6.04], [9.72, 14.00]], 5.00, 1.02, true);
    // 2) Panoramic Outer Rim Vista + East Rim Stair (ONE unbroken 3D path from West Balcony down to Trailhead!)
    H.addGuardrailPath([
        [-13.96, 5.00, -6.00], [-13.96, 5.00, -11.96], [16.18, 5.00, -11.96],
        [16.18, 5.00, -9.50], [16.18, 0.32, -0.38]
    ], 5.00, 1.02, true);
    // 3) East Rim Balcony Short Guard (`x = +13.96, z = -9.50..-6.00`, leaving `-12.0..-9.5` OPEN to stairs!)
    H.addGuardrailPath([[13.96, -9.50], [13.96, -6.00]], 5.00, 1.02, true);

    // Signage & Lighting
    H.addSign(0, 4.88, -12.06, 5.2, 0.56, 0, -1, 'OVERWALK CITY GATE • 4.52 m', 'HIGHWAY EXIT BELOW BALCONY', '#facc15');
    H.addSign(0, 8.4, -11.90, 11.4, 1.20, 0, 1, 'MODULE 9 • OUTER RIM OVERLOOK & HIGHWAY GATE', 'CANTILEVERED VISTA BALCONY • SCENIC OVERLOOK • SPACIOUS TRAILHEAD STAIRS', '#22d3ee');
    H.addPointLight(0, 10.5, -8.5, 0xe0f2fe, 2.2, 42);
    H.addPointLight(-11.5, 8.6, 2.0, 0xfef3c7, 1.5, 28);
    H.addPointLight(11.5, 8.6, 2.0, 0xfef3c7, 1.5, 28);
    H.addPointLight(0, 3.6, -15.0, 0xfef3c7, 1.4, 26);

    // Next Module Portal on the Panoramic Overlook Balcony (`y = 5.00 m`, strict 3D bounds `4.4..7.6`)
    H.addPortal(0, 5.00, -9.20, 'MODULE 10 • RIVER PROXIMITY GALLERY', '#22d3ee');
    H.addTrigger('ump_m7_next', 0, -9.20, 1.4, 1.4, () => api.nextStage(), true, 4.4, 7.6);

    return {
        ...H,
        skyColor: 0x0b1628,
        ambientColor: 0xdbeafe,
        ambientIntensity: 0.68,
        spawn: { x: -11.6, y: 5.00, z: 9.0, yaw: 0.25, pitch: -0.05 },
        objective: 'Walk out onto the Cantilevered Rim Overlook Balcony above the highway exit, test the expanded East Rim Trailhead landing at the bottom of the stairs, then enter Module 10.',
        openingDialogue: [
            {
                speaker: 'Concept Lab • The Overwalk — Module 9: Outer Rim Overlook',
                text: 'Rim Overlook Balcony above the 4.52 m highway exit gate, now with a spacious 3.9 m × 10 m landscaped trailhead plaza at the foot of the East Rim Stairs. Step into the portal ahead for Module 10: the 360° River-First Proximity Gallery.'
            }
        ]
    };
}
