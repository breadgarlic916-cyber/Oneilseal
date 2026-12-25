/**
 * File: src/world/interiors/residential.js
 * Compatibility Barrel for Residential Walk-In Interiors
 *
 * Delegates to dedicated archetype modules while keeping all existing imports 100% intact:
 *  - `./house.js`     -> `buildHouseInterior`
 *  - `./apartment.js` -> `buildApartmentInterior`
 */

export { buildHouseInterior } from './house.js';
export { buildApartmentInterior } from './apartment.js';