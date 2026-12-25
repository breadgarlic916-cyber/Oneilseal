/**
 * Tables & Dining / Conference Sets Module
 *
 * Composes standalone `addChair` pieces from `./seating.js` so upgrading chair models
 * or enabling sitting automatically works for every dining and conference chair too.
 */

import { recordFurniture } from './palettes.js';
import { addChair } from './seating.js';

/**
 * Standalone Table
 */
export function addTable(B, ux, y0, uz, w = 1.6, d = 1.0, opts = {}) {
    const topCol = opts.topColor || '#8c6239';
    const legCol = opts.legColor || '#5c4028';
    const height = opts.height || 0.70;

    B.addBox(ux, y0 + height, uz, w, 0.08, d, topCol, true);
    for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
            B.addBox(
                ux + sx * (w / 2 - 0.12),
                y0,
                uz + sz * (d / 2 - 0.12),
                0.08, height, 0.08,
                legCol, false
            );
        }
    }

    recordFurniture(B, 'table', ux, y0, uz, { w, d, height, topCol });
}

/**
 * Dining or Conference Table with Individual Surrounding Chairs
 */
export function addTableAndChairs(B, ux, y0, uz, w = 1.6, d = 1.0, chairs = 4, opts = {}) {
    addTable(B, ux, y0, uz, w, d, opts);

    const chairOpts = {
        color: opts.chairColor || '#475569',
        backColor: opts.chairBackColor || '#334155'
    };

    const cPos = chairs >= 4
        ? [
            [-w * 0.25, -d / 2 - 0.35, '+z'],
            [w * 0.25, -d / 2 - 0.35, '+z'],
            [-w * 0.25, d / 2 + 0.35, '-z'],
            [w * 0.25, d / 2 + 0.35, '-z']
        ]
        : [
            [0, -d / 2 - 0.35, '+z'],
            [0, d / 2 + 0.35, '-z']
        ];

    for (const [cx, cz, faceAxis] of cPos) {
        addChair(B, ux + cx, y0, uz + cz, faceAxis, chairOpts);
    }
}