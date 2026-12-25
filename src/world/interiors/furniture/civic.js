/**
 * Civic & Retail Fixtures Module
 *
 * Dedicated home for Library bookshelves, Hospital/City Hall reception counters,
 * School/Fire Dept lockers, Home Improvement retail racks, and future civic furnishings.
 */

import { recordFurniture } from './palettes.js';

/**
 * Bookshelf / Retail Shelving Unit (Library, School, Home Improvement Store, Study)
 */
export function addBookshelf(B, ux, y0, uz, len = 1.6, height = 2.1, alongX = true, opts = {}) {
    const frameCol = opts.frameColor || '#6b4c32';
    const sx = alongX ? len : 0.44;
    const sz = alongX ? 0.44 : len;
    B.addBox(ux, y0, uz, sx, height, sz, frameCol, true);
    if (opts.fillColor) {
        for (let sy = 0.32; sy < height - 0.25; sy += 0.42) {
            B.addBox(
                ux, y0 + sy, uz,
                alongX ? len - 0.14 : 0.48,
                0.28,
                alongX ? 0.48 : len - 0.14,
                opts.fillColor, false
            );
        }
    }
    recordFurniture(B, 'bookshelf', ux, y0, uz, { len, height, alongX });
}

/**
 * Reception / Service Counter (Hospital, Library, Fire Dept, Retail)
 */
export function addCounter(B, ux, y0, uz, len = 3.2, alongX = true, opts = {}) {
    const baseCol = opts.baseColor || '#334155';
    const topCol = opts.topColor || '#e2e8f0';
    const sx = alongX ? len : 0.92;
    const sz = alongX ? 0.92 : len;
    B.addBox(ux, y0, uz, sx, 1.06, sz, baseCol, true);
    B.addBox(ux, y0 + 1.06, uz, sx + 0.08, 0.08, sz + 0.08, topCol, false);
    recordFurniture(B, 'counter', ux, y0, uz, { len, alongX });
}

/**
 * Locker Bank (School, Fire Department, Hospital Staff)
 */
export function addLockers(B, ux, y0, uz, len = 2.8, alongX = true, opts = {}) {
    const col = opts.color || '#475569';
    B.addBox(ux, y0, uz, alongX ? len : 0.56, 1.95, alongX ? 0.56 : len, col, true, true);
    recordFurniture(B, 'lockers', ux, y0, uz, { len, alongX });
}