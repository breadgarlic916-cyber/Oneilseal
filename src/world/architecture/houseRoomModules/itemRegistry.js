/**
 * File: src/world/architecture/houseRoomModules/itemRegistry.js
 * Plug-In Room Item Type Registry for Modular Overwalk Houses
 *
 * Separates reusable architectural & furnishing item logic (`window`, `bed`, `rug`,
 * `dresser`, `wardrobe`, `desk`, `chair`, `door`) from room module layouts so:
 *  - Any room module declares item placements by `{ type, id, ... }` at its exact spots.
 *  - Swapping an item variant (e.g. `modern_picture` -> `colonial_grid` window, or one
 *    bed/desk style for another) only changes the item definition, never the room layout.
 *  - Wall-altering items (like `window` items with `carvesHostWall: true`) own the exact
 *    host-wall opening cutout as an intrinsic property of the item itself.
 */

export const ROOM_ITEM_TYPES = Object.freeze([
    'window',
    'door',
    'bed',
    'rug',
    'dresser',
    'wardrobe',
    'desk',
    'chair',
    'bookcase',
    'bench',
    'sofa',
    'coffee_table',
    'console_table',
    'kitchen_counter',
    'kitchen_island',
    'refrigerator',
    'dining_table',
    'vanity',
    'mirror',
    'toilet',
    'bathtub',
    'epoxy_mat',
    'garage_door',
    'ev_sedan',
    'hoverbike_bay',
    'workbench',
    'ev_charger',
    'porch_set'
]);

const ITEM_REGISTRY = new Map(); // Map<type, Map<id, itemSpec>>

function ensureTypeMap(type) {
    let m = ITEM_REGISTRY.get(type);
    if (!m) {
        m = new Map();
        ITEM_REGISTRY.set(type, m);
    }
    return m;
}

/**
 * Register a plug-in room item variant under `type` (`'window'`, `'bed'`, `'desk'`, etc.).
 *
 * @param {string} type Canonical item type (e.g. 'window', 'bed', 'desk', 'chair', 'rug', 'dresser', 'wardrobe', 'door')
 * @param {string} id Unique item variant identifier within `type`
 * @param {object} spec Item definition (`label`, `carvesHostWall`, `getCutout`, `build`, defaults...)
 */
export function registerRoomItem(type, id, spec) {
    if (!type || !id || !spec) return;
    const map = ensureTypeMap(type);
    map.set(id, Object.freeze({
        type,
        id,
        label: spec.label || id,
        carvesHostWall: Boolean(spec.carvesHostWall),
        getCutout: typeof spec.getCutout === 'function' ? spec.getCutout : null,
        build: typeof spec.build === 'function' ? spec.build : null,
        ...spec
    }));
}

/**
 * Look up a registered room item by `(type, id)`.
 */
export function getRoomItem(type, id) {
    if (!type || !id) return null;
    const map = ITEM_REGISTRY.get(type);
    return map ? (map.get(id) || null) : null;
}

/**
 * List all registered item variants for a given `type` (or all types if omitted).
 */
export function listRoomItems(type = null) {
    if (type) {
        const map = ITEM_REGISTRY.get(type);
        return map ? Array.from(map.values()) : [];
    }
    const out = [];
    for (const map of ITEM_REGISTRY.values()) {
        for (const item of map.values()) out.push(item);
    }
    return out;
}

/**
 * Resolve a room item placement, applying optional per-type style overrides
 * (e.g. `{ window: 'colonial_grid', bed: 'platform_bed' }`) without editing the room module!
 */
export function resolveRoomItemForPlacement(placement, itemOverrides = null) {
    if (!placement || !placement.type) return null;
    const overrideId = itemOverrides && itemOverrides[placement.type];
    const targetId = overrideId || placement.id;
    return getRoomItem(placement.type, targetId) || getRoomItem(placement.type, placement.id);
}
