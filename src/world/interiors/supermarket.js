/**
 * Fresh Market Supermarket Walk-In Interior (with 2-Bay Rear Receiving Loading Dock)
 *
 * Matches `citySupermarket.js` (`w = 64 m`, `d = 42 m`, `h = 11 m`):
 *  - Bright front storefront glass, automatic sliding doors & 6 checkout lanes
 *  - 5 double-sided stocked grocery aisles & perimeter refrigerated coolers
 *  - Rear stockroom with 2 industrial receiving dock doors, yellow safety bollards,
 *    matching exterior `+1.22 m` concrete loading dock platform, rubber bumpers, steel
 *    overhead dock canopy, concrete side steps, and separated rear Fire Exit (`ux = -22`).
 */

import { mulberry } from '../../math.js';
import { createInteriorBuilder, PRODUCT_COLORS } from './builder.js';

export function buildSupermarketInterior(bldg) {
    const rnd = mulberry(bldg.seed * 67 + 419);
    const B = createInteriorBuilder(bldg, 1);
    const hw = bldg.w / 2; // 32 m
    const hd = bldg.d / 2; // 21 m
    const y0 = 0.28;
    const h = bldg.h;      // 11 m
    const wallH = h - 0.34;

    // Bright supermarket floor & roof deck
    B.addFloorSlab(0, y0, 0, bldg.w, bldg.d, 'tile', 0.44, true);
    B.addFloorSlab(0, y0 + h, 0, bldg.w, bldg.d, '#cbd5e1', 0.34, true);

    // Perimeter walls: wide front storefront glass & sliding entrance, rear Fire Exit at `ux = -22`
    B.addWallX(-hw, hw, hd - 0.16, y0, wallH, 0.32, '#f8fafc', [
        { uCenter: 0, width: 4.4, yBottom: 0, yTop: 3.0, glass: false },
        { uCenter: -15.5, width: 19.0, yBottom: 0.9, yTop: 4.6, glass: true },
        { uCenter: 15.5, width: 19.0, yBottom: 0.9, yTop: 4.6, glass: true }
    ]);
    B.addWallX(-hw, hw, -hd + 0.16, y0, wallH, 0.32, '#f8fafc', [
        { uCenter: -22, width: 2.2, yBottom: 0, yTop: 2.55, glass: false }
    ]);
    B.addWallZ(-hd + 0.32, hd - 0.32, -hw + 0.16, y0, wallH, 0.32, '#f8fafc', []);
    B.addWallZ(-hd + 0.32, hd - 0.32, hw - 0.16, y0, wallH, 0.32, '#f8fafc', []);

    // Exterior orange fascia & green Fresh Market sign preserved while inside
    B.addBox(0, 8.2, hd + 0.45, 52, 2.2, 1.2, '#f97316', false);
    B.addBox(0, 11.0, hd + 0.65, 32, 3.2, 1.0, '#22c55e', false);

    // Matching Exterior Rear Concrete Loading Dock Platform (`uz = -21 .. -24.6`), Canopy, Bumpers & Steps
    B.addFloorSlab(0, 1.22, -hd - 1.8, 24.0, 3.6, 'concrete', 1.28, true);
    B.addBox(0, 5.45, -hd - 2.0, 24.4, 0.32, 4.0, '#334155', true, true);
    B.addStaircaseX(-15.2, -12.0, -hd - 1.8, 0.12, 1.22, 2.8, '#94a3b8', 2);
    for (const dx of [-5.5, 5.5]) {
        // Exterior & interior steel roll-up receiving dock door panels
        B.addBox(dx, 1.22, -hd - 0.04, 3.6, 3.85, 0.16, '#1e293b', false, true);
        B.addBox(dx, y0 + 0.12, -hd + 0.36, 3.6, 3.85, 0.12, '#475569', false, true);
        // Exterior rubber dock bumpers & yellow bollards
        B.addBox(dx - 1.85, 0.10, -hd - 3.65, 0.36, 1.15, 0.42, '#0f172a', true);
        B.addBox(dx + 1.85, 0.10, -hd - 3.65, 0.36, 1.15, 0.42, '#0f172a', true);
        B.addBox(dx - 2.35, 0.0, -hd - 3.95, 0.28, 1.25, 0.28, '#facc15', true);
        B.addBox(dx + 2.35, 0.0, -hd - 3.95, 0.28, 1.25, 0.28, '#facc15', true);
        // Interior dock leveler steel plate & yellow safety bollards
        B.addBox(dx, y0, -hd + 1.8, 3.4, 0.05, 2.6, '#475569', false, true);
        B.addBox(dx - 2.1, y0, -hd + 0.9, 0.28, 1.3, 0.28, '#facc15', true);
        B.addBox(dx + 2.1, y0, -hd + 0.9, 0.28, 1.3, 0.28, '#facc15', true);
    }

    // Automatic front sliding doors & rear Fire Exit (safely left of dock bays at ux = -22)
    B.addDoor({
        ux: 0, y0, uz: hd - 0.16, width: 4.4, height: 3.0, wallThick: 0.32, alongX: true,
        label: 'Supermarket Entrance', isSliding: true, isExterior: true
    });
    B.addDoor({
        ux: -22, y0, uz: -hd + 0.16, width: 2.2, height: 2.5, wallThick: 0.32, alongX: true,
        label: 'Fire Exit (Rear)', isFireExit: true, isExterior: true
    });

    // 6 Front Checkout Lanes
    for (const cx of [-21, -13.5, -6.5, 6.5, 13.5, 21]) {
        B.addBox(cx, y0, 13.8, 1.25, 0.96, 3.6, '#334155', true);
        B.addBox(cx, y0 + 0.96, 13.8, 0.85, 0.06, 3.2, '#1e293b', false);
        B.addBox(cx + 0.35, y0 + 1.02, 14.9, 0.45, 0.38, 0.35, '#0f172a', false);
        B.addBox(cx, y0 + 2.4, 15.2, 0.55, 0.35, 0.12, '#22c55e', false);
    }

    // 5 Stocked Double-Sided Grocery Aisles
    for (let a = 0; a < 5; a++) {
        const ax = -20 + a * 10.0;
        B.addBox(ax, y0, 1.5, 1.4, 2.25, 15.6, '#e2e8f0', true);
        for (let seg = -6.2; seg <= 6.2; seg += 2.4) {
            for (let tier = 0; tier < 3; tier++) {
                const col = PRODUCT_COLORS[Math.floor(rnd() * PRODUCT_COLORS.length)];
                B.addBox(ax, y0 + 0.35 + tier * 0.62, 1.5 + seg, 1.52, 0.36, 1.85, col, false);
            }
        }
    }

    // Perimeter Refrigerated Produce & Dairy Coolers
    for (const sx of [-1, 1]) {
        B.addBox(sx * (hw - 1.2), y0, 1.5, 1.6, 2.5, 22, '#e2e8f0', true);
        B.addBox(sx * (hw - 1.9), y0 + 0.85, 1.5, 0.25, 1.35, 21, '#38bdf8', false);
    }

    // Rear Stockroom Partition & Double Swinging Doors
    const stockZ = -10.5;
    B.addWallX(-hw + 0.30, hw - 0.30, stockZ, y0, wallH, 0.24, '#cbd5e1', [
        { uCenter: 0, width: 2.8, yBottom: 0, yTop: 2.8, glass: false }
    ]);
    B.addDoor({
        ux: 0, y0, uz: stockZ, width: 2.8, height: 2.8, wallThick: 0.24, alongX: true,
        label: 'Stockroom Doors', color: '#475569'
    });

    // Stockroom Pallet Racks flanking the central rear receiving dock bays
    for (const px of [-26, -15, 15, 24]) {
        B.addBox(px, y0, -15.8, 3.2, 3.6, 2.2, '#64748b', true, true);
        B.addBox(px, y0 + 0.3, -15.8, 2.6, 1.1, 1.8, '#b45309', false);
        B.addBox(px, y0 + 2.0, -15.8, 2.6, 1.1, 1.8, '#65a30d', false);
    }

    // Bright Overhead Retail & Stockroom Lighting
    for (const lx of [-18, 0, 18]) {
        for (const lz of [-15, -2, 11]) {
            B.addLightPanel(lx, y0 + wallH - 0.04, lz, 2.2, 4.5);
        }
    }

    return {
        compiled: B.buildGroup(),
        elevator: null,
        stairwell: null,
        mirror: 1,
        activeFloor: 0
    };
}