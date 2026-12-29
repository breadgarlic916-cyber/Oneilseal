/**
 * File: src/world/interiors/libraryTodoWing.js
 * Central Library — Floor 1 Hall 1C ("To-Do List" Room)
 *
 * Fits cleanly inside existing Floor 1 Front-East Subject Hall 1C (`x = +12.50..+27.68`,
 * `z = +5.60..+23.68`, directly across the main Entry Vestibule from Hall 1A) without
 * changing any Library walls, openings, or room dimensions:
 *  - Entrance Archway Brass Plaque (`HALL 1C  •  TO-DO LIST`, facing `-X` into Entry!)
 *  - Centerpiece Walnut & Slate Standing To-Do Board displaying the live list directly
 *    in first-person with `[E] / [Tab]+Click` opening the simple To-Do List UI
 *  - Clean perimeter bookshelves & reading table well clear of all passages & windows
 */

import * as THREE from 'three';
import { createShopInteractable } from './mallShops/registry.js';
import { LIBRARY_TODO_ITEMS } from '../library/todoListData.js';
import { openLibraryTodoUI } from '../library/todoListUI.js';

/**
 * Emit static 3D furniture & standing board housing for Hall 1B into Builder `B`.
 */
export function buildLibraryTodoWingGeometry(B, { fy, wingX, inX1, divZ, inZ1 }) {
    const x0 = wingX;           // +12.50
    const x1 = inX1;            // +27.68
    const z0 = divZ;            // +5.60
    const z1 = inZ1;            // +23.68
    const cx = (x0 + x1) * 0.5; // +20.09
    const cz = (z0 + z1) * 0.5; // +14.64
    const floorY = fy + 0.015;

    // 1. Warm hardwood gallery floor overlay (matches all other Library halls, zero z-fighting!)
    B.addFloorSlab(cx, floorY, cz, (x1 - x0) - 0.28, (z1 - z0) - 0.28, 'wood', 0.016, false);

    // 2. Perimeter bookshelves strictly along solid south divider piers & solid west pier
    B.addBookshelf(cx - 4.1, floorY, divZ + 0.36, 4.2, 2.35, true, { frameColor: '#5c4028', fillColor: '#1e3a5f' });
    B.addBookshelf(cx + 4.1, floorY, divZ + 0.36, 4.2, 2.35, true, { frameColor: '#5c4028', fillColor: '#7c2d12' });
    B.addBookshelf(wingX + 0.36, floorY, cz + 5.6, 3.6, 2.35, false, { frameColor: '#5c4028', fillColor: '#14532d' });
    B.addPlant(inX1 - 1.1, floorY, inZ1 - 1.2);
    B.addPlant(inX1 - 1.1, floorY, divZ + 1.2);

    // 3. Entrance Archway Brass Sign Backing (facing -X into Entry Vestibule at `ux = +12.35, uz = +14.5`)
    B.addBox(wingX - 0.14, fy + 3.42, 14.5, 0.08, 0.54, 4.2, '#3b332b', false, true);
    B.addBox(wingX - 0.17, fy + 3.42, 14.5, 0.04, 0.46, 4.06, '#b45309', false, true);

    // 4. Centerpiece Standing Walnut & Slate To-Do Board (centered at `ux = +20.09, uz = +14.64`, facing `-X` toward Entrance!)
    B.addBox(cx, floorY, cz, 0.58, 0.14, 3.10, '#3b332b', true, true);
    B.addBox(cx, floorY + 0.14, cz, 0.18, 0.86, 2.50, '#475569', true, true);
    B.addBox(cx, floorY + 0.98, cz, 0.18, 2.04, 3.30, '#292524', true, true);

    // 5. Simple walnut reading bench facing the board (leaves >= 3.0 m clear aisles all around!)
    B.addBench(cx - 3.2, floorY, cz, 2.8, false, { color: '#6b4c32' });
}

/**
 * Attach live CanvasTexture signage (Archway Plaque + To-Do Board face) and interactive trigger.
 * Returns `{ interactables, disposers }`.
 */
export function attachLibraryTodoWingDisplays(B, grp, { fy, wingX, inX1, divZ, inZ1 }) {
    const interactables = [];
    const disposers = [];
    const floorY = fy + 0.015;
    const cx = (wingX + inX1) * 0.5; // +20.09
    const cz = (divZ + inZ1) * 0.5;  // +14.64

    const addTexturedPlane = (ux, yCenter, uz, width, height, nx, nz, drawFn, pxW = 1024, pxH = 640) => {
        if (typeof document === 'undefined') return;
        const cvs = document.createElement('canvas');
        cvs.width = pxW;
        cvs.height = pxH;
        const ctx = cvs.getContext('2d');
        if (!ctx) return;
        drawFn(cvs, ctx);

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

    // 1. Entrance Vestibule Brass Wayfinding Plaque (`facing -X` into Entry!)
    addTexturedPlane(wingX - 0.21, fy + 3.69, 14.5, 4.02, 0.44, -1, 0, (_c, ctx) => {
        ctx.fillStyle = '#1c1917';
        ctx.fillRect(0, 0, 1024, 140);
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 6;
        ctx.strokeRect(8, 8, 1008, 124);
        ctx.fillStyle = '#fde68a';
        ctx.font = 'bold 42px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('HALL 1C  •  TO-DO LIST', 512, 72);
    }, 1024, 140);

    // 2. Front Face of Standing To-Do Board (`facing -X` toward Entrance!)
    addTexturedPlane(cx - 0.105, floorY + 2.00, cz, 3.10, 1.86, -1, 0, (_c, ctx) => {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, 1024, 620);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 6;
        ctx.strokeRect(18, 18, 988, 584);

        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 46px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('ISLAND THREE — TO-DO LIST', 56, 82);

        ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(56, 122);
        ctx.lineTo(968, 122);
        ctx.stroke();

        ctx.font = '600 34px Inter, system-ui, sans-serif';
        let y = 186;
        for (let i = 0; i < LIBRARY_TODO_ITEMS.length; i++) {
            const it = LIBRARY_TODO_ITEMS[i];
            ctx.fillStyle = it.done ? '#34d399' : '#fbbf24';
            ctx.fillText(it.done ? '☑' : '☐', 60, y);
            ctx.fillStyle = it.done ? '#64748b' : '#e2e8f0';
            ctx.fillText(`${i + 1}.  ${it.text}`, 114, y);
            y += 62;
        }

        ctx.fillStyle = '#94a3b8';
        ctx.font = '500 22px monospace';
        ctx.fillText('[E] or [Tab]+Click to open list', 56, 562);
    }, 1024, 620);

    // 3. Interactive trigger on the To-Do Board
    interactables.push(createShopInteractable({
        B,
        grp,
        ux: cx - 0.20,
        y0: floorY,
        uz: cz,
        label: 'To-Do List Board',
        prompt: '[E] / [Tab]+Click: View To-Do List',
        radius: 3.2,
        maxClickDist: 7.5,
        hitSize: [0.65, 2.6, 3.4],
        hitOffsetY: 1.65,
        onInteract: () => openLibraryTodoUI()
    }));

    return { interactables, disposers };
}
