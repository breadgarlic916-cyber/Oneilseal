/**
 * File: src/world/library/projectNotesRegistry.js
 * Central Library — Hall 2A Project Creation Notes Bookshelf Registry & Reader Modal
 *
 * Clean, lightweight shelf catalog for in-game development & design notes stored on
 * Hall 2A's bookshelves. New note volumes can be added here without changing room geometry.
 */

import { openDevicePanel } from '../../ui/cursorMode.js';
import { openHouseDesignGuideUI } from './houseDesignGuideUI.js';

export const PROJECT_NOTE_SHELVES = [
    {
        id: 'architecture_notes',
        title: 'Architecture & Systems Notes',
        plaqueText: 'ARCHITECTURE & SYSTEMS',
        volumes: [
            {
                id: 'handcrafted_vs_procedural',
                title: 'Hand-Crafted Blueprints vs. Procedural Generation',
                summary: 'Why curated architectural blueprints and socket-contract room modules outperform freeform procedural house generators.',
                onOpen: () => openHouseDesignGuideUI(1)
            }
        ]
    },
    {
        id: 'world_planning_notes',
        title: 'World & Infrastructure Notes',
        plaqueText: 'WORLD & INFRASTRUCTURE',
        volumes: []
    },
    {
        id: 'gameplay_notes',
        title: 'Gameplay & Feature Notes',
        plaqueText: 'GAMEPLAY & FEATURES',
        volumes: []
    }
];

export function getProjectNoteShelf(shelfId) {
    return PROJECT_NOTE_SHELVES.find(s => s.id === shelfId) || PROJECT_NOTE_SHELVES[0];
}

/**
 * Open a clean bookshelf reader listing the Project Creation Note volumes on `shelfId`.
 */
export function openProjectNotesShelfUI(shelfId) {
    const shelf = getProjectNoteShelf(shelfId);
    if (!shelf) return;

    openDevicePanel({
        id: 'library_project_notes_shelf',
        title: `Hall 2A • Project Creation Notes — ${shelf.title}`,
        subtitle: 'Select a note volume from this bookshelf to read',
        widthClass: 'max-w-xl',
        buildBody: (container) => {
            if (!shelf.volumes.length) {
                container.innerHTML =
                    `<div class="bg-slate-950/75 rounded-xl p-5 border border-slate-800 text-center space-y-1">` +
                        `<div class="text-sm font-semibold text-slate-200">Empty Shelf</div>` +
                        `<p class="text-xs text-slate-400">Reserved for future project creation notes.</p>` +
                    `</div>`;
                return;
            }

            const rows = shelf.volumes.map((vol, idx) => (
                `<div class="bg-slate-950/80 rounded-xl p-3.5 border border-slate-800 flex items-center justify-between gap-3">` +
                    `<div class="min-w-0 space-y-0.5">` +
                        `<div class="text-xs font-bold text-slate-100">${idx + 1}. ${vol.title}</div>` +
                        `<div class="text-[11px] text-slate-400 leading-snug">${vol.summary}</div>` +
                    `</div>` +
                    `<button type="button" data-open-vol="${vol.id}" class="px-3 py-1.5 rounded-lg bg-sky-500/25 hover:bg-sky-500/40 border border-sky-400/55 text-sky-100 text-xs font-bold cursor-pointer transition shrink-0">Read</button>` +
                `</div>`
            )).join('');

            container.innerHTML = `<div class="space-y-2">${rows}</div>`;
            container.querySelectorAll('[data-open-vol]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const vid = btn.getAttribute('data-open-vol');
                    const vol = shelf.volumes.find(v => v.id === vid);
                    if (vol && vol.onOpen) vol.onOpen();
                });
            });
        }
    });
}
