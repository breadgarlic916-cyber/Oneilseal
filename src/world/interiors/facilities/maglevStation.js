/**
 * File: src/world/interiors/facilities/maglevStation.js
 * Walk-In Maglev Transit Station Interior (`buildMaglevStationInterior`)
 *
 * Ground ticket concourse, sliding glass entrances, glass elevator + walkable switchback
 * staircase rising safely up to dual 7.2 m elevated boarding platforms right beside the 3-car train.
 */

import { createInteriorBuilder } from '../builder.js';

export function buildMaglevStationInterior(target) {
    const B = createInteriorBuilder(target, 1);
    const hw = target.w / 2;   // 13 m (26 m long concourse hall)
    const hd = target.d / 2;   // 7 m  (14 m wide across track)
    const hallH = 5.5;
    const yG = 0.10;
    const yPlat = 7.20;        // matches the 7.2 m elevated Maglev guideway deck!
    const platHW = 22.0;       // 44 m long elevated platforms flanking the 3-car train

    // ---------- GROUND CONCOURSE FLOOR ----------
    B.addFloorSlab(0, yG, 0, target.w, target.d, 'tile', 0.30, true);

    // Concourse ceiling ONLY over the left/center area (x: -13 .. +2.0) so the right stairwell has full headroom!
    B.addFloorSlab((-hw + 2.0) / 2, hallH, 0, hw + 2.0, target.d, '#dbe3ec', 0.24, true);

    // Perimeter Concourse Walls with panoramic glass & sliding entrances on BOTH plaza sides
    const sideOps = [
        { uCenter: -2.0, width: 3.4, yBottom: 0, yTop: 2.85, glass: false },
        { uCenter: -8.5, width: 5.5, yBottom: 0.7, yTop: 3.8, glass: true },
        { uCenter: 6.5, width: 8.5, yBottom: 0.7, yTop: 3.8, glass: true }
    ];
    const endOps = [
        { uCenter: 0, width: 8.0, yBottom: 0.8, yTop: 3.8, glass: true }
    ];
    B.addWallX(-hw, hw, -hd + 0.14, yG, hallH, 0.26, '#cbd5e1', sideOps);
    B.addWallX(-hw, hw, hd - 0.14, yG, hallH, 0.26, '#cbd5e1', sideOps);
    B.addWallZ(-hd, hd, -hw + 0.14, yG, hallH, 0.26, '#cbd5e1', endOps);
    B.addWallZ(-hd, hd, hw - 0.14, yG, hallH, 0.26, '#cbd5e1', endOps);

    // Sliding Automatic Glass Entrances (Highway Side & Far Plaza Side)
    B.addDoor({
        ux: -2.0, y0: yG, uz: -hd + 0.14, width: 3.4, height: 2.8, alongX: true,
        label: 'Station Entrance (Highway Side)', isSliding: true, isExterior: true
    });
    B.addDoor({
        ux: -2.0, y0: yG, uz: hd - 0.14, width: 3.4, height: 2.8, alongX: true,
        label: 'Station Entrance (Plaza Side)', isSliding: true, isExterior: true
    });

    // Ticket Kiosks, Departure Display & Concourse Benches
    for (const kx of [-5.2, -3.6]) {
        B.addBox(kx, yG, 0, 0.85, 1.85, 0.75, '#1e293b', true);
        B.addBox(kx, yG + 1.15, -0.40, 0.62, 0.52, 0.08, '#38bdf8', false);
        B.addBox(kx, yG + 1.15, 0.40, 0.62, 0.52, 0.08, '#38bdf8', false);
    }
    B.addBox(-0.6, yG + 3.2, 0, 3.6, 1.1, 0.25, '#0f172a', false);
    B.addBox(-0.6, yG + 3.2, -0.15, 3.3, 0.85, 0.06, '#38bdf8', false);
    B.addBox(-0.6, yG + 3.2, 0.15, 3.3, 0.85, 0.06, '#38bdf8', false);
    B.addBox(-6.8, yG, 4.4, 3.2, 0.48, 0.8, '#64748b', true);
    B.addBox(-6.8, yG, -4.4, 3.2, 0.48, 0.8, '#64748b', true);
    B.addPlant(-11.4, yG, 5.2);
    B.addPlant(-11.4, yG, -5.2);

    // ---------- GLASS STATION ELEVATOR (Concourse y=0.10 <-> Boarding Platform y=7.20) ----------
    const elevUX = -9.6;
    const elevUZ = -4.6;
    B.addWallZ(elevUZ - 1.5, elevUZ + 1.5, elevUX - 1.5, yG, yPlat + 3.2 - yG, 0.18, '#334155', [
        { uCenter: elevUZ, width: 2.2, yBottom: 0.4, yTop: yPlat + 2.6 - yG, glass: true }
    ]);
    B.addWallX(elevUX - 1.5, elevUX + 1.5, elevUZ - 1.5, yG, yPlat + 3.2 - yG, 0.18, '#334155', [
        { uCenter: elevUX, width: 2.2, yBottom: 0.4, yTop: yPlat + 2.6 - yG, glass: true }
    ]);
    B.addWallX(elevUX - 1.5, elevUX + 1.5, elevUZ + 1.5, yG, yPlat + 3.2 - yG, 0.18, '#334155', [
        { uCenter: elevUX, width: 2.2, yBottom: 0.4, yTop: yPlat + 2.6 - yG, glass: true }
    ]);
    B.addBox(elevUX + 1.55, yG + 2.6, elevUZ, 0.18, 0.25, 0.9, '#38bdf8', false);
    B.addBox(elevUX + 1.55, yPlat + 2.6, elevUZ, 0.18, 0.25, 0.9, '#38bdf8', false);

    // ---------- WALKABLE SWITCHBACK STAIRCASE (Concourse y=0.10 -> Mid y=3.65 -> Platform y=7.20) ----------
    const yMid = (yG + yPlat) / 2;
    B.addStaircaseX(2.4, 10.6, 4.8, yG, yMid, 2.2, '#64748b', -1);
    B.addFloorSlab(11.6, yMid, 0, 2.1, 13.0, 'concrete', 0.22, true);
    B.addStaircaseX(10.6, 2.4, -4.8, yMid, yPlat, 2.2, '#64748b', 1);

    // ---------- ELEVATED BOARDING PLATFORMS (y = 7.20 m) ----------
    B.addFloorSlab((-platHW + 2.4) / 2, yPlat, -4.38, platHW + 2.4, 4.85, 'concrete', 0.24, true);
    B.addFloorSlab((12.6 + platHW) / 2, yPlat, -4.38, platHW - 12.6, 4.85, 'concrete', 0.24, true);
    B.addFloorSlab(7.5, yPlat, -2.75, 10.2, 1.6, 'concrete', 0.24, true);
    B.addFloorSlab(0, yPlat, 4.38, platHW * 2, 4.85, 'concrete', 0.24, true);

    // Yellow Tactile Safety Strips along both platform track edges
    B.addBox(0, yPlat + 0.01, -2.15, platHW * 2, 0.04, 0.35, '#facc15', false);
    B.addBox(0, yPlat + 0.01, 2.15, platHW * 2, 0.04, 0.35, '#facc15', false);

    // Outer Safety Glass Balustrades & Stairwell Opening Guardrails
    for (const sz of [-6.72, 6.72]) {
        B.addGlass(0, yPlat, sz, platHW * 2, 1.15, 0.10, true);
        B.addBox(0, yPlat + 1.12, sz, platHW * 2, 0.08, 0.12, '#334155', false, true);
    }
    for (const sx of [-platHW + 0.08, platHW - 0.08]) {
        B.addBox(sx, yPlat, -4.38, 0.12, 1.15, 4.85, '#334155', true, true);
        B.addBox(sx, yPlat, 4.38, 0.12, 1.15, 4.85, '#334155', true, true);
    }
    B.addBox(7.5, yPlat, -3.60, 10.2, 1.0, 0.10, '#334155', true, true);
    B.addBox(12.6, yPlat, -4.80, 0.10, 1.0, 2.4, '#334155', true, true);

    // Platform waiting benches & overhead lights
    for (const bx of [-16, -4, 16]) {
        B.addBox(bx, yPlat, -5.85, 3.0, 0.48, 0.72, '#475569', true);
        B.addBox(bx, yPlat, 5.85, 3.0, 0.48, 0.72, '#475569', true);
    }
    for (const lx of [-15, 0, 15]) {
        B.addLightPanel(lx, 11.75, -4.2, 3.5, 1.0);
        B.addLightPanel(lx, 11.75, 4.2, 3.5, 1.0);
    }
    B.addLightPanel(-4, hallH - 0.25, 0, 3.0, 2.0);
    B.addLightPanel(7, yMid + 2.8, 0, 2.0, 2.0);

    const [elX, elZ] = B.toLocal(elevUX, elevUZ);
    return {
        compiled: B.buildGroup(),
        elevator: {
            lx: elX, lz: elZ,
            ux: elevUX, uz: elevUZ,
            halfW: 1.5, halfD: 1.5,
            maxFloor: 1,
            floorH: yPlat - yG,
            baseY: yG,
            floorLabels: ['Concourse', 'Maglev Platform']
        },
        stairwell: null,
        mirror: 1,
        activeFloor: 0
    };
}