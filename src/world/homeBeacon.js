/**
 * Toggleable Home Wayfinder Sky-Beacon & Live Compass Pill
 *
 * Works just like the Electric Semi GPS beacon, but dedicated to your residence:
 *  - Press [K] (or click the "Home Beacon" button in the HUD) to toggle ON / OFF.
 *  - 0 houses owned -> illuminates your Assigned Starter Apartment (building + unit number).
 *  - 1 house owned  -> illuminates your Owned House.
 *  - 2+ houses owned -> pressing [K] cycles House 1 -> House 2 -> ... -> OFF.
 *  - Automatically retargets whenever you buy or sell a house via `registerOwnershipListener`.
 */

import * as THREE from 'three';
import { CONFIG } from '../config.js';
import {
    world,
    player,
    home,
    uiState,
    bike,
    truck,
    forklift,
    yardDog,
    maglev
} from '../state.js';
import { wrapAngle } from '../math.js';
import { positionOnCylinder } from './assets.js';
import { getActiveHomeTargets, registerOwnershipListener } from './ownership.js';
import { dom, showToast } from '../ui/hud.js';

let beaconRoot = null;
let beaconParentCyl = null;
let entranceRing = null;
let entranceParentCyl = null;
let hudBtn = null;
let compassEl = null;
let initialized = false;

/**
 * Lazily construct the 3D Emerald-Teal Sky-Column Beacon & Front-Door Marker Ring.
 */
function ensureBeaconMeshes() {
    if (!beaconRoot) {
        const g = new THREE.Group();
        g.name = 'HomeWayfinderBeacon';

        // 1. Tall sky-piercing outer glow column (280 m tall — visible from kilometers across the valley!)
        const outerGeo = new THREE.CylinderGeometry(1.1, 4.6, 280, 16, 1, true);
        outerGeo.translate(0, 140, 0);
        const outerMat = new THREE.MeshBasicMaterial({
            color: 0x10b981,
            transparent: true,
            opacity: 0.22,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const outerCol = new THREE.Mesh(outerGeo, outerMat);

        // 2. Crisp bright inner core beam
        const innerGeo = new THREE.CylinderGeometry(0.32, 1.05, 280, 12, 1, true);
        innerGeo.translate(0, 140, 0);
        const innerMat = new THREE.MeshBasicMaterial({
            color: 0x5eead4,
            transparent: true,
            opacity: 0.42,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const innerCol = new THREE.Mesh(innerGeo, innerMat);

        // 3. Rooftop halo ring (elevated dynamically to building roof height)
        const roofRingGeo = new THREE.RingGeometry(4.2, 5.6, 28);
        roofRingGeo.rotateX(-Math.PI / 2);
        const roofRingMat = new THREE.MeshBasicMaterial({
            color: 0x34d399,
            transparent: true,
            opacity: 0.85,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const roofRing = new THREE.Mesh(roofRingGeo, roofRingMat);

        // 4. Floating rotating diamond landmark floating cleanly above the rooftop
        const diaMat = new THREE.MeshBasicMaterial({
            color: 0x34d399,
            transparent: true,
            opacity: 0.92
        });
        const dia = new THREE.Mesh(new THREE.OctahedronGeometry(2.6, 0), diaMat);

        g.add(outerCol, innerCol, roofRing, dia);
        g.visible = false;
        g.userData = { outerMat, innerMat, roofRing, roofRingMat, dia };
        beaconRoot = g;
    }

    if (!entranceRing) {
        const eg = new THREE.Group();
        eg.name = 'HomeEntranceHalo';

        const rGeo = new THREE.RingGeometry(1.15, 1.65, 24);
        rGeo.rotateX(-Math.PI / 2);
        const rMat = new THREE.MeshBasicMaterial({
            color: 0x34d399,
            transparent: true,
            opacity: 0.82,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const rMesh = new THREE.Mesh(rGeo, rMat);
        rMesh.position.y = 0.16;

        const cGeo = new THREE.ConeGeometry(0.45, 0.95, 4);
        cGeo.rotateX(Math.PI);
        const cMat = new THREE.MeshBasicMaterial({ color: 0x5eead4 });
        const cMesh = new THREE.Mesh(cGeo, cMat);
        cMesh.position.y = 3.2;

        eg.add(rMesh, cMesh);
        eg.visible = false;
        eg.userData = { rMat, cMesh };
        entranceRing = eg;
    }
}

function attachBeaconToCylinder(cylLetter) {
    ensureBeaconMeshes();
    const grp = cylLetter === 'B' ? world.cylBGroup : world.cylAGroup;
    if (!grp) return;

    if (beaconParentCyl !== grp) {
        if (beaconRoot.parent) beaconRoot.parent.remove(beaconRoot);
        grp.add(beaconRoot);
        beaconParentCyl = grp;
    }
    if (entranceParentCyl !== grp) {
        if (entranceRing.parent) entranceRing.parent.remove(entranceRing);
        grp.add(entranceRing);
        entranceParentCyl = grp;
    }
}

/**
 * Return the currently selected Home Target object (or null if beacon is OFF or no home exists).
 */
export function getSelectedHomeBeaconTarget() {
    if (!home.beaconActive) return null;
    const targets = getActiveHomeTargets();
    if (!targets.length) return null;
    const idx = Math.max(0, Math.min(targets.length - 1, home.beaconIndex || 0));
    home.beaconIndex = idx;
    return targets[idx];
}

/**
 * Inject the "Home Beacon (K)" button beside the existing Semi Beacons button and create
 * the sleek floating Home Compass Pill.
 */
export function initHomeBeaconUI() {
    if (initialized) return;
    initialized = true;

    // 1. Add a matching "Home Beacon: OFF (K)" button right beside the existing Beacons HUD button
    if (!hudBtn && dom.btnBeacons && dom.btnBeacons.parentElement) {
        hudBtn = document.createElement('button');
        hudBtn.id = 'btn-home-beacon';
        hudBtn.type = 'button';
        hudBtn.tabIndex = -1;
        hudBtn.className = dom.btnBeacons.className;
        hudBtn.textContent = 'Home Beacon: OFF (K)';
        hudBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleHomeBeacon();
        });
        dom.btnBeacons.insertAdjacentElement('afterend', hudBtn);
    }

    // 2. Compact floating Home Wayfinder Pill (visible only while Home Beacon is ON)
    if (!compassEl) {
        compassEl = document.createElement('div');
        compassEl.id = 'home-beacon-pill';
        compassEl.className =
            'fixed top-4 left-1/2 -translate-x-1/2 z-20 hidden items-center gap-2.5 hud-panel ' +
            'rounded-full px-3.5 py-1.5 border border-emerald-400/45 text-xs shadow-lg pointer-events-none';
        compassEl.innerHTML =
            '<span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0"></span>' +
            '<span id="hb-label" class="font-bold text-emerald-200 whitespace-nowrap">Home</span>' +
            '<span class="text-slate-500">&bull;</span>' +
            '<span id="hb-dir" class="mono font-bold text-sky-300 whitespace-nowrap">▲ 0 m</span>' +
            '<span id="hb-hint" class="text-[10px] text-slate-400 hidden sm:inline">[K]</span>';
        document.body.appendChild(compassEl);
    }

    // Keep Home Beacon synced whenever the player buys or sells a house
    registerOwnershipListener(() => {
        const targets = getActiveHomeTargets();
        if (!targets.length) {
            home.beaconActive = false;
            home.beaconIndex = 0;
        } else if (home.beaconIndex >= targets.length) {
            home.beaconIndex = 0;
        }
        syncHomeBeaconButton();
    });

    syncHomeBeaconButton();
}

function syncHomeBeaconButton() {
    if (!hudBtn) return;
    const tgt = getSelectedHomeBeaconTarget();
    if (!tgt) {
        hudBtn.textContent = 'Home Beacon: OFF (K)';
        hudBtn.classList.remove('border-emerald-400/60', 'text-emerald-200');
    } else {
        hudBtn.textContent = `Home Beacon: ${tgt.shortLabel} (K)`;
        hudBtn.classList.add('border-emerald-400/60', 'text-emerald-200');
    }
}

/**
 * Toggle or cycle the Home Wayfinder Beacon ([K] or HUD button).
 *  - OFF -> Home 1 -> (Home 2 if owned ...) -> OFF
 */
export function toggleHomeBeacon() {
    initHomeBeaconUI();
    const targets = getActiveHomeTargets();
    if (!targets.length) {
        home.beaconActive = false;
        syncHomeBeaconButton();
        showToast('No assigned apartment or owned house found');
        return;
    }

    if (!home.beaconActive) {
        home.beaconActive = true;
        home.beaconIndex = 0;
    } else if (home.beaconIndex + 1 < targets.length) {
        home.beaconIndex++;
    } else {
        home.beaconActive = false;
        home.beaconIndex = 0;
    }

    syncHomeBeaconButton();
    const tgt = getSelectedHomeBeaconTarget();
    if (tgt) {
        const multiHint = targets.length > 1
            ? ` (${home.beaconIndex + 1}/${targets.length} — press [K] to cycle or turn off)`
            : ' — press [K] to turn off';
        showToast(`Home Beacon ON: ${tgt.label}${multiHint}`);
    } else {
        showToast('Home Beacon: OFF');
    }
}

/**
 * Compute the player's current forward heading in tangent (s, z) space (cos = +s, sin = +z).
 */
function getCurrentPlayerHeading() {
    if (truck.active) return truck.head;
    if (forklift.active) return forklift.head;
    if (yardDog.active) return yardDog.head;
    if (bike.on) return bike.head;
    if (uiState.ride) return maglev.curHead;
    return Math.atan2(Math.cos(player.yaw), Math.sin(player.yaw));
}

/**
 * Per-frame Home Beacon 3D animation & live compass HUD update.
 */
export function updateHomeBeacon(timeSec) {
    const tgt = getSelectedHomeBeaconTarget();

    if (!tgt) {
        if (beaconRoot) beaconRoot.visible = false;
        if (entranceRing) entranceRing.visible = false;
        if (compassEl) {
            compassEl.classList.add('hidden');
            compassEl.classList.remove('flex');
        }
        return;
    }

    attachBeaconToCylinder(tgt.cyl);

    const sameCyl = tgt.cyl === player.cylinder;
    const show3D = !uiState.isExteriorView;
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 3.2);

    // 1. Update 3D Sky-Pillar, Floating Rooftop Diamond & Front-Door Welcome Ring
    if (beaconRoot) {
        beaconRoot.visible = show3D;
        if (show3D) {
            const roofH = (tgt.h || 12);
            const thCenter = tgt.thv + tgt.s / CONFIG.RADIUS;
            positionOnCylinder(beaconRoot, thCenter, tgt.z, tgt.baseH || 8.0, 0);

            const ud = beaconRoot.userData;
            ud.outerMat.opacity = 0.16 + 0.10 * pulse;
            ud.innerMat.opacity = 0.34 + 0.16 * pulse;
            ud.roofRing.position.y = roofH + 0.8;
            const ringScale = 0.94 + 0.14 * pulse;
            ud.roofRing.scale.set(ringScale, 1, ringScale);
            ud.roofRingMat.opacity = 0.62 + 0.28 * pulse;

            ud.dia.position.y = roofH + 13.5 + Math.sin(timeSec * 2.6) * 2.2;
            ud.dia.rotation.y = timeSec * 1.6;
        }
    }

    if (entranceRing) {
        const showDoorHalo = show3D && sameCyl && tgt.frontS != null && tgt.frontZ != null;
        entranceRing.visible = showDoorHalo;
        if (showDoorHalo) {
            const thFront = tgt.thv + tgt.frontS / CONFIG.RADIUS;
            positionOnCylinder(entranceRing, thFront, tgt.frontZ, tgt.baseH || 8.0, 0);
            const eud = entranceRing.userData;
            eud.rMat.opacity = 0.55 + 0.32 * pulse;
            eud.cMesh.position.y = 3.2 + Math.sin(timeSec * 4.0) * 0.35;
            eud.cMesh.rotation.y = timeSec * 2.2;
        }
    }

    // 2. Update Floating Home Compass Pill (hidden while Cursor Mode banner uses top-center)
    if (compassEl) {
        const showPill = !uiState.isExteriorView && !uiState.cursorMode;
        if (!showPill) {
            compassEl.classList.add('hidden');
            compassEl.classList.remove('flex');
            return;
        }
        compassEl.classList.remove('hidden');
        compassEl.classList.add('flex');

        const lbEl = compassEl.querySelector('#hb-label');
        const dirEl = compassEl.querySelector('#hb-dir');

        if (lbEl) lbEl.textContent = tgt.label;
        if (dirEl) {
            if (!sameCyl) {
                dirEl.textContent = `Cross to Cyl ${tgt.cyl}`;
                dirEl.className = 'mono font-bold text-amber-300 whitespace-nowrap';
            } else {
                const targetTh = tgt.thv + (tgt.frontS != null ? tgt.frontS : tgt.s) / CONFIG.RADIUS;
                const targetZ = tgt.frontZ != null ? tgt.frontZ : tgt.z;
                const dS = wrapAngle(targetTh - player.theta) * CONFIG.RADIUS;
                const dZ = targetZ - player.z;
                const dist = Math.hypot(dS, dZ);
                const head = getCurrentPlayerHeading();
                const brg = wrapAngle(Math.atan2(dZ, dS) - head);
                const arrow = dist < 14
                    ? '★'
                    : Math.abs(brg) < 0.45
                        ? '▲'
                        : Math.abs(brg) > 2.65
                            ? '▼'
                            : brg > 0
                                ? '▶'
                                : '◀';
                const distText = dist >= 1000
                    ? `${(dist / 1000).toFixed(2)} km`
                    : `${Math.round(dist)} m`;
                dirEl.textContent = dist < 14 ? `★ Arrived (${Math.round(dist)} m)` : `${arrow} ${distText}`;
                dirEl.className = 'mono font-bold whitespace-nowrap ' + (dist < 14 ? 'text-emerald-300' : 'text-sky-300');
            }
        }
    }
}