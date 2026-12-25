/**
 * Orbital Vault Moving & Storage — Single-Unit Lease Management & Mass Accounting
 *
 * Designed as the clean foundation for physical storage boxes:
 *  - Every stored item carries `massKg` (e.g., a Viceroy Hobbyist hoverbike).
 *  - `getStorageTotalMassKg()` computes total mass inside your active storage vault so
 *    the storage interior can convert stored mass into physical 3D crates/boxes.
 *  - Upgrading tiers seamlessly transfers `home.storageItems` into the new vault while
 *    locking the previous unit.
 */

import { home, economy } from '../state.js';
import { showToast, updateEconomyHud } from '../ui/hud.js';
import { STORAGE_TIERS } from './constants.js';
import { getBuildingKey } from './housing.js';
import { notifyOwnershipChanged } from './events.js';

export function hasStorageUnitAccess(facilityKey, unitId) {
    if (!home.storageLease || !facilityKey || !unitId) return false;
    return home.storageLease.facilityKey === facilityKey && home.storageLease.unitId === unitId;
}

export function getStoragePropertyCount() {
    return home.storageItems ? home.storageItems.length : 0;
}

export function getStorageTotalMassKg() {
    if (!home.storageItems || !home.storageItems.length) return 0;
    let total = 0;
    for (let i = 0; i < home.storageItems.length; i++) {
        total += Number(home.storageItems[i].massKg) || 0;
    }
    return Math.round(total * 10) / 10;
}

export function getActiveStorageCapacityKg() {
    if (!home.storageLease) return 0;
    const spec = STORAGE_TIERS[home.storageLease.tier];
    return spec ? spec.maxMassKg : 0;
}

export function leaseStorageTier(facilityTarget, tier) {
    const spec = STORAGE_TIERS[tier];
    if (!facilityTarget || !spec) {
        return { ok: false, message: 'Invalid storage tier.' };
    }
    const facilityKey = facilityTarget._key || getBuildingKey(facilityTarget);
    const prev = home.storageLease;

    if (prev && prev.facilityKey === facilityKey && prev.tier === tier) {
        return { ok: false, message: `You already own ${spec.unitLabel} here.` };
    }

    const storedCount = getStoragePropertyCount();
    const storedMass = getStorageTotalMassKg();
    if (prev && storedCount > 0 && tier < prev.tier && storedMass > spec.maxMassKg) {
        const msg = `Stored mass (${storedMass} kg) exceeds ${spec.shortName} limit (${spec.maxMassKg} kg)!`;
        showToast(msg);
        return { ok: false, message: msg };
    }
    if (prev && storedCount > 0 && tier < prev.tier) {
        const msg = `Move your ${storedCount} stored item(s) out before downsizing storage!`;
        showToast(msg);
        return { ok: false, message: msg };
    }

    if (economy.aero < spec.price) {
        const short = (spec.price - economy.aero).toLocaleString();
        showToast(`Insufficient funds — need ${short} more Aero`);
        return { ok: false, message: `Need ${short} more Aero.` };
    }

    economy.aero -= spec.price;
    updateEconomyHud();

    const oldLabel = prev ? `${prev.unitLabel} (${STORAGE_TIERS[prev.tier]?.shortName || 'Previous'})` : null;
    home.storageLease = {
        facilityKey,
        facilityName: facilityTarget.label || 'Orbital Vault Moving & Storage',
        tier: spec.tier,
        unitId: spec.unitId,
        unitLabel: spec.unitLabel,
        price: spec.price
    };

    const transferNote = oldLabel
        ? (storedCount > 0
            ? ` All ${storedCount} stored item(s) transferred & ${oldLabel} locked.`
            : ` Previous access to ${oldLabel} revoked.`)
        : '';
    const msg = `Acquired ${spec.name} (${spec.unitLabel} • ${spec.floorLabel}) for ${spec.price.toLocaleString()} Aero!${transferNote}`;
    showToast(msg);
    notifyOwnershipChanged({ kind: 'lease_storage', facilityKey, tier });
    return { ok: true, message: msg };
}

export function cancelStorageLease() {
    if (!home.storageLease) {
        return { ok: false, message: 'No active storage unit.' };
    }
    const storedCount = getStoragePropertyCount();
    if (storedCount > 0) {
        const msg = `Remove ${storedCount} personal item(s) from storage before vacating!`;
        showToast(msg);
        return { ok: false, message: msg };
    }
    const old = home.storageLease;
    home.storageLease = null;
    const msg = `Vacated ${old.unitLabel} at ${old.facilityName}.`;
    showToast(msg);
    notifyOwnershipChanged({ kind: 'cancel_storage', facilityKey: old.facilityKey });
    return { ok: true, message: msg };
}