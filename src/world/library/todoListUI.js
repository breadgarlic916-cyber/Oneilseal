/**
 * File: src/world/library/todoListUI.js
 * Central Library — Hall 1B Simple To-Do List Modal UI
 *
 * Clean, minimal list viewer opened from the Hall 1B To-Do Board.
 */

import { openDevicePanel } from '../../ui/cursorMode.js';
import { LIBRARY_TODO_ITEMS } from './todoListData.js';

export function openLibraryTodoUI() {
    openDevicePanel({
        id: 'library_todo_list',
        title: 'Central Library • Hall 1C — To-Do List',
        subtitle: 'Planned Island Three Additions',
        widthClass: 'max-w-lg',
        buildBody: (container) => {
            const listHtml = LIBRARY_TODO_ITEMS.length
                ? LIBRARY_TODO_ITEMS.map((item, idx) => (
                    `<li class="flex items-center gap-3 px-3.5 py-2.5 rounded-lg bg-slate-950/80 border border-slate-800">` +
                        `<span class="text-sm font-mono ${item.done ? 'text-emerald-400' : 'text-amber-300'}">${item.done ? '☑' : '☐'}</span>` +
                        `<span class="text-xs font-mono text-slate-500">${String(idx + 1).padStart(2, '0')}.</span>` +
                        `<span class="text-sm font-medium ${item.done ? 'line-through text-slate-500' : 'text-slate-100'}">${item.text}</span>` +
                    `</li>`
                )).join('')
                : `<li class="text-sm text-slate-400 text-center py-6">No items on the list yet.</li>`;

            container.innerHTML = `<ul class="space-y-2">${listHtml}</ul>`;
        }
    });
}
