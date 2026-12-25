/**
 * High-Speed 3-Car Magnetic Levitation (Maglev) Transit System
 *
 * Features:
 *  - Sleek 3-car articulated Maglev train (lead aerodynamic cab, passenger coach, symmetrical tail car)
 *    with glowing cyan levitation skirts, interior panoramic cockpit, and illuminated passenger windows
 *  - Visible docked train at any nearby Maglev Station (within 650 m) whether on foot, hoverbike,
 *    Electric Semi, Forklift, or Yard Dog
 *  - Seamless 1st-Person Panoramic Cab View & 3rd-Person Orbit Chase View ([T]) with zero windshield
 *    obstruction in cab view
 *  - Smooth acceleration/deceleration curve up to 100 m/s (360 km/h) along curved elevated guideways,
 *    automatically loading the destination station interior & stepping you onto its elevated platform
 */

import * as THREE from 'three';
import { CONFIG, SPEED_MODES } from '../config.js';
import {
    player,
    bike,
    truck,
    forklift,
    yardDog,
    maglev,
    uiState,
    activeCylGroup
} from '../state.js';
import { wrapAngle, segAt, groundAt } from '../math.js';
import { DATUM } from '../world/terrain.js';
import { positionOnCylinder } from '../world/assets.js';
import { openMaglevStationInterior } from '../world/interiors.js';
import { dom, showToast } from '../ui/hud.js';

const CAR_SPACING = 17.5;          // Center-to-center spacing between the 3 articulated cars (m)
const TRAIN_HOVER_OFFSET = 7.28;   // 8 cm magnetic levitation gap above the +7.20 m guideway deck
const STATION_VISIBLE_DIST = 650;  // Distance at which the docked 3-car train stays visible in stations

let curRideElev = DATUM.VALLEY_H + TRAIN_HOVER_OFFSET;

/**
 * Build a single sleek Maglev car.
 * Local +X = forward, +Y = up, +Z = right.
 *  - `kind === 'lead'`: aerodynamic nose + separable `leadNoseExterior` & open `leadInterior` cockpit
 *  - `kind === 'mid'`: full-length panoramic passenger coach
 *  - `kind === 'tail'`: aerodynamic end car (rotated 180° when placed at the rear of the train)
 */
function createMaglevCar(kind) {
    const g = new THREE.Group();

    const hullMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.35, roughness: 0.25 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.45, roughness: 0.32 });
    const skirtMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.4 });
    const glassDark = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.85, roughness: 0.12 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.45 });
    const cyanGlow = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const cabinGlow = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
    const headLight = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
    const tailLight = new THREE.MeshBasicMaterial({ color: 0xef4444 });

    const mk = (parent, geo, mat, x, y, z) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        parent.add(m);
        return m;
    };

    const isEndCar = kind === 'lead' || kind === 'tail';
    const bodyLen = isEndCar ? 13.6 : 16.4;
    const bodyCX = isEndCar ? -1.4 : 0;

    // 1. Lower Magnetic Levitation Bogie Skirt & Glowing Cyan Mag-Rails
    mk(g, new THREE.BoxGeometry(bodyLen + (isEndCar ? 2.6 : 0.2), 0.58, 3.05), skirtMat, isEndCar ? -0.1 : 0, 0.32, 0);
    mk(g, new THREE.BoxGeometry(bodyLen + (isEndCar ? 2.4 : 0.1), 0.12, 3.16), cyanGlow, isEndCar ? -0.1 : 0, 0.14, 0);

    // 2. Main Passenger Cabin Fuselage, Roof Fairing & Panoramic Side Windows
    mk(g, new THREE.BoxGeometry(bodyLen, 2.55, 3.22), hullMat, bodyCX, 1.88, 0);
    mk(g, new THREE.BoxGeometry(bodyLen - 0.4, 0.34, 2.72), roofMat, bodyCX, 3.30, 0);
    mk(g, new THREE.BoxGeometry(bodyLen + 0.04, 0.24, 3.26), cyanGlow, bodyCX, 0.92, 0);

    // Panoramic passenger window bands along left & right sides
    const winStart = bodyCX - bodyLen * 0.5 + 1.1;
    const winEnd = bodyCX + bodyLen * 0.5 - 1.1;
    for (let wx = winStart; wx <= winEnd - 1.4; wx += 2.35) {
        mk(g, new THREE.BoxGeometry(1.75, 1.05, 3.26), glassDark, wx + 0.85, 2.08, 0);
        mk(g, new THREE.BoxGeometry(1.55, 0.22, 3.27), cabinGlow, wx + 0.85, 2.52, 0);
    }

    // Flexible dark rubber gangway couplers between cars
    if (kind === 'lead' || kind === 'mid') {
        mk(g, new THREE.BoxGeometry(1.15, 2.35, 2.55), skirtMat, -8.45, 1.78, 0);
    }
    if (kind === 'mid') {
        mk(g, new THREE.BoxGeometry(1.15, 2.35, 2.55), skirtMat, 8.45, 1.78, 0);
    }
    if (kind === 'tail') {
        mk(g, new THREE.BoxGeometry(1.15, 2.35, 2.55), skirtMat, -8.45, 1.78, 0);
    }

    // 3. Aerodynamic End Nose (+X end for lead & tail cars)
    if (isEndCar) {
        const noseExterior = new THREE.Group();
        g.add(noseExterior);

        // Tapered bullet-train nose cone & dark wrap-around windshield
        mk(noseExterior, new THREE.BoxGeometry(2.4, 2.15, 3.12), hullMat, 6.5, 1.68, 0);
        mk(noseExterior, new THREE.BoxGeometry(1.7, 1.45, 2.86), hullMat, 8.2, 1.32, 0);
        mk(noseExterior, new THREE.BoxGeometry(1.1, 0.85, 2.45), hullMat, 9.2, 1.02, 0);
        mk(noseExterior, new THREE.BoxGeometry(2.1, 0.30, 2.55), roofMat, 6.3, 3.10, 0);

        // Sloped tinted exterior windshield & side cockpit windows
        const ws = mk(noseExterior, new THREE.BoxGeometry(2.05, 1.05, 2.75), glassDark, 7.25, 2.35, 0);
        ws.rotation.z = -0.42;
        mk(noseExterior, new THREE.BoxGeometry(1.85, 0.92, 3.18), glassDark, 6.3, 2.18, 0);

        // Headlights (lead car) or red marker lights (tail car)
        const lampMat = kind === 'lead' ? headLight : tailLight;
        mk(noseExterior, new THREE.BoxGeometry(0.18, 0.24, 0.62), lampMat, 9.72, 1.05, -0.78);
        mk(noseExterior, new THREE.BoxGeometry(0.18, 0.24, 0.62), lampMat, 9.72, 1.05, 0.78);
        mk(noseExterior, new THREE.BoxGeometry(0.20, 0.16, 1.95), cyanGlow, 9.66, 0.74, 0);

        if (kind === 'lead') {
            // Open Panoramic 1st-Person Cab Interior (shown ONLY while riding in Cab View)
            const cabInterior = new THREE.Group();
            // Lower cab deck & aerodynamic dashboard console
            mk(cabInterior, new THREE.BoxGeometry(3.2, 0.68, 3.04), skirtMat, 6.9, 0.94, 0);
            mk(cabInterior, new THREE.BoxGeometry(1.25, 0.46, 2.78), trimMat, 7.65, 1.48, 0);
            // Glowing cyan Maglev telemetry displays across the console
            mk(cabInterior, new THREE.BoxGeometry(0.08, 0.24, 0.82), cyanGlow, 7.12, 1.72, 0);
            mk(cabInterior, new THREE.BoxGeometry(0.08, 0.20, 0.56), cyanGlow, 7.18, 1.70, -0.82);
            mk(cabInterior, new THREE.BoxGeometry(0.08, 0.20, 0.56), cyanGlow, 7.18, 1.70, 0.82);
            // Slim panoramic A-pillars & upper roof visor framing an unobstructed forward view
            for (const pz of [-1.42, 1.42]) {
                const pillar = mk(cabInterior, new THREE.BoxGeometry(0.10, 1.38, 0.10), trimMat, 7.35, 2.38, pz);
                pillar.rotation.z = -0.35;
            }
            mk(cabInterior, new THREE.BoxGeometry(2.6, 0.14, 2.95), trimMat, 6.25, 3.04, 0);
            cabInterior.visible = false;
            g.add(cabInterior);

            maglev.leadNoseExterior = noseExterior;
            maglev.leadInterior = cabInterior;
        }
    }

    return g;
}

/**
 * Lazily construct the 3-car Maglev consist and parent it to the active O'Neill Cylinder.
 */
function ensureMaglevTrain() {
    if (!maglev.mesh) {
        const root = new THREE.Group();
        root.name = 'MaglevConsist';
        const leadCar = createMaglevCar('lead');
        const midCar = createMaglevCar('mid');
        const tailCar = createMaglevCar('tail');
        root.add(leadCar, midCar, tailCar);

        maglev.mesh = root;
        maglev.cars = [leadCar, midCar, tailCar];
    }

    const grp = activeCylGroup();
    if (grp && maglev.parentCyl !== grp) {
        if (maglev.mesh.parent) maglev.mesh.parent.remove(maglev.mesh);
        grp.add(maglev.mesh);
        maglev.parentCyl = grp;
    }
    return maglev.mesh;
}

/**
 * Position all 3 articulated Maglev cars smoothly along guideway segment `sg` centered at arclength `tCenter`,
 * facing along travel direction `dir` (`+1` toward increasing `t`, `-1` toward decreasing `t`).
 */
function positionConsistOnGuideway(sg, tCenter, dir) {
    ensureMaglevTrain();
    const deckElev = (sg.baseH != null ? sg.baseH : DATUM.VALLEY_H) + TRAIN_HOVER_OFFSET;
    curRideElev = deckElev;

    const gMin = 12;
    const gMax = Math.max(gMin, sg.L - 12);
    const clampT = (t) => Math.max(gMin, Math.min(gMax, t));

    const tLead = clampT(tCenter + dir * CAR_SPACING);
    const tMid = clampT(tCenter);
    const tTail = clampT(tCenter - dir * CAR_SPACING);

    const qLead = segAt(sg, tLead, 24);
    const qMid = segAt(sg, tMid, 24);
    const qTail = segAt(sg, tTail, 24);

    const headLead = dir >= 0 ? qLead[2] : wrapAngle(qLead[2] + Math.PI);
    const headMid = dir >= 0 ? qMid[2] : wrapAngle(qMid[2] + Math.PI);
    const headTail = dir >= 0 ? wrapAngle(qTail[2] + Math.PI) : qTail[2]; // nose points backward!

    const thLead = sg.thv + qLead[0] / CONFIG.RADIUS;
    const thMid = sg.thv + qMid[0] / CONFIG.RADIUS;
    const thTail = sg.thv + qTail[0] / CONFIG.RADIUS;

    positionOnCylinder(maglev.cars[0], thLead, qLead[1], deckElev, headLead);
    positionOnCylinder(maglev.cars[1], thMid, qMid[1], deckElev, headMid);
    positionOnCylinder(maglev.cars[2], thTail, qTail[1], deckElev, headTail);

    maglev.curTheta = thLead;
    maglev.curZ = qLead[1];
    maglev.curHead = headLead;
    maglev.mesh.visible = true;
}

/**
 * Find the closest Maglev station within `maxDist` meters of the player's current position.
 */
export function stationNear(maxDist = 40) {
    const g = activeCylGroup();
    if (!g || !g.userData || !g.userData.segs) return null;

    let bestSt = null;
    let bestD = maxDist;
    for (let i = 0; i < g.userData.segs.length; i++) {
        const sg = g.userData.segs[i];
        if (!sg.st) continue;
        const dS = wrapAngle(player.theta - sg.thv) * CONFIG.RADIUS;
        for (let k = 0; k < sg.st.length; k++) {
            const st = sg.st[k];
            const dist = Math.hypot(dS - st.p[0], player.z - st.p[1]);
            if (dist < bestD) {
                bestD = dist;
                bestSt = st;
            }
        }
    }
    return bestSt;
}

/**
 * Sync the lead nose exterior/cockpit interior visibility and HUD crosshair for Maglev views.
 */
export function applyMaglevCameraMode() {
    if (!maglev.leadNoseExterior || !maglev.leadInterior) return;
    const inCab = Boolean(uiState.ride && !maglev.chase);
    maglev.leadNoseExterior.visible = !inCab;
    maglev.leadInterior.visible = inCab;
    if (uiState.ride) {
        dom.reticle.style.display =
            uiState.isPointerLocked && !uiState.isExteriorView && inCab ? 'block' : 'none';
    }
}

/**
 * Toggle between 1st-Person Panoramic Cab View and 3rd-Person Chase View while riding ([T]).
 */
export function toggleMaglevCam() {
    if (!uiState.ride) return;
    maglev.chase = !maglev.chase;
    maglev.camYaw = 0;
    applyMaglevCameraMode();
    showToast(maglev.chase ? 'Maglev Camera: 3rd-Person Chase View' : 'Maglev Camera: 1st-Person Cab View');
}

/**
 * Attempt to board the docked 3-car Maglev train from an elevated station platform ([E]).
 */
export function boardMaglev() {
    if (uiState.ride || uiState.isExteriorView) return;
    if (truck.active) { showToast('Park the semi at your Home Lot first (F)'); return; }
    if (forklift.active) { showToast('Exit the forklift first (F)'); return; }
    if (yardDog.active) { showToast('Exit the Yard Dog first (F)'); return; }
    if (bike.on) { showToast('Stow the hover bike first (B)'); return; }

    const st = stationNear(32);
    if (!st) {
        showToast('No maglev station nearby');
        return;
    }
    if (player.h < 5.5) {
        showToast('Take the station elevator or stairs up to the Maglev Platform to board!');
        return;
    }

    const to = st.seg.st[1 - st.end];
    if (!to) return;

    ensureMaglevTrain();
    uiState.ride = {
        sg: st.seg,
        from: st,
        to,
        t0: st.t,
        t1: to.t,
        dir: Math.sign(to.t - st.t) || 1,
        d: 0,
        len: Math.abs(to.t - st.t)
    };
    maglev.camYaw = 0;
    maglev.cabPitch = 0.02;
    maglev.chasePitch = 0.24;
    player.onGround = true;
    player.vh = 0;

    positionConsistOnGuideway(st.seg, st.t, uiState.ride.dir);
    applyMaglevCameraMode();
    showToast('Maglev departing! Press [T] to switch Cab / Chase view');
}

/**
 * Per-frame Maglev simulation:
 *  - While riding: accelerates smoothly up to 100 m/s (360 km/h), moves the 3-car consist along the
 *    guideway, syncs player coordinates for world streaming, and disembarks cleanly onto the destination
 *    station's elevated boarding platform upon arrival.
 *  - While NOT riding (on foot, hoverbike, Semi, Yard Dog, or Forklift): keeps the sleek 3-car consist
 *    visibly docked at the nearest Maglev station within 650 m.
 */
export function updateRide(dt) {
    ensureMaglevTrain();

    if (uiState.ride) {
        const r = uiState.ride;
        // Smooth comfort-limited acceleration/braking profile up to 100 m/s (360 km/h)
        const sp = Math.max(4, Math.min(100, Math.sqrt(10 * Math.max(0.5, r.d)), Math.sqrt(10 * Math.max(0.5, r.len - r.d))));
        r.d = Math.min(r.len, r.d + sp * dt);

        const tCenter = r.t0 + r.dir * r.d;
        positionConsistOnGuideway(r.sg, tCenter, r.dir);

        // Keep player coordinates synced to the lead car so cities, rivers & stations stream smoothly ahead
        player.theta = maglev.curTheta;
        player.z = maglev.curZ;
        const gAt = groundAt(player.theta, player.z);
        player.h = Math.max(0, curRideElev - gAt);
        dom.hudSpeed.textContent = (sp * 3.6).toFixed(0) + ' km/h';

        if (r.d >= r.len) {
            const destSt = r.to;
            const sg = r.sg;
            uiState.ride = null;
            applyMaglevCameraMode();

            // Pre-load the destination station's walk-in interior so its elevated 7.2 m platform is solid immediately!
            if (destSt) openMaglevStationInterior(destSt);

            // Step player cleanly onto the highway-side elevated boarding platform (lat = 24 - 4.2 = 19.8 m)
            const platQ = segAt(sg, r.t1, 19.8);
            player.theta = sg.thv + platQ[0] / CONFIG.RADIUS;
            player.z = platQ[1];
            const deckBase = sg.baseH != null ? sg.baseH : DATUM.VALLEY_H;
            const platAbsY = deckBase + 7.22;
            const destG = groundAt(player.theta, player.z);
            player.h = Math.max(0, platAbsY - destG);
            player.vh = 0;
            player.onGround = true;

            dom.hudSpeed.textContent = SPEED_MODES[uiState.speedModeIndex].speed + ' m/s';
            showToast('Arrived at Maglev Station — take the elevator or stairs down to the concourse');
        }
        return;
    }

    // Not riding: render the 3-car Maglev consist docked cleanly at the nearest station within sight range
    const visSt = stationNear(STATION_VISIBLE_DIST);
    if (visSt && visSt.seg) {
        const to = visSt.seg.st[1 - visSt.end];
        const dir = to ? (Math.sign(to.t - visSt.t) || 1) : 1;
        positionConsistOnGuideway(visSt.seg, visSt.t, dir);
        if (maglev.leadNoseExterior) maglev.leadNoseExterior.visible = true;
        if (maglev.leadInterior) maglev.leadInterior.visible = false;
    } else if (maglev.mesh) {
        maglev.mesh.visible = false;
    }

    // Show boarding prompt only when standing on foot on an elevated station platform
    const st = stationNear(30);
    if (st && player.h >= 5.5 && !uiState.nearSt && !truck.active && !forklift.active && !yardDog.active && !bike.on) {
        showToast('On Maglev Platform — press [E] to board the train!');
    }
    uiState.nearSt = st && player.h >= 5.5 ? st : null;
}

/**
 * Position camera in either 1st-Person Panoramic Cab View or 3rd-Person Chase View during a Maglev ride.
 */
export function updateMaglevCamera(camera, activeGroup) {
    const worldTheta = maglev.curTheta + activeGroup.rotation.z;
    const baseR = CONFIG.RADIUS - curRideElev;
    const basePos = new THREE.Vector3(
        activeGroup.position.x + Math.sin(worldTheta) * baseR,
        activeGroup.position.y - Math.cos(worldTheta) * baseR,
        maglev.curZ
    );

    const upVec = new THREE.Vector3(-Math.sin(worldTheta), Math.cos(worldTheta), 0).normalize();
    const sAxis = new THREE.Vector3(Math.cos(worldTheta), Math.sin(worldTheta), 0).normalize();
    const zAxis = new THREE.Vector3(0, 0, 1);

    const trainFwd = new THREE.Vector3()
        .addScaledVector(sAxis, Math.cos(maglev.curHead))
        .addScaledVector(zAxis, Math.sin(maglev.curHead))
        .normalize();

    const viewHead = maglev.curHead + maglev.camYaw;
    const viewFwd = new THREE.Vector3()
        .addScaledVector(sAxis, Math.cos(viewHead))
        .addScaledVector(zAxis, Math.sin(viewHead))
        .normalize();

    camera.up.copy(upVec);

    if (!maglev.chase) {
        // 1st-Person Panoramic Cab Eye seated behind the illuminated Maglev console
        const eyePos = basePos.clone()
            .addScaledVector(trainFwd, 6.2)
            .addScaledVector(upVec, 2.22);
        const lookDir = new THREE.Vector3()
            .addScaledVector(viewFwd, Math.cos(maglev.cabPitch))
            .addScaledVector(upVec, Math.sin(maglev.cabPitch))
            .normalize();
        camera.position.copy(eyePos);
        camera.lookAt(eyePos.x + lookDir.x * 140, eyePos.y + lookDir.y * 140, eyePos.z + lookDir.z * 140);
    } else {
        // 3rd-Person Chase Camera orbiting smoothly behind the 3-car train
        const pivot = basePos.clone()
            .addScaledVector(trainFwd, -10.0)
            .addScaledVector(upVec, 3.2);
        const dist = 30.0;
        const camPos = pivot.clone()
            .addScaledVector(viewFwd, -dist * Math.cos(maglev.chasePitch))
            .addScaledVector(upVec, dist * Math.sin(maglev.chasePitch));
        const lookTarget = basePos.clone()
            .addScaledVector(trainFwd, 6.0)
            .addScaledVector(upVec, 1.8);
        camera.position.copy(camPos);
        camera.lookAt(lookTarget);
    }
}