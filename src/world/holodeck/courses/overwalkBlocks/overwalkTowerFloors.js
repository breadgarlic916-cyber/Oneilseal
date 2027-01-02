/**
 * File: src/world/holodeck/courses/overwalkBlocks/overwalkTowerFloors.js
 * Ground-Floor Double-Height Grand Lobby (Security Room, Leasing Office, Espresso Lounge,
 * Concierge, Turnstiles, 8-Elevator Marble Hall & Dual Public Restrooms) AND Typical Class-A
 * Office Suite Floors 2 & 3 (360° Ring Corridor, 8 Bespoke Suites/Floor + Core Restrooms)
 * for Sim 3 • Module 6: Tier L Overwalk Skyscraper Block (`92 × 60 m`)
 *
 * Strictly built to City Hall Room 1B Code Compliance (`INT-01..09`, `PERF-03..05`).
 */

import { addTowerCoreSwitchbackFlight } from './overwalkTowerBase.js';
import { addWallSpan, makeWallFace, mountSignOnWall, addInteriorFloorFinish } from '../../../architecture/roomTopology.js';
import { buildPublicRestroom } from '../../../architecture/prefabs/publicRestroom.js';

/**
 * Build the Architectural Exterior Curtainwall & Stone Pier Shell (`64 × 40 m`, `x = ±32, z = ±20`).
 * Every interior demising wall terminates squarely into a solid limestone pier (`INT-04`).
 */
export function addTowerExteriorFacade(H, yBase, wallH, floorH, isLobby, isTopWalkable = false, opts = {}) {
    const extT = 0.24;
    const stone = '#c8c2b6';
    const bronze = '#334155';
    const nightGlassOpts = { nightLitTower: true, towerSeed: opts.towerSeed || 1 };

    // North & South Exterior Walls (`z = ±19.88`, full `64.00 m` wide, disjoint from W/E walls!)
    for (const sz of [-1, 1]) {
        const zWall = sz * 19.88;
        if (isLobby) {
            // Grand Portal (`x = -4..+4`, `3.85 m` clear height) + Lobby Curtainwall Glazing + Solid Piers at ±20.20!
            addWallSpan(H, {
                axis: 'x', fixedCoord: zWall, start: -32.0, end: 32.0, y0: yBase, h: wallH, t: extT, color: stone,
                openings: [
                    { s0: -30.0, s1: -21.2, y0: yBase + 0.50, y1: yBase + 4.90 },
                    { s0: -19.2, s1:  -6.2, y0: yBase + 0.50, y1: yBase + 4.90 },
                    { s0:  -4.0, s1:   4.0, y0: yBase,        y1: yBase + 3.85, thresholdColor: '#94a3b8' },
                    { s0:   6.2, s1:  19.2, y0: yBase + 0.50, y1: yBase + 4.90 },
                    { s0:  21.2, s1:  30.0, y0: yBase + 0.50, y1: yBase + 4.90 }
                ]
            });
            for (const [gx, gw] of [[-25.6, 8.8], [-12.7, 13.0], [12.7, 13.0], [25.6, 8.8]]) {
                H.addGlass(gx, yBase + 0.50, zWall, gw, 4.40, 0.06, true, '#bae6fd', nightGlassOpts);
            }
            // Grand Bronze Entrance Canopy flush outside `±20.00`
            H.addBox(0.0, yBase + 3.85, sz * 21.40, 11.4, 0.24, 2.80, bronze, false);
            if (!opts.skipSigns) {
                H.addSign(0.0, yBase + 4.24, sz * 22.86, 8.4, 0.62, 0, sz,
                    'SOLSTICE TOWER • CLASS-A SUITES', sz > 0 ? 'MAIN LOBBY • SECURITY • ELEVATOR HALL' : 'NORTH PLAZA ENTRANCE • OVERWALK LEVEL', '#38bdf8');
            }
        } else {
            // Office Suite Curtainwall: Solid piers strictly at ±32..±29.6, ±16.8..±15.2 & -6.4..+6.4 (`INT-04`)!
            addWallSpan(H, {
                axis: 'x', fixedCoord: zWall, start: -32.0, end: 32.0, y0: yBase, h: wallH, t: extT, color: stone,
                openings: [
                    { s0: -29.6, s1: -16.8, y0: yBase + 0.55, y1: yBase + 3.60 },
                    { s0: -15.2, s1:  -6.4, y0: yBase + 0.55, y1: yBase + 3.60 },
                    { s0:   6.4, s1:  15.2, y0: yBase + 0.55, y1: yBase + 3.60 },
                    { s0:  16.8, s1:  29.6, y0: yBase + 0.55, y1: yBase + 3.60 }
                ]
            });
            for (const [gx, gw] of [[-23.2, 12.8], [-10.8, 8.8], [10.8, 8.8], [23.2, 12.8]]) {
                H.addGlass(gx, yBase + 0.55, zWall, gw, 3.05, 0.06, true, '#bae6fd', nightGlassOpts);
            }
        }
    }

    // West & East Exterior Walls (`x = ±31.88`, `z = -19.76..+19.76`, strictly disjoint!)
    for (const sx of [-1, 1]) {
        const xWall = sx * 31.88;
        if (isLobby) {
            // Solid piers strictly at ±19.76..±17.60 & ±11.20..±9.20 (covers `z = ±10.20` lobby wing partitions!)
            addWallSpan(H, {
                axis: 'z', fixedCoord: xWall, start: -19.76, end: 19.76, y0: yBase, h: wallH, t: extT, color: stone,
                openings: [
                    { s0: -17.6, s1: -11.2, y0: yBase + 0.50, y1: yBase + 4.90 },
                    { s0:  -9.2, s1:   9.2, y0: yBase + 0.50, y1: yBase + 4.90 },
                    { s0:  11.2, s1:  17.6, y0: yBase + 0.50, y1: yBase + 4.90 }
                ]
            });
            for (const [gz, gd] of [[-14.4, 6.4], [0.0, 18.4], [14.4, 6.4]]) {
                H.addGlass(xWall, yBase + 0.50, gz, 0.06, 4.40, gd, true, '#bae6fd', nightGlassOpts);
            }
        } else {
            // Solid piers strictly at ±19.76..±17.60 & -1.20..+1.20 (covers `z = 0.0` corner suite divider!)
            addWallSpan(H, {
                axis: 'z', fixedCoord: xWall, start: -19.76, end: 19.76, y0: yBase, h: wallH, t: extT, color: stone,
                openings: [
                    { s0: -17.6, s1: -1.2, y0: yBase + 0.55, y1: yBase + 3.60 },
                    { s0:   1.2, s1: 17.6, y0: yBase + 0.55, y1: yBase + 3.60 }
                ]
            });
            H.addGlass(xWall, yBase + 0.55, -9.4, 0.06, 3.05, 16.4, true, '#bae6fd', nightGlassOpts);
            H.addGlass(xWall, yBase + 0.55,  9.4, 0.06, 3.05, 16.4, true, '#bae6fd', nightGlassOpts);
        }
    }

    // Continuous Architectural Exterior Vertical Fins (`full floorH` on Lobby/F2 so zero 24 cm gaps `INT-08`!)
    const finH = isTopWalkable ? wallH : floorH;
    for (const px of [-30.8, -16.0, -6.0, 6.0, 16.0, 30.8]) {
        H.addBox(px, yBase, -20.08, 0.44, finH, 0.16, bronze, true);
        H.addBox(px, yBase,  20.08, 0.44, finH, 0.16, bronze, true);
    }
    for (const pz of [-18.4, 0.0, 18.4]) {
        H.addBox(-32.08, yBase, pz, 0.16, finH, 0.44, bronze, true);
        H.addBox( 32.08, yBase, pz, 0.16, finH, 0.44, bronze, true);
    }
}

/**
 * Build the Central 8-Elevator Marble Core + Dual Core Switchback Stairwells on Lobby, Floor 2, or Floor 3.
 */
function addTowerCentralCore(H, { yBase, innerH, floorH, floorLabel, nextFloorStairs, isTopFloor }) {
    // 1. Dual Core Switchback Stairwells (`x = ±6.62..±12.62, z = -6.82..-3.66`)
    if (nextFloorStairs > 0) {
        addTowerCoreSwitchbackFlight(H, -1, yBase, yBase + floorH, nextFloorStairs, false);
        addTowerCoreSwitchbackFlight(H,  1, yBase, yBase + floorH, nextFloorStairs, false);
    } else if (isTopFloor) {
        // Floor 3 Stairwell Top Safety Enclosure (flush L-corner capped pony walls, ZERO drop-offs, ZERO cap gaps!)
        for (const s of [-1, 1]) {
            H.addBox(s * 9.62, yBase, -6.90, 6.00, innerH, 0.16, '#475569', true);
            H.addBox(s * 9.62, yBase, -3.58, 6.00, innerH, 0.16, '#475569', true);
            H.addBox(s * 12.70, yBase, -5.24, 0.16, innerH, 3.48, '#475569', true);
            H.addBox(s * 6.62, yBase, -5.97, 0.16, 1.02, 1.70, '#e5dfd4', true);
            H.addBox(s * 8.90, yBase, -5.20, 4.40, 1.02, 0.16, '#e5dfd4', true);
            H.addBox(s * 6.62, yBase + 1.02, -5.96, 0.20, 0.06, 1.72, '#78350f', false);
            H.addBox(s * 8.91, yBase + 1.02, -5.20, 4.38, 0.06, 0.20, '#78350f', false);
        }
    }

    // 2. Twin High-Speed Passenger Elevator Core Banks (`4` cars per side = `8` passenger elevators!)
    for (const s of [-1, 1]) {
        H.addBox(s * 9.70, yBase, 1.74, 6.16, innerH, 10.48, '#1e293b', true);
        for (const ez of [-1.90, 0.55, 3.00, 5.45]) {
            H.addBox(s * 6.58, yBase, ez, 0.08, 2.55, 1.50, '#475569', true);
            H.addBox(s * 6.52, yBase + 2.74, ez, 0.06, 0.14, 0.90, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 1.25 });
        }
        // Proud Core Stairwell & Elevator Directory Sign facing inward into the Central Marble Hall (`INT-03`!)
        H.addSign(s * 6.55, yBase + 3.25, 1.74, 4.8, 0.52, -s, 0,
            `${s < 0 ? 'WEST' : 'EAST'} ELEVATOR BANK • ${floorLabel}`, 'HIGH-RISE CARS 1–4 • PRESSURIZED CORE STAIRS NORTH', '#f59e0b');
    }

    // Central Marble Elevator Hall Floor Finish & Overhead Cove Light
    addInteriorFloorFinish(H, { x0: -6.54, x1: 6.54, z0: -6.98, z1: 6.98, yBase, color: '#d8d2c6' });
    H.addBox(0.0, yBase + innerH - 0.05, 0.0, 3.4, 0.05, 11.4, '#f8fafc', false, { emissive: '#fef3c7', emissiveIntensity: 0.9 });
}

/**
 * Populate the Double-Height Ground-Floor Grand Lobby (`y = 5.00..11.20 m`):
 *  - First-Floor Security Command Room (South-West corner overlooking Main Entrance & Turnstiles!)
 *  - Ground-Floor Dual Public Restrooms (South-East corner via `buildPublicRestroom`!)
 *  - Lobby Espresso Bar & Lounge (North-West) & Building Management / Leasing Office (North-East)
 *  - Sculptural Concierge Desk + Flanking Glass/Bronze Security Turnstiles + 8-Elevator Marble Hall
 */
export function buildTowerLobbyFloor(H, opts = {}) {
    const yBase = 5.00;
    const floorH = 6.20;
    const innerH = floorH - 0.24; // 5.96 m grand double-height lobby!

    addTowerExteriorFacade(H, yBase, innerH, floorH, true, false, opts);
    addTowerCentralCore(H, { yBase, innerH, floorH, floorLabel: 'LOBBY (1F)', nextFloorStairs: 16, isTopFloor: false });

    // 1. Open Grand Lobby Travertine Floor Finish (strictly disjoint mosaic clear of core & 4 corner wings!)
    addInteriorFloorFinish(H, { x0: -31.76, x1: -12.78, z0: -10.11, z1:  10.11, yBase, color: '#d8d2c6' });
    addInteriorFloorFinish(H, { x0:  12.78, x1:  31.76, z0: -10.11, z1:  10.11, yBase, color: '#d8d2c6' });
    addInteriorFloorFinish(H, { x0: -12.78, x1:  12.78, z0: -10.11, z1:  -6.98, yBase, color: '#d8d2c6' });
    addInteriorFloorFinish(H, { x0: -12.78, x1:  12.78, z0:   6.98, z1:  10.11, yBase, color: '#d8d2c6' });
    addInteriorFloorFinish(H, { x0: -20.11, x1:  20.11, z0: -19.76, z1: -10.11, yBase, color: '#d8d2c6' });
    addInteriorFloorFinish(H, { x0: -20.11, x1:  20.11, z0:  10.11, z1:  19.76, yBase, color: '#d8d2c6' });
    // Sculptural dark-granite lobby floor runner leading from South Main Entrance straight to Elevator Hall!
    H.addBox(0.0, yBase + 0.030, 13.4, 5.2, 0.012, 12.2, '#475569', false);

    // 2. Sculptural Concierge / Reception Desk (`x = 0.0, z = +13.5`) & Flanking Security Turnstile Gates (`z = +8.5`)
    H.addBox(0.0, yBase + 0.042, 13.5, 5.4, 1.06, 1.10, '#1e293b', true);
    H.addBox(0.0, yBase + 1.102, 13.5, 5.5, 0.08, 1.20, '#e2e8f0', false);
    H.addBox(0.0, yBase + 0.45, 14.07, 4.8, 0.08, 0.04, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 0.9 });
    // Security turnstile pedestals flanking a wide `4.8 m` open central walk-through lane
    for (const sx of [-1, 1]) {
        for (const tx of [2.5, 4.2, 5.9]) {
            H.addBox(sx * tx, yBase + 0.03, 8.5, 0.24, 1.02, 1.35, '#334155', true);
            H.addBox(sx * tx, yBase + 1.05, 8.5, 0.28, 0.04, 1.38, '#38bdf8', false, { emissive: '#0284c7', emissiveIntensity: 0.85 });
        }
    }

    // 3. FIRST-FLOOR SECURITY COMMAND ROOM (`x = -31.76..-20.20, z = +10.20..+19.76`, overlooks South Entrance & Turnstiles!)
    addWallSpan(H, {
        axis: 'x', fixedCoord: 10.20, start: -31.76, end: -20.11, y0: yBase, h: innerH, t: 0.18, color: '#cbd5e1',
        openings: [
            { s0: -29.8, s1: -24.2, y0: yBase + 1.00, y1: yBase + 2.75 },                                // Lobby observation glass!
            { s0: -23.0, s1: -21.2, y0: yBase,        y1: yBase + 2.55, thresholdColor: '#64748b' }      // Security entry door!
        ]
    });
    H.addGlass(-27.0, yBase + 1.00, 10.20, 5.60, 1.75, 0.06, true, '#bae6fd');
    H.addBox(-20.20, yBase, 15.025, 0.18, innerH, 9.47, '#cbd5e1', true);
    addInteriorFloorFinish(H, { x0: -31.76, x1: -20.29, z0: 10.29, z1: 19.76, yBase, color: '#475569' });
    const secOuter = makeWallFace({ axis: 'x', faceCoord: 10.11, nx: 0, nz: -1, yBase });
    mountSignOnWall(H, secOuter, {
        along: -26.0, cyOff: 3.18, w: 5.8, h: 0.52,
        title: 'SECURITY COMMAND & BADGE OFFICE', subtitle: '24/7 BUILDING MONITORING • VISITOR CHECK-IN', accent: '#f59e0b', proud: 0.055
    });
    // Security Room Fit-Out: Multi-Monitor CCTV Console Desk, Badge Counter & Server/Comms Racks!
    H.addBox(-26.8, yBase + 0.03, 12.2, 4.2, 1.02, 0.95, '#0f172a', true);
    H.addBox(-26.8, yBase + 1.05, 12.2, 4.3, 0.07, 1.02, '#334155', false);
    for (const mx of [-28.0, -26.8, -25.6]) {
        H.addBox(mx, yBase + 1.12, 12.0, 0.88, 0.48, 0.06, '#0f172a', false);
        H.addBox(mx, yBase + 1.15, 12.05, 0.78, 0.38, 0.03, '#38bdf8', false, { emissive: '#0ea5e9', emissiveIntensity: 1.0 });
    }
    // Comms & Access-Control Lockers flush against East security wall (`-20.29`)
    H.addBox(-20.72, yBase + 0.03, 16.0, 0.86, 2.35, 5.2, '#1e293b', true);
    H.addBox(-21.17, yBase + 1.65, 16.0, 0.04, 0.14, 4.8, '#22c55e', false, { emissive: '#16a34a', emissiveIntensity: 0.95 });

    // 4. GROUND-FLOOR DUAL PUBLIC RESTROOMS (`x = +20.29..+31.76, z = +10.29..+18.39`, built via `buildPublicRestroom`!)
    addWallSpan(H, {
        axis: 'x', fixedCoord: 10.20, start: 20.11, end: 31.76, y0: yBase, h: innerH, t: 0.18, color: '#cbd5e1',
        openings: [
            { s0: 23.80, s1: 25.60, y0: yBase, y1: yBase + 2.55, thresholdColor: '#94a3b8' },
            { s0: 26.36, s1: 28.16, y0: yBase, y1: yBase + 2.55, thresholdColor: '#94a3b8' }
        ]
    });
    H.addBox(20.20, yBase, 15.025, 0.18, innerH, 9.47, '#cbd5e1', true);
    H.addBox(25.98, yBase, 14.34, 0.18, innerH, 8.10, '#cbd5e1', true); // Shared wet plumbing wall!
    H.addBox(26.025, yBase, 18.48, 11.47, innerH, 0.18, '#cbd5e1', true); // Rear mechanical chase wall!
    buildPublicRestroom(H, {
        label: 'Tower Lobby West Restroom', x0: 20.29, x1: 25.89, z0: 10.29, z1: 18.39, yBase, height: innerH,
        stallSide: '-x', stallCount: 4, sinkCount: 4, includeAccessibleStall: true, vestibuleDepth: 1.90,
        concourseSign: { along: 23.1, frontFaceZ: 10.11, title: 'LOBBY RESTROOMS • WEST', subtitle: '4 STALLS • ACCESSIBLE • SINKS', accent: '#38bdf8' }
    });
    buildPublicRestroom(H, {
        label: 'Tower Lobby East Restroom', x0: 26.07, x1: 31.76, z0: 10.29, z1: 18.39, yBase, height: innerH,
        stallSide: '+x', stallCount: 4, sinkCount: 4, includeAccessibleStall: true, vestibuleDepth: 1.90,
        concourseSign: { along: 28.9, frontFaceZ: 10.11, title: 'LOBBY RESTROOMS • EAST', subtitle: '4 STALLS • ACCESSIBLE • SINKS', accent: '#38bdf8' }
    });

    // 5. NORTH-WEST LOBBY ESPRESSO LOUNGE (`x = -31.76..-20.20, z = -19.76..-10.20`, warm open bespoke café alcove!)
    addInteriorFloorFinish(H, { x0: -31.76, x1: -20.11, z0: -19.76, z1: -10.11, yBase, color: '#9c7a54' });
    H.addBox(-25.8, yBase + 0.03, -15.4, 5.2, 1.04, 1.05, '#3b2f2f', true);
    H.addBox(-25.8, yBase + 1.07, -15.4, 5.3, 0.08, 1.15, '#e2e8f0', false);
    for (const lx of [-28.5, -23.5]) {
        H.addBox(lx, yBase + 0.03, -11.8, 1.4, 0.74, 1.4, '#78350f', true);
    }

    // 6. NORTH-EAST BUILDING MANAGEMENT & LEASING OFFICE (`x = +20.20..+31.76, z = -19.76..-10.20`)
    addWallSpan(H, {
        axis: 'x', fixedCoord: -10.20, start: 20.11, end: 31.76, y0: yBase, h: innerH, t: 0.18, color: '#cbd5e1',
        openings: [
            { s0: 21.2, s1: 23.0, y0: yBase, y1: yBase + 2.55, thresholdColor: '#94a3b8' },
            { s0: 24.2, s1: 29.8, y0: yBase + 0.55, y1: yBase + 2.95 }
        ]
    });
    H.addGlass(27.0, yBase + 0.55, -10.20, 5.60, 2.40, 0.06, true, '#bae6fd');
    H.addBox(20.20, yBase, -15.025, 0.18, innerH, 9.47, '#cbd5e1', true);
    addInteriorFloorFinish(H, { x0: 20.29, x1: 31.76, z0: -19.76, z1: -10.29, yBase, color: '#c4b8a6' });
    const leaseOuter = makeWallFace({ axis: 'x', faceCoord: -10.11, nx: 0, nz: 1, yBase });
    mountSignOnWall(H, leaseOuter, {
        along: 26.0, cyOff: 3.30, w: 5.8, h: 0.52,
        title: 'LEASING & BUILDING MANAGEMENT', subtitle: 'SUITE INQUIRIES • TENANT SERVICES', accent: '#38bdf8', proud: 0.055
    });
    H.addBox(26.5, yBase + 0.03, -15.2, 3.8, 0.78, 1.5, '#78350f', true);

    // Overhead Lobby Feature Lighting (strictly centered clear of `x = ±20.20` corner wing partitions!)
    for (const lx of [-26, -10, 10, 26]) {
        H.addBox(lx, yBase + innerH - 0.05, -14.5, 4.2, 0.05, 1.4, '#f8fafc', false, { emissive: '#fef3c7', emissiveIntensity: 0.9 });
    }
    for (const lx of [-26, -10, 10]) {
        H.addBox(lx, yBase + innerH - 0.05,  14.5, 4.2, 0.05, 1.4, '#f8fafc', false, { emissive: '#fef3c7', emissiveIntensity: 0.9 });
    }
}

/**
 * Populate ONE Typical Class-A Skyscraper Office Suite Floor (`Floor 2` or `Floor 3`):
 *  - 360° Ring Corridor around the Central 8-Elevator Core & Dual Switchback Stairwells
 *  - 8 Bespoke Modular Office Suites per Floor (4 panoramic 308 m² corners + 4 mid-bay suites):
 *    * Suite 201 (Floor 2 NW Corner) is a Model Staged Executive Spec Suite (glass conference room + workstations)
 *    * Remaining 15 suites are clean, bright, open Class-A "warm shell" suites ready for future tenants!
 *  - Dual Back-to-Back Floor Core Public Restrooms off the South Ring Corridor via `buildPublicRestroom`!
 */
export function buildTowerOfficeSuiteFloor(H, { floorNum, yBase, floorH, isTopFloor, towerSeed = 1 }) {
    const innerH = floorH - 0.24; // 4.16 m crisp Class-A ceiling height!
    const baseNum = floorNum * 100;

    addTowerExteriorFacade(H, yBase, innerH, floorH, false, isTopFloor, { towerSeed });
    addTowerCentralCore(H, {
        yBase, innerH, floorH,
        floorLabel: `FLOOR ${floorNum}`,
        nextFloorStairs: isTopFloor ? 0 : 12,
        isTopFloor
    });

    // 1. 360° Ring Corridor Floor Finish (strictly disjoint from core & suites -> `INT-06` 0 gaps!)
    addInteriorFloorFinish(H, { x0: -15.91, x1: -12.78, z0: -10.11, z1: 10.11, yBase, color: '#d8d2c6' });
    addInteriorFloorFinish(H, { x0:  12.78, x1:  15.91, z0: -10.11, z1: 10.11, yBase, color: '#d8d2c6' });
    addInteriorFloorFinish(H, { x0: -12.78, x1:  12.78, z0: -10.11, z1: -6.98, yBase, color: '#d8d2c6' });
    addInteriorFloorFinish(H, { x0: -12.78, x1:  12.78, z0:   6.98, z1: 10.11, yBase, color: '#d8d2c6' });

    // 2. Ring Corridor Enclosure Walls with Suite Entry Portals, Sidelight Glass & Proud Suite Plaques (`INT-03`)
    // West & East Corridor Walls (`x = ±16.00`, spanning `-19.76..+19.76` continuous -> ZERO T-corner slits!)
    for (const sx of [-1, 1]) {
        addWallSpan(H, {
            axis: 'z', fixedCoord: sx * 16.00, start: -19.76, end: 19.76, y0: yBase, h: innerH, t: 0.18, color: '#e2e8f0',
            openings: [
                { s0: -6.2, s1: -3.8, y0: yBase, y1: yBase + 2.65, thresholdColor: '#94a3b8' }, // North Corner Suite Entry
                { s0: -3.4, s1: -1.4, y0: yBase + 0.45, y1: yBase + 2.65 },                     // Sidelight Glass
                { s0:  1.4, s1:  3.4, y0: yBase + 0.45, y1: yBase + 2.65 },                     // Sidelight Glass
                { s0:  3.8, s1:  6.2, y0: yBase, y1: yBase + 2.65, thresholdColor: '#94a3b8' }  // South Corner Suite Entry
            ]
        });
        H.addGlass(sx * 16.00, yBase + 0.45, -2.4, 0.06, 2.20, 2.0, true, '#bae6fd');
        H.addGlass(sx * 16.00, yBase + 0.45,  2.4, 0.06, 2.20, 2.0, true, '#bae6fd');
        // Corner Suite Demising Wall (`z = 0.0`, strictly flush from `±16.09` to `±31.76`!)
        H.addBox(sx * 23.925, yBase, 0.0, 15.67, innerH, 0.18, '#cbd5e1', true);

        const corFace = makeWallFace({ axis: 'z', faceCoord: sx * 15.91, nx: -sx, nz: 0, yBase });
        mountSignOnWall(H, corFace, {
            along: -5.0, cyOff: 3.12, w: 3.8, h: 0.48,
            title: sx < 0 ? (floorNum === 2 ? `SUITE ${baseNum + 1} • MODEL SPEC` : `SUITE ${baseNum + 1} • NW CORNER`) : `SUITE ${baseNum + 2} • NE CORNER`,
            subtitle: '308 M² PANORAMIC CORNER SUITE', accent: sx < 0 && floorNum === 2 ? '#f59e0b' : '#38bdf8', proud: 0.055
        });
        mountSignOnWall(H, corFace, {
            along: 5.0, cyOff: 3.12, w: 3.8, h: 0.48,
            title: sx < 0 ? `SUITE ${baseNum + 3} • SW CORNER` : `SUITE ${baseNum + 4} • SE CORNER`,
            subtitle: '308 M² OPEN CLASS-A WARM SHELL', accent: '#38bdf8', proud: 0.055
        });
    }

    // North Corridor Wall (`z = -10.20`, strictly trimmed `-15.91..+15.91`!) + Center North Demising Wall (`x = 0.0`)
    addWallSpan(H, {
        axis: 'x', fixedCoord: -10.20, start: -15.91, end: 15.91, y0: yBase, h: innerH, t: 0.18, color: '#e2e8f0',
        openings: [
            { s0: -9.2, s1: -6.8, y0: yBase, y1: yBase + 2.65, thresholdColor: '#94a3b8' },
            { s0: -6.4, s1: -4.2, y0: yBase + 0.45, y1: yBase + 2.65 },
            { s0:  4.2, s1:  6.4, y0: yBase + 0.45, y1: yBase + 2.65 },
            { s0:  6.8, s1:  9.2, y0: yBase, y1: yBase + 2.65, thresholdColor: '#94a3b8' }
        ]
    });
    H.addGlass(-5.3, yBase + 0.45, -10.20, 2.2, 2.20, 0.06, true, '#bae6fd');
    H.addGlass( 5.3, yBase + 0.45, -10.20, 2.2, 2.20, 0.06, true, '#bae6fd');
    H.addBox(0.0, yBase, -15.025, 0.18, innerH, 9.47, '#cbd5e1', true);
    const northCorFace = makeWallFace({ axis: 'x', faceCoord: -10.11, nx: 0, nz: 1, yBase });
    mountSignOnWall(H, northCorFace, { along: -8.0, cyOff: 3.12, w: 3.8, h: 0.48, title: `SUITE ${baseNum + 5} • NORTH WEST`, subtitle: '150 M² OPEN SUITE', accent: '#38bdf8', proud: 0.055 });
    mountSignOnWall(H, northCorFace, { along:  8.0, cyOff: 3.12, w: 3.8, h: 0.48, title: `SUITE ${baseNum + 6} • NORTH EAST`, subtitle: '150 M² OPEN SUITE', accent: '#38bdf8', proud: 0.055 });

    // South Corridor Wall (`z = +10.20`, `-15.91..+15.91`): 2 Mid Suites + Center Dual Public Restrooms (`x = -5.8..+5.8`)!
    addWallSpan(H, {
        axis: 'x', fixedCoord: 10.20, start: -15.91, end: 15.91, y0: yBase, h: innerH, t: 0.18, color: '#e2e8f0',
        openings: [
            { s0: -12.0, s1: -9.6, y0: yBase, y1: yBase + 2.65, thresholdColor: '#94a3b8' }, // SW Mid Suite
            { s0:  -2.2, s1: -0.4, y0: yBase, y1: yBase + 2.55, thresholdColor: '#94a3b8' }, // West Restroom
            { s0:   0.4, s1:  2.2, y0: yBase, y1: yBase + 2.55, thresholdColor: '#94a3b8' }, // East Restroom
            { s0:   9.6, s1: 12.0, y0: yBase, y1: yBase + 2.65, thresholdColor: '#94a3b8' }  // SE Mid Suite
        ]
    });
    H.addBox(-5.80, yBase, 15.025, 0.18, innerH, 9.47, '#cbd5e1', true);
    H.addBox( 5.80, yBase, 15.025, 0.18, innerH, 9.47, '#cbd5e1', true);
    H.addBox( 0.00, yBase, 14.34,  0.18, innerH, 8.10, '#cbd5e1', true); // Shared wet plumbing wall!
    H.addBox( 0.00, yBase, 18.48, 11.42, innerH, 0.18, '#cbd5e1', true); // Rear wet chase wall!
    const southCorFace = makeWallFace({ axis: 'x', faceCoord: 10.11, nx: 0, nz: -1, yBase });
    mountSignOnWall(H, southCorFace, { along: -10.8, cyOff: 3.12, w: 3.6, h: 0.48, title: `SUITE ${baseNum + 7} • SOUTH WEST`, subtitle: '95 M² OPEN SUITE', accent: '#38bdf8', proud: 0.055 });
    mountSignOnWall(H, southCorFace, { along:  10.8, cyOff: 3.12, w: 3.6, h: 0.48, title: `SUITE ${baseNum + 8} • SOUTH EAST`, subtitle: '95 M² OPEN SUITE', accent: '#38bdf8', proud: 0.055 });

    buildPublicRestroom(H, {
        label: `Tower F${floorNum} West Restroom`, x0: -5.71, x1: -0.09, z0: 10.29, z1: 18.39, yBase, height: innerH,
        stallSide: '-x', stallCount: 4, sinkCount: 4, includeAccessibleStall: true, vestibuleDepth: 1.90,
        concourseSign: { along: -2.9, frontFaceZ: 10.11, title: `F${floorNum} RESTROOMS • WEST`, subtitle: '4 STALLS • ACCESSIBLE • SINKS', accent: '#38bdf8' }
    });
    buildPublicRestroom(H, {
        label: `Tower F${floorNum} East Restroom`, x0: 0.09, x1: 5.71, z0: 10.29, z1: 18.39, yBase, height: innerH,
        stallSide: '+x', stallCount: 4, sinkCount: 4, includeAccessibleStall: true, vestibuleDepth: 1.90,
        concourseSign: { along: 2.9, frontFaceZ: 10.11, title: `F${floorNum} RESTROOMS • EAST`, subtitle: '4 STALLS • ACCESSIBLE • SINKS', accent: '#38bdf8' }
    });

    // 3. Full Wall-to-Wall Suite Flooring (`INT-06`) & Overhead Linear Troffers for all 8 Suites!
    const suiteSpecs = [
        { x0: -31.76, x1: -16.09, z0: -19.76, z1:  -0.09, col: floorNum === 2 ? '#b89f82' : '#c9d2de', isModel: floorNum === 2 },
        { x0:  16.09, x1:  31.76, z0: -19.76, z1:  -0.09, col: '#c9d2de' },
        { x0: -31.76, x1: -16.09, z0:   0.09, z1:  19.76, col: '#c9d2de' },
        { x0:  16.09, x1:  31.76, z0:   0.09, z1:  19.76, col: '#c9d2de' },
        { x0: -15.91, x1:  -0.09, z0: -19.76, z1: -10.29, col: '#d2d8e0' },
        { x0:   0.09, x1:  15.91, z0: -19.76, z1: -10.29, col: '#d2d8e0' },
        { x0: -15.91, x1:  -5.89, z0:  10.29, z1:  19.76, col: '#d2d8e0' },
        { x0:   5.89, x1:  15.91, z0:  10.29, z1:  19.76, col: '#d2d8e0' }
    ];
    for (const s of suiteSpecs) {
        addInteriorFloorFinish(H, { x0: s.x0, x1: s.x1, z0: s.z0, z1: s.z1, yBase, color: s.col });
        const cx = (s.x0 + s.x1) * 0.5, cz = (s.z0 + s.z1) * 0.5;
        H.addBox(cx, yBase + innerH - 0.05, cz, Math.min((s.x1 - s.x0) - 3.0, 8.0), 0.05, 1.2, '#f8fafc', false, {
            emissive: '#e0f2fe', emissiveIntensity: 0.85
        });
        if (s.isModel) {
            // Model Staged Executive Spec Suite 201 (Reception + Conference Table + 4 Workstations + Pantry!)
            H.addBox(-19.5, yBase + 0.03, -5.0, 0.90, 1.02, 2.8, '#1e293b', true);
            H.addBox(-19.5, yBase + 1.05, -5.0, 0.98, 0.07, 2.9, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 0.45 });
            H.addBox(-27.2, yBase + 0.03, -15.4, 4.6, 0.76, 1.8, '#78350f', true);
            for (const wx of [-28.5, -24.0]) {
                for (const wz of [-8.8, -4.4]) {
                    H.addBox(wx, yBase + 0.03, wz, 1.8, 0.76, 0.85, '#334155', true);
                }
            }
            // Pantry kitchenette counter flush against `z = -0.09` South demising wall
            H.addBox(-24.0, yBase + 0.03, -0.44, 4.4, 0.90, 0.70, '#334155', true);
            H.addBox(-24.0, yBase + 0.93, -0.44, 4.46, 0.06, 0.74, '#e2e8f0', false);
        } else {
            // Clean minimal "warm shell" reception spec pedestal (matching unoccupied Mall suites!)
            H.addBox(cx, yBase + 0.03, cz, 2.2, 0.96, 0.74, '#334155', true);
            H.addBox(cx, yBase + 0.99, cz, 2.3, 0.06, 0.80, '#38bdf8', false, { emissive: '#0284c7', emissiveIntensity: 0.45 });
        }
    }

    // Ring Corridor Ceiling Linear LEDs
    for (const sz of [-1, 1]) H.addBox(0.0, yBase + innerH - 0.05, sz * 8.6, 26.0, 0.05, 0.45, '#f8fafc', false, { emissive: '#fef3c7', emissiveIntensity: 0.85 });
    for (const sx of [-1, 1]) H.addBox(sx * 14.4, yBase + innerH - 0.05, 0.0, 0.45, 0.05, 16.0, '#f8fafc', false, { emissive: '#fef3c7', emissiveIntensity: 0.85 });
}
