/**
 * Component-Driven Hoverbike Deploy/Stow ([B]), Mount/Dismount ([F]),
 * Flight Physics, Shear Drift/Grip, Inertial Regen & Live Component Animations
 *
 * Vehicle Workflow:
 *  - Press [B] on foot to place your equipped Back-slot hoverbike down in front of you
 *    (idling softly above the ground on its glowing Casimir Null Drive rings).
 *  - Walk up to your deployed hoverbike and press [F] to mount & ride (or [B] to stow back onto your back).
 *  - While riding, descend close to a surface and press [F] to dismount cleanly onto the ground
 *    while leaving the hoverbike parked right where you stepped off!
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
    uiState
} from '../../state.js';
import { wrapAngle, groundAt } from '../../math.js';
import { positionOnCylinder } from '../../world/assets.js';
import { cityBlocked, getSupportHeight, getCeilingHeight } from '../../world/streaming.js';
import { isBlocked3D } from '../../world/collision.js';
import { dom, showToast } from '../../ui/hud.js';
import { createHoverbikeItem, computeHoverbikeStats } from './parts.js';
import { makeHoverbikeMesh, disposeHoverbikeMesh } from './mesh.js';

const PARK_HOVER_OFFSET = 0.14; // Keeps underside Casimir pods & Shears hovering ~26 cm above pavement
let lastFarRecallMs = 0;
let lowBatWarned = false;

/**
 * Retrieve the currently equipped hoverbike from `equipment.back`.
 * Before the Equipment Manager initializes `equipment.initialized`, automatically
 * provisions the default Viceroy — The Hobbyist into `equipment.back`.
 */
export function getEquippedHoverbike() {
    if (!equipment.initialized && !equipment.back) {
        equipment.back = createHoverbikeItem('viceroy_hobbyist');
    }
    return equipment.back && equipment.back.itemType === 'hoverbike'
        ? equipment.back
        : null;
}

/**
 * Compatibility no-op: hoverbikes hold their charge when stowed and now recharge at
 * City Park Hoverbike Recharge Stations (or partially via Inertial Dampener regen braking).
 */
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
 * Returns the equipped hoverbike item if within `maxDist` meters, else `null`.
 */
export function findNearbyDeployedBike(maxDist = 4.2) {
    if (
        !bike.deployed ||
        bike.on ||
        uiState.isExteriorView ||
        uiState.ride ||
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

    if (dist <= maxDist && dY <= 2.4) {
        return bikeItem;
    }
    return null;
}

/**
 * Find a clean, obstacle-free spot directly in front of the player to place the hoverbike down.
 */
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
        const z = Math.max(-CONFIG.LENGTH / 2 + 120, Math.min(CONFIG.LENGTH / 2 - 120, player.z + dz));
        const gAt = groundAt(th, z);
        const supH = getSupportHeight(th, z, curElev + 0.55, 0.55);

        if (gAt < -0.9 && supH < -0.5) continue;
        if (Math.abs(supH - curElev) > 1.35) continue;
        if (!isBlocked3D(th, z, supH + 0.05, 0.72, 1.35)) {
            return { th, z, supH };
        }
    }

    const supH = getSupportHeight(player.theta, player.z, curElev + 0.55, 0.45);
    if (curG < -0.9 && supH < -0.5) return null;
    return { th: player.theta, z: player.z, supH };
}

/**
 * Press [B]: Place your Back-slot hoverbike down in front of you, or stow your parked hoverbike back on your back.
 */
export function toggleBike() {
    if (uiState.ride || uiState.isExteriorView || truck.active || forklift.active || yardDog.active) return;

    if (bike.on) {
        showToast('Dismount first ([F]) before stowing your hoverbike on your back');
        return;
    }

    const bikeItem = getEquippedHoverbike();
    if (!bikeItem) {
        showToast('No hoverbike equipped in your Back slot!');
        return;
    }

    if (bike.deployed) {
        const near = findNearbyDeployedBike(5.5);
        if (near) {
            forceStowBike(false);
            return;
        }

        const now = performance.now();
        if (now - lastFarRecallMs < 3000) {
            lastFarRecallMs = 0;
            forceStowBike(true);
            showToast(`Recalled & stowed ${bikeItem.makeName} — ${bikeItem.modelName} on your back`);
            return;
        }
        lastFarRecallMs = now;

        if (bike.cyl !== player.cylinder) {
            showToast(`Hoverbike is parked in Cylinder ${bike.cyl} (press [B] again to remote-recall)`);
        } else {
            const dS = wrapAngle(player.theta - bike.theta) * CONFIG.RADIUS;
            const dZ = player.z - bike.z;
            const dist = Math.round(Math.hypot(dS, dZ));
            showToast(`Hoverbike is parked ${dist} m away — walk to it, or press [B] again to recall`);
        }
        return;
    }

    const spot = findPlacementSpot();
    if (!spot) {
        showToast('Cannot place hoverbike over deep water');
        return;
    }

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
 * Dock the equipped Back-slot hoverbike cleanly onto a specific Park Recharge Pad spot.
 */
export function dockBikeAtSpot(cylLetter, thv, s, z, padTopElev, head) {
    if (uiState.ride || uiState.isExteriorView || truck.active || forklift.active || yardDog.active) {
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
 * Press [F]: Mount a nearby deployed hoverbike, or dismount while riding (leaving it parked in the world!).
 * Returns `true` if handled, `false` to fall through to Forklift / Yard Dog / Semi.
 */
export function handleBikeMountKey() {
    if (uiState.isExteriorView || uiState.ride || truck.active || forklift.active || yardDog.active) {
        return false;
    }

    if (bike.on) {
        const speedMag = Math.hypot(bike.vs, bike.vz);
        if (speedMag > 4.5) {
            showToast('Slow down before dismounting ([F])');
            return true;
        }

        const gAt = groundAt(player.theta, player.z);
        const baseG = Math.max(gAt, -0.5);
        const curElev = baseG + player.h;
        const supH = getSupportHeight(player.theta, player.z, curElev + 0.4, 0.65);

        if (gAt < -0.9 && supH < -0.5) {
            showToast('Cannot dismount over water');
            return true;
        }
        if (curElev - supH > 2.6) {
            showToast('Descend closer to the ground ([Shift]) before dismounting ([F])');
            return true;
        }

        const bikeItem = getEquippedHoverbike();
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
        const exitSup = getSupportHeight(player.theta, player.z, supH + 0.55, 0.42);
        player.h = Math.max(0, exitSup - exitG);
        player.vh = 0;
        player.onGround = true;

        dom.hudSpeed.textContent = SPEED_MODES[uiState.speedModeIndex].speed + ' m/s';
        const bName = bikeItem ? `${bikeItem.makeName} — ${bikeItem.modelName}` : 'Hoverbike';
        showToast(`Dismounted ${bName} • Press [B] to stow on back`);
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
    const gAt = Math.max(groundAt(player.theta, player.z), -0.5);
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
 * Battery holds its exact charge unless parked on a Park Hoverbike Recharge Pad.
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
        // Soft idle pulse on Casimir Null Drive rings & underside aura
        const idlePulse = 0.82 + 0.22 * Math.sin(t * 3.4);
        if (ud.nullGlowMat) ud.nullGlowMat.emissiveIntensity = idlePulse;
        if (ud.nullAuraMat) ud.nullAuraMat.opacity = 0.14 + 0.10 * idlePulse;
        if (ud.nullAura) {
            const sc = 0.94 + 0.04 * Math.sin(t * 3.4);
            ud.nullAura.scale.set(sc, 1, sc);
        }
        // Gentle idle spin on the copper Inertial Dampener gyro-sphere
        if (ud.dampenerCore) {
            ud.dampenerCore.rotation.z += dt * 0.85;
            ud.dampenerCore.rotation.x += dt * 0.42;
        }
        if (ud.dampenerMat) {
            ud.dampenerMat.emissiveIntensity += (0.06 - ud.dampenerMat.emissiveIntensity) * Math.min(1, dt * 6);
        }
        // Return Shear vectoring vanes smoothly to neutral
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
 * Per-frame active riding physics driven strictly by installed hoverbike components.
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
        showToast('Hoverbike battery depleted (Reserve Limp Mode) — recharge at any City Park Station!');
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

    const gAtPre = Math.max(groundAt(player.theta, player.z), -0.5);
    const curElev = gAtPre + player.h;

    const upInput = (keys['Space'] ? 1 : 0) - (keys['ShiftLeft'] || keys['ShiftRight'] ? 1 : 0);
    const targetVy = upInput * stats.liftSpeedMs * (upInput > 0 ? powerScale : 1.0);
    bike.vy += (targetVy - bike.vy) * Math.min(1, 5.5 * dt);

    const supH = getSupportHeight(player.theta, player.z, curElev, 0.85);
    const minElev = Math.max(gAtPre + 0.85, supH + 0.85);
    const ceilH = getCeilingHeight(player.theta, player.z, curElev, 0.85);
    const maxElev = ceilH < 1e8
        ? Math.min(stats.maxAltitudeM, Math.max(minElev, ceilH - 1.75))
        : stats.maxAltitudeM;

    let absElev = curElev + bike.vy * dt;
    if (absElev < minElev) {
        absElev = minElev;
        if (bike.vy < 0) bike.vy = 0;
    } else if (absElev > maxElev) {
        absElev = maxElev;
        if (bike.vy > 0) bike.vy = 0;
    }

    const liftLoad = upInput > 0 ? 0.45 : 0;
    const drawKw = stats.idleDrawKw + stats.powerDrawKw * Math.min(1.25, throttleLoad * 0.75 + liftLoad);
    bikeItem.chargeWh = Math.max(
        0,
        Math.min(stats.capacityWh, bikeItem.chargeWh - drawKw * dt * 0.35 + regenWh)
    );
    bikeItem.lastStowedAt = performance.now();

    player.h = Math.max(0.85, absElev - gAtPre);
    player.vh = 0;
    player.onGround = true;

    const ds = bike.vs * dt;
    const dz = bike.vz * dt;
    const nz = Math.max(-CONFIG.LENGTH / 2 + 120, Math.min(CONFIG.LENGTH / 2 - 120, player.z + dz));
    const nt = player.theta + ds / CONFIG.RADIUS;

    if (!cityBlocked(nt, nz, 1.0)) {
        player.z = nz;
        player.theta = nt;
    } else if (!cityBlocked(player.theta, nz, 1.0)) {
        player.z = nz;
        bike.vs *= 0.2;
        bike.vz *= 0.45;
    } else if (!cityBlocked(nt, player.z, 1.0)) {
        player.theta = nt;
        bike.vs *= 0.45;
        bike.vz *= 0.2;
    } else {
        bike.vs *= 0.1;
        bike.vz *= 0.1;
    }

    const gAt = Math.max(groundAt(player.theta, player.z), -0.5);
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

    // Update 3D Sportbike Pose, Turn Banking & Live Component Animations
    positionOnCylinder(bike.mesh, bike.theta, bike.z, bike.elev, bike.head);
    const targetBank = rt * stats.bankAngleRad * speedRatio;
    bike.bank += (targetBank - bike.bank) * Math.min(1, 7.5 * dt);

    const ud = bike.mesh.userData;
    if (ud) {
        ud.inner.rotation.x = bike.bank;
        ud.inner.rotation.z = Math.max(-0.14, Math.min(0.14, bike.vy * 0.012));

        // 1. Casimir Null Drive Emitter Rings & Underside Glow Aura
        const pulse = 0.88 + 0.12 * Math.sin(performance.now() * 0.0085);
        const driveGlow = (0.95 + 0.95 * throttleLoad + 0.45 * liftLoad) * (hasPower ? 1 : 0.35) * pulse;
        if (ud.nullGlowMat) ud.nullGlowMat.emissiveIntensity = driveGlow;
        if (ud.nullAuraMat) ud.nullAuraMat.opacity = Math.min(0.52, 0.16 + 0.16 * driveGlow);
        if (ud.nullAura) {
            const sc = 0.96 + 0.09 * throttleLoad + 0.04 * pulse;
            ud.nullAura.scale.set(sc, 1, sc);
        }

        // 2. Front Shear Vectoring Plates articulate dynamically with steering & braking!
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

        // 3. Copper Inertial Dampener Sphere spins fast & glows warmly during regenerative braking!
        if (ud.dampenerCore) {
            const spinSpeed = brakingActive ? 14.0 : (1.5 + speedRatio * 5.0);
            ud.dampenerCore.rotation.z -= dt * spinSpeed;
            ud.dampenerCore.rotation.x += dt * (brakingActive ? 6.5 : 1.2);
        }
        if (ud.dampenerMat) {
            const targetGlow = brakingActive ? 1.15 : (0.08 + 0.12 * speedRatio);
            ud.dampenerMat.emissiveIntensity += (targetGlow - ud.dampenerMat.emissiveIntensity) * Math.min(1, dt * 9);
        }

        // 4. Mid-Frame EV Battery live charge indicator bar
        syncBatteryGaugeVisual(ud, bikeItem.chargeWh, stats.capacityWh);
    }

    const mph = Math.hypot(bike.vs, bike.vz) * 2.23694;
    const batPct = Math.round((bikeItem.chargeWh / Math.max(1, stats.capacityWh)) * 100);
    const batLabel = bike.charging ? `⚡ CHG ${batPct}% BAT` : `${batPct}% BAT`;
    dom.hudSpeed.textContent = `${mph.toFixed(0)} mph • ${player.h.toFixed(0)} m • ${batLabel}`;
}