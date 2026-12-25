/**
 * File: src/vehicles/hoverbike/parts.js
 * Compatibility Barrel for the Modular Hoverbike Catalog & Stat Engine
 *
 * Keeps all existing imports (`hoverbike.js`, `physics.js`, workshop UI) 100% intact while
 * component data and calculations live in focused sibling modules:
 *  - `./catalogParts.js`  -> makes, Null Drives, Shears, Inertial Dampeners, Batteries
 *  - `./catalogFrames.js` -> Frames & Showroom Models
 *  - `./stats.js`         -> part resolution, stat engine & item factory
 */

export {
    HOVERBIKE_MAKES,
    NULL_DRIVES,
    SHEARS,
    INERTIAL_DAMPENERS,
    BATTERIES
} from './catalogParts.js';

export { FRAMES, HOVERBIKE_MODELS } from './catalogFrames.js';

export {
    resolveHoverbikeParts,
    computeHoverbikeStats,
    createHoverbikeItem,
    syncHoverbikeItemMass
} from './stats.js';