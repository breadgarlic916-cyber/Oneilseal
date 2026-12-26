/**
 * File: src/world/cityBlocks/exteriors/landmarks.js
 * True 3D Architectural Exterior Shells for City Hall, Solstice Galleria Mall & Orbital Vault
 *
 * Synced 1:1 with their real walk-in interiors (`interiors/cityHall.js`, `cityHallTerrace.js`,
 * `interiors/shoppingMall.js`, `interiors/storage.js`) so landmark exteriors look 100%
 * complete from across the entire streamed city without loading interior rooms or props!
 */

/**
 * Helper: emit a crisp multi-step exterior staircase along canonical Z.
 */
function addExtStairZ(E, ux, uzStart, uzEnd, yStart, yEnd, width, col) {
    const steps = 6;
    const stepH = (yEnd - yStart) / steps;
    const stepD = (uzEnd - uzStart) / steps;
    const absD = Math.abs(stepD);
    const baseY = Math.min(yStart, yEnd) - 0.04;
    for (let i = 0; i < steps; i++) {
        const sz = uzStart + (i + 0.5) * stepD;
        const top = yStart + (i + 1) * stepH;
        E.addBox(ux, baseY, sz, width, top - baseY, absD + 0.04, col);
    }
}

/**
 * Helper: emit a crisp multi-step exterior staircase along canonical X.
 */
function addExtStairX(E, uxStart, uxEnd, uz, yStart, yEnd, width, col) {
    const steps = 6;
    const stepH = (yEnd - yStart) / steps;
    const stepD = (uxEnd - uxStart) / steps;
    const absD = Math.abs(stepD);
    const baseY = Math.min(yStart, yEnd) - 0.04;
    for (let i = 0; i < steps; i++) {
        const sx = uxStart + (i + 0.5) * stepD;
        const top = yStart + (i + 1) * stepH;
        E.addBox(sx, baseY, uz, absD + 0.04, top - baseY, width, col);
    }
}

/**
 * Helper: emit a sloped ADA ramp + handrails along canonical X (matches `cityHallTerrace.js`).
 */
function addExtRampX(E, uxStart, uxEnd, uz, yStart, yEnd, width, col) {
    const steps = 10;
    const stepD = (uxEnd - uxStart) / steps;
    const absD = Math.abs(stepD);
    const baseY = Math.min(yStart, yEnd) - 0.04;
    for (let i = 0; i < steps; i++) {
        const t = (i + 0.5) / steps;
        const sx = uxStart + (uxEnd - uxStart) * t;
        const top = yStart + (yEnd - yStart) * t;
        E.addBox(sx, baseY, uz, absD + 0.04, top - baseY, width, col);
    }
    const dx = (uxEnd - uxStart) * E.mirror;
    const dy = yEnd - yStart;
    const slopeLen = Math.hypot(dx, dy);
    const rotZ = Math.atan2(dy, dx);
    const midX = (uxStart + uxEnd) * 0.5;
    const midY = (yStart + yEnd) * 0.5;
    for (const rs of [-1, 1]) {
        const rz = uz + rs * (width * 0.5 - 0.06);
        E.addBox(midX, midY + 0.91, rz, slopeLen + 0.06, 0.06, 0.06, '#334155', true, 0, 0, rotZ);
        for (let p = 0; p <= 4; p++) {
            const frac = p / 4;
            E.addBox(uxStart + (uxEnd - uxStart) * frac, yStart + dy * frac, rz, 0.05, 0.94, 0.05, '#475569', true);
        }
    }
}

/* ============================================================================
 * 1. CITY HALL — FULL +1.20 m CIVIC TERRACE, PORTICO, RECESSED WINDOWS & ROTUNDA
 * ============================================================================ */
export function buildCityHallExterior(ext, bldg) {
    const E = ext.startBuilding(bldg, 1);
    const hw = bldg.w * 0.5; // 29 m
    const hd = bldg.d * 0.5; // 22 m
    const fH = bldg.floorH || 5.0;
    const yTerrace = bldg.terraceH || 1.20;
    const y1 = yTerrace + 0.20;
    const y2 = y1 + fH;
    const yRoof = y1 + fH * 2;
    const innerH1 = fH - 0.26;
    const innerH2 = fH - 0.28;
    const extT = 0.32;
    const inZ0 = -hd + extT;
    const inZ1 = hd - extT;
    const rotH = 7.0;

    // A. Raised +1.20 m Travertine Civic Terrace (`68 m × 56.5 m`), Grand Stairs, ADA Ramps & Grounds
    E.addBox(0, -0.10, 2.75, 68.0, yTerrace + 0.10, 56.5, '#d8d2c5');
    E.addBox(0, 0.50, 31.04, 68.12, 0.18, 0.08, '#475569');
    E.addBox(0, 0.50, -25.54, 68.12, 0.18, 0.08, '#475569');
    E.addBox(-34.04, 0.50, 2.75, 0.08, 0.18, 56.58, '#475569');
    E.addBox(34.04, 0.50, 2.75, 0.08, 0.18, 56.58, '#475569');

    addExtStairZ(E, 0, 35.8, 31.0, 0.04, yTerrace, 15.6, '#d6d0c4');
    addExtStairZ(E, 0, -28.9, -25.5, 0.04, yTerrace, 3.6, '#cbd5e1');

    const addRailX = (x0, x1, uz) => {
        const len = Math.abs(x1 - x0);
        const cx = (x0 + x1) * 0.5;
        E.addBox(cx, yTerrace, uz, len, 0.14, 0.14, '#64748b', true);
        E.addGlass(cx, yTerrace + 0.14, uz, len, 0.86, 0.06, true);
        E.addBox(cx, yTerrace + 1.00, uz, len, 0.07, 0.14, '#334155', true);
    };
    const addRailZ = (z0, z1, ux) => {
        const len = Math.abs(z1 - z0);
        const cz = (z0 + z1) * 0.5;
        E.addBox(ux, yTerrace, cz, 0.14, 0.14, len, '#64748b', true);
        E.addGlass(ux, yTerrace + 0.14, cz, 0.06, 0.86, len, true);
        E.addBox(ux, yTerrace + 1.00, cz, 0.14, 0.07, len, '#334155', true);
    };
    addRailX(-33.75, -10.88, 30.85);
    addRailX(10.88, 33.75, 30.85);
    addRailX(-33.75, -1.90, -25.35);
    addRailX(1.90, 33.75, -25.35);
    addRailZ(-25.25, 30.75, -33.85);
    addRailZ(-25.25, 30.75, 33.85);
    for (const sx of [-33.85, 33.85]) {
        for (const sz of [-25.35, 30.85]) E.addBox(sx, yTerrace, sz, 0.22, 1.10, 0.22, '#334155', true);
    }

    for (const side of [-1, 1]) {
        E.addBox(side * 8.15, 0.04, 33.4, 0.68, 1.46, 4.85, '#cbd5e1');
        E.addEmissive(side * 8.15, 1.50, 35.55, 0.50, 0.28, 0.50, '#38bdf8');
        E.addBox(side * 8.15, 1.78, 35.55, 0.58, 0.08, 0.58, '#334155', true);

        E.addBox(side * 9.65, 0, 32.2, 2.35, yTerrace, 2.40, '#cbd5e1');
        addExtRampX(E, side * 20.4, side * 10.82, 32.2, 0.04, yTerrace, 2.20, '#cbd5e1');
        E.addBox(side * 9.65, yTerrace, 33.32, 2.30, 0.14, 0.12, '#64748b', true);
        E.addGlass(side * 9.65, yTerrace + 0.14, 33.32, 2.26, 0.86, 0.06, true);
        E.addBox(side * 9.65, yTerrace + 1.00, 33.32, 2.34, 0.07, 0.12, '#334155', true);

        // 4 Corner Planters with Ornamental Trees
        for (const pz of [28.2, -22.8]) {
            const px = side * 31.0;
            E.addBox(px, yTerrace, pz, 2.8, 0.72, 2.8, '#cbd5e1');
            E.addBox(px, yTerrace + 0.72, pz, 2.96, 0.10, 2.96, '#e2e8f0');
            E.addCyl(px, yTerrace + 0.76, pz, 0.18, 1.25, '#5c4033');
            E.addCyl(px, yTerrace + 1.75, pz, 1.02, 1.55, '#3d7d47');
            E.addCyl(px, yTerrace + 2.85, pz, 0.66, 0.95, '#4d9454');
        }
        // 2 Civic Obelisk Flagpoles
        const ox = side * 15.2;
        E.addBox(ox, yTerrace, 28.4, 1.38, 0.78, 1.38, '#cbd5e1');
        E.addBox(ox, yTerrace + 0.78, 28.4, 1.50, 0.10, 1.50, '#475569');
        E.addCyl(ox, yTerrace + 0.88, 28.4, 0.11, 6.0, '#94a3b8');
        E.addEmissive(ox, yTerrace + 6.88, 28.4, 0.40, 0.40, 0.40, '#38bdf8');
        // 4 Terrace Benches & 6 Illuminated Bollards
        E.addBox(side * 23.2, yTerrace, 28.6, 3.6, 0.46, 0.72, '#7a5c3a');
        E.addBox(side * 31.6, yTerrace, 4.0, 0.72, 0.46, 3.6, '#7a5c3a');
        for (const [bxB, bzB] of [[12.8, 25.4], [20.4, 25.4], [12.8, 29.5]]) {
            E.addBox(side * bxB, yTerrace, bzB, 0.24, 0.88, 0.24, '#334155', true);
            E.addEmissive(side * bxB, yTerrace + 0.88, bzB, 0.26, 0.18, 0.26, '#38bdf8');
            E.addBox(side * bxB, yTerrace + 1.06, bzB, 0.30, 0.08, 0.30, '#1e293b', true);
        }
    }

    // B. Main 2-Story Limestone Building + Recessed Backing Core + Exact Floor 1 & 2 Windows
    // B. Main 2-Story Limestone Building + Exact Floor 1 & 2 Windows (no interior window blocking!)
    E.addBox(0, yTerrace, 0, bldg.w, 0.20, bldg.d, '#cbd5e1');

    // Floor 1 Perimeter Walls
    E.addWallX(-hw, hw, hd - 0.16, y1, fH, extT, '#e6e2d8', [
        { uCenter: 0, width: 4.8, yBottom: 0, yTop: 3.1, glass: false },
        { uCenter: -6.4, width: 4.4, yBottom: 0.75, yTop: 3.5, glass: true },
        { uCenter: 6.4, width: 4.4, yBottom: 0.75, yTop: 3.5, glass: true },
        { uCenter: -20.1, width: 11.6, yBottom: 0.75, yTop: 3.5, glass: true },
        { uCenter: 20.1, width: 11.6, yBottom: 0.75, yTop: 3.5, glass: true }
    ]);
    E.addWallX(-hw, hw, -hd + 0.16, y1, fH, extT, '#e6e2d8', [
        { uCenter: 0, width: 2.2, yBottom: 0, yTop: 2.55, glass: false }
    ]);
    E.addWallZ(inZ0, inZ1, -hw + 0.16, y1, fH, extT, '#e6e2d8', [
        { uCenter: -2.0, width: 10.0, yBottom: 0.85, yTop: 3.5, glass: true },
        { uCenter: 12.5, width: 10.0, yBottom: 0.85, yTop: 3.5, glass: true }
    ]);
    E.addWallZ(inZ0, inZ1, hw - 0.16, y1, fH, extT, '#e6e2d8', [
        { uCenter: -2.0, width: 10.0, yBottom: 0.85, yTop: 3.5, glass: true },
        { uCenter: 12.5, width: 10.0, yBottom: 0.85, yTop: 3.5, glass: true }
    ]);
    E.addSlidingDoorVisual(0, y1, hd - 0.16, 4.8, 3.1, true, '#334155');
    E.addSolidDoorVisual(0, y1, -hd + 0.16, 2.2, 2.55, true, '#b91c1c', '#334155');

    // Floor 2 Perimeter Walls
    E.addWallX(-hw, hw, hd - 0.16, y2, innerH2, extT, '#e6e2d8', [
        { uCenter: 0, width: 12.0, yBottom: 0.75, yTop: 3.6, glass: true },
        { uCenter: -20.1, width: 11.6, yBottom: 0.75, yTop: 3.6, glass: true },
        { uCenter: 20.1, width: 11.6, yBottom: 0.75, yTop: 3.6, glass: true }
    ]);
    E.addWallX(-hw, hw, -hd + 0.16, y2, innerH2, extT, '#e6e2d8', [
        { uCenter: 0, width: 12.0, yBottom: 1.0, yTop: 3.5, glass: true }
    ]);
    E.addWallZ(inZ0, inZ1, -hw + 0.16, y2, innerH2, extT, '#e6e2d8', [
        { uCenter: -2.0, width: 10.0, yBottom: 0.85, yTop: 3.5, glass: true },
        { uCenter: 12.5, width: 10.0, yBottom: 0.85, yTop: 3.5, glass: true },
        { uCenter: -16.6, width: 5.0, yBottom: 1.0, yTop: 3.5, glass: true }
    ]);
    E.addWallZ(inZ0, inZ1, hw - 0.16, y2, innerH2, extT, '#e6e2d8', [
        { uCenter: -2.0, width: 10.0, yBottom: 0.85, yTop: 3.5, glass: true },
        { uCenter: 12.5, width: 10.0, yBottom: 0.85, yTop: 3.5, glass: true },
        { uCenter: -16.6, width: 5.0, yBottom: 1.0, yTop: 3.5, glass: true }
    ]);

    // C. Portico, Cornice, Roof Deck, Signboard & Glazed Skylight Rotunda Drum
    E.addBox(0, y1 - 0.22, hd + 2.2, 22.4, 0.22, 4.6, '#cbd5e1');
    E.addBox(0, y1 + innerH1, hd + 2.2, 22.0, 0.34, 4.4, '#1e293b', true);
    E.addEmissive(0, y1 + innerH1 - 0.03, hd + 4.3, 21.2, 0.24, 0.22, '#38bdf8');
    for (const cxOff of [-9.5, -5.7, -2.4, 2.4, 5.7, 9.5]) {
        E.addBox(cxOff, y1, hd + 3.8, 0.65, innerH1, 0.65, '#e6e2d8');
    }

    E.addBox(0, yRoof - 0.28, 0, bldg.w + 0.24, 0.28, bldg.d + 0.24, '#475569');
    E.addBox(0, yTerrace + 10.45, hd + 0.42, 28.0, 1.95, 0.80, '#0f172a');
    E.addEmissive(0, yTerrace + 11.25, hd + 0.84, 24.0, 0.36, 0.20, '#38bdf8');

    const skyH = 2.20;
    E.addWallZ(-rotH, rotH, -rotH, yRoof, skyH, 0.24, '#334155', [{ uCenter: 0, width: rotH * 2 - 2.0, yBottom: 0.25, yTop: skyH - 0.18, glass: true }]);
    E.addWallZ(-rotH, rotH, rotH, yRoof, skyH, 0.24, '#334155', [{ uCenter: 0, width: rotH * 2 - 2.0, yBottom: 0.25, yTop: skyH - 0.18, glass: true }]);
    E.addWallX(-rotH, rotH, rotH, yRoof, skyH, 0.24, '#334155', [{ uCenter: 0, width: rotH * 2 - 2.0, yBottom: 0.25, yTop: skyH - 0.18, glass: true }]);
    E.addWallX(-rotH, rotH, -rotH, yRoof, skyH, 0.24, '#334155', [{ uCenter: 0, width: rotH * 2 - 2.0, yBottom: 0.25, yTop: skyH - 0.18, glass: true }]);
    E.addGlass(0, yRoof + skyH - 0.10, 0, rotH * 2 + 0.4, 0.14, rotH * 2 + 0.4);
    E.addBox(0, yRoof + skyH - 0.22, 0, rotH * 2 + 0.6, 0.26, 0.34, '#1e293b', true);
    E.addBox(0, yRoof + skyH - 0.22, 0, 0.34, 0.26, rotH * 2 + 0.6, '#1e293b', true);

    return E.finish();
}

/* ============================================================================
 * 2. SOLSTICE GALLERIA MALL — 2-STORY LIMESTONE, SKYLIGHT MONITOR & 3-BAY DOCK
 * ============================================================================ */
export function buildMallExterior(ext, bldg) {
    const E = ext.startBuilding(bldg, 1);
    const hw = bldg.w * 0.5; // 52 m
    const hd = bldg.d * 0.5; // 32 m
    const fH = bldg.floorH || 5.4;
    const y1 = 0.28;
    const y2 = y1 + fH;
    const yRoof = y1 + fH * 2;
    const innerH2 = fH - 0.28;
    const extT = 0.32;
    const inZ0 = -hd + extT;
    const inZ1 = hd - extT;
    const atrHX = 11.0;
    const atrHZ = 18.0;

    E.addBox(0, -0.16, 0, bldg.w, y1 + 0.16, bldg.d, '#94a3b8');

    // Floor 1 & Floor 2 Limestone Perimeter Walls with exact window/door openings
    E.addWallX(-hw, hw, hd - 0.16, y1, fH, extT, '#e8e4dc', [
        { uCenter: 0, width: 5.6, yBottom: 0, yTop: 3.2, glass: false },
        { uCenter: -14.0, width: 15.0, yBottom: 0.75, yTop: 3.8, glass: true },
        { uCenter: 14.0, width: 15.0, yBottom: 0.75, yTop: 3.8, glass: true },
        { uCenter: -36.0, width: 14.0, yBottom: 0.85, yTop: 3.6, glass: true },
        { uCenter: 36.0, width: 14.0, yBottom: 0.85, yTop: 3.6, glass: true }
    ]);
    E.addWallX(-hw, hw, -hd + 0.16, y1, fH, extT, '#e8e4dc', [
        { uCenter: -40, width: 2.2, yBottom: 0, yTop: 2.55, glass: false },
        { uCenter: 40, width: 2.2, yBottom: 0, yTop: 2.55, glass: false }
    ]);
    E.addWallZ(inZ0, inZ1, -hw + 0.16, y1, fH, extT, '#e8e4dc', [{ uCenter: 26.8, width: 4.4, yBottom: 0, yTop: 3.0, glass: false }]);
    E.addWallZ(inZ0, inZ1, hw - 0.16, y1, fH, extT, '#e8e4dc', [{ uCenter: 26.8, width: 4.4, yBottom: 0, yTop: 3.0, glass: false }]);

    E.addWallX(-hw, hw, hd - 0.16, y2, innerH2, extT, '#e8e4dc', [
        { uCenter: 0, width: 16.0, yBottom: 0.75, yTop: 3.85, glass: true },
        { uCenter: -22.0, width: 16.0, yBottom: 0.95, yTop: 3.75, glass: true },
        { uCenter: 22.0, width: 16.0, yBottom: 0.95, yTop: 3.75, glass: true },
        { uCenter: -41.0, width: 12.0, yBottom: 0.95, yTop: 3.65, glass: true },
        { uCenter: 41.0, width: 12.0, yBottom: 0.95, yTop: 3.65, glass: true }
    ]);
    E.addWallX(-hw, hw, -hd + 0.16, y2, innerH2, extT, '#e8e4dc', [
        { uCenter: 0, width: 18.0, yBottom: 1.4, yTop: 3.6, glass: true },
        { uCenter: -24.0, width: 12.0, yBottom: 1.4, yTop: 3.6, glass: true },
        { uCenter: 24.0, width: 12.0, yBottom: 1.4, yTop: 3.6, glass: true }
    ]);
    E.addBox(-hw + 0.16, y2, 0, extT, innerH2, bldg.d - extT * 2, '#e8e4dc');
    E.addBox(hw - 0.16, y2, 0, extT, innerH2, bldg.d - extT * 2, '#e8e4dc');

    // Doors, Canopies & Illuminated Signboard
    E.addSlidingDoorVisual(0, y1, hd - 0.16, 5.6, 3.2, true, '#334155');
    E.addSlidingDoorVisual(-hw + 0.16, y1, 26.8, 4.4, 3.0, false, '#334155');
    E.addSlidingDoorVisual(hw - 0.16, y1, 26.8, 4.4, 3.0, false, '#334155');
    E.addSolidDoorVisual(-40, y1, -hd + 0.16, 2.2, 2.55, true, '#b91c1c', '#334155');
    E.addSolidDoorVisual(40, y1, -hd + 0.16, 2.2, 2.55, true, '#b91c1c', '#334155');

    E.addBox(0, 4.15, hd + 2.1, 18.0, 0.32, 4.2, '#1e293b', true);
    E.addEmissive(0, 4.10, hd + 4.1, 17.2, 0.24, 0.24, '#38bdf8');
    E.addBox(-8.4, 0, hd + 3.8, 0.45, 4.15, 0.45, '#475569', true);
    E.addBox(8.4, 0, hd + 3.8, 0.45, 4.15, 0.45, '#475569', true);
    for (const sSide of [-1, 1]) {
        E.addBox(sSide * (hw + 1.4), 3.75, 26.8, 2.8, 0.28, 10.0, '#1e293b', true);
        E.addEmissive(sSide * (hw + 2.75), 3.72, 26.8, 0.20, 0.20, 9.2, '#38bdf8');
    }

    E.addBox(0, yRoof - 0.28, 0, bldg.w + 0.24, 0.28, bldg.d + 0.24, '#475569');
    E.addBox(0, 11.2, hd + 0.42, 40.0, 2.5, 0.85, '#0f172a');
    E.addEmissive(0, 12.25, hd + 0.88, 35.0, 0.48, 0.20, '#38bdf8');
    E.addEmissive(0, 11.60, hd + 0.88, 26.0, 0.26, 0.20, '#f59e0b');

    // Raised Skylight Atrium Monitor Roof
    const skyH = 1.95;
    E.addWallZ(-atrHZ, atrHZ, -atrHX, yRoof, skyH, 0.24, '#334155', [{ uCenter: 0, width: atrHZ * 2 - 2.0, yBottom: 0.25, yTop: skyH - 0.18, glass: true }]);
    E.addWallZ(-atrHZ, atrHZ, atrHX, yRoof, skyH, 0.24, '#334155', [{ uCenter: 0, width: atrHZ * 2 - 2.0, yBottom: 0.25, yTop: skyH - 0.18, glass: true }]);
    E.addWallX(-atrHX, atrHX, atrHZ, yRoof, skyH, 0.24, '#334155', [{ uCenter: 0, width: atrHX * 2 - 2.0, yBottom: 0.25, yTop: skyH - 0.18, glass: true }]);
    E.addWallX(-atrHX, atrHX, -atrHZ, yRoof, skyH, 0.24, '#334155', [{ uCenter: 0, width: atrHX * 2 - 2.0, yBottom: 0.25, yTop: skyH - 0.18, glass: true }]);
    E.addGlass(0, yRoof + skyH - 0.10, 0, atrHX * 2 + 0.4, 0.14, atrHZ * 2 + 0.4);
    for (let rz = -15; rz <= 15; rz += 6) E.addBox(0, yRoof + skyH - 0.22, rz, atrHX * 2 + 0.6, 0.26, 0.30, '#1e293b', true);

    // Rear Raised +1.22 m 3-Bay Freight Loading Dock, Steps, Canopy, Doors, Bumpers & Bollards
    E.addBox(0, 0, -hd - 1.8, 48.0, 1.22, 3.6, '#94a3b8');
    E.addBox(0, 5.45, -hd - 2.0, 48.4, 0.34, 4.0, '#334155', true);
    addExtStairX(E, -27.2, -24.0, -hd - 1.8, 0.12, 1.22, 2.8, '#cbd5e1');
    for (const dx of [-16, 0, 16]) {
        E.addBox(dx, 1.22, -hd - 0.04, 3.6, 3.85, 0.16, '#1e293b', true);
        E.addBox(dx - 1.85, 0.10, -hd - 3.65, 0.36, 1.15, 0.42, '#0f172a');
        E.addBox(dx + 1.85, 0.10, -hd - 3.65, 0.36, 1.15, 0.42, '#0f172a');
        E.addBox(dx - 2.35, 0.0, -hd - 3.95, 0.28, 1.25, 0.28, '#facc15');
        E.addBox(dx + 2.35, 0.0, -hd - 3.95, 0.28, 1.25, 0.28, '#facc15');
    }

    return E.finish();
}

/* ============================================================================
 * 3. ORBITAL VAULT MOVING & STORAGE — 3-STORY FACADE & PANORAMIC PENTHOUSE CROWN
 * ============================================================================ */
export function buildStorageExterior(ext, bldg) {
    const E = ext.startBuilding(bldg, 1);
    const hw = bldg.w * 0.5; // 33 m
    const hd = bldg.d * 0.5; // 24 m
    const fH = bldg.floorH || 4.6;
    const yBase = 0.28;
    const roofT = 0.30;
    const extT = 0.32;
    const inZ0 = -hd + extT;
    const inZ1 = hd - extT;
    const y2 = yBase + fH;
    const y3 = yBase + fH * 2;
    const innerH3 = fH - roofT;
    const yRoof = yBase + fH * 3;

    E.addBox(0, -0.16, 0, bldg.w, yBase + 0.16, bldg.d, '#94a3b8');

    // Floor 1 & Floor 2 Walls
    E.addWallX(-hw, hw, hd - 0.16, yBase, fH, extT, '#e2e8f0', [
        { uCenter: 0, width: 4.4, yBottom: 0, yTop: 3.0, glass: false },
        { uCenter: -12.0, width: 14.0, yBottom: 0.85, yTop: 3.5, glass: true },
        { uCenter: 12.0, width: 14.0, yBottom: 0.85, yTop: 3.5, glass: true }
    ]);
    E.addWallX(-hw, hw, -hd + 0.16, yBase, fH, extT, '#e2e8f0', [{ uCenter: 0, width: 2.2, yBottom: 0, yTop: 2.55, glass: false }]);
    E.addBox(-hw + 0.16, yBase, 0, extT, fH * 2, bldg.d - extT * 2, '#e2e8f0');
    E.addBox(hw - 0.16, yBase, 0, extT, fH * 2, bldg.d - extT * 2, '#e2e8f0');

    E.addWallX(-hw, hw, hd - 0.16, y2, fH, extT, '#e2e8f0', [
        { uCenter: -12.0, width: 15.0, yBottom: 1.0, yTop: 3.3, glass: true },
        { uCenter: 0, width: 6.0, yBottom: 1.0, yTop: 3.3, glass: true },
        { uCenter: 12.0, width: 15.0, yBottom: 1.0, yTop: 3.3, glass: true }
    ]);
    E.addBox(0, y2, -hd + 0.16, bldg.w, fH, extT, '#e2e8f0');

    // Floor 3 Panoramic Dark-Slate Sovereign Penthouse Crown
    E.addWallX(-hw, hw, hd - 0.16, y3, innerH3, extT, '#1e293b', [
        { uCenter: -12.0, width: 16.0, yBottom: 0.65, yTop: 3.55, glass: true },
        { uCenter: 0, width: 5.8, yBottom: 0.65, yTop: 3.55, glass: true },
        { uCenter: 12.0, width: 16.0, yBottom: 0.65, yTop: 3.55, glass: true }
    ]);
    E.addWallX(-hw, hw, -hd + 0.16, y3, innerH3, extT, '#1e293b', [
        { uCenter: -20.0, width: 16.0, yBottom: 0.65, yTop: 3.55, glass: true },
        { uCenter: 0, width: 16.0, yBottom: 0.65, yTop: 3.55, glass: true },
        { uCenter: 20.0, width: 16.0, yBottom: 0.65, yTop: 3.55, glass: true }
    ]);
    E.addWallZ(inZ0, inZ1, -hw + 0.16, y3, innerH3, extT, '#1e293b', [
        { uCenter: -13.5, width: 15.0, yBottom: 0.65, yTop: 3.55, glass: true },
        { uCenter: 3.5, width: 15.0, yBottom: 0.65, yTop: 3.55, glass: true }
    ]);
    E.addWallZ(inZ0, inZ1, hw - 0.16, y3, innerH3, extT, '#1e293b', [
        { uCenter: -13.5, width: 15.0, yBottom: 0.65, yTop: 3.55, glass: true },
        { uCenter: 3.5, width: 15.0, yBottom: 0.65, yTop: 3.55, glass: true }
    ]);

    // Doors, Architectural Bands, Canopy & Roof Signboard
    E.addSlidingDoorVisual(0, yBase, hd - 0.16, 4.4, 3.0, true, '#334155');
    E.addSolidDoorVisual(0, yBase, -hd + 0.16, 2.2, 2.55, true, '#b91c1c', '#334155');
    E.addBox(0, 3.65, hd + 1.65, 11.0, 0.28, 3.3, '#334155', true);
    E.addBox(0, 4.65, hd + 0.20, bldg.w + 0.8, 0.55, 0.5, '#334155');
    E.addBox(0, 9.25, hd + 0.28, bldg.w + 1.0, 0.35, 0.4, '#f97316');
    E.addBox(0, yRoof - roofT, 0, bldg.w + 0.24, roofT, bldg.d + 0.24, '#475569');
    E.addBox(0, 12.95, hd + 0.32, bldg.w + 1.2, 1.35, 0.85, '#0f172a');
    E.addBox(0, 14.2, hd + 0.42, 38, 2.5, 0.95, '#0f172a');
    E.addEmissive(0, 15.1, hd + 0.92, 34, 0.55, 0.24, '#38bdf8');

    return E.finish();
}