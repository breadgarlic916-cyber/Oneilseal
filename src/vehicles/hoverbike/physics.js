/**
 * File: src/vehicles/hoverbike/physics.js
 * Component-Driven Hoverbike Deploy/Stow ([B]), Mount/Dismount ([F]),
 * Flight Physics, Shear Drift/Grip, Inertial Regen & Anti-Softlock Safeguards
 *
 * Vehicle Workflow:
 *  - Press [B] on foot to place your equipped Back-slot hoverbike down in front of you.
 *  - Walk up to your deployed hoverbike and press [F] to mount & ride (or [B] to stow back onto your back).
 *  - If cargo is loaded in the bike's Cargo Mod slots, you cannot stow it on your back;
 *    double-pressing [B] remotely recalls it right in front of you with its cargo intact!
 *  - While riding, press [F] near any surface to dismount cleanly. If ever wedged or hovering
 *    off-ground where you can't descend, double-tap [F] to force-dismount or double-tap [B]
 *    to emergency-stow & unstick!
 */

import { CONFIG, SPEED_MODES } from '../../config.js';
import {
    world,
    player,
    keys,
    bike,
    equipment,
    truck,
    forklift,
    yardDog,
    shuttleRide,
    uiState
} from '../../state.js';
import { DEV_CONFIG } from '../../devMode.js';
import { wrapAngle, groundAt } from '../../math.js';
import { positionOnCylinder } from '../../world/assets.js';
import { isBlocked3D, getSupportHeight, getCeilingHeight } from '../../world/collision.js';
import { dom, showToast } from '../../ui/hud.js';
import { createHoverbikeItem, computeHoverbikeStats } from './parts.js';
import { makeHoverbikeMesh, disposeHoverbikeMesh } from './mesh.js';

const PARK_HOVER_OFFSET = 0.14;
let lastFarRecallMs = 0;
let lastForceDismountMs = 0;
let lastRideStowMs = 0;
let lowBatWarned = false;

function hasLoadedCargo(bikeItem) {
    return Boolean(bikeItem && Array.isArray(bikeItem.storedItems) && bikeItem.storedItems.length > 0);
}

export function getEquippedHoverbike() {
    if (!equipment.initialized && !equipment.back) {
        equipment.back = createHoverbikeItem(DEV_CONFIG.startingHoverbike);
    }
    return equipment.back && equipment.back.itemType === 'hoverbike'
        ? equipment.back
        : null;
}

export function applyStowedBatteryRecharge(bikeItem, nowMs = performance.now()) {
    if (!bikeItem) return;
    bikeItem.lastStowedAt = nowMs;
}

function getMeshSignature(bikeItem) {
    const c = bikeItem.components || {};
    return `${bikeItem.uid}|${c.frame}|${c.nullDrive}|${c.shear}|${c.inertialDampener}|${c.battery}`;
}

function attachBikeToCylinder(bikeItem, stats, cylLetter) {
    const sig = getMeshSignature(bikeItem);
    if (!bike.mesh || bike.meshKey !== sig) {
        if (bike.mesh) disposeHoverbikeMesh(bike.mesh);
        bike.mesh = makeHoverbikeMesh(stats);
        bike.meshKey = sig;
        bike.parentCyl = null;
    }
    const grp = cylLetter === 'B' ? world.cylBGroup : world.cylAGroup;
    if (grp && bike.parentCyl !== grp) {
        if (bike.mesh.parent) bike.mesh.parent.remove(bike.mesh);
        grp.add(bike.mesh);
        bike.parentCyl = grp;
    }
}

function syncBatteryGaugeVisual(ud, chargeWh, capacityWh) {
    if (!ud || !ud.batGaugeMat) return;
    const pct = chargeWh / Math.max(1, capacityWh);
    if (pct > 0.45) ud.batGaugeMat.color.setHex(0x34d399);
    else if (pct > 0.18) ud.batGaugeMat.color.setHex(0xf59e0b);
    else ud.batGaugeMat.color.setHex(0xef4444);
}

/**
 * Immediately stow the hoverbike back onto the player's Back slot (clears both riding & deployed state).
 */
export function forceStowBike(silent = false) {
    const wasRiding = bike.on;
    const wasDeployed = bike.deployed;
    if (!wasRiding && !wasDeployed) return;

    const bikeItem = getEquippedHoverbike();
    if (bikeItem) bikeItem.lastStowedAt = performance.now();

    bike.on = false;
    bike.deployed = false;
    bike.charging = false;
    bike.speed = 0;
    bike.vs = 0;
    bike.vz = 0;
    bike.vy = 0;
    bike.bank = 0;
    if (bike.mesh) bike.mesh.visible = false;

    if (wasRiding) {
        player.onGround = false;
        player.vh = 0;
        dom.hudSpeed.textContent = SPEED_MODES[uiState.speedModeIndex].speed + ' m/s';
    }
    if (!silent) showToast('Hoverbike stowed on back');
}

/**
 * Check if the player is standing right beside their deployed (parked) hoverbike.
 */
export function findNearbyDeployedBike(maxDist = 4.2) {
    if (
        !bike.deployed ||
        bike.on ||
        uiState.isExteriorView ||
        uiState.ride ||
        shuttleRide.active ||
        truck.active ||
        forklift.active ||
        yardDog.active
    ) {
        return null;
    }
    if (bike.cyl !== player.cylinder) return null;

    const bikeItem = getEquippedHoverbike();
    if (!bikeItem) return null;

    const pElev = groundAt(player.theta, player.z) + player.h;
    const dS = wrapAngle(player.theta - bike.theta) * CONFIG.RADIUS;
    const dZ = player.z - bike.z;
    const dist = Math.hypot(dS, dZ);
    const dY = Math.abs(pElev - (bike.elev - PARK_HOVER_OFFSET));

    if (dist <= maxDist && dY <= 2.6) {
        return bikeItem;
    }
    return null;
}

function findPlacementSpot() {
    const curG = groundAt(player.theta, player.z);
    const curElev = curG + player.h;
    const fwdS = Math.sin(player.yaw);
    const fwdZ = Math.cos(player.yaw);
    const rightS = Math.cos(player.yaw);
    const rightZ = -Math.sin(player.yaw);

    const candidates = [
        [2.2, 0],
        [1.55, 0],
        [1.6, 1.15],
        [1.6, -1.15],
        [0, 1.5],
        [0, -1.5],
        [0.4, 0]
    ];

    for (let i = 0; i < candidates.length; i++) {
        const [fOff, rOff] = candidates[i];
        const ds = fwdS * fOff + rightS * rOff;
        const dz = fwdZ * fOff + rightZ * rOff;
        const th = player.theta + ds / CONFIG.RADIUS;
        const z = Math.max(-CONFIG.LENGTH / 2 + 40, Math.min(CONFIG.LENGTH / 2 - 40, player.z + dz));
        const supH = getSupportHeight(th, z, curElev + 0.55, 0.55);

        if (Math.abs(supH - curElev) > 1.35) continue;
        if (!isBlocked3D(th, z, supH + 0.05, 0.72, 1.35)) {
            return { th, z, supH };
        }
    }

    const supH = getSupportHeight(player.theta, player.z, curElev + 0.55, 0.45);
    return { th: player.theta, z: player.z, supH };
}

/**
 * Cleanly step the player off a riding hoverbike onto `supH` (or free-fall cleanly if mid-air).
 */
function completeRideDismount(supH, { stowIfEmpty = false, forceFreeFall = false } = {}) {
    const bikeItem = getEquippedHoverbike();
    const cargoCount = hasLoadedCargo(bikeItem) ? bikeItem.storedItems.length : 0;

    if (stowIfEmpty && cargoCount === 0) {
        forceStowBike(true);
        showToast('Force-dismounted & stowed hoverbike onto your back!');
        return;
    }

    if (bikeItem) bikeItem.lastStowedAt = performance.now();

    bike.on = false;
    bike.deployed = true;
    bike.cyl = player.cylinder;
    bike.theta = player.theta;
    bike.z = player.z;
    bike.elev = supH + PARK_HOVER_OFFSET;
    bike.speed = 0;
    bike.vs = 0;
    bike.vz = 0;
    bike.vy = 0;
    bike.bank = 0;

    if (bike.mesh) {
        bike.mesh.visible = true;
        if (bike.mesh.userData?.inner) bike.mesh.userData.inner.rotation.set(0, 0, 0);
        positionOnCylinder(bike.mesh, bike.theta, bike.z, bike.elev, bike.head);
    }

    const leftS = -Math.sin(bike.head) * 1.3;
    const leftZ = Math.cos(bike.head) * 1.3;
    const exitCandidates = [
        [bike.theta + leftS / CONFIG.RADIUS, bike.z + leftZ],
        [bike.theta - leftS / CONFIG.RADIUS, bike.z - leftZ],
        [bike.theta, bike.z]
    ];
    for (let i = 0; i < exitCandidates.length; i++) {
        const [exTh, exZ] = exitCandidates[i];
        if (!isBlocked3D(exTh, exZ, supH + 0.05, 0.42, 1.75) || i === exitCandidates.length - 1) {
            player.theta = exTh;
            player.z = exZ;
            break;
        }
    }

    const exitG = groundAt(player.theta, player.z);
    if (forceFreeFall) {
        player.vh = 0;
        player.onGround = false;
    } else {
        const exitSup = getSupportHeight(player.theta, player.z, supH + 0.55, 0.42);
        player.h = Math.max(0, exitSup - exitG);
        player.vh = 0;
        player.onGround = true;
    }

    dom.hudSpeed.textContent = SPEED_MODES[uiState.speedModeIndex].speed + ' m/s';
    const bName = bikeItem ? `${bikeItem.makeName} — ${bikeItem.modelName}` : 'Hoverbike';
    showToast(
        cargoCount > 0
            ? `Dismounted ${bName} (${cargoCount} cargo loaded)`
            : `Dismounted ${bName} • Press [B] to stow on back`
    );
}

/**
 * Press [B]: Place your Back-slot hoverbike down, stow an empty parked hoverbike back onto your back,
 * recall a distant hoverbike, OR double-tap [B] while riding to emergency-stow & unstick!
 */
export function toggleBike() {
    if (uiState.ride || shuttleRide.active || uiState.isExteriorView || truck.active || forklift.active || yardDog.active) return;

    const bikeItem = getEquippedHoverbike();
    if (!bikeItem) {
        showToast('No hoverbike equipped in your Back slot!');
        return;
    }

    const cargoCount = hasLoadedCargo(bikeItem) ? bikeItem.storedItems.length : 0;

    if (bike.on) {
        const now = performance.now();
        if (now - lastRideStowMs < 3000) {
            lastRideStowMs = 0;
            const gAt = groundAt(player.theta, player.z);
            const curElev = gAt + player.h;
            const supH = getSupportHeight(player.theta, player.z, curElev + 0.4, 0.85);
            completeRideDismount(supH, { stowIfEmpty: true, forceFreeFall: true });
            return;
        }
        lastRideStowMs = now;
        showToast(
            cargoCount > 0
                ? 'Dismount with [F] (or press [B] again to emergency-dismount & unstick)'
                : 'Dismount with [F] (or press [B] again to emergency-stow onto your back!)'
        );
        return;
    }

    if (bike.deployed) {
        const near = findNearbyDeployedBike(5.5);
        if (near) {
            if (cargoCount > 0) {
                showToast(
                    `Cannot stow on back while carrying ${cargoCount} cargo item${cargoCount === 1 ? '' : 's'} — unload at a Storage Vault or House Garage first!`
                );
                return;
            }
            forceStowBike(false);
            return;
        }

        const now = performance.now();
        if (now - lastFarRecallMs < 3000) {
            lastFarRecallMs = 0;
            if (cargoCount > 0) {
                const spot = findPlacementSpot();
                const stats = computeHoverbikeStats(bikeItem);
                attachBikeToCylinder(bikeItem, stats, player.cylinder);
                bike.deployed = true;
                bike.on = false;
                bike.charging = false;
                bike.cyl = player.cylinder;
                bike.theta = spot.th;
                bike.z = spot.z;
                bike.elev = spot.supH + PARK_HOVER_OFFSET;
                bike.head = Math.atan2(Math.cos(player.yaw), Math.sin(player.yaw));
                bike.speed = 0;
                bike.vs = 0;
                bike.vz = 0;
                bike.vy = 0;
                bike.bank = 0;
                bike.mesh.visible = true;
                if (bike.mesh.userData?.inner) bike.mesh.userData.inner.rotation.set(0, 0, 0);
                syncBatteryGaugeVisual(bike.mesh.userData, bikeItem.chargeWh, stats.capacityWh);
                positionOnCylinder(bike.mesh, bike.theta, bike.z, bike.elev, bike.head);
                showToast(
                    `Recalled ${bikeItem.makeName} — ${bikeItem.modelName} right in front of you (${cargoCount} cargo loaded — cannot stow on back)`
                );
                return;
            }
            forceStowBike(true);
            showToast(`Recalled & stowed ${bikeItem.makeName} — ${bikeItem.modelName} on your back`);
            return;
        }
        lastFarRecallMs = now;

        const recallHint = cargoCount > 0
            ? 'press [B] again to recall nearby (cargo stays loaded)'
            : 'press [B] again to remote-recall';
        if (bike.cyl !== player.cylinder) {
            showToast(`Hoverbike is parked in Cylinder ${bike.cyl} (${recallHint})`);
        } else {
            const dS = wrapAngle(player.theta - bike.theta) * CONFIG.RADIUS;
            const dZ = player.z - bike.z;
            const dist = Math.round(Math.hypot(dS, dZ));
            showToast(`Hoverbike is parked ${dist} m away — walk to it, or ${recallHint}`);
        }
        return;
    }

    const spot = findPlacementSpot();

    applyStowedBatteryRecharge(bikeItem);
    const stats = computeHoverbikeStats(bikeItem);
    attachBikeToCylinder(bikeItem, stats, player.cylinder);

    bike.deployed = true;
    bike.on = false;
    bike.cyl = player.cylinder;
    bike.theta = spot.th;
    bike.z = spot.z;
    bike.elev = spot.supH + PARK_HOVER_OFFSET;
    bike.head = Math.atan2(Math.cos(player.yaw), Math.sin(player.yaw));
    bike.speed = 0;
    bike.vs = 0;
    bike.vz = 0;
    bike.vy = 0;
    bike.bank = 0;
    bike.mesh.visible = true;

    const ud = bike.mesh.userData;
    if (ud && ud.inner) {
        ud.inner.rotation.set(0, 0, 0);
    }
    syncBatteryGaugeVisual(ud, bikeItem.chargeWh, stats.capacityWh);
    positionOnCylinder(bike.mesh, bike.theta, bike.z, bike.elev, bike.head);

    const batPct = Math.round((bikeItem.chargeWh / Math.max(1, stats.capacityWh)) * 100);
    showToast(
        `Placed ${bikeItem.makeName} — ${bikeItem.modelName} (${batPct}% BAT) • Press [F] to ride or [B] to stow`
    );
}

/**
 * Dock the equipped Back-slot hoverbike cleanly onto a specific Park / EV Recharge Pad spot.
 */
export function dockBikeAtSpot(cylLetter, thv, s, z, padTopElev, head) {
    if (uiState.ride || shuttleRide.active || uiState.isExteriorView || truck.active || forklift.active || yardDog.active) {
        return { ok: false };
    }
    if (bike.on) {
        showToast('Dismount first ([F]) before docking your hoverbike');
        return { ok: false };
    }

    const bikeItem = getEquippedHoverbike();
    if (!bikeItem) {
        showToast('No hoverbike equipped in your Back slot!');
        return { ok: false };
    }

    const stats = computeHoverbikeStats(bikeItem);
    attachBikeToCylinder(bikeItem, stats, cylLetter);

    bike.deployed = true;
    bike.on = false;
    bike.cyl = cylLetter;
    bike.theta = thv + s / CONFIG.RADIUS;
    bike.z = z;
    bike.elev = padTopElev + PARK_HOVER_OFFSET;
    bike.head = head;
    bike.speed = 0;
    bike.vs = 0;
    bike.vz = 0;
    bike.vy = 0;
    bike.bank = 0;
    bike.mesh.visible = true;

    const ud = bike.mesh.userData;
    if (ud && ud.inner) {
        ud.inner.rotation.set(0, 0, 0);
    }
    syncBatteryGaugeVisual(ud, bikeItem.chargeWh, stats.capacityWh);
    positionOnCylinder(bike.mesh, bike.theta, bike.z, bike.elev, bike.head);

    return { ok: true, bikeItem, stats };
}

/**
 * Press [F]: Mount a nearby deployed hoverbike, or dismount while riding.
 * Includes a double-tap [F] force-dismount safeguard so you can NEVER get stuck off-ground!
 */
export function handleBikeMountKey() {
    if (uiState.isExteriorView || uiState.ride || shuttleRide.active || truck.active || forklift.active || yardDog.active) {
        return false;
    }

    if (bike.on) {
        const now = performance.now();
        const isForceTap = now - lastForceDismountMs < 3000;
        const speedMag = Math.hypot(bike.vs, bike.vz);

        const gAt = groundAt(player.theta, player.z);
        const curElev = gAt + player.h;
        // Match `updateBike`'s 0.85 support radius so dismount & hover floor never disagree!
        const supH = getSupportHeight(player.theta, player.z, curElev + 0.45, 0.85);
        const tooHigh = curElev - supH > 2.8;

        if (!isForceTap && speedMag > 4.8) {
            lastForceDismountMs = now;
            showToast('Slow down to dismount (or press [F] again to force-dismount)');
            return true;
        }
        if (!isForceTap && tooHigh) {
            lastForceDismountMs = now;
            showToast('Not on ground — descend with [Shift], or press [F] again to force-dismount!');
            return true;
        }

        lastForceDismountMs = 0;
        completeRideDismount(supH, {
            stowIfEmpty: tooHigh,
            forceFreeFall: tooHigh
        });
        return true;
    }

    const bikeItem = findNearbyDeployedBike(4.5);
    if (!bikeItem) return false;

    applyStowedBatteryRecharge(bikeItem);
    const stats = computeHoverbikeStats(bikeItem);
    attachBikeToCylinder(bikeItem, stats, player.cylinder);

    bike.on = true;
    bike.speed = 0;
    bike.vs = 0;
    bike.vz = 0;
    bike.vy = 0;
    bike.bank = 0;
    bike.mesh.visible = true;

    player.theta = bike.theta;
    player.z = bike.z;
    player.yaw = Math.atan2(Math.cos(bike.head), Math.sin(bike.head));
    const gAt = groundAt(player.theta, player.z);
    const targetElev = Math.max(gAt + 0.85, (bike.elev - PARK_HOVER_OFFSET) + 0.85);
    player.h = Math.max(0.85, targetElev - gAt);
    player.vh = 0;
    player.onGround = true;

    const batPct = Math.round((bikeItem.chargeWh / Math.max(1, stats.capacityWh)) * 100);
    showToast(
        `Riding ${bikeItem.makeName} — ${bikeItem.modelName} (${stats.maxSpeedMph} mph • ${batPct}% BAT) • [F] Dismount`
    );
    return true;
}

/**
 * Per-frame idle animation for a deployed (parked) hoverbike.
 */
export function updateParkedBike(dt) {
    if (!bike.deployed || bike.on) return;

    const bikeItem = getEquippedHoverbike();
    if (!bikeItem) {
        forceStowBike(true);
        return;
    }

    const stats = computeHoverbikeStats(bikeItem);
    attachBikeToCylinder(bikeItem, stats, bike.cyl);
    bikeItem.lastStowedAt = performance.now();

    if (!bike.mesh) return;
    bike.mesh.visible = true;

    const t = performance.now() * 0.001;
    const bob = Math.sin(t * 2.8) * 0.032;
    positionOnCylinder(bike.mesh, bike.theta, bike.z, bike.elev + bob, bike.head);

    const ud = bike.mesh.userData;
    if (ud) {
        if (ud.inner) {
            ud.inner.rotation.x *= Math.max(0, 1 - dt * 8);
            ud.inner.rotation.z *= Math.max(0, 1 - dt * 8);
        }
        const idlePulse = 0.82 + 0.22 * Math.sin(t * 3.4);
        if (ud.nullGlowMat) ud.nullGlowMat.emissiveIntensity = idlePulse;
        if (ud.nullAuraMat) ud.nullAuraMat.opacity = 0.14 + 0.10 * idlePulse;
        if (ud.nullAura) {
            const sc = 0.94 + 0.04 * Math.sin(t * 3.4);
            ud.nullAura.scale.set(sc, 1, sc);
        }
        if (ud.dampenerCore) {
            ud.dampenerCore.rotation.z += dt * 0.85;
            ud.dampenerCore.rotation.x += dt * 0.42;
        }
        if (ud.dampenerMat) {
            ud.dampenerMat.emissiveIntensity += (0.06 - ud.dampenerMat.emissiveIntensity) * Math.min(1, dt * 6);
        }
        if (ud.shearPivots) {
            for (let i = 0; i < ud.shearPivots.length; i++) {
                ud.shearPivots[i].rotation.y *= Math.max(0, 1 - dt * 8);
                ud.shearPivots[i].rotation.z *= Math.max(0, 1 - dt * 8);
            }
        }
        syncBatteryGaugeVisual(ud, bikeItem.chargeWh, stats.capacityWh);
    }
}

/**
 * Per-frame active riding physics driven strictly by installed hoverbike components,
 * including anti-wedge escape movement if the bike ever clips into tight geometry.
 */
export function updateBike(dt, fw, rt) {
    const bikeItem = getEquippedHoverbike();
    if (!bikeItem) {
        forceStowBike(true);
        return;
    }

    const stats = computeHoverbikeStats(bikeItem);
    attachBikeToCylinder(bikeItem, stats, player.cylinder);

    const hasPower = bikeItem.chargeWh > 0.05;
    if (!hasPower && !lowBatWarned) {
        lowBatWarned = true;
        showToast('Hoverbike battery depleted (Reserve Limp Mode) — recharge at any Park or EV Rest Area!');
    } else if (bikeItem.chargeWh > 3.0) {
        lowBatWarned = false;
    }
    const powerScale = hasPower ? 1.0 : 0.28;
    const maxFwd = stats.maxSpeedMs * powerScale;
    const maxRev = stats.maxRevMs * powerScale;

    let cosH = Math.cos(bike.head);
    let sinH = Math.sin(bike.head);
    let vFwd = bike.vs * cosH + bike.vz * sinH;
    let vLat = -bike.vs * sinH + bike.vz * cosH;

    const speedRatio = Math.min(1, Math.hypot(vFwd, vLat) / Math.max(1, stats.maxSpeedMs));
    const turnRate = stats.turnRateRad * (1 - 0.28 * speedRatio);
    if (rt) {
        bike.head += rt * turnRate * dt;
        player.yaw -= rt * turnRate * dt;
        cosH = Math.cos(bike.head);
        sinH = Math.sin(bike.head);
        vFwd = bike.vs * cosH + bike.vz * sinH;
        vLat = -bike.vs * sinH + bike.vz * cosH;
    }

    vLat *= Math.exp(-stats.grip * dt);
    if (Math.abs(vLat) < 0.01) vLat = 0;

    let throttleLoad = 0;
    let regenWh = 0;
    let brakingActive = false;

    if (fw > 0) {
        vFwd = Math.min(maxFwd, vFwd + stats.accelMs2 * powerScale * dt);
        throttleLoad = 1.0;
    } else if (fw < 0) {
        if (vFwd > 0.25) {
            brakingActive = true;
            const prevV = vFwd;
            const dv = Math.min(vFwd, stats.brakeForceMs2 * dt);
            vFwd -= dv;
            const decelFrac = dv / Math.max(1, stats.maxSpeedMs);
            regenWh = decelFrac * (prevV / Math.max(1, stats.maxSpeedMs)) * stats.energyRecovery * 2.2;
        } else {
            vFwd = Math.max(maxRev, vFwd - stats.accelMs2 * 0.72 * powerScale * dt);
            throttleLoad = 0.65;
        }
    } else {
        const drag = stats.coastDragMs2 * dt;
        if (Math.abs(vFwd) <= drag) vFwd = 0;
        else vFwd -= Math.sign(vFwd) * drag;
    }

    bike.vs = cosH * vFwd - sinH * vLat;
    bike.vz = sinH * vFwd + cosH * vLat;
    bike.speed = vFwd;

    const gAtPre = groundAt(player.theta, player.z);
    const curElev = gAtPre + player.h;

    const upInput = (keys['Space'] ? 1 : 0) - (keys['ShiftLeft'] || keys['ShiftRight'] ? 1 : 0);
    const targetVy = upInput * stats.liftSpeedMs * (upInput > 0 ? powerScale : 1.0);
    bike.vy += (targetVy - bike.vy) * Math.min(1, 5.5 * dt);

    const liftLoad = upInput > 0 ? 0.45 : 0;
    const drawKw = stats.idleDrawKw + stats.powerDrawKw * Math.min(1.25, throttleLoad * 0.75 + liftLoad);
    bikeItem.chargeWh = Math.max(
        0,
        Math.min(stats.capacityWh, bikeItem.chargeWh - drawKw * dt * 0.35 + regenWh)
    );
    bikeItem.lastStowedAt = performance.now();

    // Continuous Collision Detection (3D Swept Substepping):
    // Subdivide high-speed motion into <= 0.45 m horizontal / <= 0.35 m vertical steps
    // (bike diameter is 2.0 m, so even at 250+ mph it is mathematically impossible to tunnel
    // through thin building walls, doors, ceilings, or roof slabs!)
    const totalDS = bike.vs * dt;
    const totalDZ = bike.vz * dt;
    const totalDY = bike.vy * dt;
    const horizDist = Math.hypot(totalDS, totalDZ);
    const substeps = Math.max(
        1,
        Math.min(64, Math.ceil(Math.max(horizDist / 0.45, Math.abs(totalDY) / 0.35)))
    );

    let curTh = player.theta;
    let curZ = player.z;
    let absElev = curElev;
    let subDS = totalDS / substeps;
    let subDZ = totalDZ / substeps;
    let subDY = totalDY / substeps;
    const zMin = -CONFIG.LENGTH / 2 + 40;
    const zMax = CONFIG.LENGTH / 2 - 40;
    const clampZ = (zVal) => Math.max(zMin, Math.min(zMax, zVal));

    // Only allow slow anti-wedge unstick if the bike ALREADY started inside geometry at low speed
    const wedgedAtStart = isBlocked3D(curTh, curZ, absElev, 0.95, 1.65);
    const curSpeedMag = Math.hypot(bike.vs, bike.vz);
    let hitS = false;
    let hitZ = false;

    for (let step = 0; step < substeps; step++) {
        // 1. Vertical substep with live floor/roof support & ceiling clamping
        if (subDY !== 0 || step === 0) {
            const gStep = groundAt(curTh, curZ);
            const supStep = getSupportHeight(curTh, curZ, absElev, 0.85);
            const minStepElev = Math.max(gStep + 0.85, supStep + 0.85);
            const ceilStep = getCeilingHeight(curTh, curZ, absElev, 0.85);
            const maxStepElev = ceilStep < 1e8
                ? Math.min(stats.maxAltitudeM, Math.max(minStepElev, ceilStep - 1.75))
                : stats.maxAltitudeM;

            absElev += subDY;
            if (absElev < minStepElev) {
                absElev = minStepElev;
                if (bike.vy < 0) bike.vy = 0;
                subDY = 0;
            } else if (absElev > maxStepElev) {
                absElev = maxStepElev;
                if (bike.vy > 0) bike.vy = 0;
                subDY = 0;
            }
        }

        // 2. Horizontal substep with clean wall sliding & hard tunnel prevention
        if (subDS === 0 && subDZ === 0) continue;
        const nt = curTh + subDS / CONFIG.RADIUS;
        const nz = clampZ(curZ + subDZ);

        if (!isBlocked3D(nt, nz, absElev, 1.0, 1.65)) {
            curTh = nt;
            curZ = nz;
        } else if (!isBlocked3D(curTh, nz, absElev, 1.0, 1.65)) {
            curZ = nz;
            subDS = 0;
            hitS = true;
        } else if (!isBlocked3D(nt, curZ, absElev, 1.0, 1.65)) {
            curTh = nt;
            subDZ = 0;
            hitZ = true;
        } else if (wedgedAtStart && curSpeedMag < 6.0) {
            // Low-speed anti-wedge escape only if already spawned/rebuilt inside a collider
            curTh = curTh + (subDS * 0.45) / CONFIG.RADIUS;
            curZ = clampZ(curZ + subDZ * 0.45);
        } else {
            hitS = true;
            hitZ = true;
            break;
        }
    }

    if (hitS && hitZ) {
        bike.vs = 0;
        bike.vz = 0;
    } else if (hitS) {
        bike.vs = 0;
        bike.vz *= 0.82;
    } else if (hitZ) {
        bike.vz = 0;
        bike.vs *= 0.82;
    }

    player.theta = curTh;
    player.z = curZ;
    player.vh = 0;
    player.onGround = true;

    const gAt = groundAt(player.theta, player.z);
    const newSup = getSupportHeight(player.theta, player.z, absElev, 0.85);
    const newMinElev = Math.max(gAt + 0.85, newSup + 0.85);
    if (absElev < newMinElev) absElev = newMinElev;

    const newCeil = getCeilingHeight(player.theta, player.z, absElev, 0.85);
    if (newCeil < 1e8 && absElev > newCeil - 1.75) {
        absElev = Math.max(newMinElev, newCeil - 1.75);
    }
    player.h = Math.max(0.85, absElev - gAt);

    bike.cyl = player.cylinder;
    bike.theta = player.theta;
    bike.z = player.z;
    bike.elev = gAt + player.h;

    positionOnCylinder(bike.mesh, bike.theta, bike.z, bike.elev, bike.head);
    const targetBank = rt * stats.bankAngleRad * speedRatio;
    bike.bank += (targetBank - bike.bank) * Math.min(1, 7.5 * dt);

    const ud = bike.mesh.userData;
    if (ud) {
        ud.inner.rotation.x = bike.bank;
        ud.inner.rotation.z = Math.max(-0.14, Math.min(0.14, bike.vy * 0.012));

        const pulse = 0.88 + 0.12 * Math.sin(performance.now() * 0.0085);
        const driveGlow = (0.95 + 0.95 * throttleLoad + 0.45 * liftLoad) * (hasPower ? 1 : 0.35) * pulse;
        if (ud.nullGlowMat) ud.nullGlowMat.emissiveIntensity = driveGlow;
        if (ud.nullAuraMat) ud.nullAuraMat.opacity = Math.min(0.52, 0.16 + 0.16 * driveGlow);
        if (ud.nullAura) {
            const sc = 0.96 + 0.09 * throttleLoad + 0.04 * pulse;
            ud.nullAura.scale.set(sc, 1, sc);
        }

        if (ud.shearPivots) {
            const targetYaw = -rt * 0.34;
            const targetFlare = brakingActive ? 0.24 : 0;
            for (let i = 0; i < ud.shearPivots.length; i++) {
                const pv = ud.shearPivots[i];
                const s = pv.userData.side || 1;
                pv.rotation.y += (targetYaw - pv.rotation.y) * Math.min(1, dt * 11);
                pv.rotation.z += ((s * targetFlare) - pv.rotation.z) * Math.min(1, dt * 10);
            }
        }

        if (ud.dampenerCore) {
            const spinSpeed = brakingActive ? 14.0 : (1.5 + speedRatio * 5.0);
            ud.dampenerCore.rotation.z -= dt * spinSpeed;
            ud.dampenerCore.rotation.x += dt * (brakingActive ? 6.5 : 1.2);
        }
        if (ud.dampenerMat) {
            const targetGlow = brakingActive ? 1.15 : (0.08 + 0.12 * speedRatio);
            ud.dampenerMat.emissiveIntensity += (targetGlow - ud.dampenerMat.emissiveIntensity) * Math.min(1, dt * 9);
        }

        syncBatteryGaugeVisual(ud, bikeItem.chargeWh, stats.capacityWh);
    }

    const mph = Math.hypot(bike.vs, bike.vz) * 2.23694;
    const batPct = Math.round((bikeItem.chargeWh / Math.max(1, stats.capacityWh)) * 100);
    const batLabel = bike.charging ? `⚡ CHG ${batPct}% BAT` : `${batPct}% BAT`;
    dom.hudSpeed.textContent = `${mph.toFixed(0)} mph • ${player.h.toFixed(0)} m • ${batLabel}`;
}