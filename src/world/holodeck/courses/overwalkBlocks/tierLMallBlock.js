/**
 * File: src/world/holodeck/courses/overwalkBlocks/tierLMallBlock.js
 * Hall 1D Concept Lab — Sim 3: Overwalk Block & Structure Predesign
 * Module 5: Full 1:1 Tier L Overwalk Indoor Mall & Under-Block Semi-Truck Freight Hub (92 × 60 m)
 *
 * Purpose-built Overwalk retail anchor block (~15.4 m cornice / ~17.6 m skylight crown):
 *  - Level 1 Under-Block (`92 × 60 m`, `4.44 m` clear headroom): 100% Semi-Truck Freight & Trailer
 *    Unloading Hub (NO passenger cars — shoppers park in nearby Module 4 Parking Garage Blocks!).
 *    Features drive-through `6.8 m` semi portals, `+1.22 m` raised concrete dock with 4 semi bays,
 *    3 live 1:1 53-ft trailers (2 coupled to electric semi tractors), dispatch office, pallet racks,
 *    and dual Back-of-House Service Switchback Stairs + Heavy Freight Elevators feeding the mall above!
 *  - Level 2–3 Indoor Mall (`83.8 × 51.8 m` inset strictly inside the `4.10 m` Public Overwalk Promenade):
 *    2-Story Sunlit Skylight Galleria (`24` modular retail bays — `12` per floor — including the
 *    `288 m²` Flagship Apex Grav-Craft Hoverbike Dealership in Suites 101–102 with live 3D hoverbikes!),
 *    every suite backed by its own private stockroom and hidden Back-of-House Freight Corridor!
 *
 * Strictly built to City Hall Room 1B Code Compliance (`SCOPE-01..03`, `INT-01..06`, `PERF-03..05`).
 */

import { createHolodeckBuilder } from '../../holodeckBuilder.js';
import { addGarageDisjointDeck } from './overwalkParkingDeckParts.js';
import { addMallStreetAndShell, buildMallFreightHubZone } from './overwalkMallFreight.js';
import { buildMallGalleriaFloor } from './overwalkMallGalleria.js';

/**
 * Build the Galleria Exterior Architectural Shell for Floor 1 (`y = 5.00..10.20`) or Floor 2 (`y = 10.20..15.16`).
 * Strictly disjoint corners: North/South walls span `-41.90..+41.90`, West/East walls span `-25.66..+25.66` (`0` overlap!).
 */
function addMallExteriorFacade(H, yBase, wallH, isGroundFloor) {
    const extT = 0.24;
    const stone = '#c8c2b6';
    const trim = '#334155';

    // North Exterior Wall (`z = -25.78`, `83.80 m` wide — high clerestory glazing along upper service wall)
    H.addBox(0.0, yBase, -25.78, 83.80, isGroundFloor ? wallH : 1.50, extT, stone, true);
    if (!isGroundFloor) {
        H.addBox(0.0, yBase + 3.80, -25.78, 83.80, wallH - 3.80, extT, stone, true);
        for (const cx of [-28.0, 0.0, 28.0]) {
            H.addGlass(cx, yBase + 1.50, -25.78, 22.0, 2.30, 0.06, true, '#bae6fd');
        }
        for (const px of [-40.45, -14.0, 14.0, 40.45]) {
            const pw = Math.abs(px) > 30 ? 2.90 : 6.00;
            H.addBox(px, yBase + 1.50, -25.78, pw, 2.30, extT, stone, true);
        }
    }

    // South Exterior Wall (`z = +25.78`, with `8.0 m` Grand Overwalk Portal on Floor 1 & Panoramic Gallery Glazing on Floor 2!)
    if (isGroundFloor) {
        H.addBox(-22.95, yBase, 25.78, 37.90, wallH, extT, stone, true);
        H.addBox( 22.95, yBase, 25.78, 37.90, wallH, extT, stone, true);
        H.addBox(  0.00, yBase + 3.55, 25.78, 8.00, wallH - 3.55, extT, stone, true);
        // Grand South Overwalk Portal Canopy (`strictly flush at z = +25.90..+28.30`, zero overlap!)
        H.addBox(0.0, yBase + 3.55, 27.10, 11.6, 0.22, 2.40, trim, false);
        H.addSign(0.0, yBase + 3.92, 28.34, 8.6, 0.62, 0, 1,
            'SOLSTICE OVERWALK GALLERIA', '24 RETAIL SUITES • HOVERBIKE FLAGSHIP • 2 LEVELS', '#38bdf8');
    } else {
        // Floor 2 South Facade: solid masonry piers strictly at `x = ±4.0` (`±3.60..±16.00`) so interior partitions NEVER hit glass (`INT-04`)!
        H.addBox(0.0, yBase, 25.78, 83.80, 0.95, extT, stone, true);
        H.addBox(0.0, yBase + 4.10, 25.78, 83.80, wallH - 4.10, extT, stone, true);
        H.addGlass(  0.0, yBase + 0.95, 25.78,  7.20, 3.15, 0.06, true, '#bae6fd');
        H.addGlass(-26.0, yBase + 0.95, 25.78, 20.00, 3.15, 0.06, true, '#bae6fd');
        H.addGlass( 26.0, yBase + 0.95, 25.78, 20.00, 3.15, 0.06, true, '#bae6fd');
        for (const [px, pw] of [[-38.95, 5.90], [-9.80, 12.40], [9.80, 12.40], [38.95, 5.90]]) {
            H.addBox(px, yBase + 0.95, 25.78, pw, 3.15, extT, stone, true);
        }
    }

    // West & East Exterior Walls (`x = ±41.78`, `z = -25.66..+25.66`, with `6.0 m` Wide Overwalk Portals on Floor 1!)
    for (const sx of [-1, 1]) {
        if (isGroundFloor) {
            H.addBox(sx * 41.78, yBase, -14.33, extT, wallH, 22.66, stone, true);
            H.addBox(sx * 41.78, yBase,  14.33, extT, wallH, 22.66, stone, true);
            H.addBox(sx * 41.78, yBase + 3.45, 0.0, extT, wallH - 3.45, 6.00, stone, true);
            // West & East Overwalk Portal Canopies (`strictly flush at x = ±41.90..±44.10`, zero overlap!)
            H.addBox(sx * 43.00, yBase + 3.45, 0.0, 2.20, 0.20, 8.20, trim, false);
            H.addSign(sx * 44.15, yBase + 3.78, 0.0, 6.4, 0.54, sx, 0,
                sx < 0 ? 'WEST GALLERIA ENTRANCE' : 'EAST GALLERIA ENTRANCE', 'LEVEL 2 OVERWALK PROMENADE ACCESS', '#38bdf8');
        } else {
            // Floor 2 West/East Concourse Glazing (`-9.80..+9.80`) strictly clear of `z = ±10.50` concourse/restroom partitions (`INT-04`)!
            H.addBox(sx * 41.78, yBase, 0.0, extT, 0.95, 51.32, stone, true);
            H.addBox(sx * 41.78, yBase + 4.10, 0.0, extT, wallH - 4.10, 51.32, stone, true);
            H.addGlass(sx * 41.78, yBase + 0.95, 0.0, 0.06, 3.15, 19.60, true, '#bae6fd');
            H.addBox(sx * 41.78, yBase + 0.95, -17.73, extT, 3.15, 15.86, stone, true);
            H.addBox(sx * 41.78, yBase + 0.95,  17.73, extT, 3.15, 15.86, stone, true);
        }
    }

    // Rhythmic Architectural Exterior Pilasters (`flush outside ±25.90 & ±41.90`, full `5.20 m` on F1 so zero `24 cm` gap at F2 slab!)
    const pilH = isGroundFloor ? (wallH + 0.24) : wallH;
    for (let px = -36.0; px <= 36.01; px += 12.0) {
        if (isGroundFloor && Math.abs(px) < 6.0) continue;
        H.addBox(px, yBase, -25.98, 0.42, pilH, 0.16, '#475569', true);
        H.addBox(px, yBase,  25.98, 0.42, pilH, 0.16, '#475569', true);
    }
    for (const pz of [-20.0, -10.0, 10.0, 20.0]) {
        H.addBox(-41.98, yBase, pz, 0.16, pilH, 0.42, '#475569', true);
        H.addBox( 41.98, yBase, pz, 0.16, pilH, 0.42, '#475569', true);
    }
}

export function buildTierLMallBlockStage(api, opts = {}) {
    const H = createHolodeckBuilder();
    H.addHolodeckFloor(164, -0.35, '#070e1a', '#1e293b');

    // =========================================================================
    // 1. LEVEL 0 STREETS, LEVEL 1 RETAINING SHELL & PUBLIC OVERWALK STAIRS
    // =========================================================================
    addMallStreetAndShell(H, opts.bridgePorts || null);

    // =========================================================================
    // 2. LEVEL 1 UNDER-BLOCK SEMI-TRUCK FREIGHT & TRAILER UNLOADING HUB
    // =========================================================================
    buildMallFreightHubZone(H);

    // =========================================================================
    // 3. LEVEL 2 OVERWALK PROMENADE (`4.10 m` WARM STONE RING) & MALL FLOOR 1 SLAB
    // =========================================================================
    const westSvcCut = { x0: -41.50, x1: -36.30, z0: -25.66, z1: -22.50 };
    const eastSvcCut = { x0:  36.30, x1:  41.50, z0: -25.66, z1: -22.50 };
    const atriumCut  = { x0: -22.00, x1:  22.00, z0:  -6.00, z1:   6.00 };

    // Outer 4.10 m Level 2 Public Overwalk Promenade (`#c8c0b2`, always visible in root!)
    H.addBox(  0.00, 4.76, -27.95, 92.00, 0.24,  4.10, '#c8c0b2', true);
    H.addBox(  0.00, 4.76,  27.95, 92.00, 0.24,  4.10, '#c8c0b2', true);
    H.addBox(-43.95, 4.76,   0.00,  4.10, 0.24, 51.80, '#c8c0b2', true);
    H.addBox( 43.95, 4.76,   0.00,  4.10, 0.24, 51.80, '#c8c0b2', true);
    // Inner Mall Floor 1 Structural Deck (`#a8a296` warm travertine stone — crisp tile contrast, zero white glare!)
    addGarageDisjointDeck(H, 4.76, 0.24, -41.9, 41.9, -25.9, 25.9, '#a8a296', [westSvcCut, eastSvcCut]);

    // =========================================================================
    // 4. MALL FLOOR 1 (`y = 5.00..10.20 m`) — SUITES 101–112 + HOVERBIKE FLAGSHIP + ATRIUM
    // =========================================================================
    H.withZone('mall_f1', (zF1) => {
        addMallExteriorFacade(H, 5.00, 4.96, true);
        buildMallGalleriaFloor(H, zF1, { floorIdx: 0, yBase: 5.00, floorH: 5.20 });
        H.addPointLight(-20, 9.2, 0, 0xfef3c7, 0.72, 36);
        H.addPointLight(  0, 9.2, 0, 0xe0f2fe, 0.75, 36);
        H.addPointLight( 20, 9.2, 0, 0xfef3c7, 0.72, 36);
    });

    // =========================================================================
    // 5. MALL FLOOR 2 (`y = 10.20..15.16 m`) — SUITES 201–212 + MEZZANINE GALLERY
    // =========================================================================
    H.withZone('mall_f2', (zF2) => {
        addGarageDisjointDeck(H, 9.96, 0.24, -41.9, 41.9, -25.9, 25.9, '#a29c90', [westSvcCut, atriumCut, eastSvcCut]);
        addMallExteriorFacade(H, 10.20, 4.96, false);
        buildMallGalleriaFloor(H, zF2, { floorIdx: 1, yBase: 10.20, floorH: 5.20 });
        H.addPointLight(-20, 14.4, 0, 0xfef3c7, 0.72, 36);
        H.addPointLight(  0, 14.4, 0, 0xe0f2fe, 0.75, 36);
        H.addPointLight( 20, 14.4, 0, 0xfef3c7, 0.72, 36);
    });

    // =========================================================================
    // 6. ROOF DECK & RAISED GLASS SKYLIGHT ATRIUM MONITOR (`y = 15.16..17.60 m`)
    // =========================================================================
    H.withZone('mall_roof', () => {
        addGarageDisjointDeck(H, 15.16, 0.24, -41.9, 41.9, -25.9, 25.9, '#334155', [atriumCut]);
        // Sleek Architectural Rooftop Cornice Parapet (`disjoint corners!`)
        H.addBox(  0.00, 15.40, -25.78, 83.80, 0.72, 0.24, '#475569', false);
        H.addBox(  0.00, 15.40,  25.78, 83.80, 0.72, 0.24, '#475569', false);
        H.addBox(-41.78, 15.40,   0.00,  0.24, 0.72, 51.32, '#475569', false);
        H.addBox( 41.78, 15.40,   0.00,  0.24, 0.72, 51.32, '#475569', false);
        // Raised Glass Skylight Monitor framing the `44 × 12 m` Central Atrium Well (`y = 15.40..17.50`)
        const skyH = 2.00;
        H.addBox(  0.00, 15.40, -6.12, 44.48, 0.30, 0.24, '#1e293b', false);
        H.addBox(  0.00, 15.40,  6.12, 44.48, 0.30, 0.24, '#1e293b', false);
        H.addBox(-22.12, 15.40,  0.00,  0.24, 0.30, 12.00, '#1e293b', false);
        H.addBox( 22.12, 15.40,  0.00,  0.24, 0.30, 12.00, '#1e293b', false);
        H.addGlass(  0.00, 15.70, -6.12, 44.00, skyH - 0.30, 0.08, false, '#bae6fd');
        H.addGlass(  0.00, 15.70,  6.12, 44.00, skyH - 0.30, 0.08, false, '#bae6fd');
        H.addGlass(-22.12, 15.70,  0.00,  0.08, skyH - 0.30, 11.92, false, '#bae6fd');
        H.addGlass( 22.12, 15.70,  0.00,  0.08, skyH - 0.30, 11.92, false, '#bae6fd');
        H.addGlass(  0.00, 17.40,  0.00, 44.48, 0.10, 12.48, false, '#e0f2fe');
        // Steel skylight truss ribs spanning the atrium (`y = 17.16..17.38`)
        for (let tx = -18; tx <= 18; tx += 6) {
            H.addBox(tx, 17.16, 0.0, 0.28, 0.22, 12.00, '#1e293b', false);
        }
    });

    // Spawn-Side Next-Module Portal right beside spawn on Level 1 West Curbwalk (`z = +8.8`, facing `-Z` toward spawn!)
    H.addPortal(-48.8, 0.32, 8.8, 'NEXT: SKYSCRAPER BLOCK', '#22d3ee', 0, -1);
    H.addTrigger('owb_m5_next', -48.8, 8.8, 1.4, 1.4, () => api.nextStage(), true, -0.2, 2.6);
    H.optimizeStaticZones();

    // =========================================================================
    // 7. SAFE ZERO-INVISIBLE-WALL VERTICAL ZONE CULLING (`PERF-03 / PERF-05`)
    // =========================================================================
    const setZone = (name, vis) => {
        const z = H.zones.get(name);
        if (z && z.visible !== vis) z.visible = vis;
    };
    const updateZoneVisibility = (p) => {
        const inFootprint = Math.abs(p.x) <= 45.2 && Math.abs(p.z) <= 29.4;
        if (inFootprint && p.y < 4.55) {
            // Inside Level 1 Semi Freight Hub: keep F1 visible for service stairwell openings, cull F2 & Roof!
            setZone('street_level', Math.abs(p.x) >= 24);
            setZone('freight_hub', true);
            setZone('mall_f1', true);
            setZone('mall_f2', false);
            setZone('mall_roof', false);
        } else if (inFootprint && p.y >= 4.55) {
            // Inside Mall Floors 1 & 2 (open 2-story atrium!): keep F1, F2, Roof active; cull Level 1 Freight unless inside Service Stairs!
            const nearSvcStair = Math.abs(p.x) >= 34.0 && p.z <= -21.0;
            setZone('street_level', Math.abs(p.x) >= 36 || Math.abs(p.z) >= 21);
            setZone('freight_hub', nearSvcStair);
            setZone('mall_f1', true);
            setZone('mall_f2', true);
            setZone('mall_roof', true);
        } else {
            // Outside on Streets & Level 2 Overwalk Promenade
            setZone('street_level', true);
            setZone('freight_hub', p.y < 5.5);
            setZone('mall_f1', true);
            setZone('mall_f2', true);
            setZone('mall_roof', true);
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
                        skyColor: 0x030712,
                        fogDensity: 0.015,
                        ambientIntensity: 0.14,
                        hemiIntensity: 0.12,
                        sunIntensity: 0.10,
                        sunColor: 0x93c5fd
                    });
                } else {
                    api.setAtmosphere({
                        skyColor: 0x0b1628,
                        fogDensity: 0.012,
                        ambientIntensity: 0.65 * 0.42,
                        hemiIntensity: 0.34,
                        sunIntensity: 0.58,
                        sunColor: 0xfff7ed
                    });
                }
            }
            api.setDialogue(
                `Sim 3 • Module 5 — Overwalk Indoor Mall & Freight Hub (${isNight ? 'Nighttime' : 'Daytime'})`,
                isNight
                    ? 'Night lighting active: inspect the illuminated storefront fascias, sunlit-to-glowing skylight atrium, and high-bay Level 1 semi unloading docks at night. Press [E] for Daytime.'
                    : 'Daytime lighting active: inspect the Level 1 4-Bay Semi-Truck Unloading Hub (no passenger cars), climb the Service Stairs or Public Overwalk Stairs into the 2-Story Skylight Galleria with 24 modular shop bays & the 288 m² Hoverbike Flagship.'
            );
        },
        objective: 'Explore the 1:1 Tier L Overwalk Indoor Mall & Semi-Truck Freight Hub (92 × 60 m): walk the Level 1 4-Bay Semi Unloading Dock, climb the hidden Service Stairs or Public Overwalk Stairs into the 2-Story Skylight Galleria (24 modular shop bays + 288 m² Hoverbike Flagship + Back-of-House Freight Corridors). Press [E] for Day/Night.',
        openingDialogue: [
            {
                speaker: 'Sim 3 • Module 5 — Overwalk Indoor Mall & Semi Freight Hub (92 × 60 m)',
                text: 'Welcome to the 1:1 Overwalk Indoor Mall Block! Directly ahead is the dedicated Level 1 Semi-Truck Freight & Trailer Unloading Hub (4 semi bays, +1.22 m dock, zero passenger cars). Walk straight in to inspect the coupled 53-ft trailers and climb the Back-of-House Service Stairs straight up into the Mall, or climb the West Overwalk Stairs to enter the 2-Story Skylight Galleria (24 shop bays + flagship Hoverbike Dealership).'
            }
        ]
    };
}
