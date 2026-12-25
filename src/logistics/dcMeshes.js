/**
 * Distribution Center 3D Meshes & Shared Docked-Trailer Pallet Slot Layout
 *
 * Extracted from `dcOps.js` so 3D freight pallets, Electric Yard Dog meshes,
 * open drive-in 53-ft trailer shells, and pallet slot coordinates live in one
 * compact, reusable module shared by both `dcOps.js` and `forklift.js`.
 */

import * as THREE from 'three';

let palletGeoShared = null;
let woodBaseMatShared = null;
const shrinkWrapMatCache = new Map();

function getPalletResources(cargoCol) {
    if (!palletGeoShared) {
        palletGeoShared = {
            base: new THREE.BoxGeometry(1.22, 0.16, 1.22),
            cargo: new THREE.BoxGeometry(1.12, 0.92, 1.12),
            strap: new THREE.BoxGeometry(1.15, 0.06, 1.15)
        };
        woodBaseMatShared = new THREE.MeshStandardMaterial({ color: '#92623a', roughness: 0.9 });
    }
    let cMat = shrinkWrapMatCache.get(cargoCol);
    if (!cMat) {
        cMat = new THREE.MeshStandardMaterial({ color: cargoCol, roughness: 0.55, metalness: 0.08 });
        shrinkWrapMatCache.set(cargoCol, cMat);
    }
    return { geo: palletGeoShared, woodMat: woodBaseMatShared, cargoMat: cMat };
}

/**
 * Single source of truth for 3D pallet slot coordinates inside an open docked 53-ft trailer.
 * Slots are ordered from DEEPEST (`slotIdx = 0`, loaded first on Outbound / unloaded last on Inbound)
 * to CLOSEST to the dock door (`slotIdx = totalCount - 1`, unloaded first on Inbound / loaded last on Outbound).
 * `alongZ` is meters past the open rear dock threshold into the trailer; `side` is lateral offset in shell space.
 */
export function getTrailerPalletSlot(slotIdx, totalCount) {
    const total = Math.max(1, totalCount || 1);
    const idxFromDoor = Math.max(0, (total - 1) - slotIdx);
    const row = Math.floor(idxFromDoor / 2);
    const isLoneDeepest = (idxFromDoor === total - 1) && (total % 2 === 1);
    const side = isLoneDeepest ? 0 : (idxFromDoor % 2 === 0 ? -0.58 : 0.58);
    const alongZ = 2.2 + row * 2.1;
    return { side, alongZ };
}

/**
 * Create a single detailed 3D freight pallet mesh (wooden skid + wrapped freight stack).
 */
export function createFreightPalletMesh(cargoCol = '#b45309') {
    const { geo, woodMat, cargoMat } = getPalletResources(cargoCol);
    const g = new THREE.Group();
    const skid = new THREE.Mesh(geo.base, woodMat);
    skid.position.y = 0.08;
    const stack = new THREE.Mesh(geo.cargo, cargoMat);
    stack.position.y = 0.62;
    const cap = new THREE.Mesh(geo.strap, woodMat);
    cap.position.y = 1.10;
    g.add(skid, stack, cap);
    return g;
}

/**
 * Create an authentic Electric Terminal Tractor ("Yard Dog" / Shunt Truck) 3D mesh.
 * Local +X = forward, +Y = up, +Z = right. Includes separable `cabExterior` & open `cabInterior`.
 */
export function createYardDogMesh(accentHex = '#f59e0b') {
    const g = new THREE.Group();
    const cabExterior = new THREE.Group();
    const cabInterior = new THREE.Group();
    g.add(cabExterior, cabInterior);

    const cabMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35, metalness: 0.25 });
    const hiVisMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.4, metalness: 0.25 });
    const chassisMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.55, metalness: 0.6 });
    const tireMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.92 });
    const glassMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.12, metalness: 0.85 });
    const trimMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.6 });
    const amberGlow = new THREE.MeshBasicMaterial({ color: '#fbbf24' });
    const cyanGlow = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
    const headGlow = new THREE.MeshBasicMaterial({ color: '#fef9c3' });
    const tailGlow = new THREE.MeshBasicMaterial({ color: '#ef4444' });

    const mk = (parent, geo, mat, x, y, z) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        parent.add(m);
        return m;
    };

    // Shared heavy-duty shunt chassis, stepped catwalk deck, lifting 5th-wheel & side battery hood
    mk(g, new THREE.BoxGeometry(5.2, 0.48, 2.2), chassisMat, 0, 0.78, 0);
    mk(g, new THREE.BoxGeometry(1.9, 0.14, 2.1), hiVisMat, -1.5, 1.08, 0);
    mk(g, new THREE.BoxGeometry(1.3, 0.22, 0.65), hiVisMat, -1.6, 1.18, 0);
    mk(g, new THREE.CylinderGeometry(0.52, 0.52, 0.20, 14), chassisMat, -1.85, 1.32, 0);
    mk(g, new THREE.BoxGeometry(1.65, 1.05, 0.58), hiVisMat, 1.15, 1.54, 0.84);
    mk(g, new THREE.BoxGeometry(0.12, 0.22, 0.42), headGlow, 2.61, 1.04, -0.72);
    mk(g, new THREE.BoxGeometry(0.12, 0.22, 0.42), headGlow, 2.61, 1.04, 0.72);
    mk(g, new THREE.BoxGeometry(0.12, 0.20, 0.38), tailGlow, -2.61, 0.96, -0.75);
    mk(g, new THREE.BoxGeometry(0.12, 0.20, 0.38), tailGlow, -2.61, 0.96, 0.75);

    // 2 heavy-duty axles (short 3.1 m wheelbase for tight yard pivots)
    const wGeo = new THREE.CylinderGeometry(0.50, 0.50, 0.38, 14);
    wGeo.rotateX(Math.PI / 2);
    for (const wx of [1.55, -1.60]) {
        for (const wz of [-1.14, 1.14]) {
            mk(g, wGeo, tireMat, wx, 0.50, wz);
        }
    }

    // Exterior Offset Spotting Cab Shell & Opaque Glass (hidden in 1st-Person Spotting Cab View)
    mk(cabExterior, new THREE.BoxGeometry(2.15, 2.05, 1.68), cabMat, 0.85, 2.04, -0.22);
    mk(cabExterior, new THREE.BoxGeometry(2.20, 0.32, 1.72), hiVisMat, 0.85, 1.24, -0.22);
    mk(cabExterior, new THREE.BoxGeometry(0.10, 0.92, 1.48), glassMat, 1.93, 2.42, -0.22);
    mk(cabExterior, new THREE.BoxGeometry(1.75, 0.88, 1.72), glassMat, 0.88, 2.42, -0.22);
    mk(cabExterior, new THREE.BoxGeometry(0.10, 1.35, 0.92), glassMat, -0.23, 2.25, -0.22);
    const beacon = mk(cabExterior, new THREE.CylinderGeometry(0.14, 0.16, 0.24, 10), amberGlow, 0.85, 3.18, -0.22);

    // Open 1st-Person Spotting Cockpit Interior
    mk(cabInterior, new THREE.BoxGeometry(2.10, 0.76, 1.62), cabMat, 0.85, 1.42, -0.22);
    mk(cabInterior, new THREE.BoxGeometry(0.48, 0.42, 1.48), chassisMat, 1.64, 1.88, -0.22);
    mk(cabInterior, new THREE.BoxGeometry(0.06, 0.20, 0.48), cyanGlow, 1.42, 2.06, -0.22);
    for (const px of [1.84, -0.14]) {
        for (const pz of [-0.98, 0.54]) {
            mk(cabInterior, new THREE.BoxGeometry(0.09, 1.22, 0.09), trimMat, px, 2.42, pz);
        }
    }
    mk(cabInterior, new THREE.BoxGeometry(2.12, 0.10, 1.64), trimMat, 0.85, 3.04, -0.22);

    const steerGrp = new THREE.Group();
    steerGrp.position.set(1.42, 2.08, -0.22);
    steerGrp.rotation.y = Math.PI * 0.5;
    steerGrp.rotation.x = -0.35;
    steerGrp.add(
        new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.024, 8, 18), chassisMat),
        new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.035, 0.03), trimMat)
    );
    cabInterior.add(steerGrp);
    cabInterior.visible = false;

    g.userData = { beacon, cabExterior, cabInterior, steerGrp };
    return g;
}

/**
 * Create an open-back walkable & forklift-drivable 53-ft trailer interior shell seated at a dock door.
 * Local origin sits at the dock threshold (center of open rear doors, y = 0 = dock floor +1.22 m).
 */
export function createOpenDockedTrailerShell(colorHex) {
    const g = new THREE.Group();
    const extMat = new THREE.MeshStandardMaterial({ color: colorHex || '#f1f5f9', roughness: 0.45, metalness: 0.15 });
    const wallInMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.75, metalness: 0.08 });
    const floorMat = new THREE.MeshStandardMaterial({ color: '#8f6b47', roughness: 0.85 });
    const frameMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.55, metalness: 0.5 });
    const ledMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
    const tireMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.9 });

    const len = 15.8;
    const inW = 2.48;
    const inH = 2.68;
    const wallT = 0.12;
    const mk = (geo, mat, x, y, z) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        g.add(m);
        return m;
    };

    mk(new THREE.BoxGeometry(inW + wallT * 2, 0.22, len), floorMat, 0, -0.11, len * 0.5);
    mk(new THREE.BoxGeometry(2.2, 0.34, len - 0.6), frameMat, 0, -0.38, len * 0.5);
    const wheelGeo = new THREE.CylinderGeometry(0.50, 0.50, 0.36, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const wz of [1.8, 3.1]) {
        for (const wx of [-1.18, 1.18]) {
            mk(wheelGeo, tireMat, wx, -0.70, wz);
        }
    }
    for (const wx of [-0.95, 0.95]) {
        mk(new THREE.BoxGeometry(0.16, 0.95, 0.16), frameMat, wx, -0.68, len - 3.6);
    }

    mk(new THREE.BoxGeometry(wallT, inH, len), wallInMat, -(inW + wallT) * 0.5, inH * 0.5, len * 0.5);
    mk(new THREE.BoxGeometry(wallT, inH, len), wallInMat, (inW + wallT) * 0.5, inH * 0.5, len * 0.5);
    mk(new THREE.BoxGeometry(inW + wallT * 2, inH, 0.16), extMat, 0, inH * 0.5, len);
    mk(new THREE.BoxGeometry(inW + wallT * 2, 0.14, len + 0.16), extMat, 0, inH + 0.07, len * 0.5);
    mk(new THREE.BoxGeometry(1.6, 1.35, 0.70), frameMat, 0, inH - 0.65, len + 0.42);
    mk(new THREE.BoxGeometry(0.22, 0.04, len - 2.0), ledMat, 0, inH - 0.04, len * 0.5);

    const palletGroup = new THREE.Group();
    g.add(palletGroup);
    g.userData.palletGroup = palletGroup;
    return g;
}