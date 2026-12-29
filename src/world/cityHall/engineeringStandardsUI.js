/**
 * File: src/world/cityHall/engineeringStandardsUI.js
 * City Hall Room 2B — Engineering Standards & Build Verification Registry Modal
 *
 * Interactive civic console UI in Room 2B (Public Records & Engineering Standards)
 * allowing fast category filtering, severity filtering, keyword/rule-ID lookup,
 * and quick reference during project planning and bug-fix reviews.
 */

import { openDevicePanel } from '../../ui/cursorMode.js';
import { STANDARDS_CATEGORIES, getAllEngineeringStandards } from './engineeringStandardsData.js';

const SEVERITY_BADGE = {
    Critical: 'bg-rose-500/20 text-rose-200 border-rose-400/50',
    High: 'bg-amber-500/20 text-amber-200 border-amber-400/50',
    Standard: 'bg-sky-500/20 text-sky-200 border-sky-400/50'
};

function escHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

export function openEngineeringStandardsUI(initialCategoryId = 'all') {
    let activeCatId = initialCategoryId;
    let activeSeverity = 'all';
    let searchQuery = '';
    let rootEl = null;

    const allEntries = getAllEngineeringStandards();

    const renderBody = () => {
        if (!rootEl) return;
        const listHost = rootEl.querySelector('[data-standards-list]');
        const catBar = rootEl.querySelector('[data-cat-bar]');
        const sevBar = rootEl.querySelector('[data-sev-bar]');
        const countEl = rootEl.querySelector('[data-match-count]');
        if (!listHost || !catBar || !sevBar) return;

        // 1. Category Filter Tabs
        const catButtons = [
            { id: 'all', label: `All Categories (${allEntries.length})` },
            ...STANDARDS_CATEGORIES.map(c => ({ id: c.id, label: `${c.title} (${c.entries.length})` }))
        ];
        catBar.innerHTML = catButtons.map(b => {
            const act = activeCatId === b.id;
            return `<button type="button" data-cat-btn="${b.id}" class="px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                act
                    ? 'bg-emerald-500/25 border-emerald-400 text-white'
                    : 'bg-slate-900/80 hover:bg-slate-800 border-slate-800 text-slate-300'
            }">${escHtml(b.label)}</button>`;
        }).join('');

        // 2. Severity Filter Pills
        const sevs = ['all', 'Critical', 'High', 'Standard'];
        sevBar.innerHTML = `<span class="text-[10px] font-bold uppercase tracking-wider text-slate-500 mr-1">Priority:</span>` +
            sevs.map(sv => {
                const act = activeSeverity === sv;
                const label = sv === 'all' ? 'All' : sv;
                return `<button type="button" data-sev-btn="${sv}" class="px-2 py-0.5 rounded-full text-[10px] font-bold border transition cursor-pointer ${
                    act
                        ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                        : 'bg-slate-950/75 hover:bg-slate-800 border-slate-800 text-slate-400'
                }">${label}</button>`;
            }).join('');

        // 3. Filter Categories & Entries
        const q = searchQuery.trim().toLowerCase();
        const visibleCats = (activeCatId === 'all'
            ? STANDARDS_CATEGORIES
            : STANDARDS_CATEGORIES.filter(c => c.id === activeCatId)
        ).map(cat => {
            const entries = cat.entries.filter(e => {
                if (activeSeverity !== 'all' && e.severity !== activeSeverity) return false;
                if (!q) return true;
                const hay = `${e.id} ${e.title} ${e.pitfall} ${e.standard} ${e.verify} ${e.source} ${cat.title}`.toLowerCase();
                return hay.includes(q);
            });
            return { ...cat, entries };
        }).filter(c => c.entries.length > 0);

        const matchTotal = visibleCats.reduce((acc, c) => acc + c.entries.length, 0);
        if (countEl) {
            countEl.textContent = `${matchTotal} of ${allEntries.length} standards`;
        }

        if (!visibleCats.length) {
            listHost.innerHTML =
                `<div class="rounded-xl border border-slate-800 bg-slate-950/70 p-6 text-center text-xs text-slate-400">` +
                `No engineering standards match your current filter. Clear search or switch category.` +
                `</div>`;
        } else {
            listHost.innerHTML = visibleCats.map(cat => {
                const cardsHtml = cat.entries.map(e => {
                    const sevCls = SEVERITY_BADGE[e.severity] || SEVERITY_BADGE.Standard;
                    return (
                        `<div class="rounded-xl border border-slate-800/90 bg-slate-950/80 p-3.5 space-y-2.5">` +
                            `<div class="flex flex-wrap items-center justify-between gap-2">` +
                                `<div class="flex items-center gap-2 min-w-0">` +
                                    `<span class="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700 text-[10px] font-extrabold mono text-cyan-300 shrink-0">${escHtml(e.id)}</span>` +
                                    `<h4 class="text-xs sm:text-[13px] font-bold text-white">${escHtml(e.title)}</h4>` +
                                `</div>` +
                                `<div class="flex items-center gap-1.5 shrink-0">` +
                                    `<span class="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-slate-900 text-slate-300 border border-slate-700">${escHtml(e.source)}</span>` +
                                    `<span class="px-2 py-0.5 rounded-full text-[9.5px] font-extrabold uppercase tracking-wider border ${sevCls}">${escHtml(e.severity)}</span>` +
                                `</div>` +
                            `</div>` +
                            `<div class="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11.5px] leading-relaxed">` +
                                `<div class="rounded-lg bg-rose-950/25 border border-rose-500/25 px-3 py-2">` +
                                    `<div class="text-[9.5px] font-extrabold uppercase tracking-wider text-rose-300 mb-0.5">Recurring Pitfall</div>` +
                                    `<p class="text-slate-300">${escHtml(e.pitfall)}</p>` +
                                `</div>` +
                                `<div class="rounded-lg bg-emerald-950/25 border border-emerald-500/25 px-3 py-2">` +
                                    `<div class="text-[9.5px] font-extrabold uppercase tracking-wider text-emerald-300 mb-0.5">Required Standard &amp; Resolution</div>` +
                                    `<p class="text-slate-200">${escHtml(e.standard)}</p>` +
                                `</div>` +
                            `</div>` +
                            `<div class="rounded-lg bg-slate-900/90 border border-slate-800 px-3 py-1.5 flex items-start gap-2 text-[11px]">` +
                                `<span class="text-[9.5px] font-extrabold uppercase tracking-wider text-sky-300 shrink-0 mt-0.5">Verify:</span>` +
                                `<span class="text-slate-300">${escHtml(e.verify)}</span>` +
                            `</div>` +
                        `</div>`
                    );
                }).join('');

                return (
                    `<section class="space-y-2.5">` +
                        `<div class="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-800 pb-1.5">` +
                            `<div class="flex items-center gap-2">` +
                                `<span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${cat.accent}"></span>` +
                                `<h3 class="text-xs font-extrabold uppercase tracking-wider text-slate-100">${escHtml(cat.title)}</h3>` +
                            `</div>` +
                            `<span class="text-[11px] text-slate-400">${escHtml(cat.subtitle)}</span>` +
                        `</div>` +
                        `<div class="space-y-2.5">${cardsHtml}</div>` +
                    `</section>`
                );
            }).join('');
        }

        catBar.querySelectorAll('[data-cat-btn]').forEach(btn => {
            btn.addEventListener('click', () => {
                activeCatId = btn.getAttribute('data-cat-btn') || 'all';
                renderBody();
            });
        });
        sevBar.querySelectorAll('[data-sev-btn]').forEach(btn => {
            btn.addEventListener('click', () => {
                activeSeverity = btn.getAttribute('data-sev-btn') || 'all';
                renderBody();
            });
        });
    };

    openDevicePanel({
        id: 'cityhall-room2b-standards',
        title: 'Engineering Standards & QA Registry',
        subtitle: 'City Hall Room 2B • Municipal Design Verification Archive',
        maxWidthClass: 'max-w-5xl',
        render: (container) => {
            rootEl = document.createElement('div');
            rootEl.className = 'flex flex-col gap-3 max-h-[74vh]';
            rootEl.innerHTML =
                `<div class="rounded-xl border border-slate-800 bg-slate-950/75 p-3 space-y-2.5 shrink-0">` +
                    `<div class="flex flex-wrap items-center justify-between gap-2">` +
                        `<div class="text-[11.5px] text-slate-300">` +
                            `Reference <b class="text-emerald-300">Room 2B</b> by category or rule code (e.g. <span class="mono text-cyan-300">LAND-01</span>, <span class="mono text-cyan-300">CORR-03</span>, <span class="mono text-cyan-300">WATER-01</span>) during planning or fix passes.` +
                        `</div>` +
                        `<span data-match-count class="text-[10.5px] mono text-slate-400 shrink-0"></span>` +
                    `</div>` +
                    `<div data-cat-bar class="flex flex-wrap gap-1.5"></div>` +
                    `<div class="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800/80">` +
                        `<div data-sev-bar class="flex flex-wrap items-center gap-1.5"></div>` +
                        `<input type="search" data-search-input placeholder="Filter by rule ID, keyword, system..." class="w-full sm:w-64 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-white placeholder-slate-500 focus:outline-none focus:border-sky-400" />` +
                    `</div>` +
                `</div>` +
                `<div data-standards-list class="flex-1 min-h-0 overflow-y-auto pr-1 space-y-5"></div>`;

            container.appendChild(rootEl);

            const searchEl = rootEl.querySelector('[data-search-input]');
            if (searchEl) {
                searchEl.addEventListener('input', (ev) => {
                    searchQuery = ev.target.value || '';
                    renderBody();
                });
            }

            renderBody();
        }
    });
}
