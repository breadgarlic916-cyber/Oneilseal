/**
 * File: src/world/interiors/fixtureLighting.js
 * Stationary Ceiling-Fixture Interior Lighting Engine
 *
 * Anchors real `THREE.PointLight`s directly beneath each building's physical ceiling
 * light panels (`entry.lightFixtures`), tuned per building archetype via `./lightingConfig.js`:
 *  - Blends smoothly from subtle `dayIntensity` (zero daylight blowout in City Hall!) to
 *    full `nightIntensity` as night falls OR when privacy shutters close (`indoorShade`).
 *  - Strictly outputs `0.0` light whenever a room's LumaStat lights are switched OFF so
 *    unlit rooms match natural exterior illumination with zero player glow.
 */

import * as THREE from 'three';
import { timeState, lightingState } from '../../state.js';
import { getZoneState } from './lumastat.js';
import { getBuildingLightingProfile } from './lightingConfig.js';

const TMP_WORLD_POS = new THREE.Vector3();

/**
 * Compute exact LumaStat brightness (`0..1`) for a ceiling fixture.
 * Returns strictly `0` when the zone's lights are switched OFF (zero faint glow!).
 */
function getFixtureZoneDimFactor(entry, zoneId) {
    if (!zoneId || !entry) return 1.0;

    // 1. Check authoritative LumaStat zone state directly
    const zs = getZoneState ? getZoneState(entry.key, zoneId) : null;
    if (zs) {
        if (zs.lightsOn === false || zs.lightOn === false || zs.on === false || zs.power === false) {
            return 0;
        }
        if (typeof zs.brightness === 'number') {
            if (zs.brightness <= 0.01) return 0;
            return Math.max(0, Math.min(1, zs.brightness > 1 ? zs.brightness / 100 : zs.brightness));
        }
        if (typeof zs.dim === 'number') {
            if (zs.dim <= 0.01) return 0;
            return Math.max(0, Math.min(1, zs.dim > 1 ? zs.dim / 100 : zs.dim));
        }
    }

    // 2. Fallback: read warm-red channel of the ceiling panel material (off panels are cool dark slate r <= b)
    if (!entry.zoneLightMats) return 1.0;
    const mat = entry.zoneLightMats[zoneId];
    if (!mat || !mat.color) return 1.0;
    const { r, b } = mat.color;
    if (r <= b + 0.02 || r < 0.36) return 0;
    return Math.max(0, Math.min(1, (r - 0.36) / 0.64));
}

/**
 * Update the shared ceiling-fixture PointLight pool every frame:
 *  - All PointLights stay permanently parented to `world.scene` (zero shader recompilation!).
 *  - Lights NEVER follow the player; each active light locks to its ceiling fixture's exact
 *    world-space coordinates via `activeEntry.grp.matrixWorld`.
 */
export function updateFixtureLighting(dt, activeEntry, playerLocal, sharedLights) {
    if (!sharedLights || !sharedLights.length) return;
    const step = Math.min(1, (dt || 0.016) * 8.5);

    // Fade all fixture lights smoothly to zero when outdoors (NEVER detach from scene!)
    if (!activeEntry || !playerLocal || !activeEntry.grp) {
        for (let i = 0; i < sharedLights.length; i++) {
            const light = sharedLights[i];
            if (light.intensity > 0) {
                light.intensity += (0 - light.intensity) * step;
                if (light.intensity < 0.005) {
                    light.intensity = 0;
                    light.userData.assignedFx = null;
                    light.userData.entryKey = null;
                }
            }
        }
        return;
    }

    // Ensure `activeEntry.grp.matrixWorld` reflects this frame's cylinder rotation
    activeEntry.grp.updateWorldMatrix(true, false);

    const fixtures = activeEntry.lightFixtures || [];
    const profile = getBuildingLightingProfile(activeEntry.target?.type);
    const floorH = activeEntry.target?.floorH || 3.4;
    const maxCount = Math.min(sharedLights.length, profile.maxActiveLights || 4);

    // Darkness factor (0 = bright open-window daylight, 1 = night, closed privacy shutters, or windowless basement)
    const dayF = timeState.dayFactor != null ? timeState.dayFactor : 1;
    const shadeF = Math.min(1, (lightingState.indoorShade || 0) / 0.85);
    const basementDark = playerLocal.y < -0.25 ? 0.92 : 0;
    const darkness = Math.max(0, Math.min(1, Math.max(1 - dayF, shadeF, basementDark)));

    const dayI = profile.dayIntensity != null ? profile.dayIntensity : 0.08;
    const nightI = profile.nightIntensity != null ? profile.nightIntensity : (profile.intensity || 0.58);
    const envBaseIntensity = dayI + (nightI - dayI) * darkness;

    // Score every ceiling fixture on the active floor first so other floors don't steal light slots
    const scored = [];
    for (let i = 0; i < fixtures.length; i++) {
        const fx = fixtures[i];
        const dx = fx.lx - playerLocal.x;
        const dz = fx.lz - playerLocal.z;
        const dy = fx.y - playerLocal.y;
        const sameFloor = dy >= 0.25 && dy <= floorH + 2.6;
        const floorPenalty = sameFloor ? 0 : (45 + Math.abs(dy) * 3.5);
        const score = Math.hypot(dx, dz) + floorPenalty;
        scored.push({ fx, score });
    }
    scored.sort((a, b) => a.score - b.score);

    const desired = [];
    const desiredSet = new Set();
    for (let i = 0; i < Math.min(maxCount, scored.length); i++) {
        desired.push(scored[i].fx);
        desiredSet.add(scored[i].fx);
    }

    // 1. Keep already-assigned fixtures in their exact same light slot (zero positional popping!)
    const usedSlots = new Set();
    const assignedFixtures = new Set();
    for (let i = 0; i < sharedLights.length; i++) {
        const light = sharedLights[i];
        if (light.userData.entryKey === activeEntry.key && desiredSet.has(light.userData.assignedFx)) {
            usedSlots.add(i);
            assignedFixtures.add(light.userData.assignedFx);
        }
    }

    // 2. Assign newly selected ceiling fixtures into free slots
    for (let d = 0; d < desired.length; d++) {
        const fx = desired[d];
        if (assignedFixtures.has(fx)) continue;
        let freeSlot = -1;
        for (let i = 0; i < sharedLights.length; i++) {
            if (!usedSlots.has(i)) {
                freeSlot = i;
                break;
            }
        }
        if (freeSlot < 0) break;
        const light = sharedLights[freeSlot];
        light.userData.assignedFx = fx;
        light.userData.entryKey = activeEntry.key;
        light.intensity = 0;
        usedSlots.add(freeSlot);
        assignedFixtures.add(fx);
    }

    // 3. Apply stationary world-space fixture positions, day/night balance & exact LumaStat dim levels
    for (let i = 0; i < sharedLights.length; i++) {
        const light = sharedLights[i];
        const fx = usedSlots.has(i) ? light.userData.assignedFx : null;

        if (!fx) {
            if (light.intensity > 0) {
                light.intensity += (0 - light.intensity) * step;
                if (light.intensity < 0.005) {
                    light.intensity = 0;
                    light.userData.assignedFx = null;
                    light.userData.entryKey = null;
                }
            }
            continue;
        }

        TMP_WORLD_POS.set(fx.lx, fx.y - 0.18, fx.lz).applyMatrix4(activeEntry.grp.matrixWorld);
        light.position.copy(TMP_WORLD_POS);
        light.distance = profile.distance || 18;
        light.decay = profile.decay != null ? profile.decay : 1.55;

        const targetHex = fx.isGrow ? (profile.growColor || 0xe879f9) : (profile.color || 0xfff4e0);
        light.color.setHex(targetHex);

        const dimFactor = getFixtureZoneDimFactor(activeEntry, fx.zoneId);
        const areaScale = Math.max(0.85, Math.min(1.20, Math.sqrt(Math.max(0.8, (fx.sx || 1.4) * (fx.sz || 1.4))) * 0.55));
        const targetIntensity = dimFactor <= 0 ? 0 : (envBaseIntensity * areaScale * dimFactor);
        light.intensity += (targetIntensity - light.intensity) * step;
        if (targetIntensity === 0 && light.intensity < 0.004) {
            light.intensity = 0;
        }
    }
}