/**
 * Office & Study Furniture Module (Workstations, Monitors & Terminals)
 *
 * Uses `addChair` from `./seating.js` so every desk chair is an independently sit-able chair.
 */

import { recordFurniture } from './palettes.js';
import { addChair } from './seating.js';

/**
 * Office / Study Workstation (dual monitors + sit-able task chair)
 */
export function addOfficeDesk(B, ux, y0, uz, facingZ = 1, opts = {}) {
    const topCol = opts.topColor || '#cbd5e1';
    const legCol = opts.legColor || '#475569';

    B.addBox(ux, y0 + 0.72, uz, 1.65, 0.07, 0.80, topCol, true);
    B.addBox(ux - 0.75, y0, uz, 0.08, 0.72, 0.72, legCol, false);
    B.addBox(ux + 0.75, y0, uz, 0.08, 0.72, 0.72, legCol, false);
    B.addBox(ux - 0.28, y0 + 0.84, uz - facingZ * 0.22, 0.52, 0.34, 0.05, '#0f172a', false);
    B.addBox(ux + 0.28, y0 + 0.84, uz - facingZ * 0.22, 0.52, 0.34, 0.05, '#0f172a', false);

    // Independent task chair facing the workstation
    addChair(B, ux, y0, uz + facingZ * 0.62, facingZ > 0 ? '-z' : '+z', {
        style: 'office',
        color: opts.chairColor || '#1e293b',
        backColor: opts.chairBackColor || '#334155'
    });

    recordFurniture(B, 'office_desk', ux, y0, uz, {
        facingZ,
        interact: { kind: 'terminal', label: 'Use Workstation' }
    });
}