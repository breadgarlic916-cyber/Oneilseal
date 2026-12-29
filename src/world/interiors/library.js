/**
 * File: src/world/interiors/library.js
 * Central Public Library — 3-Story Walk-In Civic Interior with Full-Height Sunlit Rotunda
 *
 * Dimensions match `cityBlocks/library.js` (`w = 56 m`, `d = 48 m`, `floors = 3`, `floorH = 4.6 m`):
 *  - EXTERIOR TERRACE (`y = +0.80 m`):
 *      * `64 m × 56 m` Sandstone Reading Terrace, `14.0 m` monumental front stairs, flanking
 *        ADA ramps, rear service stairs, balustrades, planters, reading benches & bollards.
 *  - GRAND 3-STORY SUNLIT ROTUNDA (`16 m × 16 m` open well from Floor 1 to the 2-Tier Skylight):
 *      * 8 Classical Sandstone Columns per floor arranged in a grand open cardinal colonnade
 *      * Stepped non-z-fighting Astrolabe Floor Medallion at Floor 1 center
 *      * Glass-and-walnut mezzanine balustrades on Floors 2 & 3 overlooking the rotunda
 *      * 2-Tier Glazed Clerestory Rotunda Drum & Skylight Lantern crowning the roof
 *  - 12 FUTURE-SUBJECT GALLERIES (4 per floor: 1A–1D, 2A–2D, 3A–3D):
 *      * Warm hardwood floors, wide `4.6 m` open archways, perimeter walnut stacks/bookshelves,
 *        quiet reading tables, and generous open central floor areas reserved for future topics
 *  - REAR VERTICAL CORE:
 *      * 3-Floor Glass Panoramic Civic Elevator + Walkable 3-Floor Switchback Stairwell
 */

import { createInteriorBuilder } from './builder.js';
import { addLibraryColumn, buildLibraryTerraceExterior } from './libraryTerrace.js';
import {
    buildLibraryArchitectureWingGeometry,
    attachLibraryArchitectureWingDisplays
} from './libraryArchitectureWing.js';
import {
    buildLibraryTodoWingGeometry,
    attachLibraryTodoWingDisplays
} from './libraryTodoWing.js';
import {
    buildLibraryProposalWingGeometry,
    attachLibraryProposalWingDisplays
} from './libraryProposalWing.js';
import {
    buildLibraryPlanWingGeometry,
    attachLibraryPlanWingDisplays
} from './libraryPlanWing.js';
import {
    buildLibraryStudyHall1DGeometry,
    attachLibraryStudyHall1DDisplays
} from './libraryStudyHall1D.js';

const BOOK_ACCENTS = ['#7c2d12', '#1e3a5f', '#14532d', '#581c87', '#78350f', '#1e293b'];

/**
 * Populate one modular Subject Gallery wing with warm wood floor, perimeter bookshelves,
 * quiet reading tables/sofas, and an open central exhibit zone reserved for future topics.
 */
function furnishSubjectGallery(B, { side, isFront, fy, inX0, inX1, inZ0, inZ1, wingX, divZ, rearWallZ, flIdx }) {
    const x0 = side < 0 ? inX0 : wingX;
    const x1 = side < 0 ? -wingX : inX1;
    const z0 = isFront ? divZ : rearWallZ;
    const z1 = isFront ? inZ1 : divZ;
    const cx = (x0 + x1) * 0.5; // ±20.09 m
    const cz = (z0 + z1) * 0.5; // +14.64 m (front) or -3.45 m (rear)
    const spanX = (x1 - x0) - 0.28;
    const spanZ = (z1 - z0) - 0.28;

    // Warm hardwood flooring overlay (strictly 15 mm above structural slab -> zero z-fighting)
    B.addFloorSlab(cx, fy + 0.015, cz, spanX, spanZ, 'wood', 0.016, false);

    // Perimeter walnut bookshelves flush along the solid interior divider wall (`z = divZ`, 0.6 m clear of archway)
    const shelfZ = isFront ? (divZ + 0.36) : (divZ - 0.36);
    const fillA = BOOK_ACCENTS[(flIdx * 2 + (side > 0 ? 1 : 0)) % BOOK_ACCENTS.length];
    const fillB = BOOK_ACCENTS[(flIdx * 2 + (isFront ? 2 : 3)) % BOOK_ACCENTS.length];
    B.addBookshelf(cx - 4.1, fy + 0.015, shelfZ, 4.2, 2.35, true, { frameColor: '#5c4028', fillColor: fillA });
    B.addBookshelf(cx + 4.1, fy + 0.015, shelfZ, 4.2, 2.35, true, { frameColor: '#5c4028', fillColor: fillB });

    // Solid-wall wing stack (strictly on the windowless solid half of the wing wall, clear of archway & glass!)
    const wingShelfX = side < 0 ? (-wingX - 0.36) : (wingX + 0.36);
    const wingShelfZ = isFront ? (cz + 5.6) : (cz - 5.6);
    B.addBookshelf(wingShelfX, fy + 0.015, wingShelfZ, 3.6, 2.35, false, { frameColor: '#5c4028', fillColor: fillB });

    // Quiet reading table tucked near the sunlit outer window wall (leaving center open for future exhibits!)
    const windowTableX = side < 0 ? (inX0 + 3.2) : (inX1 - 3.2);
    B.addTableAndChairs(windowTableX, fy + 0.015, cz, 2.2, 3.4, 4, {
        topColor: '#7c5838',
        legColor: '#4a3423',
        chairColor: '#334155'
    });

    // Corner indoor accent plant
    const plantX = side < 0 ? (inX0 + 1.1) : (inX1 - 1.1);
    const plantZ = isFront ? (inZ1 - 1.2) : (rearWallZ + 1.2);
    B.addPlant(plantX, fy + 0.015, plantZ);
}

export function buildLibraryInterior(bldg) {
    const B = createInteriorBuilder(bldg, 1);
    const hw = bldg.w / 2;         // 28 m (56 m wide)
    const hd = bldg.d / 2;         // 24 m (48 m deep)
    const fH = bldg.floorH || 4.6;
    const floors = bldg.floors || 3;
    const yTerrace = bldg.terraceH || 0.80;
    const y1 = yTerrace + 0.20;    // 1.00 m
    const slabT = 0.26;
    const roofT = 0.28;
    const extT = 0.32;
    const yRoof = y1 + fH * floors; // 14.80 m
    const innerHMid = fH - slabT;   // 4.34 m
    const innerHTop = fH - roofT;   // 4.32 m

    const inX0 = -hw + extT;       // -27.68
    const inX1 = hw - extT;        // +27.68
    const inZ0 = -hd + extT;       // -23.68
    const inZ1 = hd - extT;        // +23.68

    // Grand 16 m × 16 m Full-Height Rotunda Well + 4.5 m Galleries + 4 Subject Halls per Floor
    const rotH = 8.0;
    const colOff = 8.65;           // Seated 100% under surrounding slabs (8.65 - 0.50 = 8.15 > 8.0)
    const wingX = 12.5;
    const divZ = 5.6;
    const rearWallZ = -12.5;
    const wingCX = (wingX + inX1) * 0.5; // 20.09 m

    // Rear Vertical Core (Glass Elevator West-Rear, 3-Floor Switchback Stairwell East-Rear)
    const elev = { ux: -16.0, uz: -18.2, hw: 1.90 };
    const sw = { x0: 13.0, x1: 19.6, z0: -22.8, z1: -14.6, midZ: -20.5, landZ: -16.8 };
    const swCX = (sw.x0 + sw.x1) * 0.5; // 16.3
    const swDoorZ = (sw.landZ + sw.z1) * 0.5; // -15.7

    const wallCol = bldg.col || '#ebe3d3';
    const intWall = '#e5ded0';
    const trimCol = '#3b332b';

    buildLibraryTerraceExterior(B, { yTerrace, y1, innerH1: innerHMid, yRoof, hd });

    /* ========================================================================
     * FLOORS 1, 2 & 3 — STRUCTURAL SLABS, EXTERIOR SHELL, ROTUNDA & GALLERIES
     * ======================================================================== */
    for (let fl = 0; fl < floors; fl++) {
        const fy = y1 + fl * fH;
        const fh = fl === floors - 1 ? innerHTop : innerHMid;
        const extWallH = fl === floors - 1 ? innerHTop : fH;

        // 1. Floor Slabs (Floor 1 solid; Floors 2 & 3 disjoint panels framing Rotunda & Stairwell)
        if (fl === 0) {
            B.addFloorSlab(0, fy, 0, bldg.w, bldg.d, 'tile', 0.24, true);
        } else {
            B.addFloorSlab(0, fy, (rotH + inZ1) * 0.5, inX1 - inX0, inZ1 - rotH, 'tile', slabT, true);
            B.addFloorSlab((inX0 - rotH) * 0.5, fy, 0, (-rotH) - inX0, rotH * 2, 'tile', slabT, true);
            B.addFloorSlab((rotH + inX1) * 0.5, fy, 0, inX1 - rotH, rotH * 2, 'tile', slabT, true);
            B.addFloorSlab((inX0 + sw.x0) * 0.5, fy, (inZ0 - rotH) * 0.5, sw.x0 - inX0, (-rotH) - inZ0, 'tile', slabT, true);
            B.addFloorSlab((sw.x1 + inX1) * 0.5, fy, (inZ0 - rotH) * 0.5, inX1 - sw.x1, (-rotH) - inZ0, 'tile', slabT, true);
            B.addFloorSlab(swCX, fy, (sw.landZ - rotH) * 0.5, sw.x1 - sw.x0, (-rotH) - sw.landZ, 'tile', slabT, true);
            B.addFloorSlab(swCX, fy, (inZ0 + sw.z0) * 0.5, sw.x1 - sw.x0, sw.z0 - inZ0, 'concrete', slabT, true);
        }

        // 2. Exterior Perimeter Walls (1:1 synced with `exteriors/library.js`, zero wall-window overlap!)
        if (fl === 0) {
            B.addWallX(-hw, hw, hd - 0.16, fy, extWallH, extT, wallCol, [
                { uCenter: 0, width: 5.2, yBottom: 0, yTop: 3.1, glass: false },
                { uCenter: -6.8, width: 4.6, yBottom: 0.72, yTop: 3.35, glass: true },
                { uCenter: 6.8, width: 4.6, yBottom: 0.72, yTop: 3.35, glass: true },
                { uCenter: -20.1, width: 10.6, yBottom: 0.72, yTop: 3.35, glass: true },
                { uCenter: 20.1, width: 10.6, yBottom: 0.72, yTop: 3.35, glass: true }
            ]);
            B.addWallX(-hw, hw, -hd + 0.16, fy, extWallH, extT, wallCol, [
                { uCenter: 0, width: 2.2, yBottom: 0, yTop: 2.55, glass: false },
                { uCenter: -7.2, width: 5.0, yBottom: 0.85, yTop: 3.35, glass: true },
                { uCenter: 7.2, width: 5.0, yBottom: 0.85, yTop: 3.35, glass: true }
            ]);
            B.addDoor({
                ux: 0, y0: fy, uz: hd - 0.16, width: 5.2, height: 3.1, wallThick: extT, alongX: true,
                label: 'Central Library Main Entrance', isSliding: true, isExterior: true
            });
            B.addDoor({
                ux: 0, y0: fy, uz: -hd + 0.16, width: 2.2, height: 2.55, wallThick: extT, alongX: true,
                label: 'Library Rear Fire Exit', isFireExit: true, isExterior: true
            });
        } else {
            B.addWallX(-hw, hw, hd - 0.16, fy, extWallH, extT, wallCol, [
                { uCenter: 0, width: 14.0, yBottom: 0.70, yTop: 3.45, glass: true },
                { uCenter: -20.1, width: 10.6, yBottom: 0.72, yTop: 3.45, glass: true },
                { uCenter: 20.1, width: 10.6, yBottom: 0.72, yTop: 3.45, glass: true }
            ]);
            B.addWallX(-hw, hw, -hd + 0.16, fy, extWallH, extT, wallCol, [
                { uCenter: 0, width: 11.0, yBottom: 0.85, yTop: 3.40, glass: true },
                { uCenter: -23.0, width: 5.4, yBottom: 0.85, yTop: 3.40, glass: true },
                { uCenter: 23.6, width: 5.0, yBottom: 0.85, yTop: 3.40, glass: true }
            ]);
        }
        for (const sx of [-1, 1]) {
            B.addWallZ(inZ0, inZ1, sx * (hw - 0.16), fy, extWallH, extT, wallCol, [
                { uCenter: 14.6, width: 11.0, yBottom: 0.78, yTop: 3.40, glass: true },
                { uCenter: -3.4, width: 11.0, yBottom: 0.78, yTop: 3.40, glass: true },
                { uCenter: -18.1, width: 6.0, yBottom: 0.90, yTop: 3.40, glass: true }
            ]);
        }

        // 3. Eight Classical Rotunda Columns per floor bracketing 7.2 m cardinal sightlines
        const colCoords = [
            [-colOff, -3.6], [-colOff, 3.6],
            [colOff, -3.6],  [colOff, 3.6],
            [-3.6, -colOff], [3.6, -colOff],
            [-3.6, colOff],  [3.6, colOff]
        ];
        for (let ci = 0; ci < colCoords.length; ci++) {
            addLibraryColumn(B, colCoords[ci][0], fy, colCoords[ci][1], fh);
        }

        // 4. Rotunda Floor Medallion (Floor 1) OR Glass-and-Walnut Mezzanine Balustrades (Floors 2 & 3)
        if (fl === 0) {
            // Stepped 10 mm Astrolabe & Knowledge Compass Medallion (ZERO z-fighting!)
            B.addCyl(0, fy + 0.008, 0, 6.2, 0.010, '#a8a29e', false);
            B.addCyl(0, fy + 0.018, 0, 5.85, 0.010, '#ebe3d3', false);
            B.addCyl(0, fy + 0.028, 0, 4.4, 0.010, '#3b332b', false);
            B.addCyl(0, fy + 0.038, 0, 3.4, 0.010, '#f5f0e6', false);
            // 4 disjoint bronze-gold cardinal rays stopping outside the central hub
            B.addBox(0, fy + 0.048, 1.85, 0.24, 0.010, 2.30, '#d97706', false);
            B.addBox(0, fy + 0.048, -1.85, 0.24, 0.010, 2.30, '#d97706', false);
            B.addBox(1.85, fy + 0.048, 0, 2.30, 0.010, 0.24, '#d97706', false);
            B.addBox(-1.85, fy + 0.048, 0, 2.30, 0.010, 0.24, '#d97706', false);
            B.addCyl(0, fy + 0.048, 0, 0.64, 0.020, '#3b332b', false);
            B.addCyl(0, fy + 0.068, 0, 0.38, 0.010, '#f59e0b', false);

            // Twin flanking Reference / Information Counters in the Entry Vestibule (unobstructed center vista!)
            B.addCounter(-6.2, fy, 16.8, 3.8, true, { baseColor: '#5c4028', topColor: '#ebe3d3' });
            B.addCounter(6.2, fy, 16.8, 3.8, true, { baseColor: '#5c4028', topColor: '#ebe3d3' });
            B.addBench(-9.6, fy, 0, 3.6, false, { color: '#6b4c32' });
            B.addBench(9.6, fy, 0, 3.6, false, { color: '#6b4c32' });
            B.addPlant(-7.8, fy, 21.4);
            B.addPlant(7.8, fy, 21.4);
        } else {
            // Crisp Non-Overlapping Glass & Walnut Mezzanine Balustrades framing the 16 m × 16 m Rotunda Well
            const railPos = rotH + 0.08;
            const railSpan = rotH * 2 - 0.02;
            for (const sx of [-railPos, railPos]) {
                for (const sz of [-railPos, railPos]) {
                    B.addBox(sx, fy + 0.004, sz, 0.18, 1.12, 0.18, '#5c4028', true, true);
                }
            }
            for (const side of [-1, 1]) {
                const bx = side * railPos;
                B.addBox(bx, fy + 0.004, 0, 0.14, 0.14, railSpan, '#78716c', true, true);
                B.addGlass(bx, fy + 0.144, 0, 0.06, 0.90, railSpan, true);
                B.addBox(bx, fy + 1.044, 0, 0.14, 0.08, railSpan, '#5c4028', false, true);

                const bz = side * railPos;
                B.addBox(0, fy + 0.004, bz, railSpan, 0.14, 0.14, '#78716c', true, true);
                B.addGlass(0, fy + 0.144, bz, railSpan, 0.90, 0.06, true);
                B.addBox(0, fy + 1.044, bz, railSpan, 0.08, 0.14, '#5c4028', false, true);
            }

            // Sunlit Front Rotunda Overlook Reading Lounge (Floor 2) & Quiet Study Overlook (Floor 3)
            if (fl === 1) {
                B.addRug(0, fy, 17.5, 10.0, 5.4, '#6b3a3a');
                B.addSofa(-3.6, fy, 17.5, '+x', '#7c4d32', 3.0);
                B.addSofa(3.6, fy, 17.5, '-x', '#7c4d32', 3.0);
                B.addTable(0, fy, 17.5, 2.2, 1.3, { topColor: '#6b4c32', height: 0.46 });
            } else {
                B.addTableAndChairs(-4.2, fy, 17.5, 3.4, 1.4, 4, { topColor: '#7c5838', chairColor: '#334155' });
                B.addTableAndChairs(4.2, fy, 17.5, 3.4, 1.4, 4, { topColor: '#7c5838', chairColor: '#334155' });
            }
            B.addPlant(-10.2, fy, 21.4);
            B.addPlant(10.2, fy, 21.4);
        }

        // 5. Wing Partition Walls (`ux = ±12.5`) & Front/Rear Subject Hall Dividers (`uz = +5.6`, `-12.5`)
        for (const side of [-1, 1]) {
            B.addWallZ(rearWallZ, inZ1, side * wingX, fy, fh, 0.22, intWall, [
                { uCenter: 14.5, width: 4.6, yBottom: 0, yTop: 3.35, glass: false },
                { uCenter: -3.5, width: 4.6, yBottom: 0, yTop: 3.35, glass: false },
                { uCenter: 9.2, width: 3.4, yBottom: 0.9, yTop: 3.1, glass: true },
                { uCenter: 1.8, width: 3.4, yBottom: 0.9, yTop: 3.1, glass: true }
            ]);
            // Divider separating Front & Rear Subject Galleries inside each wing (with 2.8 m interior passage!)
            const xA = side < 0 ? inX0 : wingX;
            const xB = side < 0 ? -wingX : inX1;
            B.addWallX(xA, xB, divZ, fy, fh, 0.20, intWall, [
                { uCenter: side * wingCX, width: 2.8, yBottom: 0, yTop: 3.0, glass: false }
            ]);
            // Rear enclosing wall separating Rear Subject Halls from the Rear Vertical Core
            B.addWallX(xA, xB, rearWallZ, fy, fh, 0.22, intWall, [
                { uCenter: side * 14.4, width: 1.6, yBottom: 0, yTop: 2.50, glass: false },
                { uCenter: side * 21.6, width: 6.0, yBottom: 0.9, yTop: 3.1, glass: true }
            ]);
            B.addDoor({
                ux: side * 14.4, y0: fy, uz: rearWallZ, width: 1.6, height: 2.50, wallThick: 0.22, alongX: true,
                label: `Subject Hall Rear Access (F${fl + 1})`, color: '#6b4c32'
            });

            // Furnish both Front & Rear Subject Galleries on this wing:
            // Floor 1 Front-West (Hall 1A): Implementation Plans / Plan Visualizer room (empty when idle!)
            // Floor 1 Rear-West  (Hall 1B): Proposal Room (unlabeled bookshelves opening full proposal browser!)
            // Floor 1 Front-East (Hall 1C): Project To-Do List room
            // Floor 1 Rear-East  (Hall 1D): Study Hall — Introduction to Architecture
            // Floor 2 Front-West (Hall 2A): Project Creation Notes archive room (readable bookshelves!)
            if (fl === 0 && side < 0) {
                buildLibraryPlanWingGeometry(B, { fy, inX0, wingX, divZ, inZ1 });
            } else if (fl === 0 && side > 0) {
                buildLibraryTodoWingGeometry(B, { fy, wingX, inX1, divZ, inZ1 });
            } else if (fl === 1 && side < 0) {
                buildLibraryArchitectureWingGeometry(B, { fy, inX0, wingX, divZ, inZ1 });
            } else {
                furnishSubjectGallery(B, { side, isFront: true, fy, inX0, inX1, inZ0, inZ1, wingX, divZ, rearWallZ, flIdx: fl });
            }
            if (fl === 0 && side < 0) {
                buildLibraryProposalWingGeometry(B, { fy, inX0, wingX, divZ, rearWallZ });
            } else if (fl === 0 && side > 0) {
                buildLibraryStudyHall1DGeometry(B, { fy, wingX, inX1, divZ, rearWallZ });
            } else {
                furnishSubjectGallery(B, { side, isFront: false, fy, inX0, inX1, inZ0, inZ1, wingX, divZ, rearWallZ, flIdx: fl });
            }
        }

        // 6. Ceiling Light Panels (4 Subject Galleries + Front & Rear Rotunda Promenades)
        for (const lx of [-wingCX, wingCX]) {
            for (const lz of [-3.4, 14.6]) {
                B.addLightPanel(lx, fy + fh - 0.05, lz, 3.4, 2.4);
            }
        }
        B.addLightPanel(0, fy + fh - 0.05, 16.5, 4.4, 2.0);
        B.addLightPanel(0, fy + fh - 0.05, -17.5, 4.4, 2.0);

        // 7. Rear Vertical Core: 3-Floor Glass Elevator & Enclosed Switchback Stairwell
        const eHW = elev.hw;
        B.addWallZ(elev.uz - eHW, elev.uz + eHW, elev.ux - eHW, fy, fh, 0.18, trimCol, [
            { uCenter: elev.uz, width: 2.2, yBottom: 0.4, yTop: fh - 0.45, glass: true }
        ]);
        B.addWallX(elev.ux - eHW, elev.ux + eHW, elev.uz - eHW, fy, fh, 0.18, trimCol, []);
        B.addWallX(elev.ux - eHW, elev.ux + eHW, elev.uz + eHW, fy, fh, 0.18, trimCol, [
            { uCenter: elev.ux, width: 2.2, yBottom: 0.4, yTop: fh - 0.45, glass: true }
        ]);
        B.addWallZ(elev.uz - eHW, elev.uz + eHW, elev.ux + eHW, fy, fh, 0.18, '#57534e', [
            { uCenter: elev.uz, width: 2.2, yBottom: 0, yTop: 2.75, glass: false }
        ]);
        B.addBox(elev.ux + eHW + 0.12, fy + 2.88, elev.uz, 0.08, 0.22, 1.4, '#f59e0b', false);
        B.addLightPanel(elev.ux, fy + fh - 0.05, elev.uz, 1.5, 1.5);

        // Stairwell Enclosure
        B.addWallX(sw.x0 - 0.10, sw.x1 + 0.10, sw.z0, fy, fh, 0.20, '#78716c', []);
        B.addWallX(sw.x0 - 0.10, sw.x1 + 0.10, sw.z1, fy, fh, 0.20, '#78716c', []);
        B.addWallZ(sw.z0, sw.z1, sw.x1, fy, fh, 0.20, '#78716c', []);
        B.addWallZ(sw.z0, sw.z1, sw.x0, fy, fh, 0.20, '#78716c', [
            { uCenter: swDoorZ, width: 1.6, yBottom: 0, yTop: 2.45, glass: false }
        ]);
        B.addDoor({
            ux: sw.x0, y0: fy, uz: swDoorZ, width: 1.6, height: 2.45, wallThick: 0.20, alongX: false,
            label: `Library Stairwell (Floor ${fl + 1})`, isFireExit: true
        });
        B.addLightPanel(swCX, fy + fh - 0.05, swDoorZ, 1.6, 1.2);

        if (fl < floors - 1) {
            const yMid = fy + fH * 0.5;
            const yNext = fy + fH;
            B.addFloorSlab(swCX, yMid, (sw.z0 + sw.midZ) * 0.5, (sw.x1 - sw.x0) - 0.20, sw.midZ - sw.z0, 'concrete', 0.22, true);
            // East flight UP to mid-landing (flush to inner wall sw.x1 - 0.10 = 19.50)
            B.addStaircaseZ(18.075, sw.landZ, sw.midZ, fy, yMid, 2.85, '#a8a29e', -1);
            // West flight UP from mid-landing to next floor (flush to inner wall sw.x0 + 0.10 = 13.10)
            B.addStaircaseZ(14.525, sw.midZ, sw.landZ, yMid, yNext, 2.85, '#a8a29e', 1);
        } else {
            // Top-floor safety guardrail across the East stairwell opening
            const railX0 = swCX - 0.10;
            const railX1 = sw.x1 - 0.10;
            const railW = railX1 - railX0;
            const railCX = (railX0 + railX1) * 0.5;
            const railZ = sw.landZ + 0.05;
            B.addBox(railCX, fy, railZ, railW, 0.09, 0.09, '#78716c', true, true);
            B.addBox(railCX, fy + 0.48, railZ, railW, 0.045, 0.045, '#57534e', true, true);
            B.addBox(railCX, fy + 0.94, railZ, railW, 0.06, 0.06, trimCol, true, true);
            for (let p = 0; p < 4; p++) {
                const px = railX0 + 0.03 + (railW - 0.06) * (p / 3);
                B.addBox(px, fy, railZ, 0.05, 0.94, 0.05, '#57534e', false, true);
            }
        }
    }

    /* ========================================================================
     * ROOF DECK & 2-TIER GLAZED SKYLIGHT ROTUNDA DRUM + LANTERN
     * ======================================================================== */
    B.addFloorSlabWithHole(bldg.w, bldg.d, yRoof, -rotH, rotH, -rotH, rotH, '#334155', roofT, true);

    const drumH = 2.40;
    const lanH = 4.8;
    const lanY = yRoof + drumH;
    const lanTopH = 1.35;

    // Tier 1 Clerestory Drum (16 m × 16 m)
    B.addWallZ(-rotH, rotH, -rotH, yRoof, drumH, 0.24, trimCol, [{ uCenter: 0, width: rotH * 2 - 2.2, yBottom: 0.28, yTop: drumH - 0.20, glass: true }]);
    B.addWallZ(-rotH, rotH, rotH, yRoof, drumH, 0.24, trimCol, [{ uCenter: 0, width: rotH * 2 - 2.2, yBottom: 0.28, yTop: drumH - 0.20, glass: true }]);
    B.addWallX(-rotH, rotH, rotH, yRoof, drumH, 0.24, trimCol, [{ uCenter: 0, width: rotH * 2 - 2.2, yBottom: 0.28, yTop: drumH - 0.20, glass: true }]);
    B.addWallX(-rotH, rotH, -rotH, yRoof, drumH, 0.24, trimCol, [{ uCenter: 0, width: rotH * 2 - 2.2, yBottom: 0.28, yTop: drumH - 0.20, glass: true }]);

    // Stepped Coffered Collar Ring framing the Upper Lantern (9.6 m × 9.6 m)
    B.addFloorSlabWithHole(rotH * 2 + 0.3, rotH * 2 + 0.3, lanY, -lanH, lanH, -lanH, lanH, '#334155', 0.22, false);

    // Tier 2 Glazed Lantern Crown
    B.addWallZ(-lanH, lanH, -lanH, lanY, lanTopH, 0.20, trimCol, [{ uCenter: 0, width: lanH * 2 - 1.4, yBottom: 0.18, yTop: lanTopH - 0.16, glass: true }]);
    B.addWallZ(-lanH, lanH, lanH, lanY, lanTopH, 0.20, trimCol, [{ uCenter: 0, width: lanH * 2 - 1.4, yBottom: 0.18, yTop: lanTopH - 0.16, glass: true }]);
    B.addWallX(-lanH, lanH, lanH, lanY, lanTopH, 0.20, trimCol, [{ uCenter: 0, width: lanH * 2 - 1.4, yBottom: 0.18, yTop: lanTopH - 0.16, glass: true }]);
    B.addWallX(-lanH, lanH, -lanH, lanY, lanTopH, 0.20, trimCol, [{ uCenter: 0, width: lanH * 2 - 1.4, yBottom: 0.18, yTop: lanTopH - 0.16, glass: true }]);
    B.addGlass(0, lanY + lanTopH - 0.08, 0, lanH * 2 + 0.3, 0.12, lanH * 2 + 0.3, true);
    B.addBox(0, lanY + lanTopH - 0.18, 0, lanH * 2 + 0.5, 0.22, 0.26, '#1e293b', false, true);
    B.addBox(0, lanY + lanTopH - 0.18, 0, 0.26, 0.22, lanH * 2 + 0.5, '#1e293b', false, true);

    const compiled = B.buildGroup();
    const [elX, elZ] = B.toLocal(elev.ux, elev.uz);
    const libraryElevator = {
        lx: elX,
        lz: elZ,
        ux: elev.ux,
        uz: elev.uz,
        halfW: elev.hw,
        halfD: elev.hw,
        maxFloor: floors - 1,
        floorH: fH,
        baseY: y1,
        floorLabels: [
            'Floor 1 • Grand Rotunda & Halls 1A–1D',
            'Floor 2 • Mezzanine & Galleries 2A–2D',
            'Floor 3 • Upper Rotunda & Halls 3A–3D'
        ]
    };

    if (bldg._blueprintMode) {
        return {
            compiled,
            elevator: libraryElevator,
            elevators: [libraryElevator],
            interactables: [],
            updaters: [],
            onUnload: [],
            stairwell: null,
            mirror: 1,
            activeFloor: 0
        };
    }

    const arch = attachLibraryArchitectureWingDisplays(B, compiled.grp, {
        fy: y1 + fH,
        wingX,
        inX0,
        divZ,
        inZ1
    });
    const todo = attachLibraryTodoWingDisplays(B, compiled.grp, {
        fy: y1,
        wingX,
        inX1,
        divZ,
        inZ1
    });
    const planWing = attachLibraryPlanWingDisplays(B, compiled.grp, {
        fy: y1,
        wingX,
        inX0,
        divZ,
        inZ1
    });
    const proposal = attachLibraryProposalWingDisplays(B, compiled.grp, {
        fy: y1,
        wingX
    });
    const study1D = attachLibraryStudyHall1DDisplays(B, compiled.grp, {
        fy: y1,
        wingX,
        inX1,
        divZ
    });

    return {
        compiled,
        elevator: libraryElevator,
        elevators: [libraryElevator],
        interactables: [
            ...arch.interactables,
            ...todo.interactables,
            ...planWing.interactables,
            ...proposal.interactables,
            ...study1D.interactables
        ],
        updaters: [...(study1D.updaters || [])],
        onUnload: [
            ...arch.disposers,
            ...todo.disposers,
            ...planWing.disposers,
            ...proposal.disposers,
            ...study1D.disposers
        ],
        stairwell: null,
        mirror: 1,
        activeFloor: 0
    };
}
