/**
 * Electric Semi-Truck kinematics, trailer articulation, EV Megacharging, roadside tow, and Home Lot parking
 */

import { CONFIG, SPEED_MODES } from '../config.js';
import { player, economy, keys, bike, truck, uiState, activeCylGroup, currentValleyIndex } from '../state.js';
import { wrapAngle, facToWorld, groundAt } from '../math.js';
import { positionOnCylinder } from '../world/assets.js';
import { cityBlocked } from '../world/streaming.js';
import { createSemiMesh, createTrailerMesh } from './semiMeshes.js';
import { toggleBike } from './hoverbike.js';
import { createDispatch, findNearestEVStop, getActiveTruckTarget } from '../logistics/dispatch.js';
import { dom, showToast, updateEconomyHud } from '../ui/hud.js';

function attachTruckToActiveCyl() {
    if (!truck.mesh) truck.mesh = createSemiMesh(true);
    const grp = activeCylGroup();
    if (truck.parentCyl !== grp) {
        if (truck.mesh.parent) truck.mesh.parent.remove(truck.mesh);
        grp.add(truck.mesh);
        truck.parentCyl = grp;
    }
}

export function attachTrailer(slot) {
    if (truck.trailer) return;
    slot.occupied = false;
    if (slot.mesh) slot.mesh.visible = false;
    const tMesh = createTrailerMesh(slot.color);
    activeCylGroup().add(tMesh);

    const hitchS = -2.8 * Math.cos(truck.head);
    const hitchZ = -2.8 * Math.sin(truck.head);
    truck.trailer = {
        theta: truck.theta + hitchS / CONFIG.RADIUS,
        z: truck.z + hitchZ,
        head: truck.head,
        color: slot.color,
        cargo: null,
        slot,
        mesh: tMesh
    };
    positionOnCylinder(tMesh, truck.trailer.theta, truck.trailer.z, 0.28, truck.trailer.head);
    showToast('53-ft Refrigerated Trailer hitched!');
}

export function detachTrailer(returnToSlot) {
    if (!truck.trailer) return;
    const tr = truck.trailer;
    if (tr.mesh && tr.mesh.parent) tr.mesh.parent.remove(tr.mesh);
    if (returnToSlot && tr.slot) {
        tr.slot.occupied = true;
        if (tr.slot.mesh) tr.slot.mesh.visible = true;
    }
    truck.trailer = null;
}

export function applyTruckCameraMode() {
    if (!truck.mesh) return;
    truck.mesh.userData.exterior.visible = !truck.cabView;
    truck.mesh.userData.interior.visible = truck.cabView;
    dom.reticle.style.display = uiState.isPointerLocked && !uiState.isExteriorView && truck.cabView ? 'block' : 'none';
}

export function toggleTruckCam() {
    if (!truck.active) return;
    truck.cabView = !truck.cabView;
    truck.camYaw = 0;
    applyTruckCameraMode();
    showToast(truck.cabView ? 'Semi Camera: 1st-Person Cab View' : 'Semi Camera: 3rd-Person Chase View');
}

export function handleTruckKey() {
    if (uiState.isExteriorView || uiState.ride) return;
    if (bike.on) { showToast('Stow the hover bike first (B)'); return; }

    // Already driving: enforce Home Lot parking rule
    if (truck.active) {
        const dc = truck.homeDc;
        const dS = wrapAngle(truck.theta - (dc.thv + dc.homeLot.s / CONFIG.RADIUS)) * CONFIG.RADIUS;
        const dZ = truck.z - dc.homeLot.z;
        const dist = Math.hypot(dS, dZ);
        if (dist > 20) {
            showToast('Must park in the Semi Home Lot to end trucking! Press [L] for GPS');
            return;
        }
        if (Math.abs(truck.speed) > 1.8) {
            showToast('Come to a complete stop (Space) before parking');
            return;
        }
        if (truck.trailer) detachTrailer(true);
        truck.active = false;
        truck.speed = 0;
        truck.steer = 0;
        truck.dispatch = null;
        truck.towTimer = 0;
        if (truck.mesh) truck.mesh.visible = false;
        if (dc.parkedSemiMesh) dc.parkedSemiMesh.visible = true;
        dom.truckHud.classList.add('hidden');

        const exitW = facToWorld(dc, -36, -15);
        player.theta = dc.thv + exitW[0] / CONFIG.RADIUS;
        player.z = exitW[1];
        player.h = 0;
        player.vh = 0;
        player.onGround = true;
        dom.hudSpeed.textContent = SPEED_MODES[uiState.speedModeIndex].speed + ' m/s';
        showToast('Semi parked in Home Lot. Shift ended!');
        return;
    }

    // On foot: enter parked Semi at any Distribution Center
    const grp = activeCylGroup();
    let nearDc = null;
    let best = 24;
    for (const dc of grp.userData.dcs) {
        const dS = wrapAngle(player.theta - (dc.thv + dc.homeLot.s / CONFIG.RADIUS)) * CONFIG.RADIUS;
        const dZ = player.z - dc.homeLot.z;
        const dist = Math.hypot(dS, dZ);
        if (dist < best) { best = dist; nearDc = dc; }
    }
    if (!nearDc) {
        showToast('Walk up to a parked Semi at a Distribution Center (or click Go to Dist. Center)');
        return;
    }

    attachTruckToActiveCyl();
    truck.active = true;
    truck.homeDc = nearDc;
    truck.theta = nearDc.thv + nearDc.homeLot.s / CONFIG.RADIUS;
    truck.z = nearDc.homeLot.z;
    truck.head = nearDc.homeLot.head;
    truck.speed = 0;
    truck.steer = 0;
    truck.battery = Math.max(truck.battery, 60);
    truck.camYaw = 0;
    truck.chasePitch = 0.25;
    truck.cabPitch = 0.02;
    truck.towTimer = 0;
    truck.mesh.visible = true;
    if (nearDc.parkedSemiMesh) nearDc.parkedSemiMesh.visible = false;
    dom.truckHud.classList.remove('hidden');
    applyTruckCameraMode();
    createDispatch(nearDc);
}

export function handleHitchKey() {
    if (!truck.active) return;
    const dc = truck.homeDc;
    if (truck.trailer) {
        const dS = wrapAngle(truck.theta - (dc.thv + dc.s / CONFIG.RADIUS)) * CONFIG.RADIUS;
        const dZ = truck.z - dc.z;
        if (Math.hypot(dS, dZ) > 95) {
            showToast('Return to the Distribution Center Trailer Yard to drop your trailer');
            return;
        }
        if (Math.abs(truck.speed) > 2.0) {
            showToast('Slow down to unhitch trailer');
            return;
        }
        detachTrailer(true);
        showToast('Trailer unhitched in yard');
    } else {
        const curS = wrapAngle(truck.theta - dc.thv) * CONFIG.RADIUS;
        let nearSlot = null;
        let best = 24;
        for (const sl of dc.yardSlots) {
            if (!sl.occupied) continue;
            const dd = Math.hypot(curS - sl.s, truck.z - sl.z);
            if (dd < best) { best = dd; nearSlot = sl; }
        }
        if (!nearSlot) {
            showToast('Pull up next to a trailer in the Trailer Yard to hitch');
            return;
        }
        attachTrailer(nearSlot);
        if (truck.dispatch && truck.dispatch.stage === 'HITCH') {
            truck.dispatch.stage = truck.dispatch.type === 'DC_TO_MARKET' ? 'LOAD_DC' : 'LOAD_FARM';
        }
    }
}

export function gotoNearestDC(toggleViewModeFn) {
    if (truck.active) { showToast('Park the semi in the Home Lot first (F)'); return; }
    if (uiState.ride) { showToast('Wait for maglev arrival'); return; }
    if (bike.on) toggleBike();

    const grp = activeCylGroup();
    const dcs = grp.userData.dcs;
    let vIdx = currentValleyIndex();
    const curDc = dcs[vIdx];
    const dS = wrapAngle(player.theta - (curDc.thv + curDc.homeLot.s / CONFIG.RADIUS)) * CONFIG.RADIUS;
    const dZ = player.z - curDc.homeLot.z;
    if (Math.hypot(dS, dZ) < 120) {
        vIdx = (vIdx + 1) % dcs.length;
    }
    const dc = dcs[vIdx];
    const spot = facToWorld(dc, -36, -14);
    player.theta = dc.thv + spot[0] / CONFIG.RADIUS;
    player.z = spot[1];
    player.h = 0;
    player.vh = 0;
    player.onGround = true;
    if (uiState.isExteriorView && toggleViewModeFn) toggleViewModeFn();
    showToast('Arrived at ' + dc.name + ' — walk to the emerald semi & press [F]');
}

function syncTruckVisualsAndHud() {
    const gAt = Math.max(0, groundAt(truck.theta, truck.z));
    positionOnCylinder(truck.mesh, truck.theta, truck.z, gAt + 0.08, truck.head);
    if (truck.mesh.userData.steeringWheel) {
        truck.mesh.userData.steeringWheel.rotation.z = -truck.steer * 3.8;
    }
    if (truck.trailer && truck.trailer.mesh) {
        const tgAt = Math.max(0, groundAt(truck.trailer.theta, truck.trailer.z));
        positionOnCylinder(truck.trailer.mesh, truck.trailer.theta, truck.trailer.z, tgAt + 0.08, truck.trailer.head);
    }

    const mph = Math.abs(truck.speed) * 2.23694;
    dom.thSpd.textContent = mph.toFixed(0) + ' mph';
    dom.hudSpeed.textContent = mph.toFixed(0) + ' mph';
    const bat = Math.round(truck.battery);
    dom.thBat.textContent = bat + '%';
    dom.thBatBar.style.width = bat + '%';
    dom.thBatBar.className = 'h-full transition-all duration-150 ' + (bat > 35 ? 'bg-emerald-400' : bat > 15 ? 'bg-amber-400' : 'bg-rose-500');
    dom.thBat.className = bat > 35 ? 'text-emerald-300' : bat > 15 ? 'text-amber-300' : 'text-rose-400';

    if (truck.trailer) {
        dom.thTrailer.textContent = truck.trailer.cargo ? 'Loaded: ' + truck.trailer.cargo.weight : '53ft Empty';
        dom.thTrailer.className = 'text-[10px] uppercase ' + (truck.trailer.cargo ? 'text-emerald-300' : 'text-sky-300');
    } else {
        dom.thTrailer.textContent = 'Bobtail';
        dom.thTrailer.className = 'text-[10px] uppercase text-amber-300';
    }

    const dp = truck.dispatch;
    dom.thTitle.textContent =
        truck.gpsMode === 'home'
            ? 'Returning to Home Lot'
            : truck.gpsMode === 'ev'
                ? 'Routing to EV SuperStop'
                : dp
                    ? 'Dispatch #' + dp.id + ': ' + dp.title
                    : 'Electric Semi Dispatch';
    dom.thPay.textContent = dp ? '+' + dp.pay.toLocaleString() + ' Aero' : '';

    const tgt = getActiveTruckTarget();
    if (tgt) {
        dom.thStep.textContent = tgt.label;
        dom.thSub.textContent = tgt.sub;
        const dS = wrapAngle(tgt.th - truck.theta) * CONFIG.RADIUS;
        const dZ = tgt.z - truck.z;
        const dist = Math.hypot(dS, dZ);
        const brg = wrapAngle(Math.atan2(dZ, dS) - truck.head);
        const arrow = Math.abs(brg) < 0.45 ? '▲' : Math.abs(brg) > 2.65 ? '▼' : brg > 0 ? '▶' : '◀';
        dom.thDir.textContent = dist >= 1000 ? arrow + ' ' + (dist / 1000).toFixed(2) + ' km' : arrow + ' ' + Math.round(dist) + ' m';
    }
}

export function updateTruck(dt) {
    attachTruckToActiveCyl();

    // 1. Automatic EV Roadside Tow countdown when depleted
    if (truck.towTimer > 0) {
        truck.towTimer -= dt;
        truck.speed = 0;
        dom.thProgWrap.classList.remove('hidden');
        dom.thProgLabel.textContent = 'EV Roadside Tow to Megacharger...';
        const pct = Math.min(100, Math.round((1 - Math.max(0, truck.towTimer) / 2.2) * 100));
        dom.thProgPct.textContent = pct + '%';
        dom.thProgBar.style.width = pct + '%';

        if (truck.towTimer <= 0 && truck.towTarget) {
            const ev = truck.towTarget;
            const stall = ev.stalls[1] || { s: ev.s, z: ev.z };
            truck.theta = ev.thv + stall.s / CONFIG.RADIUS;
            truck.z = stall.z;
            truck.head = ev.head;
            truck.speed = 0;
            truck.battery = 5;
            if (truck.trailer) {
                const hs = -2.8 * Math.cos(truck.head);
                const hz = -2.8 * Math.sin(truck.head);
                truck.trailer.theta = truck.theta + hs / CONFIG.RADIUS;
                truck.trailer.z = truck.z + hz;
                truck.trailer.head = truck.head;
            }
            if (truck.dispatch) {
                truck.dispatch.pay = Math.max(200, truck.dispatch.pay - 1000);
            } else {
                economy.aero = Math.max(0, economy.aero - 1000);
                updateEconomyHud();
            }
            truck.towTarget = null;
            showToast('Towed to ' + ev.name + ' (-1,000 Aero penalty). Megacharging now!');
        }
        syncTruckVisualsAndHud();
        return;
    }

    // 2. Throttle, Braking & Regenerative Coasting
    const maxFwd = truck.trailer ? 31.3 : 35.8;
    const maxRev = -8.5;
    const accel = truck.trailer ? 5.2 : 7.0;
    const brake = keys['Space'];

    if (brake) {
        const dec = 22 * dt;
        if (Math.abs(truck.speed) <= dec) truck.speed = 0;
        else truck.speed -= Math.sign(truck.speed) * dec;
    } else if (keys['KeyW'] && truck.battery > 0) {
        if (truck.speed < 0) truck.speed = Math.min(0, truck.speed + 18 * dt);
        else truck.speed = Math.min(maxFwd, truck.speed + accel * dt);
    } else if (keys['KeyS'] && truck.battery > 0) {
        if (truck.speed > 0.3) truck.speed = Math.max(0, truck.speed - 17 * dt);
        else truck.speed = Math.max(maxRev, truck.speed - 4.5 * dt);
    } else {
        const drag = (2.1 + 0.0014 * truck.speed * truck.speed) * dt;
        if (Math.abs(truck.speed) <= drag) truck.speed = 0;
        else truck.speed -= Math.sign(truck.speed) * drag;
    }

    // 3. Smooth Speed-Sensitive Steering
    const steerInput = (keys['KeyD'] ? 1 : 0) - (keys['KeyA'] ? 1 : 0);
    const speedFrac = Math.min(1, Math.abs(truck.speed) / 30);
    const maxLock = 0.48 * (1 - 0.68 * speedFrac);
    if (steerInput !== 0) {
        truck.steer += steerInput * 1.15 * dt;
        truck.steer = Math.max(-maxLock, Math.min(maxLock, truck.steer));
    } else {
        const rec = (2.4 + 2.8 * speedFrac) * dt;
        if (Math.abs(truck.steer) <= rec) truck.steer = 0;
        else truck.steer -= Math.sign(truck.steer) * rec;
    }

    const wheelbase = 6.2;
    const angularVel = (truck.speed / wheelbase) * Math.tan(truck.steer);
    truck.head += angularVel * dt;

    const ds = Math.cos(truck.head) * truck.speed * dt;
    const dz = Math.sin(truck.head) * truck.speed * dt;
    const nz = Math.max(-CONFIG.LENGTH / 2 + 140, Math.min(CONFIG.LENGTH / 2 - 140, truck.z + dz));
    const nt = truck.theta + ds / CONFIG.RADIUS;

    if (!cityBlocked(nt, nz, 1.8)) {
        truck.theta = nt;
        truck.z = nz;
    } else {
        truck.speed *= -0.15;
    }

    // Articulated 53-ft trailer kinematics
    if (truck.trailer) {
        const tr = truck.trailer;
        const hitchTh = truck.theta + (-2.8 * Math.cos(truck.head)) / CONFIG.RADIUS;
        const hitchZ = truck.z + -2.8 * Math.sin(truck.head);
        const trLen = 12.8;
        tr.head += (truck.speed / trLen) * Math.sin(truck.head - tr.head) * dt;
        const rel = wrapAngle(truck.head - tr.head);
        if (Math.abs(rel) > 1.35) tr.head = truck.head - Math.sign(rel) * 1.35;
        tr.theta = hitchTh;
        tr.z = hitchZ;
    }

    // 4. EV Battery Drain & Roadside Tow
    const drainRate = truck.trailer ? 0.0024 : 0.0016;
    if (Math.abs(truck.speed) > 0.2) {
        truck.battery = Math.max(0, truck.battery - Math.abs(truck.speed) * dt * drainRate);
    }
    if (truck.battery <= 0 && !truck.charging) {
        const ev = findNearestEVStop(truck.theta, truck.z);
        if (ev) {
            truck.towTarget = ev;
            truck.towTimer = 2.2;
            showToast('EV Battery depleted! Calling roadside tow (-1,000 Aero)...');
        }
    }

    // 5. EV SuperStop & DC Home Charger Detection
    const grp = activeCylGroup();
    const V = grp.userData.valleys[((Math.round(truck.theta / (2 * Math.PI / 3)) % 3) + 3) % 3];
    const curS = wrapAngle(truck.theta - V.thv) * CONFIG.RADIUS;
    let inCharger = false;
    for (const st of V.stops) {
        if (Math.hypot(curS - st.s, truck.z - st.z) < 34) { inCharger = true; break; }
        for (const sl of st.stalls) {
            if (Math.hypot(curS - sl.s, truck.z - sl.z) < 15) { inCharger = true; break; }
        }
        if (inCharger) break;
    }
    if (!inCharger && truck.homeDc && Math.hypot(curS - truck.homeDc.homeLot.s, truck.z - truck.homeDc.homeLot.z) < 18) {
        inCharger = true;
    }

    const wasCharging = truck.charging;
    truck.charging = inCharger && Math.abs(truck.speed) < 2.8 && truck.battery < 99.9;
    if (truck.charging) {
        if (!wasCharging) showToast('Connected to Megacharger — recharging EV Semi...');
        truck.battery = Math.min(100, truck.battery + 28 * dt);
        if (truck.battery >= 99.9) {
            truck.battery = 100;
            truck.charging = false;
            if (truck.gpsMode === 'ev') truck.gpsMode = 'dispatch';
            showToast('EV Semi fully charged (100%)!');
        }
    }

    // 6. Dispatch Loading / Unloading
    const dp = truck.dispatch;
    let progActive = false;
    if (dp && !truck.charging) {
        const tgt = getActiveTruckTarget();
        if (tgt && dp.stage !== 'HITCH' && truck.gpsMode === 'dispatch') {
            const dS = wrapAngle(truck.theta - tgt.th) * CONFIG.RADIUS;
            const dZ = truck.z - tgt.z;
            const dist = Math.hypot(dS, dZ);
            if (dist < tgt.radius && Math.abs(truck.speed) < 2.5) {
                progActive = true;
                dp.progress = Math.min(100, dp.progress + 42 * dt);
                const isLoad = dp.stage === 'LOAD_FARM' || dp.stage === 'LOAD_DC';
                dom.thProgWrap.classList.remove('hidden');
                dom.thProgLabel.textContent = (isLoad ? 'Loading ' : 'Unloading ') + dp.cargo.name + '...';
                dom.thProgPct.textContent = Math.round(dp.progress) + '%';
                dom.thProgBar.style.width = dp.progress + '%';

                if (dp.progress >= 100) {
                    dp.progress = 0;
                    if (dp.stage === 'LOAD_FARM') {
                        if (truck.trailer) truck.trailer.cargo = dp.cargo;
                        dp.stage = dp.type === 'FARM_TO_DC' ? 'DELIVER_DC' : 'DELIVER_MARKET';
                        showToast('Loaded ' + dp.cargo.name + '! Proceed to delivery bay.');
                    } else if (dp.stage === 'LOAD_DC') {
                        if (truck.trailer) truck.trailer.cargo = dp.cargo;
                        dp.stage = 'DELIVER_MARKET';
                        showToast('Loaded ' + dp.cargo.name + '! Deliver to ' + dp.city.mkt.name + '.');
                    } else if (dp.stage === 'DELIVER_DC' || dp.stage === 'DELIVER_MARKET') {
                        if (truck.trailer) truck.trailer.cargo = null;
                        economy.aero += dp.pay;
                        economy.loadsCompleted++;
                        updateEconomyHud();
                        showToast('Delivery complete! Earned +' + dp.pay.toLocaleString() + ' Aero!');
                        createDispatch(truck.homeDc);
                    }
                }
            } else {
                dp.progress = Math.max(0, dp.progress - 30 * dt);
            }
        }
    }

    if (truck.charging) {
        dom.thProgWrap.classList.remove('hidden');
        dom.thProgLabel.textContent = '⚡ Megacharging EV Semi...';
        dom.thProgPct.textContent = Math.round(truck.battery) + '%';
        dom.thProgBar.style.width = truck.battery + '%';
    } else if (!progActive) {
        dom.thProgWrap.classList.add('hidden');
    }

    player.theta = truck.theta;
    player.z = truck.z;
    player.h = 0;

    syncTruckVisualsAndHud();
}
