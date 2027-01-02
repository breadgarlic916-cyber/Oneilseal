/**
 * Lean Modular Interiors Runtime Coordinator
 *
 * Delegates cleanly to focused runtime modules inside `./interiors/runtime/` while
 * preserving 100% of existing exports across the entire codebase:
 *  - `./interiors/runtime/pool.js`         -> proximity streaming, pool budget & shell swapping
 *  - `./interiors/runtime/hooks.js`        -> Free-Mouse raycast providers & ownership/lock sync
 *  - `./interiors/runtime/interactions.js` -> proximity scan, [E]/[Q]/[R]/[G]/[X], elevators & prompts
 */

import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { wrapAngle } from '../math.js';
import { player, uiState, built } from '../state.js';
import { setBasementGroundHook } from './terrain.js';
import { BASEMENT_CUT_UNIFORMS, PARK_CUT_UNIFORMS, MAX_PARK_CUTS } from './cylinder.js';
import { playerInTargetLocal } from './interiors/builder.js';
import { updateZonesAndLighting } from './interiors/lumastat.js';
import { updateFixtureLighting } from './interiors/fixtureLighting.js';
import {
    getLoadedPool,
    getLoadedInteriors,
    getActiveInterior,
    setActiveInterior,
    ensureSharedLights,
    toggleAutoInteriors,
    unloadAllEntries,
    unloadInteriorsForSource,
    openMaglevStationInterior,
    preloadBuildingInterior,
    isPlayerInsideEntry,
    streamNearbyInteriors
} from './interiors/runtime/pool.js';
import { initInteriorRuntimeHooks } from './interiors/runtime/hooks.js';
import {
    setPrompt,
    interactInterior,
    updateInteractionPrompt
} from './interiors/runtime/interactions.js';

initInteriorRuntimeHooks();

// Register subterranean floor-height override for loaded house basements so players can walk
// smoothly down basement stairs below the city surface datum without clipping through groundAt().
setBasementGroundHook((theta, z) => {
    const pool = getLoadedPool();
    for (const entry of pool.values()) {
        const t = entry.target;
        if (!t || t.type !== 'house' || entry.cyl !== player.cylinder) continue;
        const pS = wrapAngle(theta - t.thv) * CONFIG.RADIUS;
        const ds = pS - t.originS;
        const dz = z - t.originZ;
        if (Math.abs(ds) > t.w + t.d || Math.abs(dz) > t.w + t.d) continue;
        const rc = Math.cos(t.rot);
        const rs = Math.sin(t.rot);
        const lx = ds * rc + dz * rs;
        const lz = -ds * rs + dz * rc;
        // Strictly inside solid exterior foundation walls (`0.28 m` inset)
        if (Math.abs(lx) < t.w * 0.5 - 0.28 && Math.abs(lz) < t.d * 0.5 - 0.28) {
            return t.baseH - 2.69;
        }
    }
    return null;
});

// Inert non-light Object3D stubs passed to `updateZonesAndLighting()` so LumaStat shutters,
// indoor daylight shade, and panel dimming stay 100% active with ZERO PointLight scene mutations!
function makeInertLightStub() {
    const o = new THREE.Object3D();
    o.visible = false;
    o.intensity = 0;
    o.distance = 1;
    o.color = new THREE.Color(0x000000);
    return o;
}
const SUPPRESSED_PLAYER_LIGHTS = [makeInertLightStub(), makeInertLightStub()];

export {
    getLoadedInteriors,
    getActiveInterior,
    toggleAutoInteriors,
    unloadInteriorsForSource,
    openMaglevStationInterior,
    preloadBuildingInterior,
    interactInterior
};

export function unloadActiveInterior() {
    unloadAllEntries();
    setPrompt('');
}

/**
 * Per-frame interior streaming, door animations, plug-in updaters, lighting & prompts.
 */
export function updateInteriors(dt) {
    if (uiState.isExteriorView) {
        setPrompt('');
        return;
    }

    streamNearbyInteriors();

    const loadedPool = getLoadedPool();
    let foundPlayerEntry = null;
    let foundPlayerLocal = null;

    for (const entry of loadedPool.values()) {
        for (const d of entry.doors) {
            const targetAnim = d.open ? 1 : 0;
            if (d.anim !== targetAnim) {
                d.anim += (targetAnim - d.anim) * Math.min(1, dt * 6.5);
                if (Math.abs(targetAnim - d.anim) < 0.005) d.anim = targetAnim;
                if (d.isOverhead) {
                    d.pivot.position.y = d.overheadBaseY + d.anim * d.overheadTravel;
                    d.pivot.scale.y = Math.max(0.08, 1 - d.anim * 0.90);
                } else if (d.isSliding && d.slideL && d.slideR) {
                    const shift = d.anim * d.slideTravel;
                    if (d.alongX) {
                        d.slideL.position.x = -shift;
                        d.slideR.position.x = shift;
                    } else {
                        d.slideL.position.z = -shift;
                        d.slideR.position.z = shift;
                    }
                } else {
                    d.pivot.rotation.y = d.anim * (Math.PI * 0.48) * (d.swingSign || 1);
                }
            }
        }

        if (entry.updaters && entry.updaters.length) {
            for (let ui = 0; ui < entry.updaters.length; ui++) {
                entry.updaters[ui](dt, entry);
            }
        }

        if (!foundPlayerEntry && entry.cyl === player.cylinder) {
            const pl = playerInTargetLocal(entry.target);
            if (isPlayerInsideEntry(entry, pl)) {
                foundPlayerEntry = entry;
                foundPlayerLocal = pl;
            }
        }
    }

    setActiveInterior(foundPlayerEntry);

    // Activate cylinder terrain basement shader cutout ONLY while inside a loaded house,
    // strictly inside its solid perimeter foundation walls (`0.36 m` inset -> zero visible hole outside!)
    if (foundPlayerEntry && foundPlayerEntry.target && foundPlayerEntry.target.type === 'house') {
        const t = foundPlayerEntry.target;
        BASEMENT_CUT_UNIFORMS.uBasementActive.value = 1.0;
        BASEMENT_CUT_UNIFORMS.uBasementCenter.value.set(t.originS, t.originZ, t.thv);
        BASEMENT_CUT_UNIFORMS.uBasementHalf.value.set(Math.max(0.5, t.w * 0.5 - 0.36), Math.max(0.5, t.d * 0.5 - 0.36));
        BASEMENT_CUT_UNIFORMS.uBasementAxes.value.set(Math.cos(t.rot), Math.sin(t.rot));
    } else {
        BASEMENT_CUT_UNIFORMS.uBasementActive.value = 0.0;
    }

    // Activate pixel-exact cylinder terrain cutout for ALL Sunken Sanctuary Park basins (up to 32)
    // in Overwalk Cities so coarse cylinder land triangles NEVER protrude through `-1.80 m` parks!
    const nearParks = [];
    for (let ci = 0; ci < built.cities.length; ci++) {
        const c = built.cities[ci];
        if (c.cyl !== player.cylinder || c.layoutStyle !== 'overwalk_city' || !c.overwalkParkBasins || !c.overwalkParkBasins.length) {
            continue;
        }
        const pS = wrapAngle(player.theta - c.thv) * CONFIG.RADIUS;
        const ca = Math.cos(c.a);
        const sa = Math.sin(c.a);
        const basins = c.overwalkParkBasins;
        for (let pk = 0; pk < basins.length; pk++) {
            const pb = basins[pk];
            const ws = c.sc + pb.bx * ca - pb.by * sa;
            const wz = c.zc + pb.bx * sa + pb.by * ca;
            const d2 = (pS - ws) * (pS - ws) + (player.z - wz) * (player.z - wz);
            if (d2 < 3000 * 3000) {
                // Expand cutout +2.4 m into the solid 4.10 m perimeter retaining wall (`1.70 m` inside outer face)
                nearParks.push({ ws, wz, thv: c.thv, hw: pb.hw + 2.4, hd: pb.hd + 2.4, ca, sa, d2 });
            }
        }
    }
    if (nearParks.length > MAX_PARK_CUTS) {
        nearParks.sort((a, b) => a.d2 - b.d2);
    }
    const parkCount = Math.min(MAX_PARK_CUTS, nearParks.length);
    PARK_CUT_UNIFORMS.uParkCount.value = parkCount;
    for (let pi = 0; pi < parkCount; pi++) {
        const pk = nearParks[pi];
        PARK_CUT_UNIFORMS.uParkCenters.value[pi].set(pk.ws, pk.wz, pk.thv, 1.0);
        PARK_CUT_UNIFORMS.uParkExtents.value[pi].set(pk.hw, pk.hd, pk.ca, pk.sa);
    }

    updateZonesAndLighting(
        dt,
        loadedPool.values(),
        foundPlayerEntry,
        foundPlayerLocal,
        SUPPRESSED_PLAYER_LIGHTS
    );
    for (let i = 0; i < SUPPRESSED_PLAYER_LIGHTS.length; i++) {
        const dl = SUPPRESSED_PLAYER_LIGHTS[i];
        dl.intensity = 0;
        dl.visible = false;
        if (dl.parent) dl.parent.remove(dl);
    }

    updateFixtureLighting(
        dt,
        foundPlayerEntry,
        foundPlayerLocal,
        ensureSharedLights()
    );

    updateInteractionPrompt();
}