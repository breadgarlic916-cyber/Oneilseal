/**
 * Plug-In Interior Archetype Registry
 *
 * Maps every walkable building and facility `target.type` (including `city_hall`)
 * to its builder function and streaming pool weight so `interiors.js` & `runtime/pool.js`
 * stay 100% decoupled from individual building layouts.
 */

import { buildHouseInterior, buildApartmentInterior } from './residential.js';
import { buildTowerInterior } from './commercial.js';
import { buildSupermarketInterior } from './supermarket.js';
import { buildStorageInterior } from './storage.js';
import { buildShoppingMallInterior } from './shoppingMall.js';
import { buildCityHallInterior } from './cityHall.js';
import { buildLibraryInterior } from './library.js';
import { buildEVConvenienceStoreInterior } from './evConvenienceStore.js';
import {
    buildMaglevStationInterior,
    buildFarmBarnInterior,
    buildGreenhouseInterior,
    buildDCWarehouseInterior
} from './facilitiesInteriors.js';
import { buildShuttleStationInterior } from './facilities/shuttleStation.js';
import { buildOverwalkModuleInterior } from '../cityStyles/overwalk/overwalkModuleBridge.js';

const INTERIOR_REGISTRY = new Map();

/**
 * Register an interior archetype builder & streaming pool weight.
 */
export function registerInteriorType(type, { weight = 3.0, build }) {
    if (!type || typeof build !== 'function') return;
    INTERIOR_REGISTRY.set(type, { weight, build });
}

/**
 * Return the streaming pool budget weight for a building/facility target.
 */
export function getTargetWeight(target) {
    if (!target || !target.type) return 3.0;
    if (target.overwalkModuleId) return 5.5;
    const spec = INTERIOR_REGISTRY.get(target.type);
    if (!spec) return 3.0;
    return typeof spec.weight === 'function' ? spec.weight(target) : spec.weight;
}

/**
 * Construct a walk-in interior entry for `target` via its registered archetype builder.
 */
export function buildInteriorByType(target, opts = null) {
    if (!target || !target.type) return null;
    if (target.overwalkModuleId) return buildOverwalkModuleInterior(target, opts || undefined);
    const spec = INTERIOR_REGISTRY.get(target.type);
    if (!spec || typeof spec.build !== 'function') return null;
    return spec.build(target);
}

/**
 * Return all registered interior archetype keys.
 */
export function getRegisteredInteriorTypes() {
    return Array.from(INTERIOR_REGISTRY.keys());
}

// Built-in Residential, Commercial & Facility Walk-In Interiors
registerInteriorType('house',                { weight: 2.5, build: buildHouseInterior });
registerInteriorType('apartment',            { weight: 4.5, build: buildApartmentInterior });
registerInteriorType('tower',                { weight: 7.0, build: buildTowerInterior });
registerInteriorType('supermarket',          { weight: 4.0, build: buildSupermarketInterior });
registerInteriorType('moving_storage',       { weight: 4.5, build: buildStorageInterior });
registerInteriorType('shopping_mall',        { weight: 5.5, build: buildShoppingMallInterior });
registerInteriorType('city_hall',            { weight: 5.0, build: buildCityHallInterior });
registerInteriorType('library',              { weight: 5.5, build: buildLibraryInterior });
registerInteriorType('ev_convenience_store', { weight: 3.0, build: buildEVConvenienceStoreInterior });
registerInteriorType('maglev_station',       { weight: 4.0, build: buildMaglevStationInterior });
registerInteriorType('farm_barn',            { weight: 3.0, build: buildFarmBarnInterior });
registerInteriorType('farm_greenhouse',      { weight: 3.0, build: buildGreenhouseInterior });
registerInteriorType('dc_warehouse',         { weight: 5.5, build: buildDCWarehouseInterior });
registerInteriorType('shuttle_station',      { weight: 4.0, build: buildShuttleStationInterior });