/**
 * Lean Architectural Interior Builder Coordinator (Elevation-Aware)
 *
 * Delegates cleanly to focused submodules inside `./builder/` while preserving 100% of
 * existing exports across residential, commercial, supermarket, and facility builders:
 *  - `./builder/materials.js`    -> shared textures, materials, curtain-wall shader & disposal
 *  - `./builder/openings.js`     -> interactive doors, privacy shutters & LumaStat wall panels
 *  - `./builder/architecture.js` -> slabs, opening-punched walls, staircases & smooth ADA ramps
 *  - `./builder/compiler.js`     -> InstancedMesh batching & final Three.js Group compilation
 *  - `./furniture/index.js`      -> modular furniture prefabs & room themes
 */

import { CONFIG } from '../../config.js';
import { player } from '../../state.js';
import { wrapAngle, groundAt } from '../../math.js';
import {
    WALL_PALETTES,
    SOFA_COLORS,
    RUG_COLORS,
    BED_COLORS,
    PRODUCT_COLORS,
    FLOOR_STYLES,
    DOOR_TYPES,
    createRoomTheme,
    attachFurnitureHelpers
} from './furniture/index.js';
import {
    updateInteriorGlassUniforms,
    getInteriorMaterials,
    disposeInteriorGroup
} from './builder/materials.js';
import { createOpeningsHelpers } from './builder/openings.js';
import { createArchitectureHelpers } from './builder/architecture.js';
import { compileInteriorGroup } from './builder/compiler.js';

export {
    WALL_PALETTES,
    SOFA_COLORS,
    RUG_COLORS,
    BED_COLORS,
    PRODUCT_COLORS,
    FLOOR_STYLES,
    DOOR_TYPES,
    createRoomTheme,
    updateInteriorGlassUniforms,
    getInteriorMaterials,
    disposeInteriorGroup
};

export function targetToWorld(target, lx, lz) {
    const ca = Math.cos(target.rot);
    const sa = Math.sin(target.rot);
    return [
        target.originS + lx * ca - lz * sa,
        target.originZ + lx * sa + lz * ca
    ];
}

/**
 * Convert player position into target's local frame (where y = 0 is `target.baseH`).
 */
export function playerInTargetLocal(target) {
    const d = wrapAngle(player.theta - target.thv);
    const ps = d * CONFIG.RADIUS - target.originS;
    const pz = player.z - target.originZ;
    const ca = Math.cos(target.rot);
    const sa = Math.sin(target.rot);
    const gAt = groundAt(player.theta, player.z);
    const baseH = target.baseH || 0;
    return {
        x: ps * ca + pz * sa,
        y: (gAt + player.h) - baseH,
        z: -ps * sa + pz * ca
    };
}

/**
 * Canonical interior builder:
 *   ux = mirror * x,   uz = facing * z   (+d/2 = front wall, -d/2 = rear wall)
 *   All local Y values start at 0 relative to `target.baseH`; colliders are automatically
 *   emitted in absolute elevation (`target.baseH + y`) for the 3D collision engine.
 */
export function createInteriorBuilder(target, mirror = 1) {
    const f = target.facing || 1;
    const ca = Math.cos(target.rot);
    const sa = Math.sin(target.rot);
    const targetBaseH = target.baseH || 0;

    const solidBoxes = [];
    const metalBoxes = [];
    const solidCyls = [];
    const glassPanels = [];
    const curtainPanes = [];
    const lightPanels = [];
    const zoneLightPanels = new Map();
    const growPanels = [];
    const exitSigns = [];
    const floorMeshes = [];
    const rampGeos = [];
    const colliders = [];
    const doors = [];
    const shutters = [];
    const lumastats = [];
    const furniture = [];

    const toLocal = (ux, uz) => [mirror * ux, f * uz];

    function pushColliderLocal(lx, lz, sx, sz, baseH, topH) {
        const [ws, wz] = targetToWorld(target, lx, lz);
        colliders.push(
            ws, wz,
            Math.abs(sx) / 2, Math.abs(sz) / 2,
            targetBaseH + baseH, targetBaseH + topH,
            ca, sa
        );
    }

    function addBox(ux, y0, uz, sx, sy, sz, col, collide = true, isMetal = false) {
        const [lx, lz] = toLocal(ux, uz);
        const ax = Math.abs(sx);
        const ay = Math.abs(sy);
        const az = Math.abs(sz);
        (isMetal ? metalBoxes : solidBoxes).push([lx, y0 + ay / 2, lz, ax, ay, az, col]);
        if (collide) pushColliderLocal(lx, lz, ax, az, y0, y0 + ay);
    }

    function addCyl(ux, y0, uz, radius, height, col, collide = true) {
        const [lx, lz] = toLocal(ux, uz);
        const r = Math.abs(radius);
        const h = Math.abs(height);
        solidCyls.push([lx, y0 + h / 2, lz, r, h, col]);
        if (collide) pushColliderLocal(lx, lz, r * 2, r * 2, y0, y0 + h);
    }

    function addGlass(ux, y0, uz, sx, sy, sz, collide = true) {
        const [lx, lz] = toLocal(ux, uz);
        const ax = Math.abs(sx);
        const ay = Math.abs(sy);
        const az = Math.abs(sz);
        glassPanels.push([lx, y0 + ay / 2, lz, ax, ay, az]);
        if (collide) pushColliderLocal(lx, lz, ax, az, y0, y0 + ay);
    }

    /**
     * Add a one-way architectural skyscraper curtain-wall glass sheet facing outward along
     * `outDir` ('+z' | '-z' | '+x' | '-x' in canonical space), optically divided into
     * `paneCols x paneRows` reflective panes aligned 1:1 with the 3D exterior mullions.
     */
    function addCurtainGlass(ux, y0, uz, width, height, outDir, paneCols = 1, paneRows = 1, collide = true) {
        const [lx, lz] = toLocal(ux, uz);
        const w = Math.abs(width);
        const h = Math.abs(height);
        let outX = 0;
        let outZ = 0;
        const alongX = outDir === '+z' || outDir === '-z';
        if (outDir === '+z') outZ = f;
        else if (outDir === '-z') outZ = -f;
        else if (outDir === '+x') outX = mirror;
        else outX = -mirror;

        const rotY = Math.atan2(outX, outZ);
        curtainPanes.push([lx, y0 + h / 2, lz, w, h, rotY, Math.max(1, paneCols), Math.max(1, paneRows)]);
        if (collide) {
            pushColliderLocal(lx, lz, alongX ? w : 0.24, alongX ? 0.24 : w, y0, y0 + h);
        }
    }

    function addLightPanel(ux, y, uz, sx, sz, isGrow = false, zoneId = null) {
        const [lx, lz] = toLocal(ux, uz);
        if (zoneId && !isGrow) {
            let list = zoneLightPanels.get(zoneId);
            if (!list) {
                list = [];
                zoneLightPanels.set(zoneId, list);
            }
            list.push([lx, y, lz, sx, 0.08, sz]);
        } else {
            (isGrow ? growPanels : lightPanels).push([lx, y, lz, sx, 0.08, sz]);
        }
    }

    function addExitSign(ux, y, uz, alongX) {
        const [lx, lz] = toLocal(ux, uz);
        exitSigns.push([lx, y, lz, alongX ? 0 : Math.PI / 2]);
    }

    const ctx = {
        target, mirror, f, ca, sa, targetBaseH,
        toLocal, targetToWorld, pushColliderLocal,
        solidBoxes, metalBoxes, solidCyls,
        glassPanels, curtainPanes, lightPanels, zoneLightPanels, growPanels,
        exitSigns, floorMeshes, rampGeos,
        colliders, doors, shutters, lumastats, furniture,
        addBox, addGlass, addExitSign
    };

    const openings = createOpeningsHelpers(ctx);
    ctx.addShutter = openings.addShutter;

    const arch = createArchitectureHelpers(ctx);

    const api = {
        toLocal,
        furniture,
        addBox, addCyl, addGlass, addCurtainGlass, addLightPanel, addExitSign,
        ...openings,
        ...arch,
        buildGroup: () => compileInteriorGroup(ctx)
    };

    attachFurnitureHelpers(api);
    return api;
}