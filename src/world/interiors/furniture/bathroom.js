/**
 * Bathroom Fixtures Module (Tubs, Vanities, Mirrors & Toilets)
 */

import { recordFurniture } from './palettes.js';

/**
 * Exact Wall-Fitted Bathroom Fixture Suite (tub opposite door, flush vanity/mirror & toilet)
 */
export function addBathroomRoom(B, { x0, x1, z0, z1, y0, doorWall, tileStyle = 'tile' }) {
    const minX = Math.min(x0, x1);
    const maxX = Math.max(x0, x1);
    const minZ = Math.min(z0, z1);
    const maxZ = Math.max(z0, z1);
    const w = maxX - minX;
    const d = maxZ - minZ;
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;

    B.addFloorSlab(cx, y0 + 0.02, cz, w - 0.04, d - 0.04, tileStyle, 0.018, false);

    if (doorWall === 'x0' || doorWall === 'x1') {
        const tubX = doorWall === 'x0' ? maxX - 0.44 : minX + 0.44;
        const tubLen = Math.min(1.75, d - 0.25);
        B.addBox(tubX, y0, cz, 0.82, 0.52, tubLen, '#f8fafc', true);
        B.addBox(tubX, y0 + 0.51, cz, 0.68, 0.04, tubLen - 0.16, '#bae6fd', false);

        const fixX = doorWall === 'x0'
            ? minX + Math.min(1.05, (w - 0.95) * 0.5)
            : maxX - Math.min(1.05, (w - 0.95) * 0.5);
        const vanW = Math.min(0.95, Math.max(0.7, w - 1.25));
        B.addBox(fixX, y0, minZ + 0.30, vanW, 0.84, 0.56, '#e2e8f0', true);
        B.addBox(fixX, y0 + 0.85, minZ + 0.30, vanW * 0.55, 0.04, 0.38, '#cbd5e1', false);
        B.addBox(fixX, y0 + 1.12, minZ + 0.04, vanW * 0.85, 0.84, 0.05, '#93c5fd', false, true);

        B.addBox(fixX, y0, maxZ - 0.34, 0.44, 0.44, 0.56, '#f8fafc', true);
        B.addBox(fixX, y0 + 0.44, maxZ - 0.12, 0.44, 0.38, 0.18, '#f8fafc', false);
    } else {
        const tubZ = doorWall === 'z0' ? maxZ - 0.44 : minZ + 0.44;
        const tubLen = Math.min(1.75, w - 0.25);
        B.addBox(cx, y0, tubZ, tubLen, 0.52, 0.82, '#f8fafc', true);
        B.addBox(cx, y0 + 0.51, tubZ, tubLen - 0.16, 0.04, 0.68, '#bae6fd', false);

        const fixZ = doorWall === 'z0'
            ? minZ + Math.min(1.05, (d - 0.95) * 0.5)
            : maxZ - Math.min(1.05, (d - 0.95) * 0.5);
        const vanL = Math.min(0.95, Math.max(0.7, d - 1.25));
        B.addBox(minX + 0.30, y0, fixZ, 0.56, 0.84, vanL, '#e2e8f0', true);
        B.addBox(minX + 0.30, y0 + 0.85, fixZ, 0.38, 0.04, vanL * 0.55, '#cbd5e1', false);
        B.addBox(minX + 0.04, y0 + 1.12, fixZ, 0.05, 0.84, vanL * 0.85, '#93c5fd', false, true);

        B.addBox(maxX - 0.34, y0, fixZ, 0.56, 0.44, 0.44, '#f8fafc', true);
        B.addBox(maxX - 0.12, y0 + 0.44, fixZ, 0.18, 0.38, 0.44, '#f8fafc', false);
    }

    recordFurniture(B, 'bathroom_suite', cx, y0, cz, { doorWall });
}