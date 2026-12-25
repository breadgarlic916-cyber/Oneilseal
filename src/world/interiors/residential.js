/**
 * Procedural Residential Walk-In Interiors:
 *  - 1-Story & 2-Story Suburban Houses (`buildHouseInterior`):
 *      * Attached Garage matched to exterior driveway side with overhead sectional door,
 *        interior house access door, live 3D physical storage crates & illuminated
 *        Garage Storage Workbench Terminal (strictly garage-bounded so doors never conflict)
 *      * Living room, kitchen, dining area, full bathroom, bedroom(s), walkable staircase,
 *        front/rear porches, LumaStat panels & motorized privacy shutters
 *  - Mid-Rise Apartment Buildings (`buildApartmentInterior`):
 *      * Ground lobby, corner elevator & corner fire stairwell (keeping all front windows open),
 *        upper exterior balconies with sleek glass balustrades & steel handrails, and multi-floor
 *        1-bedroom residential suites (`apt_101`, `apt_201`, etc.) featuring:
 *          - Unobstructed Entry Foyer + compact 1-Box Entry Closet Shelf (NO hoverbikes)
 *          - Tiled Kitchen & Dining Nook framed by a half-height divider bar
 *          - Sunlit Living Room with sofa, coffee table, media console & shuttered window
 *          - Fully Walled Private Restroom / Bathroom with interactive door & full fixtures
 *          - Fully Walled Private Bedroom with interactive door, bed, dresser, study desk & window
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
    isStarterApartmentUnit,
    hasApartmentUnitAccess,
    ownsBuilding,
    getBuildingKey,
    registerOwnershipListener
} from '../ownership.js';
import { syncStorageBoxesInGroup, openStorageTransferUI } from '../../property/storageBoxes.js';
import { createShopInteractable } from './mallShops/registry.js';

/**
 * Convert canonical room bounds `{ ux0, ux1, uz0, uz1, y0, y1 }` into interior local coordinates
 * so interactables (closets, garage workbenches) never trigger through walls from outside the room.
 */
function toLocalRoomBounds(B, { ux0, ux1, uz0, uz1, y0, y1 }) {
    const [ax, az] = B.toLocal(ux0, uz0);
    const [bx, bz] = B.toLocal(ux1, uz1);
    return {
        minX: Math.min(ax, bx),
        maxX: Math.max(ax, bx),
        minZ: Math.min(az, bz),
        maxZ: Math.max(az, bz),
        y0,
        y1
    };
}

/**
 * Helper: Build a detailed residential bed using core primitives.
 */
function addResidentialBed(B, ux, y0, uz, headDir = '-z', bedCol = '#3b5978') {
    const alongZ = headDir === '-z' || headDir === '+z';
    const w = alongZ ? 1.65 : 2.05;
    const d = alongZ ? 2.05 : 1.65;
    B.addBox(ux, y0, uz, w, 0.28, d, '#6b4c32', true);
    B.addBox(ux, y0 + 0.28, uz, w - 0.08, 0.20, d - 0.08, '#f8fafc', false);
    if (alongZ) {
        const s = headDir === '-z' ? -1 : 1;
        B.addBox(ux, y0 + 0.29, uz - s * 0.22, w - 0.06, 0.22, d * 0.68, bedCol, false);
        B.addBox(ux, y0 + 0.26, uz + s * (d * 0.5 - 0.05), w, 0.68, 0.10, '#5a3e28', true);
        B.addBox(ux - 0.36, y0 + 0.48, uz + s * (d * 0.5 - 0.30), 0.58, 0.12, 0.34, '#ffffff', false);
        B.addBox(ux + 0.36, y0 + 0.48, uz + s * (d * 0.5 - 0.30), 0.58, 0.12, 0.34, '#ffffff', false);
    } else {
        const s = headDir === '-x' ? -1 : 1;
        B.addBox(ux - s * 0.22, y0 + 0.29, uz, w * 0.68, 0.22, d - 0.06, bedCol, false);
        B.addBox(ux + s * (w * 0.5 - 0.05), y0 + 0.26, uz, 0.10, 0.68, d, '#5a3e28', true);
        B.addBox(ux + s * (w * 0.5 - 0.30), y0 + 0.48, uz - 0.36, 0.34, 0.12, 0.58, '#ffffff', false);
        B.addBox(ux + s * (w * 0.5 - 0.30), y0 + 0.48, uz + 0.36, 0.34, 0.12, 0.58, '#ffffff', false);
    }
}

/* ============================================================================
 * 1. SUBURBAN 1-STORY & 2-STORY HOUSES (WITH ATTACHED GARAGE & STORAGE CRATES)
 * ============================================================================ */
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
        // Painted crate-bay floor outline along the outer garage wall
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
        // Strictly bound workbench proximity to inside the garage so it never hijacks interior doors!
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

/* ============================================================================
 * 2. MID-RISE APARTMENT BUILDINGS (FULL WALLED MULTI-ROOM 1-BEDROOM SUITES)
 * ============================================================================ */
export function buildApartmentInterior(bldg, activeFloor = 0) {
    // Exact deterministic seed & mirror matching `assignStarterApartment()` in `src/property/housing.js`!
    const rnd = mulberry(bldg.seed * 31 + 207);
    const mirror = rnd() < 0.5 ? 1 : -1;
    const B = createInteriorBuilder(bldg, mirror);

    const pal = WALL_PALETTES[Math.floor(rnd() * WALL_PALETTES.length)];
    const extCol = bldg.col || pal[0];
    const corrCol = pal[1] || '#e2e8f0';
    const roomWallCol = pal[0] || '#ebe6dc';

    const hw = bldg.w / 2;
    const hd = bldg.d / 2;
    const extT = 0.24;
    const inW = bldg.w - extT * 2;
    const inD = bldg.d - extT * 2;
    const yBase = 0.28;
    const fH = bldg.floorH || 3.4;
    const floors = bldg.floors || 4;
    const slabT = 0.22;
    const roofT = 0.28;

    const corrHW = 1.65;
    const lobbyZ = hd - 8.6;
    const unitStartZ = -hd + extT;
    const unitEndZ = lobbyZ;
    const unitCountSide = Math.max(2, Math.floor((unitEndZ - unitStartZ) / 10.8));
    const unitLen = (unitEndZ - unitStartZ) / unitCountSide;

    // Shared per-unit interior room partition ratios (used for BOTH exterior window alignment and room walls)
    const bathOffsetZ0 = Math.max(4.35, unitLen * 0.42);
    const bathOffsetZ1 = Math.max(bathOffsetZ0 + 2.75, unitLen * 0.64);
    const winLivOffZ = Math.min(bathOffsetZ1 - 1.55, Math.max(4.45, unitLen * 0.44));
    const winBedOffZ = (bathOffsetZ1 + unitLen) * 0.5;
    const winLivW = Math.min(2.75, Math.max(1.5, (bathOffsetZ1 - 3.6) * 0.46));
    const winBedW = Math.min(2.60, Math.max(1.5, (unitLen - bathOffsetZ1) * 0.45));

    // Vertical Core tucked neatly into the far left & far right corners of the Front Lobby Band
    // so the entire central boulevard facade stays open, bright, and completely free of blank walls!
    const elevUX = -hw + 2.10;
    const elevUZ = lobbyZ + 3.0;
    const swX0 = Math.max(2.6, hw - 4.10);
    const swX1 = hw - extT - 0.08;
    const swCX = (swX0 + swX1) * 0.5;
    const swZ0 = lobbyZ + 0.5;
    const swZ1 = hd - extT - 0.35;
    const swMidZ = swZ0 + 1.5;
    const swLandZ = swZ1 - 1.7;

    // Preserve exterior front canopy
    B.addBox(0, 3.05, hd + 1.05, 4.6, 0.24, 2.1, '#334155', false, true);

    const bKey = getBuildingKey(bldg);
    const starterClosetSpecs = [];

    for (let fl = 0; fl < floors; fl++) {
        const y0 = yBase + fl * fH;
        const isTop = fl === floors - 1;
        const innerH = isTop ? (fH - roofT) : (fH - slabT);

        // Floor Slab + Sleek Architectural Glass-Railed Exterior Balconies on Upper Floors
        if (fl === 0) {
            B.addFloorSlab(0, y0, 0, bldg.w, bldg.d, 'tile', 0.40, true);
        } else {
            B.addFloorSlabWithHole(inW, inD, y0, swX0 + 0.10, swX1 - 0.10, swZ0 + 0.10, swLandZ, 'tile', slabT, true);

            // Clean architectural balcony slab with slim curb, translucent glass balustrade, posts & side returns
            const balcW = bldg.w + 0.24;
            const balcHW = balcW * 0.5;
            const balcFrontZ = hd + 2.02;
            B.addFloorSlab(0, y0, hd + 1.04, balcW, 2.08, 'concrete', 0.20, true);
            // Front low concrete toe-kick curb + tinted glass balustrade + slim steel top rail
            B.addBox(0, y0, balcFrontZ, balcW, 0.14, 0.10, '#94a3b8', true);
            B.addGlass(0, y0 + 0.14, balcFrontZ, balcW - 0.16, 0.80, 0.05, true);
            B.addBox(0, y0 + 0.94, balcFrontZ, balcW + 0.04, 0.06, 0.10, '#334155', false, true);
            // Vertical dark-steel balustrade stanchions evenly framing the glass panels
            const nPosts = Math.max(6, Math.round(balcW / 2.6));
            for (let p = 0; p <= nPosts; p++) {
                const px = -balcHW + 0.05 + ((balcW - 0.10) * p) / nPosts;
                B.addBox(px, y0 + 0.14, balcFrontZ, 0.06, 0.80, 0.08, '#475569', false, true);
            }
            // Matching glass & steel side return railings enclosing both ends of the balcony cleanly
            for (const sEnd of [-1, 1]) {
                const ex = sEnd * (balcHW - 0.05);
                B.addBox(ex, y0, hd + 1.02, 0.10, 0.14, 2.04, '#94a3b8', true);
                B.addGlass(ex, y0 + 0.14, hd + 1.02, 0.05, 0.80, 1.92, true);
                B.addBox(ex, y0 + 0.94, hd + 1.02, 0.10, 0.06, 2.08, '#334155', false, true);
            }
        }

        // Exterior Perimeter Walls — Front windows aligned strictly to the open bright lobby/lounge bay!
        const winFrontL = -Math.min(3.35, hw * 0.36);
        const winFrontR = Math.min(3.15, hw * 0.34);
        const frontOps = fl === 0
            ? [
                { uCenter: 0, width: 2.3, yBottom: 0, yTop: 2.45, glass: false },
                { uCenter: winFrontL, width: 2.55, yBottom: 0.72, yTop: 2.55, glass: true },
                { uCenter: winFrontR, width: 2.35, yBottom: 0.72, yTop: 2.55, glass: true }
            ]
            : [
                { uCenter: 0, width: 2.2, yBottom: 0, yTop: 2.40, glass: false },
                { uCenter: winFrontL, width: 2.55, yBottom: 0.82, yTop: 2.45, glass: true },
                { uCenter: winFrontR, width: 2.35, yBottom: 0.82, yTop: 2.45, glass: true }
            ];
        const backOps = fl === 0
            ? [{ uCenter: 0, width: 1.85, yBottom: 0, yTop: 2.35, glass: false }]
            : [{ uCenter: 0, width: 2.0, yBottom: 0.85, yTop: 2.45, glass: true }];

        // Dual Exterior Windows per Unit (1 cleanly centered in Living Room, 1 in Private Bedroom)
        const sideWinsL = [];
        const sideWinsR = [];
        for (let ui = 0; ui < unitCountSide; ui++) {
            const z0 = unitStartZ + ui * unitLen;
            const uNumL = (fl + 1) * 100 + ui * 2 + 2;
            const uNumR = (fl + 1) * 100 + ui * 2 + 1;
            sideWinsL.push(
                {
                    uCenter: z0 + winLivOffZ,
                    width: winLivW,
                    yBottom: 0.85,
                    yTop: 2.45,
                    glass: true,
                    shutterZone: `apt_${uNumL}`,
                    shutterLabel: `Apt ${uNumL} Living Window`
                },
                {
                    uCenter: z0 + winBedOffZ,
                    width: winBedW,
                    yBottom: 0.85,
                    yTop: 2.45,
                    glass: true,
                    shutterZone: `apt_${uNumL}`,
                    shutterLabel: `Apt ${uNumL} Bedroom Window`
                }
            );
            sideWinsR.push(
                {
                    uCenter: z0 + winLivOffZ,
                    width: winLivW,
                    yBottom: 0.85,
                    yTop: 2.45,
                    glass: true,
                    shutterZone: `apt_${uNumR}`,
                    shutterLabel: `Apt ${uNumR} Living Window`
                },
                {
                    uCenter: z0 + winBedOffZ,
                    width: winBedW,
                    yBottom: 0.85,
                    yTop: 2.45,
                    glass: true,
                    shutterZone: `apt_${uNumR}`,
                    shutterLabel: `Apt ${uNumR} Bedroom Window`
                }
            );
        }

        B.addWallX(-hw, hw, hd - 0.12, y0, fH, extT, extCol, frontOps);
        B.addWallX(-hw, hw, -hd + 0.12, y0, fH, extT, extCol, backOps);
        B.addWallZ(-hd + extT, hd - extT, -hw + 0.12, y0, fH, extT, extCol, sideWinsL);
        B.addWallZ(-hd + extT, hd - extT, hw - 0.12, y0, fH, extT, extCol, sideWinsR);

        if (fl === 0) {
            B.addDoor({
                ux: 0, y0, uz: hd - 0.12, width: 2.3, height: 2.45, wallThick: extT, alongX: true,
                label: 'Apartment Lobby Entrance', isSliding: true, isExterior: true
            });
            B.addDoor({
                ux: 0, y0, uz: -hd + 0.12, width: 1.85, height: 2.35, wallThick: extT, alongX: true,
                label: 'Fire Exit (Rear)', isFireExit: true, isExterior: true
            });
            B.addPlant(-hw + 1.4, y0, hd - 1.4);
            B.addPlant(swX0 - 0.7, y0, hd - 1.4);
        } else {
            B.addDoor({
                ux: 0, y0, uz: hd - 0.12, width: 2.2, height: 2.40, wallThick: extT, alongX: true,
                label: `Floor ${fl + 1} Balcony`, isSliding: true
            });
        }

        // Elevator Shaft Enclosure (tucked cleanly in far-left corner, open +X side into lobby)
        const eHW = 1.35;
        B.addWallZ(elevUZ - eHW, elevUZ + eHW, elevUX - eHW, y0, innerH, 0.16, '#334155', []);
        B.addWallX(elevUX - eHW, elevUX + eHW, elevUZ - eHW, y0, innerH, 0.16, '#334155', []);
        B.addWallX(elevUX - eHW, elevUX + eHW, elevUZ + eHW, y0, innerH, 0.16, '#334155', []);
        B.addWallZ(elevUZ - eHW, elevUZ + eHW, elevUX + eHW, y0, innerH, 0.16, '#475569', [
            { uCenter: elevUZ, width: 1.85, yBottom: 0, yTop: 2.45, glass: false }
        ]);
        B.addBox(elevUX + eHW + 0.10, y0 + 2.62, elevUZ, 0.06, 0.18, 1.0, '#38bdf8', false);
        B.addLightPanel(elevUX, y0 + innerH - 0.04, elevUZ, 1.2, 1.2);

        // Walkable 2-Flight Concrete Stairwell (tucked cleanly in far-right corner)
        B.addWallX(swX0 - 0.08, swX1 + 0.08, swZ0, y0, innerH, 0.18, '#64748b', []);
        B.addWallX(swX0 - 0.08, swX1 + 0.08, swZ1, y0, innerH, 0.18, '#64748b', []);
        B.addWallZ(swZ0, swZ1, swX1, y0, innerH, 0.18, '#64748b', []);
        B.addWallZ(swZ0, swZ1, swX0, y0, innerH, 0.18, '#64748b', [
            { uCenter: (swLandZ + swZ1) * 0.5, width: 1.35, yBottom: 0, yTop: 2.35, glass: false }
        ]);
        B.addDoor({
            ux: swX0, y0, uz: (swLandZ + swZ1) * 0.5, width: 1.35, height: 2.35, wallThick: 0.18, alongX: false,
            label: `Stairwell (Floor ${fl + 1})`, isFireExit: true
        });
        if (!isTop) {
            const yMid = y0 + fH * 0.5;
            B.addFloorSlab(swCX, yMid, (swZ0 + swMidZ) * 0.5, (swX1 - swX0) - 0.18, swMidZ - swZ0, 'concrete', 0.18, true);
            B.addStaircaseZ(swCX + 0.85, swLandZ, swMidZ, y0, yMid, 1.50, '#94a3b8', -1);
            B.addStaircaseZ(swCX - 0.85, swMidZ, swLandZ, yMid, y0 + fH, 1.50, '#94a3b8', 1);
        } else {
            B.addBox(swCX + 0.85, y0, swLandZ + 0.05, 1.60, 0.96, 0.08, '#334155', true, true);
        }

        // Central Residential Corridor Lights
        B.addLightPanel(0, y0 + innerH - 0.04, lobbyZ + 3.2, 2.2, 1.4);
        for (let ui = 0; ui < unitCountSide; ui++) {
            B.addLightPanel(0, y0 + innerH - 0.04, unitStartZ + (ui + 0.5) * unitLen, 1.2, 2.2);
        }

        // Full Walled Multi-Room 1-Bedroom Apartment Suites along BOTH sides (`side = -1, +1`)
        for (const side of [-1, 1]) {
            const wallUX = side * corrHW;
            const outerUX = side * (hw - extT);
            const uMinX = Math.min(wallUX, outerUX);
            const uMaxX = Math.max(wallUX, outerUX);
            const uW = uMaxX - uMinX;
            const uMidX = (uMinX + uMaxX) * 0.5;
            const uxAt = (distFromCorr) => wallUX + side * distFromCorr;

            const corrOps = [];
            for (let ui = 0; ui < unitCountSide; ui++) {
                const z0 = unitStartZ + ui * unitLen;
                corrOps.push({ uCenter: z0 + 2.2, width: 1.20, yBottom: 0, yTop: 2.30, glass: false });
            }
            B.addWallZ(unitStartZ, unitEndZ, wallUX, y0, innerH, 0.18, corrCol, corrOps);
            B.addWallX(uMinX, uMaxX, unitEndZ, y0, innerH, 0.18, corrCol, []);

            for (let ui = 0; ui < unitCountSide; ui++) {
                const z0 = unitStartZ + ui * unitLen;
                const z1 = z0 + unitLen;
                if (ui > 0) {
                    B.addWallX(uMinX, uMaxX, z0, y0, innerH, 0.16, corrCol, []);
                }

                const unitNum = (fl + 1) * 100 + ui * 2 + (side > 0 ? 1 : 2);
                const unitId = `apt_${unitNum}`;
                const isStarter = isStarterApartmentUnit(bldg, unitId);

                // Corridor Apartment Entrance Door
                B.addDoor({
                    ux: wallUX, y0, uz: z0 + 2.2, width: 1.20, height: 2.30, wallThick: 0.18, alongX: false,
                    label: `Apt ${unitNum}`,
                    color: isStarter ? '#0ea5e9' : '#6b4c32',
                    accessTag: 'apt_unit',
                    unitId,
                    unitNum
                });

                // Warm Hardwood Flooring across Living, Entry & Bedroom
                B.addFloorSlab(uMidX, y0 + 0.015, (z0 + z1) * 0.5, uW - 0.18, unitLen - 0.18, 'wood', 0.018, false);

                // Unit LumaStat mounted cleanly beside the entry door
                B.addLumaStat({
                    zoneId: unitId,
                    label: `Apt ${unitNum}`,
                    ux: uxAt(0.14),
                    y0,
                    uz: z0 + 1.15,
                    faceDir: side > 0 ? '+x' : '-x',
                    roomBounds: { ux0: uMinX, ux1: uMaxX, uz0: z0, uz1: z1, y0: y0 - 0.1, y1: y0 + fH - 0.1 }
                });

                const uSofaCol = SOFA_COLORS[(unitNum + bldg.seed) % SOFA_COLORS.length];
                const uBedCol = BED_COLORS[(unitNum + bldg.seed) % BED_COLORS.length];
                const uRugCol = RUG_COLORS[(unitNum + bldg.seed) % RUG_COLORS.length];

                // ---------- INTERIOR ROOM BOUNDARIES ----------
                const dBath = Math.min(2.90, Math.max(2.35, uW * 0.39));
                const bathEdgeUX = uxAt(dBath);
                const bMinX = Math.min(wallUX, bathEdgeUX);
                const bMaxX = Math.max(wallUX, bathEdgeUX);
                const zBath0 = z0 + bathOffsetZ0;
                const zBath1 = z0 + bathOffsetZ1;
                const bathMidX = (bMinX + bMaxX) * 0.5;
                const bathMidZ = (zBath0 + zBath1) * 0.5;

                // 1. WALLED PRIVATE RESTROOM / BATHROOM (`wallUX .. bathEdgeUX`, `zBath0 .. zBath1`)
                B.addFloorSlab(bathMidX, y0 + 0.022, bathMidZ, (bMaxX - bMinX) - 0.16, (zBath1 - zBath0) - 0.16, 'tile', 0.018, false);
                B.addWallX(bMinX + 0.09, bMaxX, zBath0, y0, innerH, 0.16, roomWallCol, [
                    { uCenter: bathMidX, width: 1.02, yBottom: 0, yTop: 2.22, glass: false }
                ]);
                B.addWallZ(zBath0, zBath1, bathEdgeUX, y0, innerH, 0.16, roomWallCol, []);
                B.addDoor({
                    ux: bathMidX, y0, uz: zBath0, width: 1.02, height: 2.22, wallThick: 0.16, alongX: true,
                    label: 'Bathroom Door', color: '#cbd5e1'
                });
                B.addBathroomRoom({
                    x0: bMinX + 0.14,
                    x1: bMaxX - 0.14,
                    z0: zBath0 + 0.14,
                    z1: zBath1 - 0.14,
                    y0: y0 + 0.02,
                    doorWall: 'z0'
                });
                B.addLightPanel(bathMidX, y0 + innerH - 0.04, bathMidZ, 0.9, 0.9, false, unitId);

                // 2. FULL-WIDTH BEDROOM PARTITION WALL (`z = zBath1`) & INTERACTIVE BEDROOM DOOR
                const remW = uW - dBath;
                const bedDoorUX = uxAt(dBath + remW * 0.36);
                B.addWallX(uMinX + 0.09, uMaxX - 0.09, zBath1, y0, innerH, 0.16, roomWallCol, [
                    { uCenter: bedDoorUX, width: 1.12, yBottom: 0, yTop: 2.25, glass: false }
                ]);
                B.addDoor({
                    ux: bedDoorUX, y0, uz: zBath1, width: 1.12, height: 2.25, wallThick: 0.16, alongX: true,
                    label: 'Bedroom Door', color: '#9c7a54'
                });

                // 3. TILED KITCHEN & DINING NOOK (`z = z0 .. z0 + 4.0`, outer window half)
                const kStartD = Math.min(2.85, uW * 0.38);
                const kMinX = Math.min(uxAt(kStartD), outerUX);
                const kMaxX = Math.max(uxAt(kStartD), outerUX);
                const kMidX = (kMinX + kMaxX) * 0.5;
                const kW = kMaxX - kMinX;
                const zKitchenEnd = z0 + Math.min(3.95, bathOffsetZ0 - 0.40);

                B.addFloorSlab(kMidX, y0 + 0.022, (z0 + zKitchenEnd) * 0.5, kW - 0.14, (zKitchenEnd - z0) - 0.14, 'tile', 0.018, false);
                B.addKitchenSet(kMidX, y0 + 0.02, z0 + 0.72, Math.min(3.4, kW - 0.65), -1);
                B.addTableAndChairs(uxAt(uW - 1.75), y0 + 0.02, z0 + 2.65, 1.35, 0.90, 2);

                // Half-height Kitchen Counter Divider separating Kitchen/Dining cleanly from Living Room
                const divW = Math.min(2.6, kW * 0.58);
                const divUX = uxAt(uW - divW * 0.5 - 0.18);
                B.addBox(divUX, y0 + 0.02, zKitchenEnd, divW, 1.05, 0.24, roomWallCol, true);
                B.addBox(divUX, y0 + 1.07, zKitchenEnd, divW + 0.06, 0.06, 0.36, '#8c6239', false);

                // Compact Entry Closet Shelf tucked well clear of the entry door (1 personal box max; NO hoverbikes)
                const closetUX = uxAt(1.30);
                const closetUZ = z0 + 0.48;
                B.addBox(closetUX, y0 + 0.02, closetUZ, 1.04, 0.08, 0.72, '#6b4c32', true);
                B.addBox(closetUX, y0 + 1.45, closetUZ - 0.22, 1.04, 0.06, 0.28, '#8c6239', false);
                if (isStarter) {
                    starterClosetSpecs.push({
                        unitId,
                        unitNum,
                        storageKey: `${bKey}|${unitId}`,
                        ux: closetUX,
                        uz: closetUZ,
                        y0: y0 + 0.10,
                        roomBounds: toLocalRoomBounds(B, {
                            ux0: uMinX + 0.12,
                            ux1: uMaxX - 0.12,
                            uz0: z0 + 0.08,
                            uz1: z1 - 0.08,
                            y0: y0 - 0.2,
                            y1: y0 + fH - 0.2
                        })
                    });
                }

                // 4. SUNLIT LIVING ROOM (`bathEdgeUX .. outerUX`, `zKitchenEnd .. zBath1`)
                const livMidUX = uxAt(dBath + remW * 0.54);
                const livMidZ = (zKitchenEnd + zBath1) * 0.5;
                B.addRug(livMidUX, y0 + 0.02, livMidZ, Math.min(2.6, remW - 1.3), Math.min(2.5, (zBath1 - zKitchenEnd) - 1.4), uRugCol);
                B.addSofa(uxAt(uW - 1.05), y0 + 0.02, livMidZ, side > 0 ? '-x' : '+x', uSofaCol, 2.05);
                B.addBox(livMidUX, y0 + 0.02, livMidZ, 0.72, 0.40, 1.15, '#7c5838', true);

                // Media Console & Flat-Screen TV on the Living-Room side of the Bathroom Partition Wall
                B.addBox(uxAt(dBath + 0.34), y0 + 0.02, bathMidZ, 0.44, 0.56, 1.65, '#334155', true);
                B.addBox(uxAt(dBath + 0.16), y0 + 1.05, bathMidZ, 0.06, 0.84, 1.45, '#0f172a', false);
                B.addPlant(uxAt(uW - 0.72), y0 + 0.02, zBath1 - 0.72);
                B.addLightPanel(livMidUX, y0 + innerH - 0.04, livMidZ, 1.3, 1.5, false, unitId);
                B.addLightPanel(kMidX, y0 + innerH - 0.04, z0 + 1.9, 1.2, 1.1, false, unitId);

                // 5. PRIVATE WALLED BEDROOM (`wallUX .. outerUX`, `zBath1 .. z1`)
                const bedMidZ = (zBath1 + z1) * 0.5;
                addResidentialBed(B, uxAt(uW - 1.95), y0 + 0.02, z1 - 1.35, '+z', uBedCol);
                B.addRug(uxAt(uW - 1.95), y0 + 0.02, Math.max(zBath1 + 1.15, z1 - 2.35), 2.3, 1.6, uRugCol);
                B.addBox(uxAt(uW - 0.72), y0 + 0.02, z1 - 0.65, 0.52, 0.54, 0.52, '#6b4c32', true);
                B.addBox(uxAt(1.35), y0 + 0.02, zBath1 + 0.46, 1.55, 0.92, 0.52, '#6b4c32', true);
                B.addOfficeDesk(uxAt(1.45), y0 + 0.02, z1 - 1.35, 1);
                B.addLightPanel(uMidX, y0 + innerH - 0.04, bedMidZ, 1.4, 1.4, false, unitId);
            }
        }
    }

    // Solid Roof Deck
    B.addFloorSlab(0, yBase + floors * fH, 0, bldg.w, bldg.d, '#475569', roofT, true);

    const compiled = B.buildGroup();
    const [elX, elZ] = B.toLocal(elevUX, elevUZ);
    const floorLabels = Array.from({ length: floors }, (_, fl) =>
        fl === 0 ? 'Floor 1 • Lobby' : `Floor ${fl + 1}`
    );
    const aptElevator = {
        lx: elX,
        lz: elZ,
        ux: elevUX,
        uz: elevUZ,
        halfW: 1.32,
        halfD: 1.32,
        maxFloor: floors - 1,
        floorH: fH,
        baseY: yBase,
        floorLabels
    };
    if (bldg._blueprintMode) {
        return {
            compiled,
            elevator: aptElevator,
            elevators: [aptElevator],
            stairwell: null,
            mirror,
            activeFloor
        };
    }
    const interactables = [];
    const onUnload = [];

    // Wire the Starter Apartment's compact 1-Box Entry Closet Shelf (strictly room-bounded & door-safe)
    for (let i = 0; i < starterClosetSpecs.length; i++) {
        const sp = starterClosetSpecs[i];
        const boxAnchor = new THREE.Group();
        compiled.grp.add(boxAnchor);

        const closetTarget = {
            kind: 'apartment',
            storageKey: sp.storageKey,
            label: `Apt ${sp.unitNum} Entry Closet`,
            subtitle: 'Compact Apartment Shelf — 1 Personal Box Max (No Hoverbikes)'
        };
        const closetZone = {
            B,
            ux0: sp.ux - 0.35,
            ux1: sp.ux + 0.35,
            uz0: sp.uz - 0.25,
            uz1: sp.uz + 0.25,
            y0: sp.y0
        };
        const syncCloset = () => {
            if (hasApartmentUnitAccess(bKey, sp.unitId)) {
                syncStorageBoxesInGroup(boxAnchor, closetTarget, closetZone);
            } else {
                while (boxAnchor.children.length) boxAnchor.remove(boxAnchor.children[0]);
            }
        };
        syncCloset();
        onUnload.push(registerOwnershipListener(syncCloset));

        const closetInteract = createShopInteractable({
            B,
            grp: compiled.grp,
            ux: sp.ux,
            y0: sp.y0 - 0.10,
            uz: sp.uz,
            label: `Apt ${sp.unitNum} Entry Closet`,
            prompt: `[E] / [Tab]+Click: Apt ${sp.unitNum} Entry Closet (1 Personal Box Max)`,
            radius: 1.55,
            maxClickDist: 5.5,
            hitSize: [1.05, 1.5, 0.78],
            hitOffsetY: 0.78,
            canInteract: () => hasApartmentUnitAccess(bKey, sp.unitId),
            onInteract: () => openStorageTransferUI(closetTarget)
        });
        closetInteract.roomBounds = sp.roomBounds;
        interactables.push(closetInteract);
    }

    return {
        compiled,
        elevator: aptElevator,
        stairwell: null,
        mirror,
        activeFloor,
        interactables,
        onUnload
    };
}