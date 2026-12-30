/**
 * File: src/world/holodeck/courses/overwalkBlocks/tierLSkyscraperBlock.js
 * Hall 1D Concept Lab — Sim 3: Overwalk Block & Structure Predesign
 * Module 6: Full 1:1 Tier L Overwalk Skyscraper & Suite Tower Block (`92 × 60 m`, `~94 m` Crown)
 *
 * Authentic Class-A Commercial Skyscraper seated on a landscaped Overwalk Granite Plaza:
 *  - Level 1 Under-Block (`92 × 60 m`, `4.44 m` clear): 2-Bay Commercial Loading Dock (live
 *    coupled 53-ft semi & trailer) + Dedicated Enclosed Building Mail Room & Parcel Sorting Center
 *    + Central Tower Core Base (`0.32 -> 5.00`)
 *  - Level 2 Landscaped Overwalk Plaza & Double-Height Grand Lobby (`64 × 40 m` setback tower,
 *    `y = 5.00..11.20`): First-Floor Security Command Room overlooking Entrance & Turnstiles,
 *    Building Management/Leasing Office, Espresso Lounge, 8-Elevator Marble Hall & Dual Public Restrooms
 *  - Typical Office Suite Floors 2 & 3 (`y = 11.20..20.00`): 360° Ring Corridor, 8 bespoke suites
 *    per floor (Model Spec Suite 201 + 15 open Class-A warm-shell suites) + Core Public Restrooms
 *  - Soaring 18-Story Glazed Architectural Tower Shaft & Illuminated Setback Crown (`y = 20..94 m`)
 *
 * Strictly built to City Hall Room 1B Code Compliance (`SCOPE-01..04`, `INT-01..09`, `PERF-03..05`).
 */

import { createHolodeckBuilder } from '../../holodeckBuilder.js';
import { addGarageDisjointDeck } from './overwalkParkingDeckParts.js';
import { addTowerStreetAndShell, buildTowerServiceBasementZone } from './overwalkTowerBase.js';
import { buildTowerLobbyFloor, buildTowerOfficeSuiteFloor } from './overwalkTowerFloors.js';

export function buildTierLSkyscraperBlockStage(api) {
    const H = createHolodeckBuilder();
    H.addHolodeckFloor(164, -0.35, '#070e1a', '#1e293b');

    // =========================================================================
    // 1. LEVEL 0 STREETS, LEVEL 1 RETAINING SHELL & PUBLIC OVERWALK STAIRS
    // =========================================================================
    addTowerStreetAndShell(H);

    // =========================================================================
    // 2. LEVEL 1 LOADING DOCK, MAIL ROOM & CENTRAL CORE BASE (`y = 0.32..4.76`)
    // =========================================================================
    buildTowerServiceBasementZone(H);

    // =========================================================================
    // 3. LEVEL 2 OVERWALK PLAZA RING (`92 × 60 m`) & TOWER FLOOR SLAB (`y = 4.76..5.00`)
    // =========================================================================
    const westStairCut = { x0: -12.62, x1: -6.62, z0: -6.82, z1: -3.66 };
    const eastStairCut = { x0:   6.62, x1: 12.62, z0: -6.82, z1: -3.66 };

    // Outer 4.10 m Level 2 Public Overwalk Promenade Ring (`#c8c0b2`)
    H.addBox(  0.00, 4.76, -27.95, 92.00, 0.24,  4.10, '#c8c0b2', true);
    H.addBox(  0.00, 4.76,  27.95, 92.00, 0.24,  4.10, '#c8c0b2', true);
    H.addBox(-43.95, 4.76,   0.00,  4.10, 0.24, 51.80, '#c8c0b2', true);
    H.addBox( 43.95, 4.76,   0.00,  4.10, 0.24, 51.80, '#c8c0b2', true);
    // Inner Setback Granite Plaza & Tower Ground Structural Deck (`83.8 × 51.8 m`)
    addGarageDisjointDeck(H, 4.76, 0.24, -41.9, 41.9, -25.9, 25.9, '#9f998e', [westStairCut, eastStairCut]);

    // Sculpted Plaza Reflecting Pools & Architectural Granite Planters framing the Setback Tower!
    H.withZone('plaza_amenities', () => {
        for (const sz of [-1, 1]) {
            for (const sx of [-1, 1]) {
                // Reflecting pool basin strictly clear of `x = -4..+4` Grand Entrances & `±20..±22.8` canopies
                H.addBox(sx * 16.5, 5.00, sz * 23.2, 12.0, 0.42, 2.8, '#64748b', true);
                H.addBox(sx * 16.5, 5.42, sz * 23.2, 11.4, 0.04, 2.2, '#38bdf8', false, { emissive: '#0284c7', emissiveIntensity: 0.45 });
            }
        }
        // West & East Landscaped Granite Planter Trees (`x = ±37.0, z = ±12.0`, 100% clear of tower & Overwalk!)
        for (const sx of [-1, 1]) {
            for (const pz of [-12.0, 0.0, 12.0]) {
                H.addBox(sx * 37.0, 5.00, pz, 2.4, 0.65, 2.4, '#64748b', true);
                H.addCyl(sx * 37.0, 5.65, pz, 0.20, 2.0, '#78350f', true, {}, 8);
                H.addCyl(sx * 37.0, 7.45, pz, 1.45, 2.2, '#15803d', false, {}, 10);
            }
        }
    });

    // =========================================================================
    // 4. GRAND DOUBLE-HEIGHT LOBBY (`y = 5.00..11.20 m`)
    // =========================================================================
    H.withZone('tower_lobby', () => {
        buildTowerLobbyFloor(H);
        H.addPointLight(-18, 9.8,  14, 0xfef3c7, 0.72, 34);
        H.addPointLight(  0, 9.8,   0, 0xe0f2fe, 0.78, 36);
        H.addPointLight( 18, 9.8, -14, 0xfef3c7, 0.72, 34);
    });

    // =========================================================================
    // 5. OFFICE SUITE FLOOR 2 (`y = 11.20..15.60 m`)
    // =========================================================================
    H.withZone('tower_f2', () => {
        addGarageDisjointDeck(H, 10.96, 0.24, -32.0, 32.0, -20.0, 20.0, '#a29c90', [westStairCut, eastStairCut]);
        buildTowerOfficeSuiteFloor(H, { floorNum: 2, yBase: 11.20, floorH: 4.40, isTopFloor: false });
        H.addPointLight(-20, 14.6, -8, 0xfef3c7, 0.70, 34);
        H.addPointLight(  0, 14.6,  0, 0xe0f2fe, 0.72, 34);
        H.addPointLight( 20, 14.6,  8, 0xfef3c7, 0.70, 34);
    });

    // =========================================================================
    // 6. OFFICE SUITE FLOOR 3 (`y = 15.60..20.00 m`)
    // =========================================================================
    H.withZone('tower_f3', () => {
        addGarageDisjointDeck(H, 15.36, 0.24, -32.0, 32.0, -20.0, 20.0, '#a29c90', [westStairCut, eastStairCut]);
        buildTowerOfficeSuiteFloor(H, { floorNum: 3, yBase: 15.60, floorH: 4.40, isTopFloor: true });
        H.addPointLight(-20, 19.0, -8, 0xfef3c7, 0.70, 34);
        H.addPointLight(  0, 19.0,  0, 0xe0f2fe, 0.72, 34);
        H.addPointLight( 20, 19.0,  8, 0xfef3c7, 0.70, 34);
    });

    // =========================================================================
    // 7. SOARING UPPER ARCHITECTURAL TOWER SHAFT & ILLUMINATED CROWN (`y = 19.76..94.00 m`)
    // =========================================================================
    H.withZone('tower_crown', () => {
        // Solid Mechanical Transfer Roof Slab sealing Floor 3 (`y = 19.76..20.00`)
        H.addBox(0.0, 19.76, 0.0, 64.0, 0.24, 40.0, '#334155', true);

        // Mid-Rise Glazed Curtainwall Shaft (`12` upper architectural stories: `y = 20.0..72.8 m`, `64 × 40 m`)
        H.addBox(0.0, 20.0, 0.0, 63.4, 52.8, 39.4, '#1e293b', false);
        H.addGlass(  0.0, 20.0, -19.85, 63.8, 52.8, 0.12, false, '#7dd3fc');
        H.addGlass(  0.0, 20.0,  19.85, 63.8, 52.8, 0.12, false, '#7dd3fc');
        H.addGlass(-31.85, 20.0,   0.0, 0.12, 52.8, 39.5, false, '#7dd3fc');
        H.addGlass( 31.85, 20.0,   0.0, 0.12, 52.8, 39.5, false, '#7dd3fc');
        // Horizontal spandrel floor bands every 4.4 m (strictly proud outside glass, zero coplanar z-fighting!)
        for (let fy = 24.4; fy <= 72.8; fy += 4.4) {
            H.addBox(  0.0, fy - 0.35, -20.02, 64.2, 0.70, 0.16, '#475569', false);
            H.addBox(  0.0, fy - 0.35,  20.02, 64.2, 0.70, 0.16, '#475569', false);
            H.addBox(-32.02, fy - 0.35,   0.0, 0.16, 0.70, 39.88, '#475569', false);
            H.addBox( 32.02, fy - 0.35,   0.0, 0.16, 0.70, 39.88, '#475569', false);
        }
        // Vertical Bronze Fin Ribs climbing the full tower shaft
        for (const px of [-30.8, -16.0, -6.0, 6.0, 16.0, 30.8]) {
            H.addBox(px, 20.0, -20.20, 0.44, 52.8, 0.18, '#334155', false);
            H.addBox(px, 20.0,  20.20, 0.44, 52.8, 0.18, '#334155', false);
        }
        // Stepped Setback Executive Crown (`y = 72.8..88.0 m`, `48 × 28 m`) + Glowing Golden Crown Lantern (`88..94 m`)
        H.addBox(0.0, 72.8, 0.0, 48.0, 15.2, 28.0, '#334155', false);
        H.addGlass(  0.0, 73.2, -14.12, 47.2, 14.2, 0.10, false, '#bae6fd');
        H.addGlass(  0.0, 73.2,  14.12, 47.2, 14.2, 0.10, false, '#bae6fd');
        H.addBox(0.0, 88.0, 0.0, 32.0,  6.0, 18.0, '#1e293b', false);
        H.addBox(0.0, 93.2, 0.0, 32.4,  0.55, 18.4, '#f59e0b', false, { emissive: '#f59e0b', emissiveIntensity: 1.35 });
    });

    // Spawn-Side Next-Module Portal right beside spawn on Level 1 West Curbwalk (`z = +8.8`)
    H.addPortal(-48.8, 0.32, 8.8, 'NEXT: CIVIC LIBRARY BLOCK', '#22d3ee', 0, -1);
    H.addTrigger('owb_m6_next', -48.8, 8.8, 1.4, 1.4, () => api.nextStage(), true, -0.2, 2.6);
    H.optimizeStaticZones();

    // =========================================================================
    // 8. SAFE VERTICAL ZONE CULLING (`PERF-03 / PERF-05`)
    // =========================================================================
    const setZone = (name, vis) => {
        const z = H.zones.get(name);
        if (z && z.visible !== vis) z.visible = vis;
    };
    const updateZoneVisibility = (p) => {
        const inBlock = Math.abs(p.x) <= 45.2 && Math.abs(p.z) <= 29.4;
        const inTower = Math.abs(p.x) <= 31.8 && Math.abs(p.z) <= 19.8;
        if (inBlock && p.y < 4.55) {
            // Inside Level 1 Service Dock / Mail Room: cull upper tower floors & crown!
            setZone('street_level', Math.abs(p.x) >= 24);
            setZone('service_basement', true);
            setZone('plaza_amenities', false);
            setZone('tower_lobby', true);
            setZone('tower_f2', false);
            setZone('tower_f3', false);
            setZone('tower_crown', false);
        } else if (inTower && p.y >= 4.55 && p.y < 10.6) {
            // Inside Grand Lobby: keep Lobby + F2 (stairwell) + Plaza; cull F3 & Crown!
            setZone('street_level', false);
            setZone('service_basement', Math.abs(p.x) <= 13.5 && p.z <= -2.0);
            setZone('plaza_amenities', true);
            setZone('tower_lobby', true);
            setZone('tower_f2', true);
            setZone('tower_f3', false);
            setZone('tower_crown', false);
        } else if (inTower && p.y >= 10.6 && p.y < 15.0) {
            // Inside Office Suite Floor 2: keep Lobby (stairwell) + F2 + F3; cull basement!
            setZone('street_level', false);
            setZone('service_basement', false);
            setZone('plaza_amenities', true);
            setZone('tower_lobby', true);
            setZone('tower_f2', true);
            setZone('tower_f3', true);
            setZone('tower_crown', false);
        } else if (inTower && p.y >= 15.0) {
            // Inside Office Suite Floor 3: keep F2 (stairwell) + F3 + Roof seal; cull basement & lobby!
            setZone('street_level', false);
            setZone('service_basement', false);
            setZone('plaza_amenities', true);
            setZone('tower_lobby', false);
            setZone('tower_f2', true);
            setZone('tower_f3', true);
            setZone('tower_crown', true);
        } else {
            // Outside on Streets & Landscaped Overwalk Plaza: full skyline & tower visible!
            setZone('street_level', true);
            setZone('service_basement', p.y < 5.5);
            setZone('plaza_amenities', true);
            setZone('tower_lobby', true);
            setZone('tower_f2', true);
            setZone('tower_f3', true);
            setZone('tower_crown', true);
        }
    };

    // Pure diegetic [E] Day / Night Atmosphere Toggle (`SCOPE-03`)
    let isNight = false;

    return {
        ...H,
        skyColor: 0x0b1628,
        ambientColor: 0xdbeafe,
        ambientIntensity: 0.65,
        spawn: { x: -48.8, y: 0.32, z: 4.0, yaw: Math.PI / 2, pitch: 0.02 },
        actionLabel: '[E] Toggle Day / Night Lighting',
        onStageUpdate: updateZoneVisibility,
        onStageAction: () => {
            isNight = !isNight;
            if (typeof api.setAtmosphere === 'function') {
                if (isNight) {
                    api.setAtmosphere({
                        skyColor: 0x030712, fogDensity: 0.014,
                        ambientIntensity: 0.14, hemiIntensity: 0.12, sunIntensity: 0.10, sunColor: 0x93c5fd
                    });
                } else {
                    api.setAtmosphere({
                        skyColor: 0x0b1628, fogDensity: 0.012,
                        ambientIntensity: 0.65 * 0.42, hemiIntensity: 0.34, sunIntensity: 0.58, sunColor: 0xfff7ed
                    });
                }
            }
            api.setDialogue(
                `Sim 3 • Module 6 — Overwalk Skyscraper & Suite Tower (${isNight ? 'Nighttime' : 'Daytime'})`,
                isNight
                    ? 'Night lighting active: inspect the illuminated crown lantern, glowing lobby turnstiles, Security Command consoles, and floor-to-ceiling suite curtainwalls at night. Press [E] for Daytime.'
                    : 'Daytime lighting active: inspect the Level 1 Loading Dock & Building Mail Room, climb the Core Stairs into the Double-Height Grand Lobby (Security Room, Turnstiles, 8 Elevators, Restrooms), and explore Floors 2 & 3 (16 modular office suites + Core Restrooms).'
            );
        },
        objective: 'Explore the 1:1 Tier L Overwalk Skyscraper Block (92 × 60 m, 94 m crown): Level 1 Loading Dock & Mail Room -> Double-Height Grand Lobby (Security Command, Leasing, Espresso Lounge, 8-Elevator Hall, Restrooms) -> Floors 2 & 3 (16 bespoke office suites + Core Restrooms). Press [E] for Day/Night.',
        openingDialogue: [
            {
                speaker: 'Sim 3 • Module 6 — Overwalk Skyscraper & Suite Tower (92 × 60 m)',
                text: 'Welcome to the 1:1 Overwalk Class-A Skyscraper Block! Ahead is Level 1 Service Receiving (2-bay loading dock + enclosed Building Mail Room & Parcel Center). Climb the Central Core Stairs or Exterior Overwalk Stairs to the Landscaped Plaza & Double-Height Grand Lobby (First-Floor Security Command Room, turnstiles, 8 elevators, lobby restrooms), then continue up to Floors 2 & 3 to walk all 16 modular office suites (including Model Spec Suite 201 + 15 open warm-shell suites) and core restrooms.'
            }
        ]
    };
}
