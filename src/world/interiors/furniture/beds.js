/**
 * Beds Module
 *
 * Kept completely separate from chairs/seating so beds can evolve their own
 * bespoke 3D frames, headboards, bedding styles, and laying/sleeping interaction (`interact.kind === 'lay'`).
 */

import { recordFurniture } from './palettes.js';

/**
 * Wall-Anchored Bed (headDir points toward the wall behind the headboard: '-z' | '+z' | '-x' | '+x')
 */
export function addBed(B, ux, y0, uz, queen, sheetCol, headDir = '-z', opts = {}) {
    const w = queen ? 1.72 : 1.15;
    const l = 2.10;
    const alongZ = headDir === '+z' || headDir === '-z';
    const sx = alongZ ? w : l;
    const sz = alongZ ? l : w;

    const frameCol = opts.frameColor || '#6b4c32';
    const headCol = opts.headboardColor || '#5c3d24';
    const pillowCol = opts.pillowColor || '#f8fafc';
    const blanketCol = opts.sheetColor || sheetCol;

    B.addBox(ux, y0, uz, sx, 0.32, sz, frameCol, true);
    B.addBox(ux, y0 + 0.32, uz, sx - 0.08, 0.26, sz - 0.08, blanketCol, false);

    if (headDir === '-z') {
        B.addBox(ux, y0, uz - sz / 2 + 0.07, sx, 1.06, 0.14, headCol, false);
        B.addBox(ux, y0 + 0.58, uz - sz / 2 + 0.38, sx * 0.74, 0.14, 0.36, pillowCol, false);
    } else if (headDir === '+z') {
        B.addBox(ux, y0, uz + sz / 2 - 0.07, sx, 1.06, 0.14, headCol, false);
        B.addBox(ux, y0 + 0.58, uz + sz / 2 - 0.38, sx * 0.74, 0.14, 0.36, pillowCol, false);
    } else if (headDir === '-x') {
        B.addBox(ux - sx / 2 + 0.07, y0, uz, 0.14, 1.06, sz, headCol, false);
        B.addBox(ux - sx / 2 + 0.38, y0 + 0.58, uz, 0.36, 0.14, sz * 0.74, pillowCol, false);
    } else {
        B.addBox(ux + sx / 2 - 0.07, y0, uz, 0.14, 1.06, sz, headCol, false);
        B.addBox(ux + sx / 2 - 0.38, y0 + 0.58, uz, 0.36, 0.14, sz * 0.74, pillowCol, false);
    }

    recordFurniture(B, 'bed', ux, y0, uz, {
        queen,
        headDir,
        sheetCol: blanketCol,
        interact: {
            kind: 'lay',
            label: 'Lay in Bed',
            layY: y0 + 0.62,
            eyeOffsetY: 0.32,
            headDir
        }
    });
}