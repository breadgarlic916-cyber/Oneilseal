/**
 * File: src/world/holodeck/courses/mezzanineGarage.js
 * Hall 1D Concept Lab — The Overwalk • Module 3: Under-Block Parking Garage (4.44 m Ceiling)
 *
 * Upgraded to the 5.00 m Overwalk Standard:
 *  - Wide 5.5 m clear-sightline driveway apron off the sunken road into the open-bay garage
 *  - Generous 4.44 m interior ceiling (`y = 0.32..4.76 m`) so both cars and tall urban delivery
 *    box vans fit cleanly underneath blocks in crisp orthogonal 6.0 m structural bays
 *  - Internal curb-protected Pedestrian Walkway (`y = 0.50 m`, broken cleanly at drive-lane zebra
 *    crosswalk) guiding drivers out the Pedestrian Exit to Level 1 and up the 24-step exterior stairs
 *  - Optional Glass Park Elevator Core in the rear corner for select major blocks
 */

import { createHolodeckBuilder } from '../holodeckBuilder.js';

export function buildUnderBlockGarageStage(api) {
    const H = createHolodeckBuilder();
    H.addHolodeckFloor(72, 0, '#070e1a', '#1e293b');

    // ---- LEVEL 0 SUNKEN ROADWAY (`x = -17..-9, z = -17..+16, y = 0.08 m`) ----
    H.addBox(-13.0, 0.00, -0.5, 8.0, 0.08, 33.0, '#1e293b', true);
    H.addBox(-13.0, 0.09, -0.5, 0.14, 0.015, 32.6, '#facc15', false, { emissive: '#eab308', emissiveIntensity: 0.65 });

    // ---- LEVEL 1 ROADSIDE SIDEWALK (`x = -9.0..-3.5`, `y = 0.00..0.32 m`, 5.5 m clear apron!) ----
    H.addBox(-6.25, 0.00, -0.5, 5.50, 0.32, 33.0, '#cbd5e1', true);
    H.addBox(-8.90, 0.325, -5.0, 0.20, 0.015, 22.0, '#94a3b8', false);
    H.addBox(-8.90, 0.325, 13.5, 0.20, 0.015, 5.0, '#94a3b8', false);
    // Clear Driveway Apron leading into the Garage Entry (`z = +6.0..+11.0`)
    H.addBox(-6.25, 0.325, 8.5, 5.48, 0.015, 5.0, '#334155', false);
    H.addBox(-6.25, 0.342, 8.5, 5.10, 0.010, 0.14, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 0.7 });

    // ---- UNDER-BLOCK PARKING GARAGE INTERIOR (`x = -3.5..+18.5, z = -14..+14, y = 0.32..4.76 m`, 4.44 m CEILING!) ----
    H.addBox(7.5, 0.00, 0, 22.0, 0.32, 28.0, '#334155', true); // concrete garage deck (`y = 0.32`)
    // Perimeter garage walls (`x = -3.5` west front wall with tall 3.78 m vehicle bay `z = +6..+11` + Ped Exit `z = -2..-5`)
    H.addBox(-3.5, 0.32, 12.6, 0.40, 4.44, 2.8, '#64748b', true);
    H.addBox(-3.5, 0.32, 2.0, 0.40, 4.44, 8.0, '#64748b', true);  // z = -2.0..+6.0
    H.addBox(-3.5, 0.32, -9.5, 0.40, 4.44, 9.0, '#64748b', true); // z = -14.0..-5.0
    H.addBox(-3.5, 4.10, 8.5, 0.40, 0.66, 5.0, '#475569', true);  // tall 3.78 m vehicle entry lintel!
    H.addBox(-3.5, 2.92, -3.5, 0.40, 1.84, 3.0, '#475569', true); // pedestrian exit lintel
    H.addBox(18.5, 0.32, 0, 0.40, 4.44, 28.0, '#475569', true);   // East back wall
    H.addBox(7.5, 0.32, 14.0, 22.4, 4.44, 0.40, '#475569', true); // South wall
    H.addBox(7.5, 0.32, -14.0, 22.4, 4.44, 0.40, '#475569', true);// North wall

    // Orthogonal Structural Garage Column Grid (`6.0 m` bays aligned cleanly with stall lines -> ZERO clipping!)
    for (const cx of [0.5, 6.5, 12.5]) {
        for (const cz of [-8.5, -1.6, 5.0, 12.2]) {
            H.addBox(cx, 0.32, cz, 0.55, 4.44, 0.55, '#64748b', true);
            H.addBox(cx, 1.45, cz, 0.59, 0.24, 0.59, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 0.45 });
        }
    }
    for (const lz of [-6.0, 1.0, 8.5]) {
        H.addBox(7.5, 4.70, lz, 18.0, 0.06, 0.28, '#e0f2fe', false, { emissive: '#bae6fd', emissiveIntensity: 1.35 });
    }

    // ---- INTERNAL CURB-PROTECTED PEDESTRIAN WALKWAY INSIDE GARAGE (`y = 0.50 m`, raised `0.18 m` curb!) ----
    H.addBox(-0.9, 0.32, -3.5, 4.8, 0.18, 2.2, '#e5ded0', true);  // West segment (`x = -3.3..+1.5`)
    H.addBox(10.0, 0.32, -3.5, 11.0, 0.18, 2.2, '#e5ded0', true); // East segment (`x = +4.5..+15.5`)
    for (let zx = 1.9; zx <= 4.1; zx += 0.55) {
        H.addBox(zx, 0.33, -3.5, 0.26, 0.015, 2.0, '#f8fafc', false);
    }
    for (const [wx, wl] of [[-0.9, 4.7], [10.0, 10.9]]) {
        H.addBox(wx, 0.505, -2.44, wl, 0.012, 0.10, '#facc15', false, { emissive: '#eab308', emissiveIntensity: 0.5 });
        H.addBox(wx, 0.505, -4.56, wl, 0.012, 0.10, '#facc15', false, { emissive: '#eab308', emissiveIntensity: 0.5 });
    }

    // Painted Parking Stalls + Parked EV Cars + Tall Urban Delivery Box Van (`h = 3.05 m`, showing 4.44 m ceiling!)
    for (let sx = 0.5; sx <= 15.5; sx += 3.0) {
        H.addBox(sx, 0.33, -11.2, 0.09, 0.012, 4.4, '#cbd5e1', false);
        H.addBox(sx, 0.33, 2.2, 0.09, 0.012, 4.4, '#cbd5e1', false);
    }
    for (const [vx, vz, col] of [[2.0, -11.2, '#38bdf8'], [8.0, -11.2, '#e2e8f0'], [14.0, -11.2, '#94a3b8'], [14.0, 2.2, '#f59e0b']]) {
        H.addBox(vx, 0.44, vz, 1.82, 0.68, 4.0, col, true);
        H.addBox(vx, 1.12, vz, 1.54, 0.48, 2.0, '#0f172a', false);
    }
    // Tall Urban Delivery Box Van parked cleanly inside South Bay (`x = 11.0, z = 2.2`, top y = 3.45 m << 4.76 m ceiling!)
    H.addBox(11.0, 0.55, 1.7, 2.10, 2.85, 3.6, '#f8fafc', true);
    H.addBox(11.0, 0.55, 4.1, 2.00, 1.75, 1.3, '#0ea5e9', true);
    H.addBox(11.0, 1.55, 4.76, 1.80, 0.68, 0.08, '#0f172a', false);

    // Optional Direct Elevator Core to Level 2 Park (`x = 16.8, z = -3.5`) — select major blocks only!
    H.addBox(16.8, 0.32, -3.5, 2.6, 4.44, 2.6, '#1e293b', true);
    H.addGlass(15.46, 0.50, -3.5, 0.08, 2.50, 1.8, false, '#22d3ee');
    H.addSign(15.38, 3.45, -3.5, 3.6, 0.52, -1, 0, 'OPTIONAL PARK ELEVATOR', 'SELECT MAJOR BLOCKS ONLY', '#22d3ee');

    // ---- EXTERIOR 24-STEP WALL-HUGGING STAIRWAY (`x = -5.63..-3.50`, 1 cm clear of glass rail at `-5.68`!) ----
    for (let s = 0; s < 24; s++) {
        const topY = 0.32 + (s + 1) * 0.195;
        const rz = -5.27 - s * 0.38; // -5.08 .. -14.20 (meets Stair-Top Landing flush at -14.20!)
        H.addBox(-4.565, 0.32, rz, 2.13, topY - 0.32, 0.38, '#d6cfc2', true);
    }

    // ---- LEVEL 2 OVERWALK & GARAGE ROOF DECK ABOVE (`y = 4.76..5.00 m`, strictly disjoint -> ZERO z-fighting!) ----
    H.addBox(7.60, 4.76, -1.25, 22.20, 0.24, 30.90, '#e5ded0', true);
    H.addBox(-4.60, 4.76, -15.45, 2.20, 0.24, 2.50, '#e5ded0', true);
    // ONE unified continuous mitered guardrail: Stair Sloped -> Landing Outer -> 90° Back Cap (ZERO gaps or seams!)
    H.addGuardrailPath([
        [-5.68, 0.32, -5.08], [-5.68, 5.00, -14.20], [-5.68, 5.00, -16.66], [-3.52, 5.00, -16.66]
    ], 5.00, 1.02, true);
    // West Level 2 Edge Rail (`z = -14.20..+14.20`, leaving `z = -16.70..-14.20` 100% OPEN from stairs onto deck!)
    H.addGuardrailPath([[-3.52, -14.20], [-3.52, 14.20]], 5.00, 1.02, true);
    // Rooftop Elevator Glass Headhouse directly above the optional Park Elevator (`x = 16.8, z = -3.5`) + Park Planters!
    H.addBox(16.8, 5.00, -3.5, 2.8, 3.2, 2.8, '#334155', true);
    H.addGlass(15.36, 5.20, -3.5, 0.08, 2.6, 2.0, false, '#22d3ee');
    H.addSign(15.28, 7.95, -3.5, 3.4, 0.50, -1, 0, 'PARK ELEVATOR HEADHOUSE', 'OPTIONAL DIRECT GARAGE ACCESS', '#22d3ee');
    for (const [px, pz] of [[7.5, -6.5], [7.5, 4.5], [12.5, 8.5]]) {
        H.addBox(px, 5.00, pz, 2.6, 0.42, 2.6, '#5c4028', true);
        H.addBox(px, 5.42, pz, 2.2, 0.12, 2.2, '#15803d', false);
        H.addCyl(px, 5.52, pz, 0.16, 2.2, '#5c4028', false);
        H.addCyl(px, 7.50, pz, 1.15, 1.3, '#22c55e', false);
    }

    // Signs & Lighting
    H.addSign(-3.75, 4.44, 8.5, 4.8, 0.58, -1, 0, 'UNDER-BLOCK GARAGE • 4.44 m CEILING', 'RECTANGULAR 6 m BAYS • FITS DELIVERY VANS', '#f59e0b');
    H.addSign(-3.75, 3.35, -3.5, 3.4, 0.52, -1, 0, 'PEDESTRIAN EXIT', 'TO L1 SIDEWALK & 24-STEP STAIRS', '#34d399');
    H.addPointLight(-6.5, 6.8, 4, 0xe0f2fe, 1.6, 30);
    H.addPointLight(3.0, 4.1, 6.0, 0xfef3c7, 1.6, 22);
    H.addPointLight(10.0, 4.1, -3.5, 0xe0f2fe, 1.7, 24);
    H.addPointLight(5.0, 4.1, -9.5, 0xfef3c7, 1.5, 22);
    H.addPointLight(3.0, 8.0, -10.0, 0xfde68a, 1.6, 28);

    // Next Module Portal on Level 2 directly above the garage (`y = 5.00 m`)
    H.addPortal(2.5, 5.00, -12.0, 'MODULE 4 • RESIDENTIAL BLOCK', '#22d3ee');
    H.addTrigger('ump_m3_next', 2.5, -12.0, 1.4, 1.4, () => api.nextStage(), true, 4.4, 7.6);

    return {
        ...H,
        skyColor: 0x0a1322,
        ambientColor: 0xdbeafe,
        ambientIntensity: 0.62,
        spawn: { x: -6.2, y: 0.32, z: 8.5, yaw: Math.PI / 2, pitch: 0.02 },
        objective: 'Walk into the 4.44 m Under-Block Garage, follow the raised curbed Pedestrian Walkway past the delivery van & EVs out to Level 1, climb the 24-step stairs to Level 2, and enter Module 4.',
        openingDialogue: [
            {
                speaker: 'Concept Lab • The Overwalk — Module 3: Under-Block Garage',
                text: 'With the 5.0 m Overwalk deck above, the garage gains an airy 4.44 m interior ceiling—fitting tall delivery vans alongside EVs inside crisp rectangular 6 m bays. Follow the curbed walkway out the Pedestrian Exit and up the 24-step stairs to Module 4.'
            }
        ]
    };
}
