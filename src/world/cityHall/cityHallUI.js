/**
 * File: src/world/cityHall/cityHallUI.js
 * Self-Serve City Hall Civic Interface (2D City Base Map + 2D Floor Plan & Site Plan Viewer)
 *
 * No clerk required — players walk straight into City Hall's Cartography Hall and interact
 * with the illuminated 3D City Map Table or Wall Terminals to:
 *  - Explore the complete 2D Base Map of the city (roads, roundabout, canal, district zoning,
 *    every built structure, every park, and every planned empty development plot)
 *  - Click any building or park (on the map OR in the searchable directory) to open its
 *    pure 2D Architectural Floor Plan (with Floor Up / Floor Down switching!) or 2D Park Site Plan
 */

import { openDevicePanel } from '../../ui/cursorMode.js';
import { DISTRICT_META, buildCityCartographyData } from './cityMapData.js';
import { createCityMapController } from './cityMapCanvas.js';
import { getEntityFloorLabels, createPlanCanvasController } from './planRenderer.js';

/**
 * Open the self-serve City Hall Visual Interface for `city`.
 */
export function openCityHallUI(city, { initialView = 'map' } = {}) {
    if (!city) return;
    const mapData = buildCityCartographyData(city);
    if (!mapData) return;

    let activeView = initialView === 'plan' ? 'plan' : 'map';
    let selectedEntity = mapData.buildings.find(b => b.type === 'city_hall') || mapData.buildings[0] || null;
    let currentFloorIdx = 0;
    let searchFilter = '';
    let categoryFilter = 'all';

    let mapCtrl = null;
    let planCtrl = null;
    let mapCanvas = null;
    let planCanvas = null;
    let viewWrap = null;
    let sidebarInfoEl = null;
    let directoryListEl = null;
    let hoverPillEl = null;
    let floorBarEl = null;
    let planTelemetryEl = null;
    let lastPlanEntityId = null;
    let onPlanKeyDown = null;

    const allEntities = [
        ...mapData.buildings,
        ...mapData.parks,
        ...mapData.plots
    ];

    function syncPlanView() {
        if (!planCtrl || !selectedEntity) return;
        const labels = getEntityFloorLabels(selectedEntity);
        currentFloorIdx = Math.max(0, Math.min(labels.length - 1, currentFloorIdx));

        const entityChanged = lastPlanEntityId !== selectedEntity.id;
        lastPlanEntityId = selectedEntity.id;
        if (entityChanged) {
            planCtrl.setEntity(selectedEntity, currentFloorIdx, true);
        } else {
            planCtrl.setFloor(currentFloorIdx);
        }

        if (floorBarEl) {
            const hasMulti = labels.length > 1;
            const curLabel = labels[currentFloorIdx] || 'Main Level';
            floorBarEl.innerHTML =
                `<div class="flex items-center justify-between gap-2 flex-nowrap">` +
                    `<div class="flex items-center gap-2 min-w-0 flex-1">` +
                        `<button type="button" data-back-map class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] font-bold text-sky-200 cursor-pointer transition shrink-0 whitespace-nowrap">← Base Map</button>` +
                        `<span title="${selectedEntity.name}" class="text-xs font-bold text-white truncate">${selectedEntity.name}</span>` +
                    `</div>` +
                    `<div class="flex items-center gap-1.5 shrink-0">` +
                        (hasMulti
                            ? `<button type="button" data-floor-down ${currentFloorIdx <= 0 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg text-[11px] font-bold border transition shrink-0 whitespace-nowrap ${
                                currentFloorIdx <= 0
                                    ? 'bg-slate-900 text-slate-600 border-slate-800 cursor-not-allowed'
                                    : 'bg-sky-500/20 hover:bg-sky-500/35 text-sky-100 border-sky-400/45 cursor-pointer'
                              }">▼ Floor Down</button>` +
                              `<span title="${curLabel}" class="w-40 sm:w-48 px-2 py-1 rounded-lg bg-slate-950/80 border border-slate-700 text-[11px] mono text-cyan-200 text-center truncate shrink-0">${currentFloorIdx + 1}/${labels.length} &bull; ${curLabel}</span>` +
                              `<button type="button" data-floor-up ${currentFloorIdx >= labels.length - 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg text-[11px] font-bold border transition shrink-0 whitespace-nowrap ${
                                currentFloorIdx >= labels.length - 1
                                    ? 'bg-slate-900 text-slate-600 border-slate-800 cursor-not-allowed'
                                    : 'bg-sky-500/20 hover:bg-sky-500/35 text-sky-100 border-sky-400/45 cursor-pointer'
                              }">▲ Floor Up</button>`
                            : `<span class="px-2.5 py-1 rounded-lg bg-slate-950/80 border border-slate-700 text-[11px] mono text-emerald-200 whitespace-nowrap">${curLabel}</span>`) +
                    `</div>` +
                `</div>`;

            const backBtn = floorBarEl.querySelector('[data-back-map]');
            if (backBtn) backBtn.addEventListener('click', () => switchView('map'));
            const downBtn = floorBarEl.querySelector('[data-floor-down]');
            if (downBtn) downBtn.addEventListener('click', () => { currentFloorIdx--; syncPlanView(); });
            const upBtn = floorBarEl.querySelector('[data-floor-up]');
            if (upBtn) upBtn.addEventListener('click', () => { currentFloorIdx++; syncPlanView(); });
        }
    }

    function renderSidebarSelected() {
        if (!sidebarInfoEl) return;
        if (!selectedEntity) {
            sidebarInfoEl.innerHTML =
                `<div class="text-[11px] text-slate-400 bg-slate-950/60 rounded-xl p-3 border border-slate-800">` +
                `Click any <b>building</b>, <b>park</b>, or <b>planned lot</b> on the 2D City Base Map (or pick from the directory below) to inspect its 2D floor plan or site plan.` +
                `</div>`;
            return;
        }

        const e = selectedEntity;
        const labels = getEntityFloorLabels(e);
        const interiorLevels = e.kind === 'building' ? Math.max(1, labels.length - 1) : labels.length;
        const btnLabel = e.kind === 'park'
            ? 'Open 2D Park Site Plan'
            : e.kind === 'plot'
                ? 'Open 2D Lot Survey'
                : `Open 2D Floor Plan (${interiorLevels} ${interiorLevels === 1 ? 'Floor' : 'Floors'})`;

        const extraLine = e.kind === 'park'
            ? `Solar Hoverbike Charger: <b class="${e.hasCharger ? 'text-emerald-300' : 'text-slate-400'}">${e.hasCharger ? 'Installed' : 'None'}</b>`
            : e.kind === 'building'
                ? `Footprint: <b class="text-sky-200">${Math.round(e.w)} m × ${Math.round(e.d)} m</b> &bull; Site + <b class="text-cyan-200">${interiorLevels}F</b>`
                : `Status: <b class="text-amber-300">Reserved Empty Lot</b>`;

        const siteBtnHtml = e.kind === 'building'
            ? `<button type="button" data-open-site class="w-full py-1.5 rounded-xl text-[11px] font-bold bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-200 border border-emerald-400/45 cursor-pointer transition">Open 2D Exterior Site Plan</button>`
            : '';

        sidebarInfoEl.innerHTML =
            `<div class="bg-slate-900/90 rounded-xl p-3 border border-cyan-400/45 space-y-2">` +
                `<div class="flex items-start justify-between gap-2">` +
                    `<div class="min-w-0">` +
                        `<div class="text-[10px] uppercase tracking-wider font-bold text-cyan-300">${e.kind === 'park' ? 'Urban Park' : e.kind === 'plot' ? 'Planned Lot' : (e.category || 'Building')}</div>` +
                        `<div class="text-sm font-bold text-white truncate">${e.name}</div>` +
                        `<div class="text-[10px] text-slate-400 truncate">${e.subtitle}</div>` +
                    `</div>` +
                `</div>` +
                `<div class="text-[10px] mono text-slate-300 bg-slate-950/70 rounded-lg px-2.5 py-1.5 border border-slate-800">${extraLine}</div>` +
                `<div class="space-y-1.5">` +
                    `<button type="button" data-open-plan class="w-full py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-cyan-500 to-sky-500 hover:from-cyan-400 hover:to-sky-400 text-white shadow-md shadow-cyan-500/20 cursor-pointer transition">${btnLabel}</button>` +
                    siteBtnHtml +
                `</div>` +
            `</div>`;

        const openBtn = sidebarInfoEl.querySelector('[data-open-plan]');
        if (openBtn) {
            openBtn.addEventListener('click', () => {
                currentFloorIdx = e.kind === 'building' && labels.length > 1 ? 1 : 0;
                switchView('plan');
            });
        }
        const siteBtn = sidebarInfoEl.querySelector('[data-open-site]');
        if (siteBtn) {
            siteBtn.addEventListener('click', () => {
                currentFloorIdx = 0;
                switchView('plan');
            });
        }
    }

    function renderDirectory() {
        if (!directoryListEl) return;
        const q = searchFilter.trim().toLowerCase();
        const filtered = allEntities.filter(it => {
            if (categoryFilter === 'landmarks') {
                if (it.kind !== 'building' || !['city_hall', 'library', 'shopping_mall', 'supermarket', 'moving_storage'].includes(it.type)) return false;
            } else if (categoryFilter === 'parks') {
                if (it.kind !== 'park') return false;
            } else if (categoryFilter === 'buildings') {
                if (it.kind !== 'building') return false;
            } else if (categoryFilter === 'plots') {
                if (it.kind !== 'plot') return false;
            }
            if (!q) return true;
            return (it.name || '').toLowerCase().includes(q) || (it.subtitle || '').toLowerCase().includes(q);
        });

        const shown = filtered.slice(0, 80);
        if (!shown.length) {
            directoryListEl.innerHTML = `<div class="text-[11px] text-slate-500 text-center py-4">No matching structures or parks</div>`;
            return;
        }

        directoryListEl.innerHTML = shown.map(it => {
            const isSel = selectedEntity && selectedEntity.id === it.id;
            const tag = it.kind === 'park'
                ? '<span class="text-[9px] font-bold text-emerald-300">PARK</span>'
                : it.kind === 'plot'
                    ? '<span class="text-[9px] font-bold text-amber-300">LOT</span>'
                    : `<span class="text-[9px] font-bold text-sky-300">${it.floors || 1}F</span>`;

            return (
                `<button type="button" data-dir-id="${it.id}" class="w-full text-left px-2.5 py-1.5 rounded-lg border transition cursor-pointer flex items-center justify-between gap-2 ${
                    isSel
                        ? 'bg-cyan-500/20 border-cyan-400/60 text-white'
                        : 'bg-slate-950/60 hover:bg-slate-800/80 border-slate-800 text-slate-200'
                }">` +
                    `<div class="min-w-0">` +
                        `<div class="text-[11px] font-semibold truncate">${it.name}</div>` +
                        `<div class="text-[9px] text-slate-400 truncate">${it.subtitle}</div>` +
                    `</div>` +
                    `<div class="shrink-0">${tag}</div>` +
                `</button>`
            );
        }).join('');

        directoryListEl.querySelectorAll('[data-dir-id]').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-dir-id');
                const found = allEntities.find(it => it.id === id);
                if (!found) return;
                const stayOnSite = activeView === 'plan' && currentFloorIdx === 0;
                selectedEntity = found;
                currentFloorIdx = found.kind === 'building' && !stayOnSite ? 1 : 0;
                if (mapCtrl) mapCtrl.setSelected(found.id, true);
                renderSidebarSelected();
                renderDirectory();
                if (activeView === 'plan') syncPlanView();
            });
        });
    }

    function switchView(nextView) {
        activeView = nextView;
        if (!viewWrap) return;
        const mapPane = viewWrap.querySelector('[data-pane="map"]');
        const planPane = viewWrap.querySelector('[data-pane="plan"]');
        if (mapPane) mapPane.classList.toggle('hidden', activeView !== 'map');
        if (planPane) planPane.classList.toggle('hidden', activeView !== 'plan');

        if (activeView === 'plan') {
            syncPlanView();
        } else if (mapCtrl) {
            mapCtrl.render();
        }
    }

    openDevicePanel({
        id: 'city_hall_interface',
        title: `${mapData.cityName} — City Hall Planning Interface`,
        subtitle: `Self-Serve Municipal Cartography, District Zoning & 2D Blueprints • ${Math.round(mapData.terraceR * 2)} m Terrace`,
        widthClass: 'max-w-5xl',
        buildBody: (container) => {
            const root = document.createElement('div');
            root.className = 'grid grid-cols-1 lg:grid-cols-12 gap-3';

            // LEFT 8 COLUMNS: 2D City Base Map / 2D Blueprint Switcher
            const leftCol = document.createElement('div');
            leftCol.className = 'lg:col-span-8 space-y-2';
            viewWrap = leftCol;

            // Map Pane
            const mapPane = document.createElement('div');
            mapPane.setAttribute('data-pane', 'map');
            mapPane.className = 'space-y-2';

            const toolbar = document.createElement('div');
            toolbar.className = 'flex flex-wrap items-center justify-between gap-2 bg-slate-950/75 rounded-xl px-2.5 py-1.5 border border-slate-800 text-[10px]';
            toolbar.innerHTML =
                `<div class="flex flex-wrap items-center gap-2">` +
                    `<label class="flex items-center gap-1 text-slate-300 cursor-pointer"><input type="checkbox" data-layer="districts" checked class="accent-cyan-400">Districts</label>` +
                    `<label class="flex items-center gap-1 text-slate-300 cursor-pointer"><input type="checkbox" data-layer="roads" checked class="accent-cyan-400">Roads</label>` +
                    `<label class="flex items-center gap-1 text-slate-300 cursor-pointer"><input type="checkbox" data-layer="buildings" checked class="accent-cyan-400">Buildings</label>` +
                    `<label class="flex items-center gap-1 text-slate-300 cursor-pointer"><input type="checkbox" data-layer="parks" checked class="accent-cyan-400">Parks</label>` +
                    `<label class="flex items-center gap-1 text-slate-300 cursor-pointer"><input type="checkbox" data-layer="plots" checked class="accent-cyan-400">Empty Lots</label>` +
                `</div>` +
                `<div class="flex items-center gap-1">` +
                    `<button type="button" data-zoom-in class="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-sky-200 font-bold cursor-pointer">+</button>` +
                    `<button type="button" data-zoom-out class="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-sky-200 font-bold cursor-pointer">−</button>` +
                    `<button type="button" data-zoom-reset class="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold cursor-pointer">Reset</button>` +
                `</div>`;
            mapPane.appendChild(toolbar);

            const canvasBox = document.createElement('div');
            canvasBox.className = 'relative rounded-xl overflow-hidden border border-cyan-500/35 bg-slate-950';
            mapCanvas = document.createElement('canvas');
            mapCanvas.width = 760;
            mapCanvas.height = 500;
            mapCanvas.className = 'w-full h-[360px] sm:h-[440px] block';
            canvasBox.appendChild(mapCanvas);

            hoverPillEl = document.createElement('div');
            hoverPillEl.className =
                'absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-slate-950/90 border border-cyan-400/40 ' +
                'text-[10px] font-semibold text-cyan-100 pointer-events-none hidden';
            canvasBox.appendChild(hoverPillEl);
            mapPane.appendChild(canvasBox);

            // District Legend strip
            const legend = document.createElement('div');
            legend.className = 'flex flex-wrap items-center gap-1.5 text-[9px]';
            legend.innerHTML = Object.entries(DISTRICT_META).map(([k, dm]) =>
                `<span class="px-2 py-0.5 rounded-full border ${dm.badge}">${dm.label} (${mapData.districtCounts[k] || 0})</span>`
            ).join('');
            mapPane.appendChild(legend);
            leftCol.appendChild(mapPane);

            // 2D Floor Plan / Site Plan Pane
            const planPane = document.createElement('div');
            planPane.setAttribute('data-pane', 'plan');
            planPane.className = 'hidden space-y-2';

            floorBarEl = document.createElement('div');
            floorBarEl.className = 'bg-slate-950/80 rounded-xl px-3 py-2 border border-cyan-500/35';
            planPane.appendChild(floorBarEl);

            // CAD Blueprint Layer, Hitbox Probe, Measure & Zoom Toolbar
            const planToolbar = document.createElement('div');
            planToolbar.className =
                'flex flex-wrap items-center justify-between gap-2 bg-slate-950/75 rounded-xl px-2.5 py-1.5 border border-slate-800 text-[10px]';
            planToolbar.innerHTML =
                `<div class="flex flex-wrap items-center gap-2">` +
                    `<label class="flex items-center gap-1 text-slate-300 cursor-pointer"><input type="checkbox" data-pl-opt="fixtures" checked class="accent-cyan-400">Fixtures</label>` +
                    `<label class="flex items-center gap-1 text-slate-300 cursor-pointer"><input type="checkbox" data-pl-opt="labels" checked class="accent-cyan-400">Labels</label>` +
                    `<label class="flex items-center gap-1 text-slate-300 cursor-pointer"><input type="checkbox" data-pl-opt="grid" checked class="accent-cyan-400">1m Grid</label>` +
                    `<span class="text-slate-600">|</span>` +
                    `<label class="flex items-center gap-1 text-emerald-300 font-semibold">` +
                        `Hitbox:` +
                        `<select data-pl-hitbox class="bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[10px] text-emerald-200 focus:outline-none focus:border-emerald-400 cursor-pointer">` +
                            `<option value="player">Player (Ø 0.90m)</option>` +
                            `<option value="bike">Hoverbike (Ø 2.00m)</option>` +
                            `<option value="off">Off</option>` +
                        `</select>` +
                    `</label>` +
                    `<button type="button" data-pl-measure class="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-200 font-semibold cursor-pointer transition">📏 Measure</button>` +
                `</div>` +
                `<div class="flex items-center gap-1">` +
                    `<button type="button" data-pl-zin class="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-sky-200 font-bold cursor-pointer">+</button>` +
                    `<button type="button" data-pl-zout class="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-sky-200 font-bold cursor-pointer">−</button>` +
                    `<button type="button" data-pl-reset class="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold cursor-pointer">Reset</button>` +
                `</div>`;
            planPane.appendChild(planToolbar);

            const planBox = document.createElement('div');
            planBox.className = 'rounded-xl overflow-hidden border border-cyan-500/40 bg-slate-950';
            planCanvas = document.createElement('canvas');
            planCanvas.width = 760;
            planCanvas.height = 468;
            planCanvas.className = 'w-full h-[340px] sm:h-[410px] block';
            planBox.appendChild(planCanvas);
            planPane.appendChild(planBox);

            planTelemetryEl = document.createElement('div');
            planTelemetryEl.className =
                'flex flex-wrap items-center justify-between gap-2 text-[10px] mono bg-slate-950/75 rounded-lg px-2.5 py-1 border border-slate-800 text-slate-400';
            planTelemetryEl.textContent = 'Scroll to zoom • Drag to pan • Shift+Drag or Measure to inspect exact widths • ↑/↓ keys flip floors';
            planPane.appendChild(planTelemetryEl);

            leftCol.appendChild(planPane);

            onPlanKeyDown = (e) => {
                if (activeView !== 'plan' || !selectedEntity) return;
                if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
                if (e.code !== 'ArrowUp' && e.code !== 'ArrowDown') return;
                const labels = getEntityFloorLabels(selectedEntity);
                if (labels.length <= 1) return;
                e.preventDefault();
                const next = Math.max(0, Math.min(labels.length - 1, currentFloorIdx + (e.code === 'ArrowUp' ? 1 : -1)));
                if (next !== currentFloorIdx) {
                    currentFloorIdx = next;
                    syncPlanView();
                }
            };
            window.addEventListener('keydown', onPlanKeyDown);

            // RIGHT 4 COLUMNS: City Stats, Selected Structure Card & Searchable Directory
            const rightCol = document.createElement('div');
            rightCol.className = 'lg:col-span-4 space-y-2.5';

            const statsBar = document.createElement('div');
            statsBar.className = 'grid grid-cols-3 gap-2 bg-slate-950/75 rounded-xl p-2.5 border border-slate-800 text-center';
            statsBar.innerHTML =
                `<div><div class="text-[9px] uppercase tracking-wider text-slate-400">Buildings</div><div class="mono text-xs font-bold text-sky-300">${mapData.buildings.length}</div></div>` +
                `<div><div class="text-[9px] uppercase tracking-wider text-slate-400">Parks</div><div class="mono text-xs font-bold text-emerald-300">${mapData.parks.length}</div></div>` +
                `<div><div class="text-[9px] uppercase tracking-wider text-slate-400">Empty Lots</div><div class="mono text-xs font-bold text-amber-300">${mapData.plots.length}</div></div>`;
            rightCol.appendChild(statsBar);

            sidebarInfoEl = document.createElement('div');
            rightCol.appendChild(sidebarInfoEl);

            const dirBox = document.createElement('div');
            dirBox.className = 'bg-slate-900/75 rounded-xl p-2.5 border border-slate-800 space-y-2';
            dirBox.innerHTML =
                `<div class="flex items-center justify-between gap-2">` +
                    `<span class="text-[10px] font-bold uppercase tracking-wider text-slate-300">City Directory</span>` +
                    `<select data-dir-cat class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-0.5 text-[10px] text-slate-200 focus:outline-none focus:border-cyan-400 cursor-pointer">` +
                        `<option value="all">All (${allEntities.length})</option>` +
                        `<option value="landmarks">Civic &amp; Landmarks</option>` +
                        `<option value="buildings">Buildings (${mapData.buildings.length})</option>` +
                        `<option value="parks">Parks (${mapData.parks.length})</option>` +
                        `<option value="plots">Empty Lots (${mapData.plots.length})</option>` +
                    `</select>` +
                `</div>` +
                `<input type="text" data-dir-search placeholder="Filter buildings, parks, lots..." class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-[11px] text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400">` +
                `<div data-dir-list class="space-y-1 max-h-[225px] overflow-y-auto pr-0.5"></div>`;
            directoryListEl = dirBox.querySelector('[data-dir-list]');
            rightCol.appendChild(dirBox);

            root.appendChild(leftCol);
            root.appendChild(rightCol);
            container.appendChild(root);

            // Wire Interactive 2D City Map Controller
            mapCtrl = createCityMapController(mapCanvas, mapData, {
                onSelect: (hit) => {
                    selectedEntity = hit;
                    currentFloorIdx = 0;
                    renderSidebarSelected();
                    renderDirectory();
                },
                onHover: (hit) => {
                    if (!hoverPillEl) return;
                    if (hit) {
                        hoverPillEl.textContent = `${hit.name} — Click to Inspect`;
                        hoverPillEl.classList.remove('hidden');
                    } else {
                        hoverPillEl.classList.add('hidden');
                    }
                }
            });
            if (selectedEntity) mapCtrl.setSelected(selectedEntity.id, false);

            // Wire Interactive 2D CAD Blueprint Controller
            planCtrl = createPlanCanvasController(planCanvas, {
                onTelemetry: (t) => {
                    if (!planTelemetryEl) return;
                    const parts = [];
                    if (t.floorDef) {
                        parts.push(t.floorDef.isSitePlan ? 'SHEET: EXTERIOR SITE PLAN' : `ELEV +${t.floorDef.y0.toFixed(2)}m`);
                    }
                    parts.push(`ZOOM ${t.zoom.toFixed(1)}×`);
                    if (t.hoverPt) {
                        parts.push(`POS (${t.hoverPt.x.toFixed(1)}m, ${t.hoverPt.y.toFixed(1)}m)`);
                    }
                    if (t.clearance && t.hitboxMode !== 'off') {
                        parts.push(
                            t.clearance.blocked
                                ? `CLEARANCE: BLOCKED (${t.clearance.hitLabel})`
                                : `CLEARANCE: OK (${t.hitboxMode === 'bike' ? 'Ø2.00m' : 'Ø0.90m'})`
                        );
                    }
                    if (t.measureDist != null && t.measureDist > 0.05) {
                        parts.push(`RULER: ${t.measureDist.toFixed(2)}m`);
                    }
                    planTelemetryEl.textContent = parts.join('  •  ');
                }
            });

            // Wire CAD Plan Toolbar Controls
            planToolbar.querySelectorAll('[data-pl-opt]').forEach(cb => {
                cb.addEventListener('change', () => planCtrl.setOption(cb.getAttribute('data-pl-opt'), cb.checked));
            });
            planToolbar.querySelector('[data-pl-hitbox]').addEventListener('change', (e) => {
                planCtrl.setOption('hitboxMode', e.target.value);
            });
            const measureBtn = planToolbar.querySelector('[data-pl-measure]');
            let measuring = false;
            measureBtn.addEventListener('click', () => {
                measuring = !measuring;
                planCtrl.setOption('measureMode', measuring);
                measureBtn.classList.toggle('bg-amber-500/25', measuring);
                measureBtn.classList.toggle('border-amber-400/60', measuring);
            });
            planToolbar.querySelector('[data-pl-zin]').addEventListener('click', () => planCtrl.zoomBy(1.35));
            planToolbar.querySelector('[data-pl-zout]').addEventListener('click', () => planCtrl.zoomBy(1 / 1.35));
            planToolbar.querySelector('[data-pl-reset]').addEventListener('click', () => planCtrl.resetView());

            // Wire Toolbar & Directory Controls
            toolbar.querySelectorAll('[data-layer]').forEach(cb => {
                cb.addEventListener('change', () => mapCtrl.setLayer(cb.getAttribute('data-layer'), cb.checked));
            });
            toolbar.querySelector('[data-zoom-in]').addEventListener('click', () => mapCtrl.zoomBy(1.35));
            toolbar.querySelector('[data-zoom-out]').addEventListener('click', () => mapCtrl.zoomBy(1 / 1.35));
            toolbar.querySelector('[data-zoom-reset]').addEventListener('click', () => mapCtrl.resetView());

            dirBox.querySelector('[data-dir-search]').addEventListener('input', (e) => {
                searchFilter = e.target.value || '';
                renderDirectory();
            });
            dirBox.querySelector('[data-dir-cat]').addEventListener('change', (e) => {
                categoryFilter = e.target.value || 'all';
                renderDirectory();
            });

            renderSidebarSelected();
            renderDirectory();
            switchView(activeView);
        },
        onUpdate: () => {},
        onClose: () => {
            if (onPlanKeyDown) {
                window.removeEventListener('keydown', onPlanKeyDown);
                onPlanKeyDown = null;
            }
            if (mapCtrl) {
                mapCtrl.destroy();
                mapCtrl = null;
            }
            if (planCtrl) {
                planCtrl.destroy();
                planCtrl = null;
            }
        }
    });
}