/**
 * Automatic logistics dispatches (Farm -> DC, DC -> Supermarket, Express), EV stop routing, and GPS beacons
 */

import * as THREE from 'three';
import { CONFIG, CROPS, GROCERIES, BEACON_MODES } from '../config.js';
import { truck, uiState, activeCylGroup, currentValleyIndex } from '../state.js';
import { wrapAngle, groundAt } from '../math.js';
import { positionOnCylinder } from '../world/assets.js';
import { dom, showToast } from '../ui/hud.js';

let gpsBeacon = null;

function ensureBeacon() {
    if (gpsBeacon) return gpsBeacon;
    const g = new THREE.Group();
    const beamGeo = new THREE.CylinderGeometry(3.2, 3.2, 240, 12, 1, true);
    beamGeo.translate(0, 120, 0);
    const beamMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false
    });
    const ringGeo = new THREE.RingGeometry(8.5, 11.5, 24);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
        depthWrite: false
    });
    const diaGeo = new THREE.OctahedronGeometry(5.5, 0);
    const diaMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.65;
    const dia = new THREE.Mesh(diaGeo, diaMat);
    dia.position.y = 32;
    g.add(beam, ring, dia);
    g.userData = { beamMat, ringMat, diaMat, dia };
    gpsBeacon = g;
    return g;
}

export function createDispatch(dc) {
    const grp = activeCylGroup();
    const V = grp.userData.valleys[dc.v];
    truck.dispatchCount++;
    const r = Math.random();
    const type = r < 0.38 ? 'FARM_TO_DC' : r < 0.76 ? 'DC_TO_MARKET' : 'FARM_TO_MARKET';
    const farm = V.farms[Math.floor(Math.random() * V.farms.length)];
    const farCities = V.cs.filter(c => Math.hypot(c.sc - dc.s, c.zc - dc.z) > 1200);
    const pool = farCities.length ? farCities : V.cs;
    const city = pool[Math.floor(Math.random() * pool.length)];
    const cargoPool = type === 'DC_TO_MARKET' ? GROCERIES : CROPS;
    const cargo = cargoPool[Math.floor(Math.random() * cargoPool.length)];

    let dist = 0;
    if (type === 'FARM_TO_DC') {
        dist = Math.hypot(farm.loadBay.s - dc.dockBay.s, farm.loadBay.z - dc.dockBay.z);
    } else if (type === 'DC_TO_MARKET') {
        dist = Math.hypot(city.mkt.dockS - dc.dockBay.s, city.mkt.dockZ - dc.dockBay.z);
    } else {
        dist =
            Math.hypot(farm.loadBay.s - dc.s, farm.loadBay.z - dc.z) +
            Math.hypot(city.mkt.dockS - farm.loadBay.s, city.mkt.dockZ - farm.loadBay.z);
    }

    const pay = Math.round(((750 + dist * 0.28) * cargo.rate) / 10) * 10;
    const slot = dc.yardSlots.find(s => s.occupied) || dc.yardSlots[0];
    const stage = truck.trailer ? (type === 'DC_TO_MARKET' ? 'LOAD_DC' : 'LOAD_FARM') : 'HITCH';
    const title =
        type === 'FARM_TO_DC'
            ? 'Harvest Inbound'
            : type === 'DC_TO_MARKET'
                ? 'Supermarket Delivery'
                : 'Farm-to-Market Express';

    truck.dispatch = { id: truck.dispatchCount, type, title, stage, farm, city, cargo, pay, slot, progress: 0 };
    truck.gpsMode = 'dispatch';
    showToast('New Dispatch #' + truck.dispatchCount + ': ' + title + ' (+' + pay.toLocaleString() + ' Aero)');
}

export function findNearestEVStop(theta, z) {
    const grp = activeCylGroup();
    const V = grp.userData.valleys[((Math.round(theta / (2 * Math.PI / 3)) % 3) + 3) % 3];
    const curS = wrapAngle(theta - V.thv) * CONFIG.RADIUS;
    let best = null;
    let bestD = 1e9;
    for (const st of V.stops) {
        const d = Math.hypot(st.s - curS, st.z - z);
        if (d < bestD) { bestD = d; best = st; }
    }
    return best;
}

export function getActiveTruckTarget() {
    const dc = truck.homeDc;
    if (!dc) return null;

    if (truck.gpsMode === 'home') {
        return {
            th: dc.thv + dc.homeLot.s / CONFIG.RADIUS,
            z: dc.homeLot.z,
            label: 'Return to Semi Home Lot',
            sub: 'Stop inside the emerald Home Lot & press [F] to end shift',
            color: 0x10b981,
            radius: 18
        };
    }
    if (truck.gpsMode === 'ev') {
        const ev = findNearestEVStop(truck.theta, truck.z);
        if (ev) {
            return {
                th: ev.thv + ev.s / CONFIG.RADIUS,
                z: ev.z,
                label: 'Recharge at ' + ev.name,
                sub: 'Pull under the cyan solar canopy & slow down to Megacharge',
                color: 0x38bdf8,
                radius: 34
            };
        }
    }

    const dp = truck.dispatch;
    if (!dp) return null;

    if (dp.stage === 'HITCH') {
        const sl = dp.slot;
        return {
            th: dc.thv + sl.s / CONFIG.RADIUS,
            z: sl.z,
            label: 'Pick Up Trailer in Yard',
            sub: 'Drive to the amber Trailer Yard & press [H] to hitch',
            color: 0xf59e0b,
            radius: 22
        };
    }
    if (dp.stage === 'LOAD_FARM') {
        return {
            th: dp.farm.thv + dp.farm.loadBay.s / CONFIG.RADIUS,
            z: dp.farm.loadBay.z,
            label: 'Load ' + dp.cargo.name + ' at ' + dp.farm.name,
            sub: 'Pull into the lime-green Farm Loading Bay & stop',
            color: 0x84cc16,
            radius: 22
        };
    }
    if (dp.stage === 'LOAD_DC') {
        return {
            th: dc.thv + dc.dockBay.s / CONFIG.RADIUS,
            z: dc.dockBay.z,
            label: 'Load ' + dp.cargo.name + ' at Distribution Center',
            sub: 'Pull into the cyan DC Loading Dock & stop',
            color: 0x38bdf8,
            radius: 22
        };
    }
    if (dp.stage === 'DELIVER_DC') {
        return {
            th: dc.thv + dc.dockBay.s / CONFIG.RADIUS,
            z: dc.dockBay.z,
            label: 'Deliver ' + dp.cargo.name + ' to Distribution Center',
            sub: 'Stop at the cyan DC Receiving Dock to unload',
            color: 0x38bdf8,
            radius: 22
        };
    }
    if (dp.stage === 'DELIVER_MARKET') {
        return {
            th: dp.city.thv + dp.city.mkt.dockS / CONFIG.RADIUS,
            z: dp.city.mkt.dockZ,
            label: 'Deliver to ' + dp.city.mkt.name,
            sub: 'Pull into the orange Supermarket Delivery Apron & stop',
            color: 0xf97316,
            radius: 24
        };
    }
    return null;
}

export function updateBeaconVisual(nowSec) {
    const b = ensureBeacon();
    const grp = activeCylGroup();
    if (b.parent !== grp) {
        if (b.parent) b.parent.remove(b);
        grp.add(b);
    }

    const mode = BEACON_MODES[uiState.beaconModeIdx];
    if (mode === 'Off' || uiState.isExteriorView) {
        b.visible = false;
        return;
    }
    if (mode === 'Truck Only' && !truck.active) {
        b.visible = false;
        return;
    }

    let target = null;
    if (truck.active) {
        target = getActiveTruckTarget();
    } else {
        const dc = grp.userData.dcs[currentValleyIndex()] || grp.userData.dcs[0];
        if (dc) {
            target = { th: dc.thv + dc.homeLot.s / CONFIG.RADIUS, z: dc.homeLot.z, color: 0x10b981 };
        }
    }

    if (!target) { b.visible = false; return; }
    b.visible = true;
    const gAt = groundAt(target.th, target.z);
    positionOnCylinder(b, target.th, target.z, Math.max(0, gAt), 0);
    b.userData.beamMat.color.setHex(target.color);
    b.userData.ringMat.color.setHex(target.color);
    b.userData.diaMat.color.setHex(target.color);
    b.userData.dia.rotation.y = nowSec * 1.8;
    b.userData.dia.position.y = 30 + Math.sin(nowSec * 3) * 3.5;
}

export function toggleBeaconMode() {
    uiState.beaconModeIdx = (uiState.beaconModeIdx + 1) % BEACON_MODES.length;
    const label = BEACON_MODES[uiState.beaconModeIdx];
    dom.btnBeacons.textContent = 'Beacons: ' + label + ' (M)';
    showToast('GPS Beacons: ' + label);
}
