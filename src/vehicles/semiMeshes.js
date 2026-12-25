/**
 * 3D mesh builders for the Electric Semi-Truck (exterior + open cab cockpit) and 53-ft Refrigerated Trailer
 */

import * as THREE from 'three';

export function createSemiMesh(withInterior) {
    const g = new THREE.Group();
    const exterior = new THREE.Group();
    const interior = new THREE.Group();
    g.add(exterior);
    if (withInterior) g.add(interior);
    g.userData.exterior = exterior;
    g.userData.interior = interior;

    const cabMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.35, roughness: 0.3 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.45, roughness: 0.25 });
    const chassisMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.5 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
    const glassDark = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.85, roughness: 0.1 });
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
    const tailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const cyanMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    const mk = (parent, geo, mat, x, y, z) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        parent.add(m);
        return m;
    };

    // Shared Chassis, Hood, Lights, Fifth-Wheel, Side Mirrors & 6 Wheels
    mk(g, new THREE.BoxGeometry(7.2, 0.55, 2.3), chassisMat, -0.6, 0.85, 0);
    mk(g, new THREE.BoxGeometry(2.2, 1.35, 2.25), cabMat, 2.35, 1.55, 0);
    mk(g, new THREE.BoxGeometry(0.15, 0.8, 1.9), accentMat, 3.46, 1.45, 0);
    mk(g, new THREE.BoxGeometry(0.18, 0.25, 0.5), headMat, 3.48, 1.25, -0.78);
    mk(g, new THREE.BoxGeometry(0.18, 0.25, 0.5), headMat, 3.48, 1.25, 0.78);
    mk(g, new THREE.BoxGeometry(0.18, 0.24, 0.45), tailMat, -4.22, 0.95, -0.8);
    mk(g, new THREE.BoxGeometry(0.18, 0.24, 0.45), tailMat, -4.22, 0.95, 0.8);
    mk(g, new THREE.CylinderGeometry(0.55, 0.55, 0.22, 14), chassisMat, -2.8, 1.22, 0);

    for (const sz of [-1, 1]) {
        mk(g, new THREE.BoxGeometry(0.12, 0.08, 0.55), chassisMat, 1.15, 2.35, sz * 1.42);
        mk(g, new THREE.BoxGeometry(0.16, 0.65, 0.24), cabMat, 1.15, 2.45, sz * 1.68);
    }

    const wheelGeo = new THREE.CylinderGeometry(0.52, 0.52, 0.38, 14);
    wheelGeo.rotateX(Math.PI / 2);
    for (const wx of [2.15, -2.05, -3.35]) {
        for (const wz of [-1.18, 1.18]) {
            mk(g, wheelGeo, tireMat, wx, 0.52, wz);
        }
    }

    // Exterior Cab Shell (hidden during 1st-person Cab View)
    mk(exterior, new THREE.BoxGeometry(2.9, 2.35, 2.45), cabMat, -0.15, 2.25, 0);
    mk(exterior, new THREE.BoxGeometry(2.7, 0.45, 2.35), accentMat, -0.2, 3.6, 0);
    mk(exterior, new THREE.BoxGeometry(0.12, 0.95, 2.25), glassDark, 1.32, 2.68, 0);
    mk(exterior, new THREE.BoxGeometry(1.15, 0.82, 2.48), glassDark, 0.55, 2.68, 0);
    mk(exterior, new THREE.BoxGeometry(2.95, 0.22, 2.5), cyanMat, -0.15, 1.42, 0);

    // Open Cockpit Interior (shown only during 1st-person Cab View)
    if (withInterior) {
        const dashMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
        const trimMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
        mk(interior, new THREE.BoxGeometry(0.65, 0.55, 2.3), dashMat, 1.12, 2.02, 0);
        mk(interior, new THREE.BoxGeometry(0.06, 0.22, 0.52), cyanMat, 0.86, 2.22, -0.62);
        mk(interior, new THREE.BoxGeometry(0.10, 1.05, 0.10), trimMat, 1.25, 2.75, -1.16);
        mk(interior, new THREE.BoxGeometry(0.10, 1.05, 0.10), trimMat, 1.25, 2.75, 1.16);
        mk(interior, new THREE.BoxGeometry(2.6, 0.12, 2.36), trimMat, -0.05, 3.32, 0);
        mk(interior, new THREE.BoxGeometry(0.18, 2.1, 2.36), trimMat, -1.35, 2.3, 0);

        const wheelGrp = new THREE.Group();
        wheelGrp.position.set(0.82, 2.25, -0.62);
        wheelGrp.rotation.y = Math.PI / 2;
        wheelGrp.rotation.x = -0.35;
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 8, 20), dashMat);
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.03), trimMat);
        wheelGrp.add(rim, spoke);
        interior.add(wheelGrp);
        g.userData.steeringWheel = wheelGrp;
        interior.visible = false;
    }

    return g;
}

export function createTrailerMesh(colorHex) {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex || '#f1f5f9', roughness: 0.45, metalness: 0.15 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.4, metalness: 0.3 });
    const chassisMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.6 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
    const tailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const mk = (geo, mat, x, y, z) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        g.add(m);
        return m;
    };

    // Kingpin at local X = 0; body runs from +1.2 m to -14.8 m
    mk(new THREE.BoxGeometry(16.0, 2.85, 2.55), bodyMat, -6.8, 2.65, 0);
    mk(new THREE.BoxGeometry(16.05, 0.32, 2.58), stripeMat, -6.8, 2.55, 0);
    mk(new THREE.BoxGeometry(0.7, 1.3, 1.6), chassisMat, 1.45, 3.2, 0);
    mk(new THREE.BoxGeometry(15.6, 0.35, 2.2), chassisMat, -6.8, 1.05, 0);
    mk(new THREE.BoxGeometry(0.12, 0.25, 0.5), tailMat, -14.82, 1.25, -0.95);
    mk(new THREE.BoxGeometry(0.12, 0.25, 0.5), tailMat, -14.82, 1.25, 0.95);

    const wheelGeo = new THREE.CylinderGeometry(0.52, 0.52, 0.38, 14);
    wheelGeo.rotateX(Math.PI / 2);
    for (const wx of [-12.2, -13.5]) {
        for (const wz of [-1.18, 1.18]) mk(wheelGeo, tireMat, wx, 0.52, wz);
    }
    return g;
}
