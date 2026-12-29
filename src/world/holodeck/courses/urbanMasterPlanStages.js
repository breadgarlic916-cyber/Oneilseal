/**
 * File: src/world/holodeck/courses/urbanMasterPlanStages.js
 * Hall 1D Concept Lab — "The Overwalk — City Style Concept" (7-Module 1:1 Kit-of-Parts)
 *
 * Overwalk Elevation & Semi-Truck Clearance Standard:
 *   - Level 0 (`y = 0.08 m`): Sunken Two-Lane Roadway
 *   - Level 1 (`y = 0.32 m`): Roadside Sidewalk behind raised safety curb & Under-Block Garage Floor
 *   - Sky-Bridge Girder Underside (`y = 4.60 m`): `4.52 m` clear road headroom (clears 4.075 m 53-ft trailers!)
 *   - Level 2 Overwalk Deck (`y = 4.76..5.00 m`): `5.00 m` pedestrian mezzanine & storefronts (`4.44 m` garage ceiling!)
 *   - Standard Stairs (`24 × 0.195 m` smooth risers): `0.32 m ↔ 5.00 m`
 */

import { registerHolodeckCourse } from '../holodeckState.js';
import { createHolodeckBuilder } from '../holodeckBuilder.js';
import { createSemiMesh, createTrailerMesh } from '../../../vehicles/semiMeshes.js';
import { buildTwoTierRoundaboutStage } from './mezzanineRoundabout.js';
import { buildUnderBlockGarageStage } from './mezzanineGarage.js';
import { buildMezzanineResidentialStage } from './mezzanineResidential.js';
import { buildOverwalkReservedBayStage } from './mezzanineReservedBay.js';
import { buildOverwalkBlockScaleStage } from './mezzanineBlockScale.js';
import { buildMezzanineCivicStage } from './mezzanineCivic.js';
import { buildOverwalkRiverParkStage } from './mezzanineRiverPark.js';
import { buildOverwalkRimOverlookStage } from './mezzanineRimOverlook.js';
import { buildOverwalkRiverRulesStage } from './mezzanineRiverRules.js';

export const HOLODECK_URBAN_COURSE_ID = 'holodeck_urban_master_planning';

function buildOverwalkAvenueFoundationStage(api) {
    const H = createHolodeckBuilder();
    H.addHolodeckFloor(76, 0, '#070e1a', '#1e293b');

    // ---- LEVEL 0: SUNKEN ROADWAY (`x = -4.2..+4.2, z = -18..+18, y = 0.08 m`) ----
    H.addBox(0, 0.00, 0, 8.4, 0.08, 36.0, '#1e293b', true);
    H.addBox(-0.12, 0.09, 0, 0.09, 0.015, 35.6, '#facc15', false, { emissive: '#eab308', emissiveIntensity: 0.65 });
    H.addBox(0.12, 0.09, 0, 0.09, 0.015, 35.6, '#facc15', false, { emissive: '#eab308', emissiveIntensity: 0.65 });

    // Passenger EVs in the West lane (`x = -2.1`)
    for (const [vx, vz, col] of [[-2.1, 4.0, '#38bdf8'], [-2.1, -12.0, '#94a3b8']]) {
        H.addBox(vx, 0.22, vz, 1.82, 0.68, 4.1, col, true);
        H.addBox(vx, 0.90, vz - 0.15, 1.56, 0.52, 2.1, '#0f172a', false);
        H.addBox(vx, 0.58, vz + 2.08, 1.45, 0.16, 0.06, '#fef08a', false, { emissive: '#fde047', emissiveIntensity: 1.3 });
        H.addBox(vx, 0.58, vz - 2.08, 1.45, 0.14, 0.06, '#f43f5e', false, { emissive: '#ef4444', emissiveIntensity: 1.2 });
    }

    // REAL 1:1 Electric Semi-Truck + 53-ft Refrigerated Trailer (`4.075 m` tall!) passing cleanly under BOTH Sky-Bridges!
    const semiRig = createSemiMesh(false);
    semiRig.position.set(2.1, 0.08, 6.2);
    semiRig.rotation.y = -Math.PI / 2; // local +X -> world +Z (cab under South Bridge, trailer under North Bridge!)
    H.group.add(semiRig);
    const trailer = createTrailerMesh('#f1f5f9');
    trailer.position.set(2.1, 0.08, 3.4); // hitched at fifth-wheel (`6.2 - 2.8 = 3.4`, spans `z = +4.6..-11.4`!)
    trailer.rotation.y = -Math.PI / 2;
    H.group.add(trailer);
    H.addCollider(0.75, 3.45, 0.08, 4.16, -11.45, 9.75);

    // Horizon Framing Portals at BOTH ends of the city corridor (`z = ±18.0`)
    for (const hz of [-18.0, 18.0]) {
        H.addBox(0, 5.00, hz, 36.0, 0.72, 0.55, '#334155', false);
        H.addBox(0, 0.00, hz, 8.4, 4.76, 0.40, '#09111f', true);
    }

    // ---- LEVEL 1: ROADSIDE SIDEWALK WITH CURB + 4.44 m RETAINING WALL + PARKING GARAGE ----
    for (const side of [-1, 1]) {
        // Level 1 Roadside Sidewalk (`|x| = 4.20..9.70`, `y = 0.00..0.32 m`)
        H.addBox(side * 6.95, 0.00, 0, 5.50, 0.32, 36.0, '#cbd5e1', true);
        H.addBox(side * 4.30, 0.325, 3.9, 0.20, 0.015, 28.2, '#94a3b8', false);
        H.addBox(side * 4.30, 0.325, -16.1, 0.20, 0.015, 3.8, '#94a3b8', false);

        // Clear Garage Driveway Apron (`z = -14.2..-10.2`) with 5.5 m open sightline to oncoming traffic
        H.addBox(side * 6.95, 0.325, -12.2, 5.48, 0.015, 4.0, '#334155', false);
        H.addBox(side * 6.95, 0.342, -12.2, 5.10, 0.010, 0.14, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 0.7 });

        // Retaining Wall Rising From Level 1 to Level 2 (`|x| = 9.90`, `y = 0.32..4.76`, h = 4.44 m)
        H.addBox(side * 9.90, 0.32, 3.9, 0.40, 4.44, 28.2, '#64748b', true);
        H.addBox(side * 9.90, 0.32, -16.1, 0.40, 4.44, 3.8, '#64748b', true);
        H.addBox(side * 9.90, 3.72, -12.2, 0.40, 1.04, 4.0, '#475569', true);

        // Recessed Underground Parking Garage Bay (`|x| = 10.30`, `z = -14.2..-10.2`, tall 3.40 m entry portal!)
        H.addBox(side * 10.30, 0.32, -12.2, 0.36, 3.40, 3.9, '#0b1220', true);
        H.addBox(side * 9.72, 3.66, -12.2, 0.14, 0.10, 4.1, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 1.0 });
        H.addSign(side * 9.65, 4.22, -12.2, 3.8, 0.58, -side, 0, 'PARKING GARAGE ENTRY', '5.5 m CLEAR SIGHTLINE APRON', '#f59e0b');

        // Garage Pedestrian Exit directly beside the garage & stairs (`z = -7.2`, clear of stair bottom at `-4.68`)
        H.addGlass(side * 9.68, 0.32, -7.2, 0.08, 2.50, 2.2, false, '#bae6fd');
        H.addSign(side * 9.65, 3.12, -7.2, 2.7, 0.48, -side, 0, 'GARAGE PEDESTRIAN EXIT', 'TO OVERWALK STAIRS', '#34d399');

        // Rhythmic Concrete Pilasters along the 4.44 m Retaining Wall
        for (const pz of [-15.5, -9.2, -5.2, 0.5, 6.0, 12.5, 16.5]) {
            H.addBox(side * 9.68, 0.32, pz, 0.12, 4.44, 0.36, '#475569', false);
        }

        // Roadside planters tucked neatly along the outer Level 1 curb (`z = +13.5, +0.5`)
        for (const pz of [13.5, 0.5]) {
            H.addBox(side * 5.20, 0.32, pz, 1.15, 0.36, 2.2, '#5c4028', true);
            H.addBox(side * 5.20, 0.68, pz, 0.95, 0.12, 1.9, '#15803d', false);
            H.addCyl(side * 5.20, 0.78, pz, 0.12, 2.4, '#5c4028', false);
            H.addCyl(side * 5.20, 3.05, pz, 0.90, 1.15, '#22c55e', false);
        }

        // ---- PARALLEL 24-STEP STAIRWAY HUGGING THE RETAINING WALL (`|x| = 7.57..9.70`, 1 cm clear of glass rail at `7.52`!) ----
        for (let s = 0; s < 24; s++) {
            const topY = 0.32 + (s + 1) * 0.195; // 0.515 .. 5.000 m
            const rz = -4.47 + s * 0.42;         // -4.68 .. +5.40
            H.addBox(side * 8.635, 0.32, rz, 2.13, topY - 0.32, 0.42, '#d6cfc2', true);
        }

        // ---- LEVEL 2: WIDE 4.1 m OVERWALK SIDEWALK (`|x| = 9.70..13.80, y = 4.76..5.00 m`) ----
        H.addBox(side * 11.75, 4.76, 0, 4.10, 0.24, 36.0, '#e5ded0', true);
        H.addBox(side * 9.68, 4.74, 0, 0.06, 0.28, 36.0, '#334155', false);

        // Stair-Top Level 2 Landing (`|x| = 7.50..9.70, z = +5.40..+7.00`) — 100% open to Overwalk & South Bridge!
        H.addBox(side * 8.60, 4.76, 6.20, 2.20, 0.24, 1.60, '#e5ded0', true);

        // ---- LEVEL 2 STOREFRONTS, MULLIONS, AWNINGS & STREETLAMPS (`|x| = 13.80..18.00`) ----
        const shopCols = ['#f59e0b', '#38bdf8', '#34d399', '#c084fc'];
        const shopZs = [13.5, 4.5, -4.5, -13.5];
        for (let i = 0; i < shopZs.length; i++) {
            const sz = shopZs[i];
            const col = shopCols[i];
            H.addBox(side * 15.9, 5.00, sz, 4.2, 5.4, 8.4, '#ebe3d3', true);
            H.addBox(side * 15.9, 10.40, sz, 4.4, 0.28, 8.6, '#334155', false);
            H.addGlass(side * 13.76, 5.35, sz, 0.08, 3.25, 6.8, false, '#fef3c7');
            for (const mz of [-2.2, 0, 2.2]) {
                H.addBox(side * 13.72, 5.35, sz + mz, 0.08, 3.25, 0.08, '#1e293b', false);
            }
            H.addBox(side * 13.74, 8.85, sz, 0.12, 0.62, 7.2, col, false, { emissive: col, emissiveIntensity: 0.9 });
            H.addBox(side * 12.75, 8.65, sz, 2.1, 0.14, 8.2, '#334155', false);
            H.addCyl(side * 10.25, 5.00, sz, 0.06, 3.1, '#334155', false);
            H.addBox(side * 10.25, 8.10, sz, 0.24, 0.14, 0.24, '#fde68a', false, { emissive: '#fbbf24', emissiveIntensity: 1.4 });
        }
    }

    // ---- ELEVATED SKY-BRIDGES (`x = -9.70..+9.70`, `z = ±9.0`, `y = 5.00 m`, `4.52 m` CLEAR SEMI HEADROOM!) ----
    for (const bz of [9.0, -9.0]) {
        H.addBox(0, 4.76, bz, 19.40, 0.24, 4.00, '#f5f0e6', true);
        // Sleek structural steel box girders (`y = 4.60..4.76` -> `4.52 m` clear above `0.08 m` road!)
        H.addBox(0, 4.60, bz - 1.85, 19.40, 0.16, 0.24, '#334155', false);
        H.addBox(0, 4.60, bz + 1.85, 19.40, 0.16, 0.24, '#334155', false);
        for (const px of [-4.55, 4.55]) {
            H.addCyl(px, 0.32, bz - 1.65, 0.22, 4.28, '#475569', true);
            H.addCyl(px, 0.32, bz + 1.65, 0.22, 4.28, '#475569', true);
        }
    }

    // ---- 4 UNIFIED CONTINUOUS MITERED GLASS & BRONZE GUARDRAIL PATHS (ZERO GAPS OR DOUBLE-GLASS SEAMS!) ----
    // 1) South Overwalk -> South Sky-Bridge South Edge -> East South Overwalk
    H.addGuardrailPath([[-9.72, 18.00], [-9.72, 10.96], [9.72, 10.96], [9.72, 18.00]], 5.00, 1.02, true);
    // 2) West Stair Sloped -> West Landing -> South Sky-Bridge North Edge -> East Landing -> East Stair Sloped!
    H.addGuardrailPath([
        [-7.52, 0.32, -4.68], [-7.52, 5.00, 5.40], [-7.52, 5.00, 7.04],
        [7.52, 5.00, 7.04], [7.52, 5.00, 5.40], [7.52, 0.32, -4.68]
    ], 5.00, 1.02, true);
    // 3) West Middle Overwalk -> North Sky-Bridge South Edge -> East Middle Overwalk
    H.addGuardrailPath([[-9.72, 5.40], [-9.72, -7.04], [9.72, -7.04], [9.72, 5.40]], 5.00, 1.02, true);
    // 4) West North Overwalk -> North Sky-Bridge North Edge -> East North Overwalk
    H.addGuardrailPath([[-9.72, -18.00], [-9.72, -10.96], [9.72, -10.96], [9.72, -18.00]], 5.00, 1.02, true);
    // Clearance badge right on the South Sky-Bridge fascia facing traffic!
    H.addSign(0, 4.88, 11.06, 4.6, 0.56, 0, 1, 'CLEARANCE 4.52 m • OVERWALK', 'CLEARS 53-FT TRAILER (4.08 m)', '#facc15');

    H.addSign(0, 7.8, -17.5, 10.6, 1.25, 0, 1, 'MODULE 1 • THE OVERWALK AVENUE STANDARD', '5.0 m DECK • 4.52 m SEMI CLEARANCE • 24-STEP WALL STAIRS', '#22d3ee');
    H.addPointLight(-11.5, 8.6, 10, 0xfef3c7, 1.4, 26);
    H.addPointLight(11.5, 8.6, 10, 0xfef3c7, 1.4, 26);
    H.addPointLight(0, 9.8, 0, 0xe0f2fe, 2.2, 40);
    H.addPointLight(-11.5, 8.6, -10, 0xfef3c7, 1.4, 26);
    H.addPointLight(11.5, 8.6, -10, 0xfef3c7, 1.4, 26);
    H.addPointLight(0, 3.6, -8, 0xfde68a, 1.5, 24);
    H.addPointLight(0, 3.6, 6, 0xfde68a, 1.5, 24);

    // Next Module Portal on the North Sky-Bridge (`y = 5.00 m`, strict 3D vertical bounds `4.4..7.6`)
    H.addPortal(0, 5.00, -9.0, 'MODULE 2 • CONVEX ROUNDABOUT', '#22d3ee');
    H.addTrigger('ump_m1_next', 0, -9.0, 1.4, 1.4, () => api.nextStage(), true, 4.4, 7.6);

    return {
        ...H,
        skyColor: 0x0b1628,
        ambientColor: 0xdbeafe,
        ambientIntensity: 0.66,
        spawn: { x: -11.6, y: 5.00, z: 14.5, yaw: 0.24, pitch: -0.10 },
        objective: 'Inspect the 5.0 m Overwalk Standard (4.52 m clearance over your real 53-ft semi & trailer below!), test the 24-step stairs, then enter the North Sky-Bridge portal.',
        openingDialogue: [
            {
                speaker: 'Concept Lab • The Overwalk — Module 1: Avenue Standard',
                text: 'Updated to the 5.0 m Overwalk standard: Sky-Bridge undersides now sit at 4.60 m (4.52 m road clearance), easily clearing your real 4.08 m 53-ft refrigerated semi-truck parked directly underneath. Walk down the 24-step stairs or cross the Sky-Bridge to Module 2.'
            }
        ]
    };
}

export const HOLODECK_URBAN_MASTER_PLAN_COURSE = {
    id: HOLODECK_URBAN_COURSE_ID,
    title: 'The Overwalk — City Style Concept',
    subtitle: '10-Module 1:1 Urban Kit-of-Parts Prototype',
    duration: '10 Modules (Full Kit)',
    badge: 'THE OVERWALK • 10 MODULES',
    description: 'Walkable 1:1 Holodeck kit-of-parts for The Overwalk city style (5.0 m pedestrian deck with 4.52 m semi-truck clearance): (1) Avenue & Semi Clearance, (2) Smooth Convex Roundabout & Truck Apron, (3) 4.44 m Under-Block Parking Garage, (4) Residential Courtyard Overview, (5) Private Reserved Parking Bay & Mudroom Stair, (6) Full-Scale 56 × 48 m Residential Block & Commons, (7) Civic Park Buffer & Deep Sub-Road Culvert, (8) Two-Tier River Park with Semicircular Arched Chess Tunnel, (9) Outer Rim Overlook & Spacious Trailhead, and (10) 360° River-First Proximity Rules Gallery.',
    stages: [
        { id: 'mezzanine_foundation', title: '1. Overwalk Avenue & Semi Clearance', build: buildOverwalkAvenueFoundationStage },
        { id: 'mezzanine_roundabout', title: '2. Overwalk Convex Roundabout', build: buildTwoTierRoundaboutStage },
        { id: 'mezzanine_garage', title: '3. Under-Block Parking Garage', build: buildUnderBlockGarageStage },
        { id: 'mezzanine_residential', title: '4. Residential Courtyard Overview', build: buildMezzanineResidentialStage },
        { id: 'overwalk_reserved_bay', title: '5. Private Reserved Parking Bay', build: buildOverwalkReservedBayStage },
        { id: 'overwalk_block_scale', title: '6. Full-Scale Residential Block & Commons', build: buildOverwalkBlockScaleStage },
        { id: 'mezzanine_civic', title: '7. Civic Park Buffer & Deep Culvert', build: buildMezzanineCivicStage },
        { id: 'overwalk_river_park', title: '8. Two-Tier River Park & Arched Tunnel', build: buildOverwalkRiverParkStage },
        { id: 'overwalk_rim_overlook', title: '9. Outer Rim Overlook & Highway Gate', build: buildOverwalkRimOverlookStage },
        { id: 'overwalk_river_rules', title: '10. River-First Proximity Rules Gallery', build: buildOverwalkRiverRulesStage }
    ]
};

registerHolodeckCourse(HOLODECK_URBAN_MASTER_PLAN_COURSE);
