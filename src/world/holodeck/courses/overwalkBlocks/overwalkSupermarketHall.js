/**
 * File: src/world/holodeck/courses/overwalkBlocks/overwalkSupermarketHall.js
 * Level 2 Single-Story High-Bay Overwalk Supermarket Hall (`83.8 × 51.8 m`, `5.16 m` clear)
 * for Sim 3 • Module 9: Tier L Overwalk Supermarket Block (`92 × 60 m`)
 *
 * Features:
 *  - Panoramic South Overwalk Storefront (`7.2 m` grand market entrance + glowing fascia sign)
 *  - 6 Modern Checkout Lanes + Customer Service Desk
 *  - Fresh Produce Island Market & Artisan Bakery/Deli Wing (West)
 *  - 6 Long Double-Sided Dry-Goods Grocery Gondola Aisles (`4.1 m` wide shopping aisles!)
 *  - Perimeter Refrigerated Dairy, Beverage & Frozen Display Coolers (East & North)
 *  - North Backroom Stock & Cold-Storage Corridor (with East Service Stairwell + Heavy Freight Lift)
 *  - North-West Dual Customer Public Restrooms (`buildPublicRestroom` with `entrySide: '+z'`)
 */

import { addWallSpan, addInteriorFloorFinish } from '../../../architecture/roomTopology.js';
import { buildPublicRestroom } from '../../../architecture/prefabs/publicRestroom.js';

const AISLE_ACCENTS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#38bdf8', '#a855f7'];
const AISLE_LABELS = [
    ['AISLE 1 • BREAKFAST & GRAINS', 'CEREAL • OATS • BAKING'],
    ['AISLE 2 • PASTA & SAUCES', 'RICE • BEANS • CANNED GOODS'],
    ['AISLE 3 • SNACKS & CHIPS', 'CRACKERS • NUTS • CONFECTIONS'],
    ['AISLE 4 • BEVERAGES & COFFEE', 'TEA • SPARKLING WATER • JUICE'],
    ['AISLE 5 • HOUSEHOLD & PAPER', 'CLEANING • KITCHEN SUPPLIES'],
    ['AISLE 6 • PET & WELLNESS', 'PERSONAL CARE • ESSENTIALS']
];

export function buildSupermarketSalesFloor(H, { yBase = 5.00, innerH = 5.16 }) {
    const extT = 0.24;
    const stone = '#dcd7cc';
    const trim = '#0f766e';

    // =========================================================================
    // 1. EXTERIOR HIGH-BAY SUPERMARKET SHELL (`83.8 × 51.8 m`, `x = ±41.9, z = ±25.9`, `INT-04`)
    // =========================================================================
    // North Rear Wall (100% solid insulated masonry backing Restrooms & Cold-Storage Backroom!)
    H.addBox(0.0, yBase, -25.78, 83.80, innerH, extT, stone, true);

    // South Panoramic Storefront Wall (`z = +25.78`, `7.2 m` Grand Market Portal + full-height market windows!)
    addWallSpan(H, {
        axis: 'x', fixedCoord: 25.78, start: -41.9, end: 41.9, y0: yBase, h: innerH, t: extT, color: stone,
        openings: [
            { s0: -39.2, s1: -21.0, y0: yBase + 0.60, y1: yBase + 3.65 },
            { s0: -19.0, s1:  -5.6, y0: yBase + 0.60, y1: yBase + 3.65 },
            { s0:  -3.6, s1:   3.6, y0: yBase,        y1: yBase + 3.55, thresholdColor: '#94a3b8' },
            { s0:   5.6, s1:  19.0, y0: yBase + 0.60, y1: yBase + 3.65 },
            { s0:  21.0, s1:  39.2, y0: yBase + 0.60, y1: yBase + 3.65 }
        ]
    });
    for (const [gx, gw] of [[-30.1, 18.2], [-12.3, 13.4], [12.3, 13.4], [30.1, 18.2]]) {
        H.addGlass(gx, yBase + 0.60, 25.78, gw, 3.05, 0.06, true, '#bae6fd');
    }
    // South Storefront Canopy & Illuminated Green Brand Fascia Sign (`strictly flush outside +25.90`)
    H.addBox(0.0, yBase + 3.55, 27.10, 16.0, 0.24, 2.40, trim, false);
    H.addSign(0.0, yBase + 3.96, 28.36, 9.6, 0.64, 0, 1,
        'FRESH ORBIT SUPERMARKET', 'PRODUCE • BAKERY • DAIRY • DIRECT SEMI COLD-CHAIN', '#34d399');

    // West Wall (solid along Restrooms `-25.66..-16.0` & Bakery `-16..+8`, bright market window at Front Checkout `+10..+23`!)
    addWallSpan(H, {
        axis: 'z', fixedCoord: -41.78, start: -25.66, end: 25.66, y0: yBase, h: innerH, t: extT, color: stone,
        openings: [{ s0: 10.0, s1: 23.0, y0: yBase + 0.60, y1: yBase + 3.65 }]
    });
    H.addGlass(-41.78, yBase + 0.60, 16.5, 0.06, 3.05, 13.0, true, '#bae6fd');
    // East Wall (100% solid insulated wall backing the Refrigerated Dairy/Frozen Coolers & Freight Core!)
    H.addBox(41.78, yBase, 0.0, extT, innerH, 51.32, stone, true);

    // Exterior Architectural Pilasters (`flush outside ±25.90 & ±41.90`, `solid = true`)
    for (let px = -36; px <= 36; px += 12) {
        if (Math.abs(px) < 6) continue;
        H.addBox(px, yBase, -25.98, 0.42, innerH, 0.16, '#475569', true);
        H.addBox(px, yBase,  25.98, 0.42, innerH, 0.16, '#475569', true);
    }
    for (const pz of [-18, -6, 6, 18]) {
        H.addBox(-41.98, yBase, pz, 0.16, innerH, 0.42, '#475569', true);
        H.addBox( 41.98, yBase, pz, 0.16, innerH, 0.42, '#475569', true);
    }

    // =========================================================================
    // 2. STRICTLY DISJOINT FLOOR FINISHES (`INT-06`: Sales Floor + Backroom)
    // =========================================================================
    addInteriorFloorFinish(H, { x0: -41.66, x1: 41.66, z0: -16.41, z1: 25.66, yBase, color: '#e2e0da' });
    addInteriorFloorFinish(H, { x0: -30.31, x1: 35.52, z0: -25.66, z1: -16.59, yBase, color: '#64748b' });
    addInteriorFloorFinish(H, { x0:  35.52, x1: 38.72, z0: -22.34, z1: -16.59, yBase, color: '#64748b' });

    // =========================================================================
    // 3. NORTH BACKROOM PARTITION (`z = -16.50`), DUAL CUSTOMER RESTROOMS & FREIGHT CORE
    // =========================================================================
    addWallSpan(H, {
        axis: 'x', fixedCoord: -16.50, start: -41.66, end: 41.66, y0: yBase, h: innerH, t: 0.18, color: '#cbd5e1',
        openings: [
            { s0: -38.10, s1: -36.30, y0: yBase, y1: yBase + 2.55, thresholdColor: '#94a3b8' }, // West Customer Restroom
            { s0: -35.74, s1: -33.94, y0: yBase, y1: yBase + 2.55, thresholdColor: '#94a3b8' }, // East Customer Restroom
            { s0: -26.00, s1: -23.00, y0: yBase, y1: yBase + 2.85, thresholdColor: '#64748b' }, // West Pallet Swing Doors
            { s0:  22.00, s1:  25.00, y0: yBase, y1: yBase + 2.85, thresholdColor: '#64748b' }  // East Pallet Swing Doors
        ]
    });
    // North-West Dual Customer Public Restrooms (`x = -41.66..-30.40, z = -25.66..-16.59`, `5.45 × 9.07 m` each!)
    H.addBox(-36.03, yBase, -21.125, 0.18, innerH, 9.07, '#cbd5e1', true); // Shared wet plumbing wall
    H.addBox(-30.40, yBase, -21.125, 0.18, innerH, 9.07, '#cbd5e1', true); // East restroom enclosure
    buildPublicRestroom(H, {
        label: 'Supermarket West Restroom', x0: -41.66, x1: -36.12, z0: -25.66, z1: -16.59, yBase, height: innerH,
        stallSide: '-x', entrySide: '+z', stallCount: 4, sinkCount: 4, includeAccessibleStall: true, vestibuleDepth: 1.90,
        concourseSign: { along: -38.9, frontFaceZ: -16.41, title: 'RESTROOMS • WEST', subtitle: '4 STALLS • ACCESSIBLE • SINKS', accent: '#38bdf8' }
    });
    buildPublicRestroom(H, {
        label: 'Supermarket East Restroom', x0: -35.94, x1: -30.49, z0: -25.66, z1: -16.59, yBase, height: innerH,
        stallSide: '+x', entrySide: '+z', stallCount: 4, sinkCount: 4, includeAccessibleStall: true, vestibuleDepth: 1.90,
        concourseSign: { along: -33.2, frontFaceZ: -16.41, title: 'RESTROOMS • EAST', subtitle: '4 STALLS • ACCESSIBLE • SINKS', accent: '#38bdf8' }
    });

    // East Backroom Switchback Stairwell Top Enclosure (`+35.60..+41.66, -25.66..-22.50`, flush to East wall & L-corner capped pony wall!)
    H.addBox(38.63, yBase, -22.42, 6.06, innerH, 0.16, '#475569', true);
    H.addBox(35.60, yBase, -24.81, 0.16, 1.02, 1.70, '#e5dfd4', true);
    H.addBox(37.88, yBase, -24.04, 4.40, 1.02, 0.16, '#e5dfd4', true);
    H.addBox(35.60, yBase + 1.02, -24.80, 0.20, 0.06, 1.72, '#78350f', false);
    H.addBox(37.89, yBase + 1.02, -24.04, 4.38, 0.06, 0.20, '#78350f', false);

    // East Heavy Grocery Freight Elevator (`+40.23, -19.80`, flush against `+41.66` East exterior wall!)
    H.addBox(40.23, yBase, -19.80, 2.86, innerH, 3.00, '#1e293b', true);
    H.addBox(38.76, yBase, -19.80, 0.08, 2.65, 2.20, '#475569', true);
    H.addBox(38.70, yBase + 2.84, -19.80, 0.06, 0.18, 1.60, '#10b981', false, { emissive: '#10b981', emissiveIntensity: 1.3 });

    // Backroom Receiving Stock Racks & Chilled Holding Wall (`flush to -25.66` North wall!)
    for (const rx of [-18.0, -4.0, 10.0, 24.0]) {
        H.addBox(rx, yBase + 0.03, -25.06, 9.6, 3.20, 1.20, '#475569', true);
        H.addBox(rx, yBase + 1.45, -24.44, 9.6, 0.10, 0.04, '#f97316', false);
        H.addBox(rx, yBase + 2.65, -24.44, 9.6, 0.10, 0.04, '#f97316', false);
    }

    // =========================================================================
    // 4. FRESH PRODUCE MARKET & ARTISAN BAKERY/DELI WING (WEST, `x = -41.66..-21.0`)
    // =========================================================================
    // Bakery & Deli Counter flush against West Solid Wall (`x = -41.66, z = -12..+6`)
    H.addBox(-40.96, yBase + 0.03, -3.0, 1.40, 1.05, 16.0, '#78350f', true);
    H.addBox(-40.96, yBase + 1.08, -3.0, 1.46, 0.08, 16.2, '#e2e8f0', false);
    H.addSign(-41.58, yBase + 3.60, -3.0, 6.4, 0.56, 1, 0, 'ARTISAN BAKERY & FRESH DELI', 'BAKED DAILY • PREPARED MEALS', '#f59e0b');

    // 6 Wood-Toned Fresh Produce Display Islands (`x = -34.0 & -26.0`, `z = -10, -1, +8`)
    const prodCols = ['#16a34a', '#ef4444', '#f59e0b', '#84cc16', '#f97316', '#22c55e'];
    let pi = 0;
    for (const px of [-34.0, -26.0]) {
        for (const pz of [-10.0, -1.0, 8.0]) {
            H.addBox(px, yBase + 0.03, pz, 2.8, 0.88, 5.2, '#6b4c32', true);
            H.addBox(px, yBase + 0.91, pz, 2.4, 0.24, 4.6, prodCols[pi % prodCols.length], false);
            pi++;
        }
    }

    // =========================================================================
    // 5. SIX LONG DRY-GOODS GROCERY GONDOLA AISLES (`x = -15, -8, -1, +6, +13, +20`, `z = -12..+13`)
    // =========================================================================
    const aisleXs = [-15.0, -8.0, -1.0, 6.0, 13.0, 20.0];
    for (let i = 0; i < aisleXs.length; i++) {
        const ax = aisleXs[i];
        const col = AISLE_ACCENTS[i % AISLE_ACCENTS.length];
        // Double-sided gondola rack (`1.30 m` wide × `2.35 m` tall × `23.0 m` long — `5.70 m` clear shopping aisles between!)
        H.addBox(ax, yBase + 0.03, 0.5, 1.30, 2.35, 23.0, '#334155', true);
        // Stocked colorful grocery shelf facings on BOTH sides (strictly proud by 20 mm, zero overlap!)
        for (const sx of [-1, 1]) {
            H.addBox(ax + sx * 0.67, yBase + 0.65, 0.5, 0.04, 0.42, 22.0, col, false);
            H.addBox(ax + sx * 0.67, yBase + 1.35, 0.5, 0.04, 0.42, 22.0, '#e2e8f0', false);
            H.addBox(ax + sx * 0.67, yBase + 1.95, 0.5, 0.04, 0.34, 22.0, col, false);
        }
        // Overhead aisle banner facing South checkout approach (`z = +12.5`)
        H.addSign(ax, yBase + 3.45, 12.10, 4.4, 0.50, 0, 1, AISLE_LABELS[i][0], AISLE_LABELS[i][1], col);
    }

    // =========================================================================
    // 6. PERIMETER REFRIGERATED DAIRY, BEVERAGE & FROZEN COOLERS (NORTH & EAST WALLS)
    // =========================================================================
    // North Chilled Dairy Wall Cases flush against `z = -16.41` (`x = -18..+18`)
    H.addBox(0.0, yBase + 0.03, -15.81, 34.0, 2.45, 1.20, '#1e293b', true);
    H.addGlass(0.0, yBase + 0.55, -15.17, 33.4, 1.75, 0.06, true, '#bae6fd');
    H.addBox(0.0, yBase + 2.50, -15.20, 33.6, 0.14, 0.08, '#38bdf8', false, { emissive: '#0ea5e9', emissiveIntensity: 1.0 });
    H.addSign(0.0, yBase + 3.40, -16.34, 7.2, 0.54, 0, 1, 'REFRIGERATED DAIRY & COLD BEVERAGES', 'FED DIRECTLY FROM LEVEL 1 COLD-CHAIN DOCKS', '#38bdf8');

    // East Frozen Foods & Chilled Meat Wall Cases flush against `x = +41.66` (`z = -14..+18`)
    H.addBox(41.06, yBase + 0.03, 2.0, 1.20, 2.45, 32.0, '#1e293b', true);
    H.addGlass(40.42, yBase + 0.55, 2.0, 0.06, 1.75, 31.4, true, '#bae6fd');
    H.addBox(40.45, yBase + 2.50, 2.0, 0.08, 0.14, 31.6, '#22d3ee', false, { emissive: '#06b6d4', emissiveIntensity: 1.0 });
    H.addSign(41.58, yBase + 3.45, 2.0, 6.8, 0.54, -1, 0, 'FROZEN FOODS & FRESH SEAFOOD', 'LOW-TEMP DISPLAY CASES', '#22d3ee');

    // =========================================================================
    // 7. SIX FRONT CHECKOUT LANES (`z = +19.5`) & CUSTOMER SERVICE DESK
    // =========================================================================
    for (let c = 0; c < 6; c++) {
        const cx = -15.0 + c * 6.0;
        H.addBox(cx, yBase + 0.03, 19.5, 1.05, 0.96, 3.8, '#1e293b', true);
        H.addBox(cx, yBase + 0.99, 19.5, 1.10, 0.06, 3.9, '#cbd5e1', false);
        H.addCyl(cx, yBase + 1.05, 21.1, 0.04, 1.45, '#94a3b8', false, {}, 8);
        H.addBox(cx, yBase + 2.50, 21.1, 0.44, 0.36, 0.12, '#10b981', false, { emissive: '#059669', emissiveIntensity: 1.1 });
    }
    // Customer Service & Express Pickup Desk (`x = -32.0, z = +20.0`)
    H.addBox(-32.0, yBase + 0.03, 20.0, 6.0, 1.04, 1.10, '#0f766e', true);
    H.addBox(-32.0, yBase + 1.07, 20.0, 6.1, 0.07, 1.18, '#e2e8f0', false);

    // High-Bay Ceiling Linear LED Troffers across Sales Floor & Backroom
    for (const lz of [-8.0, 4.0, 16.0]) {
        for (let lx = -30; lx <= 30; lx += 15) {
            H.addBox(lx, yBase + innerH - 0.05, lz, 8.0, 0.05, 0.8, '#f8fafc', false, { emissive: '#fef3c7', emissiveIntensity: 0.9 });
        }
    }
    H.addBox(0.0, yBase + innerH - 0.05, -21.0, 50.0, 0.05, 0.5, '#f8fafc', false, { emissive: '#e0f2fe', emissiveIntensity: 0.85 });
}
