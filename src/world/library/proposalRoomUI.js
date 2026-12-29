/**
 * File: src/world/library/proposalRoomUI.js
 * Central Library — Hall 1B Proposal Room Bookshelf Reader Modal
 *
 * Clean, categorized browser for reading proposals shelved in Hall 1B:
 *  - Top strip: switch smoothly across all Proposal Categories
 *  - Subcategory filter pills (All + each subcategory with item count)
 *  - Optional Bundled vs. Standalone/QoL type filter when a category mixes both
 *  - Scrollable list of proposals with clear summaries, BUNDLED component breakdowns,
 *    QOL • STANDALONE tags, and status badges
 */

import { openDevicePanel } from '../../ui/cursorMode.js';
import {
    PROPOSAL_BOOKSHELVES,
    getProposalBookshelf
} from './proposalsData.js';

export function openProposalShelfUI(initialShelfId = 'new_structures') {
    let activeShelfId = initialShelfId;
    let activeSubId = 'all';
    let activeTypeFilter = 'all'; // 'all' | 'bundled' | 'standalone'
    let rootEl = null;

    const render = () => {
        if (!rootEl) return;
        const shelf = getProposalBookshelf(activeShelfId);
        const allOnShelf = shelf.subcategories.flatMap(sc => sc.proposals);
        const totalOnShelf = allOnShelf.length;
        const bundledCount = allOnShelf.filter(p => p.bundled).length;
        const standaloneCount = totalOnShelf - bundledCount;
        const hasMixedTypes = bundledCount > 0 && standaloneCount > 0;

        // 1. Top Category Switcher
        const shelfTabsHtml = PROPOSAL_BOOKSHELVES.map(sh => {
            const isAct = sh.id === shelf.id;
            return (
                `<button type="button" data-shelf-tab="${sh.id}" class="px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                    isAct
                        ? 'bg-sky-500/25 border-sky-400 text-white'
                        : 'bg-slate-900/80 hover:bg-slate-800 border-slate-800 text-slate-300'
                }">${sh.title}</button>`
            );
        }).join('');

        // 2. Subcategory Filter Pills
        const subTabsHtml = [
            `<button type="button" data-sub-tab="all" class="px-2.5 py-1 rounded-full text-[10.5px] font-bold border transition cursor-pointer ${
                activeSubId === 'all'
                    ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                    : 'bg-slate-950/75 hover:bg-slate-800 border-slate-800 text-slate-400'
            }">All (${totalOnShelf})</button>`,
            ...shelf.subcategories.map(sc => {
                const isAct = sc.id === activeSubId;
                return (
                    `<button type="button" data-sub-tab="${sc.id}" class="px-2.5 py-1 rounded-full text-[10.5px] font-bold border transition cursor-pointer ${
                        isAct
                            ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                            : 'bg-slate-950/75 hover:bg-slate-800 border-slate-800 text-slate-300'
                    }">${sc.name} (${sc.proposals.length})</button>`
                );
            })
        ].join('');

        // Optional Bundled vs. Standalone filter bar (shown when a category mixes bundled & non-bundled)
        const typeFilterHtml = hasMixedTypes
            ? `<div class="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-800/80">` +
                  `<span class="text-[10px] font-bold uppercase tracking-wider text-slate-500 mr-1">Type:</span>` +
                  [
                      ['all', `All (${totalOnShelf})`],
                      ['bundled', `Bundled (${bundledCount})`],
                      ['standalone', `Standalone / QoL (${standaloneCount})`]
                  ].map(([id, label]) => {
                      const isAct = activeTypeFilter === id;
                      return (
                          `<button type="button" data-type-tab="${id}" class="px-2 py-0.5 rounded-full text-[10px] font-bold border transition cursor-pointer ${
                              isAct
                                  ? 'bg-fuchsia-500/25 border-fuchsia-400 text-fuchsia-100'
                                  : 'bg-slate-950/75 hover:bg-slate-800 border-slate-800 text-slate-400'
                          }">${label}</button>`
                      );
                  }).join('') +
              `</div>`
            : '';

        // 3. Filtered Proposal Cards grouped cleanly by subcategory
        const shownSubs = activeSubId === 'all'
            ? shelf.subcategories
            : shelf.subcategories.filter(sc => sc.id === activeSubId);

        const sectionsHtml = shownSubs.map(sc => {
            const filteredProps = sc.proposals.filter(p => {
                if (!hasMixedTypes || activeTypeFilter === 'all') return true;
                if (activeTypeFilter === 'bundled') return !!p.bundled;
                return !p.bundled;
            });
            if (!filteredProps.length) return '';

            const itemsHtml = filteredProps.map(p => {
                const badges = [];
                if (p.bundled) {
                    badges.push(
                        `<span class="px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider bg-fuchsia-500/20 text-fuchsia-200 border border-fuchsia-400/50 shrink-0">Bundled</span>`
                    );
                } else if (p.qol) {
                    badges.push(
                        `<span class="px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider bg-lime-500/15 text-lime-200 border border-lime-400/45 shrink-0">QoL • Standalone</span>`
                    );
                }
                if (p.status) {
                    badges.push(
                        `<span class="px-2 py-0.5 rounded-full text-[9px] font-bold bg-amber-500/20 text-amber-200 border border-amber-400/50 shrink-0">${p.status}</span>`
                    );
                }

                const bundlePartsHtml = p.bundled && Array.isArray(p.bundleParts) && p.bundleParts.length
                    ? `<div class="pt-1.5 mt-1 border-t border-slate-800/80 flex flex-wrap items-center gap-1">` +
                          `<span class="text-[9.5px] font-bold uppercase tracking-wider text-fuchsia-300/90 mr-0.5">Bundle:</span>` +
                          p.bundleParts.map(part =>
                              `<span class="px-1.5 py-0.5 rounded bg-slate-900 border border-fuchsia-500/30 text-[10px] text-slate-200">${part}</span>`
                          ).join('') +
                      `</div>`
                    : '';

                return (
                    `<div class="bg-slate-950/80 rounded-xl px-3.5 py-2.5 border ${
                        p.bundled ? 'border-fuchsia-500/35' : 'border-slate-800/95'
                    } space-y-1">` +
                        `<div class="flex items-start justify-between gap-2">` +
                            `<span class="text-xs font-bold text-slate-100">${p.title}</span>` +
                            (badges.length ? `<div class="flex items-center gap-1 shrink-0">${badges.join('')}</div>` : '') +
                        `</div>` +
                        `<p class="text-[11px] text-slate-300/90 leading-relaxed">${p.summary}</p>` +
                        bundlePartsHtml +
                    `</div>`
                );
            }).join('');

            return (
                `<div class="space-y-1.5">` +
                    `<div class="flex items-center gap-2 px-1">` +
                        `<span class="w-2 h-2 rounded-full" style="background:${shelf.accent}"></span>` +
                        `<span class="text-[10.5px] font-bold uppercase tracking-wider text-sky-300">${sc.name}</span>` +
                        `<span class="text-[10px] font-mono text-slate-500">(${filteredProps.length})</span>` +
                    `</div>` +
                    `<div class="grid grid-cols-1 md:grid-cols-2 gap-2">${itemsHtml}</div>` +
                `</div>`
            );
        }).filter(Boolean).join('');

        rootEl.innerHTML =
            `<div class="space-y-3">` +
                `<div class="flex flex-wrap items-center gap-1.5 bg-slate-950/75 rounded-xl p-2 border border-slate-800">${shelfTabsHtml}</div>` +
                `<div class="bg-slate-900/80 rounded-xl px-3.5 py-2.5 border border-slate-800 space-y-2">` +
                    `<div class="flex items-center justify-between gap-2 flex-wrap">` +
                        `<div>` +
                            `<div class="text-sm font-bold text-white">${shelf.title}</div>` +
                            `<div class="text-[11px] text-slate-400">${shelf.description}</div>` +
                        `</div>` +
                        `<span class="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300">${shelf.subcategories.length} subcategories • ${totalOnShelf} proposals</span>` +
                    `</div>` +
                    `<div class="flex flex-wrap items-center gap-1.5 pt-1">${subTabsHtml}</div>` +
                    typeFilterHtml +
                `</div>` +
                `<div class="space-y-4 max-h-[54vh] overflow-y-auto pr-1">${sectionsHtml}</div>` +
            `</div>`;

        rootEl.querySelectorAll('[data-shelf-tab]').forEach(btn => {
            btn.addEventListener('click', () => {
                activeShelfId = btn.getAttribute('data-shelf-tab');
                activeSubId = 'all';
                activeTypeFilter = 'all';
                render();
            });
        });
        rootEl.querySelectorAll('[data-sub-tab]').forEach(btn => {
            btn.addEventListener('click', () => {
                activeSubId = btn.getAttribute('data-sub-tab');
                render();
            });
        });
        rootEl.querySelectorAll('[data-type-tab]').forEach(btn => {
            btn.addEventListener('click', () => {
                activeTypeFilter = btn.getAttribute('data-type-tab');
                render();
            });
        });
    };

    openDevicePanel({
        id: 'library_proposal_room',
        title: 'Central Library • Hall 1B — Proposal Room',
        subtitle: 'Categorized Island Three Development Proposals',
        widthClass: 'max-w-4xl',
        buildBody: (container) => {
            rootEl = container;
            render();
        }
    });
}
