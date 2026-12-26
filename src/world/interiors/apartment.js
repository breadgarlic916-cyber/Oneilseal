/**
 * File: src/world/interiors/apartment.js
 * Procedural Mid-Rise Apartment Building Walk-In Interiors (`buildApartmentInterior`)
 *
 * Features:
 *  - Ground lobby, corner elevator & corner fire stairwell (keeping all front windows open)
 *  - Upper exterior balconies with sleek glass balustrades & steel handrails
 *  - Multi-floor 1-bedroom residential suites (`apt_101`, `apt_201`, etc.):
 *      * Unobstructed Entry Foyer + compact 1-Box Entry Closet Shelf (NO hoverbikes)
 *      * Tiled Kitchen & Dining Nook framed by a half-height divider bar
 *      * Sunlit Living Room with sofa, coffee table, media console & shuttered window
 *      * Fully Walled Private Restroom / Bathroom with interactive door & full fixtures
 *      * Fully Walled Private Bedroom with interactive door, bed, dresser, study desk & window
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
    getBuildingKey,
    registerOwnershipListener
} from '../ownership.js';
import { syncStorageBoxesInGroup, openStorageTransferUI } from '../../property/storageBoxes.js';
import { createShopInteractable } from './mallShops/registry.js';
import { toLocalRoomBounds, addResidentialBed } from './residentialShared.js';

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
        const extWallH = isTop ? innerH : fH; // Top-floor exterior walls stop flush beneath the roof slab (zero z-fighting!)

        // Floor Slab + Sleek Architectural Glass-Railed Exterior Balconies on Upper Floors
        if (fl === 0) {
            B.addFloorSlab(0, y0, 0, bldg.w, bldg.d, 'tile', 0.40, true);
        } else {
            B.addFloorSlabWithHole(inW, inD, y0, swX0 + 0.10, swX1 - 0.10, swZ0 + 0.10, swLandZ, 'tile', slabT, true);

            const balcW = bldg.w + 0.24;
            const balcHW = balcW * 0.5;
            const balcFrontZ = hd + 2.02;
            B.addFloorSlab(0, y0, hd + 1.04, balcW, 2.08, 'concrete', 0.20, true);
            B.addBox(0, y0, balcFrontZ, balcW, 0.14, 0.10, '#94a3b8', true);
            B.addGlass(0, y0 + 0.14, balcFrontZ, balcW - 0.16, 0.80, 0.05, true);
            B.addBox(0, y0 + 0.94, balcFrontZ, balcW + 0.04, 0.06, 0.10, '#334155', false, true);

            const nPosts = Math.max(6, Math.round(balcW / 2.6));
            for (let p = 0; p <= nPosts; p++) {
                const px = -balcHW + 0.05 + ((balcW - 0.10) * p) / nPosts;
                B.addBox(px, y0 + 0.14, balcFrontZ, 0.06, 0.80, 0.08, '#475569', false, true);
            }
            for (const sEnd of [-1, 1]) {
                const ex = sEnd * (balcHW - 0.05);
                B.addBox(ex, y0, hd + 1.02, 0.10, 0.14, 2.04, '#94a3b8', true);
                B.addGlass(ex, y0 + 0.14, hd + 1.02, 0.05, 0.80, 1.92, true);
                B.addBox(ex, y0 + 0.94, hd + 1.02, 0.10, 0.06, 2.08, '#334155', false, true);
            }
        }

        // Exterior Perimeter Walls — Front windows aligned strictly to the open bright lobby/lounge bay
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

        B.addWallX(-hw, hw, hd - 0.12, y0, extWallH, extT, extCol, frontOps);
        B.addWallX(-hw, hw, -hd + 0.12, y0, extWallH, extT, extCol, backOps);
        B.addWallZ(-hd + extT, hd - extT, -hw + 0.12, y0, extWallH, extT, extCol, sideWinsL);
        B.addWallZ(-hd + extT, hd - extT, hw - 0.12, y0, extWallH, extT, extCol, sideWinsR);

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

    // Solid Roof Deck seated cleanly atop the top-floor walls with crisp coping overhang (zero coplanar faces!)
    B.addFloorSlab(0, yBase + floors * fH, 0, bldg.w + 0.24, bldg.d + 0.24, '#475569', roofT, true);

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
        elevators: [aptElevator],
        stairwell: null,
        mirror,
        activeFloor,
        interactables,
        onUnload
    };
}