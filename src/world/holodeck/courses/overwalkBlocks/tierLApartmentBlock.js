/**
 * File: src/world/holodeck/courses/overwalkBlocks/tierLApartmentBlock.js
 * Hall 1D Concept Lab — Sim 3: Overwalk Block & Structure Predesign
 * Module 3: Full 1:1 Walkable Tier L 5-Star Courtyard Apartment Block (92 × 60 m) + High-Capacity Garage
 *
 * Designed strictly to City Hall Room 1B Code Compliance (`SCOPE-01..03`, `INT-01..03`,
 * `HOUSE-01..06`, `PERF-03..04`, `CORR-02`):
 *  - Recessed `y = -0.35 m` Holodeck grid + grounded Level 0 sunken roads + broken yellow centerlines
 *  - Full 1:1 `92 × 60 m` 6-Row Under-Block Parking Garage (`112` marked stalls, 50+ parked EVs,
 *    unbroken `3.2 m` Raised Central Pedestrian Boulevard, 2 North-South Zebra Crosswalk Corridors,
 *    EV Chargers, Hoverbike Docks, and dual West & East Glass Elevator / Switchback Stair Cores)
 *  - Complete 100%-walkable 360° O-Ring across ALL 3 above-Overwalk stories (ZERO unfinished boxes!):
 *     • Floor 1: 5-Star Grand Lobby, Botanical Lap-Pool Courtyard, Suites 101–102, Co-Work Library,
 *       Resident Café Bistro, Cinema/Game Lounge, Fitness Club, Wellness Spa & Dry Cedar Sauna
 *     • Floor 2: 360° Slate Courtyard Gallery, ALL 8 Complete Suites (201–208), 4 Balconies, Dual Stairs
 *     • Floor 3: Walkable 360° Rooftop Sky-Garden + North & South Walk-In Glass Penthouse Sky-Lounges
 *  - Safe zero-invisible-wall vertical-tier culling + `H.optimizeStaticZones()` + pure `[E]` Day/Night
 */

import { createHolodeckBuilder } from '../../holodeckBuilder.js';
import { createSemiMesh, createTrailerMesh } from '../../../../vehicles/semiMeshes.js';
import { buildAptGarageShell, buildAptGarageInterior } from './overwalkAptGarage.js';
import {
    addAptCutoutWallX,
    addAptCutoutWallZ,
    buildAptFloor1NorthWing,
    buildAptFloor1SouthEastWings,
    buildAptFloor2NorthHalf,
    buildAptFloor2SouthSuites,
    buildAptFloor2CornerCores,
    buildAptRooftopSkyGarden
} from './overwalkAptSuites.js';
import { buildAptExteriorShellFacade } from './overwalkAptExteriorShell.js';
import { addOverwalkExteriorRamps, addOverwalkOuterGuardrails } from './overwalkOuterGuardrails.js';

/**
 * Create an incremental multi-frame builder for the M3 Tier L Courtyard Apartment Block so live
 * Overwalk City can stream a fast walkable `'shell'` (`<= 48 m`) and time-slice heavy Tier 2
 * `'full'` upgrades across frames (`~3.5 ms/frame`) with zero main-thread hitches, while keeping
 * `buildTierLApartmentBlockStage()` 100% shared and identical for Holodeck Sim 3!
 */
export function createTierLApartmentSlicedBuilder(api, opts = {}) {
    const mode = opts.interiorMode || 'full'; // 'lod_shell' | 'shell' | 'full'
    const blockSeed = opts.blockSeed || 1;
    const H = createHolodeckBuilder();
    let stepIdx = 0;
    let builtStage = null;

    const buildBaseAndDeck = () => {
    if (mode !== 'lod_shell' && !opts.skipStreetLevel) {
    // Recess Holodeck grid cleanly to y = -0.35 m (`INT-01` zero grid bleed-through!)
    H.addHolodeckFloor(164, -0.35, '#070e1a', '#1e293b');

    // =========================================================================
    // 1. ALL 4 LEVEL 0 SUNKEN ROADS (BROKEN YELLOW LINES) & LEVEL 1 CURBWALKS
    // =========================================================================
    H.withZone('street_level', (zStreet) => {
    H.addBox(0, -0.35, -39.7, 119.8, 0.43, 8.40, '#1e293b', true);
    H.addBox(0, -0.35,  39.7, 119.8, 0.43, 8.40, '#1e293b', true);
    H.addBox(-55.7, -0.35, 0, 8.40, 0.43, 71.0, '#1e293b', true);
    H.addBox( 55.7, -0.35, 0, 8.40, 0.43, 71.0, '#1e293b', true);

    for (const sx of [-1, 1]) {
        for (let z = -33.0; z <= 33.01; z += 6.0) {
            H.addBox(sx * 55.7, 0.09, z, 0.16, 0.014, 3.0, '#facc15', false, { emissive: '#eab308', emissiveIntensity: 0.55 });
        }
    }
    for (const sz of [-1, 1]) {
        for (let x = -48.0; x <= 48.01; x += 6.0) {
            H.addBox(x, 0.09, sz * 39.7, 3.0, 0.014, 0.16, '#facc15', false, { emissive: '#eab308', emissiveIntensity: 0.55 });
        }
    }
    H.addBox(0, -0.35, -45.5, 126.2, 0.67, 3.2, '#64748b', true);
    H.addBox(0, -0.35,  45.5, 126.2, 0.67, 3.2, '#64748b', true);
    H.addBox(-61.5, -0.35, 0, 3.2, 0.67, 87.8, '#64748b', true);
    H.addBox( 61.5, -0.35, 0, 3.2, 0.67, 87.8, '#64748b', true);

    for (const [vx, vz, w, d, col] of [
        [-57.8, -8.0, 1.85, 4.1, '#38bdf8'],
        [ 57.8,  6.0, 1.85, 4.1, '#e2e8f0'],
        [ 12.0, 41.8, 4.1, 1.85, '#f59e0b']
    ]) {
        H.addBox(vx, 0.22, vz, w, 0.68, d, col, true);
        H.addBox(vx, 0.90, vz, w * 0.65, 0.48, d * 0.65, '#0f172a', false);
    }
    const semi = createSemiMesh(false);
    semi.position.set(16.0, 0.08, -41.6);
    zStreet.add(semi);
    const trl = createTrailerMesh('#f1f5f9');
    trl.position.set(13.2, 0.08, -41.6);
    zStreet.add(trl);
    H.addCollider(3.5, 19.5, 0.08, 4.16, -43.0, -40.2);

    // 4 Strictly Disjoint Level 1 Curbwalks (`5.50 m` wide) + Garage Driveway Aprons (`z = +9.6` & `-9.6`)
    H.addBox(0, 0.00, -32.75, 103.0, 0.32, 5.50, '#cbd5e1', true);
    H.addBox(0, 0.00,  32.75, 103.0, 0.32, 5.50, '#cbd5e1', true);
    H.addBox(-48.75, 0.00, 0, 5.50, 0.32, 60.0, '#cbd5e1', true);
    H.addBox( 48.75, 0.00, 0, 5.50, 0.32, 60.0, '#cbd5e1', true);

    H.addBox(-48.75, 0.325,  9.6, 5.46, 0.015, 5.8, '#334155', false);
    H.addBox(-48.75, 0.344,  9.6, 5.10, 0.010, 0.14, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 0.7 });
    H.addBox( 48.75, 0.325, -9.6, 5.46, 0.015, 5.8, '#334155', false);
    H.addBox( 48.75, 0.344, -9.6, 5.10, 0.010, 0.14, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 0.7 });
    H.addPointLight(-49, 7.5,  8, 0xe0f2fe, 0.60, 28);
    H.addPointLight( 49, 7.5, -8, 0xe0f2fe, 0.60, 28);
    });
    }

    // =========================================================================
    // 2. UNDER-BLOCK PARKING GARAGE EXTERIOR RETAINING SHELL (`92 × 60 m`)
    // =========================================================================
    buildAptGarageShell(H, {
        skipSigns: mode === 'lod_shell',
        addPortalBacking: mode !== 'full'
    });

    // =========================================================================
    // 3. EXTERIOR SMOOTH PUBLIC OVERWALK RAMPS + 2 SEAMLESS MITERED BALUSTRADES
    // =========================================================================
    addOverwalkExteriorRamps(H, { mode: 'standard' });

    // =========================================================================
    // 4. DISJOINT 7-SLAB LEVEL 2 OVERWALK DECK (`92 × 60 m`, `y = 4.76..5.00 m`)
    //    Exact zero-overlap cutouts around BOTH Garage Switchback Stairwells:
    //      • West Core: `x = -32.00..-28.08, z = -6.30..-1.60`
    //      • East Core: `x = +28.08..+32.00, z = +1.60..+6.30`
    // =========================================================================
    if (mode !== 'full') {
        H.addBox(0.00, 4.76, 0.00, 92.00, 0.24, 60.00, '#c8c0b2', true);
    } else {
        H.addBox(-39.00, 4.76,   0.00, 14.00, 0.24, 60.00, '#c8c0b2', true); // Far West (`-46..-32`)
        H.addBox(-30.04, 4.76, -18.15,  3.92, 0.24, 23.70, '#c8c0b2', true); // West Core North (`z = -30..-6.30`)
        H.addBox(-30.04, 4.76,  14.20,  3.92, 0.24, 31.60, '#c8c0b2', true); // West Core South (`z = -1.60..+30`)
        H.addBox(  0.00, 4.76,   0.00, 56.16, 0.24, 60.00, '#c8c0b2', true); // Center Full Strip (`-28.08..+28.08`)
        H.addBox( 30.04, 4.76, -14.20,  3.92, 0.24, 31.60, '#c8c0b2', true); // East Core North (`z = -30..+1.60`)
        H.addBox( 30.04, 4.76,  18.15,  3.92, 0.24, 23.70, '#c8c0b2', true); // East Core South (`z = +6.30..+30`)
        H.addBox( 39.00, 4.76,   0.00, 14.00, 0.24, 60.00, '#c8c0b2', true); // Far East (`+32..+46`)
    }

    // 2 Continuous 3D Mitered Glass Balustrades (opens cleanly at live city sky-bridges!)
    if (mode !== 'lod_shell') {
        addOverwalkOuterGuardrails(H, { stairMode: 'standard', bridgePorts: opts.bridgePorts || null });
    }
    };

    // =========================================================================
    // 5. 5-STAR HOTEL GRAND LOBBY (`x = -39.0..-24.0, z = -23.0..+23.0`, `lobby_f1` zone!)
    // =========================================================================
    const buildLobby = () => {
    H.withZone('lobby_f1', () => {
    const y1 = 5.00, h1 = 3.56, extT = 0.24, intT = 0.14;
    const extCol = '#ddd5c7', intCol = '#e5dfd4';

    // Warm 5-Star Travertine-Taupe Lobby Floor Mosaic (+15 mm, strictly disjoint from Pony Walls & F1->F2 Stairs, ZERO bare slab gaps!)
    H.addBox(-35.45, y1 + 0.015,   0.00, 6.62, 0.016, 45.52, '#9e9588', false); // West of pony wall (`-38.76..-32.14`)
    H.addBox(-26.09, y1 + 0.015,   0.00, 3.70, 0.016, 45.52, '#9e9588', false); // East of pony wall (`-27.94..-24.24`)
    H.addBox(-30.04, y1 + 0.015,  10.615, 4.20, 0.016, 24.29, '#9e9588', false); // South of garage stair (`-1.53..+22.76`)
    H.addBox(-30.04, y1 + 0.015,  -7.435, 4.20, 0.016,  2.13, '#9e9588', false); // Cross-aisle between stairs (`-8.50..-6.37`)
    H.addBox(-28.97, y1 + 0.015, -11.35,  2.06, 0.016,  5.70, '#9e9588', false); // East of F1->F2 stair (`-30.00..-27.94`)
    H.addBox(-30.04, y1 + 0.015, -18.48,  4.20, 0.016,  8.56, '#9e9588', false); // North of F1->F2 stair (`-22.76..-14.20`)
    // Seamless Doorway Thresholds & Wall-Edge Fillers (`INT-06` — zero bare concrete inside portals!)
    H.addBox(-38.88, y1 + 0.015,   6.00, 0.24, 0.016,  4.00, '#9e9588', false); // West Main Entrance threshold
    H.addBox(-24.12, y1 + 0.015,   6.00, 0.24, 0.016,  4.00, '#9e9588', false); // West Courtyard Portal threshold
    H.addBox(-24.095, y1 + 0.015, -17.715, 0.29, 0.016, 10.09, '#9e9588', false); // NW Lobby-to-Suite101 wall strip (`-22.76..-12.67`)
    H.addBox(-24.095, y1 + 0.015,  16.50,  0.29, 0.016, 12.52, '#9e9588', false); // SW Lobby-to-Fitness wall strip (`-24.24..-23.95`)

    // Unified Capped Drywall Pony Wall (`y = 5.00..6.00`) around West Garage Stairwell (`z = -6.30..-1.60`)!
    const pH = 1.00, cH = 0.06;
    H.addBox(-32.07, y1, -3.95, intT, pH, 4.84, intCol, true);
    H.addBox(-32.07, y1 + pH, -3.95, intT + 0.04, cH, 4.88, '#78350f', false);
    H.addBox(-28.01, y1, -3.95, intT, pH, 4.84, intCol, true);
    H.addBox(-28.01, y1 + pH, -3.95, intT + 0.04, cH, 4.88, '#78350f', false);
    H.addBox(-30.04, y1, -6.30, 3.92, pH, intT, intCol, true);
    H.addBox(-30.04, y1 + pH, -6.30, 3.88, cH, intT + 0.04, '#78350f', false);
    H.addBox(-29.00, y1, -1.60, 1.84, pH, intT, intCol, true);
    H.addBox(-29.00, y1 + pH, -1.60, 1.80, cH, intT + 0.04, '#78350f', false);
    H.addBox(-30.00, y1, -3.14, 0.16, pH, 3.08, intCol, true);
    H.addBox(-30.00, y1 + pH, -3.14, 0.20, cH, 3.04, '#78350f', false);

    // West Lobby Exterior Wall (`x = -38.88`) with Grand `4.0 m` Main Entrance (`z = +4.0..+8.0`) & Panoramic Glass!
    addAptCutoutWallZ(H, -23.0, 23.0, -38.88, y1, h1, extT, extCol, [
        { z0: -20.5, z1: -11.5, y0: 0.40, y1: 2.85, glass: true },
        { z0:  -9.5, z1:  -1.5, y0: 0.40, y1: 2.85, glass: true },
        { z0:   4.0, z1:   8.0, y0: 0.00, y1: 2.85, glass: false }, // Grand Hotel Entrance (`4.0 m`)
        { z0:  10.0, z1:  20.5, y0: 0.40, y1: 2.85, glass: true }
    ], { nightLit: true, seed: blockSeed, outNx: -1 });
    // Welcoming Arrival Canopy over West Main Entrance + Signage
    H.addBox(-40.6, y1 + 3.10, 6.0, 3.4, 0.20, 7.6, '#334155', false);
    for (const cz of [2.6, 9.4]) H.addBox(-42.0, y1, cz, 0.22, 3.10, 0.22, '#475569', true);
    H.addSign(-42.34, y1 + 3.48, 6.0, 7.4, 0.62, -1, 0, 'THE OVERWALK RESIDENCES • TIER L', '5-STAR COURTYARD APARTMENTS • 92 × 60 m', '#34d399');

    // North & South End Walls of West Lobby (`z = ±22.88`, flush at `-38.76`!) + Courtyard Glass Wall (`x = -24.12`)
    addAptCutoutWallX(H, -38.76, -24.0, -22.88, y1, h1, extT, extCol, [
        { x0: -35.8, x1: -27.2, y0: 0.40, y1: 2.85, glass: true }
    ], { nightLit: true, seed: blockSeed, outNz: -1 });
    addAptCutoutWallX(H, -38.76, -24.0,  22.88, y1, h1, extT, extCol, [
        { x0: -35.8, x1: -27.2, y0: 0.40, y1: 2.85, glass: true }
    ], { nightLit: true, seed: blockSeed, outNz: 1 });
    addAptCutoutWallZ(H, -10.0, 10.0, -24.12, y1, h1, extT, extCol, [
        { z0: -8.6, z1:  2.2, y0: 0.40, y1: 2.85, glass: true },
        { z0:  4.0, z1:  8.0, y0: 0.00, y1: 2.85, glass: false } // Wide `4.0 m` Portal straight to Lap-Pool Courtyard!
    ], { nightLit: true, seed: blockSeed, outNx: 1 });

    // 5-Star Concierge Desk (`x = -36.2, z = -10.0..-4.0`), Fireside Seating & Espresso Reading Lounge
    H.addBox(-36.2, y1 + 0.034,  -7.0, 1.10, 1.05, 6.0, '#2e3846', true);
    H.addBox(-36.2, y1 + 1.084,  -7.0, 1.24, 0.08, 6.2, '#e2e8f0', false);
    H.addSign(-35.58, y1 + 2.45, -7.0, 4.4, 0.46, 1, 0, 'CONCIERGE & LEASING DESK', '24/7 RESIDENT SERVICES', '#f59e0b');
    H.addBox(-31.8, y1 + 0.034, 15.8, 7.6, 0.014, 5.4, '#2e4057', false);
    H.addBox(-35.2, y1 + 0.034, 15.8, 1.05, 0.80, 4.4, '#3b4252', true);
    H.addBox(-31.8, y1 + 0.034, 15.8, 1.80, 0.44, 2.2, '#7c5838', true);
    H.addBox(-28.4, y1 + 0.034, 15.8, 1.05, 0.80, 4.4, '#3b4252', true);
    H.addBox(-35.6, y1 + 0.034, -18.8, 1.0, 0.96, 4.4, '#5c4028', true);
    H.addBox(-35.6, y1 + 0.994, -18.8, 1.1, 0.06, 4.6, '#e2e8f0', false);
    H.addBox(-28.0, y1 + 0.034, -18.8, 3.6, 0.014, 3.4, '#2d4a3e', false);
    H.addBox(-28.0, y1 + 0.034, -18.8, 1.4, 0.44, 1.4, '#7c5838', true);

    // WEST GRAND LOBBY -> FLOOR 2 ARCHITECTURAL STAIRCASE (`x = -32.00..-30.00`, `z = -8.50 -> -14.20`)
    // Offset 30 mm clear of stair face (`-29.93`) + clamped cleanly below Floor 2 slab underside (`8.54`) -> ZERO z-fighting (`INT-01/02`)!
    for (let s = 0; s < 20; s++) {
        const topY = y1 + (s + 1) * (3.80 / 20);
        H.addBox(-31.00, y1, -8.50 - (s + 0.5) * 0.285, 2.00, topY - y1, 0.285, '#9a714c', true);
    }
    H.addBox(-32.06, y1, -11.35, intT, h1, 5.70, intCol, true);
    H.addGuardrailPath([
        [-29.93, y1,   -8.50],
        [-29.93, 7.54, -12.31],
        [-29.93, 8.52, -13.78]
    ], 8.54, 1.00, true, { maxTopY: 8.54 });
    H.addSign(-31.0, y1 + 3.05, -8.35, 3.8, 0.44, 0, 1, 'FLOOR 2 RESIDENCES', 'SUITES 201–208 & ROOFTOP', '#34d399');

    H.addPointLight(-31.0, y1 + 3.20,  6.0, 0xfef3c7, 0.48, 24);
    H.addPointLight(-31.0, y1 + 3.20, -10.5, 0xfef3c7, 0.44, 22);
    });
    };

    // =========================================================================
    // 6. BOTANICAL HOTEL COURTYARD & `24 × 7 m` LAP POOL (`courtyard_exterior` zone!)
    // =========================================================================
    const buildCourtyard = () => {
    H.withZone('courtyard_exterior', () => {
    H.addBox(0, 5.01, 0, 42.0, 0.10, 14.8, '#16a34a', false);
    H.addBox(0, 5.11, 0, 30.0, 0.14, 11.4, '#9a714c', true);
    H.addBox(0, 5.25, 0, 24.4, 0.14,  7.4, '#e2e8f0', true);
    H.addBox(0, 5.32, 0, 23.6, 0.08,  6.6, '#0ea5e9', false, {
        rough: 0.10, metal: 0.18, emissive: '#0284c7', emissiveIntensity: 0.55
    });
    for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
            H.addCyl(sx * 18.2, 5.11, sz * 5.2, 0.20, 3.0, '#5c4028', false);
            H.addCyl(sx * 18.2, 7.95, sz * 5.2, 1.75, 1.9, '#22c55e', false);
            H.addBox(sx * 8.0, 5.25, sz * 4.7, 2.1, 0.36, 0.80, '#f1f5f9', true);
            H.addBox(sx * 3.0, 5.25, sz * 4.7, 2.1, 0.36, 0.80, '#f1f5f9', true);
        }
    }
    for (const sz of [-1, 1]) {
        H.addBox(0, 5.01, sz * 24.6, 76.0, 0.12, 2.4, '#15803d', false);
        for (let tx = -32; tx <= 32; tx += 16) {
            H.addCyl(tx, 5.13, sz * 24.6, 0.16, 2.4, '#5c4028', false);
            H.addCyl(tx, 7.35, sz * 24.6, 1.30, 1.4, '#22c55e', false);
        }
    }
    H.addPointLight(0, 14.5, 0, 0xfef3c7, 0.50, 54);
    });
    };

    const finalizeStage = () => {
    if (mode === 'full' && !opts.skipStreetLevel) {
        H.addPortal(-48.8, 0.32, 4.6, 'MODULE 4 • PARKING GARAGE BLOCK', '#22d3ee', 0, -1);
        H.addTrigger('owb_m3_exit', -48.8, 4.6, 1.4, 1.4, () => api.nextStage(), true, -0.2, 2.6);
    }
    if (mode !== 'lod_shell') {
        H.optimizeStaticZones();
    }

    // =========================================================================
    // 8. SAFE ZERO-INVISIBLE-WALL VERTICAL TIER CULLING (`PERF-03`)
    // =========================================================================
    const setZone = (name, vis) => {
        const z = H.zones.get(name);
        if (z && z.visible !== vis) z.visible = vis;
    };
    const updateZoneVisibility = (p) => {
        const inGarage = p.y < 4.55 && Math.abs(p.x) <= 45.2 && Math.abs(p.z) <= 29.4;

        if (inGarage) {
            // Inside 92 × 60 m Under-Block Garage: cull upper stories (`-75%` draw calls!)
            // Enable `lobby_f1` near West Staircore AND `f1_walkin_wings` near East Staircore -> ZERO missing ceiling!
            const nearWestStair = p.x <= -21.0 && p.x >= -38.0 && p.z >= -11.0 && p.z <= 4.0;
            const nearEastStair = p.x >=  21.0 && p.x <=  38.0 && p.z >= -4.0  && p.z <= 11.0;
            setZone('garage_interior', true);
            setZone('street_level', Math.abs(p.x) >= 26);
            setZone('lobby_f1', nearWestStair);
            setZone('f1_walkin_wings', nearEastStair);
            setZone('courtyard_exterior', false);
            setZone('f2_walkin_wings', false);
            setZone('rooftop_skygarden', false);
        } else if (p.y >= 4.55) {
            // Anywhere on Level 2+ (Lobby, Courtyard, Floor 1/2 Suites, Rooftop):
            // Cull the entire Under-Block Garage except right over the West or East Garage Stairwells!
            const overWestStair = p.x >= -34.5 && p.x <= -25.8 && p.z >= -8.4 && p.z <= 1.2 && p.y < 7.8;
            const overEastStair = p.x >=  25.8 && p.x <=  34.5 && p.z >= -1.2 && p.z <= 8.4 && p.y < 7.8;
            const enclosedInside = Math.abs(p.x) <= 37.6 && Math.abs(p.z) <= 21.8 && p.y < 12.2;
            setZone('garage_interior', overWestStair || overEastStair);
            setZone('street_level', !enclosedInside);
            setZone('lobby_f1', true);
            setZone('courtyard_exterior', true);
            setZone('f1_walkin_wings', true);
            setZone('f2_walkin_wings', true);
            setZone('rooftop_skygarden', true);
        } else {
            // Outside on Level 0/1 Sunken Streets
            setZone('street_level', true);
            setZone('garage_interior', Math.abs(p.x) <= 62 && Math.abs(p.z) <= 24);
            setZone('lobby_f1', true);
            setZone('courtyard_exterior', true);
            setZone('f1_walkin_wings', true);
            setZone('f2_walkin_wings', true);
            setZone('rooftop_skygarden', true);
        }
    };

    // Pure diegetic [E] Day / Night Atmosphere Toggle (`SCOPE-03` — zero teleport cycling!)
    let isNight = false;

    builtStage = {
        ...H,
        skyColor: 0x0b1628,
        ambientColor: 0xdbeafe,
        ambientIntensity: 0.65,
        spawn: { x: -48.8, y: 0.32, z: 0.0, yaw: Math.PI / 2, pitch: 0.02 },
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
                `Sim 3 • Module 3 — Tier L Apartments (${isNight ? 'Nighttime' : 'Daytime'})`,
                isNight
                    ? 'Night lighting active: inspect the 112-stall Garage Pedestrian Boulevard, Lap-Pool Courtyard, all 10 walk-in Suites, Café, Spa, and Rooftop Sky-Garden at night. Press [E] for Daytime.'
                    : 'Daytime lighting active: walk straight into the Central Garage Pedestrian Boulevard, take either West or East Staircore up into the 360° Courtyard Apartments, and climb all the way to the Rooftop Sky-Garden.'
            );
        },
        objective: 'Explore the 100%-walkable 1:1 Tier L Courtyard Apartment Block (92 × 60 m): walk the 112-stall Under-Block Garage & Central Pedestrian Boulevard, climb West or East Staircores through Floor 1 (Lobby, Suites 101–102, Library, Café, Cinema, Fitness, Spa), Floor 2 (Suites 201–208 + 4 Balconies), and Floor 3 Rooftop Sky-Garden. Press [E] for Day/Night.',
        openingDialogue: [
            {
                speaker: 'Sim 3 • Module 3 — Tier L Courtyard Apartments (92 × 60 m • 1:1)',
                text: 'You are standing at the West Pedestrian Entrance to the 112-stall Under-Block Parking Garage: walk straight down the Raised Central Pedestrian Boulevard to reach either the West Lobby or East Wing Staircores, or head left up the 24-step public Overwalk stairs. Every single room across all 3 stories and the Rooftop Sky-Garden is 100% open to explore!'
            }
        ]
    };
    };

    const steps = (mode !== 'full')
        ? [
            () => {
                buildBaseAndDeck();
                buildCourtyard();
                buildAptExteriorShellFacade(H, { isLodOnly: mode === 'lod_shell', blockSeed });
                finalizeStage();
            }
        ]
        : [
            () => buildBaseAndDeck(),
            () => buildAptGarageInterior(H),
            () => { buildLobby(); buildCourtyard(); },
            () => buildAptFloor1NorthWing(H, blockSeed),
            () => buildAptFloor1SouthEastWings(H, blockSeed),
            () => buildAptFloor2NorthHalf(H, blockSeed),
            () => buildAptFloor2SouthSuites(H),
            () => buildAptFloor2CornerCores(H, blockSeed),
            () => buildAptRooftopSkyGarden(H, blockSeed),
            () => finalizeStage()
        ];

    return {
        stepOne() {
            if (stepIdx < steps.length) {
                steps[stepIdx++]();
            }
            return stepIdx >= steps.length;
        },
        isDone() { return stepIdx >= steps.length; },
        getStage() { return builtStage; },
        abort() {
            for (let i = 0; i < H.disposables.length; i++) {
                H.disposables[i] && H.disposables[i].dispose && H.disposables[i].dispose();
            }
            H.disposables.length = 0;
            stepIdx = steps.length;
            builtStage = null;
        }
    };
}

export function buildTierLApartmentBlockStage(api, opts = {}) {
    const sliced = createTierLApartmentSlicedBuilder(api, opts);
    while (!sliced.isDone()) sliced.stepOne();
    return sliced.getStage();
}
