/**
 * File: src/main.js
 * O'NEILL CYLINDER (ISLAND THREE) — Main Three.js Entrypoint & Simulation Loop
 * Keeps Spawn Plaza intact while starting the player in a randomly assigned city apartment
 * inside Cylinder A's starting city, with modular Back-slot hoverbike ([B] place / [F] ride),
 * Equipment & Aero Card ([P]), Home Sky-Beacon ([K]), Electric Semi, Forklift & Yard Dogs.
 */

import * as THREE from 'three';
import { CONFIG, SPEED_MODES, CLOUD_COROT } from './config.js';
import { DEV_CONFIG } from './devMode.js';
import {
    world,
    player,
    extCam,
    keys,
    uiState,
    bike,
    truck,
    forklift,
    yardDog,
    shuttleRide,
    built,
    activeCylGroup
} from './state.js';
import { groundAt } from './math.js';
import { dom, initDom, showToast, updateEconomyHud, updateTelemetryHud } from './ui/hud.js';
import { setupEvents } from './ui/input.js';
import { initPlayerEquipment } from './player/equipment.js';
import {
    ISLAND_THREE_CENTER_DIST,
    buildONeillCylinder,
    buildConnectingBridges,
    buildStarfield,
    updateDayNight,
    updateLightFrame
} from './world/cylinder.js';
import { buildCity } from './world/cities.js';
import { assignStarterApartment } from './world/ownership.js';
import { updateHomeBeacon } from './world/homeBeacon.js';
import { updateWeather } from './world/weather.js';
import { updateGroundWetness } from './world/groundWetness.js';
import { updateModuleExplorer } from './world/architecture/moduleExplorer.js';
import { updateWorldStreaming } from './world/streaming.js';
import {
    isBlocked3D,
    getSupportHeight,
    getCeilingHeight
} from './world/collision.js';
import { updateRide, updateMaglevCamera } from './vehicles/maglev.js';
import { updateBike, updateParkedBike } from './vehicles/hoverbike.js';
import { updateParkChargers } from './world/cityBlocks/parkChargers.js';
import { updateTruck } from './vehicles/semi.js';
import { updateForklift, updateForkliftCamera } from './vehicles/forklift.js';
import { updateYardDogs, updateYardDogCamera } from './vehicles/yardDog.js';
import {
    initInterCylinderShuttles,
    updateInterCylinderShuttles,
    updateShuttleCamera
} from './world/shuttle/shuttleSystem.js';
import { updateBeaconVisual } from './logistics/dispatch.js';
import { positionOnCylinder } from './world/assets.js';
import { updateInteriors, preloadBuildingInterior } from './world/interiors.js';
import { updateHydrology } from './world/hydrology.js';
import { updateDCOps } from './logistics/dcOps.js';
import { updateCursorMode } from './ui/cursorMode.js';
import { holodeck } from './world/holodeck/holodeckState.js';
import { updateHolodeck } from './world/holodeck/holodeckEngine.js';

let lastTime = performance.now();
let truckDeckElev = 0;

/**
 * Display a visible diagnostic banner if an unexpected runtime error occurs during boot or render.
 */
function showBootError(err) {
    console.error('[Island Three Runtime Error]', err);
    const msg = err && (err.stack || err.message) ? String(err.stack || err.message) : String(err);
    let box = document.getElementById('boot-error-banner');
    if (!box) {
        box = document.createElement('div');
        box.id = 'boot-error-banner';
        box.className =
            'fixed bottom-4 left-4 right-4 z-50 max-w-2xl mx-auto rounded-xl p-3 ' +
            'bg-rose-950/95 border border-rose-400/60 text-rose-100 text-xs font-mono shadow-2xl whitespace-pre-wrap';
        document.body.appendChild(box);
    }
    box.textContent = `Runtime Error:\n${msg.slice(0, 600)}`;
}

window.addEventListener('error', (e) => {
    if (e.error) showBootError(e.error);
});
window.addEventListener('unhandledrejection', (e) => {
    if (e.reason) showBootError(e.reason);
});

/**
 * Seat the player inside a randomly assigned apartment in Valley 0's starting city
 * (while keeping Spawn Plaza & the woodland trail intact right outside the city!).
 */
function spawnPlayerInCityApartment() {
    const V0 = world.cylAGroup?.userData?.valleys?.[0];
    if (!V0 || !V0.cs || !V0.cs.length) return;

    const startCity = V0.cs.reduce((a, b) =>
        Math.hypot(b.sc, b.zc - 26) < Math.hypot(a.sc, a.zc - 26) ? b : a
    );

    if (!startCity.built) {
        buildCity(startCity, world.cylAGroup);
        built.cities.push(startCity);
    }

    const apt = assignStarterApartment(startCity);

    // Dev Mode convenience: spawn directly on City Hall's front civic plaza facing the grand portico!
    const cityHall = DEV_CONFIG.spawnAtCityHall && startCity.buildings
        ? startCity.buildings.find(b => b.type === 'city_hall')
        : null;
    if (cityHall) {
        const ca = Math.cos(startCity.a);
        const sa = Math.sin(startCity.a);
        const originS = cityHall.originS != null ? cityHall.originS : (startCity.sc + cityHall.lx * ca - cityHall.ly * sa);
        const originZ = cityHall.originZ != null ? cityHall.originZ : (startCity.zc + cityHall.lx * sa + cityHall.ly * ca);
        const rot = startCity.a + (cityHall.rotOff || 0);
        const facing = cityHall.facing || 1;
        const rc = Math.cos(rot);
        const rs = Math.sin(rot);
        const isOverwalkHall = cityHall.overwalkModuleId === 'm8_city_hall';
        const frontDist = isOverwalkHall ? 22.5 : 40.0; // Overwalk +5.0 m Ceremonial Promenade vs Classic travertine forecourt
        const lz = frontDist * facing;
        const spawnS = originS - lz * rs;
        const spawnZ = originZ + lz * rc;

        if (isOverwalkHall) {
            preloadBuildingInterior(cityHall);
        }

        player.cylinder = startCity.cyl;
        player.theta = startCity.thv + spawnS / CONFIG.RADIUS;
        player.z = spawnZ;
        // Look directly back toward City Hall's entrance `(dux = 0, duz = -1)`
        const dlz = -facing;
        player.yaw = Math.atan2(-dlz * rs, dlz * rc);
        player.pitch = 0.04;
        player.vh = 0;
        player.onGround = true;

        const baseH = (startCity.baseH || 0) + (cityHall.elevOff || 0);
        const gAt = groundAt(player.theta, player.z);
        if (isOverwalkHall) {
            player.h = Math.max(0, (baseH + 5.04) - gAt);
        } else {
            const supH = getSupportHeight(player.theta, player.z, baseH + 1.0, 0.42);
            player.h = Math.max(0, supH - gAt);
        }

        showToast(isOverwalkHall
            ? 'DEV SPAWN • Overwalk City Hall Civic Plaza (Library & Civic District nearby)'
            : 'DEV SPAWN • City Hall Civic Plaza (Library & Civic District nearby)');
        return;
    }

    if (apt) {
        player.cylinder = apt.cyl;
        player.theta = apt.theta;
        player.z = apt.z;
        player.yaw = apt.yaw;
        player.pitch = -0.04;
        player.vh = 0;
        player.onGround = true;

        preloadBuildingInterior(apt.building);
        const gAt = groundAt(player.theta, player.z);
        player.h = Math.max(0, apt.absElev - gAt);

        showToast(`Welcome home! Apt ${apt.unitNum} (Floor ${apt.floor + 1}) • [K] Home Beacon • [P] Equipment`);
    } else {
        player.cylinder = startCity.cyl;
        player.theta = startCity.thv + startCity.sc / CONFIG.RADIUS;
        player.z = startCity.zc + 30;
        player.h = 0;
        player.onGround = true;
    }
}

function init() {
    try {
        initDom();

        world.scene = new THREE.Scene();
        world.scene.background = new THREE.Color(0x020612);

        world.camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.2, 480000);

        world.renderer = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: true });
        world.renderer.setSize(window.innerWidth, window.innerHeight);
        world.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        dom.canvasContainer.appendChild(world.renderer.domElement);

        world.ambientLight = new THREE.AmbientLight(0xdbeafe, 0.72);
        world.scene.add(world.ambientLight);

        world.hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x1e3a28, 0.65);
        world.scene.add(world.hemiLight);

        world.sunLight = new THREE.DirectionalLight(0xfffbeb, 1.35);
        world.sunLight.position.set(18000, 26000, 12000);
        world.scene.add(world.sunLight);

        world.cylAGroup = buildONeillCylinder('Cylinder A', 1);
        world.cylAGroup.position.set(0, 0, 0);
        world.scene.add(world.cylAGroup);

        world.cylBGroup = buildONeillCylinder('Cylinder B', 42);
        world.cylBGroup.position.set(ISLAND_THREE_CENTER_DIST, 0, 0);
        world.scene.add(world.cylBGroup);

        world.bridgeGroup = buildConnectingBridges();
        world.scene.add(world.bridgeGroup);

        initInterCylinderShuttles();

        world.starfield = buildStarfield();
        world.scene.add(world.starfield);

        initPlayerEquipment();
        spawnPlayerInCityApartment();

        updateEconomyHud();
        setupEvents();

        if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
            dom.touchControls.classList.remove('hidden');
            dom.touchControls.classList.add('flex');
        }

        lastTime = performance.now();
        animate();
    } catch (err) {
        showBootError(err);
    }
}

function updateSemiCamera(camera, activeGroup) {
    const worldTheta = truck.theta + activeGroup.rotation.z;
    const gAt = truckDeckElev;
    const baseR = CONFIG.RADIUS - gAt - 0.08;
    const basePos = new THREE.Vector3(
        activeGroup.position.x + Math.sin(worldTheta) * baseR,
        activeGroup.position.y - Math.cos(worldTheta) * baseR,
        truck.z
    );

    const upVec = new THREE.Vector3(-Math.sin(worldTheta), Math.cos(worldTheta), 0).normalize();
    const sAxis = new THREE.Vector3(Math.cos(worldTheta), Math.sin(worldTheta), 0).normalize();
    const zAxis = new THREE.Vector3(0, 0, 1);

    const truckFwd = new THREE.Vector3()
        .addScaledVector(sAxis, Math.cos(truck.head))
        .addScaledVector(zAxis, Math.sin(truck.head))
        .normalize();
    const truckRight = new THREE.Vector3().crossVectors(truckFwd, upVec).normalize();

    const viewHead = truck.head + truck.camYaw;
    const viewFwd = new THREE.Vector3()
        .addScaledVector(sAxis, Math.cos(viewHead))
        .addScaledVector(zAxis, Math.sin(viewHead))
        .normalize();

    camera.up.copy(upVec);

    if (truck.cabView) {
        const eyePos = basePos.clone()
            .addScaledVector(truckFwd, 0.55)
            .addScaledVector(upVec, 2.68)
            .addScaledVector(truckRight, -0.62);
        const lookDir = new THREE.Vector3()
            .addScaledVector(viewFwd, Math.cos(truck.cabPitch))
            .addScaledVector(upVec, Math.sin(truck.cabPitch))
            .normalize();
        camera.position.copy(eyePos);
        camera.lookAt(eyePos.x + lookDir.x * 100, eyePos.y + lookDir.y * 100, eyePos.z + lookDir.z * 100);
    } else {
        const pivot = basePos.clone().addScaledVector(upVec, 3.2);
        const dist = truck.trailer ? 22.0 : 15.5;
        const camPos = pivot.clone()
            .addScaledVector(viewFwd, -dist * Math.cos(truck.chasePitch))
            .addScaledVector(upVec, dist * Math.sin(truck.chasePitch));
        const lookTarget = pivot.clone().addScaledVector(viewFwd, 4.0);
        camera.position.copy(camPos);
        camera.lookAt(lookTarget);
    }
}

function animate() {
    requestAnimationFrame(animate);

    const now = performance.now();
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    // Isolated Sensory Deprivation Pod Holodeck Simulation Loop
    if (holodeck.active && holodeck.scene) {
        updateCursorMode();
        updateHolodeck(dt);
        updateModuleExplorer();
        world.renderer.render(holodeck.scene, world.camera);
        return;
    }

    // Counter-rotate twin O'Neill cylinders
    world.cylAGroup.rotation.z += CONFIG.OMEGA * dt;
    world.cylBGroup.rotation.z -= CONFIG.OMEGA * dt;
    world.cylAGroup.userData.clouds.rotation.z = -(1 - CLOUD_COROT) * world.cylAGroup.rotation.z;
    world.cylBGroup.userData.clouds.rotation.z = -(1 - CLOUD_COROT) * world.cylBGroup.rotation.z;

    updateDayNight(dt);
    updateLightFrame();
    updateBeaconVisual(now * 0.001);
    updateHomeBeacon(now * 0.001);
    updateHydrology(dt);
    updateInterCylinderShuttles(dt);

    let moveSpeed = SPEED_MODES[uiState.speedModeIndex].speed;
    if (keys['ShiftLeft'] || keys['ShiftRight']) moveSpeed *= 1.8;

    if (!uiState.isExteriorView) {
        updateWorldStreaming();
        updateDCOps(dt);
        updateInteriors(dt);
        updateCursorMode();
        updateParkedBike(dt);
        updateParkChargers(dt);
        const activeGroup = activeCylGroup();

        if (shuttleRide.active) {
            updateForklift(dt);
            updateYardDogs(dt);
            updateRide(dt);
            updateShuttleCamera(world.camera);
        } else if (truck.active) {
            updateYardDogs(dt);
            updateTruck(dt);
            updateRide(dt);

            const rawG = groundAt(truck.theta, truck.z);
            const probeY = Math.max(rawG, truckDeckElev || rawG, 0) + 1.2;
            const supH = getSupportHeight(truck.theta, truck.z, probeY, 1.4);
            truckDeckElev = Math.max(rawG, supH);
            player.h = Math.max(0, truckDeckElev - rawG);
            if (truck.mesh) {
                positionOnCylinder(truck.mesh, truck.theta, truck.z, truckDeckElev + 0.08, truck.head);
            }
            if (truck.trailer && truck.trailer.mesh) {
                const trRawG = groundAt(truck.trailer.theta, truck.trailer.z);
                const trSupH = getSupportHeight(truck.trailer.theta, truck.trailer.z, truckDeckElev + 1.2, 1.4);
                const trElev = Math.max(trRawG, trSupH);
                positionOnCylinder(truck.trailer.mesh, truck.trailer.theta, truck.trailer.z, trElev + 0.08, truck.trailer.head);
            }

            updateSemiCamera(world.camera, activeGroup);
        } else if (forklift.active) {
            updateYardDogs(dt);
            updateForklift(dt);
            updateRide(dt);
            updateForkliftCamera(world.camera, activeGroup);
        } else if (yardDog.active) {
            updateForklift(dt);
            updateYardDogs(dt);
            updateRide(dt);
            updateYardDogCamera(world.camera, activeGroup);
        } else {
            updateForklift(dt);
            updateYardDogs(dt);
            updateRide(dt);

            if (uiState.ride) {
                updateMaglevCamera(world.camera, activeGroup);
            } else {
                let forward = 0;
                let right = 0;
                if (keys['KeyW']) forward += 1;
                if (keys['KeyS']) forward -= 1;
                if (keys['KeyD']) right += 1;
                if (keys['KeyA']) right -= 1;

                if (bike.on) {
                    updateBike(dt, forward, right);
                } else {
                    const prevG = groundAt(player.theta, player.z);
                    const prevAbsElev = prevG + player.h;

                    if (forward !== 0 || right !== 0) {
                        const mag = Math.hypot(forward, right);
                        forward /= mag;
                        right /= mag;
                        const cosY = Math.cos(player.yaw);
                        const sinY = Math.sin(player.yaw);
                        const totalDz = (forward * cosY + right * sinY) * moveSpeed * dt;
                        const totalDs = (-forward * sinY + right * cosY) * moveSpeed * dt;
                        const moveDist = Math.hypot(totalDz, totalDs);
                        const substeps = moveSpeed > 40 ? 1 : Math.max(1, Math.min(12, Math.ceil(moveDist / 0.35)));
                        const stepDz = totalDz / substeps;
                        const stepDs = totalDs / substeps;

                        // Predictive step-up headroom & escape-safe unsticking (`PERF-04`)
                        const canStepWorld = (curT, curZ, curElev, candT, candZ) => {
                            if (moveSpeed > 40) return true;
                            const candSup = player.onGround ? getSupportHeight(candT, candZ, curElev, 0.42) : curElev;
                            const stepUpElev = (player.onGround && candSup > curElev && candSup <= curElev + 0.55) ? candSup : curElev;
                            const clearAtTarget = stepUpElev > curElev
                                ? !isBlocked3D(candT, candZ, stepUpElev, 0.45, 1.75)
                                : !isBlocked3D(candT, candZ, curElev, 0.45, 1.75);
                            if (clearAtTarget) {
                                const ceilH = getCeilingHeight(candT, candZ, stepUpElev, 0.26);
                                if (ceilH >= stepUpElev + 1.78) return true;
                            }
                            // If already pinched beneath an overhead slab, forbid stepping onto a higher surface
                            // while always allowing flat or downhill retreat in any torso-clear direction!
                            const curCeil = getCeilingHeight(curT, curZ, curElev, 0.26);
                            if (curCeil < curElev + 1.78 && !isBlocked3D(candT, candZ, curElev, 0.45, 1.15)) {
                                const footCur = getSupportHeight(curT, curZ, curElev, 0.08);
                                const footNext = getSupportHeight(candT, candZ, curElev, 0.08);
                                if (footNext <= footCur + 0.01) {
                                    return true;
                                }
                            }
                            return false;
                        };

                        for (let si = 0; si < substeps; si++) {
                            const curStepElev = groundAt(player.theta, player.z) + player.h;
                            const nz = Math.max(-CONFIG.LENGTH / 2 + 40, Math.min(CONFIG.LENGTH / 2 - 40, player.z + stepDz));
                            const nt = player.theta - stepDs / CONFIG.RADIUS;

                            if (canStepWorld(player.theta, player.z, curStepElev, nt, nz)) {
                                player.z = nz;
                                player.theta = nt;
                            } else if (canStepWorld(player.theta, player.z, curStepElev, player.theta, nz)) {
                                player.z = nz;
                            } else if (canStepWorld(player.theta, player.z, curStepElev, nt, player.z)) {
                                player.theta = nt;
                            }
                        }
                    }

                    const gAtPhys = groundAt(player.theta, player.z);
                    player.h = Math.max(0, prevAbsElev - gAtPhys);

                    const curElev = gAtPhys + player.h;
                    const supportH = getSupportHeight(player.theta, player.z, curElev, 0.42);
                    const supportRel = Math.max(0, supportH - gAtPhys);

                    if (player.onGround) {
                        if (player.h > supportRel + 0.26) {
                            player.onGround = false;
                            player.vh = 0;
                        } else if (supportH <= curElev || getCeilingHeight(player.theta, player.z, supportH, 0.26) >= supportH + 1.78) {
                            player.h = supportRel;
                        }
                    }

                    if (!player.onGround) {
                        const prevElev = gAtPhys + player.h;
                        player.vh -= CONFIG.GRAVITY * dt;
                        let nextH = player.h + player.vh * dt;

                        if (player.vh > 0) {
                            const ceilH = getCeilingHeight(player.theta, player.z, prevElev, 0.42);
                            if (gAtPhys + nextH + CONFIG.PLAYER_HEIGHT > ceilH) {
                                nextH = Math.max(player.h, ceilH - CONFIG.PLAYER_HEIGHT - gAtPhys);
                                player.vh = 0;
                            }
                        }

                        if (player.vh <= 0) {
                            const landSupH = getSupportHeight(player.theta, player.z, prevElev, 0.42);
                            const landRel = Math.max(0, landSupH - gAtPhys);
                            if (nextH <= landRel) {
                                nextH = landRel;
                                player.vh = 0;
                                player.onGround = true;
                            }
                        }
                        player.h = nextH;
                    }
                }

                const worldTheta = player.theta + activeGroup.rotation.z;
                const gAt = groundAt(player.theta, player.z);
                const eyeOffset = bike.on ? 1.55 : CONFIG.PLAYER_HEIGHT;
                const eyeR = CONFIG.RADIUS - eyeOffset - player.h - gAt;

                const px = activeGroup.position.x + Math.sin(worldTheta) * eyeR;
                const py = activeGroup.position.y - Math.cos(worldTheta) * eyeR;
                const pz = player.z;
                world.camera.position.set(px, py, pz);

                const upVec = new THREE.Vector3(-Math.sin(worldTheta), Math.cos(worldTheta), 0).normalize();
                const zAxis = new THREE.Vector3(0, 0, 1);
                const rightVec = new THREE.Vector3().crossVectors(zAxis, upVec).normalize();

                const lookDir = new THREE.Vector3()
                    .addScaledVector(zAxis, Math.cos(player.pitch) * Math.cos(player.yaw))
                    .addScaledVector(rightVec, -Math.cos(player.pitch) * Math.sin(player.yaw))
                    .addScaledVector(upVec, Math.sin(player.pitch))
                    .normalize();

                world.camera.up.copy(upVec);
                world.camera.lookAt(px + lookDir.x * 100, py + lookDir.y * 100, pz + lookDir.z * 100);
            }
        }
    } else {
        const midX = ISLAND_THREE_CENTER_DIST / 2;
        const cx = midX + Math.sin(extCam.angleX) * Math.cos(extCam.angleY) * extCam.distance;
        const cy = Math.sin(extCam.angleY) * extCam.distance;
        const cz = Math.cos(extCam.angleX) * Math.cos(extCam.angleY) * extCam.distance;
        world.camera.up.set(0, 1, 0);
        world.camera.position.set(cx, cy, cz);
        world.camera.lookAt(midX, 0, 0);
    }

    updateWeather(dt);
    updateGroundWetness(dt);
    updateTelemetryHud();
    updateModuleExplorer();
    world.renderer.render(world.scene, world.camera);
}

window.addEventListener('DOMContentLoaded', init);