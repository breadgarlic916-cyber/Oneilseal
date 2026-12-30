/**
 * File: src/world/holodeck/courses/overwalkBlocks/overwalkTowerBase.js
 * Level 0 Streets, Level 1 Retaining Shell, Semi Loading Dock, Building Mail Room &
 * Central Pressurized Core Switchback Stairwells for Sim 3 • Module 6: Tier L Skyscraper Block
 *
 * Built strictly to City Hall Room 1B Code Compliance (`INT-01..09`, `PERF-03..05`):
 *  - Standard `92 × 60 m` Overwalk street grid, `5.50 m` curbwalks & dual 24-step Public Overwalk Stairs
 *  - Level 1 Under-Block Service Hub (`y = 0.32..4.76`, `4.44 m` clear headroom):
 *    * West-half 2-bay Commercial Loading Dock (`+1.22 m` platform, live coupled 53-ft semi & trailer)
 *    * East-half Dedicated Building Mail Room & Parcel Sorting Center with glass front, sorting tables,
 *      tenant mail cubbies, parcel staging racks & direct path into the Central Tower Core
 *    * Wide South Drive-Through Service Apron (`z = +13..+26`, completely clear of the central core!)
 *  - Reusable `addTowerCoreSwitchbackFlight()` scaling cleanly across `0.32 -> 5.00 -> 11.20 -> 15.60 -> 20.00`
 */

import { createSemiMesh, createTrailerMesh } from '../../../../vehicles/semiMeshes.js';
import { addWallSpan, makeWallFace, mountSignOnWall, addInteriorFloorFinish, addIndustrialStairHandrails } from '../../../architecture/roomTopology.js';

/**
 * Build Level 0 sunken arterial roads, Level 1 curbwalks, semi aprons, retaining shell,
 * and exterior 24-step Public Overwalk Stairs + 2 continuous 3D mitered glass balustrades.
 */
export function addTowerStreetAndShell(H) {
    H.withZone('street_level', () => {
        // 4 Strictly Disjoint Level 0 Sunken Arterial Roads (broken yellow centerlines)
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
        // Outer perimeter block curb edges
        H.addBox(0, -0.35, -45.5, 126.2, 0.67, 3.2, '#64748b', true);
        H.addBox(0, -0.35,  45.5, 126.2, 0.67, 3.2, '#64748b', true);
        H.addBox(-61.5, -0.35, 0, 3.2, 0.67, 87.8, '#64748b', true);
        H.addBox( 61.5, -0.35, 0, 3.2, 0.67, 87.8, '#64748b', true);

        // 4 Strictly Disjoint Level 1 Curbwalks (`5.50 m` wide) + Heavy-Duty Semi Driveway Aprons (`z = +20.4`)
        H.addBox(0, 0.00, -32.75, 103.0, 0.32, 5.50, '#cbd5e1', true);
        H.addBox(0, 0.00,  32.75, 103.0, 0.32, 5.50, '#cbd5e1', true);
        H.addBox(-48.75, 0.00, 0, 5.50, 0.32, 60.0, '#cbd5e1', true);
        H.addBox( 48.75, 0.00, 0, 5.50, 0.32, 60.0, '#cbd5e1', true);

        for (const sx of [-1, 1]) {
            H.addBox(sx * 48.75, 0.325, 20.4, 5.46, 0.015, 6.8, '#334155', false);
            H.addBox(sx * 48.75, 0.344, 20.4, 5.10, 0.010, 0.16, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 0.75 });
        }
        H.addPointLight(-49, 7.5,  10, 0xe0f2fe, 0.55, 28);
        H.addPointLight( 49, 7.5,  10, 0xe0f2fe, 0.55, 28);
    });

    // Level 1 Structural Retaining Shell (`92 × 60 m`, `y = 0.32..4.76`, ZERO corner overlaps!)
    H.addBox(0, 0.00, 0, 92.0, 0.32, 60.0, '#334155', true);
    H.addBox(0, 0.32, -29.8, 92.0, 4.44, 0.40, '#64748b', true);
    H.addBox(0, 0.32,  29.8, 92.0, 4.44, 0.40, '#64748b', true);

    // West Retaining Wall: Ped Service Access (`+2.4..+5.6`) & Full-Height Semi Entry (`+17.0..+23.8`)
    H.addBox(-45.8, 0.32, -13.60, 0.40, 4.44, 32.00, '#64748b', true);
    H.addBox(-45.8, 3.20,   4.00, 0.40, 1.56,  3.20, '#475569', true);
    H.addBox(-45.8, 0.32,  11.30, 0.40, 4.44, 11.40, '#64748b', true);
    H.addBox(-45.8, 0.32,  26.70, 0.40, 4.44,  5.80, '#64748b', true);

    // East Retaining Wall: East Staff Exit (`-5.6..-2.4`) & Full-Height Semi Exit (`+17.0..+23.8`)
    H.addBox( 45.8, 0.32, -17.60, 0.40, 4.44, 24.00, '#64748b', true);
    H.addBox( 45.8, 3.20,  -4.00, 0.40, 1.56,  3.20, '#475569', true);
    H.addBox( 45.8, 0.32,   7.30, 0.40, 4.44, 19.40, '#64748b', true);
    H.addBox( 45.8, 0.32,  26.70, 0.40, 4.44,  5.80, '#64748b', true);

    for (let px = -40; px <= 40; px += 10) {
        H.addBox(px, 0.32, -30.06, 0.44, 4.44, 0.14, '#475569', true);
        H.addBox(px, 0.32,  30.06, 0.44, 4.44, 0.14, '#475569', true);
    }

    H.addSign(-46.12, 4.66, 20.4, 6.6, 0.52, -1, 0, 'TOWER LOADING DOCK • 4.4 M CLEAR', 'DELIVERY & MAILROOM VEHICLES ONLY', '#f59e0b');
    H.addSign(-46.12, 3.65,  4.0, 4.8, 0.50, -1, 0, 'BUILDING SERVICE & MAILROOM • L1', 'FREIGHT DOCK • CORE STAIRS • MAIL CENTER', '#38bdf8');
    H.addSign( 46.12, 4.66, 20.4, 6.2, 0.52,  1, 0, 'SERVICE DOCK EXIT • ONE WAY', 'TO SUNKEN ARTERIAL ROAD', '#f59e0b');
    H.addSign( 46.12, 3.65, -4.0, 4.4, 0.50,  1, 0, 'EAST SERVICE EXIT', 'TO LEVEL 1 SIDEWALK & OVERWALK', '#38bdf8');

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
}

/**
 * Build ONE vertical story of a Pressurized Central Core Switchback Stairwell inside
 * `x = s * 6.62 .. s * 12.62, z = -6.82 .. -3.66` (`6.00 × 3.16 m`), opening cleanly inward
 * at `x = s * 6.62` directly into the Central Marble Elevator Hall on every level!
 * Full `4.48 m` flight run guarantees >= `0.28 m` treads even on the `6.20 m` double-height lobby!
 */
export function addTowerCoreSwitchbackFlight(H, sideSign, yBot, yTop, stepsPerFlight, groundSolid = false) {
    const s = sideSign;
    const xEntry = s * 6.62;  // Opens inward into Central Elevator Hall
    const xTurn  = s * 11.10; // `4.48 m` flight run (`>= 0.28 m` tread on 16-step lobby flight!)
    const xBack  = s * 12.62; // `1.52 m` mid-landing depth
    const zA     = -6.05;     // Flight A center (`d = 1.54 -> -6.82..-5.28`, flush to North core wall!)
    const zMid   = -5.20;     // Center divider wall (`d = 0.16 -> -5.28..-5.12`)
    const zB     = -4.39;     // Flight B center (`d = 1.46 -> -5.12..-3.66`)
    const rise   = yTop - yBot;
    const yMid   = yBot + rise * 0.5;
    const treadL = 4.48 / stepsPerFlight;
    const stepH  = (rise * 0.5) / stepsPerFlight;
    const shaftH = rise - 0.24;

    // Flight A: `yBot -> yMid` (from `xEntry` outward to `xTurn`)
    for (let i = 0; i < stepsPerFlight; i++) {
        const topY = yBot + (i + 1) * stepH;
        const cx = xEntry + s * ((i + 0.5) * treadL);
        if (groundSolid) {
            H.addBox(cx, yBot, zA, treadL, topY - yBot, 1.54, '#cbd5e1', true);
        } else {
            H.addBox(cx, topY - 0.24, zA, treadL, 0.24, 1.54, '#cbd5e1', true);
        }
    }

    // Mid-Landing (`xTurn..xBack`, full `1.52 × 3.16 m`, flush on all 4 sides!)
    const xMidLand = (xTurn + xBack) * 0.5;
    H.addBox(xMidLand, yMid - 0.24, -5.24, 1.52, 0.24, 3.16, '#e2e8f0', true);
    if (groundSolid) {
        H.addBox(xMidLand, yBot, -5.24, 1.52, yMid - 0.24 - yBot, 3.16, '#475569', true);
    }

    // Center Divider Wall (`z = -5.20`, `xEntry..xTurn`) spans FULL `rise` (`INT-08`: zero 24 cm air gap!)
    const xFltMid = (xEntry + xTurn) * 0.5;
    H.addBox(xFltMid, yBot, zMid, 4.48, rise, 0.16, '#475569', true);

    // Flight B: `yMid -> yTop` (from `xTurn` inward back to `xEntry`)
    if (groundSolid) {
        H.addBox(xFltMid, yBot, zB, 4.48, yMid - 0.24 - yBot, 1.46, '#475569', true);
        H.addBox(xEntry + s * 0.06, yMid - 0.24, zB, 0.12, shaftH - (yMid - 0.24 - yBot), 1.46, '#475569', true);
        H.addBox(xEntry + s * 0.06, yBot + shaftH - 0.66, zA, 0.12, 0.66, 1.54, '#475569', true);
    }
    for (let i = 0; i < stepsPerFlight; i++) {
        const topY = yMid + (i + 1) * stepH;
        const cx = xTurn - s * ((i + 0.5) * treadL);
        if (groundSolid) {
            const isTopStep = i === stepsPerFlight - 1;
            const effLen = isTopStep ? (treadL - 0.12) : treadL;
            const effCx = isTopStep ? (cx + s * 0.06) : cx;
            H.addBox(effCx, yMid - 0.24, zB, effLen, topY - (yMid - 0.24), 1.46, '#cbd5e1', true);
            if (isTopStep) {
                H.addBox(xEntry + s * 0.06, yBot + shaftH, zB, 0.12, topY - (yBot + shaftH), 1.46, '#cbd5e1', true);
            }
        } else {
            H.addBox(cx, topY - 0.24, zB, treadL, 0.24, 1.46, '#cbd5e1', true);
        }
    }

    // Sealed Concrete Core Shaft Enclosure (`North = -6.98..-6.82`, `South = -3.66..-3.50`, `Outer = ±12.62..±12.78`)
    H.addBox(s * 9.62, yBot, -6.90, 6.00, shaftH, 0.16, '#475569', true);
    H.addBox(s * 9.62, yBot, -3.58, 6.00, shaftH, 0.16, '#475569', true);
    H.addBox(xBack + s * 0.08, yBot, -5.24, 0.16, shaftH, 3.48, '#475569', true);
}

/**
 * Populate Level 1 Under-Block Service Hub (`y = 0.32..4.76 m`):
 *  - West-Half 2-Bay Commercial Loading/Unloading Dock (`x = -30.0, -18.0`, `+1.22 m` platform)
 *  - East-Half Enclosed Building Mail Room & Parcel Sorting Center (`x = +12.0..+36.0, z = -29.6..-19.0`)
 *  - Central Tower Core Base (`x = -12.78..+12.78, z = -6.98..+6.98`) with Freight Lift + Core Stairs
 *  - Wide South Commercial Drive-Through Apron (`z = +13..+26`) + Staff Safety Walkway (`z = +26.4..+29.6`)
 */
export function buildTowerServiceBasementZone(H) {
    H.withZone('service_basement', (zBase) => {
        // High-bay industrial LED strips (North dock & Mail Room strips cleanly split clear of Mail Room walls!)
        H.addBox(-13.5, 4.70, -23.0, 51.0, 0.06, 0.28, '#e0f2fe', false, { emissive: '#bae6fd', emissiveIntensity: 1.05 });
        H.addBox( 25.0, 4.70, -23.0, 19.6, 0.06, 0.28, '#e0f2fe', false, { emissive: '#bae6fd', emissiveIntensity: 1.05 });
        for (const lz of [-12.0, 12.0, 21.0]) {
            H.addBox(0, 4.70, lz, 78.0, 0.06, 0.28, '#e0f2fe', false, { emissive: '#bae6fd', emissiveIntensity: 1.05 });
        }

        // `+1.22 m` Raised Concrete Platform (strictly disjoint at `x = +10.0`!):
        //  - West Loading Dock (`x = -45.6..+10.0, z = -29.6..-18.6`, 2 semi bays)
        //  - East Mail Room Apron (`x = +10.0..+45.6, z = -29.6..-16.2`, generous `3.51 m` walkway in front of Mail Room!)
        H.addBox(-17.80, 0.32, -24.10, 55.6, 1.22, 11.0, '#64748b', true);
        H.addBox( 27.80, 0.32, -22.90, 35.6, 1.22, 13.4, '#64748b', true);
        // Disjoint yellow safety edge stripes
        H.addBox(-17.60, 1.545, -18.78, 54.8, 0.012, 0.24, '#facc15', false, { emissive: '#eab308', emissiveIntensity: 0.65 });
        H.addBox( 10.18, 1.545, -17.43, 0.24, 0.012, 2.34, '#facc15', false, { emissive: '#eab308', emissiveIntensity: 0.65 });
        H.addBox( 27.65, 1.545, -16.38, 34.7, 0.012, 0.24, '#facc15', false, { emissive: '#eab308', emissiveIntensity: 0.65 });
        // Protective Glass & Bronze Safety Balustrade along the widened Mail Room Apron edge (`clear of East Stair at x = +40!`)
        H.addGuardrailPath([
            [10.06, 1.54, -18.54], [10.06, 1.54, -16.26], [38.54, 1.54, -16.26]
        ], 1.54, 1.02, true);
        H.addGuardrailPath([
            [41.40, 1.54, -16.26], [45.54, 1.54, -16.26]
        ], 1.54, 1.02, true);

        // Three Walkable Concrete Platform Access Stairways (`0.32 -> 1.54`, 7 steps flush against dock/apron face!):
        //  - West Dock (`-39.0`), Center Dock (`+6.0`), and East Executive/Mailroom Stair (`+40.0` flush to `-16.20`!)
        for (const [sx, faceZ, bollardSide] of [[-39.0, -18.60, 1], [6.0, -18.60, -1], [40.0, -16.20, -1]]) {
            for (let i = 0; i < 7; i++) {
                const topY = 0.32 + (i + 1) * (1.22 / 7);
                H.addBox(sx, 0.32, (faceZ + 2.47) - i * 0.38, 2.60, topY - 0.32, 0.38, '#cbd5e1', true);
            }
            addIndustrialStairHandrails(H, {
                cx: sx, faceZ, bollardSide, zoneGroup: zBase
            });
        }

        // 2 Commercial Semi/Delivery Dock Bays on West Half (`x = -30.0` & `x = -18.0`, strictly clear of `-12.78` Core!)
        const dockBays = [
            { num: '01', x: -30.0, hasTrailer: true,  hasTractor: true,  color: '#f1f5f9', status: 'DELIVERING' },
            { num: '02', x: -18.0, hasTrailer: false, hasTractor: false, color: null,      status: 'OPEN BAY' }
        ];
        for (const bay of dockBays) {
            H.addBox(bay.x, 1.54, -19.90, 3.40, 0.04, 2.50, '#334155', false);
            H.addBox(bay.x - 1.55, 0.72, -18.46, 0.34, 0.80, 0.28, '#0f172a', true);
            H.addBox(bay.x + 1.55, 0.72, -18.46, 0.34, 0.80, 0.28, '#0f172a', true);
            H.addBox(bay.x - 1.65, 0.330, -10.4, 0.14, 0.012, 16.0, '#facc15', false);
            H.addBox(bay.x + 1.65, 0.330, -10.4, 0.14, 0.012, 16.0, '#facc15', false);
            H.addCyl(bay.x - 2.15, 1.54, -19.25, 0.10, 1.05, '#f59e0b', true, {}, 10);
            H.addCyl(bay.x + 2.15, 1.54, -19.25, 0.10, 1.05, '#f59e0b', true, {}, 10);
            const beaconCol = bay.hasTrailer ? '#f59e0b' : '#22c55e';
            H.addSign(bay.x, 4.18, -18.46, 4.6, 0.50, 0, 1, `TOWER DOCK BAY ${bay.num} • ${bay.status}`, 'BUILDING RECEIVING & PARCEL FREIGHT', beaconCol);

            if (bay.hasTrailer) {
                const trl = createTrailerMesh(bay.color);
                trl.rotation.y = -Math.PI / 2; // rear doors (-14.8) flush at z = -18.40
                trl.position.set(bay.x, 0.32, -3.6);
                zBase.add(trl);
                H.addCollider(bay.x - 1.40, bay.x + 1.40, 0.32, 4.42, -18.50, -1.75);

                if (bay.hasTractor) {
                    const semi = createSemiMesh(false);
                    semi.rotation.y = -Math.PI / 2;
                    semi.position.set(bay.x, 0.32, -0.8);
                    zBase.add(semi);
                    H.addCollider(bay.x - 1.82, bay.x + 1.82, 0.32, 4.20, -5.15, 2.82);
                }
            }
        }

        // =========================================================================
        // DEDICATED BUILDING MAIL ROOM & PARCEL SORTING CENTER (`x = +14.0..+36.0, z = -29.6..-19.8`)
        // =========================================================================
        const mrY = 1.54;
        const mrH = 4.76 - mrY; // 3.22 m clear headroom flush under Level 2 slab!
        // Side & Front Enclosure Walls (`x = +14.0`, `x = +36.0`, `z = -19.8`, flush to `-29.6` North retaining wall!)
        addWallSpan(H, {
            axis: 'x', fixedCoord: -19.80, start: 13.91, end: 36.09, y0: mrY, h: mrH, t: 0.18, color: '#cbd5e1',
            openings: [
                { s0: 15.80, s1: 18.20, y0: mrY, y1: mrY + 2.55, thresholdColor: '#94a3b8' }, // Wide parcel cart doorway!
                { s0: 20.00, s1: 27.60, y0: mrY + 1.05, y1: mrY + 2.55 }                      // Observation window cutout!
            ]
        });
        H.addGlass(23.80, mrY + 1.05, -19.80, 7.60, 1.50, 0.06, true, '#bae6fd');
        H.addBox(14.00, mrY, -24.745, 0.18, mrH, 9.71, '#cbd5e1', true);
        H.addBox(36.00, mrY, -24.745, 0.18, mrH, 9.71, '#cbd5e1', true);
        // Clean epoxy mailroom floor finish (`INT-06`: strictly inside `14.09..35.91, -29.60..-19.89`)
        addInteriorFloorFinish(H, { x0: 14.09, x1: 35.91, z0: -29.60, z1: -19.89, yBase: mrY, color: '#94a3b8' });
        const mrFrontOuter = makeWallFace({ axis: 'x', faceCoord: -19.71, nx: 0, nz: 1, yBase: mrY });
        mountSignOnWall(H, mrFrontOuter, {
            along: 24.0, cyOff: 2.86, w: 6.2, h: 0.50,
            title: 'BUILDING MAIL ROOM & PARCEL CENTER',
            subtitle: 'TENANT SUITE SORTING • RECEIVING & COURIER DISPATCH',
            accent: '#38bdf8', proud: 0.055
        });

        // Mailroom Fit-Out: Dual Sorting Tables, Floor-to-Ceiling Tenant Mail Cubbies & Parcel Staging Racks!
        for (const tx of [20.5, 29.0]) {
            H.addBox(tx, mrY + 0.03, -24.5, 3.60, 0.92, 1.15, '#334155', true);
            H.addBox(tx, mrY + 0.95, -24.5, 3.66, 0.06, 1.20, '#e2e8f0', false);
            // Parcel boxes neatly staged atop sorting tables
            H.addBox(tx - 0.9, mrY + 1.01, -24.5, 0.56, 0.40, 0.48, '#d97706', false);
            H.addBox(tx + 0.7, mrY + 1.01, -24.5, 0.64, 0.34, 0.52, '#b45309', false);
        }
        // Tenant Suite Mail Cubby Wall along North Back Wall (`z = -29.24`, 0.000 m flush against `-29.60`!)
        for (const cx of [18.5, 25.0, 31.5]) {
            H.addBox(cx, mrY + 0.03, -29.24, 4.80, 2.35, 0.72, '#1e293b', true);
            H.addBox(cx, mrY + 0.95, -28.86, 4.64, 0.06, 0.04, '#38bdf8', false, { emissive: '#0284c7', emissiveIntensity: 0.7 });
            H.addBox(cx, mrY + 1.75, -28.86, 4.64, 0.06, 0.04, '#38bdf8', false, { emissive: '#0284c7', emissiveIntensity: 0.7 });
        }
        // Courier Drop-Off Counter & Scanner near Doorway (`x = 14.52`, flush against `14.09` West mailroom wall!)
        H.addBox(14.52, mrY + 0.03, -24.8, 0.86, 1.04, 3.80, '#1e293b', true);
        H.addBox(14.52, mrY + 1.07, -24.8, 0.92, 0.06, 3.86, '#cbd5e1', false);
        // Parcel Rack on East Wall (`x = 35.48`, flush against `35.91`!)
        H.addBox(35.48, mrY + 0.03, -24.8, 0.86, 2.55, 5.20, '#475569', true);
        H.addBox(35.48, mrY + 1.20, -24.8, 0.90, 0.08, 5.24, '#f97316', false);
        H.addBox(35.48, mrY + 2.15, -24.8, 0.90, 0.08, 5.24, '#f97316', false);

        // =========================================================================
        // CENTRAL TOWER CORE BASE (`x = -12.78..+12.78, z = -6.98..+6.98`, `y = 0.32..4.76`)
        // =========================================================================
        // Dual Core Switchback Stairwells (`0.32 -> 5.00`, 12 steps/flight)
        addTowerCoreSwitchbackFlight(H, -1, 0.32, 5.00, 12, true);
        addTowerCoreSwitchbackFlight(H,  1, 0.32, 5.00, 12, true);
        // Passenger & Heavy Freight Elevator Core Shafts flanking the Central Core Hall (`x = ±6.62..±12.78, z = -3.50..+6.98`)
        for (const s of [-1, 1]) {
            H.addBox(s * 9.70, 0.32, 1.74, 6.16, 4.44, 10.48, '#1e293b', true);
            // Service / Freight Elevator Door on inner hall face (`x = ±6.58, z = +1.8`)
            H.addBox(s * 6.58, 0.32, 1.80, 0.08, 2.80, 2.40, '#475569', true);
            H.addBox(s * 6.52, 3.30, 1.80, 0.06, 0.18, 1.80, '#f59e0b', false, { emissive: '#f59e0b', emissiveIntensity: 1.2 });
            H.addSign(s * 6.56, 4.38, -5.24, 3.08, 0.46, -s, 0,
                s < 0 ? 'WEST CORE STAIRS • L1' : 'EAST CORE STAIRS • L1', 'TO GRAND LOBBY & OFFICE SUITES', '#38bdf8');
        }
        // Central Core Hall Floor Finish (`x = -6.54..+6.54, z = -6.98..+6.98`, clear of `±6.58` freight doors!)
        addInteriorFloorFinish(H, { x0: -6.54, x1: 6.54, z0: -6.98, z1: 6.98, yBase: 0.32, color: '#475569' });

        // =========================================================================
        // EXECUTIVE / VIP RESERVED CAR PARKING ZONE (`x = +13.6..+37.4`, East Wing of Level 1!)
        // 14 Wide `3.2 m` Executive EV Stalls (7 North against Mailroom Apron + 7 South) clear of
        // the `z = +14..+26` semi drive lane & the East Central Core (`x = +12.78`)!
        // =========================================================================
        H.addSign(25.5, 4.18, -16.02, 6.4, 0.52, 0, 1,
            'EXECUTIVE RESERVED PARKING • C-SUITE & VIP', '14 EV CHARGING STALLS • DIRECT CORE ELEVATOR ACCESS', '#f59e0b');

        const execCars = ['#0f172a', '#cbd5e1', '#1e3a5f', '#78350f', '#334155', '#e2e8f0'];
        const addExecRow = ({ xStart, count, stallW, zLineCenter, zWheelStop, zCharger, zCarCenter, occupiedIdxs, carOffset }) => {
            // Crisp gold stall divider lines
            for (let i = 0; i <= count; i++) {
                H.addBox(xStart + i * stallW, 0.328, zLineCenter, 0.10, 0.012, 5.0, '#facc15', false);
            }
            // Continuous concrete wheel stop bar
            const totalW = count * stallW;
            H.addBox(xStart + totalW * 0.5, 0.32, zWheelStop, totalW, 0.13, 0.20, '#94a3b8', true);
            // Dedicated Wall/Curb Executive EV Fast Chargers every 2 stalls
            for (let i = 1; i < count; i += 2) {
                const ex = xStart + i * stallW;
                H.addBox(ex, 0.32, zCharger, 0.30, 1.36, 0.30, '#0f172a', true);
                H.addBox(ex, 1.24, zCharger, 0.34, 0.20, 0.34, '#34d399', false, { emissive: '#10b981', emissiveIntensity: 1.3 });
            }
            // Sleek parked executive luxury sedans (solid body + cabin colliders `INT-07`!)
            for (let k = 0; k < occupiedIdxs.length; k++) {
                const idx = occupiedIdxs[k];
                const cx = xStart + (idx + 0.5) * stallW;
                const col = execCars[(carOffset + k) % execCars.length];
                H.addBox(cx, 0.46, zCarCenter, 1.96, 0.68, 4.30, col, true);
                H.addBox(cx, 1.14, zCarCenter, 1.60, 0.44, 2.10, '#0f172a', true);
                // Subtle amber/white LED accent strips
                H.addBox(cx, 0.80, zCarCenter + (zCarCenter < 0 ? 2.16 : -2.16), 1.68, 0.08, 0.04, '#e0f2fe', false, { emissive: '#bae6fd', emissiveIntensity: 1.1 });
            }
        };

        // North Executive Row (`x = +13.6..+36.0`, 7 stalls backed cleanly to `-16.20` Mailroom Apron wall!)
        addExecRow({
            xStart: 13.6, count: 7, stallW: 3.2,
            zLineCenter: -13.70, zWheelStop: -15.65, zCharger: -16.05, zCarCenter: -13.10,
            occupiedIdxs: [0, 2, 5], carOffset: 0
        });
        // South Executive Row (`x = +15.0..+37.4`, 7 stalls facing North toward the `8 m` executive drive aisle!)
        addExecRow({
            xStart: 15.0, count: 7, stallW: 3.2,
            zLineCenter: 5.50, zWheelStop: 7.30, zCharger: 7.90, zCarCenter: 4.70,
            occupiedIdxs: [1, 3, 6], carOffset: 3
        });

        // South Drive-Through Apron Markings & Protected Staff Walkway (`z = +26.4..+29.6`)
        H.addBox(0.0, 0.32, 28.00, 91.2, 0.12, 3.20, '#6c7788', true);
        H.addBox(0.0, 0.445, 26.48, 86.0, 0.012, 0.12, '#facc15', false, { emissive: '#eab308', emissiveIntensity: 0.7 });
        for (let bx = -40; bx <= 40; bx += 8) {
            H.addCyl(bx, 0.44, 26.62, 0.08, 0.88, '#f59e0b', true, {}, 10);
        }
        for (let lx = -40; lx <= 40; lx += 8) {
            H.addBox(lx, 0.330, 20.4, 3.6, 0.012, 0.22, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 0.6 });
        }
        // Structural Columns strictly outside truck turning apron
        for (const cx of [-34.0, -14.0, 14.0, 34.0]) {
            H.addBox(cx, 0.32, 26.1, 0.54, 4.44, 0.54, '#475569', true);
        }

        H.addPointLight(-24, 4.1, -6, 0xfef3c7, 0.75, 34);
        H.addPointLight(  0, 4.1,  0, 0xe0f2fe, 0.75, 34);
        H.addPointLight( 24, 4.1, -24, 0xfef3c7, 0.78, 32);
    });
}
