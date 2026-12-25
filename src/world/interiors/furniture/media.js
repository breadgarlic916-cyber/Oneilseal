/**
 * Media & Entertainment Furniture Module (TV Stands, Screens, Audio Consoles)
 */

import { recordFurniture } from './palettes.js';

/**
 * Media Console & Flatscreen TV (backDir: wall direction behind the TV)
 */
export function addTVStand(B, ux, y0, uz, backDir, w = 1.75, opts = {}) {
    const alongX = backDir === '+z' || backDir === '-z';
    const sx = alongX ? w : 0.46;
    const sz = alongX ? 0.46 : w;
    const cabinetCol = opts.cabinetColor || '#3f3f46';
    const screenCol = opts.screenColor || '#0f172a';

    B.addBox(ux, y0, uz, sx, 0.54, sz, cabinetCol, true);
    const off = 0.14;
    if (backDir === '+z') B.addBox(ux, y0 + 0.60, uz + off, w * 0.84, 0.88, 0.08, screenCol, false);
    else if (backDir === '-z') B.addBox(ux, y0 + 0.60, uz - off, w * 0.84, 0.88, 0.08, screenCol, false);
    else if (backDir === '+x') B.addBox(ux + off, y0 + 0.60, uz, 0.08, 0.88, w * 0.84, screenCol, false);
    else B.addBox(ux - off, y0 + 0.60, uz, 0.08, 0.88, w * 0.84, screenCol, false);

    recordFurniture(B, 'tv_stand', ux, y0, uz, {
        backDir,
        w,
        interact: { kind: 'media', label: 'Toggle TV' }
    });
}