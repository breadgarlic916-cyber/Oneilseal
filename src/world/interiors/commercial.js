/**
 * Procedural Commercial High-Rise Tower Interiors:
 *  - High-Rise Towers: All floors built simultaneously with inset floor slabs & flush interior walls,
 *    cohesive central architectural core + dual-bay brushed-steel elevator bank, continuous walkable
 *    2-flight concrete Fire Stairwell, room-aligned curtain-wall windows, varied office floors,
 *    locked Executive Suite ("boss room" — `accessTag: 'tower_boss'`), and Roof Observation Deck.
 *  - Fresh Market Supermarkets live in `./supermarket.js` (re-exported below for compatibility).
 */

import { mulberry } from '../../math.js';
import {
    createInteriorBuilder,
    WALL_PALETTES,
    SOFA_COLORS,
    RUG_COLORS
} from './builder.js';
export { buildSupermarketInterior } from './supermarket.js';

/**
 * Helper: Build a sleek, cohesive Skyscraper Central Architectural Core & Dual-Bay Elevator Bank
 */
function buildTowerElevatorCore(B, y0, coreH, coreCZ, wallTone) {
    const coreHW = 5.0;
    const zBack = coreCZ - 3.2;
    const zFront = coreCZ + 2.6;
    const elevUX = -2.25;
    const twinUX = 2.25;
    const cabBackZ = zFront - 3.1;

    B.addWallX(-coreHW, coreHW, zBack, y0, coreH, 0.28, wallTone, []);
    B.addWallZ(zBack + 0.14, zFront - 0.14, -coreHW, y0, coreH, 0.28, wallTone, []);
    B.addWallZ(zBack + 0.14, zFront - 0.14, coreHW, y0, coreH, 0.28, wallTone, []);

    B.addWallX(-coreHW, coreHW, zFront, y0, coreH, 0.28, '#334155', [
        { uCenter: elevUX, width: 2.3, yBottom: 0, yTop: 2.65, glass: false }
    ]);

    for (let sx = -coreHW + 0.6; sx <= coreHW - 0.6; sx += 1.1) {
        B.addBox(sx, y0 + 0.1, zBack - 0.19, 0.18, coreH - 0.2, 0.08, '#8c6239', false);
    }
    for (let sz = zBack + 0.6; sz <= zFront - 0.6; sz += 1.1) {
        B.addBox(-coreHW - 0.19, y0 + 0.1, sz, 0.08, coreH - 0.2, 0.18, '#8c6239', false);
        B.addBox(coreHW + 0.19, y0 + 0.1, sz, 0.08, coreH - 0.2, 0.18, '#8c6239', false);
    }

    B.addBox(0, y0 + coreH - 0.36, zFront + 0.72, coreHW * 2 + 0.2, 0.34, 1.1, '#1e293b', false, true);
    B.addLightPanel(elevUX, y0 + coreH - 0.39, zFront + 0.78, 1.6, 0.45);
    B.addLightPanel(twinUX, y0 + coreH - 0.39, zFront + 0.78, 1.6, 0.45);

    B.addWallX(elevUX - 1.65, elevUX + 1.65, cabBackZ, y0, coreH, 0.20, '#6b4c32', []);
    B.addWallZ(cabBackZ + 0.10, zFront - 0.14, elevUX - 1.65, y0, coreH, 0.20, '#6b4c32', []);
    B.addWallZ(cabBackZ + 0.10, zFront - 0.14, elevUX + 1.65, y0, coreH, 0.20, '#6b4c32', []);

    B.addBox(elevUX, y0 + 0.004, (cabBackZ + zFront) / 2, 3.05, 0.018, 2.82, '#1e293b', false);
    B.addBox(elevUX - 1.24, y0, zFront + 0.20, 0.22, 2.66, 0.10, '#cbd5e1', false, true);
    B.addBox(elevUX + 1.24, y0, zFront + 0.20, 0.22, 2.66, 0.10, '#cbd5e1', false, true);
    B.addBox(elevUX, y0 + 2.66, zFront + 0.20, 2.70, 0.22, 0.10, '#cbd5e1', false, true);

    B.addBox(elevUX, y0 + 1.05, cabBackZ + 0.15, 2.55, 1.35, 0.05, '#93c5fd', false, true);
    B.addBox(elevUX, y0 + 0.94, cabBackZ + 0.24, 2.75, 0.07, 0.07, '#e2e8f0', false, true);
    B.addBox(elevUX - 1.44, y0 + 0.94, (cabBackZ + zFront) / 2, 0.07, 0.07, 2.55, '#e2e8f0', false, true);
    B.addBox(elevUX + 1.44, y0 + 0.94, (cabBackZ + zFront) / 2, 0.07, 0.07, 2.55, '#e2e8f0', false, true);
    B.addBox(elevUX + 1.48, y0 + 1.15, zFront - 0.55, 0.08, 0.65, 0.34, '#0ea5e9', false);
    B.addBox(elevUX, y0 + 3.00, zFront + 0.19, 1.25, 0.26, 0.08, '#38bdf8', false);
    B.addLightPanel(elevUX, y0 + coreH - 0.04, (cabBackZ + zFront) / 2, 1.9, 1.7);

    B.addBox(twinUX - 1.24, y0, zFront + 0.20, 0.22, 2.66, 0.10, '#cbd5e1', false, true);
    B.addBox(twinUX + 1.24, y0, zFront + 0.20, 0.22, 2.66, 0.10, '#cbd5e1', false, true);
    B.addBox(twinUX, y0 + 2.66, zFront + 0.20, 2.70, 0.22, 0.10, '#cbd5e1', false, true);
    B.addBox(twinUX - 0.56, y0, zFront + 0.175, 1.08, 2.64, 0.06, '#94a3b8', false, true);
    B.addBox(twinUX + 0.56, y0, zFront + 0.175, 1.08, 2.64, 0.06, '#94a3b8', false, true);
    B.addBox(twinUX, y0, zFront + 0.215, 0.04, 2.64, 0.02, '#1e293b', false);
    B.addBox(twinUX, y0 + 3.00, zFront + 0.19, 1.25, 0.26, 0.08, '#38bdf8', false);

    B.addBox(0, y0 + 1.15, zFront + 0.18, 0.26, 0.52, 0.06, '#cbd5e1', false, true);
    B.addBox(0, y0 + 1.32, zFront + 0.225, 0.10, 0.10, 0.02, '#38bdf8', false);
    B.addBox(0, y0 + 1.12, zFront + 0.225, 0.10, 0.10, 0.02, '#38bdf8', false);
}

/**
 * Helper: Build one level of a continuous, 100% walkable 2-Flight Concrete Fire Stairwell.
 */
function buildTowerFireStairwellLevel(B, y0, fH, wallH, hd, swX0, swX1, fl, isRoofBulkhead) {
    const swCX = (swX0 + swX1) / 2;
    const swW = swX1 - swX0;
    const zBack = -hd + 0.34;
    const zMidEdge = zBack + 1.85;
    const zLandEdge = -hd + 4.85;
    const zFront = -hd + 6.90;

    B.addWallZ(zBack, zFront - 0.12, swX0, y0, wallH, 0.24, '#64748b', []);
    B.addWallZ(zBack, zFront - 0.12, swX1, y0, wallH, 0.24, '#64748b', []);
    B.addWallX(swX0 - 0.12, swX1 + 0.12, zFront, y0, wallH, 0.24, '#64748b', [
        { uCenter: swCX, width: 1.65, yBottom: 0, yTop: 2.4, glass: false }
    ]);
    if (isRoofBulkhead) {
        B.addWallX(swX0 - 0.12, swX1 + 0.12, -hd + 0.18, y0, wallH, 0.24, '#64748b', []);
    } else {
        B.addWallX(swX0 + 0.12, swX1 - 0.12, zBack, y0, wallH, 0.18, '#64748b', [
            { uCenter: swCX, width: 3.2, yBottom: 2.25, yTop: 3.52, glass: false }
        ]);
    }

    const doorLabel = isRoofBulkhead
        ? 'Roof Fire Stairwell'
        : fl === 0
            ? 'Fire Stairwell (Ground)'
            : `Fire Stairwell (Floor ${fl + 1})`;
    B.addDoor({
        ux: swCX, y0, uz: zFront, width: 1.65, height: 2.4, wallThick: 0.24, alongX: true,
        label: doorLabel,
        isFireExit: true
    });

    B.addFloorSlab(swCX, y0 + 0.02, (zLandEdge + zFront - 0.14) / 2, swW - 0.28, (zFront - 0.14) - zLandEdge, 'concrete', 0.018, false);
    B.addLightPanel(swCX, y0 + wallH - 0.04, (zLandEdge + zFront) / 2, 1.4, 1.2);

    if (!isRoofBulkhead) {
        const midY = y0 + fH * 0.5;
        B.addFloorSlab(swCX, midY, (zBack + zMidEdge) / 2, swW - 0.28, zMidEdge - zBack, 'concrete', 0.22, true);
        B.addStaircaseZ(swCX + 1.48, zLandEdge, zMidEdge, y0, midY, 2.30, '#94a3b8', -1);
        B.addStaircaseZ(swCX - 1.48, zMidEdge, zLandEdge, midY, y0 + fH, 2.30, '#94a3b8', 1);
    } else {
        B.addBox(swCX + 1.48, y0, zLandEdge, 2.65, 1.02, 0.10, '#334155', true, true);
    }
}

/* ============================================================================
 * ARCHETYPE 3: DOWNTOWN HIGH-RISE TOWER (ALL FLOORS BUILT SIMULTANEOUSLY)
 * ============================================================================ */
export function buildTowerInterior(bldg, activeFloor = 0) {
    const rnd = mulberry(bldg.seed * 43 + 313);
    const mirror = rnd() < 0.5 ? 1 : -1;
    const B = createInteriorBuilder(bldg, mirror);
    const pal = WALL_PALETTES[Math.floor(rnd() * WALL_PALETTES.length)];

    const hw = bldg.w / 2;
    const hd = bldg.d / 2;
    const extT = 0.30;
    const inW = bldg.w - extT * 2;
    const inD = bldg.d - extT * 2;
    const fH = bldg.floorH;
    const floors = bldg.floors;
    const yBase = 0.34;
    const slabT = 0.24;
    const roofT = 0.32;
    const yRoof = yBase + floors * fH;

    const coreCZ = -1.0;
    const elevUX = -2.25;
    const elevUZ = coreCZ + 1.05;

    const swX0 = Math.min(2.0, hw - 7.4);
    const swX1 = swX0 + 6.2;
    const swCX = (swX0 + swX1) / 2;
    const swHX0 = swX0 + 0.12;
    const swHX1 = swX1 - 0.12;
    const swHZ0 = -hd + extT;
    const swHZ1 = -hd + 4.85;

    const confXWall = -6.2;
    const confZWall = 5.4;
    const execXWall = -6.2;
    const execZWall = -6.4;

    // ---------- MODERN SKYSCRAPER GLASS CURTAIN-WALL SHELL ----------
    const mullionCol = '#2a3442';
    const spandrelCol = '#1e293b';
    const transomCol = '#3b4859';
    const glassOffX = hw - 0.16;
    const glassOffZ = hd - 0.16;
    const spanW = bldg.w - 0.48;
    const spanD = bldg.d - 0.48;
    const nxPanes = Math.max(8, Math.round(spanW / 1.85));
    const nzPanes = Math.max(8, Math.round(spanD / 1.85));
    const paneStepX = spanW / nxPanes;
    const paneStepZ = spanD / nzPanes;

    const totalWallH = (yRoof + 1.32) - (yBase - 0.34);
    for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
            B.addBox(sx * (hw - 0.24), yBase - 0.34, sz * (hd - 0.24), 0.48, totalWallH, 0.48, mullionCol, true, true);
        }
    }

    const upStart = yBase + fH - 0.36;
    const upFullH = (yRoof + 1.32) - upStart;
    const lobMullH = (yBase + fH - 0.36) - yBase;

    for (let i = 1; i < nxPanes; i++) {
        const mx = -spanW / 2 + i * paneStepX;
        B.addBox(mx, upStart, glassOffZ, 0.13, upFullH, 0.34, mullionCol, false, true);
        B.addBox(mx, upStart, -glassOffZ, 0.13, upFullH, 0.34, mullionCol, false, true);
        if (Math.abs(mx) > 1.82) B.addBox(mx, yBase, glassOffZ, 0.14, lobMullH, 0.34, mullionCol, false, true);
        if (Math.abs(mx) > 1.02) B.addBox(mx, yBase, -glassOffZ, 0.14, lobMullH, 0.34, mullionCol, false, true);
    }
    for (let i = 1; i < nzPanes; i++) {
        const mz = -spanD / 2 + i * paneStepZ;
        B.addBox(-glassOffX, yBase, mz, 0.34, (yRoof + 1.32) - yBase, 0.13, mullionCol, false, true);
        B.addBox(glassOffX, yBase, mz, 0.34, (yRoof + 1.32) - yBase, 0.13, mullionCol, false, true);
    }

    const upGlassY0 = yBase + fH - 0.36;
    const upGlassH = (floors - 1) * fH;
    B.addCurtainGlass(0, upGlassY0, glassOffZ, spanW, upGlassH, '+z', nxPanes, floors - 1, true);
    B.addCurtainGlass(0, upGlassY0, -glassOffZ, spanW, upGlassH, '-z', nxPanes, floors - 1, true);
    B.addCurtainGlass(-glassOffX, upGlassY0, 0, spanD, upGlassH, '-x', nzPanes, floors - 1, true);
    B.addCurtainGlass(glassOffX, upGlassY0, 0, spanD, upGlassH, '+x', nzPanes, floors - 1, true);

    for (let fl = 1; fl < floors; fl++) {
        const yF = yBase + fl * fH;
        const spY = yF - 0.36;
        const spH = 0.94;

        B.addBox(0, spY, glassOffZ, spanW, spH, 0.26, spandrelCol, false, true);
        B.addBox(0, spY, -glassOffZ, spanW, spH, 0.26, spandrelCol, false, true);
        B.addBox(-glassOffX, spY, 0, 0.26, spH, spanD, spandrelCol, false, true);
        B.addBox(glassOffX, spY, 0, 0.26, spH, spanD, spandrelCol, false, true);

        B.addBox(0, spY + spH, glassOffZ, spanW, 0.07, 0.30, transomCol, false, true);
        B.addBox(0, spY + spH, -glassOffZ, spanW, 0.07, 0.30, transomCol, false, true);
        B.addBox(-glassOffX, spY + spH, 0, 0.30, 0.07, spanD, transomCol, false, true);
        B.addBox(glassOffX, spY + spH, 0, 0.30, 0.07, spanD, transomCol, false, true);

        const trY = yF + 2.78;
        B.addBox(0, trY, glassOffZ, spanW, 0.08, 0.24, transomCol, false, true);
        B.addBox(0, trY, -glassOffZ, spanW, 0.08, 0.24, transomCol, false, true);
        B.addBox(-glassOffX, trY, 0, 0.24, 0.08, spanD, transomCol, false, true);
        B.addBox(glassOffX, trY, 0, 0.24, 0.08, spanD, transomCol, false, true);
    }

    B.addBox(0, 3.6, hd + 1.4, 8.2, 0.26, 2.8, '#334155', false, true);

    // ---------- GROUND FLOOR GRAND LOBBY (fl = 0) ----------
    const yG = yBase;
    const gInnerH = fH - slabT;
    const lobGlassTop = yG + fH - 0.36;
    const lobGlassH = lobGlassTop - (yG + 0.30);
    B.addFloorSlab(0, yG, 0, bldg.w, bldg.d, 'tile', 0.48, true);

    const frontLeftW = spanW / 2 - 1.70;
    const frontLeftX = -(1.70 + frontLeftW / 2);
    const frontRightX = 1.70 + frontLeftW / 2;
    const frontSidePanes = Math.max(2, Math.round(frontLeftW / paneStepX));

    B.addBox(frontLeftX, yG - 0.34, glassOffZ, frontLeftW, 0.64, 0.28, spandrelCol, true, true);
    B.addBox(frontRightX, yG - 0.34, glassOffZ, frontLeftW, 0.64, 0.28, spandrelCol, true, true);
    B.addCurtainGlass(frontLeftX, yG + 0.30, glassOffZ, frontLeftW, lobGlassH, '+z', frontSidePanes, 1, true);
    B.addCurtainGlass(frontRightX, yG + 0.30, glassOffZ, frontLeftW, lobGlassH, '+z', frontSidePanes, 1, true);
    B.addCurtainGlass(0, yG + 2.80, glassOffZ, 3.40, Math.max(0.2, lobGlassTop - (yG + 2.80)), '+z', 2, 1, true);

    const backLeftW = spanW / 2 - 0.90;
    const backLeftX = -(0.90 + backLeftW / 2);
    const backRightX = 0.90 + backLeftW / 2;
    const backSidePanes = Math.max(2, Math.round(backLeftW / paneStepX));

    B.addBox(backLeftX, yG - 0.34, -glassOffZ, backLeftW, 0.64, 0.28, spandrelCol, true, true);
    B.addBox(backRightX, yG - 0.34, -glassOffZ, backLeftW, 0.64, 0.28, spandrelCol, true, true);
    B.addCurtainGlass(backLeftX, yG + 0.30, -glassOffZ, backLeftW, lobGlassH, '-z', backSidePanes, 1, true);
    B.addCurtainGlass(backRightX, yG + 0.30, -glassOffZ, backLeftW, lobGlassH, '-z', backSidePanes, 1, true);
    B.addCurtainGlass(0, yG + 2.40, -glassOffZ, 1.80, Math.max(0.2, lobGlassTop - (yG + 2.40)), '-z', 1, 1, true);

    B.addBox(-glassOffX, yG - 0.34, 0, 0.28, 0.64, spanD, spandrelCol, true, true);
    B.addBox(glassOffX, yG - 0.34, 0, 0.28, 0.64, spanD, spandrelCol, true, true);
    B.addCurtainGlass(-glassOffX, yG + 0.30, 0, spanD, lobGlassH, '-x', nzPanes, 1, true);
    B.addCurtainGlass(glassOffX, yG + 0.30, 0, spanD, lobGlassH, '+x', nzPanes, 1, true);

    B.addDoor({ ux: 0, y0: yG, uz: glassOffZ, width: 3.4, height: 2.8, wallThick: 0.28, alongX: true, label: 'Tower Lobby Entrance', isSliding: true, isExterior: true });
    B.addDoor({ ux: 0, y0: yG, uz: -glassOffZ, width: 1.8, height: 2.4, wallThick: 0.28, alongX: true, label: 'Fire Exit (Street)', isFireExit: true, isExterior: true });

    buildTowerElevatorCore(B, yG, gInnerH, coreCZ, pal[0]);
    buildTowerFireStairwellLevel(B, yG, fH, gInnerH, hd, swX0, swX1, 0, false);

    B.addBox(0, yG, hd - 6.8, 6.2, 1.15, 1.35, '#334155', true);
    B.addBox(0, yG + 1.15, hd - 6.8, 6.3, 0.08, 1.45, '#cbd5e1', false);
    B.addBox(0, yG + 1.25, hd - 6.9, 0.7, 0.42, 0.08, '#0f172a', false);
    B.addRug(-hw * 0.58, yG, hd * 0.36, 4.6, 4.0, '#1e3a8a');
    B.addSofa(-hw * 0.58, yG, hd * 0.36 - 1.35, '+z', '#475569');
    B.addSofa(-hw * 0.58, yG, hd * 0.36 + 1.35, '-z', '#475569');
    B.addBox(-hw * 0.58, yG, hd * 0.36, 1.7, 0.42, 0.85, '#94a3b8', true);
    B.addRug(hw * 0.58, yG, hd * 0.36, 4.6, 4.0, '#334155');
    B.addSofa(hw * 0.58, yG, hd * 0.36 - 1.35, '+z', '#3b5978');
    B.addSofa(hw * 0.58, yG, hd * 0.36 + 1.35, '-z', '#3b5978');
    for (const px of [-hw + 2.4, hw - 2.4]) for (const pz of [hd - 2.6, -hd + 3.2]) B.addPlant(px, yG, pz);
    B.addLightPanel(0, yG + gInnerH - 0.04, hd * 0.45, 2.6, 2.6);
    B.addLightPanel(0, yG + gInnerH - 0.04, coreCZ + 4.4, 2.4, 1.4);
    B.addLightPanel(-hw * 0.56, yG + gInnerH - 0.04, hd * 0.36, 3.2, 1.4);
    B.addLightPanel(hw * 0.56, yG + gInnerH - 0.04, hd * 0.36, 3.2, 1.4);

    // ---------- ALL UPPER OFFICE FLOORS (fl = 1 .. floors - 1) ----------
    const brkCenterX = (swX1 + 0.8 + hw - 0.6) / 2;
    const brkWidth = Math.max(2.6, (hw - 0.8) - (swX1 + 1.0));

    for (let fl = 1; fl < floors; fl++) {
        const yF = yBase + fl * fH;
        const isTop = fl === floors - 1;
        const innerH = isTop ? fH - roofT : fH - slabT;
        const fRnd = mulberry(bldg.seed * 131 + fl * 53);

        B.addFloorSlabWithHole(inW, inD, yF, swHX0, swHX1, swHZ0, swHZ1, 'tile', slabT, true);

        buildTowerElevatorCore(B, yF, innerH, coreCZ, pal[0]);
        buildTowerFireStairwellLevel(B, yF, fH, innerH, hd, swX0, swX1, fl, false);

        B.addLightPanel(0, yF + innerH - 0.04, coreCZ + 4.4, 2.2, 1.4);
        B.addLightPanel(-2.0, yF + innerH - 0.04, -hd + 8.6, 1.4, 1.8);

        // Glass-Walled Conference Room (Front-Left wing)
        const confX = (-hw + confXWall) / 2;
        const confZ = (confZWall + hd - extT) / 2;
        B.addWallZ(confZWall + 0.08, hd - extT, confXWall, yF, innerH, 0.14, pal[1], [
            { uCenter: confZWall + 2.2, width: 1.6, yBottom: 0, yTop: 2.4, glass: false },
            { uCenter: Math.min(hd - 3.6, confZWall + 7.2), width: Math.min(5.0, hd - confZWall - 5.2), yBottom: 0.7, yTop: 3.0, glass: true }
        ]);
        B.addWallX(-hw + extT, confXWall + 0.07, confZWall, yF, innerH, 0.14, pal[1], [
            { uCenter: confX, width: Math.min(5.0, hw + confXWall - 2.0), yBottom: 0.7, yTop: 3.0, glass: true }
        ]);
        B.addDoor({ ux: confXWall, y0: yF, uz: confZWall + 2.2, width: 1.6, height: 2.4, wallThick: 0.14, alongX: false, label: 'Conference Room', isSliding: true });
        B.addTableAndChairs(confX, yF, confZ, Math.min(4.6, hw + confXWall - 2.6), 2.0, 4);
        B.addBox(-hw + 0.56, yF + 1.4, confZ, 0.12, 1.5, 3.0, '#0f172a', false);

        // Open-Plan Office Workstations (Right wing — varied lounge floor every 4th story)
        const isLoungeFloor = fl % 4 === 3;
        if (isLoungeFloor) {
            B.addRug(hw * 0.54, yF, hd * 0.42, 5.2, 4.4, RUG_COLORS[(fl + 1) % RUG_COLORS.length]);
            B.addSofa(hw * 0.54, yF, hd * 0.42 - 1.5, '+z', SOFA_COLORS[(fl + 2) % SOFA_COLORS.length], 2.6);
            B.addSofa(hw * 0.54, yF, hd * 0.42 + 1.5, '-z', SOFA_COLORS[(fl + 2) % SOFA_COLORS.length], 2.6);
            B.addBox(hw * 0.54, yF, hd * 0.42, 1.8, 0.42, 0.9, '#7c5838', true);
            B.addPlant(hw - 2.2, yF, hd - 2.4);
        } else {
            for (let row = 0; row < 3; row++) {
                for (let col = 0; col < 2; col++) {
                    const dx = 7.8 + col * 4.6;
                    const dz = 4.2 + row * 4.6;
                    if (dx < hw - 2.2 && dz < hd - 2.4) {
                        B.addOfficeDesk(dx, yF, dz, fRnd() < 0.5 ? 1 : -1);
                    }
                }
            }
        }

        // Corner Executive Suite ("Boss Room", Back-Left — restricted access!)
        const execCX = (-hw + execXWall) / 2;
        const execCZ = (-hd + extT + execZWall) / 2;
        B.addWallZ(-hd + extT, execZWall - 0.08, execXWall, yF, innerH, 0.16, pal[0], [
            { uCenter: execZWall - 2.4, width: 1.45, yBottom: 0, yTop: 2.35, glass: false }
        ]);
        B.addWallX(-hw + extT, execXWall + 0.08, execZWall, yF, innerH, 0.16, pal[0], []);
        B.addDoor({
            ux: execXWall, y0: yF, uz: execZWall - 2.4, width: 1.45, height: 2.35, wallThick: 0.16, alongX: false,
            label: 'Executive Suite',
            accessTag: 'tower_boss'
        });
        // Red keycard reader indicator right beside the locked Executive Suite door
        B.addBox(execXWall + 0.12, yF + 1.32, execZWall - 1.42, 0.06, 0.22, 0.14, '#ef4444', false);
        B.addRug(execCX, yF, execCZ, 4.0, 3.2, RUG_COLORS[fl % RUG_COLORS.length]);
        B.addOfficeDesk(execCX, yF, execCZ, 1);
        B.addSofa(-hw + 1.35, yF, execZWall - 2.2, '+x', SOFA_COLORS[fl % SOFA_COLORS.length]);

        // Employee Breakroom (Back-Right)
        if (brkWidth >= 3.0) {
            B.addKitchenSet(brkCenterX, yF, -hd + 0.92, Math.min(4.6, brkWidth - 0.6), -1);
            B.addTableAndChairs(brkCenterX, yF, -hd * 0.44, Math.min(2.0, brkWidth - 1.4), 1.15, 4);
        }
        B.addPlant(hw - 2.0, yF, -hd + 2.2);

        for (const lx of [-hw * 0.56, 0, hw * 0.56]) {
            for (const lz of [-hd * 0.56, hd * 0.56]) {
                B.addLightPanel(lx, yF + innerH - 0.04, lz, 3.6, 1.1);
            }
        }
        for (const lx of [-hw * 0.62, hw * 0.62]) {
            B.addLightPanel(lx, yF + innerH - 0.04, 0, 1.2, 4.2);
        }
    }

    // ---------- ROOF OBSERVATION DECK & ANODIZED ARCHITECTURAL CROWN ----------
    B.addFloorSlabWithHole(bldg.w, bldg.d, yRoof, swHX0, swHX1, swHZ0, swHZ1, '#475569', roofT, true);
    B.addWallX(-hw, hw, hd - 0.18, yRoof - 0.36, 1.68, 0.34, spandrelCol, []);
    B.addWallX(-hw, hw, -hd + 0.18, yRoof - 0.36, 1.68, 0.34, spandrelCol, []);
    B.addWallZ(-hd + 0.34, hd - 0.34, -hw + 0.18, yRoof - 0.36, 1.68, 0.34, spandrelCol, []);
    B.addWallZ(-hd + 0.34, hd - 0.34, hw - 0.18, yRoof - 0.36, 1.68, 0.34, spandrelCol, []);
    B.addBox(0, yRoof + 1.32, hd - 0.18, bldg.w, 0.10, 0.40, transomCol, false, true);
    B.addBox(0, yRoof + 1.32, -hd + 0.18, bldg.w, 0.10, 0.40, transomCol, false, true);
    B.addBox(-hw + 0.18, yRoof + 1.32, 0, 0.40, 0.10, bldg.d, transomCol, false, true);
    B.addBox(hw - 0.18, yRoof + 1.32, 0, 0.40, 0.10, bldg.d, transomCol, false, true);

    buildTowerElevatorCore(B, yRoof, 3.6, coreCZ, '#475569');
    B.addFloorSlab(0, yRoof + 3.84, coreCZ - 0.3, 10.4, 6.2, '#334155', 0.24, true);

    buildTowerFireStairwellLevel(B, yRoof, fH, 3.2, hd, swX0, swX1, floors, true);
    B.addFloorSlab(swCX, yRoof + 3.44, -hd + 3.55, (swX1 - swX0) + 0.4, 7.2, '#334155', 0.24, true);

    B.addBox(-hw * 0.52, yRoof, -hd * 0.42, 4.6, 2.0, 3.2, '#94a3b8', true, true);
    B.addBox(-hw * 0.52, yRoof, hd * 0.45, 3.2, 0.48, 0.85, '#64748b', true);
    B.addBox(hw * 0.52, yRoof, hd * 0.45, 3.2, 0.48, 0.85, '#64748b', true);

    const [elX, elZ] = B.toLocal(elevUX, elevUZ);
    return {
        compiled: B.buildGroup(),
        elevator: { lx: elX, lz: elZ, halfW: 1.5, halfD: 1.5, maxFloor: floors, floorH: fH, baseY: yBase },
        stairwell: null,
        mirror,
        activeFloor
    };
}