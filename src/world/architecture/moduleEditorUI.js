/**
 * File: src/world/architecture/moduleEditorUI.js
 * Live In-World Module Editors for Overwalk Residential Blocks:
 *  1. `openModuleEditorUI()` — Top-right menu button shown ONLY when cleanly inside a Room/Space
 *     module; offers compatible modules for that specific room slot (e.g. Restroom, Bedroom, Garage)
 *     or `None`.
 *  2. `openHouseMailboxEditorUI(bldg, houseKey)` — Triggered diegetically from each house lot's
 *     front Mailbox (`Lot N2` / `Lot S2`); shares one unified house catalog with:
 *       - Main button: `Overwalk 2-Story Detached Estate`
 *       - Smaller companion button right beside it: `Mirrored`
 *       - Below on the same list: `None`
 */

import { openDevicePanel } from '../../ui/cursorMode.js';
import { showToast } from '../../ui/hud.js';
import { getHouseRoomModulesForSlot } from './houseRoomModules/registry.js';
import { OVERWALK_HOUSE_MODULE_IDS } from './houseModules/overwalkHouseModules.js';
import { getActiveModuleContext, updateModuleExplorer } from './moduleExplorer.js';
import { getLoadedPool, unloadEntry, loadEntry } from '../interiors/runtime/pool.js';

const SLOT_TITLES = Object.freeze({
    garage_bay:      'Under-House Garage Bay',
    front_porch:     'Covered Front Porch',
    living_room:     'Living Room',
    kitchen_dining:  'Kitchen & Dining',
    home_office:     'Home Office / Study',
    garage_mudroom:  'Garage Mudroom',
    half_bath:       'Floor 1 Restroom (Half-Bath)',
    f2_reading_nook: 'Floor 2 Reading Nook',
    f2_full_bath:    'Floor 2 Restroom (Full Bath)',
    master_suite:    'Master Bedroom Suite',
    bedroom_2:       'Bedroom 2',
    bedroom_3:       'Bedroom 3',
    bedroom_4:       'Bedroom 4'
});

/**
 * Shared house-catalog rows displayed on EVERY house lot mailbox (`N2` and `S2` share the same list!).
 */
export const HOUSE_MAILBOX_CATALOG = Object.freeze([
    Object.freeze({
        label: 'Overwalk 2-Story Detached Estate',
        desc: '18.0 × 14.0 m • 2 stories + 13 internal room modules + under-house garage',
        standardId: OVERWALK_HOUSE_MODULE_IDS.CLASSIC,
        mirroredId: OVERWALK_HOUSE_MODULE_IDS.CLASSIC_MIRRORED
    })
]);

/**
 * Build the exact list of valid choices (`[{ id, label, desc }]`) for a room module volume.
 */
export function getModuleOptionsForVolume(vol) {
    if (!vol || vol.tier !== 'room') return [];
    const options = [];
    const compatible = getHouseRoomModulesForSlot(vol.slotId);
    for (let i = 0; i < compatible.length; i++) {
        const m = compatible[i];
        options.push({
            id: m.id,
            label: m.label || m.id,
            desc: 'Loads this room module’s windows, floor finish, swinging door & typed items.'
        });
    }
    options.push({
        id: null,
        label: 'None',
        desc: 'Leaves this room space empty (blank solid exterior walls, bare slab, no door, no items).'
    });
    return options;
}

function reloadBuildingLive(bldg) {
    if (!bldg || !bldg._key) return false;
    const pool = getLoadedPool();
    const entry = pool.get(bldg._key);
    if (!entry) return false;
    unloadEntry(entry);
    loadEntry(bldg, { forceFull: true });
    updateModuleExplorer();
    return true;
}

/**
 * Apply a room module selection live in place on a loaded Overwalk City block (works for ALL 6 lots!).
 */
export function applyModuleSelectionLive(ctx, targetVol, chosenId) {
    if (!ctx || !targetVol || targetVol.tier !== 'room') return false;
    if (ctx.mode === 'world' && ctx.entry && ctx.entry.target) {
        const target = ctx.entry.target;
        const opts = target.overwalkOpts ? { ...target.overwalkOpts } : {};
        const houseKey = targetVol.houseKey || 'houseN2';
        const allRoomMaps = opts.houseRoomModules ? { ...opts.houseRoomModules } : {};
        allRoomMaps[houseKey] = { ...(allRoomMaps[houseKey] || {}), [targetVol.slotId]: chosenId };
        opts.houseRoomModules = allRoomMaps;
        target.overwalkOpts = opts;
        return reloadBuildingLive(target);
    }
    return false;
}

/**
 * Apply a house module selection (`classic`, `mirrored`, or `null`) live via ANY lot's Mailbox (`N1..S3`)!
 */
export function applyHouseMailboxSelectionLive(bldg, houseKey, chosenHouseModuleId) {
    if (!bldg || !houseKey) return false;
    const opts = bldg.overwalkOpts ? { ...bldg.overwalkOpts } : {};
    opts.houseModuleIds = { ...(opts.houseModuleIds || {}), [houseKey]: chosenHouseModuleId };
    bldg.overwalkOpts = opts;
    return reloadBuildingLive(bldg);
}

/**
 * Resolve the currently active house module ID on `bldg` for any lot `houseKey` (`houseN1..houseS3`).
 */
export function getActiveHouseModuleIdForLot(bldg, houseKey) {
    const opts = (bldg && bldg.overwalkOpts) || {};
    if (opts.houseModuleIds && Object.prototype.hasOwnProperty.call(opts.houseModuleIds, houseKey)) {
        return opts.houseModuleIds[houseKey];
    }
    const legacyKey = `${houseKey}ModuleId`;
    if (Object.prototype.hasOwnProperty.call(opts, legacyKey)) {
        return opts[legacyKey];
    }
    return houseKey.startsWith('houseS')
        ? OVERWALK_HOUSE_MODULE_IDS.CLASSIC_MIRRORED
        : OVERWALK_HOUSE_MODULE_IDS.CLASSIC;
}

/**
 * Open the live "Edit Module" modal strictly for the Room/Space module the player is inside.
 */
export function openModuleEditorUI() {
    const initialCtx = getActiveModuleContext();
    if (!initialCtx || !initialCtx.activeRoom) {
        showToast('Step fully inside a room module to edit it (use the front Mailbox for house modules).');
        return;
    }

    const initialVol = initialCtx.activeRoom;
    const slotTitle = SLOT_TITLES[initialVol.slotId] || initialVol.slotId;

    openDevicePanel({
        id: 'module_editor_panel',
        title: `Edit Module • ${slotTitle}`,
        subtitle: `Slot: ${initialVol.slotId} (${initialVol.houseKey}) — Choose a compatible module or None`,
        widthClass: 'max-w-lg',
        buildBody: (container) => {
            const render = () => {
                const liveCtx = getActiveModuleContext() || initialCtx;
                const liveVol = liveCtx.activeRoom || initialVol;
                const activeId = liveVol.isEmpty ? null : liveVol.moduleId;
                const options = getModuleOptionsForVolume(liveVol);

                container.innerHTML = '';
                const list = document.createElement('div');
                list.className = 'space-y-2.5';

                for (let i = 0; i < options.length; i++) {
                    const opt = options[i];
                    const isSelected = activeId === opt.id;
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className =
                        'w-full text-left rounded-xl p-3.5 border transition cursor-pointer flex items-center justify-between gap-3 ' +
                        (isSelected
                            ? 'bg-sky-500/20 border-sky-400/70 text-white'
                            : 'bg-slate-900/80 border-slate-700/70 text-slate-200 hover:bg-slate-800/90 hover:border-slate-500');

                    btn.innerHTML =
                        `<div class="min-w-0">` +
                            `<div class="text-sm font-bold ${isSelected ? 'text-sky-200' : 'text-white'}">${opt.label}</div>` +
                            `<div class="text-[11px] text-slate-400 mt-0.5">${opt.desc}</div>` +
                        `</div>` +
                        `<span class="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ` +
                            (isSelected
                                ? 'bg-sky-400/25 text-sky-200 border border-sky-400/50'
                                : 'bg-slate-800 text-slate-400 border border-slate-700') +
                        `">${isSelected ? 'Active' : 'Select'}</span>`;

                    btn.addEventListener('click', () => {
                        const freshCtx = getActiveModuleContext() || liveCtx;
                        const freshVol = freshCtx.activeRoom || liveVol;
                        const ok = applyModuleSelectionLive(freshCtx, freshVol, opt.id);
                        if (ok) {
                            showToast(`${slotTitle}: ${opt.label}`);
                            render();
                        } else {
                            showToast('Live room module editing is available inside Overwalk City houses.');
                        }
                    });
                    list.appendChild(btn);
                }

                container.appendChild(list);
            };
            render();
        }
    });
}

/**
 * Open the diegetic House Mailbox selector for `houseKey` (`houseN2` or `houseS2`).
 * Shared list layout:
 *  - Row 1: Main wide house button + smaller companion `Mirrored` button beside it
 *  - Row 2: Full-width `None` button below on the same list
 */
export function openHouseMailboxEditorUI(bldg, houseKey = 'houseN2') {
    const lotLabel = 'Lot ' + String(houseKey || 'houseN2').replace(/^house/, '');

    openDevicePanel({
        id: `house_mailbox_${houseKey}`,
        title: `${lotLabel} Mailbox • Select House Module`,
        subtitle: 'Choose a house module, its mirrored variant, or None (empty lot)',
        widthClass: 'max-w-lg',
        buildBody: (container) => {
            const render = () => {
                const activeId = getActiveHouseModuleIdForLot(bldg, houseKey);
                container.innerHTML = '';

                const list = document.createElement('div');
                list.className = 'space-y-2.5';

                // Shared house catalog rows: [Main House Button] + [Smaller Mirrored Button]
                for (let i = 0; i < HOUSE_MAILBOX_CATALOG.length; i++) {
                    const item = HOUSE_MAILBOX_CATALOG[i];
                    const isStd = activeId === item.standardId;
                    const isMir = activeId === item.mirroredId;

                    const row = document.createElement('div');
                    row.className = 'flex items-stretch gap-2';

                    const mainBtn = document.createElement('button');
                    mainBtn.type = 'button';
                    mainBtn.className =
                        'flex-1 min-w-0 text-left rounded-xl p-3.5 border transition cursor-pointer flex items-center justify-between gap-2 ' +
                        (isStd
                            ? 'bg-sky-500/20 border-sky-400/70 text-white'
                            : 'bg-slate-900/80 border-slate-700/70 text-slate-200 hover:bg-slate-800/90 hover:border-slate-500');
                    mainBtn.innerHTML =
                        `<div class="min-w-0">` +
                            `<div class="text-sm font-bold ${isStd ? 'text-sky-200' : 'text-white'}">${item.label}</div>` +
                            `<div class="text-[11px] text-slate-400 mt-0.5">${item.desc}</div>` +
                        `</div>` +
                        (isStd
                            ? `<span class="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-sky-400/25 text-sky-200 border border-sky-400/50">Active</span>`
                            : '');
                    mainBtn.addEventListener('click', () => {
                        if (applyHouseMailboxSelectionLive(bldg, houseKey, item.standardId)) {
                            showToast(`${lotLabel}: ${item.label}`);
                            render();
                        }
                    });

                    const mirBtn = document.createElement('button');
                    mirBtn.type = 'button';
                    mirBtn.className =
                        'w-28 shrink-0 rounded-xl px-2.5 py-2 border transition cursor-pointer flex flex-col items-center justify-center gap-0.5 text-center ' +
                        (isMir
                            ? 'bg-amber-500/20 border-amber-400/75 text-amber-200'
                            : 'bg-slate-900/80 border-slate-700/70 text-slate-300 hover:bg-slate-800/90 hover:border-slate-500');
                    mirBtn.innerHTML =
                        `<span class="text-xs font-bold">⇄ Mirrored</span>` +
                        `<span class="text-[10px] ${isMir ? 'text-amber-300' : 'text-slate-400'}">${isMir ? 'Active' : 'Flip'}</span>`;
                    mirBtn.addEventListener('click', () => {
                        if (applyHouseMailboxSelectionLive(bldg, houseKey, item.mirroredId)) {
                            showToast(`${lotLabel}: ${item.label} (Mirrored)`);
                            render();
                        }
                    });

                    row.appendChild(mainBtn);
                    row.appendChild(mirBtn);
                    list.appendChild(row);
                }

                // Bottom option on the same list: None (Empty House Lot)
                const isNone = activeId === null;
                const noneBtn = document.createElement('button');
                noneBtn.type = 'button';
                noneBtn.className =
                    'w-full text-left rounded-xl p-3.5 border transition cursor-pointer flex items-center justify-between gap-3 ' +
                    (isNone
                        ? 'bg-sky-500/20 border-sky-400/70 text-white'
                        : 'bg-slate-900/80 border-slate-700/70 text-slate-200 hover:bg-slate-800/90 hover:border-slate-500');
                noneBtn.innerHTML =
                    `<div class="min-w-0">` +
                        `<div class="text-sm font-bold ${isNone ? 'text-sky-200' : 'text-white'}">None</div>` +
                        `<div class="text-[11px] text-slate-400 mt-0.5">Clears this house lot (the front mailbox stays here so you can place a house back anytime).</div>` +
                    `</div>` +
                    `<span class="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ` +
                        (isNone
                            ? 'bg-sky-400/25 text-sky-200 border border-sky-400/50'
                            : 'bg-slate-800 text-slate-400 border border-slate-700') +
                    `">${isNone ? 'Active' : 'Select'}</span>`;
                noneBtn.addEventListener('click', () => {
                    if (applyHouseMailboxSelectionLive(bldg, houseKey, null)) {
                        showToast(`${lotLabel}: Cleared (None)`);
                        render();
                    }
                });

                list.appendChild(noneBtn);
                container.appendChild(list);
            };
            render();
        }
    });
}
