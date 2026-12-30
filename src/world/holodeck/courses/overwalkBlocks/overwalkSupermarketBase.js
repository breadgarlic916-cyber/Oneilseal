/**
 * File: src/world/holodeck/courses/overwalkBlocks/overwalkSupermarketBase.js
 * Level 0 Streets, Level 1 Refrigerated Semi-Truck Grocery Receiving Hub (3 Semi Bays,
 * Walk-In Cold Storage, East Shopper Parking & Backroom Switchback Stairwell)
 * for Sim 3 • Module 9: Tier L Overwalk Supermarket Block (`92 × 60 m`)
 *
 * Built strictly to City Hall Room 1B Code Compliance (`INT-01..09`, `PERF-03..05`).
 */

import { createSemiMesh, createTrailerMesh } from '../../../../vehicles/semiMeshes.js';
import { addIndustrialStairHandrails } from '../../../architecture/roomTopology.js';

/**
 * Build Level 0 sunken roads, Level 1 curbwalks, semi aprons, retaining walls, and dual 24-step Public Overwalk Stairs.
 */
export function addSupermarketStreetAndShell(H) {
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

        // 4 Strictly Disjoint Level 1 Curbwalks (`5.50 m` wide) + Heavy Semi Grocery Aprons (`z = +20.4`)
        H.addBox(0, 0.00, -32.75, 103.0, 0.32, 5.50, '#cbd5e1', true);
        H.addBox(0, 0.00,  32.75, 103.0, 0.32, 5.50, '#cbd5e1', true);
        H.addBox(-48.75, 0.00, 0, 5.50, 0.32, 60.0, '#cbd5e1', true);
        H.addBox( 48.75, 0.00, 0, 5.50, 0.32, 60.0, '#cbd5e1', true);

        for (const sx of [-1, 1]) {
            H.addBox(sx * 48.75, 0.325, 20.4, 5.46, 0.015, 6.8, '#334155', false);
            H.addBox(sx * 48.75, 0.344, 20.4, 5.10, 0.010, 0.16, '#10b981', false, { emissive: '#059669', emissiveIntensity: 0.75 });
        }
        H.addPointLight(-49, 7.5,  10, 0xe0f2fe, 0.55, 28);
        H.addPointLight( 49, 7.5,  10, 0xe0f2fe, 0.55, 28);
    });

    // Level 1 Structural Retaining Shell (`92 × 60 m`, `y = 0.32..4.76`, ZERO corner overlaps!)
    H.addBox(0, 0.00, 0, 92.0, 0.32, 60.0, '#334155', true);
    H.addBox(0, 0.32, -29.8, 92.0, 4.44, 0.40, '#64748b', true);
    H.addBox(0, 0.32,  29.8, 92.0, 4.44, 0.40, '#64748b', true);

    // West Retaining Wall: Ped Access (`+2.4..+5.6`) & Full-Height Semi Entry (`+17.0..+23.8`)
    H.addBox(-45.8, 0.32, -13.60, 0.40, 4.44, 32.00, '#64748b', true);
    H.addBox(-45.8, 3.20,   4.00, 0.40, 1.56,  3.20, '#475569', true);
    H.addBox(-45.8, 0.32,  11.30, 0.40, 4.44, 11.40, '#64748b', true);
    H.addBox(-45.8, 0.32,  26.70, 0.40, 4.44,  5.80, '#64748b', true);

    // East Retaining Wall: Ped Exit (`-5.6..-2.4`) & Full-Height Semi Exit (`+17.0..+23.8`)
    H.addBox( 45.8, 0.32, -17.60, 0.40, 4.44, 24.00, '#64748b', true);
    H.addBox( 45.8, 3.20,  -4.00, 0.40, 1.56,  3.20, '#475569', true);
    H.addBox( 45.8, 0.32,   7.30, 0.40, 4.44, 19.40, '#64748b', true);
    H.addBox( 45.8, 0.32,  26.70, 0.40, 4.44,  5.80, '#64748b', true);

    for (let px = -40; px <= 40; px += 10) {
        H.addBox(px, 0.32, -30.06, 0.44, 4.44, 0.14, '#475569', true);
        H.addBox(px, 0.32,  30.06, 0.44, 4.44, 0.14, '#475569', true);
    }

    H.addSign(-46.12, 4.66, 20.4, 6.8, 0.52, -1, 0, 'GROCERY SEMI RECEIVING • 4.4 M CLEAR', '3 REFRIGERATED BAYS • CHILLED PRODUCE & DAIRY', '#10b981');
    H.addSign(-46.12, 3.65,  4.0, 4.8, 0.50, -1, 0, 'SUPERMARKET RECEIVING • L1', 'COLD STORAGE DOCKS • QUICK-PICKUP PARKING', '#38bdf8');
    H.addSign( 46.12, 4.66, 20.4, 6.2, 0.52,  1, 0, 'DELIVERY & GARAGE EXIT • ONE WAY', 'TO SUNKEN ARTERIAL ROAD', '#10b981');
    H.addSign( 46.12, 3.65, -4.0, 4.4, 0.50,  1, 0, 'EAST MARKET GARAGE EXIT', 'TO LEVEL 1 SIDEWALK & OVERWALK', '#38bdf8');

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
 * Build the East Back-of-House Service Switchback Stairwell (`1.54 -> 5.00 m`, 9 steps/flight)
 * inside `x = +35.60..+41.60, z = -25.66..-22.50` opening westward (`-X`) into the dock & backroom!
 */
export function addMarketBackroomStairFlight(H) {
    const xEntry = 35.60, xTurn = 40.08, xBack = 41.60;
    const zA = -24.89, zMid = -24.04, zB = -23.23;
    const yBot = 1.54, yTop = 5.00, rise = yTop - yBot, yMid = yBot + rise * 0.5;
    const stepsPerFlight = 9;
    const treadL = 4.48 / stepsPerFlight;
    const stepH = (rise * 0.5) / stepsPerFlight;
    const shaftH = rise - 0.24;

    for (let i = 0; i < stepsPerFlight; i++) {
        const topY = yBot + (i + 1) * stepH;
        H.addBox(xEntry + (i + 0.5) * treadL, yBot, zA, treadL, topY - yBot, 1.54, '#94a3b8', true);
    }
    H.addBox((xTurn + xBack) * 0.5, yMid - 0.24, -24.08, 1.52, 0.24, 3.16, '#cbd5e1', true);
    H.addBox((xTurn + xBack) * 0.5, yBot, -24.08, 1.52, yMid - 0.24 - yBot, 3.16, '#475569', true);

    const xFltMid = (xEntry + xTurn) * 0.5;
    H.addBox(xFltMid, yBot, zMid, 4.48, rise, 0.16, '#475569', true); // Full rise (`INT-08`)
    H.addBox(xFltMid, yBot, zB, 4.48, yMid - 0.24 - yBot, 1.46, '#475569', true);
    H.addBox(xEntry + 0.06, yMid - 0.24, zB, 0.12, shaftH - (yMid - 0.24 - yBot), 1.46, '#475569', true);
    H.addBox(xEntry + 0.06, yBot + shaftH - 0.66, zA, 0.12, 0.66, 1.54, '#475569', true);

    for (let i = 0; i < stepsPerFlight; i++) {
        const topY = yMid + (i + 1) * stepH;
        const cx = xTurn - (i + 0.5) * treadL;
        const isTop = i === stepsPerFlight - 1;
        H.addBox(isTop ? (cx + 0.06) : cx, yMid - 0.24, zB, isTop ? (treadL - 0.12) : treadL, topY - (yMid - 0.24), 1.46, '#94a3b8', true);
        if (isTop) H.addBox(xEntry + 0.06, yBot + shaftH, zB, 0.12, topY - (yBot + shaftH), 1.46, '#94a3b8', true);
    }

    H.addBox(38.60, yBot, -25.74, 6.00, shaftH, 0.16, '#475569', true);
    H.addBox(38.60, yBot, -22.42, 6.00, shaftH, 0.16, '#475569', true);
    H.addBox(xBack + 0.08, yBot, -24.08, 0.16, shaftH, 3.48, '#475569', true);
    H.addSign(35.54, 4.43, -24.08, 3.08, 0.46, -1, 0, 'MARKET BACKROOM STAIRS', 'UP TO SALES FLOOR & STOCKROOM', '#10b981');
}

/**
 * Populate Level 1 Refrigerated Semi-Truck Grocery Receiving Hub & Quick-Pickup Shopper Parking (`0.32..4.76`).
 */
export function buildSupermarketReceivingZone(H) {
    H.withZone('market_receiving', (zRec) => {
        // High-bay industrial LED strips (North dock strip stops clear of `+35.6` stairwell!)
        H.addBox(-5.0, 4.70, -23.0, 76.0, 0.06, 0.28, '#e0f2fe', false, { emissive: '#bae6fd', emissiveIntensity: 1.05 });
        for (const lz of [-4.0, 10.0, 21.0]) {
            H.addBox(0, 4.70, lz, 80.0, 0.06, 0.28, '#e0f2fe', false, { emissive: '#bae6fd', emissiveIntensity: 1.05 });
        }

        // `+1.22 m` Raised Refrigerated Grocery Loading Dock (`x = -45.6..+45.6, z = -29.6..-16.0`, `91.2 × 13.6 m`)
        H.addBox(0.0, 0.32, -22.80, 91.2, 1.22, 13.6, '#64748b', true);
        H.addBox(0.0, 1.545, -16.18, 90.0, 0.012, 0.24, '#facc15', false, { emissive: '#eab308', emissiveIntensity: 0.65 });

        // Dual Walkable Concrete Dock Access Stairways (`x = -39.0` & `x = +12.0`, sloped safety-yellow tubular steel handrails!)
        for (const [sx, bSide] of [[-39.0, 1], [12.0, -1]]) {
            for (let i = 0; i < 7; i++) {
                const topY = 0.32 + (i + 1) * (1.22 / 7);
                H.addBox(sx, 0.32, -13.53 - i * 0.38, 2.60, topY - 0.32, 0.38, '#cbd5e1', true);
            }
            addIndustrialStairHandrails(H, { cx: sx, faceZ: -16.00, bollardSide: bSide, zoneGroup: zRec });
        }

        // 3 Refrigerated Semi-Truck Grocery Bays (`BAY 01..03` at `x = -30, -14, +2`)
        const bays = [
            { num: '01', x: -30.0, hasTrailer: true,  hasTractor: true,  color: '#f1f5f9', status: 'CHILLED PRODUCE' },
            { num: '02', x: -14.0, hasTrailer: false, hasTractor: false, color: null,      status: 'OPEN RECEIVING BAY' },
            { num: '03', x:   2.0, hasTrailer: true,  hasTractor: false, color: '#ecfdf5', status: 'DAIRY & BAKERY' }
        ];
        for (const bay of bays) {
            H.addBox(bay.x, 1.54, -17.30, 3.40, 0.04, 2.50, '#334155', false);
            H.addBox(bay.x - 1.55, 0.72, -15.86, 0.34, 0.80, 0.28, '#0f172a', true);
            H.addBox(bay.x + 1.55, 0.72, -15.86, 0.34, 0.80, 0.28, '#0f172a', true);
            H.addBox(bay.x - 1.65, 0.330, -7.8, 0.14, 0.012, 16.0, '#facc15', false);
            H.addBox(bay.x + 1.65, 0.330, -7.8, 0.14, 0.012, 16.0, '#facc15', false);
            H.addCyl(bay.x - 2.15, 1.54, -16.65, 0.10, 1.05, '#f59e0b', true, {}, 10);
            H.addCyl(bay.x + 2.15, 1.54, -16.65, 0.10, 1.05, '#f59e0b', true, {}, 10);
            const col = bay.hasTrailer ? '#f59e0b' : '#22c55e';
            H.addSign(bay.x, 4.18, -15.86, 4.8, 0.50, 0, 1, `GROCERY BAY ${bay.num} • ${bay.status}`, '53-FT REEFER DOCK • +1.22 M PLATFORM', col);

            if (bay.hasTrailer) {
                const trl = createTrailerMesh(bay.color);
                trl.rotation.y = -Math.PI / 2;
                trl.position.set(bay.x, 0.32, -1.0);
                zRec.add(trl);
                H.addCollider(bay.x - 1.40, bay.x + 1.40, 0.32, 4.42, -15.90, 0.85);
                if (bay.hasTractor) {
                    const semi = createSemiMesh(false);
                    semi.rotation.y = -Math.PI / 2;
                    semi.position.set(bay.x, 0.32, 1.8);
                    zRec.add(semi);
                    H.addCollider(bay.x - 1.82, bay.x + 1.82, 0.32, 4.20, -2.55, 5.42);
                }
            }
        }

        // Walk-In Cold-Storage Insulated Vaults along North Dock Wall (`z = -29.6..-24.4`, flush to `-29.6`!)
        for (const [vx, title] of [[-24.0, 'PRODUCE COOLER • 36°F'], [-6.0, 'DAIRY & MEAT VAULT • 34°F'], [12.0, 'FROZEN STORAGE • 0°F']]) {
            H.addBox(vx, 1.54, -27.0, 12.0, 3.22, 5.2, '#cbd5e1', true);
            H.addBox(vx, 1.54, -24.36, 2.6, 2.55, 0.08, '#475569', true);
            H.addBox(vx, 4.64, -24.37, 3.4, 0.10, 0.06, '#38bdf8', false, { emissive: '#0ea5e9', emissiveIntensity: 1.2 });
            H.addSign(vx, 4.36, -24.32, 4.6, 0.44, 0, 1, title, 'INSULATED COLD-CHAIN STAGING', '#38bdf8');
        }
        // Staged Produce & Grocery Pallets on the Dock
        for (const px of [-36.0, -18.0, 22.0]) {
            H.addBox(px, 1.54, -20.6, 1.3, 0.16, 1.3, '#92400e', true);
            H.addBox(px, 1.70, -20.6, 1.15, 0.88, 1.15, '#16a34a', true);
        }

        // East Backroom Switchback Stairwell (`+35.6..+41.6`) & Heavy Grocery Freight Elevator (`+40.2, -19.8`)
        addMarketBackroomStairFlight(H);
        H.addBox(40.23, 1.54, -19.80, 2.86, 3.22, 3.00, '#1e293b', true);
        H.addBox(38.76, 1.54, -19.80, 0.08, 2.65, 2.20, '#475569', true);
        H.addBox(38.70, 4.30, -19.80, 0.06, 0.18, 1.60, '#10b981', false, { emissive: '#10b981', emissiveIntensity: 1.3 });

        // East Shopper / Quick-Pickup Parking Bay (`x = +17.0..+42.6, z = -15.8..-10.8`, 8 wide stalls clear of semi bays!)
        const carCols = ['#38bdf8', '#e2e8f0', '#f59e0b'];
        for (let i = 0; i <= 8; i++) H.addBox(17.0 + i * 3.2, 0.328, -13.5, 0.10, 0.012, 4.9, '#e2e8f0', false);
        H.addBox(29.8, 0.32, -15.45, 25.6, 0.13, 0.20, '#94a3b8', true);
        for (const [k, idx] of [[0, 1], [1, 4], [2, 6]]) {
            const cx = 17.0 + (idx + 0.5) * 3.2;
            H.addBox(cx, 0.46, -12.9, 1.88, 0.68, 4.10, carCols[k], true);
            H.addBox(cx, 1.14, -12.9, 1.54, 0.44, 2.00, '#0f172a', true);
        }
        H.addSign(29.8, 4.18, -15.86, 6.2, 0.50, 0, 1, 'QUICK-PICKUP & STAFF PARKING', '8 STALLS • CLEAR OF SEMI DELIVERY APRON', '#38bdf8');

        // South Protected Staff/Shopper Safety Walkway & Semi Drive-Through Markings (`z = +20.4` & `+26.4..+29.6`)
        H.addBox(0.0, 0.32, 28.00, 91.2, 0.12, 3.20, '#6c7788', true);
        H.addBox(0.0, 0.445, 26.48, 86.0, 0.012, 0.12, '#10b981', false, { emissive: '#059669', emissiveIntensity: 0.7 });
        for (let bx = -40; bx <= 40; bx += 8) H.addCyl(bx, 0.44, 26.62, 0.08, 0.88, '#f59e0b', true, {}, 10);
        for (let lx = -40; lx <= 40; lx += 8) H.addBox(lx, 0.330, 20.4, 3.6, 0.012, 0.22, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 0.6 });
        for (const cx of [-32.0, -16.0, 0.0, 16.0, 32.0]) {
            H.addBox(cx, 1.54, -16.6, 0.54, 3.22, 0.54, '#475569', true);
            H.addBox(cx, 0.32,  26.1, 0.54, 4.44, 0.54, '#475569', true);
        }

        H.addPointLight(-24, 4.1, -6, 0xfef3c7, 0.75, 36);
        H.addPointLight(  0, 4.1,  8, 0xe0f2fe, 0.75, 36);
        H.addPointLight( 24, 4.1, -6, 0xfef3c7, 0.75, 36);
    });
}
