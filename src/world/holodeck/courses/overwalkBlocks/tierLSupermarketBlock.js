/**
 * File: src/world/holodeck/courses/overwalkBlocks/tierLSupermarketBlock.js
 * Hall 1D Concept Lab — Sim 3: Overwalk Block & Structure Predesign
 * Module 9: Full 1:1 Tier L Overwalk Supermarket & Cold-Chain Semi Hub (`92 × 60 m`)
 *
 * Dedicated neighborhood grocery anchor & semi-truck cold-chain delivery destination:
 *  - Level 1 Under-Block (`92 × 60 m`, `4.44 m` clear): 3 Refrigerated Grocery Semi Bays
 *    (live coupled 53-ft semi & trailer in Bay 01, open Bay 02, dropped dairy trailer in Bay 03),
 *    walk-in Produce/Dairy/Frozen storage vaults, East Quick-Pickup parking, Freight Elevator & Stairs
 *  - Level 2 High-Bay Supermarket (`83.8 × 51.8 m` inset cleanly inside the `4.10 m` Overwalk Ring):
 *    6 checkout lanes, Produce & Bakery wing, 6 long dry-goods gondola aisles, perimeter Dairy &
 *    Frozen coolers, North Backroom Receiving, and Dual Customer Public Restrooms
 *  - Sunlit Clerestory Roof Monitor & Rooftop Refrigeration Condensers (`y = 10.16..12.60 m`)
 *
 * Strictly built to City Hall Room 1B Code Compliance (`SCOPE-01..04`, `INT-01..09`, `PERF-03..05`).
 */

import { createHolodeckBuilder } from '../../holodeckBuilder.js';
import { addGarageDisjointDeck } from './overwalkParkingDeckParts.js';
import { addSupermarketStreetAndShell, buildSupermarketReceivingZone } from './overwalkSupermarketBase.js';
import { buildSupermarketSalesFloor } from './overwalkSupermarketHall.js';

export function buildTierLSupermarketBlockStage(api, opts = {}) {
    const H = createHolodeckBuilder();
    H.addHolodeckFloor(164, -0.35, '#070e1a', '#1e293b');

    // 1. Level 0 Streets, Level 1 Retaining Shell & Public Overwalk Stairs
    addSupermarketStreetAndShell(H, opts.bridgePorts || null);

    // 2. Level 1 Refrigerated Semi-Truck Receiving Hub & Shopper Parking (`0.32..4.76`)
    buildSupermarketReceivingZone(H);

    // 3. Level 2 Overwalk Promenade Ring & Supermarket Slab (`4.76..5.00`)
    const eastSvcCut = { x0: 35.60, x1: 41.60, z0: -25.66, z1: -22.50 };
    H.addBox(  0.00, 4.76, -27.95, 92.00, 0.24,  4.10, '#c8c0b2', true);
    H.addBox(  0.00, 4.76,  27.95, 92.00, 0.24,  4.10, '#c8c0b2', true);
    H.addBox(-43.95, 4.76,   0.00,  4.10, 0.24, 51.80, '#c8c0b2', true);
    H.addBox( 43.95, 4.76,   0.00,  4.10, 0.24, 51.80, '#c8c0b2', true);
    addGarageDisjointDeck(H, 4.76, 0.24, -41.9, 41.9, -25.9, 25.9, '#b5afa2', [eastSvcCut]);

    // 4. Level 2 High-Bay Supermarket Sales Floor, Backroom & Restrooms (`5.00..10.16`)
    H.withZone('market_sales', () => {
        buildSupermarketSalesFloor(H, { yBase: 5.00, innerH: 5.16 });
        H.addPointLight(-24, 9.2,  4, 0xfef3c7, 0.75, 36);
        H.addPointLight(  0, 9.2,  4, 0xe0f2fe, 0.78, 38);
        H.addPointLight( 24, 9.2,  4, 0xe0f2fe, 0.75, 36);
    });

    // 5. Roof Deck, Clerestory Skylight Monitor & Rooftop Refrigeration Units (`10.16..12.60`)
    H.withZone('market_roof', () => {
        const skyCut = { x0: -20.0, x1: 20.0, z0: -6.0, z1: 8.0 };
        addGarageDisjointDeck(H, 10.16, 0.24, -41.9, 41.9, -25.9, 25.9, '#334155', [skyCut]);
        // Perimeter parapet cornice (disjoint corners!)
        H.addBox(  0.00, 10.40, -25.78, 83.80, 0.72, 0.24, '#0f766e', false);
        H.addBox(  0.00, 10.40,  25.78, 83.80, 0.72, 0.24, '#0f766e', false);
        H.addBox(-41.78, 10.40,   0.00,  0.24, 0.72, 51.32, '#0f766e', false);
        H.addBox( 41.78, 10.40,   0.00,  0.24, 0.72, 51.32, '#0f766e', false);

        // Raised Sunlit Clerestory Skylight Monitor (`40 × 14 m`, `y = 10.40..12.40`)
        H.addBox(  0.00, 10.40, -6.12, 40.48, 0.30, 0.24, '#1e293b', false);
        H.addBox(  0.00, 10.40,  8.12, 40.48, 0.30, 0.24, '#1e293b', false);
        H.addBox(-20.12, 10.40,  1.00,  0.24, 0.30, 14.00, '#1e293b', false);
        H.addBox( 20.12, 10.40,  1.00,  0.24, 0.30, 14.00, '#1e293b', false);
        H.addGlass(  0.00, 10.70, -6.12, 40.00, 1.50, 0.08, false, '#bae6fd');
        H.addGlass(  0.00, 10.70,  8.12, 40.00, 1.50, 0.08, false, '#bae6fd');
        H.addGlass(-20.12, 10.70,  1.00,  0.08, 1.50, 13.92, false, '#bae6fd');
        H.addGlass( 20.12, 10.70,  1.00,  0.08, 1.50, 13.92, false, '#bae6fd');
        H.addGlass(  0.00, 12.20,  1.00, 40.48, 0.10, 14.48, false, '#e0f2fe');

        // Rooftop Cold-Chain Refrigeration Condenser Units (`z = -18.5`, authentic supermarket skyline silhouette!)
        for (const rx of [-28, -14, 0, 14, 28]) {
            H.addBox(rx, 10.40, -18.5, 4.2, 1.45, 2.8, '#64748b', false);
            H.addBox(rx, 11.85, -18.5, 3.6, 0.14, 2.2, '#1e293b', false);
        }
    });

    // Spawn-Side Next Module Portal right beside spawn on Level 1 West Curbwalk (`z = +8.8`)
    H.addPortal(-48.8, 0.32, 8.8, 'NEXT: SANCTUARY PARK BLOCK', '#34d399', 0, -1);
    H.addTrigger('owb_m9_next', -48.8, 8.8, 1.4, 1.4, () => api.nextStage(), true, -0.2, 2.6);
    H.optimizeStaticZones();

    // 6. Safe Vertical Zone Culling (`PERF-03 / PERF-05`)
    const setZone = (name, vis) => {
        const z = H.zones.get(name);
        if (z && z.visible !== vis) z.visible = vis;
    };
    const updateZoneVisibility = (p) => {
        const inBlock = Math.abs(p.x) <= 45.2 && Math.abs(p.z) <= 29.4;
        if (inBlock && p.y < 4.55) {
            setZone('street_level', Math.abs(p.x) >= 24);
            setZone('market_receiving', true);
            setZone('market_sales', true);
            setZone('market_roof', false);
        } else if (inBlock && p.y >= 4.55) {
            const nearStair = p.x >= 33.5 && p.z <= -20.5;
            setZone('street_level', Math.abs(p.x) >= 36 || Math.abs(p.z) >= 21);
            setZone('market_receiving', nearStair);
            setZone('market_sales', true);
            setZone('market_roof', true);
        } else {
            setZone('street_level', true);
            setZone('market_receiving', p.y < 5.5);
            setZone('market_sales', true);
            setZone('market_roof', true);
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
                `Sim 3 • Module 9 — Overwalk Supermarket & Cold-Chain Hub (${isNight ? 'Nighttime' : 'Daytime'})`,
                isNight
                    ? 'Night lighting active: inspect the glowing teal Fresh Orbit fascia, sunlit-to-glowing clerestory aisles, refrigerated dairy/frozen display cases, and high-bay Level 1 grocery receiving docks. Press [E] for Daytime.'
                    : 'Daytime lighting active: inspect the Level 1 3-Bay Refrigerated Grocery Semi Receiving Hub & Walk-In Cold Storage, then climb the Backroom Stairs or Public Overwalk Stairs into the high-bay Supermarket Hall.'
            );
        },
        objective: 'Explore the 1:1 Tier L Overwalk Supermarket Block (92 × 60 m): walk the Level 1 3-Bay Refrigerated Grocery Semi Receiving Hub & Cold Storage, then climb up into the Level 2 High-Bay Market Hall (Produce, Bakery, 6 Grocery Aisles, Dairy/Frozen Coolers, Checkouts, Backroom & Restrooms). Press [E] for Day/Night.',
        openingDialogue: [
            {
                speaker: 'Sim 3 • Module 9 — Overwalk Supermarket & Cold-Chain Hub (92 × 60 m)',
                text: 'Welcome to the 1:1 Overwalk Supermarket Block! Ahead is the Level 1 3-Bay Refrigerated Semi-Truck Grocery Receiving Hub with walk-in Produce/Dairy/Frozen storage vaults and East Quick-Pickup parking. Climb the East Backroom Stairs or Exterior Overwalk Stairs to enter the sunlit high-bay Supermarket Hall.'
            }
        ]
    };
}
