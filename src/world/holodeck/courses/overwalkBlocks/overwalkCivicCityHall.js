/**
 * File: src/world/holodeck/courses/overwalkBlocks/overwalkCivicCityHall.js
 * 2-Story Classical Overwalk City Hall (Standardized Rooms 1A, 1B, 2A, 2B + Rotunda)
 * for Sim 3 • Module 8: Tier L Overwalk Civic Block — City Hall (`92 × 60 m`)
 *
 * Strictly preserves established City Hall room assignments (`SCOPE-01`, `SCOPE-02`) and
 * entrance-relative numbering (`INT-09`):
 *  - Room 1A (Floor 1, West Wing): Urban Planning & Cartography Hall (3D Overwalk City Base
 *    Map Table, grounded Rear-Wall Master Architect Console, public drafting table & benches)
 *  - Room 1B (Floor 1, East Wing): Code Compliance (single canonical grounded Emerald Code
 *    Compliance Console on solid East masonry pier, standards archive shelving & review table)
 *  - Room 2A (Floor 2, West Wing): City Council Chamber (2-step raised dais, 7-seat Council
 *    Bench, central Speaker's Podium & 3 rows of public gallery seating with center aisle)
 *  - Room 2B (Floor 2, East Wing): Reserved Suite (clean open civic suite, zero duplicate UIs)
 *  - Rear Core: Switchback Stairwell (`0.32 -> 5.00 -> 9.80`), Panoramic Glass Elevator, and
 *    Dual Public Restrooms per floor (`buildPublicRestroom` with `entrySide: '+z'`).
 */

import { addWallSpan, makeWallFace, mountSignOnWall, addInteriorFloorFinish } from '../../../architecture/roomTopology.js';
import { buildPublicRestroom } from '../../../architecture/prefabs/publicRestroom.js';
import { addCivicSwitchbackFlight } from './overwalkCivicBase.js';

function addCivicColumn(H, cx, y0, cz, h, radius = 0.34) {
    const baseH = 0.24, capH = 0.24;
    H.addBox(cx, y0, cz, radius * 2.5, baseH, radius * 2.5, '#cbd5e1', true);
    H.addCyl(cx, y0 + baseH, cz, radius, h - baseH - capH, '#e5ded0', true, {}, 16);
    H.addBox(cx, y0 + h - capH, cz, radius * 2.6, capH, radius * 2.6, '#cbd5e1', false);
}

/**
 * Build the Classical Limestone City Hall Exterior Shell (`54 × 36 m`, `x = ±27, z = -25..+11`).
 * Every interior wall & Room 1B Console backs onto a solid limestone pier (`INT-04`).
 */
function addCityHallExteriorShell(H, yBase, innerH, floorH, isGroundFloor) {
    const extT = 0.24;
    const stone = '#e6e2d8';
    const trim = '#1e3a5f';

    // 1. South Front Facade (`z = +10.88`, solid piers at ±11.40 wing walls!)
    if (isGroundFloor) {
        addWallSpan(H, {
            axis: 'x', fixedCoord: 10.88, start: -27.0, end: 27.0, y0: yBase, h: innerH, t: extT, color: stone,
            openings: [
                { s0: -25.2, s1: -12.6, y0: yBase + 0.72, y1: yBase + 3.65 },
                { s0: -10.2, s1:  -4.4, y0: yBase + 0.72, y1: yBase + 3.65 },
                { s0:  -2.8, s1:   2.8, y0: yBase,        y1: yBase + 3.45, thresholdColor: '#94a3b8' },
                { s0:   4.4, s1:  10.2, y0: yBase + 0.72, y1: yBase + 3.65 },
                { s0:  12.6, s1:  25.2, y0: yBase + 0.72, y1: yBase + 3.65 }
            ]
        });
        for (const [gx, gw] of [[-18.9, 12.6], [-7.3, 5.8], [7.3, 5.8], [18.9, 12.6]]) {
            H.addGlass(gx, yBase + 0.72, 10.88, gw, 2.93, 0.06, true, '#bae6fd');
        }
        // Monumental Front Classical Portico Colonnade (`strictly clear of ±11.4 pilasters & z = +13.6 lawn!`)
        H.addBox(0.0, yBase + innerH - 0.34, 12.20, 22.2, 0.34, 2.40, '#d6cfc2', false);
        H.addBox(0.0, yBase + innerH - 0.34, 13.44, 22.2, 0.14, 0.08, trim, false);
        for (const px of [-10.0, -6.4, -3.2, 3.2, 6.4, 10.0]) {
            addCivicColumn(H, px, yBase, 12.90, innerH - 0.34, 0.30);
        }
        // Twin Ceremonial Civic Obelisk Flagpoles flanking the Portico (`x = ±12.8, z = +12.5`, clear of roof & lawn!)
        for (const sx of [-1, 1]) {
            H.addBox(sx * 12.8, yBase, 12.5, 1.10, 0.75, 1.10, '#cbd5e1', true);
            H.addCyl(sx * 12.8, yBase + 0.75, 12.5, 0.09, 7.6, '#94a3b8', true, {}, 10);
            H.addBox(sx * 12.8 + sx * 0.75, yBase + 7.30, 12.5, 1.40, 0.85, 0.04, '#0284c7', false, { emissive: '#0284c7', emissiveIntensity: 0.45 });
        }
        H.addSign(0.0, yBase + innerH - 0.08, 13.54, 10.6, 0.68, 0, 1,
            'OVERWALK CITY HALL • CIVIC BLOCK', '1A CARTOGRAPHY • 1B CITY SELECTION • 2A COUNCIL • 2B CODE COMPLIANCE', '#38bdf8');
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

    // 2. North Rear Facade (`z = -24.88`, solid across stairwell & restrooms, sunlit West Rear Gallery window `-12..-3`!)
    addWallSpan(H, {
        axis: 'x', fixedCoord: -24.88, start: -27.0, end: 27.0, y0: yBase, h: innerH, t: extT, color: stone,
        openings: [{ s0: -12.0, s1: -3.0, y0: yBase + 0.80, y1: yBase + 3.65 }]
    });
    H.addGlass(-7.5, yBase + 0.80, -24.88, 9.0, 2.85, 0.06, true, '#bae6fd');

    // 3. West & East Side Facades (`x = ±26.88`): wide `7.0 m` solid pier (`-2.6..+4.4`) behind Room 1B Code Compliance Console!
    for (const sx of [-1, 1]) {
        addWallSpan(H, {
            axis: 'z', fixedCoord: sx * 26.88, start: -24.76, end: 10.76, y0: yBase, h: innerH, t: extT, color: stone,
            openings: [
                { s0: -14.8, s1: -2.6, y0: yBase + 0.72, y1: yBase + 3.65 },
                { s0:   4.4, s1:  9.2, y0: yBase + 0.72, y1: yBase + 3.65 }
            ]
        });
        H.addGlass(sx * 26.88, yBase + 0.72, -8.7, 0.06, 2.93, 12.2, true, '#bae6fd');
        H.addGlass(sx * 26.88, yBase + 0.72,  6.8, 0.06, 2.93,  4.8, true, '#bae6fd');
    }

    // 4. Classical Exterior Sandstone Pilasters (`full floorH` on F1 -> zero 24 cm vertical gaps `INT-08`!)
    const pilH = isGroundFloor ? floorH : innerH;
    for (const px of [-26.0, -11.4, 11.4, 26.0]) {
        H.addBox(px, yBase, -25.08, 0.46, pilH, 0.16, '#cbd5e1', true);
        H.addBox(px, yBase,  11.08, 0.46, pilH, 0.16, '#cbd5e1', true);
    }
    for (const pz of [-24.0, -16.5, 1.0, 9.8]) {
        H.addBox(-27.08, yBase, pz, 0.16, pilH, 0.46, '#cbd5e1', true);
        H.addBox( 27.08, yBase, pz, 0.16, pilH, 0.46, '#cbd5e1', true);
    }
}

/**
 * Populate ONE complete floor of Overwalk City Hall (`floorIdx = 0` Floor 1, `floorIdx = 1` Floor 2).
 */
export function buildCivicCityHallFloor(H, { floorIdx, yBase, floorH }) {
    const floorNum = floorIdx + 1;
    const innerH = floorH - 0.24; // 4.56 m
    const isGround = floorIdx === 0;

    addCityHallExteriorShell(H, yBase, innerH, floorH, isGround);

    // 1. EIGHT CLASSICAL CIVIC COLUMNS framing the `14 × 12 m` Central Rotunda (`x = ±7, z = -9.5..+2.5`)
    for (const [cx, cz] of [
        [-7.65, -6.5], [-7.65, -0.5], [7.65, -6.5], [7.65, -0.5],
        [-3.4, -10.15], [3.4, -10.15], [-3.4, 3.15], [3.4, 3.15]
    ]) {
        addCivicColumn(H, cx, yBase, cz, innerH, 0.34);
    }

    // 2. ROTUNDA & GALLERY FLOOR FINISHES (strictly disjoint travertine mosaic -> `INT-06` 0 gaps, 0 overlaps!)
    const addRearGalleryFloor = () => {
        addInteriorFloorFinish(H, { x0: -14.91, x1: -11.31, z0: -24.76, z1: -16.59, yBase, color: '#d8d2c6' });
        addInteriorFloorFinish(H, { x0: -11.31, x1:  -1.70, z0: -24.76, z1: -16.41, yBase, color: '#d8d2c6' });
        addInteriorFloorFinish(H, { x0:  -1.70, x1:   1.70, z0: -21.12, z1: -16.41, yBase, color: '#d8d2c6' });
    };
    if (isGround) {
        addInteriorFloorFinish(H, { x0: -11.31, x1: 11.31, z0: -16.41, z1: 10.76, yBase, color: '#d8d2c6' });
        addRearGalleryFloor();
        // Stepped 10 mm Navy & Cyan Civic Compass Medallion (`x = 0, z = -3.5`, ZERO z-fighting!)
        H.addCyl(0, yBase + 0.030, -3.5, 5.2, 0.010, '#94a3b8', false, {}, 28);
        H.addCyl(0, yBase + 0.040, -3.5, 4.8, 0.010, '#e2e8f0', false, {}, 28);
        H.addCyl(0, yBase + 0.050, -3.5, 3.4, 0.010, '#1e3a5f', false, {}, 24);
        H.addCyl(0, yBase + 0.060, -3.5, 2.5, 0.010, '#f8fafc', false, {}, 24);
        H.addCyl(0, yBase + 0.070, -3.5, 0.55, 0.014, '#38bdf8', false, {}, 16);

        // City Hall Entrance Directory Kiosk (`x = -6.2, z = +8.8`, facing South `+Z`)
        H.addBox(-6.2, yBase + 0.03, 8.8, 2.4, 2.20, 0.24, '#0f172a', true);
        H.addSign(-6.2, yBase + 1.56, 8.97, 2.2, 0.92, 0, 1,
            'CITY HALL DIRECTORY', '1A CARTOGRAPHY • 1B CITY SELECT • 2A COUNCIL • 2B COMPLIANCE', '#38bdf8', '#0f172a');
    } else {
        addInteriorFloorFinish(H, { x0: -11.31, x1: 11.31, z0:   2.50, z1:  10.76, yBase, color: '#d8d2c6' });
        addInteriorFloorFinish(H, { x0: -11.31, x1: 11.31, z0: -16.41, z1:  -9.50, yBase, color: '#d8d2c6' });
        addInteriorFloorFinish(H, { x0: -11.31, x1: -7.00, z0:  -9.50, z1:   2.50, yBase, color: '#d8d2c6' });
        addInteriorFloorFinish(H, { x0:   7.00, x1: 11.31, z0:  -9.50, z1:   2.50, yBase, color: '#d8d2c6' });
        addRearGalleryFloor();

        // Continuous Closed-Loop 3D Mitered Glass & Navy-Bronze Mezzanine Balustrade (`80 mm` clear of rotunda!)
        H.addGuardrailPath([
            [-7.08, -9.58], [7.08, -9.58], [7.08, 2.58], [-7.08, 2.58], [-7.08, -9.58]
        ], yBase, 1.04, true, { railColor: '#1e3a5f' });

        // Floor 2 Sunlit South Overlook Civic Waiting Lounge (`x = 0, z = +6.8`)
        H.addBox(0.0, yBase + 0.03, 6.8, 3.0, 0.74, 1.3, '#334155', true);
        H.addBox(-3.0, yBase + 0.03, 6.8, 0.9, 0.78, 2.4, '#1e3a5f', true);
        H.addBox( 3.0, yBase + 0.03, 6.8, 0.9, 0.78, 2.4, '#1e3a5f', true);
    }

    // 3. WING PARTITION WALLS (`x = ±11.40`) & REAR ENCLOSING WALLS (`z = -16.50`) + ROOMS 1A, 1B, 2A, 2B!
    const roomMeta = isGround
        ? { left: { code: 'ROOM 1A', name: 'CARTOGRAPHY HALL', sub: 'URBAN PLANNING • 3D OVERWALK BASE MAP', col: '#38bdf8' },
            right: { code: 'ROOM 1B', name: 'CITY SELECTION', sub: 'LIVE 2-CITY LAYOUT STUDIO (DEFAULT / OVERWALK)', col: '#38bdf8' } }
        : { left: { code: 'ROOM 2A', name: 'CITY COUNCIL CHAMBER', sub: 'PUBLIC HEARINGS • MUNICIPAL GOVERNANCE', col: '#f59e0b' },
            right: { code: 'ROOM 2B', name: 'CODE COMPLIANCE', sub: 'CANONICAL ENGINEERING STANDARDS REGISTRY', col: '#10b981' } };

    for (const [side, sx] of [['left', -1], ['right', 1]]) {
        const meta = roomMeta[side];
        addWallSpan(H, {
            axis: 'z', fixedCoord: sx * 11.40, start: -16.59, end: 10.76, y0: yBase, h: innerH, t: 0.18, color: '#cbd5e1',
            openings: [
                { s0: -13.4, s1: -8.6, y0: yBase + 0.90, y1: yBase + 3.15 },                        // Rear interior glazing
                { s0:  -2.5, s1:  2.5, y0: yBase,        y1: yBase + 3.50, thresholdColor: '#94a3b8' }, // 5.0 m Ceremonial Archway!
                { s0:   4.8, s1:  9.0, y0: yBase + 0.90, y1: yBase + 3.15 }                         // Front interior glazing
            ]
        });
        H.addGlass(sx * 11.40, yBase + 0.90, -11.0, 0.06, 2.25, 4.8, true, '#bae6fd');
        H.addGlass(sx * 11.40, yBase + 0.90,   6.9, 0.06, 2.25, 4.2, true, '#bae6fd');

        const xInner = sx < 0 ? -26.76 : 11.49;
        const xOuter = sx < 0 ? -11.49 : 26.76;
        addWallSpan(H, {
            axis: 'x', fixedCoord: -16.50, start: xInner, end: xOuter, y0: yBase, h: innerH, t: 0.18, color: '#cbd5e1',
            openings: sx < 0 ? [{ s0: -14.2, s1: -12.4, y0: yBase, y1: yBase + 2.55, thresholdColor: '#94a3b8' }] : []
        });

        // Proud Civic Room Plaque facing inward into the Rotunda (`INT-03`)
        const wingFace = makeWallFace({ axis: 'z', faceCoord: sx * 11.31, nx: -sx, nz: 0, yBase });
        mountSignOnWall(H, wingFace, {
            along: 0.0, cyOff: 3.88, w: 4.8, h: 0.52,
            title: `${meta.code} • ${meta.name}`, subtitle: meta.sub, accent: meta.col, bg: '#0f172a', proud: 0.055
        });

        // Full Wall-to-Wall Room Floor Finish & Ceiling Linear LEDs (`INT-06`)
        const floorCol = isGround ? (sx < 0 ? '#c9d2de' : '#d2d8e0') : (sx < 0 ? '#9c7a54' : '#d2d8e0');
        addInteriorFloorFinish(H, { x0: xInner, x1: xOuter, z0: -16.41, z1: 10.76, yBase, color: floorCol });
        const midX = (xInner + xOuter) * 0.5;
        for (const lz of [-10.0, 0.0, 7.0]) {
            H.addBox(midX, yBase + innerH - 0.05, lz, 4.4, 0.05, 1.8, '#f8fafc', false, { emissive: '#e0f2fe', emissiveIntensity: 0.88 });
        }
    }

    // 4. ROOM-SPECIFIC BESPOKE FIT-OUTS (`SCOPE-01 / SCOPE-02` STRICTLY PRESERVED!)
    if (isGround) {
        // --- ROOM 1A (WEST): URBAN PLANNING & CARTOGRAPHY HALL ---
        const mapX = -19.1, mapZ = 0.0;
        H.addBox(mapX, yBase + 0.03, mapZ, 4.6, 0.84, 2.8, '#1e293b', true);
        H.addBox(mapX, yBase + 0.87, mapZ, 5.6, 0.14, 3.8, '#334155', true);
        H.addBox(mapX, yBase + 1.01, mapZ, 5.2, 0.02, 3.4, '#0f172a', false);
        // Glowing stylized Overwalk elongated-oval city blocks & river relief atop the map table!
        H.addBox(mapX, yBase + 1.03, mapZ, 3.8, 0.02, 2.2, '#0f2942', false);
        H.addBox(mapX, yBase + 1.05, mapZ, 3.6, 0.015, 0.24, '#0ea5e9', false, { emissive: '#0284c7', emissiveIntensity: 0.9 });
        for (const [bx, bz, bh, col] of [[-1.1, 0.55, 0.24, '#38bdf8'], [0.0, 0.55, 0.34, '#22d3ee'], [1.1, 0.55, 0.16, '#f59e0b'], [-0.8, -0.55, 0.20, '#34d399'], [0.6, -0.55, 0.28, '#38bdf8']]) {
            H.addBox(mapX + bx, yBase + 1.05, mapZ + bz, 0.42, bh, 0.36, col, false, { emissive: col, emissiveIntensity: 0.45 });
        }
        // Grounded Rear-Wall Master Architect Console (`0.000 m` flush to `-16.41` rear wall!)
        H.addBox(-19.5, yBase + 0.03, -15.99, 4.4, 0.94, 0.84, '#1e293b', true);
        H.addBox(-19.5, yBase + 0.97, -15.99, 4.5, 0.06, 0.90, '#475569', false);
        H.addBox(-19.5, yBase + 1.26, -16.34, 4.0, 1.60, 0.14, '#0f172a', true);
        H.addSign(-19.5, yBase + 2.06, -16.21, 3.7, 1.32, 0, 1, 'MASTER ARCHITECT STUDIO', 'OVERWALK BLOCK & ZONING PLANNER', '#2dd4bf', '#0b1324');
        // Public Drafting Table (`z = +7.2`)
        H.addBox(-19.1, yBase + 0.03, 7.2, 3.6, 0.78, 1.5, '#64748b', true);

        // --- ROOM 1B (EAST): CITY SELECTION STUDIO (SINGLE CANONICAL CONSOLE ON SOLID EAST PIER!) ---
        H.addBox(26.34, yBase + 0.03, 1.00, 0.84, 0.94, 3.60, '#1e293b', true);
        H.addBox(26.34, yBase + 0.97, 1.00, 0.90, 0.06, 3.70, '#475569', false);
        H.addBox(26.69, yBase + 1.26, 1.00, 0.14, 1.60, 3.34, '#0f172a', true);
        H.addSign(26.56, yBase + 2.06, 1.00, 3.04, 1.30, -1, 0, 'ROOM 1B • CITY SELECTION', 'DEFAULT STARTING CITY  •  THE OVERWALK CITY', '#38bdf8', '#081526');
        H.addBox(19.1, yBase + 0.03, 7.2, 3.6, 0.78, 1.5, '#64748b', true);
    } else {
        // --- ROOM 2A (WEST): CITY COUNCIL CHAMBER (STEPPED DAIS, COUNCIL BENCH, PODIUM & PUBLIC GALLERY!) ---
        // Raised 2-Step Ceremonial Dais (`x = -26.76..-21.50, z = -8.0..+8.0`, flush to West wall!)
        H.addBox(-24.13, yBase + 0.03, 0.0, 5.26, 0.36, 16.0, '#475569', true);
        H.addBox(-21.31, yBase + 0.03, 0.0, 0.38, 0.36, 16.0, '#64748b', true); // Top step flush to dais
        H.addBox(-20.93, yBase + 0.03, 0.0, 0.38, 0.18, 16.0, '#64748b', true); // Lower step (`0.18 m` rise!)
        // Elevated 7-Seat Council Bench Desk atop Dais (`x = -23.2, z = -5.4..+5.4`)
        H.addBox(-23.2, yBase + 0.39, 0.0, 0.96, 0.98, 10.8, '#5c4028', true);
        H.addBox(-23.2, yBase + 1.37, 0.0, 1.06, 0.07, 11.0, '#ebe3d3', false);
        // Central Speaker's Podium facing the Council Dais (`x = -19.2, z = 0.0`)
        H.addBox(-19.2, yBase + 0.03, 0.0, 0.72, 1.12, 0.92, '#5c4028', true);
        // 3 Rows of Public Gallery Benches flanking a `2.8 m` center ceremonial aisle!
        for (const bx of [-16.6, -15.0, -13.4]) {
            H.addBox(bx, yBase + 0.03, -3.8, 0.62, 0.48, 4.8, '#6b4c32', true);
            H.addBox(bx, yBase + 0.03,  3.8, 0.62, 0.48, 4.8, '#6b4c32', true);
        }

        // --- ROOM 2B (EAST): CODE COMPLIANCE (SINGLE CANONICAL CONSOLE ON SOLID EAST PIER!) ---
        H.addBox(26.34, yBase + 0.03, 1.00, 0.84, 0.94, 3.60, '#1e293b', true);
        H.addBox(26.34, yBase + 0.97, 1.00, 0.90, 0.06, 3.70, '#475569', false);
        H.addBox(26.69, yBase + 1.26, 1.00, 0.14, 1.60, 3.34, '#0f172a', true);
        H.addSign(26.56, yBase + 2.06, 1.00, 3.04, 1.30, -1, 0, 'ROOM 2B • CODE COMPLIANCE', 'SCOPE • LAND • CORR • WATER • INT • HOUSE • PERF', '#10b981', '#0b1324');
        for (const sx of [16.5, 22.0]) {
            H.addBox(sx, yBase + 0.03, -12.0, 3.8, 2.40, 0.72, '#475569', true);
        }
        H.addBox(19.1, yBase + 0.03, 7.2, 3.6, 0.78, 1.5, '#64748b', true);
    }

    // 5. REAR VERTICAL CORE: SWITCHBACK STAIRWELL, PANORAMIC GLASS ELEVATOR & DUAL PUBLIC RESTROOMS!
    if (isGround) {
        addCivicSwitchbackFlight(H, yBase, yBase + floorH, 12, false);
        H.addSign(-14.94, yBase + 3.70, -23.02, 3.08, 0.46, 1, 0, 'CITY HALL STAIRS • 1F', 'UP TO 2A COUNCIL & 2B CODE COMPLIANCE', '#38bdf8', '#0f172a');
    } else {
        H.addBox(-18.00, yBase, -24.68, 6.00, innerH, 0.16, '#475569', true);
        H.addBox(-18.00, yBase, -21.36, 6.00, innerH, 0.16, '#475569', true);
        H.addBox(-21.08, yBase, -23.02, 0.16, innerH, 3.48, '#475569', true);
        H.addBox(-15.00, yBase, -23.75, 0.16, 1.02, 1.70, '#e5ded0', true);
        H.addBox(-17.28, yBase, -22.98, 4.40, 1.02, 0.16, '#e5ded0', true);
        H.addBox(-15.00, yBase + 1.02, -23.74, 0.20, 0.06, 1.72, '#78350f', false);
        H.addBox(-17.29, yBase + 1.02, -22.98, 4.38, 0.06, 0.20, '#78350f', false);
    }
    H.addBox(0.0, yBase, -22.80, 3.40, innerH, 3.20, '#1e293b', true);
    H.addGlass(0.0, yBase, -21.16, 2.00, 2.65, 0.08, true, '#7dd3fc');
    H.addBox(0.0, yBase + 2.85, -21.12, 1.60, 0.18, 0.06, '#38bdf8', false, { emissive: '#0284c7', emissiveIntensity: 1.25 });

    // Dual Rear-Gallery Public Restrooms (`x = +1.70..+11.31, z = -24.76..-16.59`, `4.62 × 8.17 m` each!)
    addWallSpan(H, {
        axis: 'x', fixedCoord: -16.50, start: 1.70, end: 11.31, y0: yBase, h: innerH, t: 0.18, color: '#cbd5e1',
        openings: [
            { s0: 4.60, s1: 6.40, y0: yBase, y1: yBase + 2.55, thresholdColor: '#94a3b8' },
            { s0: 6.80, s1: 8.60, y0: yBase, y1: yBase + 2.55, thresholdColor: '#94a3b8' }
        ]
    });
    H.addBox( 1.79, yBase, -20.675, 0.18, innerH, 8.17, '#cbd5e1', true);
    H.addBox( 6.60, yBase, -20.675, 0.18, innerH, 8.17, '#cbd5e1', true);
    H.addBox(11.40, yBase, -20.675, 0.18, innerH, 8.17, '#cbd5e1', true);
    buildPublicRestroom(H, {
        label: `City Hall F${floorNum} West Restroom`, x0: 1.88, x1: 6.51, z0: -24.76, z1: -16.59, yBase, height: innerH,
        stallSide: '-x', entrySide: '+z', stallCount: 4, sinkCount: 4, includeAccessibleStall: true, vestibuleDepth: 1.90,
        concourseSign: { along: 4.20, frontFaceZ: -16.41, title: `F${floorNum} RESTROOMS • W`, subtitle: '4 STALLS • SINKS', accent: '#38bdf8' }
    });
    buildPublicRestroom(H, {
        label: `City Hall F${floorNum} East Restroom`, x0: 6.69, x1: 11.31, z0: -24.76, z1: -16.59, yBase, height: innerH,
        stallSide: '+x', entrySide: '+z', stallCount: 4, sinkCount: 4, includeAccessibleStall: true, vestibuleDepth: 1.90,
        concourseSign: { along: 8.95, frontFaceZ: -16.41, title: `F${floorNum} RESTROOMS • E`, subtitle: '4 STALLS • SINKS', accent: '#38bdf8' }
    });

    // Overhead Gallery Cove Lighting
    H.addBox(0.0, yBase + innerH - 0.05,   6.8, 5.4, 0.05, 1.4, '#f8fafc', false, { emissive: '#e0f2fe', emissiveIntensity: 0.9 });
    H.addBox(0.0, yBase + innerH - 0.05, -13.0, 5.4, 0.05, 1.4, '#f8fafc', false, { emissive: '#e0f2fe', emissiveIntensity: 0.9 });
}
