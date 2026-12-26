/**
 * File: src/world/shuttle/shuttleUI.js
 * Inter-Cylinder Shuttle Terminal Dispatch Console, Cargo Hold Manager & Passenger HUD
 *
 * Displays:
 *  - Live timetable for both shuttles serving this End-Cap Corridor (interval countdowns,
 *    dual-rail bridge arm progress for Outbound A→B vs. Inbound B→A tracks)
 *  - Pressurized Cargo Hold load/unload interface (Back-slot hoverbike + hand-carried items)
 *  - One-click Boarding button whenever a shuttle is docked at this terminal
 *  - Sleek bottom-center In-Transit Passenger HUD while riding across the 60 km connecting arm
 */

import { equipment, bike, shuttleRide } from '../../state.js';
import { openDevicePanel, closeDevicePanel } from '../../ui/cursorMode.js';
import { showToast } from '../../ui/hud.js';
import { computeHoverbikeStats, forceStowBike, applyStowedBatteryRecharge } from '../../vehicles/hoverbike.js';
import { initPlayerEquipment, notifyEquipmentChanged } from '../../player/equipment.js';

let passengerHudEl = null;

function formatItemLabel(it) {
    if (!it) return 'Item';
    return it.itemType === 'hoverbike' ? `${it.makeName} — ${it.modelName}` : (it.name || it.uid);
}

function phaseBadge(phase, fromCyl, toCyl) {
    if (phase === 'DOCKED') {
        return '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/25 text-emerald-200 border border-emerald-400/50">DOCKED • BOARDING</span>';
    }
    if (phase === 'LATCHING') {
        return '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/25 text-amber-200 border border-amber-400/50">LATCHING TO ARM</span>';
    }
    if (phase === 'DELATCHING') {
        return '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/25 text-cyan-200 border border-cyan-400/50">DOCKING AT CYL ' + toCyl + '</span>';
    }
    return `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/25 text-sky-200 border border-sky-400/50">ON ARM (${fromCyl}→${toCyl})</span>`;
}

/**
 * Open the interactive End-Cap Shuttle Terminal Console for `station`.
 */
export function openShuttleConsoleUI(station, api) {
    if (!station || !api) return;
    initPlayerEquipment();
    let bodyEl = null;
    let lastSyncMs = 0;

    const getDockedHere = () => {
        const list = api.getCorridorShuttles(station.endKey);
        return list.find(s => s.phase === 'DOCKED' && s.currentCyl === station.cyl) || null;
    };

    const loadBackBikeToShuttle = (sh) => {
        if (!sh || sh.phase !== 'DOCKED' || sh.currentCyl !== station.cyl) {
            showToast('Shuttle has already departed the dock!');
            return;
        }
        const cur = equipment.back;
        if (!cur) return;
        if (bike.on) {
            showToast('Dismount your hoverbike before loading it into the shuttle hold');
            return;
        }
        if (sh.cargoItems.length >= sh.maxCargoSlots) {
            showToast('Shuttle cargo hold is full!');
            return;
        }
        forceStowBike(true);
        equipment.back = null;
        sh.cargoItems.push(cur);
        api.syncCargo(sh);
        notifyEquipmentChanged({ kind: 'shuttle_load_bike', item: cur });
        showToast(`Loaded ${formatItemLabel(cur)} into Shuttle ${sh.code} Cargo Hold`);
        renderFull();
    };

    const unloadCargoItem = (sh, uid) => {
        if (!sh || sh.phase !== 'DOCKED' || sh.currentCyl !== station.cyl) {
            showToast('Wait until the shuttle is docked here to unload cargo');
            return;
        }
        const idx = sh.cargoItems.findIndex(it => it && it.uid === uid);
        if (idx < 0) return;
        const item = sh.cargoItems[idx];

        if (item.itemType === 'hoverbike') {
            if (equipment.back) {
                showToast('Your Back slot is full — store or load your current bike first!');
                return;
            }
            sh.cargoItems.splice(idx, 1);
            equipment.back = item;
            applyStowedBatteryRecharge(item);
            api.syncCargo(sh);
            notifyEquipmentChanged({ kind: 'shuttle_unload_bike', item });
            showToast(`Unloaded & equipped ${formatItemLabel(item)} from Shuttle ${sh.code}`);
        } else {
            sh.cargoItems.splice(idx, 1);
            equipment.carriedItems.push(item);
            api.syncCargo(sh);
            notifyEquipmentChanged({ kind: 'shuttle_unload_item', item });
            showToast(`Unloaded ${formatItemLabel(item)} from Shuttle ${sh.code}`);
        }
        renderFull();
    };

    const loadHandItem = (sh, uid) => {
        if (!sh || sh.phase !== 'DOCKED' || sh.currentCyl !== station.cyl) return;
        const idx = equipment.carriedItems.findIndex(it => it && it.uid === uid);
        if (idx < 0) return;
        if (sh.cargoItems.length >= sh.maxCargoSlots) {
            showToast('Shuttle cargo hold is full!');
            return;
        }
        const [item] = equipment.carriedItems.splice(idx, 1);
        sh.cargoItems.push(item);
        api.syncCargo(sh);
        notifyEquipmentChanged({ kind: 'shuttle_load_item', item });
        showToast(`Loaded ${formatItemLabel(item)} into Shuttle ${sh.code} Cargo Hold`);
        renderFull();
    };

    const renderFull = () => {
        if (!bodyEl) return;
        const shuttles = api.getCorridorShuttles(station.endKey);
        const docked = getDockedHere();
        const otherCyl = station.cyl === 'A' ? 'B' : 'A';
        const endLabel = station.endSign > 0 ? 'North Connecting Arm (+Z)' : 'South Connecting Arm (-Z)';
        const armDeg = typeof api.getArmApproachDeg === 'function' ? api.getArmApproachDeg() : 0;

        // 1. Live Dual-Side Connecting Arm Visualizer (+Y Side = A→B Cyan, -Y Side = B→A Amber)
        const trackDots = shuttles.map(sh => {
            const pct = Math.max(4, Math.min(96, Math.round(sh.armFraction * 100)));
            const isOutAB = sh.railSide > 0;
            const topCls = isOutAB ? 'top-1.5 bg-sky-400' : 'bottom-1.5 bg-amber-400';
            return `<div class="absolute ${topCls} -translate-x-1/2 px-1.5 py-0.5 rounded text-[9px] font-extrabold text-slate-950 shadow" style="left:${pct}%">${sh.code}</div>`;
        }).join('');

        const armHtml =
            `<div class="bg-slate-950/80 rounded-xl p-3 border border-cyan-500/35 space-y-1.5">` +
                `<div class="flex flex-wrap items-center justify-between gap-1 text-[10px] mono text-slate-400">` +
                    `<span class="font-bold text-cyan-200">${endLabel} — Arm Clock: <b class="text-emerald-300">${armDeg}°</b> to Dock</span>` +
                    `<span>+Y Side: A→B &bull; -Y Side: B→A</span>` +
                `</div>` +
                `<div class="relative h-14 rounded-lg bg-slate-900 border border-slate-700/80 overflow-hidden">` +
                    `<div class="absolute inset-x-3 top-4 h-0.5 bg-sky-500/40"></div>` +
                    `<div class="absolute inset-x-3 bottom-4 h-0.5 bg-amber-500/40"></div>` +
                    `<div class="absolute left-1.5 top-1/2 -translate-y-1/2 text-[9px] font-bold text-sky-300 mono">CYL A</div>` +
                    `<div class="absolute right-1.5 top-1/2 -translate-y-1/2 text-[9px] font-bold text-amber-300 mono">CYL B</div>` +
                    trackDots +
                `</div>` +
            `</div>`;

        // 2. Schedule Cards for both shuttles serving this corridor
        const cardsHtml = shuttles.map(sh => {
            const isHere = sh.phase === 'DOCKED' && sh.currentCyl === station.cyl;
            const cargoKg = sh.cargoItems.reduce((sum, it) => sum + (Number(it?.massKg) || 0), 0);
            const etaText = sh.phase === 'DOCKED'
                ? `Launching on Arm pass (Cyl ${sh.currentCyl} → Cyl ${sh.destCyl}) in ${Math.ceil(sh.phaseRemainSec)}s`
                : `Arriving at Cyl ${sh.destCyl} with Arm in ${Math.ceil(sh.arrivalRemainSec)}s`;

            return (
                `<div class="bg-slate-900/85 rounded-xl p-3 border ${isHere ? 'border-emerald-400/55' : 'border-slate-700/70'} space-y-2">` +
                    `<div class="flex items-center justify-between gap-2">` +
                        `<div>` +
                            `<div class="text-xs font-bold text-white">Shuttle ${sh.code} <span class="text-[10px] text-slate-400 font-normal">(${sh.fromCyl} ↔ ${sh.toCyl})</span></div>` +
                            `<div class="text-[11px] text-slate-300 mt-0.5">${etaText}</div>` +
                        `</div>` +
                        phaseBadge(sh.phase, sh.fromCyl, sh.toCyl) +
                    `</div>` +
                    `<div class="flex items-center justify-between text-[10px] mono text-slate-400">` +
                        `<span>CARGO HOLD: <b class="text-sky-200">${sh.cargoItems.length}/${sh.maxCargoSlots}</b> (${Math.round(cargoKg)} kg)</span>` +
                        `<span>ARM SIDE: <b class="${sh.railSide > 0 ? 'text-sky-300' : 'text-amber-300'}">${sh.railSide > 0 ? '+Y Side (A→B)' : '-Y Side (B→A)'}</b></span>` +
                    `</div>` +
                    (isHere
                        ? `<button type="button" data-board-sh="${sh.id}" class="w-full py-2 rounded-lg text-xs font-bold bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-white shadow cursor-pointer transition">Board Shuttle ${sh.code} → Cylinder ${otherCyl} (Departs in ${Math.ceil(sh.phaseRemainSec)}s)</button>`
                        : `<div class="text-[10px] text-slate-500 italic text-center py-0.5">Currently ${sh.phase === 'DOCKED' ? `docked at Cylinder ${sh.currentCyl}` : 'crossing the connecting arm'}</div>`) +
                `</div>`
            );
        }).join('');

        // 3. Docked Shuttle Cargo Hold Loading / Unloading Bay
        let cargoHtml = '';
        if (docked) {
            const curBack = equipment.back;
            const loadBackBtn = curBack
                ? `<button type="button" data-load-back class="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-sky-500/25 hover:bg-sky-500/40 text-sky-100 border border-sky-400/45 cursor-pointer transition">Load ${formatItemLabel(curBack)} to Hold</button>`
                : '';

            const handRows = (equipment.carriedItems || []).map(it =>
                `<button type="button" data-load-hand="${it.uid}" class="px-2 py-1 rounded-lg text-[10px] font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 cursor-pointer transition">+ Load ${formatItemLabel(it)}</button>`
            ).join('');

            const holdRows = docked.cargoItems.length
                ? docked.cargoItems.map(it =>
                    `<div class="flex items-center justify-between gap-2 bg-slate-950/75 rounded-lg px-2.5 py-1.5 border border-slate-800">` +
                        `<span class="text-xs font-semibold text-white truncate">${formatItemLabel(it)} <span class="text-[10px] mono text-slate-400">(${it.massKg || 0} kg)</span></span>` +
                        `<button type="button" data-unload-uid="${it.uid}" class="px-2 py-1 rounded-lg text-[10px] font-bold bg-amber-500/25 hover:bg-amber-500/40 text-amber-100 border border-amber-400/45 cursor-pointer transition">Unload</button>` +
                    `</div>`
                ).join('')
                : `<div class="text-[10px] text-slate-500 text-center py-2">Cargo Hold empty (up to ${docked.maxCargoSlots} crates / 2,500 kg). Your equipped Back-slot hoverbike also travels safely aboard with you!</div>`;

            cargoHtml =
                `<div class="bg-slate-900/75 rounded-xl p-3 border border-slate-700/70 space-y-2">` +
                    `<div class="flex flex-wrap items-center justify-between gap-2">` +
                        `<span class="text-[10px] font-bold uppercase tracking-wider text-amber-300">Shuttle ${docked.code} Pressurized Cargo Hold</span>` +
                        `<div class="flex flex-wrap items-center gap-1.5">${loadBackBtn}${handRows}</div>` +
                    `</div>` +
                    `<div class="space-y-1.5">${holdRows}</div>` +
                `</div>`;
        } else {
            cargoHtml =
                `<div class="bg-slate-950/60 rounded-xl p-2.5 border border-slate-800 text-[11px] text-slate-400 text-center">` +
                `No shuttle currently docked at Cylinder ${station.cyl} ${station.endSign > 0 ? 'North' : 'South'} Terminal — watch the live arm tracker above for the next arrival!` +
                `</div>`;
        }

        bodyEl.innerHTML =
            `<div class="space-y-3">` +
                armHtml +
                `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">${cardsHtml}</div>` +
                cargoHtml +
            `</div>`;

        bodyEl.querySelectorAll('[data-board-sh]').forEach(btn => {
            btn.addEventListener('click', () => {
                const shId = btn.getAttribute('data-board-sh');
                closeDevicePanel(true);
                api.boardShuttle(shId, station);
            });
        });
        const lbBtn = bodyEl.querySelector('[data-load-back]');
        if (lbBtn && docked) lbBtn.addEventListener('click', () => loadBackBikeToShuttle(docked));

        bodyEl.querySelectorAll('[data-load-hand]').forEach(btn => {
            btn.addEventListener('click', () => docked && loadHandItem(docked, btn.getAttribute('data-load-hand')));
        });
        bodyEl.querySelectorAll('[data-unload-uid]').forEach(btn => {
            btn.addEventListener('click', () => docked && unloadCargoItem(docked, btn.getAttribute('data-unload-uid')));
        });
    };

    openDevicePanel({
        id: 'shuttle_terminal_console',
        title: station.name,
        subtitle: `Inter-Cylinder Arm Transfer Terminal • Paired with Cylinder ${station.cyl === 'A' ? 'B' : 'A'}`,
        widthClass: 'max-w-2xl',
        buildBody: (container) => {
            bodyEl = container;
            renderFull();
        },
        onUpdate: () => {
            const now = performance.now();
            if (now - lastSyncMs > 350) {
                lastSyncMs = now;
                renderFull();
            }
        },
        onClose: () => {
            bodyEl = null;
        }
    });
}

/**
 * Ensure and update the floating In-Transit Passenger HUD while riding an Inter-Cylinder Shuttle.
 */
export function updateShuttlePassengerHud(shuttle) {
    if (!shuttleRide.active || !shuttle) {
        if (passengerHudEl) passengerHudEl.classList.add('hidden');
        return;
    }

    if (!passengerHudEl) {
        passengerHudEl = document.createElement('div');
        passengerHudEl.id = 'shuttle-passenger-hud';
        passengerHudEl.className =
            'fixed bottom-5 left-1/2 -translate-x-1/2 z-20 w-[92vw] max-w-xl pointer-events-none';
        passengerHudEl.innerHTML = `
            <div class="hud-panel rounded-2xl p-3 sm:p-4 border border-cyan-400/45">
                <div class="flex items-center justify-between gap-2 mb-1.5">
                    <div class="flex items-center gap-2 min-w-0">
                        <span class="w-2.5 h-2.5 rounded-full bg-cyan-400 shrink-0 animate-pulse"></span>
                        <span id="sh-hud-title" class="text-xs font-bold uppercase tracking-wider text-cyan-200 truncate">Inter-Cylinder Shuttle</span>
                    </div>
                    <span id="sh-hud-phase" class="mono text-[11px] font-bold text-emerald-300 shrink-0">BOARDING</span>
                </div>
                <div class="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mb-2">
                    <div id="sh-hud-bar" class="h-full bg-gradient-to-r from-cyan-400 to-amber-400 transition-all duration-100" style="width:0%"></div>
                </div>
                <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] mono">
                    <span id="sh-hud-info" class="text-slate-200">Standby...</span>
                    <span class="text-[10px] text-slate-400">
                        <span class="text-cyan-300">[T]</span> Cabin / Arm Cam &bull;
                        <span class="text-cyan-300">[E]</span> Disembark (When Docked)
                    </span>
                </div>
            </div>
        `;
        document.body.appendChild(passengerHudEl);
    }

    passengerHudEl.classList.remove('hidden');
    const titleEl = passengerHudEl.querySelector('#sh-hud-title');
    const phaseEl = passengerHudEl.querySelector('#sh-hud-phase');
    const barEl = passengerHudEl.querySelector('#sh-hud-bar');
    const infoEl = passengerHudEl.querySelector('#sh-hud-info');

    if (titleEl) {
        titleEl.textContent = `Shuttle ${shuttle.code} • Cyl ${shuttle.fromCyl} → Cyl ${shuttle.destCyl}`;
    }

    let pct = 0;
    let phaseLabel = 'DOCKED';
    let infoText = '';

    if (shuttle.phase === 'DOCKED') {
        phaseLabel = `ARM PASS IN ${Math.ceil(shuttle.phaseRemainSec)}s`;
        pct = 0;
        infoText = `Horizontal Station Dock (Cyl ${shuttle.currentCyl}) • Cargo: ${shuttle.cargoItems.length}/${shuttle.maxCargoSlots}`;
    } else if (shuttle.phase === 'LATCHING') {
        phaseLabel = 'DOWN & OUT TO PASSING ARM';
        pct = Math.round(shuttle.phaseProgress * 12);
        infoText = `Rolling down Output Rail → latching onto ${shuttle.railSide > 0 ? '+Y Side (A→B)' : '-Y Side (B→A)'} of Arm...`;
    } else if (shuttle.phase === 'TRANSIT') {
        phaseLabel = 'RIDING ARM SIDE RAIL';
        pct = Math.round(12 + shuttle.phaseProgress * 76);
        const kmDone = (shuttle.phaseProgress * 51.9).toFixed(1);
        infoText = `${kmDone} / 51.9 km (${shuttle.railSide > 0 ? '+Y Side' : '-Y Side'}) • ETA Cyl ${shuttle.destCyl}: ${Math.ceil(shuttle.arrivalRemainSec)}s`;
    } else {
        phaseLabel = `H-RAIL DOCKING (CYL ${shuttle.destCyl})`;
        pct = Math.round(88 + shuttle.phaseProgress * 12);
        infoText = `Switching Input Rail → Horizontal Boarding Dock at Cyl ${shuttle.destCyl}...`;
    }

    if (phaseEl) phaseEl.textContent = phaseLabel;
    if (barEl) barEl.style.width = `${pct}%`;
    if (infoEl) infoEl.textContent = infoText;
}