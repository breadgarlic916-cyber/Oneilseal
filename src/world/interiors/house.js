/**
 * File: src/world/interiors/house.js
 * Procedural 1-Story & 2-Story Suburban House Walk-In Interiors (`buildHouseInterior`)
 *
 * Features:
 *  - Attached Garage matched to exterior driveway side with overhead sectional door,
 *    interior house access door, live 3D physical storage crates & illuminated
 *    Garage Storage Workbench Terminal (strictly garage-bounded so doors never conflict)
 *  - Living room, kitchen, dining area, full bathroom, bedroom(s), walkable staircase,
 *    front/rear porches, LumaStat panels & motorized privacy shutters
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

export function buildHouseInterior(bldg) {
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
    const slabT = 0.22;
    const ceilT = 0.22;
    const innerH1 = fH - slabT;
    const innerH2 = fH - ceilT;

    // Front Porch Slab & Roof Overhang
    const porchW = Math.min(bldg.w * 0.64, 5.1);
    B.addFloorSlab(0, yG - 0.02, hd + 1.15, porchW, 2.2, 'concrete', 0.24, true);
    B.addBox(0, 2.75, hd + 1.15, porchW + 0.2, 0.20, 2.35, roofCol, false);

    // ---------- GROUND FLOOR (fl = 0) ----------
    B.addFloorSlab(0, yG, 0, bldg.w, bldg.d, 'wood', 0.34, true);

    const gW = hasGarage ? (bldg.garage.w || 3.70) : 0;
    const gD = hasGarage ? (bldg.garage.d || 6.50) : 0;
    const gH = hasGarage ? (bldg.garage.h || 3.15) : 0;
    const gFrontZ = hasGarage ? (hd + (bldg.garage.frontProud || 0.30)) : hd;
    const gBackZ = gFrontZ - gD;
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
        rightOpsF1.push({ uCenter: gBackZ + 1.4, width: 1.15, yBottom: 0, yTop: 2.25, glass: false });
        if (gBackZ > -hd + 3.2) {
            rightOpsF1.push({
                uCenter: (-hd + gBackZ) * 0.5,
                width: Math.min(1.9, (gBackZ - (-hd)) - 1.2),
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
            ux: hw - 0.12, y0: yG, uz: gBackZ + 1.4, width: 1.15, height: 2.25, wallThick: extT, alongX: false,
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
    B.addTableAndChairs(-2.15, yG, -1.65, 1.65, 1.10, 4);

    // Ground-Floor Walled Bathroom
    const bathX = 1.35;
    const bathZ = -3.1;
    B.addWallZ(-hd + extT, bathZ, bathX, yG, innerH1, 0.14, intWall, [
        { uCenter: bathZ - 1.25, width: 1.05, yBottom: 0, yTop: 2.20, glass: false }
    ]);
    B.addWallX(bathX, hw - extT, bathZ, yG, innerH1, 0.14, intWall, []);
    B.addDoor({
        ux: bathX, y0: yG, uz: bathZ - 1.25, width: 1.05, height: 2.20, wallThick: 0.14, alongX: false,
        label: 'Bathroom Door', color: '#cbd5e1'
    });
    B.addBathroomRoom({
        x0: bathX + 0.08,
        x1: hw - extT - 0.06,
        z0: -hd + extT + 0.06,
        z1: bathZ - 0.08,
        y0: yG,
        doorWall: 'x0'
    });

    // Ground-Floor Bedroom (1-Story) OR Walkable Staircase (2-Story)
    const stairX = 2.75;
    const stairZ0 = -2.2;
    const stairZ1 = 2.4;
    if (floors === 1) {
        const brZ = -0.2;
        B.addWallX(1.05, hw - extT, brZ, yG, innerH1, 0.14, intWall, [
            { uCenter: 2.1, width: 1.10, yBottom: 0, yTop: 2.20, glass: false }
        ]);
        B.addWallZ(brZ, hd - 2.6, 1.05, yG, innerH1, 0.14, intWall, []);
        B.addDoor({
            ux: 2.1, y0: yG, uz: brZ, width: 1.10, height: 2.20, wallThick: 0.14, alongX: true,
            label: 'Master Bedroom', color: '#9c7a54'
        });
        addResidentialBed(B, 2.65, yG, 2.55, '+x', bedCol);
    } else {
        B.addStaircaseZ(stairX, stairZ1, stairZ0, yG, yG + fH, 1.45, '#7c5c3e', -1, false);
    }

    B.addLumaStat({
        zoneId: 'house_f1',
        label: 'Main Floor',
        ux: -1.15,
        y0: yG,
        uz: hd - 0.26,
        faceDir: '-z',
        roomBounds: { ux0: -hw, ux1: hw + gW, uz0: -hd, uz1: hd, y0: yG - 0.2, y1: yG + fH - 0.1 }
    });
    B.addLightPanel(-1.6, yG + innerH1 - 0.04, 2.6, 1.4, 1.4, false, 'house_f1');
    B.addLightPanel(-1.6, yG + innerH1 - 0.04, -3.2, 1.4, 1.4, false, 'house_f1');
    B.addLightPanel(2.6, yG + innerH1 - 0.04, -4.6, 0.9, 0.9, false, 'house_f1');

    // ---------- SECOND FLOOR (if 2-Story House) ----------
    if (floors >= 2) {
        const y2 = yG + fH;
        B.addFloorSlabWithHole(inW, inD, y2, stairX - 0.85, stairX + 0.85, stairZ0 - 0.1, stairZ1 + 0.1, 'wood', slabT, true);
        B.addBox(stairX - 0.86, y2, (stairZ0 + stairZ1) * 0.5, 0.08, 0.96, (stairZ1 - stairZ0) + 0.2, '#5a3e28', true);
        B.addBox(stairX, y2, stairZ1 + 0.12, 1.72, 0.96, 0.08, '#5a3e28', true);

        B.addWallX(-hw, hw, hd - 0.12, y2, fH, extT, wallCol, [
            { uCenter: -2.0, width: 1.9, yBottom: 0.90, yTop: 2.35, glass: true, shutterZone: 'house_f2', shutterLabel: 'Upstairs Front' },
            { uCenter: 2.0, width: 1.9, yBottom: 0.90, yTop: 2.35, glass: true, shutterZone: 'house_f2', shutterLabel: 'Upstairs Front' }
        ]);
        B.addWallX(-hw, hw, -hd + 0.12, y2, fH, extT, wallCol, [
            { uCenter: -2.0, width: 1.9, yBottom: 0.90, yTop: 2.35, glass: true, shutterZone: 'house_f2', shutterLabel: 'Upstairs Rear' },
            { uCenter: 2.0, width: 1.9, yBottom: 0.90, yTop: 2.35, glass: true, shutterZone: 'house_f2', shutterLabel: 'Upstairs Rear' }
        ]);
        B.addWallZ(-hd + 0.24, hd - 0.24, -hw + 0.12, y2, fH, extT, wallCol, [
            { uCenter: 2.4, width: 2.0, yBottom: 0.90, yTop: 2.35, glass: true, shutterZone: 'house_f2', shutterLabel: 'Master Side' },
            { uCenter: -2.8, width: 2.0, yBottom: 0.90, yTop: 2.35, glass: true, shutterZone: 'house_f2', shutterLabel: 'Guest Side' }
        ]);
        B.addWallZ(-hd + 0.24, hd - 0.24, hw - 0.12, y2, fH, extT, wallCol, [
            { uCenter: -3.2, width: 1.8, yBottom: 0.90, yTop: 2.35, glass: true, shutterZone: 'house_f2', shutterLabel: 'Study Window' }
        ]);

        B.addWallX(-hw + extT, 0.35, 0.0, y2, innerH2, 0.14, intWall, []);
        B.addWallZ(-hd + extT, hd - extT, 0.35, y2, innerH2, 0.14, intWall, [
            { uCenter: 2.6, width: 1.10, yBottom: 0, yTop: 2.20, glass: false },
            { uCenter: -2.6, width: 1.10, yBottom: 0, yTop: 2.20, glass: false }
        ]);
        B.addDoor({ ux: 0.35, y0: y2, uz: 2.6, width: 1.10, height: 2.20, wallThick: 0.14, alongX: false, label: 'Master Bedroom', color: '#9c7a54' });
        B.addDoor({ ux: 0.35, y0: y2, uz: -2.6, width: 1.10, height: 2.20, wallThick: 0.14, alongX: false, label: 'Guest Bedroom', color: '#9c7a54' });

        addResidentialBed(B, -2.05, y2, 3.6, '+z', bedCol);
        B.addRug(-2.05, y2, 2.2, 2.6, 2.0, rugCol);
        addResidentialBed(B, -2.15, y2, -4.0, '-z', SOFA_COLORS[(bldg.seed + 1) % SOFA_COLORS.length]);
        B.addOfficeDesk(2.35, y2, -4.4, 1);

        B.addLumaStat({
            zoneId: 'house_f2',
            label: 'Upper Floor',
            ux: 0.44,
            y0: y2,
            uz: -1.1,
            faceDir: '+x',
            roomBounds: { ux0: -hw, ux1: hw, uz0: -hd, uz1: hd, y0: y2 - 0.1, y1: y2 + fH + 0.5 }
        });
        B.addLightPanel(-1.8, y2 + innerH2 - 0.04, 3.0, 1.3, 1.3, false, 'house_f2');
        B.addLightPanel(-1.8, y2 + innerH2 - 0.04, -3.4, 1.3, 1.3, false, 'house_f2');
        B.addLightPanel(2.2, y2 + innerH2 - 0.04, -4.0, 1.2, 1.2, false, 'house_f2');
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