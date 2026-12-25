/**
 * File: src/world/interiors/residentialShared.js
 * Shared Residential Interior Helpers (`toLocalRoomBounds`, `addResidentialBed`)
 *
 * Extracted from `residential.js` so `house.js` and `apartment.js` share room-bound
 * interactable clamping and bed construction without duplicating code.
 */

/**
 * Convert canonical room bounds `{ ux0, ux1, uz0, uz1, y0, y1 }` into interior local coordinates
 * so interactables (closets, garage workbenches) never trigger through walls from outside the room.
 */
export function toLocalRoomBounds(B, { ux0, ux1, uz0, uz1, y0, y1 }) {
    const [ax, az] = B.toLocal(ux0, uz0);
    const [bx, bz] = B.toLocal(ux1, uz1);
    return {
        minX: Math.min(ax, bx),
        maxX: Math.max(ax, bx),
        minZ: Math.min(az, bz),
        maxZ: Math.max(az, bz),
        y0,
        y1
    };
}

/**
 * Build a detailed residential bed using core interior builder primitives.
 */
export function addResidentialBed(B, ux, y0, uz, headDir = '-z', bedCol = '#3b5978') {
    const alongZ = headDir === '-z' || headDir === '+z';
    const w = alongZ ? 1.65 : 2.05;
    const d = alongZ ? 2.05 : 1.65;
    B.addBox(ux, y0, uz, w, 0.28, d, '#6b4c32', true);
    B.addBox(ux, y0 + 0.28, uz, w - 0.08, 0.20, d - 0.08, '#f8fafc', false);
    if (alongZ) {
        const s = headDir === '-z' ? -1 : 1;
        B.addBox(ux, y0 + 0.29, uz - s * 0.22, w - 0.06, 0.22, d * 0.68, bedCol, false);
        B.addBox(ux, y0 + 0.26, uz + s * (d * 0.5 - 0.05), w, 0.68, 0.10, '#5a3e28', true);
        B.addBox(ux - 0.36, y0 + 0.48, uz + s * (d * 0.5 - 0.30), 0.58, 0.12, 0.34, '#ffffff', false);
        B.addBox(ux + 0.36, y0 + 0.48, uz + s * (d * 0.5 - 0.30), 0.58, 0.12, 0.34, '#ffffff', false);
    } else {
        const s = headDir === '-x' ? -1 : 1;
        B.addBox(ux - s * 0.22, y0 + 0.29, uz, w * 0.68, 0.22, d - 0.06, bedCol, false);
        B.addBox(ux + s * (w * 0.5 - 0.05), y0 + 0.26, uz, 0.10, 0.68, d, '#5a3e28', true);
        B.addBox(ux + s * (w * 0.5 - 0.30), y0 + 0.48, uz - 0.36, 0.34, 0.12, 0.58, '#ffffff', false);
        B.addBox(ux + s * (w * 0.5 - 0.30), y0 + 0.48, uz + 0.36, 0.34, 0.12, 0.58, '#ffffff', false);
    }
}