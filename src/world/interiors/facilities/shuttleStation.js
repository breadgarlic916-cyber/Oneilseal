/**
 * File: src/world/interiors/facilities/shuttleStation.js
 * Walk-In End-Cap Inter-Cylinder Shuttle Station Interior (`buildShuttleStationInterior`)
 *
 * Pressurized end-cap transit terminal (`52 m × 46 m × 11.5 m`) with a true level railway H-Rail layout:
 *  - Thick sealed floor slab & solid parking-lot sub-base (zero grass clipping!)
 *  - Front Concourse (`uz = +4.0 .. +23.0`): Dispatch/Arm-Clock Console, Cargo Staging Bay, Seating
 *  - Level H-Rail Track Bay (`uz = -23.0 .. +4.0`):
 *      * Left Rail (`ux = -9.5`): Input / Arrival Rail (connects via curved H-switch outside to Right Dock)
 *      * Right Rail (`ux = +9.5`): Output / Launch Rail & Horizontal Station Boarding Dock (0° level!)
 *      * East Boarding Platform (`ux = +12.6 .. +25.4`): Glass-screened platform with Boarding Gate right
 *        beside the horizontally docked shuttle — zero clipping & clear view of the entire H-rail!
 *  - Live Dynamic 3D Solid Shuttle Colliders: Reserves 2 dynamic OBB slots inside `compiled.boxes`
 *    and updates them every frame so players & hoverbikes CANNOT walk or fly through the shuttle hull!
 */

import { createInteriorBuilder } from '../builder.js';
import { createShopInteractable } from '../mallShops/registry.js';

export function buildShuttleStationInterior(target) {
    const B = createInteriorBuilder(target, 1);
    const hw = target.w / 2; // 26 m (52 m wide)
    const hd = target.d / 2; // 23 m (46 m deep)
    const h = target.h || 11.5;
    const y0 = 0.34;
    const extT = 0.32;
    const wallH = h - 0.32;
    const inX0 = -hw + extT;
    const inX1 = hw - extT;
    const inZ0 = -hd + extT;
    const inZ1 = hd - extT;

    const inCol = target.cyl === 'A' ? '#f59e0b' : '#38bdf8';
    const outCol = target.cyl === 'A' ? '#38bdf8' : '#f59e0b';

    // 1. Thick Sealed Terminal Floor Slab, Bay Concrete Deck & Solid Parking-Lot Sub-Base
    //    East Boarding Platform stays 100% level & flush with the Concourse (`y0 = 0.34 m`)
    //    so zero elevated ledge blocks the Airlock door and zero slabs overlap or z-fight!
    B.addFloorSlab(0, y0, 0, target.w, target.d, 'tile', 1.80, true);
    B.addFloorSlab(0, y0 + h, 0, target.w + 1.4, target.d + 1.4, '#334155', 0.36, true);
    // Concrete rail-bay deck strictly inside the track pit (`ux = -25.6 .. +12.4`, 12 mm proud of y0, zero overlap with platform)
    B.addFloorSlab(-6.6, y0 + 0.022, -9.3, 38.0, 26.5, 'concrete', 0.012, false);
    const platTopY = y0;

    // Solid walkable/drivable sub-base slab directly beneath the exterior 64 m × 43 m Parking Lot
    B.addFloorSlab(0, 0.21, 44.5, 65.0, 43.0, '#373c44', 2.6, true);
    // Solid concrete sub-base beneath the rear H-Rail Switchyard Apron (`uz = -55 .. -23`)
    B.addFloorSlab(0, 0.24, -39.0, 34.0, 32.0, '#64748b', 2.6, true);

    // Preserve exterior canopy & glowing cyan roof stripe while inside
    B.addBox(0, 4.5, hd + 2.2, 18.0, 0.38, 4.4, '#1e293b', false, true);
    B.addBox(0, 11.65, hd + 0.75, 44.0, 0.65, 0.45, '#38bdf8', false);

    // 2. Perimeter Walls: Panoramic Front Glass facing Parking Lot, Dual Rear Track Portals facing H-Switchyard
    B.addWallX(-hw, hw, hd - 0.16, y0, wallH, extT, '#cbd5e1', [
        { uCenter: 0, width: 5.4, yBottom: 0, yTop: 3.3, glass: false },
        { uCenter: -14.2, width: 15.0, yBottom: 0.75, yTop: 4.5, glass: true },
        { uCenter: 14.2, width: 15.0, yBottom: 0.75, yTop: 4.5, glass: true }
    ]);
    // Rear Wall (`uz = -22.84`): Twin clean arched/rectangular Rail Portals aligned to Left (-9.5) & Right (+9.5) tracks!
    B.addWallX(-hw, hw, -hd + 0.16, y0, wallH, extT, '#334155', [
        { uCenter: -9.5, width: 7.4, yBottom: 0, yTop: 5.6, glass: false },
        { uCenter: 9.5, width: 7.4, yBottom: 0, yTop: 5.6, glass: false },
        { uCenter: 0, width: 8.6, yBottom: 1.2, yTop: 5.4, glass: true }
    ]);
    // Glowing Input/Output Portal Headers above the rear bay openings
    B.addBox(-9.5, y0 + 5.85, -hd + 0.42, 7.6, 0.42, 0.22, inCol, false);
    B.addBox(9.5, y0 + 5.85, -hd + 0.42, 7.6, 0.42, 0.22, outCol, false);

    B.addWallZ(inZ0, inZ1, -hw + 0.16, y0, wallH, extT, '#cbd5e1', [
        { uCenter: 13.5, width: 12.0, yBottom: 0.9, yTop: 4.4, glass: true }
    ]);
    B.addWallZ(inZ0, inZ1, hw - 0.16, y0, wallH, extT, '#cbd5e1', [
        { uCenter: 13.5, width: 12.0, yBottom: 0.9, yTop: 4.4, glass: true },
        { uCenter: -7.0, width: 14.0, yBottom: 1.4, yTop: 4.8, glass: true }
    ]);

    // Front Automatic Sliding Entrance Doors
    B.addDoor({
        ux: 0, y0, uz: hd - 0.16, width: 5.4, height: 3.3, wallThick: extT, alongX: true,
        label: `${target.label || 'Shuttle Station'} Entrance`, isSliding: true, isExterior: true
    });

    // 3. Glass Airlock Safety Divider (`divZ = +4.0`) separating Concourse from H-Rail Track Bay
    //    Doorway opens straight onto the East Boarding Platform (`ux = +18.6`)!
    const divZ = 4.0;
    B.addWallX(inX0, inX1, divZ, y0, wallH, 0.24, '#334155', [
        { uCenter: 18.6, width: 4.8, yBottom: 0, yTop: 3.4, glass: false },
        { uCenter: -13.5, width: 18.0, yBottom: 0.65, yTop: 5.8, glass: true },
        { uCenter: 5.5, width: 15.0, yBottom: 0.65, yTop: 5.8, glass: true }
    ]);
    B.addDoor({
        ux: 18.6, y0, uz: divZ, width: 4.8, height: 3.4, wallThick: 0.24, alongX: true,
        label: 'Shuttle Boarding Platform Airlock', isSliding: true
    });
    B.addBox(18.6, y0 + 3.85, divZ + 0.24, 8.8, 0.72, 0.16, '#0f172a', false);
    B.addBox(18.6, y0 + 3.85, divZ + 0.34, 7.6, 0.22, 0.05, outCol, false);

    // 4. East Horizontal Boarding Platform Safety Glass Screen & Boarding Gate (`ux = +12.55`)
    //    Keeps players safely behind the dock rail edge (`ux = +12.55`, shuttle outer wall is `ux = +11.7`)!
    B.addBox(12.55, platTopY, -13.6, 0.16, 0.24, 8.8, '#475569', true, true);
    B.addGlass(12.55, platTopY + 0.24, -13.6, 0.06, 1.05, 8.6, true);
    B.addBox(12.55, platTopY + 1.29, -13.6, 0.16, 0.08, 8.8, outCol, false, true);

    B.addBox(12.55, platTopY, -0.4, 0.16, 0.24, 8.4, '#475569', true, true);
    B.addGlass(12.55, platTopY + 0.24, -0.4, 0.06, 1.05, 8.2, true);
    B.addBox(12.55, platTopY + 1.29, -0.4, 0.16, 0.08, 8.4, outCol, false, true);

    // Rear platform end guardrail (`uz = -18.0`)
    B.addBox(19.05, platTopY, -17.95, 13.0, 0.24, 0.16, '#475569', true, true);
    B.addGlass(19.05, platTopY + 0.24, -17.95, 12.8, 1.05, 0.06, true);
    B.addBox(19.05, platTopY + 1.29, -17.95, 13.0, 0.08, 0.16, '#334155', false, true);

    // Boarding Gate Arch right beside the Docked Shuttle's Passenger Cabin (`ux = +12.55, uz = -6.9`)
    B.addBox(12.55, platTopY, -9.1, 0.24, 2.85, 0.24, '#1e293b', true, true);
    B.addBox(12.55, platTopY, -4.7, 0.24, 2.85, 0.24, '#1e293b', true, true);
    B.addBox(12.55, platTopY + 2.85, -6.9, 0.30, 0.42, 4.8, '#0f172a', false);
    B.addBox(12.72, platTopY + 2.85, -6.9, 0.04, 0.18, 3.8, outCol, false);
    // Yellow tactile platform safety strip along the entire dock edge
    B.addBox(13.05, platTopY + 0.012, -7.0, 0.42, 0.016, 21.6, '#facc15', false);

    // 5. Level Interior H-Rail Tracks (100% FLAT on concrete bay floor — zero diagonal ramps!)
    //    Left Track (`ux = -9.5`): Input Lead & Buffer Stop  |  Right Track (`ux = +9.5`): Horizontal Station Dock & Output
    for (const [rx, glowCol] of [[-9.5, inCol], [9.5, outCol]]) {
        B.addBox(rx - 1.55, y0 + 0.03, -9.8, 0.16, 0.14, 25.4, '#64748b', false, true);
        B.addBox(rx + 1.55, y0 + 0.03, -9.8, 0.16, 0.14, 25.4, '#64748b', false, true);
        B.addBox(rx, y0 + 0.035, -9.8, 0.16, 0.03, 25.4, glowCol, false);
        for (let uz = -22.0; uz <= 2.4; uz += 2.2) {
            B.addBox(rx, y0 + 0.025, uz, 4.2, 0.05, 0.36, '#334155', false);
        }
        // Heavy Hydraulic Rail Buffer Stop at the top end of both tracks (`uz = +2.9`)
        B.addBox(rx, y0, 2.95, 4.0, 1.35, 0.72, '#1e293b', true, true);
        B.addBox(rx, y0 + 0.85, 2.55, 3.4, 0.28, 0.16, '#facc15', false);
    }

    // 6. Self-Serve Shuttle Timetable, Arm Radar & Cargo Console (Left Concourse, `ux = -10.5, uz = +10.2`)
    const consUX = -10.5;
    const consUZ = 10.2;
    B.addCounter(consUX, y0, consUZ, 5.4, true, { baseColor: '#1e293b', topColor: '#e2e8f0' });
    B.addBox(consUX - 1.3, y0 + 1.16, consUZ, 0.80, 0.52, 0.08, '#0f172a', false);
    B.addBox(consUX - 1.3, y0 + 1.18, consUZ + 0.05, 0.70, 0.40, 0.04, '#38bdf8', false);
    B.addBox(consUX + 1.3, y0 + 1.16, consUZ, 0.80, 0.52, 0.08, '#0f172a', false);
    B.addBox(consUX + 1.3, y0 + 1.18, consUZ + 0.05, 0.70, 0.40, 0.04, '#f59e0b', false);

    // Wall-Mounted Arm Clock & Departure Telemetry Board (`ux = +2.0, uz = +4.3`)
    B.addBox(2.0, y0 + 2.45, divZ + 0.22, 7.2, 2.4, 0.14, '#0f172a', false);
    B.addBox(2.0, y0 + 2.85, divZ + 0.30, 6.4, 0.58, 0.04, outCol, false);
    B.addBox(2.0, y0 + 1.95, divZ + 0.30, 6.4, 0.58, 0.04, inCol, false);

    // 7. Cargo Staging Racks, Concourse Seating & Planters
    B.addBox(-20.2, y0 + 0.02, 13.5, 7.0, 0.02, 8.2, '#475569', false);
    B.addBox(-23.0, y0, 13.5, 1.3, 2.8, 6.8, '#334155', true, true);
    B.addBox(-23.0, y0 + 1.3, 13.5, 1.35, 0.10, 6.85, '#f59e0b', false, true);
    B.addBox(-23.0, y0 + 2.5, 13.5, 1.35, 0.10, 6.85, '#f59e0b', false, true);

    B.addBench(-9.5, y0, 16.2, 4.6, true, { color: '#475569' });
    B.addBench(10.5, y0, 16.2, 4.6, true, { color: '#475569' });
    B.addBench(19.6, platTopY, -13.0, 4.2, false, { color: '#475569' });
    B.addPlant(-6.2, y0, 20.6);
    B.addPlant(6.2, y0, 20.6);

    // Bright High-Bay Overhead Lighting
    for (const lx of [-16, -2, 12, 21]) {
        for (const lz of [-15.0, -5.0, 8.5, 16.5]) {
            B.addLightPanel(lx, y0 + wallH - 0.06, lz, 3.8, 2.0);
        }
    }

    const compiled = B.buildGroup();
    if (target._blueprintMode) {
        return { compiled, elevator: null, stairwell: null, mirror: 1, activeFloor: 0 };
    }

    // Reserve 2 dynamic 8-float OBB slots (16 floats) at the end of `compiled.boxes` so any
    // shuttle currently docked or rolling through the H-rail bay is 100% SOLID (zero walking through!)
    const staticLen = compiled.boxes.length;
    const expandedBoxes = new Float32Array(staticLen + 16);
    expandedBoxes.set(compiled.boxes, 0);
    for (let s = 0; s < 2; s++) {
        expandedBoxes[staticLen + s * 8 + 4] = -999;
        expandedBoxes[staticLen + s * 8 + 5] = -998;
    }
    compiled.boxes = expandedBoxes;

    const updaters = [];
    if (typeof target.getShuttleColliders === 'function') {
        updaters.push((_dt, entry) => {
            const cols = target.getShuttleColliders();
            const arr = entry.boxes;
            for (let s = 0; s < 2; s++) {
                const off = staticLen + s * 8;
                const c = cols && cols[s];
                if (c) {
                    arr[off + 0] = c.ws;
                    arr[off + 1] = c.wz;
                    arr[off + 2] = c.hw;
                    arr[off + 3] = c.hd;
                    arr[off + 4] = c.minY;
                    arr[off + 5] = c.maxY;
                    arr[off + 6] = c.cosA;
                    arr[off + 7] = c.sinA;
                } else {
                    arr[off + 4] = -999;
                    arr[off + 5] = -998;
                }
            }
        });
    }

    const interactables = [];
    if (typeof target.onOpenConsole === 'function') {
        interactables.push(createShopInteractable({
            B,
            grp: compiled.grp,
            ux: consUX,
            y0,
            uz: consUZ,
            label: 'Shuttle Timetable, Arm Clock & Cargo Console',
            prompt: '[E] / [Tab]+Click: Inter-Cylinder Shuttle Arm Schedule, Boarding & Cargo Hold',
            radius: 3.8,
            maxClickDist: 8.5,
            hitSize: [5.4, 1.8, 1.6],
            hitOffsetY: 1.0,
            onInteract: () => target.onOpenConsole()
        }));
    }

    if (typeof target.onBoardDocked === 'function') {
        interactables.push(createShopInteractable({
            B,
            grp: compiled.grp,
            ux: 13.6,
            y0: platTopY,
            uz: -6.9,
            label: 'Board Horizontally Docked Inter-Cylinder Shuttle',
            prompt: '[E] / [Tab]+Click: Board Docked Shuttle at Boarding Gate (or Check Arm ETA)',
            radius: 4.4,
            maxClickDist: 9.5,
            hitSize: [3.2, 2.8, 5.0],
            hitOffsetY: 1.4,
            onInteract: () => target.onBoardDocked()
        }));
    }

    return {
        compiled,
        elevator: null,
        stairwell: null,
        mirror: 1,
        activeFloor: 0,
        interactables,
        updaters,
        onUnload: []
    };
}