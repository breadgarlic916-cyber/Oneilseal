/**
 * File: src/world/interiors/facilities/dcWarehouse.js
 * Walk-In Regional Distribution Center Warehouse Interior (`buildDCWarehouseInterior`)
 *
 * Raised +1.22 m flush dock floor, 6 active roll-up dock doors, walk-in Shipping & Receiving
 * Paperwork Office with animated Logistics Clerk NPC & clickable BOL terminal, 4 pallet rack
 * aisles, live drivable electric forklifts, and an elevated dispatch control mezzanine.
 */

import * as THREE from 'three';
import { mulberry } from '../../../math.js';
import { createInteriorBuilder, PRODUCT_COLORS } from '../builder.js';
import { attachDCInteriorOps } from '../../../logistics/dcOps.js';
import { attachDCForklifts } from '../../../vehicles/forklift.js';

function createClerkNPC() {
    const g = new THREE.Group();
    const vestMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.7 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.75 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85 });
    const skinMat = new THREE.MeshStandardMaterial({ color: '#e5b899', roughness: 0.65 });
    const hairMat = new THREE.MeshStandardMaterial({ color: '#292524', roughness: 0.85 });
    const headSetMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.35, metalness: 0.5 });

    const mk = (parent, geo, mat, x, y, z) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        parent.add(m);
        return m;
    };

    // Seated legs & safety-vest torso
    mk(g, new THREE.BoxGeometry(0.40, 0.44, 0.42), pantsMat, 0, 0.44, 0.14);
    mk(g, new THREE.BoxGeometry(0.16, 0.46, 0.16), pantsMat, -0.12, 0.23, 0.32);
    mk(g, new THREE.BoxGeometry(0.16, 0.46, 0.16), pantsMat, 0.12, 0.23, 0.32);
    mk(g, new THREE.BoxGeometry(0.44, 0.54, 0.26), vestMat, 0, 0.90, 0);

    // Animated Head + Logistics Headset
    const head = new THREE.Group();
    head.position.set(0, 1.32, 0);
    mk(head, new THREE.BoxGeometry(0.24, 0.26, 0.24), skinMat, 0, 0, 0);
    mk(head, new THREE.BoxGeometry(0.25, 0.09, 0.25), hairMat, 0, 0.12, -0.01);
    mk(head, new THREE.BoxGeometry(0.28, 0.06, 0.06), headSetMat, 0, 0.02, 0.04);
    g.add(head);

    // Animated Typing / Paperwork Arms
    const armL = new THREE.Group();
    armL.position.set(-0.27, 1.08, 0);
    mk(armL, new THREE.BoxGeometry(0.12, 0.46, 0.12), shirtMat, 0, -0.20, 0.12);
    g.add(armL);

    const armR = new THREE.Group();
    armR.position.set(0.27, 1.08, 0);
    mk(armR, new THREE.BoxGeometry(0.12, 0.46, 0.12), shirtMat, 0, -0.20, 0.12);
    g.add(armR);

    g.userData = { head, armL, armR };
    return g;
}

export function buildDCWarehouseInterior(target) {
    const rnd = mulberry((target.seed || 29) * 71 + 19);
    const B = createInteriorBuilder(target, 1);
    const hw = target.w / 2; // 60 m (120 m wide)
    const hd = target.d / 2; // 29 m (58 m deep)
    const h = target.h;      // 15 m tall
    const yYard = 0.18;
    const yDock = 1.22;      // Raised dock deck dead-flush with parked 53-ft trailer beds
    const wallH = h - yDock;
    const mezY = yDock + 4.60;

    // 1. Thick Raised Epoxy Dock Floor & High Steel Roof Deck
    B.addFloorSlab(0, yDock, 0, target.w, target.d, 'concrete', 1.34, true);
    B.addFloorSlab(0, yDock + wallH + 0.18, 0, target.w, target.d, '#cbd5e1', 0.38, true);

    // Exterior Concrete Entry Landing, Solid Concrete Steps & Smooth ADA Access Ramp
    B.addFloorSlab(-48, yDock, hd + 1.5, 7.6, 3.0, 'concrete', 1.22, true);
    B.addStaircaseZ(-46.5, hd + 4.8, hd + 3.0, yYard, yDock, 2.8, '#94a3b8', 2, true);
    B.addRampX(-60.0, -51.8, hd + 1.5, yYard, yDock, 2.6, '#94a3b8', 2);

    B.addBox(-49.85, yDock + 0.94, hd + 2.94, 3.9, 0.055, 0.055, '#334155', false, true);
    B.addBox(-49.85, yDock + 0.52, hd + 2.94, 3.9, 0.04, 0.04, '#475569', false, true);
    for (const px of [-51.72, -49.85, -47.95]) {
        B.addBox(px, yDock, hd + 2.94, 0.05, 0.94, 0.05, '#475569', false, true);
    }
    B.addBox(-44.26, yDock + 0.94, hd + 1.52, 0.055, 0.055, 2.88, '#334155', false, true);
    B.addBox(-44.26, yDock + 0.52, hd + 1.52, 0.04, 0.04, 2.88, '#475569', false, true);
    for (const pz of [hd + 0.18, hd + 1.52, hd + 2.92]) {
        B.addBox(-44.26, yDock, pz, 0.05, 0.94, 0.05, '#475569', false, true);
    }

    // 2. Exterior Warehouse Perimeter Walls with 6 Real Openable Dock Portals
    const dockXs = [-25, -13, -1, 11, 23, 35];
    const lowerFrontH = 5.0;
    const lowerFrontOps = [
        { uCenter: -48, width: 3.0, yBottom: 0, yTop: 2.8, glass: false },
        { uCenter: -54.0, width: 7.2, yBottom: 0.9, yTop: 2.9, glass: true },
        { uCenter: -42.2, width: 5.2, yBottom: 0.9, yTop: 2.9, glass: true }
    ];
    for (let k = 0; k < dockXs.length; k++) {
        lowerFrontOps.push({ uCenter: dockXs[k], width: 3.4, yBottom: 0, yTop: 3.8, glass: false });
    }
    const upperFrontOps = [
        { uCenter: -12, width: 22.0, yBottom: 1.2, yTop: 3.8, glass: true },
        { uCenter: 26, width: 24.0, yBottom: 1.2, yTop: 3.8, glass: true }
    ];

    B.addWallX(-hw, hw, hd - 0.18, yDock, lowerFrontH, 0.36, '#e2e8f0', lowerFrontOps);
    B.addWallX(-hw, hw, hd - 0.18, yDock + lowerFrontH, wallH - lowerFrontH, 0.36, '#e2e8f0', upperFrontOps);
    B.addWallX(-hw, hw, -hd + 0.18, yDock, wallH, 0.36, '#e2e8f0', [
        { uCenter: 0, width: 2.2, yBottom: 0, yTop: 2.6, glass: false }
    ]);
    B.addWallZ(-hd, hd, -hw + 0.18, yDock, wallH, 0.36, '#e2e8f0', []);
    B.addWallZ(-hd, hd, hw - 0.18, yDock, wallH, 0.36, '#e2e8f0', []);

    // Exterior cyan signage stripe preserved while interior is loaded
    B.addBox(0, 12.8, hd + 0.35, 122, 2.2, 0.8, '#0284c7', false);
    B.addBox(0, 15.2, hd + 0.45, 44, 2.8, 0.8, '#0ea5e9', false);

    // Personnel Entrance Door & Rear Fire Exit
    B.addDoor({
        ux: -48, y0: yDock, uz: hd - 0.18, width: 3.0, height: 2.75, wallThick: 0.36, alongX: true,
        label: 'DC Personnel Entrance', isSliding: true, isExterior: true
    });
    B.addDoor({
        ux: 0, y0: yDock, uz: -hd + 0.18, width: 2.2, height: 2.55, wallThick: 0.36, alongX: true,
        label: 'Warehouse Fire Exit (Rear)', isFireExit: true, isExterior: true
    });

    // 3. Walk-In Ground-Floor Shipping & Receiving Paperwork Office
    const offX0 = -59.5;
    const offX1 = -38.5;
    const offZ0 = 10.0;
    const offZ1 = hd - 0.36;
    const offH = 3.65;
    B.addFloorSlab((offX0 + offX1) * 0.5, yDock + 0.02, (offZ0 + offZ1) * 0.5, offX1 - offX0, offZ1 - offZ0, 'tile', 0.02, false);
    B.addFloorSlab((offX0 + offX1) * 0.5, yDock + offH + 0.18, (offZ0 + offZ1) * 0.5, offX1 - offX0 + 0.2, offZ1 - offZ0 + 0.2, '#94a3b8', 0.20, true);

    B.addWallX(offX0, offX1, offZ0, yDock, offH, 0.18, '#cbd5e1', [
        { uCenter: -52.5, width: 7.5, yBottom: 0.95, yTop: 2.85, glass: true },
        { uCenter: -43.0, width: 5.8, yBottom: 0.95, yTop: 2.85, glass: true }
    ]);
    B.addWallZ(offZ0, offZ1, offX1, yDock, offH, 0.18, '#cbd5e1', [
        { uCenter: 14.5, width: 1.6, yBottom: 0, yTop: 2.45, glass: false },
        { uCenter: 22.5, width: 8.5, yBottom: 0.95, yTop: 2.85, glass: true }
    ]);
    B.addDoor({
        ux: offX1, y0: yDock, uz: 14.5, width: 1.6, height: 2.42, wallThick: 0.18, alongX: false,
        label: 'Shipping & Receiving Office', color: '#0284c7'
    });

    const deskUX = -47.2;
    const deskUZ = 18.2;
    B.addCounter(deskUX, yDock, deskUZ, 4.8, true, { baseColor: '#334155', topColor: '#e2e8f0' });
    B.addBox(deskUX - 0.7, yDock + 1.16, deskUZ + 0.15, 0.72, 0.44, 0.06, '#0f172a', false);
    B.addBox(deskUX - 0.7, yDock + 1.18, deskUZ + 0.11, 0.64, 0.36, 0.04, '#38bdf8', false);
    B.addBox(deskUX + 0.25, yDock + 1.16, deskUZ + 0.15, 0.72, 0.44, 0.06, '#0f172a', false);
    B.addBox(deskUX + 0.25, yDock + 1.18, deskUZ + 0.11, 0.64, 0.36, 0.04, '#38bdf8', false);
    B.addBox(deskUX - 0.22, yDock + 1.15, deskUZ - 0.24, 0.62, 0.04, 0.22, '#1e293b', false);
    B.addBox(deskUX + 1.45, yDock + 1.14, deskUZ, 0.48, 0.08, 0.36, '#f8fafc', false);
    B.addBox(deskUX + 1.95, yDock + 1.14, deskUZ + 0.18, 0.38, 0.26, 0.34, '#475569', false);
    B.addChair(deskUX - 0.25, yDock, deskUZ - 0.92, '+z', { style: 'office', color: '#1e293b' });
    B.addLockers(-58.4, yDock, 15.0, 5.2, false, { color: '#64748b' });
    B.addOfficeDesk(-54.2, yDock, 13.6, 1);
    B.addBox(-59.1, yDock + 1.55, 22.8, 0.12, 1.45, 3.8, '#0f172a', false);
    B.addBox(-59.0, yDock + 1.58, 22.8, 0.08, 1.25, 3.5, '#0284c7', false);
    B.addLightPanel(-49.0, yDock + offH - 0.04, 19.2, 4.2, 2.2);
    B.addLightPanel(-49.0, yDock + offH - 0.04, 13.8, 3.6, 1.6);

    // 4. 6 Active Dock Bays (Steel Dock Leveler Plates, Safety Bollards, Painted Staging Lanes)
    for (let k = 0; k < dockXs.length; k++) {
        const dx = dockXs[k];
        const laneCol = k < 3 ? '#0284c7' : '#f59e0b';
        B.addBox(dx, yDock - 0.01, hd - 1.6, 3.3, 0.05, 3.0, '#475569', false);
        B.addBox(dx - 2.15, yDock, hd - 0.9, 0.30, 1.35, 0.30, '#facc15', true);
        B.addBox(dx + 2.15, yDock, hd - 0.9, 0.30, 1.35, 0.30, '#facc15', true);
        B.addBox(dx, yDock + 0.01, 16.5, 4.4, 0.02, 8.5, laneCol, false);
        B.addBox(dx, yDock + 0.02, 16.5, 4.0, 0.02, 8.1, '#64748b', false);
    }

    B.addBox(8, yDock + 0.02, 8.5, 92, 0.03, 0.25, '#facc15', false);
    B.addBox(0, yDock + 0.02, -hd + 4.8, 110, 0.03, 0.25, '#facc15', false);

    // 5. 4 Wide Numbered Pallet Rack Aisles (Rows A, B, C, D)
    const cratePalette = ['#b45309', '#65a30d', '#0284c7', '#d97706', '#475569', ...PRODUCT_COLORS];
    const rackXs = [-34, -18, -2, 14];
    const rackLetters = ['A', 'B', 'C', 'D'];
    const openRackSlots = [];
    for (let rIdx = 0; rIdx < rackXs.length; rIdx++) {
        const rx = rackXs[rIdx];
        const rackLen = 25.0;
        for (let rz = -22.5; rz <= 2.5; rz += 6.25) {
            B.addBox(rx - 1.25, yDock, rz, 0.22, 8.2, 0.22, '#0284c7', true, true);
            B.addBox(rx + 1.25, yDock, rz, 0.22, 8.2, 0.22, '#0284c7', true, true);
        }
        for (let tier = 0; tier < 3; tier++) {
            const ty = yDock + tier * 2.65;
            if (tier > 0) B.addBox(rx, ty, -10.0, 2.5, 0.16, rackLen, '#f97316', tier === 1, true);
            let bayNum = 0;
            for (let pz = -20.5; pz <= 0.5; pz += 3.5) {
                bayNum++;
                if (tier < 2 && ((rIdx + Math.round(pz)) % 3 === 0)) {
                    openRackSlots.push({
                        code: `${rackLetters[rIdx]}-${String(bayNum).padStart(2, '0')} (T${tier})`,
                        ux: rx,
                        uz: pz,
                        tier,
                        yRel: ty + (tier > 0 ? 0.16 : 0.0)
                    });
                    continue;
                }
                if (rnd() < 0.14) continue;
                const pCol = cratePalette[Math.floor(rnd() * cratePalette.length)];
                B.addBox(rx, ty + 0.16, pz, 2.15, 1.85, 2.5, pCol, tier === 0);
            }
        }
    }

    // 6. Live Drivable Electric Forklifts & Outbound Staging Spots
    const forkliftParkSpots = [
        { ux: -19.0, uz: 10.5 },
        { ux: 17.0, uz: 10.5 }
    ];
    const outboundStagingSpots = [
        { code: 'STAGE D-04', ux: 11.0, uz: 16.5 },
        { code: 'STAGE D-05', ux: 23.0, uz: 16.5 },
        { code: 'STAGE D-06', ux: 35.0, uz: 16.5 }
    ];

    // 7. Elevated Dispatch Control Mezzanine & Walkable Steel Staircase
    const mezX = 48.0;
    const mezZ = -8.0;
    B.addFloorSlab(mezX, mezY, mezZ, 22.0, 32.0, 'tile', 0.28, true);
    for (const sx of [38.0, 58.0]) {
        for (const sz of [-22.0, -8.0, 6.0]) {
            B.addBox(sx, yDock, sz, 0.45, mezY - yDock - 0.28, 0.45, '#475569', true, true);
        }
    }
    B.addStaircaseZ(41.0, 15.8, 8.0, yDock, mezY, 2.2, '#64748b', -1);
    B.addBox(37.1, mezY, mezZ, 0.12, 1.05, 32.0, '#334155', true, true);
    B.addBox(49.5, mezY, 7.9, 17.0, 1.05, 0.12, '#334155', true, true);

    B.addWallZ(-22.5, -2.5, 42.0, mezY, 3.6, 0.16, '#cbd5e1', [
        { uCenter: -5.5, width: 1.5, yBottom: 0, yTop: 2.35, glass: false },
        { uCenter: -14.5, width: 11.0, yBottom: 0.8, yTop: 2.8, glass: true }
    ]);
    B.addWallX(42.0, hw - 0.36, -2.5, mezY, 3.6, 0.16, '#cbd5e1', [
        { uCenter: 50.5, width: 10.0, yBottom: 0.8, yTop: 2.8, glass: true }
    ]);
    B.addFloorSlab(50.8, mezY + 3.6, -12.5, 17.6, 20.0, '#94a3b8', 0.22, true);
    B.addDoor({ ux: 42.0, y0: mezY, uz: -5.5, width: 1.5, alongX: false, label: 'Dispatch Control Office', color: '#0284c7' });
    B.addOfficeDesk(50.0, mezY, -8.2, 1);
    B.addOfficeDesk(50.0, mezY, -14.5, 1);
    B.addBox(59.1, mezY + 1.4, -12.0, 0.16, 1.8, 5.2, '#0f172a', false);
    B.addLightPanel(50.5, mezY + 3.4, -12.0, 3.0, 4.2);

    // High-Bay Overhead Warehouse Lights
    for (const lx of [-42, -20, 2, 24, 46]) {
        for (const lz of [-18, -2, 16]) {
            B.addLightPanel(lx, yDock + wallH - 0.45, lz, 2.4, 5.2);
        }
    }

    const compiled = B.buildGroup();
    if (target._blueprintMode) {
        return { compiled, elevator: null, stairwell: null, mirror: 1, activeFloor: 0, dcTerminal: null };
    }

    // 8. Attach Live Animated Roll-Up Dock Doors, Dock Beacons, Paperwork Clerk NPC & Clickable BOL Terminal
    const doorGeo = new THREE.BoxGeometry(3.46, 3.82, 0.16);
    const doorMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.55, metalness: 0.45 });
    const bGeo = new THREE.BoxGeometry(0.38, 0.38, 0.18);
    const dockHandles = [];

    for (let k = 0; k < dockXs.length; k++) {
        const [lx, lz] = B.toLocal(dockXs[k], hd - 0.18);
        const closedY = yDock + 1.91;
        const dMesh = new THREE.Mesh(doorGeo, doorMat);
        dMesh.position.set(lx, closedY, lz);
        dMesh.userData.closedY = closedY;
        compiled.grp.add(dMesh);

        const bMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
        const bMesh = new THREE.Mesh(bGeo, bMat);
        const [bx, bz] = B.toLocal(dockXs[k] + 2.15, hd - 0.42);
        bMesh.position.set(bx, yDock + 3.45, bz);
        compiled.grp.add(bMesh);

        dockHandles.push({
            doorMesh: dMesh,
            closedY,
            beaconMat: bMat,
            localX: lx,
            localZ: lz,
            dockY: yDock
        });
    }

    const clerkObj = createClerkNPC();
    const [ckX, ckZ] = B.toLocal(deskUX - 0.25, deskUZ - 0.86);
    clerkObj.position.set(ckX, yDock, ckZ);
    clerkObj.rotation.y = Math.PI;
    compiled.grp.add(clerkObj);

    const [tmX, tmZ] = B.toLocal(deskUX - 0.2, deskUZ);
    const termHitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
    const terminalHit = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.35, 1.2), termHitMat);
    terminalHit.position.set(tmX, yDock + 1.35, tmZ);
    compiled.grp.add(terminalHit);

    if (target.dc) {
        attachDCInteriorOps(target.dc, compiled.grp, { dockHandles, clerkObj, terminalHit });
        attachDCForklifts(target.dc, compiled.grp, {
            parkSpots: forkliftParkSpots,
            rackSlots: openRackSlots,
            stagingSpots: outboundStagingSpots
        });
    }

    return {
        compiled,
        elevator: null,
        stairwell: null,
        mirror: 1,
        activeFloor: 0,
        dcTerminal: target.dc ? { dc: target.dc, lx: tmX, lz: tmZ, y0: yDock } : null
    };
}