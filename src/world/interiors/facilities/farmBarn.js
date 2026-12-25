/**
 * File: src/world/interiors/facilities/farmBarn.js
 * Walk-In Farm Agri-Barn Interior (`buildFarmBarnInterior`)
 *
 * Double sliding barn doors, stacked hay bales, crop harvest crates, sorting conveyor,
 * parked electric farm tractor, and walkable wooden staircase up to the timber hayloft.
 */

import { mulberry } from '../../../math.js';
import { createInteriorBuilder } from '../builder.js';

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

    // Timber Hayloft Mezzanine along the rear wall + Support Posts + Walkable Wooden Staircase
    B.addFloorSlab(-4.2, loftY, -5.8, 19.2, 6.0, 'wood', 0.24, true);
    for (const px of [-13.4, -4.2, 5.1]) {
        B.addBox(px, y0, -2.95, 0.32, loftY - y0 - 0.24, 0.32, '#78502e', true);
    }
    B.addBox(-4.2, loftY, -2.85, 19.2, 1.0, 0.12, '#78502e', true);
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