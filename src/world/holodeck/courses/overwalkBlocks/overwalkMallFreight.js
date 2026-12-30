/**
 * File: src/world/holodeck/courses/overwalkBlocks/overwalkMallFreight.js
 * Level 1 Under-Block Semi-Truck Freight & Trailer Unloading Hub for Sim 3 • Module 5
 *
 * Designed EXCLUSIVELY for semi-truck trailer delivery (zero passenger car stalls!):
 *  - `92 × 60 m` under-block footprint (`y = 0.32..4.76 m`, full `4.44 m` clear headroom for
 *    `4.08 m` 53-ft refrigerated trailers and `3.83 m` electric semi tractors!)
 *  - Full-height `6.8 m` West Semi Entry & East Semi Exit drive-through portals (`z = +20.4`)
 *  - `+1.22 m` Raised Concrete Semi Loading Dock Platform (`y = 0.32..1.54 m`, `z = -29.6..-16.0`)
 *    with 4 numbered semi bays (`BAY 01..04`), steel dock leveler plates, rubber bumpers,
 *    3 live 1:1 53-ft trailers (2 coupled to electric semi tractors + 1 open bay), receiving
 *    dispatch office, pallet staging racks, and dual dock-access stairways (`x = ±37.0`)
 *  - Dual West & East Back-of-House Service Switchback Stairwells (`1.54 -> 5.00 -> 10.20`)
 *    and Heavy-Duty Freight Elevators feeding the hidden Mall Service Corridors above!
 */

import { createSemiMesh, createTrailerMesh } from '../../../../vehicles/semiMeshes.js';
import { addIndustrialStairHandrails } from '../../../architecture/roomTopology.js';

/**
 * Build Level 0 sunken streets, Level 1 curbwalks, semi driveway aprons, retaining walls,
 * and exterior 24-step Public Overwalk Stairs + 2 continuous 3D mitered glass balustrades.
 */
export function addMallStreetAndShell(H) {
    H.withZone('street_level', () => {
        // 4 Strictly Disjoint Level 0 Sunken Arterial Roads (broken yellow centerlines!)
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

    // West Retaining Wall (`z = -29.60..+29.60`): Ped Inspection Portal (`+2.4..+5.6`) & Full-Height Semi Entry (`+17.0..+23.8`)
    H.addBox(-45.8, 0.32, -13.60, 0.40, 4.44, 32.00, '#64748b', true);
    H.addBox(-45.8, 3.20,   4.00, 0.40, 1.56,  3.20, '#475569', true);
    H.addBox(-45.8, 0.32,  11.30, 0.40, 4.44, 11.40, '#64748b', true);
    H.addBox(-45.8, 0.32,  26.70, 0.40, 4.44,  5.80, '#64748b', true);

    // East Retaining Wall (`z = -29.60..+29.60`): East Ped Exit (`-5.6..-2.4`) & Full-Height Semi Exit (`+17.0..+23.8`)
    H.addBox( 45.8, 0.32, -17.60, 0.40, 4.44, 24.00, '#64748b', true);
    H.addBox( 45.8, 3.20,  -4.00, 0.40, 1.56,  3.20, '#475569', true);
    H.addBox( 45.8, 0.32,   7.30, 0.40, 4.44, 19.40, '#64748b', true);
    H.addBox( 45.8, 0.32,  26.70, 0.40, 4.44,  5.80, '#64748b', true);

    for (let px = -40; px <= 40; px += 10) {
        H.addBox(px, 0.32, -30.06, 0.44, 4.44, 0.14, '#475569', true);
        H.addBox(px, 0.32,  30.06, 0.44, 4.44, 0.14, '#475569', true);
    }

    H.addSign(-46.12, 4.66, 20.4, 6.6, 0.52, -1, 0, 'SEMI FREIGHT ENTRY • 4.4 M CLEAR', 'COMMERCIAL DELIVERY ONLY • NO PASSENGER CARS', '#f59e0b');
    H.addSign(-46.12, 3.65,  4.0, 4.8, 0.50, -1, 0, 'LOGISTICS HUB ACCESS • L1', '4 SEMI UNLOADING BAYS • STAFF & INSPECTION', '#38bdf8');
    H.addSign( 46.12, 4.66, 20.4, 6.2, 0.52,  1, 0, 'SEMI FREIGHT EXIT • ONE WAY', 'TO SUNKEN ARTERIAL ROAD', '#f59e0b');
    H.addSign( 46.12, 3.65, -4.0, 4.4, 0.50,  1, 0, 'EAST LOGISTICS EXIT', 'TO LEVEL 1 SIDEWALK & OVERWALK', '#38bdf8');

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
 * Build one vertical story of a sealed Back-of-House Service Switchback Stairwell inside
 * `x = s * 36.30 .. s * 41.50, z = -25.66 .. -22.50` (`5.20 m × 3.16 m`), opening cleanly
 * inward at `x = s * 36.30` directly into the North Freight Corridor on every level!
 */
export function addServiceSwitchbackFlight(H, sideSign, yBot, yTop, stepsPerFlight, groundSolid = false) {
    const s = sideSign;
    const xEntry = s * 36.30; // Flush with North Service Corridor
    const xTurn  = s * 39.90; // `3.60 m` flight run
    const xBack  = s * 41.50; // `1.60 m` mid-landing depth
    const zA     = -24.89;    // Flight A center (`d = 1.54 -> -25.66..-24.12`, 0 mm flush against North wall!)
    const zMid   = -24.04;    // Center divider wall (`d = 0.16 -> -24.12..-23.96`)
    const zB     = -23.23;    // Flight B center (`d = 1.46 -> -23.96..-22.50`)
    const rise   = yTop - yBot;
    const yMid   = yBot + rise * 0.5;
    const treadL = 3.60 / stepsPerFlight;
    const stepH  = (rise * 0.5) / stepsPerFlight;
    const shaftH = rise - 0.24; // Outer shaft walls sit under the `0.24 m` upper slab

    // Flight A: `yBot -> yMid` (from `xEntry` outward to `xTurn`, flush against North wall `-25.66`!)
    for (let i = 0; i < stepsPerFlight; i++) {
        const topY = yBot + (i + 1) * stepH;
        const cx = xEntry + s * ((i + 0.5) * treadL);
        if (groundSolid) {
            H.addBox(cx, yBot, zA, treadL, topY - yBot, 1.54, '#94a3b8', true);
        } else {
            H.addBox(cx, topY - 0.24, zA, treadL, 0.24, 1.54, '#94a3b8', true);
        }
    }

    // Mid-Landing (`xTurn..xBack`, full `1.60 × 3.16 m` strictly flush on all 4 sides — zero micro-slits!)
    const xMidLand = (xTurn + xBack) * 0.5;
    H.addBox(xMidLand, yMid - 0.24, -24.08, 1.60, 0.24, 3.16, '#cbd5e1', true);
    if (groundSolid) {
        H.addBox(xMidLand, yBot, -24.08, 1.60, yMid - 0.24 - yBot, 3.16, '#475569', true);
    }

    // Center Divider Wall (`z = -24.04`, `xEntry..xTurn`): sits strictly inside open slab cutout,
    // so it MUST span FULL `rise` (`yBot..yTop`) to leave ZERO `0.24 m` horizontal air gap between stories (`INT-08`)!
    const xFltMid = (xEntry + xTurn) * 0.5;
    H.addBox(xFltMid, yBot, zMid, 3.60, rise, 0.16, '#475569', true);

    // Flight B: `yMid -> yTop` (from `xTurn` inward back to `xEntry`)
    if (groundSolid) {
        H.addBox(xFltMid, yBot, zB, 3.60, yMid - 0.24 - yBot, 1.46, '#475569', true);
        // Flush interior header lintel over Flight A (`z = -25.66..-24.12`, `y = 4.10..4.76`)
        // + flush Flight B closure wall strictly inside `xEntry` (`±36.30..±36.42`, zero lip protruding into sign!)
        H.addBox(xEntry + s * 0.06, yMid - 0.24, zB, 0.12, shaftH - (yMid - 0.24 - yBot), 1.46, '#475569', true);
        H.addBox(xEntry + s * 0.06, yBot + shaftH - 0.66, zA, 0.12, 0.66, 1.54, '#475569', true);
    }
    for (let i = 0; i < stepsPerFlight; i++) {
        const topY = yMid + (i + 1) * stepH;
        const cx = xTurn - s * ((i + 0.5) * treadL);
        if (groundSolid) {
            // Trim top step by 0.12 m at xEntry so it never overlaps the flush Flight B closure wall (`INT-05`)
            const isTopStep = (i === stepsPerFlight - 1);
            const effLen = isTopStep ? (treadL - 0.12) : treadL;
            const effCx = isTopStep ? (cx + s * 0.06) : cx;
            H.addBox(effCx, yMid - 0.24, zB, effLen, topY - (yMid - 0.24), 1.46, '#94a3b8', true);
            if (isTopStep) {
                H.addBox(xEntry + s * 0.06, yBot + shaftH, zB, 0.12, topY - (yBot + shaftH), 1.46, '#94a3b8', true);
            }
        } else {
            H.addBox(cx, topY - 0.24, zB, treadL, 0.24, 1.46, '#94a3b8', true);
        }
    }

    // Sealed Concrete Shaft Walls (strictly flush inside `-25.66` North wall & flush to `±36.09` retail end wall on F1!)
    if (groundSolid) {
        H.addBox(s * 38.90, yBot, -25.74, 5.20, shaftH, 0.16, '#475569', true);
        H.addBox(s * 38.90, yBot, -22.42, 5.20, shaftH, 0.16, '#475569', true);
    } else {
        H.addBox(s * 38.795, yBot, -22.42, 5.41, shaftH, 0.16, '#475569', true);
    }
    H.addBox(xBack + s * 0.08, yBot, -24.00, 0.16, shaftH, 3.32, '#475569', true);
}

/**
 * Populate the Level 1 Under-Block Semi-Truck Freight & Trailer Unloading Hub (`y = 0.32..4.76`).
 */
export function buildMallFreightHubZone(H) {
    H.withZone('freight_hub', (zFreight) => {
        // High-bay industrial LED strips spanning the truck apron & loading dock (North dock strip trimmed clear of ±36.3 service stairs!)
        H.addBox(0, 4.70, -23.0, 71.0, 0.06, 0.28, '#e0f2fe', false, { emissive: '#bae6fd', emissiveIntensity: 1.1 });
        for (const lz of [-4.0, 10.0, 22.0]) {
            H.addBox(0, 4.70, lz, 80.0, 0.06, 0.28, '#e0f2fe', false, { emissive: '#bae6fd', emissiveIntensity: 1.1 });
        }

        // `+1.22 m` Raised Concrete Semi Loading Dock Platform (`y = 0.32..1.54`, `z = -29.6..-16.0`, `91.2 × 13.6 m`)
        H.addBox(0.0, 0.32, -22.80, 91.2, 1.22, 13.6, '#64748b', true);
        // Yellow safety dock-edge striping along `z = -16.18`
        H.addBox(0.0, 1.545, -16.18, 90.0, 0.012, 0.24, '#facc15', false, { emissive: '#eab308', emissiveIntensity: 0.65 });
        // Main Pallet Transfer Corridor Yellow Centerline along the dock (`z = -24.0`)
        H.addBox(0.0, 1.545, -24.04, 71.0, 0.012, 0.18, '#facc15', false);

        // Two Wide Walkable Concrete Dock Access Stairways (`x = ±37.0`, climbing `y = 0.32 -> 1.54`, 7 steps!)
        // Top step `i = 6` spans `-16.00..-15.62` — 0.000 m flush against the `-16.00` concrete dock (`INT-08`)!
        for (const sx of [-1, 1]) {
            for (let i = 0; i < 7; i++) {
                const topY = 0.32 + (i + 1) * (1.22 / 7);
                H.addBox(sx * 37.0, 0.32, -13.53 - i * 0.38, 2.60, topY - 0.32, 0.38, '#cbd5e1', true);
            }
            addIndustrialStairHandrails(H, {
                cx: sx * 37.0, faceZ: -16.00, bollardSide: -sx, zoneGroup: zFreight
            });
        }

        // 4 Semi-Truck Loading Dock Bays (`BAY 01..04` at `x = -24, -8, +8, +24`)
        const dockBays = [
            { num: '01', x: -24.0, hasTrailer: true,  hasTractor: true,  color: '#f1f5f9', status: 'UNLOADING' },
            { num: '02', x:  -8.0, hasTrailer: true,  hasTractor: true,  color: '#e0f2fe', status: 'UNLOADING' },
            { num: '03', x:   8.0, hasTrailer: false, hasTractor: false, color: null,      status: 'OPEN BAY'  },
            { num: '04', x:  24.0, hasTrailer: true,  hasTractor: false, color: '#fef3c7', status: 'DROPPED TRAILER' }
        ];
        for (const bay of dockBays) {
            // Steel hydraulic dock leveler plate flush on dock top (`y = 1.54..1.58`)
            H.addBox(bay.x, 1.54, -17.30, 3.40, 0.04, 2.50, '#334155', false);
            // Heavy black rubber dock bumpers along `z = -15.86`
            H.addBox(bay.x - 1.55, 0.72, -15.86, 0.34, 0.80, 0.28, '#0f172a', true);
            H.addBox(bay.x + 1.55, 0.72, -15.86, 0.34, 0.80, 0.28, '#0f172a', true);
            // Yellow floor guide lines on truck apron guiding 53-ft trailers straight into the bay!
            H.addBox(bay.x - 1.65, 0.330, -7.8, 0.14, 0.012, 16.0, '#facc15', false);
            H.addBox(bay.x + 1.65, 0.330, -7.8, 0.14, 0.012, 16.0, '#facc15', false);
            // Protective yellow dock safety bollards
            H.addCyl(bay.x - 2.15, 1.54, -16.65, 0.10, 1.05, '#f59e0b', true, {}, 10);
            H.addCyl(bay.x + 2.15, 1.54, -16.65, 0.10, 1.05, '#f59e0b', true, {}, 10);
            // Overhead Bay Sign & Status Beacon
            const beaconCol = bay.hasTrailer ? '#f59e0b' : '#22c55e';
            H.addSign(bay.x, 4.18, -15.86, 4.6, 0.50, 0, 1, `DOCK BAY ${bay.num} • ${bay.status}`, '53-FT TRAILER RECEIVING • +1.22 M DOCK', beaconCol);

            // Live 1:1 53-ft Refrigerated Trailer backed flush against the rubber dock bumpers (`z = -15.80`)!
            if (bay.hasTrailer) {
                const trl = createTrailerMesh(bay.color);
                trl.rotation.y = -Math.PI / 2; // local -X (-14.8 rear doors) -> world -Z (-15.80)
                trl.position.set(bay.x, 0.32, -1.0);
                zFreight.add(trl);
                // Full Box3-matched collider including nose reefer unit (`z = -15.90 .. +0.85`, `INT-07`)!
                H.addCollider(bay.x - 1.40, bay.x + 1.40, 0.32, 4.42, -15.90, 0.85);

                if (bay.hasTractor) {
                    const semi = createSemiMesh(false);
                    semi.rotation.y = -Math.PI / 2; // fifth wheel (-2.8) aligns at z = -1.0, hood extends to +5.28
                    semi.position.set(bay.x, 0.32, 1.8);
                    zFreight.add(semi);
                    // Full Box3-matched tractor collider including cab mirrors (`x = ±1.82, z = -2.55 .. +5.42`, `INT-07`)!
                    H.addCollider(bay.x - 1.82, bay.x + 1.82, 0.32, 4.20, -2.55, 5.42);
                }
            }
        }

        // Receiving Clerk Dispatch Counter (`x = 0.0, z = -20.6`) + Staging Pallet Racks & Crates
        H.addBox(0.0, 1.54, -20.6, 3.6, 1.05, 0.95, '#1e293b', true);
        H.addBox(0.0, 2.59, -20.6, 3.7, 0.08, 1.05, '#cbd5e1', false);
        H.addBox(-0.6, 2.67, -20.6, 0.65, 0.42, 0.06, '#0f172a', false);
        H.addBox(-0.6, 2.69, -20.55, 0.56, 0.34, 0.03, '#38bdf8', false, { emissive: '#0284c7', emissiveIntensity: 0.9 });

        for (const rx of [-16.0, 16.0]) {
            H.addBox(rx, 1.54, -27.8, 5.2, 2.85, 1.35, '#475569', true);
            H.addBox(rx, 2.74, -27.8, 5.28, 0.10, 1.42, '#f97316', false);
            H.addBox(rx, 3.92, -27.8, 5.28, 0.10, 1.42, '#f97316', false);
            // Stacked delivery pallets & freight crates staged beside the racks
            H.addBox(rx - 1.2, 1.54, -20.8, 1.3, 0.16, 1.3, '#92400e', true);
            H.addBox(rx - 1.2, 1.70, -20.8, 1.15, 0.95, 1.15, '#d97706', true);
            H.addBox(rx + 1.2, 1.54, -20.8, 1.3, 0.16, 1.3, '#92400e', true);
            H.addBox(rx + 1.2, 1.70, -20.8, 1.10, 0.78, 1.10, '#38bdf8', true);
        }

        // Protected South Pedestrian / Staff Safety Walkway (`z = +26.4..+29.6`) + Yellow Bollards + Drive-Thru Lane Markings
        H.addBox(0.0, 0.32, 28.00, 91.2, 0.12, 3.20, '#6c7788', true);
        H.addBox(0.0, 0.445, 26.48, 86.0, 0.012, 0.12, '#facc15', false, { emissive: '#eab308', emissiveIntensity: 0.7 });
        for (let bx = -40; bx <= 40; bx += 8) {
            H.addCyl(bx, 0.44, 26.62, 0.08, 0.88, '#f59e0b', true, {}, 10);
        }
        // Main Semi Drive-Through Apron Centerline (`z = +20.4`)
        for (let lx = -40; lx <= 40; lx += 8) {
            H.addBox(lx, 0.330, 20.4, 3.6, 0.012, 0.22, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 0.6 });
        }

        // Structural Columns kept strictly OUTSIDE the 24 m semi turning apron (`z = -16.6` on dock edge & `z = +26.2` on south curb!)
        for (const cx of [-32.0, -16.0, 0.0, 16.0, 32.0]) {
            H.addBox(cx, 1.54, -16.6, 0.54, 3.22, 0.54, '#475569', true);
            H.addBox(cx, 0.32,  26.1, 0.54, 4.44, 0.54, '#475569', true);
        }

        // Dual West & East Back-of-House Service Switchback Stairwells (`1.54 -> 5.00`, 9 steps per flight)
        addServiceSwitchbackFlight(H, -1, 1.54, 5.00, 9, true);
        addServiceSwitchbackFlight(H,  1, 1.54, 5.00, 9, true);

        // Heavy-Duty North Freight Elevators (`x = ±40.2, z = -19.8`, opening inward `-s` onto Dock Platform!)
        // + South Secondary Freight Lifts (`x = ±40.2, z = +24.08`, serving South Mall Service Corridors!)
        for (const s of [-1, 1]) {
            H.addBox(s * 40.2, 1.54, -19.8, 2.80, 3.22, 3.00, '#1e293b', true);
            H.addBox(s * 38.76, 1.54, -19.8, 0.08, 2.65, 2.20, '#475569', true);
            H.addBox(s * 38.70, 4.30, -19.8, 0.06, 0.18, 1.60, '#f59e0b', false, { emissive: '#f59e0b', emissiveIntensity: 1.3 });
            // Mounted `60 mm` proud of the flush `x = ±36.30` stairwell header face (`INT-01/03`: zero wall clipping!)
            H.addSign(s * 36.24, 4.43, -24.04, 3.08, 0.46, -s, 0,
                s < 0 ? 'WEST SERVICE STAIRS' : 'EAST SERVICE STAIRS', 'TO MALL FLOORS 1 & 2 FREIGHT CORRIDOR', '#f59e0b');

            // South Secondary Freight Lift Base (`x = ±40.2, z = +24.40`, tucked clear of `z = +17..+23.8` semi drive!)
            H.addBox(s * 40.2, 0.32, 24.40, 2.80, 4.44, 2.20, '#1e293b', true);
            H.addBox(s * 38.76, 0.32, 24.40, 0.08, 2.65, 1.60, '#475569', true);
        }

        H.addPointLight(-24, 4.1, -6, 0xfef3c7, 0.78, 36);
        H.addPointLight(  0, 4.1,  8, 0xe0f2fe, 0.75, 36);
        H.addPointLight( 24, 4.1, -6, 0xfef3c7, 0.78, 36);
    });
}
