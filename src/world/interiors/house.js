/**
 * File: src/world/interiors/house.js
 * Procedural 1-Story & 2-Story Suburban House Walk-In Interiors (`buildHouseInterior`)
 *
 * Features:
 *  - Attached Garage matched to exterior driveway side with overhead sectional door,
 *    foyer-side interior access door (clear of stairs & rooms), live 3D physical storage
 *    crates & illuminated Garage Storage Workbench Terminal
 *  - 1-Story House: Living, Kitchen & Dining, Full Bathroom (rear-right) & Master Bedroom
 *  - 2-Story House:
 *      * Floor 1: Living, Kitchen & Dining, Private Downstairs Study (rear-right),
 *                 Unmoved Walkable Staircase & Attached Garage
 *      * Floor 2: Wide-Open Top-of-Stairs Landing, Upstairs Full Bathroom (rear-right),
 *                 Master & Guest Bedrooms (single wall-flush beds + full bedroom furniture),
 *                 and Sunlit Front Reading Nook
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
import { toLocalRoomBounds, addResidentialBed } from './residentialShared.js';
import { buildCustomHouseInterior } from './customHouseBuilder.js';

export function buildHouseInterior(bldg) {
    if (bldg && bldg.customPlan) {
        return buildCustomHouseInterior(bldg);
    }
    const rnd = mulberry(bldg.seed * 29 + 101);
    const hasGarage = Boolean(bldg.garage);
    // Align canonical +X directly to the garage/driveway side painted in `cities.js`
    const mirror = hasGarage ? (bldg.garage.side || 1) : (rnd() < 0.5 ? 1 : -1);
    const B = createInteriorBuilder(bldg, mirror);

    const pal = WALL_PALETTES[Math.floor(rnd() * WALL_PALETTES.length)];
    const wallCol = bldg.col || pal[0];
    const intWall = pal[1] || '#e5e7eb';
    const roofCol = bldg.roofCol || '#475569';
    const sofaCol = SOFA_COLORS[Math.floor(rnd() * SOFA_COLORS.length)];
    const rugCol = RUG_COLORS[Math.floor(rnd() * RUG_COLORS.length)];
    const bedCol = BED_COLORS[Math.floor(rnd() * BED_COLORS.length)];

    const hw = bldg.w / 2;
    const hd = bldg.d / 2;
    const extT = 0.24;
    const inW = bldg.w - extT * 2;
    const inD = bldg.d - extT * 2;
    const floors = bldg.floors || 1;
    const fH = bldg.floorH || 3.2;
    const yG = 0.26;
    const bH = 2.95; // Clear full-height finished basement (`2.95 m` floor-to-floor -> `2.73 m` headroom!)
    const yB = yG - bH; // -2.69 m below house grade (+9.31 m on +12.0 m city terrace!)
    const slabT = 0.22;
    const ceilT = 0.22;
    const innerH1 = fH - slabT;
    const innerH2 = fH - ceilT;

    // Stairwell coordinates (2-Story stacks Basement stairs directly beneath 2F stairs with a solid
    // Floor-1 landing at z=+1.65..+2.40 for the 2F stair entry and 2.13 m+ headroom underneath;
    // 1-Story tucks an enclosed Basement stairwell cleanly between Bath & Bedroom with 1.30 m entry!)
    const stairW = 1.50;
    const stairX = (hw - extT) - stairW * 0.5;
    const stairLeftX = stairX - stairW * 0.5 - 0.06;
    const stairZ0 = -2.2;
    const stairZ1 = 2.4;
    // 2-Story Basement Stair: full open Floor-1 cutout past bottom step (`bHoleZ1 = 1.38 > bStairZ1 = 1.30`)
    // so rear-heel support lag (`0.42 m`) + front head reach (`0.45 m`) NEVER clips the Floor-1 slab,
    // while leaving a solid 1.02 m Floor-1 landing (`+1.38 .. +2.40`) for the 2F stair entry!
    const bStairZ0 = -2.35;
    const bStairZ1 = floors >= 2 ? 1.30 : 0.85;
    const bHoleZ1  = floors >= 2 ? 1.38 : 0.92;
    const rearRoomZ = -3.65;

    // Front Porch Slab & Roof Overhang
    const porchW = Math.min(bldg.w * 0.64, 5.1);
    B.addFloorSlab(0, yG - 0.02, hd + 1.15, porchW, 2.2, 'concrete', 0.24, true);
    B.addBox(0, 2.75, hd + 1.15, porchW + 0.2, 0.20, 2.35, roofCol, false);

    // ---------- GROUND FLOOR (fl = 0) WITH SEALED BASEMENT STAIRWELL CUTOUT ----------
    B.addFloorSlabWithHole(bldg.w, bldg.d, yG, stairLeftX, hw - extT, bStairZ0 - 0.08, bHoleZ1 + 0.08, 'wood', 0.34, true);
    // Crisp wooden safety railing strictly along the open stairwell hole (never blocks 2F stair entry!)
    B.addBox(stairLeftX - 0.03, yG, (bStairZ0 + bHoleZ1) * 0.5, 0.08, 0.94, (bHoleZ1 - bStairZ0) + 0.16, '#5a3e28', true);
    if (floors === 1) {
        B.addBox((stairLeftX - 0.06 + hw - extT) * 0.5, yG, bHoleZ1 + 0.06, (hw - extT) - (stairLeftX - 0.06), 0.94, 0.08, '#5a3e28', true);
    }

    const gW = hasGarage ? (bldg.garage.w || 3.70) : 0;
    const gD = hasGarage ? (bldg.garage.d || 6.50) : 0;
    const gH = hasGarage ? (bldg.garage.h || 3.15) : 0;
    const gFrontZ = hasGarage ? (hd + (bldg.garage.frontProud || 0.30)) : hd;
    const gBackZ = gFrontZ - gD;
    const gDoorZ = hd - 1.55; // Opens cleanly into the Front Foyer, well clear of 2F stairs & 1F bedroom!
    const gMidX = hw + gW * 0.5;
    const gFloorY = 0.22;

    B.addWallX(-hw, hw, hd - 0.12, yG, fH, extT, wallCol, [
        { uCenter: 0, width: 1.50, yBottom: 0, yTop: 2.35, glass: false },
        { uCenter: -2.45, width: 1.75, yBottom: 0.90, yTop: 2.35, glass: true, shutterZone: 'house_f1', shutterLabel: 'Front Window' },
        { uCenter: 2.45, width: 1.75, yBottom: 0.90, yTop: 2.35, glass: true, shutterZone: 'house_f1', shutterLabel: 'Front Window' }
    ]);
    B.addWallX(-hw, hw, -hd + 0.12, yG, fH, extT, wallCol, [
        { uCenter: 0, width: 1.65, yBottom: 0, yTop: 2.35, glass: false },
        { uCenter: -2.55, width: 1.75, yBottom: 0.90, yTop: 2.35, glass: true, shutterZone: 'house_f1', shutterLabel: 'Rear Window' },
        { uCenter: 2.55, width: 1.75, yBottom: 0.90, yTop: 2.35, glass: true, shutterZone: 'house_f1', shutterLabel: 'Rear Window' }
    ]);
    B.addWallZ(-hd + 0.24, hd - 0.24, -hw + 0.12, yG, fH, extT, wallCol, [
        { uCenter: 2.2, width: 2.1, yBottom: 0.90, yTop: 2.35, glass: true, shutterZone: 'house_f1', shutterLabel: 'Living Window' },
        { uCenter: -2.8, width: 2.0, yBottom: 0.90, yTop: 2.35, glass: true, shutterZone: 'house_f1', shutterLabel: 'Side Window' }
    ]);

    const rightOpsF1 = [];
    if (hasGarage) {
        rightOpsF1.push({ uCenter: gDoorZ, width: 1.15, yBottom: 0, yTop: 2.25, glass: false });
        const rearSpan = Math.abs(rearRoomZ - (-hd + extT));
        if (rearSpan > 1.8) {
            rightOpsF1.push({
                uCenter: (-hd + extT + rearRoomZ) * 0.5,
                width: Math.min(1.65, rearSpan - 1.1),
                yBottom: 0.90,
                yTop: 2.35,
                glass: true,
                shutterZone: 'house_f1',
                shutterLabel: 'Side Window'
            });
        }
    } else {
        rightOpsF1.push(
            { uCenter: 2.2, width: 2.1, yBottom: 0.90, yTop: 2.35, glass: true, shutterZone: 'house_f1', shutterLabel: 'Side Window' },
            { uCenter: -2.8, width: 2.0, yBottom: 0.90, yTop: 2.35, glass: true, shutterZone: 'house_f1', shutterLabel: 'Side Window' }
        );
    }
    B.addWallZ(-hd + 0.24, hd - 0.24, hw - 0.12, yG, fH, extT, wallCol, rightOpsF1);

    B.addDoor({
        ux: 0, y0: yG, uz: hd - 0.12, width: 1.50, height: 2.35, wallThick: extT, alongX: true,
        label: `${bldg.label} Front Door`, color: '#7c3f2a', isExterior: true, accessTag: 'house_door'
    });
    B.addDoor({
        ux: 0, y0: yG, uz: -hd + 0.12, width: 1.65, height: 2.35, wallThick: extT, alongX: true,
        label: `${bldg.label} Back Door`, color: '#475569', isExterior: true, accessTag: 'house_door'
    });

    // Attached Garage Structure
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
        B.addDoor({
            ux: hw - 0.12, y0: yG, uz: gDoorZ, width: 1.15, height: 2.25, wallThick: extT, alongX: false,
            label: 'Garage Interior Door', color: '#64748b'
        });

        // Garage Storage Workbench + Illuminated Cyan Storage Terminal Screen + Marked Crate Bay Floor Mat
        B.addBox(gMidX, gFloorY, gBackZ + 0.56, gW - 0.70, 0.90, 0.62, '#334155', true, true);
        B.addBox(gMidX, gFloorY + 0.90, gBackZ + 0.56, gW - 0.66, 0.06, 0.66, '#8c6239', false);
        B.addBox(gMidX, gFloorY + 1.38, gBackZ + 0.24, 1.45, 0.72, 0.06, '#0f172a', false);
        B.addBox(gMidX, gFloorY + 1.38, gBackZ + 0.28, 1.20, 0.50, 0.03, '#38bdf8', false);
        const bayMidX = hw + gW - 0.92;
        const bayMidZ = (gBackZ + 1.15 + gFrontZ - 0.95) * 0.5;
        B.addBox(bayMidX, gFloorY + 0.012, bayMidZ, 1.42, 0.012, (gFrontZ - gBackZ) - 2.3, '#475569', false);
        B.addLightPanel(gMidX, gH - 0.12, (gBackZ + gFrontZ) * 0.5, 1.2, 2.6, false, 'house_f1');
    }

    // Ground-Floor Living, Kitchen & Dining
    B.addRug(-1.55, yG, 2.8, 3.4, 2.8, rugCol);
    B.addSofa(-3.25, yG, 2.8, '+x', sofaCol, 2.2);
    B.addBox(-1.45, yG, 2.8, 0.85, 0.42, 1.35, '#7c5838', true);
    B.addPlant(-3.4, yG, hd - 1.0);

    B.addKitchenSet(-2.45, yG, -hd + 0.85, 2.8, -1);
    B.addTableAndChairs(-2.15, yG, -Math.max(1.85, hd * 0.34), 1.65, 1.10, 4);

    // Rear-Right Ground Room: Full Bathroom (1-Story) OR Private Downstairs Study (2-Story)
    const rearRoomX = 1.30;
    const rearRoomMidZ = (rearRoomZ + (-hd + extT)) * 0.5;

    if (floors === 1) {
        B.addFloorSlab((rearRoomX + hw - extT) * 0.5, yG + 0.015, rearRoomMidZ, (hw - extT - rearRoomX) - 0.14, (rearRoomZ - (-hd + extT)) - 0.14, 'tile', 0.016, false);
        B.addWallZ(-hd + extT, rearRoomZ, rearRoomX, yG, innerH1, 0.14, intWall, [
            { uCenter: rearRoomMidZ, width: 1.05, yBottom: 0, yTop: 2.20, glass: false }
        ]);
        B.addWallX(rearRoomX, hw - extT, rearRoomZ, yG, innerH1, 0.14, intWall, []);
        B.addDoor({
            ux: rearRoomX, y0: yG, uz: rearRoomMidZ, width: 1.05, height: 2.20, wallThick: 0.14, alongX: false,
            label: 'Bathroom Door', color: '#cbd5e1'
        });
        B.addBathroomRoom({
            x0: rearRoomX + 0.08,
            x1: hw - extT - 0.06,
            z0: -hd + extT + 0.06,
            z1: rearRoomZ - 0.08,
            y0: yG + 0.015,
            doorWall: 'x0'
        });
    } else {
        // Private Enclosed Downstairs Study (Rear-Right, cleanly behind the unmoved staircase)
        const studyDoorZ = rearRoomZ - 0.92; // Wide-open entry into center of study
        B.addWallZ(-hd + extT, rearRoomZ, rearRoomX, yG, innerH1, 0.14, intWall, [
            { uCenter: studyDoorZ, width: 1.05, yBottom: 0, yTop: 2.20, glass: false }
        ]);
        B.addWallX(rearRoomX, hw - extT, rearRoomZ, yG, innerH1, 0.14, intWall, []);
        B.addDoor({
            ux: rearRoomX, y0: yG, uz: studyDoorZ, width: 1.05, height: 2.20, wallThick: 0.14, alongX: false,
            label: 'Study Door', color: '#7c5c3e'
        });
        B.addRug((rearRoomX + hw - extT) * 0.5, yG, rearRoomMidZ, 1.9, Math.min(2.2, (rearRoomZ - (-hd + extT)) - 1.0), rugCol);
        // Desk faces +z into the room with the chair cleanly accessible in front of it
        B.addOfficeDesk(2.75, yG, -hd + extT + 0.62, 1);
        // Bookshelf tucked neatly into the far front-right corner (1.35 m+ clear of the doorway!)
        B.addBox(hw - extT - 0.68, yG, rearRoomZ - 0.30, 1.16, 2.05, 0.40, '#5a3e28', true);
        B.addPlant(rearRoomX + 0.42, yG, -hd + extT + 0.52);
    }

    // Ground-Floor Bedroom (1-Story) OR Stacked 2F Staircase (2-Story — flush to exterior wall)
    if (floors === 1) {
        const brZ = 1.22; // Strictly clear of Basement Stair railing (`bHoleZ1 = 0.85`)
        const brFrontZ = Math.min(hd - 2.30, gDoorZ - 0.72);
        const brMidZ = (brZ + brFrontZ) * 0.5;
        B.addWallX(1.05, hw - extT, brZ, yG, innerH1, 0.14, intWall, [
            { uCenter: 1.68, width: 1.04, yBottom: 0, yTop: 2.20, glass: false }
        ]);
        B.addWallX(1.05, hw - extT, brFrontZ, yG, innerH1, 0.14, intWall, []);
        B.addWallZ(brZ, brFrontZ, 1.05, yG, innerH1, 0.14, intWall, []);
        B.addDoor({
            ux: 1.68, y0: yG, uz: brZ, width: 1.04, height: 2.20, wallThick: 0.14, alongX: true,
            label: 'Master Bedroom', color: '#9c7a54'
        });
        // Bed anchored flush against the right exterior wall with nightstand, rug & dresser
        addResidentialBed(B, hw - extT - 1.06, yG, brMidZ, '+x', bedCol);
        B.addBox(hw - extT - 0.34, yG, brMidZ - 1.18, 0.48, 0.52, 0.48, '#6b4c32', true);
        B.addRug(2.35, yG, brMidZ, 1.85, 2.15, rugCol);
        B.addBox(2.45, yG, brFrontZ - 0.36, 1.45, 0.88, 0.48, '#6b4c32', true);
    } else {
        B.addStaircaseZ(stairX, stairZ1, stairZ0, yG, yG + fH, stairW, '#7c5c3e', -1, false);
    }

    // ---------- SEALED WALKABLE FINISHED BASEMENT (yB = -2.69 m, 100% enclosed inside foundation!) ----------
    const bWallT = 0.28;
    const bWallCol = '#7c8591';
    const bInnerH = bH - 0.24;

    // Solid Concrete Basement Floor Slab & 4 Full-Height Windowless Foundation Walls (zero outside void!)
    B.addFloorSlab(0, yB, 0, bldg.w, bldg.d, 'concrete', 0.28, true);
    B.addWallX(-hw, hw, hd - bWallT * 0.5, yB, bH, bWallT, bWallCol, []);
    B.addWallX(-hw, hw, -hd + bWallT * 0.5, yB, bH, bWallT, bWallCol, []);
    B.addWallZ(-hd + bWallT, hd - bWallT, -hw + bWallT * 0.5, yB, bH, bWallT, bWallCol, []);
    B.addWallZ(-hd + bWallT, hd - bWallT, hw - bWallT * 0.5, yB, bH, bWallT, bWallCol, []);

    // Walkable Basement Staircase descending smoothly from Floor 1 (`bStairZ0`) down to Basement (`bStairZ1`)
    B.addStaircaseZ(stairX, bStairZ0, bStairZ1, yG, yB, stairW, '#6b533b', -1, false);

    // Structural Center Timber Support Beam (hung cleanly BELOW the 0.34 m Floor-1 slab -> zero z-clipping!)
    B.addBox(0, yG - 0.34 - 0.26 - 0.006, 0, 0.24, 0.26, inD - 0.2, '#5a3e28', false);
    for (const cz of [-2.4, 2.4]) {
        B.addCyl(0, yB, cz, 0.11, (yG - 0.34 - 0.26 - 0.006) - yB, '#475569', true);
    }

    // Utility Corner (Rear-Right): Cylindrical Water Heater, HVAC Furnace + Duct & Electrical Breaker Panel
    B.addCyl(hw - 0.95, yB, -hd + 0.95, 0.38, 1.65, '#cbd5e1', true);
    B.addBox(hw - 2.05, yB, -hd + 0.85, 0.85, 1.55, 0.72, '#64748b', true);
    B.addBox(hw - 2.05, yB + 1.55, -hd + 0.85, 0.42, bInnerH - 1.55, 0.36, '#94a3b8', false);
    B.addBox(hw - 0.36, yB + 1.15, -hd + 2.35, 0.14, 0.82, 0.54, '#334155', false);

    // Laundry Alcove (Rear-Left): Side-by-Side Washer & Dryer + Folding Table
    B.addBox(-hw + 1.05, yB, -hd + 0.82, 0.76, 0.96, 0.72, '#f1f5f9', true);
    B.addBox(-hw + 1.92, yB, -hd + 0.82, 0.76, 0.96, 0.72, '#e2e8f0', true);
    B.addBox(-hw + 3.05, yB, -hd + 0.78, 1.15, 0.86, 0.62, '#9c7a54', true);

    // Industrial Storage Racks along Left Foundation Wall (clear of Lounge & Laundry)
    B.addBox(-hw + 0.64, yB, -0.55, 0.56, 1.95, 2.20, '#475569', true);
    B.addBox(-hw + 0.64, yB + 0.45, -1.05, 0.46, 0.34, 0.62, '#b45309', false);
    B.addBox(-hw + 0.64, yB + 1.12, -0.15, 0.46, 0.34, 0.62, '#0369a1', false);

    // Cozy Basement Rec Lounge (Front-Left, clear of foot of basement stairs!)
    B.addRug(-1.65, yB, 2.75, 3.2, 2.6, rugCol);
    B.addSofa(-3.15, yB, 2.75, '+x', sofaCol, 2.1);
    B.addBox(-1.45, yB, 2.75, 0.82, 0.42, 1.25, '#7c5838', true);
    B.addBox(-1.65, yB, hd - 0.68, 1.75, 0.62, 0.46, '#334155', true);
    B.addBox(-1.65, yB + 0.74, hd - 0.50, 1.38, 0.78, 0.08, '#0f172a', false);

    // Dedicated Basement LumaStat (mounted cleanly on front foundation wall at foot of stairs!) & Ceiling Lights
    B.addLumaStat({
        zoneId: 'house_b1',
        label: 'Basement',
        ux: 1.65,
        y0: yB,
        uz: hd - 0.32,
        faceDir: '-z',
        roomBounds: {
            ux0: -hw - 0.4,
            ux1: hw + 0.4,
            uz0: -hd - 0.4,
            uz1: hd + 0.4,
            y0: yB - 0.4,
            y1: yG - 0.15
        }
    });
    // Ceiling lights cleanly below the 0.34 m Floor-1 slab underside (`yG - 0.34 = -0.08`) -> 100% visible!
    B.addLightPanel(-1.65, yG - 0.37, 2.6, 1.3, 1.3, false, 'house_b1');
    B.addLightPanel(-1.65, yG - 0.37, -2.8, 1.3, 1.3, false, 'house_b1');
    B.addLightPanel(1.95, yG - 0.37, -2.8, 1.1, 1.1, false, 'house_b1');

    // SINGLE Ground-Floor LumaStat (padded roomBounds so standing near any wall never flips exterior!)
    B.addLumaStat({
        zoneId: 'house_f1',
        label: 'Main Floor',
        ux: -1.15,
        y0: yG,
        uz: hd - 0.26,
        faceDir: '-z',
        roomBounds: {
            ux0: -hw - 0.5,
            ux1: hw + gW + 0.5,
            uz0: -hd - 0.5,
            uz1: Math.max(hd, gFrontZ) + 0.5,
            y0: yG - 0.4,
            y1: yG + fH - 0.05
        }
    });
    B.addLightPanel(-1.6, yG + innerH1 - 0.04, 2.6, 1.4, 1.4, false, 'house_f1');
    B.addLightPanel(-1.6, yG + innerH1 - 0.04, -3.2, 1.4, 1.4, false, 'house_f1');
    B.addLightPanel(2.6, yG + innerH1 - 0.04, rearRoomMidZ, 1.0, 1.0, false, 'house_f1');

    // ---------- SECOND FLOOR (if 2-Story House — SINGLE CLEAN DEFINITION) ----------
    if (floors >= 2) {
        const y2 = yG + fH;
        const bathWallZ = -4.10; // Leaves a generous 1.90 m open stair landing + roomy bathroom
        const bedAnchorZ = hd - 1.55; // Anchors beds cleanly toward end walls, strictly clear of side windows

        B.addFloorSlabWithHole(inW, inD, y2, stairLeftX, hw - extT, stairZ0 - 0.1, stairZ1 + 0.1, 'wood', slabT, true);
        B.addBox(stairLeftX - 0.02, y2, (stairZ0 + stairZ1) * 0.5, 0.08, 0.96, (stairZ1 - stairZ0) + 0.2, '#5a3e28', true);
        B.addBox((stairLeftX - 0.06 + hw - extT) * 0.5, y2, stairZ1 + 0.12, (hw - extT) - (stairLeftX - 0.06), 0.96, 0.08, '#5a3e28', true);

        B.addWallX(-hw, hw, hd - 0.12, y2, fH, extT, wallCol, [
            { uCenter: -2.0, width: 1.9, yBottom: 0.90, yTop: 2.35, glass: true, shutterZone: 'house_f2', shutterLabel: 'Master Front' },
            { uCenter: 2.0, width: 1.9, yBottom: 0.90, yTop: 2.35, glass: true, shutterZone: 'house_f2', shutterLabel: 'Upper Nook Front' }
        ]);
        B.addWallX(-hw, hw, -hd + 0.12, y2, fH, extT, wallCol, [
            { uCenter: -2.0, width: 1.9, yBottom: 0.90, yTop: 2.35, glass: true, shutterZone: 'house_f2', shutterLabel: 'Guest Rear' },
            { uCenter: 2.0, width: 1.9, yBottom: 0.90, yTop: 2.35, glass: true, shutterZone: 'house_f2', shutterLabel: 'Upstairs Bath' }
        ]);
        B.addWallZ(-hd + 0.24, hd - 0.24, -hw + 0.12, y2, fH, extT, wallCol, [
            { uCenter: 2.4, width: 2.0, yBottom: 0.90, yTop: 2.35, glass: true, shutterZone: 'house_f2', shutterLabel: 'Master Side' },
            { uCenter: -2.8, width: 2.0, yBottom: 0.90, yTop: 2.35, glass: true, shutterZone: 'house_f2', shutterLabel: 'Guest Side' }
        ]);
        B.addWallZ(-hd + 0.24, hd - 0.24, hw - 0.12, y2, fH, extT, wallCol, [
            { uCenter: -3.2, width: 1.8, yBottom: 0.90, yTop: 2.35, glass: true, shutterZone: 'house_f2', shutterLabel: 'Landing Window' }
        ]);

        // Left Wing Partitions: Master Bedroom (Front-Left) & Guest Bedroom (Rear-Left)
        B.addWallX(-hw + extT, 0.35, 0.0, y2, innerH2, 0.14, intWall, []);
        B.addWallZ(-hd + extT, hd - extT, 0.35, y2, innerH2, 0.14, intWall, [
            { uCenter: 2.10, width: 1.10, yBottom: 0, yTop: 2.20, glass: false },
            { uCenter: -2.10, width: 1.10, yBottom: 0, yTop: 2.20, glass: false }
        ]);
        B.addDoor({ ux: 0.35, y0: y2, uz: 2.10, width: 1.10, height: 2.20, wallThick: 0.14, alongX: false, label: 'Master Bedroom', color: '#9c7a54' });
        B.addDoor({ ux: 0.35, y0: y2, uz: -2.10, width: 1.10, height: 2.20, wallThick: 0.14, alongX: false, label: 'Guest Bedroom', color: '#9c7a54' });

        // Master Bedroom (Front-Left): Single wall-flush bed, twin nightstands, rug, dresser & wardrobe
        const bedWallUX = -hw + extT + 1.06;
        addResidentialBed(B, bedWallUX, y2, bedAnchorZ, '-x', bedCol);
        B.addBox(-hw + extT + 0.34, y2, hd - extT - 0.36, 0.50, 0.52, 0.50, '#6b4c32', true);
        B.addBox(-hw + extT + 0.34, y2, bedAnchorZ - 1.18, 0.50, 0.52, 0.50, '#6b4c32', true);
        B.addRug(-2.15, y2, bedAnchorZ, 2.4, 2.3, rugCol);
        B.addBox(-0.02, y2, bedAnchorZ, 0.52, 0.90, 1.65, '#6b4c32', true);
        B.addBox(-2.75, y2, 0.44, 1.85, 2.15, 0.60, '#5a3e28', true);
        B.addPlant(-3.45, y2, 2.2);

        // Guest Bedroom (Rear-Left): Single wall-flush bed, twin nightstands, rug, dresser & wardrobe
        addResidentialBed(B, bedWallUX, y2, -bedAnchorZ, '-x', SOFA_COLORS[(bldg.seed + 1) % SOFA_COLORS.length]);
        B.addBox(-hw + extT + 0.34, y2, -(hd - extT - 0.36), 0.50, 0.52, 0.50, '#6b4c32', true);
        B.addBox(-hw + extT + 0.34, y2, -(bedAnchorZ - 1.18), 0.50, 0.52, 0.50, '#6b4c32', true);
        B.addRug(-2.15, y2, -bedAnchorZ, 2.4, 2.3, RUG_COLORS[(bldg.seed + 2) % RUG_COLORS.length]);
        B.addBox(-0.02, y2, -bedAnchorZ, 0.52, 0.90, 1.65, '#6b4c32', true);
        B.addBox(-2.75, y2, -0.44, 1.85, 2.15, 0.60, '#5a3e28', true);
        B.addPlant(-3.45, y2, -2.1);
        // Upstairs Walled Full Bathroom (Rear-Right — door centered cleanly into the open floor aisle!)
        const bathMidZ = (bathWallZ + (-hd + extT)) * 0.5;
        const bathDoorUX = (0.35 + hw - extT) * 0.5; // ~2.15 m — dead center clear of vanity sink & tub
        B.addFloorSlab((0.42 + hw - extT) * 0.5, y2 + 0.015, bathMidZ, (hw - extT - 0.42) - 0.10, (bathWallZ - (-hd + extT)) - 0.14, 'tile', 0.016, false);
        B.addWallX(0.35, hw - extT, bathWallZ, y2, innerH2, 0.14, intWall, [
            { uCenter: bathDoorUX, width: 1.02, yBottom: 0, yTop: 2.20, glass: false }
        ]);
        B.addDoor({ ux: bathDoorUX, y0: y2, uz: bathWallZ, width: 1.02, height: 2.20, wallThick: 0.14, alongX: true, label: 'Upstairs Bathroom', color: '#cbd5e1' });
        B.addBathroomRoom({
            x0: 0.48,
            x1: hw - extT - 0.06,
            z0: -hd + extT + 0.06,
            z1: bathWallZ - 0.08,
            y0: y2 + 0.015,
            doorWall: 'z1'
        });

        // Front-Right Sunlit Upper Reading Nook (Open Alcove — Study lives downstairs!)
        const nookMidZ = (stairZ1 + 0.4 + (hd - extT)) * 0.5;
        B.addRug(2.30, y2, nookMidZ, 2.0, Math.min(2.2, (hd - extT - stairZ1) - 1.2), rugCol);
        B.addBench(2.65, y2, hd - extT - 0.65, 2.1, true, { color: sofaCol });
        B.addBox(0.68, y2, nookMidZ, 0.44, 2.05, 1.75, '#5a3e28', true);
        B.addPlant(3.52, y2, stairZ1 + 0.72);

        // SINGLE Upper-Floor LumaStat (padded roomBounds so walls never flip lighting exterior!)
        B.addLumaStat({
            zoneId: 'house_f2',
            label: 'Upper Floor',
            ux: 0.44,
            y0: y2,
            uz: -0.75,
            faceDir: '+x',
            roomBounds: {
                ux0: -hw - 0.5,
                ux1: hw + 0.5,
                uz0: -hd - 0.5,
                uz1: hd + 0.5,
                y0: y2 - 0.25,
                y1: y2 + fH + 0.8
            }
        });
        B.addLightPanel(-1.8, y2 + innerH2 - 0.04, (hd - extT) * 0.5, 1.3, 1.3, false, 'house_f2');
        B.addLightPanel(-1.8, y2 + innerH2 - 0.04, -(hd - extT) * 0.5, 1.3, 1.3, false, 'house_f2');
        B.addLightPanel(2.2, y2 + innerH2 - 0.04, nookMidZ, 1.2, 1.2, false, 'house_f2');
        B.addLightPanel(2.2, y2 + innerH2 - 0.04, bathMidZ, 1.0, 1.0, false, 'house_f2');
        B.addLightPanel(2.1, y2 + innerH2 - 0.04, -3.2, 1.1, 1.1, false, 'house_f2');
    }

    B.addFloorSlab(0, yG + floors * fH, 0, inW, inD, wallCol, ceilT, true);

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
            B,
            ux0: hw + 1.25,
            ux1: hw + gW - 0.32,
            uz0: gBackZ + 1.15,
            uz1: gFrontZ - 0.95,
            y0: gFloorY,
            maxHeight: 2.55
        };

        const houseTarget = { kind: 'house', buildingKey: bKey, floors: bldg.floors };
        const syncGarage = () => {
            if (ownsBuilding(bKey)) {
                syncStorageBoxesInGroup(crateAnchor, houseTarget, garageZone);
            } else {
                while (crateAnchor.children.length) crateAnchor.remove(crateAnchor.children[0]);
            }
        };
        syncGarage();
        onUnload.push(registerOwnershipListener(syncGarage));

        const garageInteract = createShopInteractable({
            B,
            grp: compiled.grp,
            ux: gMidX,
            y0: gFloorY,
            uz: gBackZ + 0.65,
            label: `${bldg.label} Garage Storage`,
            prompt: `[E] / [Tab]+Click: Store / Swap Back-Slot Hoverbike & Crates (Garage Workbench)`,
            radius: 1.95,
            maxClickDist: 6.5,
            hitSize: [gW - 0.6, 1.5, 1.1],
            hitOffsetY: 0.95,
            canInteract: () => ownsBuilding(bKey),
            onInteract: () => openStorageTransferUI({
                kind: 'house',
                buildingKey: bKey,
                floors: bldg.floors,
                label: `${bldg.label} Garage`,
                subtitle: 'Private Residential Garage — Physical Crate & Hoverbike Storage'
            })
        });
        garageInteract.roomBounds = toLocalRoomBounds(B, {
            ux0: hw + 0.05,
            ux1: hw + gW + 0.1,
            uz0: gBackZ - 0.1,
            uz1: gFrontZ + 0.1,
            y0: gFloorY - 0.3,
            y1: gH + 0.3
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