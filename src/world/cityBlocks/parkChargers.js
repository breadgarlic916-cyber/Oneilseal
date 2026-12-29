/**
 * Public Hoverbike Inductive Recharge Stations (City Parks & Highway EV SuperStops)
 *
 * Places compact, solar-canopy inductive hoverbike charging bays at:
 *  - Every City Park (right off the main walkway)
 *  - Every Highway EV Rest Area (right beside the Travel Center Convenience Store)
 *
 * Features:
 *  - Automatic Inductive Charging: Hover slowly (< 2.8 m/s, low altitude) OR park ([F]/[B])
 *    your hoverbike directly over the glowing pad to charge at your Battery's `chargeRateW`.
 *  - Quick-Dock on Foot ([E]): Walk up to the pedestal with a hoverbike on your back and press [E]
 *    to dock it straight onto the pad and watch it charge live.
 *  - Charge Console ([Tab]+Click or [E] while docked): Inspect live battery Wh / charge rate
 *    and charge any unequipped hoverbikes in your Carried Pack while standing at the station.
 */

import * as THREE from 'three';
import { CONFIG } from '../../config.js';
import { player, bike, built } from '../../state.js';
import { wrapAngle, groundAt } from '../../math.js';
import { showToast } from '../../ui/hud.js';
import { registerClickableProvider, openDevicePanel } from '../../ui/cursorMode.js';
import {
    getEquippedHoverbike,
    computeHoverbikeStats,
    dockBikeAtSpot
} from '../../vehicles/hoverbike.js';
import { getCarriedItems } from '../../player/equipment.js';

const PAD_CHARGE_RADIUS = 2.35;
const PAD_CHARGE_MAX_ALT = 2.65;

let chargerRes = null;
let clickablesBound = false;

let activePanelBody = null;
let openChargerId = null;
let openChargerRef = null;
let packChargeUid = null;
let lastBarSyncMs = 0;

let padBikeNotifiedCharging = false;
let padBikeNotifiedFull = false;

/**
 * Shared static geometries & materials for all Hoverbike Inductive Recharge Stations.
 * Per-station animated materials (`ringMat`, `statusMat`) are created per instance so
 * individual pads pulse independently when charging.
 */
function getChargerResources() {
    if (chargerRes) return chargerRes;

    const padBaseMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.65, metalness: 0.35 });
    const padDeckMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.55, metalness: 0.45 });
    const postMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.42, metalness: 0.68 });
    const roofFrameMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.48, metalness: 0.55 });
    const solarMat = new THREE.MeshStandardMaterial({ color: '#0c4a6e', roughness: 0.22, metalness: 0.58 });
    const pedBodyMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.38, metalness: 0.25 });
    const pedTrimMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.45, metalness: 0.45 });
    const screenMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
    const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });

    const padBaseGeo = new THREE.BoxGeometry(3.35, 0.09, 2.55);
    const padDeckGeo = new THREE.BoxGeometry(2.95, 0.04, 2.15);
    const innerRingGeo = new THREE.RingGeometry(0.42, 0.54, 24);
    innerRingGeo.rotateX(-Math.PI / 2);
    const outerRingGeo = new THREE.RingGeometry(0.76, 0.92, 28);
    outerRingGeo.rotateX(-Math.PI / 2);

    const postGeo = new THREE.BoxGeometry(0.14, 2.68, 0.14);
    const beamGeo = new THREE.BoxGeometry(0.14, 0.14, 2.62);
    const roofGeo = new THREE.BoxGeometry(3.25, 0.12, 2.86);
    const solarGeo = new THREE.BoxGeometry(2.96, 0.04, 2.58);

    const pedBaseGeo = new THREE.BoxGeometry(0.56, 0.16, 0.48);
    const pedBodyGeo = new THREE.BoxGeometry(0.42, 1.38, 0.34);
    const screenGeo = new THREE.BoxGeometry(0.28, 0.36, 0.04);
    const beaconGeo = new THREE.BoxGeometry(0.36, 0.10, 0.30);
    const hitGeo = new THREE.BoxGeometry(1.15, 1.85, 1.05);

    chargerRes = {
        mats: [
            padBaseMat, padDeckMat, postMat, roofFrameMat, solarMat,
            pedBodyMat, pedTrimMat, screenMat, hitMat
        ],
        geos: [
            padBaseGeo, padDeckGeo, innerRingGeo, outerRingGeo,
            postGeo, beamGeo, roofGeo, solarGeo,
            pedBaseGeo, pedBodyGeo, screenGeo, beaconGeo, hitGeo
        ],
        padBaseMat, padDeckMat, postMat, roofFrameMat, solarMat,
        pedBodyMat, pedTrimMat, screenMat, hitMat,
        padBaseGeo, padDeckGeo, innerRingGeo, outerRingGeo,
        postGeo, beamGeo, roofGeo, solarGeo,
        pedBaseGeo, pedBodyGeo, screenGeo, beaconGeo, hitGeo
    };
    return chargerRes;
}

/**
 * Expose shared charger assets so `disposeCity` and `disposeSeg` never dispose cached assets.
 */
export function getParkChargerSharedAssets() {
    if (!chargerRes) return { geos: [], mats: [] };
    return { geos: chargerRes.geos, mats: chargerRes.mats };
}

/**
 * Pick a clip-free spot right off a city park's entrance walkway for its Hoverbike Recharge Station.
 * Local +X faces toward the open walkway so players can glide straight onto the pad.
 */
export function pickParkChargerSpot(bx, by, bw, bh, rv, nearHw, terraceR) {
    const candidates = [
        { lx: bx + 6.8, ly: by - bh * 0.5 + 9.2, headOff: Math.PI },
        { lx: bx - 6.8, ly: by + bh * 0.5 - 9.2, headOff: 0 },
        { lx: bx - bw * 0.5 + 9.2, ly: by + 6.8, headOff: -Math.PI * 0.5 },
        { lx: bx + bw * 0.5 - 9.2, ly: by - 6.8, headOff: Math.PI * 0.5 }
    ];

    for (let i = 0; i < candidates.length; i++) {
        const c = candidates[i];
        if (Math.hypot(c.lx, c.ly) > terraceR - 10) continue;
        if (rv(c.lx, c.ly) < 28) continue;
        if (nearHw(c.lx, c.ly, 6)) continue;
        return c;
    }
    return null;
}

/**
 * Paint the clean stone apron & approach path beneath a City Park Hoverbike Recharge Station
 * onto the curved city ground decal.
 */
export function paintParkChargerPad(ctx, ch) {
    if (!ch) return;
    ctx.save();
    ctx.translate(ch.lx, ch.ly);
    ctx.rotate(ch.headOff || 0);

    // Warm stone entry apron joining the park walkway seamlessly
    ctx.fillStyle = '#c2bba6';
    ctx.fillRect(-2.6, -2.1, 6.2, 4.2);

    // Recessed dark inductive bay markings
    ctx.fillStyle = '#475569';
    ctx.fillRect(-1.85, -1.42, 3.70, 2.84);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 0.22;
    ctx.strokeRect(-1.55, -1.12, 3.10, 2.24);

    ctx.restore();
}

/**
 * Construct a 3D Solar-Canopy Inductive Hoverbike Recharge Station group.
 * Local origin `(0, 0, 0)` is the center of the charging pad; `+X` is the open drive-in side.
 */
export function createParkChargerGroup() {
    const R = getChargerResources();
    const g = new THREE.Group();

    const ringMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false
    });
    const statusMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    // 1. Inductive Charging Pad & Glowing Concentric Emitter Rings
    const padBase = new THREE.Mesh(R.padBaseGeo, R.padBaseMat);
    padBase.position.set(0, 0.045, 0);
    const padDeck = new THREE.Mesh(R.padDeckGeo, R.padDeckMat);
    padDeck.position.set(0, 0.095, 0);

    const innerRing = new THREE.Mesh(R.innerRingGeo, ringMat);
    innerRing.position.set(0.08, 0.122, 0);
    const outerRing = new THREE.Mesh(R.outerRingGeo, ringMat);
    outerRing.position.set(0.08, 0.124, 0);

    g.add(padBase, padDeck, innerRing, outerRing);

    // 2. Cantilevered Rear Solar Canopy (keeps pad open on 3 sides for effortless hoverbike entry)
    for (const pz of [-1.24, 1.24]) {
        const post = new THREE.Mesh(R.postGeo, R.postMat);
        post.position.set(-1.62, 1.34, pz);
        g.add(post);
    }
    const rearBeam = new THREE.Mesh(R.beamGeo, R.postMat);
    rearBeam.position.set(-1.62, 2.62, 0);
    g.add(rearBeam);

    const canopyGrp = new THREE.Group();
    canopyGrp.position.set(-0.22, 2.72, 0);
    canopyGrp.rotation.z = 0.07; // gentle architectural tilt shedding rain toward the rear
    const roofMesh = new THREE.Mesh(R.roofGeo, R.roofFrameMat);
    const solarMesh = new THREE.Mesh(R.solarGeo, R.solarMat);
    solarMesh.position.y = 0.068;
    canopyGrp.add(roofMesh, solarMesh);
    g.add(canopyGrp);

    // 3. Side Charge Telemetry Pedestal & Clickable Hitbox (`lx = -0.35, lz = +1.38`)
    const pedGrp = new THREE.Group();
    pedGrp.position.set(-0.35, 0, 1.38);

    const pedBase = new THREE.Mesh(R.pedBaseGeo, R.pedTrimMat);
    pedBase.position.y = 0.08;
    const pedBody = new THREE.Mesh(R.pedBodyGeo, R.pedBodyMat);
    pedBody.position.y = 0.84;
    const screenF = new THREE.Mesh(R.screenGeo, R.screenMat);
    screenF.position.set(0, 1.12, -0.17);
    const screenB = new THREE.Mesh(R.screenGeo, R.screenMat);
    screenB.position.set(0, 1.12, 0.17);
    const beacon = new THREE.Mesh(R.beaconGeo, statusMat);
    beacon.position.y = 1.58;
    const hitMesh = new THREE.Mesh(R.hitGeo, R.hitMat);
    hitMesh.position.y = 0.92;

    pedGrp.add(pedBase, pedBody, screenF, screenB, beacon, hitMesh);
    g.add(pedGrp);

    g.userData = { hitMesh, ringMat, statusMat, outerRing };
    return g;
}

/**
 * Iterate over every currently streamed Hoverbike Inductive Recharge Station
 * (both City Park chargers and Highway EV Rest Area chargers).
 */
function forEachStreamedCharger(fn) {
    for (let ci = 0; ci < built.cities.length; ci++) {
        const c = built.cities[ci];
        if (!c.parkChargers || !c.parkChargers.length) continue;
        for (let i = 0; i < c.parkChargers.length; i++) {
            fn(c.parkChargers[i], i);
        }
    }
    for (let si = 0; si < built.segs.length; si++) {
        const sg = built.segs[si];
        if (!sg.hoverbikeChargers || !sg.hoverbikeChargers.length) continue;
        for (let i = 0; i < sg.hoverbikeChargers.length; i++) {
            fn(sg.hoverbikeChargers[i], i);
        }
    }
    if (built.greenwayChunks) {
        for (let gi = 0; gi < built.greenwayChunks.length; gi++) {
            const ch = built.greenwayChunks[gi];
            if (!ch.hoverbikeChargers || !ch.hoverbikeChargers.length) continue;
            for (let i = 0; i < ch.hoverbikeChargers.length; i++) {
                fn(ch.hoverbikeChargers[i], i);
            }
        }
    }
}

/**
 * Find the nearest Hoverbike Recharge Station (Park or EV Rest Area) within `maxDist` meters.
 */
export function findNearestParkCharger(maxDist = 3.8) {
    const pElev = groundAt(player.theta, player.z) + player.h;
    let best = null;
    let bestD = maxDist;

    forEachStreamedCharger((ch) => {
        if (!ch || ch.cyl !== player.cylinder) return;
        if (Math.abs(pElev - ch.baseH) > 2.6) return;
        const pS = wrapAngle(player.theta - ch.thv) * CONFIG.RADIUS;
        if (Math.abs(pS - ch.s) > maxDist + 3 || Math.abs(player.z - ch.z) > maxDist + 3) return;
        const dPad = Math.hypot(pS - ch.s, player.z - ch.z);
        const dPed = Math.hypot(pS - ch.pedS, player.z - ch.pedZ);
        const d = Math.min(dPad, dPed);
        if (d < bestD) {
            bestD = d;
            best = ch;
        }
    });
    return best;
}

/**
 * Check if a deployed or riding hoverbike is currently positioned on top of any charger pad.
 */
export function findParkChargerUnderBike(cyl, theta, z, elev) {
    let hit = null;
    forEachStreamedCharger((ch) => {
        if (hit || !ch || ch.cyl !== cyl) return;
        if (Math.abs(elev - ch.baseH) > PAD_CHARGE_MAX_ALT) return;
        const bS = wrapAngle(theta - ch.thv) * CONFIG.RADIUS;
        if (Math.abs(bS - ch.s) > PAD_CHARGE_RADIUS + 1 || Math.abs(z - ch.z) > PAD_CHARGE_RADIUS + 1) return;
        if (Math.hypot(bS - ch.s, z - ch.z) <= PAD_CHARGE_RADIUS) {
            hit = ch;
        }
    });
    return hit;
}

/**
 * Smart [E] interaction when standing at a Hoverbike Recharge Station:
 *  - If your Back-slot hoverbike isn't deployed yet and needs power (< 100%), quick-dock it straight onto the pad!
 *  - Otherwise open the compact Charge Console UI to monitor progress or plug in carried hoverbikes.
 */
export function interactParkCharger(charger) {
    if (!charger) return;
    const backBike = getEquippedHoverbike();

    if (backBike && !bike.deployed) {
        const stats = computeHoverbikeStats(backBike);
        if (backBike.chargeWh < stats.capacityWh - 0.1) {
            const res = dockBikeAtSpot(
                charger.cyl,
                charger.thv,
                charger.s,
                charger.z,
                charger.baseH + 0.12,
                charger.head
            );
            if (res && res.ok) {
                padBikeNotifiedCharging = true;
                padBikeNotifiedFull = false;
                const pct = Math.round((backBike.chargeWh / Math.max(1, stats.capacityWh)) * 100);
                const locLabel = charger.label || 'Park Charger';
                showToast(
                    `Docked ${backBike.makeName} — ${backBike.modelName} on ${locLabel} (${pct}% → 100% at ${stats.chargeRateW} W)`
                );
                return;
            }
        }
    }

    openParkChargerUI(charger);
}

/**
 * Open the glassmorphic Hoverbike Recharge Station Console UI.
 */
export function openParkChargerUI(charger) {
    if (!charger) return;
    openChargerId = charger.id;
    openChargerRef = charger;

    const render = () => {
        if (!activePanelBody) return;
        const backBike = getEquippedHoverbike();
        const carriedBikes = getCarriedItems().filter(it => it && it.itemType === 'hoverbike');

        let padHtml = '';
        if (backBike) {
            const stats = computeHoverbikeStats(backBike);
            const pct = Math.min(100, Math.round((backBike.chargeWh / Math.max(1, stats.capacityWh)) * 100));
            const onThisPad = Boolean(
                bike.deployed &&
                findParkChargerUnderBike(bike.cyl, bike.theta, bike.z, bike.elev)?.id === charger.id
            );
            const isFull = backBike.chargeWh >= stats.capacityWh - 0.05;

            const statusBadge = onThisPad
                ? (isFull
                    ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-lime-500/20 text-lime-200 border border-lime-400/40">100% CHARGED</span>'
                    : '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-200 border border-emerald-400/45 animate-pulse">⚡ CHARGING</span>')
                : '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-600">NOT ON PAD</span>';

            const dockBtn = !onThisPad && !bike.on
                ? `<button type="button" data-dock-back class="mt-2 w-full py-1.5 rounded-lg text-xs font-bold bg-sky-500/25 hover:bg-sky-500/40 text-sky-100 border border-sky-400/45 transition cursor-pointer">Dock Equipped Hoverbike onto Pad</button>`
                : '';

            padHtml =
                `<div class="bg-slate-900/80 rounded-xl p-3 border border-slate-700/75 space-y-2">` +
                    `<div class="flex items-center justify-between gap-2">` +
                        `<div class="min-w-0">` +
                            `<div class="text-[10px] uppercase tracking-wider text-sky-300 font-bold">Equipped Hoverbike (Back Slot)</div>` +
                            `<div class="text-xs font-bold text-white truncate">${backBike.makeName} — ${backBike.modelName}</div>` +
                        `</div>` +
                        statusBadge +
                    `</div>` +
                    `<div class="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">` +
                        `<div data-ch-bar="${backBike.uid}" class="h-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all duration-150" style="width:${pct}%"></div>` +
                    `</div>` +
                    `<div class="flex items-center justify-between text-[10px] mono text-slate-300">` +
                        `<span data-ch-text="${backBike.uid}">${pct}% (${Math.round(backBike.chargeWh)}/${stats.capacityWh} Wh)</span>` +
                        `<span class="text-emerald-300">${stats.chargeRateW} W Inductive</span>` +
                    `</div>` +
                    dockBtn +
                `</div>`;
        } else {
            padHtml =
                `<div class="bg-slate-900/70 rounded-xl p-3 border border-slate-700/70 text-xs text-slate-400">` +
                    `No hoverbike currently equipped in your Back slot.` +
                `</div>`;
        }

        let packHtml = '';
        if (carriedBikes.length) {
            const rows = carriedBikes.map(it => {
                const st = computeHoverbikeStats(it);
                const pct = Math.min(100, Math.round((it.chargeWh / Math.max(1, st.capacityWh)) * 100));
                const isFull = it.chargeWh >= st.capacityWh - 0.05;
                const chargingThis = packChargeUid === it.uid && !isFull;

                const btnText = isFull
                    ? 'Full (100%)'
                    : chargingThis
                        ? 'Stop Charging'
                        : `Plug In (${st.chargeRateW} W)`;
                const btnCls = isFull
                    ? 'bg-slate-800 text-slate-500 border-slate-700 cursor-default'
                    : chargingThis
                        ? 'bg-amber-500/25 hover:bg-amber-500/40 text-amber-200 border-amber-400/45 cursor-pointer'
                        : 'bg-emerald-500/25 hover:bg-emerald-500/40 text-emerald-100 border-emerald-400/45 cursor-pointer';

                return (
                    `<div class="bg-slate-950/70 rounded-xl p-2.5 border border-slate-800 space-y-1.5">` +
                        `<div class="flex items-center justify-between gap-2">` +
                            `<span class="text-xs font-bold text-white truncate">${it.makeName} — ${it.modelName}</span>` +
                            `<button type="button" data-pack-charge="${it.uid}" ${isFull ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg text-[10px] font-bold border transition shrink-0 ${btnCls}">${btnText}</button>` +
                        `</div>` +
                        `<div class="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden">` +
                            `<div data-ch-bar="${it.uid}" class="h-full bg-emerald-400 transition-all duration-150" style="width:${pct}%"></div>` +
                        `</div>` +
                        `<div class="text-[10px] mono text-slate-400" data-ch-text="${it.uid}">${pct}% (${Math.round(it.chargeWh)}/${st.capacityWh} Wh)</div>` +
                    `</div>`
                );
            }).join('');

            packHtml =
                `<div class="space-y-2">` +
                    `<div class="text-[10px] font-bold uppercase tracking-wider text-slate-300">Carried Pack Hoverbikes (Aux Cable)</div>` +
                    rows +
                `</div>`;
        }

        activePanelBody.innerHTML =
            `<div class="space-y-3">` +
                padHtml +
                packHtml +
                `<div class="text-[10px] text-slate-400 bg-slate-950/60 rounded-lg px-2.5 py-2 border border-slate-800 leading-snug">` +
                    `Glide slowly over the glowing inductive pad, park your hoverbike on it, or press <b class="text-sky-300">[E]</b> on foot to quick-dock and recharge.` +
                `</div>` +
            `</div>`;

        const dockBtnEl = activePanelBody.querySelector('[data-dock-back]');
        if (dockBtnEl) {
            dockBtnEl.addEventListener('click', () => {
                const res = dockBikeAtSpot(
                    charger.cyl,
                    charger.thv,
                    charger.s,
                    charger.z,
                    charger.baseH + 0.12,
                    charger.head
                );
                if (res && res.ok) {
                    padBikeNotifiedCharging = true;
                    padBikeNotifiedFull = false;
                    showToast(`Docked ${res.bikeItem.makeName} — ${res.bikeItem.modelName} on ${charger.label || 'Charger'}`);
                }
                render();
            });
        }

        activePanelBody.querySelectorAll('[data-pack-charge]').forEach(btn => {
            btn.addEventListener('click', () => {
                const uid = btn.getAttribute('data-pack-charge');
                packChargeUid = packChargeUid === uid ? null : uid;
                render();
            });
        });
    };

    const syncBarsOnly = () => {
        if (!activePanelBody) return;
        const now = performance.now();
        if (now - lastBarSyncMs < 120) return;
        lastBarSyncMs = now;

        const allBikes = [];
        const backBike = getEquippedHoverbike();
        if (backBike) allBikes.push(backBike);
        const carried = getCarriedItems();
        for (let i = 0; i < carried.length; i++) {
            if (carried[i] && carried[i].itemType === 'hoverbike') allBikes.push(carried[i]);
        }

        for (let i = 0; i < allBikes.length; i++) {
            const b = allBikes[i];
            const st = computeHoverbikeStats(b);
            const pct = Math.min(100, Math.round((b.chargeWh / Math.max(1, st.capacityWh)) * 100));
            const barEl = activePanelBody.querySelector(`[data-ch-bar="${b.uid}"]`);
            const txtEl = activePanelBody.querySelector(`[data-ch-text="${b.uid}"]`);
            if (barEl) barEl.style.width = `${pct}%`;
            if (txtEl) txtEl.textContent = `${pct}% (${Math.round(b.chargeWh)}/${st.capacityWh} Wh)`;
        }
    };

    openDevicePanel({
        id: 'park_hoverbike_charger',
        title: charger.label || 'Park Hoverbike Recharge Station',
        subtitle: charger.subtitle || 'Public Solar Inductive Charging Bay • Free Access',
        widthClass: 'max-w-md',
        buildBody: (container) => {
            activePanelBody = container;
            render();
        },
        onUpdate: syncBarsOnly,
        onClose: () => {
            activePanelBody = null;
            openChargerId = null;
            openChargerRef = null;
            packChargeUid = null;
        }
    });
}

/**
 * Register all streamed Hoverbike Recharge Station pedestals (Parks & EV Rest Areas)
 * with Free-Mouse `[Tab]+Click`.
 */
export function initParkChargerClickables() {
    if (clickablesBound) return;
    clickablesBound = true;

    registerClickableProvider(() => {
        const items = [];
        forEachStreamedCharger((ch) => {
            if (!ch || !ch.hitMesh || ch.cyl !== player.cylinder) return;
            items.push({
                object3D: ch.hitMesh,
                label: ch.label || 'Park Hoverbike Recharge Station',
                maxDist: 7.0,
                onClick: () => openParkChargerUI(ch)
            });
        });
        return items;
    });
}

/**
 * Per-frame charging simulation & glowing pad/beacon animation for all streamed chargers.
 */
export function updateParkChargers(dt) {
    let activePadCharger = null;
    let isChargingNow = false;
    let activePadFull = false;
    let activePackChargerId = null;

    // 1. Automatic Inductive Pad Charging for the equipped hoverbike (when parked OR hovering slowly over pad)
    const equippedBike = getEquippedHoverbike();
    if (equippedBike && (bike.deployed || bike.on)) {
        const ridingSlow = !bike.on || Math.hypot(bike.vs, bike.vz) < 2.8;
        if (ridingSlow) {
            activePadCharger = findParkChargerUnderBike(bike.cyl, bike.theta, bike.z, bike.elev);
        }

        if (activePadCharger) {
            const stats = computeHoverbikeStats(equippedBike);
            if (equippedBike.chargeWh < stats.capacityWh - 0.05) {
                isChargingNow = true;
                bike.charging = true;
                equippedBike.chargeWh = Math.min(stats.capacityWh, equippedBike.chargeWh + stats.chargeRateW * dt);
                equippedBike.lastStowedAt = performance.now();

                if (!padBikeNotifiedCharging) {
                    padBikeNotifiedCharging = true;
                    padBikeNotifiedFull = false;
                    showToast(`Inductive Hoverbike Charging active (${stats.chargeRateW} W)...`);
                }
                if (equippedBike.chargeWh >= stats.capacityWh - 0.05) {
                    equippedBike.chargeWh = stats.capacityWh;
                    activePadFull = true;
                    isChargingNow = false;
                    bike.charging = false;
                    if (!padBikeNotifiedFull) {
                        padBikeNotifiedFull = true;
                        showToast(`${equippedBike.makeName} — ${equippedBike.modelName} battery 100% charged!`);
                    }
                }
            } else {
                activePadFull = true;
                bike.charging = false;
            }
        } else {
            bike.charging = false;
            padBikeNotifiedCharging = false;
            padBikeNotifiedFull = false;
        }
    } else {
        bike.charging = false;
        padBikeNotifiedCharging = false;
        padBikeNotifiedFull = false;
    }

    // 2. Aux-Cable Charging for an unequipped hoverbike in the Carried Pack while the console is open
    if (openChargerId && openChargerRef && packChargeUid) {
        const carried = getCarriedItems();
        const targetBike = carried.find(it => it && it.uid === packChargeUid && it.itemType === 'hoverbike');
        if (!targetBike) {
            packChargeUid = null;
        } else {
            const st = computeHoverbikeStats(targetBike);
            if (targetBike.chargeWh < st.capacityWh - 0.05) {
                targetBike.chargeWh = Math.min(st.capacityWh, targetBike.chargeWh + st.chargeRateW * dt);
                activePackChargerId = openChargerId;
                if (targetBike.chargeWh >= st.capacityWh - 0.05) {
                    targetBike.chargeWh = st.capacityWh;
                    packChargeUid = null;
                    showToast(`${targetBike.makeName} — ${targetBike.modelName} (Pack) 100% charged!`);
                }
            } else {
                packChargeUid = null;
            }
        }
    }

    // 3. Animate inductive ring & pedestal status light on all streamed chargers (Parks & EV Stops)
    const nowSec = performance.now() * 0.001;
    const pulse = 0.5 + 0.5 * Math.sin(nowSec * 4.5);

    forEachStreamedCharger((ch, i) => {
        const chargingHere =
            (activePadCharger && activePadCharger.id === ch.id && isChargingNow) ||
            activePackChargerId === ch.id;
        const fullHere = Boolean(activePadCharger && activePadCharger.id === ch.id && activePadFull && !chargingHere);

        if (chargingHere) {
            ch.statusMat.color.setHex(0x34d399);
            ch.ringMat.color.setHex(0x34d399);
            ch.ringMat.opacity = 0.52 + 0.44 * pulse;
            if (ch.outerRing) {
                const sc = 0.96 + 0.09 * pulse;
                ch.outerRing.scale.set(sc, sc, 1);
            }
        } else if (fullHere) {
            ch.statusMat.color.setHex(0xa3e635);
            ch.ringMat.color.setHex(0xa3e635);
            ch.ringMat.opacity = 0.85;
            if (ch.outerRing) ch.outerRing.scale.set(1, 1, 1);
        } else {
            ch.statusMat.color.setHex(0x38bdf8);
            ch.ringMat.color.setHex(0x38bdf8);
            ch.ringMat.opacity = 0.42 + 0.20 * Math.sin(nowSec * 2.0 + i);
            if (ch.outerRing) ch.outerRing.scale.set(1, 1, 1);
        }
    });
}