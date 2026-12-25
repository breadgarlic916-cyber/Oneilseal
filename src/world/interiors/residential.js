/**
 * Procedural Residential Interiors:
 *  - Houses (1-2 stories): Raised foundation floor, attached walk-in garage with overhead door,
 *    motorized privacy shutters, and House LumaStat controllers. Exterior entrances & garage doors
 *    carry `accessTag: 'house_door'` (locked until purchased in future progression).
 *  - Apartments (3-6 stories): Public lobby, elevator, stairwell, and hallway with private unit
 *    doors tagged `accessTag: 'apt_unit'` (only the player's assigned starter apartment or owned
 *    units unlock; your assigned apartment door displays a glowing emerald-cyan home plaque).
 */

import { mulberry } from '../../math.js';
import {
    createInteriorBuilder,
    WALL_PALETTES,
    SOFA_COLORS,
    RUG_COLORS,
    BED_COLORS
} from './builder.js';
import { isStarterApartmentUnit } from '../ownership.js';

/* ============================================================================
 * ARCHETYPE 1: RESIDENTIAL HOUSE (1 or 2 Stories)
 * ============================================================================ */
export function buildHouseInterior(bldg) {
    const rnd = mulberry(bldg.seed * 17 + 101);
    // Align canonical +X directly with the attached garage side so exterior & interior match 1:1!
    const mirror = bldg.garage ? bldg.garage.side : (rnd() < 0.5 ? 1 : -1);
    const B = createInteriorBuilder(bldg, mirror);
    const pal = WALL_PALETTES[Math.floor(rnd() * WALL_PALETTES.length)];
    const wallCol = pal[0];
    const accentCol = pal[1];
    const extCol = bldg.col;
    const sofaCol = SOFA_COLORS[Math.floor(rnd() * SOFA_COLORS.length)];
    const rugCol = RUG_COLORS[Math.floor(rnd() * RUG_COLORS.length)];
    const bedCol = BED_COLORS[Math.floor(rnd() * BED_COLORS.length)];

    const hw = bldg.w / 2;
    const hd = bldg.d / 2;
    const extT = 0.24;
    const inX0 = -hw + extT;
    const inX1 = hw - extT;
    const inZ0 = -hd + extT;
    const inZ1 = hd - extT;
    const inW = bldg.w - extT * 2;
    const inD = bldg.d - extT * 2;

    const floors = bldg.floors; // 1 or 2
    const yG = 0.26;            // 16 cm above the 0.10 m city grass decal so grass NEVER shows through
    const fH = (bldg.h - 0.08 - yG) / floors;
    const slabT = 0.22;
    const ceilT = 0.20;
    const gWallH = floors === 1 ? fH - ceilT : fH - slabT;
    const uWallH = fH - ceilT;
    const hasGarage = Boolean(bldg.garage);
    const garDoorZ = hd - 1.15;

    // Solid ground hardwood floor with deep foundation extending below terrain
    B.addFloorSlab(0, yG, 0, bldg.w, bldg.d, 'wood', 0.42, true);

    // Front Porch (clean two-step transition: ground 0.0 -> porch 0.15 -> house 0.26)
    const porchW = Math.min(bldg.w * 0.64, 5.1);
    B.addFloorSlab(0, 0.15, hd + 1.15, porchW, 2.2, '#94a3b8', 0.28, true);
    B.addBox(0, 2.75, hd + 1.15, porchW + 0.2, 0.22, 2.35, bldg.roofCol || '#6b4a3d', true);
    const px = Math.min(porchW * 0.46, 2.3);
    B.addBox(-px, 0.15, hd + 2.05, 0.18, 2.60, 0.18, '#f8fafc', true);
    B.addBox(px, 0.15, hd + 2.05, 0.18, 2.60, 0.18, '#f8fafc', true);

    // Exterior perimeter walls — all house windows have motorized privacy shutters
    for (let fl = 0; fl < floors; fl++) {
        const y0 = yG + fl * fH;
        const frontOps = fl === 0
            ? [
                { uCenter: 0, width: 1.5, yBottom: 0, yTop: 2.35, glass: false },
                { uCenter: -hw * 0.60, width: Math.min(1.85, hw * 0.42), yBottom: 0.9, yTop: 2.25, glass: true, shutterZone: 'house', shutterLabel: 'House Shutters' },
                { uCenter: hw * 0.60, width: Math.min(1.85, hw * 0.42), yBottom: 0.9, yTop: 2.25, glass: true, shutterZone: 'house', shutterLabel: 'House Shutters' }
            ]
            : [
                { uCenter: -hw * 0.50, width: 1.8, yBottom: 0.9, yTop: 2.2, glass: true, shutterZone: 'house', shutterLabel: 'House Shutters' },
                { uCenter: hw * 0.50, width: 1.8, yBottom: 0.9, yTop: 2.2, glass: true, shutterZone: 'house', shutterLabel: 'House Shutters' }
            ];
        const backOps = fl === 0
            ? [
                { uCenter: 0, width: 1.65, yBottom: 0, yTop: 2.35, glass: false },
                { uCenter: -hw * 0.58, width: 1.65, yBottom: 1.0, yTop: 2.2, glass: true, shutterZone: 'house', shutterLabel: 'House Shutters' },
                { uCenter: hw * 0.58, width: 1.65, yBottom: 1.0, yTop: 2.2, glass: true, shutterZone: 'house', shutterLabel: 'House Shutters' }
            ]
            : [
                { uCenter: -hw * 0.50, width: 1.65, yBottom: 0.9, yTop: 2.2, glass: true, shutterZone: 'house', shutterLabel: 'House Shutters' },
                { uCenter: hw * 0.50, width: 1.65, yBottom: 0.9, yTop: 2.2, glass: true, shutterZone: 'house', shutterLabel: 'House Shutters' }
            ];
        const leftOps = [
            { uCenter: -hd * 0.44, width: 1.8, yBottom: 0.95, yTop: 2.2, glass: true, shutterZone: 'house', shutterLabel: 'House Shutters' },
            { uCenter: hd * 0.44, width: 1.8, yBottom: 0.95, yTop: 2.2, glass: true, shutterZone: 'house', shutterLabel: 'House Shutters' }
        ];
        const rightOps = (fl === 0 && hasGarage)
            ? [
                { uCenter: -hd * 0.44, width: 1.8, yBottom: 0.95, yTop: 2.2, glass: true, shutterZone: 'house', shutterLabel: 'House Shutters' },
                { uCenter: garDoorZ, width: 1.15, yBottom: 0, yTop: 2.30, glass: false }
            ]
            : leftOps;

        B.addWallX(-hw, hw, hd - 0.12, y0, fH, extT, extCol, frontOps);
        B.addWallX(-hw, hw, -hd + 0.12, y0, fH, extT, extCol, backOps);
        B.addWallZ(inZ0, inZ1, -hw + 0.12, y0, fH, extT, extCol, leftOps);
        B.addWallZ(inZ0, inZ1, hw - 0.12, y0, fH, extT, extCol, rightOps);
    }

    // Front Door & Back Patio Door (locked until player owns this house)
    B.addDoor({
        ux: 0, y0: yG, uz: hd - 0.12, width: 1.5, height: 2.35, wallThick: extT, alongX: true,
        label: 'Front Door', color: '#7c3f2a', isExterior: true, accessTag: 'house_door'
    });
    B.addDoor({
        ux: 0, y0: yG, uz: -hd + 0.12, width: 1.65, height: 2.35, wallThick: extT, alongX: true,
        label: 'Back Patio Door', color: '#64748b', isSliding: true, isExterior: true,
        shutterZone: 'house', accessTag: 'house_door'
    });

    // ---------- WALK-IN ATTACHED GARAGE (+X Wing) ----------
    if (hasGarage) {
        const gW = bldg.garage.w || 3.70;
        const gD = bldg.garage.d || 6.50;
        const gH = bldg.garage.h || 3.15;
        const gFrontZ = hd + (bldg.garage.frontProud || 0.30);
        const gBackZ = gFrontZ - gD;
        const gMidX = hw + gW * 0.5;
        const gMidZ = (gBackZ + gFrontZ) * 0.5;
        const gFloorY = 0.22;
        const gWallH = gH - gFloorY;

        B.addFloorSlab(gMidX, gFloorY, gMidZ, gW, gD, 'concrete', 0.38, true);
        B.addFloorSlab(gMidX, gH, gMidZ, gW, gD, '#cbd5e1', 0.20, true);
        B.addBox(gMidX + 0.04, gH, gMidZ, gW + 0.16, 0.24, gD + 0.24, bldg.roofCol || '#6b4a3d', true);

        B.addWallX(hw, hw + gW, gFrontZ - 0.12, gFloorY, gWallH, 0.24, extCol, [
            { uCenter: gMidX, width: 3.0, yBottom: 0, yTop: 2.36, glass: false }
        ]);
        B.addWallX(hw, hw + gW, gBackZ + 0.12, gFloorY, gWallH, 0.24, extCol, []);
        B.addWallZ(gBackZ + 0.24, gFrontZ - 0.24, hw + gW - 0.12, gFloorY, gWallH, 0.24, extCol, [
            { uCenter: gMidZ, width: 1.8, yBottom: 1.55, yTop: 2.25, glass: true }
        ]);

        // Overhead Garage Door & Interior Garage Access Door (locked until player owns this house)
        B.addDoor({
            ux: gMidX, y0: gFloorY, uz: gFrontZ - 0.12, width: 3.0, height: 2.36, wallThick: 0.24, alongX: true,
            label: 'Garage Door', color: '#e2e8f0', isOverhead: true, isExterior: true, accessTag: 'house_door'
        });
        B.addDoor({
            ux: hw - 0.12, y0: yG, uz: garDoorZ, width: 1.15, height: 2.30, wallThick: extT, alongX: false,
            label: 'Garage Access Door', color: '#cbd5e1', accessTag: 'house_door'
        });

        B.addBox(gMidX, gFloorY, gBackZ + 0.56, gW - 0.72, 0.88, 0.68, '#64748b', true);
        B.addBox(gMidX, gFloorY + 0.88, gBackZ + 0.56, gW - 0.66, 0.07, 0.72, '#8c6239', false);
        B.addBox(hw + 0.34, gFloorY, gBackZ + 1.85, 0.52, 1.85, 1.35, '#475569', true, true);
        B.addBox(hw + gW - 0.30, gFloorY + 1.15, gMidZ + 0.9, 0.14, 0.48, 0.34, '#1e293b', false, true);
        B.addBox(hw + gW - 0.38, gFloorY + 1.28, gMidZ + 0.9, 0.04, 0.24, 0.10, '#38bdf8', false);
        B.addLightPanel(gMidX, gH - 0.22, gMidZ, 0.75, 2.2, false, 'house');
    }

    // ---------- GROUND FLOOR LAYOUT ----------
    const splitZ = -0.4;
    const houseBounds = {
        ux0: inX0,
        ux1: hasGarage ? hw + (bldg.garage.w || 3.70) : inX1,
        uz0: inZ0,
        uz1: inZ1,
        y0: yG - 0.2,
        y1: yG + floors * fH
    };
    const leftDivX = -Math.min(1.35, hw * 0.28);
    B.addWallX(inX0, leftDivX, splitZ, yG, gWallH, 0.18, wallCol, []);

    B.addLumaStat({
        zoneId: 'house',
        label: 'House Lighting',
        ux: leftDivX - 0.65,
        y0: yG,
        uz: splitZ + 0.11,
        faceDir: '+z',
        roomBounds: houseBounds
    });

    const livX = (inX0 + leftDivX) / 2;
    const livZ = (splitZ + inZ1) / 2;
    B.addRug(livX, yG, livZ, Math.min(2.4, (leftDivX - inX0) - 0.5), Math.min(3.0, (hd - splitZ) * 0.48), rugCol);
    B.addTVStand(-hw + 0.50, yG, livZ, '-x', 1.65);
    B.addSofa(livX + 0.58, yG, livZ, '-x', sofaCol, 2.0);
    B.addBox(livX - 0.12, yG, livZ, 0.58, 0.40, 1.05, '#7c5838', true);
    B.addPlant(-hw + 0.72, yG, hd - 0.85);
    B.addLightPanel(livX, yG + gWallH - 0.04, livZ, 1.1, 1.1, false, 'house');

    const kitW = Math.min(2.65, (leftDivX - inX0) - 0.25);
    const kitCX = -hw + 0.34 + kitW / 2;
    const kitX0 = inX0 + 0.02;
    const kitX1 = leftDivX;
    const kitZ0 = inZ0 + 0.02;
    const kitZ1 = splitZ - 0.10;
    B.addFloorSlab((kitX0 + kitX1) / 2, yG + 0.02, (kitZ0 + kitZ1) / 2, kitX1 - kitX0, kitZ1 - kitZ0, 'tile', 0.018, false);
    B.addKitchenSet(kitCX, yG, -hd + 0.64, kitW, -1);
    B.addTableAndChairs(livX, yG, (-hd + splitZ) / 2 + 1.15, 1.35, 0.85, 2);
    B.addLightPanel(livX, yG + gWallH - 0.04, (-hd + splitZ) / 2, 1.1, 1.0, false, 'house');

    const rxWall = Math.min(1.25, hw * 0.26);
    const rightCX = (rxWall + inX1) / 2;

    if (floors === 1) {
        B.addTableAndChairs(rightCX, yG, Math.min(livZ, garDoorZ - 2.0), 1.45, 0.90, 2);
        B.addLightPanel(rightCX, yG + gWallH - 0.04, livZ, 1.0, 1.0, false, 'house');

        const bathSplit = -hd + 3.1;
        B.addWallZ(inZ0, splitZ + 0.8, rxWall, yG, gWallH, 0.18, wallCol, [
            { uCenter: (bathSplit + splitZ + 0.8) / 2, width: 1.20, yBottom: 0, yTop: 2.35, glass: false },
            { uCenter: (inZ0 + bathSplit) / 2, width: 1.10, yBottom: 0, yTop: 2.35, glass: false }
        ]);
        B.addWallX(rxWall + 0.09, inX1, splitZ + 0.8, yG, gWallH, 0.18, wallCol, []);
        B.addWallX(rxWall + 0.09, inX1, bathSplit, yG, gWallH, 0.18, accentCol, []);
        B.addDoor({ ux: rxWall, y0: yG, uz: (bathSplit + splitZ + 0.8) / 2, width: 1.20, height: 2.35, wallThick: 0.18, alongX: false, label: 'Bedroom Door' });
        B.addDoor({ ux: rxWall, y0: yG, uz: (inZ0 + bathSplit) / 2, width: 1.10, height: 2.35, wallThick: 0.18, alongX: false, label: 'Bathroom Door', color: '#cbd5e1' });

        const bedZ = (bathSplit + splitZ + 0.8) / 2;
        B.addBed(inX1 - 1.12, yG, bedZ, false, bedCol, '+x');
        B.addBox(rightCX - 0.2, yG, splitZ + 0.42, 1.2, 1.85, 0.52, '#6b4c32', true);
        B.addLightPanel(rightCX, yG + gWallH - 0.04, bedZ, 1.0, 1.0, false, 'house');

        B.addBathroomRoom({
            x0: rxWall + 0.10, x1: inX1,
            z0: inZ0, z1: bathSplit - 0.10,
            y0: yG, doorWall: 'x0'
        });
        B.addLightPanel(rightCX, yG + gWallH - 0.04, (-hd + bathSplit) / 2, 0.85, 0.85, false, 'house');
    } else {
        const stairW = 1.42;
        const stairX = inX1 - stairW / 2 - 0.06;
        const stairZ0 = 0.0;
        const stairZ1 = hd - 2.35;
        B.addStaircaseZ(stairX, stairZ0, stairZ1, yG, yG + fH, stairW, '#7c5c3e', -1);

        const studyTopZ = -2.2;
        const studyZ = (inZ0 + studyTopZ) / 2;
        const studyDoorZ = studyTopZ - 1.35;
        B.addWallZ(inZ0, studyTopZ, rxWall, yG, gWallH, 0.18, wallCol, [
            { uCenter: studyDoorZ, width: 1.20, yBottom: 0, yTop: 2.35, glass: false }
        ]);
        B.addWallX(rxWall + 0.09, inX1, studyTopZ, yG, gWallH, 0.18, wallCol, []);
        B.addDoor({ ux: rxWall, y0: yG, uz: studyDoorZ, width: 1.20, height: 2.35, wallThick: 0.18, alongX: false, label: 'Study Door' });
        B.addRug(rightCX, yG, studyZ + 0.25, Math.min(2.0, (inX1 - rxWall) - 0.8), Math.min(2.4, (studyTopZ - inZ0) - 2.1), rugCol);
        B.addOfficeDesk(rightCX + 0.05, yG, inZ0 + 0.48, 1);
        B.addBox(inX1 - 0.78, yG, studyTopZ - 0.36, 1.25, 2.0, 0.46, '#6b4c32', true);
        B.addLightPanel(rightCX, yG + gWallH - 0.04, studyZ, 1.0, 1.0, false, 'house');

        const y2 = yG + fH;
        const holeLeft = stairX - stairW / 2 - 0.14;
        B.addFloorSlab((inX0 + holeLeft) / 2, y2, 0, holeLeft - inX0, inD, 'wood', slabT, true);
        B.addFloorSlab((holeLeft + inX1) / 2, y2, (inZ0 + stairZ0) / 2, inX1 - holeLeft, stairZ0 - inZ0, 'wood', slabT, true);
        B.addFloorSlab((holeLeft + inX1) / 2, y2, (stairZ1 + inZ1) / 2, inX1 - holeLeft, inZ1 - stairZ1, 'wood', slabT, true);
        B.addBox(holeLeft - 0.06, y2, (stairZ0 + stairZ1) / 2, 0.09, 0.95, stairZ1 - stairZ0, '#6b4c32', true);
        B.addBox((holeLeft + inX1) / 2, y2, stairZ0 - 0.05, inX1 - holeLeft, 0.95, 0.09, '#6b4c32', true);

        const upHallX = -0.80;
        const mbZ = (splitZ + inZ1) / 2;
        const b2Z = (inZ0 + splitZ) / 2;
        B.addWallZ(inZ0, inZ1, upHallX, y2, uWallH, 0.18, wallCol, [
            { uCenter: mbZ, width: 1.20, yBottom: 0, yTop: 2.35, glass: false },
            { uCenter: b2Z, width: 1.20, yBottom: 0, yTop: 2.35, glass: false }
        ]);
        B.addWallX(inX0, upHallX - 0.09, splitZ, y2, uWallH, 0.18, accentCol, []);
        B.addDoor({ ux: upHallX, y0: y2, uz: mbZ, width: 1.20, height: 2.35, wallThick: 0.18, alongX: false, label: 'Master Bedroom' });
        B.addDoor({ ux: upHallX, y0: y2, uz: b2Z, width: 1.20, height: 2.35, wallThick: 0.18, alongX: false, label: 'Guest Bedroom' });

        B.addLumaStat({
            zoneId: 'house',
            label: 'House Lighting',
            ux: upHallX + 0.11,
            y0: y2,
            uz: splitZ,
            faceDir: '+x',
            roomBounds: houseBounds
        });

        const leftCX = (inX0 + upHallX) / 2;
        B.addRug(leftCX, y2, mbZ, 2.2, 2.2, rugCol);
        B.addBed(inX0 + 1.12, y2, mbZ, true, bedCol, '-x');
        B.addBox(leftCX, y2, hd - 0.56, 1.3, 1.85, 0.52, '#6b4c32', true);
        B.addLightPanel(leftCX, y2 + uWallH - 0.04, mbZ, 1.1, 1.1, false, 'house');

        B.addBed(inX0 + 1.12, y2, b2Z - 0.45, false, BED_COLORS[(bldg.seed + 2) % BED_COLORS.length], '-x');
        B.addOfficeDesk(leftCX + 0.15, y2, splitZ - 0.72, -1);
        B.addLightPanel(leftCX, y2 + uWallH - 0.04, b2Z, 1.0, 1.0, false, 'house');

        const bathX0 = Math.max(upHallX + 1.35, holeLeft - 0.85);
        const bathTopZ = -1.6;
        const bathCX = (bathX0 + inX1) / 2;
        const bathCZ = (inZ0 + bathTopZ) / 2;
        B.addWallZ(inZ0, bathTopZ - 0.09, bathX0, y2, uWallH, 0.18, wallCol, []);
        B.addWallX(bathX0 - 0.09, inX1, bathTopZ, y2, uWallH, 0.18, wallCol, [
            { uCenter: bathCX, width: 1.10, yBottom: 0, yTop: 2.35, glass: false }
        ]);
        B.addDoor({ ux: bathCX, y0: y2, uz: bathTopZ, width: 1.10, height: 2.35, wallThick: 0.18, alongX: true, label: 'Upstairs Bathroom', color: '#cbd5e1' });
        B.addBathroomRoom({
            x0: bathX0 + 0.10, x1: inX1,
            z0: inZ0, z1: bathTopZ - 0.10,
            y0: y2, doorWall: 'z1'
        });
        B.addLightPanel(bathCX, y2 + uWallH - 0.04, bathCZ, 0.9, 0.9, false, 'house');
        B.addLightPanel((upHallX + holeLeft) / 2, y2 + uWallH - 0.04, hd - 1.2, 0.9, 0.9, false, 'house');
    }

    B.addFloorSlab(0, yG + floors * fH, 0, inW, inD, wallCol, ceilT, true);

    return {
        compiled: B.buildGroup(),
        elevator: null,
        stairwell: null,
        mirror,
        activeFloor: 0
    };
}

/* ============================================================================
 * ARCHETYPE 2: APARTMENT BUILDING (Per-Unit Access Locks, Shutters & LumaStats)
 * ============================================================================ */
export function buildApartmentInterior(bldg) {
    const rnd = mulberry(bldg.seed * 31 + 207);
    const mirror = rnd() < 0.5 ? 1 : -1;
    const B = createInteriorBuilder(bldg, mirror);
    const pal = WALL_PALETTES[Math.floor(rnd() * WALL_PALETTES.length)];
    const wallCol = pal[0];
    const extCol = bldg.col;

    const hw = bldg.w / 2;
    const hd = bldg.d / 2;
    const extT = 0.24;
    const inW = bldg.w - extT * 2;
    const inD = bldg.d - extT * 2;
    const fH = bldg.floorH;
    const floors = bldg.floors; // 3..6
    const yBase = 0.28;
    const slabT = 0.24;
    const roofT = 0.28;
    const corrHW = 1.65;

    const lobbyZ = hd - 8.6;
    const elevUX = -corrHW - 1.35;
    const elevUZ = lobbyZ + 2.2;

    const swX0 = corrHW + 0.10;
    const swX1 = corrHW + 3.70;
    const swZ0 = lobbyZ + 0.30;
    const swZ1 = lobbyZ + 6.10;
    const swLandZ = swZ1 - 2.00;
    const swMidZ = swZ0 + 1.55;
    const swDoorZ = swZ1 - 1.05;

    const unitStartZ = -hd + extT;
    const unitEndZ = lobbyZ;
    const unitCountSide = Math.max(2, Math.floor((unitEndZ - unitStartZ) / 10.8));
    const unitLen = (unitEndZ - unitStartZ) / unitCountSide;

    const makeSideOps = (fl, side) => {
        const ops = [];
        for (let u = 0; u < unitCountSide; u++) {
            const z0 = unitStartZ + u * unitLen;
            const z1 = z0 + unitLen;
            const splitZ = z0 + unitLen * 0.56;
            const unitNum = (fl + 1) * 100 + u * 2 + (side > 0 ? 1 : 2);
            const livSpan = (splitZ - 0.8) - (z0 + 1.0);
            if (livSpan >= 1.6) {
                ops.push({
                    uCenter: (z0 + 1.0 + splitZ - 0.8) / 2,
                    width: Math.min(2.6, livSpan - 0.4),
                    yBottom: 0.95, yTop: 2.35, glass: true,
                    shutterZone: `apt_${unitNum}`,
                    shutterLabel: `Apt ${unitNum} Shutters`
                });
            }
            const bedSpan = (z1 - 0.8) - (splitZ + 0.8);
            if (bedSpan >= 1.4) {
                ops.push({
                    uCenter: (splitZ + 0.8 + z1 - 0.8) / 2,
                    width: Math.min(2.2, bedSpan - 0.4),
                    yBottom: 0.95, yTop: 2.35, glass: true,
                    shutterZone: `apt_${unitNum}`,
                    shutterLabel: `Apt ${unitNum} Shutters`
                });
            }
        }
        ops.push({ uCenter: (lobbyZ + 1.5 + hd - 1.2) / 2, width: 2.6, yBottom: 0.95, yTop: 2.35, glass: true });
        return ops;
    };

    B.addBox(0, 3.05, hd + 1.1, 4.6, 0.24, 2.2, '#334155', false, true);

    for (let fl = 0; fl < floors; fl++) {
        const y0 = yBase + fl * fH;
        const isGround = fl === 0;
        const isTop = fl === floors - 1;
        const extWallH = isTop ? fH - roofT : fH;
        const innerH = isTop ? fH - roofT : fH - slabT;

        if (isGround) {
            B.addFloorSlab(0, y0, 0, bldg.w, bldg.d, 'tile', 0.44, true);
        } else {
            B.addFloorSlabWithHole(inW, inD, y0, swX0, swX1, swZ0, swLandZ, 'wood', slabT, true);
            B.addFloorSlab((swX0 + swX1) / 2, y0 + 0.02, (swLandZ + swZ1) / 2, swX1 - swX0, swZ1 - swLandZ, 'concrete', 0.018, false);
        }

        if (!isGround) {
            const catW = bldg.w + 0.4;
            const catD = 2.15;
            const catZ = hd + catD / 2;
            B.addFloorSlab(0, y0, catZ, catW, catD, '#64748b', 0.20, true);
            B.addBox(0, y0 + 0.96, hd + catD - 0.08, catW, 0.09, 0.09, '#334155', true, true);
            B.addBox(0, y0 + 0.48, hd + catD - 0.08, catW, 0.06, 0.06, '#475569', false, true);
            for (let rx = -hw; rx <= hw + 0.01; rx += 3.0) {
                B.addBox(rx, y0, hd + catD - 0.08, 0.09, 1.05, 0.09, '#334155', false, true);
            }
            B.addBox(-hw - 0.12, y0, catZ, 0.09, 1.05, catD, '#334155', true, true);
            B.addBox(hw + 0.12, y0, catZ, 0.09, 1.05, catD, '#334155', true, true);
        }

        const fWinSpan = hw - (corrHW + 1.0) - 0.8;
        const frontOps = [
            { uCenter: 0, width: isGround ? 2.2 : 1.7, yBottom: 0, yTop: 2.4, glass: false }
        ];
        if (fWinSpan >= 1.6) {
            const fw = Math.min(2.6, fWinSpan - 0.5);
            const fcx = (corrHW + 1.2 + hw - 0.8) / 2;
            frontOps.push(
                { uCenter: -fcx, width: fw, yBottom: 0.9, yTop: 2.35, glass: true },
                { uCenter: fcx, width: fw, yBottom: 0.9, yTop: 2.35, glass: true }
            );
        }

        const backOps = [
            { uCenter: 0, width: 1.7, yBottom: 0, yTop: 2.35, glass: false }
        ];
        const rearZoneMin = corrHW + 2.85;
        const rearZoneMax = hw - 0.85;
        if (rearZoneMax - rearZoneMin >= 1.5) {
            const rw = Math.min(2.4, (rearZoneMax - rearZoneMin) - 0.4);
            const rcx = (rearZoneMin + rearZoneMax) / 2;
            const rearLeftUnit = (fl + 1) * 100 + 2;
            const rearRightUnit = (fl + 1) * 100 + 1;
            backOps.push(
                {
                    uCenter: -rcx, width: rw, yBottom: 0.95, yTop: 2.35, glass: true,
                    shutterZone: `apt_${rearLeftUnit}`,
                    shutterLabel: `Apt ${rearLeftUnit} Shutters`
                },
                {
                    uCenter: rcx, width: rw, yBottom: 0.95, yTop: 2.35, glass: true,
                    shutterZone: `apt_${rearRightUnit}`,
                    shutterLabel: `Apt ${rearRightUnit} Shutters`
                }
            );
        }

        B.addWallX(-hw, hw, hd - 0.12, y0, extWallH, extT, extCol, frontOps);
        B.addWallX(-hw, hw, -hd + 0.12, y0, extWallH, extT, extCol, backOps);
        B.addWallZ(-hd + extT, hd - extT, -hw + 0.12, y0, extWallH, extT, extCol, makeSideOps(fl, -1));
        B.addWallZ(-hd + extT, hd - extT, hw - 0.12, y0, extWallH, extT, extCol, makeSideOps(fl, 1));

        if (isGround) {
            B.addDoor({ ux: 0, y0, uz: hd - 0.12, width: 2.2, height: 2.4, wallThick: extT, alongX: true, label: 'Apartment Lobby Door', isSliding: true, isExterior: true });
            B.addDoor({ ux: 0, y0, uz: -hd + 0.12, width: 1.7, height: 2.35, wallThick: extT, alongX: true, label: 'Fire Exit (Rear)', isFireExit: true, isExterior: true });
        } else {
            B.addDoor({ ux: 0, y0, uz: hd - 0.12, width: 1.7, height: 2.4, wallThick: extT, alongX: true, label: `Floor ${fl + 1} Catwalk Door`, color: '#475569' });
            B.addFloorSlab(0, y0, -hd - 1.0, 4.2, 1.9, '#64748b', 0.18, true);
            B.addBox(0, y0 + 0.95, -hd - 1.9, 4.2, 0.09, 0.09, '#334155', true, true);
            B.addBox(-2.05, y0, -hd - 1.0, 0.09, 1.02, 1.9, '#334155', true, true);
            B.addBox(2.05, y0, -hd - 1.0, 0.09, 1.02, 1.9, '#334155', true, true);
            B.addDoor({ ux: 0, y0, uz: -hd + 0.12, width: 1.7, height: 2.35, wallThick: extT, alongX: true, label: 'Rear Balcony', color: '#475569' });
        }

        B.addWallX(-hw + extT, -corrHW, lobbyZ, y0, innerH, 0.20, wallCol, []);
        B.addWallX(corrHW, hw - extT, lobbyZ, y0, innerH, 0.20, wallCol, []);

        B.addWallX(elevUX - 1.35, elevUX + 1.35, elevUZ - 1.35, y0, innerH, 0.20, '#334155', []);
        B.addWallX(elevUX - 1.35, elevUX + 1.35, elevUZ + 1.35, y0, innerH, 0.20, '#334155', []);
        B.addWallZ(elevUZ - 1.25, elevUZ + 1.25, elevUX - 1.25, y0, innerH, 0.20, '#334155', []);
        B.addBox(elevUX + 1.25, y0 + 2.40, elevUZ, 0.24, Math.max(0.2, innerH - 2.40), 2.70, '#cbd5e1', true, true);
        B.addBox(elevUX + 1.25, y0, elevUZ - 1.12, 0.24, 2.40, 0.46, '#cbd5e1', true, true);
        B.addBox(elevUX + 1.25, y0, elevUZ + 1.12, 0.24, 2.40, 0.46, '#cbd5e1', true, true);
        B.addBox(elevUX - 1.10, y0 + 0.95, elevUZ, 0.05, 1.20, 1.90, '#93c5fd', false, true);
        B.addBox(elevUX - 1.06, y0 + 0.92, elevUZ, 0.07, 0.06, 2.15, '#cbd5e1', false, true);
        B.addBox(elevUX + 1.40, y0 + 2.55, elevUZ, 0.06, 0.22, 0.78, '#38bdf8', false);
        B.addLightPanel(elevUX, y0 + innerH - 0.04, elevUZ, 1.2, 1.2);

        B.addWallX(swX0 - 0.20, swX1 + 0.20, swZ0 - 0.10, y0, innerH, 0.20, '#64748b', []);
        B.addWallX(swX0 - 0.20, swX1 + 0.20, swZ1 + 0.10, y0, innerH, 0.20, '#64748b', []);
        B.addWallZ(swZ0, swZ1, swX1 + 0.10, y0, innerH, 0.20, '#64748b', []);
        B.addWallZ(swZ0, swZ1, swX0 - 0.10, y0, innerH, 0.20, '#64748b', [
            { uCenter: swDoorZ, width: 1.35, yBottom: 0, yTop: 2.35, glass: false }
        ]);
        B.addDoor({ ux: swX0 - 0.10, y0, uz: swDoorZ, width: 1.35, height: 2.35, wallThick: 0.20, alongX: false, label: `Stairwell (Floor ${fl + 1})`, isFireExit: true });

        const yMid = y0 + fH * 0.5;
        B.addFloorSlab((swX0 + swX1) / 2, yMid, (swZ0 + swMidZ) / 2, swX1 - swX0, swMidZ - swZ0, 'concrete', 0.20, true);
        B.addStaircaseZ(swX1 - 0.86, swLandZ, swMidZ, y0, yMid, 1.62, '#94a3b8', -1);
        B.addStaircaseZ(swX0 + 0.86, swMidZ, swLandZ, yMid, y0 + fH, 1.62, '#94a3b8', 1);
        B.addLightPanel((swX0 + swX1) / 2, y0 + innerH - 0.04, swZ1 - 1.0, 1.1, 1.1);

        if (isGround) {
            B.addBox(hw - 0.62, y0, hd - 2.3, 0.52, 1.75, 2.4, '#94a3b8', true, true);
            B.addBox(-hw + 0.72, y0, hd - 2.5, 0.7, 0.48, 2.2, '#7c5838', true);
            B.addPlant(corrHW + 1.4, y0, hd - 1.2);
            B.addPlant(-corrHW - 1.4, y0, hd - 1.2);
        }

        for (let cz = -hd + 5; cz <= hd - 5; cz += 9) {
            B.addLightPanel(0, y0 + innerH - 0.04, cz, 0.9, 1.6);
        }

        // Procedural Apartment Units cleanly bounded between -hd + extT and lobbyZ
        for (const side of [-1, 1]) {
            const wallUX = side * corrHW;
            const outerUX = side * (hw - extT);
            const inMinX = side > 0 ? wallUX + 0.09 : outerUX;
            const inMaxX = side > 0 ? outerUX : wallUX - 0.09;
            const uW = inMaxX - inMinX;
            const uCenterX = (inMinX + inMaxX) / 2;
            const corrOpenings = [];

            for (let u = 0; u < unitCountSide; u++) {
                const z0 = unitStartZ + u * unitLen;
                const z1 = z0 + unitLen;
                const doorZ = z0 + 1.45;
                corrOpenings.push({ uCenter: doorZ, width: 1.28, yBottom: 0, yTop: 2.35, glass: false });

                const unitNum = (fl + 1) * 100 + u * 2 + (side > 0 ? 1 : 2);
                const unitZoneId = `apt_${unitNum}`;
                const isHome = isStarterApartmentUnit(bldg, unitZoneId);

                B.addDoor({
                    ux: wallUX, y0, uz: doorZ, width: 1.28, height: 2.35, wallThick: 0.18, alongX: false,
                    label: `Apt ${unitNum}`,
                    color: isHome ? '#1e40af' : '#78513a',
                    accessTag: 'apt_unit',
                    unitId: unitZoneId,
                    unitNum
                });

                // Subtle welcoming cyan/emerald home indicator bar on the hallway side of YOUR apartment door!
                if (isHome) {
                    B.addBox(wallUX - side * 0.15, y0 + 2.46, doorZ, 0.06, 0.16, 0.86, '#34d399', false);
                    B.addBox(wallUX - side * 0.15, y0 + 1.38, doorZ - 0.86, 0.05, 0.24, 0.16, '#38bdf8', false);
                }

                if (u > 0) B.addWallX(inMinX, inMaxX, z0, y0, innerH, 0.18, wallCol, []);

                const uRnd = mulberry(bldg.seed * 97 + unitNum * 13);
                const uSofa = SOFA_COLORS[Math.floor(uRnd() * SOFA_COLORS.length)];
                const uBed = BED_COLORS[Math.floor(uRnd() * BED_COLORS.length)];
                const uRug = RUG_COLORS[Math.floor(uRnd() * RUG_COLORS.length)];

                const splitZ = z0 + unitLen * 0.56;
                const bathSplitX = wallUX + side * 2.65;

                const bathDoorX = (wallUX + bathSplitX) / 2;
                const bedDoorX = bathSplitX + side * 1.15;
                B.addWallX(inMinX, inMaxX, splitZ, y0, innerH, 0.15, pal[1], [
                    { uCenter: bathDoorX, width: 1.05, yBottom: 0, yTop: 2.3, glass: false },
                    { uCenter: bedDoorX, width: 1.20, yBottom: 0, yTop: 2.3, glass: false }
                ]);
                B.addWallZ(splitZ + 0.08, z1 - 0.10, bathSplitX, y0, innerH, 0.15, pal[1], []);

                B.addDoor({ ux: bathDoorX, y0, uz: splitZ, width: 1.05, height: 2.3, wallThick: 0.15, alongX: true, label: 'Bathroom', color: '#cbd5e1' });
                B.addDoor({ ux: bedDoorX, y0, uz: splitZ, width: 1.20, height: 2.3, wallThick: 0.15, alongX: true, label: 'Bedroom', color: '#8b5e3c' });

                const kitLen = Math.min(3.2, uW - 2.2);
                const kitCX = outerUX - side * (kitLen / 2 + 0.35);
                B.addKitchenSet(kitCX, y0, z0 + 0.55, kitLen, -1);

                const livZ = (z0 + 1.3 + splitZ) / 2;
                const tvX = outerUX - side * 0.36;
                const sofaX = outerUX - side * 2.45;
                B.addRug(outerUX - side * 1.65, y0, livZ, 2.4, 2.4, uRug);
                B.addTVStand(tvX, y0, livZ, side > 0 ? '+x' : '-x', 1.65);
                B.addSofa(sofaX, y0, livZ, side > 0 ? '+x' : '-x', uSofa, 2.1);
                B.addBox(outerUX - side * 1.45, y0, livZ, 0.62, 0.40, 1.05, '#7c5838', true);

                B.addBathroomRoom({
                    x0: Math.min(wallUX, bathSplitX) + 0.10,
                    x1: Math.max(wallUX, bathSplitX) - 0.10,
                    z0: splitZ + 0.10,
                    z1: z1 - 0.10,
                    y0,
                    doorWall: 'z0'
                });

                const bedCX = (bathSplitX + outerUX) / 2;
                const bedZ = z1 - 0.12 - 1.08;
                B.addBed(bedCX, y0, bedZ, Math.abs(outerUX - bathSplitX) > 3.2, uBed, '+z');

                B.addLightPanel(uCenterX, y0 + innerH - 0.04, (z0 + splitZ) / 2, 0.95, 0.95, false, unitZoneId);
                B.addLightPanel(bedCX, y0 + innerH - 0.04, (splitZ + z1) / 2, 0.85, 0.85, false, unitZoneId);
                B.addLightPanel((wallUX + bathSplitX) / 2, y0 + innerH - 0.04, (splitZ + z1) / 2, 0.65, 0.65, false, unitZoneId);

                B.addLumaStat({
                    zoneId: unitZoneId,
                    label: `Apt ${unitNum}`,
                    ux: wallUX + side * 0.11,
                    y0,
                    uz: doorZ + 1.25,
                    faceDir: side > 0 ? '+x' : '-x',
                    roomBounds: {
                        ux0: inMinX,
                        ux1: inMaxX,
                        uz0: z0,
                        uz1: z1,
                        y0: y0 - 0.15,
                        y1: y0 + fH - 0.15
                    }
                });
            }

            B.addWallZ(unitStartZ, unitEndZ - 0.10, wallUX, y0, innerH, 0.18, wallCol, corrOpenings);
        }
    }

    const yRoof = yBase + floors * fH;
    B.addFloorSlabWithHole(bldg.w, bldg.d, yRoof, swX0, swX1, swZ0, swLandZ, '#475569', roofT, true);
    B.addWallX(-hw, hw, hd - 0.14, yRoof, 1.15, 0.28, extCol, []);
    B.addWallX(-hw, hw, -hd + 0.14, yRoof, 1.15, 0.28, extCol, []);
    B.addWallZ(-hd + 0.28, hd - 0.28, -hw + 0.14, yRoof, 1.15, 0.28, extCol, []);
    B.addWallZ(-hd + 0.28, hd - 0.28, hw - 0.14, yRoof, 1.15, 0.28, extCol, []);

    B.addWallX(elevUX - 1.45, elevUX + 1.45, elevUZ - 1.45, yRoof, 3.0, 0.22, '#64748b', []);
    B.addWallX(elevUX - 1.45, elevUX + 1.45, elevUZ + 1.45, yRoof, 3.0, 0.22, '#64748b', []);
    B.addWallZ(elevUZ - 1.34, elevUZ + 1.34, elevUX - 1.35, yRoof, 3.0, 0.22, '#64748b', []);
    B.addFloorSlab(elevUX, yRoof + 3.2, elevUZ, 2.9, 3.1, '#334155', 0.20, true);

    B.addWallX(swX0 - 0.21, swX1 + 0.21, swZ0 - 0.10, yRoof, 2.98, 0.22, '#64748b', []);
    B.addWallX(swX0 - 0.21, swX1 + 0.21, swZ1 + 0.10, yRoof, 2.98, 0.22, '#64748b', []);
    B.addWallZ(swZ0, swZ1, swX1 + 0.10, yRoof, 2.98, 0.22, '#64748b', []);
    B.addWallZ(swZ0, swZ1, swX0 - 0.10, yRoof, 2.98, 0.22, '#64748b', [
        { uCenter: swDoorZ, width: 1.35, yBottom: 0, yTop: 2.35, glass: false }
    ]);
    B.addDoor({ ux: swX0 - 0.10, y0: yRoof, uz: swDoorZ, width: 1.35, height: 2.35, wallThick: 0.22, alongX: false, label: 'Roof Access Door', isFireExit: true });
    B.addFloorSlab((swX0 + swX1) / 2, yRoof + 3.2, (swZ0 + swZ1) / 2, (swX1 - swX0) + 0.42, (swZ1 - swZ0) + 0.42, '#334155', 0.22, true);
    B.addBox((swX0 + swX1) / 2 + 0.90, yRoof, swLandZ, (swX1 - swX0) * 0.50, 1.0, 0.10, '#334155', true, true);
    B.addBox(hw * 0.45, yRoof, -hd * 0.35, 3.8, 1.6, 2.6, '#94a3b8', true, true);

    const [elX, elZ] = B.toLocal(elevUX, elevUZ);
    return {
        compiled: B.buildGroup(),
        elevator: { lx: elX, lz: elZ, halfW: 1.3, halfD: 1.4, maxFloor: floors, floorH: fH, baseY: yBase },
        stairwell: null,
        mirror,
        activeFloor: 0
    };
}