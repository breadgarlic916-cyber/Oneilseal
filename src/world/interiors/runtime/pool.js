/**
 * Interior Streaming Pool, Lifecycle & Exterior Shell Swapping
 *
 * Manages the active interior pool (`loadedPool`), proximity load/unload budget,
 * city/facility target normalization, instanced exterior shell hiding/restoration,
 * and shared interior PointLights.
 */

import * as THREE from 'three';
import { CONFIG } from '../../../config.js';
import {
    world,
    player,
    bike,
    truck,
    uiState,
    lightingState,
    built,
    activeCylGroup
} from '../../../state.js';
import { wrapAngle, groundAt } from '../../../math.js';
import { positionOnCylinder } from '../../assets.js';
import { showToast } from '../../../ui/hud.js';
import { disposeInteriorGroup } from '../builder.js';
import { getTargetWeight, buildInteriorByType } from '../registry.js';
import { syncInitialZoneStates, handleLumaEntryUnloaded } from '../lumastat.js';
import { MAX_INTERIOR_FIXTURE_LIGHTS } from '../lightingConfig.js';
import { detachDCInteriorOps } from '../../../logistics/dcOps.js';
import { detachDCForklifts } from '../../../vehicles/forklift.js';
import { createOverwalkUpgradeJob } from '../../cityStyles/overwalk/overwalkModuleBridge.js';

const LOAD_DIST = 48;
const UNLOAD_DIST = 64;
const CLOSE_INTERIOR_DIST = 18;
const UPGRADE_CANCEL_DIST = 36;
const UPGRADE_MAX_SPEED = 16;
const FAST_PASS_SPEED = 18;
const FAST_PASS_LOAD_DIST = 14;
const UPGRADE_BUDGET_MS = 3.5;
const MAX_POOL_WEIGHT = 28;
const ZERO_MAT = new THREE.Matrix4().makeScale(0, 0, 0);

const loadedPool = new Map();

let autoInteriorsEnabled = true;
let currentPlayerEntry = null;
let sharedLights = null;
let activeUpgradeJob = null;

// Horizontal speed tracker (altitude-independent!) for deferring drive-by interior churn
let prevTrackCyl = -1;
let prevTrackTheta = 0;
let prevTrackZ = 0;
let prevTrackTimeMs = 0;
let smoothHorizSpeed = 0;

function updateHorizontalSpeed() {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (prevTrackCyl === player.cylinder && prevTrackTimeMs > 0) {
        const dtMs = now - prevTrackTimeMs;
        if (dtMs > 2 && dtMs < 500) {
            const ds = wrapAngle(player.theta - prevTrackTheta) * CONFIG.RADIUS;
            const dz = player.z - prevTrackZ;
            const inst = Math.hypot(ds, dz) / (dtMs * 0.001);
            smoothHorizSpeed = smoothHorizSpeed * 0.72 + Math.min(inst, 120) * 0.28;
        } else if (dtMs >= 500) {
            smoothHorizSpeed = 0;
        }
    } else {
        smoothHorizSpeed = 0;
    }
    prevTrackCyl = player.cylinder;
    prevTrackTheta = player.theta;
    prevTrackZ = player.z;
    prevTrackTimeMs = now;
    return smoothHorizSpeed;
}

function abortActiveUpgradeJob() {
    if (!activeUpgradeJob) return;
    try {
        activeUpgradeJob.job.abort();
    } catch (err) {
        console.error('Upgrade job abort error:', err);
    }
    activeUpgradeJob = null;
}

/* ============================================================================
 * POOL ACCESSORS & SHARED LIGHTS
 * ============================================================================ */

export function getLoadedPool() {
    return loadedPool;
}

export function getLoadedInteriors() {
    return Array.from(loadedPool.values());
}

export function getActiveInterior() {
    return currentPlayerEntry;
}

export function setActiveInterior(entry) {
    currentPlayerEntry = entry || null;
}

export function isAutoInteriorsEnabled() {
    return autoInteriorsEnabled;
}

export function ensureSharedLights() {
    if (!sharedLights) {
        sharedLights = [];
        for (let i = 0; i < MAX_INTERIOR_FIXTURE_LIGHTS; i++) {
            const light = new THREE.PointLight(0xfff4e0, 0, 20, 1.5);
            light.position.set(0, -99999, 0);
            sharedLights.push(light);
        }
    }
    // Keep all fixture PointLights permanently attached to `world.scene` so Three.js NEVER
    // triggers expensive shader recompilations when entering, exiting, or switching interiors!
    if (world.scene) {
        for (let i = 0; i < sharedLights.length; i++) {
            if (!sharedLights[i].parent) {
                world.scene.add(sharedLights[i]);
            }
        }
    }
    return sharedLights;
}

function getTotalLoadedWeight() {
    let w = 0;
    for (const e of loadedPool.values()) w += e.weight;
    return w;
}

/* ============================================================================
 * TARGET NORMALIZATION, BOUNDS & CANDIDATE GATHERING
 * ============================================================================ */

export function normalizeCityTarget(bldg) {
    if (bldg._normalized) return bldg;
    const c = bldg.c;
    const ca = Math.cos(c.a);
    const sa = Math.sin(c.a);
    bldg.originS = c.sc + bldg.lx * ca - bldg.ly * sa;
    bldg.originZ = c.zc + bldg.lx * sa + bldg.ly * ca;
    bldg.rot = c.a + (bldg.rotOff || 0);
    bldg.cyl = c.cyl;
    bldg.thv = c.thv;
    bldg.baseH = (c.baseH || 0) + (bldg.elevOff || 0);
    bldg.colSource = c;
    bldg._key = `${c.cyl}|city|${c.seed}|${bldg.seed}|${bldg.type}`;
    bldg._normalized = true;
    return bldg;
}

export function normalizeFacilityTarget(target) {
    if (target.baseH == null) target.baseH = 0;
    if (!target._key) {
        target._key = `${target.cyl}|fac|${target.type}|${Math.round(target.originS)}|${Math.round(target.originZ)}`;
    }
    return target;
}

function rebuildSkipRanges(colSource) {
    if (!colSource) return;
    const ranges = [];
    for (const e of loadedPool.values()) {
        if (e.colSource === colSource && e.target.colEnd > e.target.colStart) {
            ranges.push(e.target.colStart, e.target.colEnd);
        }
    }
    colSource._skipRanges = ranges.length ? ranges : null;
}

export function edgeDistToTarget(target) {
    if (target.cyl !== player.cylinder) return 1e9;
    const pS = wrapAngle(player.theta - target.thv) * CONFIG.RADIUS;
    const dx = pS - target.originS;
    const dz = player.z - target.originZ;
    const maxDim = Math.max(target.unloadW || target.w, target.unloadD || target.d);
    if (Math.abs(dx) > maxDim + 90 || Math.abs(dz) > maxDim + 90) return 1e9;

    const ca = Math.cos(target.rot);
    const sa = Math.sin(target.rot);
    const lx = dx * ca + dz * sa;
    const lz = -dx * sa + dz * ca;

    const ex = Math.max(0, Math.abs(lx) - (target.unloadW || target.w) / 2);
    const ez = Math.max(0, Math.abs(lz) - (target.unloadD || target.d) / 2);
    const baseH = target.baseH || 0;
    const curY = groundAt(player.theta, player.z) + player.h;
    const ey = Math.max(0, Math.max(baseH - 4.5 - curY, curY - (baseH + (target.h || 8) + 6)));
    return Math.hypot(ex, ez, ey);
}

export function gatherAllTargets() {
    const list = [];
    for (const c of built.cities) {
        if (c.cyl !== player.cylinder || !c.buildings) continue;
        const pS = wrapAngle(player.theta - c.thv) * CONFIG.RADIUS;
        const reach = (c.terraceR || c.r * 1.20) + 120;
        if (Math.abs(pS - c.sc) > reach || Math.abs(player.z - c.zc) > reach) continue;
        for (const b of c.buildings) list.push(normalizeCityTarget(b));
    }
    for (const src of [built.segs, built.dcs, built.farms]) {
        for (const item of src) {
            if (item.cyl !== player.cylinder || !item.interiors) continue;
            for (const t of item.interiors) list.push(normalizeFacilityTarget(t));
        }
    }
    const curGrp = activeCylGroup();
    const shStations = curGrp && curGrp.userData && curGrp.userData.shuttleStations;
    if (shStations) {
        for (let i = 0; i < shStations.length; i++) {
            const t = shStations[i].interiorTarget;
            if (t && t.cyl === player.cylinder) list.push(normalizeFacilityTarget(t));
        }
    }
    return list;
}

export function isPlayerInsideEntry(entry, pl) {
    const t = entry.target;
    if (t.type === 'house') {
        const mainHW = t.w * 0.5 + 0.25;
        const mainHD = t.d * 0.5 + 0.35;
        const maxY = t.h + 0.65;
        if (pl.y < -4.5 || pl.y >= maxY) return false;
        // Main house body
        if (Math.abs(pl.x) < mainHW && Math.abs(pl.z) < mainHD) return true;
        // Attached garage strictly on its actual `garage.side` (never bleeds into neighboring houses!)
        if (t.garage) {
            const gSide = t.garage.side || 1;
            const gW = t.garage.w || 3.70;
            const gD = t.garage.d || 6.50;
            const gFront = t.d * 0.5 + (t.garage.frontProud || 0.30);
            const gBack = gFront - gD;
            const f = t.facing || 1;
            const xMin = gSide > 0 ? (t.w * 0.5 - 0.25) : (-t.w * 0.5 - gW - 0.25);
            const xMax = gSide > 0 ? (t.w * 0.5 + gW + 0.25) : (-t.w * 0.5 + 0.25);
            const zA = f * gBack;
            const zB = f * gFront;
            const zMin = Math.min(zA, zB) - 0.25;
            const zMax = Math.max(zA, zB) + 0.25;
            if (pl.x >= xMin && pl.x <= xMax && pl.z >= zMin && pl.z <= zMax && pl.y < (t.garage.h || 3.15) + 0.55) {
                return true;
            }
        }
        return false;
    }

    const hw = t.type === 'maglev_station'
        ? 23.0
        : t.w / 2 + 0.35;
    const hd = t.type === 'maglev_station'
        ? 7.2
        : t.type === 'dc_warehouse'
            ? t.d / 2 + 16.5
            : t.d / 2 + 0.55;
    const maxY = t.type === 'maglev_station'
        ? 12.8
        : (t.floors * t.floorH) + 0.8;
    return Math.abs(pl.x) < hw && Math.abs(pl.z) < hd && pl.y >= -4.5 && pl.y < maxY;
}

/* ============================================================================
 * LOAD / UNLOAD INTERIOR ENTRIES
 * ============================================================================ */

function hideMeshIndices(mesh, indices, saved) {
    if (!mesh || !indices || !indices.length) return;
    for (const idx of indices) {
        if (idx < 0 || idx >= mesh.count) continue;
        const orig = new THREE.Matrix4();
        mesh.getMatrixAt(idx, orig);
        saved.push({ mesh, idx, orig });
        mesh.setMatrixAt(idx, ZERO_MAT);
    }
    mesh.instanceMatrix.needsUpdate = true;
}

function hideMeshRange(mesh, start, end, saved) {
    if (!mesh || end <= start) return;
    const hi = Math.min(mesh.count, end);
    for (let idx = Math.max(0, start); idx < hi; idx++) {
        const orig = new THREE.Matrix4();
        mesh.getMatrixAt(idx, orig);
        saved.push({ mesh, idx, orig });
        mesh.setMatrixAt(idx, ZERO_MAT);
    }
    mesh.instanceMatrix.needsUpdate = true;
}

export function loadEntry(target, opts = null) {
    if (!target) return null;
    const key = target._key;
    if (loadedPool.has(key)) {
        const existing = loadedPool.get(key);
        if (opts && opts.forceFull && existing.interiorTier === 'shell') {
            unloadEntry(existing);
        } else {
            return existing;
        }
    }

    let builtData = null;
    try {
        builtData = buildInteriorByType(target, opts);
    } catch (err) {
        console.error('Failed to build interior for', target.label, err);
        return null;
    }
    if (!builtData || !builtData.compiled) return null;

    const {
        compiled,
        elevator,
        elevators,
        stairwell,
        mirror,
        dcTerminal,
        storageKiosk,
        storageIndicators,
        interactables,
        updaters,
        onUnload,
        interiorTier
    } = builtData;
    const grp = compiled.grp;
    const baseH = target.baseH || 0;
    positionOnCylinder(grp, target.thv + target.originS / CONFIG.RADIUS, target.originZ, baseH, target.rot);
    activeCylGroup().add(grp);

    const savedMeshes = [];
    if (target.c) {
        hideMeshIndices(target.c.mB, target.mBIdx, savedMeshes);
        hideMeshIndices(target.c.mT, target.mTIdx, savedMeshes);
        hideMeshIndices(target.c.mS, target.mSIdx, savedMeshes);
        hideMeshIndices(target.c.mE, target.mEIdx, savedMeshes);
        if (target.extRanges && target.c.extMeshes) {
            for (let ri = 0; ri < target.extRanges.length; ri++) {
                const [bucket, start, end] = target.extRanges[ri];
                hideMeshRange(target.c.extMeshes[bucket], start, end, savedMeshes);
            }
        }
    } else if (target.extMeshes) {
        for (const em of target.extMeshes) hideMeshIndices(em.mesh, em.indices, savedMeshes);
    }
    if (target.extGroupHideObj) {
        target.extGroupHideObj.visible = false;
    }

    const padS = Math.max(target.unloadW || target.w, target.unloadD || target.d) * 0.8 + 8;
    const entry = {
        key,
        target,
        cyl: target.cyl,
        thv: target.thv,
        colSource: target.colSource || target.c || null,
        weight: getTargetWeight(target),
        grp,
        bb: [target.originS - padS, target.originZ - padS, target.originS + padS, target.originZ + padS],
        boxes: compiled.boxes,
        doors: compiled.doors || [],
        moduleVolumes: compiled.moduleVolumes || [],
        shutters: compiled.shutters || [],
        lumastats: compiled.lumastats || [],
        zoneLightMats: compiled.zoneLightMats || {},
        lightFixtures: compiled.lightFixtures || [],
        furniture: compiled.furniture || [],
        elevator,
        elevators: elevators || (elevator ? [elevator] : null),
        stairwell,
        mirror,
        dcTerminal: dcTerminal || null,
        storageKiosk: storageKiosk || null,
        storageIndicators: storageIndicators || null,
        interactables: interactables || [],
        updaters: updaters || [],
        onUnload: onUnload || [],
        interiorTier: interiorTier || 'full',
        savedMeshes
    };

    syncInitialZoneStates(entry);
    loadedPool.set(key, entry);
    rebuildSkipRanges(entry.colSource);
    return entry;
}

/**
 * Atomically swap a Tier 1 walkable `'shell'` entry to its completed Tier 2 `'full'` interior
 * in place with zero exterior-shell flash or collision gap.
 */
function applyUpgradedEntryData(entry, builtData) {
    if (!entry || !builtData || !builtData.compiled) return;
    const target = entry.target;
    const newGrp = builtData.compiled.grp;
    const baseH = target.baseH || 0;
    positionOnCylinder(newGrp, target.thv + target.originS / CONFIG.RADIUS, target.originZ, baseH, target.rot);
    activeCylGroup().add(newGrp);

    const oldGrp = entry.grp;
    const oldOnUnload = entry.onUnload;

    entry.grp = newGrp;
    entry.boxes = builtData.compiled.boxes;
    entry.doors = builtData.compiled.doors || [];
    entry.moduleVolumes = builtData.compiled.moduleVolumes || [];
    entry.shutters = builtData.compiled.shutters || [];
    entry.lumastats = builtData.compiled.lumastats || [];
    entry.zoneLightMats = builtData.compiled.zoneLightMats || {};
    entry.lightFixtures = builtData.compiled.lightFixtures || [];
    entry.furniture = builtData.compiled.furniture || [];
    entry.interactables = builtData.interactables || [];
    entry.updaters = builtData.updaters || [];
    entry.onUnload = builtData.onUnload || [];
    entry.interiorTier = 'full';

    if (oldOnUnload && oldOnUnload.length) {
        for (let i = 0; i < oldOnUnload.length; i++) {
            try { oldOnUnload[i](entry); } catch {}
        }
    }
    disposeInteriorGroup(oldGrp);
    syncInitialZoneStates(entry);
}

export function unloadEntry(entry) {
    if (!entry || !loadedPool.has(entry.key)) return;
    if (activeUpgradeJob && activeUpgradeJob.entryKey === entry.key) {
        abortActiveUpgradeJob();
    }
    loadedPool.delete(entry.key);
    handleLumaEntryUnloaded(entry.key);

    if (entry.onUnload && entry.onUnload.length) {
        for (let i = 0; i < entry.onUnload.length; i++) {
            try {
                entry.onUnload[i](entry);
            } catch (err) {
                console.error('Interior onUnload error:', err);
            }
        }
    }
    if (entry.target && entry.target.type === 'dc_warehouse' && entry.target.dc) {
        detachDCInteriorOps(entry.target.dc);
        detachDCForklifts(entry.target.dc);
    }

    if (currentPlayerEntry === entry) currentPlayerEntry = null;

    if (sharedLights) {
        for (const l of sharedLights) {
            if (l.userData.entryKey === entry.key) {
                l.intensity = 0;
                l.userData.assignedFx = null;
                l.userData.entryKey = null;
            }
        }
    }

    const touched = new Set();
    for (const s of entry.savedMeshes) {
        if (s.mesh && s.idx < s.mesh.count) {
            s.mesh.setMatrixAt(s.idx, s.orig);
            touched.add(s.mesh);
        }
    }
    for (const m of touched) m.instanceMatrix.needsUpdate = true;
    if (entry.target && entry.target.extGroupHideObj) {
        entry.target.extGroupHideObj.visible = true;
    }

    rebuildSkipRanges(entry.colSource);
    disposeInteriorGroup(entry.grp);
}

/* ============================================================================
 * PUBLIC LIFECYCLE & PROXIMITY STREAMING STEP
 * ============================================================================ */

export function toggleAutoInteriors() {
    autoInteriorsEnabled = !autoInteriorsEnabled;
    if (!autoInteriorsEnabled) {
        for (const entry of Array.from(loadedPool.values())) {
            if (entry !== currentPlayerEntry) unloadEntry(entry);
        }
    }
    showToast(
        autoInteriorsEnabled
            ? 'Nearby Visible Interiors: Auto-Streaming (I)'
            : 'Nearby Visible Interiors: Door-Only Mode (I)'
    );
}

export function unloadAllEntries() {
    abortActiveUpgradeJob();
    for (const entry of Array.from(loadedPool.values())) {
        unloadEntry(entry);
    }
    currentPlayerEntry = null;
    lightingState.indoorShade = 0;
}

export function unloadInteriorsForSource(source) {
    if (!source) return;
    if (activeUpgradeJob && (activeUpgradeJob.target.colSource === source || activeUpgradeJob.target.c === source)) {
        abortActiveUpgradeJob();
    }
    for (const entry of Array.from(loadedPool.values())) {
        if (entry.colSource === source || entry.target.c === source) {
            unloadEntry(entry);
        }
    }
}

export function openMaglevStationInterior(st) {
    if (!st || !st.interiorTarget) return null;
    return loadEntry(st.interiorTarget, { forceFull: true });
}

export function preloadBuildingInterior(bldg) {
    if (!bldg) return null;
    return loadEntry(bldg.c ? normalizeCityTarget(bldg) : normalizeFacilityTarget(bldg), { forceFull: true });
}

/**
 * Unload distant interiors, step frame-budgeted Tier 1 -> Tier 2 close-interior upgrades,
 * and stream at most 1 new nearby block per frame (deferring distant drive-by builds at high speed).
 */
export function streamNearbyInteriors() {
    const horizSpeed = updateHorizontalSpeed();

    for (const entry of Array.from(loadedPool.values())) {
        const dist = edgeDistToTarget(entry.target);
        const keepDist = autoInteriorsEnabled ? UNLOAD_DIST : 18;
        if (entry.cyl !== player.cylinder || dist > keepDist) {
            if (entry !== currentPlayerEntry || entry.cyl !== player.cylinder || dist > UNLOAD_DIST) {
                unloadEntry(entry);
            }
        }
    }

    if (!autoInteriorsEnabled) return;

    // 1. Continue any active multi-frame Tier 2 interior upgrade within our 3.5 ms frame budget
    if (activeUpgradeJob) {
        const entry = loadedPool.get(activeUpgradeJob.entryKey);
        if (!entry || entry.interiorTier === 'full' || edgeDistToTarget(entry.target) > UPGRADE_CANCEL_DIST) {
            abortActiveUpgradeJob();
        } else {
            const finished = activeUpgradeJob.job.step(UPGRADE_BUDGET_MS);
            if (finished) {
                const upgraded = activeUpgradeJob.job.getResult();
                activeUpgradeJob = null;
                if (upgraded && loadedPool.has(entry.key)) {
                    applyUpgradedEntryData(entry, upgraded);
                }
            }
            return; // Frame budget spent on progressive upgrade — never stack another build this frame!
        }
    }

    // 2. Start a Tier 1 -> Tier 2 close-interior upgrade when the player is close to a loaded shell block
    let bestUpgradeEntry = null;
    let bestUpgradeDist = CLOSE_INTERIOR_DIST;
    for (const entry of loadedPool.values()) {
        if (entry.interiorTier !== 'shell') continue;
        const d = edgeDistToTarget(entry.target);
        if (d <= bestUpgradeDist) {
            bestUpgradeDist = d;
            bestUpgradeEntry = entry;
        }
    }
    if (bestUpgradeEntry && (horizSpeed <= UPGRADE_MAX_SPEED || bestUpgradeDist <= 8.0)) {
        const job = createOverwalkUpgradeJob(bestUpgradeEntry.target);
        if (job) {
            activeUpgradeJob = { entryKey: bestUpgradeEntry.key, target: bestUpgradeEntry.target, job };
            const finished = job.step(UPGRADE_BUDGET_MS);
            if (finished) {
                const upgraded = job.getResult();
                activeUpgradeJob = null;
                if (upgraded && loadedPool.has(bestUpgradeEntry.key)) {
                    applyUpgradedEntryData(bestUpgradeEntry, upgraded);
                }
            }
            return; // Frame budget spent on progressive upgrade
        }
    }

    // 3. Stream at most 1 new nearby block per frame (deferring far drive-by blocks while moving fast!)
    const effectiveLoadDist = horizSpeed > FAST_PASS_SPEED ? FAST_PASS_LOAD_DIST : LOAD_DIST;
    const candidates = [];
    for (const t of gatherAllTargets()) {
        if (loadedPool.has(t._key)) continue;
        const d = edgeDistToTarget(t);
        if (d <= effectiveLoadDist) candidates.push({ target: t, dist: d });
    }
    if (!candidates.length) return;

    candidates.sort((a, b) => a.dist - b.dist);
    const cand = candidates[0];
    const w = getTargetWeight(cand.target);
    while (getTotalLoadedWeight() + w > MAX_POOL_WEIGHT && loadedPool.size > 0) {
        let farthest = null;
        let farDist = cand.dist + 6;
        for (const e of loadedPool.values()) {
            if (e === currentPlayerEntry) continue;
            const ed = edgeDistToTarget(e.target);
            if (ed > farDist) {
                farDist = ed;
                farthest = e;
            }
        }
        if (!farthest) break;
        unloadEntry(farthest);
    }
    if (getTotalLoadedWeight() + w <= MAX_POOL_WEIGHT || cand.dist < 14) {
        loadEntry(cand.target);
    }
}