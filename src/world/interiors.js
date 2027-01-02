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
import { BASEMENT_CUT_UNIFORMS, OVERWALK_CITY_CUT_UNIFORMS, MAX_OVERWALK_CITY_CUTS } from './cylinder.js';
import { getCitySemiAxes } from './macro/islandMacroGeometry.js';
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

    // Discard the coarse `#8b8f97` cylinder land strip across every built Overwalk City's inner
    // oval footprint (inset 10 m inside the outer retaining parapet). Because the high-res 2x2
    // city ground decal covers 100% of the ground and cuts out every sunken Sanctuary Park basin,
    // no terrain triangle can ever protrude through ANY river or off-river park!
    let cityCutCount = 0;
    for (let ci = 0; ci < built.cities.length && cityCutCount < MAX_OVERWALK_CITY_CUTS; ci++) {
        const c = built.cities[ci];
        if (c.cyl !== player.cylinder || c.layoutStyle !== 'overwalk_city') continue;
        const { rx, ry } = getCitySemiAxes(c);
        const rxCut = Math.max(20, rx - 10.0);
        const ryCut = Math.max(20, ry - 10.0);
        OVERWALK_CITY_CUT_UNIFORMS.uCityCutCenters.value[cityCutCount].set(c.sc, c.zc, c.thv, 1.0);
        OVERWALK_CITY_CUT_UNIFORMS.uCityCutAxes.value[cityCutCount].set(
            1.0 / rxCut,
            1.0 / ryCut,
            Math.cos(c.a),
            Math.sin(c.a)
        );
        cityCutCount++;
    }
    OVERWALK_CITY_CUT_UNIFORMS.uCityCutCount.value = cityCutCount;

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