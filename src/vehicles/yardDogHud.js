/**
 * File: src/vehicles/yardDogHud.js
 * Electric Yard Dog 3D Target Beacon & Glassmorphic Operator HUD
 *
 * Extracted from `src/vehicles/yardDog.js` so HUD DOM markup and pulsing 3D yard markers
 * stay cleanly separated from driving physics and fleet orchestration.
 */

import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { yardDog, activeCylGroup } from '../state.js';
import { wrapAngle } from '../math.js';
import { positionOnCylinder } from '../world/assets.js';
import { dom } from '../ui/hud.js';

let ydHudEl = null;
let ydBeacon = null;
let ydBeaconParent = null;

/**
 * Create or re-parent the pulsing 3D Yard Target Beacon (amber pickup / cyan-emerald dropoff).
 */
export function ensureYdBeacon() {
    if (!ydBeacon) {
        const g = new THREE.Group();
        const ringGeo = new THREE.RingGeometry(2.6, 3.4, 24);
        ringGeo.rotateX(-Math.PI / 2);
        const ringMat = new THREE.MeshBasicMaterial({
            color: 0xf59e0b,
            transparent: true,
            opacity: 0.85,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.y = 0.25;

        const beamGeo = new THREE.CylinderGeometry(0.45, 1.2, 16, 12, 1, true);
        beamGeo.translate(0, 8, 0);
        const beamMat = new THREE.MeshBasicMaterial({
            color: 0xf59e0b,
            transparent: true,
            opacity: 0.24,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const beam = new THREE.Mesh(beamGeo, beamMat);

        const dia = new THREE.Mesh(
            new THREE.OctahedronGeometry(1.1, 0),
            new THREE.MeshBasicMaterial({ color: 0xf59e0b })
        );
        dia.position.y = 9.5;

        g.add(ring, beam, dia);
        g.userData = { ringMat, beamMat, diaMat: dia.material, dia };
        ydBeacon = g;
    }

    const grp = activeCylGroup();
    if (ydBeaconParent !== grp) {
        if (ydBeacon.parent) ydBeacon.parent.remove(ydBeacon);
        grp.add(ydBeacon);
        ydBeaconParent = grp;
    }
    return ydBeacon;
}

/**
 * Lazily construct the Glassmorphic Player Yard Dog HUD element.
 */
export function ensureYdHud() {
    if (ydHudEl) return ydHudEl;
    ydHudEl = document.createElement('div');
    ydHudEl.id = 'yarddog-hud';
    ydHudEl.className =
        'fixed bottom-5 left-1/2 -translate-x-1/2 z-20 hidden w-[92vw] max-w-xl pointer-events-none';
    ydHudEl.innerHTML = `
        <div class="hud-panel rounded-2xl p-3 sm:p-4 border border-amber-400/40">
            <div class="flex items-center justify-between gap-2 mb-1.5">
                <div class="flex items-center gap-2 min-w-0">
                    <span class="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0 animate-pulse"></span>
                    <span id="yd-title" class="text-xs font-bold uppercase tracking-wider text-amber-300 truncate">Yard Dog Shunt Operations</span>
                </div>
                <span id="yd-pay" class="mono text-xs font-bold text-emerald-300 shrink-0">+0 Aero</span>
            </div>
            <div class="flex items-center justify-between gap-3 bg-slate-900/75 rounded-xl px-3 py-2 mb-2">
                <div class="min-w-0">
                    <div id="yd-step" class="text-xs sm:text-sm font-semibold text-white truncate">Monitoring YMS dispatch...</div>
                    <div id="yd-sub" class="text-[11px] text-slate-400 truncate">Waiting for Clerk BOL sign-off or dock assignment</div>
                </div>
                <div class="text-right mono shrink-0">
                    <div id="yd-dir" class="text-sm font-bold text-sky-300">—</div>
                    <div id="yd-hook" class="text-[10px] uppercase text-slate-300">Bobtail</div>
                </div>
            </div>
            <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] mono">
                <span class="text-slate-300">SPD: <b id="yd-spd" class="text-white">0 mph</b></span>
                <div class="text-[10px] text-slate-400">
                    <span class="text-amber-300">[H/E]</span> Hitch / Drop &bull;
                    <span class="text-amber-300">[T]</span> Cam &bull;
                    <span class="text-amber-300">[G]</span> Claim Order &bull;
                    <span class="text-amber-300">[F]</span> Exit
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(ydHudEl);
    return ydHudEl;
}

export function showYdHud() {
    ensureYdHud().classList.remove('hidden');
}

export function hideYdHudAndBeacon() {
    if (ydHudEl) ydHudEl.classList.add('hidden');
    if (ydBeacon) ydBeacon.visible = false;
}

export function hideYdBeaconOnly() {
    if (ydBeacon) ydBeacon.visible = false;
}

/**
 * Sync the pulsing 3D Yard Target Beacon and Player Yard Dog HUD every active frame.
 */
export function updateYdBeaconAndHud(nowSec) {
    const marker = ensureYdBeacon();
    const ord = yardDog.order;
    const ydTitle = document.getElementById('yd-title');
    const ydPay = document.getElementById('yd-pay');
    const ydStep = document.getElementById('yd-step');
    const ydSub = document.getElementById('yd-sub');
    const ydDir = document.getElementById('yd-dir');
    const ydHook = document.getElementById('yd-hook');
    const ydSpd = document.getElementById('yd-spd');

    const mph = Math.abs(yardDog.speed) * 2.23694;
    if (ydSpd) ydSpd.textContent = `${mph.toFixed(0)} mph`;
    dom.hudSpeed.textContent = `${mph.toFixed(0)} mph`;
    if (ydHook) {
        ydHook.textContent = yardDog.trailer ? `Towing ${yardDog.trailer.trId}` : 'Bobtail';
        ydHook.className = 'text-[10px] uppercase ' + (yardDog.trailer ? 'text-emerald-300' : 'text-amber-300');
    }

    if (ord) {
        const step = ord.stage === 'PICKUP' ? ord.pickup : ord.dropoff;
        const colHex = ord.stage === 'PICKUP' ? 0xf59e0b : (ord.kind === 'SPOT' ? 0x38bdf8 : 0x34d399);
        marker.visible = true;
        positionOnCylinder(marker, step.th, step.z, yardDog.elev, 0);
        marker.userData.ringMat.color.setHex(colHex);
        marker.userData.beamMat.color.setHex(colHex);
        marker.userData.diaMat.color.setHex(colHex);
        marker.userData.dia.rotation.y = nowSec * 2.2;
        marker.userData.dia.position.y = 9.0 + Math.sin(nowSec * 3.5) * 0.9;

        if (ydTitle) ydTitle.textContent = `Yard Move • ${ord.bolNumber} (${ord.cargoName})`;
        if (ydPay) ydPay.textContent = `+${ord.pay} Aero`;
        if (ydStep) ydStep.textContent = step.label;
        if (ydSub) ydSub.textContent = step.sub;

        const dS = wrapAngle(step.th - yardDog.theta) * CONFIG.RADIUS;
        const dZ = step.z - yardDog.z;
        const dist = Math.hypot(dS, dZ);
        const brg = wrapAngle(Math.atan2(dZ, dS) - yardDog.head);
        const arrow = Math.abs(brg) < 0.45 ? '▲' : Math.abs(brg) > 2.65 ? '▼' : brg > 0 ? '▶' : '◀';
        if (ydDir) ydDir.textContent = `${arrow} ${Math.round(dist)} m`;
    } else {
        marker.visible = false;
        if (ydTitle) ydTitle.textContent = 'Yard Dog Standby';
        if (ydPay) ydPay.textContent = '';
        if (ydStep) ydStep.textContent = 'Awaiting Clerk BOL check-in or dock release...';
        if (ydSub) ydSub.textContent = 'NPC Yard Dogs & Clerk are cycling loads — press [G] to check';
        if (ydDir) ydDir.textContent = '—';
    }
}