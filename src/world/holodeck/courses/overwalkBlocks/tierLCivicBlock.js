/**
 * File: src/world/holodeck/courses/overwalkBlocks/tierLCivicBlock.js
 * Hall 1D Concept Lab — Sim 3: Overwalk Block & Structure Predesign
 * Module 7: Full 1:1 Tier L Overwalk Civic Block — Central Library Example (`92 × 60 m`)
 *
 * Unifies the Concept Lab Sim 1 Grassy Ceremonial Promenade Buffer with the Standardized
 * Entrance-Relative Civic Hall System (`1A–1D` on Floor 1, `2A–2D` on Floor 2):
 *  - Level 1 Under-Block (`92 × 60 m`, `4.44 m` clear): Visitor/Staff EV Parking + Compact
 *    Library Archive & Book-Delivery Dock + Rear Switchback Stairwell & Glass Elevator Base
 *  - Level 2 Grassy Ceremonial Promenade (`14.9 m` Front Park Buffer + `13.5 m` Side Park Buffers):
 *    Split boxwood parterre lawn, twin limestone ceremonial walkways, twin reflecting pools,
 *    shade trees, stone benches & monumental 6-column classical portico
 *  - 2-Story Walk-In Central Library (`54 × 36 m`): `14 × 12 m` Sunlit Atrium Rotunda crowned by
 *    a 2-tier glazed lantern, Astrolabe medallion, 8 Standardized Subject Halls (`1A–1D`, `2A–2D`),
 *    and Dual Public Restrooms per floor
 *
 * Strictly built to City Hall Room 1B Code Compliance (`SCOPE-01..04`, `INT-01..09`, `PERF-03..05`).
 */

import { createHolodeckBuilder } from '../../holodeckBuilder.js';
import { addGarageDisjointDeck } from './overwalkParkingDeckParts.js';
import {
    addCivicStreetAndShell,
    buildCivicBasementGarageZone,
    buildCivicGrassyPromenadeZone
} from './overwalkCivicBase.js';
import { buildCivicLibraryFloor } from './overwalkCivicLibrary.js';

export function buildTierLCivicBlockStage(api, opts = {}) {
    const H = createHolodeckBuilder();
    H.addHolodeckFloor(164, -0.35, '#070e1a', '#1e293b');

    // =========================================================================
    // 1. LEVEL 0 STREETS, LEVEL 1 RETAINING SHELL & PUBLIC OVERWALK STAIRS
    // =========================================================================
    addCivicStreetAndShell(H, opts.bridgePorts || null);

    // =========================================================================
    // 2. LEVEL 1 UNDER-BLOCK CIVIC PARKING & ARCHIVE DELIVERY HUB (`0.32..4.76`)
    // =========================================================================
    buildCivicBasementGarageZone(H);

    // =========================================================================
    // 3. LEVEL 2 OVERWALK PROMENADE RING (`92 × 60 m`) & CIVIC DECK (`4.76..5.00`)
    // =========================================================================
    const stairCut   = { x0: -21.00, x1: -15.00, z0: -24.60, z1: -21.44 };
    const rotundaCut = { x0:  -7.00, x1:   7.00, z0:  -9.50, z1:   2.50 };

    // Outer 4.10 m Level 2 Public Overwalk Promenade Ring (`#c8c0b2`)
    H.addBox(  0.00, 4.76, -27.95, 92.00, 0.24,  4.10, '#c8c0b2', true);
    H.addBox(  0.00, 4.76,  27.95, 92.00, 0.24,  4.10, '#c8c0b2', true);
    H.addBox(-43.95, 4.76,   0.00,  4.10, 0.24, 51.80, '#c8c0b2', true);
    H.addBox( 43.95, 4.76,   0.00,  4.10, 0.24, 51.80, '#c8c0b2', true);
    // Inner Civic Park & Library Ground Structural Deck (`83.8 × 51.8 m`)
    addGarageDisjointDeck(H, 4.76, 0.24, -41.9, 41.9, -25.9, 25.9, '#b5afa2', [stairCut]);

    // Grassy Ceremonial Promenade Buffer & Surrounding Emerald Civic Park (`y = 5.00`)
    buildCivicGrassyPromenadeZone(H);

    // =========================================================================
    // 4. LIBRARY FLOOR 1 (`y = 5.00..9.80 m`) — STANDARDIZED HALLS 1A, 1B, 1C, 1D
    // =========================================================================
    H.withZone('library_f1', () => {
        buildCivicLibraryFloor(H, { floorIdx: 0, yBase: 5.00, floorH: 4.80 });
        H.addPointLight(-18, 8.8,  2, 0xfef3c7, 0.72, 34);
        H.addPointLight(  0, 8.8, -3, 0xe0f2fe, 0.78, 36);
        H.addPointLight( 18, 8.8,  2, 0xfef3c7, 0.72, 34);
    });

    // =========================================================================
    // 5. LIBRARY FLOOR 2 (`y = 9.80..14.60 m`) — STANDARDIZED HALLS 2A, 2B, 2C, 2D
    // =========================================================================
    H.withZone('library_f2', () => {
        addGarageDisjointDeck(H, 9.56, 0.24, -27.0, 27.0, -25.0, 11.0, '#a8a296', [stairCut, rotundaCut]);
        buildCivicLibraryFloor(H, { floorIdx: 1, yBase: 9.80, floorH: 4.80 });
        H.addPointLight(-18, 13.6,  2, 0xfef3c7, 0.72, 34);
        H.addPointLight(  0, 13.6, -3, 0xe0f2fe, 0.78, 36);
        H.addPointLight( 18, 13.6,  2, 0xfef3c7, 0.72, 34);
    });

    // =========================================================================
    // 6. CLASSICAL CORNICE ROOF & 2-TIER GLAZED ROTUNDA LANTERN (`y = 14.36..19.60 m`)
    // =========================================================================
    H.withZone('library_roof', () => {
        addGarageDisjointDeck(H, 14.36, 0.24, -27.0, 27.0, -25.0, 11.0, '#475569', [rotundaCut]);
        // Classical Limestone Cornice Parapet (disjoint corners!)
        H.addBox(  0.00, 14.60, -24.88, 54.00, 0.76, 0.24, '#d6cfc2', false);
        H.addBox(  0.00, 14.60,  10.88, 54.00, 0.76, 0.24, '#d6cfc2', false);
        H.addBox(-26.88, 14.60,  -7.00,  0.24, 0.76, 35.52, '#d6cfc2', false);
        H.addBox( 26.88, 14.60,  -7.00,  0.24, 0.76, 35.52, '#d6cfc2', false);

        // 2-Tier Glazed Clerestory Rotunda Drum & Skylight Lantern over `x = ±7, z = -9.5..+2.5` (`cx=0, cz=-3.5`)
        H.addBox(  0.00, 14.60, -9.62, 14.48, 0.42, 0.24, '#d6cfc2', false);
        H.addBox(  0.00, 14.60,  2.62, 14.48, 0.42, 0.24, '#d6cfc2', false);
        H.addBox( -7.12, 14.60, -3.50,  0.24, 0.42, 12.00, '#d6cfc2', false);
        H.addBox(  7.12, 14.60, -3.50,  0.24, 0.42, 12.00, '#d6cfc2', false);
        H.addGlass(  0.00, 15.02, -9.62, 14.00, 2.20, 0.08, false, '#bae6fd');
        H.addGlass(  0.00, 15.02,  2.62, 14.00, 2.20, 0.08, false, '#bae6fd');
        H.addGlass( -7.12, 15.02, -3.50,  0.08, 2.20, 11.92, false, '#bae6fd');
        H.addGlass(  7.12, 15.02, -3.50,  0.08, 2.20, 11.92, false, '#bae6fd');
        H.addGlass(  0.00, 17.22, -3.50, 14.48, 0.12, 12.48, false, '#e0f2fe');
        // Upper crowning classical lantern turret (`y = 17.34..19.50`)
        H.addCyl(0.0, 17.34, -3.50, 4.4, 1.4, '#e5ded0', false, {}, 28);
        H.addCyl(0.0, 18.74, -3.50, 3.8, 0.72, '#38bdf8', false, { emissive: '#0ea5e9', emissiveIntensity: 0.7, opacity: 0.55 }, 28);
    });

    // Spawn-Side Next-Module Portal right beside spawn on Level 1 West Curbwalk (`z = +8.8`)
    H.addPortal(-48.8, 0.32, 8.8, 'NEXT: CITY HALL BLOCK', '#22d3ee', 0, -1);
    H.addTrigger('owb_m7_next', -48.8, 8.8, 1.4, 1.4, () => api.nextStage(), true, -0.2, 2.6);
    H.optimizeStaticZones();

    // =========================================================================
    // 7. SAFE VERTICAL ZONE CULLING (`PERF-03 / PERF-05`)
    // =========================================================================
    const setZone = (name, vis) => {
        const z = H.zones.get(name);
        if (z && z.visible !== vis) z.visible = vis;
    };
    const updateZoneVisibility = (p) => {
        const inBlock = Math.abs(p.x) <= 45.2 && Math.abs(p.z) <= 29.4;
        const inLib = Math.abs(p.x) <= 26.8 && p.z >= -24.8 && p.z <= 10.8;
        if (inBlock && p.y < 4.55) {
            setZone('street_level', Math.abs(p.x) >= 24);
            setZone('civic_basement', true);
            setZone('civic_promenade', false);
            setZone('library_f1', true);
            setZone('library_f2', false);
            setZone('library_roof', false);
        } else if (inLib && p.y >= 4.55) {
            const nearStair = p.x <= -13.0 && p.z <= -20.0;
            setZone('street_level', false);
            setZone('civic_basement', nearStair);
            setZone('civic_promenade', true);
            setZone('library_f1', true);
            setZone('library_f2', true);
            setZone('library_roof', true);
        } else {
            setZone('street_level', true);
            setZone('civic_basement', p.y < 5.5);
            setZone('civic_promenade', true);
            setZone('library_f1', true);
            setZone('library_f2', true);
            setZone('library_roof', true);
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
                `Sim 3 • Module 7 — Overwalk Civic Block: Central Library (${isNight ? 'Nighttime' : 'Daytime'})`,
                isNight
                    ? 'Night lighting active: inspect the illuminated Grassy Ceremonial Promenade lanterns, classical portico colonnade, sunlit-to-glowing Rotunda lantern, and warm walnut library halls. Press [E] for Daytime.'
                    : 'Daytime lighting active: climb the Overwalk Stairs to stroll up the Grassy Ceremonial Promenade into the Central Library and verify the Standardized Entrance-Relative Hall System (1A Front-Left, 1B Rear-Left, 1C Front-Right, 1D Rear-Right, and 2A–2D above).'
            );
        },
        objective: 'Explore the 1:1 Tier L Overwalk Civic Block (Central Library Example, 92 × 60 m): walk the Level 1 Civic Garage & Archive Dock, stroll the Level 2 Grassy Ceremonial Promenade & reflecting pools, and inspect Standardized Halls 1A–1D & 2A–2D around the sunlit Rotunda. Press [E] for Day/Night.',
        openingDialogue: [
            {
                speaker: 'Sim 3 • Module 7 — Overwalk Civic Block: Central Library (92 × 60 m)',
                text: 'Welcome to the 1:1 Overwalk Civic Block! Climb the West Overwalk Stairs (or take the Rear Core Stairs from the Level 1 Civic Garage) up to the Grassy Ceremonial Promenade buffer leading directly into the Central Library. Entering the South Main Entrance establishes our standardized civic hall addressing: Front-Left = 1A/2A, Rear-Left = 1B/2B, Front-Right = 1C/2C, Rear-Right = 1D/2D.'
            }
        ]
    };
}
