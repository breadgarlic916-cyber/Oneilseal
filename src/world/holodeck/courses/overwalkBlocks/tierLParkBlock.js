/**
 * File: src/world/holodeck/courses/overwalkBlocks/tierLParkBlock.js
 * Hall 1D Concept Lab — Sim 3: Overwalk Block & Structure Predesign
 * Module 10: Full 1:1 Tier L Overwalk Sanctuary Park Block (`92 × 60 m`)
 *
 * True multi-tier sunken Sanctuary Park respecting river depth, safety & prospect:
 *  - Level 1 Street Perimeter (`y = 0.32 m`): Fully enclosed retaining walls keep street traffic
 *    outside; pedestrians ascend the Exterior Overwalk Stairs to Level 2 (`y = 5.00 m`) FIRST for
 *    panoramic prospect across the entire 6.8-meter-deep sunken oasis!
 *  - Level 2 Overwalk Rim (`y = 5.00 m`) -> Flight 1 (`5.00 → 1.60 m`, 17 steps) -> Upper Park Tier
 *    Social Gardens & Pergola Overlooks (`y = 1.60 m`) -> Flight 2 (`1.60 → -1.80 m`, 17 steps with
 *    a wide 3.0 m clear landing) -> True Sunken Level 0 Waterfront Sanctuary (`y = -1.80 m`)!
 *  - Deep Sub-Road River Canal (`y_water = -2.26 m`) flows cleanly BELOW the `y = 0.08 m` city roads
 *    through West & East Sub-Road Culverts, wrapping the Central Gathering/Sparring Sanctuary Island,
 *    Twin 3.04 m Waterfalls, 4 Corner Park Grounds, Under-Tier Arched Chess Galleries & Park Restrooms.
 *
 * Strictly built to City Hall Room 1B Code Compliance (`SCOPE-01..04`, `INT-01..09`, `PERF-03..05`).
 */

import { createHolodeckBuilder } from '../../holodeckBuilder.js';
import { addParkStreetAndShell } from './overwalkParkBase.js';
import { buildParkSanctuaryGround } from './overwalkParkSanctuary.js';
import { buildParkTerracesAndGalleries } from './overwalkParkTerraces.js';

export function buildTierLParkBlockStage(api, opts = {}) {
    const H = createHolodeckBuilder();
    // Recessed below the `-3.10 m` deep sub-road riverbed so zero Holodeck grid cuts through the sunken basin!
    H.addHolodeckFloor(164, -3.75, '#070e1a', '#1e293b');

    // 1. Level 0 Streets, Level 1 Curbwalks, Enclosed Park Retaining Shell, Sub-Road Culverts & Level 2 Overwalk
    addParkStreetAndShell(H, opts.bridgePorts || null);

    // 2. True Sunken Level 0 Sanctuary (`y = -1.80 m`), Flowing River (`-2.26 m`), Central Plaza, Waterfalls & Gardens
    buildParkSanctuaryGround(H);

    // 3. Under-Tier Arched Quiet Chess Galleries, Park Public Restrooms, Upper Park Tier (`+1.60 m`) & Dual 17-Step Stairs
    buildParkTerracesAndGalleries(H);

    // Spawn-Side Exit Portal right beside spawn on Level 1 West Curbwalk (`z = +7.0`, facing `+Z` toward player!)
    H.addPortal(-48.8, 0.32, 7.0, 'COMPLETE SIM 3 • EXIT', '#22d3ee', 0, 1);
    H.addTrigger('owb_m10_exit', -48.8, 7.0, 1.4, 1.4, () => api.completeCourse(), true, -0.2, 2.6);
    H.optimizeStaticZones();

    // 4. Safe Open-Air Zone Visibility (`PERF-03 / PERF-05`)
    const setZone = (name, vis) => {
        const z = H.zones.get(name);
        if (z && z.visible !== vis) z.visible = vis;
    };
    const updateZoneVisibility = (p) => {
        const deepInPark = Math.abs(p.x) <= 38.0 && Math.abs(p.z) <= 24.0 && p.y < 3.6;
        setZone('street_level', !deepInPark);
        setZone('park_sanctuary', true);
        setZone('park_terraces', true);
    };

    let isNight = false;

    return {
        ...H,
        skyColor: 0x0b1628,
        ambientColor: 0xdbeafe,
        ambientIntensity: 0.68,
        // Spawn on West Level 1 Curbwalk facing South toward the Exterior Overwalk Stairway (`z = +14.0`)!
        spawn: { x: -48.2, y: 0.32, z: 10.6, yaw: Math.PI, pitch: 0.04 },
        actionLabel: '[E] Toggle Day / Night Lighting',
        onStageUpdate: updateZoneVisibility,
        onStageAction: () => {
            isNight = !isNight;
            if (typeof api.setAtmosphere === 'function') {
                if (isNight) {
                    api.setAtmosphere({
                        skyColor: 0x030712, fogDensity: 0.011,
                        ambientIntensity: 0.14, hemiIntensity: 0.12, sunIntensity: 0.08, sunColor: 0x93c5fd
                    });
                } else {
                    api.setAtmosphere({
                        skyColor: 0x0b1628, fogDensity: 0.010,
                        ambientIntensity: 0.68 * 0.42, hemiIntensity: 0.36, sunIntensity: 0.60, sunColor: 0xfff7ed
                    });
                }
            }
            api.setDialogue(
                `Sim 3 • Module 10 — Tier L Overwalk Sanctuary Park (${isNight ? 'Twilight Lanterns' : 'Daytime'})`,
                isNight
                    ? 'Twilight Lantern mode active: take in the panoramic Level 2 overlook down into the -1.80 m sunken Sanctuary Plaza, glowing -2.26 m sub-road Koi Canal, 3.0 m waterfalls, and amber-lit arched Quiet Chess Galleries. Press [E] for Daytime.'
                    : 'Daytime lighting active: climb the Exterior Overwalk Stairs up to Level 2 (5.0 m) for full safety & prospect over the sunken river oasis, then descend Flight 1 (1.60 m Upper Park Tier) and Flight 2 (-1.80 m Waterfront Sanctuary).'
            );
        },
        objective: 'Climb the Exterior Overwalk Stairs ahead up to Level 2 (5.0 m) for full panoramic prospect, then descend Flight 1 to the Upper Park Tier (1.60 m) and Flight 2 to the Sunken Level 0 River Sanctuary (-1.80 m) to explore the Central Plaza, Koi Canals, Waterfalls, Arched Chess Galleries & Park Restrooms. Press [E] for Twilight Lanterns!',
        openingDialogue: [
            {
                speaker: 'Sim 3 • Module 10 — Tier L Overwalk Sanctuary Park Block (92 × 60 m)',
                text: 'True sunken Overwalk Park geometry: the park perimeter stays safely enclosed at street level while the river flows -2.30 m beneath the city roads. Climb the Overwalk Stairs straight ahead up to Level 2 (5.0 m) for the grand overlook, then descend both wall-hugging 17-step flights down into the -1.80 m Sunken Sanctuary!'
            }
        ]
    };
}
