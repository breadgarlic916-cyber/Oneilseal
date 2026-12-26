/**
 * File: src/player/equipment.js
 * Player Personal Equipment, Back Slot, Wallet & Hand-Carried Item Manager
 *
 * Grounded carry rules:
 *  - Wallet Slot: Personal Aero Card (`equipment.wallet`)
 *  - Back Slot: Equipped Hoverbike (`equipment.back`) — too large to hand-carry; must be
 *    stored or swapped at an Orbital Vault or Owned House Garage.
 *  - Hoverbike Cargo Mod Slots: Bikes with built-in cargo mods (Courier, Pathfinder, Monarch,
 *    Workhorse) can haul additional hoverbikes/cargo up to their `maxItemSlots` limit.
 *  - Hand-Carried Personal Items (`equipment.carriedItems`): Compact personal items only.
 */

import { equipment, bike, player } from '../state.js';
import { DEV_CONFIG } from '../devMode.js';
import { showToast } from '../ui/hud.js';
import {
    createHoverbikeItem,
    computeHoverbikeStats,
    applyStowedBatteryRecharge
} from '../vehicles/hoverbike.js';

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
 * Uses `DEV_CONFIG.startingHoverbike` (Monarch in DEV_MODE, Hobbyist otherwise).
 */
export function initPlayerEquipment() {
    if (equipment.initialized) return equipment;
    if (!equipment.back) {
        equipment.back = createHoverbikeItem(DEV_CONFIG.startingHoverbike);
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
 * Count available Cargo Mod slots on a hoverbike item (e.g., Courier: 1, Pathfinder: 1, Workhorse: 4).
 */
export function getHoverbikeFreeCargoSlots(bikeItem) {
    if (!bikeItem || bikeItem.itemType !== 'hoverbike') {
        return { maxSlots: 0, usedSlots: 0, freeSlots: 0 };
    }
    const stats = computeHoverbikeStats(bikeItem);
    let maxSlots = 0;
    for (let i = 0; i < stats.builtInMods.length; i++) {
        const m = stats.builtInMods[i];
        if (m && m.type === 'cargo_storage' && m.maxItemSlots > 0) maxSlots += m.maxItemSlots;
    }
    if (!Array.isArray(bikeItem.storedItems)) bikeItem.storedItems = [];
    const usedSlots = bikeItem.storedItems.length;
    return { maxSlots, usedSlots, freeSlots: Math.max(0, maxSlots - usedSlots) };
}

/**
 * Unequip the current Back-slot item into hand-carried personal items.
 * Hoverbikes are too sizeable to hand-carry and must be stored in an Orbital Vault
 * or Owned House Garage instead.
 */
export function unequipBackItem() {
    if (!equipment.initialized) initPlayerEquipment();
    const cur = equipment.back;
    if (!cur) {
        return { ok: false, message: 'Your Back slot is already empty.' };
    }

    if (cur.itemType === 'hoverbike') {
        const msg = 'Hoverbikes are too large to hand-carry — store or swap it at an Orbital Vault or Owned House Garage!';
        showToast(msg);
        return { ok: false, message: msg };
    }

    equipment.back = null;
    equipment.carriedItems.push(cur);

    const name = cur.name || 'Item';
    const msg = `Unequipped ${name} from Back slot`;
    showToast(msg);
    notifyEquipmentChanged({ kind: 'unequip_back', item: cur });
    return { ok: true, message: msg, item: cur };
}

/**
 * Equip a hand-carried item (by `uid`) into the Back slot.
 */
export function equipBackItem(uid) {
    if (!equipment.initialized) initPlayerEquipment();
    const idx = equipment.carriedItems.findIndex(it => it && it.uid === uid);
    if (idx < 0) {
        return { ok: false, message: 'Item not found in hand-carried items.' };
    }

    const candidate = equipment.carriedItems[idx];
    if (candidate.slotType !== 'back' && candidate.itemType !== 'hoverbike') {
        return { ok: false, message: 'This item cannot be equipped in the Back slot.' };
    }

    const prev = equipment.back;
    if (prev && prev.itemType === 'hoverbike') {
        const msg = 'Store your current hoverbike at an Orbital Vault or House Garage before swapping your Back slot!';
        showToast(msg);
        return { ok: false, message: msg };
    }

    equipment.carriedItems.splice(idx, 1);
    if (prev) {
        equipment.carriedItems.push(prev);
    }
    equipment.back = candidate;

    const name = candidate.itemType === 'hoverbike'
        ? `${candidate.makeName} — ${candidate.modelName}`
        : (candidate.name || 'Item');
    const msg = `Equipped ${name} to Back slot`;
    showToast(msg);
    notifyEquipmentChanged({ kind: 'equip_back', item: candidate, swappedOut: prev || null });
    return { ok: true, message: msg, item: candidate };
}

/**
 * Add a newly acquired personal item.
 *  - Compact hand-carriable items go into `equipment.carriedItems`.
 *  - Hoverbikes can ONLY go into an empty Back slot or an open Cargo Mod slot on the equipped hoverbike.
 */
export function addCarriedItem(item, { autoEquipBack = false, loadToBikeCargo = false } = {}) {
    if (!equipment.initialized) initPlayerEquipment();
    if (!item) return { ok: false, message: 'Invalid item.' };

    if (item.itemType === 'hoverbike') {
        if (autoEquipBack && !equipment.back && !bike.on) {
            equipment.back = item;
            applyStowedBatteryRecharge(item);
            notifyEquipmentChanged({ kind: 'equip_back', item });
            return { ok: true, message: `Equipped ${item.makeName} — ${item.modelName} to Back slot`, item };
        }
        if (loadToBikeCargo && equipment.back && equipment.back.itemType === 'hoverbike') {
            if (!bike.deployed || bike.cyl !== player.cylinder) {
                const msg = `Place your ${equipment.back.modelName} down ([B]) before loading cargo into its slots!`;
                showToast(msg);
                return { ok: false, message: msg };
            }
            const cInfo = getHoverbikeFreeCargoSlots(equipment.back);
            if (cInfo.freeSlots > 0) {
                equipment.back.storedItems.push(item);
                notifyEquipmentChanged({ kind: 'load_bike_cargo', item });
                return {
                    ok: true,
                    message: `Loaded ${item.makeName} — ${item.modelName} into ${equipment.back.modelName} cargo (${cInfo.usedSlots + 1}/${cInfo.maxSlots})`,
                    item
                };
            }
        }
        const msg = 'Hoverbikes cannot be hand-carried — equip to an empty Back slot, load into Bike Cargo, or deliver to Storage!';
        showToast(msg);
        return { ok: false, message: msg };
    }

    equipment.carriedItems.push(item);
    notifyEquipmentChanged({ kind: 'acquire_item', item });
    return { ok: true, message: `Added ${item.name || 'Item'} to Hand-Carried Items`, item };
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
    let status = 'Stored / Unequipped';
    if (isEquipped) {
        if (bike.on) status = 'Active — Riding';
        else if (bike.deployed) status = 'Placed in World';
        else status = 'Equipped on Back';
    }
    return { stats, batPct, isEquipped, status };
}