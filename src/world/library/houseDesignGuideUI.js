/**
 * File: src/world/library/houseDesignGuideUI.js
 * Central Library — Interactive Illustrated Exhibit: Hand-Crafted Blueprints vs. Procedural Generation
 *
 * Triggered from the Centerpiece 3D Maquette Table OR any of the 7 Exhibition Boards inside
 * Library Hall 1A (adjacent to the main entrance vestibule).
 */

import { openDevicePanel } from '../../ui/cursorMode.js';
import { HOUSE_DESIGN_STEPS } from './houseDesignGuideData.js';
import { renderHouseDesignStepDiagram } from './houseDesignGuideCanvas.js';

export function openHouseDesignGuideUI(initialStep = 1) {
    let activeIdx = Math.max(0, Math.min(HOUSE_DESIGN_STEPS.length - 1, (initialStep || 1) - 1));
    let diagramCanvas = null;
    let stepBarEl = null;
    let infoColEl = null;
    let keyHandler = null;

    const renderAll = () => {
        const st = HOUSE_DESIGN_STEPS[activeIdx];
        if (diagramCanvas) {
            renderHouseDesignStepDiagram(diagramCanvas, st, { compact: false });
        }

        if (stepBarEl) {
            stepBarEl.innerHTML = '';
            HOUSE_DESIGN_STEPS.forEach((item, idx) => {
                const isAct = idx === activeIdx;
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = isAct
                    ? 'px-2.5 py-1.5 rounded-lg bg-sky-500/25 border border-sky-400 text-sky-100 text-[11px] font-bold cursor-pointer'
                    : 'px-2.5 py-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-slate-700 text-slate-300 text-[11px] font-semibold cursor-pointer';
                btn.textContent = `0${item.step} ${item.shortTitle}`;
                btn.addEventListener('click', () => {
                    activeIdx = idx;
                    renderAll();
                });
                stepBarEl.appendChild(btn);
            });
        }

        if (infoColEl) {
            const principlesHtml = st.principles.map((p, i) => (
                `<div class="flex items-start gap-2.5 bg-slate-950/75 rounded-lg px-3 py-2 border border-slate-800/90">` +
                    `<span class="mt-0.5 w-5 h-5 shrink-0 rounded-full bg-sky-500/20 border border-sky-400/50 text-sky-300 text-[10px] font-bold flex items-center justify-center">${i + 1}</span>` +
                    `<p class="text-[11.5px] leading-relaxed text-slate-200">${p}</p>` +
                `</div>`
            )).join('');

            const checksHtml = st.checklist.map(c => (
                `<div class="flex items-center gap-2 text-[11px] text-emerald-200">` +
                    `<span class="text-emerald-400 font-bold">✓</span>` +
                    `<span>${c}</span>` +
                `</div>`
            )).join('');

            infoColEl.innerHTML =
                `<div class="space-y-3">` +
                    `<div class="bg-slate-950/85 rounded-xl p-3 border border-sky-500/35">` +
                        `<div class="text-[10px] font-bold uppercase tracking-wider text-sky-400">Principle ${st.step} of ${HOUSE_DESIGN_STEPS.length}</div>` +
                        `<div class="text-[15px] font-bold text-slate-100 mt-0.5">${st.title.replace(/^(?:Step|Principle) \d+\s*[—-]\s*/, '')}</div>` +
                        `<p class="text-[11.5px] text-slate-300 mt-1 leading-relaxed">${st.subtitle}</p>` +
                    `</div>` +
                    `<div class="space-y-2">` +
                        `<div class="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1">Architectural Reasoning</div>` +
                        principlesHtml +
                    `</div>` +
                    `<div class="bg-emerald-950/35 rounded-xl p-3 border border-emerald-500/30 space-y-1.5">` +
                        `<div class="text-[10px] font-bold uppercase tracking-wider text-emerald-300">Verification Gate</div>` +
                        checksHtml +
                    `</div>` +
                    `<div class="flex items-center justify-between pt-1 gap-2">` +
                        `<button type="button" data-prev ${activeIdx === 0 ? 'disabled' : ''} class="px-3.5 py-2 rounded-lg text-[11.5px] font-bold ${activeIdx === 0 ? 'bg-slate-900 text-slate-600 cursor-not-allowed' : 'bg-slate-800 hover:bg-slate-700 text-slate-100 cursor-pointer'}">← Previous Step</button>` +
                        `<div class="text-[10.5px] font-mono text-slate-400">Use ← / → keys</div>` +
                        `<button type="button" data-next ${activeIdx === HOUSE_DESIGN_STEPS.length - 1 ? 'disabled' : ''} class="px-3.5 py-2 rounded-lg text-[11.5px] font-bold ${activeIdx === HOUSE_DESIGN_STEPS.length - 1 ? 'bg-slate-900 text-slate-600 cursor-not-allowed' : 'bg-sky-600 hover:bg-sky-500 text-white cursor-pointer'}">Next Step →</button>` +
                    `</div>` +
                `</div>`;

            const prevBtn = infoColEl.querySelector('[data-prev]');
            const nextBtn = infoColEl.querySelector('[data-next]');
            if (prevBtn) prevBtn.addEventListener('click', () => { if (activeIdx > 0) { activeIdx--; renderAll(); } });
            if (nextBtn) nextBtn.addEventListener('click', () => { if (activeIdx < HOUSE_DESIGN_STEPS.length - 1) { activeIdx++; renderAll(); } });
        }
    };

    openDevicePanel({
        id: 'library_house_design_guide',
        title: 'Central Library • Hall 2A — Project Creation Notes',
        subtitle: 'Hand-Crafted Blueprints vs. Procedural Generation',
        widthClass: 'max-w-5xl',
        buildBody: (container) => {
            const wrap = document.createElement('div');
            wrap.className = 'space-y-3';

            // Top Step Selector Bar (Steps 01 .. 07)
            stepBarEl = document.createElement('div');
            stepBarEl.className = 'flex flex-wrap items-center gap-1.5 bg-slate-950/75 rounded-xl p-2 border border-slate-800';
            wrap.appendChild(stepBarEl);

            // Main Split: Left 7 cols = Visual Blueprint Diagram Canvas, Right 5 cols = Architectural Guide
            const grid = document.createElement('div');
            grid.className = 'grid grid-cols-1 lg:grid-cols-12 gap-3';

            const leftCol = document.createElement('div');
            leftCol.className = 'lg:col-span-7';
            const canvasBox = document.createElement('div');
            canvasBox.className = 'rounded-xl overflow-hidden border border-sky-500/35 bg-slate-950 shadow-inner';
            diagramCanvas = document.createElement('canvas');
            diagramCanvas.width = 860;
            diagramCanvas.height = 560;
            diagramCanvas.className = 'w-full h-auto block';
            canvasBox.appendChild(diagramCanvas);
            leftCol.appendChild(canvasBox);

            infoColEl = document.createElement('div');
            infoColEl.className = 'lg:col-span-5';

            grid.appendChild(leftCol);
            grid.appendChild(infoColEl);
            wrap.appendChild(grid);
            container.appendChild(wrap);

            keyHandler = (e) => {
                if (e.key === 'ArrowRight' && activeIdx < HOUSE_DESIGN_STEPS.length - 1) {
                    activeIdx++;
                    renderAll();
                } else if (e.key === 'ArrowLeft' && activeIdx > 0) {
                    activeIdx--;
                    renderAll();
                }
            };
            window.addEventListener('keydown', keyHandler);
            renderAll();
        },
        onClose: () => {
            if (keyHandler) {
                window.removeEventListener('keydown', keyHandler);
                keyHandler = null;
            }
        }
    });
}
