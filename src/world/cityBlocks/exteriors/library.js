/**
 * File: src/world/cityBlocks/exteriors/library.js
 * True 3D Architectural Exterior Shell for the 3-Story Central Public Library
 *
 * Synced 1:1 with `interiors/library.js` and `interiors/libraryTerrace.js` so the Library's
 * raised +0.80 m sandstone reading terrace, grand portico, 3-story tall fenestration, and
 * 2-tier glazed skylight rotunda drum & lantern render crisply across the streamed city.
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

function addExtRampX(E, uxStart, uxEnd, uz, yStart, yEnd, width, col) {
    const steps = 8;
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
        E.addBox(midX, midY + 0.91, rz, slopeLen + 0.06, 0.06, 0.06, '#3b332b', true, 0, 0, rotZ);
        for (let p = 0; p <= 4; p++) {
            const frac = p / 4;
            E.addBox(uxStart + (uxEnd - uxStart) * frac, yStart + dy * frac, rz, 0.05, 0.94, 0.05, '#57534e', true);
        }
    }
}

export function buildLibraryExterior(ext, bldg) {
    const E = ext.startBuilding(bldg, 1);
    const hw = bldg.w * 0.5; // 28 m
    const hd = bldg.d * 0.5; // 24 m
    const fH = bldg.floorH || 4.6;
    const floors = bldg.floors || 3;
    const yTerrace = bldg.terraceH || 0.80;
    const y1 = yTerrace + 0.20; // 1.00 m
    const y2 = y1 + fH;         // 5.60 m
    const y3 = y1 + fH * 2;     // 10.20 m
    const yRoof = y1 + fH * floors; // 14.80 m
    const innerH1 = fH - 0.26;
    const innerH3 = fH - 0.28;
    const extT = 0.32;
    const inZ0 = -hd + extT;
    const inZ1 = hd - extT;
    const rotH = 8.0;

    const wallCol = bldg.col || '#ebe3d3';
    const trimCol = '#3b332b';
    const roofCol = bldg.roofCol || '#334155';
    const goldAcc = '#f59e0b';

    // A. Raised +0.80 m Sandstone Reading Terrace (64 m × 56 m, uz: -26.5 .. +29.5)
    E.addBox(0, -0.10, 1.5, 64.0, yTerrace + 0.10, 56.0, '#ddd5c5');
    E.addBox(0, 0.36, 29.54, 64.12, 0.14, 0.08, trimCol);
    E.addBox(0, 0.36, -26.54, 64.12, 0.14, 0.08, trimCol);
    E.addBox(-32.04, 0.36, 1.5, 0.08, 0.14, 56.08, trimCol);
    E.addBox(32.04, 0.36, 1.5, 0.08, 0.14, 56.08, trimCol);

    addExtStairZ(E, 0, 33.0, 29.5, 0.04, yTerrace, 14.0, '#d8d0c0');
    addExtStairZ(E, 0, -29.2, -26.5, 0.04, yTerrace, 3.4, '#d1c9ba');

    const addRailX = (x0, x1, uz) => {
        const len = Math.abs(x1 - x0);
        const cx = (x0 + x1) * 0.5;
        E.addBox(cx, yTerrace, uz, len, 0.14, 0.14, '#78716c', true);
        E.addGlass(cx, yTerrace + 0.14, uz, len, 0.84, 0.06, true);
        E.addBox(cx, yTerrace + 0.98, uz, len, 0.07, 0.14, trimCol, true);
    };
    const addRailZ = (z0, z1, ux) => {
        const len = Math.abs(z1 - z0);
        const cz = (z0 + z1) * 0.5;
        E.addBox(ux, yTerrace, cz, 0.14, 0.14, len, '#78716c', true);
        E.addGlass(ux, yTerrace + 0.14, cz, 0.06, 0.84, len, true);
        E.addBox(ux, yTerrace + 0.98, cz, 0.14, 0.07, len, trimCol, true);
    };
    addRailX(-31.75, -9.75, 29.35);
    addRailX(9.75, 31.75, 29.35);
    addRailX(-31.75, -1.80, -26.35);
    addRailX(1.80, 31.75, -26.35);
    addRailZ(-26.25, 29.25, -31.85);
    addRailZ(-26.25, 29.25, 31.85);
    for (const sx of [-31.85, 31.85]) {
        for (const sz of [-26.35, 29.35]) {
            E.addBox(sx, yTerrace, sz, 0.22, 1.08, 0.22, trimCol, true);
        }
    }

    for (const side of [-1, 1]) {
        // Cheek walls & warm lantern caps flanking front stairs
        E.addBox(side * 7.34, 0.04, 31.25, 0.64, 1.12, 3.55, '#d6cfc0');
        E.addEmissive(side * 7.34, 1.16, 32.78, 0.46, 0.24, 0.46, goldAcc);
        E.addBox(side * 7.34, 1.40, 32.78, 0.54, 0.08, 0.54, trimCol, true);

        // Smooth ADA ramps & top landing pads
        E.addBox(side * 8.68, 0, 30.65, 2.04, yTerrace, 2.30, '#d6cfc0');
        addExtRampX(E, side * 17.2, side * 9.70, 30.65, 0.04, yTerrace, 2.10, '#d6cfc0');
        E.addBox(side * 8.68, yTerrace, 31.72, 2.00, 0.14, 0.12, '#78716c', true);
        E.addGlass(side * 8.68, yTerrace + 0.14, 31.72, 1.96, 0.84, 0.06, true);
        E.addBox(side * 8.68, yTerrace + 0.98, 31.72, 2.04, 0.07, 0.12, trimCol, true);

        // Corner planters with ornamental trees
        for (const pz of [26.8, -23.8]) {
            const px = side * 29.3;
            E.addBox(px, yTerrace, pz, 2.6, 0.70, 2.6, '#d6cfc0');
            E.addBox(px, yTerrace + 0.70, pz, 2.76, 0.10, 2.76, '#e7e0d2');
            E.addCyl(px, yTerrace + 0.74, pz, 0.17, 1.20, '#5c4033');
            E.addCyl(px, yTerrace + 1.70, pz, 0.98, 1.50, '#3d7d47');
            E.addCyl(px, yTerrace + 2.76, pz, 0.62, 0.92, '#4d9454');
        }
        // Terrace reading benches & warm garden bollards
        E.addBox(side * 20.6, yTerrace, 27.2, 3.6, 0.46, 0.72, '#6b4c32');
        E.addBox(side * 29.8, yTerrace, 2.0, 0.72, 0.46, 3.8, '#6b4c32');
        for (const [bxB, bzB] of [[12.6, 25.8], [18.8, 25.8], [12.6, 28.4]]) {
            E.addBox(side * bxB, yTerrace, bzB, 0.22, 0.84, 0.22, trimCol, true);
            E.addEmissive(side * bxB, yTerrace + 0.84, bzB, 0.24, 0.18, 0.24, '#fbbf24');
            E.addBox(side * bxB, yTerrace + 1.02, bzB, 0.28, 0.07, 0.28, '#1e293b', true);
        }
    }

    // B. Main 3-Story Sandstone Shell + Synced Recessed Windows
    E.addBox(0, yTerrace, 0, bldg.w, 0.20, bldg.d, '#d6cfc0');

    // Floor 1 Perimeter Walls
    E.addWallX(-hw, hw, hd - 0.16, y1, fH, extT, wallCol, [
        { uCenter: 0, width: 5.2, yBottom: 0, yTop: 3.1, glass: false },
        { uCenter: -6.8, width: 4.6, yBottom: 0.72, yTop: 3.35, glass: true },
        { uCenter: 6.8, width: 4.6, yBottom: 0.72, yTop: 3.35, glass: true },
        { uCenter: -20.1, width: 10.6, yBottom: 0.72, yTop: 3.35, glass: true },
        { uCenter: 20.1, width: 10.6, yBottom: 0.72, yTop: 3.35, glass: true }
    ]);
    E.addWallX(-hw, hw, -hd + 0.16, y1, fH, extT, wallCol, [
        { uCenter: 0, width: 2.2, yBottom: 0, yTop: 2.55, glass: false },
        { uCenter: -7.2, width: 5.0, yBottom: 0.85, yTop: 3.35, glass: true },
        { uCenter: 7.2, width: 5.0, yBottom: 0.85, yTop: 3.35, glass: true }
    ]);
    for (const sx of [-1, 1]) {
        E.addWallZ(inZ0, inZ1, sx * (hw - 0.16), y1, fH, extT, wallCol, [
            { uCenter: 14.6, width: 11.0, yBottom: 0.78, yTop: 3.35, glass: true },
            { uCenter: -3.4, width: 11.0, yBottom: 0.78, yTop: 3.35, glass: true },
            { uCenter: -18.1, width: 6.0, yBottom: 0.90, yTop: 3.35, glass: true }
        ]);
    }
    E.addSlidingDoorVisual(0, y1, hd - 0.16, 5.2, 3.1, true, trimCol);
    E.addSolidDoorVisual(0, y1, -hd + 0.16, 2.2, 2.55, true, '#b91c1c', trimCol);

    // Floors 2 & 3 Perimeter Walls + Horizontal Sandstone Cornice Stringcourses
    for (let fl = 1; fl < floors; fl++) {
        const fy = fl === 1 ? y2 : y3;
        const fh = fl === floors - 1 ? innerH3 : fH;
        // Subtle architectural belt course separating stories
        E.addBox(0, fy - 0.18, hd + 0.08, bldg.w + 0.36, 0.24, 0.20, '#d6cfc0');
        E.addBox(0, fy - 0.18, -hd - 0.08, bldg.w + 0.36, 0.24, 0.20, '#d6cfc0');
        E.addBox(-hw - 0.08, fy - 0.18, 0, 0.20, 0.24, bldg.d + 0.36, '#d6cfc0');
        E.addBox(hw + 0.08, fy - 0.18, 0, 0.20, 0.24, bldg.d + 0.36, '#d6cfc0');

        E.addWallX(-hw, hw, hd - 0.16, fy, fh, extT, wallCol, [
            { uCenter: 0, width: 14.0, yBottom: 0.70, yTop: 3.45, glass: true },
            { uCenter: -20.1, width: 10.6, yBottom: 0.72, yTop: 3.45, glass: true },
            { uCenter: 20.1, width: 10.6, yBottom: 0.72, yTop: 3.45, glass: true }
        ]);
        E.addWallX(-hw, hw, -hd + 0.16, fy, fh, extT, wallCol, [
            { uCenter: 0, width: 11.0, yBottom: 0.85, yTop: 3.40, glass: true },
            { uCenter: -23.0, width: 5.4, yBottom: 0.85, yTop: 3.40, glass: true },
            { uCenter: 23.6, width: 5.0, yBottom: 0.85, yTop: 3.40, glass: true }
        ]);
        for (const sx of [-1, 1]) {
            E.addWallZ(inZ0, inZ1, sx * (hw - 0.16), fy, fh, extT, wallCol, [
                { uCenter: 14.6, width: 11.0, yBottom: 0.78, yTop: 3.45, glass: true },
                { uCenter: -3.4, width: 11.0, yBottom: 0.78, yTop: 3.45, glass: true },
                { uCenter: -18.1, width: 6.0, yBottom: 0.90, yTop: 3.40, glass: true }
            ]);
        }
    }

    // C. 6-Column Front Portico, Roof Cornice, Signboard & 2-Tier Skylight Rotunda Drum
    E.addBox(0, y1 - 0.22, hd + 2.1, 21.6, 0.22, 4.4, '#d6cfc0');
    E.addBox(0, y1 + innerH1, hd + 2.1, 21.2, 0.34, 4.2, trimCol, true);
    E.addEmissive(0, y1 + innerH1 + 0.06, hd + 4.26, 20.4, 0.22, 0.12, goldAcc);
    for (const cxOff of [-9.0, -5.4, -2.2, 2.2, 5.4, 9.0]) {
        E.addCyl(cxOff, y1, hd + 3.6, 0.34, innerH1, wallCol);
    }

    // Overhanging roof parapet & front fascia signboard
    E.addBox(0, yRoof - 0.28, 0, bldg.w + 0.56, 0.28, bldg.d + 0.56, roofCol);
    E.addBox(0, yRoof + 0.10, hd + 0.42, 28.0, 1.85, 0.80, '#1e293b');
    E.addEmissive(0, yRoof + 0.88, hd + 0.84, 24.4, 0.36, 0.20, goldAcc);

    // Tier 1 Glazed Clerestory Rotunda Drum (16 m × 16 m, 2.40 m high)
    const drumH = 2.40;
    E.addWallZ(-rotH, rotH, -rotH, yRoof, drumH, 0.24, trimCol, [{ uCenter: 0, width: rotH * 2 - 2.2, yBottom: 0.28, yTop: drumH - 0.20, glass: true }]);
    E.addWallZ(-rotH, rotH, rotH, yRoof, drumH, 0.24, trimCol, [{ uCenter: 0, width: rotH * 2 - 2.2, yBottom: 0.28, yTop: drumH - 0.20, glass: true }]);
    E.addWallX(-rotH, rotH, rotH, yRoof, drumH, 0.24, trimCol, [{ uCenter: 0, width: rotH * 2 - 2.2, yBottom: 0.28, yTop: drumH - 0.20, glass: true }]);
    E.addWallX(-rotH, rotH, -rotH, yRoof, drumH, 0.24, trimCol, [{ uCenter: 0, width: rotH * 2 - 2.2, yBottom: 0.28, yTop: drumH - 0.20, glass: true }]);

    // Tier 1 Roof Collar framing Tier 2 Lantern (9.6 m × 9.6 m, +1.35 m high)
    const lanH = 4.8;
    const lanY = yRoof + drumH;
    const lanTopH = 1.35;
    E.addBox(0, lanY - 0.18, (rotH + lanH) * 0.5, rotH * 2 + 0.3, 0.22, rotH - lanH + 0.15, roofCol, true);
    E.addBox(0, lanY - 0.18, -(rotH + lanH) * 0.5, rotH * 2 + 0.3, 0.22, rotH - lanH + 0.15, roofCol, true);
    E.addBox(-(rotH + lanH) * 0.5, lanY - 0.18, 0, rotH - lanH + 0.15, 0.22, lanH * 2, roofCol, true);
    E.addBox((rotH + lanH) * 0.5, lanY - 0.18, 0, rotH - lanH + 0.15, 0.22, lanH * 2, roofCol, true);

    E.addWallZ(-lanH, lanH, -lanH, lanY, lanTopH, 0.20, trimCol, [{ uCenter: 0, width: lanH * 2 - 1.4, yBottom: 0.18, yTop: lanTopH - 0.16, glass: true }]);
    E.addWallZ(-lanH, lanH, lanH, lanY, lanTopH, 0.20, trimCol, [{ uCenter: 0, width: lanH * 2 - 1.4, yBottom: 0.18, yTop: lanTopH - 0.16, glass: true }]);
    E.addWallX(-lanH, lanH, lanH, lanY, lanTopH, 0.20, trimCol, [{ uCenter: 0, width: lanH * 2 - 1.4, yBottom: 0.18, yTop: lanTopH - 0.16, glass: true }]);
    E.addWallX(-lanH, lanH, -lanH, lanY, lanTopH, 0.20, trimCol, [{ uCenter: 0, width: lanH * 2 - 1.4, yBottom: 0.18, yTop: lanTopH - 0.16, glass: true }]);
    E.addGlass(0, lanY + lanTopH - 0.08, 0, lanH * 2 + 0.3, 0.12, lanH * 2 + 0.3);
    E.addBox(0, lanY + lanTopH - 0.18, 0, lanH * 2 + 0.5, 0.22, 0.26, '#1e293b', true);
    E.addBox(0, lanY + lanTopH - 0.18, 0, 0.26, 0.22, lanH * 2 + 0.5, '#1e293b', true);

    return E.finish();
}
