/**
 * File: src/world/interiors/customHouseFurnisher.js
 * 3D Interior Renderer for Master Architect's Mindful Furniture Plans
 *
 * Emits the EXACT furniture descriptors verified by `mindfulFurnisher.js` + `walkabilitySim.js`
 * (zero blind hardcoded placements — guaranteed clear doorways, bathrooms with recessed toilets
 * away from the door, open-plan living/kitchen walk paths, and 100% 3D walkability!).
 */

import { addResidentialBed } from './residentialShared.js';
import { planMindfulRoomFurniture } from '../cityHall/masterArchitect/mindfulFurnisher.js';

export function furnishCustomRoom(B, room, y0, { sofaCol = '#3b5978', rugCol = '#6b4c3b', bedCol = '#3b82f6' } = {}) {
    const fPlan = room.furniturePlan || planMindfulRoomFurniture(room, y0);
    const items = fPlan.items || [];

    for (let i = 0; i < items.length; i++) {
        const it = items[i];
        const y = it.y0 != null ? it.y0 : y0;

        if (it.kind === 'rug') {
            B.addRug(it.ux, y, it.uz, it.sx, it.sz, rugCol);
        } else if (it.kind === 'box') {
            B.addBox(it.ux, y, it.uz, it.sx, it.sy, it.sz, it.col || '#64748b', it.collide !== false);
        } else if (it.kind === 'sofa') {
            const len = (it.faceDir === '+x' || it.faceDir === '-x') ? it.footD : it.footW;
            B.addSofa(it.ux, y, it.uz, it.faceDir || '+x', it.col || sofaCol, len);
        } else if (it.kind === 'coffee_table') {
            B.addBox(it.ux, y, it.uz, it.footW, it.sy || 0.42, it.footD, it.col || '#7c5838', true);
        } else if (it.kind === 'hearth') {
            const dir = it.faceDir === '+x' ? 1 : -1;
            B.addBox(it.ux, y, it.uz, it.footW, 2.35, it.footD, '#64748b', true);
            B.addBox(it.ux + dir * (it.footW * 0.50), y + 0.14, it.uz, 0.08, 0.82, Math.min(1.05, it.footD * 0.6), '#ea580c', false);
            B.addBox(it.ux + dir * 0.06, y + 1.25, it.uz, it.footW + 0.14, 0.12, it.footD + 0.24, '#5a3e28', false);
        } else if (it.kind === 'media_console') {
            B.addBox(it.ux, y, it.uz, it.footW, 0.54, it.footD, '#1e293b', true);
            B.addBox(it.ux, y + 0.60, it.uz, Math.min(1.25, it.footW * 0.78), 0.70, 0.06, '#0f172a', false);
        } else if (it.kind === 'plant') {
            B.addPlant(it.ux, y, it.uz);
        } else if (it.kind === 'kitchen_set') {
            B.addKitchenSet(it.ux, y, it.uz, it.footW, it.kDir || -1);
        } else if (it.kind === 'kitchen_counter_x') {
            // Sleek base counter + granite top + recessed cooktop along an X-wall (0.88 m tall -> fits cleanly below windows!)
            B.addBox(it.ux, y, it.uz, it.footW, 0.84, it.footD, '#475569', true);
            B.addBox(it.ux, y + 0.84, it.uz, it.footW + 0.04, 0.04, it.footD + 0.04, '#e2e8f0', false);
            B.addBox(it.ux + 0.04, y + 0.88, it.uz - 0.45, 0.52, 0.02, 0.62, '#0f172a', false);
            B.addBox(it.ux + 0.04, y + 0.88, it.uz + 0.55, 0.48, 0.02, 0.56, '#94a3b8', false);
        } else if (it.kind === 'fridge') {
            B.addBox(it.ux, y, it.uz, it.footW, 2.00, it.footD, '#cbd5e1', true);
            B.addBox(it.ux + it.footW * 0.5 + 0.015, y + 1.15, it.uz - 0.16, 0.03, 0.55, 0.04, '#475569', false);
            B.addBox(it.ux + it.footW * 0.5 + 0.015, y + 0.45, it.uz - 0.16, 0.03, 0.40, 0.04, '#475569', false);
        } else if (it.kind === 'island') {
            B.addBox(it.ux, y, it.uz, it.footW, 0.90, it.footD, '#334155', true);
            B.addBox(it.ux, y + 0.90, it.uz, it.footW + 0.08, 0.06, it.footD + 0.10, '#e2e8f0', false);
        } else if (it.kind === 'dining_table') {
            B.addTableAndChairs(it.ux, y, it.uz, it.tableW || 1.35, it.tableD || 0.90, it.seats || 4);
        } else if (it.kind === 'bed') {
            addResidentialBed(B, it.ux, y, it.uz, it.faceDir || '-x', bedCol);
        } else if (it.kind === 'desk') {
            B.addOfficeDesk(it.ux, y, it.uz, it.dir || 1);
        } else if (it.kind === 'toilet') {
            // Crisp two-piece porcelain toilet oriented cleanly away from doorway
            const dirX = it.faceDir === '+x' ? 1 : (it.faceDir === '-x' ? -1 : 0);
            const dirZ = it.faceDir === '+z' ? 1 : (it.faceDir === '-z' ? -1 : 0);
            B.addBox(it.ux, y, it.uz, it.footW * 0.90, 0.44, it.footD * 0.90, '#f8fafc', true);
            B.addBox(it.ux - dirX * 0.18, y + 0.44, it.uz - dirZ * 0.14, dirX ? 0.22 : 0.40, 0.42, dirZ ? 0.22 : 0.40, '#e2e8f0', true);
        } else if (it.kind === 'vanity') {
            const dirX = it.faceDir === '+x' ? 1 : (it.faceDir === '-x' ? -1 : 0);
            const dirZ = it.faceDir === '+z' ? 1 : (it.faceDir === '-z' ? -1 : 0);
            B.addBox(it.ux, y, it.uz, it.footW, 0.84, it.footD, '#e2e8f0', true);
            B.addBox(it.ux, y + 0.84, it.uz, it.footW * 0.65, 0.05, it.footD * 0.65, '#cbd5e1', false);
            B.addBox(it.ux - dirX * (it.footW * 0.45), y + 1.05, it.uz - dirZ * (it.footD * 0.45), dirX ? 0.05 : it.footW * 0.80, 0.85, dirZ ? 0.05 : it.footD * 0.80, '#bae6fd', false);
        } else if (it.kind === 'tub') {
            B.addBox(it.ux, y, it.uz, it.footW, 0.58, it.footD, '#f8fafc', true);
            B.addBox(it.ux, y + 0.48, it.uz, it.footW - 0.14, 0.12, it.footD - 0.16, '#bae6fd', false);
        } else if (it.kind === 'pool_table') {
            B.addBox(it.ux, y, it.uz, it.footW, 0.82, it.footD, '#5a3e28', true);
            B.addBox(it.ux, y + 0.82, it.uz, it.footW - 0.14, 0.04, it.footD - 0.14, '#15803d', false);
        } else if (it.kind === 'screen') {
            B.addBox(it.ux, y, it.uz, it.sx, it.sy, it.sz, '#0f172a', false);
            B.addBox(it.ux + 0.06, y + 0.05, it.uz, 0.03, it.sy - 0.12, it.sz - 0.14, '#1e3a5f', false);
        } else if (it.kind === 'treadmill') {
            const dir = it.faceDir === '+x' ? 1 : -1;
            B.addBox(it.ux, y, it.uz, it.footW, 0.24, it.footD, '#334155', true);
            B.addBox(it.ux - dir * (it.footW * 0.38), y + 0.24, it.uz, 0.22, 1.12, it.footD - 0.04, '#0f172a', true);
        } else if (it.kind === 'squat_rack') {
            B.addBox(it.ux, y, it.uz, it.footW, 2.15, it.footD, '#0f172a', true);
            B.addBox(it.ux, y, it.uz, it.footW + 0.08, 0.48, 0.42, '#dc2626', true);
        }
    }
}
