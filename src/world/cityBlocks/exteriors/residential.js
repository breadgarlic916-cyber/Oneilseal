/**
 * File: src/world/cityBlocks/exteriors/residential.js
 * True 3D Architectural Exterior Shells for Suburban Houses & Mid-Rise Apartments
 *
 * Synced 1:1 with `interiors/house.js` and `interiors/apartment.js` so every house and
 * apartment across the streamed city renders real recessed windows (clear by day, warmly
 * lit at night via `extWindowMat`), front porches, attached garages, and glass-railed
 * apartment balconies WITHOUT loading any interior rooms, doors, or furniture.
 */

import { mulberry } from '../../../math.js';
import { WALL_PALETTES } from '../../interiors/furniture/index.js';

/**
 * Emit the true 3D exterior shell of a 1-story or 2-story Suburban House (+ attached garage).
 * (Pitched roof stays in `cities.js` `mR` so it remains visible even after walk-in swap.)
 */
export function buildHouseExterior(ext, bldg) {
    const rnd = mulberry(bldg.seed * 29 + 101);
    const hasGarage = Boolean(bldg.garage);
    const mirror = hasGarage ? (bldg.garage.side || 1) : (rnd() < 0.5 ? 1 : -1);
    const E = ext.startBuilding(bldg, mirror);

    const pal = WALL_PALETTES[Math.floor(rnd() * WALL_PALETTES.length)];
    const wallCol = bldg.col || pal[0];
    const roofCol = bldg.roofCol || '#475569';

    const hw = bldg.w * 0.5;
    const hd = bldg.d * 0.5;
    const extT = 0.24;
    const floors = bldg.floors || 1;
    const fH = bldg.floorH || 3.2;
    const yG = 0.26;

    const gW = hasGarage ? (bldg.garage.w || 3.70) : 0;
    const gD = hasGarage ? (bldg.garage.d || 6.50) : 0;
    const gH = hasGarage ? (bldg.garage.h || 3.15) : 0;
    const gFrontZ = hasGarage ? (hd + (bldg.garage.frontProud || 0.30)) : hd;
    const gBackZ = gFrontZ - gD;
    const gMidX = hw + gW * 0.5;
    const gFloorY = 0.22;

    // Foundation slab + Front Porch Slab & Roof Overhang
    const customPlan = bldg.customPlan && bldg.customPlan.floorPlans ? bldg.customPlan : null;
    const frontUX = customPlan && customPlan.frontDoorUX != null ? customPlan.frontDoorUX : 0;
    const porchW = Math.min(bldg.w * 0.60, 4.8);
    E.addBox(0, -0.08, 0, bldg.w, yG + 0.08, bldg.d, '#94a3b8');
    E.addBox(frontUX, 0, hd + 1.15, porchW, yG - 0.02, 2.2, '#b8bec7');
    E.addBox(frontUX, 2.75, hd + 1.15, porchW + 0.2, 0.20, 2.35, roofCol);

    // Hand-Crafted Blueprint Exterior Shell (1:1 synced with `customHouseBuilder.js`!)
    if (customPlan) {
        const isModernRoof = customPlan.roofStyle === 'modern_parapet';
        for (let fl = 0; fl < floors; fl++) {
            const fp = customPlan.floorPlans.find(f => f.level === fl);
            if (!fp) continue;
            const yFl = yG + fl * fH;
            for (const ew of fp.extWalls) {
                const center = ew.fixed - ew.outSign * (extT * 0.5);
                const ops = ew.openings.map(op => ({
                    uCenter: op.uCenter, width: op.width, yBottom: op.yBottom, yTop: op.yTop, glass: Boolean(op.glass)
                }));
                if (ew.axis === 'x') E.addWallX(ew.a, ew.b, center, yFl, fH, extT, wallCol, ops);
                else E.addWallZ(ew.a, ew.b, center, yFl, fH, extT, wallCol, ops);
                for (const op of ew.openings) {
                    if (op.kind === 'door' && op.isExterior) {
                        const ux = ew.axis === 'x' ? op.uCenter : center;
                        const uz = ew.axis === 'x' ? center : op.uCenter;
                        E.addSolidDoorVisual(ux, yFl, uz, op.width, op.yTop, ew.axis === 'x', op.doorColor || '#7c3f2a', '#334155');
                    }
                }
            }
            if (isModernRoof && fp.roofCaps) {
                for (const rc of fp.roofCaps) {
                    const openSet = new Set(rc.openEdges || []);
                    E.addBox(rc.cx, yFl + fH - 0.22, rc.cz, rc.w + 0.04, 0.22, rc.d + 0.04, roofCol);
                    const rimH = 0.16, rimT = 0.16;
                    if (!openSet.has('z1')) E.addBox(rc.cx, yFl + fH, rc.z1 - rimT * 0.5, rc.w + 0.06, rimH, rimT, '#334155');
                    if (!openSet.has('z0')) E.addBox(rc.cx, yFl + fH, rc.z0 + rimT * 0.5, rc.w + 0.06, rimH, rimT, '#334155');
                    if (!openSet.has('x0')) E.addBox(rc.x0 + rimT * 0.5, yFl + fH, rc.cz, rimT, rimH, rc.d + 0.06, '#334155');
                    if (!openSet.has('x1')) E.addBox(rc.x1 - rimT * 0.5, yFl + fH, rc.cz, rimT, rimH, rc.d + 0.06, '#334155');
                }
            }
        }
    } else {
        // Default Procedural 1F & 2F Houses (unchanged 1:1 with `interiors/house.js`!)
        E.addWallX(-hw, hw, hd - 0.12, yG, fH, extT, wallCol, [
            { uCenter: 0, width: 1.50, yBottom: 0, yTop: 2.35, glass: false },
            { uCenter: -2.45, width: 1.75, yBottom: 0.90, yTop: 2.35, glass: true },
            { uCenter: 2.45, width: 1.75, yBottom: 0.90, yTop: 2.35, glass: true }
        ]);
        E.addWallX(-hw, hw, -hd + 0.12, yG, fH, extT, wallCol, [
            { uCenter: 0, width: 1.65, yBottom: 0, yTop: 2.35, glass: false },
            { uCenter: -2.55, width: 1.75, yBottom: 0.90, yTop: 2.35, glass: true },
            { uCenter: 2.55, width: 1.75, yBottom: 0.90, yTop: 2.35, glass: true }
        ]);
        E.addWallZ(-hd + 0.24, hd - 0.24, -hw + 0.12, yG, fH, extT, wallCol, [
            { uCenter: 2.2, width: 2.1, yBottom: 0.90, yTop: 2.35, glass: true },
            { uCenter: -2.8, width: 2.0, yBottom: 0.90, yTop: 2.35, glass: true }
        ]);

        const rightOpsF1 = [];
        if (hasGarage) {
            const rearRoomZ = -3.65;
            const rearSpan = Math.abs(rearRoomZ - (-hd + extT));
            if (rearSpan > 1.8) {
                rightOpsF1.push({
                    uCenter: (-hd + extT + rearRoomZ) * 0.5,
                    width: Math.min(1.65, rearSpan - 1.1),
                    yBottom: 0.90,
                    yTop: 2.35,
                    glass: true
                });
            }
        } else {
            rightOpsF1.push(
                { uCenter: 2.2, width: 2.1, yBottom: 0.90, yTop: 2.35, glass: true },
                { uCenter: -2.8, width: 2.0, yBottom: 0.90, yTop: 2.35, glass: true }
            );
        }
        E.addWallZ(-hd + 0.24, hd - 0.24, hw - 0.12, yG, fH, extT, wallCol, rightOpsF1);

        E.addSolidDoorVisual(0, yG, hd - 0.12, 1.50, 2.35, true, '#7c3f2a', '#334155');
        E.addSolidDoorVisual(0, yG, -hd + 0.12, 1.65, 2.35, true, '#475569', '#334155');

        for (let fl = 1; fl < floors; fl++) {
            const yFl = yG + fl * fH;
            const winFrontOff = Math.min(hw - 1.6, Math.max(2.0, hw * 0.52));
            const winFrontW = Math.min(2.1, Math.max(1.5, hw * 0.42));
            E.addWallX(-hw, hw, hd - 0.12, yFl, fH, extT, wallCol, [
                { uCenter: -winFrontOff, width: winFrontW, yBottom: 0.90, yTop: 2.35, glass: true },
                { uCenter: winFrontOff, width: winFrontW, yBottom: 0.90, yTop: 2.35, glass: true }
            ]);
            E.addWallX(-hw, hw, -hd + 0.12, yFl, fH, extT, wallCol, [
                { uCenter: -winFrontOff, width: winFrontW, yBottom: 0.90, yTop: 2.35, glass: true },
                { uCenter: winFrontOff, width: winFrontW, yBottom: 0.90, yTop: 2.35, glass: true }
            ]);
            E.addWallZ(-hd + 0.24, hd - 0.24, -hw + 0.12, yFl, fH, extT, wallCol, [
                { uCenter: Math.min(hd - 1.8, 2.4), width: 2.0, yBottom: 0.90, yTop: 2.35, glass: true },
                { uCenter: -Math.min(hd - 1.8, 2.8), width: 2.0, yBottom: 0.90, yTop: 2.35, glass: true }
            ]);
            E.addWallZ(-hd + 0.24, hd - 0.24, hw - 0.12, yFl, fH, extT, wallCol, [
                { uCenter: -Math.min(hd - 1.8, 3.2), width: 1.8, yBottom: 0.90, yTop: 2.35, glass: true }
            ]);
        }
    }

    // Attached Garage Shell + Overhead Sectional Garage Door
    if (hasGarage) {
        const gWallH = gH - 0.18;
        E.addBox(gMidX, -0.06, (gBackZ + gFrontZ) * 0.5, gW + 0.12, gFloorY + 0.06, gD + 0.12, '#94a3b8');
        E.addBox(gMidX, gH - 0.06, (gBackZ + gFrontZ) * 0.5, gW + 0.20, 0.24, gD + 0.24, roofCol);

        E.addWallX(hw - 0.04, hw + gW, gFrontZ - 0.12, gFloorY, gWallH, 0.22, wallCol, [
            { uCenter: gMidX, width: 2.95, yBottom: 0, yTop: 2.32, glass: false }
        ]);
        E.addBox(gMidX, gFloorY, gBackZ + 0.11, gW + 0.04, gWallH, 0.22, wallCol);
        E.addBox(hw + gW - 0.11, gFloorY, (gBackZ + gFrontZ) * 0.5, 0.22, gWallH, gD - 0.44, wallCol);

        // Overhead sectional garage door panel & top glass strip
        E.addBox(gMidX, gFloorY + 0.02, gFrontZ - 0.12, 2.90, 2.26, 0.09, '#e2e8f0');
        E.addBox(gMidX, gFloorY + 1.14, gFrontZ - 0.12, 2.84, 0.04, 0.11, '#475569', true);
        E.addGlass(gMidX, gFloorY + 1.74, gFrontZ - 0.12, 2.35, 0.34, 0.11, true);
    }

    return E.finish();
}

/**
 * Emit the true 3D exterior shell of a Multi-Floor Mid-Rise Apartment building
 * (recessed windows, upper-floor glass-railed balconies, front canopy & crisp roof coping cap).
 */
export function buildApartmentExterior(ext, bldg) {
    const rnd = mulberry(bldg.seed * 31 + 207);
    const mirror = rnd() < 0.5 ? 1 : -1;
    const E = ext.startBuilding(bldg, mirror);

    const pal = WALL_PALETTES[Math.floor(rnd() * WALL_PALETTES.length)];
    const extCol = bldg.col || pal[0];

    const hw = bldg.w * 0.5;
    const hd = bldg.d * 0.5;
    const extT = 0.24;
    const yBase = 0.28;
    const fH = bldg.floorH || 3.4;
    const floors = bldg.floors || 4;
    const roofT = 0.28;

    const lobbyZ = hd - 8.6;
    const unitStartZ = -hd + extT;
    const unitCountSide = Math.max(2, Math.floor((lobbyZ - unitStartZ) / 10.8));
    const unitLen = (lobbyZ - unitStartZ) / unitCountSide;

    const bathOffsetZ0 = Math.max(4.35, unitLen * 0.42);
    const bathOffsetZ1 = Math.max(bathOffsetZ0 + 2.75, unitLen * 0.64);
    const winLivOffZ = Math.min(bathOffsetZ1 - 1.55, Math.max(4.45, unitLen * 0.44));
    const winBedOffZ = (bathOffsetZ1 + unitLen) * 0.5;
    const winLivW = Math.min(2.75, Math.max(1.5, (bathOffsetZ1 - 3.6) * 0.46));
    const winBedW = Math.min(2.60, Math.max(1.5, (unitLen - bathOffsetZ1) * 0.45));

    const winFrontL = -Math.min(3.35, hw * 0.36);
    const winFrontR = Math.min(3.15, hw * 0.34);

    // Ground slab, entrance canopy & crisp overhanging roof coping cap (zero roof z-fighting!)
    E.addBox(0, -0.12, 0, bldg.w, yBase + 0.12, bldg.d, '#94a3b8');
    E.addBox(0, 3.05, hd + 1.05, 4.6, 0.24, 2.1, '#334155', true);
    E.addBox(0, yBase + floors * fH - roofT, 0, bldg.w + 0.24, roofT, bldg.d + 0.24, '#475569');

    // Precompute side-wall window openings (identical on all floors)
    const sideWins = [];
    for (let ui = 0; ui < unitCountSide; ui++) {
        const z0 = unitStartZ + ui * unitLen;
        sideWins.push(
            { uCenter: z0 + winLivOffZ, width: winLivW, yBottom: 0.85, yTop: 2.45, glass: true },
            { uCenter: z0 + winBedOffZ, width: winBedW, yBottom: 0.85, yTop: 2.45, glass: true }
        );
    }

    // Perimeter Walls & Doors per floor
    for (let fl = 0; fl < floors; fl++) {
        const y0 = yBase + fl * fH;
        const isTop = fl === floors - 1;
        const extWallH = isTop ? (fH - roofT) : fH;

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

        E.addWallX(-hw, hw, hd - 0.12, y0, extWallH, extT, extCol, frontOps);
        E.addWallX(-hw, hw, -hd + 0.12, y0, extWallH, extT, extCol, backOps);
        E.addWallZ(-hd + extT, hd - extT, -hw + 0.12, y0, extWallH, extT, extCol, sideWins);
        E.addWallZ(-hd + extT, hd - extT, hw - 0.12, y0, extWallH, extT, extCol, sideWins);

        if (fl === 0) {
            E.addSlidingDoorVisual(0, y0, hd - 0.12, 2.3, 2.45, true, '#334155');
            E.addSolidDoorVisual(0, y0, -hd + 0.12, 1.85, 2.35, true, '#b91c1c', '#334155');
        } else {
            E.addSlidingDoorVisual(0, y0, hd - 0.12, 2.2, 2.40, true, '#334155');
        }
    }

    // Upper-Floor Exterior Glass-Railed Balconies (`fl = 1..floors-1` — glass uses `railGlass` so it stays clear at night!)
    const balcW = bldg.w + 0.24;
    const balcHW = balcW * 0.5;
    const balcFrontZ = hd + 2.02;
    for (let fl = 1; fl < floors; fl++) {
        const y0 = yBase + fl * fH;
        E.addBox(0, y0 - 0.20, hd + 1.04, balcW, 0.20, 2.08, '#94a3b8');
        E.addBox(0, y0, balcFrontZ, balcW, 0.14, 0.10, '#94a3b8');
        E.addGlass(0, y0 + 0.14, balcFrontZ, balcW - 0.16, 0.80, 0.05, true);
        E.addBox(0, y0 + 0.94, balcFrontZ, balcW + 0.04, 0.06, 0.10, '#334155', true);

        for (const sEnd of [-1, 1]) {
            const ex = sEnd * (balcHW - 0.05);
            E.addBox(ex, y0, hd + 1.02, 0.10, 0.14, 2.04, '#94a3b8');
            E.addGlass(ex, y0 + 0.14, hd + 1.02, 0.05, 0.80, 1.92, true);
            E.addBox(ex, y0 + 0.94, hd + 1.02, 0.10, 0.06, 2.08, '#334155', true);
        }
    }

    return E.finish();
}