/**
 * Interior Runtime Hooks — Free-Mouse Clickables & Live Ownership/Lock Sync
 *
 * Registers all interior-linked `[Tab]+Click` raycast providers (LumaStat panels,
 * Real Estate yard signs, Orbital Vault leasing desk, and generic plug-in `interactables`)
 * and keeps streamed doors, yard signs, and storage indicators synced to ownership changes.
 */

import { player, built } from '../../../state.js';
import { registerClickableProvider } from '../../../ui/cursorMode.js';
import { initLumaStatClickables } from '../lumastat.js';
import {
    getDoorAccess,
    hasStorageUnitAccess,
    registerOwnershipListener
} from '../../ownership.js';
import { initRealEstateClickables } from '../../realEstateUI.js';
import { refreshCityYardSigns } from '../../cityBlocks/yardSigns.js';
import { initParkChargerClickables } from '../../cityBlocks/parkChargers.js';
import { getLoadedPool } from './pool.js';

let hooksInitialized = false;

/**
 * Whenever property ownership or storage lease changes:
 *  - Refresh 3D yard sign boards across streamed cities (FOR SALE <-> OWNED)
 *  - Close & lock any open door whose access was just revoked (starter apt or old storage tier)
 *  - Update glowing status light bars above Orbital Vault storage unit doors
 */
function syncOwnershipVisualsAndLocks() {
    for (const c of built.cities) {
        refreshCityYardSigns(c);
    }
    for (const entry of getLoadedPool().values()) {
        for (const d of entry.doors) {
            if (d.open && !getDoorAccess(entry, d).allowed) {
                d.open = false;
            }
        }
        if (entry.storageIndicators) {
            for (const ind of entry.storageIndicators) {
                const unlocked = hasStorageUnitAccess(entry.key, ind.unitId);
                ind.mat.color.setHex(unlocked ? 0x34d399 : 0xf59e0b);
            }
        }
    }
}

/**
 * Wire up all interior raycast providers and ownership event listeners once.
 */
export function initInteriorRuntimeHooks() {
    if (hooksInitialized) return;
    hooksInitialized = true;

    initLumaStatClickables(() => getLoadedPool().values());
    initParkChargerClickables();

    initRealEstateClickables(
        () => {
            const list = [];
            for (const c of built.cities) {
                if (c.cyl !== player.cylinder || !c.yardSigns) continue;
                for (const ys of c.yardSigns) list.push(ys);
            }
            return list;
        },
        () => {
            const list = [];
            for (const entry of getLoadedPool().values()) {
                if (entry.cyl === player.cylinder && entry.storageKiosk && entry.storageKiosk.hitMesh) {
                    list.push({ cyl: entry.cyl, hitMesh: entry.storageKiosk.hitMesh, entry });
                }
            }
            return list;
        }
    );

    // Generic Free-Mouse ([Tab]+Click) raycast provider for plug-in interior interactables
    // (retail shop counters, future civic desks, kiosks, etc.)
    registerClickableProvider(() => {
        const items = [];
        for (const entry of getLoadedPool().values()) {
            if (entry.cyl !== player.cylinder || !entry.interactables || !entry.interactables.length) continue;
            for (let i = 0; i < entry.interactables.length; i++) {
                const it = entry.interactables[i];
                if (!it || !it.hitMesh || typeof it.onInteract !== 'function') continue;
                if (it.canInteract && !it.canInteract(entry)) continue;
                items.push({
                    object3D: it.hitMesh,
                    label: it.label || 'Interact',
                    maxDist: it.maxClickDist != null ? it.maxClickDist : 6.5,
                    onClick: () => it.onInteract(entry, it)
                });
            }
        }
        return items;
    });

    registerOwnershipListener(syncOwnershipVisualsAndLocks);
}