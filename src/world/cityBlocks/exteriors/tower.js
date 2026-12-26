/**
 * File: src/world/cityBlocks/exteriors/tower.js
 * True 3D Architectural Exterior Shell for Downtown High-Rise Towers
 *
 * Synced 1:1 with `src/world/interiors/commercial.js` so the entire Downtown skyline displays
 * real one-way sky-reflecting curtain-wall glass (`curtainGlassMat`), 3D anodized corner
 * pilasters, vertical mullions, horizontal floor spandrels, roof crown, lobby canopy, and
 * rooftop elevator/stairwell penthouses WITHOUT loading any interior floors or offices!
 */

import { mulberry } from '../../../math.js';

export function buildTowerExterior(ext, bldg) {
    const rnd = mulberry(bldg.seed * 43 + 313);
    const mirror = rnd() < 0.5 ? 1 : -1;
    const E = ext.startBuilding(bldg, mirror);

    const hw = bldg.w * 0.5;
    const hd = bldg.d * 0.5;
    const fH = bldg.floorH || 4.0;
    const floors = bldg.floors || 10;
    const yBase = 0.34;
    const yRoof = yBase + floors * fH;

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

    // 1. Ground Floor Foundation Slab (no opaque interior backing block — clean sky-reflective glass!)
    E.addBox(0, -0.14, 0, bldg.w, yBase + 0.14, bldg.d, '#94a3b8');

    // 2. 4 Full-Height Anodized Structural Corner Pilasters
    const totalWallH = (yRoof + 1.32) - (yBase - 0.34);
    for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
            E.addBox(sx * (hw - 0.24), yBase - 0.34, sz * (hd - 0.24), 0.48, totalWallH, 0.48, mullionCol, true);
        }
    }

    // 3. Architectural Curtain-Wall Mullions (stepped every 2nd bay — shader draws crisp inner gaskets on every pane!)
    const upStart = yBase + fH - 0.36;
    const upFullH = (yRoof + 1.32) - upStart;
    const lobMullH = upStart - yBase;

    for (let i = 2; i < nxPanes; i += 2) {
        const mx = -spanW * 0.5 + i * paneStepX;
        E.addBox(mx, upStart, glassOffZ, 0.14, upFullH, 0.34, mullionCol, true);
        E.addBox(mx, upStart, -glassOffZ, 0.14, upFullH, 0.34, mullionCol, true);
        if (Math.abs(mx) > 1.82) E.addBox(mx, yBase, glassOffZ, 0.14, lobMullH, 0.34, mullionCol, true);
        if (Math.abs(mx) > 1.02) E.addBox(mx, yBase, -glassOffZ, 0.14, lobMullH, 0.34, mullionCol, true);
    }
    for (let i = 2; i < nzPanes; i += 2) {
        const mz = -spanD * 0.5 + i * paneStepZ;
        E.addBox(-glassOffX, yBase, mz, 0.34, (yRoof + 1.32) - yBase, 0.14, mullionCol, true);
        E.addBox(glassOffX, yBase, mz, 0.34, (yRoof + 1.32) - yBase, 0.14, mullionCol, true);
    }

    // 4. One-Way Reflective Sky & Cloud Curtain-Wall Glass Planes (`extCurtain`)
    const upGlassH = (floors - 1) * fH;
    E.addCurtainGlass(0, upStart, glassOffZ, spanW, upGlassH, '+z', nxPanes, floors - 1);
    E.addCurtainGlass(0, upStart, -glassOffZ, spanW, upGlassH, '-z', nxPanes, floors - 1);
    E.addCurtainGlass(-glassOffX, upStart, 0, spanD, upGlassH, '-x', nzPanes, floors - 1);
    E.addCurtainGlass(glassOffX, upStart, 0, spanD, upGlassH, '+x', nzPanes, floors - 1);

    // Horizontal Spandrel Floor Bands across all upper stories
    for (let fl = 1; fl < floors; fl++) {
        const spY = yBase + fl * fH - 0.36;
        const spH = 0.94;
        E.addBox(0, spY, glassOffZ, spanW, spH, 0.26, spandrelCol, true);
        E.addBox(0, spY, -glassOffZ, spanW, spH, 0.26, spandrelCol, true);
        E.addBox(-glassOffX, spY, 0, 0.26, spH, spanD, spandrelCol, true);
        E.addBox(glassOffX, spY, 0, 0.26, spH, spanD, spandrelCol, true);
    }

    // 5. Ground Lobby Curtain-Wall Skirt, Canopy, Automatic Sliding Entrance & Rear Fire Exit
    const lobGlassH = upStart - (yBase + 0.30);
    const frontLeftW = spanW * 0.5 - 1.70;
    const frontLeftX = -(1.70 + frontLeftW * 0.5);
    const frontRightX = 1.70 + frontLeftW * 0.5;
    const frontSidePanes = Math.max(2, Math.round(frontLeftW / paneStepX));

    E.addBox(frontLeftX, 0, glassOffZ, frontLeftW, 0.64, 0.28, spandrelCol, true);
    E.addBox(frontRightX, 0, glassOffZ, frontLeftW, 0.64, 0.28, spandrelCol, true);
    E.addCurtainGlass(frontLeftX, yBase + 0.30, glassOffZ, frontLeftW, lobGlassH, '+z', frontSidePanes, 1);
    E.addCurtainGlass(frontRightX, yBase + 0.30, glassOffZ, frontLeftW, lobGlassH, '+z', frontSidePanes, 1);
    E.addCurtainGlass(0, yBase + 2.80, glassOffZ, 3.40, Math.max(0.2, upStart - (yBase + 2.80)), '+z', 2, 1);

    const backLeftW = spanW * 0.5 - 0.90;
    const backLeftX = -(0.90 + backLeftW * 0.5);
    const backRightX = 0.90 + backLeftW * 0.5;
    const backSidePanes = Math.max(2, Math.round(backLeftW / paneStepX));

    E.addBox(backLeftX, 0, -glassOffZ, backLeftW, 0.64, 0.28, spandrelCol, true);
    E.addBox(backRightX, 0, -glassOffZ, backLeftW, 0.64, 0.28, spandrelCol, true);
    E.addCurtainGlass(backLeftX, yBase + 0.30, -glassOffZ, backLeftW, lobGlassH, '-z', backSidePanes, 1);
    E.addCurtainGlass(backRightX, yBase + 0.30, -glassOffZ, backLeftW, lobGlassH, '-z', backSidePanes, 1);
    E.addCurtainGlass(0, yBase + 2.40, -glassOffZ, 1.80, Math.max(0.2, upStart - (yBase + 2.40)), '-z', 1, 1);

    E.addBox(-glassOffX, 0, 0, 0.28, 0.64, spanD, spandrelCol, true);
    E.addBox(glassOffX, 0, 0, 0.28, 0.64, spanD, spandrelCol, true);
    E.addCurtainGlass(-glassOffX, yBase + 0.30, 0, spanD, lobGlassH, '-x', nzPanes, 1);
    E.addCurtainGlass(glassOffX, yBase + 0.30, 0, spanD, lobGlassH, '+x', nzPanes, 1);

    E.addBox(0, 3.6, hd + 1.4, 8.2, 0.26, 2.8, '#334155', true);
    E.addSlidingDoorVisual(0, yBase, glassOffZ, 3.4, 2.8, true, '#334155');
    E.addSolidDoorVisual(0, yBase, -glassOffZ, 1.8, 2.4, true, '#b91c1c', '#334155');

    // 6. Roof Observation Deck Parapet Crown, Elevator Penthouse, Stairwell Bulkhead & HVAC
    E.addBox(0, yRoof - 0.32, 0, bldg.w, 0.32, bldg.d, '#475569');
    E.addBox(0, yRoof - 0.36, hd - 0.18, bldg.w, 1.68, 0.34, spandrelCol, true);
    E.addBox(0, yRoof - 0.36, -hd + 0.18, bldg.w, 1.68, 0.34, spandrelCol, true);
    E.addBox(-hw + 0.18, yRoof - 0.36, 0, 0.34, 1.68, bldg.d - 0.68, spandrelCol, true);
    E.addBox(hw - 0.18, yRoof - 0.36, 0, 0.34, 1.68, bldg.d - 0.68, spandrelCol, true);
    E.addBox(0, yRoof + 1.32, hd - 0.18, bldg.w, 0.10, 0.40, transomCol, true);
    E.addBox(0, yRoof + 1.32, -hd + 0.18, bldg.w, 0.10, 0.40, transomCol, true);
    E.addBox(-hw + 0.18, yRoof + 1.32, 0, 0.40, 0.10, bldg.d, transomCol, true);
    E.addBox(hw - 0.18, yRoof + 1.32, 0, 0.40, 0.10, bldg.d, transomCol, true);

    // Rooftop Elevator & Stairwell Penthouses + HVAC
    E.addBox(0, yRoof, -1.3, 10.2, 3.84, 6.0, '#475569');
    const swX0 = Math.min(2.0, hw - 7.4);
    E.addBox(swX0 + 3.1, yRoof, -hd + 3.55, 6.4, 3.44, 7.0, '#64748b');
    E.addBox(-hw * 0.52, yRoof, -hd * 0.42, 4.6, 2.0, 3.2, '#94a3b8', true);

    return E.finish();
}