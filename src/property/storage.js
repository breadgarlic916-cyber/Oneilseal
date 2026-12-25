/**
 * Orbital Vault Moving & Storage — 3-Story Floor-by-Floor Walk-In Commercial Interior
 *
 * Dimensions match `cityStorage.js` (`w = 66 m`, `d = 48 m`, `floors = 3`, `floorH = 4.6 m`):
 *  - Vertical Core inside the front vestibule band (`uz: +14.0 .. +23.68`) on all 3 floors:
 *      * Heavy-Duty Freight Elevator (`ux = -25.6, uz = +18.8`) serving Floors 1, 2 & 3
 *      * Walkable 2-Flight Concrete Stairwell (`ux = 24.4..30.8, uz = 15.0..22.8`)
 *  - FLOOR 1 (Ground — y = 0.28):
 *      * Front Leasing Lobby, Leasing Agent NPC, Clickable Leasing Desk & Moving Supplies Shop
 *      * Dedicated TIER 1 Single-Home Storage Vaults (`T1-01..T1-08`, each `12.5 m x 9.2 m = 115 m²`)
 *        sized to fit an entire 1-story house worth of furniture & belongings.
 *  - FLOOR 2 (Second Story — y = 4.88):
 *      * Boulevard-view Elevator Vestibule & wide moving corridor
 *      * Dedicated TIER 2 Estate Moving Vaults (`T2-01..T2-04`, each `18.0 m x 18.7 m = 336 m²`)
 *        sized to hold an entire 2-story house plus garage gear with room to spare.
 *  - FLOOR 3 (Top Floor — y = 9.48):
 *      * Exclusive Executive Sky-Lobby Vestibule overlooking the boulevard
 *      * Grand motorized security gate (`T3-01`) opening onto the ENTIRE top-floor panoramic
 *        TIER 3 Sovereign Penthouse Vault (`65.3 m x 37.5 m = 2,450 m²`) with skyline windows,
 *        polished tile showroom floor, perimeter racks & a private window-side owner lounge!
 */

import * as THREE from 'three';
import { createInteriorBuilder } from './builder.js';
import { hasStorageUnitAccess, registerOwnershipListener } from '../ownership.js';
import { syncStorageBoxesInGroup, openStorageTransferUI } from '../../property/storageBoxes.js';
import { createShopInteractable } from './mallShops/registry.js';

function createLeasingAgentNPC() {
    const g = new THREE.Group();
    const jacketMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.7 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.65 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.85 });
    const skinMat = new THREE.MeshStandardMaterial({ color: '#e5b899', roughness: 0.65 });
    const hairMat = new THREE.MeshStandardMaterial({ color: '#1c1917', roughness: 0.85 });

    const mk = (geo, mat, x, y, z) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        g.add(m);
        return m;
    };

    mk(new THREE.BoxGeometry(0.16, 0.78, 0.16), pantsMat, -0.11, 0.39, 0);
    mk(new THREE.BoxGeometry(0.16, 0.78, 0.16), pantsMat, 0.11, 0.39, 0);
    mk(new THREE.BoxGeometry(0.44, 0.56, 0.24), jacketMat, 0, 1.06, 0);
    mk(new THREE.BoxGeometry(0.20, 0.42, 0.25), shirtMat, 0, 1.08, 0.01);
    mk(new THREE.BoxGeometry(0.24, 0.26, 0.24), skinMat, 0, 1.48, 0);
    mk(new THREE.BoxGeometry(0.268, 0.095, 0.272), hairMat, 0, 1.608, -0.004);
    mk(new THREE.BoxGeometry(0.12, 0.48, 0.12), jacketMat, -0.285, 1.02, 0.04);
    mk(new THREE.BoxGeometry(0.12, 0.48, 0.12), jacketMat, 0.285, 1.02, 0.04);
    return g;
}

/**
 * Helper: Build the consistent Freight Elevator cab enclosure & walkable Concrete Stairwell
 * on floor `fl` (`0, 1, 2`) inside the front vestibule band (`uz: +14.0 .. +23.68`).
 */
function buildVerticalCoreFloor(B, fl, y0, innerH, fH, { elevUX, elevUZ, swX0, swX1, swZ0, swZ1, swLandZ, swMidZ }) {
    const swCX = (swX0 + swX1) * 0.5;
    const swDoorZ = (swLandZ + swZ1) * 0.5;

    // 1. Heavy-Duty Freight Elevator Shaft (3.8 m x 3.8 m, open +X doorway into vestibule)
    const eHW = 1.90;
    B.addWallZ(elevUZ - eHW, elevUZ + eHW, elevUX - eHW, y0, innerH, 0.20, '#334155', []);
    B.addWallX(elevUX - eHW, elevUX + eHW, elevUZ - eHW, y0, innerH, 0.20, '#334155', []);
    B.addWallX(elevUX - eHW, elevUX + eHW, elevUZ + eHW, y0, innerH, 0.20, '#334155', []);
    B.addWallZ(elevUZ - eHW, elevUZ + eHW, elevUX + eHW, y0, innerH, 0.20, '#475569', [
        { uCenter: elevUZ, width: 2.60, yBottom: 0, yTop: 2.85, glass: false }
    ]);
    B.addBox(elevUX + eHW + 0.14, y0 + 2.98, elevUZ, 0.08, 0.24, 1.50, '#38bdf8', false);
    B.addBox(elevUX - eHW + 0.18, y0 + 0.95, elevUZ, 0.08, 0.08, 3.0, '#cbd5e1', false, true);
    B.addLightPanel(elevUX, y0 + innerH - 0.05, elevUZ, 1.8, 1.8);

    // 2. Walkable 2-Flight Concrete Stairwell (Right front corner)
    B.addWallX(swX0 - 0.12, swX1 + 0.12, swZ0, y0, innerH, 0.22, '#64748b', []);
    B.addWallX(swX0 - 0.12, swX1 + 0.12, swZ1, y0, innerH, 0.22, '#64748b', []);
    B.addWallZ(swZ0, swZ1, swX1, y0, innerH, 0.22, '#64748b', []);
    B.addWallZ(swZ0, swZ1, swX0, y0, innerH, 0.22, '#64748b', [
        { uCenter: swDoorZ, width: 1.65, yBottom: 0, yTop: 2.45, glass: false }
    ]);
    B.addDoor({
        ux: swX0, y0, uz: swDoorZ, width: 1.65, height: 2.45, wallThick: 0.22, alongX: false,
        label: `Stairwell (Floor ${fl + 1})`, isFireExit: true
    });
    B.addLightPanel(swCX, y0 + innerH - 0.05, swDoorZ, 1.6, 1.2);

    if (fl < 2) {
        const yMid = y0 + fH * 0.5;
        B.addFloorSlab(swCX, yMid, (swZ0 + swMidZ) * 0.5, (swX1 - swX0) - 0.24, swMidZ - swZ0, 'concrete', 0.22, true);
        B.addStaircaseZ(swCX + 1.52, swLandZ, swMidZ, y0, yMid, 2.65, '#94a3b8', -1);
        B.addStaircaseZ(swCX - 1.52, swMidZ, swLandZ, yMid, y0 + fH, 2.65, '#94a3b8', 1);
    } else {
        const railX0 = swCX - 0.235;
        const railX1 = swX1 - 0.11;
        const railW = railX1 - railX0;
        const railCX = (railX0 + railX1) * 0.5;
        const railZ = swLandZ + 0.05;

        B.addBox(railCX, y0, railZ, railW, 0.09, 0.09, '#64748b', true, true);
        B.addBox(railCX, y0 + 0.48, railZ, railW, 0.045, 0.045, '#475569', true, true);
        B.addBox(railCX, y0 + 0.94, railZ, railW, 0.06, 0.06, '#334155', true, true);

        for (let p = 0; p < 4; p++) {
            const px = railX0 + 0.025 + (railW - 0.07) * (p / 3);
            B.addBox(px, y0, railZ, 0.05, 0.94, 0.05, '#475569', false, true);
        }
    }
}

export function buildStorageInterior(bldg) {
    const B = createInteriorBuilder(bldg, 1);
    const hw = bldg.w / 2;   // 33 m
    const hd = bldg.d / 2;   // 24 m
    const floors = 3;
    const fH = bldg.floorH || 4.6;
    const yBase = 0.28;
    const slabT = 0.24;
    const roofT = 0.30;
    const extT = 0.32;

    const inX0 = -hw + extT; // -32.68
    const inX1 = hw - extT;  // +32.68
    const inZ0 = -hd + extT; // -23.68
    const inZ1 = hd - extT;  // +23.68
    const inW = bldg.w - extT * 2;
    const inD = bldg.d - extT * 2;

    const lobbyZ = 14.0;
    const core = {
        elevUX: -25.6,
        elevUZ: 18.8,
        swX0: 24.4,
        swX1: 30.8,
        swZ0: 15.0,
        swZ1: 22.8,
        swMidZ: 17.0,
        swLandZ: 20.4
    };

    // Preserve exterior Orbital Vault architectural signage & canopy while interior is loaded
    B.addBox(0, 4.65, hd + 0.20, bldg.w + 0.8, 0.55, 0.5, '#334155', false);
    B.addBox(0, 9.25, hd + 0.28, bldg.w + 1.0, 0.35, 0.4, '#f97316', false);
    B.addBox(0, 12.95, hd + 0.32, bldg.w + 1.2, 1.35, 0.85, '#0f172a', false);
    B.addBox(0, 14.2, hd + 0.42, 38, 2.5, 0.95, '#0f172a', false);
    B.addBox(0, 15.1, hd + 0.92, 34, 0.55, 0.24, '#38bdf8', false);
    B.addBox(0, 3.65, hd + 1.65, 11.0, 0.28, 3.3, '#334155', false, true);

    /* ========================================================================
     * FLOOR 1 (fl = 0, y = 0.28): LEASING LOBBY & TIER 1 SINGLE-HOME VAULTS
     * ======================================================================== */
    {
        const y0 = yBase;
        const innerH = fH - slabT;

        B.addFloorSlab(0, y0, 0, bldg.w, bldg.d, 'concrete', 0.44, true);
        B.addFloorSlab(0, y0 + 0.02, (lobbyZ + inZ1) * 0.5, bldg.w - 0.8, inZ1 - lobbyZ - 0.1, 'tile', 0.02, false);

        B.addWallX(-hw, hw, hd - 0.16, y0, fH, extT, '#e2e8f0', [
            { uCenter: 0, width: 4.4, yBottom: 0, yTop: 3.0, glass: false },
            { uCenter: -12.0, width: 14.0, yBottom: 0.85, yTop: 3.5, glass: true },
            { uCenter: 12.0, width: 14.0, yBottom: 0.85, yTop: 3.5, glass: true }
        ]);
        B.addWallX(-hw, hw, -hd + 0.16, y0, fH, extT, '#e2e8f0', [
            { uCenter: 0, width: 2.2, yBottom: 0, yTop: 2.55, glass: false }
        ]);
        B.addWallZ(inZ0, inZ1, -hw + 0.16, y0, fH, extT, '#e2e8f0', []);
        B.addWallZ(inZ0, inZ1, hw - 0.16, y0, fH, extT, '#e2e8f0', []);

        B.addDoor({
            ux: 0, y0, uz: hd - 0.16, width: 4.4, height: 3.0, wallThick: extT, alongX: true,
            label: 'Orbital Vault Entrance', isSliding: true, isExterior: true
        });
        B.addDoor({
            ux: 0, y0, uz: -hd + 0.16, width: 2.2, height: 2.55, wallThick: extT, alongX: true,
            label: 'Fire Exit (Rear)', isFireExit: true, isExterior: true
        });

        buildVerticalCoreFloor(B, 0, y0, innerH, fH, core);

        B.addWallX(inX0, inX1, lobbyZ, y0, innerH, 0.24, '#cbd5e1', [
            { uCenter: 0, width: 6.8, yBottom: 0, yTop: 3.5, glass: false },
            { uCenter: -11.5, width: 9.0, yBottom: 1.1, yTop: 3.0, glass: true },
            { uCenter: 11.5, width: 9.0, yBottom: 1.1, yTop: 3.0, glass: true }
        ]);
        B.addBox(0, y0 + 3.72, lobbyZ + 0.18, 7.6, 0.56, 0.14, '#0f172a', false);
        B.addBox(0, y0 + 3.72, lobbyZ + 0.26, 6.6, 0.18, 0.06, '#38bdf8', false);

        const deskUX = -11.5;
        const deskUZ = 18.4;
        B.addCounter(deskUX, y0, deskUZ, 6.2, true, { baseColor: '#1e293b', topColor: '#f8fafc' });
        B.addBox(deskUX - 1.3, y0 + 1.15, deskUZ - 0.10, 0.80, 0.50, 0.08, '#0f172a', false);
        B.addBox(deskUX - 1.3, y0 + 1.17, deskUZ - 0.04, 0.72, 0.40, 0.04, '#38bdf8', false);
        B.addBox(deskUX + 1.3, y0 + 1.15, deskUZ - 0.10, 0.80, 0.50, 0.08, '#0f172a', false);
        B.addBox(deskUX + 1.3, y0 + 1.17, deskUZ - 0.04, 0.72, 0.40, 0.04, '#38bdf8', false);
        B.addBox(deskUX, y0 + 2.15, lobbyZ + 0.24, 5.4, 1.45, 0.12, '#0f172a', false);
        B.addBox(deskUX - 1.6, y0 + 2.15, lobbyZ + 0.32, 1.4, 1.05, 0.04, '#38bdf8', false);
        B.addBox(deskUX, y0 + 2.15, lobbyZ + 0.32, 1.4, 1.05, 0.04, '#f59e0b', false);
        B.addBox(deskUX + 1.6, y0 + 2.15, lobbyZ + 0.32, 1.4, 1.05, 0.04, '#34d399', false);

        for (const sx of [9.5, 15.8]) {
            B.addBox(sx, y0, 18.4, 4.2, 0.35, 1.8, '#475569', true);
            B.addBox(sx - 1.0, y0 + 0.35, 18.4, 1.15, 0.95, 1.15, '#c49a6c', true);
            B.addBox(sx + 0.7, y0 + 0.35, 18.4, 1.25, 1.15, 1.25, '#b5895a', true);
            B.addBox(sx - 0.2, y0 + 1.35, 18.4, 0.95, 0.75, 0.95, '#d4aa7d', false);
        }
        B.addBench(-20.2, y0, 21.0, 3.2, true, { color: '#475569' });
        B.addPlant(-4.0, y0, 22.2);
        B.addPlant(4.0, y0, 22.2);

        B.addBox(-3.6, y0 + 0.015, -4.8, 0.14, 0.02, 37.0, '#38bdf8', false);
        B.addBox(3.6, y0 + 0.015, -4.8, 0.14, 0.02, 37.0, '#38bdf8', false);

        const t1CorrX = 4.0;
        const t1BackX = 16.5;
        const t1Divs = [4.6, -4.8, -14.2];
        const t1Centers = [9.3, -0.1, -9.5, -18.9];

        for (const side of [-1, 1]) {
            const wallX = side * t1CorrX;
            const backX = side * t1BackX;
            const ops = t1Centers.map(cz => ({ uCenter: cz, width: 3.2, yBottom: 0, yTop: 2.85, glass: false }));
            B.addWallZ(inZ0, lobbyZ - 0.12, wallX, y0, innerH, 0.22, '#cbd5e1', ops);
            B.addWallZ(inZ0, lobbyZ - 0.12, backX, y0, innerH, 0.22, '#94a3b8', []);

            const xA = Math.min(wallX, backX);
            const xB = Math.max(wallX, backX);
            for (const dz of t1Divs) {
                B.addWallX(xA, xB, dz, y0, innerH, 0.20, '#94a3b8', []);
            }

            for (let k = 0; k < t1Centers.length; k++) {
                const cz = t1Centers[k];
                const isPlayerUnit = side === -1 && k === 0;
                const unitNum = side === -1 ? k + 1 : k + 5;
                const unitId = isPlayerUnit ? 'storage_t1' : `npc_t1_0${unitNum}`;
                const label = `Tier 1 Single-Home Vault (T1-0${unitNum})`;

                B.addDoor({
                    ux: wallX, y0, uz: cz, width: 3.2, height: 2.85, wallThick: 0.22, alongX: false,
                    label, color: isPlayerUnit ? '#38bdf8' : '#64748b', isOverhead: true,
                    accessTag: 'storage_unit', unitId
                });

                const shelfX = backX - side * 0.65;
                B.addBox(shelfX, y0, cz - 2.3, 0.85, 2.5, 3.2, '#475569', true, true);
                B.addBox(shelfX, y0, cz + 2.3, 0.85, 2.5, 3.2, '#475569', true, true);
                const midX = (wallX + backX) * 0.5;
                B.addBox(midX, y0 + 0.015, cz, 8.2, 0.02, 6.2, '#8795a8', false);
                B.addLightPanel(midX - side * 2.2, y0 + innerH - 0.05, cz, 1.8, 3.2);
                B.addLightPanel(midX + side * 2.2, y0 + innerH - 0.05, cz, 1.8, 3.2);
            }
        }

        for (const lx of [-18, -8, 4, 16]) B.addLightPanel(lx, y0 + innerH - 0.05, 19.0, 3.2, 1.4);
        for (let cz = -19; cz <= 10; cz += 7) B.addLightPanel(0, y0 + innerH - 0.05, cz, 2.2, 3.2);
    }

    /* ========================================================================
     * FLOOR 2 (fl = 1, y = 4.88): TIER 2 TWO-STORY ESTATE MOVING VAULTS
     * ======================================================================== */
    {
        const y0 = yBase + fH;
        const innerH = fH - slabT;

        B.addFloorSlabWithHole(inW, inD, y0, core.swX0 + 0.12, core.swX1 - 0.12, core.swZ0 + 0.12, core.swLandZ, 'concrete', slabT, true);
        B.addFloorSlab(-3.0, y0 + 0.02, (lobbyZ + inZ1) * 0.5, 53.0, inZ1 - lobbyZ - 0.1, 'tile', 0.02, false);

        B.addWallX(-hw, hw, hd - 0.16, y0, fH, extT, '#e2e8f0', [
            { uCenter: -12.0, width: 15.0, yBottom: 1.0, yTop: 3.3, glass: true },
            { uCenter: 0, width: 6.0, yBottom: 1.0, yTop: 3.3, glass: true },
            { uCenter: 12.0, width: 15.0, yBottom: 1.0, yTop: 3.3, glass: true }
        ]);
        B.addWallX(-hw, hw, -hd + 0.16, y0, fH, extT, '#e2e8f0', []);
        B.addWallZ(inZ0, inZ1, -hw + 0.16, y0, fH, extT, '#e2e8f0', []);
        B.addWallZ(inZ0, inZ1, hw - 0.16, y0, fH, extT, '#e2e8f0', []);

        buildVerticalCoreFloor(B, 1, y0, innerH, fH, core);

        B.addWallX(inX0, inX1, lobbyZ, y0, innerH, 0.24, '#cbd5e1', [
            { uCenter: 0, width: 7.2, yBottom: 0, yTop: 3.6, glass: false },
            { uCenter: -12.0, width: 10.0, yBottom: 1.1, yTop: 3.0, glass: true },
            { uCenter: 12.0, width: 10.0, yBottom: 1.1, yTop: 3.0, glass: true }
        ]);
        B.addBox(0, y0 + 3.78, lobbyZ + 0.18, 8.2, 0.56, 0.14, '#0f172a', false);
        B.addBox(0, y0 + 3.78, lobbyZ + 0.26, 7.2, 0.18, 0.06, '#f59e0b', false);

        B.addBench(-12.0, y0, 21.2, 3.6, true, { color: '#475569' });
        B.addBench(12.0, y0, 21.2, 3.6, true, { color: '#475569' });
        B.addPlant(-18.5, y0, 22.0);
        B.addPlant(18.5, y0, 22.0);

        B.addBox(-3.8, y0 + 0.015, -4.8, 0.16, 0.02, 37.0, '#f59e0b', false);
        B.addBox(3.8, y0 + 0.015, -4.8, 0.16, 0.02, 37.0, '#f59e0b', false);

        const t2CorrX = 4.2;
        const t2BackX = 22.2;
        const t2Centers = [4.6, -14.2];

        for (const side of [-1, 1]) {
            const wallX = side * t2CorrX;
            const backX = side * t2BackX;
            const ops = t2Centers.map(cz => ({ uCenter: cz, width: 4.0, yBottom: 0, yTop: 3.25, glass: false }));
            B.addWallZ(inZ0, lobbyZ - 0.12, wallX, y0, innerH, 0.24, '#cbd5e1', ops);
            B.addWallZ(inZ0, lobbyZ - 0.12, backX, y0, innerH, 0.24, '#94a3b8', []);

            const xA = Math.min(wallX, backX);
            const xB = Math.max(wallX, backX);
            B.addWallX(xA, xB, -4.8, y0, innerH, 0.22, '#94a3b8', []);

            for (let k = 0; k < t2Centers.length; k++) {
                const cz = t2Centers[k];
                const isPlayerUnit = side === -1 && k === 0;
                const unitNum = side === -1 ? k + 1 : k + 3;
                const unitId = isPlayerUnit ? 'storage_t2' : `npc_t2_0${unitNum}`;
                const label = `Tier 2 Estate Vault (T2-0${unitNum})`;

                B.addDoor({
                    ux: wallX, y0, uz: cz, width: 4.0, height: 3.25, wallThick: 0.24, alongX: false,
                    label, color: isPlayerUnit ? '#f59e0b' : '#64748b', isOverhead: true,
                    accessTag: 'storage_unit', unitId
                });

                const shelfX = backX - side * 0.85;
                for (const dzOff of [-5.4, 0, 5.4]) {
                    B.addBox(shelfX, y0, cz + dzOff, 1.15, 3.1, 4.2, '#0284c7', true, true);
                    B.addBox(shelfX, y0 + 1.4, cz + dzOff, 1.22, 0.12, 4.25, '#f97316', false, true);
                    B.addBox(shelfX, y0 + 2.6, cz + dzOff, 1.22, 0.12, 4.25, '#f97316', false, true);
                }
                B.addBox(wallX + side * 3.8, y0 + 2.6, cz + 8.95, 1.8, 0.65, 0.42, '#e2e8f0', false, true);

                const midX = (wallX + backX) * 0.5;
                B.addBox(midX - side * 0.8, y0 + 0.015, cz, 12.2, 0.02, 13.4, '#8795a8', false);
                for (const lxOff of [-4.2, 4.2]) {
                    for (const lzOff of [-4.5, 4.5]) {
                        B.addLightPanel(midX + lxOff, y0 + innerH - 0.05, cz + lzOff, 2.2, 3.8);
                    }
                }
            }
        }

        for (const lx of [-18, -6, 6, 18]) B.addLightPanel(lx, y0 + innerH - 0.05, 19.0, 3.2, 1.4);
        for (let cz = -19; cz <= 10; cz += 7) B.addLightPanel(0, y0 + innerH - 0.05, cz, 2.4, 3.2);
    }

    /* ========================================================================
     * FLOOR 3 (fl = 2, y = 9.48): TIER 3 — SOVEREIGN PENTHOUSE VAULT
     * ======================================================================== */
    {
        const y0 = yBase + fH * 2;
        const innerH = fH - roofT;
        const yRoof = yBase + fH * floors;

        B.addFloorSlabWithHole(inW, inD, y0, core.swX0 + 0.12, core.swX1 - 0.12, core.swZ0 + 0.12, core.swLandZ, 'tile', slabT, true);
        B.addFloorSlab(0, yRoof, 0, bldg.w, bldg.d, '#475569', roofT, true);

        B.addWallX(-hw, hw, hd - 0.16, y0, innerH, extT, '#1e293b', [
            { uCenter: -12.0, width: 16.0, yBottom: 0.65, yTop: 3.55, glass: true },
            { uCenter: 0, width: 5.8, yBottom: 0.65, yTop: 3.55, glass: true },
            { uCenter: 12.0, width: 16.0, yBottom: 0.65, yTop: 3.55, glass: true }
        ]);
        B.addWallX(-hw, hw, -hd + 0.16, y0, innerH, extT, '#1e293b', [
            { uCenter: -20.0, width: 16.0, yBottom: 0.65, yTop: 3.55, glass: true },
            { uCenter: 0, width: 16.0, yBottom: 0.65, yTop: 3.55, glass: true },
            { uCenter: 20.0, width: 16.0, yBottom: 0.65, yTop: 3.55, glass: true }
        ]);
        B.addWallZ(inZ0, inZ1, -hw + 0.16, y0, innerH, extT, '#1e293b', [
            { uCenter: -13.5, width: 15.0, yBottom: 0.65, yTop: 3.55, glass: true },
            { uCenter: 3.5, width: 15.0, yBottom: 0.65, yTop: 3.55, glass: true }
        ]);
        B.addWallZ(inZ0, inZ1, hw - 0.16, y0, innerH, extT, '#1e293b', [
            { uCenter: -13.5, width: 15.0, yBottom: 0.65, yTop: 3.55, glass: true },
            { uCenter: 3.5, width: 15.0, yBottom: 0.65, yTop: 3.55, glass: true }
        ]);

        buildVerticalCoreFloor(B, 2, y0, innerH, fH, core);

        B.addWallX(inX0, inX1, lobbyZ, y0, innerH, 0.26, '#1e293b', [
            { uCenter: 0, width: 5.6, yBottom: 0, yTop: 3.45, glass: false },
            { uCenter: -13.5, width: 13.0, yBottom: 0.85, yTop: 3.25, glass: true },
            { uCenter: 13.5, width: 13.0, yBottom: 0.85, yTop: 3.25, glass: true }
        ]);

        B.addDoor({
            ux: 0, y0, uz: lobbyZ, width: 5.6, height: 3.45, wallThick: 0.26, alongX: true,
            label: 'Tier 3 Sovereign Penthouse Vault (T3-01)', color: '#10b981', isOverhead: true,
            accessTag: 'storage_unit', unitId: 'storage_t3'
        });
        B.addBox(-3.2, y0, lobbyZ + 0.24, 0.55, innerH, 0.34, '#334155', false, true);
        B.addBox(3.2, y0, lobbyZ + 0.24, 0.55, innerH, 0.34, '#334155', false, true);
        B.addBox(0, y0 + 3.85, lobbyZ + 0.22, 8.6, 0.50, 0.16, '#0f172a', false);

        B.addSofa(-11.5, y0, 21.2, '-z', '#334155', 2.8);
        B.addSofa(11.5, y0, 21.2, '-z', '#334155', 2.8);
        B.addPlant(-18.5, y0, 22.0);
        B.addPlant(18.5, y0, 22.0);
        B.addPlant(-4.4, y0, 15.2);
        B.addPlant(4.4, y0, 15.2);

        for (const px of [-16.0, 16.0]) {
            for (const pz of [-9.5, 3.5]) {
                B.addBox(px, y0, pz, 0.72, innerH, 0.72, '#334155', true, true);
                B.addBox(px, y0 + innerH - 0.36, pz, 0.84, 0.12, 0.84, '#38bdf8', false);
            }
        }

        for (const padX of [-22.5, 0, 22.5]) {
            const pW = padX === 0 ? 18.0 : 14.0;
            B.addBox(padX, y0 + 0.014, -2.5, pW + 0.8, 0.016, 20.8, '#334155', false);
            B.addBox(padX, y0 + 0.022, -2.5, pW, 0.016, 20.0, '#b8c4d4', false);
        }

        for (const side of [-1, 1]) {
            B.addBox(side * 25.5, y0, lobbyZ - 0.90, 9.5, 3.2, 1.15, '#1e293b', true, true);
            B.addBox(side * 25.5, y0 + 1.5, lobbyZ - 0.90, 9.6, 0.10, 1.22, '#34d399', false, true);
            B.addBox(side * 25.5, y0 + 2.8, lobbyZ - 0.90, 9.6, 0.10, 1.22, '#34d399', false, true);
        }

        B.addRug(0, y0, -18.5, 9.5, 5.8, '#1e3a8a');
        B.addSofa(-2.6, y0, -18.5, '+x', '#3b5978', 2.8);
        B.addSofa(2.6, y0, -18.5, '-x', '#3b5978', 2.8);
        B.addBox(0, y0, -18.5, 1.6, 0.44, 2.4, '#6b4c32', true);
        B.addPlant(-6.2, y0, -21.2);
        B.addPlant(6.2, y0, -21.2);

        for (const lx of [-18, -6, 6, 18]) B.addLightPanel(lx, y0 + innerH - 0.05, 19.0, 3.2, 1.4);
        for (const lx of [-22.5, -10.0, 0, 10.0, 22.5]) {
            for (const lz of [-15.5, -3.5, 7.5]) {
                B.addLightPanel(lx, y0 + innerH - 0.05, lz, 2.4, 4.2);
            }
        }
    }

    const compiled = B.buildGroup();

    // 7. Leasing Agent NPC behind Floor 1 Lobby Counter & Clickable Leasing Desk Hitbox
    const deskUX = -11.5;
    const deskUZ = 18.4;
    const agent = createLeasingAgentNPC();
    const [agX, agZ] = B.toLocal(deskUX, deskUZ - 1.15);
    agent.position.set(agX, yBase, agZ);
    agent.rotation.y = bldg.facing > 0 ? 0 : Math.PI;
    compiled.grp.add(agent);

    const [ksX, ksZ] = B.toLocal(deskUX, deskUZ);
    const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
    const kioskHit = new THREE.Mesh(new THREE.BoxGeometry(6.0, 1.6, 1.6), hitMat);
    kioskHit.position.set(ksX, yBase + 1.25, ksZ);
    compiled.grp.add(kioskHit);

    // 8. Live Glowing Status Indicator Bars above each floor's player-leasable vault gate!
    const storageIndicators = [];
    const indSpecs = [
        { unitId: 'storage_t1', ux: -4.0 + 0.16, y: yBase + 3.08, uz: 9.3, alongX: false, len: 2.6 },
        { unitId: 'storage_t2', ux: -4.2 + 0.16, y: yBase + fH + 3.48, uz: 4.6, alongX: false, len: 3.4 },
        { unitId: 'storage_t3', ux: 0, y: yBase + fH * 2 + 3.68, uz: lobbyZ + 0.28, alongX: true, len: 5.2 }
    ];
    for (let i = 0; i < indSpecs.length; i++) {
        const sp = indSpecs[i];
        const [ix, iz] = B.toLocal(sp.ux, sp.uz);
        const activeNow = hasStorageUnitAccess(bldg._key, sp.unitId);
        const mat = new THREE.MeshBasicMaterial({ color: activeNow ? 0x34d399 : 0xf59e0b });
        const bar = new THREE.Mesh(
            new THREE.BoxGeometry(sp.alongX ? sp.len : 0.08, 0.18, sp.alongX ? 0.08 : sp.len),
            mat
        );
        bar.position.set(ix, sp.y, iz);
        compiled.grp.add(bar);
        storageIndicators.push({ unitId: sp.unitId, mat });
    }

    const [elX, elZ] = B.toLocal(core.elevUX, core.elevUZ);

    // 9. Live 3D Physical Storage Crates & Interactive Vault Storage Terminals inside T1-01, T2-01 & T3-01
    const vaultSpaces = [
        {
            unitId: 'storage_t1',
            label: 'Orbital Vault • Unit T1-01',
            subtitle: 'Floor 1 Single-Home Vault — Physical Crate Storage',
            y0: yBase,
            termUX: -5.4,
            termUZ: 6.4,
            zone: { B, ux0: -14.8, ux1: -6.2, uz0: 6.2, uz1: 12.2, y0: yBase }
        },
        {
            unitId: 'storage_t2',
            label: 'Orbital Vault • Unit T2-01',
            subtitle: 'Floor 2 Estate Moving Vault — Physical Crate Storage',
            y0: yBase + fH,
            termUX: -5.8,
            termUZ: 0.8,
            zone: { B, ux0: -19.5, ux1: -6.8, uz0: -2.0, uz1: 11.0, y0: yBase + fH }
        },
        {
            unitId: 'storage_t3',
            label: 'Orbital Vault • Penthouse T3-01',
            subtitle: 'Floor 3 Sovereign Penthouse Vault — Physical Crate Storage',
            y0: yBase + fH * 2,
            termUX: -4.2,
            termUZ: 11.4,
            zone: { B, ux0: -14.0, ux1: 14.0, uz0: -10.0, uz1: 8.5, y0: yBase + fH * 2 }
        }
    ];

    const interactables = [];
    const crateAnchors = [];
    const syncVaultCrates = () => {
        for (let i = 0; i < crateAnchors.length; i++) {
            const ca = crateAnchors[i];
            const activeHere = hasStorageUnitAccess(bldg._key, ca.unitId);
            if (activeHere) {
                syncStorageBoxesInGroup(ca.anchor, { kind: 'vault' }, ca.zone);
            } else {
                while (ca.anchor.children.length) ca.anchor.remove(ca.anchor.children[0]);
            }
        }
    };

    for (let i = 0; i < vaultSpaces.length; i++) {
        const vs = vaultSpaces[i];
        const anchor = new THREE.Group();
        compiled.grp.add(anchor);
        crateAnchors.push({ unitId: vs.unitId, anchor, zone: vs.zone });

        const [tx, tz] = B.toLocal(vs.termUX, vs.termUZ);
        const ped = new THREE.Mesh(
            new THREE.BoxGeometry(0.45, 1.25, 0.35),
            new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.5 })
        );
        ped.position.set(tx, vs.y0 + 0.625, tz);
        const scr = new THREE.Mesh(
            new THREE.BoxGeometry(0.36, 0.28, 0.04),
            new THREE.MeshBasicMaterial({ color: '#38bdf8' })
        );
        scr.position.set(tx, vs.y0 + 1.05, tz + 0.18);
        compiled.grp.add(ped, scr);

        interactables.push(createShopInteractable({
            B,
            grp: compiled.grp,
            ux: vs.termUX,
            y0: vs.y0,
            uz: vs.termUZ,
            label: `${vs.label} Storage Terminal`,
            prompt: `[E] / [Tab]+Click: Manage Crates & Hoverbikes (${vs.label})`,
            radius: 3.6,
            maxClickDist: 7.0,
            hitSize: [1.4, 1.6, 1.4],
            hitOffsetY: 0.9,
            canInteract: () => hasStorageUnitAccess(bldg._key, vs.unitId),
            onInteract: () => openStorageTransferUI({
                kind: 'vault',
                facilityKey: bldg._key,
                unitId: vs.unitId,
                label: vs.label,
                subtitle: vs.subtitle,
                onSync: syncVaultCrates
            })
        }));
    }

    syncVaultCrates();
    const unsubscribe = registerOwnershipListener(syncVaultCrates);

    return {
        compiled,
        elevator: {
            lx: elX,
            lz: elZ,
            halfW: 1.85,
            halfD: 1.85,
            maxFloor: 2,
            floorH: fH,
            baseY: yBase,
            floorLabels: [
                'Floor 1 • Lobby & Tier 1',
                'Floor 2 • Tier 2 Estate Vaults',
                'Floor 3 • Tier 3 Penthouse VIP'
            ]
        },
        stairwell: null,
        mirror: 1,
        activeFloor: 0,
        storageKiosk: { lx: ksX, lz: ksZ, y0: yBase, hitMesh: kioskHit },
        storageIndicators,
        interactables,
        onUnload: typeof unsubscribe === 'function' ? [unsubscribe] : []
    };
}