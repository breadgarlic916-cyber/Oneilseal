/**
 * Solstice Galleria — 2-Story Skylight Atrium Super-Mall Walk-In Interior
 *
 * Dimensions match `cityBlocks/shoppingMall.js` (`w = 104 m`, `d = 64 m`, `floors = 2`, `floorH = 5.4 m`):
 *  - Sunlit 2-Story Central Skylight Atrium (`22 m x 36 m` open well + vaulted glass monitor roof)
 *  - Grand Main Boulevard Entrance + West & East Parking-Lot Side Customer Entrances
 *  - Central Limestone Fountain Court, Grand Atrium Staircase & Panoramic Glass Customer Elevator
 *  - 16 Numbered Retail Storefront Suites (`Suite 101–108` on Floor 1, `Suite 201–208` on Floor 2):
 *      * Each suite has a `17 m x 10 m` (`170 m²`) retail showroom facing the sunlit promenade
 *        AND a dedicated `11.5 m x 10 m` (`115 m²`) Private Back-of-House Storage Room directly
 *        behind it with steel shelving racks, staff access door, and rear double freight doors!
 *      * Future stores plug into any suite via `registerMallTenant(suiteNum, tenantSpec)`.
 *  - Complete Back-of-House Freight Logistics Loop (completely hidden from shoppers!):
 *      * Floor 1 Central Rear Freight Receiving Bay (`103 m x 9.7 m`) with 3 Semi Loading Dock Bays,
 *        dock leveler plates, safety bollards, receiving clerk desk, pallet racks & matching exterior
 *        `+1.22 m` raised concrete loading dock platform, bumpers, overhead canopy & side steps.
 *      * Working Heavy-Duty Back-of-House Freight Elevator + Walkable 2-Flight Service Stairwell
 *        linking Floor 1's Loading Docks straight up to Floor 2's Rear Freight Hall and West/East
 *        Back-of-House Service Corridors serving all 16 suites!
 */

import { createInteriorBuilder } from './builder.js';
import {
    registerMallTenant,
    getMallTenant,
    createShopClerkNPC,
    createShopInteractable
} from './mallShops/index.js';

export { registerMallTenant, getMallTenant };

/**
 * Build one floor's 8 numbered retail suites (`4` West + `4` East), each with:
 *  - Front Showroom (`|ux| = 18.0 .. 35.0`, `170 m²`)
 *  - Dedicated Back-of-House Storage Room (`|ux| = 35.0 .. 46.5`, `115 m²`)
 *  - Outer Back-of-House Freight Service Corridor (`|ux| = 46.5 .. 51.68`, `5.18 m` wide!)
 */
function buildMallRetailAndStorageFloor(
    B,
    fl,
    y0,
    innerH,
    { inX0, inX1, shopWallX, stockWallX, corrWallX, bayCenters, zStart, zEnd },
    openSuitesOut
) {
    const baseNum = (fl + 1) * 100;

    for (const side of [-1, 1]) {
        const frontX = side * shopWallX; // ±18.0 m (storefront facing promenade)
        const midX = side * stockWallX;  // ±35.0 m (showroom <-> back-of-house stockroom wall)
        const rearX = side * corrWallX;  // ±46.5 m (stockroom <-> service corridor wall)
        const outerX = side < 0 ? inX0 : inX1;

        const showMinX = Math.min(frontX, midX);
        const showMaxX = Math.max(frontX, midX);
        const stockMinX = Math.min(midX, rearX);
        const stockMaxX = Math.max(midX, rearX);
        const corrMinX = Math.min(rearX, outerX);
        const corrMaxX = Math.max(rearX, outerX);
        const stockCX = (stockMinX + stockMaxX) * 0.5;
        const corrCX = (corrMinX + corrMaxX) * 0.5;

        // 1. Storefront Wall (`frontX`), Showroom/Stockroom Partition (`midX`), and Service Corridor Wall (`rearX`)
        const frontOps = [];
        const midOps = [];
        const rearOps = [];
        for (let k = 0; k < bayCenters.length; k++) {
            const cz = bayCenters[k];
            frontOps.push(
                { uCenter: cz - 2.95, width: 2.8, yBottom: 0.42, yTop: 3.05, glass: true },
                { uCenter: cz, width: 2.4, yBottom: 0, yTop: 2.75, glass: false },
                { uCenter: cz + 2.95, width: 2.8, yBottom: 0.42, yTop: 3.05, glass: true }
            );
            midOps.push({ uCenter: cz, width: 1.5, yBottom: 0, yTop: 2.45, glass: false });
            rearOps.push({ uCenter: cz, width: 2.2, yBottom: 0, yTop: 2.65, glass: false });
        }

        B.addWallZ(zStart, zEnd, frontX, y0, innerH, 0.24, '#e2e8f0', frontOps);
        B.addWallZ(zStart, zEnd, midX, y0, innerH, 0.20, '#cbd5e1', midOps);
        B.addWallZ(zStart, zEnd, rearX, y0, innerH, 0.22, '#94a3b8', rearOps);

        // Demising walls separating all 4 suites + their 4 dedicated back-of-house storage rooms
        for (let zDiv = zStart; zDiv <= zEnd + 0.01; zDiv += 10.0) {
            B.addWallX(showMinX, showMaxX, zDiv, y0, innerH, 0.20, '#cbd5e1', []);
            B.addWallX(stockMinX, stockMaxX, zDiv, y0, innerH, 0.20, '#94a3b8', []);
        }

        // Front end of Back-of-House Service Corridor (`zEnd = +22.0`) closes off from Customer Concourse
        // with a marked Staff Fire/Service Door; Rear end (`zStart = -18.0`) stays 100% OPEN to Freight Hall!
        B.addWallX(corrMinX, corrMaxX, zEnd, y0, innerH, 0.24, '#cbd5e1', [
            { uCenter: corrCX, width: 1.8, yBottom: 0, yTop: 2.50, glass: false }
        ]);
        B.addDoor({
            ux: corrCX, y0, uz: zEnd, width: 1.8, height: 2.50, wallThick: 0.24, alongX: true,
            label: `Service Corridor (${side < 0 ? 'West' : 'East'} F${fl + 1})`, isFireExit: true
        });

        // Concrete flooring & industrial ceiling lights running the full length of the Service Corridor
        B.addFloorSlab(corrCX, y0 + 0.02, (zStart + zEnd) * 0.5, corrMaxX - corrMinX - 0.1, zEnd - zStart - 0.1, 'concrete', 0.02, false);
        B.addBox(corrCX, y0 + 0.032, (zStart + zEnd) * 0.5, 0.16, 0.01, zEnd - zStart - 2.0, '#facc15', false);
        for (let lz = zStart + 4; lz <= zEnd - 4; lz += 8) {
            B.addLightPanel(corrCX, y0 + innerH - 0.05, lz, 1.4, 2.8);
        }

        // 2. Individual Suite Storefronts, Vacant Buildout Screens & Dedicated Back-of-House Storage Rooms
        for (let k = 0; k < bayCenters.length; k++) {
            const cz = bayCenters[k];
            const suiteNum = baseNum + (side < 0 ? k + 1 : k + 5);
            const tenant = getMallTenant(suiteNum);
            const isOpenTenant = Boolean(tenant);

            // Storefront fascia signboard & architectural pilasters facing the customer promenade
            const fasciaX = frontX - side * 0.18;
            B.addBox(fasciaX, y0 + 3.25, cz, 0.14, 1.05, 8.8, '#1e293b', false, true);
            B.addBox(
                fasciaX - side * 0.08,
                y0 + 3.68,
                cz,
                0.04,
                0.18,
                6.2,
                isOpenTenant ? (tenant.accentColor || '#38bdf8') : '#64748b',
                false
            );
            B.addBox(frontX - side * 0.14, y0, cz - 4.88, 0.24, innerH, 0.32, '#cbd5e1', false);
            B.addBox(frontX - side * 0.14, y0, cz + 4.88, 0.24, innerH, 0.32, '#cbd5e1', false);

            // Front customer showroom doorway (locked until a tenant opens!)
            B.addDoor({
                ux: frontX, y0, uz: cz, width: 2.4, height: 2.75, wallThick: 0.24, alongX: false,
                label: isOpenTenant ? `${tenant.name} (Suite ${suiteNum})` : `Suite ${suiteNum}`,
                isSliding: true,
                accessTag: isOpenTenant ? null : 'mall_store_closed',
                unitId: `mall_suite_${suiteNum}`,
                unitNum: suiteNum
            });

            // Interior Staff Door between Retail Showroom & Suite's Private Back-of-House Storage Room
            B.addDoor({
                ux: midX, y0, uz: cz, width: 1.5, height: 2.45, wallThick: 0.20, alongX: false,
                label: `Suite ${suiteNum} Showroom Access`,
                color: '#475569',
                accessTag: isOpenTenant ? null : 'mall_store_closed',
                unitId: `mall_suite_${suiteNum}`,
                unitNum: suiteNum
            });

            // Rear Double Freight Delivery Door opening from Back-of-House Service Corridor into Suite Storage!
            B.addDoor({
                ux: rearX, y0, uz: cz, width: 2.2, height: 2.65, wallThick: 0.22, alongX: false,
                label: `Suite ${suiteNum} Storage Room`,
                color: '#64748b'
            });

            // Back-of-House Storage Room Interior (`11.5 m x 10.0 m = 115 m²` per suite!)
            B.addFloorSlab(stockCX, y0 + 0.02, cz, (stockMaxX - stockMinX) - 0.24, 9.72, 'concrete', 0.02, false);
            // Heavy-duty steel stockroom shelving racks neatly tucked against North & South walls
            for (const rzOff of [-4.15, 4.15]) {
                B.addBox(stockCX, y0, cz + rzOff, 8.2, 2.85, 0.95, '#475569', true, true);
                B.addBox(stockCX, y0 + 1.25, cz + rzOff, 8.25, 0.10, 1.0, '#f97316', false, true);
                B.addBox(stockCX, y0 + 2.40, cz + rzOff, 8.25, 0.10, 1.0, '#f97316', false, true);
            }
            B.addLightPanel(stockCX, y0 + innerH - 0.05, cz, 2.2, 2.2);

            if (isOpenTenant) {
                const suiteCtx = {
                    suiteNum,
                    floor: fl,
                    side,
                    y0,
                    innerH,
                    xMin: showMinX + 0.16,
                    xMax: showMaxX - 0.16,
                    zMin: cz - 4.88,
                    zMax: cz + 4.88,
                    stockXMin: stockMinX + 0.16,
                    stockXMax: stockMaxX - 0.16,
                    doorUX: frontX,
                    doorUZ: cz
                };
                if (typeof tenant.build === 'function') {
                    tenant.build(B, suiteCtx);
                }
                if (openSuitesOut && typeof tenant.postBuild === 'function') {
                    openSuitesOut.push({ tenant, suiteCtx });
                }
            } else {
                // Clean "Coming Soon / Under Buildout" frosted kraft-cream backing behind vacant showroom glass
                const screenX = frontX + side * 0.55;
                B.addBox(screenX, y0 + 0.10, cz, 0.08, 3.25, 9.5, '#d8d2c5', false);
                B.addBox(screenX - side * 0.06, y0 + 1.55, cz - 2.95, 0.03, 0.55, 2.35, '#94a3b8', false);
                B.addBox(screenX - side * 0.06, y0 + 1.55, cz + 2.95, 0.03, 0.55, 2.35, '#94a3b8', false);
            }
        }
    }
}

export function buildShoppingMallInterior(bldg) {
    const B = createInteriorBuilder(bldg, 1);
    const hw = bldg.w / 2;       // 52 m (104 m wide!)
    const hd = bldg.d / 2;       // 32 m (64 m deep!)
    const fH = bldg.floorH || 5.4;
    const y1 = 0.28;
    const slabT = 0.26;
    const roofT = 0.28;
    const extT = 0.32;
    const y2 = y1 + fH;          // 5.68 m
    const yRoof = y1 + fH * 2;   // 11.08 m
    const innerH1 = fH - slabT;  // 5.14 m
    const innerH2 = fH - roofT;  // 5.12 m

    const inX0 = -hw + extT;     // -51.68
    const inX1 = hw - extT;      // +51.68
    const inZ0 = -hd + extT;     // -31.68
    const inZ1 = hd - extT;      // +31.68

    // Horizontal Zone Boundaries
    const atrHX = 11.0;          // 22 m wide central sunlit skylight atrium
    const atrHZ = 18.0;          // 36 m long central sunlit skylight atrium (`uz: -18 .. +18`)
    const shopWallX = 18.0;      // 7.0 m wide customer promenades on both sides
    const stockWallX = 35.0;     // 17.0 m deep retail showrooms
    const corrWallX = 46.5;      // 11.5 m deep private stockrooms + 5.18 m wide service corridors
    const zSuiteStart = -18.0;
    const zSuiteEnd = 22.0;
    const bayCenters = [17.0, 7.0, -3.0, -13.0];
    const rearDivZ = -22.0;      // Divides public concourse/balcony from Rear Freight Hall (`-31.68..-22.0`)
    const openTenantHooks = [];

    // 1. Front Panoramic Glass Customer Elevator (`ux = -13.5, uz = +26.8`)
    const custElev = { ux: -13.5, uz: 26.8, hw: 1.65 };

    // 2. Rear Heavy-Duty Back-of-House Freight Elevator (`ux = -32.0, uz = -26.8`)
    const freightElev = { ux: -32.0, uz: -26.8, hw: 2.05 };

    // 3. Rear Walkable 2-Flight Concrete Back-of-House Service Stairwell (`ux: +29.0..+34.6, uz: -30.8..-23.0`)
    const sw = { x0: 29.0, x1: 34.6, z0: -30.8, z1: -23.0, midZ: -29.0, landZ: -25.0 };
    const swCX = (sw.x0 + sw.x1) * 0.5;
    const swDoorZ = (sw.landZ + sw.z1) * 0.5;

    // Preserve Exterior Signage, Front/Side Canopies & Rear 3-Bay Raised Concrete Loading Dock while inside!
    B.addBox(0, 11.2, hd + 0.42, 40.0, 2.5, 0.85, '#0f172a', false);
    B.addBox(0, 12.25, hd + 0.88, 35.0, 0.48, 0.20, '#38bdf8', false);
    B.addBox(0, 11.60, hd + 0.88, 26.0, 0.26, 0.20, '#f59e0b', false);
    B.addBox(0, 4.15, hd + 2.1, 18.0, 0.32, 4.2, '#1e293b', false, true);
    B.addBox(0, 4.10, hd + 4.1, 17.2, 0.24, 0.24, '#38bdf8', false);
    B.addBox(-8.4, 0, hd + 3.8, 0.45, 4.15, 0.45, '#475569', true, true);
    B.addBox(8.4, 0, hd + 3.8, 0.45, 4.15, 0.45, '#475569', true, true);
    for (const sSide of [-1, 1]) {
        B.addBox(sSide * (hw + 1.4), 3.75, 26.8, 2.8, 0.28, 10.0, '#1e293b', false, true);
        B.addBox(sSide * (hw + 2.75), 3.72, 26.8, 0.20, 0.20, 9.2, '#38bdf8', false);
    }

    // Matching Exterior Rear `+1.22 m` 3-Bay Concrete Loading Dock Platform, Canopy, Bumpers & Steps
    B.addFloorSlab(0, 1.22, -hd - 1.8, 48.0, 3.6, 'concrete', 1.28, true);
    B.addBox(0, 5.45, -hd - 2.0, 48.4, 0.34, 4.0, '#334155', true, true);
    B.addStaircaseX(-27.2, -24.0, -hd - 1.8, 0.12, 1.22, 2.8, '#94a3b8', 2);
    for (const dx of [-16, 0, 16]) {
        // Exterior & interior steel roll-up receiving dock door panels
        B.addBox(dx, 1.22, -hd - 0.04, 3.6, 3.85, 0.16, '#1e293b', false, true);
        B.addBox(dx, y1 + 0.12, -hd + 0.36, 3.6, 3.85, 0.12, '#475569', false, true);
        // Exterior rubber dock bumpers & yellow safety bollards
        B.addBox(dx - 1.85, 0.10, -hd - 3.65, 0.36, 1.15, 0.42, '#0f172a', true);
        B.addBox(dx + 1.85, 0.10, -hd - 3.65, 0.36, 1.15, 0.42, '#0f172a', true);
        B.addBox(dx - 2.35, 0.0, -hd - 3.95, 0.28, 1.25, 0.28, '#facc15', true);
        B.addBox(dx + 2.35, 0.0, -hd - 3.95, 0.28, 1.25, 0.28, '#facc15', true);
        // Interior steel dock leveler plates & yellow bollards
        B.addBox(dx, y1, -hd + 1.8, 3.4, 0.05, 2.6, '#475569', false, true);
        B.addBox(dx - 2.1, y1, -hd + 0.9, 0.28, 1.35, 0.28, '#facc15', true);
        B.addBox(dx + 2.1, y1, -hd + 0.9, 0.28, 1.35, 0.28, '#facc15', true);
    }

    /* ========================================================================
     * FLOOR 1 (y = 0.28): CONCOURSE, FOUNTAIN, SUITES 101–108 & FREIGHT DOCKS
     * ======================================================================== */
    B.addFloorSlab(0, y1, 0, bldg.w, bldg.d, 'tile', 0.44, true);
    // Industrial concrete deck across the entire Floor 1 Rear Freight Receiving Hall (`-31.68..-22.0`)
    B.addFloorSlab(0, y1 + 0.02, (inZ0 + rearDivZ) * 0.5, bldg.w - 0.8, (rearDivZ - inZ0) - 0.1, 'concrete', 0.02, false);

    // Exterior Perimeter Walls (Floor 1)
    B.addWallX(-hw, hw, hd - 0.16, y1, fH, extT, '#e8e4dc', [
        { uCenter: 0, width: 5.6, yBottom: 0, yTop: 3.2, glass: false },
        { uCenter: -14.0, width: 15.0, yBottom: 0.75, yTop: 3.8, glass: true },
        { uCenter: 14.0, width: 15.0, yBottom: 0.75, yTop: 3.8, glass: true },
        { uCenter: -36.0, width: 14.0, yBottom: 0.85, yTop: 3.6, glass: true },
        { uCenter: 36.0, width: 14.0, yBottom: 0.85, yTop: 3.6, glass: true }
    ]);
    B.addWallX(-hw, hw, -hd + 0.16, y1, fH, extT, '#e8e4dc', [
        { uCenter: -40, width: 2.2, yBottom: 0, yTop: 2.55, glass: false },
        { uCenter: 40, width: 2.2, yBottom: 0, yTop: 2.55, glass: false }
    ]);
    B.addWallZ(inZ0, inZ1, -hw + 0.16, y1, fH, extT, '#e8e4dc', [
        { uCenter: 26.8, width: 4.4, yBottom: 0, yTop: 3.0, glass: false }
    ]);
    B.addWallZ(inZ0, inZ1, hw - 0.16, y1, fH, extT, '#e8e4dc', [
        { uCenter: 26.8, width: 4.4, yBottom: 0, yTop: 3.0, glass: false }
    ]);

    // Front Boulevard Entrance, West/East Parking-Lot Customer Entrances & Rear Service Fire Exits
    B.addDoor({
        ux: 0, y0: y1, uz: hd - 0.16, width: 5.6, height: 3.2, wallThick: extT, alongX: true,
        label: 'Solstice Galleria Main Entrance', isSliding: true, isExterior: true
    });
    B.addDoor({
        ux: -hw + 0.16, y0: y1, uz: 26.8, width: 4.4, height: 3.0, wallThick: extT, alongX: false,
        label: 'West Parking Entrance', isSliding: true, isExterior: true
    });
    B.addDoor({
        ux: hw - 0.16, y0: y1, uz: 26.8, width: 4.4, height: 3.0, wallThick: extT, alongX: false,
        label: 'East Parking Entrance', isSliding: true, isExterior: true
    });
    B.addDoor({
        ux: -40, y0: y1, uz: -hd + 0.16, width: 2.2, height: 2.55, wallThick: extT, alongX: true,
        label: 'Freight Bay Fire Exit (West)', isFireExit: true, isExterior: true
    });
    B.addDoor({
        ux: 40, y0: y1, uz: -hd + 0.16, width: 2.2, height: 2.55, wallThick: extT, alongX: true,
        label: 'Freight Bay Fire Exit (East)', isFireExit: true, isExterior: true
    });

    // Floor 1 Suites 101–108 + Dedicated Back-of-House Storage Rooms + West/East Service Corridors
    buildMallRetailAndStorageFloor(B, 0, y1, innerH1, {
        inX0, inX1, shopWallX, stockWallX, corrWallX, bayCenters, zStart: zSuiteStart, zEnd: zSuiteEnd
    }, openTenantHooks);

    // Wall separating Floor 1 Customer Atrium from Floor 1 Rear Freight Receiving Bay (`uz = -22.0`)
    // Spans `ux = -46.5 .. +46.5`, leaving the West & East Service Corridors (`|ux| = 46.5..51.68`) wide open!
    B.addWallX(-corrWallX, corrWallX, rearDivZ, y1, innerH1, 0.24, '#cbd5e1', [
        { uCenter: -14.5, width: 2.2, yBottom: 0, yTop: 2.65, glass: false },
        { uCenter: 14.5, width: 2.2, yBottom: 0, yTop: 2.65, glass: false }
    ]);
    B.addDoor({
        ux: -14.5, y0: y1, uz: rearDivZ, width: 2.2, height: 2.65, wallThick: 0.24, alongX: true,
        label: 'Receiving Dock Access (West)', color: '#475569'
    });
    B.addDoor({
        ux: 14.5, y0: y1, uz: rearDivZ, width: 2.2, height: 2.65, wallThick: 0.24, alongX: true,
        label: 'Receiving Dock Access (East)', color: '#475569'
    });

    // Floor 1 Rear Freight Receiving Hall Fixtures (Receiving Clerk Counter, Pallet Racks, Staging Lanes)
    B.addCounter(-8.5, y1, -23.6, 3.6, true, { baseColor: '#334155', topColor: '#e2e8f0' });
    B.addBox(-9.2, y1 + 1.15, -23.6, 0.68, 0.42, 0.06, '#0f172a', false);
    B.addBox(-9.2, y1 + 1.17, -23.56, 0.60, 0.34, 0.04, '#38bdf8', false);
    // Staging pallet racks neatly flanking the 3 loading dock bays
    for (const rx of [-22.5, 8.2, 23.0]) {
        B.addBox(rx, y1, -24.2, 4.4, 3.2, 1.4, '#475569', true, true);
        B.addBox(rx, y1 + 1.35, -24.2, 4.45, 0.12, 1.45, '#f97316', false, true);
        B.addBox(rx, y1 + 2.65, -24.2, 4.45, 0.12, 1.45, '#f97316', false, true);
    }
    // Yellow safety lane markings guiding pallets from the 3 docks into the Freight Elevator & Service Corridors
    B.addBox(0, y1 + 0.032, -26.4, 92.0, 0.01, 0.18, '#facc15', false);
    for (const lx of [-42, -24, -8, 8, 24, 42]) {
        B.addLightPanel(lx, y1 + innerH1 - 0.05, -26.8, 2.4, 4.2);
    }

    // Central Atrium Fountain Court `(0, +5.5)` & Seating
    B.addBox(0, y1 + 0.014, 5.5, 14.0, 0.016, 18.0, '#c9d2de', false);
    B.addBox(0, y1 + 0.022, 5.5, 12.2, 0.016, 16.2, '#dde3ec', false);
    B.addCyl(0, y1, 5.5, 3.6, 0.56, '#cbd5e1', true);
    B.addCyl(0, y1 + 0.52, 5.5, 3.15, 0.08, '#38bdf8', false);
    B.addCyl(0, y1 + 0.55, 5.5, 0.85, 1.35, '#e2e8f0', true);
    B.addCyl(0, y1 + 1.85, 5.5, 1.45, 0.24, '#cbd5e1', false);
    B.addCyl(0, y1 + 2.08, 5.5, 0.22, 1.25, '#bae6fd', false);
    for (const px of [-4.8, 4.8]) {
        for (const pz of [0.8, 10.2]) B.addPlant(px, y1, pz);
    }

    // Front Concourse Mall Directory Kiosk, Benches & Planters
    B.addBox(0, y1, 24.5, 3.0, 2.25, 0.42, '#1e293b', true, true);
    B.addBox(0, y1 + 1.35, 24.5, 2.5, 1.25, 0.46, '#38bdf8', false);
    B.addBench(-24.0, y1, 26.8, 3.6, true, { color: '#64748b' });
    B.addBench(24.0, y1, 26.8, 3.6, true, { color: '#64748b' });
    B.addBench(12.5, y1, 26.8, 3.6, false, { color: '#475569' });
    B.addPlant(-6.8, y1, 29.8);
    B.addPlant(6.8, y1, 29.8);
    B.addPlant(-44.0, y1, 29.5);
    B.addPlant(44.0, y1, 29.5);

    // Grand Central Mall Staircase climbing from Ground Concourse (`uz = -7.5`) up to Floor 2 Rear Balcony (`uz = -18.0`)
    B.addStaircaseZ(0, -7.5, -18.0, y1, y2, 3.8, '#cbd5e1', 2, false);

    // Floor 1 Promenade & Concourse Ceiling Lights
    for (const side of [-1, 1]) {
        for (const lz of [-19, -10, -1, 8, 17, 26.5]) {
            B.addLightPanel(side * 14.5, y1 + innerH1 - 0.05, lz, 2.0, 3.6);
        }
        B.addLightPanel(side * 34.0, y1 + innerH1 - 0.05, 26.8, 4.5, 2.2);
    }
    B.addLightPanel(0, y1 + innerH1 - 0.05, 26.8, 5.0, 2.2);

    /* ========================================================================
     * FLOOR 2 (y = 5.68): MEZZANINE GALLERY, SUITES 201–208 & FREIGHT CORRIDOR
     * ======================================================================== */
    // Exact 5-Strip + 2-Landing Floor 2 Structural Slab cutting cleanly around BOTH:
    //  (1) Central Skylight Atrium `[-11..+11, -18..+18]`
    //  (2) Rear Back-of-House Service Stairwell `[+29.0..+34.6, -30.8..-25.0]`
    B.addFloorSlab(0, y2, (atrHZ + inZ1) * 0.5, inX1 - inX0, inZ1 - atrHZ, 'tile', slabT, true);
    B.addFloorSlab((inX0 - atrHX) * 0.5, y2, 0, (-atrHX) - inX0, atrHZ * 2, 'tile', slabT, true);
    B.addFloorSlab((atrHX + inX1) * 0.5, y2, 0, inX1 - atrHX, atrHZ * 2, 'tile', slabT, true);
    B.addFloorSlab((inX0 + sw.x0) * 0.5, y2, (inZ0 - atrHZ) * 0.5, sw.x0 - inX0, (-atrHZ) - inZ0, 'tile', slabT, true);
    B.addFloorSlab((sw.x1 + inX1) * 0.5, y2, (inZ0 - atrHZ) * 0.5, inX1 - sw.x1, (-atrHZ) - inZ0, 'tile', slabT, true);
    B.addFloorSlab(swCX, y2, (sw.landZ - atrHZ) * 0.5, sw.x1 - sw.x0, (-atrHZ) - sw.landZ, 'tile', slabT, true);
    B.addFloorSlab(swCX, y2, (inZ0 + sw.z0) * 0.5, sw.x1 - sw.x0, sw.z0 - inZ0, 'concrete', slabT, true);
    // Concrete floor overlay across Floor 2's Rear Back-of-House Freight Corridor (`uz = -31.68..-22.0`)
    B.addFloorSlab((inX0 + sw.x0) * 0.5, y2 + 0.02, (inZ0 + rearDivZ) * 0.5, (sw.x0 - inX0) - 0.1, (rearDivZ - inZ0) - 0.1, 'concrete', 0.02, false);
    B.addFloorSlab((sw.x1 + inX1) * 0.5, y2 + 0.02, (inZ0 + rearDivZ) * 0.5, (inX1 - sw.x1) - 0.1, (rearDivZ - inZ0) - 0.1, 'concrete', 0.02, false);
    B.addFloorSlab(swCX, y2 + 0.02, (sw.landZ + rearDivZ) * 0.5, (sw.x1 - sw.x0) - 0.1, (rearDivZ - sw.landZ) - 0.1, 'concrete', 0.02, false);

    // Exterior Perimeter Walls (Floor 2 — bright boulevard-facing gallery windows + rear clerestory)
    B.addWallX(-hw, hw, hd - 0.16, y2, innerH2, extT, '#e8e4dc', [
        { uCenter: 0, width: 16.0, yBottom: 0.75, yTop: 3.85, glass: true },
        { uCenter: -22.0, width: 16.0, yBottom: 0.95, yTop: 3.75, glass: true },
        { uCenter: 22.0, width: 16.0, yBottom: 0.95, yTop: 3.75, glass: true },
        { uCenter: -41.0, width: 12.0, yBottom: 0.95, yTop: 3.65, glass: true },
        { uCenter: 41.0, width: 12.0, yBottom: 0.95, yTop: 3.65, glass: true }
    ]);
    B.addWallX(-hw, hw, -hd + 0.16, y2, innerH2, extT, '#e8e4dc', [
        { uCenter: 0, width: 18.0, yBottom: 1.4, yTop: 3.6, glass: true },
        { uCenter: -24.0, width: 12.0, yBottom: 1.4, yTop: 3.6, glass: true },
        { uCenter: 24.0, width: 12.0, yBottom: 1.4, yTop: 3.6, glass: true }
    ]);
    B.addWallZ(inZ0, inZ1, -hw + 0.16, y2, innerH2, extT, '#e8e4dc', []);
    B.addWallZ(inZ0, inZ1, hw - 0.16, y2, innerH2, extT, '#e8e4dc', []);

    // Floor 2 Suites 201–208 + Dedicated Back-of-House Storage Rooms + West/East Service Corridors
    buildMallRetailAndStorageFloor(B, 1, y2, innerH2, {
        inX0, inX1, shopWallX, stockWallX, corrWallX, bayCenters, zStart: zSuiteStart, zEnd: zSuiteEnd
    }, openTenantHooks);

    // Partition separating Floor 2 Public Rear Balcony (`-22..-18`) from Floor 2 Rear Freight Hall (`-31.68..-22`)
    B.addWallX(-corrWallX, corrWallX, rearDivZ, y2, innerH2, 0.24, '#cbd5e1', [
        { uCenter: -14.5, width: 2.2, yBottom: 0, yTop: 2.65, glass: false },
        { uCenter: 14.5, width: 2.2, yBottom: 0, yTop: 2.65, glass: false }
    ]);
    B.addDoor({
        ux: -14.5, y0: y2, uz: rearDivZ, width: 2.2, height: 2.65, wallThick: 0.24, alongX: true,
        label: 'Floor 2 Freight Corridor (West)', color: '#475569'
    });
    B.addDoor({
        ux: 14.5, y0: y2, uz: rearDivZ, width: 2.2, height: 2.65, wallThick: 0.24, alongX: true,
        label: 'Floor 2 Freight Corridor (East)', color: '#475569'
    });
    // Floor 2 Rear Freight Hall staging racks, safety stripe & ceiling lights
    for (const rx of [-12.0, 0, 12.0]) {
        B.addBox(rx, y2, -30.6, 5.2, 2.8, 1.15, '#475569', true, true);
        B.addBox(rx, y2 + 1.3, -30.6, 5.25, 0.10, 1.2, '#f97316', false, true);
    }
    B.addBox(-10.0, y2 + 0.032, -26.8, 74.0, 0.01, 0.18, '#facc15', false);
    for (const lx of [-42, -22, -6, 10, 24, 42]) {
        B.addLightPanel(lx, y2 + innerH2 - 0.05, -26.8, 2.4, 3.8);
    }

    // Sleek Glass & Steel Atrium Balcony Balustrades framing the `22 m x 36 m` Floor 2 Skylight Well
    for (const side of [-1, 1]) {
        const bx = side * (atrHX + 0.08);
        B.addBox(bx, y2, 0, 0.16, 0.14, atrHZ * 2, '#64748b', true, true);
        B.addGlass(bx, y2 + 0.14, 0, 0.08, 0.92, atrHZ * 2, true);
        B.addBox(bx, y2 + 1.06, 0, 0.14, 0.07, atrHZ * 2 + 0.14, '#334155', false, true);
    }
    // Front Atrium Balcony Rail (`uz = +18.08`, full 22 m span)
    B.addBox(0, y2, atrHZ + 0.08, atrHX * 2, 0.14, 0.16, '#64748b', true, true);
    B.addGlass(0, y2 + 0.14, atrHZ + 0.08, atrHX * 2, 0.92, 0.08, true);
    B.addBox(0, y2 + 1.06, atrHZ + 0.08, atrHX * 2 + 0.14, 0.07, 0.14, '#334155', false, true);
    // Rear Atrium Balcony Rail (`uz = -18.08`, split cleanly around the 4.0 m Grand Staircase landing!)
    for (const side of [-1, 1]) {
        const rx0 = side < 0 ? -atrHX : 2.0;
        const rx1 = side < 0 ? -2.0 : atrHX;
        const rw = rx1 - rx0;
        const rcx = (rx0 + rx1) * 0.5;
        B.addBox(rcx, y2, -atrHZ - 0.08, rw, 0.14, 0.16, '#64748b', true, true);
        B.addGlass(rcx, y2 + 0.14, -atrHZ - 0.08, rw, 0.92, 0.08, true);
        B.addBox(rcx, y2 + 1.06, -atrHZ - 0.08, rw, 0.07, 0.14, '#334155', false, true);
    }

    // Floor 2 Boulevard-Facing Overlook Lounge & Upper Café Terrace (`uz = +22 .. +31.68`)
    B.addRug(0, y2, 26.8, 9.5, 4.6, '#334155');
    B.addSofa(-2.6, y2, 26.8, '+x', '#3b5978', 2.6);
    B.addSofa(2.6, y2, 26.8, '-x', '#3b5978', 2.6);
    B.addBox(0, y2, 26.8, 1.5, 0.42, 2.2, '#7c5838', true);
    for (const tx of [-38.0, -30.0, -22.0, 22.0, 30.0, 38.0]) {
        B.addTableAndChairs(tx, y2, 27.2, 1.5, 1.5, 4);
    }
    B.addPlant(-6.4, y2, 29.8);
    B.addPlant(6.4, y2, 29.8);
    B.addPlant(-45.5, y2, 29.5);
    B.addPlant(45.5, y2, 29.5);

    // Floor 2 Promenade & Gallery Ceiling Lighting
    for (const side of [-1, 1]) {
        for (const lz of [-19, -10, -1, 8, 17, 26.5]) {
            B.addLightPanel(side * 14.5, y2 + innerH2 - 0.05, lz, 2.0, 3.6);
        }
        B.addLightPanel(side * 30.0, y2 + innerH2 - 0.05, 26.8, 5.2, 2.2);
    }
    B.addLightPanel(0, y2 + innerH2 - 0.05, 26.8, 5.2, 2.2);
    B.addLightPanel(0, y2 + innerH2 - 0.05, -20.0, 5.2, 1.8);

    /* ========================================================================
     * VERTICAL CIRCULATION:
     *  (A) Front Panoramic Glass Customer Elevator
     *  (B) Rear Heavy-Duty Back-of-House Freight Elevator
     *  (C) Rear Walkable 2-Flight Concrete Back-of-House Service Stairwell
     * ======================================================================== */
    for (let fl = 0; fl < 2; fl++) {
        const fy = fl === 0 ? y1 : y2;
        const fh = fl === 0 ? innerH1 : innerH2;

        // (A) Front Panoramic Glass Customer Elevator
        const cHW = custElev.hw;
        B.addWallZ(custElev.uz - cHW, custElev.uz + cHW, custElev.ux - cHW, fy, fh, 0.18, '#334155', [
            { uCenter: custElev.uz, width: 2.2, yBottom: 0.4, yTop: fh - 0.5, glass: true }
        ]);
        B.addWallX(custElev.ux - cHW, custElev.ux + cHW, custElev.uz - cHW, fy, fh, 0.18, '#334155', [
            { uCenter: custElev.ux, width: 2.2, yBottom: 0.4, yTop: fh - 0.5, glass: true }
        ]);
        B.addWallX(custElev.ux - cHW, custElev.ux + cHW, custElev.uz + cHW, fy, fh, 0.18, '#334155', [
            { uCenter: custElev.ux, width: 2.2, yBottom: 0.4, yTop: fh - 0.5, glass: true }
        ]);
        B.addWallZ(custElev.uz - cHW, custElev.uz + cHW, custElev.ux + cHW, fy, fh, 0.18, '#475569', [
            { uCenter: custElev.uz, width: 2.2, yBottom: 0, yTop: 2.75, glass: false }
        ]);
        B.addBox(custElev.ux + cHW + 0.12, fy + 2.92, custElev.uz, 0.08, 0.22, 1.35, '#38bdf8', false);
        B.addLightPanel(custElev.ux, fy + fh - 0.05, custElev.uz, 1.5, 1.5);

        // (B) Rear Heavy-Duty Back-of-House Freight Elevator (opens +X into Rear Freight Hall)
        const fHW = freightElev.hw;
        B.addWallZ(freightElev.uz - fHW, freightElev.uz + fHW, freightElev.ux - fHW, fy, fh, 0.22, '#334155', []);
        B.addWallX(freightElev.ux - fHW, freightElev.ux + fHW, freightElev.uz - fHW, fy, fh, 0.22, '#334155', []);
        B.addWallX(freightElev.ux - fHW, freightElev.ux + fHW, freightElev.uz + fHW, fy, fh, 0.22, '#334155', []);
        B.addWallZ(freightElev.uz - fHW, freightElev.uz + fHW, freightElev.ux + fHW, fy, fh, 0.22, '#475569', [
            { uCenter: freightElev.uz, width: 2.8, yBottom: 0, yTop: 3.0, glass: false }
        ]);
        B.addBox(freightElev.ux + fHW + 0.14, fy + 3.16, freightElev.uz, 0.08, 0.26, 1.85, '#f59e0b', false);
        B.addBox(freightElev.ux - fHW + 0.18, fy + 0.95, freightElev.uz, 0.08, 0.08, 3.2, '#cbd5e1', false, true);
        B.addLightPanel(freightElev.ux, fy + fh - 0.05, freightElev.uz, 2.0, 2.0);

        // (C) Rear Back-of-House Service Stairwell (`ux: +29.0..+34.6, uz: -30.8..-23.0`)
        B.addWallX(sw.x0 - 0.12, sw.x1 + 0.12, sw.z0, fy, fh, 0.22, '#64748b', []);
        B.addWallX(sw.x0 - 0.12, sw.x1 + 0.12, sw.z1, fy, fh, 0.22, '#64748b', []);
        B.addWallZ(sw.z0, sw.z1, sw.x1, fy, fh, 0.22, '#64748b', []);
        B.addWallZ(sw.z0, sw.z1, sw.x0, fy, fh, 0.22, '#64748b', [
            { uCenter: swDoorZ, width: 1.6, yBottom: 0, yTop: 2.45, glass: false }
        ]);
        B.addDoor({
            ux: sw.x0, y0: fy, uz: swDoorZ, width: 1.6, height: 2.45, wallThick: 0.22, alongX: false,
            label: `Service Stairwell (Floor ${fl + 1})`, isFireExit: true
        });
        B.addLightPanel(swCX, fy + fh - 0.05, swDoorZ, 1.6, 1.2);

        if (fl === 0) {
            const yMid = fy + fH * 0.5;
            B.addFloorSlab(swCX, yMid, (sw.z0 + sw.midZ) * 0.5, (sw.x1 - sw.x0) - 0.24, sw.midZ - sw.z0, 'concrete', 0.22, true);
            B.addStaircaseZ(swCX + 1.32, sw.landZ, sw.midZ, fy, yMid, 2.35, '#94a3b8', -1);
            B.addStaircaseZ(swCX - 1.32, sw.midZ, sw.landZ, yMid, y2, 2.35, '#94a3b8', 1);
        } else {
            // Open tubular steel top-landing guardrail grounded cleanly on Floor 2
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
     * ROOF DECK & RAISED GLASS SKYLIGHT ATRIUM MONITOR (Pours Daylight Inside!)
     * ======================================================================== */
    B.addFloorSlabWithHole(bldg.w, bldg.d, yRoof, -atrHX, atrHX, -atrHZ, atrHZ, '#475569', roofT, true);

    const skyH = 1.95;
    B.addWallZ(-atrHZ, atrHZ, -atrHX, yRoof, skyH, 0.24, '#334155', [
        { uCenter: 0, width: atrHZ * 2 - 2.0, yBottom: 0.25, yTop: skyH - 0.18, glass: true }
    ]);
    B.addWallZ(-atrHZ, atrHZ, atrHX, yRoof, skyH, 0.24, '#334155', [
        { uCenter: 0, width: atrHZ * 2 - 2.0, yBottom: 0.25, yTop: skyH - 0.18, glass: true }
    ]);
    B.addWallX(-atrHX, atrHX, atrHZ, yRoof, skyH, 0.24, '#334155', [
        { uCenter: 0, width: atrHX * 2 - 2.0, yBottom: 0.25, yTop: skyH - 0.18, glass: true }
    ]);
    B.addWallX(-atrHX, atrHX, -atrHZ, yRoof, skyH, 0.24, '#334155', [
        { uCenter: 0, width: atrHX * 2 - 2.0, yBottom: 0.25, yTop: skyH - 0.18, glass: true }
    ]);

    B.addGlass(0, yRoof + skyH - 0.10, 0, atrHX * 2 + 0.4, 0.14, atrHZ * 2 + 0.4, true);
    for (let rz = -15; rz <= 15; rz += 6) {
        B.addBox(0, yRoof + skyH - 0.22, rz, atrHX * 2 + 0.6, 0.26, 0.30, '#1e293b', false, true);
    }

    const [cElX, cElZ] = B.toLocal(custElev.ux, custElev.uz);
    const [fElX, fElZ] = B.toLocal(freightElev.ux, freightElev.uz);

    const customerElevator = {
        lx: cElX,
        lz: cElZ,
        ux: custElev.ux,
        uz: custElev.uz,
        halfW: custElev.hw,
        halfD: custElev.hw,
        maxFloor: 1,
        floorH: fH,
        baseY: y1,
        label: 'ELEV',
        floorLabels: [
            'Floor 1 • Main Concourse',
            'Floor 2 • Upper Gallery'
        ]
    };

    const freightElevator = {
        lx: fElX,
        lz: fElZ,
        ux: freightElev.ux,
        uz: freightElev.uz,
        halfW: freightElev.hw,
        halfD: freightElev.hw,
        maxFloor: 1,
        floorH: fH,
        baseY: y1,
        label: 'FREIGHT',
        floorLabels: [
            'Floor 1 • Freight Receiving Dock',
            'Floor 2 • Back-of-House Service'
        ]
    };

    const compiled = B.buildGroup();
    if (bldg._blueprintMode) {
        return {
            compiled,
            elevator: customerElevator,
            elevators: [customerElevator, freightElevator],
            stairwell: null,
            mirror: 1,
            activeFloor: 0
        };
    }
    const interactables = [];
    const updaters = [];
    const onUnload = [];

    // Run optional `postBuild(grp, ctx)` hooks for any active retail shop modules in `mallShops/`
    for (let i = 0; i < openTenantHooks.length; i++) {
        const { tenant, suiteCtx } = openTenantHooks[i];
        try {
            tenant.postBuild(compiled.grp, {
                ...suiteCtx,
                B,
                bldg,
                createShopClerkNPC,
                createShopInteractable: (opts) => createShopInteractable({ B, grp: compiled.grp, ...opts }),
                addInteractable: (item) => { if (item) interactables.push(item); },
                addUpdater: (fn) => { if (typeof fn === 'function') updaters.push(fn); },
                addOnUnload: (fn) => { if (typeof fn === 'function') onUnload.push(fn); }
            });
        } catch (err) {
            console.error(`Failed postBuild for mall tenant Suite ${suiteCtx.suiteNum}:`, err);
        }
    }

    return {
        compiled,
        elevator: customerElevator,
        elevators: [customerElevator, freightElevator],
        interactables,
        updaters,
        onUnload,
        stairwell: null,
        mirror: 1,
        activeFloor: 0
    };
}