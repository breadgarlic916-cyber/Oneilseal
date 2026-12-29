/**
 * File: src/world/interiors/customHouseBuilder.js
 * Pure 1:1 3D Interior Renderer for Path A Non-Box Room-Union Master Architect Plans
 *
 * Consumes the Single-Source-of-Truth `bldg.customPlan` directly — invents ZERO ad-hoc
 * windows, exterior walls, ceiling light heights, or stair railings:
 *  - `fp.slabRects`: exact pre-cut, inset walkable slabs (zero inter-floor z-fighting!)
 *  - `fp.roofCaps`: clean modern stepped architectural roof slabs & parapet trim over every
 *    exposed step-back terrace and top floor (matches L-/T-shaped floors 1:1!)
 *  - `fp.extWalls` & `fp.intWalls`: exact perimeter & partition walls with pre-planned doors & windows
 *  - `fp.underStairPanels`: stepped solid drywall enclosing the side beneath upper stairs right
 *    into the `Basement Door` frame (zero freestanding floating doors!)
 *  - `fp.lights`: ceiling light panels strictly below actual overhead slab underside (100% visible in B1!)
 *  - `fp.lumastat`: smart wall switches verified clear of EVERY door, window & furniture piece!
 */

import * as THREE from 'three';
import { mulberry } from '../../math.js';
import {
    createInteriorBuilder,
    WALL_PALETTES,
    SOFA_COLORS,
    RUG_COLORS,
    BED_COLORS
} from './builder.js';
import {
    ownsBuilding,
    getBuildingKey,
    registerOwnershipListener
} from '../ownership.js';
import { syncStorageBoxesInGroup, openStorageTransferUI } from '../../property/storageBoxes.js';
import { createShopInteractable } from './mallShops/registry.js';
import { toLocalRoomBounds } from './residentialShared.js';
import { furnishCustomRoom } from './customHouseFurnisher.js';

/**
 * Emit roof ceiling decks (plus clean outer-edge parapet coping ONLY for modern stepped roofs).
 */
function addSteppedRoofCaps(B, roofCaps, yTop, roofCol, slabT = 0.22, withParapet = false) {
    if (!roofCaps || !roofCaps.length) return;
    for (let i = 0; i < roofCaps.length; i++) {
        const rc = roofCaps[i];
        B.addFloorSlab(rc.cx, yTop, rc.cz, rc.w + 0.04, rc.d + 0.04, roofCol, slabT, true);
        if (withParapet) {
            const openSet = new Set(rc.openEdges || []);
            const rimH = 0.16;
            const rimT = 0.16;
            if (!openSet.has('z1')) B.addBox(rc.cx, yTop, rc.z1 - rimT * 0.5, rc.w + 0.06, rimH, rimT, '#334155', false);
            if (!openSet.has('z0')) B.addBox(rc.cx, yTop, rc.z0 + rimT * 0.5, rc.w + 0.06, rimH, rimT, '#334155', false);
            if (!openSet.has('x0')) B.addBox(rc.x0 + rimT * 0.5, yTop, rc.cz, rimT, rimH, rc.d + 0.06, '#334155', false);
            if (!openSet.has('x1')) B.addBox(rc.x1 - rimT * 0.5, yTop, rc.cz, rimT, rimH, rc.d + 0.06, '#334155', false);
        }
    }
}

/**
 * Build the complete walkable 3D interior for any Path A Master Architect custom house.
 */
export function buildCustomHouseInterior(bldg) {
    const plan = bldg.customPlan;
    const rnd = mulberry(bldg.seed * 29 + 101);
    const hasGarage = Boolean(bldg.garage);
    const mirror = hasGarage ? (bldg.garage.side || 1) : 1;
    const B = createInteriorBuilder(bldg, mirror);

    const pal = WALL_PALETTES[Math.floor(rnd() * WALL_PALETTES.length)];
    const wallCol = bldg.col || pal[0];
    const intWall = pal[1] || '#e5e7eb';
    const roofCol = bldg.roofCol || '#475569';
    const palette = {
        sofaCol: SOFA_COLORS[Math.floor(rnd() * SOFA_COLORS.length)],
        rugCol: RUG_COLORS[Math.floor(rnd() * RUG_COLORS.length)],
        bedCol: BED_COLORS[Math.floor(rnd() * BED_COLORS.length)]
    };

    const hw = bldg.w * 0.5;
    const hd = bldg.d * 0.5;
    const extT = 0.24;
    const wallT = 0.14;
    const floors = plan.floors || bldg.floors || 1;
    const fH = bldg.floorH || 3.2;
    const yG = 0.26;
    const bH = 2.95;
    const yB = yG - bH;
    const slabT = 0.22;
    const innerH = fH - slabT;
    const bInnerH = bH - 0.34;
    const upStair = plan.upperStair || null;
    const baseStair = plan.basementStair || null;

    // Front Porch Slab & Roof Overhang aligned cleanly with planned Front Door (`plan.frontDoorUX`)
    const frontUX = plan.frontDoorUX != null ? plan.frontDoorUX : 0;
    const porchW = Math.min(bldg.w * 0.60, 4.8);
    B.addFloorSlab(frontUX, yG - 0.02, hd + 1.15, porchW, 2.2, 'concrete', 0.24, true);
    B.addBox(frontUX, 2.75, hd + 1.15, porchW + 0.2, 0.20, 2.35, roofCol, false);

    // Attached Garage (flush with exterior driveway on +X!)
    const gW = hasGarage ? (bldg.garage.w || 3.70) : 0;
    const gD = hasGarage ? (bldg.garage.d || 6.50) : 0;
    const gH = hasGarage ? (bldg.garage.h || 3.15) : 0;
    const gFrontZ = hasGarage ? (hd + (bldg.garage.frontProud || 0.30)) : hd;
    const gBackZ = gFrontZ - gD;
    const gMidX = hw + gW * 0.5;
    const gFloorY = 0.22;

    if (hasGarage) {
        const gWallH = gH - 0.18;
        B.addFloorSlab(gMidX, gFloorY, (gBackZ + gFrontZ) * 0.5, gW + 0.12, gD + 0.12, 'concrete', 0.28, true);
        B.addFloorSlab(gMidX, gH + 0.18, (gBackZ + gFrontZ) * 0.5, gW + 0.20, gD + 0.24, roofCol, 0.24, true);
        B.addWallX(hw - 0.04, hw + gW, gFrontZ - 0.12, gFloorY, gWallH, 0.22, wallCol, [
            { uCenter: gMidX, width: 2.95, yBottom: 0, yTop: 2.32, glass: false }
        ]);
        B.addWallX(hw - 0.04, hw + gW, gBackZ + 0.11, gFloorY, gWallH, 0.22, wallCol, []);
        B.addWallZ(gBackZ + 0.22, gFrontZ - 0.22, hw + gW - 0.11, gFloorY, gWallH, 0.22, wallCol, []);
        B.addDoor({
            ux: gMidX, y0: gFloorY, uz: gFrontZ - 0.12, width: 2.95, height: 2.32, wallThick: 0.22, alongX: true,
            label: `${bldg.label} Garage Door`, color: '#e2e8f0', isOverhead: true, isExterior: true, accessTag: 'house_door'
        });
        B.addBox(gMidX, gFloorY, gBackZ + 0.56, gW - 0.70, 0.90, 0.62, '#334155', true, true);
        B.addBox(gMidX, gFloorY + 0.90, gBackZ + 0.56, gW - 0.66, 0.06, 0.66, '#8c6239', false);
        B.addBox(gMidX, gFloorY + 1.38, gBackZ + 0.24, 1.45, 0.72, 0.06, '#0f172a', false);
        B.addBox(gMidX, gFloorY + 1.38, gBackZ + 0.28, 1.20, 0.50, 0.03, '#38bdf8', false);
        B.addLightPanel(gMidX, gH - 0.12, (gBackZ + gFrontZ) * 0.5, 1.2, 2.6, false, 'house_f1');
    }

    // ==================== RENDER EVERY FLOOR 1:1 FROM SINGLE SOURCE OF TRUTH ====================
    for (let fi = 0; fi < plan.floorPlans.length; fi++) {
        const fp = plan.floorPlans[fi];
        const isBase = fp.level === -1;
        const y0 = isBase ? yB : yG + fp.level * fH;
        const slabThick = isBase ? 0.26 : (fp.level === 0 ? 0.34 : slabT);
        const slabStyle = isBase ? 'concrete' : 'wood';
        const extH = isBase ? bInnerH : fH;
        const partH = isBase ? bInnerH : innerH;
        const extCol = isBase ? '#cbd5e1' : wallCol;
        const zoneId = isBase ? 'house_b1' : (fp.level === 0 ? 'house_f1' : fp.level === 1 ? 'house_f2' : 'house_f3');

        // 1. Pre-cut, Pre-inset Walkable Floor Slab Rectangles
        for (let si = 0; si < fp.slabRects.length; si++) {
            const sr = fp.slabRects[si];
            B.addFloorSlab(sr.cx, y0, sr.cz, sr.w, sr.d, slabStyle, slabThick, true);
        }

        // 2. Ceiling/Roof Decks (parapet rim ONLY on Modern Stepped blueprints; Classic blueprints wear a pitched hip roof!)
        if (!isBase && fp.roofCaps && fp.roofCaps.length) {
            addSteppedRoofCaps(B, fp.roofCaps, y0 + fH, roofCol, slabT, plan.roofStyle === 'modern_parapet');
        }

        // 3. Single-Source-of-Truth Exterior Perimeter Walls (exact pre-planned doors & windows!)
        for (let wi = 0; wi < fp.extWalls.length; wi++) {
            const ew = fp.extWalls[wi];
            const center = ew.fixed - ew.outSign * (extT * 0.5);
            const ops = ew.openings.map(op => ({
                uCenter: op.uCenter,
                width: op.width,
                yBottom: op.yBottom,
                yTop: op.yTop,
                glass: Boolean(op.glass),
                shutterZone: op.shutterZone,
                shutterLabel: op.shutterLabel
            }));
            if (ew.axis === 'x') B.addWallX(ew.a, ew.b, center, y0, extH, extT, extCol, ops);
            else B.addWallZ(ew.a, ew.b, center, y0, extH, extT, extCol, ops);

            // Emit interactive doors for every planned door opening on this exterior wall!
            for (const op of ew.openings) {
                if (op.kind !== 'door') continue;
                const ux = ew.axis === 'x' ? op.uCenter : center;
                const uz = ew.axis === 'x' ? center : op.uCenter;
                B.addDoor({
                    ux, y0, uz,
                    width: op.width,
                    height: op.yTop,
                    wallThick: extT,
                    alongX: ew.axis === 'x',
                    label: op.isExterior ? `${bldg.label} ${op.label}` : op.label,
                    color: op.doorColor || '#7c3f2a',
                    isExterior: Boolean(op.isExterior),
                    accessTag: op.accessTag
                });
            }
        }

        // 4. Single-Source-of-Truth Interior Partition Walls (exact pre-planned room doors!)
        for (let wi = 0; wi < fp.intWalls.length; wi++) {
            const iw = fp.intWalls[wi];
            const ops = iw.openings.map(op => ({
                uCenter: op.uCenter,
                width: op.width,
                yBottom: op.yBottom,
                yTop: op.yTop,
                glass: false
            }));
            if (iw.axis === 'x') B.addWallX(iw.a, iw.b, iw.fixed, y0, partH, wallT, intWall, ops);
            else B.addWallZ(iw.a, iw.b, iw.fixed, y0, partH, wallT, intWall, ops);

            for (const op of iw.openings) {
                if (op.kind !== 'door') continue;
                const ux = iw.axis === 'x' ? op.uCenter : iw.fixed;
                const uz = iw.axis === 'x' ? iw.fixed : op.uCenter;
                B.addDoor({
                    ux, y0, uz,
                    width: op.width,
                    height: op.yTop,
                    wallThick: wallT,
                    alongX: iw.axis === 'x',
                    label: op.label || 'Room Door',
                    color: op.doorColor || '#9c7a54'
                });
            }
        }

        // 5. Floor 1 Enclosed Under-Stair Drywall Partition + Single Basement Door (flush into stair wall!)
        if (fp.level === 0 && plan.hasBasement && baseStair && baseStair.door) {
            const bd = baseStair.door;
            B.addWallX(baseStair.x0, baseStair.x1, bd.uz, y0, partH, wallT, intWall, [
                { uCenter: bd.ux, width: bd.width, yBottom: 0, yTop: 2.22, glass: false }
            ]);
            B.addDoor({
                ux: bd.ux, y0, uz: bd.uz, width: bd.width, height: 2.22, wallThick: wallT, alongX: true,
                label: 'Basement Door', color: '#475569'
            });
            if (fp.underStairPanels) {
                for (const p of fp.underStairPanels) {
                    B.addBox(p.ux, p.y0, p.uz, p.sx, p.sy, p.sz, intWall, true);
                }
            }
        }

        // 6. Staircases & Upper-Floor Guard Railings
        if (isBase && baseStair) {
            B.addStaircaseZ(baseStair.cx, baseStair.z0, baseStair.z1, yG, yB, baseStair.treadW || (baseStair.w - 0.06), '#7c5c3e', 0, false);
        }
        if (!isBase && fp.level < floors - 1 && upStair) {
            B.addStaircaseZ(upStair.cx, upStair.zStart, upStair.zEnd, y0, y0 + fH, upStair.treadW || (upStair.w - 0.06), '#7c5c3e', -1, false);
        }
        if (!isBase && fp.level > 0 && upStair) {
            const isTop = fp.level === floors - 1;
            const railEndZ = isTop ? upStair.holeZ1 : upStair.midHoleZ1;
            const rMin = Math.min(upStair.holeZ0, railEndZ);
            const rMax = Math.max(upStair.holeZ0, railEndZ);
            if (rMax - rMin > 0.35) {
                B.addBox(upStair.x0 - 0.04, y0, (rMin + rMax) * 0.5, 0.08, 0.94, rMax - rMin, '#5a3e28', true);
            }
            if (isTop) {
                B.addBox(upStair.cx, y0, upStair.zStart + 0.04, upStair.w, 0.94, 0.08, '#5a3e28', true);
            }
        }

        // 7. Tile Flooring Overlays & Mindful Room Furnishing
        for (let ri = 0; ri < fp.rooms.length; ri++) {
            const rm = fp.rooms[ri];
            if (rm.floorMat === 'tile') {
                B.addFloorSlab(rm.cx, y0 + 0.012, rm.cz, Math.max(0.5, rm.w - 0.14), Math.max(0.5, rm.d - 0.14), 'tile', 0.014, false);
            }
            furnishCustomRoom(B, rm, y0, palette);
        }

        // 8. Single-Source-of-Truth Ceiling Lights (100% visible below slab underside!)
        if (fp.lights) {
            for (const lt of fp.lights) {
                B.addLightPanel(lt.ux, lt.y, lt.uz, lt.sx, lt.sz, false, lt.zoneId || zoneId);
            }
        }

        // 9. Single-Source-of-Truth Verified Smart LumaStat Switch
        if (fp.lumastat) {
            const ls = fp.lumastat;
            B.addLumaStat({
                zoneId,
                label: isBase ? 'Basement Lights' : `Floor ${fp.level + 1} Lights`,
                ux: ls.ux,
                y0,
                uz: ls.uz,
                faceDir: ls.faceDir,
                roomBounds: {
                    ux0: -hw - 0.5, ux1: hw + (fp.level === 0 ? gW : 0) + 0.5,
                    uz0: -hd - 0.5, uz1: Math.max(hd, gFrontZ) + 0.5,
                    y0: y0 - 0.3,
                    y1: isBase ? (yG - 0.1) : (y0 + fH + 0.5)
                }
            });
        }
    }

    const compiled = B.buildGroup();
    if (bldg._blueprintMode) {
        return { compiled, elevator: null, stairwell: null, mirror, activeFloor: 0 };
    }

    const interactables = [];
    const onUnload = [];
    if (hasGarage) {
        const bKey = getBuildingKey(bldg);
        const crateAnchor = new THREE.Group();
        compiled.grp.add(crateAnchor);
        const garageZone = {
            B, ux0: hw + 1.25, ux1: hw + gW - 0.32, uz0: gBackZ + 1.15, uz1: gFrontZ - 0.95,
            y0: gFloorY, maxHeight: 2.55
        };
        const houseTarget = { kind: 'house', buildingKey: bKey, floors: bldg.floors };
        const syncGarage = () => {
            if (ownsBuilding(bKey)) syncStorageBoxesInGroup(crateAnchor, houseTarget, garageZone);
            else while (crateAnchor.children.length) crateAnchor.remove(crateAnchor.children[0]);
        };
        syncGarage();
        onUnload.push(registerOwnershipListener(syncGarage));

        const garageInteract = createShopInteractable({
            B, grp: compiled.grp, ux: gMidX, y0: gFloorY, uz: gBackZ + 0.65,
            label: `${bldg.label} Garage Storage`,
            prompt: '[E] / [Tab]+Click: Store / Swap Back-Slot Hoverbike & Crates (Garage Workbench)',
            radius: 1.95, maxClickDist: 6.5, hitSize: [gW - 0.6, 1.5, 1.1], hitOffsetY: 0.95,
            canInteract: () => ownsBuilding(bKey),
            onInteract: () => openStorageTransferUI({
                kind: 'house', buildingKey: bKey, floors: bldg.floors,
                label: `${bldg.label} Garage`,
                subtitle: 'Private Residential Garage — Physical Crate & Hoverbike Storage'
            })
        });
        garageInteract.roomBounds = toLocalRoomBounds(B, {
            ux0: hw + 0.05, ux1: hw + gW + 0.1, uz0: gBackZ - 0.1, uz1: gFrontZ + 0.1,
            y0: gFloorY - 0.3, y1: gH + 0.3
        });
        interactables.push(garageInteract);
    }

    return {
        compiled,
        elevator: null,
        stairwell: null,
        mirror,
        activeFloor: 0,
        interactables,
        onUnload
    };
}
