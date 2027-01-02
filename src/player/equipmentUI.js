/**
 * Glassmorphic Player Equipment & Personal Aero Card Panel ([P])
 *
 * Displays:
 *  - Wallet Slot: Personal Aero Card (Card ID, live Aero balance, contracts & residency summary)
 *  - Back Slot: Equipped Hoverbike (Make, Model, Battery, Mass/Volume, full 5-component spec
 *               breakdown: Null Drive, Shear, Inertial Dampener, Battery, Frame) + Cargo Mod Slots
 *  - Hand-Carried Personal Items: Compact items ready to carry or box in storage
 */

import { economy, home, bike, uiState } from '../state.js';
import { openDevicePanel, exitCursorMode } from '../ui/cursorMode.js';
import { dom } from '../ui/hud.js';
import {
    STORAGE_TIERS,
    hasStarterApartmentAccess,
    getStoragePropertyCount
} from '../world/ownership.js';
import {
    initPlayerEquipment,
    getBackItem,
    getWalletInfo,
    getCarriedItems,
    getTotalCarriedMassKg,
    equipBackItem,
    unequipBackItem,
    inspectHoverbike,
    registerEquipmentListener
} from './equipment.js';

let hudBtn = null;
let initialized = false;
let activeBodyEl = null;
let expandedCarriedUid = null;
let lastTelemetryTick = 0;

function computeStoredMassKg() {
    const items = home.storageItems;
    if (!Array.isArray(items) || !items.length) return 0;
    let total = 0;
    for (let i = 0; i < items.length; i++) {
        total += Number(items[i]?.massKg) || 0;
    }
    return Math.round(total * 10) / 10;
}

function formatResidencyTag() {
    if (home.ownedBuildings.size > 0) {
        const n = home.ownedBuildings.size;
        return `${n} Owned House${n === 1 ? '' : 's'}`;
    }
    if (hasStarterApartmentAccess() && home.starterApt) {
        return `Starter Apt ${home.starterApt.unitNum}`;
    }
    return 'Cylinder Resident';
}

function formatStorageTag() {
    if (!home.storageLease) return 'No Storage Vault';
    const sp = STORAGE_TIERS[home.storageLease.tier];
    const items = getStoragePropertyCount();
    const mass = computeStoredMassKg();
    return `${sp ? sp.shortName : home.storageLease.unitLabel} (${items} • ${mass} kg)`;
}

function formatBuiltInModTag(m) {
    if (!m) return '';
    const bits = [];
    if (m.maxItemSlots) bits.push(`${m.maxItemSlots} slot${m.maxItemSlots === 1 ? '' : 's'}`);
    if (m.maxTotalVolumeL) bits.push(`${m.maxTotalVolumeL} L`);
    else if (m.maxItemVolumeL) bits.push(`<${m.maxItemVolumeL} L`);
    if (m.maxCargoMassKg) bits.push(`${m.maxCargoMassKg} kg`);
    return bits.length ? `${m.label} (${bits.join(' • ')})` : m.label;
}

function renderComponentGrid(stats) {
    const { nullDrive, shear, inertialDampener, battery, frame } = stats.parts;
    const lim = frame.statLimits || {};
    const modsText = stats.builtInMods.length
        ? stats.builtInMods.map(formatBuiltInModTag).join(', ')
        : 'None (Standard Frame)';

    const warnBanner = !stats.compatibility.valid
        ? `<div class="mt-2 text-[10px] bg-amber-500/15 border border-amber-400/40 text-amber-200 rounded-lg px-2.5 py-1.5">` +
          `<b>Frame Limit Notice:</b> ${stats.compatibility.warnings.join(' • ')}</div>`
        : '';

    return (
        `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2.5">` +
            `<div class="bg-slate-950/70 rounded-lg p-2 border border-slate-800">` +
                `<div class="flex items-center justify-between text-[10px] uppercase tracking-wider">` +
                    `<span class="text-sky-300 font-bold">Null Drive</span>` +
                    `<span class="mono text-slate-400">${nullDrive.massKg} kg</span>` +
                `</div>` +
                `<div class="text-xs font-semibold text-white mt-0.5">${nullDrive.name}</div>` +
                `<div class="text-[10px] mono text-slate-300 mt-1">` +
                    `SPD ${stats.maxSpeedMph} mph &bull; LIFT ${stats.liftSpeedMs} m/s<br>` +
                    `ACCEL ${stats.accelMs2} m/s² &bull; DRAW ${stats.powerDrawKw} kW` +
                `</div>` +
            `</div>` +

            `<div class="bg-slate-950/70 rounded-lg p-2 border border-slate-800">` +
                `<div class="flex items-center justify-between text-[10px] uppercase tracking-wider">` +
                    `<span class="text-cyan-300 font-bold">Shear</span>` +
                    `<span class="mono text-slate-400">${shear.massKg} kg</span>` +
                `</div>` +
                `<div class="text-xs font-semibold text-white mt-0.5">${shear.name}</div>` +
                `<div class="text-[10px] mono text-slate-300 mt-1">` +
                    `TURN ${stats.turnRateRad.toFixed(2)} rad/s &bull; GRIP ${stats.grip.toFixed(1)}` +
                `</div>` +
            `</div>` +

            `<div class="bg-slate-950/70 rounded-lg p-2 border border-slate-800">` +
                `<div class="flex items-center justify-between text-[10px] uppercase tracking-wider">` +
                    `<span class="text-amber-300 font-bold">Inertial Dampener</span>` +
                    `<span class="mono text-slate-400">${inertialDampener.massKg} kg</span>` +
                `</div>` +
                `<div class="text-xs font-semibold text-white mt-0.5">${inertialDampener.name}</div>` +
                `<div class="text-[10px] mono text-slate-300 mt-1">` +
                    `BRAKE ${stats.brakeForceMs2} m/s² &bull; REGEN ${Math.round(stats.energyRecovery * 100)}%` +
                `</div>` +
            `</div>` +

            `<div class="bg-slate-950/70 rounded-lg p-2 border border-slate-800">` +
                `<div class="flex items-center justify-between text-[10px] uppercase tracking-wider">` +
                    `<span class="text-emerald-300 font-bold">Battery</span>` +
                    `<span class="mono text-slate-400">${battery.massKg} kg</span>` +
                `</div>` +
                `<div class="text-xs font-semibold text-white mt-0.5">${battery.name}</div>` +
                `<div class="text-[10px] mono text-slate-300 mt-1">` +
                    `CAP ${stats.capacityWh} Wh &bull; CHG ${stats.chargeRateW} W` +
                `</div>` +
            `</div>` +

            `<div class="sm:col-span-2 bg-slate-950/70 rounded-lg p-2 border border-slate-800">` +
                `<div class="flex items-center justify-between text-[10px] uppercase tracking-wider">` +
                    `<span class="text-purple-300 font-bold">Frame</span>` +
                    `<span class="mono text-slate-400">${frame.massKg} kg &bull; ${frame.volumeL} L</span>` +
                `</div>` +
                `<div class="flex flex-wrap items-center justify-between gap-1 mt-0.5">` +
                    `<span class="text-xs font-semibold text-white">${frame.name}</span>` +
                    `<span class="text-[10px] mono text-slate-400">LIMIT: T${lim.maxPartTier || 1} &bull; ${lim.maxSpeedMph || 36} mph &bull; ${lim.maxPowerDrawKw || 2.8} kW</span>` +
                `</div>` +
                `<div class="text-[10px] text-slate-300 mt-1">Built-In Mods: <span class="text-slate-200">${modsText}</span></div>` +
            `</div>` +
        `</div>` +
        warnBanner
    );
}

function renderPanelContent() {
    if (!activeBodyEl) return;
    initPlayerEquipment();

    const wallet = getWalletInfo();
    const backItem = getBackItem();
    const carried = getCarriedItems();
    const carriedMass = getTotalCarriedMassKg();

    // 1. WALLET SLOT — Personal Aero Card
    const walletHtml =
        `<div class="rounded-xl p-3.5 bg-gradient-to-br from-slate-900 via-sky-950/70 to-slate-900 border border-sky-400/40 shadow-inner space-y-2">` +
            `<div class="flex items-center justify-between gap-2">` +
                `<div class="flex items-center gap-2">` +
                    `<span class="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-sky-500/20 text-sky-200 border border-sky-400/40">Wallet Slot</span>` +
                    `<span class="text-xs font-bold text-white">${wallet.label}</span>` +
                `</div>` +
                `<span class="mono text-[10px] text-sky-300/80">${wallet.cardId}</span>` +
            `</div>` +
            `<div class="flex items-end justify-between gap-3 pt-1">` +
                `<div>` +
                    `<div class="text-[10px] uppercase tracking-wider text-slate-400">${wallet.issuer}</div>` +
                    `<div class="mono text-xl font-extrabold text-emerald-300 leading-tight mt-0.5" data-eq-aero>${economy.aero.toLocaleString()} Aero</div>` +
                `</div>` +
                `<div class="text-right text-[10px] text-slate-300 space-y-0.5">` +
                    `<div>Home: <b class="text-sky-200">${formatResidencyTag()}</b></div>` +
                    `<div>Vault: <b class="text-amber-200">${formatStorageTag()}</b></div>` +
                `</div>` +
            `</div>` +
        `</div>`;

    // 2. BACK SLOT — Equipped Hoverbike (or Empty)
    let backHtml = '';
    if (backItem && backItem.itemType === 'hoverbike') {
        const info = inspectHoverbike(backItem);
        const { stats, batPct, status } = info;
        const statusColor = bike.on
            ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/45'
            : bike.deployed
                ? 'bg-amber-500/25 text-amber-200 border-amber-400/45'
                : 'bg-sky-500/20 text-sky-200 border-sky-400/40';

        let maxCargoSlots = 0;
        for (let i = 0; i < stats.builtInMods.length; i++) {
            const m = stats.builtInMods[i];
            if (m && m.type === 'cargo_storage' && m.maxItemSlots > 0) maxCargoSlots += m.maxItemSlots;
        }
        const cargoItems = Array.isArray(backItem.storedItems) ? backItem.storedItems : [];
        const cargoListHtml = maxCargoSlots > 0
            ? `<div class="mt-2.5 bg-slate-950/70 rounded-lg p-2.5 border border-amber-400/35 space-y-1.5">` +
                `<div class="flex items-center justify-between text-[10px] uppercase tracking-wider">` +
                    `<span class="text-amber-300 font-bold">Hoverbike Cargo Slots</span>` +
                    `<span class="mono text-slate-400">${cargoItems.length} / ${maxCargoSlots} used</span>` +
                `</div>` +
                (cargoItems.length
                    ? cargoItems.map(ci => {
                        const nm = ci.itemType === 'hoverbike' ? `${ci.makeName} — ${ci.modelName}` : (ci.name || ci.uid);
                        return `<div class="flex items-center justify-between text-[11px] bg-slate-900/80 rounded px-2 py-1 border border-slate-800">` +
                            `<span class="font-semibold text-amber-100 truncate">${nm}</span>` +
                            `<span class="mono text-[10px] text-slate-400">${ci.massKg || 0} kg</span>` +
                        `</div>`;
                    }).join('') +
                    `<div class="text-[10px] text-amber-200/80">Cargo loaded — bike cannot be stowed on your back (recall [B]×2 brings it nearby). Unload at a Storage Vault or Owned House Garage.</div>`
                    : `<div class="text-[10px] text-slate-500">Empty — can haul up to ${maxCargoSlots} hoverbike${maxCargoSlots === 1 ? '' : 's'} or cargo crate${maxCargoSlots === 1 ? '' : 's'}.</div>`) +
              `</div>`
            : '';

        backHtml =
            `<div class="bg-slate-900/80 rounded-xl p-3.5 border border-slate-700/75">` +
                `<div class="flex flex-wrap items-center justify-between gap-2">` +
                    `<div class="flex items-center gap-2">` +
                        `<span class="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-indigo-500/20 text-indigo-200 border border-indigo-400/40">Back Slot</span>` +
                        `<span class="text-sm font-bold text-white">${backItem.makeName} — ${backItem.modelName}</span>` +
                    `</div>` +
                    `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusColor}">${status}</span>` +
                `</div>` +

                `<div class="grid grid-cols-3 gap-2 mt-2.5 text-[10px] mono bg-slate-950/60 rounded-lg px-2.5 py-2 border border-slate-800">` +
                    `<div><span class="text-slate-400">MAKE / MODEL</span><br><b class="text-slate-100">${backItem.makeName}</b></div>` +
                    `<div><span class="text-slate-400">MASS / VOL</span><br><b class="text-sky-200">${stats.massKg} kg • ${stats.volumeL} L</b></div>` +
                    `<div><span class="text-slate-400">CHARGE</span><br><b class="text-emerald-300" data-eq-bat="${backItem.uid}">${batPct}% (${Math.round(backItem.chargeWh)}/${stats.capacityWh} Wh)</b></div>` +
                `</div>` +

                renderComponentGrid(stats) +
                cargoListHtml +

                `<div class="mt-3 flex flex-wrap items-center justify-between gap-2">` +
                    `<span class="text-[10px] text-slate-400">Press <b class="text-sky-300">[B]</b> on foot to place down, <b class="text-sky-300">[F]</b> to ride</span>` +
                    `<span class="text-[10px] text-slate-400 italic">Store or swap at Orbital Vault / House Garage</span>` +
                `</div>` +
            `</div>`;
    } else {
        backHtml =
            `<div class="bg-slate-900/65 rounded-xl p-3.5 border border-dashed border-slate-600/80 flex items-center justify-between gap-3">` +
                `<div>` +
                    `<div class="flex items-center gap-2">` +
                        `<span class="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-slate-800 text-slate-400 border border-slate-700">Back Slot</span>` +
                        `<span class="text-xs font-bold text-slate-300">Empty</span>` +
                    `</div>` +
                    `<div class="text-[11px] text-slate-400 mt-1">Retrieve a hoverbike from your Orbital Vault or House Garage, or buy one at Solstice Galleria Suite 101.</div>` +
                `</div>` +
            `</div>`;
    }

    // 3. HAND-CARRIED PERSONAL ITEMS (Compact items only — hoverbikes use Back Slot / Bike Cargo / Storage)
    let carriedBodyHtml = '';
    if (!carried.length) {
        carriedBodyHtml =
            `<div class="text-[11px] text-slate-500 bg-slate-950/50 rounded-lg px-3 py-2.5 border border-slate-800/80">` +
            `No hand-carried personal items right now. Compact tools, parcels, and everyday goods you carry appear here.` +
            `</div>`;
    } else {
        carriedBodyHtml = carried.map(item => {
            if (item.itemType === 'hoverbike') {
                const info = inspectHoverbike(item);
                const { stats, batPct } = info;
                const isExpanded = expandedCarriedUid === item.uid;
                return (
                    `<div class="bg-slate-950/70 rounded-xl p-2.5 border border-slate-700/70">` +
                        `<div class="flex flex-wrap items-center justify-between gap-2">` +
                            `<div class="min-w-0">` +
                                `<div class="text-xs font-bold text-white truncate">${item.makeName} — ${item.modelName}</div>` +
                                `<div class="text-[10px] mono text-slate-400 mt-0.5">` +
                                    `${stats.massKg} kg &bull; ${stats.volumeL} L &bull; ` +
                                    `<span class="text-emerald-300" data-eq-bat="${item.uid}">${batPct}% BAT</span> &bull; ` +
                                    `${stats.maxSpeedMph} mph` +
                                `</div>` +
                            `</div>` +
                            `<div class="flex items-center gap-1.5 shrink-0">` +
                                `<button type="button" data-inspect-uid="${item.uid}" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-semibold text-slate-200 border border-slate-600/70 transition cursor-pointer">${isExpanded ? 'Hide Specs' : 'Specs'}</button>` +
                                `<button type="button" data-equip-uid="${item.uid}" class="px-2.5 py-1 rounded-lg bg-sky-500/25 hover:bg-sky-500/40 text-[10px] font-bold text-sky-100 border border-sky-400/45 transition cursor-pointer">Equip to Back</button>` +
                            `</div>` +
                        `</div>` +
                        (isExpanded ? renderComponentGrid(stats) : '') +
                    `</div>`
                );
            }
            return (
                `<div class="bg-slate-950/70 rounded-xl p-2.5 border border-slate-700/70 flex items-center justify-between">` +
                    `<span class="text-xs text-slate-200">${item.name || item.uid}</span>` +
                    `<span class="mono text-[10px] text-slate-400">${item.massKg || 0} kg</span>` +
                `</div>`
            );
        }).join('');
    }

    const carriedHtml =
        `<div class="bg-slate-900/75 rounded-xl p-3.5 border border-slate-700/70 space-y-2">` +
            `<div class="flex items-center justify-between gap-2">` +
                `<span class="text-xs font-bold uppercase tracking-wider text-slate-300">Hand-Carried Personal Items</span>` +
                `<span class="mono text-[10px] text-slate-400">${carried.length} item${carried.length === 1 ? '' : 's'} &bull; ${carriedMass} kg</span>` +
            `</div>` +
            `<div class="space-y-2">${carriedBodyHtml}</div>` +
        `</div>`;

    activeBodyEl.innerHTML =
        `<div class="space-y-3 max-h-[68vh] overflow-y-auto pr-1">` +
            walletHtml +
            backHtml +
            carriedHtml +
        `</div>`;

    const unequipBtn = activeBodyEl.querySelector('[data-unequip-back]');
    if (unequipBtn) {
        unequipBtn.addEventListener('click', () => {
            unequipBackItem();
        });
    }
    activeBodyEl.querySelectorAll('[data-equip-uid]').forEach(btn => {
        btn.addEventListener('click', () => {
            const uid = btn.getAttribute('data-equip-uid');
            equipBackItem(uid);
        });
    });
    activeBodyEl.querySelectorAll('[data-inspect-uid]').forEach(btn => {
        btn.addEventListener('click', () => {
            const uid = btn.getAttribute('data-inspect-uid');
            expandedCarriedUid = expandedCarriedUid === uid ? null : uid;
            renderPanelContent();
        });
    });
}

function syncLiveTelemetry() {
    if (!activeBodyEl) return;
    const now = performance.now();
    if (now - lastTelemetryTick < 250) return;
    lastTelemetryTick = now;

    const aeroEl = activeBodyEl.querySelector('[data-eq-aero]');
    if (aeroEl) {
        aeroEl.textContent = `${economy.aero.toLocaleString()} Aero`;
    }

    const backItem = getBackItem();
    if (backItem && backItem.itemType === 'hoverbike') {
        const info = inspectHoverbike(backItem);
        const batEl = activeBodyEl.querySelector(`[data-eq-bat="${backItem.uid}"]`);
        if (batEl && info) {
            batEl.textContent = `${info.batPct}% (${Math.round(backItem.chargeWh)}/${info.stats.capacityWh} Wh)`;
        }
    }

    const carried = getCarriedItems();
    for (let i = 0; i < carried.length; i++) {
        const it = carried[i];
        if (it && it.itemType === 'hoverbike') {
            const info = inspectHoverbike(it);
            const batEl = activeBodyEl.querySelector(`[data-eq-bat="${it.uid}"]`);
            if (batEl && info) {
                batEl.textContent = `${info.batPct}% BAT`;
            }
        }
    }
}

export function openEquipmentUI() {
    initPlayerEquipment();
    openDevicePanel({
        id: 'player_equipment',
        title: 'Personal Equipment & Aero Card',
        subtitle: 'Back Slot • Wallet • Modular Hoverbike Components',
        widthClass: 'max-w-xl',
        buildBody: (container) => {
            activeBodyEl = container;
            renderPanelContent();
        },
        onUpdate: syncLiveTelemetry,
        onClose: () => {
            activeBodyEl = null;
        }
    });
}

export function toggleEquipmentUI() {
    if (dom.overlay && dom.overlay.style.display !== 'none') return;
    if (uiState.activeDeviceUI === 'player_equipment') {
        exitCursorMode();
    } else {
        openEquipmentUI();
    }
}

export function initEquipmentUI() {
    if (initialized) return;
    initialized = true;
    initPlayerEquipment();

    const anchor = document.getElementById('btn-home-beacon') || dom.btnBeacons;
    if (!hudBtn && anchor && anchor.parentElement) {
        hudBtn = document.createElement('button');
        hudBtn.id = 'btn-equipment';
        hudBtn.type = 'button';
        hudBtn.tabIndex = -1;
        hudBtn.className = anchor.className;
        hudBtn.classList.remove('border-emerald-400/60', 'text-emerald-200');
        hudBtn.textContent = 'Gear (P)';
        hudBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleEquipmentUI();
        });
        anchor.insertAdjacentElement('afterend', hudBtn);
    }

    registerEquipmentListener(() => {
        if (activeBodyEl && uiState.activeDeviceUI === 'player_equipment') {
            renderPanelContent();
        }
    });
}