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
import { player, uiState } from '../state.js';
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
                    d.pivot.rotation.y = d.anim * (Math.PI * 0.48);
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