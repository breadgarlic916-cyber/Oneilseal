/**
 * Lean Modular Interiors Streaming Coordinator (Elevation-Aware + Ownership & Storage Access Control)
 *
 * Strictly manages proximity interior streaming, exterior shell swapping, door animation,
 * door/zone access locks, front-yard Real Estate Signs, Orbital Vault Leasing Desks,
 * elevator travel, and interaction prompts across any datum height.
 */

import * as THREE from 'three';
import { CONFIG } from '../config.js';
import {
    player,
    bike,
    truck,
    forklift,
    yardDog,
    uiState,
    lightingState,
    built,
    activeCylGroup
} from '../state.js';
import { wrapAngle, groundAt } from '../math.js';
import { positionOnCylinder } from './assets.js';
import { showToast } from '../ui/hud.js';

import { disposeInteriorGroup, playerInTargetLocal } from './interiors/builder.js';
import { getTargetWeight, buildInteriorByType } from './interiors/registry.js';
import {
    getZoneState,
    syncInitialZoneStates,
    toggleZoneShutters,
    findActiveZoneInEntry,
    handleLumaEntryUnloaded,
    initLumaStatClickables,
    updateZonesAndLighting
} from './interiors/lumastat.js';
import {
    getDoorAccess,
    canAccessZone,
    ownsBuilding,
    hasStorageUnitAccess,
    getBuildingKey,
    getHousePrice,
    registerOwnershipListener
} from './ownership.js';
import {
    openHouseSignUI,
    openStorageKioskUI,
    initRealEstateClickables
} from './realEstateUI.js';
import { refreshCityYardSigns } from './cities.js';
import { detachDCInteriorOps, openDCPaperworkUI } from '../logistics/dcOps.js';
import { detachDCForklifts, findNearbyForklift } from '../vehicles/forklift.js';
import { findNearbyYardDog } from '../vehicles/yardDog.js';

const LOAD_DIST = 48;
const UNLOAD_DIST = 64;
const MAX_POOL_WEIGHT = 28;
const ZERO_MAT = new THREE.Matrix4().makeScale(0, 0, 0);

const loadedPool = new Map();

let autoInteriorsEnabled = true;
let currentPlayerEntry = null;
let promptEl = null;
let sharedLights = null;
let lastPromptText = '';

initLumaStatClickables(() => loadedPool.values());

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
        for (const entry of loadedPool.values()) {
            if (entry.cyl === player.cylinder && entry.storageKiosk && entry.storageKiosk.hitMesh) {
                list.push({ cyl: entry.cyl, hitMesh: entry.storageKiosk.hitMesh, entry });
            }
        }
        return list;
    }
);

/**
 * Whenever ownership or storage lease changes, immediately:
 *  - Refresh 3D yard sign boards across streamed cities (FOR SALE <-> OWNED)
 *  - Close & lock any open door whose access was just revoked (starter apt or old storage tier!)
 *  - Update glowing status light bars above Orbital Vault storage unit doors
 */
function syncOwnershipVisualsAndLocks() {
    for (const c of built.cities) {
        refreshCityYardSigns(c);
    }
    for (const entry of loadedPool.values()) {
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

registerOwnershipListener(syncOwnershipVisualsAndLocks);

/* ============================================================================
 * PUBLIC API
 * ============================================================================ */

export function getLoadedInteriors() {
    return Array.from(loadedPool.values());
}

export function getActiveInterior() {
    return currentPlayerEntry;
}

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

export function unloadActiveInterior() {
    for (const entry of Array.from(loadedPool.values())) {
        unloadEntry(entry);
    }
    currentPlayerEntry = null;
    lightingState.indoorShade = 0;
    setPrompt('');
}

export function unloadInteriorsForSource(source) {
    if (!source) return;
    for (const entry of Array.from(loadedPool.values())) {
        if (entry.colSource === source || entry.target.c === source) {
            unloadEntry(entry);
        }
    }
}

export function openMaglevStationInterior(st) {
    if (!st || !st.interiorTarget) return null;
    return loadEntry(st.interiorTarget);
}

export function preloadBuildingInterior(bldg) {
    if (!bldg) return null;
    return loadEntry(normalizeCityTarget(bldg));
}

/* ============================================================================
 * INTERNAL HELPERS (PROMPTS, LIGHTS, TARGET NORMALIZATION, DISTANCE)
 * ============================================================================ */

function setPrompt(text) {
    if (text === lastPromptText) return;
    lastPromptText = text;
    if (!promptEl) {
        promptEl = document.getElementById('interior-prompt');
        if (!promptEl) {
            promptEl = document.createElement('div');
            promptEl.id = 'interior-prompt';
            promptEl.className =
                'fixed bottom-20 left-1/2 -translate-x-1/2 z-30 hud-panel px-4 py-1.5 rounded-full ' +
                'text-xs font-semibold text-sky-100 border border-sky-400/35 pointer-events-none ' +
                'transition-opacity duration-150 opacity-0 whitespace-nowrap';
            document.body.appendChild(promptEl);
        }
    }
    promptEl.style.opacity = text ? '1' : '0';
    if (text) promptEl.textContent = text;
}

function ensureSharedLights() {
    if (!sharedLights) {
        sharedLights = [
            new THREE.PointLight(0xfff1d6, 0, 22, 1.5),
            new THREE.PointLight(0xfff1d6, 0, 22, 1.5)
        ];
    }
    return sharedLights;
}

function getTotalLoadedWeight() {
    let w = 0;
    for (const e of loadedPool.values()) w += e.weight;
    return w;
}

function normalizeCityTarget(bldg) {
    if (bldg._normalized) return bldg;
    const c = bldg.c;
    const ca = Math.cos(c.a);
    const sa = Math.sin(c.a);
    bldg.originS = c.sc + bldg.lx * ca - bldg.ly * sa;
    bldg.originZ = c.zc + bldg.lx * sa + bldg.ly * ca;
    bldg.rot = c.a;
    bldg.cyl = c.cyl;
    bldg.thv = c.thv;
    bldg.baseH = c.baseH || 0;
    bldg.colSource = c;
    bldg._key = `${c.cyl}|city|${c.seed}|${bldg.seed}|${bldg.type}`;
    bldg._normalized = true;
    return bldg;
}

function normalizeFacilityTarget(target) {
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

function edgeDistToTarget(target) {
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

/* ============================================================================
 * LOAD / UNLOAD INTERIOR INSTANCES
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

function loadEntry(target) {
    if (!target) return null;
    const key = target._key;
    if (loadedPool.has(key)) return loadedPool.get(key);

    let builtData = null;
    try {
        builtData = buildInteriorByType(target);
    } catch (err) {
        console.error('Failed to build interior for', target.label, err);
        return null;
    }
    if (!builtData || !builtData.compiled) return null;

    const { compiled, elevator, stairwell, mirror, dcTerminal, storageKiosk, storageIndicators } = builtData;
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
    } else if (target.extMeshes) {
        for (const em of target.extMeshes) hideMeshIndices(em.mesh, em.indices, savedMeshes);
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
        shutters: compiled.shutters || [],
        lumastats: compiled.lumastats || [],
        zoneLightMats: compiled.zoneLightMats || {},
        furniture: compiled.furniture || [],
        elevator,
        stairwell,
        mirror,
        dcTerminal: dcTerminal || null,
        storageKiosk: storageKiosk || null,
        storageIndicators: storageIndicators || null,
        savedMeshes
    };

    syncInitialZoneStates(entry);
    loadedPool.set(key, entry);
    rebuildSkipRanges(entry.colSource);
    return entry;
}

function unloadEntry(entry) {
    if (!entry || !loadedPool.has(entry.key)) return;
    loadedPool.delete(entry.key);
    handleLumaEntryUnloaded(entry.key);
    if (entry.target && entry.target.type === 'dc_warehouse' && entry.target.dc) {
        detachDCInteriorOps(entry.target.dc);
        detachDCForklifts(entry.target.dc);
    }

    if (currentPlayerEntry === entry) currentPlayerEntry = null;

    if (sharedLights) {
        for (const l of sharedLights) {
            if (l.parent === entry.grp) {
                entry.grp.remove(l);
                l.intensity = 0;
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

    rebuildSkipRanges(entry.colSource);
    disposeInteriorGroup(entry.grp);
}

/* ============================================================================
 * CANDIDATE GATHERING, INTERACTIONS & ELEVATOR CONTROLS
 * ============================================================================ */

function gatherAllTargets() {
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
    return list;
}

function isPlayerInsideEntry(entry, pl) {
    const t = entry.target;
    const hw = t.type === 'maglev_station'
        ? 23.0
        : t.type === 'house' && t.garage
            ? t.w / 2 + t.garage.w + 0.45
            : t.w / 2 + 0.35;
    const hd = t.type === 'maglev_station'
        ? 7.2
        : t.type === 'dc_warehouse'
            ? t.d / 2 + 16.5
            : t.d / 2 + 0.55;
    const maxY = t.type === 'maglev_station'
        ? 12.8
        : t.type === 'house'
            ? t.h + 0.5
            : (t.floors * t.floorH) + 0.8;
    return Math.abs(pl.x) < hw && Math.abs(pl.z) < hd && pl.y >= -4.5 && pl.y < maxY;
}

function findNearestYardSign(maxDist = 3.2) {
    const pElev = groundAt(player.theta, player.z) + player.h;
    let best = null;
    let bestD = maxDist;

    for (const c of built.cities) {
        if (c.cyl !== player.cylinder || !c.yardSigns) continue;
        const pS = wrapAngle(player.theta - c.thv) * CONFIG.RADIUS;
        const reach = (c.terraceR || c.r * 1.20) + 30;
        if (Math.abs(pS - c.sc) > reach || Math.abs(player.z - c.zc) > reach) continue;

        for (let i = 0; i < c.yardSigns.length; i++) {
            const ys = c.yardSigns[i];
            if (Math.abs(pElev - ys.baseH) > 2.6) continue;
            const d = Math.hypot(pS - ys.s, player.z - ys.z);
            if (d < bestD) {
                bestD = d;
                best = ys;
            }
        }
    }
    return best;
}

function findNearestInteraction() {
    if (uiState.isExteriorView || truck.active || forklift.active || yardDog.active || uiState.ride || bike.on) return null;

    let bestDoor = null;
    let bestDoorDist = 2.55;
    let bestLuma = null;
    let bestLumaDist = 2.45;
    let bestShutter = null;
    let bestShutterDist = 2.35;
    let bestDcTerm = null;
    let bestDcTermDist = 3.2;
    let bestStorageKiosk = null;
    let bestStorageDist = 3.6;

    for (const entry of loadedPool.values()) {
        if (entry.cyl !== player.cylinder) continue;
        const pl = playerInTargetLocal(entry.target);

        if (entry.dcTerminal) {
            const dt = entry.dcTerminal;
            if (Math.abs(pl.y - dt.y0) < 2.4) {
                const d = Math.hypot(pl.x - dt.lx, pl.z - dt.lz);
                if (d < bestDcTermDist) {
                    bestDcTermDist = d;
                    bestDcTerm = { kind: 'dc_terminal', entry, dc: dt.dc };
                }
            }
        }
        if (entry.storageKiosk) {
            const sk = entry.storageKiosk;
            if (Math.abs(pl.y - sk.y0) < 2.4) {
                const d = Math.hypot(pl.x - sk.lx, pl.z - sk.lz);
                if (d < bestStorageDist) {
                    bestStorageDist = d;
                    bestStorageKiosk = { kind: 'storage_kiosk', entry };
                }
            }
        }
        if (entry.elevator) {
            const el = entry.elevator;
            if (Math.abs(pl.x - el.lx) < el.halfW + 0.35 && Math.abs(pl.z - el.lz) < el.halfD + 0.35) {
                const curFloor = Math.max(0, Math.min(el.maxFloor, Math.round((pl.y - el.baseY) / el.floorH)));
                return { kind: 'elevator', entry, elevator: el, curFloor };
            }
        }
        for (const ls of entry.lumastats) {
            if (!canAccessZone(entry, ls.zoneId)) continue;
            if (Math.abs(pl.y - ls.y0) > 2.2) continue;
            const d = Math.hypot(pl.x - ls.lx, pl.z - ls.lz);
            if (d < bestLumaDist) { bestLumaDist = d; bestLuma = { kind: 'lumastat', entry, ls }; }
        }
        for (const sh of entry.shutters) {
            if (!canAccessZone(entry, sh.zoneId)) continue;
            if (pl.y < sh.y0 - 1.5 || pl.y > sh.y0 + sh.height + 0.6) continue;
            const d = Math.hypot(pl.x - sh.lx, pl.z - sh.lz);
            if (d < bestShutterDist) { bestShutterDist = d; bestShutter = { kind: 'shutter', entry, sh }; }
        }
        for (const door of entry.doors) {
            if (Math.abs(pl.y - door.y0) > 2.2) continue;
            const d = Math.hypot(pl.x - door.lx, pl.z - door.lz);
            if (d < bestDoorDist) { bestDoorDist = d; bestDoor = { kind: 'door', entry, door }; }
        }
    }

    if (bestDcTerm) return bestDcTerm;
    if (bestStorageKiosk) return bestStorageKiosk;

    const nearSign = findNearestYardSign(3.2);
    if (nearSign) return { kind: 'yard_sign', sign: nearSign };

    const nearFl = findNearbyForklift(4.5);
    if (nearFl) return { kind: 'forklift', hit: nearFl };
    const nearYd = findNearbyYardDog(5.2);
    if (nearYd) return { kind: 'yarddog', hit: nearYd };
    if (bestDoor && (!bestShutter || bestDoorDist <= bestShutterDist + 0.35)) return bestDoor;
    if (bestShutter) return bestShutter;
    if (bestLuma) return bestLuma;

    if (!autoInteriorsEnabled) {
        let bestUnloaded = null;
        let bestD = 3.8;
        for (const t of gatherAllTargets()) {
            if (loadedPool.has(t._key)) continue;
            const pS = wrapAngle(player.theta - t.thv) * CONFIG.RADIUS;
            const dF = Math.hypot(pS - t.frontS, player.z - t.frontZ);
            const dB = Math.hypot(pS - t.backS, player.z - t.backZ);
            const md = Math.min(dF, dB);
            if (md < bestD) { bestD = md; bestUnloaded = { kind: 'enter_unloaded', target: t }; }
        }
        if (bestUnloaded) return bestUnloaded;
    }

    return null;
}

function moveElevator(entry, el, nextFloor) {
    const clamped = Math.max(0, Math.min(el.maxFloor, nextFloor));
    const gAt = groundAt(player.theta, player.z);
    const targetAbsY = (entry.target.baseH || 0) + el.baseY + clamped * el.floorH + 0.04;
    player.h = Math.max(0, targetAbsY - gAt);
    player.vh = 0;
    player.onGround = true;

    const label = el.floorLabels && el.floorLabels[clamped]
        ? el.floorLabels[clamped]
        : clamped === 0 ? 'Ground Lobby' : clamped === el.maxFloor ? 'Roof Deck' : `Floor ${clamped + 1}`;
    showToast(`Elevator: ${label}`);
}

export function interactInterior(code) {
    const hit = findNearestInteraction();

    if (code === 'KeyX') {
        if (hit && hit.kind === 'lumastat') {
            toggleZoneShutters(hit.entry.key, hit.ls.zoneId, `${hit.ls.label} Shutters`);
            return true;
        }
        if (hit && hit.kind === 'shutter') {
            toggleZoneShutters(hit.entry.key, hit.sh.zoneId, hit.sh.label);
            return true;
        }
        if (currentPlayerEntry) {
            const activeZone = findActiveZoneInEntry(currentPlayerEntry, playerInTargetLocal(currentPlayerEntry.target));
            if (activeZone && canAccessZone(currentPlayerEntry, activeZone.zoneId)) {
                toggleZoneShutters(currentPlayerEntry.key, activeZone.zoneId, `${activeZone.label} Shutters`);
                return true;
            }
        }
        return false;
    }

    if (!hit) return false;

    if (hit.kind === 'elevator') {
        const { entry, elevator: el, curFloor } = hit;
        if (code === 'KeyE') {
            if (curFloor < el.maxFloor) moveElevator(entry, el, curFloor + 1);
            else if (el.maxFloor === 1) moveElevator(entry, el, 0);
            else showToast('Already at the top floor');
            return true;
        }
        if (code === 'KeyQ') {
            if (curFloor > 0) moveElevator(entry, el, curFloor - 1);
            else showToast('Already at the ground level');
            return true;
        }
        if (code === 'KeyR') {
            moveElevator(entry, el, el.maxFloor);
            return true;
        }
        if (code === 'KeyG') {
            moveElevator(entry, el, 0);
            return true;
        }
        return false;
    }

    if (hit.kind === 'dc_terminal' && code === 'KeyE') {
        openDCPaperworkUI(hit.dc);
        return true;
    }

    if (hit.kind === 'storage_kiosk' && code === 'KeyE') {
        openStorageKioskUI(hit.entry);
        return true;
    }

    if (hit.kind === 'yard_sign' && code === 'KeyE') {
        openHouseSignUI(hit.sign.bldg);
        return true;
    }

    if (hit.kind === 'shutter' && code === 'KeyE') {
        toggleZoneShutters(hit.entry.key, hit.sh.zoneId, hit.sh.label);
        return true;
    }

    if (hit.kind === 'door' && code === 'KeyE') {
        const access = getDoorAccess(hit.entry, hit.door);
        if (!access.allowed) {
            showToast(access.toast || `${hit.door.label} is locked`);
            return true;
        }
        hit.door.open = !hit.door.open;
        return true;
    }

    if (hit.kind === 'enter_unloaded' && code === 'KeyE') {
        if (hit.target.type === 'house' && !ownsBuilding(hit.target._key)) {
            showToast('Locked — Inspect the front yard sign to purchase a house');
            return true;
        }
        const entry = loadEntry(hit.target);
        if (entry && entry.doors.length) {
            const pl = playerInTargetLocal(hit.target);
            let nearest = entry.doors[0];
            let bestD = 1e9;
            for (const d of entry.doors) {
                const dd = Math.hypot(pl.x - d.lx, pl.z - d.lz);
                if (dd < bestD) { bestD = dd; nearest = d; }
            }
            if (nearest && getDoorAccess(entry, nearest).allowed) {
                nearest.open = true;
            }
        }
        return true;
    }

    return false;
}

/* ============================================================================
 * PER-FRAME STREAMING, DOOR ANIMATION & PROMPT LOOP
 * ============================================================================ */

export function updateInteriors(dt) {
    if (uiState.isExteriorView) {
        setPrompt('');
        return;
    }

    for (const entry of Array.from(loadedPool.values())) {
        const dist = edgeDistToTarget(entry.target);
        const keepDist = autoInteriorsEnabled ? UNLOAD_DIST : 18;
        if (entry.cyl !== player.cylinder || dist > keepDist) {
            if (entry !== currentPlayerEntry || entry.cyl !== player.cylinder || dist > UNLOAD_DIST) {
                unloadEntry(entry);
            }
        }
    }

    if (autoInteriorsEnabled) {
        const candidates = [];
        for (const t of gatherAllTargets()) {
            if (loadedPool.has(t._key)) continue;
            const d = edgeDistToTarget(t);
            if (d <= LOAD_DIST) candidates.push({ target: t, dist: d });
        }
        if (candidates.length) {
            candidates.sort((a, b) => a.dist - b.dist);
            const maxBuilds = (truck.active || bike.on || Boolean(uiState.ride)) ? 3 : 1;
            let builtCount = 0;

            for (const cand of candidates) {
                if (builtCount >= maxBuilds) break;
                const w = getTargetWeight(cand.target);
                while (getTotalLoadedWeight() + w > MAX_POOL_WEIGHT && loadedPool.size > 0) {
                    let farthest = null;
                    let farDist = cand.dist + 6;
                    for (const e of loadedPool.values()) {
                        if (e === currentPlayerEntry) continue;
                        const ed = edgeDistToTarget(e.target);
                        if (ed > farDist) { farDist = ed; farthest = e; }
                    }
                    if (!farthest) break;
                    unloadEntry(farthest);
                }
                if (getTotalLoadedWeight() + w <= MAX_POOL_WEIGHT || cand.dist < 14) {
                    if (loadEntry(cand.target)) builtCount++;
                }
            }
        }
    }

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
                    if (d.alongX) { d.slideL.position.x = -shift; d.slideR.position.x = shift; }
                    else { d.slideL.position.z = -shift; d.slideR.position.z = shift; }
                } else {
                    d.pivot.rotation.y = d.anim * (Math.PI * 0.48);
                }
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

    currentPlayerEntry = foundPlayerEntry;

    updateZonesAndLighting(dt, loadedPool.values(), currentPlayerEntry, foundPlayerLocal, ensureSharedLights());

    if (uiState.cursorMode) {
        setPrompt('');
        return;
    }

    const hit = findNearestInteraction();
    if (!hit) {
        setPrompt('');
    } else if (hit.kind === 'elevator') {
        const el = hit.elevator;
        const fLabel = el.floorLabels
            ? el.floorLabels[hit.curFloor]
            : hit.curFloor === 0 ? 'Lobby' : hit.curFloor === el.maxFloor ? 'Roof' : `Floor ${hit.curFloor + 1}`;
        const topKeyLabel = el.floorLabels ? 'Top Floor' : 'Roof';
        setPrompt(
            el.maxFloor === 1 && el.floorLabels
                ? `Elevator (${fLabel}) — [E] ${el.floorLabels[1]} • [Q] ${el.floorLabels[0]}`
                : `Elevator (${fLabel}) — [E] Up • [Q] Down • [R] ${topKeyLabel} • [G] Lobby`
        );
    } else if (hit.kind === 'dc_terminal') {
        setPrompt('[E] / [Tab]+Click: Open BOL Paperwork & Yard Console');
    } else if (hit.kind === 'storage_kiosk') {
        setPrompt('[E] / [Tab]+Click: Orbital Vault Moving & Storage Leasing Desk');
    } else if (hit.kind === 'yard_sign') {
        const b = hit.sign.bldg;
        const owned = ownsBuilding(getBuildingKey(b));
        setPrompt(
            owned
                ? `[E] Manage Owned ${b.label} (Sell / Property Status)`
                : `[E] For Sale Sign — ${b.label} (${getHousePrice(b).toLocaleString()} Aero)`
        );
    } else if (hit.kind === 'forklift') {
        setPrompt('[F] Drive Electric Forklift (Warehouse Work Orders)');
    } else if (hit.kind === 'yarddog') {
        setPrompt(`[F] Drive Electric Yard Dog ${hit.hit.unit.code} (Yard Move Orders)`);
    } else if (hit.kind === 'lumastat') {
        setPrompt(`${hit.ls.label} LumaStat — Press [Tab] for Mouse Cursor & Click Panel`);
    } else if (hit.kind === 'shutter') {
        const zState = getZoneState(hit.entry.key, hit.sh.zoneId);
        setPrompt(`[E] / [X] ${zState.shuttersClosed ? 'Open' : 'Close'} ${hit.sh.label}`);
    } else if (hit.kind === 'door') {
        const access = getDoorAccess(hit.entry, hit.door);
        if (!access.allowed) {
            setPrompt(`Locked — ${hit.door.label} (${access.reason})`);
        } else {
            const tag = access.isPlayerHome && hit.door.accessTag === 'apt_unit'
                ? ' (Your Apartment)'
                : access.isPlayerHome && hit.door.accessTag === 'storage_unit'
                    ? ' (Your Storage Vault)'
                    : '';
            setPrompt(`[E] ${hit.door.open ? 'Close' : 'Open'} ${hit.door.label}${tag}`);
        }
    } else if (hit.kind === 'enter_unloaded') {
        if (hit.target.type === 'house' && !ownsBuilding(hit.target._key)) {
            setPrompt(`Locked — ${hit.target.label} (Private Residence)`);
        } else {
            setPrompt(`[E] Enter ${hit.target.label}`);
        }
    }
}