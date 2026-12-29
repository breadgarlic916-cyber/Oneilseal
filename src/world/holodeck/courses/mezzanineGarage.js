/**
 * File: src/world/holodeck/courses/mezzanineGarage.js
 * Hall 1D Concept Lab — Module 3: Under-Block Parking Garage Interior & Tier 1 → Tier 2 Flow
 *
 * Walkable 1:1 prototype of how cars and parked drivers use an under-block Level 1 garage:
 *  - Wide 5.5 m clear-sightline driveway apron off the sunken road into the open-bay garage
 *  - Internal curb-protected Pedestrian Walkway (`y = 0.50 m`, broken cleanly at drive lanes)
 *    guiding drivers safely past parked EV cars & charging bays to the Pedestrian Entrance
 *  - Exits directly onto the Level 1 Roadside Sidewalk -> exterior Tier-1 → Tier-2 stairway
 *  - Optional Glass Elevator Core in the rear corner showing how select major blocks can add
 *    direct vertical access up to an elevated building lobby or rooftop park
 */

import { createHolodeckBuilder } from '../holodeckBuilder.js';

export function buildUnderBlockGarageStage(api) {
    const H = createHolodeckBuilder();
    H.addHolodeckFloor(68, 0, '#070e1a', '#1e293b');

    // ---- LEVEL 0 SUNKEN ROADWAY (`x = -17..-9, z = -16..+16, y = 0.08 m`) ----
    H.addBox(-13.0, 0.00, 0, 8.0, 0.08, 32.0, '#1e293b', true);
    H.addBox(-13.0, 0.09, 0, 0.14, 0.015, 31.6, '#facc15', false, { emissive: '#eab308', emissiveIntensity: 0.65 });

    // ---- LEVEL 1 ROADSIDE SIDEWALK (`x = -9.0..-3.5`, `y = 0.00..0.32 m`, 5.5 m clear apron!) ----
    H.addBox(-6.25, 0.00, 0, 5.50, 0.32, 32.0, '#cbd5e1', true);
    H.addBox(-8.90, 0.325, -4.5, 0.20, 0.015, 21.0, '#94a3b8', false); // curb outside driveway
    H.addBox(-8.90, 0.325, 13.5, 0.20, 0.015, 5.0, '#94a3b8', false);
    // Clear Driveway Apron leading into the Garage Entry (`z = +6.0..+11.0`)
    H.addBox(-6.25, 0.325, 8.5, 5.48, 0.015, 5.0, '#334155', false);
    H.addBox(-6.25, 0.342, 8.5, 5.10, 0.010, 0.14, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 0.7 });

    // ---- UNDER-BLOCK PARKING GARAGE INTERIOR (`x = -3.5..+18.5, z = -14..+14, y = 0.32..3.36 m`) ----
    H.addBox(7.5, 0.00, 0, 22.0, 0.32, 28.0, '#334155', true); // concrete garage deck (`y = 0.32`)
    // Perimeter garage walls (`x = -3.5` west front wall with WIDE vehicle bay `z = +6..+11` + Pedestrian Exit `z = -2..-5`!)
    H.addBox(-3.5, 0.32, 12.6, 0.40, 3.04, 2.8, '#64748b', true);
    H.addBox(-3.5, 0.32, 2.0, 0.40, 3.04, 8.0, '#64748b', true);  // z = -2.0..+6.0
    H.addBox(-3.5, 0.32, -9.5, 0.40, 3.04, 9.0, '#64748b', true); // z = -14.0..-5.0
    H.addBox(-3.5, 2.72, 8.5, 0.40, 0.64, 5.0, '#475569', true);  // vehicle entry lintel
    H.addBox(-3.5, 2.68, -3.5, 0.40, 0.68, 3.0, '#475569', true); // pedestrian exit lintel
    H.addBox(18.5, 0.32, 0, 0.40, 3.04, 28.0, '#475569', true);   // East back wall
    H.addBox(7.5, 0.32, 14.0, 22.4, 3.04, 0.40, '#475569', true); // South wall
    H.addBox(7.5, 0.32, -14.0, 22.4, 3.04, 0.40, '#475569', true);// North wall

    // Structural Garage Column Grid (`6.0 m` bays aligned cleanly with stall divider lines -> ZERO car/walkway clipping!)
    for (const cx of [0.5, 6.5, 12.5]) {
        for (const cz of [-8.5, -1.6, 5.0, 12.2]) {
            H.addBox(cx, 0.32, cz, 0.55, 3.04, 0.55, '#64748b', true);
            H.addBox(cx, 1.35, cz, 0.59, 0.22, 0.59, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 0.45 });
        }
    }
    for (const lz of [-6.0, 1.0, 8.5]) {
        H.addBox(7.5, 3.30, lz, 18.0, 0.06, 0.26, '#e0f2fe', false, { emissive: '#bae6fd', emissiveIntensity: 1.3 });
    }

    // ---- INTERNAL CURB-PROTECTED PEDESTRIAN WALKWAY INSIDE GARAGE (`y = 0.50 m`, raised `0.18 m` curb!) ----
    // Runs safely along the central spine (`z = -3.5`, `x = -3.3..+15.0`, broken smoothly ONLY at main drive lane `x = 1.5..4.5`!)
    H.addBox(-0.9, 0.32, -3.5, 4.8, 0.18, 2.2, '#e5ded0', true);  // West segment straight to Pedestrian Exit (`x = -3.3..+1.5`)
    H.addBox(10.0, 0.32, -3.5, 11.0, 0.18, 2.2, '#e5ded0', true); // East segment (`x = +4.5..+15.5`) to rear bays & elevator
    // Flush painted zebra crosswalk bridging the main drive lane (`x = 1.5..4.5`)
    for (let zx = 1.9; zx <= 4.1; zx += 0.55) {
        H.addBox(zx, 0.33, -3.5, 0.26, 0.015, 2.0, '#f8fafc', false);
    }
    // Safety yellow edge strip along both raised garage sidewalk segments
    for (const [wx, wl] of [[-0.9, 4.7], [10.0, 10.9]]) {
        H.addBox(wx, 0.505, -2.44, wl, 0.012, 0.10, '#facc15', false, { emissive: '#eab308', emissiveIntensity: 0.5 });
        H.addBox(wx, 0.505, -4.56, wl, 0.012, 0.10, '#facc15', false, { emissive: '#eab308', emissiveIntensity: 0.5 });
    }

    // Painted Parking Stalls + Parked EV Cars centered cleanly inside `3.0 m` bays
    for (let sx = 0.5; sx <= 15.5; sx += 3.0) {
        H.addBox(sx, 0.33, -11.2, 0.09, 0.012, 4.4, '#cbd5e1', false);
        H.addBox(sx, 0.33, 2.2, 0.09, 0.012, 4.4, '#cbd5e1', false);
    }
    for (const [vx, vz, col] of [[2.0, -11.2, '#38bdf8'], [8.0, -11.2, '#e2e8f0'], [14.0, -11.2, '#94a3b8'], [11.0, 2.2, '#34d399'], [14.0, 2.2, '#f59e0b']]) {
        H.addBox(vx, 0.44, vz, 1.82, 0.68, 4.0, col, true);
        H.addBox(vx, 1.12, vz, 1.54, 0.48, 2.0, '#0f172a', false);
    }
    // Optional Direct Elevator Core to Level 2 Park (`x = 16.8, z = -3.5`) — for select major blocks!
    H.addBox(16.8, 0.32, -3.5, 2.6, 3.04, 2.6, '#1e293b', true);
    H.addGlass(15.46, 0.50, -3.5, 0.08, 2.40, 1.8, false, '#22d3ee');
    H.addSign(15.38, 3.02, -3.5, 3.6, 0.52, -1, 0, 'OPTIONAL PARK ELEVATOR', 'SELECT MAJOR BLOCKS ONLY', '#22d3ee');

    // ---- EXTERIOR TIER-1 → TIER-2 WALL-HUGGING STAIRWAY OUTSIDE PEDESTRIAN EXIT (`x = -5.7..-3.5`) ----
    // Walk out Pedestrian Exit (`z = -3.5`) onto Level 1 Sidewalk, turn right (`-Z`) & climb straight to Level 2 (`y = 3.60`)!
    for (let s = 0; s < 16; s++) {
        const topY = 0.32 + (s + 1) * 0.205;
        const rz = -5.80 - s * 0.50; // -5.80 .. -13.30 (meets Level 2 Stair-Top Landing flush at -13.55!)
        H.addBox(-4.60, 0.32, rz, 2.20, topY - 0.32, 0.50, '#d6cfc2', true);
        H.addGlass(-5.68, topY, rz, 0.06, 0.96, 0.50, false, '#bae6fd');
    }

    // ---- LEVEL 2 MEZZANINE & GARAGE ROOF DECK ABOVE (`y = 3.36..3.60 m`, strictly disjoint -> ZERO z-fighting!) ----
    // Main Level 2 Deck (`x = -3.50..+18.70, z = -16.05..+14.20`) meets Stair-Top Landing cleanly at `x = -3.50`!
    H.addBox(7.60, 3.36, -0.925, 22.20, 0.24, 30.25, '#e5ded0', true);
    H.addBox(-4.60, 3.36, -14.80, 2.20, 0.24, 2.50, '#e5ded0', true);        // Stair-Top Landing (`x = -5.70..-3.50, z = -16.05..-13.55`)
    H.addGlass(-5.68, 3.60, -14.80, 0.08, 1.02, 2.46, true, '#bae6fd');
    H.addBox(-5.68, 4.62, -14.80, 0.11, 0.06, 2.46, '#78350f', false);
    H.addGlass(-4.60, 3.60, -16.01, 2.16, 1.02, 0.08, true, '#bae6fd');
    H.addBox(-4.60, 4.62, -16.01, 2.16, 0.06, 0.11, '#78350f', false);
    // West Level 2 Edge Rail (`z = -13.55..+14.20`, leaving `z = -16.05..-13.55` 100% OPEN from stairs onto deck!)
    H.addGlass(-3.52, 3.60, 0.325, 0.08, 1.02, 27.75, true, '#bae6fd');
    H.addBox(-3.52, 4.62, 0.325, 0.11, 0.06, 27.75, '#78350f', false);
    // Rooftop Elevator Glass Headhouse directly above the optional Park Elevator (`x = 16.8, z = -3.5`) + Park Planters!
    H.addBox(16.8, 3.60, -3.5, 2.8, 3.2, 2.8, '#334155', true);
    H.addGlass(15.36, 3.80, -3.5, 0.08, 2.6, 2.0, false, '#22d3ee');
    H.addSign(15.28, 6.55, -3.5, 3.4, 0.50, -1, 0, 'PARK ELEVATOR HEADHOUSE', 'OPTIONAL DIRECT GARAGE ACCESS', '#22d3ee');
    for (const [px, pz] of [[7.5, -6.5], [7.5, 4.5], [12.5, 8.5]]) {
        H.addBox(px, 3.60, pz, 2.6, 0.42, 2.6, '#5c4028', true);
        H.addBox(px, 4.02, pz, 2.2, 0.12, 2.2, '#15803d', false);
        H.addCyl(px, 4.12, pz, 0.16, 2.2, '#5c4028', false);
        H.addCyl(px, 6.10, pz, 1.15, 1.3, '#22c55e', false);
    }

    // Signs & Lighting
    H.addSign(-3.75, 3.04, 8.5, 4.4, 0.58, -1, 0, 'UNDER-BLOCK GARAGE ENTRY', 'OPEN COLUMN BAYS • CURBED WALKWAY INSIDE', '#f59e0b');
    H.addSign(-3.75, 3.02, -3.5, 3.4, 0.52, -1, 0, 'PEDESTRIAN EXIT', 'TO L1 SIDEWALK & STAIRS', '#34d399');
    H.addPointLight(-6.5, 5.5, 4, 0xe0f2fe, 1.6, 28);
    H.addPointLight(3.0, 2.9, 6.0, 0xfef3c7, 1.4, 20);
    H.addPointLight(10.0, 2.9, -3.5, 0xe0f2fe, 1.5, 22);
    H.addPointLight(5.0, 2.9, -9.5, 0xfef3c7, 1.3, 20);
    H.addPointLight(3.0, 6.5, -10.0, 0xfde68a, 1.6, 26);

    // Next Module Portal on Level 2 directly above the garage (`y = 3.60 m`)
    H.addPortal(2.5, 3.60, -12.0, 'MODULE 4 • RESIDENTIAL BLOCK', '#22d3ee');
    H.addTrigger('ump_m3_next', 2.5, -12.0, 1.4, 1.4, () => api.nextStage(), true, 3.0, 6.2);

    return {
        ...H,
        skyColor: 0x0a1322,
        ambientColor: 0xdbeafe,
        ambientIntensity: 0.60,
        spawn: { x: -6.2, y: 0.32, z: 8.5, yaw: Math.PI / 2, pitch: 0.02 },
        objective: 'Walk inside the Under-Block Garage, follow the raised curbed Pedestrian Walkway back out to Level 1, climb the exterior stairs to Level 2, and enter Module 4.',
        openingDialogue: [
            {
                speaker: 'Concept Lab • Module 3: Under-Block Parking Garage Interior',
                text: 'Walk straight into the garage ahead! Notice the open structural bay grid, parked EVs, and the raised curbed pedestrian walkway guiding drivers safely out the Pedestrian Exit onto the Level 1 sidewalk and up the exterior stairs to Level 2.'
            }
        ]
    };
}
