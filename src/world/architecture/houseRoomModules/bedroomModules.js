/**
 * File: src/world/architecture/houseRoomModules/bedroomModules.js
 * Default Plug-In Bedroom Modules & Slot Compiler for Overwalk Residential Houses (`18.0 × 14.0 m`)
 *
 * Preserves 100% of the exact dimensions, window placements, wall coordinates, and furniture
 * positions of all 4 Floor 2 bedrooms (`master_suite`, `bedroom_2`, `bedroom_3`, `bedroom_4`),
 * while expressing every architectural & furnishing element as a typed plug-in room item
 * (`window`, `door`, `bed`, `rug`, `dresser`, `wardrobe`, `desk`, `chair`) via `itemRegistry.js`:
 *  - Window items own host-wall carving (`carvesHostWall: true`) so placing or swapping a window
 *    automatically carves the wall opening cleanly — zero wall geometry left inside the glass!
 *  - Swapping an item variant (e.g. modern vs. colonial window, or bed/desk/chair style) lives
 *    strictly in item logic without touching room layout coordinates.
 *  - If a slot is passed `null` (no module loaded), the structural room space remains present
 *    and empty (blank solid exterior walls, bare slab, no door, no items).
 */

import {
    registerHouseRoomModule,
    getHouseRoomModule,
    DEFAULT_OVERWALK_BEDROOM_ASSIGNMENTS
} from './registry.js';
import { resolveRoomItemForPlacement } from './itemRegistry.js';
import { buildWallWithWindowItems } from './roomItems.js';

/**
 * Exact architectural slot envelopes matching `overwalkTwoStoryHouse.js` to the millimeter.
 * `d` runs from `0.00` (Commons Front) to `14.00` (Outer Overwalk Back).
 */
export const OVERWALK_BEDROOM_SLOTS = Object.freeze({
    master_suite: Object.freeze({
        id: 'master_suite',
        label: 'Master Suite',
        x0: -8.76, x1: -1.40,
        d0:  0.24, d1:  7.40,
        extFront: { x0: -9.00, x1: -1.40 },
        extWest:  { d0:  0.24, d1:  7.40 },
        hallWall: { axis: 'z', fixedX: -1.40, d0: 0.24, d1: 7.40, doorD0: 5.20, doorD1: 6.60, doorH: 2.35 },
        sharedDivider: { axis: 'x', x0: -8.76, x1: -1.47, fixedD: 7.40 },
        swingSign: () => -1 // swings West (-X) inward into Master Suite
    }),
    bedroom_2: Object.freeze({
        id: 'bedroom_2',
        label: 'Bedroom 2',
        x0: -8.76, x1: -1.40,
        d0:  7.40, d1: 13.76,
        extRear:  { x0: -9.00, x1: -1.40 },
        extWest:  { d0:  7.40, d1: 13.76 },
        hallWall: { axis: 'z', fixedX: -1.40, d0: 7.40, d1: 13.76, doorD0: 7.90, doorD1: 9.30, doorH: 2.35 },
        swingSign: () => -1 // swings West (-X) inward into Bedroom 2
    }),
    bedroom_3: Object.freeze({
        id: 'bedroom_3',
        label: 'Bedroom 3',
        x0:  3.60, x1:  8.76,
        d0:  8.60, d1: 13.76,
        extRear:  { x0:  3.60, x1:  9.00 },
        extEast:  { d0:  8.60, d1: 13.76 },
        hallWall: { axis: 'x', fixedD: 8.60, x0: 3.67, x1: 8.76, doorX0: 5.00, doorX1: 6.30, doorH: 2.35 },
        swingSign: (sZ) => -sZ // swings +d inward into Bedroom 3
    }),
    bedroom_4: Object.freeze({
        id: 'bedroom_4',
        label: 'Bedroom 4',
        x0:  4.40, x1:  8.76,
        d0:  0.24, d1:  6.20,
        extFront: { x0:  4.40, x1:  9.00 },
        extEast:  { d0:  0.24, d1:  6.20 },
        hallWall: { axis: 'x', fixedD: 6.20, x0: 4.47, x1: 8.76, doorX0: 5.30, doorX1: 6.60, doorH: 2.35 },
        swingSign: (sZ) => sZ // swings -d inward into Bedroom 4
    })
});

// ============================================================================
// REGISTER THE 4 BUILT-IN OVERWALK BEDROOM MODULES (DECLARATIVE ITEM PLACEMENTS)
// ============================================================================

registerHouseRoomModule('overwalk_master_suite_default', {
    slotId: 'master_suite',
    label: 'Master Suite (Classic)',
    wallColor: '#e2dbd0',
    wallTexture: null,
    floorColor: '#8d6748',
    windows: {
        front: [{ type: 'window', id: 'modern_picture', x0: -7.2, x1: -3.2, y0: 0.90, y1: 2.50 }],
        west:  [{ type: 'window', id: 'modern_picture', d0:  2.0, d1:  5.2, y0: 0.90, y1: 2.50 }]
    },
    door: {
        type: 'door',
        id: 'panel_wood',
        enabled: true,
        label: 'Master Suite Door',
        leafColor: '#8b5e3c',
        frameColor: '#5c4028',
        handleColor: '#d4af37'
    },
    items: [
        { type: 'bed',      id: 'platform_bed',  x: -7.45, d: 3.6, headAlongX: -1, wide: 2.2, color: '#1d4ed8' },
        { type: 'rug',      id: 'woven_rug',     x: -5.20, d: 3.6, w: 3.2, len: 3.2, color: '#2e4057' },
        { type: 'dresser',  id: 'wood_dresser',  x: -2.00, d: 2.4, w: 0.60, h: 0.90, len: 2.2, color: '#6b4c32' },
        { type: 'wardrobe', id: 'tall_wardrobe', x: -4.80, d: 6.9, w: 2.80, h: 2.20, len: 0.64, color: '#5a3e28' }
    ]
});

registerHouseRoomModule('overwalk_bedroom_2_default', {
    slotId: 'bedroom_2',
    label: 'Bedroom 2 (Classic)',
    wallColor: '#e2dbd0',
    wallTexture: null,
    floorColor: '#8d6748',
    windows: {
        rear: [{ type: 'window', id: 'modern_picture', x0: -7.0, x1: -3.2, y0: 0.90, y1: 2.50 }],
        west: [{ type: 'window', id: 'modern_picture', d0:  9.0, d1: 12.0, y0: 0.90, y1: 2.50 }]
    },
    door: {
        type: 'door',
        id: 'panel_wood',
        enabled: true,
        label: 'Bedroom 2 Door',
        leafColor: '#8b5e3c',
        frameColor: '#5c4028',
        handleColor: '#d4af37'
    },
    items: [
        { type: 'bed',      id: 'platform_bed',  x: -7.45, d: 10.8, headAlongX: -1, wide: 1.9, color: '#047857' },
        { type: 'rug',      id: 'woven_rug',     x: -5.00, d: 10.8, w: 2.6, len: 2.6, color: '#2d4a3e' },
        { type: 'wardrobe', id: 'tall_wardrobe', x: -2.80, d: 13.34, w: 2.20, h: 2.15, len: 0.60, color: '#5a3e28' }
    ]
});

registerHouseRoomModule('overwalk_bedroom_3_default', {
    slotId: 'bedroom_3',
    label: 'Bedroom 3 (Classic)',
    wallColor: '#e2dbd0',
    wallTexture: null,
    floorColor: '#8d6748',
    windows: {
        rear: [{ type: 'window', id: 'modern_picture', x0:  4.8, x1:  7.8, y0: 0.90, y1: 2.50 }],
        east: [{ type: 'window', id: 'modern_picture', d0:  9.8, d1: 12.6, y0: 0.90, y1: 2.50 }]
    },
    door: {
        type: 'door',
        id: 'panel_wood',
        enabled: true,
        label: 'Bedroom 3 Door',
        leafColor: '#8b5e3c',
        frameColor: '#5c4028',
        handleColor: '#d4af37'
    },
    items: [
        { type: 'bed', id: 'platform_bed', x: 7.45, d: 11.4, headAlongX: 1, wide: 1.8, color: '#b45309' }
    ]
});

registerHouseRoomModule('overwalk_bedroom_4_default', {
    slotId: 'bedroom_4',
    label: 'Bedroom 4 (Classic)',
    wallColor: '#e2dbd0',
    wallTexture: null,
    floorColor: '#8d6748',
    windows: {
        front: [{ type: 'window', id: 'modern_picture', x0: 5.2, x1: 8.0, y0: 0.90, y1: 2.50 }],
        east:  [{ type: 'window', id: 'modern_picture', d0: 1.6, d1: 4.6, y0: 0.90, y1: 2.50 }]
    },
    door: {
        type: 'door',
        id: 'panel_wood',
        enabled: true,
        label: 'Bedroom 4 Door',
        leafColor: '#8b5e3c',
        frameColor: '#5c4028',
        handleColor: '#d4af37'
    },
    items: [
        { type: 'bed', id: 'platform_bed', x: 7.45, d: 3.0, headAlongX: 1, wide: 1.8, color: '#6d28d9' }
    ]
});

/**
 * Resolve the module map for a house's 4 bedroom slots.
 * Passing `{ master_suite: null }` explicitly unloads that slot into an empty space!
 */
export function resolveBedroomSlotModules(slotOverrides = null) {
    const resolved = {};
    for (const slotId of Object.keys(OVERWALK_BEDROOM_SLOTS)) {
        const hasOverride = slotOverrides && Object.prototype.hasOwnProperty.call(slotOverrides, slotId);
        const modId = hasOverride ? slotOverrides[slotId] : DEFAULT_OVERWALK_BEDROOM_ASSIGNMENTS[slotId];
        resolved[slotId] = modId ? getHouseRoomModule(modId) : null;
    }
    return resolved;
}

/**
 * Build all 4 Floor 2 exterior walls by delegating every placed `window` item (from ALL
 * Floor 2 room modules: `f2_reading_nook`, `f2_full_bath`, and the 4 bedrooms) to
 * `buildWallWithWindowItems()` — each window item carves its own exact host-wall opening!
 */
export function buildFloor2ModularExteriorWalls(H, ctx, slotModules) {
    const { hw, y2, h2, wallT, extCol, zOf, faceDir, mX = 1, blockSeed = 1, xOf = (x) => x, itemOverrides = null } = ctx;

    const f2Slots = ['f2_reading_nook', 'f2_full_bath', ...Object.keys(OVERWALK_BEDROOM_SLOTS)];
    const frontWins = [];
    const rearWins  = [];
    const westWins  = [];
    const eastWins  = [];

    for (let i = 0; i < f2Slots.length; i++) {
        const mod = slotModules[f2Slots[i]];
        if (!mod || !mod.windows) continue; // Unloaded slot -> blank solid exterior wall!
        if (mod.windows.front) {
            for (const w of mod.windows.front) frontWins.push({ ...w, type: 'window', u0: xOf(w.x0), u1: xOf(w.x1) });
        }
        if (mod.windows.rear) {
            for (const w of mod.windows.rear) rearWins.push({ ...w, type: 'window', u0: xOf(w.x0), u1: xOf(w.x1) });
        }
        if (mod.windows.west) {
            for (const w of mod.windows.west) westWins.push({ ...w, type: 'window', u0: zOf(w.d0), u1: zOf(w.d1) });
        }
        if (mod.windows.east) {
            for (const w of mod.windows.east) eastWins.push({ ...w, type: 'window', u0: zOf(w.d0), u1: zOf(w.d1) });
        }
    }

    buildWallWithWindowItems(H, {
        axis: 'x', uStart: xOf(-hw), uEnd: xOf(hw), fixedCoord: zOf(0.12),
        baseY: y2, wallH: h2, wallThick: wallT, color: extCol,
        outNx: 0, outNz: faceDir, blockSeed
    }, frontWins, itemOverrides);

    buildWallWithWindowItems(H, {
        axis: 'x', uStart: xOf(-hw), uEnd: xOf(hw), fixedCoord: zOf(13.88),
        baseY: y2, wallH: h2, wallThick: wallT, color: extCol,
        outNx: 0, outNz: -faceDir, blockSeed
    }, rearWins, itemOverrides);

    buildWallWithWindowItems(H, {
        axis: 'z', uStart: zOf(0.24), uEnd: zOf(13.76), fixedCoord: xOf(-hw + 0.12),
        baseY: y2, wallH: h2, wallThick: wallT, color: extCol,
        outNx: -mX, outNz: 0, blockSeed
    }, westWins, itemOverrides);

    buildWallWithWindowItems(H, {
        axis: 'z', uStart: zOf(0.24), uEnd: zOf(13.76), fixedCoord: xOf(hw - 0.12),
        baseY: y2, wallH: h2, wallThick: wallT, color: extCol,
        outNx: mX, outNz: 0, blockSeed
    }, eastWins, itemOverrides);
}

/**
 * Build all 4 Floor 2 bedroom bays inside `${houseKey}_f2_interior`:
 *  - Loaded module: builds room flooring, hallway wall, typed `door` item, and typed `items` list.
 *  - Unloaded slot (`null`): preserves the exact structural room bay (empty space, no door, no items).
 */
export function buildFloor2BedroomModuleInteriors(H, ctx, slotModules) {
    const { sZ, mX = 1, xOf = (x) => x, y2, h2, intT, intCol, zOf, zSpan, addCutoutWallX, addCutoutWallZ, addBedSet, itemOverrides = null } = ctx;

    // Shared divider wall between Master Suite (`d = 0.24..7.40`) and Bedroom 2 (`d = 7.40..13.76`)
    const masterMod = slotModules.master_suite;
    const bed2Mod = slotModules.bedroom_2;
    const divCol = (masterMod && masterMod.wallColor) || (bed2Mod && bed2Mod.wallColor) || intCol;
    addCutoutWallX(H, xOf(-8.76), xOf(-1.47), zOf(7.40), y2, h2, intT, divCol, []);

    const itemBuildCtx = { sZ, mX, xOf, y2, h2, floorY: y2 + 0.034, zOf, zSpan };

    for (const slotId of Object.keys(OVERWALK_BEDROOM_SLOTS)) {
        const slot = OVERWALK_BEDROOM_SLOTS[slotId];
        const mod = slotModules[slotId];
        const wallCol = (mod && mod.wallColor) || intCol;
        const floorCol = (mod && mod.floorColor) || '#8d6748';

        // 1. 3D Module Explore volume (always registered so empty bays remain editable!) & floor finish
        if (typeof H.addModuleVolume === 'function') {
            const halfInt = intT * 0.5;
            const vx0 = slot.x0 === -8.76 ? slot.x0 : slot.x0 + halfInt;
            const vx1 = slot.x1 ===  8.76 ? slot.x1 : slot.x1 - halfInt;
            const vd0 = slot.d0 ===  0.24 ? slot.d0 : slot.d0 + halfInt;
            const vd1 = slot.d1 === 13.76 ? slot.d1 : slot.d1 - halfInt;
            H.addModuleVolume({
                id: slotId, slotId, houseKey: ctx.houseKey,
                moduleId: mod ? mod.id : null, isEmpty: !mod,
                label: mod ? slotId : `${slotId} (empty)`,
                tier: 'room', parentId: ctx.houseKey,
                x0: xOf(vx0), x1: xOf(vx1), y0: y2, y1: y2 + h2, z0: zOf(vd0), z1: zOf(vd1)
            });
        }
        if (mod) {
            const fSpan = zSpan(slot.d0, slot.d1);
            H.addBox(xOf((slot.x0 + slot.x1) * 0.5), y2 + 0.015, fSpan.mid, slot.x1 - slot.x0, 0.016, fSpan.len, floorCol, false);
        }

        // 2. Interior hallway partition wall & doorway cutout + typed `door` item
        const hwSpec = slot.hallWall;
        const doorSpec = mod && mod.door && mod.door.enabled !== false ? mod.door : null;
        const doorItem = doorSpec
            ? resolveRoomItemForPlacement({ type: 'door', id: doorSpec.id || doorSpec.style || 'panel_wood' }, itemOverrides)
            : null;

        if (hwSpec.axis === 'z') {
            addCutoutWallZ(H, zOf(hwSpec.d0), zOf(hwSpec.d1), xOf(hwSpec.fixedX), y2, h2, intT, wallCol, [
                { z0: zOf(hwSpec.doorD0), z1: zOf(hwSpec.doorD1), y0: 0, y1: hwSpec.doorH, glass: false }
            ]);
            if (doorItem && doorItem.build) {
                doorItem.build(H, {
                    ...doorSpec,
                    x: xOf(hwSpec.fixedX),
                    y0: y2,
                    z: zOf((hwSpec.doorD0 + hwSpec.doorD1) * 0.5),
                    width: Math.abs(hwSpec.doorD1 - hwSpec.doorD0),
                    height: hwSpec.doorH,
                    wallThick: intT,
                    alongX: false,
                    swingSign: slot.swingSign(sZ) * mX,
                    label: doorSpec.label || `${slot.label} Door`,
                    slotId,
                    moduleId: mod.id
                });
            }
        } else {
            addCutoutWallX(H, xOf(hwSpec.x0), xOf(hwSpec.x1), zOf(hwSpec.fixedD), y2, h2, intT, wallCol, [
                { x0: xOf(hwSpec.doorX0), x1: xOf(hwSpec.doorX1), y0: 0, y1: hwSpec.doorH, glass: false }
            ]);
            if (doorItem && doorItem.build) {
                doorItem.build(H, {
                    ...doorSpec,
                    x: xOf((hwSpec.doorX0 + hwSpec.doorX1) * 0.5),
                    y0: y2,
                    z: zOf(hwSpec.fixedD),
                    width: Math.abs(hwSpec.doorX1 - hwSpec.doorX0),
                    height: hwSpec.doorH,
                    wallThick: intT,
                    alongX: true,
                    swingSign: slot.swingSign(sZ),
                    label: doorSpec.label || `${slot.label} Door`,
                    slotId,
                    moduleId: mod.id
                });
            }
        }

        // 3. Build every declarative typed room item (`bed`, `rug`, `dresser`, `wardrobe`, `desk`, `chair`, ...)
        if (mod && Array.isArray(mod.items)) {
            for (let i = 0; i < mod.items.length; i++) {
                const pl = mod.items[i];
                const item = resolveRoomItemForPlacement(pl, itemOverrides);
                if (item && item.build) {
                    item.build(H, pl, { ...itemBuildCtx, slot });
                }
            }
        }

        // Optional bespoke room callback (kept for future custom extensions)
        if (mod && typeof mod.buildLayout === 'function') {
            mod.buildLayout({ H, sZ, y2, h2, zOf, zSpan, slot, addBedSet });
        }
    }
}
