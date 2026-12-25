/**
 * Compatibility Barrel for Streamed Valley Facilities & Highway Corridors (`src/world/facilities/`)
 *
 * Keeps all existing imports (`streaming.js`, `cityExpansion.js`, etc.) 100% intact while
 * each facility archetype lives in its own lean module:
 *  - `./facilities/distributionCenter.js` -> `buildDC`, `disposeDC`
 *  - `./facilities/farm.js`               -> `buildFarm`, `disposeFarm`
 *  - `./facilities/evStop.js`             -> `buildCurvedApronRibbon`, `buildEVStop`
 *  - `./facilities/highway.js`            -> `buildSeg`, `disposeSeg`
 */

export { buildDC, disposeDC } from './facilities/distributionCenter.js';
export { buildFarm, disposeFarm } from './facilities/farm.js';
export { buildCurvedApronRibbon, buildEVStop } from './facilities/evStop.js';
export { buildSeg, disposeSeg } from './facilities/highway.js';