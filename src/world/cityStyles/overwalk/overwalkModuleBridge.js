/**
 * File: src/world/cityStyles/overwalk/overwalkModuleBridge.js
 * Direct Sim 3 (`M2..M10`) -> Live Overwalk City Bridge (ZERO Generic Substitute Buildings!)
 *
 * Uses the ACTUAL 9 Concept Lab Sim 3 1:1 Tier L (`92 × 60 m`) module builders directly as
 * both:
 *  1. Distant GPU-Instanced Exterior Shells (`emitOverwalkModuleExterior` -> `ext` 520 m LOD
 *     sectors, capturing each real Sim 3 module's outer architecture once and caching it!), AND
 *  2. Full 1:1 Proximity Walk-In Modules (`buildOverwalkModuleInterior` -> streamed live via
 *     `pool.js` when you walk within 48 m of ANY block in the 2.76 × 1.72 km Overwalk City,
 *     with full 1:1 rooms, stairs, garages, semis, waterfalls, chess arches, restrooms &
 *     City Hall Room 1A/1B/2B + Library Hall 1A/1D interactables!).
 */

import * as THREE from 'three';
import { CONFIG } from '../../../config.js';
import { player, bike } from '../../../state.js';
import { wrapAngle, groundAt } from '../../../math.js';
import {
    buildTierLResidentialBlockStage,
    createTierLResidentialSlicedBuilder,
    RESIDENTIAL_BLOCK_LOTS
} from '../../holodeck/courses/overwalkBlocks/tierLResidentialBlock.js';
import {
    buildTierLApartmentBlockStage,
    createTierLApartmentSlicedBuilder
} from '../../holodeck/courses/overwalkBlocks/tierLApartmentBlock.js';
import { buildTierLParkingGarageBlockStage } from '../../holodeck/courses/overwalkBlocks/tierLParkingGarageBlock.js';
import { buildTierLMallBlockStage } from '../../holodeck/courses/overwalkBlocks/tierLMallBlock.js';
import {
    buildTierLSkyscraperBlockStage,
    createTierLSkyscraperSlicedBuilder
} from '../../holodeck/courses/overwalkBlocks/tierLSkyscraperBlock.js';
import { buildTierLCivicBlockStage } from '../../holodeck/courses/overwalkBlocks/tierLCivicBlock.js';
import { buildTierLCityHallBlockStage } from '../../holodeck/courses/overwalkBlocks/tierLCityHallBlock.js';
import { buildTierLSupermarketBlockStage } from '../../holodeck/courses/overwalkBlocks/tierLSupermarketBlock.js';
import { buildTierLParkBlockStage } from '../../holodeck/courses/overwalkBlocks/tierLParkBlock.js';
import { openCityHallUI } from '../../cityHall/cityHallUI.js';
import { openMasterArchitectUI } from '../../cityHall/masterArchitect/masterArchitectUI.js';
import { openMunicipalStyleUI } from '../../cityHall/municipalStyleUI.js';
import { openEngineeringStandardsUI } from '../../cityHall/engineeringStandardsUI.js';
import { openSensoryPodUI } from '../../holodeck/holodeckEngine.js';
import { openHoverbikeWorkshopUI } from '../../interiors/mallShops/hoverbikeWorkshop.js';
import { openDevicePanel } from '../../../ui/cursorMode.js';
import { ACTIVE_IMPLEMENTATION_PLAN } from '../../interiors/libraryPlanWing.js';
import { openHouseMailboxEditorUI } from '../../architecture/moduleEditorUI.js';

export const OVERWALK_MODULE_BUILDERS = Object.freeze({
    m2_residential: { build: buildTierLResidentialBlockStage, h: 12.6, col: '#e5ded0', roofCol: '#64748b', label: 'Overwalk Residential Commons (M2)' },
    m3_apartments:  { build: buildTierLApartmentBlockStage,   h: 13.8, col: '#e2dcd0', roofCol: '#334155', label: 'Overwalk Courtyard Apartments (M3)' },
    m4_garage:      { build: buildTierLParkingGarageBlockStage, h: 18.2, col: '#94a3b8', roofCol: '#334155', label: 'Overwalk 4-Deck Parking Garage (M4)' },
    m5_mall:        { build: buildTierLMallBlockStage,        h: 16.5, col: '#e5dfd4', roofCol: '#334155', label: 'Overwalk Indoor Mall & Freight Hub (M5)' },
    m6_skyscraper:  { build: buildTierLSkyscraperBlockStage,  h: 106.0, col: '#cbd5e1', roofCol: '#1e293b', label: 'Overwalk Skyscraper & Suite Tower (M6)' },
    m7_library:     { build: buildTierLCivicBlockStage,       h: 16.8, col: '#ebe3d3', roofCol: '#334155', label: 'Overwalk Central Library (M7)' },
    m8_city_hall:   { build: buildTierLCityHallBlockStage,    h: 19.6, col: '#e6e2d8', roofCol: '#334155', label: 'Overwalk City Hall (M8)' },
    m9_supermarket: { build: buildTierLSupermarketBlockStage, h: 12.6, col: '#dcd7cc', roofCol: '#0f766e', label: 'Overwalk Supermarket & Semi Hub (M9)' },
    m10_park:       { build: buildTierLParkBlockStage,        h:  8.8, col: '#22c55e', roofCol: '#0284c7', label: 'Overwalk Sanctuary River Park (M10)' }
});

const NOOP_API = {
    nextStage() {},
    completeCourse() {},
    setDialogue() {},
    setAtmosphere() {},
    teleport() {}
};

const SHELL_TEMPLATE_CACHE = new Map();

/**
 * Filter a real Sim 3 module's primitives down to its crisp, 100% faithful exterior silhouette
 * (walls, retaining shell, Overwalk rim, roofs, domes, skylights, exterior stairs, pergolas,
 * waterfalls, park canals, trees & windows) while skipping small hidden interior furniture so
 * 370+ distant blocks batch cleanly into ~7 GPU-instanced draw calls per 520 m LOD sector!
 */
function shouldKeepForExteriorShell(p, moduleId) {
    // Skip street roads/curbs outside the `92 × 60 m` block + exterior ramp envelope
    if (Math.abs(p.cx) > 48.6 || Math.abs(p.cz) > 30.6) return false;
    // Always keep true sloped exterior pedestrian ramps on EVERY Overwalk block (`M2..M10`)!
    if (p.kind === 'rampZ') return true;
    // Always keep metadata-driven sealed exterior LOD shells (M2 houses & M3 apartments) 100% verbatim!
    if (p.zone && p.zone.endsWith('_lod_shell')) return true;
    // Skip hidden Level 1 indoor parking/freight/basement interiors & interior-only house rooms (outer shells stay!)
    if (p.zone === 'garage_interior' || p.zone === 'freight_hub' || p.zone === 'service_basement' ||
        p.zone === 'civic_basement' || p.zone === 'market_receiving' ||
        p.zone === 'garage' || p.zone === 'apt_garage' || p.zone === 'mall_freight' ||
        p.zone === 'tower_dock' || p.zone === 'civic_dock' ||
        p.zone === 'house_interior' || p.zone === 'house_interiors' ||
        (p.zone && (p.zone.endsWith('_f1_interior') || p.zone.endsWith('_f2_interior')))) {
        return false;
    }
    // Always keep the complete M6 Skyscraper architectural tower shaft, sky-garden setback, crown & spire!
    if (moduleId === 'm6_skyscraper' && p.zone === 'tower_crown') return true;
    // Skip ultra-thin interior floor finish carpets/tiles/stripes (`h < 0.06 m`) on distant shells
    if (p.kind === 'box' && p.h < 0.06 && !p.isEmissive && moduleId !== 'm10_park') return false;
    // Keep crisp open-air Sanctuary Park features (skip small chess pieces/benches < 1.1 m)
    if (moduleId === 'm10_park') {
        const maxDim = p.kind === 'cyl' ? Math.max(p.r * 2, p.h) : Math.max(p.w, p.h, p.d);
        if (maxDim < 1.15) return false;
        // Skip interior under-tier chess tables/sconces tucked behind `|z| > 18` below `y = 1.3`
        if (p.y0 < 1.2 && Math.abs(p.cz) > 18.0 && Math.abs(p.cz) < 25.4) return false;
        return true;
    }
    if (p.kind === 'cyl') {
        return Math.max(p.r * 2, p.h) >= 1.25;
    }
    const maxDim = Math.max(p.w, p.h, p.d);
    if (maxDim < 1.35) return false;
    // Level 1 retaining shell & exterior Overwalk stairs (`y0 < 4.70`): keep outer perimeter only
    if (p.y0 < 4.70) {
        return Math.abs(p.cx) >= 41.0 || Math.abs(p.cz) >= 24.5 || p.w >= 40 || p.d >= 30;
    }
    // Level 2 Overwalk deck slabs (`4.70..5.05`) & Roof / Crown (`y0 >= 9.6`): always keep!
    if (p.y0 <= 5.05 && p.h <= 0.45 && (p.w >= 10 || p.d >= 10)) return true;
    if (p.y0 >= 9.60) return maxDim >= 1.8;
    // Module-specific crisp exterior wall filtering (skips interior room partitions/restrooms/stalls!)
    if (moduleId === 'm5_mall' || moduleId === 'm9_supermarket') {
        return Math.abs(p.cx) >= 39.5 || Math.abs(p.cz) >= 23.5 || p.w >= 26 || p.d >= 26;
    }
    if (moduleId === 'm7_library' || moduleId === 'm8_city_hall') {
        return Math.abs(p.cx) >= 25.0 || p.cz >= 10.2 || p.cz <= -23.5 || p.w >= 18 || p.d >= 18;
    }
    if (moduleId === 'm6_skyscraper') {
        return Math.abs(p.cx) >= 19.0 || Math.abs(p.cz) >= 13.5 || p.y0 >= 15.2 || p.w >= 22 || p.d >= 18;
    }
    if (moduleId === 'm4_garage') {
        return Math.abs(p.cx) >= 36.0 || Math.abs(p.cz) >= 21.0 || p.w >= 28 || p.d >= 20;
    }
    if (moduleId === 'm3_apartments') {
        return Math.abs(p.cx) >= 37.5 || Math.abs(p.cz) >= 22.5 || Math.abs(p.cz) <= 13.5 && (p.w >= 10 || p.d >= 10) || p.w >= 24 || p.d >= 20;
    }
    // M2 Residential Commons: keep outer house walls, roofs & Commons lawn/trees (skip thin `0.14 m` interior partitions!)
    return p.w >= 0.20 && p.d >= 0.20 && (maxDim >= 2.8 || p.isGlass);
}

function getBridgePortMask(bp) {
    if (!bp) return 'none';
    return (
        (bp.hasN ? 1 : 0) | (bp.hasS ? 2 : 0) | (bp.hasE ? 4 : 0) | (bp.hasW ? 8 : 0) |
        (bp.gateWN ? 16 : 0) | (bp.gateWS ? 32 : 0) | (bp.gateEN ? 64 : 0) | (bp.gateES ? 128 : 0)
    );
}

/**
 * Capture and cache the exact 3D exterior primitive template for Sim 3 module `moduleId`.
 */
export function getOverwalkModuleExteriorTemplate(moduleId, opts = null) {
    const tierPart = opts && opts.crownTier ? opts.crownTier : '';
    const maskPart = opts && opts.bridgePorts ? getBridgePortMask(opts.bridgePorts) : 'none';
    const cacheKey = `${moduleId}:${tierPart}:${maskPart}`;
    if (SHELL_TEMPLATE_CACHE.has(cacheKey)) return SHELL_TEMPLATE_CACHE.get(cacheKey);
    const spec = OVERWALK_MODULE_BUILDERS[moduleId];
    if (!spec) return [];

    // For M2 Residential, M3 Apartment & M6 Skyscraper blocks, build their dedicated sealed exterior LOD directly!
    const buildOpts = (moduleId === 'm2_residential' || moduleId === 'm3_apartments' || moduleId === 'm6_skyscraper')
        ? { ...(opts || {}), interiorMode: 'lod_shell', skipStreetLevel: true }
        : (opts || undefined);
    const stage = spec.build(NOOP_API, buildOpts);
    const kept = [];
    for (let i = 0; i < (stage.primitives || []).length; i++) {
        const p = stage.primitives[i];
        if (shouldKeepForExteriorShell(p, moduleId)) kept.push(p);
    }
    // Dispose temporary template Three.js GPU buffers immediately
    if (stage.disposables) {
        for (let i = 0; i < stage.disposables.length; i++) {
            stage.disposables[i] && stage.disposables[i].dispose && stage.disposables[i].dispose();
        }
    }
    SHELL_TEMPLATE_CACHE.set(cacheKey, kept);
    return kept;
}

/**
 * Emit the EXACT Sim 3 module's cached exterior architecture into `ext` (520 m spatial LOD sectors!).
 */
export function emitOverwalkModuleExterior(ext, bMeta, moduleId, opts = null) {
    const template = getOverwalkModuleExteriorTemplate(moduleId, opts);
    const E = ext.startBuilding(bMeta, 1);
    for (let i = 0; i < template.length; i++) {
        const p = template[i];
        if (p.kind === 'cyl') {
            E.addCyl(p.cx, p.y0, p.cz, p.r, p.h, p.color);
        } else if (p.kind === 'rampZ') {
            E.addRampZ(p.cx, p.w, p.zStart, p.zEnd, p.yStart, p.yEnd, p.yBase, p.color);
        } else if (p.isGlass) {
            E.addGlass(p.cx, p.y0, p.cz, p.w, p.h, p.d, p.h <= 1.25);
        } else if (p.isEmissive) {
            E.addEmissive(p.cx, p.y0, p.cz, p.w, p.h, p.d, p.color);
        } else {
            E.addBox(p.cx, p.y0, p.cz, p.w, p.h, p.d, p.color);
        }
    }
    return E.finish();
}

/**
 * Create a live world interactable anchored in Sim 3 module local coordinates `(ux, y0, uz)`.
 */
function makeModuleInteractable(bldg, grp, { ux, y0, uz, label, prompt, radius = 3.8, hitSize = [2.4, 2.0, 2.4], onInteract }) {
    const rot = bldg.rot || 0;
    const rc = Math.cos(rot);
    const rs = Math.sin(rot);
    const worldS = bldg.originS + ux * rc - uz * rs;
    const worldZ = bldg.originZ + ux * rs + uz * rc;

    const hitGeo = new THREE.BoxGeometry(hitSize[0], hitSize[1], hitSize[2]);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.position.set(ux, y0 + hitSize[1] * 0.5, uz);
    grp.add(hitMesh);

    const item = {
        label,
        prompt,
        lx: ux,
        lz: uz,
        worldS,
        worldZ,
        y0,
        radius,
        maxClickDist: 8.5,
        hitMesh,
        onInteract
    };
    hitMesh.userData.interactable = item;
    return { item, dispose: () => { hitGeo.dispose(); hitMat.dispose(); } };
}

function openQuickPlanSummary() {
    const plan = ACTIVE_IMPLEMENTATION_PLAN;
    if (!plan) return;
    openDevicePanel({
        id: 'overwalk_lib_hall1a_plan',
        title: `Overwalk Central Library • Hall 1A — ${plan.title}`,
        subtitle: plan.subtitle || 'Active Implementation Blueprint',
        widthClass: 'max-w-4xl',
        buildBody: (container) => {
            const tabs = plan.tabs || [];
            container.innerHTML = `<div class="space-y-3">` + tabs.map(t =>
                `<div class="rounded-xl bg-slate-950/85 border border-slate-800 p-3 space-y-1.5">` +
                    `<div class="text-xs font-extrabold" style="color:${t.accent || '#34d399'}">${t.heading}</div>` +
                    `<p class="text-[11px] text-slate-300 leading-relaxed">${t.summary}</p>` +
                `</div>`
            ).join('') + `</div>`;
        }
    });
}

/**
 * Compile a built Sim 3 stage into a live Overwalk City interior entry payload.
 */
function compileOverwalkStage(bldg, stage, interiorTier = 'full') {
    const moduleId = bldg.overwalkModuleId;
    const grp = stage.group;

    // 1. Strip Holodeck-only artifacts (street_level roads, holodeck grid floor, NEXT/EXIT portals)
    const streetZone = stage.zones && stage.zones.get('street_level');
    if (streetZone && streetZone.parent) streetZone.parent.remove(streetZone);
    const toRemove = [];
    grp.traverse(o => {
        if (o.userData && (o.userData.isHolodeckFloor || o.userData.isHolodeckPortal)) {
            toRemove.push(o);
        } else if (o.isMesh) {
            // Prevent false Three.js bounding-sphere frustum culling on large 92 × 60 m merged
            // zone meshes positioned on the curved cylinder when standing close or inside!
            if (o.geometry && !o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
            o.frustumCulled = false;
        }
    });
    for (let i = 0; i < toRemove.length; i++) {
        if (toRemove[i].parent) toRemove[i].parent.remove(toRemove[i]);
    }

    // 2. Convert every Sim 3 block collider into world-space 8-float OBB `boxes` for `collision.js`
    const rot = bldg.rot || 0;
    const rc = Math.cos(rot);
    const rs = Math.sin(rot);
    const baseH = bldg.baseH || 0;
    const rawCols = stage.colliders || [];
    const boxList = [];
    for (let i = 0; i < rawCols.length; i++) {
        const col = rawCols[i];
        if (col.disabled) continue;
        const cx = (col.x0 + col.x1) * 0.5;
        const cz = (col.z0 + col.z1) * 0.5;
        // Skip outer street-level road/curbwalk colliders outside the `92 × 60 m` block + exterior stairs!
        if (Math.abs(cx) > 48.6 || Math.abs(cz) > 30.6) continue;
        const hw = Math.max(0.02, (col.x1 - col.x0) * 0.5);
        const hd = Math.max(0.02, (col.z1 - col.z0) * 0.5);
        const ws = bldg.originS + cx * rc - cz * rs;
        const wz = bldg.originZ + cx * rs + cz * rc;
        boxList.push(ws, wz, hw, hd, baseH + col.y0, baseH + col.y1, rc, rs);
    }

    // 3. Wire live in-world interactables inside Overwalk City Hall (M8), Library (M7) & Mall (M5)!
    const interactables = [];
    const extraDisposers = [];
    const addInt = (cfg) => {
        const res = makeModuleInteractable(bldg, grp, cfg);
        interactables.push(res.item);
        extraDisposers.push(res.dispose);
    };

    if (moduleId === 'm8_city_hall') {
        // Room 1A (West): Illuminated 3D City Base Map Table (`-19.1, 0.0`) & Rear Master Architect (`-19.5, -15.99`)
        addInt({
            ux: -19.1, y0: 5.00, uz: 0.0, label: 'Room 1A • City Base Map & District Table',
            prompt: '[E] / [Tab]+Click: Open Interactive 2D City Base Map & Blueprints',
            radius: 4.8, hitSize: [5.8, 1.5, 4.0],
            onInteract: () => openCityHallUI(bldg.c, { initialView: 'map' })
        });
        addInt({
            ux: -19.5, y0: 5.00, uz: -15.8, label: 'Room 1A • Master Architect Terminal',
            prompt: '[E] / [Tab]+Click: Open Master Architect Plot Planner',
            radius: 3.8, hitSize: [4.6, 2.4, 1.4],
            onInteract: () => openMasterArchitectUI(bldg.c)
        });
        // Room 1B (East): City Selection Studio Console (`+26.34, +1.00`)
        addInt({
            ux: 26.2, y0: 5.00, uz: 1.0, label: 'Room 1B • City Selection Studio',
            prompt: '[E] / [Tab]+Click: Open City Selection Tool (Default / Overwalk)',
            radius: 4.2, hitSize: [1.4, 2.4, 3.8],
            onInteract: () => openMunicipalStyleUI(bldg.c)
        });
        // Room 2B (Floor 2 East): Code Compliance Console (`+26.34, +1.00`)
        addInt({
            ux: 26.2, y0: 9.80, uz: 1.0, label: 'Room 2B • Code Compliance Console',
            prompt: '[E] / [Tab]+Click: Open Code Compliance Registry',
            radius: 4.2, hitSize: [1.4, 2.4, 3.8],
            onInteract: () => openEngineeringStandardsUI('all')
        });
    } else if (moduleId === 'm7_library') {
        addInt({
            ux: -18.5, y0: 5.00, uz: 4.1, label: 'Hall 1A • Implementation Plans',
            prompt: '[E] / [Tab]+Click: Read Overwalk City Implementation Plan',
            radius: 4.6, hitSize: [4.2, 2.2, 4.2],
            onInteract: openQuickPlanSummary
        });
        addInt({
            ux: 18.5, y0: 5.00, uz: -9.5, label: 'Hall 1D • Concept Lab & Holodeck Pod',
            prompt: '[E] / [Tab]+Click: Enter Concept Lab Holodeck (Sim 1 / 2 / 3)',
            radius: 4.6, hitSize: [4.2, 2.2, 4.2],
            onInteract: () => openSensoryPodUI()
        });
    } else if (moduleId === 'm5_mall') {
        addInt({
            ux: -24.0, y0: 5.00, uz: -14.5, label: 'Apex Grav-Craft Hoverbike Showroom',
            prompt: '[E] / [Tab]+Click: Browse Apex Grav-Craft Hoverbike Workshop Catalog',
            radius: 4.6, hitSize: [4.6, 2.2, 4.6],
            onInteract: () => openHoverbikeWorkshopUI('kestrel_courier')
        });
    } else if (moduleId === 'm2_residential') {
        for (let i = 0; i < RESIDENTIAL_BLOCK_LOTS.length; i++) {
            const lot = RESIDENTIAL_BLOCK_LOTS[i];
            addInt({
                ux: lot.offsetX + 3.35, y0: 5.00, uz: lot.sZ * 9.15,
                label: `${lot.lotCode} Mailbox • House Module`,
                prompt: `[E] / [Tab]+Click: Edit House Module (${lot.lotCode})`,
                radius: 3.2, hitSize: [1.1, 1.8, 1.1],
                onInteract: () => openHouseMailboxEditorUI(bldg, lot.houseKey)
            });
        }
    }

    // 4. Revamped Open-City Zone Visibility:
    //    NEVER hide above-ground buildings when walking/riding near, on the +5.0 m Overwalk deck,
    //    or looking at adjacent blocks! Only cull hidden underground Level 1 garage interiors when
    //    far above them, and only cull upper floors when genuinely enclosed deep under a solid
    //    Level 1 transfer ceiling (`ly < 4.20 && |lx| <= 41.0 && |lz| <= 25.0`).
    const UNDERGROUND_ZONES = new Set([
        'garage_interior', 'freight_hub', 'service_basement',
        'civic_basement', 'market_receiving'
    ]);
    const hasEnclosedBasement = moduleId !== 'm10_park' && moduleId !== 'm4_garage';
    const updaters = [];
    if (stage.zones && stage.zones.size > 0) {
        const updateSafeOpenCityZones = () => {
            const pS = wrapAngle(player.theta - bldg.thv) * CONFIG.RADIUS;
            const dx = pS - bldg.originS;
            const dz = player.z - bldg.originZ;
            const lx = dx * rc + dz * rs;
            const lz = -dx * rs + dz * rc;
            const gH = groundAt(player.theta, player.z);
            const playerWorldY = (bike.on ? Math.max(gH, -0.5) : gH) + player.h;
            const ly = playerWorldY - baseH;

            const enclosedUnderSlab = hasEnclosedBasement &&
                ly < 2.60 && Math.abs(lx) <= 41.0 && Math.abs(lz) <= 25.0;
            const farFromBasement = ((Math.abs(lx) > 46.5 || Math.abs(lz) > 30.5) && ly >= 4.80) || ly >= 8.80;

            for (const [zName, zGrp] of stage.zones.entries()) {
                if (zName === 'street_level') {
                    zGrp.visible = false;
                    continue;
                }
                if (UNDERGROUND_ZONES.has(zName)) {
                    zGrp.visible = !farFromBasement;
                } else {
                    // Above-ground architecture stays 100% visible unless genuinely enclosed
                    // underneath the solid concrete Level 1 ceiling slab!
                    zGrp.visible = !enclosedUnderSlab;
                }
            }
        };
        updateSafeOpenCityZones();
        updaters.push(updateSafeOpenCityZones);
    }

    const onUnload = [
        ...extraDisposers,
        () => {
            if (stage.disposables) {
                for (let i = 0; i < stage.disposables.length; i++) {
                    stage.disposables[i] && stage.disposables[i].dispose && stage.disposables[i].dispose();
                }
            }
        }
    ];

    // Convert modular swinging doors (`stage.doors`, e.g. Overwalk house bedroom modules!)
    // into live interactive `[E]` swinging doors with dynamic open/closed world-space `colBox`!
    const doors = [];
    const rawDoors = stage.doors || [];
    for (let i = 0; i < rawDoors.length; i++) {
        const sd = rawDoors[i];
        const ws = bldg.originS + sd.lx * rc - sd.lz * rs;
        const wz = bldg.originZ + sd.lx * rs + sd.lz * rc;
        const colBox = [
            ws, wz,
            (sd.alongX ? sd.width : (sd.wallThick || 0.14) + 0.06) * 0.5,
            (sd.alongX ? (sd.wallThick || 0.14) + 0.06 : sd.width) * 0.5,
            baseH + sd.y0,
            baseH + sd.y0 + sd.height,
            rc, rs
        ];
        doors.push({
            lx: sd.lx,
            lz: sd.lz,
            y0: sd.y0,
            width: sd.width,
            height: sd.height,
            alongX: sd.alongX,
            label: sd.label || 'Door',
            open: false,
            anim: 0,
            pivot: sd.pivot,
            swingSign: sd.swingSign || 1,
            isOverhead: Boolean(sd.isOverhead),
            overheadBaseY: sd.overheadBaseY != null ? sd.overheadBaseY : sd.y0,
            overheadTravel: sd.overheadTravel != null ? sd.overheadTravel : Math.max(0.5, sd.height - 0.24),
            isSliding: false,
            isExterior: Boolean(sd.isExterior),
            accessTag: null,
            slotId: sd.slotId || null,
            moduleId: sd.moduleId || null,
            colBox
        });
    }

    return {
        compiled: {
            grp,
            boxes: new Float32Array(boxList),
            doors,
            moduleVolumes: stage.moduleVolumes || [],
            shutters: [],
            lumastats: [],
            zoneLightMats: {},
            lightFixtures: [],
            furniture: []
        },
        elevator: null,
        elevators: null,
        stairwell: null,
        mirror: 1,
        interactables,
        updaters,
        onUnload,
        activeFloor: 0,
        interiorTier
    };
}

/**
 * Build a live Overwalk City block for `pool.js`:
 *  - M2 Residential defaults to Tier 1 fast walkable `'shell'` (`~3–4 ms`, sealed house facades +
 *    ramps + Overwalk deck + Commons + Mailboxes) and lazily upgrades via multi-frame time-slicing
 *    to Tier 2 `'full'` when the player approaches closely (`<= 18 m`)!
 *  - Passing `{ forceFull: true }` (boot spawn, Edit Module live reload) builds `'full'` immediately.
 */
export function buildOverwalkModuleInterior(bldg, { forceFull = false } = {}) {
    const moduleId = bldg.overwalkModuleId;
    const spec = OVERWALK_MODULE_BUILDERS[moduleId];
    if (!spec) return null;

    const supportsShellTier = moduleId === 'm2_residential' || moduleId === 'm3_apartments' || moduleId === 'm6_skyscraper';
    const useShellTier = supportsShellTier && !forceFull;
    const seedOpt = supportsShellTier ? { blockSeed: bldg.seed || 1, towerSeed: bldg.seed || 1 } : null;
    const buildOpts = useShellTier
        ? { ...(bldg.overwalkOpts || {}), ...(seedOpt || {}), interiorMode: 'shell', skipStreetLevel: true }
        : { ...(bldg.overwalkOpts || {}), ...(seedOpt || {}), skipStreetLevel: true };
    const stage = spec.build(NOOP_API, buildOpts);
    return compileOverwalkStage(bldg, stage, useShellTier ? 'shell' : 'full');
}

/**
 * Create a time-sliced multi-frame upgrade job that progressively builds the full 1:1 walk-in
 * interior for an M2 Residential, M3 Apartment, or M6 Skyscraper block within a ~3.5 ms frame budget.
 */
export function createOverwalkUpgradeJob(bldg) {
    if (!bldg) return null;
    let sliced = null;
    if (bldg.overwalkModuleId === 'm2_residential') {
        sliced = createTierLResidentialSlicedBuilder(NOOP_API, {
            ...(bldg.overwalkOpts || {}),
            blockSeed: bldg.seed || 1,
            interiorMode: 'full',
            skipStreetLevel: true
        });
    } else if (bldg.overwalkModuleId === 'm3_apartments') {
        sliced = createTierLApartmentSlicedBuilder(NOOP_API, {
            ...(bldg.overwalkOpts || {}),
            blockSeed: bldg.seed || 1,
            interiorMode: 'full',
            skipStreetLevel: true
        });
    } else if (bldg.overwalkModuleId === 'm6_skyscraper') {
        sliced = createTierLSkyscraperSlicedBuilder(NOOP_API, {
            ...(bldg.overwalkOpts || {}),
            towerSeed: bldg.seed || 1,
            interiorMode: 'full',
            skipStreetLevel: true
        });
    }
    if (!sliced) return null;
    let compiledResult = null;
    let aborted = false;

    return {
        step(budgetMs = 3.5) {
            if (aborted || compiledResult) return Boolean(compiledResult);
            const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
            while (!sliced.isDone()) {
                sliced.stepOne();
                const elapsed = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
                if (elapsed >= budgetMs) break;
            }
            if (sliced.isDone()) {
                compiledResult = compileOverwalkStage(bldg, sliced.getStage(), 'full');
                return true;
            }
            return false;
        },
        isDone() { return Boolean(compiledResult); },
        getResult() { return compiledResult; },
        abort() {
            if (aborted) return;
            aborted = true;
            if (compiledResult && compiledResult.onUnload) {
                for (let i = 0; i < compiledResult.onUnload.length; i++) {
                    try { compiledResult.onUnload[i](); } catch {}
                }
            } else {
                sliced.abort();
            }
            compiledResult = null;
        }
    };
}
