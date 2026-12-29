/**
 * File: src/world/cityHall/masterArchitect/plotBlueprintUI.js
 * On-Plot Master Architect — Hand-Crafted House Blueprint Picker Modal
 *
 * Opened directly from a residential plot's Front-Yard Sign (`openHouseSignUI` in `realEstateUI.js`),
 * keeping house blueprint & room-variant selection right on the plot while City Hall handles
 * citywide block plot subdivision!
 */

import { openDevicePanel } from '../../../ui/cursorMode.js';
import { rebuildCityPreservingPlayer } from '../../cityStyles/styleSwitcher.js';
import { ownsBuilding, getBuildingKey } from '../../ownership.js';
import {
    getBlockPlotOverride,
    getPlotCustomDesign,
    planResidentialBlockPlots
} from './plotPlanner.js';
import { ROOM_CATALOG, computePlotEnvelope } from './roomCatalog.js';
import {
    pickDefaultBlueprintForPlot,
    createBlueprintProgram,
    getHouseBlueprint
} from './houseBlueprints.js';
import { solveHouseDesign, normalizeToBlueprintProgram } from './recursiveHousePlanner.js';
import { renderHousePlanCanvas } from './housePlanCanvas.js';
import { renderPlotDesignerSidebar } from './plotDesignerPanel.js';

function cloneProgram(prog) {
    return {
        blueprintId: prog.blueprintId,
        floors: prog.floors,
        slotChoices: Object.fromEntries(
            Object.entries(prog.slotChoices || {}).map(([k, v]) => [k, { typeId: v.typeId, variantId: v.variantId }])
        ),
        basementRooms: (prog.basementRooms || []).map(r => ({ typeId: r.typeId, variantId: r.variantId }))
    };
}

/**
 * Open the On-Plot Hand-Crafted House Blueprint Designer modal directly for residential house `bldg`.
 */
export function openPlotBlueprintUI(bldg) {
    if (!bldg || bldg.type !== 'house' || !bldg.c || !bldg.blkKey) return;
    const city = bldg.c;
    const blkKey = bldg.blkKey;
    const plotIdx = bldg.plotIndex != null ? bldg.plotIndex : 0;
    const rawBlock = city.blockList ? city.blockList.find(b => b.key === blkKey) : null;
    if (!rawBlock) return;

    const ov = getBlockPlotOverride(city, blkKey);
    const blockPlan = planResidentialBlockPlots(city, rawBlock, {
        targetPlotCount: ov ? ov.plotCount : null
    });
    const lot = blockPlan && blockPlan.lots ? blockPlan.lots[plotIdx] : null;
    if (!lot) return;

    const plotEnvelope = computePlotEnvelope(lot);
    const isOwnedPlot = ownsBuilding(getBuildingKey(bldg));

    const initDraft = () => {
        const saved = getPlotCustomDesign(city, blkKey, plotIdx);
        if (saved && saved.program) {
            return cloneProgram(normalizeToBlueprintProgram(saved.program, plotEnvelope));
        }
        const liveHouse = city.buildings
            ? city.buildings.find(b => b.type === 'house' && b.blkKey === blkKey && b.plotIndex === plotIdx)
            : bldg;
        const initF = liveHouse && liveHouse.floors ? Math.max(1, Math.min(3, liveHouse.floors)) : 2;
        const defBp = pickDefaultBlueprintForPlot(plotEnvelope, initF);
        return createBlueprintProgram(defBp.id, { includeDefaultBasement: true });
    };

    let draftProgram = initDraft();
    let solvedDesign = solveHouseDesign(draftProgram, plotEnvelope);
    let activeFloorLevel = 0;
    let designDirty = false;
    let selectedBaseTypeId = 'basement_rec';
    let selectedBaseVariantId = 'media_lounge';

    let headerEl = null;
    let canvasEl = null;
    let sidebarEl = null;

    function commitPlotDesign(isReset = false) {
        const designKey = `${blkKey}:${plotIdx}`;
        const progSnap = isReset ? null : cloneProgram(draftProgram);
        const planSnap = isReset ? null : (solvedDesign && solvedDesign.plan);
        if (!isReset && !planSnap) return;

        rebuildCityPreservingPlayer(city, {
            rePlan: false,
            preserveMode: 'world',
            beforeRebuild: (c) => {
                if (!c.plotDesigns) c.plotDesigns = {};
                if (isReset) delete c.plotDesigns[designKey];
                else c.plotDesigns[designKey] = { program: progSnap, plan: planSnap };
            },
            toastMessage: isReset
                ? `Plot P${plotIdx + 1} reset to default neighborhood house`
                : `Built ${planSnap.blueprintName} (${planSnap.floors}F, ${planSnap.houseW}×${planSnap.houseD}m) on Plot P${plotIdx + 1}!`
        });

        designDirty = false;
        if (isReset) {
            draftProgram = initDraft();
            activeFloorLevel = 0;
        }
        renderAll();
    }

    function renderAll() {
        solvedDesign = solveHouseDesign(draftProgram, plotEnvelope);
        const plan = solvedDesign.feasible ? solvedDesign.plan : null;
        const availLevels = plan ? plan.floorPlans.map(fp => fp.level) : [0];
        if (!availLevels.includes(activeFloorLevel)) activeFloorLevel = availLevels[0] ?? 0;

        if (headerEl) {
            const tabHtml = availLevels.map(lv => {
                const label = lv === -1 ? 'B1 Basement' : `Floor ${lv + 1}`;
                const active = lv === activeFloorLevel;
                return `<button type="button" data-lvl-tab="${lv}" class="px-2.5 py-1 rounded-lg text-[10.5px] font-bold border transition cursor-pointer ${
                    active
                        ? (lv === -1 ? 'bg-emerald-500/30 text-emerald-100 border-emerald-400' : 'bg-cyan-500/30 text-white border-cyan-400')
                        : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-700'
                }">${label}</button>`;
            }).join('');

            headerEl.innerHTML =
                `<div class="flex items-center justify-between gap-2 flex-wrap">` +
                    `<div class="flex items-center gap-2">` +
                        `<span class="text-xs font-bold text-white">Block <span class="mono text-emerald-300">${blkKey}</span> • Plot <span class="mono text-amber-300">P${plotIdx + 1}</span></span>` +
                        (isOwnedPlot ? `<span class="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-emerald-500/25 text-amber-200 border border-amber-400/60">★ YOUR HOME</span>` : '') +
                    `</div>` +
                    `<div class="flex items-center gap-1 flex-wrap">${tabHtml}</div>` +
                `</div>`;

            headerEl.querySelectorAll('[data-lvl-tab]').forEach(btn => {
                btn.addEventListener('click', () => {
                    activeFloorLevel = Number(btn.getAttribute('data-lvl-tab'));
                    renderAll();
                });
            });
        }

        if (canvasEl) {
            renderHousePlanCanvas(canvasEl, {
                envelope: plotEnvelope,
                plan,
                activeLevel: activeFloorLevel,
                plotLabel: `P${plotIdx + 1}`,
                isDirty: designDirty
            });
        }

        if (sidebarEl) {
            const saved = getPlotCustomDesign(city, blkKey, plotIdx);
            renderPlotDesignerSidebar(sidebarEl, {
                envelope: plotEnvelope,
                program: draftProgram,
                solved: solvedDesign,
                activeFloorLevel,
                hasSavedDesign: Boolean(saved),
                isDirty: designDirty,
                selectedBaseTypeId,
                selectedBaseVariantId,
                onSelectBlueprint: (bpId) => {
                    const bp = getHouseBlueprint(bpId);
                    if (!bp) return;
                    const keptBase = (draftProgram.basementRooms || []).slice(0, bp.maxBasementRooms || 5);
                    draftProgram = createBlueprintProgram(bp.id, { includeDefaultBasement: false });
                    draftProgram.basementRooms = keptBase;
                    designDirty = true;
                    activeFloorLevel = 0;
                    renderAll();
                },
                onChangeSlotChoice: (slotId, typeId, variantId) => {
                    if (!draftProgram.slotChoices) draftProgram.slotChoices = {};
                    draftProgram.slotChoices[slotId] = { typeId, variantId };
                    designDirty = true;
                    renderAll();
                },
                onChangeBaseType: (tid) => {
                    selectedBaseTypeId = tid;
                    const spec = ROOM_CATALOG.find(r => r.id === tid);
                    selectedBaseVariantId = spec ? spec.variants[0].id : '';
                    renderAll();
                },
                onChangeBaseVariant: (vid) => {
                    selectedBaseVariantId = vid;
                    renderAll();
                },
                onAddBasementRoom: (tid, vid) => {
                    const bp = getHouseBlueprint(draftProgram.blueprintId);
                    const maxB = bp ? (bp.maxBasementRooms || 5) : 5;
                    if ((draftProgram.basementRooms || []).length >= maxB) return;
                    draftProgram.basementRooms = [...(draftProgram.basementRooms || []), { typeId: tid, variantId: vid }];
                    designDirty = true;
                    activeFloorLevel = -1;
                    renderAll();
                },
                onRemoveBasementRoom: (idx) => {
                    draftProgram.basementRooms.splice(idx, 1);
                    designDirty = true;
                    if (!draftProgram.basementRooms.length && activeFloorLevel === -1) activeFloorLevel = 0;
                    renderAll();
                },
                onSwitchBasementVariant: (idx, vid) => {
                    if (!draftProgram.basementRooms[idx]) return;
                    draftProgram.basementRooms[idx] = { ...draftProgram.basementRooms[idx], variantId: vid };
                    designDirty = true;
                    renderAll();
                },
                onApplyDesign: () => commitPlotDesign(false),
                onResetDesign: () => commitPlotDesign(true)
            });
        }
    }

    openDevicePanel({
        id: 'plot_blueprint_architect',
        title: `On-Plot Architect — Block ${blkKey} • Plot P${plotIdx + 1}`,
        subtitle: 'Select a Hand-Crafted House Blueprint, customize room variants & build your underground basement live on this plot',
        widthClass: 'max-w-5xl',
        buildBody: (container) => {
            const root = document.createElement('div');
            root.className = 'grid grid-cols-1 lg:grid-cols-12 gap-3';

            const left = document.createElement('div');
            left.className = 'lg:col-span-8 flex flex-col gap-2';

            headerEl = document.createElement('div');
            headerEl.className = 'bg-slate-900/85 border border-slate-700/80 rounded-xl px-3 py-2';
            left.appendChild(headerEl);

            const canvasBox = document.createElement('div');
            canvasBox.className = 'rounded-xl overflow-hidden border border-cyan-500/35 bg-slate-950';
            canvasEl = document.createElement('canvas');
            canvasEl.width = 720;
            canvasEl.height = 500;
            canvasEl.className = 'w-full h-auto block';
            canvasBox.appendChild(canvasEl);
            left.appendChild(canvasBox);

            sidebarEl = document.createElement('div');
            sidebarEl.className = 'lg:col-span-4';

            root.appendChild(left);
            root.appendChild(sidebarEl);
            container.appendChild(root);
            renderAll();
        }
    });
}
