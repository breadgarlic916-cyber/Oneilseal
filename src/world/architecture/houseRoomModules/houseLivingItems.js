/**
 * File: src/world/architecture/houseRoomModules/houseLivingItems.js
 * Built-In Modular Item Types for Living Rooms, Kitchens/Dining, Bathrooms & Under-House Garages
 *
 * Respects `ctx.xOf` / `ctx.mX` automatically so every item flips cleanly when a house module
 * is swapped to its mirrored variant!
 */

import { registerRoomItem } from './itemRegistry.js';

const itemX = (pl, ctx) => (ctx && ctx.xOf ? ctx.xOf(pl.x) : pl.x);

// ============================================================================
// 1. LIVING ROOM & FOYER ITEMS
// ============================================================================

registerRoomItem('sofa', 'modern_sofa', {
    label: 'Modern Fabric Sofa',
    build(H, pl, ctx) {
        H.addBox(itemX(pl, ctx), ctx.floorY, ctx.zOf(pl.d), pl.w || 2.80, pl.h || 0.80, pl.len || 0.95, pl.color || '#3b4252', true);
    }
});

registerRoomItem('coffee_table', 'wood_coffee_table', {
    label: 'Wood Coffee Table',
    build(H, pl, ctx) {
        H.addBox(itemX(pl, ctx), ctx.floorY, ctx.zOf(pl.d), pl.w || 1.20, pl.h || 0.44, pl.len || 1.80, pl.color || '#7c5838', true);
    }
});

registerRoomItem('console_table', 'wood_console', {
    label: 'Entry Console Table',
    build(H, pl, ctx) {
        H.addBox(itemX(pl, ctx), ctx.floorY, ctx.zOf(pl.d), pl.w || 0.65, pl.h || 0.68, pl.len || 0.95, pl.color || '#5c4028', true);
    }
});

// ============================================================================
// 2. KITCHEN & DINING ITEMS
// ============================================================================

registerRoomItem('kitchen_counter', 'counter_run', {
    label: 'Cabinetry & Quartz Counter Run',
    build(H, pl, ctx) {
        const y = ctx.floorY;
        const cx = itemX(pl, ctx);
        const cz = ctx.zOf(pl.d);
        const w = pl.w || 6.0;
        const h = pl.h || 0.90;
        const d = pl.len || 0.82;
        H.addBox(cx, y, cz, w, h, d, pl.cabinetColor || '#3b4252', true);
        H.addBox(cx, y + h, cz, w + 0.10, 0.06, d + 0.06, pl.topColor || '#e2e8f0', false);
    }
});

registerRoomItem('kitchen_island', 'prep_island', {
    label: 'Center Kitchen Prep Island',
    build(H, pl, ctx) {
        const y = ctx.floorY;
        const cx = itemX(pl, ctx);
        const cz = ctx.zOf(pl.d);
        const w = pl.w || 4.0;
        const h = pl.h || 0.90;
        const d = pl.len || 1.15;
        H.addBox(cx, y, cz, w, h, d, pl.cabinetColor || '#2e3846', true);
        H.addBox(cx, y + h, cz, w + 0.10, 0.06, d + 0.07, pl.topColor || '#e2e8f0', false);
    }
});

registerRoomItem('refrigerator', 'stainless_fridge', {
    label: 'Stainless Steel Refrigerator',
    build(H, pl, ctx) {
        H.addBox(itemX(pl, ctx), ctx.floorY, ctx.zOf(pl.d), pl.w || 0.95, pl.h || 2.20, pl.len || 0.95, pl.color || '#94a3b8', true);
    }
});

registerRoomItem('dining_table', 'wood_dining_table', {
    label: '8-Seat Wood Dining Table',
    build(H, pl, ctx) {
        H.addBox(itemX(pl, ctx), ctx.floorY, ctx.zOf(pl.d), pl.w || 1.50, pl.h || 0.78, pl.len || 3.00, pl.color || '#78350f', true);
    }
});

// ============================================================================
// 3. BATHROOM ITEMS
// ============================================================================

registerRoomItem('vanity', 'bath_vanity', {
    label: 'Bathroom Sink Vanity',
    build(H, pl, ctx) {
        H.addBox(itemX(pl, ctx), ctx.floorY, ctx.zOf(pl.d), pl.w || 0.70, pl.h || 0.86, pl.len || 2.20, pl.color || '#f1f5f9', true);
    }
});

registerRoomItem('mirror', 'wall_mirror', {
    label: 'Framed Wall Mirror',
    build(H, pl, ctx) {
        const yBase = (ctx.yBase != null ? ctx.yBase : ctx.floorY) + (pl.mountY != null ? pl.mountY : 1.10);
        H.addBox(itemX(pl, ctx), yBase, ctx.zOf(pl.d), pl.w || 0.06, pl.h || 1.05, pl.len || 1.80, pl.color || '#93c5fd', false);
    }
});

registerRoomItem('toilet', 'standard_toilet', {
    label: 'Porcelain Toilet',
    build(H, pl, ctx) {
        const y = ctx.floorY;
        const cx = itemX(pl, ctx);
        const cz = ctx.zOf(pl.d);
        const col = pl.color || '#f8fafc';
        const tankD = pl.tankD != null ? pl.tankD : (pl.d + 0.50);
        H.addBox(cx, y, cz, 0.56, 0.48, 0.74, col, true);
        H.addBox(cx, y + 0.446, ctx.zOf(tankD), 0.52, 0.42, 0.26, col, true);
    }
});

registerRoomItem('bathtub', 'soaking_tub', {
    label: 'Soaking Bathtub',
    build(H, pl, ctx) {
        const y = ctx.floorY;
        const cx = itemX(pl, ctx);
        const cz = ctx.zOf(pl.d);
        const w = pl.w || 1.65;
        const len = pl.len || 2.20;
        H.addBox(cx, y, cz, w, 0.62, len, pl.color || '#f8fafc', true);
        H.addBox(cx, y + 0.526, cz, w - 0.30, 0.12, len - 0.35, pl.waterColor || '#38bdf8', false);
    }
});

// ============================================================================
// 4. UNDER-HOUSE PRIVATE GARAGE BAY ITEMS
// ============================================================================

registerRoomItem('epoxy_mat', 'garage_bay_mat', {
    label: 'Epoxy Garage Parking Mat & Trim',
    build(H, pl, ctx) {
        const y0 = ctx.yBase;
        const cx = itemX(pl, ctx);
        H.addBox(cx, y0 + 0.005, ctx.zOf(pl.d), pl.w || 11.4, 0.020, pl.len || 12.2, pl.color || '#1e3a5f', false);
        if (pl.trimD != null) {
            H.addBox(cx, y0 + 0.028, ctx.zOf(pl.trimD), (pl.w || 11.4) - 0.2, 0.010, 0.10, pl.trimColor || '#34d399', false, {
                emissive: pl.emissiveColor || '#10b981',
                emissiveIntensity: 0.55
            });
        }
    }
});

/**
 * Functional Twin Roll-Up Overhead Sectional Garage Doors (`overhead_sectional`):
 * Seals the full `17.68 × 3.24 m` garage bay front opening with ZERO side or header gaps
 * (`8.62 m` parking bay door + `0.44 m` center mullion + `8.62 m` utility/stair bay door).
 */
registerRoomItem('garage_door', 'overhead_sectional', {
    label: 'Twin Roll-Up Sectional Garage Doors',
    build(H, pl, ctx) {
        const y0 = ctx.yBase;
        const h = pl.h || 3.24;
        const z = ctx.zOf(pl.d != null ? pl.d : 0.00);
        const xOf = ctx.xOf || ((x) => x);
        const panelCol = pl.panelColor || '#1e293b';
        const ribCol   = pl.ribColor   || '#475569';

        // Solid center structural mullion pier dividing the twin 8.62 m overhead doors (0.000 m gaps, clears header LED strip!)
        H.addBox(xOf(0), y0, z, 0.44, h, 0.24, '#475569', true);

        if (typeof H.addOverheadDoor === 'function') {
            H.addOverheadDoor({
                x: xOf(-4.53), y0, z, width: 8.62, height: h, alongX: true,
                label: 'Garage Door (Parking Bay)', panelColor: panelCol, ribColor: ribCol,
                slotId: 'garage_bay', moduleId: pl.id || 'overhead_sectional'
            });
            H.addOverheadDoor({
                x: xOf(4.53), y0, z, width: 8.62, height: h, alongX: true,
                label: 'Garage Door (Stair Bay)', panelColor: panelCol, ribColor: ribCol,
                slotId: 'garage_bay', moduleId: pl.id || 'overhead_sectional'
            });
        }
    }
});

registerRoomItem('ev_sedan', 'compact_ev', {
    label: 'Parked Electric Sedan',
    build(H, pl, ctx) {
        const y0 = ctx.yBase;
        const cx = itemX(pl, ctx);
        const cz = ctx.zOf(pl.d);
        H.addBox(cx, y0 + 0.14, cz, pl.w || 1.92, 0.68, pl.len || 4.30, pl.color || '#38bdf8', true);
        H.addBox(cx, y0 + 0.82, cz, (pl.w || 1.92) - 0.34, 0.48, (pl.len || 4.30) * 0.50, pl.cabinColor || '#0f172a', false);
    }
});

registerRoomItem('hoverbike_bay', 'residential_hoverbike_pad', {
    label: 'Hoverbike Parking Pad & Craft',
    build(H, pl, ctx) {
        const y0 = ctx.yBase;
        const cx = itemX(pl, ctx);
        const cz = ctx.zOf(pl.d);
        H.addBox(cx, y0 + 0.03, cz, pl.padW || 1.80, 0.04, pl.padLen || 2.80, '#0f172a', false);
        H.addBox(cx, y0 + 0.40, cz, 0.70, 0.42, 2.10, pl.color || '#f59e0b', true);
    }
});

registerRoomItem('workbench', 'garage_workbench', {
    label: 'Steel & Timber Garage Workbench',
    build(H, pl, ctx) {
        const y0 = ctx.yBase;
        const cx = itemX(pl, ctx);
        const cz = ctx.zOf(pl.d);
        const w = pl.w || 4.20;
        const d = pl.len || 0.76;
        const h = pl.h || 0.92;
        H.addBox(cx, y0 + 0.03, cz, w, h, d, pl.baseColor || '#475569', true);
        H.addBox(cx, y0 + 0.03 + h, cz, w + 0.10, 0.06, d + 0.06, pl.topColor || '#9a714c', false);
    }
});

registerRoomItem('ev_charger', 'wall_ev_charger', {
    label: 'Wall-Mounted EV Charger',
    build(H, pl, ctx) {
        const y0 = ctx.yBase;
        const cx = itemX(pl, ctx);
        const cz = ctx.zOf(pl.d);
        const ledOff = (pl.ledOffsetX != null ? pl.ledOffsetX : 0.14) * (ctx.mX || 1);
        H.addBox(cx, y0 + 0.78, cz, 0.24, 0.82, 0.44, '#0f172a', true);
        H.addBox(cx + ledOff, y0 + 1.23, cz, 0.04, 0.22, 0.22, '#34d399', false, {
            emissive: '#10b981',
            emissiveIntensity: 1.4
        });
    }
});
