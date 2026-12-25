    /**
 * File: src/property/storageTransferUI.js
 * Glassmorphic Storage & Hoverbike Crate Transfer Modal UI (`openStorageTransferUI`)
 *
 * Extracted from `src/property/storageBoxes.js` so DOM presentation and button handlers stay
 * decoupled from storage capacity logic and 3D shipping crate geometry.
 */

import { equipment, bike, player } from '../state.js';
import { openDevicePanel } from '../ui/cursorMode.js';
import { showToast } from '../ui/hud.js';
import {
    computeHoverbikeStats,
    forceStowBike,
    applyStowedBatteryRecharge
} from '../vehicles/hoverbike.js';
import {
    initPlayerEquipment,
    getHoverbikeFreeCargoSlots,
    notifyEquipmentChanged
} from '../player/equipment.js';
import {
    getStorageItems,
    allowsHoverbikesInStorage,
    getStorageMaxItems,
    getStorageCapacityKg,
    getStorageMassKg,
    canFitInStorageTarget,
    depositItemToStorage,
    withdrawItemFromStorage
} from './storageLogic.js';

function formatItemTitle(it) {
    if (!it) return 'Unknown Item';
    if (it.itemType === 'hoverbike') return `${it.makeName} — ${it.modelName}`;
    return it.name || it.uid || 'Personal Item';
}

function formatItemSub(it) {
    if (!it) return '';
    if (it.itemType === 'hoverbike') {
        applyStowedBatteryRecharge(it);
        const st = computeHoverbikeStats(it);
        const pct = Math.min(100, Math.round((it.chargeWh / Math.max(1, st.capacityWh)) * 100));
        return `${st.massKg} kg • ${st.maxSpeedMph} mph • ${pct}% BAT (${st.capacityWh} Wh)`;
    }
    return `${it.massKg || 0} kg • Compact Personal Item`;
}

export function openStorageTransferUI(target) {
    if (!target) return;
    initPlayerEquipment();
    const isApt = target.kind === 'apartment';
    const allowBikes = allowsHoverbikesInStorage(target);
    let bodyEl = null;

    const storeEquippedBike = () => {
        const cur = equipment.back;
        if (!cur) return;
        if (!allowBikes) {
            showToast('Apartments do not have hoverbike storage — use an Orbital Vault or Owned House Garage!');
            return;
        }
        if (bike.on) {
            showToast('Dismount your hoverbike before storing it!');
            return;
        }
        if (Array.isArray(cur.storedItems) && cur.storedItems.length > 0) {
            showToast('Unload all cargo from your hoverbike slots into storage first!');
            return;
        }
        if (!canFitInStorageTarget(target, cur)) {
            showToast('Not enough storage weight capacity for this hoverbike!');
            return;
        }

        forceStowBike(true);
        equipment.back = null;
        depositItemToStorage(target, cur);
        notifyEquipmentChanged({ kind: 'store_back_bike', item: cur });
        showToast(`Crated & stored ${formatItemTitle(cur)} in ${target.label || 'Storage'}`);
        render();
    };

    const unloadBikeCargoItem = (cargoUid) => {
        const cur = equipment.back;
        if (!cur || !Array.isArray(cur.storedItems)) return;
        const idx = cur.storedItems.findIndex(it => it && it.uid === cargoUid);
        if (idx < 0) return;
        const cargoItem = cur.storedItems[idx];
        if (!canFitInStorageTarget(target, cargoItem)) {
            showToast(
                cargoItem.itemType === 'hoverbike' && !allowBikes
                    ? 'Hoverbikes cannot be stored in an apartment!'
                    : 'Not enough storage capacity!'
            );
            return;
        }
        cur.storedItems.splice(idx, 1);
        depositItemToStorage(target, cargoItem);
        notifyEquipmentChanged({ kind: 'unload_bike_cargo', item: cargoItem });
        showToast(`Unloaded ${formatItemTitle(cargoItem)} into ${target.label || 'Storage'}`);
        render();
    };

    const unloadAllBikeCargo = () => {
        const cur = equipment.back;
        if (!cur || !Array.isArray(cur.storedItems) || !cur.storedItems.length) return;
        let moved = 0;
        while (cur.storedItems.length > 0) {
            const next = cur.storedItems[0];
            if (!canFitInStorageTarget(target, next)) {
                showToast(`Stopped after ${moved} item(s) — storage capacity reached!`);
                break;
            }
            cur.storedItems.shift();
            depositItemToStorage(target, next);
            moved++;
        }
        if (moved > 0) {
            notifyEquipmentChanged({ kind: 'unload_bike_cargo_all', count: moved });
            showToast(`Unloaded ${moved} cargo item${moved === 1 ? '' : 's'} into physical storage crates`);
        }
        render();
    };

    const storeHandItem = (uid) => {
        const idx = equipment.carriedItems.findIndex(it => it && it.uid === uid);
        if (idx < 0) return;
        const it = equipment.carriedItems[idx];
        if (!canFitInStorageTarget(target, it)) {
            showToast(isApt ? 'Apartment closet is limited to 1 compact box (45 kg max)!' : 'Not enough storage weight capacity!');
            return;
        }
        equipment.carriedItems.splice(idx, 1);
        depositItemToStorage(target, it);
        notifyEquipmentChanged({ kind: 'store_carried_item', item: it });
        showToast(`Stored ${formatItemTitle(it)} in ${target.label || 'Storage'}`);
        render();
    };

    const equipOrSwapStoredBike = (uid) => {
        if (!allowBikes) return;
        const list = getStorageItems(target);
        const storedBike = list.find(it => it && it.uid === uid && it.itemType === 'hoverbike');
        if (!storedBike) return;

        const curBack = equipment.back;
        if (curBack) {
            if (bike.on) {
                showToast('Dismount your current hoverbike before swapping!');
                return;
            }
            if (Array.isArray(curBack.storedItems) && curBack.storedItems.length > 0) {
                showToast('Unload your current hoverbike cargo into storage before swapping!');
                return;
            }
            if (!canFitInStorageTarget(target, curBack, storedBike)) {
                showToast('Not enough storage capacity to swap your current hoverbike into this space!');
                return;
            }
            forceStowBike(true);
            withdrawItemFromStorage(target, uid);
            depositItemToStorage(target, curBack);
            equipment.back = storedBike;
            applyStowedBatteryRecharge(storedBike);
            notifyEquipmentChanged({ kind: 'swap_back_bike', item: storedBike, stored: curBack });
            showToast(`Equipped ${formatItemTitle(storedBike)} • Crated ${formatItemTitle(curBack)} in storage`);
        } else {
            withdrawItemFromStorage(target, uid);
            equipment.back = storedBike;
            applyStowedBatteryRecharge(storedBike);
            notifyEquipmentChanged({ kind: 'equip_stored_bike', item: storedBike });
            showToast(`Equipped ${formatItemTitle(storedBike)} onto your Back slot`);
        }
        render();
    };

    const loadStoredToBikeCargo = (uid) => {
        const curBack = equipment.back;
        if (!curBack || !bike.deployed || bike.cyl !== player.cylinder) {
            showToast('Place your hoverbike down ([B]) before loading crates into its cargo slots!');
            return;
        }
        const cInfo = getHoverbikeFreeCargoSlots(curBack);
        if (cInfo.freeSlots <= 0) {
            showToast('No free Cargo Mod slots on your equipped hoverbike!');
            return;
        }
        const removed = withdrawItemFromStorage(target, uid);
        if (!removed) return;
        curBack.storedItems.push(removed);
        notifyEquipmentChanged({ kind: 'load_bike_cargo', item: removed });
        showToast(`Loaded ${formatItemTitle(removed)} into ${curBack.modelName} cargo (${cInfo.usedSlots + 1}/${cInfo.maxSlots})`);
        render();
    };

    const takeStoredPersonalItem = (uid) => {
        const removed = withdrawItemFromStorage(target, uid);
        if (!removed) return;
        equipment.carriedItems.push(removed);
        notifyEquipmentChanged({ kind: 'take_stored_item', item: removed });
        showToast(`Picked up ${formatItemTitle(removed)}`);
        render();
    };

    const render = () => {
        if (!bodyEl) return;
        const storedList = getStorageItems(target);
        const usedKg = Number(getStorageMassKg(target)) || 0;
        const capKg = Number(getStorageCapacityKg(target)) || 0;
        const maxItems = getStorageMaxItems(target);
        const fillPct = capKg > 0 ? Math.min(100, Math.round((usedKg / capKg) * 100)) : 0;

        const curBack = equipment.back;
        const bikeCargo = getHoverbikeFreeCargoSlots(curBack);
        const bikeDeployedHere = Boolean(curBack && bike.deployed && bike.cyl === player.cylinder);
        const loadedCargo = curBack && Array.isArray(curBack.storedItems) ? curBack.storedItems : [];
        const handItems = equipment.carriedItems || [];

        let backSectionHtml = '';
        if (!allowBikes) {
            backSectionHtml =
                `<div class="bg-slate-900/75 rounded-xl p-3 border border-amber-400/35 text-[11px] text-slate-300 space-y-1.5 leading-snug">` +
                    `<div><b class="text-amber-300">Compact Entry Closet (1 Personal Box Max — ${capKg} kg):</b> Hoverbikes are too large for apartment closets.</div>` +
                    `<div class="text-sky-200/90"><b>How to put your Back-slot hoverbike into storage:</b> Walk up to the glowing <b>Storage Terminal</b> inside your leased <b>Orbital Vault</b> (Unit T1-01 / T2-01 / T3-01) or the <b>Workbench</b> inside an <b>Owned House Garage</b>, press <b>[E]</b>, and click <b>Store Bike from Back → Crate</b>.</div>` +
                `</div>`;
        } else if (curBack && curBack.itemType === 'hoverbike') {
            const canStore = !bike.on && loadedCargo.length === 0 && canFitInStorageTarget(target, curBack);
            const storeHint = bike.on
                ? 'Dismount First'
                : loadedCargo.length > 0
                    ? 'Unload Cargo First'
                    : !canFitInStorageTarget(target, curBack)
                        ? 'Storage Full'
                        : 'Store Bike from Back → Crate';

            const deployedNote = bike.deployed && !bike.on
                ? `<div class="text-[10px] text-sky-300 mt-0.5">Currently placed outside — clicking store will auto-pack it straight into a crate here.</div>`
                : `<div class="text-[10px] text-slate-400 mt-0.5">Takes this hoverbike off your back and spawns a physical 3D shipping crate on the floor here.</div>`;

            const cargoRows = loadedCargo.length
                ? `<div class="mt-2.5 pt-2 border-t border-slate-800 space-y-1.5">` +
                    `<div class="flex items-center justify-between text-[10px]">` +
                        `<span class="font-bold uppercase tracking-wider text-amber-300">Loaded Bike Cargo (${loadedCargo.length}/${bikeCargo.maxSlots})</span>` +
                        `<button type="button" data-unload-all class="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/40 text-amber-200 font-bold cursor-pointer transition">Unload All to Crates</button>` +
                    `</div>` +
                    loadedCargo.map(ci =>
                        `<div class="flex items-center justify-between gap-2 bg-slate-950/75 rounded-lg px-2.5 py-1.5 border border-slate-800">` +
                            `<div class="min-w-0">` +
                                `<div class="text-[11px] font-semibold text-amber-100 truncate">${formatItemTitle(ci)}</div>` +
                                `<div class="text-[10px] mono text-slate-400">${formatItemSub(ci)}</div>` +
                            `</div>` +
                            `<button type="button" data-unload-cargo="${ci.uid}" class="px-2 py-1 rounded-lg bg-sky-500/25 hover:bg-sky-500/40 border border-sky-400/45 text-[10px] font-bold text-sky-100 shrink-0 cursor-pointer transition">Unload to Crate</button>` +
                        `</div>`
                    ).join('') +
                  `</div>`
                : (bikeCargo.maxSlots > 0
                    ? `<div class="mt-1.5 text-[10px] text-slate-400">Cargo Mod Ready: <b class="text-amber-300">0 / ${bikeCargo.maxSlots}</b> slots used${bikeDeployedHere ? ' (load stored hoverbikes below to haul them).' : ' — press <b class="text-sky-300">[B]</b> to place your bike down before loading cargo.'}</div>`
                    : '');

            backSectionHtml =
                `<div class="bg-slate-900/85 rounded-xl p-3.5 border border-sky-400/45 space-y-2">` +
                    `<div class="flex flex-wrap items-center justify-between gap-2">` +
                        `<div class="min-w-0">` +
                            `<div class="text-[10px] font-bold uppercase tracking-wider text-sky-300">Equipped on Your Back</div>` +
                            `<div class="text-sm font-bold text-white truncate">${formatItemTitle(curBack)}</div>` +
                            `<div class="text-[10px] mono text-slate-400">${formatItemSub(curBack)}</div>` +
                        `</div>` +
                        `<button type="button" data-store-back ${canStore ? '' : 'disabled'} class="px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 border transition ${
                            canStore
                                ? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white border-amber-300/60 shadow-md shadow-amber-500/20 cursor-pointer'
                                : 'bg-slate-800 text-slate-500 border-slate-700 cursor-not-allowed'
                        }">${storeHint}</button>` +
                    `</div>` +
                    deployedNote +
                    cargoRows +
                `</div>`;
        } else {
            backSectionHtml =
                `<div class="bg-slate-900/60 rounded-xl p-3 border border-dashed border-slate-700 text-[11px] text-slate-400">` +
                    `<b class="text-slate-200">Back Slot Empty</b> — Equip any crated hoverbike below onto your back, or buy a new one at Solstice Galleria Suite 101.` +
                `</div>`;
        }

        let handSectionHtml = '';
        if (handItems.length) {
            handSectionHtml =
                `<div class="bg-slate-900/75 rounded-xl p-3 border border-slate-700/70 space-y-1.5">` +
                    `<div class="text-[10px] font-bold uppercase tracking-wider text-slate-300">Hand-Carried Personal Items (${handItems.length})</div>` +
                    handItems.map(it => {
                        const fits = canFitInStorageTarget(target, it);
                        return (
                            `<div class="flex items-center justify-between gap-2 bg-slate-950/70 rounded-lg px-2.5 py-1.5 border border-slate-800">` +
                                `<div class="min-w-0">` +
                                    `<div class="text-xs font-semibold text-white truncate">${formatItemTitle(it)}</div>` +
                                    `<div class="text-[10px] mono text-slate-400">${formatItemSub(it)}</div>` +
                                `</div>` +
                                `<button type="button" data-store-hand="${it.uid}" ${fits ? '' : 'disabled'} class="px-2.5 py-1 rounded-lg border text-[10px] font-bold shrink-0 transition ${
                                    fits
                                        ? 'bg-sky-500/25 hover:bg-sky-500/40 border-sky-400/45 text-sky-100 cursor-pointer'
                                        : 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed'
                                }">${fits ? 'Store in Box' : 'Full'}</button>` +
                            `</div>`
                        );
                    }).join('') +
                `</div>`;
        }

        let storedBodyHtml = '';
        if (!storedList.length) {
            storedBodyHtml =
                `<div class="text-[11px] text-slate-500 bg-slate-950/55 rounded-lg px-3 py-3 border border-slate-800 text-center">` +
                    (isApt
                        ? `Closet shelf is empty (0 / 1 personal box).`
                        : `No crates stored here yet. Click "Store Bike from Back → Crate" above, unload bike cargo, or deliver new hoverbikes from Solstice Galleria Suite 101!`) +
                `</div>`;
        } else {
            storedBodyHtml = storedList.map(it => {
                const isBike = it.itemType === 'hoverbike';
                const badge = isBike
                    ? '<span class="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-orange-500/20 text-orange-200 border border-orange-400/40">Hoverbike Crate</span>'
                    : '<span class="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-slate-800 text-slate-300 border border-slate-700">Storage Box</span>';

                const actions = [];
                if (isBike && allowBikes) {
                    const swapBlocked = curBack && (bike.on || loadedCargo.length > 0);
                    actions.push(
                        `<button type="button" data-equip-stored="${it.uid}" ${swapBlocked ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg text-[10px] font-bold border transition ${
                            swapBlocked
                                ? 'bg-slate-800 text-slate-500 border-slate-700 cursor-not-allowed'
                                : 'bg-emerald-500/25 hover:bg-emerald-500/40 text-emerald-100 border-emerald-400/45 cursor-pointer'
                        }">${curBack ? 'Swap to Back' : 'Equip to Back'}</button>`
                    );
                    if (bikeCargo.freeSlots > 0) {
                        actions.push(
                            bikeDeployedHere
                                ? `<button type="button" data-load-cargo="${it.uid}" class="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-amber-500/25 hover:bg-amber-500/40 text-amber-100 border border-amber-400/45 cursor-pointer transition">Load to ${curBack.modelName} Cargo</button>`
                                : `<button type="button" disabled class="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-slate-800 text-amber-200/70 border border-slate-700 cursor-not-allowed">Place Bike ([B]) to Load</button>`
                        );
                    }
                } else {
                    actions.push(
                        `<button type="button" data-take-hand="${it.uid}" class="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-emerald-500/25 hover:bg-emerald-500/40 text-emerald-100 border border-emerald-400/45 cursor-pointer transition">Take (Hand Carry)</button>`
                    );
                    if (bikeCargo.freeSlots > 0) {
                        actions.push(
                            bikeDeployedHere
                                ? `<button type="button" data-load-cargo="${it.uid}" class="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-amber-500/25 hover:bg-amber-500/40 text-amber-100 border border-amber-400/45 cursor-pointer transition">Load to Bike Cargo</button>`
                                : `<button type="button" disabled class="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-slate-800 text-amber-200/70 border border-slate-700 cursor-not-allowed">Place Bike ([B]) to Load</button>`
                        );
                    }
                }

                return (
                    `<div class="bg-slate-950/75 rounded-xl p-2.5 border border-slate-800 flex flex-wrap items-center justify-between gap-2">` +
                        `<div class="min-w-0">` +
                            `<div class="flex items-center gap-1.5 flex-wrap">` +
                                `<span class="text-xs font-bold text-white truncate">${formatItemTitle(it)}</span>` +
                                badge +
                            `</div>` +
                            `<div class="text-[10px] mono text-slate-400 mt-0.5">${formatItemSub(it)}</div>` +
                        `</div>` +
                        `<div class="flex items-center gap-1.5 flex-wrap shrink-0">${actions.join('')}</div>` +
                    `</div>`
                );
            }).join('');
        }

        const countLabel = isApt
            ? `PERSONAL BOX: <b class="text-sky-300">${storedList.length} / ${maxItems}</b>`
            : `PHYSICAL CRATES: <b class="text-sky-300">${storedList.length}</b>`;

        bodyEl.innerHTML =
            `<div class="space-y-3 max-h-[68vh] overflow-y-auto pr-1">` +
                `<div class="bg-slate-950/75 rounded-xl p-3 border border-slate-700/70 space-y-1.5">` +
                    `<div class="flex items-center justify-between text-[11px] mono">` +
                        `<span class="text-slate-300">${countLabel}</span>` +
                        `<span class="text-slate-300">MASS: <b class="text-emerald-300">${usedKg.toLocaleString()} / ${capKg.toLocaleString()} kg</b> (${fillPct}%)</span>` +
                    `</div>` +
                    `<div class="w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-800">` +
                        `<div class="h-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all duration-200" style="width:${fillPct}%"></div>` +
                    `</div>` +
                `</div>` +

                backSectionHtml +
                handSectionHtml +

                `<div class="bg-slate-900/75 rounded-xl p-3 border border-slate-700/70 space-y-2">` +
                    `<div class="flex items-center justify-between">` +
                        `<span class="text-[10px] font-bold uppercase tracking-wider text-slate-300">${isApt ? 'Closet Shelf Box' : 'Stored Crates &amp; Boxes'}</span>` +
                        `<span class="text-[10px] text-slate-400">Live 3D Synced</span>` +
                    `</div>` +
                    `<div class="space-y-2">${storedBodyHtml}</div>` +
                `</div>` +
            `</div>`;

        const storeBackBtn = bodyEl.querySelector('[data-store-back]');
        if (storeBackBtn) storeBackBtn.addEventListener('click', storeEquippedBike);

        const unloadAllBtn = bodyEl.querySelector('[data-unload-all]');
        if (unloadAllBtn) unloadAllBtn.addEventListener('click', unloadAllBikeCargo);

        bodyEl.querySelectorAll('[data-unload-cargo]').forEach(btn => {
            btn.addEventListener('click', () => unloadBikeCargoItem(btn.getAttribute('data-unload-cargo')));
        });
        bodyEl.querySelectorAll('[data-store-hand]').forEach(btn => {
            btn.addEventListener('click', () => storeHandItem(btn.getAttribute('data-store-hand')));
        });
        bodyEl.querySelectorAll('[data-equip-stored]').forEach(btn => {
            btn.addEventListener('click', () => equipOrSwapStoredBike(btn.getAttribute('data-equip-stored')));
        });
        bodyEl.querySelectorAll('[data-load-cargo]').forEach(btn => {
            btn.addEventListener('click', () => loadStoredToBikeCargo(btn.getAttribute('data-load-cargo')));
        });
        bodyEl.querySelectorAll('[data-take-hand]').forEach(btn => {
            btn.addEventListener('click', () => takeStoredPersonalItem(btn.getAttribute('data-take-hand')));
        });
    };

    openDevicePanel({
        id: 'storage_transfer',
        title: target.label || 'Physical Crate Storage',
        subtitle: target.subtitle || 'Manage Stored Crates & Boxes',
        widthClass: 'max-w-xl',
        buildBody: (container) => {
            bodyEl = container;
            render();
        },
        onUpdate: () => {}
    });
}