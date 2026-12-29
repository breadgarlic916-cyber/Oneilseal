/**
 * File: src/world/interiors/libraryStudyHall1D.js
 * Central Library — Floor 1 Hall 1D ("Study Hall: Introduction to Architecture")
 *
 * Authentic, calm Architecture Reading & Drafting Studio inside Floor 1 Rear-East
 * Subject Hall 1D (`x = +12.50..+27.68`, `z = -12.50..+5.60`) without modifying any
 * Library walls, windows, or dimensions:
 *  - Entrance Archway Brass Plaque (`HALL 1D • INTRO TO ARCHITECTURE`, facing `-X`)
 *  - SINGLE Focal Interactive Station: Grand Central Architectural Study & Drafting Table
 *    centered cleanly on the West archway axis (`ux = +20.2, uz = -3.5`) atop a warm woven
 *    studio rug with a crisp tabletop architectural plate — opens the complete multi-part
 *    curriculum (no multi-object tab skipping!)
 *  - Pure Studio Atmosphere: Perimeter walnut bookcases on solid piers, framed brass-trimmed
 *    architectural pin-up boards on the solid East wall piers, a cozy sunlit South-East
 *    reading lounge (rug + walnut sofa + low coffee table), and greenery framing the windows.
 */

import * as THREE from 'three';
import { player } from '../../state.js';
import { playerInTargetLocal } from './builder.js';
import { createShopInteractable } from './mallShops/registry.js';
import { buildSensoryDeprivationPodMesh } from './sensoryPodModel.js';
import { openSensoryPodUI } from '../holodeck/holodeckEngine.js';

/**
 * Emit the static 3D studio furniture, bookcases, lounge, wall pin-up frames & sign backing.
 */
export function buildLibraryStudyHall1DGeometry(B, { fy, wingX, inX1, divZ, rearWallZ }) {
    const x0 = wingX;           // +12.50
    const x1 = inX1;            // +27.68
    const z0 = rearWallZ;       // -12.50
    const z1 = divZ;            // +5.60
    const cx = (x0 + x1) * 0.5; // +20.09
    const cz = (z0 + z1) * 0.5; // -3.45
    const floorY = fy + 0.015;

    // 1. Warm hardwood gallery floor overlay (matches all other Library halls, zero z-fighting!)
    B.addFloorSlab(cx, floorY, cz, (x1 - x0) - 0.28, (z1 - z0) - 0.28, 'wood', 0.016, false);

    // 2. Perimeter walnut bookcases strictly on solid piers (pure studio atmosphere!)
    B.addBookshelf(cx - 4.1, floorY, divZ - 0.36, 4.2, 2.35, true, { frameColor: '#5c4028', fillColor: '#7c2d12' });
    B.addBookshelf(cx + 4.1, floorY, divZ - 0.36, 4.2, 2.35, true, { frameColor: '#5c4028', fillColor: '#1e3a5f' });
    B.addBookshelf(wingX + 0.36, floorY, -8.60, 3.8, 2.35, false, { frameColor: '#5c4028', fillColor: '#14532d' });

    // 3. SINGLE Focal Centerpiece: Dry-Type Sensory Deprivation Pod docking zone centered on archway axis (`uz = -3.5`)
    // Invisible solid collider matching the spherical pod body so the player walks cleanly around the orb!
    B.addRug(20.2, floorY, -3.5, 5.4, 5.4, '#334155');
    B.addCollider(20.2, floorY, -3.5, 2.30, 2.55, 2.30);

    // 4. Sunlit South-East Reading Lounge Corner (human-scale refuge overlooking the East & South windows!)
    B.addRug(24.3, floorY, -9.2, 3.6, 3.0, '#5a3d36');
    B.addSofa(25.2, floorY, -9.2, '-x', '#6b442a', 2.4);
    B.addTable(23.5, floorY, -9.2, 0.90, 1.40, { topColor: '#6b4c32', height: 0.45 });

    // 5. Two Framed Architectural Pin-Up Boards on the solid windowless East wall piers (`uz = +3.85`, `-10.70`)
    for (const pz of [3.85, -10.70]) {
        B.addBox(inX1 - 0.08, floorY + 1.18, pz, 0.06, 1.48, 2.36, '#3b332b', false, true);
        B.addBox(inX1 - 0.11, floorY + 1.24, pz, 0.03, 1.36, 2.24, '#b45309', false, true);
    }

    // 6. Indoor greenery cleanly framing the sunlit East & South windows (clear of all doors/boards!)
    B.addPlant(inX1 - 1.1, floorY, 1.6);
    B.addPlant(17.0, floorY, rearWallZ + 1.1);

    // 7. Entrance Archway Brass Sign Backing (facing `-X` into Floor 1 Rotunda at `uz = -3.5`)
    B.addBox(wingX - 0.14, fy + 3.42, -3.5, 0.08, 0.54, 4.2, '#3b332b', false, true);
    B.addBox(wingX - 0.17, fy + 3.42, -3.5, 0.04, 0.46, 4.06, '#b45309', false, true);
}

/**
 * Attach Entrance Plaque, framed visual architectural wall plates, tabletop blueprint sheet,
 * and the SINGLE focal Study Table interactable for Hall 1D.
 */
export function attachLibraryStudyHall1DDisplays(B, grp, { fy, wingX, inX1 }) {
    const interactables = [];
    const disposers = [];
    const floorY = fy + 0.015;

    const addVerticalPlane = (ux, yCenter, uz, width, height, nx, nz, drawFn, pxW = 1024, pxH = 140) => {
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

    // 1. Entrance Brass Wayfinding Plaque (`facing -X` into Floor 1 Rotunda)
    addVerticalPlane(wingX - 0.21, fy + 3.69, -3.5, 4.02, 0.44, -1, 0, (_c, ctx) => {
        ctx.fillStyle = '#1c1917';
        ctx.fillRect(0, 0, 1024, 140);
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 6;
        ctx.strokeRect(8, 8, 1008, 124);
        ctx.fillStyle = '#fde68a';
        ctx.font = 'bold 40px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('HALL 1D  •  CONCEPT LAB', 512, 72);
    });

    // 2. North East-Wall Visual Pin-Up Board (Five-Star Spatial Sequence & Section Plate — visual art only)
    addVerticalPlane(inX1 - 0.14, floorY + 1.92, 3.85, 2.18, 1.30, -1, 0, (_c, ctx) => {
        ctx.fillStyle = '#f5f0e6';
        ctx.fillRect(0, 0, 1024, 610);
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 6;
        ctx.strokeRect(18, 18, 988, 574);
        ctx.fillStyle = '#1e293b';
        ctx.font = 'bold 34px Inter, system-ui, sans-serif';
        ctx.fillText('SPATIAL SEQUENCE  •  COMPRESSION & RELEASE', 48, 76);
        ctx.fillStyle = '#64748b';
        ctx.font = '600 20px monospace';
        ctx.fillText('PLATE I  •  THRESHOLD, ROTUNDA SECTION & 3-LAYER LIGHT', 48, 112);

        // Clean architectural section sketch
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 4;
        ctx.strokeRect(80, 310, 220, 180);
        ctx.strokeRect(300, 175, 420, 315);
        ctx.strokeRect(410, 130, 200, 45);
        ctx.strokeRect(720, 265, 220, 225);
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(60, 490); ctx.lineTo(964, 490);
        ctx.stroke();
        ctx.fillStyle = '#475569';
        ctx.font = 'bold 20px Inter, system-ui, sans-serif';
        ctx.fillText('FOYER', 155, 535);
        ctx.fillText('MAIN HALL / ROTUNDA', 405, 535);
        ctx.fillText('STUDY WING', 765, 535);
    }, 1024, 610);

    // 3. South East-Wall Visual Pin-Up Board (Master Planning Loop & Branch Diagram — visual art only)
    addVerticalPlane(inX1 - 0.14, floorY + 1.92, -10.70, 2.18, 1.30, -1, 0, (_c, ctx) => {
        ctx.fillStyle = '#0f294a';
        ctx.fillRect(0, 0, 1024, 610);
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 6;
        ctx.strokeRect(18, 18, 988, 574);
        ctx.fillStyle = '#e0f2fe';
        ctx.font = 'bold 34px Inter, system-ui, sans-serif';
        ctx.fillText('MASTER PLANNING  •  LOOP & HUB TOPOLOGY', 48, 76);
        ctx.fillStyle = '#93c5fd';
        ctx.font = '600 20px monospace';
        ctx.fillText('PLATE II  •  PRIMARY CIRCUIT, VISUAL MAGNET & BRANCHES', 48, 112);

        // Crisp cyan blueprint loop + central focal landmark
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(440, 355, 260, 145, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(440, 355, 42, 0, Math.PI * 2);
        ctx.stroke();
        // Branch spurs linking east
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(690, 315); ctx.lineTo(890, 250);
        ctx.moveTo(655, 445); ctx.lineTo(890, 470);
        ctx.stroke();
        ctx.fillStyle = '#e0f2fe';
        ctx.font = 'bold 20px monospace';
        ctx.fillText('HUB', 418, 362);
        ctx.fillText('SPUR A', 855, 232);
        ctx.fillText('SPUR B', 855, 505);
    }, 1024, 610);

    // 4. Mount the Dry-Type Sensory Deprivation Pod 3D Model facing `-X` toward the West Rotunda Archway!
    const [podLX, podLZ] = B.toLocal(20.2, -3.5);
    const [ox, oz] = B.toLocal(0, 0);
    const [lnx, lnz] = B.toLocal(-1, 0);
    const pod = buildSensoryDeprivationPodMesh({
        lx: podLX,
        floorY,
        lz: podLZ,
        nx: lnx - ox,
        nz: lnz - oz
    });
    grp.add(pod.podGroup);
    disposers.push(() => pod.dispose());

    const updaters = [
        (dt, entry) => {
            if (!entry || !entry.target || entry.cyl !== player.cylinder) return;
            const pl = playerInTargetLocal(entry.target);
            pod.update(dt, pl.x, pl.y, pl.z);
        }
    ];

    // 5. SINGLE Focal Interactive Station — Concept Lab Sensory Deprivation Pod (Dry Type)
    interactables.push(createShopInteractable({
        B,
        grp,
        ux: 20.2,
        y0: floorY,
        uz: -3.5,
        label: 'Concept Lab — Sensory Deprivation Pod',
        prompt: '[E] / [Tab]+Click: Enter Sensory Pod — Concept Lab',
        radius: 3.6,
        maxClickDist: 7.5,
        hitSize: [2.5, 2.6, 2.5],
        hitOffsetY: 1.35,
        onInteract: () => openSensoryPodUI()
    }));

    return { interactables, disposers, updaters };
}
