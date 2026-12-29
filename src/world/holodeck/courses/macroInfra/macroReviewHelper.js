/**
 * File: src/world/holodeck/courses/macroInfra/macroReviewHelper.js
 * Shared Elevated Bird's-Eye Observation Gallery + Interactive [E] Concept Review Inspector
 * for Island Macro-Infrastructure Modules 1, 2, and 4.
 */

import { openDevicePanel } from '../../../../ui/cursorMode.js';
import { showToast } from '../../../../ui/hud.js';

export const MACRO_MAP_LEGEND = [
    { color: '#0284c7', label: 'Meandering River / Lake' },
    { color: '#22c55e', label: '32 km Linear Walkway Park' },
    { color: '#facc15', label: 'Park River-Crossing Bridges' },
    { color: '#94a3b8', label: 'Highway & Maglev Spine' },
    { color: '#e5ded0', label: 'Cities / Urban Terraces' },
    { color: '#ca8a04', label: 'Macro Grain & Crop Belts' },
    { color: '#84cc16', label: 'Orchards & Pasture Belts' },
    { color: '#f59e0b', label: 'Regional Distribution Centers' },
    { color: '#38bdf8', label: 'Solar Array / Cylinder Glass' },
    { color: '#a855f7', label: 'Inter-Cylinder Shuttle Port' }
];

/**
 * Build a walkable Elevated Glass Observation Deck (`y = 4.50 m`) with a smooth 20-step staircase
 * (`0.225 m` rise × `0.38 m` run) and ONE continuous mitered glass + bronze balustrade loop.
 *
 * Supported layouts:
 *  - `mode: 'ew_west_stair'`: Deck `x ∈ [x0, x1], z ∈ [z0, z1]`, stair climbs East (`x0 - 7.60 → x0`) centered on `stairCenter`.
 *  - `mode: 'ns_west_stair'`: Deck `x ∈ [x0, x1], z ∈ [z0, z1]`, stair climbs East (`x0 - 7.60 → x0`) into West side at `z = stairCenter`.
 *  - `mode: 'ns_south_stair'`: Deck `x ∈ [x0, x1], z ∈ [z0, z1]`, stair climbs North (`z1 + 7.60 → z1`) centered on `stairCenter`.
 */
export function addElevatedOverlookDeck(H, opts) {
    const {
        mode,
        x0, x1, z0, z1,
        yTop = 4.50,
        stairCenter = 0,
        stairW = 1.80,
        piers = [],
        signLabel = 'ELEVATED BIRD’S-EYE OVERLOOK (PRESS [E] TO REVIEW CONCEPTS)'
    } = opts;

    const steps = 20;
    const stepRun = 0.38;
    const totalRun = steps * stepRun; // 7.60 m
    const stepRise = yTop / steps;    // 0.225 m (<= 0.34 m HOLO_STEP_UP_MAX)
    const deckThick = 0.24;
    const deckW = x1 - x0;
    const deckD = z1 - z0;
    const deckCx = (x0 + x1) * 0.5;
    const deckCz = (z0 + z1) * 0.5;
    const treadW = stairW - 0.12; // 6 cm inset inside side-mounted glass rails -> ZERO z-fighting!

    // 1) Elevated Observation Deck slab (`y = yTop - 0.24 .. yTop`) + crisp perimeter trim
    H.addBox(deckCx, yTop - deckThick, deckCz, deckW, deckThick, deckD, '#cbd5e1', true);
    H.addBox(deckCx, yTop - deckThick - 0.06, deckCz, deckW + 0.10, 0.06, deckD + 0.10, '#334155', false);

    // 2) Support Piers (slender architectural steel columns placed cleanly clear of tables & aisles)
    for (const [px, pz] of piers) {
        H.addCyl(px, 0.00, pz, 0.14, yTop - deckThick, '#334155', true, {}, 16);
    }

    // 3) Smooth 20-step Staircase + ONE unified continuous mitered 3D Glass Guardrail Loop
    const halfSW = stairW * 0.5;
    if (mode === 'ew_west_stair' || mode === 'ns_west_stair') {
        const sZ0 = stairCenter - halfSW;
        const sZ1 = stairCenter + halfSW;
        for (let s = 0; s < steps; s++) {
            const topY = (s + 1) * stepRise;
            const sx = x0 - totalRun + (s + 0.5) * stepRun;
            H.addBox(sx, 0.00, stairCenter, stepRun, topY, treadW, '#d6cfc2', true);
        }
        // Unified continuous 3D guardrail path around stair + entire observation deck
        const path = [
            [x0 - totalRun, 0.00, sZ0],
            [x0, yTop, sZ0]
        ];
        if (Math.abs(sZ0 - z0) > 0.04) path.push([x0, yTop, z0]);
        path.push([x1, yTop, z0], [x1, yTop, z1]);
        if (Math.abs(sZ1 - z1) > 0.04) path.push([x0, yTop, z1]);
        path.push([x0, yTop, sZ1], [x0 - totalRun, 0.00, sZ1]);
        H.addGuardrailPath(path, yTop, 1.02, true);

        // Crisp stair-entry overhead directional plaque facing West (`-X`) toward spawn
        H.addSign(x0 - totalRun + 0.25, 2.75, stairCenter, 3.6, 0.68, -1, 0, 'OVERLOOK GALLERY ↑', signLabel, '#38bdf8');
    } else if (mode === 'ns_south_stair') {
        const sX0 = stairCenter - halfSW;
        const sX1 = stairCenter + halfSW;
        for (let s = 0; s < steps; s++) {
            const topY = (s + 1) * stepRise;
            const sz = z1 + totalRun - (s + 0.5) * stepRun;
            H.addBox(stairCenter, 0.00, sz, treadW, topY, stepRun, '#d6cfc2', true);
        }
        const path = [
            [sX0, 0.00, z1 + totalRun],
            [sX0, yTop, z1]
        ];
        if (Math.abs(sX0 - x0) > 0.04) path.push([x0, yTop, z1]);
        path.push([x0, yTop, z0], [x1, yTop, z0], [x1, yTop, z1]);
        if (Math.abs(sX1 - x1) > 0.04) path.push([sX1, yTop, z1]);
        path.push([sX1, 0.00, z1 + totalRun]);
        H.addGuardrailPath(path, yTop, 1.02, true);

        // Crisp stair-entry overhead directional plaque facing South (`+Z`) toward spawn
        H.addSign(stairCenter, 2.75, z1 + totalRun - 0.25, 3.6, 0.68, 0, 1, 'OVERLOOK GALLERY ↑', signLabel, '#38bdf8');
    }
}

/**
 * Open the interactive Concept Review & Vantage Inspector modal (`[E]`) for Macro-Infra Modules 1, 2, 4.
 * Lets the player switch between structured concept tabs, inspect exact land-budget bars/pros/trade-offs,
 * check the 3D color map legend, and jump instantly to Bird's-Eye or table-specific camera vantages!
 */
export function openMacroReviewPanel(api, config) {
    const { title, subtitle, vantages = [], tabs = [], legend = MACRO_MAP_LEGEND } = config;
    let activeTabIdx = 0;

    openDevicePanel({
        id: 'macro_concept_review',
        title,
        subtitle: `${subtitle} • Press [E] or [Tab] to return to camera`,
        widthClass: 'max-w-4xl',
        buildBody: (container, panelApi) => {
            const render = () => {
                const tab = tabs[activeTabIdx] || tabs[0];

                // 1) One-Click Vantage Jump Bar
                const vantageHtml = vantages.length
                    ? `<div class="bg-slate-950/75 rounded-xl p-2.5 border border-cyan-500/35">` +
                          `<div class="text-[10px] font-extrabold uppercase tracking-wider text-cyan-300 mb-1.5">Instant Camera Vantages (Click to Teleport &amp; Inspect)</div>` +
                          `<div class="flex flex-wrap gap-1.5">` +
                              vantages.map((v, i) =>
                                  `<button type="button" data-vantage="${i}" class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                                      v.featured
                                          ? 'bg-cyan-500/25 hover:bg-cyan-500/45 border border-cyan-400/70 text-cyan-100'
                                          : 'bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200'
                                  }">${v.label}</button>`
                              ).join('') +
                          `</div>` +
                      `</div>`
                    : '';

                // 2) Concept Tab Selector
                const tabBarHtml = tabs.length > 1
                    ? `<div class="flex flex-wrap gap-1.5">` +
                          tabs.map((t, i) =>
                              `<button type="button" data-tab="${i}" class="px-3 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                                  i === activeTabIdx
                                      ? 'bg-amber-500/25 border-amber-400 text-amber-100 shadow-sm'
                                      : 'bg-slate-950/70 hover:bg-slate-900 border-slate-800 text-slate-300'
                              }">${t.label}</button>`
                          ).join('') +
                      `</div>`
                    : '';

                // 3) Active Concept Tab Body (Summary + Metrics + Visual Bars + Pros/Trade-offs)
                const metricsHtml = tab?.metrics?.length
                    ? `<div class="grid grid-cols-2 sm:grid-cols-4 gap-2">` +
                          tab.metrics.map(m =>
                              `<div class="rounded-lg bg-slate-900/90 border border-slate-800 px-2.5 py-1.5">` +
                                  `<div class="text-[9.5px] uppercase tracking-wider text-slate-400">${m.k}</div>` +
                                  `<div class="text-xs font-extrabold mt-0.5" style="color:${m.color || '#f8fafc'}">${m.v}</div>` +
                              `</div>`
                          ).join('') +
                      `</div>`
                    : '';

                const barsHtml = tab?.bars?.length
                    ? `<div class="space-y-1.5">` +
                          `<div class="text-[10px] font-bold uppercase tracking-wider text-slate-400">${tab.barsTitle || 'Space Allocation'}</div>` +
                          tab.bars.map(b => {
                              const pct = Math.max(1, Math.min(100, b.pct));
                              return (
                                  `<div class="space-y-0.5">` +
                                      `<div class="flex items-center justify-between text-[11px]">` +
                                          `<span class="flex items-center gap-1.5 text-slate-200 font-semibold">` +
                                              `<span class="w-2.5 h-2.5 rounded-sm inline-block shrink-0" style="background:${b.color}"></span>` +
                                              `<span>${b.label}</span>` +
                                          `</span>` +
                                          `<span class="font-mono text-slate-300">${b.value}</span>` +
                                      `</div>` +
                                      `<div class="w-full h-2 rounded-full bg-slate-900 overflow-hidden border border-slate-800">` +
                                          `<div class="h-full rounded-full" style="width:${pct}%;background:${b.color}"></div>` +
                                      `</div>` +
                                  `</div>`
                              );
                          }).join('') +
                      `</div>`
                    : '';

                const prosConsHtml = (tab?.pros?.length || tab?.tradeoffs?.length)
                    ? `<div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">` +
                          `<div class="rounded-xl bg-emerald-950/30 border border-emerald-500/30 p-2.5">` +
                              `<div class="text-[10px] font-extrabold uppercase tracking-wider text-emerald-300 mb-1">Strengths</div>` +
                              `<ul class="space-y-1 text-[11px] text-slate-200 list-disc pl-4">` +
                                  (tab.pros || []).map(p => `<li>${p}</li>`).join('') +
                              `</ul>` +
                          `</div>` +
                          `<div class="rounded-xl bg-amber-950/25 border border-amber-500/30 p-2.5">` +
                              `<div class="text-[10px] font-extrabold uppercase tracking-wider text-amber-300 mb-1">Trade-Offs / Considerations</div>` +
                              `<ul class="space-y-1 text-[11px] text-slate-200 list-disc pl-4">` +
                                  (tab.tradeoffs || []).map(c => `<li>${c}</li>`).join('') +
                              `</ul>` +
                          `</div>` +
                      `</div>`
                    : '';

                const cardsHtml = tab?.cards?.length
                    ? `<div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">` +
                          tab.cards.map(c =>
                              `<div class="rounded-xl bg-slate-900/85 border border-slate-700/75 p-2.5 space-y-1">` +
                                  `<div class="flex items-center justify-between gap-2">` +
                                      `<span class="text-xs font-extrabold" style="color:${c.accent || '#38bdf8'}">${c.title}</span>` +
                                      (c.badge ? `<span class="text-[9.5px] font-mono px-1.5 py-0.5 rounded bg-slate-950 text-slate-300 border border-slate-700">${c.badge}</span>` : '') +
                                  `</div>` +
                                  `<p class="text-[11px] text-slate-300 leading-snug">${c.body}</p>` +
                              `</div>`
                          ).join('') +
                      `</div>`
                    : '';

                // 4) Color-Coded 3D Model Legend
                const legendHtml = legend.length
                    ? `<div class="rounded-xl bg-slate-950/70 border border-slate-800 p-2.5">` +
                          `<div class="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">3D Scale Model Color Key</div>` +
                          `<div class="flex flex-wrap gap-x-3 gap-y-1">` +
                              legend.map(item =>
                                  `<span class="inline-flex items-center gap-1.5 text-[10.5px] text-slate-300">` +
                                      `<span class="w-2.5 h-2.5 rounded-sm inline-block shrink-0" style="background:${item.color}"></span>` +
                                      `<span>${item.label}</span>` +
                                  `</span>`
                              ).join('') +
                          `</div>` +
                      `</div>`
                    : '';

                container.innerHTML =
                    `<div class="space-y-3">` +
                        vantageHtml +
                        tabBarHtml +
                        (tab
                            ? `<div class="rounded-xl bg-slate-950/80 border border-slate-800 p-3 space-y-3">` +
                                  `<div>` +
                                      `<div class="text-sm font-extrabold" style="color:${tab.accent || '#38bdf8'}">${tab.heading}</div>` +
                                      `<p class="text-[11.5px] text-slate-300 mt-0.5 leading-relaxed">${tab.summary}</p>` +
                                  `</div>` +
                                  metricsHtml +
                                  barsHtml +
                                  cardsHtml +
                                  prosConsHtml +
                              `</div>`
                            : '') +
                        legendHtml +
                    `</div>`;

                container.querySelectorAll('[data-tab]').forEach(btn => {
                    btn.addEventListener('click', () => {
                        activeTabIdx = Number(btn.getAttribute('data-tab'));
                        render();
                    });
                });
                container.querySelectorAll('[data-vantage]').forEach(btn => {
                    btn.addEventListener('click', () => {
                        const v = vantages[Number(btn.getAttribute('data-vantage'))];
                        if (!v) return;
                        if (typeof api?.teleport === 'function') {
                            api.teleport(v.x, v.y, v.z, v.yaw, v.pitch);
                        }
                        panelApi.returnToCamera();
                        showToast(`Vantage: ${v.label}`);
                    });
                });
            };
            render();
        }
    });
}
