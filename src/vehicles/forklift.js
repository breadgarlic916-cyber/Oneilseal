/**
 * Drivable Electric Counterbalance Forklift & Live Warehouse Work Order Engine
 *
 * 3D mesh, pulsing target beacon, and HUD markup live in `./forkliftMesh.js`.
 * Shared trailer pallet coordinates live in `../logistics/dcMeshes.js`.
 */

import * as THREE from 'three';
import { CONFIG, SPEED_MODES } from '../config.js';
import {
    player,
    keys,
    bike,
    truck,
    forklift,
    uiState,
    economy,
    activeCylGroup
} from '../state.js';
import { wrapAngle, groundAt } from '../math.js';
import { positionOnCylinder } from '../world/assets.js';
import { isBlocked3D, getSupportHeight } from '../world/collision.js';
import {
    getDCOps,
    advanceDockPallet,
    createFreightPalletMesh
} from '../logistics/dcOps.js';
import { getTrailerPalletSlot } from '../logistics/dcMeshes.js';
import {
    FORK_MIN_Y,
    FORK_MAX_Y,
    createForkliftMesh,
    createForkliftTargetMarker,
    createForkliftHud
} from './forkliftMesh.js';
import { dom, showToast, updateEconomyHud } from '../ui/hud.js';

export { createForkliftMesh };

const FORK_SPEED = 1.45; // m/s hydraulic mast speed
const MAX_FWD_SPEED = 6.8;  // ~15 mph nimble warehouse top speed
const MAX_REV_SPEED = -4.2;

// Dynamic parked forklifts & placed pallets per DC (keyed by dc.id)
const dcForkliftFleet = new Map();
let hudEl = null;
let targetMarker = null;
let targetMarkerParent = null;

/**
 * Ensure the pulsing 3D target beacon ring exists inside the active cylinder.
 */
function ensureTargetMarker() {
    if (!targetMarker) {
        targetMarker = createForkliftTargetMarker();
    }
    const grp = activeCylGroup();
    if (targetMarkerParent !== grp) {
        if (targetMarker.parent) targetMarker.parent.remove(targetMarker);
        grp.add(targetMarker);
        targetMarkerParent = grp;
    }
    return targetMarker;
}

function ensureForkliftHud() {
    if (!hudEl) hudEl = createForkliftHud();
    return hudEl;
}

/**
 * Convert DC warehouse canonical coordinates `(ux, uz)` into cylinder world `(s, z)`.
 * Matches `buildDCWarehouseInterior()` (`origin = facToWorld(dc, 0, 53)`, `facing = -1`, `mirror = 1`).
 */
function whCanonicalToWorld(dc, ux, uz) {
    const cs = Math.cos(dc.head);
    const sn = Math.sin(dc.head);
    const facX = ux;
    const facZ = 53.0 - uz;
    return [dc.s + facX * cs - facZ * sn, dc.z + facX * sn + facZ * cs];
}

/**
 * Register the 2 live parked Electric Forklifts, open Rack Slots & Outbound Pick Staging
 * whenever a DC warehouse interior streams in.
 */
export function attachDCForklifts(dc, intGroup, { parkSpots, rackSlots, stagingSpots }) {
    detachDCForklifts(dc);

    const bH = dc.baseH || 3.0;
    const yDock = bH + 1.22;
    const cylGrp = activeCylGroup();

    const units = [];
    for (let i = 0; i < parkSpots.length; i++) {
        const sp = parkSpots[i];
        const [ws, wz] = whCanonicalToWorld(dc, sp.ux, sp.uz);
        const head = dc.head - Math.PI * 0.5; // faces warehouse dock doors (+uz = DC -Z)
        const mesh = createForkliftMesh();
        positionOnCylinder(mesh, dc.thv + ws / CONFIG.RADIUS, wz, yDock, head);
        cylGrp.add(mesh);
        units.push({
            id: `${dc.id}-FL-${i + 1}`,
            theta: dc.thv + ws / CONFIG.RADIUS,
            z: wz,
            elev: yDock,
            head,
            mesh
        });
    }

    const placedGroup = new THREE.Group();
    cylGrp.add(placedGroup);

    const stagingGroup = new THREE.Group();
    cylGrp.add(stagingGroup);

    // Pre-compute world coordinates for open rack slots & outbound staging spots
    const worldRacks = rackSlots.map(rs => {
        const [ws, wz] = whCanonicalToWorld(dc, rs.ux, rs.uz);
        return {
            ...rs,
            s: ws,
            z: wz,
            th: dc.thv + ws / CONFIG.RADIUS,
            elev: bH + rs.yRel,
            occupied: false
        };
    });

    const worldStaging = stagingSpots.map(st => {
        const [ws, wz] = whCanonicalToWorld(dc, st.ux, st.uz);
        return {
            ...st,
            s: ws,
            z: wz,
            th: dc.thv + ws / CONFIG.RADIUS,
            elev: yDock
        };
    });

    dcForkliftFleet.set(dc.id, {
        dc,
        intGroup,
        units,
        rackSlots: worldRacks,
        stagingSpots: worldStaging,
        placedGroup,
        stagingGroup,
        stagingPalletMesh: null
    });
}

/**
 * Clean up parked forklift meshes when a DC warehouse interior unloads (unless player is driving one!).
 */
export function detachDCForklifts(dc) {
    if (!dc) return;
    const entry = dcForkliftFleet.get(dc.id);
    if (!entry) return;
    for (let i = 0; i < entry.units.length; i++) {
        const u = entry.units[i];
        if (forklift.active && forklift.unit === u) continue;
        if (u.mesh && u.mesh.parent) u.mesh.parent.remove(u.mesh);
    }
    if (entry.placedGroup && entry.placedGroup.parent) entry.placedGroup.parent.remove(entry.placedGroup);
    if (entry.stagingGroup && entry.stagingGroup.parent) entry.stagingGroup.parent.remove(entry.stagingGroup);
    dcForkliftFleet.delete(dc.id);
}

/**
 * Find the nearest parked Electric Forklift within `maxDist` meters of the player.
 */
export function findNearbyForklift(maxDist = 4.2) {
    if (forklift.active || truck.active || bike.on || uiState.ride || uiState.isExteriorView) return null;
    const pElev = groundAt(player.theta, player.z) + player.h;
    let best = null;
    let bestD = maxDist;

    for (const entry of dcForkliftFleet.values()) {
        if (entry.dc.cyl !== player.cylinder) continue;
        for (let i = 0; i < entry.units.length; i++) {
            const u = entry.units[i];
            const dS = wrapAngle(player.theta - u.theta) * CONFIG.RADIUS;
            const dZ = player.z - u.z;
            const dY = Math.abs(pElev - u.elev);
            const dist = Math.hypot(dS, dZ);
            if (dist < bestD && dY < 2.2) {
                bestD = dist;
                best = { entry, unit: u };
            }
        }
    }
    return best;
}

/**
 * Clear any temporary outbound pickup pallet mesh in the staging lane.
 */
function clearStagingPalletVisual(entry) {
    if (!entry) return;
    if (entry.stagingPalletMesh && entry.stagingPalletMesh.parent) {
        entry.stagingPalletMesh.parent.remove(entry.stagingPalletMesh);
    }
    entry.stagingPalletMesh = null;
}

/**
 * Generate a live Forklift Work Order synced directly to the DC's active open docked trailers!
 */
export function assignNextForkliftOrder(skipDockIdx = -1) {
    const entry = forklift.fleetEntry;
    if (!entry) return null;
    const dc = entry.dc;
    const ops = getDCOps(dc);
    if (!ops) return null;

    clearStagingPalletVisual(entry);

    // Find active open docked trailers still needing pallets unloaded or loaded
    const activeDocks = [];
    for (let i = 0; i < ops.docks.length; i++) {
        const dk = ops.docks[i];
        if (!dk.trailerId || !dk.doorOpen) continue;
        const tr = ops.trailers.find(t => t.id === dk.trailerId);
        if (!tr || tr.state !== 'DOCK_WORKING') continue;
        if (tr.manifest.palletsDone >= tr.manifest.palletTarget) continue;
        activeDocks.push({ dk, tr });
    }

    if (!activeDocks.length) {
        forklift.order = null;
        return null;
    }

    // Allow cycling to a different dock when pressing [G]
    const pick = activeDocks.find(a => a.dk.idx !== skipDockIdx) || activeDocks[0];
    const { dk, tr } = pick;
    const bH = dc.baseH || 3.0;
    const yDock = bH + 1.22;

    // Exact world coordinates inside the open docked trailer:
    //  - INBOUND unload targets the CLOSEST remaining pallet right at the dock door first (`total - done - 1`)
    //  - OUTBOUND load places from the DEEPEST nose slot first (`done`), working back toward the dock door
    const totalPallets = Math.max(1, tr.manifest.palletTarget);
    const slotIdx = tr.direction === 'INBOUND'
        ? Math.max(0, totalPallets - tr.manifest.palletsDone - 1)
        : Math.min(totalPallets - 1, tr.manifest.palletsDone);
    const slot = getTrailerPalletSlot(slotIdx, totalPallets);
    const cs = Math.cos(dk.head);
    const sn = Math.sin(dk.head);
    const nx = -sn;
    const nz = cs;
    // Open trailer shell is rotated PI in warehouse space, so shell +X maps to (-nx, -nz)
    const trPalletS = dk.s + cs * (slot.alongZ + 0.16) - nx * slot.side;
    const trPalletZ = dk.z + sn * (slot.alongZ + 0.16) - nz * slot.side;
    const trPalletTh = dc.thv + trPalletS / CONFIG.RADIUS;

    if (tr.direction === 'INBOUND') {
        // Unload pallet from Inbound Docked Trailer -> Stack onto an open Rack Slot (Tier 0 or Tier 1)
        const freeRacks = entry.rackSlots.filter(r => !r.occupied);
        const rack = freeRacks.length
            ? freeRacks[Math.floor(Math.random() * freeRacks.length)]
            : entry.rackSlots[0];
        const tierLabel = rack.tier === 0 ? 'Floor Tier' : 'Upper Rack (Lift Mast)';
        const pay = rack.tier === 0 ? 150 : 210;

        forklift.order = {
            kind: 'UNLOAD',
            dockIdx: dk.idx,
            dockCode: dk.code,
            trailerId: tr.id,
            bolNumber: tr.manifest.bolNumber,
            cargoName: tr.manifest.cargoName,
            cargoColor: tr.manifest.cargoColor,
            pay,
            stage: 'PICKUP',
            pickup: {
                th: trPalletTh,
                z: trPalletZ,
                elev: yDock,
                label: `Unload ${dk.code} (${tr.id}) — ${tr.manifest.cargoName}`,
                sub: 'Drive into the open trailer, lower forks & press [E] to lift pallet'
            },
            dropoff: {
                th: rack.th,
                z: rack.z,
                elev: rack.elev,
                rack,
                label: `Putaway at Rack ${rack.code} (${tierLabel})`,
                sub: rack.tier > 0
                    ? 'Raise forks with [R] to ~2.8 m, align with Rack & press [E]'
                    : 'Align with highlighted Floor Rack Bay & press [E] to place'
            }
        };
    } else {
        // Outbound Load: Pick staged pallet from Outbound Staging Lane -> Drive into Open Outbound Trailer
        const stIdx = Math.min(entry.stagingSpots.length - 1, Math.max(0, dk.idx - 3));
        const stSpot = entry.stagingSpots[stIdx] || entry.stagingSpots[0];
        const pay = 180;

        // Spawn a real visible 3D pallet waiting in the outbound staging lane!
        const pm = createFreightPalletMesh(tr.manifest.cargoColor);
        positionOnCylinder(pm, stSpot.th, stSpot.z, yDock, dc.head);
        entry.stagingGroup.add(pm);
        entry.stagingPalletMesh = pm;

        forklift.order = {
            kind: 'LOAD',
            dockIdx: dk.idx,
            dockCode: dk.code,
            trailerId: tr.id,
            bolNumber: tr.manifest.bolNumber,
            cargoName: tr.manifest.cargoName,
            cargoColor: tr.manifest.cargoColor,
            pay,
            stage: 'PICKUP',
            pickup: {
                th: stSpot.th,
                z: stSpot.z,
                elev: yDock,
                label: `Pick Outbound Pallet (${stSpot.code}) — ${tr.manifest.cargoName}`,
                sub: 'Approach the staged pallet in the amber lane & press [E] to lift'
            },
            dropoff: {
                th: trPalletTh,
                z: trPalletZ,
                elev: yDock,
                rack: null,
                label: `Load into ${dk.code} (${tr.id}) — ${tr.manifest.bolNumber}`,
                sub: 'Drive across the dock plate into the open trailer & press [E] to drop'
            }
        };
    }

    return forklift.order;
}

/**
 * Enter or exit a Distribution Center Electric Forklift ([F]).
 * Returns true if the forklift handled the `[F]` press.
 */
export function handleForkliftKey() {
    if (uiState.isExteriorView || uiState.ride || bike.on || truck.active) return false;

    if (forklift.active) {
        if (Math.abs(forklift.speed) > 1.4) {
            showToast('Come to a stop (Space) before exiting the forklift');
            return true;
        }
        // Save parked pose back onto the fleet unit so it stays right where you parked it!
        if (forklift.unit) {
            forklift.unit.theta = forklift.theta;
            forklift.unit.z = forklift.z;
            forklift.unit.elev = forklift.elev;
            forklift.unit.head = forklift.head;
        }

        // Step player safely out to the left side of the forklift
        const leftS = -Math.sin(forklift.head) * 1.45;
        const leftZ = Math.cos(forklift.head) * 1.45;
        const exitTh = forklift.theta + leftS / CONFIG.RADIUS;
        const exitZ = forklift.z + leftZ;
        if (!isBlocked3D(exitTh, exitZ, forklift.elev, 0.42, 1.75)) {
            player.theta = exitTh;
            player.z = exitZ;
        } else {
            player.theta = forklift.theta;
            player.z = forklift.z;
        }
        const gAt = groundAt(player.theta, player.z);
        player.h = Math.max(0, forklift.elev - gAt);
        player.vh = 0;
        player.onGround = true;

        forklift.active = false;
        forklift.speed = 0;
        forklift.steer = 0;
        if (hudEl) hudEl.classList.add('hidden');
        if (targetMarker) targetMarker.visible = false;
        dom.hudSpeed.textContent = SPEED_MODES[uiState.speedModeIndex].speed + ' m/s';
        showToast('Exited Electric Forklift');
        return true;
    }

    const hit = findNearbyForklift(4.5);
    if (!hit) return false;

    const { entry, unit } = hit;
    forklift.active = true;
    forklift.fleetEntry = entry;
    forklift.unit = unit;
    forklift.mesh = unit.mesh;
    forklift.theta = unit.theta;
    forklift.z = unit.z;
    forklift.elev = unit.elev;
    forklift.head = unit.head;
    forklift.speed = 0;
    forklift.steer = 0;
    forklift.forkY = FORK_MIN_Y;
    forklift.camYaw = 0;
    forklift.chasePitch = 0.34;
    forklift.cabPitch = -0.06;

    ensureForkliftHud().classList.remove('hidden');
    if (!forklift.order) {
        assignNextForkliftOrder();
    }
    showToast('Electric Forklift active! [W/A/S/D] Drive • [R/Q] Forks • [E] Grab/Drop • [T] Cam');
    return true;
}

export function toggleForkliftCam() {
    if (!forklift.active) return;
    forklift.cabView = !forklift.cabView;
    forklift.camYaw = 0;
    dom.reticle.style.display =
        uiState.isPointerLocked && !uiState.isExteriorView && forklift.cabView ? 'block' : 'none';
    showToast(forklift.cabView ? 'Forklift Camera: Operator Seat View' : 'Forklift Camera: 3rd-Person Chase View');
}

/**
 * Handle `[E]` while driving the forklift: Pick up a pallet onto the forks or place a carried pallet!
 */
export function handleForkliftAction() {
    if (!forklift.active) return false;
    const ord = forklift.order;
    if (!ord) {
        const next = assignNextForkliftOrder();
        if (!next) showToast('No open dock trailers right now — Clerk is checking in the next trailer!');
        return true;
    }

    // Compute exact world position of the forklift's fork tips (+1.75 m ahead of forklift center)
    const tipS = Math.cos(forklift.head) * 1.75;
    const tipZ = Math.sin(forklift.head) * 1.75;
    const tipTh = forklift.theta + tipS / CONFIG.RADIUS;
    const tipWz = forklift.z + tipZ;
    const tipAbsY = forklift.elev + forklift.forkY;

    if (!forklift.carriedPallet) {
        const pk = ord.pickup;
        const dS = wrapAngle(tipTh - pk.th) * CONFIG.RADIUS;
        const dZ = tipWz - pk.z;
        const horizDist = Math.hypot(dS, dZ);
        const vertDist = Math.abs(tipAbsY - pk.elev);

        if (horizDist > 3.1) {
            showToast(`Pull forks closer to pickup pallet (${horizDist.toFixed(1)} m away)`);
            return true;
        }
        if (vertDist > 0.95) {
            showToast('Lower forks with [Q] to slide cleanly under the pallet!');
            return true;
        }

        // Lift pallet onto the forklift carriage!
        const holder = forklift.mesh.userData.palletHolder;
        while (holder.children.length) holder.remove(holder.children[0]);
        const pMesh = createFreightPalletMesh(ord.cargoColor);
        holder.add(pMesh);
        forklift.carriedPallet = {
            cargoName: ord.cargoName,
            cargoColor: ord.cargoColor,
            mesh: pMesh
        };
        if (ord.kind === 'LOAD') {
            clearStagingPalletVisual(forklift.fleetEntry);
        }
        ord.stage = 'DROPOFF';
        // Gently bump forks slightly off the floor for clean transport clearance
        forklift.forkY = Math.max(forklift.forkY, 0.28);
        showToast(`Lifted ${ord.cargoName}! Deliver to ${ord.dropoff.label}`);
        return true;
    }

    // Carrying a pallet -> check alignment with drop-off target (Rack Slot or Outbound Trailer)
    const dp = ord.dropoff;
    const dS = wrapAngle(tipTh - dp.th) * CONFIG.RADIUS;
    const dZ = tipWz - dp.z;
    const horizDist = Math.hypot(dS, dZ);
    const vertDist = Math.abs(tipAbsY - dp.elev);

    if (horizDist > 3.3) {
        showToast(`Move closer to drop-off zone (${horizDist.toFixed(1)} m away)`);
        return true;
    }
    if (vertDist > 0.95) {
        if (tipAbsY < dp.elev) showToast(`Raise forks higher with [R] (target ${(dp.elev - forklift.elev).toFixed(1)} m)`);
        else showToast(`Lower forks with [Q] (target ${(dp.elev - forklift.elev).toFixed(1)} m)`);
        return true;
    }

    // Place pallet cleanly!
    const holder = forklift.mesh.userData.palletHolder;
    while (holder.children.length) holder.remove(holder.children[0]);
    forklift.carriedPallet = null;

    const entry = forklift.fleetEntry;
    if (ord.kind === 'UNLOAD' && dp.rack && entry && entry.placedGroup) {
        dp.rack.occupied = true;
        const placed = createFreightPalletMesh(ord.cargoColor);
        positionOnCylinder(placed, dp.th, dp.z, dp.elev, entry.dc.head);
        entry.placedGroup.add(placed);
    }

    // Advance live BOL pallet count on the docked trailer & award Aero!
    const ops = getDCOps(entry.dc);
    if (ops) {
        const advanced = advanceDockPallet(ops, ord.dockIdx, ord.pay);
        if (!advanced) {
            economy.aero += ord.pay;
            updateEconomyHud();
        }
    } else {
        economy.aero += ord.pay;
        updateEconomyHud();
    }
    economy.loadsCompleted++;
    updateEconomyHud();

    showToast(`Pallet complete! Earned +${ord.pay} Aero (${ord.bolNumber})`);
    assignNextForkliftOrder();
    return true;
}

/**
 * Cycle to a different active warehouse forklift order ([G]).
 */
export function cycleForkliftOrder() {
    if (!forklift.active) return false;
    if (forklift.carriedPallet) {
        showToast('Drop your current pallet before switching work orders');
        return true;
    }
    const skip = forklift.order ? forklift.order.dockIdx : -1;
    const next = assignNextForkliftOrder(skip);
    if (next) showToast(`Switched Order: ${next.pickup.label}`);
    else showToast('Waiting for next trailer to spot at a dock...');
    return true;
}

/**
 * Per-frame forklift physics, hydraulic mast animation, target beacon & HUD update.
 */
export function updateForklift(dt) {
    const nowSec = performance.now() * 0.001;
    const strobeOn = Math.sin(nowSec * 9.0) > 0.15;

    if (!forklift.active) {
        if (targetMarker) targetMarker.visible = false;
        return;
    }

    // Auto-pick up a newly docked trailer's order if idle
    if (!forklift.order && !forklift.carriedPallet) {
        assignNextForkliftOrder();
    }

    // 1. Electric Forklift Throttle & Regenerative Braking
    const brake = keys['Space'];
    if (brake) {
        const dec = 16.0 * dt;
        if (Math.abs(forklift.speed) <= dec) forklift.speed = 0;
        else forklift.speed -= Math.sign(forklift.speed) * dec;
    } else if (keys['KeyW']) {
        forklift.speed = Math.min(MAX_FWD_SPEED, forklift.speed + 5.8 * dt);
    } else if (keys['KeyS']) {
        if (forklift.speed > 0.25) forklift.speed = Math.max(0, forklift.speed - 11.5 * dt);
        else forklift.speed = Math.max(MAX_REV_SPEED, forklift.speed - 4.4 * dt);
    } else {
        const drag = 5.5 * dt;
        if (Math.abs(forklift.speed) <= drag) forklift.speed = 0;
        else forklift.speed -= Math.sign(forklift.speed) * drag;
    }

    // 2. Nimble Rear-Wheel Counterbalance Steering (tight pivot for narrow rack aisles & 53-ft trailers!)
    const steerIn = (keys['KeyD'] ? 1 : 0) - (keys['KeyA'] ? 1 : 0);
    const maxLock = 0.82;
    if (steerIn !== 0) {
        forklift.steer = Math.max(-maxLock, Math.min(maxLock, forklift.steer + steerIn * 3.0 * dt));
    } else {
        const rec = 4.2 * dt;
        if (Math.abs(forklift.steer) <= rec) forklift.steer = 0;
        else forklift.steer -= Math.sign(forklift.steer) * rec;
    }

    const wheelbase = 1.95;
    const angVel = (forklift.speed / wheelbase) * Math.tan(forklift.steer);
    forklift.head += angVel * dt;

    // 3. Hydraulic Mast / Fork Height Controls ([R] Raise, [Q] Lower)
    const liftIn = (keys['KeyR'] ? 1 : 0) - (keys['KeyQ'] ? 1 : 0);
    if (liftIn !== 0) {
        forklift.forkY = Math.max(FORK_MIN_Y, Math.min(FORK_MAX_Y, forklift.forkY + liftIn * FORK_SPEED * dt));
    }

    // 4. Advance position with smooth sliding collision (pad = 0.66 fits cleanly inside 2.48 m trailer!)
    const ds = Math.cos(forklift.head) * forklift.speed * dt;
    const dz = Math.sin(forklift.head) * forklift.speed * dt;
    const nt = forklift.theta + ds / CONFIG.RADIUS;
    const nz = forklift.z + dz;

    if (!isBlocked3D(nt, nz, forklift.elev, 0.66, 2.35)) {
        forklift.theta = nt;
        forklift.z = nz;
    } else if (!isBlocked3D(forklift.theta, nz, forklift.elev, 0.66, 2.35)) {
        forklift.z = nz;
        forklift.speed *= 0.35;
    } else if (!isBlocked3D(nt, forklift.z, forklift.elev, 0.66, 2.35)) {
        forklift.theta = nt;
        forklift.speed *= 0.35;
    } else {
        forklift.speed *= -0.15;
    }

    // Follow warehouse floor, open docked trailer beds, and concrete ramps smoothly
    const supH = getSupportHeight(forklift.theta, forklift.z, forklift.elev + 0.5, 0.64);
    forklift.elev = supH;

    // Keep player coords synced to forklift for streaming, weather occlusion & HUD
    player.theta = forklift.theta;
    player.z = forklift.z;
    const gAt = groundAt(forklift.theta, forklift.z);
    player.h = Math.max(0, forklift.elev - gAt);

    // 5. Update Forklift 3D Mesh, Telescoping Mast, Steering Wheel & Strobe
    if (forklift.mesh) {
        positionOnCylinder(forklift.mesh, forklift.theta, forklift.z, forklift.elev, forklift.head);
        const ud = forklift.mesh.userData;
        if (ud.carriage) ud.carriage.position.y = forklift.forkY;
        if (ud.innerMast) ud.innerMast.position.y = Math.max(0, forklift.forkY - 1.55);
        if (ud.steerGrp) ud.steerGrp.rotation.z = -forklift.steer * 2.8;
        if (ud.strobe) ud.strobe.visible = strobeOn;
    }

    // 6. Update Pulsing 3D Target Marker & Forklift HUD
    const ord = forklift.order;
    const marker = ensureTargetMarker();
    const flTitle = document.getElementById('fl-title');
    const flPay = document.getElementById('fl-pay');
    const flStep = document.getElementById('fl-step');
    const flSub = document.getElementById('fl-sub');
    const flDir = document.getElementById('fl-dir');
    const flCargo = document.getElementById('fl-cargo');
    const flSpd = document.getElementById('fl-spd');
    const flMast = document.getElementById('fl-mast');
    const flMastBar = document.getElementById('fl-mast-bar');

    const mph = Math.abs(forklift.speed) * 2.23694;
    if (flSpd) flSpd.textContent = `${mph.toFixed(0)} mph`;
    dom.hudSpeed.textContent = `${mph.toFixed(0)} mph`;
    if (flMast) flMast.textContent = `${forklift.forkY.toFixed(1)} m`;
    if (flMastBar) {
        const pct = Math.round(((forklift.forkY - FORK_MIN_Y) / (FORK_MAX_Y - FORK_MIN_Y)) * 100);
        flMastBar.style.width = `${pct}%`;
    }
    if (flCargo) {
        flCargo.textContent = forklift.carriedPallet
            ? `Load: ${forklift.carriedPallet.cargoName}`
            : 'Empty Forks';
        flCargo.className = 'text-[10px] uppercase ' + (forklift.carriedPallet ? 'text-emerald-300' : 'text-slate-400');
    }

    if (ord) {
        const activeStep = ord.stage === 'PICKUP' ? ord.pickup : ord.dropoff;
        const colHex = ord.stage === 'PICKUP'
            ? (ord.kind === 'UNLOAD' ? 0x38bdf8 : 0xf59e0b)
            : 0x34d399;

        marker.visible = true;
        positionOnCylinder(marker, activeStep.th, activeStep.z, activeStep.elev, 0);
        marker.userData.ringMat.color.setHex(colHex);
        marker.userData.beamMat.color.setHex(colHex);
        marker.userData.arrowMat.color.setHex(colHex);
        marker.userData.arrow.position.y = 2.4 + Math.sin(nowSec * 4.5) * 0.32;
        marker.userData.arrow.rotation.y = nowSec * 2.4;

        if (flTitle) flTitle.textContent = `${ord.kind === 'UNLOAD' ? 'Inbound Unload' : 'Outbound Load'} • ${ord.bolNumber}`;
        if (flPay) flPay.textContent = `+${ord.pay} Aero`;
        if (flStep) flStep.textContent = activeStep.label;
        if (flSub) flSub.textContent = activeStep.sub;

        const dS = wrapAngle(activeStep.th - forklift.theta) * CONFIG.RADIUS;
        const dZ = activeStep.z - forklift.z;
        const dist = Math.hypot(dS, dZ);
        const brg = wrapAngle(Math.atan2(dZ, dS) - forklift.head);
        const arrow = Math.abs(brg) < 0.45 ? '▲' : Math.abs(brg) > 2.65 ? '▼' : brg > 0 ? '▶' : '◀';
        if (flDir) flDir.textContent = `${arrow} ${Math.round(dist)} m`;
    } else {
        marker.visible = false;
        if (flTitle) flTitle.textContent = 'Electric Forklift Standby';
        if (flPay) flPay.textContent = '';
        if (flStep) flStep.textContent = 'Waiting for Clerk to spot next trailer at a dock...';
        if (flSub) flSub.textContent = 'Check the Shipping & Receiving Office or press [G]';
        if (flDir) flDir.textContent = '—';
    }
}

/**
 * Position camera in 1st-Person Forklift Operator View or smooth 3rd-Person Chase View.
 */
export function updateForkliftCamera(camera, activeGroup) {
    const worldTheta = forklift.theta + activeGroup.rotation.z;
    const baseR = CONFIG.RADIUS - forklift.elev;
    const basePos = new THREE.Vector3(
        activeGroup.position.x + Math.sin(worldTheta) * baseR,
        activeGroup.position.y - Math.cos(worldTheta) * baseR,
        forklift.z
    );

    const upVec = new THREE.Vector3(-Math.sin(worldTheta), Math.cos(worldTheta), 0).normalize();
    const sAxis = new THREE.Vector3(Math.cos(worldTheta), Math.sin(worldTheta), 0).normalize();
    const zAxis = new THREE.Vector3(0, 0, 1);

    const fFwd = new THREE.Vector3()
        .addScaledVector(sAxis, Math.cos(forklift.head))
        .addScaledVector(zAxis, Math.sin(forklift.head))
        .normalize();

    const viewHead = forklift.head + forklift.camYaw;
    const viewFwd = new THREE.Vector3()
        .addScaledVector(sAxis, Math.cos(viewHead))
        .addScaledVector(zAxis, Math.sin(viewHead))
        .normalize();

    camera.up.copy(upVec);

    if (forklift.cabView) {
        // Seated operator eye inside the open ROPS cage looking right past the hydraulic mast
        const eyePos = basePos.clone()
            .addScaledVector(fFwd, -0.25)
            .addScaledVector(upVec, 1.88);
        const lookDir = new THREE.Vector3()
            .addScaledVector(viewFwd, Math.cos(forklift.cabPitch))
            .addScaledVector(upVec, Math.sin(forklift.cabPitch))
            .normalize();
        camera.position.copy(eyePos);
        camera.lookAt(eyePos.x + lookDir.x * 50, eyePos.y + lookDir.y * 50, eyePos.z + lookDir.z * 50);
    } else {
        // Compact warehouse-friendly chase view (close enough to stay inside aisles & trailer doors!)
        const pivot = basePos.clone().addScaledVector(upVec, 1.85);
        const dist = 5.4;
        const camPos = pivot.clone()
            .addScaledVector(viewFwd, -dist * Math.cos(forklift.chasePitch))
            .addScaledVector(upVec, dist * Math.sin(forklift.chasePitch));
        const lookTarget = pivot.clone().addScaledVector(fFwd, 1.8);
        camera.position.copy(camPos);
        camera.lookAt(lookTarget);
    }
}