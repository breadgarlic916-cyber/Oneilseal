/**
 * File: src/vehicles/yardDog.js
 * Distribution Center Electric Yard Dogs (Terminal Tractors) — Fleet Coordinator & Player Controls
 *
 * Delegates NPC waypoint AI & state machine to `./yardDogAI.js` and HUD/3D beacon visuals to
 * `./yardDogHud.js`, while owning fleet attach/detach, player driving physics, articulated
 * 53-ft trailer hitching/uncoupling, and spotting/chase cameras.
 */

import * as THREE from 'three';
import { CONFIG, SPEED_MODES } from '../config.js';
import {
    player,
    keys,
    bike,
    truck,
    forklift,
    yardDog,
    uiState
} from '../state.js';
import { wrapAngle, groundAt } from '../math.js';
import { positionOnCylinder } from '../world/assets.js';
import { isBlocked3D, getSupportHeight } from '../world/collision.js';
import {
    getDCOps,
    createYardDogMesh,
    getOpenYardMoves,
    claimYardMove,
    releaseYardMove,
    pickupYardTrailer,
    finishYardMove,
    getDCExtTrailerMesh,
    setYardDogStatusProvider
} from '../logistics/dcOps.js';
import { dom, showToast } from '../ui/hud.js';
import {
    HITCH_OFFSET,
    dcLocalToCyl,
    cylToDcLocal,
    getMoveEndpoints,
    stepNpcYardDog
} from './yardDogAI.js';
import {
    showYdHud,
    hideYdHudAndBeacon,
    hideYdBeaconOnly,
    updateYdBeaconAndHud
} from './yardDogHud.js';

const YD_MAX_FWD = 13.5;
const YD_MAX_REV = -6.8;
const YD_WHEELBASE = 3.15;
const TRAILER_AXLE_LEN = 12.6;
const UNCOUPLE_CLEAR_DIST = 4.9;

const dcYardFleet = new Map();

/**
 * Attach 3 live Electric Yard Dogs (2 Autonomous NPC + 1 Player-ready) to a streamed DC.
 */
export function attachDCYardDogs(dc, extGroup) {
    detachDCYardDogs(dc);

    const bH = dc.baseH || 3.0;
    const specs = [
        { code: 'YD-1', role: 'NPC', homeLx: -62, homeLz: -61.5, accent: '#f59e0b' },
        { code: 'YD-2', role: 'NPC', homeLx: -54, homeLz: -61.5, accent: '#0ea5e9' },
        { code: 'YD-3', role: 'PLAYER', homeLx: -46, homeLz: -61.5, accent: '#f59e0b' }
    ];

    const units = [];
    for (let i = 0; i < specs.length; i++) {
        const sp = specs[i];
        const mesh = createYardDogMesh(sp.accent);
        const startPos = dcLocalToCyl(dc, sp.homeLx, sp.homeLz, Math.PI * 0.5);
        positionOnCylinder(mesh, startPos.th, startPos.z, bH + 0.20, startPos.head);
        extGroup.add(mesh);

        units.push({
            id: `${dc.id}-${sp.code}`,
            code: sp.code,
            role: sp.role,
            homeLx: sp.homeLx,
            homeLz: sp.homeLz,
            lx: sp.homeLx,
            lz: sp.homeLz,
            localHead: Math.PI * 0.5,
            theta: startPos.th,
            z: startPos.z,
            elev: bH + 0.20,
            head: startPos.head,
            mesh,
            aiState: 'IDLE',
            aiTimer: 0,
            aiTrId: null,
            aiMove: null,
            aiWaypoints: [],
            aiWpIdx: 0,
            aiTrailerHead: Math.PI * 0.5,
            statusText: sp.role === 'PLAYER' ? 'Available on Apron [F]' : 'Standby on Apron'
        });
    }

    dcYardFleet.set(dc.id, { dc, extGroup, units });
}

/**
 * Clean up Yard Dog meshes when a DC streams out.
 */
export function detachDCYardDogs(dc) {
    if (!dc) return;
    const entry = dcYardFleet.get(dc.id);
    if (!entry) return;
    for (let i = 0; i < entry.units.length; i++) {
        const u = entry.units[i];
        if (yardDog.active && yardDog.unit === u) {
            exitYardDogImmediate();
        }
        if (u.mesh && u.mesh.parent) u.mesh.parent.remove(u.mesh);
    }
    dcYardFleet.delete(dc.id);
}

/**
 * Find the nearest idle/parked Yard Dog within `maxDist` meters so the player can hop in with [F].
 */
export function findNearbyYardDog(maxDist = 5.0) {
    if (yardDog.active || forklift.active || truck.active || bike.on || uiState.ride || uiState.isExteriorView) {
        return null;
    }
    const pElev = groundAt(player.theta, player.z) + player.h;
    let best = null;
    let bestD = maxDist;

    for (const entry of dcYardFleet.values()) {
        if (entry.dc.cyl !== player.cylinder) continue;
        for (let i = 0; i < entry.units.length; i++) {
            const u = entry.units[i];
            if (u.role === 'NPC' && u.aiState !== 'IDLE') continue;
            const dS = wrapAngle(player.theta - u.theta) * CONFIG.RADIUS;
            const dZ = player.z - u.z;
            const dY = Math.abs(pElev - u.elev);
            const dist = Math.hypot(dS, dZ);
            if (dist < bestD && dY < 2.5) {
                bestD = dist;
                best = { entry, unit: u };
            }
        }
    }
    return best;
}

/**
 * Claim the next open YMS yard move order for the Player Yard Dog.
 */
export function claimNextPlayerYardOrder(skipTrId = null) {
    if (!yardDog.active || !yardDog.fleetEntry) return null;
    if (yardDog.trailer) {
        showToast('Drop your current trailer first ([H]/[E]) before claiming a new move');
        return yardDog.order;
    }

    const dc = yardDog.fleetEntry.dc;
    const ops = getDCOps(dc);
    if (!ops) return null;

    if (yardDog.order) {
        releaseYardMove(ops, yardDog.order.trId, 'PLAYER');
        yardDog.order = null;
    }

    const open = getOpenYardMoves(ops);
    if (!open.length) return null;

    const tr = open.find(t => t.id !== skipTrId) || open[0];
    const ep = getMoveEndpoints(dc, ops, tr);
    if (!ep) return null;

    if (!claimYardMove(ops, tr.id, 'PLAYER')) return null;

    const pk = dcLocalToCyl(dc, ep.pickupLx, ep.pickupLz, ep.pickupHead);
    const dp = dcLocalToCyl(dc, ep.dropLx, ep.dropLz, ep.dropHead);

    yardDog.order = {
        trId: tr.id,
        bolNumber: tr.manifest.bolNumber,
        cargoName: tr.manifest.cargoName,
        kind: ep.kind,
        fromCode: ep.fromCode,
        toCode: ep.toCode,
        targetStallIdx: ep.targetStallIdx != null ? ep.targetStallIdx : -1,
        pay: ep.pay,
        stage: 'PICKUP',
        pickup: {
            th: pk.th, z: pk.z, head: pk.head,
            label: `${ep.kind === 'SPOT' ? 'Spot' : 'Pull'} ${tr.id}: Hook at ${ep.fromCode}`,
            sub: `Back up to ${tr.id} (${tr.manifest.bolNumber}) & press [H] or [E] to hitch`
        },
        dropoff: {
            th: dp.th, z: dp.z, head: dp.head,
            label: ep.kind === 'SPOT'
                ? `Spot ${tr.id} into Dock ${ep.toCode}`
                : `Park ${tr.id} in Yard Stall ${ep.toCode}`,
            sub: ep.kind === 'SPOT'
                ? `Back trailer flush into ${ep.toCode} & press [H] or [E] to drop`
                : `Spot trailer inside ${ep.toCode} & press [H] or [E] to drop`
        }
    };

    if (yardDog.unit) {
        yardDog.unit.statusText = `PLAYER: ${ep.kind} ${tr.id} (${ep.fromCode} -> ${ep.toCode})`;
    }
    return yardDog.order;
}

function exitYardDogImmediate() {
    if (!yardDog.active) return;
    const entry = yardDog.fleetEntry;
    if (entry && yardDog.order) {
        const ops = getDCOps(entry.dc);
        if (ops && !yardDog.trailer) {
            releaseYardMove(ops, yardDog.order.trId, 'PLAYER');
        }
    }
    if (yardDog.mesh && yardDog.mesh.userData) {
        if (yardDog.mesh.userData.cabExterior) yardDog.mesh.userData.cabExterior.visible = true;
        if (yardDog.mesh.userData.cabInterior) yardDog.mesh.userData.cabInterior.visible = false;
    }
    if (yardDog.unit) {
        yardDog.unit.theta = yardDog.theta;
        yardDog.unit.z = yardDog.z;
        yardDog.unit.elev = yardDog.elev;
        yardDog.unit.head = yardDog.head;
        if (entry) {
            const loc = cylToDcLocal(entry.dc, yardDog.theta, yardDog.z);
            yardDog.unit.lx = loc.lx;
            yardDog.unit.lz = loc.lz;
            yardDog.unit.localHead = wrapAngle(yardDog.head - entry.dc.head);
        }
        yardDog.unit.statusText = yardDog.unit.role === 'PLAYER' ? 'Available on Apron [F]' : 'Standby on Apron';
    }
    yardDog.active = false;
    yardDog.speed = 0;
    yardDog.steer = 0;
    yardDog.order = null;
    hideYdHudAndBeacon();
}

function applyYardDogCameraMode() {
    if (!yardDog.mesh || !yardDog.mesh.userData) return;
    const inCab = Boolean(yardDog.active && yardDog.cabView);
    if (yardDog.mesh.userData.cabExterior) yardDog.mesh.userData.cabExterior.visible = !inCab;
    if (yardDog.mesh.userData.cabInterior) yardDog.mesh.userData.cabInterior.visible = inCab;
    dom.reticle.style.display =
        uiState.isPointerLocked && !uiState.isExteriorView && inCab ? 'block' : 'none';
}

/**
 * Enter or exit an Electric Yard Dog ([F]). Returns true if handled.
 */
export function handleYardDogKey() {
    if (uiState.isExteriorView || uiState.ride || bike.on || truck.active || forklift.active) return false;

    if (yardDog.active) {
        if (Math.abs(yardDog.speed) > 1.8) {
            showToast('Come to a stop (Space) before exiting the Yard Dog');
            return true;
        }
        if (yardDog.trailer) {
            showToast('Unhitch your trailer ([H] or [E]) before exiting the Yard Dog');
            return true;
        }

        const exitS = -Math.sin(yardDog.head) * 2.1;
        const exitZ = Math.cos(yardDog.head) * 2.1;
        const exitTh = yardDog.theta + exitS / CONFIG.RADIUS;
        const exitWz = yardDog.z + exitZ;
        if (!isBlocked3D(exitTh, exitWz, yardDog.elev, 0.45, 1.75)) {
            player.theta = exitTh;
            player.z = exitWz;
        } else {
            player.theta = yardDog.theta;
            player.z = yardDog.z;
        }
        const gAt = groundAt(player.theta, player.z);
        player.h = Math.max(0, yardDog.elev - gAt);
        player.vh = 0;
        player.onGround = true;

        exitYardDogImmediate();
        dom.hudSpeed.textContent = SPEED_MODES[uiState.speedModeIndex].speed + ' m/s';
        showToast('Exited Electric Yard Dog');
        return true;
    }

    const hit = findNearbyYardDog(5.2);
    if (!hit) return false;

    const { entry, unit } = hit;
    yardDog.active = true;
    yardDog.fleetEntry = entry;
    yardDog.unit = unit;
    yardDog.mesh = unit.mesh;
    yardDog.theta = unit.theta;
    yardDog.z = unit.z;
    yardDog.elev = unit.elev;
    yardDog.head = unit.head;
    yardDog.speed = 0;
    yardDog.steer = 0;
    yardDog.camYaw = 0;
    yardDog.chasePitch = 0.28;
    yardDog.cabPitch = 0.0;
    yardDog.trailer = null;
    yardDog.order = null;
    unit.aiState = 'IDLE';
    unit.statusText = 'PLAYER Operating';

    showYdHud();
    applyYardDogCameraMode();
    const ord = claimNextPlayerYardOrder();
    showToast(
        ord
            ? `Yard Dog ${unit.code} active! ${ord.pickup.label} (+${ord.pay} Aero)`
            : `Yard Dog ${unit.code} active! Waiting for Clerk to dispatch next yard move...`
    );
    return true;
}

export function toggleYardDogCam() {
    if (!yardDog.active) return;
    yardDog.cabView = !yardDog.cabView;
    yardDog.camYaw = 0;
    applyYardDogCameraMode();
    showToast(yardDog.cabView ? 'Yard Dog Camera: Spotting Cab View' : 'Yard Dog Camera: 3rd-Person Chase View');
}

export function cycleYardDogOrder() {
    if (!yardDog.active) return false;
    const prevId = yardDog.order ? yardDog.order.trId : null;
    const next = claimNextPlayerYardOrder(prevId);
    if (next) showToast(`Claimed Yard Move: ${next.pickup.label} (+${next.pay} Aero)`);
    else showToast('No open yard moves right now — NPCs & Clerk are cycling trailers!');
    return true;
}

/**
 * Handle `[H]` or `[E]` while driving the Player Yard Dog: Hitch trailer or Spot/Drop trailer.
 */
export function handleYardDogHitch() {
    if (!yardDog.active || !yardDog.fleetEntry) return false;
    const dc = yardDog.fleetEntry.dc;
    const ops = getDCOps(dc);
    if (!ops) return true;

    if (Math.abs(yardDog.speed) > 2.2) {
        showToast('Slow down to hitch or drop a trailer');
        return true;
    }

    const fwS = -HITCH_OFFSET * Math.cos(yardDog.head);
    const fwZ = -HITCH_OFFSET * Math.sin(yardDog.head);
    const fwTh = yardDog.theta + fwS / CONFIG.RADIUS;
    const fwWz = yardDog.z + fwZ;

    if (!yardDog.trailer) {
        if (!yardDog.order) {
            const ord = claimNextPlayerYardOrder();
            if (!ord) {
                showToast('No pending yard move orders yet — wait for the Clerk to clear a BOL');
                return true;
            }
        }
        const ord = yardDog.order;
        const pk = ord.pickup;
        const dS = wrapAngle(fwTh - pk.th) * CONFIG.RADIUS;
        const dZ = fwWz - pk.z;
        const dist = Math.hypot(dS, dZ);
        if (dist > 6.5) {
            showToast(`Back 5th-wheel closer to ${ord.trId} kingpin (${dist.toFixed(1)} m away)`);
            return true;
        }

        const mesh = getDCExtTrailerMesh(ops, ord.trId);
        if (!mesh) {
            showToast('Trailer mesh syncing — try again in a moment');
            return true;
        }
        pickupYardTrailer(ops, ord.trId);
        mesh.visible = true;
        yardDog.trailer = {
            trId: ord.trId,
            theta: fwTh,
            z: fwWz,
            head: pk.head,
            mesh,
            ops
        };
        ord.stage = 'DROPOFF';
        showToast(`Hitched ${ord.trId}! ${ord.dropoff.label}`);
        return true;
    }

    const ord = yardDog.order;
    const dp = ord.dropoff;
    const tr = yardDog.trailer;
    const dS = wrapAngle(tr.theta - dp.th) * CONFIG.RADIUS;
    const dZ = tr.z - dp.z;
    const dist = Math.hypot(dS, dZ);
    if (dist > 7.2) {
        showToast(`Move trailer closer to ${ord.toCode} (${dist.toFixed(1)} m away)`);
        return true;
    }

    finishYardMove(ops, ord.trId, ord.pay, ord.targetStallIdx);
    yardDog.trailer = null;
    yardDog.order = null;

    const clearS = Math.cos(dp.head) * UNCOUPLE_CLEAR_DIST;
    const clearZ = Math.sin(dp.head) * UNCOUPLE_CLEAR_DIST;
    yardDog.theta = dp.th + clearS / CONFIG.RADIUS;
    yardDog.z = dp.z + clearZ;
    yardDog.head = dp.head;
    yardDog.elev = (dc.baseH || 3.0) + 0.20;
    yardDog.speed = 0;
    yardDog.steer = 0;

    if (yardDog.mesh) {
        positionOnCylinder(yardDog.mesh, yardDog.theta, yardDog.z, yardDog.elev + 0.04, yardDog.head);
    }
    player.theta = yardDog.theta;
    player.z = yardDog.z;
    player.h = Math.max(0, yardDog.elev - groundAt(yardDog.theta, yardDog.z));

    showToast(`Spotted ${ord.trId} at ${ord.toCode}! Uncoupled clear • Earned +${ord.pay} Aero!`);
    claimNextPlayerYardOrder();
    return true;
}

/**
 * Per-frame global update for all NPC Yard Dogs AND the Player-Drivable Electric Yard Dog.
 */
export function updateYardDogs(dt) {
    const nowSec = performance.now() * 0.001;
    const strobeOn = Math.sin(nowSec * 10.0) > 0.1;

    for (const entry of dcYardFleet.values()) {
        const ops = getDCOps(entry.dc);
        if (!ops) continue;
        for (let i = 0; i < entry.units.length; i++) {
            const u = entry.units[i];
            if (u.mesh && u.mesh.userData.beacon) {
                const active = (yardDog.active && yardDog.unit === u) || (u.role === 'NPC' && u.aiState !== 'IDLE');
                u.mesh.userData.beacon.visible = active ? strobeOn : false;
            }
            if (yardDog.active && yardDog.unit === u) continue;
            if (u.role === 'NPC') {
                stepNpcYardDog(entry, u, ops, dt);
            }
        }
    }

    if (!yardDog.active) {
        hideYdBeaconOnly();
        return;
    }

    if (!yardDog.order && !yardDog.trailer) {
        claimNextPlayerYardOrder();
    }

    const brake = keys['Space'];
    if (brake) {
        const dec = 20.0 * dt;
        if (Math.abs(yardDog.speed) <= dec) yardDog.speed = 0;
        else yardDog.speed -= Math.sign(yardDog.speed) * dec;
    } else if (keys['KeyW']) {
        const maxF = yardDog.trailer ? YD_MAX_FWD * 0.85 : YD_MAX_FWD;
        if (yardDog.speed < 0) yardDog.speed = Math.min(0, yardDog.speed + 16 * dt);
        else yardDog.speed = Math.min(maxF, yardDog.speed + 7.2 * dt);
    } else if (keys['KeyS']) {
        if (yardDog.speed > 0.3) yardDog.speed = Math.max(0, yardDog.speed - 16 * dt);
        else yardDog.speed = Math.max(YD_MAX_REV, yardDog.speed - 5.2 * dt);
    } else {
        const drag = 4.2 * dt;
        if (Math.abs(yardDog.speed) <= drag) yardDog.speed = 0;
        else yardDog.speed -= Math.sign(yardDog.speed) * drag;
    }

    const steerIn = (keys['KeyD'] ? 1 : 0) - (keys['KeyA'] ? 1 : 0);
    const speedFrac = Math.min(1, Math.abs(yardDog.speed) / YD_MAX_FWD);
    const maxLock = 0.72 * (1 - 0.35 * speedFrac);
    if (steerIn !== 0) {
        yardDog.steer = Math.max(-maxLock, Math.min(maxLock, yardDog.steer + steerIn * 2.4 * dt));
    } else {
        const rec = 3.8 * dt;
        if (Math.abs(yardDog.steer) <= rec) yardDog.steer = 0;
        else yardDog.steer -= Math.sign(yardDog.steer) * rec;
    }

    const angVel = (yardDog.speed / YD_WHEELBASE) * Math.tan(yardDog.steer);
    yardDog.head = wrapAngle(yardDog.head + angVel * dt);

    const ds = Math.cos(yardDog.head) * yardDog.speed * dt;
    const dz = Math.sin(yardDog.head) * yardDog.speed * dt;
    const nt = yardDog.theta + ds / CONFIG.RADIUS;
    const nz = Math.max(-CONFIG.LENGTH / 2 + 140, Math.min(CONFIG.LENGTH / 2 - 140, yardDog.z + dz));

    const pad = 1.25;
    const stuckNow = isBlocked3D(yardDog.theta, yardDog.z, yardDog.elev, pad, 3.0);
    if (stuckNow || !isBlocked3D(nt, nz, yardDog.elev, pad, 3.0)) {
        yardDog.theta = nt;
        yardDog.z = nz;
    } else if (!isBlocked3D(yardDog.theta, nz, yardDog.elev, pad, 3.0)) {
        yardDog.z = nz;
        yardDog.speed *= 0.45;
    } else if (!isBlocked3D(nt, yardDog.z, yardDog.elev, pad, 3.0)) {
        yardDog.theta = nt;
        yardDog.speed *= 0.45;
    } else {
        yardDog.speed *= -0.15;
    }

    const gAtYd = groundAt(yardDog.theta, yardDog.z);
    const supH = getSupportHeight(yardDog.theta, yardDog.z, yardDog.elev, 0.90);
    const validSup = supH <= yardDog.elev + 0.45 ? supH : gAtYd;
    yardDog.elev = Math.max(gAtYd, validSup);

    if (yardDog.trailer) {
        const tr = yardDog.trailer;
        const fwTh = yardDog.theta + (-HITCH_OFFSET * Math.cos(yardDog.head)) / CONFIG.RADIUS;
        const fwZ = yardDog.z + (-HITCH_OFFSET * Math.sin(yardDog.head));
        const dHead = (yardDog.speed / TRAILER_AXLE_LEN) * Math.sin(yardDog.head - tr.head) * dt;
        tr.head = wrapAngle(tr.head + dHead);
        const rel = wrapAngle(yardDog.head - tr.head);
        if (Math.abs(rel) > 1.38) tr.head = wrapAngle(yardDog.head - Math.sign(rel) * 1.38);
        tr.theta = fwTh;
        tr.z = fwZ;
        if (tr.mesh) {
            positionOnCylinder(tr.mesh, tr.theta, tr.z, yardDog.elev + 0.08, tr.head);
        }
    }

    if (yardDog.mesh) {
        positionOnCylinder(yardDog.mesh, yardDog.theta, yardDog.z, yardDog.elev + 0.04, yardDog.head);
        if (yardDog.mesh.userData.steerGrp) {
            yardDog.mesh.userData.steerGrp.rotation.z = -yardDog.steer * 3.2;
        }
    }

    player.theta = yardDog.theta;
    player.z = yardDog.z;
    player.h = Math.max(0, yardDog.elev - gAtYd);

    updateYdBeaconAndHud(nowSec);
}

/**
 * Position camera in 1st-Person Offset Spotting Cab View or 3rd-Person Yard Chase View.
 */
export function updateYardDogCamera(camera, activeGroup) {
    const worldTheta = yardDog.theta + activeGroup.rotation.z;
    const baseR = CONFIG.RADIUS - yardDog.elev - 0.04;
    const basePos = new THREE.Vector3(
        activeGroup.position.x + Math.sin(worldTheta) * baseR,
        activeGroup.position.y - Math.cos(worldTheta) * baseR,
        yardDog.z
    );

    const upVec = new THREE.Vector3(-Math.sin(worldTheta), Math.cos(worldTheta), 0).normalize();
    const sAxis = new THREE.Vector3(Math.cos(worldTheta), Math.sin(worldTheta), 0).normalize();
    const zAxis = new THREE.Vector3(0, 0, 1);

    const ydFwd = new THREE.Vector3()
        .addScaledVector(sAxis, Math.cos(yardDog.head))
        .addScaledVector(zAxis, Math.sin(yardDog.head))
        .normalize();
    const ydRight = new THREE.Vector3().crossVectors(ydFwd, upVec).normalize();

    const viewHead = yardDog.head + yardDog.camYaw;
    const viewFwd = new THREE.Vector3()
        .addScaledVector(sAxis, Math.cos(viewHead))
        .addScaledVector(zAxis, Math.sin(viewHead))
        .normalize();

    camera.up.copy(upVec);

    if (yardDog.cabView) {
        const eyePos = basePos.clone()
            .addScaledVector(ydFwd, 1.05)
            .addScaledVector(upVec, 2.48)
            .addScaledVector(ydRight, -0.22);
        const lookDir = new THREE.Vector3()
            .addScaledVector(viewFwd, Math.cos(yardDog.cabPitch))
            .addScaledVector(upVec, Math.sin(yardDog.cabPitch))
            .normalize();
        camera.position.copy(eyePos);
        camera.lookAt(eyePos.x + lookDir.x * 80, eyePos.y + lookDir.y * 80, eyePos.z + lookDir.z * 80);
    } else {
        const pivot = basePos.clone().addScaledVector(upVec, 2.8);
        const dist = yardDog.trailer ? 19.5 : 12.0;
        const camPos = pivot.clone()
            .addScaledVector(viewFwd, -dist * Math.cos(yardDog.chasePitch))
            .addScaledVector(upVec, dist * Math.sin(yardDog.chasePitch));
        const lookTarget = pivot.clone().addScaledVector(viewFwd, 3.0);
        camera.position.copy(camPos);
        camera.lookAt(lookTarget);
    }
}

setYardDogStatusProvider((dcId) => {
    const entry = dcYardFleet.get(dcId);
    if (!entry) return [];
    return entry.units.map(u => ({
        code: u.code,
        role: u.role,
        status: u.statusText
    }));
});