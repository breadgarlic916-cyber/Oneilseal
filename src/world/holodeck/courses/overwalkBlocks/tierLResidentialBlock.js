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
import { addOverwalkExteriorRamps, addOverwalkOuterGuardrails } from './overwalkOuterGuardrails.js';
import {
    OVERWALK_HOUSE_MODULE_IDS,
    resolveHouseMirrorX,
    buildHouseModuleAtSlot
} from '../../../architecture/houseModules/overwalkHouseModules.js';
import { emitSealedOverwalkHouseLod } from '../../../architecture/houseModules/overwalkHouseExteriorLod.js';

export const RESIDENTIAL_BLOCK_LOTS = Object.freeze([
    Object.freeze({ houseKey: 'houseN1', lotCode: 'LOT N1', bayCode: 'BAY N1', label: 'HOUSE N1 • FULL 2-STORY WALK-IN', offsetX: -23.4, sZ: -1, facing: 'south', defaultModId: OVERWALK_HOUSE_MODULE_IDS.CLASSIC,          accentCol: '#f59e0b' }),
    Object.freeze({ houseKey: 'houseN2', lotCode: 'LOT N2', bayCode: 'BAY N2', label: 'HOUSE N2 • FULL 2-STORY WALK-IN', offsetX:   0.0, sZ: -1, facing: 'south', defaultModId: OVERWALK_HOUSE_MODULE_IDS.CLASSIC,          accentCol: '#34d399' }),
    Object.freeze({ houseKey: 'houseN3', lotCode: 'LOT N3', bayCode: 'BAY N3', label: 'HOUSE N3 • FULL 2-STORY WALK-IN', offsetX:  23.4, sZ: -1, facing: 'south', defaultModId: OVERWALK_HOUSE_MODULE_IDS.CLASSIC,          accentCol: '#38bdf8' }),
    Object.freeze({ houseKey: 'houseS1', lotCode: 'LOT S1', bayCode: 'BAY S1', label: 'HOUSE S1 • FULL 2-STORY WALK-IN', offsetX: -23.4, sZ:  1, facing: 'north', defaultModId: OVERWALK_HOUSE_MODULE_IDS.CLASSIC_MIRRORED, accentCol: '#38bdf8' }),
    Object.freeze({ houseKey: 'houseS2', lotCode: 'LOT S2', bayCode: 'BAY S2', label: 'HOUSE S2 • FULL 2-STORY WALK-IN', offsetX:   0.0, sZ:  1, facing: 'north', defaultModId: OVERWALK_HOUSE_MODULE_IDS.CLASSIC_MIRRORED, accentCol: '#34d399' }),
    Object.freeze({ houseKey: 'houseS3', lotCode: 'LOT S3', bayCode: 'BAY S3', label: 'HOUSE S3 • FULL 2-STORY WALK-IN', offsetX:  23.4, sZ:  1, facing: 'north', defaultModId: OVERWALK_HOUSE_MODULE_IDS.CLASSIC_MIRRORED, accentCol: '#f59e0b' })
]);

function resolveLotModuleId(lot, opts) {
    const map = opts.houseModuleIds;
    if (map && Object.prototype.hasOwnProperty.call(map, lot.houseKey)) return map[lot.houseKey];
    const legacyKey = `${lot.houseKey}ModuleId`;
    if (Object.prototype.hasOwnProperty.call(opts, legacyKey)) return opts[legacyKey];
    return lot.defaultModId;
}

function resolveLotRoomModules(lot, opts) {
    const map = opts.houseRoomModules && opts.houseRoomModules[lot.houseKey];
    const legacyRoom = opts[`${lot.houseKey}RoomModules`];
    const legacyBed = opts[`${lot.houseKey}Modules`];
    if (!map && !legacyRoom && !legacyBed) return null;
    return { ...(legacyBed || {}), ...(legacyRoom || {}), ...(map || {}) };
}

function resolveLotItemOverrides(lot, opts) {
    const map = opts.houseItemOverrides && opts.houseItemOverrides[lot.houseKey];
    const legacy = opts[`${lot.houseKey}ItemOverrides`];
    if (!map && !legacy) return null;
    return { ...(legacy || {}), ...(map || {}) };
}

/**
 * Create an incremental multi-frame builder for the M2 Tier L Residential Block so live
 * Overwalk City can time-slice heavy 6-house walk-in builds across frames (~3–4 ms/frame)
 * with zero main-thread freezes while keeping `buildTierLResidentialBlockStage()` 100% shared.
 */
export function createTierLResidentialSlicedBuilder(api, opts = {}) {
    const mode = opts.interiorMode || 'full'; // 'lod_shell' | 'shell' | 'full'
    const blockSeed = opts.blockSeed || 1;
    const H = createHolodeckBuilder();
    const resolvedLots = RESIDENTIAL_BLOCK_LOTS.map(lot => ({
        ...lot,
        blockSeed,
        houseModuleId: resolveLotModuleId(lot, opts),
        roomModules: resolveLotRoomModules(lot, opts),
        itemOverrides: resolveLotItemOverrides(lot, opts)
    }));

    let stepIdx = 0;
    let builtStage = null;

    const buildBaseStructure = () => {
    if (mode !== 'lod_shell' && !opts.skipStreetLevel) {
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
    }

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
    // 3. EXTERIOR SMOOTH PUBLIC OVERWALK RAMPS (WEST & EAST FACADES)
    // =========================================================================
    addOverwalkExteriorRamps(H, { mode: 'standard' });

    // =========================================================================
    // 4. DISJOINT LEVEL 2 OVERWALK DECK (`92 × 60 m`, `y = 4.76..5.00 m`)
    //    Adapts ALL 6 houses' garage stairwell cutouts cleanly (`+5.00..+8.76` or `-8.76..-5.00`
    //    around each house's `offsetX`, or solid deck whenever any lot is set to `None`!)
    // =========================================================================
    const addDeckBandWithCutouts = (zMin, zMax, cutouts = []) => {
        const zMid = (zMin + zMax) * 0.5;
        const zLen = zMax - zMin;
        const sorted = cutouts
            .map(([a, b]) => [Math.min(a, b), Math.max(a, b)])
            .sort((p, q) => p[0] - q[0]);
        let cur = -46.00;
        for (let i = 0; i < sorted.length; i++) {
            const [c0, c1] = sorted[i];
            if (c0 > cur + 0.01) {
                H.addBox((cur + c0) * 0.5, 4.76, zMid, c0 - cur, 0.24, zLen, '#c8c0b2', true);
            }
            cur = Math.max(cur, c1);
        }
        if (46.00 > cur + 0.01) {
            H.addBox((cur + 46.00) * 0.5, 4.76, zMid, 46.00 - cur, 0.24, zLen, '#c8c0b2', true);
        }
    };

    const northCutouts = [];
    const southCutouts = [];
    for (let i = 0; i < resolvedLots.length; i++) {
        const lot = resolvedLots[i];
        if (!lot.houseModuleId) continue;
        const mX = resolveHouseMirrorX(lot.houseModuleId, lot.sZ);
        const span = [lot.offsetX + mX * 5.00, lot.offsetX + mX * 8.76];
        if (lot.sZ < 0) northCutouts.push(span);
        else southCutouts.push(span);
    }

    addDeckBandWithCutouts(-30.00, -25.36, []);
    addDeckBandWithCutouts(-25.36, -20.50, northCutouts);
    addDeckBandWithCutouts(-20.50,  20.50, []);
    addDeckBandWithCutouts( 20.50,  25.36, southCutouts);
    addDeckBandWithCutouts( 25.36,  30.00, []);

    // TWO unified, seamlessly mitered 3D Glass Balustrades (opens cleanly at live city sky-bridges!)
    addOverwalkOuterGuardrails(H, { stairMode: 'standard', bridgePorts: opts.bridgePorts || null });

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

    // Diegetic House Lot Mailboxes for ALL 6 Lots (`N1..N3` & `S1..S3`) on each house's paved entry apron
    // (`x = offsetX + 3.35, |z| = 9.15`: clear of porch posts & Commons lawn, persists even when lot is None!)
    for (let i = 0; i < resolvedLots.length; i++) {
        const lot = resolvedLots[i];
        const mx = lot.offsetX + 3.35;
        const mz = lot.sZ * 9.15;
        const faceDir = -lot.sZ;
        H.addBox(mx, 5.00, mz, 0.30, 0.08, 0.30, '#64748b', true);
        H.addBox(mx, 5.08, mz, 0.12, 0.96, 0.12, '#334155', true);
        H.addBox(mx, 6.04, mz, 0.30, 0.26, 0.50, '#1e293b', true);
        H.addBox(mx, 6.06, mz + faceDir * 0.26, 0.24, 0.20, 0.03, '#cbd5e1', false);
        H.addBox(mx + 0.17, 6.14, mz + faceDir * 0.08, 0.03, 0.20, 0.05, '#ef4444', false);
        H.addBox(mx + 0.17, 6.30, mz + faceDir * 0.14, 0.03, 0.07, 0.11, '#ef4444', false);
        H.addBox(mx, 5.76, mz + faceDir * 0.07, 0.18, 0.12, 0.02, '#fde68a', false, { emissive: '#f59e0b', emissiveIntensity: 0.9 });
        H.addSign(mx, 6.46, mz + faceDir * 0.06, 0.72, 0.24, 0, faceDir, lot.lotCode, 'HOUSE MAILBOX', '#f59e0b');
    }

    H.addPointLight(0, 15.0, 0, 0xfef3c7, 0.48, 56);
    });
    }; // end buildBaseStructure

    const buildLotAtIndex = (hi) => {
        const lot = resolvedLots[hi];
        if (!lot) return;
        if (mode === 'lod_shell') {
            emitSealedOverwalkHouseLod(H, lot, { solid: false, includeGarageHeader: false, blockSeed });
        } else if (mode === 'shell') {
            emitSealedOverwalkHouseLod(H, lot, { solid: true, includeGarageHeader: true, blockSeed });
        } else {
            buildHouseModuleAtSlot(H, lot);
        }
    };

    const finalizeStage = () => {
        if (mode === 'full') {
            H.addPortal(-48.8, 0.32, 12.6, 'MODULE 3 • TIER L APARTMENTS', '#22d3ee', 0, -1);
            H.addTrigger('owb_m2_exit', -48.8, 12.6, 1.4, 1.4, () => api.nextStage(), true, -0.2, 2.6);
        }
        if (mode !== 'lod_shell') {
            H.optimizeStaticZones();
        }

        const setZone = (name, vis) => {
            const z = H.zones.get(name);
            if (z && z.visible !== vis) z.visible = vis;
        };
        const updateZoneVisibility = (p) => {
            let activeHouseLot = null;
            if (p.y >= 4.7) {
                for (let i = 0; i < resolvedLots.length; i++) {
                    const lot = resolvedLots[i];
                    const inX = Math.abs(p.x - lot.offsetX) <= 8.8;
                    const inZ = lot.sZ < 0 ? (p.z <= -11.9 && p.z >= -25.5) : (p.z >= 11.9 && p.z <= 25.5);
                    if (inX && inZ) { activeHouseLot = lot; break; }
                }
            }
            const inGarage = p.y < 4.55 && Math.abs(p.x) <= 45.2 && Math.abs(p.z) <= 29.4;

            if (activeHouseLot) {
                const nearStair = Math.abs(p.x - activeHouseLot.offsetX) >= 3.2 && Math.abs(p.z) >= 18.0 && p.y < 7.8;
                setZone('garage_interior', nearStair);
                setZone('street_level', false);
                setZone('commons_exterior', true);
                for (let i = 0; i < resolvedLots.length; i++) {
                    const lot = resolvedLots[i];
                    const isMine = lot.houseKey === activeHouseLot.houseKey;
                    setZone(`${lot.houseKey}_shell`, true);
                    setZone(`${lot.houseKey}_f1_interior`, isMine);
                    setZone(`${lot.houseKey}_f2_interior`, isMine);
                }
            } else if (inGarage) {
                setZone('garage_interior', true);
                setZone('street_level', Math.abs(p.x) >= 26);
                setZone('commons_exterior', false);
                for (let i = 0; i < resolvedLots.length; i++) {
                    const lot = resolvedLots[i];
                    const inBay = Math.abs(p.x - lot.offsetX) <= 9.5 && (lot.sZ < 0 ? p.z <= -11.0 : p.z >= 11.0);
                    setZone(`${lot.houseKey}_shell`, inBay);
                    setZone(`${lot.houseKey}_f1_interior`, inBay);
                    setZone(`${lot.houseKey}_f2_interior`, inBay);
                }
            } else if (p.y >= 4.55) {
                setZone('garage_interior', false);
                setZone('street_level', true);
                setZone('commons_exterior', true);
                for (let i = 0; i < resolvedLots.length; i++) {
                    const k = resolvedLots[i].houseKey;
                    setZone(`${k}_shell`, true);
                    setZone(`${k}_f1_interior`, true);
                    setZone(`${k}_f2_interior`, true);
                }
            } else {
                setZone('street_level', true);
                setZone('commons_exterior', true);
                for (let i = 0; i < resolvedLots.length; i++) {
                    const k = resolvedLots[i].houseKey;
                    setZone(`${k}_shell`, true);
                    setZone(`${k}_f1_interior`, true);
                    setZone(`${k}_f2_interior`, true);
                }
                setZone('garage_interior', Math.abs(p.x) <= 62 && Math.abs(p.z) <= 24);
            }
        };

        let isNight = false;

        builtStage = {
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
                        : 'Daytime lighting active: walk freely around all 4 sunken streets, into the Under-Block Garage, up the private Bay N2/S2 stairs into both 2-story 18 × 14 m homes, or up the public ramps onto the Commons.'
                );
            },
            objective: 'Walk the 1:1 Tier L Residential Block (92 × 60 m): explore all 4 sunken streets, the Under-Block Garage, both 2-story multi-room walk-in homes (Floor 1 & Floor 2), and the Level 2 Commons. Press [E] to toggle Day/Night.',
            openingDialogue: [
                {
                    speaker: 'Sim 3 • Module 2 — Tier L Residential Block (92 × 60 m • 1:1)',
                    text: 'Full 1:1 Tier L Block: head straight into the Under-Block Garage ahead to climb Bay N2 or S2 directly into the 18 × 14 m two-story homes, or climb the public ramps to your left onto the Level 2 Commons. Press [E] anytime to toggle Day/Night.'
                }
            ]
        };
    };

    return {
        stepOne() {
            if (builtStage) return true;
            if (stepIdx === 0) {
                buildBaseStructure();
            } else if (stepIdx <= resolvedLots.length) {
                buildLotAtIndex(stepIdx - 1);
            } else {
                finalizeStage();
            }
            stepIdx++;
            return Boolean(builtStage);
        },
        isDone() { return Boolean(builtStage); },
        getStage() { return builtStage; },
        abort() {
            if (H.disposables) {
                for (let i = 0; i < H.disposables.length; i++) {
                    H.disposables[i] && H.disposables[i].dispose && H.disposables[i].dispose();
                }
            }
        }
    };
}

export function buildTierLResidentialBlockStage(api, opts = {}) {
    const sliced = createTierLResidentialSlicedBuilder(api, opts);
    while (!sliced.isDone()) sliced.stepOne();
    return sliced.getStage();
}
