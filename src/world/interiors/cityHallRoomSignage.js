/**
 * File: src/world/interiors/cityHallRoomSignage.js
 * City Hall Wayfinding Plaques (Rooms 1A, 1B, 2A, 2B),
 * Room 1B City Selection Console & Room 2B Code Compliance Console
 *
 * Matches Central Library's clean number-letter hall plaque aesthetic without changing any
 * City Hall room geometry, wall positions, doors, or windows (strict SCOPE-01 / SCOPE-02):
 *  - Room 1A (Floor 1, West Wing): Urban Planning & Cartography Hall
 *  - Room 1B (Floor 1, East Wing): City Selection (single canonical 2-city switcher console)
 *  - Room 2A (Floor 2, West Wing): City Council Chamber
 *  - Room 2B (Floor 2, East Wing): Code Compliance (single canonical standards registry console)
 */

import * as THREE from 'three';
import { createShopInteractable } from './mallShops/registry.js';
import { openMunicipalStyleUI } from '../cityHall/municipalStyleUI.js';
import { openEngineeringStandardsUI } from '../cityHall/engineeringStandardsUI.js';
import { STANDARDS_CATEGORIES, getAllEngineeringStandards } from '../cityHall/engineeringStandardsData.js';
import { getAllCityStyles } from '../cityStyles/registry.js';

const ROOM_PLAQUES = [
    { code: 'ROOM 1A', name: 'CARTOGRAPHY HALL',     floor: 1, side: -1, yOff: 3.74, wallHalf: 0.11 },
    { code: 'ROOM 1B', name: 'CITY SELECTION',       floor: 1, side:  1, yOff: 3.74, wallHalf: 0.11 },
    { code: 'ROOM 2A', name: 'CITY COUNCIL CHAMBER', floor: 2, side: -1, yOff: 3.00, wallHalf: 0.10 },
    { code: 'ROOM 2B', name: 'CODE COMPLIANCE',      floor: 2, side:  1, yOff: 3.00, wallHalf: 0.10 }
];

/**
 * Emit static 3D sign backing trim for Rooms 1A–2B, the Room 1B City Selection Wall Console
 * (`Floor 1, East solid pier uz = 5.25`), and the Room 2B Code Compliance Wall Console
 * (`Floor 2, East solid pier uz = 5.25`).
 */
export function buildCityHallSignageAndCodeComplianceGeometry(B, { y1, y2, wingX, inX1 }) {
    // 1. Archway / Doorway Wayfinding Plaque Backings facing into the Central Rotunda / Mezzanine
    for (let i = 0; i < ROOM_PLAQUES.length; i++) {
        const p = ROOM_PLAQUES[i];
        const fy = p.floor === 1 ? y1 : y2;
        const inward = -p.side;
        const baseX = p.side * wingX + inward * (p.wallHalf + 0.03);
        const trimX = p.side * wingX + inward * (p.wallHalf + 0.06);
        B.addBox(baseX, fy + p.yOff, 4.0, 0.06, 0.54, 4.45, '#1e293b', false, true);
        B.addBox(trimX, fy + p.yOff + 0.04, 4.0, 0.03, 0.46, 4.30, '#0284c7', false, true);
    }

    const consoleUX = inX1 - 0.52;
    const consoleUZ = 5.25; // Strictly clear of East windows (`[-7..+3]` and `[+7.5..+17.5]`) on both floors!

    // 2. Room 1B (Floor 1) — Grounded City Selection Console (Cyan trim)
    B.addBox(consoleUX, y1, consoleUZ, 0.84, 0.96, 3.6, '#1e293b', true, true);
    B.addBox(consoleUX - 0.02, y1 + 0.96, consoleUZ, 0.90, 0.06, 3.72, '#475569', false, true);
    B.addBox(inX1 - 0.22, y1 + 1.02, consoleUZ - 1.10, 0.14, 0.34, 0.14, '#64748b', false, true);
    B.addBox(inX1 - 0.22, y1 + 1.02, consoleUZ + 1.10, 0.14, 0.34, 0.14, '#64748b', false, true);
    B.addBox(inX1 - 0.15, y1 + 1.28, consoleUZ, 0.14, 1.58, 3.34, '#0f172a', false, true);
    B.addBox(inX1 - 0.24, y1 + 1.38, consoleUZ, 0.04, 1.34, 3.04, '#0284c7', false);

    // 3. Room 2B (Floor 2) — Grounded Code Compliance Console (Emerald trim)
    B.addBox(consoleUX, y2, consoleUZ, 0.84, 0.96, 3.6, '#1e293b', true, true);
    B.addBox(consoleUX - 0.02, y2 + 0.96, consoleUZ, 0.90, 0.06, 3.72, '#475569', false, true);
    B.addBox(inX1 - 0.22, y2 + 1.02, consoleUZ - 1.10, 0.14, 0.34, 0.14, '#64748b', false, true);
    B.addBox(inX1 - 0.22, y2 + 1.02, consoleUZ + 1.10, 0.14, 0.34, 0.14, '#64748b', false, true);
    B.addBox(inX1 - 0.15, y2 + 1.28, consoleUZ, 0.14, 1.58, 3.34, '#0f172a', false, true);
    B.addBox(inX1 - 0.24, y2 + 1.38, consoleUZ, 0.04, 1.34, 3.04, '#10b981', false);

    return { csUX: consoleUX, csUZ: consoleUZ, ccUX: consoleUX, ccUZ: consoleUZ };
}

/**
 * Attach live CanvasTexture wayfinding plaques (Rooms 1A–2B), Room 1B City Selection display,
 * Room 2B Code Compliance display, and their single canonical interactive triggers.
 */
export function attachCityHallRoomSignageAndCodeCompliance(B, grp, { city, y1, y2, wingX, inX1, csUX, csUZ, ccUX, ccUZ }) {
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

    // 2. Room 1B City Selection Screen Display (`facing -X` into Floor 1 East Wing)
    const styles = getAllCityStyles();
    addTexturedPlane(inX1 - 0.275, y1 + 2.05, csUZ, 2.98, 1.28, -1, 0, (ctx, w, h) => {
        ctx.fillStyle = '#081526';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 8;
        ctx.strokeRect(14, 14, w - 28, h - 28);

        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 24px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('CITY HALL • ROOM 1B', 44, 58);

        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 44px Inter, system-ui, sans-serif';
        ctx.fillText('CITY SELECTION STUDIO', 44, 112);

        ctx.fillStyle = '#94a3b8';
        ctx.font = '23px Inter, system-ui, sans-serif';
        ctx.fillText('Live In-Place City Layout Switcher  •  2 Official City Architectures', 44, 154);

        let yRow = 222;
        for (let si = 0; si < styles.length; si++) {
            const st = styles[si];
            ctx.fillStyle = st.accent || '#38bdf8';
            ctx.fillRect(44, yRow - 18, 16, 16);
            ctx.fillStyle = '#f1f5f9';
            ctx.font = 'bold 26px Inter, system-ui, sans-serif';
            ctx.fillText(st.name, 74, yRow - 2);
            ctx.fillStyle = '#94a3b8';
            ctx.font = '20px Inter, system-ui, sans-serif';
            ctx.fillText(`${st.streetSummary}  •  ${st.elevationSummary}`, 74, yRow + 28);
            yRow += 86;
        }
    }, 1024, 440);

    // 3. Room 2B Code Compliance Screen Display (`facing -X` into Floor 2 East Wing)
    const totalRules = getAllEngineeringStandards().length;
    addTexturedPlane(inX1 - 0.275, y2 + 2.05, ccUZ, 2.98, 1.28, -1, 0, (ctx, w, h) => {
        ctx.fillStyle = '#0b1324';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 8;
        ctx.strokeRect(14, 14, w - 28, h - 28);

        ctx.fillStyle = '#34d399';
        ctx.font = 'bold 24px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('CITY HALL • ROOM 2B', 44, 56);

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

    // 4. Single Canonical Interactive Trigger in Room 1B (City Selection)
    interactables.push(createShopInteractable({
        B,
        grp,
        ux: csUX,
        y0: y1,
        uz: csUZ,
        label: 'Room 1B • City Selection Studio',
        prompt: '[E] / [Tab]+Click: Open City Selection Tool (Default / Overwalk)',
        radius: 3.6,
        maxClickDist: 7.5,
        hitSize: [1.1, 2.2, 3.8],
        hitOffsetY: 1.2,
        onInteract: () => openMunicipalStyleUI(city)
    }));

    // 5. Single Canonical Interactive Trigger in Room 2B (Code Compliance)
    interactables.push(createShopInteractable({
        B,
        grp,
        ux: ccUX,
        y0: y2,
        uz: ccUZ,
        label: 'Room 2B • Code Compliance Console',
        prompt: '[E] / [Tab]+Click: Open Code Compliance Registry',
        radius: 3.6,
        maxClickDist: 7.5,
        hitSize: [1.1, 2.2, 3.8],
        hitOffsetY: 1.2,
        onInteract: () => openEngineeringStandardsUI('all')
    }));

    return { interactables, disposers };
}
