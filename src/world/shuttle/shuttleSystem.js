/**
 * File: src/world/shuttle/shuttleSystem.js
 * Arm-Synchronized Inter-Cylinder Shuttle System (Level H-Rail Dock + Literal Side-of-Arm Rails)
 *
 * 100% locked to the physical live rotation of Cylinder A (`cylAGroup.rotation.z`) and
 * Cylinder B (`cylBGroup.rotation.z === -cylAGroup.rotation.z`):
 *  - Shuttles NEVER launch before the Connecting Arm arrives and NEVER arrive after it passes!
 *  - Dual shuttle rails run on the LITERAL SIDES of the Connecting Arm (`y = +146` Cyan A→B,
 *    `y = -146` Amber B→A at `z = zArm`).
 *  - Inside every station, shuttles ride a flat, level railway **H-Rail**:
 *      * Bottom-Left (`ux = -9.5`): Input Rail from the arm's inbound side
 *      * Curved H-Switch Crossover (`uz = -50 -> -24`): Shuttle switches sides smoothly like a train
 *      * Top-Right (`ux = +9.5, uz = -6.5`, 0° pitch!): Horizontal Station Boarding Dock
 *      * Bottom-Right (`ux = +9.5`): Output Rail leading DOWN & OUT through the End-Cap Bulkhead
 *        tunnel directly onto the literal side of the passing Connecting Arm!
 *  - Exposes live dynamic 3D OBB hull colliders to `shuttleStation.js` so players cannot walk through shuttles.
 */

import * as THREE from 'three';
import { CONFIG, SPEED_MODES } from '../../config.js';
import {
    world,
    player,
    bike,
    truck,
    forklift,
    yardDog,
    uiState,
    shuttleRide
} from '../../state.js';
import { riverS, groundAt, wrapAngle } from '../../math.js';
import { DATUM, renderedTerrainH } from '../terrain.js';
import { ISLAND_THREE_CENTER_DIST } from '../cylinder.js';
import { positionOnCylinder } from '../assets.js';
import { unloadActiveInterior, preloadBuildingInterior } from '../interiors.js';
import { dom, showToast } from '../../ui/hud.js';
import {
    createInterCylinderShuttleMesh,
    syncShuttleCargoVisuals,
    createShuttleStationExteriorShell
} from './shuttleMesh.js';
import { openShuttleConsoleUI, updateShuttlePassengerHud } from './shuttleUI.js';

const TWO_PI = Math.PI * 2;
const FOUR_REV = Math.PI * 8; // 4 full cylinder revolutions = 1 complete round trip (A -> B -> A)

const ARM_Z_OFFSET = 650;                  // Matches `buildConnectingBridges()` in `cylinder.js`
const ARM_SIDE_Y = 146;                    // Center of literal +Y / -Y side rails on the arm
const ARM_TRACK_SURFACE_Y = 161.4;         // Outer riding surface atop the Cyan/Amber rail strip (`160.2 + 1.1`)
const ARM_RIM_X = CONFIG.RADIUS + 60;      // Outer-rim arm merge X (`4,060 m` / `55,940 m`)
const RAIL_ANG = ARM_SIDE_Y / CONFIG.RADIUS;

// Level H-Rail canonical track coordinates inside & behind each station
const RAIL_IN_UX = -9.5;   // Bottom-Left of H (Input / Arrival from Arm)
const RAIL_OUT_UX = 9.5;   // Bottom-Right & Top-Right of H (Horizontal Station Dock & Output to Arm)
const DOCK_UZ = -6.5;      // Centered neatly beside the East Boarding Platform (`uz: -15.5 .. +2.5`)
const TRACK_DECK_Y = 0.44; // Flush atop the level steel rails (`y0 = 0.34 + 0.10`)

// Angular windows (in cylinder rotation radians) for rolling out to the arm & rolling in across the H-rail
const ROLL_OUT_RAD = 0.20; // ~4 s before arm passes: rolls down Output rail -> down & out onto arm side!
const ROLL_IN_RAD = 0.30;  // ~6 s after arm passes: enters Input tunnel -> rides H-switch -> docks horizontally!

const stations = new Map(); // 'A-N' | 'A-S' | 'B-N' | 'B-S'
const shuttles = [];
let initialized = false;

// Reusable scratch vectors
const TMP_P0 = new THREE.Vector3();
const TMP_P1 = new THREE.Vector3();
const TMP_P2 = new THREE.Vector3();
const TMP_UP_A = new THREE.Vector3();
const TMP_UP_B = new THREE.Vector3();
const TMP_FWD_A = new THREE.Vector3();
const TMP_FWD_B = new THREE.Vector3();
const TMP_FWD = new THREE.Vector3();
const TMP_RIGHT = new THREE.Vector3();
const TMP_UP = new THREE.Vector3();
const TMP_MAT = new THREE.Matrix4();

const modPos = (v, m) => ((v % m) + m) % m;
const smooth = (t) => {
    const c = Math.max(0, Math.min(1, t));
    return c * c * (3 - 2 * c);
};
const smoothDeriv = (t) => {
    const c = Math.max(0, Math.min(1, t));
    return 6 * c * (1 - c);
};

function getStation(cyl, endKey) {
    return stations.get(`${cyl}-${endKey}`) || null;
}

function getRotA() {
    return world.cylAGroup ? world.cylAGroup.rotation.z : 0;
}

/**
 * Compute the 4 exact rotation milestones inside `[0, 8*PI)` for a corridor (`stA` ↔ `stB`),
 * guaranteeing every launch and every arrival happens AT THE EXACT MOMENT the physical arm side passes!
 */
function getCorridorMilestones(stA, stB) {
    const thA = stA.thv + stA.s / CONFIG.RADIUS;
    const thB = stB.thv + stB.s / CONFIG.RADIUS;

    // Cyl A (`wThA = thA + rotA`): +Y arm side at +PI/2 + RAIL_ANG, -Y arm side at +PI/2 - RAIL_ANG
    const baseOutA = modPos(Math.PI * 0.5 + RAIL_ANG - thA, TWO_PI);
    const baseInA = modPos(Math.PI * 0.5 - RAIL_ANG - thA, TWO_PI);

    // Cyl B (`wThB = thB - rotA`): +Y arm side at -PI/2 - RAIL_ANG, -Y arm side at -PI/2 + RAIL_ANG
    const baseInB = modPos(Math.PI * 0.5 + RAIL_ANG + thB, TWO_PI);
    const baseOutB = modPos(Math.PI * 0.5 - RAIL_ANG + thB, TWO_PI);

    return {
        mLaunchA: baseOutA,              // Rev 0 (~PI/2):   Station A passes +Y Cyan side of arm
        mArriveB: TWO_PI + baseInB,      // Rev 1 (~5*PI/2): Station B passes +Y Cyan side of arm
        mLaunchB: TWO_PI * 2 + baseOutB, // Rev 2 (~9*PI/2): Station B passes -Y Amber side of arm
        mArriveA: TWO_PI * 3 + baseInA   // Rev 3 (~13*PI/2): Station A passes -Y Amber side of arm
    };
}

/**
 * Compute live angular distance (degrees) until the Connecting Arm's Outbound rail sweeps past `st`.
 */
function getArmApproachDeg(st) {
    const rotA = getRotA();
    const th = st.thv + st.s / CONFIG.RADIUS;
    if (st.cyl === 'A') {
        const target = Math.PI * 0.5 + RAIL_ANG;
        const rem = modPos(target - (th + rotA), TWO_PI);
        return Math.round((rem * 180) / Math.PI);
    }
    const target = -Math.PI * 0.5 + RAIL_ANG;
    const rem = modPos((th - rotA) - target, TWO_PI);
    return Math.round((rem * 180) / Math.PI);
}

/**
 * Convert station-canonical track position `(ux, uz, relY)` & yaw-offset `yawRad` (around local up,
 * where 0 = nose pointing straight outward toward the end-cap bulkhead) into cylinder-local pose.
 */
function setShuttleAtStationTrackCyl(st, ux, uz, relY, noseDirUx, noseDirUz, pitchDownRad, outPos, outFwd, outUp) {
    const s = st.s + ux;
    const z = st.z + st.facing * uz;
    const th = st.thv + s / CONFIG.RADIUS;
    const r = CONFIG.RADIUS - (st.baseH + relY);

    outPos.set(Math.sin(th) * r, -Math.cos(th) * r, z);
    outUp.set(-Math.sin(th), Math.cos(th), 0).normalize();

    // Tangent basis at `(th, z)`: sAxis = (cos(th), sin(th), 0), zAxis = (0, 0, 1)
    const ds = noseDirUx;
    const dz = st.facing * noseDirUz;
    const mag = Math.hypot(ds, dz) || 1;
    const ns = ds / mag;
    const nz = dz / mag;
    const cosP = Math.cos(pitchDownRad);
    const sinP = Math.sin(pitchDownRad);

    // Pitch DOWNWARD means pitching toward `-outUp` (outward radially through the end-cap hull!)
    outFwd.set(
        (Math.cos(th) * ns) * cosP - outUp.x * sinP,
        (Math.sin(th) * ns) * cosP - outUp.y * sinP,
        nz * cosP - outUp.z * sinP
    ).normalize();
}

/**
 * Convert a cylinder-local position & orientation vectors into live world space.
 */
function cylPoseToWorld(cyl, cylPos, cylFwd, cylUp, outPos, outFwd, outUp) {
    const grp = cyl === 'A' ? world.cylAGroup : world.cylBGroup;
    const rot = grp ? grp.rotation.z : 0;
    const gx = grp ? grp.position.x : 0;
    const gy = grp ? grp.position.y : 0;
    const c = Math.cos(rot);
    const s = Math.sin(rot);

    outPos.set(gx + cylPos.x * c - cylPos.y * s, gy + cylPos.x * s + cylPos.y * c, cylPos.z);
    outFwd.set(cylFwd.x * c - cylFwd.y * s, cylFwd.x * s + cylFwd.y * c, cylFwd.z).normalize();
    outUp.set(cylUp.x * c - cylUp.y * s, cylUp.x * s + cylUp.y * c, cylUp.z).normalize();
}

/**
 * World-space point directly ON TOP of the outer rail face (`+Y` Cyan or `-Y` Amber)
 * of the Connecting Arm at the cylinder's outer rim (`y = ±161.4 m`).
 */
function getArmSideRimPoint(cyl, endSign, railSide, outPos) {
    const zArm = endSign * (CONFIG.LENGTH * 0.5 + ARM_Z_OFFSET);
    const xPos = cyl === 'A' ? ARM_RIM_X : (ISLAND_THREE_CENTER_DIST - ARM_RIM_X);
    outPos.set(xPos, railSide * ARM_TRACK_SURFACE_Y, zArm);
}

/**
 * Orient a shuttle mesh cleanly along `fwd` (+X local) and `up` (+Y local).
 */
function orientMeshForwardUp(obj, fwd, up) {
    TMP_FWD.copy(fwd).normalize();
    TMP_RIGHT.crossVectors(TMP_FWD, up);
    if (TMP_RIGHT.lengthSq() < 1e-6) TMP_RIGHT.set(0, 0, 1);
    else TMP_RIGHT.normalize();
    TMP_UP.crossVectors(TMP_RIGHT, TMP_FWD).normalize();
    TMP_MAT.makeBasis(TMP_FWD, TMP_UP, TMP_RIGHT);
    obj.quaternion.setFromRotationMatrix(TMP_MAT);
}

/**
 * Sample maximum rendered terrain height across the terminal, front parking lot & rear H-rail yard
 * so zero grass or terrain ever clips through the slabs.
 */
function sampleStationFloorElevation(V0, s, z, facing) {
    let maxH = DATUM.VALLEY_H;
    const zMin = facing > 0 ? -58 : -70;
    const zMax = facing > 0 ? 70 : 58;
    for (let ds = -34; ds <= 34; ds += 6) {
        for (let dz = zMin; dz <= zMax; dz += 6) {
            const h = renderedTerrainH(V0, s + ds, z + dz);
            if (h > maxH) maxH = h;
        }
    }
    return maxH + 0.14;
}

function getCorridorShuttles(endKey) {
    return shuttles.filter(s => s.endKey === endKey);
}

/**
 * Return live 3D world-space OBB colliders for any shuttles currently inside or on the rear apron
 * of `stationId` — consumed every frame by `shuttleStation.js` so players cannot walk through shuttles!
 */
export function getShuttleCollidersForStation(stationId) {
    const st = stations.get(stationId);
    if (!st) return [];
    const out = [];
    for (let i = 0; i < shuttles.length; i++) {
        const sh = shuttles[i];
        if (!sh.localCol || sh.localCol.stationId !== stationId) continue;
        out.push(sh.localCol);
    }
    return out;
}

function openShuttleConsoleForStation(st) {
    openShuttleConsoleUI(st, {
        getCorridorShuttles,
        getArmApproachDeg: () => getArmApproachDeg(st),
        boardShuttle: boardShuttleById,
        syncCargo: (sh) => syncShuttleCargoVisuals(sh.mesh, sh.cargoItems)
    });
}

function tryBoardAtStation(st) {
    const docked = shuttles.find(
        s => s.endKey === st.endKey && s.phase === 'DOCKED' && s.currentCyl === st.cyl
    );
    if (docked) {
        boardShuttleById(docked.id, st);
        return;
    }
    const incoming = shuttles
        .filter(s => s.endKey === st.endKey && s.destCyl === st.cyl)
        .sort((a, b) => a.arrivalRemainSec - b.arrivalRemainSec)[0];
    if (incoming) {
        showToast(
            `Shuttle ${incoming.code} arrives with the arm in ${Math.ceil(incoming.arrivalRemainSec)}s (Arm ${getArmApproachDeg(st)}° away)`
        );
    }
    openShuttleConsoleForStation(st);
}

function applyShuttleCameraVisibility(sh) {
    if (!sh || !sh.mesh || !sh.mesh.userData) return;
    const inCab = Boolean(shuttleRide.active && shuttleRide.shuttleId === sh.id && !shuttleRide.chase);
    if (sh.mesh.userData.cabExterior) sh.mesh.userData.cabExterior.visible = !inCab;
    if (sh.mesh.userData.cabInterior) sh.mesh.userData.cabInterior.visible = inCab;
    if (shuttleRide.active) {
        dom.reticle.style.display =
            uiState.isPointerLocked && !uiState.isExteriorView && inCab ? 'block' : 'none';
    }
}

/**
 * Build the 4 permanent End-Cap Shuttle Terminals (52 m × 46 m + H-Rail Yard + Parking Lot)
 * and 4 Arm-Synchronized Inter-Cylinder Shuttles.
 */
export function initInterCylinderShuttles() {
    if (initialized) return;
    initialized = true;

    const cylConfigs = [
        { cyl: 'A', grp: world.cylAGroup },
        { cyl: 'B', grp: world.cylBGroup }
    ];

    for (let ci = 0; ci < cylConfigs.length; ci++) {
        const { cyl, grp } = cylConfigs[ci];
        if (!grp || !grp.userData || !grp.userData.valleys) continue;
        const V0 = grp.userData.valleys[0];
        const cylStations = [];

        for (const endSpec of [
            { endKey: 'N', endSign: 1, label: 'North End-Cap Shuttle Terminal', facing: -1 },
            { endKey: 'S', endSign: -1, label: 'South End-Cap Shuttle Terminal', facing: 1 }
        ]) {
            const planned = V0.shuttleSites && V0.shuttleSites.find(x => x.endKey === endSpec.endKey);
            const z = planned ? planned.z : endSpec.endSign * 15840;
            const sRiv = riverS(z, V0.rs);
            const s = planned ? planned.s : (sRiv >= 0 ? Math.max(-1650, sRiv - 210) : Math.min(1650, sRiv + 210));
            const baseH = sampleStationFloorElevation(V0, s, z, endSpec.facing);
            const id = `${cyl}-${endSpec.endKey}`;

            if (V0.segs) {
                const spur = V0.segs.find(sg => sg.isShuttleSpur && sg.shuttleEndKey === endSpec.endKey);
                if (spur && spur.B) {
                    spur.B.baseH = baseH;
                }
            }

            const st = {
                id,
                cyl,
                endKey: endSpec.endKey,
                endSign: endSpec.endSign,
                name: `Cylinder ${cyl} • ${endSpec.label}`,
                thv: V0.thv,
                s,
                z,
                baseH,
                facing: endSpec.facing,
                extGroup: null,
                interiorTarget: null
            };

            const extGrp = createShuttleStationExteriorShell(st);
            positionOnCylinder(extGrp, st.thv + st.s / CONFIG.RADIUS, st.z, st.baseH, 0);
            grp.add(extGrp);
            st.extGroup = extGrp;

            const frontZ = st.z + st.facing * 23.0;
            const backZ = st.z - st.facing * 23.0;

            st.interiorTarget = {
                type: 'shuttle_station',
                label: st.name,
                stationId: st.id,
                cyl: st.cyl,
                thv: st.thv,
                baseH: st.baseH,
                originS: st.s,
                originZ: st.z,
                rot: 0,
                facing: st.facing,
                w: 52,
                d: 46,
                h: 11.5,
                floors: 1,
                floorH: 11.5,
                unloadW: 84,
                unloadD: 158,
                frontS: st.s,
                frontZ,
                backS: st.s,
                backZ,
                extGroupHideObj: extGrp.userData.swappableShell,
                getShuttleColliders: () => getShuttleCollidersForStation(st.id),
                onOpenConsole: () => openShuttleConsoleForStation(st),
                onBoardDocked: () => tryBoardAtStation(st)
            };

            stations.set(id, st);
            cylStations.push(st);
        }

        grp.userData.shuttleStations = cylStations;
    }

    // 4 Arm-Synchronized Shuttles (2 per Connecting Arm, staggered by 2 revolutions = 4*PI):
    // When N-1 is docked at Cyl A, N-2 is docked at Cyl B; on arm pass they launch simultaneously
    // onto opposite literal sides (+Y Cyan & -Y Amber) and cross paths mid-arm!
    const shuttleSpecs = [
        { id: 'sh-N1', code: 'N-1', endKey: 'N', endSign: 1,  cycleOffsetRad: 0,         accent: '#38bdf8' },
        { id: 'sh-N2', code: 'N-2', endKey: 'N', endSign: 1,  cycleOffsetRad: Math.PI * 4, accent: '#f59e0b' },
        { id: 'sh-S1', code: 'S-1', endKey: 'S', endSign: -1, cycleOffsetRad: 0,         accent: '#38bdf8' },
        { id: 'sh-S2', code: 'S-2', endKey: 'S', endSign: -1, cycleOffsetRad: Math.PI * 4, accent: '#f59e0b' }
    ];

    for (let i = 0; i < shuttleSpecs.length; i++) {
        const sp = shuttleSpecs[i];
        const mesh = createInterCylinderShuttleMesh(sp.accent);
        shuttles.push({
            ...sp,
            mesh,
            parentMode: null,
            phase: 'DOCKED',
            currentCyl: 'A',
            fromCyl: 'A',
            destCyl: 'B',
            toCyl: 'B',
            railSide: 1,
            phaseProgress: 0,
            phaseRemainSec: 30,
            arrivalRemainSec: 120,
            armFraction: 0,
            boardedAtCyl: null,
            cargoItems: [],
            maxCargoSlots: 6,
            localCol: null,
            worldPos: new THREE.Vector3(),
            worldFwd: new THREE.Vector3(1, 0, 0),
            worldUp: new THREE.Vector3(0, 1, 0)
        });
    }

    updateInterCylinderShuttles(0);
}

/**
 * Board a currently docked Inter-Cylinder Shuttle (`shId`).
 */
export function boardShuttleById(shId, station) {
    if (shuttleRide.active || uiState.isExteriorView) return false;
    if (truck.active || forklift.active || yardDog.active || uiState.ride) {
        showToast('Exit your current vehicle before boarding an Inter-Cylinder Shuttle');
        return false;
    }
    if (bike.on) {
        showToast('Dismount or stow your hoverbike ([F] / [B]) before boarding the shuttle');
        return false;
    }

    const sh = shuttles.find(s => s.id === shId);
    if (!sh || sh.phase !== 'DOCKED' || (station && sh.currentCyl !== station.cyl)) {
        showToast('That shuttle has already departed — wait for the next arm pass!');
        return false;
    }

    shuttleRide.active = true;
    shuttleRide.shuttleId = sh.id;
    shuttleRide.inVacuum = false;
    shuttleRide.chase = false;
    shuttleRide.camYaw = 0;
    shuttleRide.cabPitch = 0.02;
    shuttleRide.chasePitch = 0.22;
    sh.boardedAtCyl = sh.currentCyl;

    applyShuttleCameraVisibility(sh);
    showToast(
        `Boarded Shuttle ${sh.code} → Cylinder ${sh.destCyl}! Launches when Arm aligns in ${Math.ceil(sh.phaseRemainSec)}s • [T] Cam`
    );
    return true;
}

export function toggleShuttleCam() {
    if (!shuttleRide.active) return;
    shuttleRide.chase = !shuttleRide.chase;
    shuttleRide.camYaw = 0;
    const sh = shuttles.find(s => s.id === shuttleRide.shuttleId);
    applyShuttleCameraVisibility(sh);
    showToast(shuttleRide.chase ? 'Shuttle Camera: Exterior Arm View' : 'Shuttle Camera: Panoramic Cabin View');
}

export function handleShuttleRideKey(code) {
    if (!shuttleRide.active || code !== 'KeyE') return false;
    const sh = shuttles.find(s => s.id === shuttleRide.shuttleId);
    if (!sh) return true;

    if (sh.phase === 'DOCKED') {
        disembarkAtStation(sh, getStation(sh.currentCyl, sh.endKey), false);
        showToast(`Stepped off Shuttle ${sh.code} onto Cylinder ${sh.currentCyl} Boarding Platform`);
        return true;
    }

    showToast(`Airlock sealed during arm transit — arriving at Cylinder ${sh.destCyl} in ${Math.ceil(sh.arrivalRemainSec)}s`);
    return true;
}

function disembarkAtStation(sh, st, arrivedAcross) {
    shuttleRide.active = false;
    shuttleRide.shuttleId = null;
    shuttleRide.inVacuum = false;
    if (sh) {
        sh.boardedAtCyl = null;
        applyShuttleCameraVisibility(sh);
    }

    if (st) {
        if (player.cylinder !== st.cyl) {
            unloadActiveInterior();
            player.cylinder = st.cyl;
            if (dom.hudCyl) dom.hudCyl.textContent = st.cyl === 'A' ? 'Cyl A (CW)' : 'Cyl B (CCW)';
            if (dom.btnSwapCyl) {
                const sp = dom.btnSwapCyl.querySelector('span');
                if (sp) sp.textContent = st.cyl === 'A' ? 'Cross Cap to Cyl B' : 'Cross Cap to Cyl A';
            }
        }
        if (st.interiorTarget) {
            preloadBuildingInterior(st.interiorTarget);
        }

        // Place player cleanly on the level East Boarding Platform right outside the Boarding Gate (`ux = +16.2, uz = -6.9`)
        player.theta = st.thv + (st.s + 16.2) / CONFIG.RADIUS;
        player.z = st.z + st.facing * (-6.9);
        player.yaw = st.facing > 0 ? 0 : Math.PI;
        player.pitch = 0;
        const gAt = groundAt(player.theta, player.z);
        player.h = Math.max(0, (st.baseH + 0.38) - gAt);
        player.vh = 0;
        player.onGround = true;
    }

    dom.hudSpeed.textContent = SPEED_MODES[uiState.speedModeIndex].speed + ' m/s';
    updateShuttlePassengerHud(null);

    if (arrivedAcross && st) {
        const cargoNote = sh && sh.cargoItems.length
            ? ` (${sh.cargoItems.length} item${sh.cargoItems.length === 1 ? '' : 's'} in Cargo Hold — unload at Console!)`
            : '';
        showToast(`Arrived at ${st.name}!${cargoNote}`);
    }
}

function attachShuttleParent(sh, mode) {
    if (sh.parentMode === mode) return;
    sh.parentMode = mode;
    if (sh.mesh.parent) sh.mesh.parent.remove(sh.mesh);
    if (mode === 'A' && world.cylAGroup) world.cylAGroup.add(sh.mesh);
    else if (mode === 'B' && world.cylBGroup) world.cylBGroup.add(sh.mesh);
    else if (world.scene) world.scene.add(sh.mesh);
}

/**
 * Helper: record live 3D solid OBB collider for `sh` while inside/near `st` (`ux, uz, yawDir`).
 */
function setShuttleLocalCollider(sh, st, ux, uz, relY, noseDirUx, noseDirUz) {
    const ds = noseDirUx;
    const dz = st.facing * noseDirUz;
    const mag = Math.hypot(ds, dz) || 1;
    sh.localCol = {
        stationId: st.id,
        ws: st.s + ux,
        wz: st.z + st.facing * uz,
        hw: 9.1,
        hd: 2.25,
        minY: st.baseH + relY,
        maxY: st.baseH + relY + 3.9,
        cosA: ds / mag,
        sinA: dz / mag
    };
}

/**
 * Place a shuttle smoothly along the **Launch (Down & Out)** sequence:
 *  - `u ∈ [0, 0.55]`: Rolls straight & level down the Right Output Rail (`ux = +9.5, uz = -6.5 -> -156`)
 *  - `u ∈ [0.55, 1.0]`: Passes through the End-Cap Bulkhead Airlock, pitches gently DOWN & OUT onto the
 *    exact literal side (`y = ±146, z = zArm`) of the Connecting Arm RIGHT AS IT PASSES!
 */
function placeShuttleLaunching(sh, stFrom, u) {
    const legAB = stFrom.cyl === 'A';
    const distWall = Math.max(80, (CONFIG.LENGTH * 0.5 - 3.0) - Math.abs(stFrom.z));

    if (u < 0.55) {
        const t = smooth(u / 0.55);
        const curUz = DOCK_UZ + (-distWall - DOCK_UZ) * t;
        attachShuttleParent(sh, stFrom.cyl);
        setShuttleAtStationTrackCyl(stFrom, RAIL_OUT_UX, curUz, TRACK_DECK_Y, 0, -1, 0, TMP_P0, TMP_FWD_A, TMP_UP_A);
        sh.mesh.position.copy(TMP_P0);
        orientMeshForwardUp(sh.mesh, TMP_FWD_A, TMP_UP_A);
        cylPoseToWorld(stFrom.cyl, TMP_P0, TMP_FWD_A, TMP_UP_A, sh.worldPos, sh.worldFwd, sh.worldUp);
        if (Math.abs(curUz) < 62) {
            setShuttleLocalCollider(sh, stFrom, RAIL_OUT_UX, curUz, TRACK_DECK_Y, 0, -1);
        } else {
            sh.localCol = null;
        }
    } else {
        // Exits bulkhead, pitches DOWN (outward radially r = 4000 -> 4060) & OUT (z -> zArm) onto Arm side!
        const t = smooth((u - 0.55) / 0.45);
        attachShuttleParent(sh, 'WORLD');
        sh.localCol = null;

        setShuttleAtStationTrackCyl(stFrom, RAIL_OUT_UX, -distWall, TRACK_DECK_Y, 0, -1, 0.14, TMP_P0, TMP_FWD_A, TMP_UP_A);
        cylPoseToWorld(stFrom.cyl, TMP_P0, TMP_FWD_A, TMP_UP_A, TMP_P1, TMP_FWD_A, TMP_UP_A);
        getArmSideRimPoint(stFrom.cyl, stFrom.endSign, sh.railSide, TMP_P2);

        sh.worldPos.lerpVectors(TMP_P1, TMP_P2, t);
        TMP_FWD_B.set(legAB ? 1 : -1, 0, 0);
        TMP_UP_B.set(0, sh.railSide, 0);
        sh.worldFwd.lerpVectors(TMP_FWD_A, TMP_FWD_B, t).normalize();
        sh.worldUp.lerpVectors(TMP_UP_A, TMP_UP_B, t).normalize();

        sh.mesh.position.copy(sh.worldPos);
        orientMeshForwardUp(sh.mesh, sh.worldFwd, sh.worldUp);
    }
}

/**
 * Place a shuttle smoothly along the **Arrival & H-Rail Switch** sequence:
 *  - `u ∈ [0, 0.30]`: Detaches from the literal side of the passing Arm, climbs gently UP & IN through
 *    the Left Input Bulkhead Airlock Portal (`ux = -9.5`)
 *  - `u ∈ [0.30, 0.55]`: Rolls level down the Left Input Rail (`ux = -9.5, uz = -distWall -> -50`)
 *  - `u ∈ [0.55, 0.84]`: Rides the curved steel **H-Rail Switch Crossover** (`ux: -9.5 -> +9.5` over `uz: -50 -> -24`)
 *    yawing smoothly along the rails with ZERO clipping!
 *  - `u ∈ [0.84, 1.0]`: Pulls horizontally (`0°` pitch) into the Station Boarding Dock (`ux = +9.5, uz = -6.5`)!
 */
function placeShuttleArrivingHRail(sh, stTo, u) {
    const legAB = stTo.cyl === 'B';
    const distWall = Math.max(80, (CONFIG.LENGTH * 0.5 - 3.0) - Math.abs(stTo.z));

    if (u < 0.30) {
        const t = smooth(u / 0.30);
        attachShuttleParent(sh, 'WORLD');
        sh.localCol = null;

        getArmSideRimPoint(stTo.cyl, stTo.endSign, sh.railSide, TMP_P1);
        setShuttleAtStationTrackCyl(stTo, RAIL_IN_UX, -distWall, TRACK_DECK_Y, 0, -1, 0.14, TMP_P0, TMP_FWD_B, TMP_UP_B);
        cylPoseToWorld(stTo.cyl, TMP_P0, TMP_FWD_B, TMP_UP_B, TMP_P2, TMP_FWD_B, TMP_UP_B);

        sh.worldPos.lerpVectors(TMP_P1, TMP_P2, t);
        TMP_FWD_A.set(legAB ? 1 : -1, 0, 0);
        TMP_UP_A.set(0, sh.railSide, 0);
        sh.worldFwd.lerpVectors(TMP_FWD_A, TMP_FWD_B, t).normalize();
        sh.worldUp.lerpVectors(TMP_UP_A, TMP_UP_B, t).normalize();

        sh.mesh.position.copy(sh.worldPos);
        orientMeshForwardUp(sh.mesh, sh.worldFwd, sh.worldUp);
    } else if (u < 0.55) {
        const t = smooth((u - 0.30) / 0.25);
        const curUz = -distWall + (-50.0 - (-distWall)) * t;
        attachShuttleParent(sh, stTo.cyl);
        setShuttleAtStationTrackCyl(stTo, RAIL_IN_UX, curUz, TRACK_DECK_Y, 0, -1, 0, TMP_P0, TMP_FWD_B, TMP_UP_B);
        sh.mesh.position.copy(TMP_P0);
        orientMeshForwardUp(sh.mesh, TMP_FWD_B, TMP_UP_B);
        cylPoseToWorld(stTo.cyl, TMP_P0, TMP_FWD_B, TMP_UP_B, sh.worldPos, sh.worldFwd, sh.worldUp);
        if (Math.abs(curUz) < 62) {
            setShuttleLocalCollider(sh, stTo, RAIL_IN_UX, curUz, TRACK_DECK_Y, 0, -1);
        } else {
            sh.localCol = null;
        }
    } else if (u < 0.84) {
        // Curved Steel H-Rail Switch Crossover (`ux: -9.5 -> +9.5`, `uz: -50 -> -24`)!
        const t = (u - 0.55) / 0.29;
        const curUx = RAIL_IN_UX + (RAIL_OUT_UX - RAIL_IN_UX) * smooth(t);
        const curUz = -50.0 + 26.0 * t;
        // Nose remains oriented outward along the curved rail tangent (`-d/dt`)
        const dUx = -(RAIL_OUT_UX - RAIL_IN_UX) * smoothDeriv(t);
        const dUz = -26.0;

        attachShuttleParent(sh, stTo.cyl);
        setShuttleAtStationTrackCyl(stTo, curUx, curUz, TRACK_DECK_Y, dUx, dUz, 0, TMP_P0, TMP_FWD_B, TMP_UP_B);
        sh.mesh.position.copy(TMP_P0);
        orientMeshForwardUp(sh.mesh, TMP_FWD_B, TMP_UP_B);
        cylPoseToWorld(stTo.cyl, TMP_P0, TMP_FWD_B, TMP_UP_B, sh.worldPos, sh.worldFwd, sh.worldUp);
        setShuttleLocalCollider(sh, stTo, curUx, curUz, TRACK_DECK_Y, dUx, dUz);
    } else {
        // Glides straight & 100% horizontally (`0°` pitch) into the Station Boarding Dock (`uz = -6.5`)!
        const t = smooth((u - 0.84) / 0.16);
        const curUz = -24.0 + (DOCK_UZ - (-24.0)) * t;
        attachShuttleParent(sh, stTo.cyl);
        setShuttleAtStationTrackCyl(stTo, RAIL_OUT_UX, curUz, TRACK_DECK_Y, 0, -1, 0, TMP_P0, TMP_FWD_B, TMP_UP_B);
        sh.mesh.position.copy(TMP_P0);
        orientMeshForwardUp(sh.mesh, TMP_FWD_B, TMP_UP_B);
        cylPoseToWorld(stTo.cyl, TMP_P0, TMP_FWD_B, TMP_UP_B, sh.worldPos, sh.worldFwd, sh.worldUp);
        setShuttleLocalCollider(sh, stTo, RAIL_OUT_UX, curUz, TRACK_DECK_Y, 0, -1);
    }
}

/**
 * Per-frame Arm-Synchronized Shuttle Position, Orientation, Collider & HUD Update.
 */
export function updateInterCylinderShuttles(_dt) {
    if (!initialized) return;

    const rotA = getRotA();
    const omega = Math.max(0.001, CONFIG.OMEGA || 0.05);
    let activePlayerShuttle = null;

    for (let i = 0; i < shuttles.length; i++) {
        const sh = shuttles[i];
        const stA = getStation('A', sh.endKey);
        const stB = getStation('B', sh.endKey);
        if (!stA || !stB) continue;

        const { mLaunchA, mArriveB, mLaunchB, mArriveA } = getCorridorMilestones(stA, stB);
        const p = modPos(rotA + sh.cycleOffsetRad, FOUR_REV);

        const launchAStart = modPos(mLaunchA - ROLL_OUT_RAD, FOUR_REV);
        const launchBStart = mLaunchB - ROLL_OUT_RAD;
        const arriveBEnd = mArriveB + ROLL_IN_RAD;
        const arriveAEnd = mArriveA + ROLL_IN_RAD;

        // Check which exact arm-synchronized segment `p ∈ [0, 8*PI)` falls into:
        const inLaunchA = launchAStart < mLaunchA
            ? (p >= launchAStart && p < mLaunchA)
            : (p >= launchAStart || p < mLaunchA);

        if (inLaunchA) {
            // Launching DOWN & OUT from Station A onto the passing +Y (Cyan) side of the arm!
            const u = modPos(p - launchAStart, FOUR_REV) / ROLL_OUT_RAD;
            sh.phase = 'LATCHING';
            sh.currentCyl = null;
            sh.fromCyl = 'A';
            sh.destCyl = 'B';
            sh.toCyl = 'B';
            sh.railSide = 1;
            sh.phaseProgress = u;
            sh.phaseRemainSec = ((1 - u) * ROLL_OUT_RAD) / omega;
            sh.arrivalRemainSec = modPos(arriveBEnd - p, FOUR_REV) / omega;
            sh.armFraction = 0.04 * u;
            placeShuttleLaunching(sh, stA, u);
        } else if (p >= mLaunchA && p < mArriveB) {
            // Crossing the Connecting Arm on the literal +Y (Cyan) side: Cylinder A -> Cylinder B!
            const spanRad = mArriveB - mLaunchA;
            const u = smooth((p - mLaunchA) / Math.max(0.01, spanRad));
            sh.phase = 'TRANSIT';
            sh.currentCyl = null;
            sh.fromCyl = 'A';
            sh.destCyl = 'B';
            sh.toCyl = 'B';
            sh.railSide = 1;
            sh.phaseProgress = u;
            sh.phaseRemainSec = (mArriveB - p) / omega;
            sh.arrivalRemainSec = (arriveBEnd - p) / omega;
            sh.armFraction = 0.04 + 0.92 * u;
            sh.localCol = null;

            attachShuttleParent(sh, 'WORLD');
            getArmSideRimPoint('A', sh.endSign, 1, TMP_P1);
            getArmSideRimPoint('B', sh.endSign, 1, TMP_P2);
            sh.worldPos.lerpVectors(TMP_P1, TMP_P2, u);
            sh.worldFwd.set(1, 0, 0);
            sh.worldUp.set(0, 1, 0);
            sh.mesh.position.copy(sh.worldPos);
            orientMeshForwardUp(sh.mesh, sh.worldFwd, sh.worldUp);
        } else if (p >= mArriveB && p < arriveBEnd) {
            // Arriving at Cylinder B from +Y side -> riding curved H-Rail Switch -> Horizontal Dock!
            const u = (p - mArriveB) / ROLL_IN_RAD;
            sh.phase = 'DELATCHING';
            sh.currentCyl = null;
            sh.fromCyl = 'A';
            sh.destCyl = 'B';
            sh.toCyl = 'B';
            sh.railSide = 1;
            sh.phaseProgress = u;
            sh.phaseRemainSec = (arriveBEnd - p) / omega;
            sh.arrivalRemainSec = (arriveBEnd - p) / omega;
            sh.armFraction = 0.96 + 0.04 * u;
            placeShuttleArrivingHRail(sh, stB, u);
        } else if (p >= arriveBEnd && p < launchBStart) {
            // DOCKED 100% HORIZONTALLY (0° pitch) at Station B Boarding Platform, waiting for arm!
            sh.phase = 'DOCKED';
            sh.currentCyl = 'B';
            sh.fromCyl = 'B';
            sh.destCyl = 'A';
            sh.toCyl = 'A';
            sh.railSide = -1;
            sh.phaseProgress = (p - arriveBEnd) / Math.max(0.01, launchBStart - arriveBEnd);
            sh.phaseRemainSec = (launchBStart - p) / omega;
            sh.arrivalRemainSec = (arriveAEnd - p) / omega;
            sh.armFraction = 1;

            attachShuttleParent(sh, 'B');
            setShuttleAtStationTrackCyl(stB, RAIL_OUT_UX, DOCK_UZ, TRACK_DECK_Y, 0, -1, 0, TMP_P0, TMP_FWD_B, TMP_UP_B);
            sh.mesh.position.copy(TMP_P0);
            orientMeshForwardUp(sh.mesh, TMP_FWD_B, TMP_UP_B);
            cylPoseToWorld('B', TMP_P0, TMP_FWD_B, TMP_UP_B, sh.worldPos, sh.worldFwd, sh.worldUp);
            setShuttleLocalCollider(sh, stB, RAIL_OUT_UX, DOCK_UZ, TRACK_DECK_Y, 0, -1);

            if (shuttleRide.active && shuttleRide.shuttleId === sh.id && sh.boardedAtCyl === 'A') {
                disembarkAtStation(sh, stB, true);
            }
        } else if (p >= launchBStart && p < mLaunchB) {
            // Launching DOWN & OUT from Station B onto the passing -Y (Amber) side of the arm!
            const u = (p - launchBStart) / ROLL_OUT_RAD;
            sh.phase = 'LATCHING';
            sh.currentCyl = null;
            sh.fromCyl = 'B';
            sh.destCyl = 'A';
            sh.toCyl = 'A';
            sh.railSide = -1;
            sh.phaseProgress = u;
            sh.phaseRemainSec = (mLaunchB - p) / omega;
            sh.arrivalRemainSec = (arriveAEnd - p) / omega;
            sh.armFraction = 1 - 0.04 * u;
            placeShuttleLaunching(sh, stB, u);
        } else if (p >= mLaunchB && p < mArriveA) {
            // Crossing the Connecting Arm on the literal -Y (Amber) side: Cylinder B -> Cylinder A!
            const spanRad = mArriveA - mLaunchB;
            const u = smooth((p - mLaunchB) / Math.max(0.01, spanRad));
            sh.phase = 'TRANSIT';
            sh.currentCyl = null;
            sh.fromCyl = 'B';
            sh.destCyl = 'A';
            sh.toCyl = 'A';
            sh.railSide = -1;
            sh.phaseProgress = u;
            sh.phaseRemainSec = (mArriveA - p) / omega;
            sh.arrivalRemainSec = (arriveAEnd - p) / omega;
            sh.armFraction = 0.96 - 0.92 * u;
            sh.localCol = null;

            attachShuttleParent(sh, 'WORLD');
            getArmSideRimPoint('B', sh.endSign, -1, TMP_P1);
            getArmSideRimPoint('A', sh.endSign, -1, TMP_P2);
            sh.worldPos.lerpVectors(TMP_P1, TMP_P2, u);
            sh.worldFwd.set(-1, 0, 0);
            sh.worldUp.set(0, -1, 0);
            sh.mesh.position.copy(sh.worldPos);
            orientMeshForwardUp(sh.mesh, sh.worldFwd, sh.worldUp);
        } else if (p >= mArriveA && p < arriveAEnd) {
            // Arriving at Cylinder A from -Y side -> riding curved H-Rail Switch -> Horizontal Dock!
            const u = (p - mArriveA) / ROLL_IN_RAD;
            sh.phase = 'DELATCHING';
            sh.currentCyl = null;
            sh.fromCyl = 'B';
            sh.destCyl = 'A';
            sh.toCyl = 'A';
            sh.railSide = -1;
            sh.phaseProgress = u;
            sh.phaseRemainSec = (arriveAEnd - p) / omega;
            sh.arrivalRemainSec = (arriveAEnd - p) / omega;
            sh.armFraction = 0.04 * (1 - u);
            placeShuttleArrivingHRail(sh, stA, u);
        } else {
            // DOCKED 100% HORIZONTALLY (0° pitch) at Station A Boarding Platform, waiting for arm!
            sh.phase = 'DOCKED';
            sh.currentCyl = 'A';
            sh.fromCyl = 'A';
            sh.destCyl = 'B';
            sh.toCyl = 'B';
            sh.railSide = 1;
            const remToLaunch = modPos(launchAStart - p, FOUR_REV);
            sh.phaseProgress = 1 - Math.min(1, remToLaunch / TWO_PI);
            sh.phaseRemainSec = remToLaunch / omega;
            sh.arrivalRemainSec = modPos(arriveBEnd - p, FOUR_REV) / omega;
            sh.armFraction = 0;

            attachShuttleParent(sh, 'A');
            setShuttleAtStationTrackCyl(stA, RAIL_OUT_UX, DOCK_UZ, TRACK_DECK_Y, 0, -1, 0, TMP_P0, TMP_FWD_A, TMP_UP_A);
            sh.mesh.position.copy(TMP_P0);
            orientMeshForwardUp(sh.mesh, TMP_FWD_A, TMP_UP_A);
            cylPoseToWorld('A', TMP_P0, TMP_FWD_A, TMP_UP_A, sh.worldPos, sh.worldFwd, sh.worldUp);
            setShuttleLocalCollider(sh, stA, RAIL_OUT_UX, DOCK_UZ, TRACK_DECK_Y, 0, -1);

            if (shuttleRide.active && shuttleRide.shuttleId === sh.id && sh.boardedAtCyl === 'B') {
                disembarkAtStation(sh, stA, true);
            }
        }

        if (sh.mesh.userData.navBeacon) {
            const sB = uiState.isExteriorView ? 90 : 1;
            sh.mesh.userData.navBeacon.scale.set(sB, sB, sB);
        }

        if (shuttleRide.active && shuttleRide.shuttleId === sh.id) {
            activePlayerShuttle = sh;
        }
    }

    if (activePlayerShuttle) {
        // In vacuum ONLY when outside the pressurized End-Cap Bulkhead Airlock (silences rain audio/FX!)
        const inVac =
            activePlayerShuttle.phase === 'TRANSIT' ||
            (activePlayerShuttle.phase === 'LATCHING' && activePlayerShuttle.phaseProgress > 0.54) ||
            (activePlayerShuttle.phase === 'DELATCHING' && activePlayerShuttle.phaseProgress < 0.30);
        shuttleRide.inVacuum = inVac;
        dom.hudSpeed.textContent = activePlayerShuttle.phase === 'TRANSIT'
            ? 'Arm Side Rail'
            : activePlayerShuttle.phase === 'DOCKED'
                ? 'Docked (Level)'
                : activePlayerShuttle.phase === 'LATCHING'
                    ? 'Launching to Arm'
                    : 'H-Rail Docking';
    }
    updateShuttlePassengerHud(activePlayerShuttle);
}

/**
 * Position camera inside the Panoramic Shuttle Cabin (1st-Person) or outside on the Arm (3rd-Person).
 */
export function updateShuttleCamera(camera) {
    if (!shuttleRide.active) return;
    const sh = shuttles.find(s => s.id === shuttleRide.shuttleId);
    if (!sh) return;

    const fwd = TMP_FWD.copy(sh.worldFwd).normalize();
    const up = TMP_UP.copy(sh.worldUp).normalize();
    const right = TMP_RIGHT.crossVectors(fwd, up).normalize();
    up.crossVectors(right, fwd).normalize();

    const cosY = Math.cos(shuttleRide.camYaw);
    const sinY = Math.sin(shuttleRide.camYaw);
    const viewFwd = new THREE.Vector3()
        .addScaledVector(fwd, cosY)
        .addScaledVector(right, sinY)
        .normalize();

    camera.up.copy(up);

    if (!shuttleRide.chase) {
        const eyePos = sh.worldPos.clone()
            .addScaledVector(fwd, 5.2)
            .addScaledVector(up, 2.35);
        const lookDir = new THREE.Vector3()
            .addScaledVector(viewFwd, Math.cos(shuttleRide.cabPitch))
            .addScaledVector(up, Math.sin(shuttleRide.cabPitch))
            .normalize();
        camera.position.copy(eyePos);
        camera.lookAt(
            eyePos.x + lookDir.x * 500,
            eyePos.y + lookDir.y * 500,
            eyePos.z + lookDir.z * 500
        );
    } else {
        const pivot = sh.worldPos.clone().addScaledVector(up, 2.4);
        const dist = sh.phase === 'TRANSIT' ? 42.0 : 24.0;
        const camPos = pivot.clone()
            .addScaledVector(viewFwd, -dist * Math.cos(shuttleRide.chasePitch))
            .addScaledVector(up, dist * Math.sin(shuttleRide.chasePitch));
        const lookTgt = pivot.clone().addScaledVector(fwd, 4.0);
        camera.position.copy(camPos);
        camera.lookAt(lookTgt);
    }
}