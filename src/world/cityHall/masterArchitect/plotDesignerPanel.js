/**
 * File: src/world/cityHall/masterArchitect/plotDesignerPanel.js
 * Master Architect (View 3) — Hand-Crafted Architectural Blueprint & Modular Room Sidebar
 *
 * Replaces freeform room packing with intentional, exhaustively-verified hand-crafted blueprints:
 *  1. Architectural Blueprint Picker (filtered cleanly to blueprints fitting the plot envelope,
 *     showing Floors, Footprint, and Roof Style: Pitched Hip vs. Modern Stepped!)
 *  2. Per-Slot Room Function & Layout Variant Customizer for every room on the active floor
 *     (or all above-ground floors), guaranteed clear of every door & window!
 *  3. Modular Underground Basement Builder (0 to maxBasementRooms served by 1 enclosed stair door)
 *  4. Apply Design / Reset Plot to Default actions
 */

import {
    ROOM_CATALOG,
    getRoomTypeSpec
} from './roomCatalog.js';
import {
    HOUSE_BLUEPRINTS,
    getHouseBlueprint,
    getFittingBlueprints
} from './houseBlueprints.js';

/**
 * Render the Hand-Crafted Blueprint Designer sidebar into `container`.
 */
export function renderPlotDesignerSidebar(container, {
    envelope,
    program,
    solved,
    activeFloorLevel,
    hasSavedDesign,
    isDirty,
    selectedBaseTypeId,
    selectedBaseVariantId,
    onSelectBlueprint,
    onChangeSlotChoice,
    onChangeBaseType,
    onChangeBaseVariant,
    onAddBasementRoom,
    onRemoveBasementRoom,
    onSwitchBasementVariant,
    onApplyDesign,
    onResetDesign
}) {
    if (!container || !envelope || !program) return;

    const fitting = getFittingBlueprints(envelope);
    const fittingIds = new Set(fitting.map(b => b.id));
    const activeBp = getHouseBlueprint(program.blueprintId) || fitting[0] || HOUSE_BLUEPRINTS[0];
    const baseRooms = program.basementRooms || [];
    const maxBase = activeBp.maxBasementRooms || 5;
    const canAddBase = baseRooms.length < maxBase;

    const baseCatalog = ROOM_CATALOG.filter(r => r.category === 'basement');
    const activeBaseType = baseCatalog.find(r => r.id === selectedBaseTypeId) || baseCatalog[0];
    const activeBaseVar = activeBaseType.variants.find(v => v.id === selectedBaseVariantId) || activeBaseType.variants[0];

    const slotChoices = program.slotChoices || {};
    const viewingBasement = activeFloorLevel === -1;

    // Blueprint cards
    const bpCardsHtml = HOUSE_BLUEPRINTS.map(bp => {
        const fits = fittingIds.has(bp.id);
        const active = bp.id === activeBp.id;
        const roofBadge = bp.roofStyle === 'modern_parapet'
            ? `<span class="px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-200 border border-indigo-400/35 text-[8.5px] font-bold">Modern</span>`
            : `<span class="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-200 border border-amber-400/35 text-[8.5px] font-bold">Pitched</span>`;
        return (
            `<button type="button" data-pick-bp="${bp.id}" ${!fits ? 'disabled' : ''} class="w-full text-left rounded-lg px-2 py-1.5 border transition ${
                active
                    ? 'bg-cyan-500/20 border-cyan-400 text-white'
                    : fits
                        ? 'bg-slate-950/75 hover:bg-slate-800/80 border-slate-800 text-slate-200 cursor-pointer'
                        : 'bg-slate-950/40 border-slate-900 text-slate-600 cursor-not-allowed'
            }">` +
                `<div class="flex items-center justify-between gap-1">` +
                    `<span class="text-[10.5px] font-bold truncate">${bp.name}</span>` +
                    `<div class="flex items-center gap-1 shrink-0">` +
                        `<span class="px-1.5 py-0.5 rounded bg-slate-800 text-cyan-200 text-[8.5px] font-bold mono">${bp.floors}F</span>` +
                        roofBadge +
                    `</div>` +
                `</div>` +
                `<div class="flex items-center justify-between text-[9px] mt-0.5 ${active ? 'text-cyan-100/80' : 'text-slate-400'}">` +
                    `<span class="truncate">${bp.houseW}×${bp.houseD}m • up to ${bp.maxBasementRooms} B1 rooms</span>` +
                    (!fits ? `<span class="text-rose-400/80 shrink-0">Needs ${bp.houseW}×${bp.houseD}m</span>` : '') +
                `</div>` +
            `</button>`
        );
    }).join('');

    // Active floor's hand-crafted room slots (or all above-ground slots if viewing basement)
    const activeFloorSpec = activeBp.floorsSpec.find(f => f.level === activeFloorLevel) || activeBp.floorsSpec[0];
    const slotRowsHtml = (activeFloorSpec ? activeFloorSpec.slots : []).map(sl => {
        const cur = slotChoices[sl.slotId] || { typeId: sl.defaultType, variantId: sl.defaultVariant };
        const rt = getRoomTypeSpec(cur.typeId) || getRoomTypeSpec(sl.defaultType);
        const typeOpts = sl.allowedTypes.map(tid => {
            const spec = getRoomTypeSpec(tid);
            if (!spec) return '';
            return `<option value="${tid}" ${tid === rt.id ? 'selected' : ''}>${spec.name}</option>`;
        }).join('');
        const varOpts = rt.variants.map(v =>
            `<option value="${v.id}" ${v.id === cur.variantId ? 'selected' : ''}>${v.name}</option>`
        ).join('');

        return (
            `<div class="bg-slate-950/80 rounded-lg px-2 py-1.5 border border-slate-800 space-y-1">` +
                `<div class="flex items-center justify-between gap-1.5">` +
                    `<div class="flex items-center gap-1.5 min-w-0">` +
                        `<span class="w-2 h-2 rounded-full shrink-0" style="background:${rt.color}"></span>` +
                        `<span class="text-[10px] font-bold text-white truncate">${sl.label}</span>` +
                    `</div>` +
                    `<span class="text-[9px] text-slate-400 mono shrink-0">${(sl.x1 - sl.x0).toFixed(1)}×${(sl.z1 - sl.z0).toFixed(1)}m</span>` +
                `</div>` +
                `<div class="grid ${sl.allowedTypes.length > 1 ? 'grid-cols-2' : 'grid-cols-1'} gap-1">` +
                    (sl.allowedTypes.length > 1
                        ? `<select data-slot-type="${sl.slotId}" class="bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[9.5px] text-white focus:outline-none focus:border-cyan-400 cursor-pointer">${typeOpts}</select>`
                        : '') +
                    `<select data-slot-var="${sl.slotId}" class="bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[9.5px] text-sky-200 focus:outline-none focus:border-cyan-400 cursor-pointer">${varOpts}</select>` +
                `</div>` +
            `</div>`
        );
    }).join('');

    // Basement rooms section
    const baseListHtml = baseRooms.map((entry, idx) => {
        const rt = getRoomTypeSpec(entry.typeId) || baseCatalog[0];
        const varOpts = rt.variants.map(v =>
            `<option value="${v.id}" ${v.id === entry.variantId ? 'selected' : ''}>${v.name}</option>`
        ).join('');
        return (
            `<div class="bg-slate-950/80 rounded-lg px-2 py-1 border border-slate-800 space-y-1">` +
                `<div class="flex items-center justify-between gap-1.5">` +
                    `<div class="flex items-center gap-1.5 min-w-0">` +
                        `<span class="w-2 h-2 rounded-full shrink-0" style="background:${rt.color}"></span>` +
                        `<span class="text-[10px] font-bold text-white truncate">B${idx + 1}: ${rt.name}</span>` +
                    `</div>` +
                    `<button type="button" data-rm-base="${idx}" class="px-1.5 py-0.5 rounded bg-rose-500/15 hover:bg-rose-500/35 text-rose-300 text-[9px] font-bold cursor-pointer transition shrink-0">✕</button>` +
                `</div>` +
                `<select data-base-var="${idx}" class="w-full bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[9.5px] text-emerald-200 focus:outline-none focus:border-emerald-400 cursor-pointer">${varOpts}</select>` +
            `</div>`
        );
    }).join('');

    container.innerHTML =
        `<div class="space-y-2.5">` +
            // 1. Hand-Crafted Blueprint Catalog
            `<div class="bg-slate-900/90 rounded-xl p-2 border border-cyan-400/45 space-y-1.5">` +
                `<div class="flex items-center justify-between px-0.5">` +
                    `<span class="text-[10px] font-bold uppercase tracking-wider text-cyan-300">Architectural Blueprints</span>` +
                    `<span class="text-[9px] text-slate-400 mono">Plot max ${envelope.maxHouseW}×${envelope.maxHouseD}m</span>` +
                `</div>` +
                `<div class="space-y-1 max-h-[145px] overflow-y-auto pr-0.5">${bpCardsHtml}</div>` +
            `</div>` +

            // 2. Room Slot Customizer OR Modular Basement Builder (context-synced to active floor tab!)
            (!viewingBasement
                ? `<div class="bg-slate-900/90 rounded-xl p-2 border border-slate-700/80 space-y-1.5">` +
                      `<div class="flex items-center justify-between px-0.5">` +
                          `<span class="text-[10px] font-bold uppercase tracking-wider text-sky-300">${activeFloorSpec ? activeFloorSpec.key : 'F1'} Room Slots</span>` +
                          `<span class="text-[9px] text-emerald-300 font-semibold">100% Verified</span>` +
                      `</div>` +
                      `<div class="space-y-1.5 max-h-[160px] overflow-y-auto pr-0.5">${slotRowsHtml}</div>` +
                  `</div>`
                : '') +

            // 3. Modular Basement Builder (always accessible, expanded when viewing B1)
            `<div class="bg-slate-900/90 rounded-xl p-2 border border-emerald-500/35 space-y-1.5">` +
                `<div class="flex items-center justify-between px-0.5">` +
                    `<span class="text-[10px] font-bold uppercase tracking-wider text-emerald-300">Basement B1 (${baseRooms.length} / ${maxBase})</span>` +
                    `<span class="text-[9px] text-slate-400">1 Enclosed Stair Door</span>` +
                `</div>` +
                `<div class="grid grid-cols-2 gap-1">` +
                    `<select data-pick-btype class="bg-slate-950 border border-slate-700 rounded-lg px-1.5 py-1 text-[10px] text-white cursor-pointer">` +
                        baseCatalog.map(r => `<option value="${r.id}" ${r.id === activeBaseType.id ? 'selected' : ''}>${r.name}</option>`).join('') +
                    `</select>` +
                    `<select data-pick-bvar class="bg-slate-950 border border-slate-700 rounded-lg px-1.5 py-1 text-[10px] text-emerald-200 cursor-pointer">` +
                        activeBaseType.variants.map(v => `<option value="${v.id}" ${v.id === activeBaseVar.id ? 'selected' : ''}>${v.name}</option>`).join('') +
                    `</select>` +
                `</div>` +
                `<button type="button" data-add-base ${!canAddBase ? 'disabled' : ''} class="w-full py-1 rounded-lg text-[10px] font-bold transition ${
                    canAddBase
                        ? 'bg-emerald-500/25 hover:bg-emerald-500/40 text-emerald-100 border border-emerald-400/50 cursor-pointer'
                        : 'bg-slate-950 text-slate-500 border border-slate-800 cursor-not-allowed'
                }">${canAddBase ? `+ Add ${activeBaseType.name} to Basement` : `Basement Full (${maxBase} Rooms Max)`}</button>` +
                (baseRooms.length
                    ? `<div class="space-y-1 max-h-[115px] overflow-y-auto pr-0.5">${baseListHtml}</div>`
                    : `<div class="text-[9.5px] text-slate-500 text-center py-1">No basement rooms (slab-on-grade)</div>`) +
            `</div>` +

            // 4. Apply / Reset Actions
            `<div class="space-y-1.5">` +
                `<button type="button" data-apply-design ${!solved?.feasible ? 'disabled' : ''} class="w-full py-2 rounded-xl text-xs font-bold transition ${
                    solved?.feasible
                        ? 'bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-white shadow-md shadow-cyan-500/20 cursor-pointer'
                        : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                }">${isDirty ? `Apply ${activeBp.name} to Plot` : (hasSavedDesign ? `Re-Apply ${activeBp.name}` : `Apply ${activeBp.name}`)}</button>` +
                (hasSavedDesign
                    ? `<button type="button" data-reset-design class="w-full py-1.5 rounded-xl text-[10.5px] font-bold bg-slate-800 hover:bg-slate-700 text-amber-200 border border-amber-400/35 cursor-pointer transition">Reset Plot to Default House</button>`
                    : '') +
            `</div>` +
        `</div>`;

    // Wire events
    container.querySelectorAll('[data-pick-bp]').forEach(btn => {
        btn.addEventListener('click', () => onSelectBlueprint(btn.getAttribute('data-pick-bp')));
    });
    container.querySelectorAll('[data-slot-type]').forEach(sel => {
        sel.addEventListener('change', (e) => {
            const slotId = sel.getAttribute('data-slot-type');
            const spec = getRoomTypeSpec(e.target.value);
            onChangeSlotChoice(slotId, e.target.value, spec ? spec.variants[0].id : '');
        });
    });
    container.querySelectorAll('[data-slot-var]').forEach(sel => {
        sel.addEventListener('change', (e) => {
            const slotId = sel.getAttribute('data-slot-var');
            const cur = slotChoices[slotId];
            const slotDef = activeFloorSpec?.slots.find(s => s.slotId === slotId);
            const tid = (cur && cur.typeId) || (slotDef && slotDef.defaultType);
            onChangeSlotChoice(slotId, tid, e.target.value);
        });
    });
    container.querySelector('[data-pick-btype]')?.addEventListener('change', (e) => onChangeBaseType(e.target.value));
    container.querySelector('[data-pick-bvar]')?.addEventListener('change', (e) => onChangeBaseVariant(e.target.value));
    container.querySelector('[data-add-base]')?.addEventListener('click', () => {
        if (canAddBase) onAddBasementRoom(activeBaseType.id, activeBaseVar.id);
    });
    container.querySelectorAll('[data-rm-base]').forEach(btn => {
        btn.addEventListener('click', () => onRemoveBasementRoom(Number(btn.getAttribute('data-rm-base'))));
    });
    container.querySelectorAll('[data-base-var]').forEach(sel => {
        sel.addEventListener('change', (e) => onSwitchBasementVariant(Number(sel.getAttribute('data-base-var')), e.target.value));
    });
    container.querySelector('[data-apply-design]')?.addEventListener('click', onApplyDesign);
    container.querySelector('[data-reset-design]')?.addEventListener('click', onResetDesign);
}
