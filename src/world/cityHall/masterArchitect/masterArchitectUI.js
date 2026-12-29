/**
 * File: src/world/cityHall/masterArchitect/masterArchitectUI.js
 * City Hall — Master Architect Block Subdivision Terminal UI
 *
 * Accessed from the Cartography Hall Rear-Wall Terminal inside City Hall:
 *  - View 1 (`map`)   : Interactive 2D City Base Map highlighting ONLY Residential blocks
 *  - View 2 (`block`) : Residential Block Plot Subdivision Editor (adjust plot count & inspect plot envelopes)
 *
 * Individual house blueprint selection & interior customization lives directly on each
 * residential plot's Front-Yard Sign (`openPlotBlueprintUI` via `realEstateUI.js`).
 */

import { openDevicePanel } from '../../../ui/cursorMode.js';
import { buildCityCartographyData } from '../cityMapData.js';
import { createCityMapController } from '../cityMapCanvas.js';
import { rebuildCityPreservingPlayer } from '../../cityStyles/styleSwitcher.js';
import { getOwnedBlocksInCity, getOwnedPlotsOnBlock } from '../../ownership.js';
import {
    RESIDENTIAL_TOTAL_W,
    getBlockPlotOverride,
    planResidentialBlockPlots
} from './plotPlanner.js';
import { renderBlockPlotCanvas, hitTestBlockPlot } from './blockPlotCanvas.js';
import { computePlotEnvelope } from './roomCatalog.js';

/**
 * Open the City Hall Master Architect Block Subdivision Terminal modal for `city`.
 */
export function openMasterArchitectUI(city) {
    if (!city) return;
    let mapData = buildCityCartographyData(city);
    if (!mapData) return;

    const getResBlocks = () => {
        const ownedBlocks = getOwnedBlocksInCity(city);
        return mapData.blocks
            .filter(b => b.zone === 'residential')
            .sort((a, b) => (ownedBlocks.has(b.key) ? 1 : 0) - (ownedBlocks.has(a.key) ? 1 : 0));
    };
    const getLivePlotCount = (blk) => {
        if (!blk) return 0;
        if (city && city.buildings) {
            const liveHouses = city.buildings.filter(b => b.type === 'house' && b.blkKey === blk.key).length;
            if (liveHouses > 0) return liveHouses;
        }
        return blk.plotCount || 0;
    };

    let resBlocks = getResBlocks();
    let activeView = 'map'; // 'map' | 'block'
    let selectedBlock = resBlocks[0] || null;
    let previewPlan = null;
    let draftPlotCount = null;
    let selectedPlotIdx = 0;
    let hoveredPlotIdx = -1;
    let searchFilter = '';

    let mapCtrl = null;
    let mapCanvas = null;
    let blockCanvas = null;
    let viewWrap = null;
    let hoverPillEl = null;
    let blockHeaderEl = null;
    let sidebarEl = null;
    let dirCardEl = null;
    let dirListEl = null;

    function getDesignedPlotSet(blkKey) {
        const set = new Set();
        if (!city.plotDesigns || !blkKey) return set;
        const prefix = `${blkKey}:`;
        for (const k of Object.keys(city.plotDesigns)) {
            if (k.startsWith(prefix)) set.add(Number(k.slice(prefix.length)));
        }
        return set;
    }

    function rebuildMapController() {
        if (mapCtrl) {
            mapCtrl.destroy();
            mapCtrl = null;
        }
        if (!mapCanvas) return;
        mapCtrl = createCityMapController(mapCanvas, mapData, {
            blockPicker: {
                allowedZones: ['residential'],
                overrides: city.blockPlotOverrides || null,
                ownedBlocks: getOwnedBlocksInCity(city)
            },
            onHover: (blk) => {
                if (!hoverPillEl) return;
                if (!blk) {
                    hoverPillEl.classList.add('hidden');
                    return;
                }
                const ov = getBlockPlotOverride(city, blk.key);
                const owned = getOwnedBlocksInCity(city).has(blk.key);
                const liveCount = getLivePlotCount(blk) || (ov ? ov.plotCount : '—');
                hoverPillEl.textContent = `${owned ? '★ YOUR HOME • ' : ''}Residential Block ${blk.key} • ${liveCount} Plots${ov ? ' (Custom)' : ''}`;
                hoverPillEl.classList.remove('hidden');
            },
            onSelect: (blk) => {
                if (!blk) return;
                selectedBlock = blk;
                draftPlotCount = null;
                previewPlan = null;
                selectedPlotIdx = 0;
                renderSidebar();
                renderDirectory();
            }
        });
        if (selectedBlock) mapCtrl.setSelected(selectedBlock.id, false);
    }

    function openSelectedBlockEditor() {
        if (!selectedBlock) return;
        const liveCount = getLivePlotCount(selectedBlock);
        const ov = getBlockPlotOverride(city, selectedBlock.key);
        const livePlan = planResidentialBlockPlots(city, selectedBlock.rawBlock, {
            targetPlotCount: ov ? ov.plotCount : null
        });
        draftPlotCount = livePlan ? livePlan.plotCount : (liveCount > 0 ? liveCount : 1);
        previewPlan = livePlan;
        const ownedPlots = getOwnedPlotsOnBlock(city, selectedBlock.key);
        if (ownedPlots.size > 0) {
            selectedPlotIdx = Array.from(ownedPlots)[0];
        } else {
            selectedPlotIdx = Math.min(selectedPlotIdx, Math.max(0, (livePlan?.lots?.length || 1) - 1));
        }
        hoveredPlotIdx = -1;
        switchView('block');
    }

    function updateDraftPlotCount(nextCount) {
        if (!selectedBlock || !previewPlan) return;
        const clamped = Math.max(previewPlan.minPlots, Math.min(previewPlan.maxPlots, Math.round(nextCount)));
        draftPlotCount = clamped;
        previewPlan = planResidentialBlockPlots(city, selectedBlock.rawBlock, { targetPlotCount: clamped });
        selectedPlotIdx = Math.min(selectedPlotIdx, Math.max(0, (previewPlan?.lots?.length || 1) - 1));
        renderBlockEditor();
        renderSidebar();
    }

    function commitBlockOverride(nextPlotCount) {
        if (!selectedBlock) return;
        const blkKey = selectedBlock.key;
        const isReset = nextPlotCount == null;
        const liveCount = getLivePlotCount(selectedBlock);

        if (!isReset && nextPlotCount === liveCount) return;
        if (isReset && !getBlockPlotOverride(city, blkKey)) return;

        rebuildCityPreservingPlayer(city, {
            rePlan: false,
            beforeRebuild: (c) => {
                if (!c.blockPlotOverrides) c.blockPlotOverrides = {};
                if (isReset) delete c.blockPlotOverrides[blkKey];
                else c.blockPlotOverrides[blkKey] = { plotCount: nextPlotCount };
                if (c.plotDesigns && !isReset) {
                    const prefix = `${blkKey}:`;
                    for (const k of Object.keys(c.plotDesigns)) {
                        if (k.startsWith(prefix) && Number(k.slice(prefix.length)) >= nextPlotCount) {
                            delete c.plotDesigns[k];
                        }
                    }
                }
            },
            toastMessage: isReset
                ? `Block ${blkKey} reset to default residential plot layout`
                : `Block ${blkKey} updated to ${nextPlotCount} house plot${nextPlotCount === 1 ? '' : 's'}!`
        });

        refreshAfterRebuild(blkKey);
    }

    function refreshAfterRebuild(blkKey) {
        mapData = buildCityCartographyData(city);
        resBlocks = getResBlocks();
        selectedBlock = resBlocks.find(b => b.key === blkKey) || resBlocks[0] || null;
        if (selectedBlock) {
            const ov = getBlockPlotOverride(city, selectedBlock.key);
            const liveCount = getLivePlotCount(selectedBlock);
            previewPlan = planResidentialBlockPlots(city, selectedBlock.rawBlock, {
                targetPlotCount: ov ? ov.plotCount : null
            });
            draftPlotCount = previewPlan ? previewPlan.plotCount : (liveCount > 0 ? liveCount : null);
        }
        rebuildMapController();
        if (activeView === 'block') renderBlockEditor();
        renderSidebar();
        renderDirectory();
    }

    function renderBlockEditor() {
        if (!selectedBlock || !previewPlan) return;
        const liveCount = getLivePlotCount(selectedBlock) || previewPlan.defaultPlots;
        const isDirty = draftPlotCount != null && draftPlotCount !== liveCount;
        const ownedPlots = getOwnedPlotsOnBlock(city, selectedBlock.key);

        if (blockHeaderEl) {
            blockHeaderEl.innerHTML =
                `<div class="flex items-center justify-between gap-2 flex-wrap">` +
                    `<div class="flex items-center gap-2">` +
                        `<button type="button" data-ma-back class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] font-bold text-sky-200 cursor-pointer transition">← City Map</button>` +
                        `<span class="text-xs font-bold text-white">Residential Block <span class="mono text-emerald-300">${selectedBlock.key}</span></span>` +
                        (ownedPlots.size ? `<span class="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-emerald-500/25 text-amber-200 border border-amber-400/60">★ YOUR HOME</span>` : '') +
                    `</div>` +
                    `<div class="flex items-center gap-1.5 text-[10px]">` +
                        `<span class="text-slate-400 hidden sm:inline">Adjust residential plot subdivision for this block</span>` +
                        `<span class="px-2 py-0.5 rounded-full bg-slate-900 border border-slate-700 text-slate-300 mono">${previewPlan.plotCount} / ${previewPlan.maxPlots} max</span>` +
                    `</div>` +
                `</div>`;
            blockHeaderEl.querySelector('[data-ma-back]')?.addEventListener('click', () => switchView('map'));
        }

        if (blockCanvas) {
            renderBlockPlotCanvas(blockCanvas, previewPlan, {
                isPreviewDirty: isDirty,
                selectedPlotIndex: selectedPlotIdx,
                hoveredPlotIndex: hoveredPlotIdx,
                designedPlotSet: getDesignedPlotSet(selectedBlock.key),
                ownedPlotSet: ownedPlots
            });
        }
    }

    function renderSidebar() {
        if (!sidebarEl) return;
        if (!selectedBlock) {
            sidebarEl.innerHTML = `<div class="text-[11px] text-slate-400 bg-slate-950/70 rounded-xl p-3 border border-slate-800">No residential blocks found in this city.</div>`;
            return;
        }

        const ov = getBlockPlotOverride(city, selectedBlock.key);
        const liveCount = getLivePlotCount(selectedBlock);
        const livePlan = planResidentialBlockPlots(city, selectedBlock.rawBlock, {
            targetPlotCount: ov ? ov.plotCount : null
        });
        const plan = (activeView === 'block' && previewPlan) ? previewPlan : livePlan;
        const effectiveLiveCount = liveCount > 0 ? liveCount : (livePlan ? livePlan.plotCount : 0);
        const ownedPlots = getOwnedPlotsOnBlock(city, selectedBlock.key);

        if (activeView === 'map') {
            sidebarEl.innerHTML =
                `<div class="bg-slate-900/90 rounded-xl p-3 border ${ownedPlots.size ? 'border-amber-400/65' : 'border-emerald-400/45'} space-y-2.5">` +
                    `<div class="flex items-center justify-between gap-2">` +
                        `<div>` +
                            `<div class="text-[10px] uppercase tracking-wider font-bold ${ownedPlots.size ? 'text-amber-300' : 'text-emerald-300'}">${ownedPlots.size ? '★ Your Home Block' : 'Residential Block Selected'}</div>` +
                            `<div class="text-sm font-bold text-white mono">Block ${selectedBlock.key}</div>` +
                        `</div>` +
                        `<span class="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase border ${ov ? 'bg-sky-500/20 text-sky-200 border-sky-400/50' : 'bg-emerald-500/20 text-emerald-200 border-emerald-400/45'}">${ov ? 'Custom' : 'Default'}</span>` +
                    `</div>` +
                    `<div class="grid grid-cols-2 gap-1.5 text-[10px] mono bg-slate-950/75 rounded-lg p-2 border border-slate-800">` +
                        `<div><span class="text-slate-500 block">ACTIVE PLOTS</span><span class="text-emerald-200 font-bold">${effectiveLiveCount} houses</span></div>` +
                        `<div><span class="text-slate-500 block">CAPACITY</span><span class="text-sky-200">1 – ${plan.maxPlots} plots</span></div>` +
                        `<div><span class="text-slate-500 block">AVG SPACING</span><span class="text-cyan-200">${plan.avgSpacing.toFixed(1)} m</span></div>` +
                        `<div><span class="text-slate-500 block">FRONTAGE</span><span class="text-slate-200">${Math.round(plan.totalFrontage)} m</span></div>` +
                    `</div>` +
                    `<button type="button" data-open-block class="w-full py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-white shadow-md shadow-emerald-500/20 cursor-pointer transition">Open Block Plot Editor →</button>` +
                `</div>`;
            sidebarEl.querySelector('[data-open-block]')?.addEventListener('click', openSelectedBlockEditor);
            return;
        }

        // View 2 Sidebar: Block Plot Subdivision Controls + Read-Only Plot Envelope Info
        const isDirty = draftPlotCount != null && draftPlotCount !== effectiveLiveCount;
        const presets = [1, 2, 4, 6, 8, plan.maxPlots]
            .filter((v, idx, arr) => v >= 1 && v <= plan.maxPlots && arr.indexOf(v) === idx);
        const selLot = plan.lots[selectedPlotIdx] || plan.lots[0];
        const selEnv = selLot ? computePlotEnvelope(selLot) : null;
        const designedSet = getDesignedPlotSet(selectedBlock.key);
        const selIsOwned = ownedPlots.has(selectedPlotIdx);

        sidebarEl.innerHTML =
            `<div class="space-y-2.5">` +
                `<div class="bg-slate-900/90 rounded-xl p-2.5 border border-cyan-400/45 space-y-2.5">` +
                    `<div class="flex items-center justify-between">` +
                        `<span class="text-[10px] uppercase tracking-wider font-bold text-cyan-300">Block Plot Count</span>` +
                        `<span class="text-sm font-bold mono ${isDirty ? 'text-sky-300' : 'text-emerald-300'}">${plan.plotCount} plots</span>` +
                    `</div>` +
                    `<div class="flex items-center gap-2">` +
                        `<button type="button" data-plot-dec ${draftPlotCount <= plan.minPlots ? 'disabled' : ''} class="w-7 h-7 rounded-lg font-bold text-sm border transition ${draftPlotCount <= plan.minPlots ? 'bg-slate-900 text-slate-600 border-slate-800 cursor-not-allowed' : 'bg-slate-800 hover:bg-slate-700 text-white border-slate-600 cursor-pointer'}">−</button>` +
                        `<input type="range" data-plot-slider min="${plan.minPlots}" max="${plan.maxPlots}" step="1" value="${draftPlotCount}" class="flex-1 accent-cyan-400 cursor-pointer">` +
                        `<button type="button" data-plot-inc ${draftPlotCount >= plan.maxPlots ? 'disabled' : ''} class="w-7 h-7 rounded-lg font-bold text-sm border transition ${draftPlotCount >= plan.maxPlots ? 'bg-slate-900 text-slate-600 border-slate-800 cursor-not-allowed' : 'bg-slate-800 hover:bg-slate-700 text-white border-slate-600 cursor-pointer'}">+</button>` +
                    `</div>` +
                    `<div class="flex flex-wrap gap-1">` +
                        presets.map(v =>
                            `<button type="button" data-plot-preset="${v}" class="px-1.5 py-0.5 rounded text-[9.5px] font-bold mono border cursor-pointer transition ${
                                draftPlotCount === v ? 'bg-cyan-500/25 text-cyan-100 border-cyan-400/65' : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-700'
                            }">${v === plan.maxPlots ? `Max(${v})` : v}</button>`
                        ).join('') +
                    `</div>` +
                    `<div class="grid grid-cols-2 gap-1 text-[9.5px] mono bg-slate-950/75 rounded-lg px-2 py-1.5 border border-slate-800">` +
                        `<div><span class="text-slate-500">SIDE GAP: </span><b class="text-emerald-300">${plan.avgSpacing.toFixed(1)}m</b></div>` +
                        `<div><span class="text-slate-500">UNIT: </span><b class="text-slate-200">${RESIDENTIAL_TOTAL_W.toFixed(1)}m</b></div>` +
                    `</div>` +
                    `<div class="flex gap-1.5">` +
                        `<button type="button" data-apply-plots ${!isDirty ? 'disabled' : ''} class="flex-1 py-1.5 rounded-lg text-[11px] font-bold transition ${
                            !isDirty ? 'bg-slate-800/75 text-slate-500 border border-slate-700 cursor-not-allowed' : 'bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-white cursor-pointer'
                        }">${isDirty ? `Apply ${plan.plotCount} Plots` : 'Live Count'}</button>` +
                        (ov ? `<button type="button" data-reset-plots class="px-2.5 py-1.5 rounded-lg text-[10px] font-bold bg-slate-800 hover:bg-slate-700 text-amber-200 border border-amber-400/35 cursor-pointer transition">Reset</button>` : '') +
                    `</div>` +
                `</div>` +

                (selLot && selEnv
                    ? `<div class="bg-slate-900/90 rounded-xl p-2.5 border ${selIsOwned ? 'border-emerald-400/65' : 'border-slate-700/80'} space-y-2">` +
                        `<div class="flex items-center justify-between gap-2">` +
                            `<div>` +
                                `<div class="text-[10px] uppercase tracking-wider font-bold ${selIsOwned ? 'text-emerald-300' : 'text-slate-300'}">${selIsOwned ? '★ Your Owned Plot' : 'Plot Envelope Inspector'}</div>` +
                                `<div class="text-xs font-bold text-white mono">Plot P${selectedPlotIdx + 1} ${selIsOwned ? '<span class="text-amber-200">HOME</span>' : ''} ${designedSet.has(selectedPlotIdx) ? '<span class="text-purple-300">★ Custom</span>' : ''}</div>` +
                            `</div>` +
                            `<span class="text-[9.5px] mono text-sky-200 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">Max ${selEnv.maxHouseW}×${selEnv.maxHouseD}m</span>` +
                        `</div>` +
                        `<div class="flex flex-wrap gap-1 max-h-[62px] overflow-y-auto">` +
                            plan.lots.map((_, pi) => {
                                const piOwned = ownedPlots.has(pi);
                                return `<button type="button" data-sel-plot="${pi}" class="px-1.5 py-0.5 rounded text-[9.5px] font-bold mono border cursor-pointer transition ${
                                    pi === selectedPlotIdx
                                        ? 'bg-amber-400/25 text-amber-100 border-amber-300'
                                        : piOwned
                                            ? 'bg-emerald-500/25 text-amber-200 border-amber-400/60'
                                            : designedSet.has(pi)
                                                ? 'bg-purple-500/20 text-purple-200 border-purple-400/50'
                                                : 'bg-slate-950 hover:bg-slate-800 text-slate-300 border-slate-800'
                                }">P${pi + 1}${piOwned ? ' HOME' : ''}${designedSet.has(pi) ? '★' : ''}</button>`;
                            }).join('') +
                        `</div>` +
                        `<div class="text-[10px] text-sky-200/85 bg-slate-950/75 rounded-lg px-2.5 py-2 border border-sky-500/25 leading-snug">` +
                            `<b>House Blueprint Selection:</b> Visit this plot’s <b>Front-Yard Sign</b> in-world to choose a house blueprint and customize rooms.` +
                        `</div>` +
                      `</div>`
                    : '') +
            `</div>`;

        sidebarEl.querySelector('[data-plot-dec]')?.addEventListener('click', () => updateDraftPlotCount(draftPlotCount - 1));
        sidebarEl.querySelector('[data-plot-inc]')?.addEventListener('click', () => updateDraftPlotCount(draftPlotCount + 1));
        sidebarEl.querySelector('[data-plot-slider]')?.addEventListener('input', (e) => updateDraftPlotCount(Number(e.target.value)));
        sidebarEl.querySelectorAll('[data-plot-preset]').forEach(btn => {
            btn.addEventListener('click', () => updateDraftPlotCount(Number(btn.getAttribute('data-plot-preset'))));
        });
        sidebarEl.querySelector('[data-apply-plots]')?.addEventListener('click', () => commitBlockOverride(plan.plotCount));
        sidebarEl.querySelector('[data-reset-plots]')?.addEventListener('click', () => commitBlockOverride(null));
        sidebarEl.querySelectorAll('[data-sel-plot]').forEach(btn => {
            btn.addEventListener('click', () => {
                selectedPlotIdx = Number(btn.getAttribute('data-sel-plot'));
                renderBlockEditor();
                renderSidebar();
            });
        });
    }

    function renderDirectory() {
        if (!dirListEl) return;
        const q = searchFilter.trim().toLowerCase();
        const filtered = resBlocks.filter(b => !q || b.key.toLowerCase().includes(q));
        const shown = filtered.slice(0, 80);

        if (!shown.length) {
            dirListEl.innerHTML = `<div class="text-[11px] text-slate-500 text-center py-4">No matching residential blocks</div>`;
            return;
        }

        const ownedBlocks = getOwnedBlocksInCity(city);
        dirListEl.innerHTML = shown.map(blk => {
            const isSel = selectedBlock && selectedBlock.key === blk.key;
            const ov = getBlockPlotOverride(city, blk.key);
            const cnt = getLivePlotCount(blk) || (ov ? ov.plotCount : 0);
            const isOwned = ownedBlocks.has(blk.key);
            const customCount = getDesignedPlotSet(blk.key).size;
            return (
                `<button type="button" data-res-key="${blk.key}" class="w-full text-left px-2.5 py-1.5 rounded-lg border transition cursor-pointer flex items-center justify-between gap-2 ${
                    isSel
                        ? 'bg-emerald-500/20 border-emerald-400/60 text-white'
                        : isOwned
                            ? 'bg-emerald-950/60 hover:bg-emerald-900/60 border-amber-400/55 text-amber-100'
                            : 'bg-slate-950/60 hover:bg-slate-800/80 border-slate-800 text-slate-200'
                }">` +
                    `<div class="min-w-0">` +
                        `<div class="text-[11px] font-semibold mono truncate">${isOwned ? '★ ' : ''}Block ${blk.key}</div>` +
                        `<div class="text-[9px] text-slate-400">${Math.round(blk.w)}m × ${Math.round(blk.h)}m${customCount ? ` • ${customCount} custom` : ''}</div>` +
                    `</div>` +
                    `<div class="flex items-center gap-1 shrink-0">` +
                        (isOwned ? `<span class="px-1 py-0.5 rounded text-[8px] font-bold bg-amber-400/25 text-amber-200 border border-amber-400/55">HOME</span>` : '') +
                        (customCount ? `<span class="px-1 py-0.5 rounded text-[8px] font-bold bg-purple-500/25 text-purple-200 border border-purple-400/40">★${customCount}</span>` : '') +
                        (ov ? `<span class="px-1 py-0.5 rounded text-[8px] font-bold bg-sky-500/25 text-sky-200 border border-sky-400/40">PLOTS</span>` : '') +
                        `<span class="text-[10px] font-bold mono text-emerald-300">${cnt}P</span>` +
                    `</div>` +
                `</button>`
            );
        }).join('');

        dirListEl.querySelectorAll('[data-res-key]').forEach(btn => {
            btn.addEventListener('click', () => {
                const key = btn.getAttribute('data-res-key');
                const found = resBlocks.find(b => b.key === key);
                if (!found) return;
                selectedBlock = found;
                selectedPlotIdx = 0;
                if (mapCtrl) mapCtrl.setSelected(found.id, true);
                if (activeView === 'block') openSelectedBlockEditor();
                else {
                    renderSidebar();
                    renderDirectory();
                }
            });
        });
    }

    function switchView(nextView) {
        activeView = nextView;
        if (!viewWrap) return;
        viewWrap.querySelector('[data-pane="map"]')?.classList.toggle('hidden', activeView !== 'map');
        viewWrap.querySelector('[data-pane="block"]')?.classList.toggle('hidden', activeView !== 'block');

        if (activeView === 'block') renderBlockEditor();
        else if (mapCtrl) mapCtrl.render();

        renderSidebar();
        renderDirectory();
    }

    openDevicePanel({
        id: 'master_architect_terminal',
        title: `${mapData.cityName} — Block Subdivision Planner`,
        subtitle: 'Residential Block Plot Subdivision (Visit individual plots in-world to choose house blueprints)',
        widthClass: 'max-w-5xl',
        buildBody: (container) => {
            const root = document.createElement('div');
            root.className = 'grid grid-cols-1 lg:grid-cols-12 gap-3';

            const leftCol = document.createElement('div');
            leftCol.className = 'lg:col-span-7 space-y-2';
            viewWrap = leftCol;

            const mapPane = document.createElement('div');
            mapPane.setAttribute('data-pane', 'map');
            mapPane.className = 'space-y-2';
            const toolbar = document.createElement('div');
            toolbar.className = 'flex flex-wrap items-center justify-between gap-2 bg-slate-950/75 rounded-xl px-2.5 py-1.5 border border-slate-800 text-[10px]';
            toolbar.innerHTML =
                `<div class="flex items-center gap-2 text-emerald-200 font-semibold">` +
                    `<span class="w-2.5 h-2.5 rounded-sm bg-emerald-400 inline-block"></span>` +
                    `<span>Residential Blocks (${resBlocks.length}) • Other districts locked</span>` +
                `</div>` +
                `<div class="flex items-center gap-1">` +
                    `<button type="button" data-zoom-in class="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-sky-200 font-bold cursor-pointer">+</button>` +
                    `<button type="button" data-zoom-out class="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-sky-200 font-bold cursor-pointer">−</button>` +
                    `<button type="button" data-zoom-reset class="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold cursor-pointer">Reset</button>` +
                `</div>`;
            mapPane.appendChild(toolbar);

            const canvasBox = document.createElement('div');
            canvasBox.className = 'relative rounded-xl overflow-hidden border border-emerald-500/35 bg-slate-950';
            mapCanvas = document.createElement('canvas');
            mapCanvas.width = 720;
            mapCanvas.height = 500;
            mapCanvas.className = 'w-full h-[360px] sm:h-[445px] block';
            canvasBox.appendChild(mapCanvas);

            hoverPillEl = document.createElement('div');
            hoverPillEl.className = 'absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-slate-950/90 border border-emerald-400/45 text-[10px] font-semibold text-emerald-100 pointer-events-none hidden';
            canvasBox.appendChild(hoverPillEl);
            mapPane.appendChild(canvasBox);
            leftCol.appendChild(mapPane);

            const blockPane = document.createElement('div');
            blockPane.setAttribute('data-pane', 'block');
            blockPane.className = 'hidden space-y-2';
            blockHeaderEl = document.createElement('div');
            blockHeaderEl.className = 'bg-slate-950/80 rounded-xl px-3 py-2 border border-cyan-500/35';
            blockPane.appendChild(blockHeaderEl);

            const blockCanvasBox = document.createElement('div');
            blockCanvasBox.className = 'relative rounded-xl overflow-hidden border border-cyan-500/40 bg-slate-950';
            blockCanvas = document.createElement('canvas');
            blockCanvas.width = 720;
            blockCanvas.height = 500;
            blockCanvas.className = 'w-full h-[360px] sm:h-[445px] block cursor-pointer';
            blockCanvasBox.appendChild(blockCanvas);
            blockPane.appendChild(blockCanvasBox);
            leftCol.appendChild(blockPane);

            root.appendChild(leftCol);

            const rightCol = document.createElement('div');
            rightCol.className = 'lg:col-span-5 flex flex-col gap-2.5';

            sidebarEl = document.createElement('div');
            rightCol.appendChild(sidebarEl);

            dirCardEl = document.createElement('div');
            dirCardEl.className = 'bg-slate-950/75 rounded-xl p-2.5 border border-slate-800 flex-1 flex flex-col gap-2 min-h-[160px]';
            dirCardEl.innerHTML =
                `<div class="flex items-center justify-between gap-2">` +
                    `<span class="text-[10px] font-bold uppercase tracking-wider text-emerald-300">Residential Blocks (${resBlocks.length})</span>` +
                    `<span class="text-[9px] text-slate-500">Plot-enabled only</span>` +
                `</div>` +
                `<input type="text" data-res-search placeholder="Filter block key..." class="w-full px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400">`;

            dirListEl = document.createElement('div');
            dirListEl.className = 'space-y-1 overflow-y-auto max-h-[180px] pr-1';
            dirCardEl.appendChild(dirListEl);
            rightCol.appendChild(dirCardEl);

            root.appendChild(rightCol);
            container.appendChild(root);

            toolbar.querySelector('[data-zoom-in]')?.addEventListener('click', () => mapCtrl?.zoomBy(1.3));
            toolbar.querySelector('[data-zoom-out]')?.addEventListener('click', () => mapCtrl?.zoomBy(1 / 1.3));
            toolbar.querySelector('[data-zoom-reset]')?.addEventListener('click', () => mapCtrl?.resetView());
            dirCardEl.querySelector('[data-res-search]')?.addEventListener('input', (e) => {
                searchFilter = e.target.value || '';
                renderDirectory();
            });
            mapCanvas.addEventListener('dblclick', () => {
                if (activeView === 'map' && selectedBlock) openSelectedBlockEditor();
            });

            blockCanvas.addEventListener('mousemove', (e) => {
                if (activeView !== 'block' || !previewPlan) return;
                const hit = hitTestBlockPlot(blockCanvas, previewPlan, e.clientX, e.clientY);
                if (hit !== hoveredPlotIdx) {
                    hoveredPlotIdx = hit;
                    renderBlockEditor();
                }
            });
            blockCanvas.addEventListener('click', (e) => {
                if (activeView !== 'block' || !previewPlan) return;
                const hit = hitTestBlockPlot(blockCanvas, previewPlan, e.clientX, e.clientY);
                if (hit >= 0) {
                    selectedPlotIdx = hit;
                    renderBlockEditor();
                    renderSidebar();
                }
            });

            rebuildMapController();
            renderSidebar();
            renderDirectory();
        },
        onClose: () => {
            if (mapCtrl) {
                mapCtrl.destroy();
                mapCtrl = null;
            }
        }
    });
}
