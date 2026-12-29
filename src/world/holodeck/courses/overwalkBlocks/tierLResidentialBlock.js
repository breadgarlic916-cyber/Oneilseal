/**
 * File: src/world/holodeck/courses/overwalkBlocks/tierLResidentialBlock.js
 * Hall 1D Concept Lab — Sim 3: Overwalk Block & Structure Predesign
 * Module 2: Full 1:1 Walkable Tier L Residential Block (92 × 60 m) — Street-to-Street
 *
 * Upgraded to true full-scale 18.0 × 14.0 m two-story detached estates (504 m² living space
 * across 2 full walkable stories + 252 m² private 2-car garage below), with real partitioned
 * multi-room interiors (6 Floor 1 rooms + 5 Floor 2 suites), full Garage -> F1 -> F2 vertical
 * stair circulation, real see-through cutout windows, 5.4 m side yards, and 66 × 20 m Commons.
 *
 * Audited against City Hall Room 1B Code Compliance (`HOUSE-01..04`, `INT-01..03`, `CORR-02`).
 */

import { createHolodeckBuilder } from '../../holodeckBuilder.js';
import { createSemiMesh, createTrailerMesh } from '../../../../vehicles/semiMeshes.js';
import { addExteriorOverwalkHouse, addWalkInOverwalkHouse } from './overwalkTwoStoryHouse.js';

export function buildTierLResidentialBlockStage(api) {
    const H = createHolodeckBuilder();
    // Recess Holodeck grid cleanly to y = -0.35 m so GridHelper lines NEVER bleed through y = +0.08 m roads (`INT-01`)!
    H.addHolodeckFloor(164, -0.35, '#070e1a', '#1e293b');

    // =========================================================================
    // 1. ALL 4 SURROUNDING LEVEL 0 SUNKEN ROADS & LEVEL 1 SIDEWALKS (`street_level` zone)
    //    Tier L Block Gross:  92.0 × 60.0 m (`|x| <= 46.0, |z| <= 30.0`)
    //    Level 1 Curbwalk:    5.50 m wide on all 4 sides (`|x| <= 51.5, |z| <= 35.5`)
    //    Level 0 Roadway:     8.40 m wide on all 4 sides (`|x| <= 59.9, |z| <= 43.9`)
    // =========================================================================
    H.withZone('street_level', (zStreet) => {
    H.addBox(0, -0.35, -39.7, 119.8, 0.43, 8.40, '#1e293b', true);
    H.addBox(0, -0.35,  39.7, 119.8, 0.43, 8.40, '#1e293b', true);
    H.addBox(-55.7, -0.35, 0, 8.40, 0.43, 71.0, '#1e293b', true);
    H.addBox( 55.7, -0.35, 0, 8.40, 0.43, 71.0, '#1e293b', true);

    // Broken (dashed) yellow road centerlines on all 4 sunken roads (`3.0 m` dash / `3.0 m` gap, stopping cleanly before corner intersections!)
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

    // 1:1 Scale Vehicles on sunken streets (EVs + Semi-Truck on North road)
    for (const [vx, vz, w, d, col] of [
        [-57.8, -6.0, 1.85, 4.1, '#38bdf8'],
        [ 57.8,  8.0, 1.85, 4.1, '#94a3b8'],
        [-10.0, 41.8, 4.1, 1.85, '#f59e0b']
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

    // 4 Strictly Disjoint Level 1 Roadside Curbwalks (`5.50 m` wide)
    H.addBox(0, 0.00, -32.75, 103.0, 0.32, 5.50, '#cbd5e1', true);
    H.addBox(0, 0.00,  32.75, 103.0, 0.32, 5.50, '#cbd5e1', true);
    H.addBox(-48.75, 0.00, 0, 5.50, 0.32, 60.0, '#cbd5e1', true);
    H.addBox( 48.75, 0.00, 0, 5.50, 0.32, 60.0, '#cbd5e1', true);

    H.addBox(-48.75, 0.325,  6.8, 5.46, 0.015, 5.6, '#334155', false);
    H.addBox(-48.75, 0.344,  6.8, 5.10, 0.010, 0.14, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 0.7 });
    H.addBox( 48.75, 0.325, -6.8, 5.46, 0.015, 5.6, '#334155', false);
    H.addBox( 48.75, 0.344, -6.8, 5.10, 0.010, 0.14, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 0.7 });
    H.addPointLight(-49, 7.5,  8, 0xe0f2fe, 0.65, 28);
    H.addPointLight( 49, 7.5, -8, 0xe0f2fe, 0.65, 28);
    });

    // =========================================================================
    // 2. FULL 1:1 UNDER-BLOCK PARKING GARAGE (`92 × 60 m`, `4.44 m` CEILING!)
    // =========================================================================
    H.addBox(0, 0.00, 0, 92.0, 0.32, 60.0, '#334155', true);

    H.addBox(0, 0.32, -29.8, 92.0, 4.44, 0.40, '#64748b', true);
    H.addBox(0, 0.32,  29.8, 92.0, 4.44, 0.40, '#64748b', true);
    // West Retaining Wall (`x = -45.8`) with Vehicle Entry (`z = +4.0..+9.6`) & Ped Exit (`z = -1.5..+1.5`)
    H.addBox(-45.8, 0.32, -15.75, 0.40, 4.44, 28.5, '#64748b', true);
    H.addBox(-45.8, 0.32,   2.75, 0.40, 4.44,  2.5, '#64748b', true);
    H.addBox(-45.8, 0.32,  19.80, 0.40, 4.44, 20.4, '#64748b', true);
    H.addBox(-45.8, 4.10,   6.80, 0.40, 0.66,  5.6, '#475569', true);
    H.addBox(-45.8, 2.92,   0.00, 0.40, 1.84,  3.0, '#475569', true);
    // East Retaining Wall (`x = +45.8`) with Vehicle Exit (`z = -9.6..-4.0`) & Ped Exit (`z = -1.5..+1.5`)
    H.addBox( 45.8, 0.32, -19.80, 0.40, 4.44, 20.4, '#64748b', true);
    H.addBox( 45.8, 0.32,  -2.75, 0.40, 4.44,  2.5, '#64748b', true);
    H.addBox( 45.8, 0.32,  15.75, 0.40, 4.44, 28.5, '#64748b', true);
    H.addBox( 45.8, 4.10,  -6.80, 0.40, 0.66,  5.6, '#475569', true);
    H.addBox( 45.8, 2.92,   0.00, 0.40, 1.84,  3.0, '#475569', true);

    for (let px = -40; px <= 40; px += 10) {
        H.addBox(px, 0.32, -30.06, 0.44, 4.44, 0.14, '#475569', false);
        H.addBox(px, 0.32,  30.06, 0.44, 4.44, 0.14, '#475569', false);
    }

    H.addSign(-46.12, 4.44,  6.8, 5.4, 0.58, -1, 0, 'TIER L GARAGE ENTRY (92 × 60 m)', '4.44 m CEILING • 6 DOUBLE BAYS + VISITORS', '#f59e0b');
    H.addSign(-46.12, 3.35,  0.0, 3.8, 0.52, -1, 0, 'WEST PEDESTRIAN EXIT', 'TO LEVEL 1 & 24-STEP STAIRS', '#34d399');
    H.addSign( 46.12, 4.44, -6.8, 5.4, 0.58,  1, 0, 'TIER L GARAGE EXIT', 'DRIVE-THROUGH UNDER-BLOCK LOOP', '#f59e0b');
    H.addSign( 46.12, 3.35,  0.0, 3.8, 0.52,  1, 0, 'EAST PEDESTRIAN EXIT', 'TO LEVEL 1 & 24-STEP STAIRS', '#34d399');

    // Internal Curbed Pedestrian Spine, Columns, Shuttered Neighbor Bays & Visitor Zone (`garage_interior` zone!)
    H.withZone('garage_interior', () => {
    H.addBox(-30.0, 0.32, 0.0, 31.2, 0.18, 2.2, '#e5ded0', true);
    H.addBox(  0.0, 0.32, 0.0, 20.0, 0.18, 2.2, '#e5ded0', true);
    H.addBox( 30.0, 0.32, 0.0, 31.2, 0.18, 2.2, '#e5ded0', true);
    for (const cxZ of [-12.2, 12.2]) {
        for (let dx = -1.6; dx <= 1.65; dx += 0.64) {
            H.addBox(cxZ + dx, 0.33, 0.0, 0.30, 0.014, 2.0, '#f8fafc', false);
        }
    }

    for (const cx of [-34, -18, 18, 34]) {
        for (const cz of [-2.4, 2.4]) {
            H.addBox(cx, 0.32, cz, 0.58, 4.44, 0.58, '#64748b', true);
            H.addBox(cx, 1.45, cz, 0.62, 0.24, 0.62, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 0.45 });
        }
    }
    for (const lz of [-7.0, 0.0, 7.0]) {
        H.addBox(0, 4.70, lz, 82.0, 0.06, 0.28, '#e0f2fe', false, { emissive: '#bae6fd', emissiveIntensity: 1.25 });
    }

    // 4 Sealed 18.0 m Wide 2-Car Private Neighbor Bays directly under Houses N1, N3, S1, S3 (`ZERO side gaps!`)
    for (const [bx, bz, sZ, label] of [
        [-23.4, -11.7, -1, 'BAY N1 • WEST ESTATE (2-CAR)'],
        [ 23.4, -11.7, -1, 'BAY N3 • EAST ESTATE (2-CAR)'],
        [-23.4,  11.7,  1, 'BAY S1 • WEST ESTATE (2-CAR)'],
        [ 23.4,  11.7,  1, 'BAY S3 • EAST ESTATE (2-CAR)']
    ]) {
        const fDir = -sZ;
        H.addBox(bx - 9.0, 0.32, sZ * 20.7, 0.34, 4.44, 18.0, '#64748b', true);
        H.addBox(bx + 9.0, 0.32, sZ * 20.7, 0.34, 4.44, 18.0, '#64748b', true);
        H.addBox(bx, 0.32, bz, 0.56, 3.25, 0.36, '#475569', true);
        for (const sDoor of [-1, 1]) {
            const dx = bx + sDoor * 4.52;
            H.addBox(dx, 0.32, bz, 8.62, 3.25, 0.30, '#1e293b', true);
            for (let ry = 0.90; ry <= 3.10; ry += 0.55) {
                H.addBox(dx, ry, bz + fDir * 0.17, 8.20, 0.05, 0.04, '#475569', false);
            }
        }
        H.addBox(bx, 3.57, bz, 18.34, 1.19, 0.36, '#475569', true);
        H.addSign(bx, 4.18, bz + fDir * 0.22, 6.2, 0.56, 0, fDir, label, 'SEALED PRIVATE DOUBLE BAY', '#94a3b8');
    }

    // Side Visitor Parking & Urban Delivery Van Zone (`|x| = 36..44, |z| = 14..26`)
    for (const [vx, vz, col] of [[-39.0, -16.5, '#38bdf8'], [-39.0, -21.5, '#e2e8f0'], [39.0, 16.5, '#f59e0b']]) {
        H.addBox(vx, 0.44, vz, 4.1, 0.68, 1.88, col, true);
        H.addBox(vx, 1.12, vz, 2.0, 0.48, 1.56, '#0f172a', false);
    }
    H.addBox(39.0, 0.55, 22.8, 3.8, 2.85, 2.15, '#f8fafc', true);
    H.addBox(36.4, 0.55, 22.8, 1.3, 1.75, 2.02, '#0ea5e9', true);
    H.addPointLight(-20, 3.8, 0, 0xfef3c7, 0.85, 34);
    H.addPointLight( 20, 3.8, 0, 0xe0f2fe, 0.85, 34);
    });

    // =========================================================================
    // 3. EXTERIOR 24-STEP PUBLIC OVERWALK STAIRWAYS (WEST & EAST FACADES)
    // =========================================================================
    for (let s = 0; s < 24; s++) {
        const topY = 0.32 + (s + 1) * 0.195;
        H.addBox(-47.065, 0.32, -2.19 - s * 0.38, 2.13, topY - 0.32, 0.38, '#d6cfc2', true);
        H.addBox( 47.065, 0.32,  2.19 + s * 0.38, 2.13, topY - 0.32, 0.38, '#d6cfc2', true);
    }
    H.addBox(-47.10, 4.76, -12.37, 2.20, 0.24, 2.50, '#d8d0c0', true);
    H.addBox(-47.92, 0.32, -13.34, 0.36, 4.44, 0.36, '#64748b', true);

    H.addBox(47.10, 4.76, 12.37, 2.20, 0.24, 2.50, '#d8d0c0', true);
    H.addBox(47.92, 0.32, 13.34, 0.36, 4.44, 0.36, '#64748b', true);

    // =========================================================================
    // 4. DISJOINT LEVEL 2 OVERWALK DECK (`92 × 60 m`, `y = 4.76..5.00 m`)
    //    Exact zero-overlap mosaic around N2 & S2 Garage Stairwells (`x = +5.00..+8.76, |z| = 20.50..25.36`)!
    // =========================================================================
    H.addBox((-46.00 + 5.00) * 0.5, 4.76, 0.00, 51.00, 0.24, 60.00, '#c8c0b2', true);
    H.addBox((8.76 + 46.00) * 0.5,  4.76, 0.00, 37.24, 0.24, 60.00, '#c8c0b2', true);
    H.addBox(6.88, 4.76,   0.00, 3.76, 0.24, 41.00, '#c8c0b2', true);
    H.addBox(6.88, 4.76, -27.68, 3.76, 0.24,  4.64, '#c8c0b2', true);
    H.addBox(6.88, 4.76,  27.68, 3.76, 0.24,  4.64, '#c8c0b2', true);

    // TWO unified, seamlessly mitered 3D Glass Balustrades flowing continuously from each
    // Public Stairway -> Top Landing -> Level 2 Perimeter with ZERO corner seams or end-caps!
    H.addGuardrailPath([
        [-48.18, 0.32,  -2.00],
        [-48.18, 5.00, -11.12],
        [-48.18, 5.00, -13.58],
        [-45.96, 5.00, -13.58],
        [-45.96, 5.00, -29.96],
        [ 45.96, 5.00, -29.96],
        [ 45.96, 5.00,  11.12]
    ], 5.00, 1.02, true);
    H.addGuardrailPath([
        [ 48.18, 0.32,   2.00],
        [ 48.18, 5.00,  11.12],
        [ 48.18, 5.00,  13.58],
        [ 45.96, 5.00,  13.58],
        [ 45.96, 5.00,  29.96],
        [-45.96, 5.00,  29.96],
        [-45.96, 5.00, -11.12]
    ], 5.00, 1.02, true);

    // =========================================================================
    // 5. LEVEL 2 PRIVACY HEDGES, ARCHWAYS, COMMONS & NEIGHBOR ESTATES (`commons_exterior` zone!)
    //    Culled completely when player is down inside the Under-Block Garage (`PERF-03`)!
    // =========================================================================
    H.withZone('commons_exterior', () => {
    for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
            H.addBox(sx * 41.5, 5.00, sz * 14.3, 1.1, 0.50, 23.0, '#94a3b8', true);
            H.addBox(sx * 41.5, 5.50, sz * 14.3, 0.85, 0.90, 22.6, '#15803d', true);
        }
        for (const pz of [-2.85, 2.85]) {
            H.addBox(sx * 41.5, 5.00, pz, 0.38, 3.60, 0.38, '#78350f', true);
        }
        H.addBox(sx * 41.5, 8.60, 0, 0.50, 0.34, 6.20, '#78350f', false);
    }
    H.addSign(-41.84, 8.78, 0, 7.2, 0.66, -1, 0, 'TIER L BLOCK • 92 × 60 m (1:1)', '6 FULL 2-STORY ESTATES (18 × 14 m, 504 m²) • MULTI-ROOM WALK-IN', '#34d399');

    for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
            H.addBox(sx * 18.5, 5.01, sz * 5.0, 29.0, 0.12, 5.8, '#16a34a', false);
            for (const [tx, tz] of [[8.5, 4.4], [18.5, 5.2], [28.5, 4.4]]) {
                H.addCyl(sx * tx, 5.13, sz * tz, 0.18, 2.6, '#5c4028', false);
                H.addCyl(sx * tx, 7.55, sz * tz, 1.55, 1.7, '#22c55e', false);
            }
            H.addBox(sx * 9.5, 5.00, sz * 1.45, 2.4, 0.46, 0.60, '#92400e', true);
            H.addBox(sx * 24.0, 5.00, sz * 1.45, 2.4, 0.46, 0.60, '#92400e', true);
        }
    }
    // 5.4 m Landscaped Side-Yard Garden Strips (`|x| = 9.0..14.4`) + End Yards (`|x| = 32.4..40.9`)
    for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
            H.addBox(sx * 11.7, 5.01, sz * 18.7, 3.8, 0.10, 11.6, '#15803d', false);
            H.addCyl(sx * 11.7, 5.11, sz * 18.7, 0.15, 2.4, '#5c4028', false);
            H.addCyl(sx * 11.7, 7.35, sz * 18.7, 1.25, 1.4, '#22c55e', false);
            H.addBox(sx * 36.6, 5.01, sz * 18.7, 5.6, 0.10, 11.6, '#15803d', false);
            H.addCyl(sx * 36.6, 5.11, sz * 18.7, 0.16, 2.5, '#5c4028', false);
            H.addCyl(sx * 36.6, 7.45, sz * 18.7, 1.35, 1.5, '#22c55e', false);
        }
    }

    // Central Reflection Fountain Plaza (`r = 3.0 m`)
    H.addCyl(0, 5.00, 0, 3.00, 0.34, '#e2e8f0', true, {}, 36);
    H.addCyl(0, 5.26, 0, 2.48, 0.14, '#0ea5e9', false, {
        rough: 0.10, metal: 0.18, emissive: '#0284c7', emissiveIntensity: 0.48
    }, 36);
    H.addCyl(0, 5.36, 0, 0.48, 0.90, '#cbd5e1', false, {}, 20);
    H.addCyl(0, 6.24, 0, 0.68, 0.08, '#7dd3fc', false, { emissive: '#38bdf8', emissiveIntensity: 1.0 }, 20);

    addExteriorOverwalkHouse(H, -23.4, -18.7, 18.0, 14.0,  1, '#ddd2c1', '#475569', '#f59e0b', 'HOUSE N1 • FAMILY ESTATE');
    addExteriorOverwalkHouse(H,  23.4, -18.7, 18.0, 14.0,  1, '#d3c8b9', '#334155', '#38bdf8', 'HOUSE N3 • FAMILY ESTATE');
    addExteriorOverwalkHouse(H, -23.4,  18.7, 18.0, 14.0, -1, '#d5cab9', '#334155', '#38bdf8', 'HOUSE S1 • FAMILY ESTATE');
    addExteriorOverwalkHouse(H,  23.4,  18.7, 18.0, 14.0, -1, '#dcd0bf', '#475569', '#f59e0b', 'HOUSE S3 • FAMILY ESTATE');
    H.addPointLight(0, 15.0, 0, 0xfef3c7, 0.48, 56);
    });

    // =========================================================================
    // 6. TWO FULL-SCALE WALK-IN 18.0 × 14.0 m TWO-STORY ESTATES (`N2` & `S2`)
    // =========================================================================
    addWalkInOverwalkHouse(H, -1, 'HOUSE N2 • FULL 2-STORY WALK-IN', 'BAY N2', '#34d399', 'houseN2');
    addWalkInOverwalkHouse(H,  1, 'HOUSE S2 • FULL 2-STORY WALK-IN', 'BAY S2', '#34d399', 'houseS2');

    H.addPortal(-48.8, 0.32, 12.6, 'MODULE 3 • TIER L APARTMENTS', '#22d3ee', 0, -1);
    H.addTrigger('owb_m2_exit', -48.8, 12.6, 1.4, 1.4, () => api.nextStage(), true, -0.2, 2.6);
    H.optimizeStaticZones();

    // =========================================================================
    // 7. SAFE VERTICAL TIER & INTERIOR ZONE VISIBILITY CULLING (`PERF-03`)
    //    NEVER hides an enterable house interior or window-visible interior!
    //    Only culls strictly occluded vertical tiers (garage <-> Commons) &
    //    the opposite house's deep interior when enclosed inside one house.
    // =========================================================================
    const setZone = (name, vis) => {
        const z = H.zones.get(name);
        if (z && z.visible !== vis) z.visible = vis;
    };
    const updateZoneVisibility = (p) => {
        const inHouseN2 = p.y >= 4.7 && Math.abs(p.x) <= 8.8 && p.z <= -11.9 && p.z >= -25.5;
        const inHouseS2 = p.y >= 4.7 && Math.abs(p.x) <= 8.8 && p.z >=  11.9 && p.z <=  25.5;
        const inGarage  = p.y < 4.55 && Math.abs(p.x) <= 45.2 && Math.abs(p.z) <= 29.4;

        if (inHouseN2) {
            const nearN2Stair = p.x >= 3.2 && p.z <= -18.0 && p.y < 7.8;
            setZone('garage_interior', nearN2Stair);
            setZone('street_level', false);
            setZone('commons_exterior', true);
            setZone('houseN2_shell', true);
            setZone('houseN2_f1_interior', true);
            setZone('houseN2_f2_interior', true);
            setZone('houseS2_shell', true);
            setZone('houseS2_f1_interior', false);
            setZone('houseS2_f2_interior', false);
        } else if (inHouseS2) {
            const nearS2Stair = p.x >= 3.2 && p.z >= 18.0 && p.y < 7.8;
            setZone('garage_interior', nearS2Stair);
            setZone('street_level', false);
            setZone('commons_exterior', true);
            setZone('houseS2_shell', true);
            setZone('houseS2_f1_interior', true);
            setZone('houseS2_f2_interior', true);
            setZone('houseN2_shell', true);
            setZone('houseN2_f1_interior', false);
            setZone('houseN2_f2_interior', false);
        } else if (inGarage) {
            // Enable full house (shell + F1 + F2 ceiling!) as soon as player enters its private bay!
            const inBayN2 = p.x >= -9.5 && p.x <= 9.5 && p.z <= -11.0;
            const inBayS2 = p.x >= -9.5 && p.x <= 9.5 && p.z >=  11.0;
            setZone('garage_interior', true);
            setZone('street_level', Math.abs(p.x) >= 26);
            setZone('commons_exterior', false);
            setZone('houseN2_shell', inBayN2);
            setZone('houseN2_f1_interior', inBayN2);
            setZone('houseN2_f2_interior', inBayN2);
            setZone('houseS2_shell', inBayS2);
            setZone('houseS2_f1_interior', inBayS2);
            setZone('houseS2_f2_interior', inBayS2);
        } else if (p.y >= 4.55) {
            // Outside on Level 2 Commons / Overwalk — entire garage below slab culled, BOTH houses 100% visible!
            setZone('garage_interior', false);
            setZone('street_level', true);
            setZone('commons_exterior', true);
            setZone('houseN2_shell', true);
            setZone('houseN2_f1_interior', true);
            setZone('houseN2_f2_interior', true);
            setZone('houseS2_shell', true);
            setZone('houseS2_f1_interior', true);
            setZone('houseS2_f2_interior', true);
        } else {
            // Outside on Level 0/1 sunken streets — BOTH houses 100% visible through windows; garage culled on solid N/S flanks!
            setZone('street_level', true);
            setZone('commons_exterior', true);
            setZone('houseN2_shell', true);
            setZone('houseN2_f1_interior', true);
            setZone('houseN2_f2_interior', true);
            setZone('houseS2_shell', true);
            setZone('houseS2_f1_interior', true);
            setZone('houseS2_f2_interior', true);
            setZone('garage_interior', Math.abs(p.x) <= 62 && Math.abs(p.z) <= 24);
        }
    };

    // Pure diegetic [E] Day / Night atmosphere toggle (zero teleporting, zero structure hiding!)
    let isNight = false;

    return {
        ...H,
        skyColor: 0x0b1628,
        ambientColor: 0xdbeafe,
        ambientIntensity: 0.65,
        spawn: { x: -48.8, y: 0.32, z: 6.8, yaw: Math.PI / 2, pitch: 0.02 },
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
                `Sim 3 • Module 2 — Tier L Block (${isNight ? 'Nighttime' : 'Daytime'})`,
                isNight
                    ? 'Night lighting active: judge warm interior house glow, Commons ambience, and garage illumination at night. Press [E] to return to Daytime.'
                    : 'Daytime lighting active: walk freely around all 4 sunken streets, into the Under-Block Garage, up the private Bay N2/S2 stairs into both 2-story 18 × 14 m homes, or up the 24-step public stairs onto the Commons.'
            );
        },
        objective: 'Walk the 1:1 Tier L Residential Block (92 × 60 m): explore all 4 sunken streets, the Under-Block Garage, both 2-story multi-room walk-in homes (Floor 1 & Floor 2), and the Level 2 Commons. Press [E] to toggle Day/Night.',
        openingDialogue: [
            {
                speaker: 'Sim 3 • Module 2 — Tier L Residential Block (92 × 60 m • 1:1)',
                text: 'Full 1:1 Tier L Block: head straight into the Under-Block Garage ahead to climb Bay N2 or S2 directly into the 18 × 14 m two-story homes, or climb the 24-step public stairs to your left onto the Level 2 Commons. Press [E] anytime to toggle Day/Night.'
            }
        ]
    };
}
