/**
 * File: src/world/holodeck/courses/overwalkBlocks/overwalkAptGarage.js
 * Full 1:1 High-Capacity Under-Block Apartment Parking Garage (`92 × 60 m`, `4.44 m` Ceiling)
 *
 * Features:
 *  - 6 organized parking rows (`~112` marked resident & guest stalls) with concrete wheel stops,
 *    50+ parked EVs, curb-side EV charger pedestals, and dual Hoverbike Charging Docks
 *  - Unbroken 3.2 m wide Raised Central Curbed Pedestrian Boulevard (`z = -1.6..+1.6`) running
 *    straight from West Street Ped Exit -> West Elevators & Stairs -> East Elevators & Stairs -> East Exit
 *  - Two North-South Painted Zebra Crosswalk Corridors (`x = -14` & `x = +14`) giving safe, direct
 *    walking paths from every parking row onto the central boulevard and staircores
 *  - Dual Sealed Switchback Staircores (West `z = -6.30..-1.60` & East `z = +1.60..+6.30`) opening
 *    directly off the Central Pedestrian Boulevard with ZERO obstruction to boulevard or drive aisles
 */

function addSwitchbackCore(H, sideSign) {
    // sideSign = -1 (West Core: x = -32.00..-28.08, z = -6.30..-1.60, opens South +z onto Boulevard & Lobby)
    // sideSign = +1 (East Core: x = +28.08..+32.00, z = +1.60..+6.30, opens North -z onto Boulevard & East Wing)
    const s = sideSign;
    const xInner = s * 28.08;
    const xMid   = s * 30.00;
    const xOuter = s * 32.00;
    const xA     = s * 28.99; // Flight A (`w = 1.82`)
    const xB     = s * 31.04; // Flight B (`w = 1.92`)
    const zEntry = s * 1.60;  // Flush with Raised Central Pedestrian Boulevard edge!
    const zTurn  = s * 4.68;  // End of 11-step flight (`3.08 m` run)
    const zBack  = s * 6.30;  // Back of 1.62 m mid-landing (back shaft face at `±6.54`, clear of `±6.6` aisle!)
    const dir    = s;         // Flight A runs away from boulevard (`+s` in Z)

    // Flight A: 11 smooth `0.2127 m` risers (`y = 0.32 -> 2.66`)
    for (let i = 0; i < 11; i++) {
        const topY = 0.32 + (i + 1) * (2.34 / 11);
        H.addBox(xA, 0.32, zEntry + dir * (0.14 + i * 0.28), 1.82, topY - 0.32, 0.28, '#d6cfc2', true);
    }
    H.addGuardrailPath([
        [xInner - s * 0.065, 0.32, zEntry],
        [xInner - s * 0.065, 2.66, zTurn],
        [xInner - s * 0.065, 2.66, zBack]
    ], 2.66, 0.98, true);

    // Solid Mid-Landing (`zTurn..zBack`) + Solid Masonry Base + Sealed Concrete Shaft Walls (`INT-02`)
    const zMidLand = (zTurn + zBack) * 0.5;
    H.addBox(s * 30.04, 2.42, zMidLand, 3.92, 0.24, 1.62, '#e5ded0', true);
    H.addBox(s * 30.04, 0.32, zMidLand, 3.88, 2.10, 1.58, '#64748b', true);
    H.addBox(s * 30.04, 0.32, zBack + dir * 0.12, 4.24, 4.44, 0.24, '#64748b', true);
    H.addBox(xOuter + s * 0.12, 0.32, (zEntry + zBack) * 0.5, 0.24, 4.44, 4.70, '#64748b', true);

    // Center Divider Wall (`y = 0.32..5.00`) + Flight B (`y = 2.66 -> 5.00`) + Solid Concrete Base & End Face
    const zFltMid = (zEntry + zTurn) * 0.5;
    H.addBox(xMid, 0.32, zFltMid, 0.16, 4.68, 3.08, '#64748b', true);
    H.addBox(xB, 0.32, zFltMid, 1.92, 2.10, 3.08, '#64748b', true);
    H.addBox(xB, 2.42, zEntry - dir * 0.06, 1.92, 2.34, 0.12, '#64748b', true);
    for (let i = 0; i < 11; i++) {
        const topY = 2.66 + (i + 1) * (2.34 / 11);
        H.addBox(xB, 2.42, zTurn - dir * (0.14 + i * 0.28), 1.92, topY - 2.42, 0.28, '#d6cfc2', true);
    }

    // Twin Glass Panoramic Elevator Shafts flanking the Raised Pedestrian Boulevard (`x = s * 35.0, z = ±3.8`)
    for (const sz of [-1, 1]) {
        const ez = sz * 3.8;
        const doorZ = sz * 2.66;
        H.addBox(s * 35.0, 0.32, ez, 2.4, 4.44, 2.2, '#1e293b', true);
        H.addGlass(s * 35.0, 0.32, doorZ, 1.50, 2.60, 0.08, false, '#7dd3fc');
        H.addBox(s * 35.0, 3.10, doorZ - sz * 0.02, 1.24, 0.34, 0.08, '#0f172a', false);
        H.addBox(s * 35.0, 3.22, doorZ - sz * 0.06, 0.84, 0.14, 0.04, '#34d399', false, { emissive: '#10b981', emissiveIntensity: 1.5 });
    }
    const coreName = s < 0 ? 'WEST LOBBY STAIRS & ELEVATORS' : 'EAST WING STAIRS & ELEVATORS';
    const coreSub  = s < 0 ? 'DIRECT TO 5-STAR LOBBY & WEST SUITES' : 'DIRECT TO CAFÉ BISTRO & EAST SUITES';
    H.addSign(s * 30.0, 4.18, zEntry - dir * 0.18, 5.4, 0.56, 0, -dir, coreName, coreSub, '#34d399');
}

export function buildAptGarageShell(H, { skipSigns = false, addPortalBacking = false } = {}) {
    // Structural Floor Slab & Exterior Retaining Shell (`92 × 60 m`, `4.44 m` headroom)
    H.addBox(0, 0.00, 0, 92.0, 0.32, 60.0, '#334155', true);
    H.addBox(0, 0.32, -29.8, 92.0, 4.44, 0.40, '#64748b', true);
    H.addBox(0, 0.32,  29.8, 92.0, 4.44, 0.40, '#64748b', true);
    // West Retaining Wall (`x = -45.8`, trimmed strictly to `z = -29.60..+29.60` for flush zero-overlap corners!):
    // Vehicle Entry (`z = +6.7..+12.5`, center `+9.6`) & Ped Exit (`z = -1.8..+1.8`)
    H.addBox(-45.8, 0.32, -15.70, 0.40, 4.44, 27.8, '#64748b', true);
    H.addBox(-45.8, 0.32,   4.25, 0.40, 4.44,  4.9, '#64748b', true);
    H.addBox(-45.8, 0.32,  21.05, 0.40, 4.44, 17.1, '#64748b', true);
    H.addBox(-45.8, 4.10,   9.60, 0.40, 0.66,  5.8, '#475569', true);
    H.addBox(-45.8, 3.00,   0.00, 0.40, 1.76,  3.6, '#475569', true);
    // East Retaining Wall (`x = +45.8`, trimmed strictly to `z = -29.60..+29.60` for flush zero-overlap corners!):
    // Vehicle Exit (`z = -12.5..-6.7`, center `-9.6`) & Ped Exit (`z = -1.8..+1.8`)
    H.addBox( 45.8, 0.32, -21.05, 0.40, 4.44, 17.1, '#64748b', true);
    H.addBox( 45.8, 0.32,  -4.25, 0.40, 4.44,  4.9, '#64748b', true);
    H.addBox( 45.8, 0.32,  15.70, 0.40, 4.44, 27.8, '#64748b', true);
    H.addBox( 45.8, 4.10,  -9.60, 0.40, 0.66,  5.8, '#475569', true);
    H.addBox( 45.8, 3.00,   0.00, 0.40, 1.76,  3.6, '#475569', true);

    for (let px = -40; px <= 40; px += 10) {
        H.addBox(px, 0.32, -30.06, 0.44, 4.44, 0.14, '#475569', false);
        H.addBox(px, 0.32,  30.06, 0.44, 4.44, 0.14, '#475569', false);
    }
    if (addPortalBacking) {
        H.addBox(-44.6, 0.32,  4.8, 0.20, 4.40, 18.0, '#111827', false);
        H.addBox( 44.6, 0.32, -4.8, 0.20, 4.40, 18.0, '#111827', false);
    }
    if (!skipSigns) {
        H.addSign(-46.12, 4.44,  9.6, 6.4, 0.58, -1, 0, 'RESIDENT GARAGE ENTRY • 112 STALLS', '6 PARKING ROWS • DUAL ELEVATOR CORES', '#f59e0b');
        H.addSign(-46.12, 3.40,  0.0, 4.4, 0.52, -1, 0, 'CENTRAL PEDESTRIAN BOULEVARD', 'WALK DIRECTLY TO STAIRS & ELEVATORS', '#34d399');
        H.addSign( 46.12, 4.44, -9.6, 5.8, 0.58,  1, 0, 'RESIDENT GARAGE EXIT', 'DRIVE-THROUGH UNDER-BLOCK LOOP', '#f59e0b');
        H.addSign( 46.12, 3.40,  0.0, 4.4, 0.52,  1, 0, 'EAST PEDESTRIAN EXIT', 'TO LEVEL 1 SIDEWALK & OVERWALK', '#34d399');
    }
}

export function buildAptGarageInterior(H) {
    H.withZone('garage_interior', () => {
    // 1. Bright Overhead LED Strip Grid along all 4 drive aisles + Central Pedestrian Boulevard
    for (const lz of [-21.0, -9.6, 0.0, 9.6, 21.0]) {
        H.addBox(0, 4.70, lz, 82.0, 0.06, 0.24, '#e0f2fe', false, { emissive: '#bae6fd', emissiveIntensity: 1.15 });
    }

    // 2. UNBROKEN 3.2 m WIDE RAISED CENTRAL PEDESTRIAN BOULEVARD (`z = -1.6..+1.6`, `y = 0.32..0.46`)
    //    Runs continuously through BOTH Elevator/Stair Vestibules (`x = -37.2..+37.2`), with flush
    //    painted white zebra crossings across the West (`x = -39.4`) and East (`x = +39.4`) cross-drive aisles!
    H.addBox(-43.6, 0.32, 0.0,  4.0, 0.14, 3.2, '#6c7788', true); // West Street Ped Threshold (`-45.6..-41.6`)
    H.addBox(  0.0, 0.32, 0.0, 74.4, 0.14, 3.2, '#6c7788', true); // Continuous Central Boulevard (`-37.2..+37.2`)
    H.addBox( 43.6, 0.32, 0.0,  4.0, 0.14, 3.2, '#6c7788', true); // East Street Ped Threshold (`+41.6..+45.6`)
    // Glowing emerald guidance edge strips along the Central Pedestrian Boulevard (clear of stair entries!)
    H.addBox( 3.0, 0.465, -1.52, 62.0, 0.012, 0.08, '#34d399', false, { emissive: '#10b981', emissiveIntensity: 0.7 });
    H.addBox(-3.0, 0.465,  1.52, 62.0, 0.012, 0.08, '#34d399', false, { emissive: '#10b981', emissiveIntensity: 0.7 });
    // Protective yellow steel safety bollards flanking the boulevard (clear of crosswalks & stair entries!)
    for (const bx of [-24, -18, -8, 0, 8, 18, 24]) {
        for (const bz of [-1.42, 1.42]) {
            H.addCyl(bx, 0.46, bz, 0.08, 0.85, '#f59e0b', true, {}, 10);
        }
    }

    // 3. TWO FULL NORTH-SOUTH ZEBRA PEDESTRIAN CROSSWALK CORRIDORS (`x = -14.0` & `x = +14.0`)
    //    AND West/East drive-lane crosswalks (`x = -39.4` & `x = +39.4`)
    for (const cx of [-14.0, 14.0]) {
        for (const [z0, z1] of [[-24.0, -18.2], [-12.4, -6.8], [6.8, 12.4], [18.2, 24.0]]) {
            for (let z = z0 + 0.4; z <= z1 - 0.4; z += 0.85) {
                H.addBox(cx, 0.330, z, 2.2, 0.012, 0.36, '#f8fafc', false);
            }
        }
        // Safe painted walkways cutting cleanly through the Mid-North & Mid-South parking islands!
        H.addBox(cx, 0.328, -15.3, 2.6, 0.014, 5.4, '#7d8a99', false);
        H.addBox(cx, 0.328,  15.3, 2.6, 0.014, 5.4, '#7d8a99', false);
        H.addBox(cx, 0.328,  -4.1, 2.6, 0.014, 5.0, '#7d8a99', false);
        H.addBox(cx, 0.328,   4.1, 2.6, 0.014, 5.0, '#7d8a99', false);
    }
    for (const cx of [-39.4, 39.4]) {
        for (let z = -1.2; z <= 1.21; z += 0.60) {
            H.addBox(cx, 0.330, z, 3.6, 0.012, 0.28, '#f8fafc', false);
        }
    }

    // 4. STRUCTURAL COLUMNS STRICTLY ON PAINTED STALL DIVIDER LINES (`-26, -6, +6, +26`)
    for (const cx of [-26.0, -6.0, 6.0, 26.0]) {
        for (const cz of [-15.3, 15.3]) {
            H.addBox(cx, 0.32, cz, 0.56, 4.44, 0.56, '#64748b', true);
            H.addBox(cx, 1.45, cz, 0.60, 0.24, 0.60, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 0.45 });
        }
    }

    // 5. SIX HIGH-CAPACITY PARKING ROWS (`112` MARKED STALLS + `54` PARKED RESIDENT EVs!)
    const carPalette = ['#38bdf8', '#e2e8f0', '#f59e0b', '#94a3b8', '#ef4444', '#10b981', '#6366f1', '#cbd5e1'];
    let carIdx = 0;
    const addParkingRow = (xSegments, zCenter, depth, zWheelStop, carFillMask) => {
        for (const [xStart, xEnd] of xSegments) {
            const stallW = 3.0;
            const count = Math.floor((xEnd - xStart) / stallW);
            for (let i = 0; i <= count; i++) {
                const lx = xStart + i * stallW;
                H.addBox(lx, 0.328, zCenter, 0.10, 0.012, depth, '#e2e8f0', false);
            }
            H.addBox((xStart + xStart + count * stallW) * 0.5, 0.32, zWheelStop, count * stallW, 0.13, 0.20, '#94a3b8', true);
            for (let i = 0; i < count; i++) {
                if ((i + carIdx) % carFillMask === 0) {
                    const cx = xStart + (i + 0.5) * stallW;
                    const col = carPalette[carIdx % carPalette.length];
                    H.addBox(cx, 0.46, zCenter, 1.88, 0.68, 4.15, col, true);
                    H.addBox(cx, 1.14, zCenter, 1.54, 0.46, 2.05, '#0f172a', false);
                }
                carIdx++;
            }
        }
    };

    // Row 1 (North Wall) & Row 6 (South Wall) — 48 stalls!
    addParkingRow([[-36.0, 36.0]], -26.8, 5.2, -29.0, 2);
    addParkingRow([[-36.0, 36.0]],  26.8, 5.2,  29.0, 2);

    // Row 2 (Mid-North) & Row 5 (Mid-South) — 40 stalls, cleanly split around `x = ±14.0` Crosswalks!
    const midSegs = [[-35.0, -17.0], [-12.0, 12.0], [17.0, 35.0]];
    addParkingRow(midSegs, -15.3, 5.4, -12.8, 2);
    addParkingRow(midSegs,  15.3, 5.4,  12.8, 2);

    // Row 3 (Center-North) & Row 4 (Center-South) — 28 stalls right along the Central Boulevard!
    const centerSegs = [[-25.0, -16.0], [-12.0, 12.0], [16.0, 25.0]];
    addParkingRow(centerSegs, -4.1, 4.9, -1.85, 2);
    addParkingRow(centerSegs,  4.1, 4.9,  1.85, 2);

    // Curb-Side EV Charger Pedestals along Boulevard Edges (clear of the `2.5 m` walking spine!)
    for (const ex of [-20.5, -6.0, 6.0, 20.5]) {
        for (const ez of [-1.32, 1.32]) {
            H.addBox(ex, 0.46, ez, 0.30, 1.38, 0.30, '#0f172a', true);
            H.addBox(ex, 1.40, ez, 0.34, 0.20, 0.34, '#34d399', false, { emissive: '#10b981', emissiveIntensity: 1.3 });
        }
    }
    // Dedicated Hoverbike Charging Docks (`x = +41.8, z = ±15.3`)
    for (const sz of [-1, 1]) {
        H.addBox(41.8, 0.325, sz * 15.3, 5.2, 0.02, 5.6, '#1e3a5f', false);
        for (const dz of [-1.8, 0.0, 1.8]) {
            H.addBox(41.8, 0.72, sz * 15.3 + dz, 2.0, 0.42, 0.68, '#f59e0b', true);
        }
    }

    // 6. DUAL SEALED ELEVATOR & SWITCHBACK STAIR CORES (WEST + EAST, OPENING RIGHT ONTO BOULEVARD!)
    addSwitchbackCore(H, -1);
    addSwitchbackCore(H,  1);

    H.addPointLight(-26.0, 4.0, 0.0, 0xfef3c7, 0.78, 34);
    H.addPointLight(  0.0, 4.0, 0.0, 0xe0f2fe, 0.75, 34);
    H.addPointLight( 26.0, 4.0, 0.0, 0xfef3c7, 0.78, 34);
    });
}

export function buildAptUnderBlockGarage(H) {
    buildAptGarageShell(H);
    buildAptGarageInterior(H);
}
