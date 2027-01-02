/**
 * File: src/world/architecture/houseModules/overwalkHouseModules.js
 * Built-In Overwalk Residential House Modules (`18.0 × 14.0 m` Two-Story + Under-House Garage)
 *
 * Registers the two canonical walk-in house modules used across the Overwalk Commons:
 *  1. `overwalk_estate_classic`          — Standard North-side estate facing South (`+Z`) into Commons
 *  2. `overwalk_estate_classic_mirrored` — Mirrored South-side estate facing North (`-Z`) across Commons
 *
 * Each house module composes its 13 Room / Space Modules (`DEFAULT_OVERWALK_HOUSE_ASSIGNMENTS`)
 * and optional `itemOverrides`, while the host block supplies lot placement & facing direction.
 */

import { registerHouseModule, getHouseModule } from './houseRegistry.js';
import { DEFAULT_OVERWALK_HOUSE_ASSIGNMENTS } from '../houseRoomModules/registry.js';
import { addWalkInOverwalkHouse } from '../../holodeck/courses/overwalkBlocks/overwalkTwoStoryHouse.js';

export const OVERWALK_HOUSE_MODULE_IDS = Object.freeze({
    CLASSIC: 'overwalk_estate_classic',
    CLASSIC_MIRRORED: 'overwalk_estate_classic_mirrored'
});

/**
 * Resolve `sZ` (`-1` = North side facing South `+Z`, `+1` = South side facing North `-Z`)
 * from the block's placement `facing` (falling back to the module's own `mirrored` / `defaultFacing`).
 */
function resolveHouseSideSign(mod, placement) {
    if (placement && placement.facing === 'south') return -1;
    if (placement && placement.facing === 'north') return  1;
    if (placement && (placement.sZ === -1 || placement.sZ === 1)) return placement.sZ;
    return mod.mirrored ? 1 : -1;
}

/**
 * Resolve horizontal mirror sign (`mX`: `+1` or `-1`) so selecting `classic` vs `mirrored`
 * on EITHER side of the Commons genuinely flips the layout left-to-right while keeping the
 * default N2 (`classic`, `mX = +1`) and default S2 (`mirrored`, `mX = +1`) 100% unchanged!
 */
export function resolveHouseMirrorX(houseModuleId, sZ) {
    const mod = getHouseModule(houseModuleId);
    if (!mod) return 1;
    return (Boolean(mod.mirrored) !== (sZ > 0)) ? -1 : 1;
}

function buildOverwalkEstateModule(H, mod, placement) {
    const sZ = resolveHouseSideSign(mod, placement);
    const offsetX = placement.offsetX || 0;
    const mirrorX = resolveHouseMirrorX(mod.id, sZ);
    const label = placement.label || (sZ < 0 ? 'HOUSE N2 • FULL 2-STORY WALK-IN' : 'HOUSE S2 • FULL 2-STORY WALK-IN');
    const bayCode = placement.bayCode || (sZ < 0 ? 'BAY N2' : 'BAY S2');
    const accentCol = placement.accentCol || '#34d399';
    const houseKey = placement.houseKey || (sZ < 0 ? 'houseN2' : 'houseS2');

    // Merge the house module's own room modules with any per-lot overrides passed by the block!
    const roomModules = {
        ...mod.roomModules,
        ...(placement.bedroomModules || {}),
        ...(placement.roomModules || {})
    };
    const itemOverrides = (mod.itemOverrides || placement.itemOverrides)
        ? { ...(mod.itemOverrides || {}), ...(placement.itemOverrides || {}) }
        : null;

    addWalkInOverwalkHouse(H, sZ, label, bayCode, accentCol, houseKey, {
        houseModuleId: mod.id,
        houseModuleLabel: mod.label,
        offsetX,
        mirrorX,
        blockSeed: placement.blockSeed || 1,
        frontDoor: placement.frontDoor !== undefined ? placement.frontDoor : mod.frontDoor,
        roomModules,
        itemOverrides
    });
}

// ============================================================================
// REGISTER THE TWO CANONICAL OVERWALK WALK-IN HOUSE MODULES
// ============================================================================

registerHouseModule(OVERWALK_HOUSE_MODULE_IDS.CLASSIC, {
    label: 'Overwalk 2-Story Detached Estate (18 × 14 m)',
    dimensions: { w: 18.0, d: 14.0, stories: 2, hasUnderGarage: true },
    mirrored: false,
    defaultFacing: 'south',
    frontDoor: {
        type: 'door',
        id: 'front_entry_door',
        enabled: true,
        label: 'Front Door'
    },
    roomModules: { ...DEFAULT_OVERWALK_HOUSE_ASSIGNMENTS },
    itemOverrides: null,
    build(H, placement) {
        buildOverwalkEstateModule(H, this, placement);
    }
});

registerHouseModule(OVERWALK_HOUSE_MODULE_IDS.CLASSIC_MIRRORED, {
    label: 'Overwalk 2-Story Detached Estate — Mirrored (18 × 14 m)',
    dimensions: { w: 18.0, d: 14.0, stories: 2, hasUnderGarage: true },
    mirrored: true,
    defaultFacing: 'north',
    frontDoor: {
        type: 'door',
        id: 'front_entry_door',
        enabled: true,
        label: 'Front Door'
    },
    roomModules: { ...DEFAULT_OVERWALK_HOUSE_ASSIGNMENTS },
    itemOverrides: null,
    build(H, placement) {
        buildOverwalkEstateModule(H, this, placement);
    }
});

/**
 * Place and build a registered house module inside a residential block lot.
 * Passing `houseModuleId: null` cleanly leaves the lot unbuilt (empty lot).
 */
export function buildHouseModuleAtSlot(H, placement) {
    if (!placement) return false;
    if (!placement.houseModuleId) {
        // Keep the empty house lot registered in Module Explore so the player can re-enable a house live!
        if (typeof H.addModuleVolume === 'function') {
            const sZ = placement.facing === 'north' ? 1 : -1;
            const offsetX = placement.offsetX || 0;
            const zOf = (d) => sZ * (11.70 + d);
            const houseKey = placement.houseKey || (sZ < 0 ? 'houseN2' : 'houseS2');
            H.addModuleVolume({
                key: houseKey,
                id: houseKey,
                slotId: houseKey,
                houseKey,
                moduleId: null,
                isEmpty: true,
                defaultHouseModuleId: sZ < 0 ? OVERWALK_HOUSE_MODULE_IDS.CLASSIC : OVERWALK_HOUSE_MODULE_IDS.CLASSIC_MIRRORED,
                label: `${houseKey} (empty)`,
                tier: 'house',
                x0: offsetX - 9.0, x1: offsetX + 9.0,
                y0: 0.32, y1: 12.00,
                z0: zOf(0.00), z1: zOf(14.00)
            });
        }
        return false;
    }
    const mod = getHouseModule(placement.houseModuleId);
    if (!mod || typeof mod.build !== 'function') return false;
    mod.build(H, placement);
    return true;
}
