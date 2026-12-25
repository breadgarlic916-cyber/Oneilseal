/**
 * Modular Furniture Index
 *
 * Binds every independent furniture category module onto an interior builder instance `B`
 * and re-exports all shared customization palettes & presets.
 */

export {
    WALL_PALETTES,
    SOFA_COLORS,
    RUG_COLORS,
    BED_COLORS,
    PRODUCT_COLORS,
    FLOOR_STYLES,
    DOOR_TYPES,
    createRoomTheme,
    recordFurniture
} from './palettes.js';

import { addChair, addSofa, addBench } from './seating.js';
import { addBed } from './beds.js';
import { addTable, addTableAndChairs } from './tables.js';
import { addTVStand } from './media.js';
import { addKitchenSet } from './kitchen.js';
import { addBathroomRoom } from './bathroom.js';
import { addOfficeDesk } from './office.js';
import { addPlant, addRug } from './decor.js';
import { addBookshelf, addCounter, addLockers } from './civic.js';

export function attachFurnitureHelpers(B) {
    Object.assign(B, {
        // Seating (`./seating.js`)
        addChair: (...args) => addChair(B, ...args),
        addSofa: (...args) => addSofa(B, ...args),
        addBench: (...args) => addBench(B, ...args),

        // Beds (`./beds.js`)
        addBed: (...args) => addBed(B, ...args),

        // Tables (`./tables.js`)
        addTable: (...args) => addTable(B, ...args),
        addTableAndChairs: (...args) => addTableAndChairs(B, ...args),

        // Media (`./media.js`)
        addTVStand: (...args) => addTVStand(B, ...args),

        // Kitchen (`./kitchen.js`)
        addKitchenSet: (...args) => addKitchenSet(B, ...args),

        // Bathroom (`./bathroom.js`)
        addBathroomRoom: (...args) => addBathroomRoom(B, ...args),

        // Office (`./office.js`)
        addOfficeDesk: (...args) => addOfficeDesk(B, ...args),

        // Decor (`./decor.js`)
        addPlant: (...args) => addPlant(B, ...args),
        addRug: (...args) => addRug(B, ...args),

        // Civic & Retail (`./civic.js`)
        addBookshelf: (...args) => addBookshelf(B, ...args),
        addCounter: (...args) => addCounter(B, ...args),
        addLockers: (...args) => addLockers(B, ...args)
    });
}