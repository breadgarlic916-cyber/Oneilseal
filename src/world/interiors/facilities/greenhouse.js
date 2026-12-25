/**
 * File: src/world/interiors/facilities/greenhouse.js
 * Walk-In Farm Hydroponic Greenhouse Interior (`buildGreenhouseInterior`)
 *
 * Translucent glass skylight shell, sliding climate airlock doors, 4 multi-tier hydroponic
 * grow racks, glowing magenta LED horticultural grow lights, nutrient tanks & control desk.
 */

import { createInteriorBuilder } from '../builder.js';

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

    // 4 Long Multi-Tier Hydroponic Grow Racks (2 Left Wing, 2 Right Wing) with Magenta Grow-Light Bars
    const leafCols = ['#4d7c0f', '#65a30d', '#16a34a', '#84cc16'];
    const leafCol = leafCols[(target.cropIdx || 0) % leafCols.length];
    for (const side of [-1, 1]) {
        for (const rz of [-4.6, 4.4]) {
            const rx = side * 11.4;
            const rackLen = 15.2;
            for (const px of [-rackLen / 2, 0, rackLen / 2]) {
                B.addBox(rx + px, y0, rz - 0.85, 0.14, 3.2, 0.14, '#94a3b8', false, true);
                B.addBox(rx + px, y0, rz + 0.85, 0.14, 3.2, 0.14, '#94a3b8', false, true);
            }
            for (let tier = 0; tier < 3; tier++) {
                const ty = y0 + 0.55 + tier * 1.05;
                B.addBox(rx, ty, rz, rackLen, 0.22, 1.85, '#e2e8f0', tier === 0, true);
                B.addBox(rx, ty + 0.22, rz, rackLen - 0.3, 0.34, 1.62, leafCol, false);
            }
            B.addLightPanel(rx, y0 + 4.1, rz, rackLen - 0.8, 0.45, true);
        }
    }

    // Stainless Hydroponic Nutrient Water Tanks & Irrigation Control Desk
    for (const tz of [-6.8, -4.4]) {
        B.addCyl(-20.0, y0, tz, 0.95, 3.4, '#cbd5e1', true);
    }
    B.addOfficeDesk(2.6, y0, hd - 2.6, -1);

    // Overhead white aisle lights
    for (const lx of [-10, 0, 10]) {
        B.addLightPanel(lx, y0 + h - 0.45, 0, 2.2, 1.2);
    }

    return { compiled: B.buildGroup(), elevator: null, stairwell: null, mirror: 1, activeFloor: 0 };
}