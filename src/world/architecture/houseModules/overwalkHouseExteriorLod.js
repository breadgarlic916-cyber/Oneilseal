/**
 * File: src/world/architecture/houseModules/overwalkHouseExteriorLod.js
 * Metadata-Driven Sealed Exterior LOD Shell for Overwalk Residential Houses (`18.0 × 14.0 m`)
 *
 * Reads the EXACT house module & 13 room module definitions (`windows.front/rear/west/east`,
 * `front_porch`, `frontDoor`, `mirrorX`, `offsetX`, `sZ`) and emits a clean, sealed 2-story
 * exterior facade shell with:
 *  - Solid 2-story house core + roof overhang + floor-line trim band (ZERO missing walls / holes!)
 *  - Dark-backed framed tinted glass windows at EVERY exact room-module window coordinate
 *  - Exact walnut front entry door + flanking glass sidelights (owned by house module)
 *  - Exact covered cedar front porch (when `front_porch` module is loaded)
 *
 * Used both for distant GPU-instanced exterior shells (`> 48 m`) and Tier 1 fast walkable
 * block shells before Tier 2 full room interiors stream in when the player gets close.
 */

import { getHouseModule } from './houseRegistry.js';
import { resolveHouseMirrorX } from './overwalkHouseModules.js';
import { resolveHouseSlotModules } from '../houseRoomModules/houseSpaceModules.js';

const F1_WINDOW_SLOTS = ['living_room', 'kitchen_dining', 'home_office', 'garage_mudroom', 'half_bath'];
const F2_WINDOW_SLOTS = ['f2_reading_nook', 'f2_full_bath', 'master_bedroom', 'bedroom_2', 'bedroom_3', 'bedroom_4'];

function addSealedFacadeWindowX(H, x0, x1, y0, y1, zWall, normalZ, blockSeed = 1) {
    const a = Math.min(x0, x1), b = Math.max(x0, x1);
    const w = b - a, h = y1 - y0;
    if (w < 0.25 || h < 0.25) return;
    const cx = (a + b) * 0.5;
    // Opaque dark frame & interior backing seated flush on outer facade (eliminates hollow see-through!)
    H.addBox(cx, y0, zWall + normalZ * 0.025, w, h, 0.05, '#1e293b', false);
    // Crisp tinted architectural glass pane slightly proud of backing (warmly lit at night from outside!)
    H.addGlass(cx, y0 + 0.06, zWall + normalZ * 0.055, Math.max(0.14, w - 0.12), Math.max(0.14, h - 0.12), 0.03, false, '#3b6998', {
        nightLit: true, nightLitMode: 'pane', towerSeed: blockSeed, outNx: 0, outNz: normalZ
    });
}

function addSealedFacadeWindowZ(H, z0, z1, y0, y1, xWall, normalX, blockSeed = 1) {
    const a = Math.min(z0, z1), b = Math.max(z0, z1);
    const d = b - a, h = y1 - y0;
    if (d < 0.25 || h < 0.25) return;
    const cz = (a + b) * 0.5;
    H.addBox(xWall + normalX * 0.025, y0, cz, 0.05, h, d, '#1e293b', false);
    H.addGlass(xWall + normalX * 0.055, y0 + 0.06, cz, 0.03, Math.max(0.14, h - 0.12), Math.max(0.14, d - 0.12), false, '#3b6998', {
        nightLit: true, nightLitMode: 'pane', towerSeed: blockSeed, outNx: normalX, outNz: 0
    });
}

function emitFloorWindows(H, slots, slotModules, yBase, xOf, zOf, hw, faceDir, mX, blockSeed = 1) {
    const zFront = zOf(0.00);
    const zRear = zOf(14.00);
    const xWest = xOf(-hw);
    const xEast = xOf(hw);
    const westNorm = -mX;
    const eastNorm = mX;

    for (let i = 0; i < slots.length; i++) {
        const mod = slotModules[slots[i]];
        if (!mod || !mod.windows) continue;
        if (mod.windows.front) {
            for (const w of mod.windows.front) {
                addSealedFacadeWindowX(H, xOf(w.x0), xOf(w.x1), yBase + w.y0, yBase + w.y1, zFront, faceDir, blockSeed);
            }
        }
        if (mod.windows.rear) {
            for (const w of mod.windows.rear) {
                addSealedFacadeWindowX(H, xOf(w.x0), xOf(w.x1), yBase + w.y0, yBase + w.y1, zRear, -faceDir, blockSeed);
            }
        }
        if (mod.windows.west) {
            for (const w of mod.windows.west) {
                addSealedFacadeWindowZ(H, zOf(w.d0), zOf(w.d1), yBase + w.y0, yBase + w.y1, xWest, westNorm, blockSeed);
            }
        }
        if (mod.windows.east) {
            for (const w of mod.windows.east) {
                addSealedFacadeWindowZ(H, zOf(w.d0), zOf(w.d1), yBase + w.y0, yBase + w.y1, xEast, eastNorm, blockSeed);
            }
        }
    }
}

/**
 * Emit a sealed, metadata-accurate 2-story exterior LOD shell for ONE house lot.
 * Automatically respects unloaded lots (`null`), mirrored variants, custom room modules,
 * front porch presence, and the house module's own front entry door & sidelights.
 */
export function emitSealedOverwalkHouseLod(H, placement, { solid = true, includeGarageHeader = false, blockSeed = 1 } = {}) {
    if (!placement || !placement.houseModuleId) return false;
    const mod = getHouseModule(placement.houseModuleId);
    if (!mod) return false;

    const sZ = placement.facing === 'north' ? 1 : (placement.facing === 'south' ? -1 : (placement.sZ || (mod.mirrored ? 1 : -1)));
    const offsetX = placement.offsetX || 0;
    const mX = resolveHouseMirrorX(mod.id, sZ);
    const xOf = (x) => offsetX + mX * x;
    const zOf = (d) => sZ * (11.70 + d);
    const zSpan = (d0, d1) => ({ mid: zOf((d0 + d1) * 0.5), len: Math.abs(d1 - d0) });
    const faceDir = -sZ;

    const bw = 18.0, bd = 14.0, hw = 9.0;
    const y1 = 5.00, y2 = 8.64;
    const fullZ = zSpan(0.00, 14.00);
    const houseKey = placement.houseKey || (sZ < 0 ? 'houseN2' : 'houseS2');

    const mergedRoomIds = {
        ...mod.roomModules,
        ...(placement.bedroomModules || {}),
        ...(placement.roomModules || {})
    };
    const slotModules = resolveHouseSlotModules(mergedRoomIds, null);
    const frontDoorCfg = placement.frontDoor !== undefined ? placement.frontDoor : mod.frontDoor;

    H.withZone(`${houseKey}_lod_shell`, () => {
        // 1. Sealed 2-story outer architectural body + roof overhang + exterior floor-line trim band
        H.addBox(xOf(0), y1, fullZ.mid, bw, 7.00, bd, '#d8cfc0', solid);
        H.addBox(xOf(0), 12.00, fullZ.mid, bw + 0.56, 0.42, bd + 0.56, '#475569', solid);
        H.addBox(xOf(0), 8.44, fullZ.mid, bw + 0.20, 0.18, bd + 0.20, '#334155', false);

        // 2. Covered Cedar Front Porch (only when `front_porch` room module is active!)
        if (slotModules.front_porch) {
            const pw = bw * 0.82;
            const zFront = zOf(0.00);
            H.addBox(xOf(0), y1, zFront + faceDir * 0.96, pw, 0.14, 1.90, '#9a714c', solid);
            H.addBox(xOf(0), y1 + 3.20, zFront + faceDir * 1.06, pw + 0.24, 0.16, 2.10, '#475569', false);
            for (const px of [-pw * 0.46, -pw * 0.16, pw * 0.16, pw * 0.46]) {
                H.addBox(xOf(px), y1 + 0.14, zFront + faceDir * 1.80, 0.16, 3.06, 0.16, '#5c4028', false);
            }
        }

        // 3. House Module Front Entry Door + Twin Glass Sidelights (`2.20 × 2.45 m`)
        if (frontDoorCfg && frontDoorCfg.enabled !== false) {
            const zFront = zOf(0.00);
            H.addBox(xOf(0), y1, zFront + faceDir * 0.025, 2.20, 2.45, 0.05, '#1e293b', false);
            H.addBox(xOf(0), y1 + 0.02, zFront + faceDir * 0.055, 1.12, 2.38, 0.04, frontDoorCfg.leafColor || '#6b4226', false);
            for (const sx of [-1, 1]) {
                H.addGlass(xOf(sx * 0.81), y1 + 0.62, zFront + faceDir * 0.055, 0.44, 1.74, 0.03, false, '#3b6998', {
                    nightLit: true, nightLitMode: 'pane', towerSeed: blockSeed, outNx: 0, outNz: faceDir
                });
            }
        }

        // 4. Exact Room-Module Windows on ALL 4 Facades (Floor 1 & Floor 2!)
        emitFloorWindows(H, F1_WINDOW_SLOTS, slotModules, y1, xOf, zOf, hw, faceDir, mX, blockSeed);
        emitFloorWindows(H, F2_WINDOW_SLOTS, slotModules, y2, xOf, zOf, hw, faceDir, mX, blockSeed);
    });

    if (includeGarageHeader) {
        H.withZone('garage_interior', () => {
            const baySpan = zSpan(0.00, 13.90);
            for (const sx of [-1, 1]) {
                H.addBox(xOf(sx * hw), 0.32, baySpan.mid, 0.32, 4.44, baySpan.len, '#64748b', true);
            }
            H.addBox(xOf(0), 0.32, zOf(13.78), bw + 0.32, 4.44, 0.24, '#64748b', true);
            H.addBox(xOf(0), 3.56, zOf(0), bw + 0.32, 1.20, 0.34, '#475569', true);
            if (slotModules.garage_bay) {
                H.addBox(xOf(0), 0.32, zOf(0), bw - 0.32, 3.24, 0.22, '#1e293b', true);
            }
        });
    }

    return true;
}
