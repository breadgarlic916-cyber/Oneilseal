/**
 * File: src/world/interiors/libraryPlanWing.js
 * Central Library — Floor 1 Hall 1A ("Implementation Plans" / Plan Visualizer Room)
 *
 * Dedicated in-world staging room for visualizing active implementation plans:
 *  - When `ACTIVE_IMPLEMENTATION_PLAN` is `null` (no active plan in progress):
 *      Renders ONLY the clean open exhibition hall & entrance archway plaque (`HALL 1A • IMPLEMENTATION PLANS`)
 *      with NO diorama, NO pedestal, and NO UI.
 *  - When an active plan IS registered (a building, infrastructure, interior cutaway, or
 *    description-only implementation plan):
 *      Automatically mounts its 3D Diorama / 3D Interior Cutaway model (if applicable) and
 *      interactive plan reader right inside Hall 1A (`x = -27.68..-12.50, z = +5.60..+23.68`)!
 */

import * as THREE from 'three';
import { openDevicePanel } from '../../ui/cursorMode.js';
import { createShopInteractable } from './mallShops/registry.js';

/**
 * Active Implementation Plan currently staged in Hall 1A (`null` when nothing is being planned).
 *
 * Supported plan descriptor shape when active:
 *   {
 *     title: string,
 *     subtitle?: string,
 *     summary: string,
 *     sections?: [{ heading: string, bullets: string[] }],
 *     buildDioramaGeometry?: (B, { cx, cz, floorY, tableTopY }) => void,
 *     buildCutawayGeometry?: (B, { cx, cz, floorY, tableTopY }) => void
 *   }
 */
export const ACTIVE_IMPLEMENTATION_PLAN = null;

function openActivePlanUI(plan) {
    if (!plan) return;
    openDevicePanel({
        id: 'library_implementation_plan',
        title: `Hall 1A • Implementation Plan — ${plan.title}`,
        subtitle: plan.subtitle || 'Active Plan Specification',
        widthClass: 'max-w-3xl',
        buildBody: (container) => {
            const sectionsHtml = (plan.sections || []).map(sec => (
                `<div class="bg-slate-950/80 rounded-xl p-3 border border-slate-800 space-y-1.5">` +
                    `<div class="text-xs font-bold uppercase tracking-wider text-sky-300">${sec.heading}</div>` +
                    `<ul class="space-y-1 text-xs text-slate-200 list-disc pl-4">` +
                        (sec.bullets || []).map(b => `<li>${b}</li>`).join('') +
                    `</ul>` +
                `</div>`
            )).join('');
            container.innerHTML =
                `<div class="space-y-3">` +
                    `<p class="text-xs text-slate-300 leading-relaxed bg-slate-900/80 rounded-xl p-3 border border-slate-800">${plan.summary || ''}</p>` +
                    sectionsHtml +
                `</div>`;
        }
    });
}

/**
 * Emit Hall 1A's clean exhibition floor, entrance plaque backing, and (ONLY when an active plan
 * is set) its 3D Diorama / Interior Cutaway pedestal or description lectern.
 */
export function buildLibraryPlanWingGeometry(B, { fy, inX0, wingX, divZ, inZ1 }) {
    const x0 = inX0;            // -27.68
    const x1 = -wingX;          // -12.50
    const z0 = divZ;            // +5.60
    const z1 = inZ1;            // +23.68
    const cx = (x0 + x1) * 0.5; // -20.09
    const cz = (z0 + z1) * 0.5; // +14.64
    const floorY = fy + 0.015;

    // 1. Warm hardwood gallery floor overlay (zero z-fighting!)
    B.addFloorSlab(cx, floorY, cz, (x1 - x0) - 0.28, (z1 - z0) - 0.28, 'wood', 0.016, false);

    // 2. Entrance Archway Brass Sign Backing (facing +X into the Floor 1 Entry Vestibule)
    B.addBox(-wingX + 0.14, fy + 3.42, 14.5, 0.08, 0.54, 4.2, '#3b332b', false, true);
    B.addBox(-wingX + 0.17, fy + 3.42, 14.5, 0.04, 0.46, 4.06, '#b45309', false, true);

    // 3. When NO active plan is staged, leave the hall completely empty & ready!
    const plan = ACTIVE_IMPLEMENTATION_PLAN;
    if (!plan) return;

    const hasDiorama = typeof plan.buildDioramaGeometry === 'function';
    const hasCutaway = typeof plan.buildCutawayGeometry === 'function';
    const tblH = 0.90;
    const tableTopY = floorY + tblH + 0.016;

    if (hasDiorama && hasCutaway) {
        // Twin pedestals: Exterior/Site Diorama (North) + 3D Interior Cutaway (South)
        for (const tz of [cz + 2.6, cz - 2.6]) {
            B.addBox(cx, floorY, tz, 3.60, tblH - 0.06, 2.60, '#4a3423', true);
            B.addBox(cx, floorY + tblH - 0.06, tz, 3.92, 0.06, 2.92, '#1e293b', true, true);
            B.addBox(cx, floorY + tblH + 0.004, tz, 3.48, 0.012, 2.48, '#0f2942', false);
        }
        plan.buildDioramaGeometry(B, { cx, cz: cz + 2.6, floorY, tableTopY });
        plan.buildCutawayGeometry(B, { cx, cz: cz - 2.6, floorY, tableTopY });
    } else if (hasDiorama || hasCutaway) {
        // Single centerpiece 3D Diorama or 3D Interior Cutaway table
        B.addBox(cx, floorY, cz, 4.20, tblH - 0.06, 3.00, '#4a3423', true);
        B.addBox(cx, floorY + tblH - 0.06, cz, 4.52, 0.06, 3.32, '#1e293b', true, true);
        B.addBox(cx, floorY + tblH + 0.004, cz, 4.04, 0.012, 2.84, '#0f2942', false);
        if (hasDiorama) plan.buildDioramaGeometry(B, { cx, cz, floorY, tableTopY });
        else plan.buildCutawayGeometry(B, { cx, cz, floorY, tableTopY });
    } else {
        // Description-only plan lectern (when a plan has no 3D visual)
        B.addBox(cx, floorY, cz, 0.72, 1.05, 0.56, '#4a3423', true, true);
        B.addBox(cx, floorY + 1.05, cz, 0.88, 0.08, 0.68, '#1e293b', true, true);
    }
}

/**
 * Attach Hall 1A's entrance archway plaque and (ONLY when an active plan is set) its interactive UI trigger.
 */
export function attachLibraryPlanWingDisplays(B, grp, { fy, wingX, inX0, divZ, inZ1 }) {
    const interactables = [];
    const disposers = [];
    const floorY = fy + 0.015;
    const cx = (inX0 - wingX) * 0.5; // -20.09
    const cz = (divZ + inZ1) * 0.5;  // +14.64

    // 1. Entrance Brass Wayfinding Plaque above Hall 1A Archway (`facing +X` into Entry Vestibule)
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
            ctx.fillText('HALL 1A  •  IMPLEMENTATION PLANS', 512, 72);

            const tex = new THREE.CanvasTexture(cvs);
            tex.anisotropy = 4;
            const geo = new THREE.PlaneGeometry(4.02, 0.44);
            const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.FrontSide });
            const mesh = new THREE.Mesh(geo, mat);
            const [lx, lz] = B.toLocal(-wingX + 0.21, 14.5);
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

    // 2. When NO active plan is staged, attach ZERO UI or interactables!
    const plan = ACTIVE_IMPLEMENTATION_PLAN;
    if (!plan) return { interactables, disposers };

    interactables.push(createShopInteractable({
        B,
        grp,
        ux: cx,
        y0: floorY,
        uz: cz,
        label: `Implementation Plan: ${plan.title}`,
        prompt: `[E] / [Tab]+Click: Inspect Implementation Plan — ${plan.title}`,
        radius: 3.4,
        maxClickDist: 7.5,
        hitSize: [4.6, 2.0, 3.4],
        hitOffsetY: 1.1,
        onInteract: () => openActivePlanUI(plan)
    }));

    return { interactables, disposers };
}
