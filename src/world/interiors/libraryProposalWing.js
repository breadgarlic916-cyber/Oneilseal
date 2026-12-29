/**
 * File: src/world/interiors/libraryProposalWing.js
 * Central Library — Floor 1 Hall 1B ("Proposal Room")
 *
 * Fits cleanly inside existing Floor 1 Rear-West Subject Hall 1B (`x = -27.68..-12.50`,
 * `z = -12.50..+5.60`) without modifying any Library walls, doors, windows, or dimensions:
 *  - Entrance Archway Brass Plaque (`HALL 1B  •  PROPOSAL ROOM`, facing `+X` into Floor 1 Rotunda!)
 *  - 5 Unlabeled classic walnut bookshelves — any bookshelf in Hall 1B opens the full Proposal
 *    Room UI (`openProposalShelfUI`), keeping proposals exclusively accessible from Hall 1B
 *    without cluttering individual shelves with fixed labels
 *  - Wide `>= 2.6 m` walkable aisles, sunlit West reading table & corner plants
 */

import * as THREE from 'three';
import { createShopInteractable } from './mallShops/registry.js';
import { openProposalShelfUI } from '../library/proposalRoomUI.js';

const PROPOSAL_SHELF_LAYOUT = [
    { ux: -24.2, uz: 5.24,  length: 4.2, alongX: true,  bookColor: '#1e3a5f', hitSize: [4.4, 2.4, 0.9] },
    { ux: -16.0, uz: 5.24,  length: 4.2, alongX: true,  bookColor: '#7c2d12', hitSize: [4.4, 2.4, 0.9] },
    { ux: -19.2, uz: -0.8,  length: 4.6, alongX: true,  bookColor: '#14532d', hitSize: [4.8, 2.4, 0.9] },
    { ux: -19.2, uz: -6.1,  length: 4.6, alongX: true,  bookColor: '#581c87', hitSize: [4.8, 2.4, 0.9] },
    { ux: -12.86, uz: -9.1, length: 4.2, alongX: false, bookColor: '#78350f', hitSize: [0.9, 2.4, 4.4] }
];

/**
 * Emit the static 3D walnut bookshelves, reading table, plants & archway plaque backing for Hall 1B.
 */
export function buildLibraryProposalWingGeometry(B, { fy, inX0, wingX, divZ, rearWallZ }) {
    const x0 = inX0;            // -27.68
    const x1 = -wingX;          // -12.50
    const z0 = rearWallZ;       // -12.50
    const z1 = divZ;            // +5.60
    const cx = (x0 + x1) * 0.5; // -20.09
    const cz = (z0 + z1) * 0.5; // -3.45
    const floorY = fy + 0.015;

    // 1. Warm hardwood gallery floor overlay (matches all other Library halls, zero z-fighting!)
    B.addFloorSlab(cx, floorY, cz, (x1 - x0) - 0.28, (z1 - z0) - 0.28, 'wood', 0.016, false);

    // 2. Five Unlabeled Walnut Bookshelves
    for (let i = 0; i < PROPOSAL_SHELF_LAYOUT.length; i++) {
        const sp = PROPOSAL_SHELF_LAYOUT[i];
        B.addBookshelf(sp.ux, floorY, sp.uz, sp.length, 2.35, sp.alongX, {
            frameColor: '#5c4028',
            fillColor: sp.bookColor
        });
    }

    // 3. Quiet sunlit reading table tucked near the West window + corner plants
    B.addTableAndChairs(inX0 + 3.1, floorY, cz, 2.2, 3.4, 4, {
        topColor: '#7c5838',
        legColor: '#4a3423',
        chairColor: '#334155'
    });
    B.addPlant(inX0 + 1.1, floorY, divZ - 1.2);
    B.addPlant(inX0 + 1.1, floorY, rearWallZ + 1.2);

    // 4. Entrance Archway Brass Sign Backing (facing +X into the Floor 1 Rotunda at `uz = -3.5`)
    B.addBox(-wingX + 0.14, fy + 3.42, -3.5, 0.08, 0.54, 4.2, '#3b332b', false, true);
    B.addBox(-wingX + 0.17, fy + 3.42, -3.5, 0.04, 0.46, 4.06, '#b45309', false, true);
}

/**
 * Attach Entrance Archway Plaque & unified bookshelf proposal triggers for Hall 1B.
 * Returns `{ interactables, disposers }`.
 */
export function attachLibraryProposalWingDisplays(B, grp, { fy, wingX }) {
    const interactables = [];
    const disposers = [];
    const floorY = fy + 0.015;

    // 1. Entrance Brass Wayfinding Plaque above Hall 1B Rotunda Archway (`facing +X`)
    if (typeof document !== 'undefined') {
        const cvs = document.createElement('canvas');
        cvs.width = 1024;
        cvs.height = 140;
        const ctx = cvs.getContext('2d');
        if (ctx) {
            ctx.fillStyle = '#1c1917';
            ctx.fillRect(0, 0, 1024, 140);
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 6;
            ctx.strokeRect(8, 8, 1008, 124);
            ctx.fillStyle = '#fde68a';
            ctx.font = 'bold 42px Inter, system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('HALL 1B  •  PROPOSAL ROOM', 512, 72);

            const tex = new THREE.CanvasTexture(cvs);
            tex.anisotropy = 4;
            const geo = new THREE.PlaneGeometry(4.02, 0.44);
            const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.FrontSide });
            const mesh = new THREE.Mesh(geo, mat);
            const [lx, lz] = B.toLocal(-wingX + 0.21, -3.5);
            const [ox, oz] = B.toLocal(0, 0);
            const [lnx, lnz] = B.toLocal(1, 0);
            mesh.position.set(lx, fy + 3.69, lz);
            mesh.rotation.y = Math.atan2(lnx - ox, lnz - oz);
            grp.add(mesh);

            disposers.push(() => {
                geo.dispose();
                mat.dispose();
                tex.dispose();
            });
        }
    }

    // 2. Unlabeled Bookshelves — every shelf in Hall 1B opens the Proposal Room browser!
    for (let i = 0; i < PROPOSAL_SHELF_LAYOUT.length; i++) {
        const sp = PROPOSAL_SHELF_LAYOUT[i];
        interactables.push(createShopInteractable({
            B,
            grp,
            ux: sp.ux,
            y0: floorY,
            uz: sp.uz,
            label: 'Proposal Room Bookshelf',
            prompt: '[E] / [Tab]+Click: Browse Proposals',
            radius: 3.1,
            maxClickDist: 7.2,
            hitSize: sp.hitSize,
            hitOffsetY: 1.25,
            onInteract: () => openProposalShelfUI()
        }));
    }

    return { interactables, disposers };
}
