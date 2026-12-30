/**
 * File: src/world/holodeck/courses/overwalkBlocks/overwalkCivicLibrary.js
 * 2-Story Classical Overwalk Central Library (Standardized Civic Hall System Prototype)
 * for Sim 3 • Module 7: Tier L Overwalk Civic Block (`92 × 60 m`)
 *
 * Standardized Entrance-Relative Civic Hall Addressing (entering South Front Doors facing North):
 *  - Front-Left  (-X, +Z) -> Hall 1A (F1) / Hall 2A (F2)
 *  - Rear-Left   (-X, -Z) -> Hall 1B (F1) / Hall 2B (F2)
 *  - Front-Right (+X, +Z) -> Hall 1C (F1) / Hall 2C (F2)
 *  - Rear-Right  (+X, -Z) -> Hall 1D (F1) / Hall 2D (F2)
 *
 * Features a 2-story `14 × 12 m` sunlit Atrium Rotunda, 8 classical sandstone columns/floor,
 * stepped Astrolabe Floor Medallion, Floor 2 mitered glass & walnut mezzanine balustrade,
 * 8 walk-in subject halls, Rear Switchback Stairwell, Panoramic Glass Elevator, and Dual
 * Public Restrooms per floor (`buildPublicRestroom` with `entrySide: '+z'`).
 */

import { getCivicHallCode } from '../../../architecture/spatialSpecs.js';
import { addWallSpan, makeWallFace, mountSignOnWall, addInteriorFloorFinish } from '../../../architecture/roomTopology.js';
import { buildPublicRestroom } from '../../../architecture/prefabs/publicRestroom.js';
import { addCivicSwitchbackFlight } from './overwalkCivicBase.js';

const BOOK_COLORS = ['#7c2d12', '#1e3a5f', '#14532d', '#581c87', '#78350f', '#1e293b'];

/**
 * Add a classical sandstone column with stepped plinth & capital (strictly non-overlapping!).
 */
function addClassicalColumn(H, cx, y0, cz, h, radius = 0.34) {
    const baseH = 0.24;
    const capH = 0.24;
    H.addBox(cx, y0, cz, radius * 2.5, baseH, radius * 2.5, '#cbd5e1', true);
    H.addCyl(cx, y0 + baseH, cz, radius, h - baseH - capH, '#e5ded0', true, {}, 16);
    H.addBox(cx, y0 + h - capH, cz, radius * 2.6, capH, radius * 2.6, '#cbd5e1', false);
}

/**
 * Build the Classical Limestone Exterior Shell (`54 × 36 m`, `x = ±27, z = -25..+11`, `extT = 0.24`).
 * Every interior wall terminates squarely into a solid limestone pier (`INT-04`).
 */
function addLibraryExteriorShell(H, yBase, innerH, floorH, isGroundFloor) {
    const extT = 0.24;
    const stone = '#e5ded0';
    const trim = '#5c4028';

    // 1. South Front Facade (`z = +10.88`, `x = -27..+27`, solid piers at ±11.40 wing walls!)
    if (isGroundFloor) {
        addWallSpan(H, {
            axis: 'x', fixedCoord: 10.88, start: -27.0, end: 27.0, y0: yBase, h: innerH, t: extT, color: stone,
            openings: [
                { s0: -25.2, s1: -12.6, y0: yBase + 0.72, y1: yBase + 3.65 },
                { s0: -10.2, s1:  -4.4, y0: yBase + 0.72, y1: yBase + 3.65 },
                { s0:  -2.8, s1:   2.8, y0: yBase,        y1: yBase + 3.45, thresholdColor: '#94a3b8' }, // Grand Main Entrance!
                { s0:   4.4, s1:  10.2, y0: yBase + 0.72, y1: yBase + 3.65 },
                { s0:  12.6, s1:  25.2, y0: yBase + 0.72, y1: yBase + 3.65 }
            ]
        });
        for (const [gx, gw] of [[-18.9, 12.6], [-7.3, 5.8], [7.3, 5.8], [18.9, 12.6]]) {
            H.addGlass(gx, yBase + 0.72, 10.88, gw, 2.93, 0.06, true, '#bae6fd');
        }
        // Monumental Front Classical Portico Colonnade (`z = +11.00..+13.40`, strictly clear of `±11.4` pilasters!)
        H.addBox(0.0, yBase + innerH - 0.34, 12.20, 22.2, 0.34, 2.40, '#d6cfc2', false);
        H.addBox(0.0, yBase + innerH - 0.34, 13.44, 22.2, 0.14, 0.08, trim, false);
        for (const px of [-10.0, -6.4, -3.2, 3.2, 6.4, 10.0]) {
            addClassicalColumn(H, px, yBase, 12.90, innerH - 0.34, 0.30);
        }
        H.addSign(0.0, yBase + innerH - 0.08, 13.54, 10.6, 0.68, 0, 1,
            'OVERWALK CENTRAL LIBRARY • CIVIC BLOCK', 'STANDARDIZED HALL SYSTEM: 1A–1D • 2A–2D • SUNLIT ROTUNDA', '#facc15');
    } else {
        addWallSpan(H, {
            axis: 'x', fixedCoord: 10.88, start: -27.0, end: 27.0, y0: yBase, h: innerH, t: extT, color: stone,
            openings: [
                { s0: -25.2, s1: -12.6, y0: yBase + 0.72, y1: yBase + 3.65 },
                { s0:  -9.6, s1:   9.6, y0: yBase + 0.72, y1: yBase + 3.65 },
                { s0:  12.6, s1:  25.2, y0: yBase + 0.72, y1: yBase + 3.65 }
            ]
        });
        for (const [gx, gw] of [[-18.9, 12.6], [0.0, 19.2], [18.9, 12.6]]) {
            H.addGlass(gx, yBase + 0.72, 10.88, gw, 2.93, 0.06, true, '#bae6fd');
        }
    }

    // 2. North Rear Facade (`z = -24.88`, solid across stairwell `-27..-14` & restrooms `+2.6..+27`, sunlit window strictly in open West Rear Gallery `-12..-3` -> `INT-04`!)
    addWallSpan(H, {
        axis: 'x', fixedCoord: -24.88, start: -27.0, end: 27.0, y0: yBase, h: innerH, t: extT, color: stone,
        openings: [
            { s0: -12.0, s1: -3.0, y0: yBase + 0.80, y1: yBase + 3.65 }
        ]
    });
    H.addGlass(-7.5, yBase + 0.80, -24.88, 9.0, 2.85, 0.06, true, '#bae6fd');

    // 3. West & East Side Facades (`x = ±26.88`, `z = -24.76..+10.76`, solid piers strictly at `z = -2.50` & `z = -16.50`!)
    for (const sx of [-1, 1]) {
        addWallSpan(H, {
            axis: 'z', fixedCoord: sx * 26.88, start: -24.76, end: 10.76, y0: yBase, h: innerH, t: extT, color: stone,
            openings: [
                { s0: -15.4, s1: -3.6, y0: yBase + 0.72, y1: yBase + 3.65 }, // Rear Halls (B / D) tall windows
                { s0:  -1.4, s1:  9.2, y0: yBase + 0.72, y1: yBase + 3.65 }  // Front Halls (A / C) tall windows
            ]
        });
        H.addGlass(sx * 26.88, yBase + 0.72, -9.5, 0.06, 2.93, 11.8, true, '#bae6fd');
        H.addGlass(sx * 26.88, yBase + 0.72,  3.9, 0.06, 2.93, 10.6, true, '#bae6fd');
    }

    // 4. Classical Exterior Sandstone Pilasters (`full floorH` on F1 -> zero 24 cm gaps `INT-08`!)
    const pilH = isGroundFloor ? floorH : innerH;
    for (const px of [-26.0, -11.4, 11.4, 26.0]) {
        H.addBox(px, yBase, -25.08, 0.46, pilH, 0.16, '#cbd5e1', true);
        H.addBox(px, yBase,  11.08, 0.46, pilH, 0.16, '#cbd5e1', true);
    }
    for (const pz of [-24.0, -16.5, -2.5, 9.8]) {
        H.addBox(-27.08, yBase, pz, 0.16, pilH, 0.46, '#cbd5e1', true);
        H.addBox( 27.08, yBase, pz, 0.16, pilH, 0.46, '#cbd5e1', true);
    }
}

/**
 * Populate ONE Standardized Subject Hall (`A, B, C, or D`) with warm hardwood flooring (`INT-06`),
 * perimeter walnut bookshelves flush against solid walls (zero slits, zero window blocks),
 * quiet sunlit reading table, and generous open central floor space for future civic exhibits!
 */
function furnishStandardHall(H, { hallCode, side, depth, x0, x1, z0, z1, yBase, innerH, flIdx }) {
    const cx = (x0 + x1) * 0.5;
    const cz = (z0 + z1) * 0.5;
    const isLeft = side === 'left';
    const isFront = depth === 'front';

    // Warm hardwood floor finish strictly flush wall-to-wall (`INT-06`)
    addInteriorFloorFinish(H, { x0, x1, z0, z1, yBase, color: '#9c7a54' });

    // Overhead warm gallery ceiling light panel
    H.addBox(cx, yBase + innerH - 0.05, cz, 5.2, 0.05, 3.2, '#f8fafc', false, { emissive: '#fef3c7', emissiveIntensity: 0.9 });

    // Perimeter walnut bookcases strictly flush against the shared solid divider wall (`z = -2.50` -> `z0` for front, `z1` for rear!)
    // Flanking the `2.8 m` interior passage (`cx ± 1.4`) cleanly!
    const divFaceZ = isFront ? z0 : z1;
    const shelfCZ = isFront ? (divFaceZ + 0.30) : (divFaceZ - 0.30); // `d = 0.60 -> 0.000 m flush!`
    const colA = BOOK_COLORS[(flIdx * 4 + (isLeft ? 0 : 1)) % BOOK_COLORS.length];
    const colB = BOOK_COLORS[(flIdx * 4 + (isFront ? 2 : 3)) % BOOK_COLORS.length];
    for (const [sx, fillCol] of [[cx - 4.2, colA], [cx + 4.2, colB]]) {
        H.addBox(sx, yBase + 0.03, shelfCZ, 3.80, 2.35, 0.60, '#5c4028', true);
        H.addBox(sx, yBase + 0.45, shelfCZ + (isFront ? 0.31 : -0.31), 3.40, 0.38, 0.04, fillCol, false);
        H.addBox(sx, yBase + 1.15, shelfCZ + (isFront ? 0.31 : -0.31), 3.40, 0.38, 0.04, fillCol, false);
        H.addBox(sx, yBase + 1.85, shelfCZ + (isFront ? 0.31 : -0.31), 3.40, 0.38, 0.04, fillCol, false);
    }

    // Quiet sunlit walnut reading table tucked near the outer tall windows (leaving central exhibit zone wide open!)
    const tableX = isLeft ? (x0 + 3.4) : (x1 - 3.4);
    H.addBox(tableX, yBase + 0.03, cz, 1.8, 0.76, 3.4, '#6b4c32', true);
    H.addBox(tableX, yBase + 0.79, cz, 1.9, 0.06, 3.5, '#7c5838', false);

    // Proud Brass Wayfinding Plaque facing inward into the Rotunda Gallery above the `4.6 m` Hall Archway (`INT-03`)!
    const wingWallFace = makeWallFace({
        axis: 'z',
        faceCoord: isLeft ? (x1 + 0.18) : (x0 - 0.18),
        nx: isLeft ? 1 : -1,
        nz: 0,
        yBase
    });
    const quadLabel = `${isFront ? 'FRONT' : 'REAR'}-${isLeft ? 'LEFT' : 'RIGHT'} WING`;
    mountSignOnWall(H, wingWallFace, {
        along: cz,
        cyOff: 3.72,
        w: 4.4,
        h: 0.50,
        title: `HALL ${hallCode} • ${quadLabel}`,
        subtitle: 'STANDARDIZED ENTRANCE-RELATIVE CIVIC HALL',
        accent: '#f59e0b',
        bg: '#1c1917',
        proud: 0.055
    });
}

/**
 * Populate ONE complete floor of the Overwalk Central Library (`floorIdx = 0` Floor 1, `floorIdx = 1` Floor 2).
 */
export function buildCivicLibraryFloor(H, { floorIdx, yBase, floorH }) {
    const floorNum = floorIdx + 1;
    const innerH = floorH - 0.24; // 4.56 m crisp classical ceiling height!
    const isGround = floorIdx === 0;

    addLibraryExteriorShell(H, yBase, innerH, floorH, isGround);

    // 1. EIGHT CLASSICAL ROTUNDA COLUMNS bracketing cardinal sightlines around the `14 × 12 m` Rotunda (`x = ±7, z = -9.5..+2.5`)
    for (const [cx, cz] of [
        [-7.65, -6.5], [-7.65, -0.5], [7.65, -6.5], [7.65, -0.5],
        [-3.4, -10.15], [3.4, -10.15], [-3.4, 3.15], [3.4, 3.15]
    ]) {
        addClassicalColumn(H, cx, yBase, cz, innerH, 0.34);
    }

    // 2. ROTUNDA & GALLERY FLOOR FINISHES (strictly disjoint travertine panels clear of walls, elevator & restrooms -> `INT-06` 0 gaps, 0 overlaps!)
    const addRearGalleryFloor = () => {
        addInteriorFloorFinish(H, { x0: -14.91, x1: -11.31, z0: -24.76, z1: -16.59, yBase, color: '#d8d2c6' });
        addInteriorFloorFinish(H, { x0: -11.31, x1:  -1.70, z0: -24.76, z1: -16.41, yBase, color: '#d8d2c6' });
        addInteriorFloorFinish(H, { x0:  -1.70, x1:   1.70, z0: -21.12, z1: -16.41, yBase, color: '#d8d2c6' });
    };
    if (isGround) {
        addInteriorFloorFinish(H, { x0: -11.31, x1: 11.31, z0: -16.41, z1: 10.76, yBase, color: '#d8d2c6' });
        addRearGalleryFloor();
        // Stepped 10 mm Astrolabe Knowledge Medallion centered in the Rotunda (`x = 0, z = -3.5`, ZERO z-fighting!)
        H.addCyl(0, yBase + 0.030, -3.5, 5.2, 0.010, '#a8a29e', false, {}, 28);
        H.addCyl(0, yBase + 0.040, -3.5, 4.8, 0.010, '#ebe3d3', false, {}, 28);
        H.addCyl(0, yBase + 0.050, -3.5, 3.4, 0.010, '#3b332b', false, {}, 24);
        H.addCyl(0, yBase + 0.060, -3.5, 2.5, 0.010, '#f5f0e6', false, {}, 24);
        H.addCyl(0, yBase + 0.070, -3.5, 0.55, 0.014, '#f59e0b', false, {}, 16);

        // Twin Flanking Reference / Info Desks inside the Entry Vestibule (`x = ±6.2, z = +6.8`, center vista 100% open!)
        for (const sx of [-1, 1]) {
            H.addBox(sx * 6.2, yBase + 0.03, 6.8, 3.6, 1.02, 0.90, '#5c4028', true);
            H.addBox(sx * 6.2, yBase + 1.05, 6.8, 3.7, 0.07, 0.98, '#ebe3d3', false);
        }
        // Entrance Standardization Directory Plaque (`x = -6.2, z = +8.8`, facing South `+Z` as you enter!)
        H.addBox(-6.2, yBase + 0.03, 9.2, 2.4, 2.20, 0.24, '#1c1917', true);
        H.addSign(-6.2, yBase + 1.56, 9.37, 2.2, 0.92, 0, 1,
            'CIVIC HALL DIRECTORY', 'A: FRONT-L • B: REAR-L • C: FRONT-R • D: REAR-R', '#f59e0b', '#1c1917');
    } else {
        // Floor 2 Disjoint Gallery Floor Finishes framing the `14 × 12 m` open Rotunda Well (`x = ±7, z = -9.5..+2.5`)!
        addInteriorFloorFinish(H, { x0: -11.31, x1: 11.31, z0:   2.50, z1:  10.76, yBase, color: '#d8d2c6' });
        addInteriorFloorFinish(H, { x0: -11.31, x1: 11.31, z0: -16.41, z1:  -9.50, yBase, color: '#d8d2c6' });
        addInteriorFloorFinish(H, { x0: -11.31, x1: -7.00, z0:  -9.50, z1:   2.50, yBase, color: '#d8d2c6' });
        addInteriorFloorFinish(H, { x0:   7.00, x1: 11.31, z0:  -9.50, z1:   2.50, yBase, color: '#d8d2c6' });
        addRearGalleryFloor();

        // Continuous Closed-Loop 3D Mitered Glass & Walnut Mezzanine Balustrade (`80 mm` clear of rotunda cutout!)
        H.addGuardrailPath([
            [-7.08, -9.58], [7.08, -9.58], [7.08, 2.58], [-7.08, 2.58], [-7.08, -9.58]
        ], yBase, 1.04, true, { railColor: '#5c4028' });

        // Sunlit Floor 2 Front Overlook Reading Lounge (`x = 0, z = +6.8`)
        H.addBox(0.0, yBase + 0.03, 6.8, 3.2, 0.74, 1.4, '#6b4c32', true);
        H.addBox(-3.2, yBase + 0.03, 6.8, 0.9, 0.78, 2.6, '#7c4d32', true);
        H.addBox( 3.2, yBase + 0.03, 6.8, 0.9, 0.78, 2.6, '#7c4d32', true);
    }

    // 3. STANDARDIZED ENTRANCE-RELATIVE SUBJECT HALLS (`1A–1D` on Floor 1, `2A–2D` on Floor 2!)
    for (const [side, sx] of [['left', -1], ['right', 1]]) {
        // Wing Partition Wall (`x = ±11.40`, `z = -16.59..+10.76`) with wide `4.6 m` open archways into Front & Rear halls!
        addWallSpan(H, {
            axis: 'z', fixedCoord: sx * 11.40, start: -16.59, end: 10.76, y0: yBase, h: innerH, t: 0.18, color: '#e5ded0',
            openings: [
                { s0: -11.8, s1: -7.2, y0: yBase, y1: yBase + 3.35, thresholdColor: '#9c7a54' }, // Rear Hall (B / D) Archway
                { s0:   1.8, s1:  6.4, y0: yBase, y1: yBase + 3.35, thresholdColor: '#9c7a54' }  // Front Hall (A / C) Archway
            ]
        });
        const xInner = sx < 0 ? -26.76 : 11.49;
        const xOuter = sx < 0 ? -11.49 : 26.76;
        const midX = (xInner + xOuter) * 0.5;
        // Front <-> Rear Hall Shared Divider (`z = -2.50`) with `2.8 m` interior passage!
        addWallSpan(H, {
            axis: 'x', fixedCoord: -2.50, start: xInner, end: xOuter, y0: yBase, h: innerH, t: 0.18, color: '#e5ded0',
            openings: [{ s0: midX - 1.4, s1: midX + 1.4, y0: yBase, y1: yBase + 3.00, thresholdColor: '#9c7a54' }]
        });
        // Rear Enclosing Wall (`z = -16.50`, separating Rear Halls B/D from Rear Core & Restrooms!)
        addWallSpan(H, {
            axis: 'x', fixedCoord: -16.50, start: xInner, end: xOuter, y0: yBase, h: innerH, t: 0.18, color: '#e5ded0',
            openings: sx < 0
                ? [{ s0: -14.2, s1: -12.4, y0: yBase, y1: yBase + 2.55, thresholdColor: '#94a3b8' }] // Direct rear hall door to stairs
                : []
        });

        furnishStandardHall(H, {
            hallCode: getCivicHallCode(floorNum, side, 'front'),
            side, depth: 'front', x0: xInner, x1: xOuter, z0: -2.41, z1: 10.76, yBase, innerH, flIdx: floorIdx
        });
        furnishStandardHall(H, {
            hallCode: getCivicHallCode(floorNum, side, 'rear'),
            side, depth: 'rear', x0: xInner, x1: xOuter, z0: -16.41, z1: -2.59, yBase, innerH, flIdx: floorIdx
        });
    }

    // 4. REAR VERTICAL CORE: SWITCHBACK STAIRWELL (`-21..-15`) & PANORAMIC GLASS ELEVATOR (`0, -22.8`)
    if (isGround) {
        addCivicSwitchbackFlight(H, yBase, yBase + floorH, 12, false);
        H.addSign(-14.94, yBase + 3.70, -23.02, 3.08, 0.46, 1, 0, 'LIBRARY STAIRS • 1F', 'UP TO FLOOR 2 HALLS (2A–2D)', '#f59e0b', '#1c1917');
    } else {
        // Floor 2 Top Stairwell Safety Enclosure (flush L-corner capped pony wall — ZERO drop-offs, ZERO cap gaps!)
        H.addBox(-18.00, yBase, -24.68, 6.00, innerH, 0.16, '#475569', true);
        H.addBox(-18.00, yBase, -21.36, 6.00, innerH, 0.16, '#475569', true);
        H.addBox(-21.08, yBase, -23.02, 0.16, innerH, 3.48, '#475569', true);
        H.addBox(-15.00, yBase, -23.75, 0.16, 1.02, 1.70, '#e5ded0', true);
        H.addBox(-17.28, yBase, -22.98, 4.40, 1.02, 0.16, '#e5ded0', true);
        H.addBox(-15.00, yBase + 1.02, -23.74, 0.20, 0.06, 1.72, '#78350f', false);
        H.addBox(-17.29, yBase + 1.02, -22.98, 4.38, 0.06, 0.20, '#78350f', false);
    }
    // Central Rear Panoramic Glass Civic Elevator (`x = 0, z = -22.8`, facing South `+Z` down the Rotunda!)
    H.addBox(0.0, yBase, -22.80, 3.40, innerH, 3.20, '#1e293b', true);
    H.addGlass(0.0, yBase, -21.16, 2.00, 2.65, 0.08, true, '#7dd3fc');
    H.addBox(0.0, yBase + 2.85, -21.12, 1.60, 0.18, 0.06, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 1.25 });

    // 5. REAR-GALLERY DUAL PUBLIC RESTROOMS (`x = +1.70..+11.31, z = -24.76..-16.59`, `4.62 × 8.17 m` each -> fits cleanly between Elevator & East Wing Wall!)
    addWallSpan(H, {
        axis: 'x', fixedCoord: -16.50, start: 1.70, end: 11.31, y0: yBase, h: innerH, t: 0.18, color: '#e5ded0',
        openings: [
            { s0: 4.60, s1: 6.40, y0: yBase, y1: yBase + 2.55, thresholdColor: '#94a3b8' }, // West Restroom Portal
            { s0: 6.80, s1: 8.60, y0: yBase, y1: yBase + 2.55, thresholdColor: '#94a3b8' }  // East Restroom Portal
        ]
    });
    H.addBox(1.79, yBase, -20.675, 0.18, innerH, 8.17, '#e5ded0', true);
    H.addBox(6.60, yBase, -20.675, 0.18, innerH, 8.17, '#e5ded0', true); // Shared wet plumbing wall!
    H.addBox(11.40, yBase, -20.675, 0.18, innerH, 8.17, '#e5ded0', true); // Continuous extension of East Wing Wall!
    buildPublicRestroom(H, {
        label: `Library F${floorNum} West Restroom`, x0: 1.88, x1: 6.51, z0: -24.76, z1: -16.59, yBase, height: innerH,
        stallSide: '-x', entrySide: '+z', stallCount: 4, sinkCount: 4, includeAccessibleStall: true, vestibuleDepth: 1.90,
        concourseSign: { along: 4.20, frontFaceZ: -16.41, title: `F${floorNum} RESTROOMS • W`, subtitle: '4 STALLS • SINKS', accent: '#38bdf8' }
    });
    buildPublicRestroom(H, {
        label: `Library F${floorNum} East Restroom`, x0: 6.69, x1: 11.31, z0: -24.76, z1: -16.59, yBase, height: innerH,
        stallSide: '+x', entrySide: '+z', stallCount: 4, sinkCount: 4, includeAccessibleStall: true, vestibuleDepth: 1.90,
        concourseSign: { along: 8.95, frontFaceZ: -16.41, title: `F${floorNum} RESTROOMS • E`, subtitle: '4 STALLS • SINKS', accent: '#38bdf8' }
    });

    // Overhead Gallery Cove Lighting
    H.addBox(0.0, yBase + innerH - 0.05,   6.8, 5.4, 0.05, 1.4, '#f8fafc', false, { emissive: '#fef3c7', emissiveIntensity: 0.9 });
    H.addBox(0.0, yBase + innerH - 0.05, -13.0, 5.4, 0.05, 1.4, '#f8fafc', false, { emissive: '#fef3c7', emissiveIntensity: 0.9 });
}
