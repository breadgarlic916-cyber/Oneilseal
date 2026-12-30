/**
 * File: src/world/holodeck/courses/overwalkBlocks/tierLCityHallBlock.js
 * Hall 1D Concept Lab — Sim 3: Overwalk Block & Structure Predesign
 * Module 8: Full 1:1 Tier L Overwalk Civic Block — City Hall (`92 × 60 m`)
 *
 * Unifies the Overwalk Grassy Ceremonial Promenade Buffer + Twin Civic Obelisks + Crowning
 * Classical Dome with the established City Hall room layout (`1A`, `1B`, `2A`, `2B`):
 *  - Level 1 Under-Block (`92 × 60 m`, `4.44 m` clear): Municipal Staff/Visitor EV Parking,
 *    Service Receiving Dock (sloped safety-yellow tubular steel handrails) & Rear Core Base
 *  - Level 2 Grassy Ceremonial Promenade Buffer + 6-Column Classical Portico + Twin Flagpoles
 *  - Floor 1 (`y = 5.00..9.80`): Sunlit Rotunda + Room 1A Cartography Hall (3D Overwalk City Map
 *    Table & Master Architect Studio) + Room 1B Code Compliance (single canonical console) + Restrooms
 *  - Floor 2 (`y = 9.80..14.60`): Glass Mezzanine Gallery + Room 2A City Council Chamber (raised
 *    2-step dais, 7-seat Council Bench, Speaker's Podium & Public Gallery) + Room 2B Reserved Suite
 *  - Crowning Classical Civic Dome & Illuminated Cupola (`y = 14.36..22.60 m`)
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
import { buildCivicCityHallFloor } from './overwalkCivicCityHall.js';

export function buildTierLCityHallBlockStage(api, opts = {}) {
    const H = createHolodeckBuilder();
    H.addHolodeckFloor(164, -0.35, '#070e1a', '#1e293b');

    // 1. Level 0 Streets, Level 1 Retaining Shell & Public Overwalk Stairs
    addCivicStreetAndShell(H, opts.bridgePorts || null);

    // 2. Level 1 Under-Block Municipal Garage, Service Dock & Rear Core Base
    buildCivicBasementGarageZone(H);

    // 3. Level 2 Overwalk Promenade Ring & Civic Deck (`y = 4.76..5.00`)
    const stairCut   = { x0: -21.00, x1: -15.00, z0: -24.60, z1: -21.44 };
    const rotundaCut = { x0:  -7.00, x1:   7.00, z0:  -9.50, z1:   2.50 };

    H.addBox(  0.00, 4.76, -27.95, 92.00, 0.24,  4.10, '#c8c0b2', true);
    H.addBox(  0.00, 4.76,  27.95, 92.00, 0.24,  4.10, '#c8c0b2', true);
    H.addBox(-43.95, 4.76,   0.00,  4.10, 0.24, 51.80, '#c8c0b2', true);
    H.addBox( 43.95, 4.76,   0.00,  4.10, 0.24, 51.80, '#c8c0b2', true);
    addGarageDisjointDeck(H, 4.76, 0.24, -41.9, 41.9, -25.9, 25.9, '#b5afa2', [stairCut]);

    // Grassy Ceremonial Promenade Buffer & Surrounding Emerald Park (`y = 5.00`)
    buildCivicGrassyPromenadeZone(H);

    // 4. City Hall Floor 1 (`y = 5.00..9.80 m`) — Rooms 1A & 1B
    H.withZone('cityhall_f1', () => {
        buildCivicCityHallFloor(H, { floorIdx: 0, yBase: 5.00, floorH: 4.80 });
        H.addPointLight(-18, 8.8,  2, 0xe0f2fe, 0.72, 34);
        H.addPointLight(  0, 8.8, -3, 0xe0f2fe, 0.78, 36);
        H.addPointLight( 18, 8.8,  2, 0xd1fae5, 0.72, 34);
    });

    // 5. City Hall Floor 2 (`y = 9.80..14.60 m`) — Rooms 2A & 2B
    H.withZone('cityhall_f2', () => {
        addGarageDisjointDeck(H, 9.56, 0.24, -27.0, 27.0, -25.0, 11.0, '#a8a296', [stairCut, rotundaCut]);
        buildCivicCityHallFloor(H, { floorIdx: 1, yBase: 9.80, floorH: 4.80 });
        H.addPointLight(-18, 13.6,  2, 0xfef3c7, 0.74, 34);
        H.addPointLight(  0, 13.6, -3, 0xe0f2fe, 0.78, 36);
        H.addPointLight( 18, 13.6,  2, 0xe0f2fe, 0.70, 34);
    });

    // 6. Classical Roof Cornice & Crowning Civic Dome + Illuminated Cupola (`y = 14.36..22.60 m`)
    H.withZone('cityhall_roof', () => {
        addGarageDisjointDeck(H, 14.36, 0.24, -27.0, 27.0, -25.0, 11.0, '#334155', [rotundaCut]);
        // Classical Limestone Cornice Parapet (disjoint corners!)
        H.addBox(  0.00, 14.60, -24.88, 54.00, 0.80, 0.24, '#e6e2d8', false);
        H.addBox(  0.00, 14.60,  10.88, 54.00, 0.80, 0.24, '#e6e2d8', false);
        H.addBox(-26.88, 14.60,  -7.00,  0.24, 0.80, 35.52, '#e6e2d8', false);
        H.addBox( 26.88, 14.60,  -7.00,  0.24, 0.80, 35.52, '#e6e2d8', false);

        // Skylight Atrium Curb & Glazed Skylight Deck (`x = ±7, z = -9.5..+2.5`)
        H.addBox(  0.00, 14.60, -9.62, 14.48, 0.42, 0.24, '#e6e2d8', false);
        H.addBox(  0.00, 14.60,  2.62, 14.48, 0.42, 0.24, '#e6e2d8', false);
        H.addBox( -7.12, 14.60, -3.50,  0.24, 0.42, 12.00, '#e6e2d8', false);
        H.addBox(  7.12, 14.60, -3.50,  0.24, 0.42, 12.00, '#e6e2d8', false);
        H.addGlass(0.00, 15.02, -3.50, 14.48, 0.12, 12.48, false, '#e0f2fe');

        // Crowning Stepped Classical Civic Rotunda Dome & Glowing Cupola Lantern (`cx = 0, cz = -3.5`)
        H.addCyl(0.0, 15.14, -3.50, 6.2, 2.20, '#e6e2d8', false, {}, 32);
        H.addCyl(0.0, 17.34, -3.50, 5.6, 1.50, '#bae6fd', false, { emissive: '#0ea5e9', emissiveIntensity: 0.45, opacity: 0.60 }, 32);
        H.addCyl(0.0, 18.84, -3.50, 5.5, 0.90, '#1e3a5f', false, {}, 32);
        H.addCyl(0.0, 19.74, -3.50, 4.3, 0.85, '#1e3a5f', false, {}, 32);
        H.addCyl(0.0, 20.59, -3.50, 2.7, 0.70, '#334155', false, {}, 24);
        H.addCyl(0.0, 21.29, -3.50, 1.4, 0.85, '#f59e0b', false, { emissive: '#f59e0b', emissiveIntensity: 1.3 }, 20);
        H.addCyl(0.0, 22.14, -3.50, 0.12, 1.40, '#e2e8f0', false, {}, 10);
    });

    // Spawn-Side Next-Module Portal right beside spawn on Level 1 West Curbwalk (`z = +8.8`)
    H.addPortal(-48.8, 0.32, 8.8, 'NEXT: SUPERMARKET BLOCK', '#22d3ee', 0, -1);
    H.addTrigger('owb_m8_next', -48.8, 8.8, 1.4, 1.4, () => api.nextStage(), true, -0.2, 2.6);
    H.optimizeStaticZones();

    // 7. Safe Vertical Zone Culling (`PERF-03 / PERF-05`)
    const setZone = (name, vis) => {
        const z = H.zones.get(name);
        if (z && z.visible !== vis) z.visible = vis;
    };
    const updateZoneVisibility = (p) => {
        const inBlock = Math.abs(p.x) <= 45.2 && Math.abs(p.z) <= 29.4;
        const inHall = Math.abs(p.x) <= 26.8 && p.z >= -24.8 && p.z <= 10.8;
        if (inBlock && p.y < 4.55) {
            setZone('street_level', Math.abs(p.x) >= 24);
            setZone('civic_basement', true);
            setZone('civic_promenade', false);
            setZone('cityhall_f1', true);
            setZone('cityhall_f2', false);
            setZone('cityhall_roof', false);
        } else if (inHall && p.y >= 4.55) {
            const nearStair = p.x <= -13.0 && p.z <= -20.0;
            setZone('street_level', false);
            setZone('civic_basement', nearStair);
            setZone('civic_promenade', true);
            setZone('cityhall_f1', true);
            setZone('cityhall_f2', true);
            setZone('cityhall_roof', true);
        } else {
            setZone('street_level', true);
            setZone('civic_basement', p.y < 5.5);
            setZone('civic_promenade', true);
            setZone('cityhall_f1', true);
            setZone('cityhall_f2', true);
            setZone('cityhall_roof', true);
        }
    };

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
                `Sim 3 • Module 8 — Overwalk Civic Block: City Hall (${isNight ? 'Nighttime' : 'Daytime'})`,
                isNight
                    ? 'Night lighting active: inspect the illuminated Civic Dome cupola, ceremonial flagpoles, glowing 3D Overwalk City Base Map Table in Room 1A, Room 1B Code Compliance Console, and the Floor 2 Council Chamber. Press [E] for Daytime.'
                    : 'Daytime lighting active: stroll up the Grassy Ceremonial Promenade into Overwalk City Hall to inspect Room 1A (Cartography Hall), Room 1B (Code Compliance), Room 2A (City Council Chamber), Room 2B (Reserved Suite), and Dual Floor Restrooms.'
            );
        },
        objective: 'Explore the 1:1 Tier L Overwalk City Hall Block (92 × 60 m): Grassy Ceremonial Promenade -> Sunlit Rotunda -> Room 1A Cartography Hall, Room 1B Code Compliance, Room 2A City Council Chamber (walkable raised dais!), Room 2B Reserved Suite & Rear Restrooms. Press [E] for Day/Night.',
        openingDialogue: [
            {
                speaker: 'Sim 3 • Module 8 — Overwalk Civic Block: City Hall (92 × 60 m)',
                text: 'Welcome to the 1:1 Overwalk City Hall Block! Climb up to the Grassy Ceremonial Promenade and enter beneath the 6-column portico and civic dome: Floor 1 houses Room 1A (Cartography Hall with the glowing 3D Overwalk City Base Map Table) and Room 1B (Code Compliance); Floor 2 houses Room 2A (City Council Chamber with a walkable 2-step raised dais) and Room 2B (Reserved Suite).'
            }
        ]
    };
}
