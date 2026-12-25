/**
 * Real-Time Concentric City Terrace Expansion Engine
 *
 * Upgrades any city live from Tier 1 -> Tier 2 -> Tier 3 without reloading the scene:
 *  1. Expands `c.terraceR` to the next pre-reserved tier radius while preserving 100% of
 *     existing Tier 1/2 blocks, buildings, and LumaStat room states.
 *  2. Morphs ONLY the local terrain vertices & `V.hGrid` around the city (< 2 ms).
 *  3. Repaints the expanded city footprint on the valley macro texture.
 *  4. Rebuilds intersecting river reaches so wilderness riverbanks seamlessly convert into
 *     urban river canals if the growing terrace reaches the river.
 *  5. Shifts connected highway segments (`sg.tStart`/`sg.tEnd`) outward to the new terrace gate
 *     while keeping Maglev stations, DCs, Farms, and EV Rest Areas untouched.
 *  6. Refreshes Valley 0's spawn trail if its destination city expanded.
 */

import { CONFIG } from '../config.js';
import { player, built, activeCylGroup } from '../state.js';
import { wrapAngle } from '../math.js';
import { DATUM } from './terrain.js';
import { updateTerrainPatch, repaintCityOnValleyMap } from './cylinder.js';
import { rebuildValleyRiverReachesInRange } from './hydrology.js';
import { buildCity, disposeCity } from './cities.js';
import { buildSeg, disposeSeg } from './facilities.js';
import { planPath } from './planner.js';
import { rebuildSpawn } from './spawnPlaza.js';
import { showToast } from '../ui/hud.js';

/**
 * Expand city `c` to `targetTier` (defaults to `c.tier + 1`, max 3).
 * Returns true if the city grew, false if already at max tier.
 */
export function expandCity(c, targetTier = null) {
    if (!c || !c.tierRadii || !c.V) return false;
    const maxTier = c.tierRadii.length;
    const curTier = c.tier || 1;
    const nextTier = targetTier != null
        ? Math.max(1, Math.min(maxTier, targetTier))
        : Math.min(maxTier, curTier + 1);

    if (nextTier === curTier) {
        return false;
    }

    const V = c.V;
    const cylGroup = activeCylGroup();
    const prevTerraceR = c.terraceR;

    // 1. Advance city tier & terrace radius
    c.tier = nextTier;
    c.terraceR = c.tierRadii[nextTier - 1];
    c.r = c.terraceR / 1.20;

    // 2. Update Valley 0 spawn trail if this is the destination city from Spawn Plaza
    let rebuiltSpawn = false;
    if (V.v === 0 && V.path && V.cs && V.cs.length) {
        const nearestToSpawn = V.cs.reduce((a, b) =>
            Math.hypot(b.sc, b.zc - 26) < Math.hypot(a.sc, a.zc - 26) ? b : a
        );
        if (nearestToSpawn === c) {
            V.path = planPath(V.cs, V.rs);
            V.pathC = V.path.filter((q, i) => i % 5 === 0 || i === V.path.length - 1);
            rebuiltSpawn = true;
        }
    }

    // 3. Localized GPU terrain & exact heightmap (`V.hGrid`) morph around the expanded terrace
    const morphR = Math.max(prevTerraceR, c.terraceR) + DATUM.CITY_SHELF_PAD + DATUM.CITY_SLOPE_LEN + 140;
    updateTerrainPatch(V, c.sc, c.zc, morphR);
    repaintCityOnValleyMap(V, c);

    // 4. Rebuild affected river reach meshes so riverbanks & water width convert cleanly into canal
    rebuildValleyRiverReachesInRange(V, c.zc - morphR, c.zc + morphR);

    // 5. Update connected highway segments (`tStart`/`tEnd`) & rebuild if currently streamed
    for (let i = 0; i < V.segs.length; i++) {
        const sg = V.segs[i];
        if (sg.A !== c && sg.B !== c) continue;
        sg.tStart = Math.max(0, sg.A.terraceR - sg.A.tierRadii[0]);
        sg.tEnd = Math.min(sg.L, sg.L - Math.max(0, sg.B.terraceR - sg.B.tierRadii[0]));
        if (sg.built) {
            const parent = sg.built.parent || cylGroup;
            disposeSeg(sg);
            buildSeg(sg, parent);
        }
    }

    // 6. Rebuild Valley 0 spawn plaza & trail after terrain morph
    if (rebuiltSpawn && cylGroup) {
        rebuildSpawn(cylGroup, V);
    }

    // 7. Rebuild the city's 3D meshes, 2x2 crisp decals, retaining wall, canal bridges & storm drains
    if (c.built) {
        const parent = c.built.parent || cylGroup;
        disposeCity(c);
        buildCity(c, parent);
    }

    return true;
}

/**
 * Find the nearest city in the player's current valley and expand its +8.0 m terrace by 1 tier.
 * Triggered via `[K]` for live playtesting & admin inspection.
 */
export function expandNearestCity() {
    const grp = activeCylGroup();
    if (!grp || !grp.userData || !grp.userData.cities) return false;

    const cities = grp.userData.cities;
    let bestCity = null;
    let bestDist = 1e9;

    for (let i = 0; i < cities.length; i++) {
        const c = cities[i];
        const ds = wrapAngle(player.theta - c.thv) * CONFIG.RADIUS - c.sc;
        const dz = player.z - c.zc;
        const d = Math.hypot(ds, dz);
        if (d < bestDist) {
            bestDist = d;
            bestCity = c;
        }
    }

    if (!bestCity || bestDist > 2600) {
        showToast('Move closer to a city to expand its +8.0 m terrace');
        return false;
    }

    if (bestCity.tier >= bestCity.tierRadii.length) {
        showToast(`City already at max Tier ${bestCity.tier} (${Math.round(bestCity.terraceR * 2)} m diameter)`);
        return false;
    }

    const ok = expandCity(bestCity);
    if (ok) {
        const diam = Math.round(bestCity.terraceR * 2);
        const activeBlocks = bestCity.blockList
            ? bestCity.blockList.filter(b => b.tier <= bestCity.tier).length
            : 0;
        const reservedNow = bestCity.reservedBlocks
            ? bestCity.reservedBlocks.filter(b => b.tier <= bestCity.tier).length
            : 0;
        showToast(
            `City expanded to Tier ${bestCity.tier} (${diam} m terrace • ${activeBlocks} blocks • ${reservedNow} civic plazas)`
        );
    }
    return ok;
}