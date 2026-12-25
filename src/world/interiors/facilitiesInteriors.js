/**
 * File: src/world/interiors/facilitiesInteriors.js
 * Compatibility Barrel for Walk-In Facility Interiors (`src/world/interiors/facilities/`)
 *
 * Keeps all existing imports (`registry.js`, etc.) 100% intact while each facility
 * archetype lives in its own focused module:
 *  - `./facilities/maglevStation.js` -> `buildMaglevStationInterior`
 *  - `./facilities/farmBarn.js`      -> `buildFarmBarnInterior`
 *  - `./facilities/greenhouse.js`    -> `buildGreenhouseInterior`
 *  - `./facilities/dcWarehouse.js`   -> `buildDCWarehouseInterior`
 */

export { buildMaglevStationInterior } from './facilities/maglevStation.js';
export { buildFarmBarnInterior } from './facilities/farmBarn.js';
export { buildGreenhouseInterior } from './facilities/greenhouse.js';
export { buildDCWarehouseInterior } from './facilities/dcWarehouse.js';