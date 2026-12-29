/**
 * File: src/world/interiors/libraryArchitectureWing.js
 * Central Library — Floor 2 Hall 2A ("Project Creation Notes" Archive Room)
 *
 * Fits cleanly inside existing Floor 2 Front-West Subject Hall 2A (`x = -27.68..-12.50`,
 * `z = +5.60..+23.68`, directly above Hall 1A) without changing any Library dimensions, walls,
 * or windows:
 *  - Entrance Archway Brass Plaque (`HALL 2A  •  PROJECT CREATION NOTES`, facing `+X`)
 *  - Classic walnut library bookshelves (perimeter stacks + 2 spacious center archive stacks)
 *    with readable note interactables (`[E] / [Tab]+Click` to read shelved Project Creation Notes)
 *  - Quiet sunlit reading table near the West window & corner plants
 */

import * as THREE from 'three';
import { createShopInteractable } from './mallShops/registry.js';
import {
    PROJECT_NOTE_SHELVES,
    openProjectNotesShelfUI
} from '../library/projectNotesRegistry.js';

/**
 * Emit the static 3D walnut bookshelves, reading table & sign backing for Hall 2A into Builder `B`.
 */
export function buildLibraryArchitectureWingGeometry(B, { fy, inX0, wingX, divZ, inZ1 }) {
    const x0 = inX0;            // -27.68
    const x1 = -wingX;          // -12.50
    const z0 = divZ;            // +5.60
    const z1 = inZ1;            // +23.68
    const cx = (x0 + x1) * 0.5; // -20.09
    const cz = (z0 + z1) * 0.5; // +14.64
    const floorY = fy + 0.015;

    // 1. Warm hardwood gallery floor overlay (matches all other Library halls, zero z-fighting!)
    B.addFloorSlab(cx, floorY, cz, (x1 - x0) - 0.28, (z1 - z0) - 0.28, 'wood', 0.016, false);

    // 2. Perimeter walnut bookshelves strictly along solid south divider & solid east pier
    B.addBookshelf(cx - 4.1, floorY, divZ + 0.36, 4.2, 2.35, true, { frameColor: '#5c4028', fillColor: '#1e3a5f' });
    B.addBookshelf(cx + 4.1, floorY, divZ + 0.36, 4.2, 2.35, true, { frameColor: '#5c4028', fillColor: '#7c2d12' });
    B.addBookshelf(-wingX - 0.36, floorY, cz + 5.6, 3.6, 2.35, false, { frameColor: '#5c4028', fillColor: '#14532d' });

    // 3. Two cleanly spaced interior walnut archive stacks (`>= 2.6 m` walkable aisles on every side!)
    B.addBookshelf(cx + 0.8, floorY, cz + 2.4, 4.6, 2.35, true, { frameColor: '#5c4028', fillColor: '#1e3a5f' });
    B.addBookshelf(cx + 0.8, floorY, cz - 2.4, 4.6, 2.35, true, { frameColor: '#5c4028', fillColor: '#581c87' });

    // 4. Quiet reading table tucked near the sunlit West window + corner plants
    B.addTableAndChairs(inX0 + 3.2, floorY, cz, 2.2, 3.4, 4, {
        topColor: '#7c5838',
        legColor: '#4a3423',
        chairColor: '#334155'
    });
    B.addPlant(inX0 + 1.1, floorY, inZ1 - 1.2);
    B.addPlant(inX0 + 1.1, floorY, divZ + 1.2);

    // 5. Entrance Archway Brass Sign Backing (facing +X into the Floor 2 Rotunda Gallery)
    B.addBox(-wingX + 0.14, fy + 3.42, 14.5, 0.08, 0.54, 4.2, '#3b332b', false, true);
    B.addBox(-wingX + 0.17, fy + 3.42, 14.5, 0.04, 0.46, 4.06, '#b45309', false, true);
}

/**
 * Attach Entrance Plaque, brass shelf category headers & readable bookshelf interactables for Hall 2A.
 * Returns `{ interactables, disposers }`.
 */
export function attachLibraryArchitectureWingDisplays(B, grp, { fy, wingX, inX0, divZ, inZ1 }) {
    const interactables = [];
    const disposers = [];
    const floorY = fy + 0.015;
    const cx = (inX0 - wingX) * 0.5; // -20.09
    const cz = (divZ + inZ1) * 0.5;  // +14.64

    const addTexturedPlane = (ux, yCenter, uz, width, height, nx, nz, drawFn, pxW = 1024, pxH = 140) => {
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

    // 1. Entrance Brass Wayfinding Plaque above Hall 2A Archway (`facing +X`)
    addTexturedPlane(-wingX + 0.21, fy + 3.69, 14.5, 4.02, 0.44, 1, 0, (_c, ctx) => {
        ctx.fillStyle = '#1c1917';
        ctx.fillRect(0, 0, 1024, 140);
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 6;
        ctx.strokeRect(8, 8, 1008, 124);
        ctx.fillStyle = '#fde68a';
        ctx.font = 'bold 42px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('HALL 2A  •  PROJECT CREATION NOTES', 512, 72);
    });

    // 2. Readable Bookshelves wired to `PROJECT_NOTE_SHELVES`
    const shelfSpecs = [
        {
            shelfId: 'architecture_notes',
            ux: cx + 0.8,
            uz: cz + 2.4,
            plaqueOffsetZ: -0.30,
            plaqueNX: 0,
            plaqueNZ: -1,
            hitSize: [4.8, 2.4, 0.9]
        },
        {
            shelfId: 'world_planning_notes',
            ux: cx + 0.8,
            uz: cz - 2.4,
            plaqueOffsetZ: 0.30,
            plaqueNX: 0,
            plaqueNZ: 1,
            hitSize: [4.8, 2.4, 0.9]
        },
        {
            shelfId: 'gameplay_notes',
            ux: cx - 4.1,
            uz: divZ + 0.36,
            plaqueOffsetZ: 0.30,
            plaqueNX: 0,
            plaqueNZ: 1,
            hitSize: [4.4, 2.4, 0.9]
        }
    ];

    for (let i = 0; i < shelfSpecs.length; i++) {
        const sp = shelfSpecs[i];
        const shelf = PROJECT_NOTE_SHELVES.find(s => s.id === sp.shelfId);
        if (!shelf) continue;

        // Crisp brass top header label directly on the shelf crown
        addTexturedPlane(
            sp.ux,
            floorY + 2.24,
            sp.uz + sp.plaqueOffsetZ,
            2.4,
            0.24,
            sp.plaqueNX,
            sp.plaqueNZ,
            (_c, ctx) => {
                ctx.fillStyle = '#1c1917';
                ctx.fillRect(0, 0, 1024, 140);
                ctx.strokeStyle = shelf.volumes.length ? '#38bdf8' : '#78716c';
                ctx.lineWidth = 6;
                ctx.strokeRect(8, 8, 1008, 124);
                ctx.fillStyle = shelf.volumes.length ? '#e0f2fe' : '#a8a29e';
                ctx.font = 'bold 40px Inter, system-ui, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(shelf.plaqueText, 512, 72);
            }
        );

        const countLabel = shelf.volumes.length
            ? `${shelf.volumes.length} note${shelf.volumes.length === 1 ? '' : 's'}`
            : 'empty';
        interactables.push(createShopInteractable({
            B,
            grp,
            ux: sp.ux,
            y0: floorY,
            uz: sp.uz,
            label: `${shelf.title} Bookshelf`,
            prompt: `[E] / [Tab]+Click: Browse ${shelf.title} (${countLabel})`,
            radius: 3.1,
            maxClickDist: 7.0,
            hitSize: sp.hitSize,
            hitOffsetY: 1.25,
            onInteract: () => openProjectNotesShelfUI(shelf.id)
        }));
    }

    return { interactables, disposers };
}
