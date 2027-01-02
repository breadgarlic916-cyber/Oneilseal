/**
 * File: src/world/architecture/houseRoomModules/houseSpaceModules.js
 * Plug-In Room/Space Modules for EVERY Non-Bedroom Space in Overwalk Houses (`18.0 × 14.0 m`):
 *  - Under-House Level 1: `garage_bay` (2-car private bay, hoverbike pad, workbench, wall charger)
 *  - Floor 1 Exterior:    `front_porch` (covered cedar entry porch)
 *  - Floor 1 Interior:    `living_room`, `kitchen_dining`, `home_office`, `garage_mudroom`, `half_bath`
 *  - Floor 2 Core:        `f2_reading_nook`, `f2_full_bath`
 *
 * Works identically to `bedroomModules.js`:
 *  - Every architectural/furnishing element is a declarative typed item (`itemRegistry.js`).
 *  - Window items own host-wall carving (`carvesHostWall: true`) on BOTH Floor 1 & Floor 2!
 *  - Unloading any slot (`null`) leaves that structural bay intact and empty (blank solid walls,
 *    no floor finish, no door, no items).
 */

import {
    registerHouseRoomModule,
    getHouseRoomModule,
    OVERWALK_HOUSE_SLOT_IDS,
    DEFAULT_OVERWALK_HOUSE_ASSIGNMENTS
} from './registry.js';
import { resolveRoomItemForPlacement } from './itemRegistry.js';
import { buildWallWithWindowItems } from './roomItems.js';
import './houseLivingItems.js';

// ============================================================================
// REGISTER ALL 9 NON-BEDROOM OVERWALK HOUSE SPACE MODULES
// ============================================================================

registerHouseRoomModule('overwalk_garage_bay_default', {
    slotId: 'garage_bay',
    label: 'Private 2-Car EV & Hoverbike Garage Bay',
    items: [
        { type: 'garage_door',   id: 'overhead_sectional',      d: 0.00 },
        { type: 'epoxy_mat',     id: 'garage_bay_mat',          x: -2.0,  d: 7.2,  w: 11.4, len: 12.2, trimD: 1.1 },
        { type: 'ev_sedan',      id: 'compact_ev',              x: -5.6,  d: 5.0,  color: '#38bdf8' },
        { type: 'ev_sedan',      id: 'compact_ev',              x: -1.8,  d: 5.0,  color: '#e2e8f0' },
        { type: 'hoverbike_bay', id: 'residential_hoverbike_pad', x: -5.6, d: 10.8, color: '#f59e0b' },
        { type: 'workbench',     id: 'garage_workbench',        x: -1.2,  d: 13.24, w: 4.2, len: 0.76, h: 0.92 },
        { type: 'ev_charger',    id: 'wall_ev_charger',         x: -8.66, d: 5.0,  ledOffsetX: 0.14 }
    ]
});

registerHouseRoomModule('overwalk_front_porch_default', {
    slotId: 'front_porch',
    label: 'Covered Cedar Entry Porch',
    items: [
        { type: 'porch_set', id: 'cedar_porch' }
    ]
});

registerHouseRoomModule('overwalk_living_room_default', {
    slotId: 'living_room',
    label: 'Living Room (Classic)',
    wallColor: '#e2dbd0',
    floorColor: '#8d6748',
    windows: {
        front: [{ type: 'window', id: 'modern_picture', x0: -7.2, x1: -3.2, y0: 0.90, y1: 2.55 }],
        west:  [{ type: 'window', id: 'modern_picture', d0:  1.8, d1:  5.2, y0: 0.90, y1: 2.55 }]
    },
    items: [
        { type: 'rug',           id: 'woven_rug',         x: -5.2, d: 3.6,  w: 4.6,  len: 3.4,  color: '#2e4057' },
        { type: 'sofa',          id: 'modern_sofa',       x: -7.8, d: 3.6,  w: 1.0,  h: 0.80, len: 3.8,  color: '#3b4252' },
        { type: 'sofa',          id: 'modern_sofa',       x: -5.2, d: 5.7,  w: 2.8,  h: 0.80, len: 0.95, color: '#3b4252' },
        { type: 'coffee_table',  id: 'wood_coffee_table', x: -5.2, d: 3.6,  w: 1.2,  h: 0.44, len: 1.8,  color: '#7c5838' },
        { type: 'console_table', id: 'wood_console',      x: -2.1, d: 0.85, w: 0.65, h: 0.68, len: 0.95, color: '#5c4028' }
    ]
});

registerHouseRoomModule('overwalk_kitchen_dining_default', {
    slotId: 'kitchen_dining',
    label: "Chef's Kitchen & 8-Seat Dining",
    wallColor: '#e2dbd0',
    floorColor: '#b8b3aa',
    diningFloorColor: '#8d6748',
    windows: {
        west: [{ type: 'window', id: 'modern_picture', d0:  8.6, d1: 11.8, y0: 1.05, y1: 2.50 }],
        rear: [
            { type: 'window', id: 'modern_picture', x0: -6.8, x1: -3.4, y0: 1.05, y1: 2.50 },
            { type: 'window', id: 'modern_picture', x0: -2.0, x1:  0.1, y0: 0.90, y1: 2.55 }
        ]
    },
    items: [
        { type: 'kitchen_counter', id: 'counter_run',       x: -5.6, d: 13.30, w: 6.0,  h: 0.90, len: 0.82 },
        { type: 'refrigerator',    id: 'stainless_fridge',  x: -8.2, d: 13.15, w: 0.95, h: 2.20, len: 0.95 },
        { type: 'kitchen_island',  id: 'prep_island',       x: -5.6, d: 10.40, w: 4.0,  h: 0.90, len: 1.15 },
        { type: 'dining_table',    id: 'wood_dining_table', x: -1.1, d: 10.60, w: 1.5,  h: 0.78, len: 3.00 }
    ]
});

registerHouseRoomModule('overwalk_home_office_default', {
    slotId: 'home_office',
    label: 'Downstairs Home Office / Study',
    wallColor: '#e2dbd0',
    floorColor: '#8d6748',
    windows: {
        front: [{ type: 'window', id: 'modern_picture', x0: 5.2, x1: 8.0, y0: 0.90, y1: 2.55 }],
        east:  [{ type: 'window', id: 'modern_picture', d0: 1.6, d1: 4.6, y0: 0.90, y1: 2.55 }]
    },
    door: {
        type: 'door',
        id: 'panel_wood',
        enabled: true,
        label: 'Home Office Door',
        leafColor: '#8b5e3c',
        frameColor: '#5c4028',
        handleColor: '#d4af37'
    },
    items: [
        { type: 'desk',     id: 'writing_desk',  x: 6.80, d: 2.4, w: 2.00, h: 0.78, len: 0.95, color: '#78350f' },
        { type: 'bookcase', id: 'tall_bookcase', x: 4.78, d: 2.8, w: 0.44, h: 2.20, len: 3.20, color: '#5c4028' }
    ]
});

registerHouseRoomModule('overwalk_garage_mudroom_default', {
    slotId: 'garage_mudroom',
    label: 'Tiled Garage Mudroom',
    wallColor: '#e2dbd0',
    floorColor: '#b8b3aa',
    items: [
        { type: 'bench', id: 'wood_bench', x: 7.80, d: 6.18, w: 1.60, h: 0.48, len: 0.48, color: '#78350f' }
    ]
});

registerHouseRoomModule('overwalk_half_bath_default', {
    slotId: 'half_bath',
    label: 'Floor 1 Half-Bath / Powder Room',
    wallColor: '#e2dbd0',
    floorColor: '#cbd5e1',
    windows: {
        rear: [{ type: 'window', id: 'modern_picture', x0: 1.8, x1: 3.6, y0: 1.25, y1: 2.45 }]
    },
    door: {
        type: 'door',
        id: 'panel_wood',
        enabled: true,
        label: 'Half-Bath Door',
        leafColor: '#8b5e3c',
        frameColor: '#5c4028',
        handleColor: '#d4af37'
    },
    items: [
        { type: 'vanity', id: 'bath_vanity',     x: 1.12, d: 11.6, w: 0.70, h: 0.86, len: 2.20, color: '#f1f5f9' },
        { type: 'mirror', id: 'wall_mirror',     x: 0.74, d: 11.6, mountY: 1.10, w: 0.06, h: 1.05, len: 1.80 },
        { type: 'toilet', id: 'standard_toilet', x: 4.25, d: 12.9, tankD: 13.4 }
    ]
});

registerHouseRoomModule('overwalk_f2_reading_nook_default', {
    slotId: 'f2_reading_nook',
    label: 'Floor 2 Hallway Reading Nook',
    windows: {
        front: [{ type: 'window', id: 'modern_picture', x0: -0.6, x1: 2.0, y0: 0.90, y1: 2.50 }]
    },
    items: [
        { type: 'bench', id: 'wood_bench', x: 0.50, d: 0.85, w: 2.40, h: 0.52, len: 0.76, color: '#3b4252' },
        { type: 'rug',   id: 'woven_rug',  x: 0.50, d: 2.40, w: 2.40, len: 2.00, color: '#2e4057' }
    ]
});

registerHouseRoomModule('overwalk_f2_full_bath_default', {
    slotId: 'f2_full_bath',
    label: 'Floor 2 Full Bathroom',
    wallColor: '#e2dbd0',
    floorColor: '#cbd5e1',
    windows: {
        rear: [{ type: 'window', id: 'modern_picture', x0: 0.0, x1: 2.2, y0: 1.25, y1: 2.45 }]
    },
    door: {
        type: 'door',
        id: 'panel_wood',
        enabled: true,
        label: 'Full Bathroom Door',
        leafColor: '#8b5e3c',
        frameColor: '#5c4028',
        handleColor: '#d4af37'
    },
    items: [
        { type: 'bathtub', id: 'soaking_tub',     x:  2.55, d: 12.2, w: 1.65, len: 2.20 },
        { type: 'vanity',  id: 'bath_vanity',     x: -0.88, d: 11.8, w: 0.72, h: 0.88, len: 2.60, color: '#e2e8f0' },
        { type: 'mirror',  id: 'wall_mirror',     x: -1.24, d: 11.8, mountY: 1.10, w: 0.06, h: 1.05, len: 2.20 },
        { type: 'toilet',  id: 'standard_toilet', x:  0.80, d: 13.1, tankD: 13.5 }
    ]
});

// ============================================================================
// SLOT RESOLUTION & COMPILERS FOR GARAGE, PORCH, FLOOR 1 & FLOOR 2 CORE SPACES
// ============================================================================

function emitModuleItems(H, mod, ctx, itemOverrides = null) {
    if (!mod) return;
    if (Array.isArray(mod.items)) {
        for (let i = 0; i < mod.items.length; i++) {
            const pl = mod.items[i];
            const item = resolveRoomItemForPlacement(pl, itemOverrides);
            if (item && item.build) item.build(H, pl, ctx);
        }
    }
    if (typeof mod.buildLayout === 'function') {
        mod.buildLayout({ H, ...ctx });
    }
}

function emitModuleDoor(H, mod, doorPlacement, itemOverrides = null) {
    if (!mod || !mod.door || mod.door.enabled === false) return;
    const doorItem = resolveRoomItemForPlacement(
        { type: 'door', id: mod.door.id || mod.door.style || 'panel_wood' },
        itemOverrides
    );
    if (doorItem && doorItem.build) {
        doorItem.build(H, { ...mod.door, ...doorPlacement, moduleId: mod.id });
    }
}

/**
 * Resolve ALL 13 Overwalk house room/space slots (`garage_bay` through `bedroom_4`).
 * Accepts combined `roomModules` overrides and legacy `bedroomModules` overrides;
 * passing `null` for any slot leaves that space intact and empty!
 */
export function resolveHouseSlotModules(roomOverrides = null, bedroomOverrides = null) {
    const merged = { ...(bedroomOverrides || {}), ...(roomOverrides || {}) };
    const resolved = {};
    for (let i = 0; i < OVERWALK_HOUSE_SLOT_IDS.length; i++) {
        const slotId = OVERWALK_HOUSE_SLOT_IDS[i];
        const hasOverride = Object.prototype.hasOwnProperty.call(merged, slotId);
        const modId = hasOverride ? merged[slotId] : DEFAULT_OVERWALK_HOUSE_ASSIGNMENTS[slotId];
        resolved[slotId] = modId ? getHouseRoomModule(modId) : null;
    }
    return resolved;
}

/**
 * Build the under-house Level 1 Private Garage Bay module (`garage_bay`).
 */
export function buildGarageBayModule(H, ctx, slotModules) {
    const mod = slotModules.garage_bay;
    const xOf = ctx.xOf || ((x) => x);
    if (typeof H.addModuleVolume === 'function') {
        H.addModuleVolume({
            id: 'garage_bay', slotId: 'garage_bay', houseKey: ctx.houseKey,
            moduleId: mod ? mod.id : null, isEmpty: !mod,
            label: mod ? 'garage_bay' : 'garage_bay (empty)',
            tier: 'room', parentId: ctx.houseKey,
            x0: xOf(-8.84), x1: xOf(8.84), y0: 0.32, y1: 4.76, z0: ctx.zOf(0.00), z1: ctx.zOf(13.66)
        });
    }
    if (!mod) return; // Empty structural garage bay!
    emitModuleItems(H, mod, { ...ctx, yBase: 0.32, floorY: 0.35 }, ctx.itemOverrides);
}

/**
 * Build the Floor 1 exterior Covered Front Porch module (`front_porch`).
 */
export function buildFrontPorchModule(H, ctx, slotModules) {
    const mod = slotModules.front_porch;
    const xOf = ctx.xOf || ((x) => x);
    if (typeof H.addModuleVolume === 'function') {
        const pw = ctx.bw * 0.82;
        H.addModuleVolume({
            id: 'front_porch', slotId: 'front_porch', houseKey: ctx.houseKey,
            moduleId: mod ? mod.id : null, isEmpty: !mod,
            label: mod ? 'front_porch' : 'front_porch (empty)',
            tier: 'room', parentId: ctx.houseKey,
            x0: xOf(-pw * 0.5), x1: xOf(pw * 0.5), y0: ctx.y1, y1: ctx.y1 + 3.20,
            z0: ctx.zOf(0) + ctx.faceDir * 0.14, z1: ctx.zOf(0) + ctx.faceDir * 2.04
        });
    }
    if (!mod) return;
    emitModuleItems(H, mod, { ...ctx, yBase: ctx.y1, floorY: ctx.y1 }, ctx.itemOverrides);
}

/**
 * Build all 4 Floor 1 exterior walls via `buildWallWithWindowItems()` so every Floor 1
 * room module's window items carve their own exact host-wall openings cleanly!
 */
export function buildFloor1ModularExteriorWalls(H, ctx, slotModules) {
    const { hw, y1, h1, wallT, extCol, zOf, faceDir, mX = 1, blockSeed = 1, xOf = (x) => x, itemOverrides = null } = ctx;
    const f1Slots = ['living_room', 'kitchen_dining', 'home_office', 'garage_mudroom', 'half_bath'];
    const frontWins = [], rearWins = [], westWins = [], eastWins = [];

    for (let i = 0; i < f1Slots.length; i++) {
        const mod = slotModules[f1Slots[i]];
        if (!mod || !mod.windows) continue;
        if (mod.windows.front) for (const w of mod.windows.front) frontWins.push({ ...w, type: 'window', u0: xOf(w.x0), u1: xOf(w.x1) });
        if (mod.windows.rear)  for (const w of mod.windows.rear)  rearWins.push({ ...w, type: 'window', u0: xOf(w.x0), u1: xOf(w.x1) });
        if (mod.windows.west)  for (const w of mod.windows.west)  westWins.push({ ...w, type: 'window', u0: zOf(w.d0), u1: zOf(w.d1) });
        if (mod.windows.east)  for (const w of mod.windows.east)  eastWins.push({ ...w, type: 'window', u0: zOf(w.d0), u1: zOf(w.d1) });
    }

    // Front wall also carves the grand 2.2 m open front doorway (`x = -1.1..+1.1, y = 0..2.45`)
    buildWallWithWindowItems(H, {
        axis: 'x', uStart: xOf(-hw), uEnd: xOf(hw), fixedCoord: zOf(0.12),
        baseY: y1, wallH: h1, wallThick: wallT, color: extCol,
        outNx: 0, outNz: faceDir, blockSeed
    }, frontWins, itemOverrides, [{ u0: xOf(-1.1), u1: xOf(1.1), y0: 0.00, y1: 2.45 }]);

    buildWallWithWindowItems(H, {
        axis: 'x', uStart: xOf(-hw), uEnd: xOf(hw), fixedCoord: zOf(13.88),
        baseY: y1, wallH: h1, wallThick: wallT, color: extCol,
        outNx: 0, outNz: -faceDir, blockSeed
    }, rearWins, itemOverrides);

    buildWallWithWindowItems(H, {
        axis: 'z', uStart: zOf(0.24), uEnd: zOf(13.76), fixedCoord: xOf(-hw + 0.12),
        baseY: y1, wallH: h1, wallThick: wallT, color: extCol,
        outNx: -mX, outNz: 0, blockSeed
    }, westWins, itemOverrides);

    buildWallWithWindowItems(H, {
        axis: 'z', uStart: zOf(0.24), uEnd: zOf(13.76), fixedCoord: xOf(hw - 0.12),
        baseY: y1, wallH: h1, wallThick: wallT, color: extCol,
        outNx: mX, outNz: 0, blockSeed
    }, eastWins, itemOverrides);
}

/**
 * Build all 5 Floor 1 room/space modules (`living_room`, `kitchen_dining`, `home_office`,
 * `garage_mudroom`, `half_bath`): room flooring, partitions, doors & typed items!
 */
export function buildFloor1SpaceModules(H, ctx, slotModules) {
    const { sZ, y1, h1, intT, intCol, zOf, zSpan, xOf = (x) => x, addCutoutWallX, addCutoutWallZ, itemOverrides = null } = ctx;
    const f1Ctx = { ...ctx, yBase: y1, floorY: y1 + 0.034 };

    const liv = slotModules.living_room;
    const kit = slotModules.kitchen_dining;
    const off = slotModules.home_office;
    const mud = slotModules.garage_mudroom;
    const hb  = slotModules.half_bath;

    // 1. Core Foyer & Hallway Hardwood (always present; strictly disjoint from modular room bays!)
    const f1Foyer = zSpan(0.24, 8.40);
    H.addBox(xOf((-1.60 + 4.40) * 0.5), y1 + 0.015, f1Foyer.mid, 6.00, 0.016, f1Foyer.len, '#8d6748', false);
    const f1PassW = zSpan(6.80, 8.40);
    H.addBox(xOf((-8.76 + (-1.60)) * 0.5), y1 + 0.015, f1PassW.mid, 7.16, 0.016, f1PassW.len, '#8d6748', false);
    const f1Hall = zSpan(8.40, 9.40);
    H.addBox(xOf((0.60 + 4.40) * 0.5), y1 + 0.015, f1Hall.mid, 3.80, 0.016, f1Hall.len, '#8d6748', false);
    const f1HallE = zSpan(8.76, 9.40);
    H.addBox(xOf((4.40 + 4.88) * 0.5), y1 + 0.015, f1HallE.mid, 0.48, 0.016, f1HallE.len, '#8d6748', false);

    // 2. Per-Module Floor Finishes (loaded only) & 3D Module Volumes (always registered, even when empty!)
    const regRoom = (id, mod, x0, x1, d0, d1) => {
        if (typeof H.addModuleVolume !== 'function') return;
        H.addModuleVolume({
            id, slotId: id, houseKey: ctx.houseKey,
            moduleId: mod ? mod.id : null, isEmpty: !mod,
            label: mod ? id : `${id} (empty)`,
            tier: 'room', parentId: ctx.houseKey,
            x0: xOf(x0), x1: xOf(x1), y0: y1, y1: y1 + h1, z0: zOf(d0), z1: zOf(d1)
        });
    };
    regRoom('living_room', liv, -8.76, -1.67, 0.24, 6.80);
    if (liv) {
        const sp = zSpan(0.24, 6.80);
        H.addBox(xOf((-8.76 + (-1.60)) * 0.5), y1 + 0.015, sp.mid, 7.16, 0.016, sp.len, liv.floorColor || '#8d6748', false);
    }
    regRoom('kitchen_dining', kit, -8.76, 0.53, 8.40, 13.76);
    if (kit) {
        const sp = zSpan(8.40, 13.76);
        H.addBox(xOf((-8.76 + (-2.60)) * 0.5), y1 + 0.015, sp.mid, 6.16, 0.016, sp.len, kit.floorColor || '#b8b3aa', false);
        H.addBox(xOf((-2.60 + 0.60) * 0.5),    y1 + 0.015, sp.mid, 3.20, 0.016, sp.len, kit.diningFloorColor || '#8d6748', false);
    }
    regRoom('home_office', off, 4.47, 8.76, 0.24, 5.73);
    if (off) {
        const sp = zSpan(0.24, 5.80);
        H.addBox(xOf((4.40 + 8.76) * 0.5), y1 + 0.015, sp.mid, 4.36, 0.016, sp.len, off.floorColor || '#8d6748', false);
    }
    regRoom('garage_mudroom', mud, 4.47, 8.76, 5.87, 8.73);
    if (mud) {
        const sp = zSpan(5.80, 8.76);
        H.addBox(xOf((4.40 + 8.76) * 0.5), y1 + 0.015, sp.mid, 4.36, 0.016, sp.len, mud.floorColor || '#b8b3aa', false);
    }
    regRoom('half_bath', hb, 0.67, 4.81, 9.47, 13.76);
    if (hb) {
        const sp = zSpan(9.40, 13.76);
        H.addBox(xOf((0.60 + 4.88) * 0.5), y1 + 0.015, sp.mid, 4.28, 0.016, sp.len, hb.floorColor || '#cbd5e1', false);
    }

    // 3. Floor 1 Structural Partition Walls (colors follow loaded room modules!) + Swinging Doors!
    const livCol = (liv && liv.wallColor) || intCol;
    const offCol = (off && off.wallColor) || intCol;
    const hbCol  = (hb  && hb.wallColor)  || intCol;

    addCutoutWallZ(H, zOf(0.24), zOf(6.80), xOf(-1.60), y1, h1, intT, livCol, [
        { z0: zOf(1.80), z1: zOf(4.60), y0: 0, y1: 2.55, glass: false }
    ]);
    addCutoutWallX(H, xOf(-8.76), xOf(-4.80), zOf(6.80), y1, h1, intT, livCol, []);
    addCutoutWallZ(H, zOf(0.24), zOf(7.01), xOf(4.40), y1, h1, intT, offCol, []);
    addCutoutWallX(H, xOf(4.47), xOf(8.76), zOf(5.80), y1, h1, intT, offCol, [
        { x0: xOf(5.40), x1: xOf(6.80), y0: 0, y1: 2.35, glass: false }
    ]);
    emitModuleDoor(H, off, {
        x: xOf(6.10), y0: y1, z: zOf(5.80), width: 1.40, height: 2.35, wallThick: intT,
        alongX: true, swingSign: sZ, label: 'Home Office Door', slotId: 'home_office'
    }, itemOverrides);

    // Half-Bath flush outer-to-outer corners (`0.53..4.95`, side walls butt at `d = 9.47`)
    addCutoutWallX(H, xOf(0.53), xOf(4.95), zOf(9.40), y1, h1, intT, hbCol, [
        { x0: xOf(2.10), x1: xOf(3.35), y0: 0, y1: 2.30, glass: false }
    ]);
    addCutoutWallZ(H, zOf(9.47), zOf(13.76), xOf(0.60), y1, h1, intT, hbCol, []);
    addCutoutWallZ(H, zOf(9.47), zOf(13.76), xOf(4.88), y1, h1, intT, hbCol, []);
    emitModuleDoor(H, hb, {
        x: xOf(2.725), y0: y1, z: zOf(9.40), width: 1.25, height: 2.30, wallThick: intT,
        alongX: true, swingSign: -sZ, label: 'Half-Bath Door', slotId: 'half_bath'
    }, itemOverrides);

    // 4. Emit every Floor 1 room module's typed items
    emitModuleItems(H, liv, f1Ctx, itemOverrides);
    emitModuleItems(H, kit, f1Ctx, itemOverrides);
    emitModuleItems(H, off, f1Ctx, itemOverrides);
    emitModuleItems(H, mud, f1Ctx, itemOverrides);
    emitModuleItems(H, hb,  f1Ctx, itemOverrides);
}

/**
 * Build Floor 2 Non-Bedroom Core Space Modules (`f2_full_bath` & `f2_reading_nook`):
 * bath flooring, partition wall, swinging door & typed items!
 */
export function buildFloor2CoreSpaceModules(H, ctx, slotModules) {
    const { sZ, y2, h2, intT, intCol, zOf, zSpan, xOf = (x) => x, addCutoutWallX, addCutoutWallZ, itemOverrides = null } = ctx;
    const f2Ctx = { ...ctx, yBase: y2, floorY: y2 + 0.034 };

    const bath = slotModules.f2_full_bath;
    const nook = slotModules.f2_reading_nook;
    const bathCol = (bath && bath.wallColor) || intCol;

    // Full Bath tile floor & 3D Module Explore Volumes (volumes always registered so empty slots stay editable!)
    if (typeof H.addModuleVolume === 'function') {
        H.addModuleVolume({
            id: 'f2_full_bath', slotId: 'f2_full_bath', houseKey: ctx.houseKey,
            moduleId: bath ? bath.id : null, isEmpty: !bath,
            label: bath ? 'f2_full_bath' : 'f2_full_bath (empty)',
            tier: 'room', parentId: ctx.houseKey,
            x0: xOf(-1.33), x1: xOf(3.53), y0: y2, y1: y2 + h2, z0: zOf(9.57), z1: zOf(13.76)
        });
        H.addModuleVolume({
            id: 'f2_reading_nook', slotId: 'f2_reading_nook', houseKey: ctx.houseKey,
            moduleId: nook ? nook.id : null, isEmpty: !nook,
            label: nook ? 'f2_reading_nook' : 'f2_reading_nook (empty)',
            tier: 'room', parentId: ctx.houseKey,
            x0: xOf(-1.33), x1: xOf(2.36), y0: y2, y1: y2 + h2, z0: zOf(0.24), z1: zOf(4.00)
        });
    }
    if (bath) {
        const sp = zSpan(9.50, 13.76);
        H.addBox(xOf((-1.40 + 3.60) * 0.5), y2 + 0.015, sp.mid, 5.00, 0.016, sp.len, bath.floorColor || '#cbd5e1', false);
    }

    // Core Floor 2 structural partitions (Full Bath & Stairwell)
    addCutoutWallX(H, xOf(-1.33), xOf(3.53), zOf(9.50), y2, h2, intT, bathCol, [
        { x0: xOf(0.50), x1: xOf(1.75), y0: 0, y1: 2.30, glass: false }
    ]);
    addCutoutWallZ(H, zOf(8.53), zOf(13.76), xOf(3.60), y2, h2, intT, bathCol, []);
    addCutoutWallZ(H, zOf(0.24), zOf(6.95),  xOf(4.40), y2, h2, intT, intCol, []);

    emitModuleDoor(H, bath, {
        x: xOf(1.125), y0: y2, z: zOf(9.50), width: 1.25, height: 2.30, wallThick: intT,
        alongX: true, swingSign: -sZ, label: 'Full Bathroom Door', slotId: 'f2_full_bath'
    }, itemOverrides);

    emitModuleItems(H, bath, f2Ctx, itemOverrides);
    emitModuleItems(H, nook, f2Ctx, itemOverrides);
}
