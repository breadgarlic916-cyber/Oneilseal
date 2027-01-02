/**
 * File: src/world/architecture/houseRoomModules/registry.js
 * Plug-In Room Module Registry for Overwalk Detached Residential Houses (`18.0 × 14.0 m`)
 *
 * Each bedroom bay inside an Overwalk house acts as a pluggable room slot:
 *  - When NO module is loaded (`null`), the structural space remains present and empty
 *    (blank solid exterior walls, bare structural slab, no door, no furnishings).
 *  - When a module IS plugged into a slot, the module takes full ownership of:
 *      1. `windows`     — customizable exterior window cutouts per exposed wall face
 *      2. `wallColor` / `wallTexture` / `floorColor` — customizable interior finishes
 *      3. `door`        — customizable framed swinging bedroom door (style, finish, handle)
 *      4. `buildLayout` — customizable interior furniture & room layout
 */

const HOUSE_ROOM_MODULE_REGISTRY = new Map();

/**
 * Canonical Floor 2 bedroom slot keys inside an Overwalk 18.0 × 14.0 m house.
 */
export const OVERWALK_BEDROOM_SLOT_IDS = Object.freeze([
    'master_suite',
    'bedroom_2',
    'bedroom_3',
    'bedroom_4'
]);

/**
 * Complete list of ALL plug-in room/space slots inside an Overwalk 18.0 × 14.0 m detached house
 * (Under-House Garage Bay + Front Porch + Floor 1 Rooms + Floor 2 Core & Bedroom Suites).
 */
export const OVERWALK_HOUSE_SLOT_IDS = Object.freeze([
    'garage_bay',
    'front_porch',
    'living_room',
    'kitchen_dining',
    'home_office',
    'garage_mudroom',
    'half_bath',
    'f2_reading_nook',
    'f2_full_bath',
    ...OVERWALK_BEDROOM_SLOT_IDS
]);

/**
 * Default module assignment for each Overwalk residential house bedroom slot.
 */
export const DEFAULT_OVERWALK_BEDROOM_ASSIGNMENTS = Object.freeze({
    master_suite: 'overwalk_master_suite_default',
    bedroom_2:    'overwalk_bedroom_2_default',
    bedroom_3:    'overwalk_bedroom_3_default',
    bedroom_4:    'overwalk_bedroom_4_default'
});

/**
 * Default module assignments for ALL 13 Overwalk detached house room/space slots.
 */
export const DEFAULT_OVERWALK_HOUSE_ASSIGNMENTS = Object.freeze({
    garage_bay:      'overwalk_garage_bay_default',
    front_porch:     'overwalk_front_porch_default',
    living_room:     'overwalk_living_room_default',
    kitchen_dining:  'overwalk_kitchen_dining_default',
    home_office:     'overwalk_home_office_default',
    garage_mudroom:  'overwalk_garage_mudroom_default',
    half_bath:       'overwalk_half_bath_default',
    f2_reading_nook: 'overwalk_f2_reading_nook_default',
    f2_full_bath:    'overwalk_f2_full_bath_default',
    ...DEFAULT_OVERWALK_BEDROOM_ASSIGNMENTS
});

/**
 * Register a plug-in room module definition.
 *
 * @param {string} id Unique module identifier
 * @param {object} moduleDef
 * @param {string} moduleDef.slotId Target slot (`master_suite` | `bedroom_2` | `bedroom_3` | `bedroom_4`)
 * @param {string} moduleDef.label Human-readable module name
 * @param {string} [moduleDef.wallColor] Interior partition wall color
 * @param {string|null} [moduleDef.wallTexture] Optional Holodeck/interior wall texture key
 * @param {string} [moduleDef.floorColor] Room flooring color
 * @param {object} [moduleDef.windows] Per-face exterior window item placements (`front`, `rear`, `west`, `east`)
 * @param {object|null} [moduleDef.door] Customizable door item placement (`type: 'door'`, `id`, `enabled`, colors...)
 * @param {Array<object>} [moduleDef.items] Declarative typed furniture/object placements (`bed`, `rug`, `dresser`, `wardrobe`, `desk`, `chair`, ...)
 * @param {function} [moduleDef.buildLayout] Optional extra custom layout callback `(ctx) => void`
 */
export function registerHouseRoomModule(id, moduleDef) {
    if (!id || !moduleDef || !moduleDef.slotId) return;
    HOUSE_ROOM_MODULE_REGISTRY.set(id, Object.freeze({
        id,
        wallColor: '#e2dbd0',
        wallTexture: null,
        floorColor: '#8d6748',
        windows: {},
        door: null,
        items: [],
        buildLayout: null,
        ...moduleDef
    }));
}

export {
    ROOM_ITEM_TYPES,
    registerRoomItem,
    getRoomItem,
    listRoomItems,
    resolveRoomItemForPlacement
} from './itemRegistry.js';

/**
 * Look up a registered room module by ID.
 */
export function getHouseRoomModule(id) {
    if (!id) return null;
    return HOUSE_ROOM_MODULE_REGISTRY.get(id) || null;
}

/**
 * List all registered room modules compatible with a specific slot ID.
 */
export function getHouseRoomModulesForSlot(slotId) {
    const out = [];
    for (const mod of HOUSE_ROOM_MODULE_REGISTRY.values()) {
        if (mod.slotId === slotId) out.push(mod);
    }
    return out;
}

/**
 * List every registered house room module ID.
 */
export function getRegisteredHouseRoomModules() {
    return Array.from(HOUSE_ROOM_MODULE_REGISTRY.keys());
}
