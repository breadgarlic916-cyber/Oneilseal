/**
 * File: src/world/cityStyles/styleSwitcher.js
 * Live City Layout Style Switcher with Exact City-Hall-Relative Player Coordinate Preservation
 *
 * Called from City Hall's Floor 1 Municipal Planning Office:
 *  1. Snapshots the player's exact canonical `(ux, relY, uz)` position & look direction relative
 *     to the current City Hall before tearing down the city.
 *  2. Switches `c.layoutStyle`, re-plans districts/streets/elevation/canal treatment, and rebuilds
 *     the entire city live in place (zero page reload).
 *  3. Preloads the rebuilt City Hall interior immediately and maps the player back into the EXACT
 *     same spot and facing inside the new City Hall's Municipal Planning Office.
 */

import { CONFIG } from '../../config.js';
import { player, home, activeCylGroup } from '../../state.js';
import { wrapAngle, groundAt } from '../../math.js';
import { planCityBlocks } from '../cityPlan.js';
import { buildCity, disposeCity, refreshCityYardSigns } from '../cities.js';
import { preloadBuildingInterior } from '../interiors.js';
import { assignStarterApartment, reconcileOwnedHomesForCity } from '../ownership.js';
import { getCityStyle, DEFAULT_CITY_STYLE } from './registry.js';
import { showToast } from '../../ui/hud.js';

/**
 * Snapshot the player's exact position and look direction in `hall`'s canonical `(ux, relY, uz)` frame.
 */
function snapshotRelativeToCityHall(c, hall) {
    if (!hall) return null;
    const ca = Math.cos(c.a);
    const sa = Math.sin(c.a);
    const originS = hall.originS != null ? hall.originS : (c.sc + hall.lx * ca - hall.ly * sa);
    const originZ = hall.originZ != null ? hall.originZ : (c.zc + hall.lx * sa + hall.ly * ca);
    const rot = c.a + (hall.rotOff || 0);
    const facing = hall.facing || 1;
    const baseH = (c.baseH || 0) + (hall.elevOff || 0);

    const pS = wrapAngle(player.theta - c.thv) * CONFIG.RADIUS;
    const pZ = player.z;
    const pAbsElev = groundAt(player.theta, player.z) + player.h;

    const dx = pS - originS;
    const dz = pZ - originZ;
    const rc = Math.cos(rot);
    const rs = Math.sin(rot);
    const lx = dx * rc + dz * rs;
    const lz = -dx * rs + dz * rc;

    // Look direction in `(s, z)` tangent plane: `dirS = sin(yaw)`, `dirZ = cos(yaw)` (matches `main.js`)
    const dirS = Math.sin(player.yaw);
    const dirZ = Math.cos(player.yaw);
    const dlx = dirS * rc + dirZ * rs;
    const dlz = -dirS * rs + dirZ * rc;

    return {
        ux: lx,
        uz: lz * facing,
        relY: pAbsElev - baseH,
        dux: dlx,
        duz: dlz * facing
    };
}

/**
 * Restore the player to the exact same canonical `(ux, relY, uz)` & look direction inside `newHall`.
 */
function restoreRelativeToCityHall(c, newHall, snap) {
    if (!newHall || !snap) return;
    const ca = Math.cos(c.a);
    const sa = Math.sin(c.a);
    const originS = newHall.originS != null ? newHall.originS : (c.sc + newHall.lx * ca - newHall.ly * sa);
    const originZ = newHall.originZ != null ? newHall.originZ : (c.zc + newHall.lx * sa + newHall.ly * ca);
    const rot = c.a + (newHall.rotOff || 0);
    const facing = newHall.facing || 1;
    const baseH = (c.baseH || 0) + (newHall.elevOff || 0);

    const lx = snap.ux;
    const lz = snap.uz * facing;
    const rc = Math.cos(rot);
    const rs = Math.sin(rot);

    const newS = originS + lx * rc - lz * rs;
    const newZ = originZ + lx * rs + lz * rc;

    player.theta = c.thv + newS / CONFIG.RADIUS;
    player.z = newZ;

    const newG = groundAt(player.theta, player.z);
    player.h = Math.max(0, (baseH + snap.relY) - newG);
    player.vh = 0;
    player.onGround = true;

    const dlx = snap.dux;
    const dlz = snap.duz * facing;
    const dirS = dlx * rc - dlz * rs;
    const dirZ = dlx * rs + dlz * rc;
    player.yaw = Math.atan2(dirS, dirZ);
}

/**
 * Rebuild city `c` live in place while keeping the player cleanly anchored:
 *  - `preserveMode === 'city_hall'` (default): preserves exact City-Hall-relative coordinates
 *    and preloads the rebuilt City Hall interior immediately.
 *  - `preserveMode === 'world'`: preserves the player's exact world standing spot & facing
 *    (used when customizing a house blueprint directly from its front-yard sign in-world!).
 */
export function rebuildCityPreservingPlayer(c, { rePlan = false, beforeRebuild = null, toastMessage = null, preserveMode = 'city_hall' } = {}) {
    if (!c) return false;
    const oldHall = preserveMode === 'city_hall' && c.buildings ? c.buildings.find(b => b.type === 'city_hall') : null;
    const snap = oldHall ? snapshotRelativeToCityHall(c, oldHall) : null;
    const worldSnap = preserveMode === 'world' ? {
        theta: player.theta,
        z: player.z,
        absElev: groundAt(player.theta, player.z) + player.h,
        yaw: player.yaw,
        pitch: player.pitch
    } : null;
    const parent = (c.built && c.built.parent) || activeCylGroup();

    // 1. Dispose old city geometry, decals & loaded interiors
    if (c.built) {
        disposeCity(c);
    }

    // 2. Apply mutation (and optionally re-plan districts/streets when switching layout styles)
    if (beforeRebuild) beforeRebuild(c);
    if (rePlan) {
        planCityBlocks(c);
    }

    // 3. Rebuild city 3D shells, elevation-following decals, canal bridges, quays & colliders
    buildCity(c, parent);

    // 3B. Preserve player house ownership on edited blocks & retarget the Home Sky-Beacon cleanly!
    if (reconcileOwnedHomesForCity(c)) {
        refreshCityYardSigns(c);
    }

    // 4. Restore player position smoothly
    if (preserveMode === 'world' && worldSnap) {
        player.theta = worldSnap.theta;
        player.z = worldSnap.z;
        const newG = groundAt(player.theta, player.z);
        player.h = Math.max(0, worldSnap.absElev - newG);
        player.vh = 0;
        player.onGround = true;
        player.yaw = worldSnap.yaw;
        player.pitch = worldSnap.pitch;
    } else {
        const newHall = c.buildings ? c.buildings.find(b => b.type === 'city_hall') : null;
        if (newHall) {
            preloadBuildingInterior(newHall);
            const switchedArch = Boolean(oldHall?.overwalkModuleId) !== Boolean(newHall.overwalkModuleId);
            if (switchedArch) {
                // Place player cleanly inside Room 1B (City Selection Studio) of the newly active City Hall!
                const targetSnap = newHall.overwalkModuleId
                    ? { ux: 23.2, relY: 5.04, uz: 1.0, dux: 1, duz: 0 }
                    : { ux: 22.0, relY: 1.42, uz: 5.25, dux: 1, duz: 0 };
                restoreRelativeToCityHall(c, newHall, targetSnap);
            } else if (snap) {
                restoreRelativeToCityHall(c, newHall, snap);
            }
        }
    }

    // 5. Keep starter apartment pointer valid if it lives inside this rebuilt city
    if (home.starterApt && home.starterApt.citySeed === c.seed && home.starterApt.cyl === c.cyl) {
        assignStarterApartment(c);
    }

    if (toastMessage) showToast(toastMessage);
    return true;
}

/**
 * Redesign city `c` live into `styleId`, keeping the player at the exact same relative coordinates
 * and facing inside City Hall (and preloading the new City Hall interior immediately).
 */
export function applyCityLayoutStyle(c, styleId) {
    if (!c) return false;
    const style = getCityStyle(styleId);
    if (!style) return false;
    if ((c.layoutStyle || DEFAULT_CITY_STYLE) === style.id) {
        showToast(`City is already using ${style.name}`);
        return false;
    }

    return rebuildCityPreservingPlayer(c, {
        rePlan: true,
        beforeRebuild: (city) => {
            city.layoutStyle = style.id;
            city.blockPlotOverrides = {};
            city.plotDesigns = {};
        },
        toastMessage: `City redesigned to ${style.name}!`
    });
}
