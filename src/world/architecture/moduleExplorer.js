/**
 * File: src/world/architecture/moduleExplorer.js
 * Live "Module Explore" 3D Space-Outline, Exclusive-Entry Tracker & HUD Inspector
 *
 * - Always tracks the player's current exclusive module context (`getActiveModuleContext()`)
 *   so the top-right `Edit Module` menu button appears strictly when you are cleanly inside
 *   a single module space (not straddling a doorway or two spaces at once).
 * - When `Module Explore` is toggled ON:
 *     * Shows the `MODULE:` indicator row in the top-left Telemetry HUD.
 *     * Renders crisp 3D architectural edge outlines (`THREE.EdgesGeometry`, 12 clean edges
 *       per module volume) in BLACK by default, turning BLUE strictly when exclusively inside!
 */

import * as THREE from 'three';
import { CONFIG } from '../../config.js';
import { player, bike } from '../../state.js';
import { wrapAngle, groundAt } from '../../math.js';
import { dom } from '../../ui/hud.js';
import { getLoadedPool } from '../interiors/runtime/pool.js';
import { holodeck } from '../holodeck/holodeckState.js';

const PLAYER_BODY_R = 0.45;
const PLAYER_BODY_H = 1.65;

const LINE_MAT_BLACK = new THREE.LineBasicMaterial({ color: 0x000000 });
const LINE_MAT_BLUE  = new THREE.LineBasicMaterial({ color: 0x2563eb });
LINE_MAT_BLACK.userData.shared = true;
LINE_MAT_BLUE.userData.shared = true;

let exploreEnabled = false;
let lastHudText = '';
let lastEditVisible = false;
let currentContext = null; // { mode: 'world'|'holodeck', entry, activeHouse, activeRoom }

// WeakMap<THREE.Object3D, { overlayGrp: THREE.Group, items: Array<{ vol, line }>, count: number }>
const outlineCache = new WeakMap();
const activeOverlays = new Set();

export function isModuleExploreEnabled() {
    return exploreEnabled;
}

export function getActiveModuleContext() {
    return currentContext;
}

function syncButtonAndHudVisibility() {
    if (dom.btnModuleExplore) {
        dom.btnModuleExplore.textContent = exploreEnabled ? 'Module Explore: ON' : 'Module Explore: OFF';
        dom.btnModuleExplore.classList.toggle('border-sky-400/70', exploreEnabled);
        dom.btnModuleExplore.classList.toggle('text-sky-200', exploreEnabled);
        dom.btnModuleExplore.classList.toggle('bg-sky-500/20', exploreEnabled);
        dom.btnModuleExplore.classList.toggle('border-slate-400/30', !exploreEnabled);
        dom.btnModuleExplore.classList.toggle('text-slate-200', !exploreEnabled);
    }
    if (dom.hudModuleRow) {
        dom.hudModuleRow.classList.toggle('hidden', !exploreEnabled);
    }
    if (!exploreEnabled) {
        for (const grp of activeOverlays) {
            grp.visible = false;
        }
        activeOverlays.clear();
        lastHudText = '';
    }
}

export function setModuleExploreEnabled(enabled) {
    exploreEnabled = Boolean(enabled);
    syncButtonAndHudVisibility();
    updateModuleExplorer();
}

export function toggleModuleExplore() {
    setModuleExploreEnabled(!exploreEnabled);
}

/**
 * Pure geometric membership tests enforcing the strict "inside ONE space without being in
 * two spaces at once" condition using the player's physical `0.45 m` horizontal radius.
 */
function touchesVolume(v, px, py, pz) {
    return (
        px + PLAYER_BODY_R > v.x0 && px - PLAYER_BODY_R < v.x1 &&
        pz + PLAYER_BODY_R > v.z0 && pz - PLAYER_BODY_R < v.z1 &&
        py + PLAYER_BODY_H > v.y0 && py < v.y1
    );
}

function fullyInsideVolume(v, px, py, pz) {
    return (
        px - PLAYER_BODY_R >= v.x0 && px + PLAYER_BODY_R <= v.x1 &&
        pz - PLAYER_BODY_R >= v.z0 && pz + PLAYER_BODY_R <= v.z1 &&
        py >= v.y0 - 0.15 && py + PLAYER_BODY_H <= v.y1 + 0.15
    );
}

/**
 * Evaluate which modules are exclusively occupied at local coordinates `(px, py, pz)`.
 * A module at tier `house` or `room` is active ONLY when:
 *   1. The player's body touches strictly 1 module in that tier (never two spaces at once!), AND
 *   2. The player's full `0.45 m` body footprint is inside that module (not straddling a doorway/edge!).
 */
export function evaluateExclusiveModules(volumes, px, py, pz) {
    const activeIds = new Set();
    let activeHouse = null;
    let activeRoom = null;

    const touchedHouses = [];
    const touchedRooms = [];
    for (let i = 0; i < volumes.length; i++) {
        const v = volumes[i];
        if (!touchesVolume(v, px, py, pz)) continue;
        if (v.tier === 'house') touchedHouses.push(v);
        else touchedRooms.push(v);
    }

    if (touchedHouses.length === 1 && fullyInsideVolume(touchedHouses[0], px, py, pz)) {
        activeHouse = touchedHouses[0];
        activeIds.add(activeHouse.key);
    }
    if (touchedRooms.length === 1 && fullyInsideVolume(touchedRooms[0], px, py, pz)) {
        activeRoom = touchedRooms[0];
        activeIds.add(activeRoom.key);
    }

    return { activeIds, activeHouse, activeRoom, touchedHouses, touchedRooms };
}

function ensureOverlayForHost(hostGroup, volumes) {
    let rec = outlineCache.get(hostGroup);
    if (rec && rec.count === volumes.length) return rec;

    if (rec && rec.overlayGrp && rec.overlayGrp.parent) {
        rec.overlayGrp.parent.remove(rec.overlayGrp);
        for (let i = 0; i < rec.items.length; i++) {
            rec.items[i].line.geometry.dispose();
        }
    }

    const overlayGrp = new THREE.Group();
    overlayGrp.name = 'ModuleExploreOutlines';
    const items = [];

    for (let i = 0; i < volumes.length; i++) {
        const v = volumes[i];
        const pad = v.tier === 'house' ? 0.06 : -0.035;
        const w = Math.max(0.10, (v.x1 - v.x0) + pad * 2);
        const h = Math.max(0.10, (v.y1 - v.y0) + pad * 2);
        const d = Math.max(0.10, (v.z1 - v.z0) + pad * 2);

        const boxGeo = new THREE.BoxGeometry(w, h, d);
        const edgeGeo = new THREE.EdgesGeometry(boxGeo);
        boxGeo.dispose();

        const line = new THREE.LineSegments(edgeGeo, LINE_MAT_BLACK);
        line.position.set((v.x0 + v.x1) * 0.5, (v.y0 + v.y1) * 0.5, (v.z0 + v.z1) * 0.5);
        line.frustumCulled = false;
        line.renderOrder = 6;
        overlayGrp.add(line);
        items.push({ vol: v, line });
    }

    hostGroup.add(overlayGrp);
    rec = { overlayGrp, items, count: volumes.length };
    outlineCache.set(hostGroup, rec);
    return rec;
}

function formatHudLabel(activeHouse, activeRoom) {
    if (activeHouse && activeRoom) return `${activeHouse.label} › ${activeRoom.label}`;
    if (activeRoom) return activeRoom.label;
    if (activeHouse) return activeHouse.label;
    return 'None';
}

/**
 * Per-frame update called from `main.js`:
 *  - Tracks exclusive module context for the `Edit Module` menu button.
 *  - When `Module Explore` is ON, updates black/blue 3D edge outlines & top-left `MODULE:` HUD.
 */
export function updateModuleExplorer() {
    if (exploreEnabled) {
        for (const grp of activeOverlays) grp.visible = false;
        activeOverlays.clear();
    }

    let bestHouse = null;
    let bestRoom = null;
    let bestEntry = null;
    let mode = holodeck.active ? 'holodeck' : 'world';

    if (holodeck.active && holodeck.stage && holodeck.stage.group) {
        const vols = holodeck.stage.moduleVolumes || [];
        if (vols.length > 0) {
            const hp = holodeck.player;
            const res = evaluateExclusiveModules(vols, hp.x, hp.y, hp.z);
            bestHouse = res.activeHouse;
            bestRoom = res.activeRoom;

            if (exploreEnabled) {
                const rec = ensureOverlayForHost(holodeck.stage.group, vols);
                rec.overlayGrp.visible = true;
                activeOverlays.add(rec.overlayGrp);
                for (let i = 0; i < rec.items.length; i++) {
                    const it = rec.items[i];
                    const wantMat = res.activeIds.has(it.vol.key) ? LINE_MAT_BLUE : LINE_MAT_BLACK;
                    if (it.line.material !== wantMat) it.line.material = wantMat;
                }
            }
        }
    } else {
        const pool = getLoadedPool();
        let hasAnyVols = false;
        for (const entry of pool.values()) {
            if (entry.moduleVolumes && entry.moduleVolumes.length && entry.cyl === player.cylinder) {
                hasAnyVols = true;
                break;
            }
        }

        if (hasAnyVols) {
            const gH = groundAt(player.theta, player.z);
            const playerWorldY = (bike.on ? Math.max(gH, -0.5) : gH) + player.h;

            for (const entry of pool.values()) {
                const vols = entry.moduleVolumes;
                if (!vols || !vols.length || entry.cyl !== player.cylinder || !entry.grp) continue;

                const t = entry.target;
                const pS = wrapAngle(player.theta - t.thv) * CONFIG.RADIUS;
                const dx = pS - t.originS;
                const dz = player.z - t.originZ;
                const rc = Math.cos(t.rot || 0);
                const rs = Math.sin(t.rot || 0);
                const lx = dx * rc + dz * rs;
                const lz = -dx * rs + dz * rc;
                const ly = playerWorldY - (t.baseH || 0);

                const res = evaluateExclusiveModules(vols, lx, ly, lz);
                if (!bestHouse && res.activeHouse) {
                    bestHouse = res.activeHouse;
                    bestEntry = entry;
                }
                if (!bestRoom && res.activeRoom) {
                    bestRoom = res.activeRoom;
                    bestEntry = entry;
                }

                if (exploreEnabled) {
                    const rec = ensureOverlayForHost(entry.grp, vols);
                    rec.overlayGrp.visible = true;
                    activeOverlays.add(rec.overlayGrp);
                    for (let i = 0; i < rec.items.length; i++) {
                        const it = rec.items[i];
                        const wantMat = res.activeIds.has(it.vol.key) ? LINE_MAT_BLUE : LINE_MAT_BLACK;
                        if (it.line.material !== wantMat) it.line.material = wantMat;
                    }
                }
            }
        }
    }

    currentContext = (bestHouse || bestRoom)
        ? { mode, entry: bestEntry, activeHouse: bestHouse, activeRoom: bestRoom }
        : null;

    // Show "Edit Module" in the menu ONLY when cleanly inside a Room/Space module
    // (House-level lot editing is handled diegetically via each house's front Mailbox!)
    const canEdit = Boolean(currentContext && bestRoom);
    if (dom.btnEditModule && canEdit !== lastEditVisible) {
        dom.btnEditModule.classList.toggle('hidden', !canEdit);
        lastEditVisible = canEdit;
    }

    if (exploreEnabled && dom.hudModule) {
        const hudText = formatHudLabel(bestHouse, bestRoom);
        if (hudText !== lastHudText) {
            dom.hudModule.textContent = hudText;
            lastHudText = hudText;
        }
    }
}
