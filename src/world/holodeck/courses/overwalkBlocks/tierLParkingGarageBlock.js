/**
 * File: src/world/holodeck/courses/overwalkBlocks/tierLParkingGarageBlock.js
 * Hall 1D Concept Lab — Sim 3: Overwalk Block & Structure Predesign
 * Module 4: Full 1:1 Tier L Multi-Story Overwalk Parking Garage Block (92 × 60 m • 4 Decks • ~340 Stalls)
 *
 * Mid-rise civic/commercial visitor parking block (~15.5 m height — blends cleanly with 3-story
 * courtyard apartments and sits well below skyscrapers) so major Mall/Civic anchors can dedicate
 * their own under-block level exclusively to semi-truck freight & logistics delivery bays!
 *
 * Strictly built to City Hall Room 1B Code Compliance (`SCOPE-01..03`, `INT-01..06`, `PERF-03..05`):
 *  - Level 0 sunken streets (broken yellow centerlines) + Level 1 curbwalks + 24-step Public Overwalk Stairs
 *  - 4 full parking decks (`Deck 1 Ground 0.32 m`, `Deck 2 Overwalk 5.00 m`, `Deck 3 Covered 8.60 m`,
 *    `Deck 4 Open-Air Solar Canopy Rooftop 12.20 m`) linked by 3 express vehicle ramps AND dual
 *    stacked 4-story West & East Glass Elevator / Switchback Stair Cores
 *  - Direct Level 2 Overwalk pedestrian sky-portals (`4.0 m` wide) straight onto Deck 2's Central Boulevard
 *  - Sleek louvered architectural facade, photovoltaic rooftop solar canopies, spawn-side portal,
 *    zero-invisible-wall zone culling, `H.optimizeStaticZones()`, and pure `[E]` Day/Night toggle
 */

import { createHolodeckBuilder } from '../../holodeckBuilder.js';
import { createSemiMesh, createTrailerMesh } from '../../../../vehicles/semiMeshes.js';
import {
    addGarageDisjointDeck,
    addGarageSwitchbackFlight,
    addGarageRamp,
    addGarageDeckInterior
} from './overwalkParkingDeckParts.js';

function addFacadeLevel(H, yBase, floorH, hasOverwalkPortal = false) {
    // Architectural `1.12 m` precast spandrel parapet + rhythmic vertical aluminum louvers (`x = ±41.78, z = ±25.78`)
    // Strictly disjoint corners: X-walls span `-41.90..+41.90`, Z-walls span `-25.66..+25.66` (`0` corner overlap!)
    const parH = 1.12, wallT = 0.24, col = '#cbd5e1', trim = '#475569';
    // North & South Spandrels (`z = ±25.78`)
    for (const sz of [-1, 1]) {
        H.addBox(0.0, yBase, sz * 25.78, 83.80, parH, wallT, col, true);
        H.addBox(0.0, yBase + parH, sz * 25.78, 83.86, 0.08, wallT + 0.06, trim, false);
        for (let lx = -38.0; lx <= 38.01; lx += 4.0) {
            H.addBox(lx, yBase + parH + 0.08, sz * 25.78, 0.24, floorH - parH - 0.08, 0.16, trim, false);
        }
    }
    // West & East Spandrels (`x = ±41.78`, with wide `4.0 m` open pedestrian sky-portal on Level 2 `z = -2.0..+2.0`!)
    for (const sx of [-1, 1]) {
        if (hasOverwalkPortal) {
            H.addBox(sx * 41.78, yBase, -13.83, wallT, parH, 23.66, col, true);
            H.addBox(sx * 41.78, yBase,  13.83, wallT, parH, 23.66, col, true);
            H.addBox(sx * 41.78, yBase + parH, -13.815, wallT + 0.06, 0.08, 23.63, trim, false);
            H.addBox(sx * 41.78, yBase + parH,  13.815, wallT + 0.06, 0.08, 23.63, trim, false);
            // Welcoming glass portal frame + Overwalk sky-entry canopy (`z = -2.0..+2.0`, strictly flush at `x = ±41.94`)
            H.addBox(sx * 41.78, yBase + 2.85, 0.0, wallT + 0.08, floorH - 2.85, 4.4, '#334155', true);
            H.addBox(sx * 43.04, yBase + 2.85, 0.0, 2.2, 0.18, 5.2, '#334155', false);
            H.addSign(sx * 44.19, yBase + 3.16, 0.0, 5.4, 0.54, sx, 0,
                'OVERWALK PARKING PLAZA • LEVEL 2', 'DIRECT PEDESTRIAN ACCESS TO ALL 4 DECKS', '#34d399');
        } else {
            H.addBox(sx * 41.78, yBase, 0.0, wallT, parH, 51.32, col, true);
            H.addBox(sx * 41.78, yBase + parH, 0.0, wallT + 0.06, 0.08, 51.26, trim, false);
        }
        for (let lz = -22.0; lz <= 22.01; lz += 4.0) {
            if (hasOverwalkPortal && Math.abs(lz) <= 2.4) continue;
            H.addBox(sx * 41.78, yBase + parH + 0.08, lz, 0.16, floorH - parH - 0.08, 0.24, trim, false);
        }
    }
}

export function buildTierLParkingGarageBlockStage(api) {
    const H = createHolodeckBuilder();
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
    // Logistics semi on North sunken avenue demonstrating freight separation
    const semi = createSemiMesh(false);
    semi.position.set(16.0, 0.08, -41.6);
    zStreet.add(semi);
    const trl = createTrailerMesh('#f1f5f9');
    trl.position.set(13.2, 0.08, -41.6);
    zStreet.add(trl);
    H.addCollider(3.5, 19.5, 0.08, 4.16, -43.0, -40.2);

    // 4 Strictly Disjoint Level 1 Curbwalks (`5.50 m` wide) + Garage Driveway Aprons (`z = ±9.6`)
    H.addBox(0, 0.00, -32.75, 103.0, 0.32, 5.50, '#cbd5e1', true);
    H.addBox(0, 0.00,  32.75, 103.0, 0.32, 5.50, '#cbd5e1', true);
    H.addBox(-48.75, 0.00, 0, 5.50, 0.32, 60.0, '#cbd5e1', true);
    H.addBox( 48.75, 0.00, 0, 5.50, 0.32, 60.0, '#cbd5e1', true);

    H.addBox(-48.75, 0.325,  9.6, 5.46, 0.015, 5.8, '#334155', false);
    H.addBox(-48.75, 0.344,  9.6, 5.10, 0.010, 0.14, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 0.7 });
    H.addBox( 48.75, 0.325, -9.6, 5.46, 0.015, 5.8, '#334155', false);
    H.addBox( 48.75, 0.344, -9.6, 5.10, 0.010, 0.14, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 0.7 });
    H.addPointLight(-49, 7.5,  8, 0xe0f2fe, 0.55, 28);
    H.addPointLight( 49, 7.5, -8, 0xe0f2fe, 0.55, 28);
    });

    // =========================================================================
    // 2. DECK 1 STRUCTURAL SHELL (`92 × 60 m`, `y = 0.32..4.76 m`, ZERO CORNER OVERLAPS!)
    // =========================================================================
    H.addBox(0, 0.00, 0, 92.0, 0.32, 60.0, '#334155', true);
    H.addBox(0, 0.32, -29.8, 92.0, 4.44, 0.40, '#64748b', true);
    H.addBox(0, 0.32,  29.8, 92.0, 4.44, 0.40, '#64748b', true);
    // West & East Retaining Walls strictly trimmed to `z = -29.60..+29.60` (`INT-05` zero corner z-fighting!)
    H.addBox(-45.8, 0.32, -15.70, 0.40, 4.44, 27.8, '#64748b', true);
    H.addBox(-45.8, 0.32,   4.25, 0.40, 4.44,  4.9, '#64748b', true);
    H.addBox(-45.8, 0.32,  21.05, 0.40, 4.44, 17.1, '#64748b', true);
    H.addBox(-45.8, 4.10,   9.60, 0.40, 0.66,  5.8, '#475569', true);
    H.addBox(-45.8, 3.00,   0.00, 0.40, 1.76,  3.6, '#475569', true);
    H.addBox( 45.8, 0.32, -21.05, 0.40, 4.44, 17.1, '#64748b', true);
    H.addBox( 45.8, 0.32,  -4.25, 0.40, 4.44,  4.9, '#64748b', true);
    H.addBox( 45.8, 0.32,  15.70, 0.40, 4.44, 27.8, '#64748b', true);
    H.addBox( 45.8, 4.10,  -9.60, 0.40, 0.66,  5.8, '#475569', true);
    H.addBox( 45.8, 3.00,   0.00, 0.40, 1.76,  3.6, '#475569', true);

    for (let px = -40; px <= 40; px += 10) {
        H.addBox(px, 0.32, -30.06, 0.44, 4.44, 0.14, '#475569', false);
        H.addBox(px, 0.32,  30.06, 0.44, 4.44, 0.14, '#475569', false);
    }
    H.addSign(-46.12, 4.44,  9.6, 6.4, 0.58, -1, 0, 'CIVIC PARKING GARAGE • 4 DECKS', '~340 STALLS • EXPRESS RAMPS • SOLAR ROOF', '#f59e0b');
    H.addSign(-46.12, 3.40,  0.0, 4.4, 0.52, -1, 0, 'PEDESTRIAN BOULEVARD • L1', 'DIRECT TO ELEVATORS & STAIRS (L1–L4)', '#34d399');
    H.addSign( 46.12, 4.44, -9.6, 5.8, 0.58,  1, 0, 'GARAGE EXIT • ONE WAY', 'TO SUNKEN ARTERIAL ROAD', '#f59e0b');
    H.addSign( 46.12, 3.40,  0.0, 4.4, 0.52,  1, 0, 'EAST PEDESTRIAN EXIT', 'TO LEVEL 1 SIDEWALK & OVERWALK', '#34d399');

    // Exterior 24-Step Public Overwalk Stairs + 2 Continuous 3D Mitered Glass Balustrades (`INT-02`)
    for (let s = 0; s < 24; s++) {
        const topY = 0.32 + (s + 1) * 0.195;
        H.addBox(-47.065, 0.32, -2.19 - s * 0.38, 2.13, topY - 0.32, 0.38, '#d6cfc2', true);
        H.addBox( 47.065, 0.32,  2.19 + s * 0.38, 2.13, topY - 0.32, 0.38, '#d6cfc2', true);
    }
    H.addBox(-47.10, 4.76, -12.37, 2.20, 0.24, 2.50, '#d8d0c0', true);
    H.addBox(-47.92, 0.32, -13.34, 0.36, 4.44, 0.36, '#64748b', true);
    H.addBox( 47.10, 4.76,  12.37, 2.20, 0.24, 2.50, '#d8d0c0', true);
    H.addBox( 47.92, 0.32,  13.34, 0.36, 4.44, 0.36, '#64748b', true);

    H.addGuardrailPath([
        [-48.18, 0.32,  -2.00], [-48.18, 5.00, -11.12], [-48.18, 5.00, -13.58],
        [-45.96, 5.00, -13.58], [-45.96, 5.00, -29.96], [ 45.96, 5.00, -29.96], [ 45.96, 5.00,  11.12]
    ], 5.00, 1.02, true);
    H.addGuardrailPath([
        [ 48.18, 0.32,   2.00], [ 48.18, 5.00,  11.12], [ 48.18, 5.00,  13.58],
        [ 45.96, 5.00,  13.58], [ 45.96, 5.00,  29.96], [-45.96, 5.00,  29.96], [-45.96, 5.00, -11.12]
    ], 5.00, 1.02, true);

    // =========================================================================
    // 3. DECK 1 INTERIOR (`y = 0.32`, `4.44 m` HEADROOM) + RAMP 1 (`L1 -> L2`)
    // =========================================================================
    H.withZone('deck_1', () => {
    // West & East Street Ped Thresholds + flush drive-aisle zebra crossings (`x = ±39.4`)
    H.addBox(-43.6, 0.32, 0.0, 4.0, 0.14, 3.2, '#6c7788', true);
    H.addBox( 43.6, 0.32, 0.0, 4.0, 0.14, 3.2, '#6c7788', true);
    for (const cx of [-39.4, 39.4]) {
        for (let z = -1.2; z <= 1.21; z += 0.60) {
            H.addBox(cx, 0.330, z, 3.6, 0.012, 0.28, '#f8fafc', false);
        }
    }
    // Hoverbike Charging Hub on Deck 1 East (`x = +41.8, z = ±15.1`)
    for (const sz of [-1, 1]) {
        H.addBox(41.8, 0.325, sz * 15.1, 5.0, 0.02, 5.4, '#1e3a5f', false);
        for (const dz of [-1.7, 0.0, 1.7]) {
            H.addBox(41.8, 0.72, sz * 15.1 + dz, 2.0, 0.42, 0.68, '#f59e0b', true);
        }
    }
    addGarageDeckInterior(H, {
        yDeck: 0.32, headroom: 4.44, xSpanBoulevard: 37.2,
        accentCol: '#f59e0b', hasCeilingLEDs: true, northOuterRow: false, southOuterRow: true, seedOffset: 0
    });
    // Dual West & East Switchback Stair + Glass Elevator Cores (`L1 -> L2`)
    addGarageSwitchbackFlight(H, -1, 0.32, 5.00, 11, '#f59e0b', 'LEVEL 1', true);
    addGarageSwitchbackFlight(H,  1, 0.32, 5.00, 11, '#f59e0b', 'LEVEL 1', true);
    // Express North Ramp 1 (`L1 -> L2`, `z = -25.4..-20.8`, `x = -16 -> +16`, `y = 0.32 -> 5.00`)
    addGarageRamp(H, {
        xStart: -16.0, xEnd: 16.0, zCenter: -23.1, width: 4.6,
        yStart: 0.32, yEnd: 5.00, steps: 32, accentCol: '#10b981', label: 'UP TO LEVEL 2 • OVERWALK'
    });
    H.addPointLight(-24, 4.1, 0, 0xfef3c7, 0.80, 34);
    H.addPointLight(  0, 4.1, 0, 0xe0f2fe, 0.75, 34);
    H.addPointLight( 24, 4.1, 0, 0xfef3c7, 0.80, 34);
    });

    // =========================================================================
    // 4. DECK 2 OVERWALK PLAZA DECK (`y = 5.00`, `3.36 m` HEADROOM) + RAMP 2 (`L2 -> L3`)
    // =========================================================================
    const westCoreCut = { x0: -33.80, x1: -29.88, z0: -6.30, z1: -1.60 };
    const eastCoreCut = { x0:  29.88, x1:  33.80, z0:  1.60, z1:  6.30 };
    // Structural Level 2 Overwalk Promenade (`4.10 m` warm stone outer ring) + Sealed Dark Slate Deck 2 Parking Slab (`0` overlap!)
    H.addBox(  0.00, 4.76, -27.95, 92.00, 0.24,  4.10, '#c8c0b2', true);
    H.addBox(  0.00, 4.76,  27.95, 92.00, 0.24,  4.10, '#c8c0b2', true);
    H.addBox(-43.95, 4.76,   0.00,  4.10, 0.24, 51.80, '#c8c0b2', true);
    H.addBox( 43.95, 4.76,   0.00,  4.10, 0.24, 51.80, '#c8c0b2', true);
    addGarageDisjointDeck(H, 4.76, 0.24, -41.9, 41.9, -25.9, 25.9, '#3d4a5c', [
        westCoreCut,
        { x0: -16.0, x1: 16.0, z0: -25.4, z1: -20.8 },
        eastCoreCut
    ]);

    H.withZone('deck_2', () => {
    addFacadeLevel(H, 5.00, 3.36, true);
    // Flush Level 2 Overwalk Sky-Portal Thresholds (`x = ±41.78, z = -2.0..+2.0`) connecting promenade to boulevard!
    H.addBox(-39.10, 5.00, 0.0, 5.60, 0.14, 3.2, '#6c7788', true);
    H.addBox( 39.10, 5.00, 0.0, 5.60, 0.14, 3.2, '#6c7788', true);
    addGarageDeckInterior(H, {
        yDeck: 5.00, headroom: 3.36, xSpanBoulevard: 36.3,
        accentCol: '#10b981', hasCeilingLEDs: true, northOuterRow: false, southOuterRow: false, seedOffset: 3
    });
    addGarageSwitchbackFlight(H, -1, 5.00, 8.60, 9, '#10b981', 'LEVEL 2', false);
    addGarageSwitchbackFlight(H,  1, 5.00, 8.60, 9, '#10b981', 'LEVEL 2', false);
    // Express South Ramp 2 (`L2 -> L3`, `z = +20.8..+25.4`, `x = +14 -> -14`, `y = 5.00 -> 8.60`)
    addGarageRamp(H, {
        xStart: 14.0, xEnd: -14.0, zCenter: 23.1, width: 4.6,
        yStart: 5.00, yEnd: 8.60, steps: 28, accentCol: '#38bdf8', label: 'UP TO LEVEL 3 • COVERED'
    });
    H.addPointLight(-22, 7.9, 0, 0xd1fae5, 0.72, 34);
    H.addPointLight(  0, 7.9, 0, 0xe0f2fe, 0.70, 34);
    H.addPointLight( 22, 7.9, 0, 0xd1fae5, 0.72, 34);
    });

    // =========================================================================
    // 5. DECK 3 UPPER COVERED DECK (`y = 8.60`, `3.36 m` HEADROOM) + RAMP 3 (`L3 -> L4`)
    // =========================================================================
    H.withZone('deck_3', () => {
    addGarageDisjointDeck(H, 8.36, 0.24, -41.9, 41.9, -25.9, 25.9, '#3f4c5e', [
        westCoreCut,
        { x0: -14.0, x1: 14.0, z0: 20.8, z1: 25.4 },
        eastCoreCut
    ]);
    addFacadeLevel(H, 8.60, 3.36, false);
    addGarageDeckInterior(H, {
        yDeck: 8.60, headroom: 3.36, xSpanBoulevard: 36.3,
        accentCol: '#38bdf8', hasCeilingLEDs: true, northOuterRow: false, southOuterRow: false, seedOffset: 5
    });
    addGarageSwitchbackFlight(H, -1, 8.60, 12.20, 9, '#38bdf8', 'LEVEL 3', false);
    addGarageSwitchbackFlight(H,  1, 8.60, 12.20, 9, '#38bdf8', 'LEVEL 3', false);
    // Express North Ramp 3 (`L3 -> L4`, `z = -25.4..-20.8`, `x = -14 -> +14`, `y = 8.60 -> 12.20`)
    addGarageRamp(H, {
        xStart: -14.0, xEnd: 14.0, zCenter: -23.1, width: 4.6,
        yStart: 8.60, yEnd: 12.20, steps: 28, accentCol: '#a78bfa', label: 'UP TO LEVEL 4 • SOLAR ROOF'
    });
    H.addPointLight(-22, 11.5, 0, 0xe0f2fe, 0.70, 34);
    H.addPointLight(  0, 11.5, 0, 0xfef3c7, 0.68, 34);
    H.addPointLight( 22, 11.5, 0, 0xe0f2fe, 0.70, 34);
    });

    // =========================================================================
    // 6. DECK 4 OPEN-AIR SOLAR CANOPY ROOFTOP DECK (`y = 12.20`, TOTAL HEIGHT `~15.6 m`!)
    // =========================================================================
    H.withZone('deck_4', () => {
    addGarageDisjointDeck(H, 11.96, 0.24, -41.9, 41.9, -25.9, 25.9, '#4b5563', [
        westCoreCut,
        { x0: -14.0, x1: 14.0, z0: -25.4, z1: -20.8 },
        eastCoreCut
    ]);
    // Rooftop Perimeter Concrete Safety Parapet (`1.10 m` tall, strictly disjoint corners!) + Mitered Glass Top Rail!
    H.addBox(  0.0, 12.20, -25.78, 83.80, 1.10, 0.24, '#cbd5e1', true);
    H.addBox(  0.0, 12.20,  25.78, 83.80, 1.10, 0.24, '#cbd5e1', true);
    H.addBox(-41.78, 12.20,   0.0,  0.24, 1.10, 51.32, '#cbd5e1', true);
    H.addBox( 41.78, 12.20,   0.0,  0.24, 1.10, 51.32, '#cbd5e1', true);
    H.addGuardrailPath([
        [-41.78, -25.78], [41.78, -25.78], [41.78, 25.78], [-41.78, 25.78], [-41.78, -25.78]
    ], 13.30, 0.45, true);

    addGarageDeckInterior(H, {
        yDeck: 12.20, headroom: 0, xSpanBoulevard: 36.3,
        accentCol: '#a78bfa', hasCeilingLEDs: false, northOuterRow: false, southOuterRow: true, seedOffset: 7
    });

    // Dual Glass Rooftop Stairhead & Elevator Pavilions (`y = 12.20..15.30 m`, sheltered from rain!)
    for (const s of [-1, 1]) {
        const zEntry = s * 1.60, zBack = s * 6.30, dir = s;
        // Back & outer solid walls + inner glass wall + cantilevered roof
        H.addBox(s * 31.84, 12.20, zBack + dir * 0.12, 3.92, 3.00, 0.24, '#334155', true);
        H.addBox(s * 33.92, 12.20, (zEntry + zBack + dir * 0.24) * 0.5, 0.24, 3.00, 4.94, '#334155', true);
        H.addGlass(s * 29.82, 12.20, (zEntry + zBack) * 0.5, 0.08, 3.00, 4.70, true, '#bae6fd');
        // Safety capped pony wall sealing ONLY the Flight A opening (`xA`) on Rooftop while Flight B (`xB`) exits wide open!
        // Rests cleanly on top of the `12.34 m` Raised Boulevard edge (`0` overlap with boulevard curb!)
        H.addBox(s * 30.79, 12.34, zEntry - dir * 0.07, 1.82, 0.86, 0.14, '#e5dfd4', true);
        H.addBox(s * 30.79, 13.20, zEntry - dir * 0.07, 1.82, 0.06, 0.18, '#78350f', false);
        H.addBox(s * 31.80, 12.20, (zEntry + s * 4.68) * 0.5, 0.16, 1.00, 3.08, '#e5dfd4', true);
        H.addBox(s * 31.80, 13.20, (zEntry + s * 4.68) * 0.5, 0.20, 0.06, 3.04, '#78350f', false);
        // Unified Shelter Roof covering BOTH the switchback stairhead AND both side-by-side glass elevators!
        H.addBox(s * 33.95, 15.20, s * 4.05, 8.70, 0.26, 5.30, '#334155', false);
        // Twin Side-by-Side Elevator Rooftop Overruns cleanly tucked under the unified shelter roof
        for (const ex of [s * 35.06, s * 37.10]) {
            const ez = s * 3.95;
            const doorZ = s * 2.76;
            H.addBox(ex, 12.20, ez, 2.00, 3.00, 2.30, '#1e293b', true);
            H.addGlass(ex, 12.20, doorZ, 1.38, 2.40, 0.08, false, '#7dd3fc');
        }
        H.addSign(s * 31.8, 14.82, zEntry - dir * 0.16, 4.8, 0.48, 0, -dir,
            s < 0 ? 'WEST STAIRS • LEVEL 4 ROOF' : 'EAST STAIRS • LEVEL 4 ROOF', 'DESCEND TO OVERWALK L2 & GROUND L1', '#a78bfa');
    }

    // Photovoltaic Solar Shade Canopies over the Rooftop Parking Rows (`y = 15.40 m`, clean EV power generation!)
    for (const sz of [-1, 1]) {
        const cz = sz * 15.1;
        H.addBox(0.0, 15.32, cz, 52.0, 0.14, 5.8, '#0f2942', false);
        H.addBox(0.0, 15.46, cz, 51.4, 0.04, 5.2, '#1d4ed8', false, { rough: 0.22, metal: 0.45 });
        for (const px of [-24.0, -12.0, 0.0, 12.0, 24.0]) {
            H.addBox(px, 12.20, cz, 0.36, 3.12, 0.36, '#475569', true);
        }
    }
    H.addPointLight(0, 15.0, 0, 0xfef3c7, 0.55, 48);
    });

    // Spawn-side Next Module Portal right next to spawn on Level 1 West Curbwalk (`z = +4.6`, facing spawn!)
    H.addPortal(-48.8, 0.32, 4.6, 'MODULE 5 • INDOOR MALL & FREIGHT HUB', '#22d3ee', 0, -1);
    H.addTrigger('owb_m4_exit', -48.8, 4.6, 1.4, 1.4, () => api.nextStage(), true, -0.2, 2.6);
    H.optimizeStaticZones();

    // =========================================================================
    // 7. SAFE ZERO-INVISIBLE-WALL VERTICAL DECK CULLING (`PERF-03 / PERF-05`)
    // =========================================================================
    const setZone = (name, vis) => {
        const z = H.zones.get(name);
        if (z && z.visible !== vis) z.visible = vis;
    };
    const updateZoneVisibility = (p) => {
        const inFootprint = Math.abs(p.x) <= 45.2 && Math.abs(p.z) <= 29.4;
        if (inFootprint && p.y < 4.55) {
            // Deep on Deck 1 Ground Garage: keep Deck 2 visible for ramp/stair openings, cull Deck 3 & 4!
            setZone('street_level', Math.abs(p.x) >= 26);
            setZone('deck_1', true);
            setZone('deck_2', true);
            setZone('deck_3', false);
            setZone('deck_4', false);
        } else if (inFootprint && p.y >= 4.55 && p.y < 8.20) {
            // On Deck 2 Overwalk Plaza Deck: keep L1/L2/L3 active, cull Rooftop L4 unless outside!
            setZone('street_level', Math.abs(p.x) >= 34 || Math.abs(p.z) >= 22);
            setZone('deck_1', true);
            setZone('deck_2', true);
            setZone('deck_3', true);
            setZone('deck_4', Math.abs(p.x) >= 40 || Math.abs(p.z) >= 24);
        } else if (inFootprint && p.y >= 8.20 && p.y < 11.80) {
            // On Deck 3 Covered Deck: cull Deck 1 Ground!
            setZone('street_level', false);
            setZone('deck_1', false);
            setZone('deck_2', true);
            setZone('deck_3', true);
            setZone('deck_4', true);
        } else if (inFootprint && p.y >= 11.80) {
            // On Deck 4 Open-Air Solar Rooftop: keep L3 (stair/ramp view) & L4 & street skyline, cull L1!
            setZone('street_level', true);
            setZone('deck_1', false);
            setZone('deck_2', true);
            setZone('deck_3', true);
            setZone('deck_4', true);
        } else {
            // Outside on Level 0/1 Streets & Overwalk Promenade
            setZone('street_level', true);
            setZone('deck_1', true);
            setZone('deck_2', true);
            setZone('deck_3', true);
            setZone('deck_4', true);
        }
    };

    // Pure diegetic [E] Day / Night Atmosphere Toggle (`SCOPE-03`)
    let isNight = false;

    return {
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
                `Sim 3 • Module 4 — Multi-Story Parking Block (${isNight ? 'Nighttime' : 'Daytime'})`,
                isNight
                    ? 'Night lighting active: judge the color-coded decks (Amber L1, Emerald L2 Overwalk, Sky L3, Violet L4 Solar Roof), glowing ramp lanes, and Pedestrian Boulevards at night. Press [E] for Daytime.'
                    : 'Daytime lighting active: walk through all 4 parking decks (~340 stalls), climb the 3 Express Vehicle Ramps or dual West/East Glass Staircores, and step out onto the Level 2 Overwalk Plaza or Solar Canopy Rooftop.'
            );
        },
        objective: 'Explore the 1:1 Tier L 4-Deck Overwalk Parking Garage Block (92 × 60 m, ~15.6 m mid-rise height, ~340 stalls): walk Deck 1–4 via the 3 Express Vehicle Ramps or West/East Glass Staircores, and inspect the direct Level 2 Overwalk Pedestrian Portals. Press [E] for Day/Night.',
        openingDialogue: [
            {
                speaker: 'Sim 3 • Module 4 — Multi-Story Overwalk Parking Block (92 × 60 m • 4 Decks)',
                text: 'Welcome to the 1:1 Dedicated Parking Garage Block (~340 stalls across 4 mid-rise decks, keeping anchor buildings free for under-block semi-truck freight delivery). Walk straight down the Level 1 Central Boulevard to take either Glass Staircore or the North Express Ramp up through Levels 2, 3, and the Solar Canopy Rooftop, or step right into the portal to exit.'
            }
        ]
    };
}
