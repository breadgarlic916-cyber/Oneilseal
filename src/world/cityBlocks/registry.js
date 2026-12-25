/**
 * Plug-In City Block Handler Registry
 *
 * Decouples `cities.js` and `decalPainter.js` from individual commercial, civic, and
 * utility landmark implementations. Any custom city block (`supermarket`, `moving_storage`,
 * `shopping_mall`, future hospitals, dealerships, courthouses, etc.) registers its
 * `{ build3D, paintDecal }` pair once here — zero edits needed in `cities.js` later.
 */

const blockHandlers = new Map();

/**
 * Register a custom city block handler for a zone key (e.g., `'shopping_mall'`).
 * @param {string} zoneType
 * @param {{ build3D?: Function, paintDecal?: Function }} handler
 */
export function registerCityBlock(zoneType, handler) {
    if (!zoneType || !handler) return;
    blockHandlers.set(zoneType, handler);
}

/**
 * Look up a registered city block handler by zone or paint kind.
 */
export function getCityBlockHandler(zoneType) {
    return blockHandlers.get(zoneType) || null;
}

/**
 * Return all registered custom city block zone keys.
 */
export function getRegisteredCityBlockTypes() {
    return Array.from(blockHandlers.keys());
}