/**
 * Plug-In Interior Archetype Registry
 *
 * Maps building types ('house', 'apartment', 'tower', 'supermarket', 'moving_storage',
 * 'maglev_station', etc.) to their builder functions and streaming complexity weights.
 */

import { buildHouseInterior, buildApartmentInterior } from './residential.js';
import { buildTowerInterior } from './commercial.js';
import { buildSupermarketInterior } from './supermarket.js';
import { buildStorageInterior } from './storage.js';
import {
    buildMaglevStationInterior,
    buildFarmBarnInterior,
    buildGreenhouseInterior,
    buildDCWarehouseInterior
} from './facilitiesInteriors.js';

const registry = new Map();

export function registerInteriorType(type, { weight = 3.0, build }) {
    if (!type || typeof build !== 'function') return;
    registry.set(type, { weight, build });
}

export function getTargetWeight(target) {
    const def = target && registry.get(target.type);
    return def ? def.weight : 3.0;
}

export function buildInteriorByType(target) {
    const def = target && registry.get(target.type);
    return def ? def.build(target) : null;
}

export function getRegisteredInteriorTypes() {
    return Array.from(registry.keys());
}

// Built-in habitat archetypes
registerInteriorType('house',           { weight: 1.5, build: buildHouseInterior });
registerInteriorType('apartment',       { weight: 5.5, build: buildApartmentInterior });
registerInteriorType('tower',           { weight: 9.0, build: (t) => buildTowerInterior(t, 0) });
registerInteriorType('supermarket',     { weight: 4.5, build: buildSupermarketInterior });
registerInteriorType('moving_storage',  { weight: 4.5, build: buildStorageInterior });
registerInteriorType('maglev_station',  { weight: 4.0, build: buildMaglevStationInterior });
registerInteriorType('farm_barn',       { weight: 3.0, build: buildFarmBarnInterior });
registerInteriorType('farm_greenhouse', { weight: 3.0, build: buildGreenhouseInterior });
registerInteriorType('dc_warehouse',    { weight: 5.5, build: buildDCWarehouseInterior });