/**
 * Procedural Walk-In Facility Interiors:
 *  - Maglev Station ('maglev_station'): Ground ticket concourse, sliding glass entrances,
 *    glass elevator + switchback staircase rising safely up to dual 7.2 m elevated boarding platforms
 *    right beside the parked 3-car Maglev train.
 *  - Farm Agri-Barn ('farm_barn'): Double barn doors, crop crates, hay bales, sorting conveyor,
 *    compact electric farm tractor, and walkable stairs up to the timber hayloft.
 *  - Farm Hydroponic Greenhouse ('farm_greenhouse'): Translucent glass shell, sliding airlock doors,
 *    4 multi-tier hydroponic grow racks, glowing magenta LED grow lights, nutrient tanks & control desk.
 *  - Distribution Center Warehouse ('dc_warehouse'): 4 loading dock bays, tall pallet racking aisles,
 *    electric forklifts, personnel entrance + rear fire exit, and an elevated dispatch mezzanine & stairs.
 */

import * as THREE from 'three';
import { mulberry } from '../../math.js';
import { createInteriorBuilder, PRODUCT_COLORS } from './builder.js';
import { attachDCInteriorOps } from '../../logistics/dcOps.js';
import { attachDCForklifts } from '../../vehicles/forklift.js';

/* ============================================================================
 * 1. MAGLEV TRANSIT STATION (Concourse -> Elevator / Stairs -> 7.2m Platforms)
 * ============================================================================ */
export function buildMaglevStationInterior(target) {
    const B = createInteriorBuilder(target, 1);
    const hw = target.w / 2;   // 13 m (26 m long concourse hall)
    const hd = target.d / 2;   // 7 m  (14 m wide across track)
    const hallH = 5.5;
    const yG = 0.10;
    const yPlat = 7.20;        // matches the 7.2 m elevated Maglev guideway deck!
    const platHW = 22.0;       // 44 m long elevated platforms flanking the 3-car train

    // ---------- GROUND CONCOURSE FLOOR ----------
    B.addFloorSlab(0, yG, 0, target.w, target.d, 'tile', 0.30, true);

    // Concourse ceiling ONLY over the left/center area (x: -13 .. +2.0) so the right stairwell has full headroom!
    B.addFloorSlab((-hw + 2.0) / 2, hallH, 0, hw + 2.0, target.d, '#dbe3ec', 0.24, true);

    // Perimeter Concourse Walls with panoramic glass & sliding entrances on BOTH plaza sides
    const sideOps = [
        { uCenter: -2.0, width: 3.4, yBottom: 0, yTop: 2.85, glass: false },
        { uCenter: -8.5, width: 5.5, yBottom: 0.7, yTop: 3.8, glass: true },
        { uCenter: 6.5, width: 8.5, yBottom: 0.7, yTop: 3.8, glass: true }
    ];
    const endOps = [
        { uCenter: 0, width: 8.0, yBottom: 0.8, yTop: 3.8, glass: true }
    ];
    B.addWallX(-hw, hw, -hd + 0.14, yG, hallH, 0.26, '#cbd5e1', sideOps);
    B.addWallX(-hw, hw, hd - 0.14, yG, hallH, 0.26, '#cbd5e1', sideOps);
    B.addWallZ(-hd, hd, -hw + 0.14, yG, hallH, 0.26, '#cbd5e1', endOps);
    B.addWallZ(-hd, hd, hw - 0.14, yG, hallH, 0.26, '#cbd5e1', endOps);

    // Sliding Automatic Glass Entrances (Highway Side & Far Plaza Side)
    B.addDoor({
        ux: -2.0, y0: yG, uz: -hd + 0.14, width: 3.4, height: 2.8, alongX: true,
        label: 'Station Entrance (Highway Side)', isSliding: true, isExterior: true
    });
    B.addDoor({
        ux: -2.0, y0: yG, uz: hd - 0.14, width: 3.4, height: 2.8, alongX: true,
        label: 'Station Entrance (Plaza Side)', isSliding: true, isExterior: true
    });

    // Ticket Kiosks, Departure Display & Concourse Benches
    for (const kx of [-5.2, -3.6]) {
        B.addBox(kx, yG, 0, 0.85, 1.85, 0.75, '#1e293b', true);
        B.addBox(kx, yG + 1.15, -0.40, 0.62, 0.52, 0.08, '#38bdf8', false);
        B.addBox(kx, yG + 1.15, 0.40, 0.62, 0.52, 0.08, '#38bdf8', false);
    }
    B.addBox(-0.6, yG + 3.2, 0, 3.6, 1.1, 0.25, '#0f172a', false);
    B.addBox(-0.6, yG + 3.2, -0.15, 3.3, 0.85, 0.06, '#38bdf8', false);
    B.addBox(-0.6, yG + 3.2, 0.15, 3.3, 0.85, 0.06, '#38bdf8', false);
    B.addBox(-6.8, yG, 4.4, 3.2, 0.48, 0.8, '#64748b', true);
    B.addBox(-6.8, yG, -4.4, 3.2, 0.48, 0.8, '#64748b', true);
    B.addPlant(-11.4, yG, 5.2);
    B.addPlant(-11.4, yG, -5.2);

    // ---------- GLASS STATION ELEVATOR (Concourse y=0.10 <-> Boarding Platform y=7.20) ----------
    const elevUX = -9.6;
    const elevUZ = -4.6;
    // Glass-framed elevator shaft spanning from ground concourse up above the boarding platform
    B.addWallZ(elevUZ - 1.5, elevUZ + 1.5, elevUX - 1.5, yG, yPlat + 3.2 - yG, 0.18, '#334155', [
        { uCenter: elevUZ, width: 2.2, yBottom: 0.4, yTop: yPlat + 2.6 - yG, glass: true }
    ]);
    B.addWallX(elevUX - 1.5, elevUX + 1.5, elevUZ - 1.5, yG, yPlat + 3.2 - yG, 0.18, '#334155', [
        { uCenter: elevUX, width: 2.2, yBottom: 0.4, yTop: yPlat + 2.6 - yG, glass: true }
    ]);
    // Open to concourse & platform on the +x side (elevUX + 1.5)
    B.addWallX(elevUX - 1.5, elevUX + 1.5, elevUZ + 1.5, yG, yPlat + 3.2 - yG, 0.18, '#334155', [
        { uCenter: elevUX, width: 2.2, yBottom: 0.4, yTop: yPlat + 2.6 - yG, glass: true }
    ]);
    B.addBox(elevUX + 1.55, yG + 2.6, elevUZ, 0.18, 0.25, 0.9, '#38bdf8', false);
    B.addBox(elevUX + 1.55, yPlat + 2.6, elevUZ, 0.18, 0.25, 0.9, '#38bdf8', false);

    // ---------- WALKABLE SWITCHBACK STAIRCASE (Concourse y=0.10 -> Mid y=3.65 -> Platform y=7.20) ----------
    // Lower flight: z = +4.8 (outside the -3.25..+3.25 guideway deck), rising +x from 2.4 -> 10.6
    const yMid = (yG + yPlat) / 2; // 3.65 m
    B.addStaircaseX(2.4, 10.6, 4.8, yG, yMid, 2.2, '#64748b', -1);
    // Wide mid-landing at x = 10.6 .. 12.6, z = -6.5 .. +6.5 (y = 3.65, passes cleanly 2.35 m under guideway!)
    B.addFloorSlab(11.6, yMid, 0, 2.1, 13.0, 'concrete', 0.22, true);
    // Upper flight: z = -4.8 (outside the -3.25..+3.25 guideway deck), rising -x from 10.6 -> 2.4 right onto the 7.20 m platform!
    B.addStaircaseX(10.6, 2.4, -4.8, yMid, yPlat, 2.2, '#64748b', 1);

    // ---------- ELEVATED BOARDING PLATFORMS (y = 7.20 m, right beside the 3.35 m wide Maglev train!) ----------
    // Highway-side Main Boarding Platform (uz: -6.8 .. -1.95), with clean cutout over the upper stair flight (x: 2.4..12.6, z: -6.0..-3.6)
    // Left half of -z platform (x: -22 .. +2.4, includes elevator exit & main waiting zone)
    B.addFloorSlab((-platHW + 2.4) / 2, yPlat, -4.38, platHW + 2.4, 4.85, 'concrete', 0.24, true);
    // Right extension of -z platform past the stairs (x: +12.6 .. +22.0)
    B.addFloorSlab((12.6 + platHW) / 2, yPlat, -4.38, platHW - 12.6, 4.85, 'concrete', 0.24, true);
    // Narrow track-edge walkway connecting along the guideway edge past the stairs (x: +2.4 .. +12.6, z: -3.55 .. -1.95)
    B.addFloorSlab(7.5, yPlat, -2.75, 10.2, 1.6, 'concrete', 0.24, true);

    // Far-side Boarding Platform (uz: +1.95 .. +6.8, full 44 m length — accessible via the deck or elevator side)
    B.addFloorSlab(0, yPlat, 4.38, platHW * 2, 4.85, 'concrete', 0.24, true);

    // Yellow Tactile Safety Strips along both platform track edges
    B.addBox(0, yPlat + 0.01, -2.15, platHW * 2, 0.04, 0.35, '#facc15', false);
    B.addBox(0, yPlat + 0.01, 2.15, platHW * 2, 0.04, 0.35, '#facc15', false);

    // Outer Safety Glass Balustrades along both elevated platforms (keep players from falling off!)
    for (const sz of [-6.72, 6.72]) {
        B.addGlass(0, yPlat, sz, platHW * 2, 1.15, 0.10, true);
        B.addBox(0, yPlat + 1.12, sz, platHW * 2, 0.08, 0.12, '#334155', false, true);
    }
    // End-of-platform safety railings
    for (const sx of [-platHW + 0.08, platHW - 0.08]) {
        B.addBox(sx, yPlat, -4.38, 0.12, 1.15, 4.85, '#334155', true, true);
        B.addBox(sx, yPlat, 4.38, 0.12, 1.15, 4.85, '#334155', true, true);
    }
    // Railings around the upper stair opening on the -z platform
    B.addBox(7.5, yPlat, -3.60, 10.2, 1.0, 0.10, '#334155', true, true);
    B.addBox(12.6, yPlat, -4.80, 0.10, 1.0, 2.4, '#334155', true, true);

    // Platform waiting benches & overhead digital train arrival boards
    for (const bx of [-16, -4, 16]) {
        B.addBox(bx, yPlat, -5.85, 3.0, 0.48, 0.72, '#475569', true);
        B.addBox(bx, yPlat, 5.85, 3.0, 0.48, 0.72, '#475569', true);
    }
    for (const lx of [-15, 0, 15]) {
        B.addLightPanel(lx, 11.75, -4.2, 3.5, 1.0);
        B.addLightPanel(lx, 11.75, 4.2, 3.5, 1.0);
    }
    B.addLightPanel(-4, hallH - 0.25, 0, 3.0, 2.0);
    B.addLightPanel(7, yMid + 2.8, 0, 2.0, 2.0);

    const [elX, elZ] = B.toLocal(elevUX, elevUZ);
    return {
        compiled: B.buildGroup(),
        elevator: {
            lx: elX, lz: elZ,
            halfW: 1.5, halfD: 1.5,
            maxFloor: 1,
            floorH: yPlat - yG,
            baseY: yG,
            floorLabels: ['Concourse', 'Maglev Platform']
        },
        stairwell: null,
        mirror: 1,
        activeFloor: 0
    };
}

/* ============================================================================
 * 2. FARM AGRI-BARN (Hayloft, Harvest Crates, Sorting Belt, Electric Tractor)
 * ============================================================================ */
export function buildFarmBarnInterior(target) {
    const rnd = mulberry((target.seed || 17) * 53 + 7);
    const B = createInteriorBuilder(target, 1);
    const hw = target.w / 2; // 14 m
    const hd = target.d / 2; // 9 m
    const h = target.h;      // 12 m
    const y0 = 0.25;
    const loftY = 4.45;

    // Concrete barn floor & roof ceiling
    B.addFloorSlab(0, y0, 0, target.w, target.d, 'concrete', 0.30, true);
    B.addFloorSlab(0, y0 + h, 0, target.w + 1.6, target.d + 1.6, '#e2e8f0', 0.45, true);

    // Classic Red Timber Exterior Walls
    B.addWallX(-hw, hw, hd - 0.16, y0, h, 0.32, '#b91c1c', [
        { uCenter: 0, width: 4.4, yBottom: 0, yTop: 3.6, glass: false },
        { uCenter: -8.5, width: 2.6, yBottom: 5.5, yTop: 7.4, glass: true },
        { uCenter: 8.5, width: 2.6, yBottom: 5.5, yTop: 7.4, glass: true }
    ]);
    B.addWallX(-hw, hw, -hd + 0.16, y0, h, 0.32, '#b91c1c', [
        { uCenter: 0, width: 1.8, yBottom: 0, yTop: 2.45, glass: false }
    ]);
    B.addWallZ(-hd, hd, -hw + 0.16, y0, h, 0.32, '#b91c1c', [
        { uCenter: -3.5, width: 2.6, yBottom: 1.4, yTop: 3.0, glass: true },
        { uCenter: 3.5, width: 2.6, yBottom: 1.4, yTop: 3.0, glass: true }
    ]);
    B.addWallZ(-hd, hd, hw - 0.16, y0, h, 0.32, '#b91c1c', [
        { uCenter: -3.5, width: 2.6, yBottom: 1.4, yTop: 3.0, glass: true },
        { uCenter: 3.5, width: 2.6, yBottom: 1.4, yTop: 3.0, glass: true }
    ]);

    // Front Wide Double Barn Doors & Rear Personnel Door
    B.addDoor({
        ux: 0, y0, uz: hd - 0.16, width: 4.4, height: 3.55, alongX: true,
        label: 'Barn Main Doors', color: '#7c2d12', isSliding: true, isExterior: true
    });
    B.addDoor({
        ux: 0, y0, uz: -hd + 0.16, width: 1.8, height: 2.4, alongX: true,
        label: 'Barn Rear Exit', isFireExit: true, isExterior: true
    });

    // Exposed Timber Support Beams & Roof Trusses
    for (const bx of [-8, 0, 8]) {
        B.addBox(bx, y0 + h - 1.2, 0, 0.36, 0.45, target.d - 0.6, '#78502e', false);
    }

    // Left Side: Stacked Golden Hay Bales & Crop Harvest Crates
    const crateColors = ['#65a30d', '#ca8a04', '#dc2626', '#16a34a'];
    const cropCol = crateColors[(target.cropIdx || 0) % crateColors.length];
    for (let k = 0; k < 4; k++) {
        const hx = -11.4 + k * 1.9;
        B.addBox(hx, y0, -5.8, 1.65, 1.15, 2.2, '#ca8a04', true);
        if (k < 3) B.addBox(hx + 0.8, y0 + 1.15, -5.8, 1.65, 1.15, 2.2, '#eab308', true);
    }
    for (let k = 0; k < 3; k++) {
        B.addBox(-10.8 + k * 2.3, y0, 2.5, 1.7, 1.2, 1.7, '#92400e', true);
        B.addBox(-10.8 + k * 2.3, y0 + 1.2, 2.5, 1.5, 0.22, 1.5, cropCol, false);
    }

    // Center-Right: Crop Sorting Conveyor Belt & Packing Station
    B.addBox(4.8, y0, -1.2, 7.6, 0.92, 1.45, '#475569', true, true);
    B.addBox(4.8, y0 + 0.92, -1.2, 7.4, 0.08, 1.15, '#1e293b', false);
    for (let cx = 2.0; cx <= 7.5; cx += 1.8) {
        B.addBox(cx, y0 + 1.0, -1.2, 0.85, 0.52, 0.85, cropCol, false);
    }

    // Compact Parked Electric Farm Tractor (Right-Front bay)
    B.addBox(8.6, y0 + 0.55, 4.2, 3.2, 1.1, 1.6, '#15803d', true);
    B.addBox(7.8, y0 + 1.65, 4.2, 1.4, 1.2, 1.4, '#1e293b', true);
    // Timber Hayloft Mezzanine along the rear wall + Support Posts + Walkable Wooden Staircase!
    B.addFloorSlab(-4.2, loftY, -5.8, 19.2, 6.0, 'wood', 0.24, true);
    // Sturdy timber support posts holding up the hayloft front edge
    for (const px of [-13.4, -4.2, 5.1]) {
        B.addBox(px, y0, -2.95, 0.32, loftY - y0 - 0.24, 0.32, '#78502e', true);
    }
    B.addBox(-4.2, loftY, -2.85, 19.2, 1.0, 0.12, '#78502e', true); // loft safety railing
    // Starts on barn floor at ux = 12.2 and climbs cleanly UP right onto the hayloft landing at ux = 5.4!
    B.addStaircaseX(12.2, 5.4, -5.8, y0, loftY, 2.0, '#78502e', 1);
    for (let k = 0; k < 4; k++) {
        B.addBox(-11.0 + k * 2.8 + (rnd() - 0.5) * 0.4, loftY, -6.4, 1.7, 1.15, 2.1, '#ca8a04', true);
    }

    // Warm Hanging Barn Lights
    for (const lx of [-7, 0, 7]) {
        B.addLightPanel(lx, y0 + h - 0.8, 0, 1.8, 1.8);
    }

    return { compiled: B.buildGroup(), elevator: null, stairwell: null, mirror: 1, activeFloor: 0 };
}

/* ============================================================================
 * 3. FARM HYDROPONIC GREENHOUSE (Glass Shell, 4 Multi-Tier Grow Racks, Grow Lights)
 * ============================================================================ */
export function buildGreenhouseInterior(target) {
    const B = createInteriorBuilder(target, 1);
    const hw = target.w / 2; // 22 m
    const hd = target.d / 2; // 10 m
    const h = target.h;      // 6.5 m
    const y0 = 0.25;

    // Clean concrete aisle floor & translucent glass skylight roof
    B.addFloorSlab(0, y0, 0, target.w, target.d, 'concrete', 0.28, true);
    B.addGlass(0, y0 + h - 0.16, 0, target.w, 0.18, target.d, true);

    // Steel structural frames + floor-to-ceiling glass walls
    B.addWallX(-hw, hw, hd - 0.14, y0, h, 0.24, '#64748b', [
        { uCenter: 0, width: 3.4, yBottom: 0, yTop: 2.85, glass: false },
        { uCenter: -12.0, width: 17.0, yBottom: 0.9, yTop: h - 0.4, glass: true },
        { uCenter: 12.0, width: 17.0, yBottom: 0.9, yTop: h - 0.4, glass: true }
    ]);
    B.addWallX(-hw, hw, -hd + 0.14, y0, h, 0.24, '#64748b', [
        { uCenter: 0, width: 2.2, yBottom: 0, yTop: 2.6, glass: false },
        { uCenter: -12.0, width: 17.0, yBottom: 0.9, yTop: h - 0.4, glass: true },
        { uCenter: 12.0, width: 17.0, yBottom: 0.9, yTop: h - 0.4, glass: true }
    ]);
    B.addWallZ(-hd, hd, -hw + 0.14, y0, h, 0.24, '#64748b', [
        { uCenter: 0, width: 16.0, yBottom: 0.9, yTop: h - 0.4, glass: true }
    ]);
    B.addWallZ(-hd, hd, hw - 0.14, y0, h, 0.24, '#64748b', [
        { uCenter: 0, width: 16.0, yBottom: 0.9, yTop: h - 0.4, glass: true }
    ]);

    // Sliding Climate-Control Airlock Doors (Front & Rear)
    B.addDoor({
        ux: 0, y0, uz: hd - 0.14, width: 3.4, height: 2.8, alongX: true,
        label: 'Greenhouse Airlock', isSliding: true, isExterior: true
    });
    B.addDoor({
        ux: 0, y0, uz: -hd + 0.14, width: 2.2, height: 2.55, alongX: true,
        label: 'Greenhouse Rear Exit', isFireExit: true, isExterior: true
    });

    // 4 Long Multi-Tier Hydroponic Grow Racks (2 Left Wing, 2 Right Wing) with Magenta Grow-Light Bars!
    const leafCols = ['#4d7c0f', '#65a30d', '#16a34a', '#84cc16'];
    const leafCol = leafCols[(target.cropIdx || 0) % leafCols.length];
    for (const side of [-1, 1]) {
        for (const rz of [-4.6, 4.4]) {
            const rx = side * 11.4;
            const rackLen = 15.2;
            // Steel rack uprights
            for (const px of [-rackLen / 2, 0, rackLen / 2]) {
                B.addBox(rx + px, y0, rz - 0.85, 0.14, 3.2, 0.14, '#94a3b8', false, true);
                B.addBox(rx + px, y0, rz + 0.85, 0.14, 3.2, 0.14, '#94a3b8', false, true);
            }
            // 3 vertical hydroponic trays filled with leafy crops
            for (let tier = 0; tier < 3; tier++) {
                const ty = y0 + 0.55 + tier * 1.05;
                B.addBox(rx, ty, rz, rackLen, 0.22, 1.85, '#e2e8f0', tier === 0, true);
                B.addBox(rx, ty + 0.22, rz, rackLen - 0.3, 0.34, 1.62, leafCol, false);
            }
            // Glowing magenta/pink horticultural LED grow-light bar above each rack!
            B.addLightPanel(rx, y0 + 4.1, rz, rackLen - 0.8, 0.45, true);
        }
    }

    // Stainless Hydroponic Nutrient Water Tanks & Irrigation Control Desk
    for (const tz of [-6.8, -4.4]) {
        B.addCyl(-20.0, y0, tz, 0.95, 3.4, '#cbd5e1', true);
    }
    B.addOfficeDesk(2.6, y0, hd - 2.6, -1); // climate monitoring desk

    // Overhead white aisle lights
    for (const lx of [-10, 0, 10]) {
        B.addLightPanel(lx, y0 + h - 0.45, 0, 2.2, 1.2);
    }

    return { compiled: B.buildGroup(), elevator: null, stairwell: null, mirror: 1, activeFloor: 0 };
}

/* ============================================================================
 * 4. EXPANDED DISTRIBUTION CENTER WAREHOUSE
 *    (Raised +1.22 m Flush Dock Floor, 6 Active Roll-Up Dock Doors, Walk-In Paperwork Office
 *     with Animated Logistics Clerk NPC & Live BOL Terminal, 4 Rack Aisles, Forklifts & Mezzanine)
 * ============================================================================ */
function createClerkNPC() {
    const g = new THREE.Group();
    const vestMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.7 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.75 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85 });
    const skinMat = new THREE.MeshStandardMaterial({ color: '#e5b899', roughness: 0.65 });
    const hairMat = new THREE.MeshStandardMaterial({ color: '#292524', roughness: 0.85 });
    const headSetMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.35, metalness: 0.5 });

    const mk = (parent, geo, mat, x, y, z) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        parent.add(m);
        return m;
    };

    // Seated legs & safety-vest torso
    mk(g, new THREE.BoxGeometry(0.40, 0.44, 0.42), pantsMat, 0, 0.44, 0.14);
    mk(g, new THREE.BoxGeometry(0.16, 0.46, 0.16), pantsMat, -0.12, 0.23, 0.32);
    mk(g, new THREE.BoxGeometry(0.16, 0.46, 0.16), pantsMat, 0.12, 0.23, 0.32);
    mk(g, new THREE.BoxGeometry(0.44, 0.54, 0.26), vestMat, 0, 0.90, 0);
    // Animated Head + Logistics Headset
    const head = new THREE.Group();
    head.position.set(0, 1.32, 0);
    mk(head, new THREE.BoxGeometry(0.24, 0.26, 0.24), skinMat, 0, 0, 0);
    mk(head, new THREE.BoxGeometry(0.25, 0.09, 0.25), hairMat, 0, 0.12, -0.01);
    mk(head, new THREE.BoxGeometry(0.28, 0.06, 0.06), headSetMat, 0, 0.02, 0.04);
    g.add(head);

    // Animated Typing / Paperwork Arms
    const armL = new THREE.Group();
    armL.position.set(-0.27, 1.08, 0);
    mk(armL, new THREE.BoxGeometry(0.12, 0.46, 0.12), shirtMat, 0, -0.20, 0.12);
    g.add(armL);

    const armR = new THREE.Group();
    armR.position.set(0.27, 1.08, 0);
    mk(armR, new THREE.BoxGeometry(0.12, 0.46, 0.12), shirtMat, 0, -0.20, 0.12);
    g.add(armR);

    g.userData = { head, armL, armR };
    return g;
}

export function buildDCWarehouseInterior(target) {
    const rnd = mulberry((target.seed || 29) * 71 + 19);
    const B = createInteriorBuilder(target, 1);
    const hw = target.w / 2; // 60 m (120 m wide!)
    const hd = target.d / 2; // 29 m (58 m deep!)
    const h = target.h;      // 15 m tall
    const yYard = 0.18;
    const yDock = 1.22;      // Raised dock deck dead-flush with parked 53-ft trailer beds!
    const wallH = h - yDock;
    const mezY = yDock + 4.60;

    // 1. Thick Raised Epoxy Dock Floor & High Steel Roof Deck
    B.addFloorSlab(0, yDock, 0, target.w, target.d, 'concrete', 1.34, true);
    B.addFloorSlab(0, yDock + wallH + 0.18, 0, target.w, target.d, '#cbd5e1', 0.38, true);

    // Exterior Concrete Entry Landing, Solid Concrete Steps & Smooth ADA Access Ramp (ux = -48, uz = +hd)
    B.addFloorSlab(-48, yDock, hd + 1.5, 7.6, 3.0, 'concrete', 1.22, true);
    B.addStaircaseZ(-46.5, hd + 4.8, hd + 3.0, yYard, yDock, 2.8, '#94a3b8', 2, true);
    // Smooth solid concrete ADA wheelchair & pedestrian ramp descending gently from yDock -> yYard
    B.addRampX(-60.0, -51.8, hd + 1.5, yYard, yDock, 2.6, '#94a3b8', 2);
    // Landing perimeter safety guardrails framing the open front & side edges of the entry platform
    B.addBox(-49.85, yDock + 0.94, hd + 2.94, 3.9, 0.055, 0.055, '#334155', false, true);
    B.addBox(-49.85, yDock + 0.52, hd + 2.94, 3.9, 0.04, 0.04, '#475569', false, true);
    for (const px of [-51.72, -49.85, -47.95]) {
        B.addBox(px, yDock, hd + 2.94, 0.05, 0.94, 0.05, '#475569', false, true);
    }
    B.addBox(-44.26, yDock + 0.94, hd + 1.52, 0.055, 0.055, 2.88, '#334155', false, true);
    B.addBox(-44.26, yDock + 0.52, hd + 1.52, 0.04, 0.04, 2.88, '#475569', false, true);
    for (const pz of [hd + 0.18, hd + 1.52, hd + 2.92]) {
        B.addBox(-44.26, yDock, pz, 0.05, 0.94, 0.05, '#475569', false, true);
    }

    // 2. Exterior Warehouse Perimeter Walls with 6 Real Openable Dock Portals (ux = -25..+35)
    // Split vertically into Lower Dock Wall (0..5.0 m) + Upper Clerestory Wall (5.0..wallH) so upper
    // daylight windows NEVER overlap or wall off any of the 6 roll-up dock openings!
    const dockXs = [-25, -13, -1, 11, 23, 35];
    const lowerFrontH = 5.0;
    const lowerFrontOps = [
        { uCenter: -48, width: 3.0, yBottom: 0, yTop: 2.8, glass: false },
        // Panoramic exterior Paperwork Office windows overlooking the Trailer Yard
        { uCenter: -54.0, width: 7.2, yBottom: 0.9, yTop: 2.9, glass: true },
        { uCenter: -42.2, width: 5.2, yBottom: 0.9, yTop: 2.9, glass: true }
    ];
    for (let k = 0; k < dockXs.length; k++) {
        lowerFrontOps.push({ uCenter: dockXs[k], width: 3.4, yBottom: 0, yTop: 3.8, glass: false });
    }
    const upperFrontOps = [
        { uCenter: -12, width: 22.0, yBottom: 1.2, yTop: 3.8, glass: true },
        { uCenter: 26, width: 24.0, yBottom: 1.2, yTop: 3.8, glass: true }
    ];

    B.addWallX(-hw, hw, hd - 0.18, yDock, lowerFrontH, 0.36, '#e2e8f0', lowerFrontOps);
    B.addWallX(-hw, hw, hd - 0.18, yDock + lowerFrontH, wallH - lowerFrontH, 0.36, '#e2e8f0', upperFrontOps);
    B.addWallX(-hw, hw, -hd + 0.18, yDock, wallH, 0.36, '#e2e8f0', [
        { uCenter: 0, width: 2.2, yBottom: 0, yTop: 2.6, glass: false }
    ]);
    B.addWallZ(-hd, hd, -hw + 0.18, yDock, wallH, 0.36, '#e2e8f0', []);
    B.addWallZ(-hd, hd, hw - 0.18, yDock, wallH, 0.36, '#e2e8f0', []);

    // Exterior cyan signage stripe preserved while interior is loaded
    B.addBox(0, 12.8, hd + 0.35, 122, 2.2, 0.8, '#0284c7', false);
    B.addBox(0, 15.2, hd + 0.45, 44, 2.8, 0.8, '#0ea5e9', false);

    // Personnel Entrance Door & Rear Fire Exit
    B.addDoor({
        ux: -48, y0: yDock, uz: hd - 0.18, width: 3.0, height: 2.75, wallThick: 0.36, alongX: true,
        label: 'DC Personnel Entrance', isSliding: true, isExterior: true
    });
    B.addDoor({
        ux: 0, y0: yDock, uz: -hd + 0.18, width: 2.2, height: 2.55, wallThick: 0.36, alongX: true,
        label: 'Warehouse Fire Exit (Rear)', isFireExit: true, isExterior: true
    });

    // 3. Walk-In Ground-Floor Shipping & Receiving Paperwork Office (ux: -59.5 .. -38.5, uz: +10.0 .. +28.6)
    const offX0 = -59.5;
    const offX1 = -38.5;
    const offZ0 = 10.0;
    const offZ1 = hd - 0.36;
    const offH = 3.65;
    B.addFloorSlab((offX0 + offX1) * 0.5, yDock + 0.02, (offZ0 + offZ1) * 0.5, offX1 - offX0, offZ1 - offZ0, 'tile', 0.02, false);
    B.addFloorSlab((offX0 + offX1) * 0.5, yDock + offH + 0.18, (offZ0 + offZ1) * 0.5, offX1 - offX0 + 0.2, offZ1 - offZ0 + 0.2, '#94a3b8', 0.20, true);

    // Glass-walled interior partitions overlooking all 6 docks and staging floor
    B.addWallX(offX0, offX1, offZ0, yDock, offH, 0.18, '#cbd5e1', [
        { uCenter: -52.5, width: 7.5, yBottom: 0.95, yTop: 2.85, glass: true },
        { uCenter: -43.0, width: 5.8, yBottom: 0.95, yTop: 2.85, glass: true }
    ]);
    B.addWallZ(offZ0, offZ1, offX1, yDock, offH, 0.18, '#cbd5e1', [
        { uCenter: 14.5, width: 1.6, yBottom: 0, yTop: 2.45, glass: false },
        { uCenter: 22.5, width: 8.5, yBottom: 0.95, yTop: 2.85, glass: true }
    ]);
    B.addDoor({
        ux: offX1, y0: yDock, uz: 14.5, width: 1.6, height: 2.42, wallThick: 0.18, alongX: false,
        label: 'Shipping & Receiving Office', color: '#0284c7'
    });

    // Paperwork Office Interior: BOL Counter, Filing Cabinets, Label Printer, Clipboard Rack & Dock Board
    // Monitors & keyboard face -uz (staff side) where the Clerk sits facing incoming yard visitors (+uz)!
    const deskUX = -47.2;
    const deskUZ = 18.2;
    B.addCounter(deskUX, yDock, deskUZ, 4.8, true, { baseColor: '#334155', topColor: '#e2e8f0' });
    // Dual BOL monitors (bezel + glowing cyan screen facing Clerk on -uz side) + keyboard & manifests
    B.addBox(deskUX - 0.7, yDock + 1.16, deskUZ + 0.15, 0.72, 0.44, 0.06, '#0f172a', false);
    B.addBox(deskUX - 0.7, yDock + 1.18, deskUZ + 0.11, 0.64, 0.36, 0.04, '#38bdf8', false);
    B.addBox(deskUX + 0.25, yDock + 1.16, deskUZ + 0.15, 0.72, 0.44, 0.06, '#0f172a', false);
    B.addBox(deskUX + 0.25, yDock + 1.18, deskUZ + 0.11, 0.64, 0.36, 0.04, '#38bdf8', false);
    B.addBox(deskUX - 0.22, yDock + 1.15, deskUZ - 0.24, 0.62, 0.04, 0.22, '#1e293b', false); // keyboard
    B.addBox(deskUX + 1.45, yDock + 1.14, deskUZ, 0.48, 0.08, 0.36, '#f8fafc', false); // BOL paperwork stack
    B.addBox(deskUX + 1.95, yDock + 1.14, deskUZ + 0.18, 0.38, 0.26, 0.34, '#475569', false); // thermal BOL printer
    // Clerk swivel chair seated cleanly on the -uz staff side facing the screens
    B.addChair(deskUX - 0.25, yDock, deskUZ - 0.92, '+z', { style: 'office', color: '#1e293b' });
    // Office filing cabinets, secondary clerk desk (staff side) & illuminated wall BOL status board
    B.addLockers(-58.4, yDock, 15.0, 5.2, false, { color: '#64748b' });
    B.addOfficeDesk(-54.2, yDock, 13.6, 1);
    B.addBox(-59.1, yDock + 1.55, 22.8, 0.12, 1.45, 3.8, '#0f172a', false);
    B.addBox(-59.0, yDock + 1.58, 22.8, 0.08, 1.25, 3.5, '#0284c7', false);
    B.addLightPanel(-49.0, yDock + offH - 0.04, 19.2, 4.2, 2.2);
    B.addLightPanel(-49.0, yDock + offH - 0.04, 13.8, 3.6, 1.6);

    // 4. 6 Active Dock Bays (Steel Dock Leveler Plates, Safety Bollards, Painted Staging Lanes)
    for (let k = 0; k < dockXs.length; k++) {
        const dx = dockXs[k];
        const laneCol = k < 3 ? '#0284c7' : '#f59e0b';
        // Steel dock leveler bridge plate flush at yDock
        B.addBox(dx, yDock - 0.01, hd - 1.6, 3.3, 0.05, 3.0, '#475569', false);
        // Yellow dock safety bollards
        B.addBox(dx - 2.15, yDock, hd - 0.9, 0.30, 1.35, 0.30, '#facc15', true);
        B.addBox(dx + 2.15, yDock, hd - 0.9, 0.30, 1.35, 0.30, '#facc15', true);
        // Painted staging box behind each dock door (uz = +12 .. +22)
        B.addBox(dx, yDock + 0.01, 16.5, 4.4, 0.02, 8.5, laneCol, false);
        B.addBox(dx, yDock + 0.02, 16.5, 4.0, 0.02, 8.1, '#64748b', false);
    }

    // Yellow safety walkway lines separating dock apron from rack aisles
    B.addBox(8, yDock + 0.02, 8.5, 92, 0.03, 0.25, '#facc15', false);
    B.addBox(0, yDock + 0.02, -hd + 4.8, 110, 0.03, 0.25, '#facc15', false);

    // 5. 4 Wide Numbered Pallet Rack Aisles (Rows A, B, C, D — roomy 16 m forklift aisles!)
    const cratePalette = ['#b45309', '#65a30d', '#0284c7', '#d97706', '#475569', ...PRODUCT_COLORS];
    const rackXs = [-34, -18, -2, 14];
    const rackLetters = ['A', 'B', 'C', 'D'];
    const openRackSlots = [];
    for (let rIdx = 0; rIdx < rackXs.length; rIdx++) {
        const rx = rackXs[rIdx];
        const rackLen = 25.0;
        for (let rz = -22.5; rz <= 2.5; rz += 6.25) {
            B.addBox(rx - 1.25, yDock, rz, 0.22, 8.2, 0.22, '#0284c7', true, true);
            B.addBox(rx + 1.25, yDock, rz, 0.22, 8.2, 0.22, '#0284c7', true, true);
        }
        for (let tier = 0; tier < 3; tier++) {
            const ty = yDock + tier * 2.65;
            if (tier > 0) B.addBox(rx, ty, -10.0, 2.5, 0.16, rackLen, '#f97316', tier === 1, true);
            let bayNum = 0;
            for (let pz = -20.5; pz <= 0.5; pz += 3.5) {
                bayNum++;
                // Designated open rack slots on Tiers 0 & 1 for live Forklift Putaway orders!
                if (tier < 2 && ((rIdx + Math.round(pz)) % 3 === 0)) {
                    openRackSlots.push({
                        code: `${rackLetters[rIdx]}-${String(bayNum).padStart(2, '0')} (T${tier})`,
                        ux: rx,
                        uz: pz,
                        tier,
                        yRel: ty + (tier > 0 ? 0.16 : 0.0)
                    });
                    continue;
                }
                if (rnd() < 0.14) continue;
                const pCol = cratePalette[Math.floor(rnd() * cratePalette.length)];
                B.addBox(rx, ty + 0.16, pz, 2.15, 1.85, 2.5, pCol, tier === 0);
            }
        }
    }

    // 6. Two Live Drivable Electric Forklifts are spawned in the Front Staging Zone via `attachDCForklifts()`
    //    (replacing static prop boxes so you can hop straight into either one with [F]!)
    const forkliftParkSpots = [
        { ux: -19.0, uz: 10.5 },
        { ux: 17.0, uz: 10.5 }
    ];
    const outboundStagingSpots = [
        { code: 'STAGE D-04', ux: 11.0, uz: 16.5 },
        { code: 'STAGE D-05', ux: 23.0, uz: 16.5 },
        { code: 'STAGE D-06', ux: 35.0, uz: 16.5 }
    ];

    // 7. Elevated Dispatch Control Mezzanine (Right-Rear corner) + Walkable Steel Staircase
    const mezX = 48.0;
    const mezZ = -8.0;
    B.addFloorSlab(mezX, mezY, mezZ, 22.0, 32.0, 'tile', 0.28, true);
    for (const sx of [38.0, 58.0]) {
        for (const sz of [-22.0, -8.0, 6.0]) {
            B.addBox(sx, yDock, sz, 0.45, mezY - yDock - 0.28, 0.45, '#475569', true, true);
        }
    }
    B.addStaircaseZ(41.0, 15.8, 8.0, yDock, mezY, 2.2, '#64748b', -1);
    B.addBox(37.1, mezY, mezZ, 0.12, 1.05, 32.0, '#334155', true, true);
    B.addBox(49.5, mezY, 7.9, 17.0, 1.05, 0.12, '#334155', true, true);

    B.addWallZ(-22.5, -2.5, 42.0, mezY, 3.6, 0.16, '#cbd5e1', [
        { uCenter: -5.5, width: 1.5, yBottom: 0, yTop: 2.35, glass: false },
        { uCenter: -14.5, width: 11.0, yBottom: 0.8, yTop: 2.8, glass: true }
    ]);
    B.addWallX(42.0, hw - 0.36, -2.5, mezY, 3.6, 0.16, '#cbd5e1', [
        { uCenter: 50.5, width: 10.0, yBottom: 0.8, yTop: 2.8, glass: true }
    ]);
    B.addFloorSlab(50.8, mezY + 3.6, -12.5, 17.6, 20.0, '#94a3b8', 0.22, true);
    B.addDoor({ ux: 42.0, y0: mezY, uz: -5.5, width: 1.5, alongX: false, label: 'Dispatch Control Office', color: '#0284c7' });
    B.addOfficeDesk(50.0, mezY, -8.2, 1);
    B.addOfficeDesk(50.0, mezY, -14.5, 1);
    B.addBox(59.1, mezY + 1.4, -12.0, 0.16, 1.8, 5.2, '#0f172a', false);
    B.addLightPanel(50.5, mezY + 3.4, -12.0, 3.0, 4.2);

    // High-Bay Overhead Warehouse Lights
    for (const lx of [-42, -20, 2, 24, 46]) {
        for (const lz of [-18, -2, 16]) {
            B.addLightPanel(lx, yDock + wallH - 0.45, lz, 2.4, 5.2);
        }
    }

    const compiled = B.buildGroup();

    // 8. Attach Live Animated Roll-Up Dock Doors, Dock Beacons, Paperwork Clerk NPC & Clickable BOL Terminal!
    const doorGeo = new THREE.BoxGeometry(3.46, 3.82, 0.16);
    const doorMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.55, metalness: 0.45 });
    const bGeo = new THREE.BoxGeometry(0.38, 0.38, 0.18);
    const dockHandles = [];

    for (let k = 0; k < dockXs.length; k++) {
        const [lx, lz] = B.toLocal(dockXs[k], hd - 0.18);
        const closedY = yDock + 1.91;
        const dMesh = new THREE.Mesh(doorGeo, doorMat);
        dMesh.position.set(lx, closedY, lz);
        dMesh.userData.closedY = closedY;
        compiled.grp.add(dMesh);

        const bMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
        const bMesh = new THREE.Mesh(bGeo, bMat);
        const [bx, bz] = B.toLocal(dockXs[k] + 2.15, hd - 0.42);
        bMesh.position.set(bx, yDock + 3.45, bz);
        compiled.grp.add(bMesh);

        dockHandles.push({
            doorMesh: dMesh,
            closedY,
            beaconMat: bMat,
            localX: lx,
            localZ: lz,
            dockY: yDock
        });
    }
    // Animated Logistics Clerk NPC seated in the swivel chair on the monitor-screen side (-uz),
    // facing the glowing BOL displays & incoming drivers from the front yard door (+uz = local -Z)
    const clerkObj = createClerkNPC();
    const [ckX, ckZ] = B.toLocal(deskUX - 0.25, deskUZ - 0.86);
    clerkObj.position.set(ckX, yDock, ckZ);
    clerkObj.rotation.y = Math.PI;
    compiled.grp.add(clerkObj);

    // Invisible raycast hitbox over the BOL Paperwork Desk Monitors for [Tab] Cursor Mode clicking
    const [tmX, tmZ] = B.toLocal(deskUX - 0.2, deskUZ);
    const termHitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
    const terminalHit = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.35, 1.2), termHitMat);
    terminalHit.position.set(tmX, yDock + 1.35, tmZ);
    compiled.grp.add(terminalHit);

    if (target.dc) {
        attachDCInteriorOps(target.dc, compiled.grp, { dockHandles, clerkObj, terminalHit });
        attachDCForklifts(target.dc, compiled.grp, {
            parkSpots: forkliftParkSpots,
            rackSlots: openRackSlots,
            stagingSpots: outboundStagingSpots
        });
    }

    return {
        compiled,
        elevator: null,
        stairwell: null,
        mirror: 1,
        activeFloor: 0,
        dcTerminal: target.dc ? { dc: target.dc, lx: tmX, lz: tmZ, y0: yDock } : null
    };
}