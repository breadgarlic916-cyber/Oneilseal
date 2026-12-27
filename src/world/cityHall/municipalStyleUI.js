/**
 * File: src/world/cityHall/municipalStyleUI.js
 * City Hall — Municipal Planning Office Urban Layout & Style Selector UI (with Live 2D Preview!)
 *
 * Accessed from the Floor 2 East Wing (Municipal Planning Office) inside City Hall.
 * Lets the player preview any city style's actual 2D street network, elevation topography,
 * river canal crossings, parks, and landmark placement BEFORE applying it live to the city.
 */

import { openDevicePanel } from '../../ui/cursorMode.js';
import { getAllCityStyles, getCityStyle, DEFAULT_CITY_STYLE } from '../cityStyles/registry.js';
import { applyCityLayoutStyle } from '../cityStyles/styleSwitcher.js';
import { buildStylePreviewSnapshot, renderStylePreviewCanvas } from './stylePreviewCanvas.js';

/**
 * Open the Municipal Planning City Style Studio modal for `city`.
 */
export function openMunicipalStyleUI(city) {
    if (!city) return;
    const styles = getAllCityStyles();
    let selectedId = city.layoutStyle || DEFAULT_CITY_STYLE;
    let showElevation = true;

    let cardsWrap = null;
    let statusEl = null;
    let previewCanvas = null;
    let previewTitleEl = null;
    let previewDescEl = null;
    let previewMetaEl = null;
    let applyBtnEl = null;

    function syncPreview() {
        const st = getCityStyle(selectedId);
        const activeId = city.layoutStyle || DEFAULT_CITY_STYLE;
        const isActive = st.id === activeId;

        if (previewCanvas) {
            const snap = buildStylePreviewSnapshot(city, st.id);
            renderStylePreviewCanvas(previewCanvas, snap, { showElevation });
        }
        if (previewTitleEl) {
            previewTitleEl.innerHTML =
                `<span>${st.name}</span>` +
                (isActive
                    ? `<span class="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-emerald-500/25 text-emerald-200 border border-emerald-400/50">Current Active</span>`
                    : `<span class="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-sky-500/20 text-sky-200 border border-sky-400/45">Concept Preview</span>`);
        }
        if (previewDescEl) {
            previewDescEl.textContent = st.tagline;
        }
        if (previewMetaEl) {
            previewMetaEl.innerHTML =
                `<div><span class="text-slate-500 block">STREETS</span><span class="text-sky-200">${st.streetSummary}</span></div>` +
                `<div><span class="text-slate-500 block">ELEVATION</span><span class="text-amber-200">${st.elevationSummary}</span></div>` +
                `<div><span class="text-slate-500 block">PARKS</span><span class="text-emerald-200">${st.parkSummary}</span></div>` +
                `<div><span class="text-slate-500 block">RIVER CANAL</span><span class="text-cyan-200">${st.canalSummary}</span></div>`;
        }
        if (applyBtnEl) {
            applyBtnEl.disabled = isActive;
            applyBtnEl.textContent = isActive ? `${st.shortName} is Currently Active` : `Apply ${st.name} to City`;
            applyBtnEl.className = isActive
                ? 'w-full py-2.5 rounded-xl text-xs font-bold bg-slate-800/75 text-slate-500 border border-slate-700 cursor-not-allowed'
                : 'w-full py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-cyan-500 to-sky-500 hover:from-cyan-400 hover:to-sky-400 text-white shadow-md shadow-cyan-500/25 cursor-pointer transition';
        }
    }

    function renderAll() {
        const activeId = city.layoutStyle || DEFAULT_CITY_STYLE;
        const activeStyle = getCityStyle(activeId);

        if (statusEl) {
            statusEl.innerHTML =
                `<span>Active City Style: <b class="text-white">${activeStyle.name}</b></span>` +
                `<span class="text-slate-400">Select any style to preview its 2D concept layout before applying</span>`;
        }

        if (cardsWrap) {
            cardsWrap.innerHTML = styles.map(st => {
                const isActive = st.id === activeId;
                const isSel = st.id === selectedId;
                return (
                    `<button type="button" data-style-card="${st.id}" class="w-full text-left rounded-xl p-3 border transition cursor-pointer space-y-1 ${
                        isSel
                            ? 'bg-cyan-500/18 border-cyan-400/75 shadow-md shadow-cyan-500/15'
                            : 'bg-slate-950/70 hover:bg-slate-900/90 border-slate-800'
                    }">` +
                        `<div class="flex items-center justify-between gap-2">` +
                            `<span class="text-xs font-bold text-white">${st.name}</span>` +
                            (isActive
                                ? `<span class="px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase bg-emerald-500/25 text-emerald-200 border border-emerald-400/50">Active</span>`
                                : `<span class="px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase border ${st.badgeClass}">${st.shortName}</span>`) +
                        `</div>` +
                        `<div class="text-[10px] text-slate-400 leading-snug">${st.streetSummary} &bull; ${st.elevationSummary}</div>` +
                    `</button>`
                );
            }).join('');

            cardsWrap.querySelectorAll('[data-style-card]').forEach(btn => {
                btn.addEventListener('click', () => {
                    selectedId = btn.getAttribute('data-style-card');
                    renderAll();
                });
            });
        }

        syncPreview();
    }

    openDevicePanel({
        id: 'municipal_city_style',
        title: 'Municipal Planning Office — City Layout Style Studio',
        subtitle: 'Preview Streets, Urban Elevation, Parks & River Canal Concept Before Applying',
        widthClass: 'max-w-5xl',
        buildBody: (container) => {
            statusEl = document.createElement('div');
            statusEl.className =
                'flex flex-wrap items-center justify-between gap-2 text-[11px] bg-slate-950/80 ' +
                'rounded-xl px-3 py-2 border border-cyan-500/35 text-cyan-200';
            container.appendChild(statusEl);

            const grid = document.createElement('div');
            grid.className = 'grid grid-cols-1 lg:grid-cols-12 gap-3 items-start';

            // LEFT 5 COLUMNS: Style Selector List + Selected Style Breakdown + Apply Button
            const leftCol = document.createElement('div');
            leftCol.className = 'lg:col-span-5 space-y-2.5';

            cardsWrap = document.createElement('div');
            cardsWrap.className = 'space-y-2';
            leftCol.appendChild(cardsWrap);

            const specCard = document.createElement('div');
            specCard.className = 'bg-slate-900/80 rounded-xl p-3 border border-slate-800 space-y-2';
            previewDescEl = document.createElement('p');
            previewDescEl.className = 'text-[11px] text-slate-300 leading-relaxed';
            previewMetaEl = document.createElement('div');
            previewMetaEl.className = 'grid grid-cols-2 gap-1.5 text-[10px] mono bg-slate-950/75 rounded-lg p-2 border border-slate-800';
            specCard.appendChild(previewDescEl);
            specCard.appendChild(previewMetaEl);
            leftCol.appendChild(specCard);

            applyBtnEl = document.createElement('button');
            applyBtnEl.type = 'button';
            applyBtnEl.addEventListener('click', () => {
                if (applyCityLayoutStyle(city, selectedId)) {
                    renderAll();
                }
            });
            leftCol.appendChild(applyBtnEl);

            // RIGHT 7 COLUMNS: Live 2D Concept Preview Canvas of THIS Exact City
            const rightCol = document.createElement('div');
            rightCol.className = 'lg:col-span-7 space-y-2';

            const prevBar = document.createElement('div');
            prevBar.className = 'flex items-center justify-between gap-2 bg-slate-950/80 rounded-xl px-3 py-1.5 border border-slate-800';
            previewTitleEl = document.createElement('div');
            previewTitleEl.className = 'flex items-center gap-2 text-xs font-bold text-white';

            const elevLabel = document.createElement('label');
            elevLabel.className = 'flex items-center gap-1.5 text-[10px] text-amber-200 font-semibold cursor-pointer shrink-0';
            elevLabel.innerHTML = `<input type="checkbox" checked class="accent-amber-400">Elevation Tint`;
            elevLabel.querySelector('input').addEventListener('change', (e) => {
                showElevation = e.target.checked;
                syncPreview();
            });

            prevBar.appendChild(previewTitleEl);
            prevBar.appendChild(elevLabel);
            rightCol.appendChild(prevBar);

            const canvasBox = document.createElement('div');
            canvasBox.className = 'rounded-xl overflow-hidden border border-cyan-500/40 bg-slate-950';
            previewCanvas = document.createElement('canvas');
            previewCanvas.width = 560;
            previewCanvas.height = 460;
            previewCanvas.className = 'w-full h-[320px] sm:h-[385px] block';
            canvasBox.appendChild(previewCanvas);
            rightCol.appendChild(canvasBox);

            const footNote = document.createElement('div');
            footNote.className = 'text-[10px] text-slate-400 bg-slate-950/60 rounded-lg px-2.5 py-1.5 border border-slate-800';
            footNote.textContent =
                'Live preview uses this exact city’s terrace, river canal & landmarks. Applying redesigns the city immediately while keeping you in the same spot inside City Hall.';
            rightCol.appendChild(footNote);

            grid.appendChild(leftCol);
            grid.appendChild(rightCol);
            container.appendChild(grid);

            renderAll();
        },
        onUpdate: () => {},
        onClose: () => {}
    });
}
