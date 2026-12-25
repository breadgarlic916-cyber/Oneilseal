/**
 * Kitchen Furniture & Appliances Module (Counters, Induction Ranges, Fridges, Cabinets)
 */

import { recordFurniture } from './palettes.js';

/**
 * Modular Kitchen Counter, Induction Range, Fridge & Upper Cabinets
 */
export function addKitchenSet(B, ux, y0, uz, lenX, backDirZ = -1, opts = {}) {
    const cabCol = opts.cabinetColor || '#e2e8f0';
    const topCol = opts.counterColor || '#475569';
    const appCol = opts.applianceColor || '#cbd5e1';

    B.addBox(ux - 0.45, y0, uz, lenX - 1.0, 0.90, 0.72, cabCol, true);
    B.addBox(ux - 0.45, y0 + 0.90, uz, lenX - 0.96, 0.06, 0.76, topCol, false);
    B.addBox(ux - 0.85, y0 + 0.96, uz, 0.72, 0.04, 0.56, '#1e293b', false);
    B.addBox(ux + lenX / 2 - 0.45, y0, uz, 0.86, 1.92, 0.78, appCol, true, true);
    B.addBox(ux - 0.45, y0 + 1.55, uz + backDirZ * 0.16, lenX - 1.1, 0.68, 0.36, appCol, false);

    recordFurniture(B, 'kitchen', ux, y0, uz, {
        lenX,
        backDirZ,
        interact: { kind: 'appliance', label: 'Use Kitchen' }
    });
}