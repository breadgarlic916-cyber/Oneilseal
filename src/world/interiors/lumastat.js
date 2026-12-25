/**
 * LumaStat Autonomous Lighting, Motorized Privacy Shutters & Electrochromic Glass Subsystem
 *
 * Keeps all smart-home lighting state, auto-balancing daylight calculations, wall-panel UI,
 * shutter/glass animations, and shared interior PointLight management cleanly separated
 * from the core interiors streaming coordinator.
 */

import * as THREE from 'three';
import { player, timeState, weatherState, lightingState } from '../../state.js';
import { showToast } from '../../ui/hud.js';
import {
    registerClickableProvider,
    openDevicePanel,
    closeDevicePanel
} from '../../ui/cursorMode.js';

const TMP_FIX_COL = new THREE.Color();
const TMP_WARM = new THREE.Color(0xffc98b);
const TMP_CRISP = new THREE.Color(0xfff6e5);
const TMP_OFF = new THREE.Color(0x475569);
const TMP_GLASS_CLEAR = new THREE.Color(0xbfe6ff);
const TMP_GLASS_FROST = new THREE.Color(0xd5dee8);

// Persistent per-house and per-apartment-unit LumaStat & shutter settings
// Key: `${targetKey}|${zoneId}` -> { on: boolean, targetLevel: 0.15..1.0, shuttersClosed: boolean }
const zoneSettings = new Map();

let openLumaEntryKey = null;
let clickablesRegistered = false;

export function getZoneState(targetKey, zoneId) {
    const k = targetKey + '|' + zoneId;
    let st = zoneSettings.get(k);
    if (!st) {
        st = {
            on: true,
            targetLevel: 0.72,
            shuttersClosed: false
        };
        zoneSettings.set(k, st);
    }
    return st;
}

/**
 * Autonomous LumaStat Auto-Balance calculation:
 * Measures incoming daylight (mirrors, storm cloud cover, and privacy shutters)
 * and automatically dials internal fixtures to maintain the user's target brightness.
 */
export function computeZoneLightOutput(zState, dayFactor, cloudCover) {
    if (!zState.on) return 0;
    const extLight = dayFactor * (1 - 0.55 * cloudCover) * (zState.shuttersClosed ? 0.06 : 0.85);
    const needed = Math.max(0, zState.targetLevel - extLight * 0.76);
    return Math.min(1, Math.max(zState.targetLevel * 0.12, needed));
}

export function applyDoorPrivacy(d) {
    if (!d.privacyMat) return;
    const t = d.privacyAnim;
    d.privacyMat.opacity = 0.24 + 0.75 * t;
    d.privacyMat.roughness = 0.10 + 0.58 * t;
    d.privacyMat.color.copy(TMP_GLASS_CLEAR).lerp(TMP_GLASS_FROST, t);
    d.privacyMat.depthWrite = t > 0.85;
}

/**
 * Snap freshly loaded shutters & electrochromic privacy patio doors to their saved state
 */
export function syncInitialZoneStates(entry) {
    for (const sh of entry.shutters) {
        const zState = getZoneState(entry.key, sh.zoneId);
        sh.anim = zState.shuttersClosed ? 1 : 0;
        sh.blindPivot.scale.y = 0.04 + 0.96 * sh.anim;
    }
    for (const d of entry.doors) {
        if (d.privacyMat && d.shutterZone) {
            const zState = getZoneState(entry.key, d.shutterZone);
            d.privacyAnim = zState.shuttersClosed ? 1 : 0;
            applyDoorPrivacy(d);
        }
    }
}

export function toggleZoneShutters(entryKey, zoneId, label) {
    const zState = getZoneState(entryKey, zoneId);
    zState.shuttersClosed = !zState.shuttersClosed;
    showToast(`${label}: ${zState.shuttersClosed ? 'Closed' : 'Open'}`);
    return zState.shuttersClosed;
}

export function findActiveZoneInEntry(entry, pl) {
    if (!entry || !entry.lumastats.length) return null;
    for (const ls of entry.lumastats) {
        if (!ls.roomBounds) continue;
        const rb = ls.roomBounds;
        if (
            pl.x >= rb.minX - 0.15 && pl.x <= rb.maxX + 0.15 &&
            pl.z >= rb.minZ - 0.15 && pl.z <= rb.maxZ + 0.15 &&
            pl.y >= rb.y0 && pl.y <= rb.y1
        ) {
            return ls;
        }
    }
    return null;
}

export function handleLumaEntryUnloaded(entryKey) {
    if (openLumaEntryKey === entryKey) {
        closeDevicePanel(true);
    }
}

/**
 * Open the interactive glassmorphic LumaStat Control Panel (triggered by clicking in Mouse Mode)
 */
export function openLumaStatUI(entry, ls) {
    const zState = getZoneState(entry.key, ls.zoneId);
    openLumaEntryKey = entry.key;

    let badgeEl = null;
    let powerBtn = null;
    let sliderEl = null;
    let targetValEl = null;
    let autoOutEl = null;
    let ambientEl = null;
    let shutterBadgeEl = null;
    let shutterBtn = null;
    let presetBtns = [];

    const syncUI = () => {
        const D = timeState.dayFactor;
        const cover = weatherState.cloudCover;
        const extLight = D * (1 - 0.55 * cover) * (zState.shuttersClosed ? 0.06 : 0.85);
        const out = computeZoneLightOutput(zState, D, cover);
        const tgtPct = Math.round(zState.targetLevel * 100);
        const outPct = Math.round(out * 100);
        const ambPct = Math.round(Math.min(100, extLight * 100));

        if (badgeEl) {
            badgeEl.textContent = zState.on ? 'AUTO-BALANCE ON' : 'SYSTEM OFF';
            badgeEl.className = zState.on
                ? 'px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                : 'px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-700/60 text-slate-400 border border-slate-600/60';
        }
        if (powerBtn) {
            powerBtn.textContent = zState.on ? 'Turn Lighting OFF' : 'Turn Auto-Balance ON';
            powerBtn.className = zState.on
                ? 'w-full py-2 rounded-xl text-xs font-bold bg-emerald-500/25 hover:bg-emerald-500/35 text-emerald-200 border border-emerald-400/45 transition cursor-pointer'
                : 'w-full py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 transition cursor-pointer';
        }
        if (sliderEl && Number(sliderEl.value) !== tgtPct) {
            sliderEl.value = String(tgtPct);
        }
        if (targetValEl) targetValEl.textContent = `${tgtPct}%`;
        if (autoOutEl) autoOutEl.textContent = zState.on ? `${outPct}%` : '0%';
        if (ambientEl) ambientEl.textContent = `${ambPct}%`;

        if (shutterBadgeEl) {
            shutterBadgeEl.textContent = zState.shuttersClosed ? 'CLOSED (PRIVATE)' : 'OPEN';
            shutterBadgeEl.className = zState.shuttersClosed
                ? 'text-[11px] font-bold text-amber-300'
                : 'text-[11px] font-bold text-emerald-300';
        }
        if (shutterBtn) {
            shutterBtn.textContent = zState.shuttersClosed ? 'Open Privacy Shutters' : 'Close Privacy Shutters';
            shutterBtn.className = zState.shuttersClosed
                ? 'w-full py-2 rounded-xl text-xs font-bold bg-amber-500/25 hover:bg-amber-500/35 text-amber-200 border border-amber-400/45 transition cursor-pointer'
                : 'w-full py-2 rounded-xl text-xs font-bold bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-400/40 transition cursor-pointer';
        }
        for (const { btn, pct } of presetBtns) {
            const active = zState.on && Math.abs(tgtPct - pct) <= 4;
            btn.className = active
                ? 'py-1 rounded-lg text-[11px] font-bold bg-sky-500/35 text-white border border-sky-300/60 transition cursor-pointer'
                : 'py-1 rounded-lg text-[11px] font-semibold bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700 transition cursor-pointer';
        }
    };

    openDevicePanel({
        id: 'lumastat',
        title: `${ls.label} • LumaStat`,
        subtitle: 'Autonomous Illumination & Privacy Controller',
        buildBody: (body) => {
            const statusCard = document.createElement('div');
            statusCard.className = 'bg-slate-900/70 rounded-xl p-3 border border-slate-700/60 space-y-2.5';
            statusCard.innerHTML =
                '<div class="flex items-center justify-between">' +
                '<span class="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Lighting Mode</span>' +
                '<span data-badge></span>' +
                '</div>' +
                '<div class="grid grid-cols-2 gap-2 text-[11px] mono bg-slate-950/60 rounded-lg p-2">' +
                '<div><span class="text-slate-400">DAYLIGHT IN:</span> <b data-amb class="text-sky-300">0%</b></div>' +
                '<div><span class="text-slate-400">AUTO OUTPUT:</span> <b data-out class="text-amber-300">0%</b></div>' +
                '</div>';
            badgeEl = statusCard.querySelector('[data-badge]');
            ambientEl = statusCard.querySelector('[data-amb]');
            autoOutEl = statusCard.querySelector('[data-out]');

            powerBtn = document.createElement('button');
            powerBtn.type = 'button';
            powerBtn.addEventListener('click', () => {
                zState.on = !zState.on;
                syncUI();
            });
            statusCard.appendChild(powerBtn);
            body.appendChild(statusCard);

            const dialCard = document.createElement('div');
            dialCard.className = 'bg-slate-900/70 rounded-xl p-3 border border-slate-700/60 space-y-2.5';
            dialCard.innerHTML =
                '<div class="flex items-center justify-between text-xs">' +
                '<span class="font-semibold text-slate-200">Target Room Brightness</span>' +
                '<span data-tgt class="mono font-bold text-sky-300">72%</span>' +
                '</div>';
            targetValEl = dialCard.querySelector('[data-tgt]');

            sliderEl = document.createElement('input');
            sliderEl.type = 'range';
            sliderEl.min = '15';
            sliderEl.max = '100';
            sliderEl.step = '1';
            sliderEl.value = String(Math.round(zState.targetLevel * 100));
            sliderEl.className = 'w-full accent-sky-400 cursor-pointer';
            sliderEl.addEventListener('input', () => {
                zState.on = true;
                zState.targetLevel = Number(sliderEl.value) / 100;
                syncUI();
            });
            dialCard.appendChild(sliderEl);

            const presetRow = document.createElement('div');
            presetRow.className = 'grid grid-cols-4 gap-1.5 pt-0.5';
            for (const [label, pct] of [['Cozy', 25], ['Relax', 50], ['Bright', 75], ['Max', 100]]) {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.textContent = label;
                btn.addEventListener('click', () => {
                    zState.on = true;
                    zState.targetLevel = pct / 100;
                    syncUI();
                });
                presetBtns.push({ btn, pct });
                presetRow.appendChild(btn);
            }
            dialCard.appendChild(presetRow);
            body.appendChild(dialCard);

            const shCard = document.createElement('div');
            shCard.className = 'bg-slate-900/70 rounded-xl p-3 border border-slate-700/60 space-y-2.5';
            shCard.innerHTML =
                '<div class="flex items-center justify-between">' +
                '<span class="text-xs font-semibold text-slate-200">Window Privacy Shutters</span>' +
                '<span data-sh-badge></span>' +
                '</div>';
            shutterBadgeEl = shCard.querySelector('[data-sh-badge]');

            shutterBtn = document.createElement('button');
            shutterBtn.type = 'button';
            shutterBtn.addEventListener('click', () => {
                zState.shuttersClosed = !zState.shuttersClosed;
                syncUI();
            });
            shCard.appendChild(shutterBtn);
            body.appendChild(shCard);
        },
        onUpdate: syncUI,
        onClose: () => {
            openLumaEntryKey = null;
        }
    });
}

/**
 * Register all wall-mounted LumaStats from loaded interiors with the Free Mouse raycast system
 */
export function initLumaStatClickables(getEntriesFn) {
    if (clickablesRegistered) return;
    clickablesRegistered = true;

    registerClickableProvider(() => {
        const items = [];
        for (const entry of getEntriesFn()) {
            if (entry.cyl !== player.cylinder) continue;
            for (const ls of entry.lumastats) {
                if (!ls.hitMesh) continue;
                items.push({
                    object3D: ls.hitMesh,
                    label: `${ls.label} LumaStat`,
                    maxDist: 6.5,
                    onClick: () => openLumaStatUI(entry, ls)
                });
            }
        }
        return items;
    });
}

/**
 * Per-frame update: animates shutters, electrochromic privacy doors, LumaStat ceiling panels,
 * shared indoor PointLights, and global daylight indoor shading.
 */
export function updateZonesAndLighting(dt, entries, currentPlayerEntry, foundPlayerLocal, lights) {
    const D = timeState.dayFactor;
    const cover = weatherState.cloudCover;

    for (const entry of entries) {
        for (const sh of entry.shutters) {
            const zState = getZoneState(entry.key, sh.zoneId);
            const tgt = zState.shuttersClosed ? 1 : 0;
            if (sh.anim !== tgt) {
                sh.anim += (tgt - sh.anim) * Math.min(1, dt * 4.5);
                if (Math.abs(tgt - sh.anim) < 0.004) sh.anim = tgt;
                sh.blindPivot.scale.y = 0.04 + 0.96 * sh.anim;
            }
        }

        for (const d of entry.doors) {
            if (!d.privacyMat || !d.shutterZone) continue;
            const zState = getZoneState(entry.key, d.shutterZone);
            const tgt = zState.shuttersClosed ? 1 : 0;
            if (d.privacyAnim !== tgt) {
                d.privacyAnim += (tgt - d.privacyAnim) * Math.min(1, dt * 4.5);
                if (Math.abs(tgt - d.privacyAnim) < 0.004) d.privacyAnim = tgt;
                applyDoorPrivacy(d);
            }
        }

        for (const zId of Object.keys(entry.zoneLightMats)) {
            const zState = getZoneState(entry.key, zId);
            const out = computeZoneLightOutput(zState, D, cover);
            const mat = entry.zoneLightMats[zId];
            if (!zState.on || out <= 0.005) {
                mat.color.copy(TMP_OFF);
            } else {
                TMP_FIX_COL.copy(TMP_WARM).lerp(TMP_CRISP, zState.targetLevel);
                mat.color.copy(TMP_OFF).lerp(TMP_FIX_COL, 0.28 + 0.72 * out);
            }
        }

        for (const ls of entry.lumastats) {
            const zState = getZoneState(entry.key, ls.zoneId);
            if (!zState.on) {
                ls.statusMat.color.setHex(0x334155);
            } else {
                TMP_FIX_COL.copy(TMP_WARM).lerp(TMP_CRISP, zState.targetLevel);
                ls.statusMat.color.copy(TMP_FIX_COL);
            }
            ls.shutterIndMat.color.setHex(zState.shuttersClosed ? 0xf59e0b : 0x34d399);
        }
    }

    let targetShade = 0;
    if (currentPlayerEntry && foundPlayerLocal) {
        const entry = currentPlayerEntry;
        const target = entry.target;
        const pl = foundPlayerLocal;

        if (lights[0].parent !== entry.grp) {
            entry.grp.add(lights[0], lights[1]);
        }

        const activeZoneInfo = findActiveZoneInEntry(entry, pl);

        if (activeZoneInfo) {
            const zState = getZoneState(entry.key, activeZoneInfo.zoneId);
            const out = computeZoneLightOutput(zState, D, cover);
            targetShade = zState.shuttersClosed ? 0.86 : 0.14;
            TMP_FIX_COL.copy(TMP_WARM).lerp(TMP_CRISP, zState.targetLevel);

            if (target.type === 'apartment' && activeZoneInfo.roomBounds) {
                const rb = activeZoneInfo.roomBounds;
                const ly = rb.y1 - 0.55;
                const cx = (rb.minX + rb.maxX) / 2;
                const cz0 = rb.minZ + (rb.maxZ - rb.minZ) * 0.28;
                const cz1 = rb.minZ + (rb.maxZ - rb.minZ) * 0.72;

                lights[0].position.set(cx, ly, cz0);
                lights[0].color.copy(TMP_FIX_COL);
                lights[0].distance = 16;
                lights[0].intensity = out * 1.05;

                lights[1].position.set(cx, ly, cz1);
                lights[1].color.copy(TMP_FIX_COL);
                lights[1].distance = 16;
                lights[1].intensity = out * 0.95;
            } else {
                const yG = 0.26;
                const fH = (target.h - 0.08 - yG) / target.floors;
                const fl = Math.max(0, Math.min(target.floors - 1, Math.floor((pl.y - yG + 0.4) / fH)));
                const ly = yG + (fl + 1) * fH - 0.65;

                lights[0].position.set(0, ly, target.d * 0.24);
                lights[0].color.copy(TMP_FIX_COL);
                lights[0].distance = 18;
                lights[0].intensity = out * 1.1;

                lights[1].position.set(0, ly, -target.d * 0.24);
                lights[1].color.copy(TMP_FIX_COL);
                lights[1].distance = 18;
                lights[1].intensity = out * 1.0;
            }
        } else {
            const fH = target.floorH || target.h || 4;
            const fl = Math.max(0, Math.floor(pl.y / fH));
            const ly = Math.min(target.h - 0.5, (fl + 1) * fH - 0.7);
            const fillInt = 0.45 + 0.45 * (1 - D);

            lights[0].position.set(pl.x, ly, pl.z + 3.0);
            lights[0].color.setHex(0xf8fafc);
            lights[0].distance = 26;
            lights[0].intensity = fillInt;

            lights[1].position.set(pl.x, ly, pl.z - 3.0);
            lights[1].color.setHex(0xf8fafc);
            lights[1].distance = 26;
            lights[1].intensity = fillInt * 0.85;
        }
    } else {
        lights[0].intensity = 0;
        lights[1].intensity = 0;
    }

    lightingState.indoorShade += (targetShade - lightingState.indoorShade) * Math.min(1, dt * 5.0);
    if (Math.abs(targetShade - lightingState.indoorShade) < 0.002) {
        lightingState.indoorShade = targetShade;
    }
}