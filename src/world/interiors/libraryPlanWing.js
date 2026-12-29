/**
 * File: src/world/interiors/libraryPlanWing.js
 * Central Library — Floor 1 Hall 1A ("Implementation Plans" / Plan Visualizer Room)
 *
 * Dedicated in-world staging room for visualizing active implementation plans:
 *  - When `ACTIVE_IMPLEMENTATION_PLAN` is `null`: renders ONLY the clean open gallery & plaque.
 *  - When an active plan IS staged: mounts its 3D Diorama / Detail Pedestals / Blueprint Lectern
 *    and rich tabbed Implementation Plan Reader right inside Hall 1A (`x = -27.68..-12.50, z = +5.60..+23.68`)!
 */

import * as THREE from 'three';
import { openDevicePanel } from '../../ui/cursorMode.js';
import { createShopInteractable } from './mallShops/registry.js';
import { OVERWALK_CITY_IMPLEMENTATION_PLAN } from './plans/overwalkCityPlan.js';

/**
 * Active Implementation Plan currently staged in Hall 1A (set to `null` when idle).
 */
export const ACTIVE_IMPLEMENTATION_PLAN = OVERWALK_CITY_IMPLEMENTATION_PLAN;

function createAutoFitPlaqueMesh(B, { ux, y, uz, w, h, nx, nz, title, subtitle = '', accent = '#38bdf8', bg = '#0f172a' }) {
    if (typeof document === 'undefined') return null;
    const aspect = Math.max(2.0, Math.min(8.5, w / Math.max(0.2, h)));
    const cvsH = 220;
    const cvsW = Math.round(cvsH * aspect);
    const cvs = document.createElement('canvas');
    cvs.width = cvsW;
    cvs.height = cvsH;
    const ctx = cvs.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cvsW, cvsH);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, cvsW - 16, cvsH - 16);

    const maxW = cvsW - Math.max(44, Math.round(cvsW * 0.055)) * 2;
    const cxCvs = cvsW * 0.5;
    const fitFont = (text, weight, family, startPx, minPx) => {
        let sz = startPx;
        while (sz > minPx) {
            ctx.font = `${weight} ${sz}px ${family}`;
            if (ctx.measureText(text).width <= maxW) break;
            sz -= 2;
        }
        ctx.font = `${weight} ${sz}px ${family}`;
    };

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f8fafc';
    fitFont(title, 'bold', 'Inter, system-ui, sans-serif', 54, 20);
    ctx.fillText(title, cxCvs, subtitle ? 82 : 110, maxW);
    if (subtitle) {
        ctx.fillStyle = accent;
        fitFont(subtitle, '600', 'monospace', 30, 15);
        ctx.fillText(subtitle, cxCvs, 154, maxW);
    }

    const tex = new THREE.CanvasTexture(cvs);
    tex.anisotropy = 4;
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    const [lx, lz] = B.toLocal(ux, uz);
    const [ox, oz] = B.toLocal(0, 0);
    const [lnx, lnz] = B.toLocal(nx, nz);
    mesh.position.set(lx, y, lz);
    mesh.rotation.y = Math.atan2(lnx - ox, lnz - oz);

    return {
        mesh,
        dispose: () => {
            geo.dispose();
            mat.dispose();
            tex.dispose();
        }
    };
}

function openActivePlanUI(plan, initialTabIdx = 0) {
    if (!plan) return;
    const tabs = Array.isArray(plan.tabs) ? plan.tabs : [];
    let activeTab = Math.max(0, Math.min(Math.max(0, tabs.length - 1), initialTabIdx));

    openDevicePanel({
        id: 'library_implementation_plan',
        title: `Hall 1A • Implementation Plan — ${plan.title}`,
        subtitle: plan.subtitle || 'Active Implementation Blueprint',
        widthClass: 'max-w-4xl',
        buildBody: (container) => {
            const render = () => {
                // Rich tabbed implementation reader (when `plan.tabs` is provided)
                if (tabs.length) {
                    const tab = tabs[activeTab] || tabs[0];
                    const tabBar = `<div class="flex flex-wrap gap-1.5">` +
                        tabs.map((t, idx) =>
                            `<button type="button" data-plan-tab="${idx}" class="px-3 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                                idx === activeTab
                                    ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100 shadow-sm'
                                    : 'bg-slate-950/75 hover:bg-slate-900 border-slate-800 text-slate-300'
                            }">${t.label}</button>`
                        ).join('') +
                    `</div>`;

                    const metricsHtml = tab.metrics?.length
                        ? `<div class="grid grid-cols-2 sm:grid-cols-4 gap-2">` +
                              tab.metrics.map(m =>
                                  `<div class="rounded-lg bg-slate-900/90 border border-slate-800 px-2.5 py-1.5">` +
                                      `<div class="text-[9.5px] uppercase tracking-wider text-slate-400">${m.k}</div>` +
                                      `<div class="text-xs font-extrabold mt-0.5" style="color:${m.color || '#f8fafc'}">${m.v}</div>` +
                                  `</div>`
                              ).join('') +
                          `</div>`
                        : '';

                    const barsHtml = tab.bars?.length
                        ? `<div class="space-y-1.5">` +
                              `<div class="text-[10px] font-bold uppercase tracking-wider text-slate-400">${tab.barsTitle || 'Space Allocation'}</div>` +
                              tab.bars.map(b =>
                                  `<div class="space-y-0.5">` +
                                      `<div class="flex items-center justify-between text-[11px]">` +
                                          `<span class="flex items-center gap-1.5 text-slate-200 font-semibold">` +
                                              `<span class="w-2.5 h-2.5 rounded-sm inline-block shrink-0" style="background:${b.color}"></span>` +
                                              `<span>${b.label}</span>` +
                                          `</span>` +
                                          `<span class="font-mono text-slate-300">${b.value}</span>` +
                                      `</div>` +
                                      `<div class="w-full h-2 rounded-full bg-slate-900 overflow-hidden border border-slate-800">` +
                                          `<div class="h-full rounded-full" style="width:${Math.max(1, Math.min(100, b.pct))}%;background:${b.color}"></div>` +
                                      `</div>` +
                                  `</div>`
                              ).join('') +
                          `</div>`
                        : '';

                    const cardsHtml = tab.cards?.length
                        ? `<div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">` +
                              tab.cards.map(c =>
                                  `<div class="rounded-xl bg-slate-900/85 border border-slate-700/75 p-2.5 space-y-1">` +
                                      `<div class="flex items-center justify-between gap-2">` +
                                          `<span class="text-xs font-extrabold" style="color:${c.accent || '#38bdf8'}">${c.title}</span>` +
                                          (c.badge ? `<span class="text-[9.5px] font-mono px-1.5 py-0.5 rounded bg-slate-950 text-slate-300 border border-slate-700">${c.badge}</span>` : '') +
                                      `</div>` +
                                      `<p class="text-[11px] text-slate-300 leading-snug">${c.body}</p>` +
                                  `</div>`
                              ).join('') +
                          `</div>`
                        : '';

                    const legendHtml = plan.legend?.length
                        ? `<div class="rounded-xl bg-slate-950/75 border border-slate-800 p-2.5">` +
                              `<div class="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Hall 1A 3D Diorama Color Key</div>` +
                              `<div class="flex flex-wrap gap-x-3 gap-y-1">` +
                                  plan.legend.map(it =>
                                      `<span class="inline-flex items-center gap-1.5 text-[10.5px] text-slate-300">` +
                                          `<span class="w-2.5 h-2.5 rounded-sm inline-block shrink-0" style="background:${it.color}"></span>` +
                                          `<span>${it.label}</span>` +
                                      `</span>`
                                  ).join('') +
                              `</div>` +
                          `</div>`
                        : '';

                    container.innerHTML =
                        `<div class="space-y-3">` +
                            tabBar +
                            `<div class="rounded-xl bg-slate-950/85 border border-slate-800 p-3 space-y-3">` +
                                `<div>` +
                                    `<div class="text-sm font-extrabold" style="color:${tab.accent || '#34d399'}">${tab.heading}</div>` +
                                    `<p class="text-[11.5px] text-slate-300 mt-0.5 leading-relaxed">${tab.summary}</p>` +
                                `</div>` +
                                metricsHtml +
                                barsHtml +
                                cardsHtml +
                            `</div>` +
                            legendHtml +
                        `</div>`;

                    container.querySelectorAll('[data-plan-tab]').forEach(btn => {
                        btn.addEventListener('click', () => {
                            activeTab = Number(btn.getAttribute('data-plan-tab'));
                            render();
                        });
                    });
                    return;
                }

                // Fallback simple section layout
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
            };
            render();
        }
    });
}

/**
 * Emit Hall 1A's clean exhibition floor, entrance plaque backing, and (ONLY when an active plan
 * is set) its 3D Master Diorama / Detail Cutaways / Blueprint Lectern.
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

    const plan = ACTIVE_IMPLEMENTATION_PLAN;
    if (!plan) return;

    if (typeof plan.buildCustomHallGeometry === 'function') {
        plan.buildCustomHallGeometry(B, { cx, cz, floorY, x0, x1, z0, z1 });
        return;
    }

    const hasDiorama = typeof plan.buildDioramaGeometry === 'function';
    const hasCutaway = typeof plan.buildCutawayGeometry === 'function';
    const tblH = 0.90;
    const tableTopY = floorY + tblH + 0.016;

    if (hasDiorama && hasCutaway) {
        for (const tz of [cz + 2.6, cz - 2.6]) {
            B.addBox(cx, floorY, tz, 3.60, tblH - 0.06, 2.60, '#4a3423', true);
            B.addBox(cx, floorY + tblH - 0.06, tz, 3.92, 0.06, 2.92, '#1e293b', true, true);
            B.addBox(cx, floorY + tblH + 0.004, tz, 3.48, 0.012, 2.48, '#0f2942', false);
        }
        plan.buildDioramaGeometry(B, { cx, cz: cz + 2.6, floorY, tableTopY });
        plan.buildCutawayGeometry(B, { cx, cz: cz - 2.6, floorY, tableTopY });
    } else if (hasDiorama || hasCutaway) {
        B.addBox(cx, floorY, cz, 4.20, tblH - 0.06, 3.00, '#4a3423', true);
        B.addBox(cx, floorY + tblH - 0.06, cz, 4.52, 0.06, 3.32, '#1e293b', true, true);
        B.addBox(cx, floorY + tblH + 0.004, cz, 4.04, 0.012, 2.84, '#0f2942', false);
        if (hasDiorama) plan.buildDioramaGeometry(B, { cx, cz, floorY, tableTopY });
        else plan.buildCutawayGeometry(B, { cx, cz, floorY, tableTopY });
    } else {
        B.addBox(cx, floorY, cz, 0.72, 1.05, 0.56, '#4a3423', true, true);
        B.addBox(cx, floorY + 1.05, cz, 0.88, 0.08, 0.68, '#1e293b', true, true);
    }
}

/**
 * Attach Hall 1A's entrance archway plaque, exhibition signage, and interactive plan stations.
 */
export function attachLibraryPlanWingDisplays(B, grp, { fy, wingX, inX0, divZ, inZ1 }) {
    const interactables = [];
    const disposers = [];
    const floorY = fy + 0.015;
    const cx = (inX0 - wingX) * 0.5; // -20.09
    const cz = (divZ + inZ1) * 0.5;  // +14.64

    // 1. Entrance Brass Wayfinding Plaque above Hall 1A Archway (`facing +X` into Entry Vestibule)
    const archPlaque = createAutoFitPlaqueMesh(B, {
        ux: -wingX + 0.21,
        y: fy + 3.69,
        uz: 14.5,
        w: 4.02,
        h: 0.44,
        nx: 1,
        nz: 0,
        title: 'HALL 1A  •  IMPLEMENTATION PLANS',
        accent: '#f59e0b',
        bg: '#1c1917'
    });
    if (archPlaque) {
        grp.add(archPlaque.mesh);
        disposers.push(archPlaque.dispose);
    }

    const plan = ACTIVE_IMPLEMENTATION_PLAN;
    if (!plan) return { interactables, disposers };

    // 2. Custom Multi-Station Hall Exhibition (Plaques + Context-Aware Interactive Stations)
    if (typeof plan.getHallStations === 'function') {
        const cfg = plan.getHallStations({ cx, cz, floorY });
        for (const p of (cfg.plaques || [])) {
            const built = createAutoFitPlaqueMesh(B, p);
            if (built) {
                grp.add(built.mesh);
                disposers.push(built.dispose);
            }
        }
        for (const st of (cfg.stations || [])) {
            interactables.push(createShopInteractable({
                B,
                grp,
                ux: st.ux,
                y0: floorY,
                uz: st.uz,
                label: st.label,
                prompt: st.prompt,
                radius: st.radius ?? 3.0,
                maxClickDist: 8.0,
                hitSize: st.hitSize || [2.4, 1.8, 2.4],
                hitOffsetY: 1.0,
                onInteract: () => openActivePlanUI(plan, st.tabIdx ?? 0)
            }));
        }
        return { interactables, disposers };
    }

    // 3. Default Single-Station Trigger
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
        onInteract: () => openActivePlanUI(plan, 0)
    }));

    return { interactables, disposers };
}
