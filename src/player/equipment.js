/**
 * Player Equipment & Personal Gear Manager
 *
 * Manages the player's equipped slots and carried personal items:
 *  - `equipment.back`: Equipped back-mounted gear (default: Viceroy — The Hobbyist hoverbike)
 *  - `equipment.wallet`: Personal Aero Card tracking the player's Aeros & credit identity
 *  - `equipment.carriedItems`: Unequipped personal items ready to re-equip or store in Orbital Vault
 */

import { equipment, bike } from '../state.js';
import {
    createHoverbikeItem,
    computeHoverbikeStats,
    applyStowedBatteryRecharge,
    forceStowBike
} from '../vehicles/hoverbike.js';
import { showToast } from '../ui/hud.js';

const equipmentListeners = new Set();

export function registerEquipmentListener(fn) {
    if (typeof fn === 'function') equipmentListeners.add(fn);
}

export function notifyEquipmentChanged(eventInfo = {}) {
    for (const fn of equipmentListeners) {
        try {
            fn(eventInfo);
        } catch (err) {
            console.error('Equipment listener error:', err);
        }
    }
}

/**
 * Provision the default starting equipment on game boot (idempotent).
 * Places the starter Viceroy — The Hobbyist hoverbike into the Back slot.
 */
export function initPlayerEquipment() {
    if (equipment.initialized) return equipment;
    if (!equipment.back) {
        equipment.back = createHoverbikeItem('viceroy_hobbyist');
    }
    if (!Array.isArray(equipment.carriedItems)) {
        equipment.carriedItems = [];
    }
    equipment.initialized = true;
    notifyEquipmentChanged({ kind: 'init' });
    return equipment;
}

export function getBackItem() {
    if (!equipment.initialized) initPlayerEquipment();
    return equipment.back || null;
}

export function getWalletInfo() {
    return equipment.wallet;
}

export function getCarriedItems() {
    if (!equipment.initialized) initPlayerEquipment();
    return equipment.carriedItems;
}

export function getTotalCarriedMassKg() {
    const items = getCarriedItems();
    let total = 0;
    for (let i = 0; i < items.length; i++) {
        total += Number(items[i].massKg) || 0;
    }
    return Math.round(total * 10) / 10;
}

/**
 * Unequip the current Back-slot item into `equipment.carriedItems`.
 * Blocks unequipping while actively riding; automatically stows if parked in the world.
 */
export function unequipBackItem() {
    if (!equipment.initialized) initPlayerEquipment();
    const cur = equipment.back;
    if (!cur) {
        return { ok: false, message: 'Your Back slot is already empty.' };
    }

    if (cur.itemType === 'hoverbike') {
        if (bike.on) {
            const msg = 'Dismount your hoverbike ([F]) before unequipping it!';
            showToast(msg);
            return { ok: false, message: msg };
        }
        if (bike.deployed) {
            forceStowBike(true);
        }
        applyStowedBatteryRecharge(cur);
    }

    equipment.back = null;
    equipment.carriedItems.push(cur);

    const name = cur.itemType === 'hoverbike'
        ? `${cur.makeName} — ${cur.modelName}`
        : (cur.name || 'Item');
    const msg = `Unequipped ${name} from Back slot`;
    showToast(msg);
    notifyEquipmentChanged({ kind: 'unequip_back', item: cur });
    return { ok: true, message: msg, item: cur };
}

/**
 * Equip a carried item (by `uid`) into the Back slot.
 * If another item is already equipped in the Back slot, safely swaps it into `carriedItems`.
 */
export function equipBackItem(uid) {
    if (!equipment.initialized) initPlayerEquipment();
    const idx = equipment.carriedItems.findIndex(it => it && it.uid === uid);
    if (idx < 0) {
        return { ok: false, message: 'Item not found in carried pack.' };
    }

    const candidate = equipment.carriedItems[idx];
    if (candidate.slotType !== 'back' && candidate.itemType !== 'hoverbike') {
        return { ok: false, message: 'This item cannot be equipped in the Back slot.' };
    }

    // If a hoverbike is currently equipped on the back, ensure we aren't actively riding it
    const prev = equipment.back;
    if (prev && prev.itemType === 'hoverbike') {
        if (bike.on) {
            const msg = 'Dismount your current hoverbike ([F]) before swapping!';
            showToast(msg);
            return { ok: false, message: msg };
        }
        if (bike.deployed) {
            forceStowBike(true);
        }
        applyStowedBatteryRecharge(prev);
    }

    equipment.carriedItems.splice(idx, 1);
    if (prev) {
        equipment.carriedItems.push(prev);
    }
    equipment.back = candidate;

    if (candidate.itemType === 'hoverbike') {
        applyStowedBatteryRecharge(candidate);
    }

    const name = candidate.itemType === 'hoverbike'
        ? `${candidate.makeName} — ${candidate.modelName}`
        : (candidate.name || 'Item');
    const msg = `Equipped ${name} to Back slot — press [B] to place down`;
    showToast(msg);
    notifyEquipmentChanged({ kind: 'equip_back', item: candidate, swappedOut: prev || null });
    return { ok: true, message: msg, item: candidate };
}

/**
 * Add a newly acquired personal item (e.g., purchased from a mall retail store) to the
 * player's Carried Pack, optionally equipping it straight into the Back slot.
 */
export function addCarriedItem(item, { autoEquipBack = false } = {}) {
    if (!equipment.initialized) initPlayerEquipment();
    if (!item) return { ok: false, message: 'Invalid item.' };

    equipment.carriedItems.push(item);
    notifyEquipmentChanged({ kind: 'acquire_item', item });

    if (autoEquipBack && (item.slotType === 'back' || item.itemType === 'hoverbike') && !bike.on) {
        return equipBackItem(item.uid);
    }

    const name = item.itemType === 'hoverbike'
        ? `${item.makeName} — ${item.modelName}`
        : (item.name || 'Item');
    return { ok: true, message: `Added ${name} to Carried Pack`, item };
}

/**
 * Helper to return formatted live stats & status string for any hoverbike item.
 */
export function inspectHoverbike(bikeItem) {
    if (!bikeItem || bikeItem.itemType !== 'hoverbike') return null;
    applyStowedBatteryRecharge(bikeItem);
    const stats = computeHoverbikeStats(bikeItem);
    const batPct = Math.round((bikeItem.chargeWh / Math.max(1, stats.capacityWh)) * 100);
    const isEquipped = equipment.back && equipment.back.uid === bikeItem.uid;
    let status = 'In Pack (Unequipped)';
    if (isEquipped) {
        if (bike.on) status = 'Active — Riding';
        else if (bike.deployed) status = 'Placed in World';
        else status = 'Equipped on Back';
    }
    return { stats, batPct, isEquipped, status };
}