/**
 * File: src/world/holodeck/courses/urbanMasterPlanStages.js
 * Hall 1D Concept Lab — "Two-Tier Mezzanine City — Urban Concept"
 *
 * Active 1:1 design prototype built piece by piece:
 *   - Module 1: Straight Avenue Foundation
 *       * Level 0 (`|x| = 0.0..4.2, y = 0.08`): Sunken Two-Lane Roadway
 *       * Level 1 (`|x| = 4.2..9.7, y = 0.32`): Roadside Sidewalk behind raised safety curb,
 *         5.5 m clear-sightline Garage Driveway Apron & recessed Garage Pedestrian Exit
 *       * Retaining Wall (`|x| = 9.7..10.1, y = 0.32..3.36`): Tier-1 → Tier-2 wall enclosing the garage
 *       * Parallel Stairs (`|x| = 7.5..9.7, y = 0.32→3.60`): Wall-hugging 16-step stairs with open top threshold
 *       * Level 2 (`|x| = 9.7..13.8, y = 3.60`): 4.1 m shop-lined Mezzanine Sidewalk opposite the road
 *       * Sky-Bridges (`z = ±9.0, y = 3.60`): 19.4 m glass-railed pedestrian crossings on grounded curb piers
 *   - Next modules (Intersection, Residential Courtyard, Canal/Park Edge, etc.) plug cleanly in here!
 */

import { registerHolodeckCourse } from '../holodeckState.js';
import { createHolodeckBuilder } from '../holodeckBuilder.js';
import { buildTwoTierRoundaboutStage } from './mezzanineRoundabout.js';
import { buildUnderBlockGarageStage } from './mezzanineGarage.js';
import { buildMezzanineResidentialStage } from './mezzanineResidential.js';
import { buildMezzanineCivicStage } from './mezzanineCivic.js';

export const HOLODECK_URBAN_COURSE_ID = 'holodeck_urban_master_planning';

function buildTwoTierMezzanineFoundationStage(api) {
    const H = createHolodeckBuilder();
    H.addHolodeckFloor(72, 0, '#070e1a', '#1e293b');

    // ---- LEVEL 0: SUNKEN ROADWAY (`x = -4.2..+4.2, z = -18..+18, y = 0.08 m`) ----
    H.addBox(0, 0.00, 0, 8.4, 0.08, 36.0, '#1e293b', true);
    H.addBox(-0.12, 0.09, 0, 0.09, 0.015, 35.6, '#facc15', false, { emissive: '#eab308', emissiveIntensity: 0.65 });
    H.addBox(0.12, 0.09, 0, 0.09, 0.015, 35.6, '#facc15', false, { emissive: '#eab308', emissiveIntensity: 0.65 });
    for (const [vx, vz, col] of [[-2.1, 2.5, '#38bdf8'], [2.1, -2.5, '#e2e8f0'], [-2.1, -13.0, '#94a3b8']]) {
        H.addBox(vx, 0.22, vz, 1.82, 0.68, 4.1, col, true);
        H.addBox(vx, 0.90, vz - 0.15, 1.56, 0.52, 2.1, '#0f172a', false);
        H.addBox(vx, 0.58, vz + 2.08, 1.45, 0.16, 0.06, '#fef08a', false, { emissive: '#fde047', emissiveIntensity: 1.3 });
        H.addBox(vx, 0.58, vz - 2.08, 1.45, 0.14, 0.06, '#f43f5e', false, { emissive: '#ef4444', emissiveIntensity: 1.2 });
    }

    // Horizon Framing Portals at BOTH ends of the city corridor (`z = ±18.0`)
    for (const hz of [-18.0, 18.0]) {
        H.addBox(0, 3.60, hz, 36.0, 0.70, 0.55, '#334155', false);
        H.addBox(0, 0.00, hz, 8.4, 3.36, 0.40, '#09111f', true);
    }

    // ---- LEVEL 1: ROADSIDE SIDEWALK WITH CURB + RETAINING WALL (TIER 1 → TIER 2) + PARKING GARAGE ----
    for (const side of [-1, 1]) {
        // Level 1 Roadside Sidewalk (`|x| = 4.20..9.70`, `y = 0.00..0.32 m`, crisp `0.24 m` safety curb!)
        H.addBox(side * 6.95, 0.00, 0, 5.50, 0.32, 36.0, '#cbd5e1', true);
        H.addBox(side * 4.30, 0.325, 3.9, 0.20, 0.015, 28.2, '#94a3b8', false);
        H.addBox(side * 4.30, 0.325, -16.1, 0.20, 0.015, 3.8, '#94a3b8', false);

        // Clear Garage Driveway Apron (`z = -14.2..-10.2`) with 5.5 m open sightline to oncoming traffic
        H.addBox(side * 6.95, 0.325, -12.2, 5.48, 0.015, 4.0, '#334155', false);
        H.addBox(side * 6.95, 0.342, -12.2, 5.10, 0.010, 0.14, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 0.7 });

        // Retaining Wall Rising From Level 1 to Level 2 (`|x| = 9.90`, `y = 0.32..3.36`, zero overlap with L2 slab)
        H.addBox(side * 9.90, 0.32, 3.9, 0.40, 3.04, 28.2, '#64748b', true);
        H.addBox(side * 9.90, 0.32, -16.1, 0.40, 3.04, 3.8, '#64748b', true);
        H.addBox(side * 9.90, 2.68, -12.2, 0.40, 0.68, 4.0, '#475569', true);

        // Recessed Underground Parking Garage Bay (`|x| = 10.30`, `z = -14.2..-10.2`)
        H.addBox(side * 10.30, 0.32, -12.2, 0.36, 2.36, 3.9, '#0b1220', true);
        H.addBox(side * 9.72, 2.62, -12.2, 0.14, 0.10, 4.1, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 1.0 });
        H.addSign(side * 9.65, 3.04, -12.2, 3.8, 0.58, -side, 0, 'PARKING GARAGE ENTRY', '5.5 m CLEAR SIGHTLINE APRON TO ROAD', '#f59e0b');

        // Garage Pedestrian Exit directly beside the garage & stairs (`z = -6.2`)
        H.addGlass(side * 9.68, 0.32, -6.2, 0.08, 2.40, 2.2, false, '#bae6fd');
        H.addSign(side * 9.65, 2.98, -6.2, 2.6, 0.46, -side, 0, 'GARAGE PEDESTRIAN EXIT', 'TO STAIRS & LEVEL 2', '#34d399');

        // Rhythmic Concrete Pilasters along the Tier 1→Tier 2 Retaining Wall
        for (const pz of [-15.5, -8.5, -4.5, 0.5, 6.0, 12.5, 16.5]) {
            H.addBox(side * 9.68, 0.32, pz, 0.12, 3.04, 0.36, '#475569', false);
        }

        // Roadside planters tucked neatly along the outer Level 1 curb (`z = +13.5, +0.5`)
        for (const pz of [13.5, 0.5]) {
            H.addBox(side * 5.20, 0.32, pz, 1.15, 0.36, 2.2, '#5c4028', true);
            H.addBox(side * 5.20, 0.68, pz, 0.95, 0.12, 1.9, '#15803d', false);
            H.addCyl(side * 5.20, 0.78, pz, 0.12, 2.0, '#5c4028', false);
            H.addCyl(side * 5.20, 2.65, pz, 0.85, 1.05, '#22c55e', false);
        }

        // ---- PARALLEL STAIRWAY HUGGING THE TIER-1 → TIER-2 WALL (`|x| = 7.50..9.70`, 16 smooth `0.205 m` risers) ----
        for (let s = 0; s < 16; s++) {
            const topY = 0.32 + (s + 1) * 0.205;
            const rz = -3.60 + s * 0.58;
            H.addBox(side * 8.60, 0.32, rz, 2.20, topY - 0.32, 0.58, '#d6cfc2', true);
            H.addGlass(side * 7.52, topY, rz, 0.06, 0.96, 0.58, false, '#bae6fd');
        }

        // ---- LEVEL 2: WIDE 4.1 m MEZZANINE SIDEWALK OPPOSITE THE ROAD (`|x| = 9.70..13.80, y = 3.60 m`) ----
        H.addBox(side * 11.75, 3.36, 0, 4.10, 0.24, 36.0, '#e5ded0', true);
        H.addBox(side * 9.68, 3.34, 0, 0.06, 0.28, 36.0, '#334155', false);

        // Stair-Top Level 2 Landing (`|x| = 7.50..9.70, z = +5.39..+7.00`) — 100% open to Mezzanine & South Bridge!
        H.addBox(side * 8.60, 3.36, 6.195, 2.20, 0.24, 1.61, '#e5ded0', true);
        H.addGlass(side * 7.52, 3.60, 6.195, 0.08, 1.02, 1.60, true, '#bae6fd');
        H.addBox(side * 7.52, 4.62, 6.195, 0.11, 0.06, 1.60, '#78350f', false);

        // Glass Mezzanine Balustrades with bronze handrails along `|x| = 9.72`
        for (const [rz, rl] of [[14.50, 7.00], [-0.805, 12.39], [-14.50, 7.00]]) {
            H.addGlass(side * 9.72, 3.60, rz, 0.08, 1.02, rl, true, '#bae6fd');
            H.addBox(side * 9.72, 4.62, rz, 0.11, 0.06, rl, '#78350f', false);
        }

        // ---- LEVEL 2 STOREFRONTS, MULLIONS, AWNINGS & STREETLAMPS (`|x| = 13.80..18.00`) ----
        const shopCols = ['#f59e0b', '#38bdf8', '#34d399', '#c084fc'];
        const shopZs = [13.5, 4.5, -4.5, -13.5];
        for (let i = 0; i < shopZs.length; i++) {
            const sz = shopZs[i];
            const col = shopCols[i];
            H.addBox(side * 15.9, 3.60, sz, 4.2, 5.4, 8.4, '#ebe3d3', true);
            H.addBox(side * 15.9, 9.00, sz, 4.4, 0.28, 8.6, '#334155', false);
            H.addGlass(side * 13.76, 3.95, sz, 0.08, 3.25, 6.8, false, '#fef3c7');
            for (const mz of [-2.2, 0, 2.2]) {
                H.addBox(side * 13.72, 3.95, sz + mz, 0.08, 3.25, 0.08, '#1e293b', false);
            }
            H.addBox(side * 13.74, 7.45, sz, 0.12, 0.62, 7.2, col, false, { emissive: col, emissiveIntensity: 0.9 });
            H.addBox(side * 12.75, 7.25, sz, 2.1, 0.14, 8.2, '#334155', false);
            H.addCyl(side * 10.25, 3.60, sz, 0.06, 3.1, '#334155', false);
            H.addBox(side * 10.25, 6.70, sz, 0.24, 0.14, 0.24, '#fde68a', false, { emissive: '#fbbf24', emissiveIntensity: 1.4 });
        }
    }

    // ---- ELEVATED PEDESTRIAN SKY-BRIDGES (`x = -9.70..+9.70`, `z = ±9.0`, `y = 3.60 m`) on Grounded Curb Piers ----
    for (const bz of [9.0, -9.0]) {
        H.addBox(0, 3.36, bz, 19.40, 0.24, 4.00, '#f5f0e6', true);
        H.addBox(0, 3.14, bz - 1.85, 19.40, 0.22, 0.24, '#334155', false);
        H.addBox(0, 3.14, bz + 1.85, 19.40, 0.22, 0.24, '#334155', false);
        for (const px of [-4.55, 4.55]) {
            H.addCyl(px, 0.32, bz - 1.65, 0.22, 2.82, '#475569', true);
            H.addCyl(px, 0.32, bz + 1.65, 0.22, 2.82, '#475569', true);
        }
        for (const rOff of [-1.96, 1.96]) {
            const railSpan = (bz === 9.0 && rOff < 0) ? 15.04 : 19.30;
            H.addGlass(0, 3.60, bz + rOff, railSpan, 1.04, 0.08, true, '#bae6fd');
            H.addBox(0, 4.64, bz + rOff, railSpan, 0.06, 0.11, '#78350f', false);
        }
    }

    H.addSign(0, 6.4, -17.5, 9.6, 1.25, 0, 1, 'MODULE 1 • AVENUE FOUNDATION', 'L2 MEZZANINE & SKY-BRIDGES • WALL STAIRS • L1 ROADSIDE GARAGE ACCESS', '#22d3ee');
    H.addPointLight(-11.5, 7.0, 10, 0xfef3c7, 1.4, 24);
    H.addPointLight(11.5, 7.0, 10, 0xfef3c7, 1.4, 24);
    H.addPointLight(0, 8.2, 0, 0xe0f2fe, 2.0, 36);
    H.addPointLight(-11.5, 7.0, -10, 0xfef3c7, 1.4, 24);
    H.addPointLight(11.5, 7.0, -10, 0xfef3c7, 1.4, 24);
    H.addPointLight(0, 2.8, -10, 0xfde68a, 1.3, 22);

    // Next Module Portal on the North Sky-Bridge (`y = 3.60 m`, strict 3D vertical bounds `3.0..6.2`)
    H.addPortal(0, 3.60, -9.0, 'MODULE 2 • CONVEX ROUNDABOUT', '#22d3ee');
    H.addTrigger('ump_m1_next', 0, -9.0, 1.4, 1.4, () => api.nextStage(), true, 3.0, 6.2);

    return {
        ...H,
        skyColor: 0x0b1628,
        ambientColor: 0xdbeafe,
        ambientIntensity: 0.65,
        spawn: { x: -11.6, y: 3.60, z: 14.5, yaw: 0.20, pitch: -0.06 },
        objective: 'Inspect the Module 1 Avenue Foundation (Level 2 Mezzanine, Sky-Bridges, Wall Stairs & Level 1 Garage Access), then enter the North Sky-Bridge portal for Module 2.',
        openingDialogue: [
            {
                speaker: 'Concept Lab • Module 1: Avenue Foundation',
                text: 'Baseline street cross-section loaded: 8.4 m sunken roadway, 5.5 m Level 1 roadside sidewalk & garage apron, wall-hugging stairs, 4.1 m Level 2 mezzanine sidewalk with storefronts, and 19.4 m sky-bridges. Walk into the North Sky-Bridge portal to move through Modules 2–5!'
            }
        ]
    };
}

export const HOLODECK_URBAN_MASTER_PLAN_COURSE = {
    id: HOLODECK_URBAN_COURSE_ID,
    title: 'Two-Tier Mezzanine City — Concept Design',
    subtitle: '5-Module 1:1 Urban Kit-of-Parts Prototype',
    duration: '5 Modules (Kit of Parts)',
    badge: 'CONCEPT DESIGN • 5 MODULES',
    description: 'Walkable 1:1 Holodeck kit-of-parts for the Two-Tier Pedestrian Mezzanine City: (1) Straight Avenue Foundation, (2) Convex Roundabout with clear driver sightlines & 360° Sky-Ring, (3) Under-Block Parking Garage with curbed pedestrian walkway, (4) Elevated Car-Free Residential Courtyard Block, and (5) Oversized Civic Superblock with surrounding Emerald Park Buffer & Subterranean River Canal Tunnel.',
    stages: [
        { id: 'mezzanine_foundation', title: '1. Straight Avenue Foundation', build: buildTwoTierMezzanineFoundationStage },
        { id: 'mezzanine_roundabout', title: '2. Two-Tier Convex Roundabout', build: buildTwoTierRoundaboutStage },
        { id: 'mezzanine_garage', title: '3. Under-Block Parking Garage', build: buildUnderBlockGarageStage },
        { id: 'mezzanine_residential', title: '4. Residential Courtyard Block', build: buildMezzanineResidentialStage },
        { id: 'mezzanine_civic', title: '5. Civic Park Buffer & Canal Tunnel', build: buildMezzanineCivicStage }
    ]
};

registerHolodeckCourse(HOLODECK_URBAN_MASTER_PLAN_COURSE);
