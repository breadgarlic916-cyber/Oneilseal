/**
 * File: src/world/interiors/cityHall.js
 * City Hall — Self-Serve 2-Story Walk-In Civic Interior & Raised +1.20 m Civic Terrace
 *
 * Dimensions match `src/world/cityBlocks/cityHall.js` (`w = 58 m`, `d = 44 m`, `floors = 2`, `floorH = 5.0 m`):
 *  - EXTERIOR TERRACE (`y = +1.20 m`):
 *      * `68 m × 56.5 m` Travertine Civic Terrace plinth, `15.6 m` monumental front stairs,
 *        flanking sloped limestone ADA ramps, rear stairs, glass balustrades, 4 corner planters,
 *        2 ceremonial civic obelisk flagpoles, 4 terrace benches & 6 illuminated bollards.
 *  - FLOOR 1 (`y = +1.40 m`):
 *      * Grand Sunlit Central Civic Rotunda (`14 m × 14 m` open well) with zero-z-fighting compass
 *        medallion & 4 Classical Civic Columns (`±7.65 m`) seated cleanly beneath the Floor 2 slab
 *      * WEST WING — Urban Planning & Cartography Hall (5 m open archway, illuminated 3D City Base
 *        Map Table, grounded Rear-Wall Blueprint Kiosk, drafting table & benches)
 *      * EAST WING — Public Records & Zoning Archive (5 m open archway, grounded Dual-Sided Civic
 *        Directory Kiosk, archive shelves & reading table)
 *      * REAR VERTICAL CORE — Glass Civic Elevator + Walkable 2-Flight Concrete Stairwell + Fire Exit
 *  - FLOOR 2 (`y = +6.40 m`):
 *      * Spacious `4.25 m` Glass-Railed Mezzanine Gallery + 4 matching Classical Civic Columns
 *      * WEST WING — City Council Chamber (elevated dais, podium & gallery benches, enclosed rear wall)
 *      * EAST WING — Municipal Planning & Engineering Suites (conference table & desks, enclosed rear wall)
 */

import { createInteriorBuilder } from './builder.js';
import { createShopInteractable } from './mallShops/registry.js';
import { openCityHallUI } from '../cityHall/cityHallUI.js';

/**
 * Multi-tiered Classical Civic Column (square plinth, molded collar, cylindrical shaft,
 * necking ring, and flared abacus capital — zero coplanar faces).
 */
function addCivicColumn(B, ux, y0, uz, totalH) {
    const plinthH = 0.24;
    const baseRingH = 0.14;
    const neckH = 0.12;
    const capH = 0.22;
    const shaftY0 = y0 + plinthH + baseRingH;
    const shaftH = Math.max(0.6, totalH - plinthH - baseRingH - neckH - capH);

    B.addBox(ux, y0, uz, 1.02, plinthH, 1.02, '#cbd5e1', true);
    B.addCyl(ux, y0 + plinthH, uz, 0.44, baseRingH, '#e2e8f0', false);
    B.addCyl(ux, shaftY0, uz, 0.36, shaftH, '#e6e2d8', true);
    B.addCyl(ux, shaftY0 + shaftH, uz, 0.42, neckH, '#e2e8f0', false);
    B.addBox(ux, y0 + totalH - capH, uz, 1.02, capH, 1.02, '#cbd5e1', false);
}

/**
 * Build the walkable exterior +1.20 m Civic Terrace, monumental stairs, flanking ADA ramps,
 * rear service stairs, balustrades, corner planters, obelisks, benches & bollards.
 */
function buildCivicTerraceExterior(B, { yTerrace, y1, innerH1, hd }) {
    // Main +1.20 m Raised Travertine Civic Terrace Plinth (`68 m × 56.5 m`, uz: -25.5 .. +31.0)
    B.addFloorSlab(0, yTerrace, 2.75, 68.0, 56.5, 'concrete', yTerrace + 0.08, true);
    B.addBox(0, 0.50, 31.04, 68.12, 0.18, 0.08, '#475569', false);
    B.addBox(0, 0.50, -25.54, 68.12, 0.18, 0.08, '#475569', false);
    B.addBox(-34.04, 0.50, 2.75, 0.08, 0.18, 56.58, '#475569', false);
    B.addBox(34.04, 0.50, 2.75, 0.08, 0.18, 56.58, '#475569', false);

    // Grand Monumental 15.6 m Front Staircase rising from Lower Plaza (+0.04 m) up to Terrace (+1.20 m)
    B.addStaircaseZ(0, 35.8, 31.0, 0.04, yTerrace, 15.6, '#d6d0c4', 0, true);

    for (const side of [-1, 1]) {
        // Stepped Limestone Cheek Walls & Glowing Civic Lantern Caps flanking the grand stairs
        B.addBox(side * 8.15, 0.04, 33.4, 0.68, 1.46, 4.85, '#cbd5e1', true);
        B.addBox(side * 8.15, 1.50, 35.55, 0.50, 0.28, 0.50, '#38bdf8', false);
        B.addBox(side * 8.15, 1.78, 35.55, 0.58, 0.08, 0.58, '#334155', false);

        // Smooth Sloped Limestone ADA Ramps + Flush Top Landings flanking the grand stairs
        B.addFloorSlab(side * 9.65, yTerrace, 32.2, 2.35, 2.40, 'concrete', yTerrace + 0.08, true);
        B.addRampX(side * 20.4, side * 10.82, 32.2, 0.04, yTerrace, 2.20, '#cbd5e1', 2);

        // Front Landing Guardrail
        B.addBox(side * 9.65, yTerrace, 33.32, 2.30, 0.14, 0.12, '#64748b', true, true);
        B.addGlass(side * 9.65, yTerrace + 0.14, 33.32, 2.26, 0.86, 0.06, true);
        B.addBox(side * 9.65, yTerrace + 1.00, 33.32, 2.34, 0.07, 0.12, '#334155', false, true);
    }

    // Rear Service Staircase descending cleanly from Rear Terrace (-25.5) down to Rear Plaza (-28.9)
    B.addStaircaseZ(0, -28.9, -25.5, 0.04, yTerrace, 3.6, '#cbd5e1', 2, true);

    // Non-Overlapping Perimeter Terrace Glass-and-Steel Balustrades
    const addRailX = (x0, x1, uz) => {
        const len = Math.abs(x1 - x0);
        const cx = (x0 + x1) * 0.5;
        B.addBox(cx, yTerrace, uz, len, 0.14, 0.14, '#64748b', true, true);
        B.addGlass(cx, yTerrace + 0.14, uz, len, 0.86, 0.06, true);
        B.addBox(cx, yTerrace + 1.00, uz, len, 0.07, 0.14, '#334155', false, true);
    };
    const addRailZ = (z0, z1, ux) => {
        const len = Math.abs(z1 - z0);
        const cz = (z0 + z1) * 0.5;
        B.addBox(ux, yTerrace, cz, 0.14, 0.14, len, '#64748b', true, true);
        B.addGlass(ux, yTerrace + 0.14, cz, 0.06, 0.86, len, true);
        B.addBox(ux, yTerrace + 1.00, cz, 0.14, 0.07, len, '#334155', false, true);
    };
    addRailX(-33.75, -10.88, 30.85);
    addRailX(10.88, 33.75, 30.85);
    addRailX(-33.75, -1.90, -25.35);
    addRailX(1.90, 33.75, -25.35);
    addRailZ(-25.25, 30.75, -33.85);
    addRailZ(-25.25, 30.75, 33.85);
    for (const sx of [-33.85, 33.85]) {
        for (const sz of [-25.35, 30.85]) {
            B.addBox(sx, yTerrace, sz, 0.22, 1.10, 0.22, '#334155', true, true);
        }
    }

    // 4 Corner Stone Planter Beds, 2 Ceremonial Civic Obelisk Flagpoles, 4 Benches & 6 Bollards
    for (const side of [-1, 1]) {
        for (const pz of [28.2, -22.8]) {
            const px = side * 31.0;
            B.addBox(px, yTerrace, pz, 2.8, 0.72, 2.8, '#cbd5e1', true);
            B.addBox(px, yTerrace + 0.72, pz, 2.96, 0.10, 2.96, '#e2e8f0', false);
            B.addBox(px, yTerrace + 0.68, pz, 2.35, 0.08, 2.35, '#4a3728', false);
            B.addCyl(px, yTerrace + 0.76, pz, 0.18, 1.25, '#5c4033', true);
            B.addCyl(px, yTerrace + 1.75, pz, 1.02, 1.55, '#3d7d47', false);
            B.addCyl(px, yTerrace + 2.85, pz, 0.66, 0.95, '#4d9454', false);
        }

        const ox = side * 15.2;
        B.addBox(ox, yTerrace, 28.4, 1.38, 0.78, 1.38, '#cbd5e1', true);
        B.addBox(ox, yTerrace + 0.78, 28.4, 1.50, 0.10, 1.50, '#475569', false);
        B.addCyl(ox, yTerrace + 0.88, 28.4, 0.11, 6.0, '#94a3b8', true);
        B.addBox(ox, yTerrace + 6.88, 28.4, 0.40, 0.40, 0.40, '#38bdf8', false);

        B.addBench(side * 23.2, yTerrace, 28.6, 3.6, true, { color: '#7a5c3a' });
        B.addBench(side * 31.6, yTerrace, 4.0, 3.6, false, { color: '#7a5c3a' });

        for (const [bxB, bzB] of [[12.8, 25.4], [20.4, 25.4], [12.8, 29.5]]) {
            B.addBox(side * bxB, yTerrace, bzB, 0.24, 0.88, 0.24, '#334155', true, true);
            B.addBox(side * bxB, yTerrace + 0.88, bzB, 0.26, 0.18, 0.26, '#38bdf8', false);
            B.addBox(side * bxB, yTerrace + 1.06, bzB, 0.30, 0.08, 0.30, '#1e293b', false, true);
        }
    }

    // Preserve Exterior Portico Canopy, 6 Columns & Roof Signboard while inside
    B.addBox(0, yTerrace + 10.45, hd + 0.42, 28.0, 1.95, 0.80, '#0f172a', false);
    B.addBox(0, yTerrace + 11.25, hd + 0.84, 24.0, 0.36, 0.20, '#38bdf8', false);
    B.addBox(0, y1 + innerH1, hd + 2.2, 22.0, 0.34, 4.4, '#1e293b', false, true);
    B.addBox(0, y1 + innerH1 - 0.03, hd + 4.3, 21.2, 0.24, 0.22, '#38bdf8', false);
    B.addFloorSlab(0, y1, hd + 2.2, 22.4, 4.6, 'concrete', 0.22, true);
    for (const cxOff of [-9.5, -5.7, -2.4, 2.4, 5.7, 9.5]) {
        B.addBox(cxOff, y1, hd + 3.8, 0.65, innerH1, 0.65, '#e6e2d8', true);
    }
}

export function buildCityHallInterior(bldg) {
    const B = createInteriorBuilder(bldg, 1);
    const hw = bldg.w / 2;       // 29 m (58 m wide)
    const hd = bldg.d / 2;       // 22 m (44 m deep)
    const fH = bldg.floorH || 5.0;
    const yTerrace = bldg.terraceH || 1.20;
    const y1 = yTerrace + 0.20;  // 1.40 m (gentle 0.20 m threshold step above +1.20 m terrace)
    const slabT = 0.26;
    const roofT = 0.28;
    const extT = 0.32;
    const y2 = y1 + fH;          // 6.40 m
    const yRoof = y1 + fH * 2;   // 11.40 m
    const innerH1 = fH - slabT;  // 4.74 m
    const innerH2 = fH - roofT;  // 4.72 m

    const inX0 = -hw + extT;
    const inX1 = hw - extT;
    const inZ0 = -hd + extT;
    const inZ1 = hd - extT;

    // Central 14 m × 14 m Skylight Rotunda Well + spacious 4.25 m Floor 2 Gallery Walkways
    const rotH = 7.0;
    const colOff = 7.65;
    const wingX = 11.5;
    const rearWallZ = -11.5;
    const wingCenterX = (wingX + inX1) * 0.5; // ~20.09 m

    // Rear Vertical Core (Glass Civic Elevator on West-Rear, Concrete Stairwell tucked cleanly against Rear Wall)
    const elev = { ux: -16.2, uz: -17.2, hw: 1.85 };
    const sw = { x0: 12.8, x1: 19.2, z0: -21.4, z1: -14.0, midZ: -19.5, landZ: -16.0 };
    const swCX = (sw.x0 + sw.x1) * 0.5;
    const swDoorZ = (sw.landZ + sw.z1) * 0.5;

    buildCivicTerraceExterior(B, { yTerrace, y1, innerH1, hd });

    /* ========================================================================
     * FLOOR 1 (y = 1.40): GRAND ROTUNDA, CARTOGRAPHY HALL & PUBLIC RECORDS
     * ======================================================================== */
    B.addFloorSlab(0, y1, 0, bldg.w, bldg.d, 'tile', 0.24, true);

    // Exterior Perimeter Walls (Floor 1 — every window strictly clear of interior wing walls at ±11.5 and z = -11.5!)
    B.addWallX(-hw, hw, hd - 0.16, y1, fH, extT, '#e6e2d8', [
        { uCenter: 0, width: 4.8, yBottom: 0, yTop: 3.1, glass: false },
        { uCenter: -6.4, width: 4.4, yBottom: 0.75, yTop: 3.5, glass: true },
        { uCenter: 6.4, width: 4.4, yBottom: 0.75, yTop: 3.5, glass: true },
        { uCenter: -20.1, width: 11.6, yBottom: 0.75, yTop: 3.5, glass: true },
        { uCenter: 20.1, width: 11.6, yBottom: 0.75, yTop: 3.5, glass: true }
    ]);
    B.addWallX(-hw, hw, -hd + 0.16, y1, fH, extT, '#e6e2d8', [
        { uCenter: 0, width: 2.2, yBottom: 0, yTop: 2.55, glass: false }
    ]);
    B.addWallZ(inZ0, inZ1, -hw + 0.16, y1, fH, extT, '#e6e2d8', [
        { uCenter: -2.0, width: 10.0, yBottom: 0.85, yTop: 3.5, glass: true },
        { uCenter: 12.5, width: 10.0, yBottom: 0.85, yTop: 3.5, glass: true }
    ]);
    B.addWallZ(inZ0, inZ1, hw - 0.16, y1, fH, extT, '#e6e2d8', [
        { uCenter: -2.0, width: 10.0, yBottom: 0.85, yTop: 3.5, glass: true },
        { uCenter: 12.5, width: 10.0, yBottom: 0.85, yTop: 3.5, glass: true }
    ]);

    // Grand Front Automatic Glass Entrance & Rear Fire Exit
    B.addDoor({
        ux: 0, y0: y1, uz: hd - 0.16, width: 4.8, height: 3.1, wallThick: extT, alongX: true,
        label: 'City Hall Main Entrance', isSliding: true, isExterior: true
    });
    B.addDoor({
        ux: 0, y0: y1, uz: -hd + 0.16, width: 2.2, height: 2.55, wallThick: extT, alongX: true,
        label: 'City Hall Rear Fire Exit', isFireExit: true, isExterior: true
    });

    // Central Rotunda Compass Medallion (strictly stepped 10 mm tiers & non-overlapping rays -> ZERO z-fighting!)
    B.addCyl(0, y1 + 0.008, 0, 5.4, 0.010, '#94a3b8', false);
    B.addCyl(0, y1 + 0.018, 0, 5.1, 0.010, '#e2e8f0', false);
    B.addCyl(0, y1 + 0.028, 0, 3.8, 0.010, '#1e3a5f', false);
    B.addCyl(0, y1 + 0.038, 0, 2.9, 0.010, '#f8fafc', false);
    // 4 disjoint cyan compass rays stopping cleanly outside the raised central hub
    B.addBox(0, y1 + 0.048, 1.55, 0.22, 0.010, 2.00, '#38bdf8', false);
    B.addBox(0, y1 + 0.048, -1.55, 0.22, 0.010, 2.00, '#38bdf8', false);
    B.addBox(1.55, y1 + 0.048, 0, 2.00, 0.010, 0.22, '#38bdf8', false);
    B.addBox(-1.55, y1 + 0.048, 0, 2.00, 0.010, 0.22, '#38bdf8', false);
    B.addCyl(0, y1 + 0.048, 0, 0.56, 0.020, '#1e3a5f', false);
    B.addCyl(0, y1 + 0.068, 0, 0.34, 0.010, '#38bdf8', false);

    // 4 Classical Civic Columns seated 100% beneath the Floor 2 structural slab (`±7.65 m`)
    for (const sx of [-colOff, colOff]) {
        for (const sz of [-colOff, colOff]) {
            addCivicColumn(B, sx, y1, sz, innerH1);
        }
    }
    B.addPlant(-7.2, y1, 18.8);
    B.addPlant(7.2, y1, 18.8);

    // Floor 1 Wing Partition Walls (`ux = ±11.5`) with 5 m Open Ceremonial Archways (NO doors!)
    for (const side of [-1, 1]) {
        B.addWallZ(rearWallZ, inZ1, side * wingX, y1, innerH1, 0.22, '#cbd5e1', [
            { uCenter: 4.0, width: 5.0, yBottom: 0, yTop: 3.6, glass: false },
            { uCenter: 14.2, width: 7.6, yBottom: 0.9, yTop: 3.2, glass: true },
            { uCenter: -4.8, width: 6.4, yBottom: 0.9, yTop: 3.2, glass: true }
        ]);
    }

    // Floor 1 Rear Wing Enclosing Walls (`z = -11.5`) closing off both wings cleanly from the rear vertical core
    B.addWallX(inX0, -wingX, rearWallZ, y1, innerH1, 0.22, '#cbd5e1', [
        { uCenter: -13.6, width: 1.6, yBottom: 0, yTop: 2.50, glass: false }
    ]);
    B.addDoor({
        ux: -13.6, y0: y1, uz: rearWallZ, width: 1.6, height: 2.50, wallThick: 0.22, alongX: true,
        label: 'Cartography Hall (Rear Door)', color: '#475569'
    });
    B.addWallX(wingX, inX1, rearWallZ, y1, innerH1, 0.22, '#cbd5e1', [
        { uCenter: 13.6, width: 1.6, yBottom: 0, yTop: 2.50, glass: false },
        { uCenter: 21.2, width: 6.4, yBottom: 0.9, yTop: 3.2, glass: true }
    ]);
    B.addDoor({
        ux: 13.6, y0: y1, uz: rearWallZ, width: 1.6, height: 2.50, wallThick: 0.22, alongX: true,
        label: 'Public Records (Rear Door)', color: '#475569'
    });

    // ---------- WEST WING (Floor 1): URBAN PLANNING & CARTOGRAPHY HALL (Self-Serve) ----------
    const mapUX = -wingCenterX;
    const mapUZ = 4.0;
    // Centerpiece Illuminated 3D City Base Map Table (`5.6 m × 3.8 m`)
    B.addBox(mapUX, y1, mapUZ, 4.6, 0.84, 2.8, '#1e293b', true, true);
    B.addBox(mapUX, y1 + 0.84, mapUZ, 5.6, 0.14, 3.8, '#334155', true, true);
    B.addBox(mapUX, y1 + 0.98, mapUZ, 5.2, 0.015, 3.4, '#0f172a', false);
    // Glowing stylized circular city terrace & street grid relief right on top of the table
    B.addCyl(mapUX, y1 + 0.995, mapUZ, 1.45, 0.022, '#0ea5e9', false);
    B.addCyl(mapUX, y1 + 1.017, mapUZ, 1.32, 0.018, '#0f2942', false);
    B.addBox(mapUX, y1 + 1.035, mapUZ, 2.5, 0.014, 0.08, '#38bdf8', false);
    B.addBox(mapUX, y1 + 1.037, mapUZ, 0.08, 0.014, 2.5, '#38bdf8', false);
    B.addBox(mapUX - 0.45, y1 + 1.035, mapUZ + 0.35, 0.24, 0.16, 0.24, '#22d3ee', false);
    B.addBox(mapUX + 0.35, y1 + 1.035, mapUZ - 0.25, 0.20, 0.24, 0.20, '#38bdf8', false);
    B.addBox(mapUX - 0.15, y1 + 1.035, mapUZ - 0.55, 0.34, 0.12, 0.22, '#f59e0b', false);
    B.addBox(mapUX + 0.55, y1 + 1.035, mapUZ + 0.45, 0.28, 0.05, 0.28, '#34d399', false);

    // Grounded Wall-Mounted Blueprint & Site Plan Kiosk Terminal anchored flush to Rear Wall (`z = -11.5`)
    const wallKioskUX = -20.8;
    const wallKioskUZ = -10.94;
    B.addBox(wallKioskUX, y1, wallKioskUZ, 4.6, 0.96, 0.84, '#1e293b', true, true);
    B.addBox(wallKioskUX, y1 + 0.96, wallKioskUZ + 0.02, 4.72, 0.06, 0.90, '#475569', false, true);
    B.addBox(wallKioskUX - 1.35, y1 + 1.02, -11.22, 0.14, 0.34, 0.14, '#64748b', false, true);
    B.addBox(wallKioskUX + 1.35, y1 + 1.02, -11.22, 0.14, 0.34, 0.14, '#64748b', false, true);
    B.addBox(wallKioskUX, y1 + 1.28, -11.29, 4.2, 1.65, 0.14, '#0f172a', false, true);
    B.addBox(wallKioskUX, y1 + 1.40, -11.20, 3.85, 1.38, 0.04, '#0284c7', false);

    // Public Drafting Table & Seating inside Cartography Hall
    B.addTableAndChairs(-wingCenterX, y1, 14.5, 3.6, 1.5, 4);
    B.addBench(-14.6, y1, -5.8, 3.2, false, { color: '#475569' });
    B.addPlant(-26.8, y1, 19.5);
    B.addPlant(-26.8, y1, -9.8);

    // ---------- EAST WING (Floor 1): PUBLIC RECORDS & ZONING ARCHIVE ----------
    const eastKioskUX = wingCenterX;
    const eastKioskUZ = 4.0;
    B.addBox(eastKioskUX, y1, eastKioskUZ, 2.2, 0.96, 1.12, '#1e293b', true, true);
    B.addBox(eastKioskUX, y1 + 0.96, eastKioskUZ, 2.32, 0.06, 1.22, '#475569', false, true);
    // Solid steel vertical support stanchions physically anchoring the dual-sided monitor to the console
    B.addBox(eastKioskUX - 0.56, y1 + 1.02, eastKioskUZ, 0.12, 0.36, 0.14, '#64748b', false, true);
    B.addBox(eastKioskUX + 0.56, y1 + 1.02, eastKioskUZ, 0.12, 0.36, 0.14, '#64748b', false, true);
    B.addBox(eastKioskUX, y1 + 1.02, eastKioskUZ, 0.24, 0.36, 0.10, '#334155', false, true);
    B.addBox(eastKioskUX, y1 + 1.34, eastKioskUZ, 1.84, 0.94, 0.16, '#0f172a', false, true);
    B.addBox(eastKioskUX, y1 + 1.43, eastKioskUZ + 0.095, 1.64, 0.76, 0.03, '#38bdf8', false);
    B.addBox(eastKioskUX, y1 + 1.43, eastKioskUZ - 0.095, 1.64, 0.76, 0.03, '#38bdf8', false);

    for (const sx of [17.5, 23.8]) {
        B.addBox(sx, y1, -7.2, 4.2, 2.6, 0.75, '#475569', true, true);
    }
    B.addTableAndChairs(wingCenterX, y1, 14.5, 3.6, 1.5, 4);
    B.addPlant(26.8, y1, 19.5);
    B.addPlant(26.8, y1, -9.8);

    // Floor 1 Ceiling Lights
    for (const lx of [-wingCenterX, wingCenterX]) {
        for (const lz of [-6.0, 4.0, 14.5]) {
            B.addLightPanel(lx, y1 + innerH1 - 0.05, lz, 3.2, 2.2);
        }
    }
    B.addLightPanel(0, y1 + innerH1 - 0.05, 15.5, 4.2, 2.0);
    B.addLightPanel(0, y1 + innerH1 - 0.05, -16.5, 4.2, 2.0);

    /* ========================================================================
     * FLOOR 2 (y = 6.40): MEZZANINE ROTUNDA, COUNCIL CHAMBER & PLANNING OFFICES
     * ======================================================================== */
    B.addFloorSlab(0, y2, (rotH + inZ1) * 0.5, inX1 - inX0, inZ1 - rotH, 'tile', slabT, true);
    B.addFloorSlab((inX0 - rotH) * 0.5, y2, 0, (-rotH) - inX0, rotH * 2, 'tile', slabT, true);
    B.addFloorSlab((rotH + inX1) * 0.5, y2, 0, inX1 - rotH, rotH * 2, 'tile', slabT, true);
    B.addFloorSlab((inX0 + sw.x0) * 0.5, y2, (inZ0 - rotH) * 0.5, sw.x0 - inX0, (-rotH) - inZ0, 'tile', slabT, true);
    B.addFloorSlab((sw.x1 + inX1) * 0.5, y2, (inZ0 - rotH) * 0.5, inX1 - sw.x1, (-rotH) - inZ0, 'tile', slabT, true);
    B.addFloorSlab(swCX, y2, (sw.landZ - rotH) * 0.5, sw.x1 - sw.x0, (-rotH) - sw.landZ, 'tile', slabT, true);
    B.addFloorSlab(swCX, y2, (inZ0 + sw.z0) * 0.5, sw.x1 - sw.x0, sw.z0 - inZ0, 'concrete', slabT, true);

    // Exterior Perimeter Walls (Floor 2 — strictly clear of interior wing walls)
    B.addWallX(-hw, hw, hd - 0.16, y2, innerH2, extT, '#e6e2d8', [
        { uCenter: 0, width: 12.0, yBottom: 0.75, yTop: 3.6, glass: true },
        { uCenter: -20.1, width: 11.6, yBottom: 0.75, yTop: 3.6, glass: true },
        { uCenter: 20.1, width: 11.6, yBottom: 0.75, yTop: 3.6, glass: true }
    ]);
    B.addWallX(-hw, hw, -hd + 0.16, y2, innerH2, extT, '#e6e2d8', [
        { uCenter: 0, width: 12.0, yBottom: 1.0, yTop: 3.5, glass: true }
    ]);
    B.addWallZ(inZ0, inZ1, -hw + 0.16, y2, innerH2, extT, '#e6e2d8', [
        { uCenter: -2.0, width: 10.0, yBottom: 0.85, yTop: 3.5, glass: true },
        { uCenter: 12.5, width: 10.0, yBottom: 0.85, yTop: 3.5, glass: true },
        { uCenter: -16.6, width: 5.0, yBottom: 1.0, yTop: 3.5, glass: true }
    ]);
    B.addWallZ(inZ0, inZ1, hw - 0.16, y2, innerH2, extT, '#e6e2d8', [
        { uCenter: -2.0, width: 10.0, yBottom: 0.85, yTop: 3.5, glass: true },
        { uCenter: 12.5, width: 10.0, yBottom: 0.85, yTop: 3.5, glass: true },
        { uCenter: -16.6, width: 5.0, yBottom: 1.0, yTop: 3.5, glass: true }
    ]);

    // Matching Floor 2 Classical Civic Columns rising directly above Floor 1 columns
    for (const sx of [-colOff, colOff]) {
        for (const sz of [-colOff, colOff]) {
            addCivicColumn(B, sx, y2, sz, innerH2);
        }
    }

    // Crisp Non-Overlapping Glass & Steel Balcony Balustrades framing the 14 m × 14 m Rotunda Well
    const railPos = rotH + 0.08;
    const railSpan = rotH * 2 - 0.02;
    for (const sx of [-railPos, railPos]) {
        for (const sz of [-railPos, railPos]) {
            B.addBox(sx, y2 + 0.004, sz, 0.18, 1.13, 0.18, '#334155', true, true);
        }
    }
    for (const side of [-1, 1]) {
        const bx = side * railPos;
        B.addBox(bx, y2 + 0.004, 0, 0.14, 0.14, railSpan, '#64748b', true, true);
        B.addGlass(bx, y2 + 0.144, 0, 0.06, 0.90, railSpan, true);
        B.addBox(bx, y2 + 1.044, 0, 0.14, 0.08, railSpan, '#334155', false, true);

        const bz = side * railPos;
        B.addBox(0, y2 + 0.004, bz, railSpan, 0.14, 0.14, '#64748b', true, true);
        B.addGlass(0, y2 + 0.144, bz, railSpan, 0.90, 0.06, true);
        B.addBox(0, y2 + 1.044, bz, railSpan, 0.08, 0.14, '#334155', false, true);
    }

    // Floor 2 Wing Walls: City Council Chamber (West) & Municipal Planning Offices (East)
    B.addWallZ(rearWallZ, inZ1, -wingX, y2, innerH2, 0.20, '#cbd5e1', [
        { uCenter: 4.0, width: 2.6, yBottom: 0, yTop: 2.8, glass: false },
        { uCenter: 14.2, width: 7.6, yBottom: 0.9, yTop: 3.2, glass: true },
        { uCenter: -4.8, width: 6.4, yBottom: 0.9, yTop: 3.2, glass: true }
    ]);
    B.addDoor({
        ux: -wingX, y0: y2, uz: 4.0, width: 2.6, height: 2.8, wallThick: 0.20, alongX: false,
        label: 'City Council Chamber', isSliding: true
    });

    B.addWallZ(rearWallZ, inZ1, wingX, y2, innerH2, 0.20, '#cbd5e1', [
        { uCenter: 4.0, width: 2.2, yBottom: 0, yTop: 2.6, glass: false },
        { uCenter: 14.2, width: 7.6, yBottom: 0.9, yTop: 3.2, glass: true },
        { uCenter: -4.8, width: 6.4, yBottom: 0.9, yTop: 3.2, glass: true }
    ]);
    B.addDoor({
        ux: wingX, y0: y2, uz: 4.0, width: 2.2, height: 2.6, wallThick: 0.20, alongX: false,
        label: 'Municipal Planning Office', isSliding: true
    });

    // Rear Enclosing Walls for BOTH Floor 2 Rooms (`z = -11.5`)
    B.addWallX(inX0, -wingX, rearWallZ, y2, innerH2, 0.20, '#cbd5e1', [
        { uCenter: -13.6, width: 1.6, yBottom: 0, yTop: 2.50, glass: false }
    ]);
    B.addDoor({
        ux: -13.6, y0: y2, uz: rearWallZ, width: 1.6, height: 2.50, wallThick: 0.20, alongX: true,
        label: 'Council Chamber (Rear Door)', color: '#5a3e28'
    });
    B.addWallX(wingX, inX1, rearWallZ, y2, innerH2, 0.20, '#cbd5e1', [
        { uCenter: 13.6, width: 1.6, yBottom: 0, yTop: 2.50, glass: false },
        { uCenter: 21.2, width: 6.4, yBottom: 0.9, yTop: 3.2, glass: true }
    ]);
    B.addDoor({
        ux: 13.6, y0: y2, uz: rearWallZ, width: 1.6, height: 2.50, wallThick: 0.20, alongX: true,
        label: 'Planning Office (Rear Door)', color: '#475569'
    });

    // City Council Chamber Interior (West Wing)
    B.addFloorSlab(-25.8, y2 + 0.36, 4.0, 5.0, 14.0, 'wood', 0.36, true);
    B.addBox(-24.4, y2 + 0.36, 4.0, 1.15, 1.02, 11.2, '#5a3e28', true);
    B.addBox(-20.4, y2, 4.0, 0.85, 1.15, 1.05, '#334155', true);
    for (const rx of [-17.2, -14.4]) {
        B.addBench(rx, y2, 0.5, 4.2, false, { color: '#475569' });
        B.addBench(rx, y2, 7.5, 4.2, false, { color: '#475569' });
    }

    // Municipal Planning & Engineering Suites (East Wing)
    B.addTableAndChairs(wingCenterX, y2, 4.0, 4.8, 2.0, 6);
    B.addOfficeDesk(wingCenterX, y2, 15.2, -1);
    B.addOfficeDesk(wingCenterX, y2, -6.2, 1);

    for (const lx of [-wingCenterX, wingCenterX]) {
        for (const lz of [-6.0, 4.0, 14.5]) {
            B.addLightPanel(lx, y2 + innerH2 - 0.05, lz, 3.2, 2.2);
        }
    }
    B.addLightPanel(0, y2 + innerH2 - 0.05, 14.5, 4.2, 2.0);
    B.addLightPanel(0, y2 + innerH2 - 0.05, -16.5, 4.2, 2.0);

    /* ========================================================================
     * VERTICAL CORE: GLASS CIVIC ELEVATOR & WALKABLE 2-FLIGHT STAIRWELL
     * ======================================================================== */
    for (let fl = 0; fl < 2; fl++) {
        const fy = fl === 0 ? y1 : y2;
        const fh = fl === 0 ? innerH1 : innerH2;

        const eHW = elev.hw;
        B.addWallZ(elev.uz - eHW, elev.uz + eHW, elev.ux - eHW, fy, fh, 0.18, '#334155', [
            { uCenter: elev.uz, width: 2.2, yBottom: 0.4, yTop: fh - 0.5, glass: true }
        ]);
        B.addWallX(elev.ux - eHW, elev.ux + eHW, elev.uz - eHW, fy, fh, 0.18, '#334155', []);
        B.addWallX(elev.ux - eHW, elev.ux + eHW, elev.uz + eHW, fy, fh, 0.18, '#334155', [
            { uCenter: elev.ux, width: 2.2, yBottom: 0.4, yTop: fh - 0.5, glass: true }
        ]);
        B.addWallZ(elev.uz - eHW, elev.uz + eHW, elev.ux + eHW, fy, fh, 0.18, '#475569', [
            { uCenter: elev.uz, width: 2.2, yBottom: 0, yTop: 2.75, glass: false }
        ]);
        B.addBox(elev.ux + eHW + 0.12, fy + 2.90, elev.uz, 0.08, 0.22, 1.4, '#38bdf8', false);
        B.addLightPanel(elev.ux, fy + fh - 0.05, elev.uz, 1.5, 1.5);

        B.addWallX(sw.x0 - 0.12, sw.x1 + 0.12, sw.z0, fy, fh, 0.20, '#64748b', []);
        B.addWallX(sw.x0 - 0.12, sw.x1 + 0.12, sw.z1, fy, fh, 0.20, '#64748b', []);
        B.addWallZ(sw.z0, sw.z1, sw.x1, fy, fh, 0.20, '#64748b', []);
        B.addWallZ(sw.z0, sw.z1, sw.x0, fy, fh, 0.20, '#64748b', [
            { uCenter: swDoorZ, width: 1.6, yBottom: 0, yTop: 2.45, glass: false }
        ]);
        B.addDoor({
            ux: sw.x0, y0: fy, uz: swDoorZ, width: 1.6, height: 2.45, wallThick: 0.20, alongX: false,
            label: `Civic Stairwell (Floor ${fl + 1})`, isFireExit: true
        });
        B.addLightPanel(swCX, fy + fh - 0.05, swDoorZ, 1.6, 1.2);

        if (fl === 0) {
            const yMid = fy + fH * 0.5;
            B.addFloorSlab(swCX, yMid, (sw.z0 + sw.midZ) * 0.5, (sw.x1 - sw.x0) - 0.24, sw.midZ - sw.z0, 'concrete', 0.22, true);
            B.addStaircaseZ(swCX + 1.45, sw.landZ, sw.midZ, fy, yMid, 2.55, '#94a3b8', -1);
            B.addStaircaseZ(swCX - 1.45, sw.midZ, sw.landZ, yMid, y2, 2.55, '#94a3b8', 1);
        } else {
            const railX0 = swCX - 0.18;
            const railX1 = sw.x1 - 0.11;
            const railW = railX1 - railX0;
            const railCX = (railX0 + railX1) * 0.5;
            const railZ = sw.landZ + 0.05;
            B.addBox(railCX, fy, railZ, railW, 0.09, 0.09, '#64748b', true, true);
            B.addBox(railCX, fy + 0.48, railZ, railW, 0.045, 0.045, '#475569', true, true);
            B.addBox(railCX, fy + 0.94, railZ, railW, 0.06, 0.06, '#334155', true, true);
            for (let p = 0; p < 4; p++) {
                const px = railX0 + 0.025 + (railW - 0.07) * (p / 3);
                B.addBox(px, fy, railZ, 0.05, 0.94, 0.05, '#475569', false, true);
            }
        }
    }

    /* ========================================================================
     * ROOF DECK & RAISED GLASS SKYLIGHT ROTUNDA DRUM
     * ======================================================================== */
    B.addFloorSlabWithHole(bldg.w, bldg.d, yRoof, -rotH, rotH, -rotH, rotH, '#475569', roofT, true);
    const skyH = 2.20;
    B.addWallZ(-rotH, rotH, -rotH, yRoof, skyH, 0.24, '#334155', [
        { uCenter: 0, width: rotH * 2 - 2.0, yBottom: 0.25, yTop: skyH - 0.18, glass: true }
    ]);
    B.addWallZ(-rotH, rotH, rotH, yRoof, skyH, 0.24, '#334155', [
        { uCenter: 0, width: rotH * 2 - 2.0, yBottom: 0.25, yTop: skyH - 0.18, glass: true }
    ]);
    B.addWallX(-rotH, rotH, rotH, yRoof, skyH, 0.24, '#334155', [
        { uCenter: 0, width: rotH * 2 - 2.0, yBottom: 0.25, yTop: skyH - 0.18, glass: true }
    ]);
    B.addWallX(-rotH, rotH, -rotH, yRoof, skyH, 0.24, '#334155', [
        { uCenter: 0, width: rotH * 2 - 2.0, yBottom: 0.25, yTop: skyH - 0.18, glass: true }
    ]);
    B.addGlass(0, yRoof + skyH - 0.10, 0, rotH * 2 + 0.4, 0.14, rotH * 2 + 0.4, true);
    B.addBox(0, yRoof + skyH - 0.22, 0, rotH * 2 + 0.6, 0.26, 0.34, '#1e293b', false, true);
    B.addBox(0, yRoof + skyH - 0.22, 0, 0.34, 0.26, rotH * 2 + 0.6, '#1e293b', false, true);

    const compiled = B.buildGroup();
    const [elX, elZ] = B.toLocal(elev.ux, elev.uz);
    const civicElevator = {
        lx: elX,
        lz: elZ,
        ux: elev.ux,
        uz: elev.uz,
        halfW: elev.hw,
        halfD: elev.hw,
        maxFloor: 1,
        floorH: fH,
        baseY: y1,
        floorLabels: [
            'Floor 1 • Rotunda & Cartography Hall',
            'Floor 2 • Council Chamber & Planning'
        ]
    };
    if (bldg._blueprintMode) {
        return {
            compiled,
            elevator: civicElevator,
            elevators: [civicElevator],
            stairwell: null,
            mirror: 1,
            activeFloor: 0
        };
    }

    const interactables = [
        createShopInteractable({
            B,
            grp: compiled.grp,
            ux: mapUX,
            y0: y1,
            uz: mapUZ,
            label: 'City Base Map & District Table',
            prompt: '[E] / [Tab]+Click: Open Interactive 2D City Base Map & Blueprints',
            radius: 4.5,
            maxClickDist: 8.5,
            hitSize: [5.8, 1.35, 4.0],
            hitOffsetY: 0.72,
            onInteract: () => openCityHallUI(bldg.c, { initialView: 'map' })
        }),
        createShopInteractable({
            B,
            grp: compiled.grp,
            ux: wallKioskUX,
            y0: y1,
            uz: wallKioskUZ,
            label: '2D Floor Plan & Site Plan Archive',
            prompt: '[E] / [Tab]+Click: Browse 2D Building Floor Plans & Park Site Plans',
            radius: 3.4,
            maxClickDist: 7.5,
            hitSize: [4.6, 2.2, 1.0],
            hitOffsetY: 1.2,
            onInteract: () => openCityHallUI(bldg.c, { initialView: 'map' })
        }),
        createShopInteractable({
            B,
            grp: compiled.grp,
            ux: eastKioskUX,
            y0: y1,
            uz: eastKioskUZ,
            label: 'Public Records & Civic Directory Terminal',
            prompt: '[E] / [Tab]+Click: Open City Hall Planning & Zoning Interface',
            radius: 3.4,
            maxClickDist: 7.5,
            hitSize: [2.4, 2.0, 1.4],
            hitOffsetY: 1.1,
            onInteract: () => openCityHallUI(bldg.c, { initialView: 'map' })
        })
    ];

    return {
        compiled,
        elevator: civicElevator,
        elevators: [civicElevator],
        interactables,
        updaters: [],
        onUnload: [],
        stairwell: null,
        mirror: 1,
        activeFloor: 0
    };
}