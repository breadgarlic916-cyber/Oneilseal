/**
 * File: src/world/interiors/cityHallRoomSignage.js
 * City Hall Wayfinding Plaques (Rooms 1A, 1B, 2A, 2B) & Room 1B Code Compliance Console
 *
 * Matches Central Library's clean number-letter hall plaque aesthetic without changing any
 * City Hall room geometry, wall positions, doors, or windows:
 *  - Room 1A (Floor 1, West Wing): Urban Planning & Cartography Hall
 *  - Room 1B (Floor 1, East Wing): Code Compliance (single canonical registry console)
 *  - Room 2A (Floor 2, West Wing): City Council Chamber
 *  - Room 2B (Floor 2, East Wing): Reserved Suite (open for future use, zero duplicate terminals)
 */

import * as THREE from 'three';
import { createShopInteractable } from './mallShops/registry.js';
import { openEngineeringStandardsUI } from '../cityHall/engineeringStandardsUI.js';
import { STANDARDS_CATEGORIES, getAllEngineeringStandards } from '../cityHall/engineeringStandardsData.js';

const ROOM_PLAQUES = [
    { code: 'ROOM 1A', name: 'CARTOGRAPHY HALL',     floor: 1, side: -1, yOff: 3.74, wallHalf: 0.11 },
    { code: 'ROOM 1B', name: 'CODE COMPLIANCE',      floor: 1, side:  1, yOff: 3.74, wallHalf: 0.11 },
    { code: 'ROOM 2A', name: 'CITY COUNCIL CHAMBER', floor: 2, side: -1, yOff: 3.00, wallHalf: 0.10 },
    { code: 'ROOM 2B', name: 'RESERVED SUITE',       floor: 2, side:  1, yOff: 3.00, wallHalf: 0.10 }
];

/**
 * Emit static 3D sign backing trim for Rooms 1A–2B and the single grounded Room 1B
 * Code Compliance Registry Console (flush on the solid East-Wall pier at `uz = 5.25`).
 */
export function buildCityHallSignageAndCodeComplianceGeometry(B, { y1, y2, wingX, inX1 }) {
    // 1. Archway / Doorway Wayfinding Plaque Backings facing into the Central Rotunda / Mezzanine
    for (let i = 0; i < ROOM_PLAQUES.length; i++) {
        const p = ROOM_PLAQUES[i];
        const fy = p.floor === 1 ? y1 : y2;
        const inward = -p.side; // West (-1) -> +X into Rotunda; East (+1) -> -X into Rotunda
        const baseX = p.side * wingX + inward * (p.wallHalf + 0.03);
        const trimX = p.side * wingX + inward * (p.wallHalf + 0.06);
        B.addBox(baseX, fy + p.yOff, 4.0, 0.06, 0.54, 4.45, '#1e293b', false, true);
        B.addBox(trimX, fy + p.yOff + 0.04, 4.0, 0.03, 0.46, 4.30, '#0284c7', false, true);
    }

    // 2. Room 1B Single Grounded Code Compliance Wall Console on solid East-Wall pier (`uz = 5.25`)
    //    Strictly clear of Floor 1 East windows (`[-7..+3]` and `[+7.5..+17.5]`)!
    const ccUX = inX1 - 0.52;
    const ccUZ = 5.25;
    B.addBox(ccUX, y1, ccUZ, 0.84, 0.96, 3.6, '#1e293b', true, true);
    B.addBox(ccUX - 0.02, y1 + 0.96, ccUZ, 0.90, 0.06, 3.72, '#475569', false, true);
    B.addBox(inX1 - 0.22, y1 + 1.02, ccUZ - 1.10, 0.14, 0.34, 0.14, '#64748b', false, true);
    B.addBox(inX1 - 0.22, y1 + 1.02, ccUZ + 1.10, 0.14, 0.34, 0.14, '#64748b', false, true);
    B.addBox(inX1 - 0.15, y1 + 1.28, ccUZ, 0.14, 1.58, 3.34, '#0f172a', false, true);
    B.addBox(inX1 - 0.24, y1 + 1.38, ccUZ, 0.04, 1.34, 3.04, '#10b981', false);

    return { ccUX, ccUZ };
}

/**
 * Attach live CanvasTexture wayfinding plaques (Rooms 1A, 1B, 2A, 2B), Room 1B Code Compliance
 * screen display, and its single canonical interactable trigger (zero duplicate terminals!).
 */
export function attachCityHallRoomSignageAndCodeCompliance(B, grp, { y1, y2, wingX, inX1, ccUX, ccUZ }) {
    const interactables = [];
    const disposers = [];

    const addTexturedPlane = (ux, yCenter, uz, width, height, nx, nz, drawFn, pxW = 1024, pxH = 140) => {
        if (typeof document === 'undefined') return;
        const cvs = document.createElement('canvas');
        cvs.width = pxW;
        cvs.height = pxH;
        const ctx = cvs.getContext('2d');
        if (!ctx) return;
        drawFn(ctx, pxW, pxH);

        const tex = new THREE.CanvasTexture(cvs);
        tex.anisotropy = 4;
        const geo = new THREE.PlaneGeometry(width, height);
        const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.FrontSide });
        const mesh = new THREE.Mesh(geo, mat);
        const [lx, lz] = B.toLocal(ux, uz);
        const [ox, oz] = B.toLocal(0, 0);
        const [lnx, lnz] = B.toLocal(nx, nz);
        mesh.position.set(lx, yCenter, lz);
        mesh.rotation.y = Math.atan2(lnx - ox, lnz - oz);
        grp.add(mesh);

        disposers.push(() => {
            geo.dispose();
            mat.dispose();
            tex.dispose();
        });
    };

    // 1. Crisp Civic Wayfinding Plaques for Rooms 1A, 1B, 2A & 2B
    for (let i = 0; i < ROOM_PLAQUES.length; i++) {
        const p = ROOM_PLAQUES[i];
        const fy = p.floor === 1 ? y1 : y2;
        const inward = -p.side;
        const planeX = p.side * wingX + inward * (p.wallHalf + 0.095);
        addTexturedPlane(planeX, fy + p.yOff + 0.27, 4.0, 4.24, 0.44, inward, 0, (ctx, w, h) => {
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(0, 0, w, h);
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 6;
            ctx.strokeRect(8, 8, w - 16, h - 16);
            ctx.fillStyle = '#e0f2fe';
            ctx.font = 'bold 38px Inter, system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(`${p.code}  •  ${p.name}`, w * 0.5, h * 0.52);
        }, 1024, 140);
    }

    // 2. Room 1B Code Compliance Screen Display (`facing -X` into Room 1B)
    const totalRules = getAllEngineeringStandards().length;
    addTexturedPlane(inX1 - 0.275, y1 + 2.05, ccUZ, 2.98, 1.28, -1, 0, (ctx, w, h) => {
        ctx.fillStyle = '#0b1324';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 8;
        ctx.strokeRect(14, 14, w - 28, h - 28);

        ctx.fillStyle = '#34d399';
        ctx.font = 'bold 24px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('CITY HALL • ROOM 1B', 44, 56);

        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 42px Inter, system-ui, sans-serif';
        ctx.fillText('CODE COMPLIANCE', 44, 106);

        ctx.fillStyle = '#94a3b8';
        ctx.font = '22px Inter, system-ui, sans-serif';
        ctx.fillText(`${STANDARDS_CATEGORIES.length} Categories  •  ${totalRules} Verified Rules`, 44, 142);

        let yRow = 188;
        for (let ci = 0; ci < STANDARDS_CATEGORIES.length; ci++) {
            const cat = STANDARDS_CATEGORIES[ci];
            ctx.fillStyle = cat.accent;
            ctx.fillRect(44, yRow - 14, 13, 13);
            ctx.fillStyle = '#e2e8f0';
            ctx.font = 'bold 22px Inter, system-ui, sans-serif';
            ctx.fillText(`${cat.code}  —  ${cat.title} (${cat.entries.length})`, 70, yRow - 1);
            yRow += 37;
        }
    }, 1024, 440);

    // 3. Single Canonical Interactive Trigger on the Room 1B Code Compliance Console
    interactables.push(createShopInteractable({
        B,
        grp,
        ux: ccUX,
        y0: y1,
        uz: ccUZ,
        label: 'Room 1B • Code Compliance Console',
        prompt: '[E] / [Tab]+Click: Open Code Compliance Registry',
        radius: 3.6,
        maxClickDist: 7.5,
        hitSize: [1.1, 2.2, 3.8],
        hitOffsetY: 1.2,
        onInteract: () => openEngineeringStandardsUI('all')
    }));

    return { interactables, disposers };
}
