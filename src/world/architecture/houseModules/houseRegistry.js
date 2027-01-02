/**
 * File: src/world/architecture/houseModules/houseRegistry.js
 * Plug-In House Module Registry for Overwalk Residential Blocks
 *
 * Completes the 3-tier composable residential hierarchy:
 *   Block (`tierLResidentialBlock.js`)
 *     -> places House Modules (`houseRegistry.js`) with lot position & facing direction
 *       -> owns its 13 Room / Space Module slots (`houseRoomModules/registry.js`)
 *         -> owns its Typed Room Items (`houseRoomModules/itemRegistry.js`)
 */

const HOUSE_MODULE_REGISTRY = new Map();

/**
 * Register a plug-in house module definition.
 *
 * @param {string} id Unique house module identifier
 * @param {object} def
 * @param {string} def.label Human-readable house module name
 * @param {object} def.dimensions `{ w, d, stories, hasUnderGarage }`
 * @param {boolean} [def.mirrored] True if mirrored across the central Commons (`sZ = +1`, facing North)
 * @param {'south'|'north'} [def.defaultFacing] Default Commons-facing orientation
 * @param {object} def.roomModules Map of slotId -> room module ID (or `null` for an empty room bay)
 * @param {object|null} [def.itemOverrides] Optional per-item-type style overrides (e.g. `{ window: 'colonial_grid' }`)
 * @param {function} def.build `(H, placement, mergedOpts) => void` builder callback
 */
export function registerHouseModule(id, def) {
    if (!id || !def || typeof def.build !== 'function') return;
    HOUSE_MODULE_REGISTRY.set(id, Object.freeze({
        id,
        label: def.label || id,
        dimensions: Object.freeze({
            w: 18.0,
            d: 14.0,
            stories: 2,
            hasUnderGarage: true,
            ...(def.dimensions || {})
        }),
        mirrored: Boolean(def.mirrored),
        defaultFacing: def.defaultFacing || (def.mirrored ? 'north' : 'south'),
        frontDoor: def.frontDoor ? Object.freeze({ ...def.frontDoor }) : null,
        roomModules: Object.freeze({ ...(def.roomModules || {}) }),
        itemOverrides: def.itemOverrides ? Object.freeze({ ...def.itemOverrides }) : null,
        build: def.build
    }));
}

/**
 * Look up a registered house module by ID.
 */
export function getHouseModule(id) {
    if (!id) return null;
    return HOUSE_MODULE_REGISTRY.get(id) || null;
}

/**
 * List all registered house modules.
 */
export function listHouseModules() {
    return Array.from(HOUSE_MODULE_REGISTRY.values());
}

/**
 * List all registered house module IDs.
 */
export function getRegisteredHouseModuleIds() {
    return Array.from(HOUSE_MODULE_REGISTRY.keys());
}
