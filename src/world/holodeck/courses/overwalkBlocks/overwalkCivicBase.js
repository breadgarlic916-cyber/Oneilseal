/**
 * File: src/world/holodeck/courses/overwalkBlocks/overwalkCivicBase.js
 * Level 0 Streets, Level 1 Under-Block Civic Parking & Archival Receiving Hub,
 * Rear Civic Switchback Stairwell, and Level 2 Grassy Ceremonial Promenade Buffer
 * for Sim 3 • Module 7: Tier L Overwalk Civic Block — Central Library Example (`92 × 60 m`)
 *
 * Honors Concept Lab Sim 1 Module 7 (Grassy Ceremonial Promenade leading directly up to the
 * civic entrance + surrounding emerald park lawns, twin reflecting pools, shade trees & benches)
 * built strictly to City Hall Room 1B Code Compliance (`INT-01..09`, `PERF-03..05`).
 */

import { addIndustrialStairHandrails } from '../../../architecture/roomTopology.js';

/**
 * Build Level 0 sunken roads, Level 1 curbwalks, retaining walls, and dual 24-step Public Overwalk Stairs.
 */
export function addCivicStreetAndShell(H) {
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

        // 4 Strictly Disjoint Level 1 Curbwalks (`5.50 m` wide) + Garage Drive Aprons (`z = +20.4`)
        H.addBox(0, 0.00, -32.75, 103.0, 0.32, 5.50, '#cbd5e1', true);
        H.addBox(0, 0.00,  32.75, 103.0, 0.32, 5.50, '#cbd5e1', true);
        H.addBox(-48.75, 0.00, 0, 5.50, 0.32, 60.0, '#cbd5e1', true);
        H.addBox( 48.75, 0.00, 0, 5.50, 0.32, 60.0, '#cbd5e1', true);

        for (const sx of [-1, 1]) {
            H.addBox(sx * 48.75, 0.325, 20.4, 5.46, 0.015, 6.8, '#334155', false);
            H.addBox(sx * 48.75, 0.344, 20.4, 5.10, 0.010, 0.16, '#38bdf8', false, { emissive: '#0284c7', emissiveIntensity: 0.75 });
        }
        H.addPointLight(-49, 7.5,  10, 0xe0f2fe, 0.55, 28);
        H.addPointLight( 49, 7.5,  10, 0xe0f2fe, 0.55, 28);
    });

    // Level 1 Structural Retaining Shell (`92 × 60 m`, `y = 0.32..4.76`, ZERO corner overlaps!)
    H.addBox(0, 0.00, 0, 92.0, 0.32, 60.0, '#334155', true);
    H.addBox(0, 0.32, -29.8, 92.0, 4.44, 0.40, '#64748b', true);
    H.addBox(0, 0.32,  29.8, 92.0, 4.44, 0.40, '#64748b', true);

    // West Retaining Wall: Ped Access (`+2.4..+5.6`) & Garage Vehicle Entry (`+17.0..+23.8`)
    H.addBox(-45.8, 0.32, -13.60, 0.40, 4.44, 32.00, '#64748b', true);
    H.addBox(-45.8, 3.20,   4.00, 0.40, 1.56,  3.20, '#475569', true);
    H.addBox(-45.8, 0.32,  11.30, 0.40, 4.44, 11.40, '#64748b', true);
    H.addBox(-45.8, 0.32,  26.70, 0.40, 4.44,  5.80, '#64748b', true);

    // East Retaining Wall: Ped Exit (`-5.6..-2.4`) & Garage Vehicle Exit (`+17.0..+23.8`)
    H.addBox( 45.8, 0.32, -17.60, 0.40, 4.44, 24.00, '#64748b', true);
    H.addBox( 45.8, 3.20,  -4.00, 0.40, 1.56,  3.20, '#475569', true);
    H.addBox( 45.8, 0.32,   7.30, 0.40, 4.44, 19.40, '#64748b', true);
    H.addBox( 45.8, 0.32,  26.70, 0.40, 4.44,  5.80, '#64748b', true);

    for (let px = -40; px <= 40; px += 10) {
        H.addBox(px, 0.32, -30.06, 0.44, 4.44, 0.14, '#475569', true);
        H.addBox(px, 0.32,  30.06, 0.44, 4.44, 0.14, '#475569', true);
    }

    H.addSign(-46.12, 4.66, 20.4, 6.4, 0.52, -1, 0, 'CIVIC GARAGE & ARCHIVE DELIVERY', 'PUBLIC PARKING • EV CHARGING • LIBRARY ACCESS', '#38bdf8');
    H.addSign(-46.12, 3.65,  4.0, 4.8, 0.50, -1, 0, 'CIVIC UNDER-BLOCK • L1', 'VISITOR PARKING • REAR STAIR & ELEVATOR TO LIBRARY', '#38bdf8');
    H.addSign( 46.12, 4.66, 20.4, 6.0, 0.52,  1, 0, 'CIVIC GARAGE EXIT • ONE WAY', 'TO SUNKEN ARTERIAL ROAD', '#38bdf8');
    H.addSign( 46.12, 3.65, -4.0, 4.4, 0.50,  1, 0, 'EAST CIVIC GARAGE EXIT', 'TO LEVEL 1 SIDEWALK & OVERWALK', '#38bdf8');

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
 * Build ONE vertical story of the Library Rear Switchback Stairwell inside
 * `x = -21.00 .. -15.00, z = -24.60 .. -21.44` (`6.00 × 3.16 m`), opening cleanly eastward (`+X`)
 * at `x = -15.00` into the Rear Rotunda Gallery on Floors 1 & 2 and into the Garage below!
 */
export function addCivicSwitchbackFlight(H, yBot, yTop, stepsPerFlight, groundSolid = false) {
    const xEntry = -15.00; // Opens eastward (+X) into Rear Gallery / Garage
    const xTurn  = -19.48; // `4.48 m` flight run (`>= 0.37 m` tread!)
    const xBack  = -21.00; // `1.52 m` mid-landing depth
    const zA     = -23.83; // Flight A (`d = 1.54 -> -24.60..-23.06`, flush inside rear wall!)
    const zMid   = -22.98; // Center divider (`d = 0.16 -> -23.06..-22.90`)
    const zB     = -22.17; // Flight B (`d = 1.46 -> -22.90..-21.44`)
    const rise   = yTop - yBot;
    const yMid   = yBot + rise * 0.5;
    const treadL = 4.48 / stepsPerFlight;
    const stepH  = (rise * 0.5) / stepsPerFlight;
    const shaftH = rise - 0.24;

    for (let i = 0; i < stepsPerFlight; i++) {
        const topY = yBot + (i + 1) * stepH;
        const cx = xEntry - ((i + 0.5) * treadL);
        if (groundSolid) H.addBox(cx, yBot, zA, treadL, topY - yBot, 1.54, '#d6cfc2', true);
        else H.addBox(cx, topY - 0.24, zA, treadL, 0.24, 1.54, '#d6cfc2', true);
    }

    const xMidLand = (xTurn + xBack) * 0.5;
    H.addBox(xMidLand, yMid - 0.24, -23.02, 1.52, 0.24, 3.16, '#e5ded0', true);
    if (groundSolid) H.addBox(xMidLand, yBot, -23.02, 1.52, yMid - 0.24 - yBot, 3.16, '#475569', true);

    // Center divider spans FULL `rise` inside open slab cutout (`INT-08`: zero 24 cm horizontal slot!)
    const xFltMid = (xEntry + xTurn) * 0.5;
    H.addBox(xFltMid, yBot, zMid, 4.48, rise, 0.16, '#475569', true);

    if (groundSolid) {
        H.addBox(xFltMid, yBot, zB, 4.48, yMid - 0.24 - yBot, 1.46, '#475569', true);
        H.addBox(xEntry - 0.06, yMid - 0.24, zB, 0.12, shaftH - (yMid - 0.24 - yBot), 1.46, '#475569', true);
        H.addBox(xEntry - 0.06, yBot + shaftH - 0.66, zA, 0.12, 0.66, 1.54, '#475569', true);
    }
    for (let i = 0; i < stepsPerFlight; i++) {
        const topY = yMid + (i + 1) * stepH;
        const cx = xTurn + ((i + 0.5) * treadL);
        if (groundSolid) {
            const isTop = i === stepsPerFlight - 1;
            const effLen = isTop ? (treadL - 0.12) : treadL;
            const effCx = isTop ? (cx - 0.06) : cx;
            H.addBox(effCx, yMid - 0.24, zB, effLen, topY - (yMid - 0.24), 1.46, '#d6cfc2', true);
            if (isTop) H.addBox(xEntry - 0.06, yBot + shaftH, zB, 0.12, topY - (yBot + shaftH), 1.46, '#d6cfc2', true);
        } else {
            H.addBox(cx, topY - 0.24, zB, treadL, 0.24, 1.46, '#d6cfc2', true);
        }
    }

    // Sealed Concrete Shaft Walls (`North = -24.76..-24.60`, `South = -21.44..-21.28`, `West = -21.16..-21.00`)
    H.addBox(-18.00, yBot, -24.68, 6.00, shaftH, 0.16, '#475569', true);
    H.addBox(-18.00, yBot, -21.36, 6.00, shaftH, 0.16, '#475569', true);
    H.addBox(-21.08, yBot, -23.02, 0.16, shaftH, 3.48, '#475569', true);
}

/**
 * Populate Level 1 Under-Block Civic Visitor Parking & Archival Book-Delivery Dock (`y = 0.32..4.76`).
 */
export function buildCivicBasementGarageZone(H) {
    H.withZone('civic_basement', (zGar) => {
        for (const lz of [-18.0, -4.0, 10.0, 21.0]) {
            H.addBox(0, 4.70, lz, 78.0, 0.06, 0.28, '#e0f2fe', false, { emissive: '#bae6fd', emissiveIntensity: 1.0 });
        }

        // West-North Compact Archival & Book-Delivery Dock (`x = -45.6..-24.0, z = -29.6..-20.0`, `+1.22 m` platform)
        H.addBox(-34.80, 0.32, -24.80, 21.6, 1.22, 9.6, '#64748b', true);
        H.addBox(-34.80, 1.545, -20.18, 21.0, 0.012, 0.24, '#facc15', false, { emissive: '#eab308', emissiveIntensity: 0.65 });
        for (let i = 0; i < 7; i++) {
            const topY = 0.32 + (i + 1) * (1.22 / 7);
            H.addBox(-27.0, 0.32, -17.53 - i * 0.38, 2.60, topY - 0.32, 0.38, '#cbd5e1', true);
        }
        addIndustrialStairHandrails(H, { cx: -27.0, faceZ: -20.00, bollardSide: -1, zoneGroup: zGar });
        H.addSign(-36.0, 4.18, -19.86, 5.4, 0.50, 0, 1, 'LIBRARY ARCHIVE & BOOK DELIVERY', 'RECEIVING DOCK • COLLECTION TRANSFERS', '#f59e0b');
        // Book transfer carts & archive shelves atop dock
        H.addBox(-39.0, 1.54, -27.5, 5.0, 2.40, 1.2, '#475569', true);
        H.addBox(-33.0, 1.54, -25.0, 1.4, 1.05, 0.9, '#78350f', true);

        // Rear Switchback Stairwell (`-21..-15, -24.6..-21.44`) & Central Rear Panoramic Elevator Base (`-1.8..+1.8, -24.4..-21.2`)
        addCivicSwitchbackFlight(H, 0.32, 5.00, 12, true);
        H.addSign(-14.94, 4.38, -23.02, 3.08, 0.46, 1, 0, 'LIBRARY STAIRS • L1', 'UP TO FLOOR 1 & 2 HALLS', '#38bdf8');
        H.addBox(0.0, 0.32, -22.80, 3.40, 4.44, 3.20, '#1e293b', true);
        H.addGlass(0.0, 0.32, -21.16, 2.00, 2.65, 0.08, true, '#7dd3fc');
        H.addSign(0.0, 3.60, -21.08, 3.8, 0.46, 0, 1, 'CIVIC GLASS ELEVATOR', 'DIRECT TO LIBRARY ROTUNDA (1F & 2F)', '#38bdf8');

        // Visitor & Staff Under-Block EV Parking Rows (`x = +6..+36` North Row & `x = -32..+32` Center Row!)
        const carColors = ['#38bdf8', '#e2e8f0', '#94a3b8', '#f59e0b', '#10b981', '#cbd5e1', '#6366f1'];
        const addParkRow = (xStart, count, zLine, zStop, zCar, occ, offset) => {
            const sw = 3.0;
            for (let i = 0; i <= count; i++) {
                H.addBox(xStart + i * sw, 0.328, zLine, 0.10, 0.012, 4.9, '#e2e8f0', false);
            }
            H.addBox(xStart + (count * sw) * 0.5, 0.32, zStop, count * sw, 0.13, 0.20, '#94a3b8', true);
            for (let k = 0; k < occ.length; k++) {
                const cx = xStart + (occ[k] + 0.5) * sw;
                H.addBox(cx, 0.46, zCar, 1.88, 0.68, 4.10, carColors[(offset + k) % carColors.length], true);
                H.addBox(cx, 1.14, zCar, 1.54, 0.44, 2.00, '#0f172a', true);
            }
        };
        addParkRow(  6.0, 10, -26.8, -28.9, -26.5, [0, 2, 5, 8], 0);
        addParkRow(-32.0, 10,  -4.0,  -1.8,  -4.3, [1, 4, 7, 9], 2);
        addParkRow(  4.0, 10,  -4.0,  -1.8,  -4.3, [0, 3, 6],    4);
        addParkRow(-32.0, 10,   5.2,   3.0,   5.5, [2, 5, 8],    1);
        addParkRow(  4.0, 10,   5.2,   3.0,   5.5, [1, 4, 9],    3);

        // Protected South Pedestrian Walkway & Drive-Through Markings (`z = +20.4` & `+26.4..+29.6`)
        H.addBox(0.0, 0.32, 28.00, 91.2, 0.12, 3.20, '#6c7788', true);
        H.addBox(0.0, 0.445, 26.48, 86.0, 0.012, 0.12, '#38bdf8', false, { emissive: '#0284c7', emissiveIntensity: 0.7 });
        for (let bx = -40; bx <= 40; bx += 8) H.addCyl(bx, 0.44, 26.62, 0.08, 0.88, '#f59e0b', true, {}, 10);
        for (let lx = -40; lx <= 40; lx += 8) H.addBox(lx, 0.330, 20.4, 3.6, 0.012, 0.22, '#38bdf8', false, { emissive: '#0284c7', emissiveIntensity: 0.6 });
        for (const cx of [-34.0, -14.0, 14.0, 34.0]) H.addBox(cx, 0.32, 26.1, 0.54, 4.44, 0.54, '#475569', true);

        H.addPointLight(-24, 4.1, -6, 0xfef3c7, 0.72, 34);
        H.addPointLight(  0, 4.1,  6, 0xe0f2fe, 0.75, 34);
        H.addPointLight( 24, 4.1, -6, 0xfef3c7, 0.72, 34);
    });
}

/**
 * Build the Signature Level 2 Grassy Ceremonial Promenade & Surrounding Emerald Park Buffer
 * framing the Central Library (`54 × 36 m` at `x = ±27, z = -25..+11`) inside the `92 × 60 m` block!
 */
export function buildCivicGrassyPromenadeZone(H) {
    H.withZone('civic_promenade', () => {
        // 1. CENTRAL GRASSY PARTERRE MEDIAN (`x = -2.1..+2.1, z = +13.6..+24.0`, flanked by twin `3.9 m` limestone walkways!)
        H.addBox(0.0, 5.00, 18.80, 4.20, 0.14, 10.40, '#16a34a', false);
        // Sculpted split boxwood parterre hedges cleanly clear of the 3 stone lantern plinths (`0` overlap!)
        H.addBox(0.0, 5.14, 16.40, 2.20, 0.18, 3.00, '#15803d', false);
        H.addBox(0.0, 5.14, 21.20, 2.20, 0.18, 3.00, '#15803d', false);
        for (const lz of [14.2, 18.8, 23.4]) {
            H.addBox(0.0, 5.14, lz, 1.00, 0.06, 1.00, '#e5ded0', false);
            H.addCyl(0.0, 5.20, lz, 0.12, 0.72, '#334155', false, {}, 10);
            H.addBox(0.0, 5.92, lz, 0.24, 0.22, 0.24, '#fde68a', false, { emissive: '#fbbf24', emissiveIntensity: 1.4 });
        }

        // 2. SURROUNDING EMERALD CIVIC PARK LAWNS (South Promenade flanks clear of `z = +11..+13.4` Portico + Side Park Strips!)
        for (const sx of [-1, 1]) {
            // Front Promenade Emerald Lawns (`|x| = 6.2..41.5, z = +13.6..+25.5`, clear of classical portico columns!)
            H.addBox(sx * 23.85, 5.00, 19.55, 35.3, 0.14, 11.9, '#16a34a', false);
            // West & East Side Park Buffer Strips (`|x| = 27.6..41.5, z = -25.5..+13.6`, flush to front lawn!)
            H.addBox(sx * 34.55, 5.00, -5.95, 13.9, 0.14, 39.1, '#16a34a', false);

            // Twin Tranquil Travertine Reflecting Pools on Front Park Lawns (`x = ±18.5, z = +19.5`)
            H.addBox(sx * 18.5, 5.14, 19.5, 11.4, 0.26, 6.2, '#e2e8f0', true);
            H.addBox(sx * 18.5, 5.40, 19.5, 10.6, 0.04, 5.4, '#0ea5e9', false, { emissive: '#0284c7', emissiveIntensity: 0.45 });

            // Ceremonial Allée of Shade Trees framing the Promenade & Side Park Strips!
            for (const [tx, tz] of [
                [8.4, 23.2], [8.4, 18.6], [8.4, 14.0],
                [29.5, 22.8], [37.5, 22.8], [37.5, 14.5],
                [35.0, 4.0], [35.0, -7.0], [35.0, -18.0]
            ]) {
                H.addCyl(sx * tx, 5.14, tz, 0.20, 2.6, '#5c4028', true, {}, 8);
                H.addCyl(sx * tx, 7.60, tz, 1.55, 1.9, '#15803d', false, {}, 10);
            }

            // Reading Benches & Warm Promenade Bollards tucked neatly along the twin limestone walkways (`|x| = 6.55`)
            for (const bz of [15.4, 21.8]) {
                H.addBox(sx * 6.55, 5.14, bz, 0.64, 0.48, 2.4, '#78350f', true);
            }
            for (const lz of [13.2, 18.6, 24.0]) {
                H.addCyl(sx * 6.02, 5.00, lz, 0.10, 1.12, '#334155', false, {}, 8);
                H.addBox(sx * 6.02, 6.12, lz, 0.20, 0.18, 0.20, '#fde68a', false, { emissive: '#fbbf24', emissiveIntensity: 1.4 });
            }
        }
    });
}
