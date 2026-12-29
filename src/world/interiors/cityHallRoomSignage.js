/**
 * File: src/world/interiors/cityHallRoomSignage.js
 * City Hall Wayfinding Plaques (Rooms 1A, 1B, 2A, 2B) & Room 2B Engineering Standards Console
 *
 * Matches Central Library's clean number-letter hall plaque aesthetic without changing any
 * City Hall room geometry, wall positions, doors, or windows:
 *  - Room 1A (Floor 1, West Wing): Urban Planning & Cartography Hall
 *  - Room 1B (Floor 1, East Wing): Municipal Planning & Engineering
 *  - Room 2A (Floor 2, West Wing): City Council Chamber
 *  - Room 2B (Floor 2, East Wing): Public Records & Engineering Standards
 */

import * as THREE from 'three';
import { createShopInteractable } from './mallShops/registry.js';
import { openEngineeringStandardsUI } from '../cityHall/engineeringStandardsUI.js';
import { STANDARDS_CATEGORIES, getAllEngineeringStandards } from '../cityHall/engineeringStandardsData.js';

const ROOM_PLAQUES = [
    { code: 'ROOM 1A', name: 'CARTOGRAPHY HALL',            floor: 1, side: -1, yOff: 3.74, wallHalf: 0.11 },
    { code: 'ROOM 1B', name: 'MUNICIPAL PLANNING',          floor: 1, side:  1, yOff: 3.74, wallHalf: 0.11 },
    { code: 'ROOM 2A', name: 'CITY COUNCIL CHAMBER',        floor: 2, side: -1, yOff: 3.00, wallHalf: 0.10 },
    { code: 'ROOM 2B', name: 'PUBLIC RECORDS & STANDARDS',  floor: 2, side:  1, yOff: 3.00, wallHalf: 0.10 }
];

/**
 * Emit static 3D sign backing trim for Rooms 1A–2B and the grounded Room 2B Engineering
 * Standards Registry Wall Console (flush on the solid East-Wall pier at `uz = 5.25`).
 */
export function buildCityHallSignageAndRoom2BGeometry(B, { y1, y2, wingX, inX1 }) {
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

    // 2. Room 2B Grounded Wall-Mounted Engineering Standards Console on solid East-Wall pier (`uz = 5.25`)
    //    Strictly clear of Floor 2 East windows (`[-7..+3]` and `[+7.5..+17.5]`) and >= 6 m from central kiosk!
    const stdUX = inX1 - 0.52;
    const stdUZ = 5.25;
    B.addBox(stdUX, y2, stdUZ, 0.84, 0.96, 3.6, '#1e293b', true, true);
    B.addBox(stdUX - 0.02, y2 + 0.96, stdUZ, 0.90, 0.06, 3.72, '#475569', false, true);
    B.addBox(inX1 - 0.22, y2 + 1.02, stdUZ - 1.10, 0.14, 0.34, 0.14, '#64748b', false, true);
    B.addBox(inX1 - 0.22, y2 + 1.02, stdUZ + 1.10, 0.14, 0.34, 0.14, '#64748b', false, true);
    B.addBox(inX1 - 0.15, y2 + 1.28, stdUZ, 0.14, 1.58, 3.34, '#0f172a', false, true);
    B.addBox(inX1 - 0.24, y2 + 1.38, stdUZ, 0.04, 1.34, 3.04, '#10b981', false);

    return { stdUX, stdUZ };
}

/**
 * Attach live CanvasTexture wayfinding plaques (Rooms 1A, 1B, 2A, 2B), Room 2B Console Screen,
 * and Room 2B Engineering Standards Registry interactables (Console + Archive Shelves).
 */
export function attachCityHallRoomSignageAndRoom2B(B, grp, { y1, y2, wingX, inX1, stdUX, stdUZ }) {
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

    // 2. Room 2B Engineering Standards Registry Screen Display (`facing -X` into Room 2B)
    const totalRules = getAllEngineeringStandards().length;
    addTexturedPlane(inX1 - 0.275, y2 + 2.05, stdUZ, 2.98, 1.28, -1, 0, (ctx, w, h) => {
        ctx.fillStyle = '#0b1324';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 8;
        ctx.strokeRect(14, 14, w - 28, h - 28);

        ctx.fillStyle = '#34d399';
        ctx.font = 'bold 26px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('CITY HALL • ROOM 2B', 44, 64);

        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 42px Inter, system-ui, sans-serif';
        ctx.fillText('ENGINEERING STANDARDS & QA REGISTRY', 44, 118);

        ctx.fillStyle = '#94a3b8';
        ctx.font = '24px Inter, system-ui, sans-serif';
        ctx.fillText(`${STANDARDS_CATEGORIES.length} Categories  •  ${totalRules} Verified Design Rules`, 44, 160);

        let yRow = 216;
        for (let ci = 0; ci < STANDARDS_CATEGORIES.length; ci++) {
            const cat = STANDARDS_CATEGORIES[ci];
            ctx.fillStyle = cat.accent;
            ctx.fillRect(44, yRow - 16, 14, 14);
            ctx.fillStyle = '#e2e8f0';
            ctx.font = 'bold 25px Inter, system-ui, sans-serif';
            ctx.fillText(`${cat.code}  —  ${cat.title} (${cat.entries.length})`, 74, yRow - 2);
            yRow += 42;
        }
    }, 1024, 440);

    // 3. Interactive Trigger on Room 2B Wall Console + Both Room 2B Archive Shelves
    interactables.push(createShopInteractable({
        B,
        grp,
        ux: stdUX,
        y0: y2,
        uz: stdUZ,
        label: 'Room 2B • Engineering Standards & QA Registry',
        prompt: '[E] / [Tab]+Click: Open Engineering Standards & Build Verification Registry',
        radius: 3.6,
        maxClickDist: 7.5,
        hitSize: [1.1, 2.2, 3.8],
        hitOffsetY: 1.2,
        onInteract: () => openEngineeringStandardsUI('all')
    }));

    for (const sx of [17.5, 23.8]) {
        interactables.push(createShopInteractable({
            B,
            grp,
            ux: sx,
            y0: y2,
            uz: -7.2,
            label: 'Room 2B • Engineering Standards Archive Shelf',
            prompt: '[E] / [Tab]+Click: Open Engineering Standards & QA Registry',
            radius: 3.2,
            maxClickDist: 7.2,
            hitSize: [4.4, 2.6, 0.9],
            hitOffsetY: 1.3,
            onInteract: () => openEngineeringStandardsUI('all')
        }));
    }

    return { interactables, disposers };
}
