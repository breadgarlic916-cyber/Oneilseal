/**
 * File: src/property/storageLogic.js
 * Personal Storage Data Accessors, Capacity Accounting & Deposit/Withdraw Logic
 *
 * Extracted from `src/property/storageBoxes.js` to keep pure storage rules and mass
 * accounting cleanly separated from 3D crate geometry and DOM UI presentation.
 *
 * Supports:
 *  - Orbital Vault Moving & Storage (`kind: 'vault'` -> `home.storageItems`)
 *  - Owned Suburban House Garages (`kind: 'house'` -> `home.buildingItems.get(buildingKey)`)
 *  - Starter Apartment Entry Closet (`kind: 'apartment'` -> 1 compact box max, NO hoverbikes)
 */

import { home } from '../state.js';
import { STORAGE_TIERS } from './constants.js';
import { notifyOwnershipChanged } from './events.js';

const HOUSE_GARAGE_CAP_KG = {
    1: 600,
    2: 1400
};

const VAULT_TIER_FALLBACK_CAP_KG = {
    1: 1200,
    2: 3500,
    3: 15000
};

const APARTMENT_MAX_ITEMS = 1;
const APARTMENT_CAP_KG = 45;

// Sync hooks registered by 3D crate renderer (`storageCrates3D.js`) to avoid circular imports
const storageSyncHooks = new Set();

export function registerStorageSyncHook(fn) {
    if (typeof fn === 'function') storageSyncHooks.add(fn);
}

export function emitStorageItemsChanged(target) {
    if (target && typeof target.onSync === 'function') {
        try {
            target.onSync();
        } catch (err) {
            console.error('Storage target onSync error:', err);
        }
    }
    for (const hook of storageSyncHooks) {
        try {
            hook(target);
        } catch (err) {
            console.error('Storage sync hook error:', err);
        }
    }
    notifyOwnershipChanged({ kind: 'storage_items_changed', target });
}

function ensureTargetList(target, createIfMissing = false) {
    if (!target) return [];
    if (target.kind === 'vault') {
        if (!Array.isArray(home.storageItems)) home.storageItems = [];
        return home.storageItems;
    }
    if (target.kind === 'house' && target.buildingKey) {
        let list = home.buildingItems.get(target.buildingKey);
        if (!list && createIfMissing) {
            list = [];
            home.buildingItems.set(target.buildingKey, list);
        }
        return list || [];
    }
    if (target.kind === 'apartment' && target.storageKey) {
        let list = home.buildingItems.get(target.storageKey);
        if (!list && createIfMissing) {
            list = [];
            home.buildingItems.set(target.storageKey, list);
        }
        return list || [];
    }
    return [];
}

export function getStorageItems(target) {
    return ensureTargetList(target, false);
}

export function allowsHoverbikesInStorage(target) {
    return Boolean(target && target.kind !== 'apartment');
}

export function getStorageMaxItems(target) {
    if (target && target.kind === 'apartment') return APARTMENT_MAX_ITEMS;
    return Infinity;
}

export function getStorageCapacityKg(target) {
    if (!target) return 0;
    if (target.kind === 'vault') {
        const tier =
            (home.storageLease && home.storageLease.tier) ||
            (target.unitId === 'storage_t3' ? 3 : target.unitId === 'storage_t2' ? 2 : 1);
        const spec = STORAGE_TIERS && STORAGE_TIERS[tier];
        const fallback = VAULT_TIER_FALLBACK_CAP_KG[tier] || 1200;
        return Number(spec?.maxMassKg) || fallback;
    }
    if (target.kind === 'house') {
        const fl = target.floors >= 2 ? 2 : 1;
        return HOUSE_GARAGE_CAP_KG[fl] || 600;
    }
    if (target.kind === 'apartment') {
        return APARTMENT_CAP_KG;
    }
    return 600;
}

export function getStorageMassKg(target) {
    const list = getStorageItems(target);
    let total = 0;
    for (let i = 0; i < list.length; i++) {
        total += Number(list[i]?.massKg) || 0;
    }
    return Math.round(total * 10) / 10;
}

export function canFitInStorageTarget(target, item, outgoingItem = null) {
    if (!target || !item) return false;
    if (item.itemType === 'hoverbike' && !allowsHoverbikesInStorage(target)) {
        return false;
    }
    const maxItems = getStorageMaxItems(target);
    const list = getStorageItems(target);
    const nextCount = list.length - (outgoingItem ? 1 : 0) + 1;
    if (nextCount > maxItems) return false;

    const cap = getStorageCapacityKg(target);
    if (cap <= 0) return false;
    const curMass = getStorageMassKg(target);
    const outMass = outgoingItem ? (Number(outgoingItem.massKg) || 0) : 0;
    const inMass = Number(item.massKg) || 0;
    return curMass - outMass + inMass <= cap + 0.01;
}

export function depositItemToStorage(target, item) {
    if (!target || !item) return { ok: false, message: 'Invalid storage deposit.' };
    if (item.itemType === 'hoverbike' && !allowsHoverbikesInStorage(target)) {
        return { ok: false, message: 'Hoverbikes cannot be stored in an apartment — use an Orbital Vault or House Garage!' };
    }
    if (!canFitInStorageTarget(target, item)) {
        return { ok: false, message: 'Storage capacity limit reached!' };
    }
    const list = ensureTargetList(target, true);
    list.push(item);
    emitStorageItemsChanged(target);
    return { ok: true, item };
}

export function withdrawItemFromStorage(target, uid) {
    const list = ensureTargetList(target, false);
    const idx = list.findIndex(it => it && it.uid === uid);
    if (idx < 0) return null;
    const [removed] = list.splice(idx, 1);
    if (target.kind === 'house' && target.buildingKey && list.length === 0) {
        home.buildingItems.delete(target.buildingKey);
    }
    if (target.kind === 'apartment' && target.storageKey && list.length === 0) {
        home.buildingItems.delete(target.storageKey);
    }
    emitStorageItemsChanged(target);
    return removed;
}