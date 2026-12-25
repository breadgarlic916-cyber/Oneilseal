/**
 * Indoor Decor Module (Potted Plants, Area Rugs, Wall Art & Lighting Accents)
 */

/**
 * Potted Indoor Plant
 */
export function addPlant(B, ux, y0, uz, opts = {}) {
    B.addCyl(ux, y0, uz, 0.24, 0.42, opts.potColor || '#9a5b3c', false);
    B.addCyl(ux, y0 + 0.42, uz, 0.38, 0.72, opts.leafColor || '#2f7d3a', false);
}

/**
 * Area Rug
 */
export function addRug(B, ux, y0, uz, w, d, col) {
    B.addBox(ux, y0 + 0.015, uz, w, 0.02, d, col, false);
}