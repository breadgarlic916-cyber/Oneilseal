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
import {
    addTowerExteriorFacade,
    buildTowerLobbyFloor,
    buildTowerOfficeSuiteFloor
} from './overwalkTowerFloors.js';

/**
 * Create an incremental multi-frame builder for the M6 Tier L Skyscraper Block so live
 * Overwalk City can stream a fast walkable `'shell'` (`<= 48 m`) and time-slice heavy Tier 2
 * `'full'` upgrades across frames (`~3.5 ms/frame`) with zero main-thread hitches, while keeping
 * `buildTierLSkyscraperBlockStage()` 100% shared and identical for Holodeck Sim 3!
 */
export function createTierLSkyscraperSlicedBuilder(api, opts = {}) {
    const mode = opts.interiorMode || 'full'; // 'lod_shell' | 'shell' | 'full'
    const isLodOnly = mode === 'lod_shell';
    const H = createHolodeckBuilder();
    const westStairCut = { x0: -12.62, x1: -6.62, z0: -6.82, z1: -3.66 };
    const eastStairCut = { x0:   6.62, x1: 12.62, z0: -6.82, z1: -3.66 };
    const towerSeed = opts.towerSeed || 1;
    const nightGlassOpts = { nightLitTower: true, towerSeed };
    let stepIdx = 0;
    let builtStage = null;

    const buildBaseAndPlaza = () => {
    if (!isLodOnly && !opts.skipStreetLevel) {
        H.addHolodeckFloor(164, -0.35, '#070e1a', '#1e293b');
    }

    // =========================================================================
    // 1. LEVEL 0 STREETS, LEVEL 1 RETAINING SHELL & PUBLIC OVERWALK RAMPS
    // =========================================================================
    addTowerStreetAndShell(H, opts.bridgePorts || null, {
        skipStreetLevel: isLodOnly || Boolean(opts.skipStreetLevel),
        skipSigns: isLodOnly,
        skipOuterGuardrails: isLodOnly,
        addPortalBacking: mode !== 'full'
    });

    // =========================================================================
    // 3. LEVEL 2 OVERWALK PLAZA RING (`92 × 60 m`) & TOWER FLOOR SLAB (`y = 4.76..5.00`)
    // =========================================================================
    // Outer 4.10 m Level 2 Public Overwalk Promenade Ring (`#c8c0b2`)
    H.addBox(  0.00, 4.76, -27.95, 92.00, 0.24,  4.10, '#c8c0b2', true);
    H.addBox(  0.00, 4.76,  27.95, 92.00, 0.24,  4.10, '#c8c0b2', true);
    H.addBox(-43.95, 4.76,   0.00,  4.10, 0.24, 51.80, '#c8c0b2', true);
    H.addBox( 43.95, 4.76,   0.00,  4.10, 0.24, 51.80, '#c8c0b2', true);
    // Inner Setback Granite Plaza & Tower Ground Structural Deck (`83.8 × 51.8 m`)
    if (mode !== 'full') {
        H.addBox(0.0, 4.76, 0.0, 83.8, 0.24, 51.8, '#9f998e', true);
    } else {
        addGarageDisjointDeck(H, 4.76, 0.24, -41.9, 41.9, -25.9, 25.9, '#9f998e', [westStairCut, eastStairCut]);
    }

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
    };

    const buildLowerExteriorShell = () => {
    H.withZone('tower_lod_shell', () => {
        // Shaded interior core backing box tucked `1.2 m` clear of outer glass so shell/distant views never look hollow
        H.addBox(0.0, 5.10, 0.0, 61.6, 14.5, 37.6, '#1e293b', false);
        addTowerExteriorFacade(H, 5.00, 5.96, 6.20, true, false, { skipSigns: isLodOnly, towerSeed });
        H.addBox(0.0, 10.96, 0.0, 64.0, 0.24, 40.0, '#a29c90', true);
        addTowerExteriorFacade(H, 11.20, 4.16, 4.40, false, false, { skipSigns: isLodOnly, towerSeed });
        H.addBox(0.0, 15.36, 0.0, 64.0, 0.24, 40.0, '#a29c90', true);
        addTowerExteriorFacade(H, 15.60, 4.16, 4.40, false, true, { skipSigns: isLodOnly, towerSeed });
    });
    };

    const buildLobby = () => {
    // =========================================================================
    // 4. GRAND DOUBLE-HEIGHT LOBBY (`y = 5.00..11.20 m`)
    // =========================================================================
    H.withZone('tower_lobby', () => {
        buildTowerLobbyFloor(H, { towerSeed });
        H.addPointLight(-18, 9.8,  14, 0xfef3c7, 0.72, 34);
        H.addPointLight(  0, 9.8,   0, 0xe0f2fe, 0.78, 36);
        H.addPointLight( 18, 9.8, -14, 0xfef3c7, 0.72, 34);
    });
    };

    const buildFloor2 = () => {
    // =========================================================================
    // 5. OFFICE SUITE FLOOR 2 (`y = 11.20..15.60 m`)
    // =========================================================================
    H.withZone('tower_f2', () => {
        addGarageDisjointDeck(H, 10.96, 0.24, -32.0, 32.0, -20.0, 20.0, '#a29c90', [westStairCut, eastStairCut]);
        buildTowerOfficeSuiteFloor(H, { floorNum: 2, yBase: 11.20, floorH: 4.40, isTopFloor: false, towerSeed });
        H.addPointLight(-20, 14.6, -8, 0xfef3c7, 0.70, 34);
        H.addPointLight(  0, 14.6,  0, 0xe0f2fe, 0.72, 34);
        H.addPointLight( 20, 14.6,  8, 0xfef3c7, 0.70, 34);
    });
    };

    const buildFloor3 = () => {
    // =========================================================================
    // 6. OFFICE SUITE FLOOR 3 (`y = 15.60..20.00 m`)
    // =========================================================================
    H.withZone('tower_f3', () => {
        addGarageDisjointDeck(H, 15.36, 0.24, -32.0, 32.0, -20.0, 20.0, '#a29c90', [westStairCut, eastStairCut]);
        buildTowerOfficeSuiteFloor(H, { floorNum: 3, yBase: 15.60, floorH: 4.40, isTopFloor: true, towerSeed });
        H.addPointLight(-20, 19.0, -8, 0xfef3c7, 0.70, 34);
        H.addPointLight(  0, 19.0,  0, 0xe0f2fe, 0.72, 34);
        H.addPointLight( 20, 19.0,  8, 0xfef3c7, 0.70, 34);
    });
    };

    // =========================================================================
    // 7. SOARING UPPER ARCHITECTURAL TOWER SHAFT, SKY-GARDEN SETBACK & ILLUMINATED CROWN
    //    Supports organic skyline height variants (`mid` ~78 m, `standard` ~106 m, `supertall` ~127 m)
    // =========================================================================
    const buildCrown = () => {
    const crownTier = opts.crownTier || 'standard';
    const t1Stories = crownTier === 'mid' ? 5 : (crownTier === 'supertall' ? 11 : 8);
    const t2Stories = crownTier === 'mid' ? 3 : (crownTier === 'supertall' ? 6 : 5);
    const spireMastH = crownTier === 'supertall' ? 8.40 : 6.40;

    H.withZone('tower_crown', () => {
        // Solid Mechanical Transfer Roof Slab sealing Floor 3 (`y = 19.76..20.00`)
        H.addBox(0.0, 19.76, 0.0, 64.0, 0.24, 40.0, '#334155', true);

        // --- TIER 1: MAIN 4-SIDED CURTAIN-WALL TOWER SHAFT (`64 × 40 m`) ---
        const yT1Base = 20.00;
        const t1H = t1Stories * 4.40;
        const yT1Top = yT1Base + t1H;
        H.addBox(0.0, yT1Base, 0.0, 63.0, t1H, 39.0, '#1e293b', false);
        H.addGlass(  0.0, yT1Base, -19.82, 63.52, t1H,  0.12, false, '#7dd3fc', nightGlassOpts);
        H.addGlass(  0.0, yT1Base,  19.82, 63.52, t1H,  0.12, false, '#7dd3fc', nightGlassOpts);
        H.addGlass(-31.82, yT1Base,   0.0,  0.12, t1H, 39.52, false, '#7dd3fc', nightGlassOpts);
        H.addGlass( 31.82, yT1Base,   0.0,  0.12, t1H, 39.52, false, '#7dd3fc', nightGlassOpts);
        for (const sx of [-1, 1]) {
            for (const sz of [-1, 1]) {
                H.addBox(sx * 31.82, yT1Base, sz * 19.82, 0.12, t1H, 0.12, '#334155', false);
            }
        }
        // Horizontal spandrel floor bands every 4.40 m (strictly proud outside glass, zero coplanar overlap!)
        for (let si = 1; si <= t1Stories; si++) {
            const fy = yT1Base + si * 4.40;
            H.addBox(  0.0, fy - 0.56, -19.98, 64.16, 0.56,  0.20, '#475569', false);
            H.addBox(  0.0, fy - 0.56,  19.98, 64.16, 0.56,  0.20, '#475569', false);
            H.addBox(-31.98, fy - 0.56,   0.0,  0.20, 0.56, 39.76, '#475569', false);
            H.addBox( 31.98, fy - 0.56,   0.0,  0.20, 0.56, 39.76, '#475569', false);
        }
        // Vertical Architectural Fin Ribs on ALL 4 sides (flush outside spandrels, zero corner clash!)
        for (const px of [-31.4, -22.0, -13.0, -4.5, 4.5, 13.0, 22.0, 31.4]) {
            H.addBox(px, yT1Base, -20.22, 0.48, t1H, 0.28, '#334155', false);
            H.addBox(px, yT1Base,  20.22, 0.48, t1H, 0.28, '#334155', false);
        }
        for (const pz of [-19.4, -12.0, -4.5, 4.5, 12.0, 19.4]) {
            H.addBox(-32.22, yT1Base, pz, 0.28, t1H, 0.48, '#334155', false);
            H.addBox( 32.22, yT1Base, pz, 0.28, t1H, 0.48, '#334155', false);
        }

        // --- MID-TOWER SKY-GARDEN SETBACK TERRACE & ILLUMINATED ACCENT RING ---
        H.addBox(0.0, yT1Top, 0.0, 64.16, 0.36, 40.16, '#94a3b8', false);
        const yT2Base = yT1Top + 0.36;
        // Glowing warm-amber setback accent band
        H.addBox(  0.0, yT2Base, -19.96, 64.16, 0.26,  0.24, '#f59e0b', false, { emissive: '#f59e0b', emissiveIntensity: 1.15 });
        H.addBox(  0.0, yT2Base,  19.96, 64.16, 0.26,  0.24, '#f59e0b', false, { emissive: '#f59e0b', emissiveIntensity: 1.15 });
        H.addBox(-31.96, yT2Base,   0.0,  0.24, 0.26, 39.68, '#f59e0b', false, { emissive: '#f59e0b', emissiveIntensity: 1.15 });
        H.addBox( 31.96, yT2Base,   0.0,  0.24, 0.26, 39.68, '#f59e0b', false, { emissive: '#f59e0b', emissiveIntensity: 1.15 });
        // Perimeter Sky-Terrace Glass Parapet
        H.addGlass(  0.0, yT2Base + 0.26, -19.96, 63.84, 1.00,  0.08, false, '#bae6fd');
        H.addGlass(  0.0, yT2Base + 0.26,  19.96, 63.84, 1.00,  0.08, false, '#bae6fd');
        H.addGlass(-31.96, yT2Base + 0.26,   0.0,  0.08, 1.00, 39.84, false, '#bae6fd');
        H.addGlass( 31.96, yT2Base + 0.26,   0.0,  0.08, 1.00, 39.84, false, '#bae6fd');
        for (const sx of [-1, 1]) {
            for (const sz of [-1, 1]) {
                H.addBox(sx * 31.96, yT2Base + 0.26, sz * 19.96, 0.08, 1.00, 0.08, '#475569', false);
                // Corner sky-garden greenery planters strictly clear of Tier 2 fins & parapet
                H.addBox(sx * 28.8, yT2Base,        sz * 17.8, 3.2, 0.56, 2.0, '#475569', false);
                H.addBox(sx * 28.8, yT2Base + 0.56, sz * 17.8, 2.8, 0.54, 1.6, '#15803d', false);
            }
        }

        // --- TIER 2: UPPER SETBACK CURTAIN-WALL SHAFT (`52 × 32 m`) ---
        const t2H = t2Stories * 4.40;
        const yT2Top = yT2Base + t2H;
        H.addBox(0.0, yT2Base, 0.0, 51.0, t2H, 31.0, '#1e293b', false);
        H.addGlass(  0.0, yT2Base, -15.82, 51.52, t2H,  0.12, false, '#93c5fd', nightGlassOpts);
        H.addGlass(  0.0, yT2Base,  15.82, 51.52, t2H,  0.12, false, '#93c5fd', nightGlassOpts);
        H.addGlass(-25.82, yT2Base,   0.0,  0.12, t2H, 31.52, false, '#93c5fd', nightGlassOpts);
        H.addGlass( 25.82, yT2Base,   0.0,  0.12, t2H, 31.52, false, '#93c5fd', nightGlassOpts);
        for (const sx of [-1, 1]) {
            for (const sz of [-1, 1]) {
                H.addBox(sx * 25.82, yT2Base, sz * 15.82, 0.12, t2H, 0.12, '#334155', false);
            }
        }
        for (let si = 1; si <= t2Stories; si++) {
            const fy = yT2Base + si * 4.40;
            H.addBox(  0.0, fy - 0.54, -15.98, 52.16, 0.54,  0.20, '#475569', false);
            H.addBox(  0.0, fy - 0.54,  15.98, 52.16, 0.54,  0.20, '#475569', false);
            H.addBox(-25.98, fy - 0.54,   0.0,  0.20, 0.54, 31.76, '#475569', false);
            H.addBox( 25.98, fy - 0.54,   0.0,  0.20, 0.54, 31.76, '#475569', false);
        }
        for (const px of [-25.2, -16.8, -8.4, 0.0, 8.4, 16.8, 25.2]) {
            H.addBox(px, yT2Base, -16.20, 0.44, t2H, 0.24, '#334155', false);
            H.addBox(px, yT2Base,  16.20, 0.44, t2H, 0.24, '#334155', false);
        }
        for (const pz of [-15.2, -7.6, 0.0, 7.6, 15.2]) {
            H.addBox(-26.20, yT2Base, pz, 0.24, t2H, 0.44, '#334155', false);
            H.addBox( 26.20, yT2Base, pz, 0.24, t2H, 0.44, '#334155', false);
        }

        // --- TIER 3: EXECUTIVE GLASS PENTHOUSE (`38 × 22 m`), LANTERN CROWN & SPIRE MAST ---
        H.addBox(0.0, yT2Top, 0.0, 52.16, 0.36, 32.16, '#94a3b8', false);
        const yT3Base = yT2Top + 0.36;
        const t3H = 11.00;
        const yT3Top = yT3Base + t3H;
        H.addBox(0.0, yT3Base, 0.0, 37.0, t3H, 21.0, '#0f172a', false);
        H.addGlass(  0.0, yT3Base, -10.82, 37.52, t3H,  0.12, false, '#bae6fd', nightGlassOpts);
        H.addGlass(  0.0, yT3Base,  10.82, 37.52, t3H,  0.12, false, '#bae6fd', nightGlassOpts);
        H.addGlass(-18.82, yT3Base,   0.0,  0.12, t3H, 21.52, false, '#bae6fd', nightGlassOpts);
        H.addGlass( 18.82, yT3Base,   0.0,  0.12, t3H, 21.52, false, '#bae6fd', nightGlassOpts);
        for (const sx of [-1, 1]) {
            for (const sz of [-1, 1]) {
                H.addBox(sx * 18.82, yT3Base, sz * 10.82, 0.12, t3H, 0.12, '#334155', false);
            }
        }
        for (const fy of [yT3Base + 5.50, yT3Top]) {
            H.addBox(  0.0, fy - 0.50, -10.98, 38.16, 0.50,  0.20, '#475569', false);
            H.addBox(  0.0, fy - 0.50,  10.98, 38.16, 0.50,  0.20, '#475569', false);
            H.addBox(-18.98, fy - 0.50,   0.0,  0.20, 0.50, 21.76, '#475569', false);
            H.addBox( 18.98, fy - 0.50,   0.0,  0.20, 0.50, 21.76, '#475569', false);
        }
        for (const px of [-18.2, -9.1, 0.0, 9.1, 18.2]) {
            H.addBox(px, yT3Base, -11.18, 0.42, t3H, 0.20, '#334155', false);
            H.addBox(px, yT3Base,  11.18, 0.42, t3H, 0.20, '#334155', false);
        }
        for (const pz of [-10.0, 0.0, 10.0]) {
            H.addBox(-19.18, yT3Base, pz, 0.20, t3H, 0.42, '#334155', false);
            H.addBox( 19.18, yT3Base, pz, 0.20, t3H, 0.42, '#334155', false);
        }

        // Illuminated Architectural Lantern Crown (`26 × 14 m`) + Sleek Spire Mast & Beacon
        H.addBox(0.0, yT3Top, 0.0, 38.40, 0.40, 22.40, '#334155', false);
        const yLanternBase = yT3Top + 0.40;
        const yLanternTop = yLanternBase + 4.68;
        H.addBox(0.0, yLanternBase, 0.0, 26.0, 4.68, 14.0, '#1e293b', false);
        // Glowing golden-amber crown light ribbon (4-sided flush wrap)
        H.addBox(  0.0, yLanternTop - 1.20, -7.14, 26.56, 0.76,  0.28, '#f59e0b', false, { emissive: '#f59e0b', emissiveIntensity: 1.45 });
        H.addBox(  0.0, yLanternTop - 1.20,  7.14, 26.56, 0.76,  0.28, '#f59e0b', false, { emissive: '#f59e0b', emissiveIntensity: 1.45 });
        H.addBox(-13.14, yLanternTop - 1.20,  0.0,  0.28, 0.76, 14.00, '#f59e0b', false, { emissive: '#f59e0b', emissiveIntensity: 1.45 });
        H.addBox( 13.14, yLanternTop - 1.20,  0.0,  0.28, 0.76, 14.00, '#f59e0b', false, { emissive: '#f59e0b', emissiveIntensity: 1.45 });
        // Crown roof coping cap + Architectural Spire Mast & Cyan Beacon
        H.addBox(0.0, yLanternTop, 0.0, 26.6, 0.36, 14.6, '#475569', false);
        const ySpireBase = yLanternTop + 0.36;
        H.addBox(0.0, ySpireBase, 0.0, 6.0, 1.40, 6.0, '#334155', false);
        H.addCyl(0.0, ySpireBase + 1.40, 0.0, 0.44, spireMastH, '#cbd5e1', false, {}, 8);
        H.addCyl(0.0, ySpireBase + 1.40 + spireMastH, 0.0, 0.16, 3.20, '#e2e8f0', false, {}, 8);
        H.addBox(0.0, ySpireBase + 4.60 + spireMastH, 0.0, 0.48, 0.64, 0.48, '#38bdf8', false, { emissive: '#38bdf8', emissiveIntensity: 1.8 });
    });
    };

    const finalizeStage = () => {
    // Spawn-Side Next-Module Portal right beside spawn on Level 1 West Curbwalk (`z = +8.8`)
    if (mode === 'full' && !opts.skipStreetLevel) {
        H.addPortal(-48.8, 0.32, 8.8, 'NEXT: CIVIC LIBRARY BLOCK', '#22d3ee', 0, -1);
        H.addTrigger('owb_m6_next', -48.8, 8.8, 1.4, 1.4, () => api.nextStage(), true, -0.2, 2.6);
    }
    if (!isLodOnly) {
        H.optimizeStaticZones();
    }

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

    builtStage = {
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
    };

    const steps = (mode !== 'full')
        ? [
            () => {
                buildBaseAndPlaza();
                buildLowerExteriorShell();
                buildCrown();
                finalizeStage();
            }
        ]
        : [
            () => buildBaseAndPlaza(),
            () => buildTowerServiceBasementZone(H),
            () => buildLobby(),
            () => buildFloor2(),
            () => buildFloor3(),
            () => buildCrown(),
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

export function buildTierLSkyscraperBlockStage(api, opts = {}) {
    const sliced = createTierLSkyscraperSlicedBuilder(api, opts);
    while (!sliced.isDone()) sliced.stepOne();
    return sliced.getStage();
}
