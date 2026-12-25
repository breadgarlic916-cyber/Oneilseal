/**
 * Shared 3D Geometry, Conduit, Aura & Material Palette Helpers for Modular Hoverbike Models
 *
 * Used across all component builders inside `src/vehicles/hoverbike/models/` so frames,
 * Null Drives, Shears, Inertial Dampeners, and Batteries share consistent PBR shading
 * and live animation material references.
 */

import * as THREE from 'three';

/**
 * Place a Three.js Mesh inside `parent` at local `(x, y, z)` with optional Euler rotation.
 */
export function mk(parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (rx || ry || rz) m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
}

/**
 * Build a centered, beveled 2D profile extruded along Z with clean outward normals.
 */
export function makeExtrudedPanel(pts, depth, bevel = 0.012) {
    const shape = new THREE.Shape();
    shape.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
        shape.lineTo(pts[i][0], pts[i][1]);
    }
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: bevel > 0,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 2,
        curveSegments: 6
    });
    geo.translate(0, 0, -depth * 0.5);
    return geo;
}

/**
 * Place a cylindrical strut segment directly between two 3D points `a` and `b`.
 */
export function addStrut(parent, a, b, rTop, rBot, mat, segs = 10) {
    const vA = new THREE.Vector3(a[0], a[1], a[2]);
    const vB = new THREE.Vector3(b[0], b[1], b[2]);
    const dir = new THREE.Vector3().subVectors(vB, vA);
    const len = dir.length();
    if (len < 1e-4) return null;

    const geo = new THREE.CylinderGeometry(rTop, rBot, len, segs);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(vA).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    parent.add(mesh);
    return mesh;
}

/**
 * Build a smooth curved cylindrical conduit tube following a 3D Catmull-Rom path.
 */
export function addConduit(parent, points, radius, mat) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(p[0], p[1], p[2])));
    const geo = new THREE.TubeGeometry(curve, 14, radius, 8, false);
    const mesh = new THREE.Mesh(geo, mat);
    parent.add(mesh);
    return mesh;
}

/**
 * Soft feathered radial canvas texture so underside Null Drive fields blend smoothly
 * with zero hard rectangular border.
 */
export function makeSoftAuraTexture() {
    const N = 128;
    const cv = document.createElement('canvas');
    cv.width = cv.height = N;
    const ctx = cv.getContext('2d');
    const c = N * 0.5;
    const grad = ctx.createRadialGradient(c, c, N * 0.06, c, c, N * 0.48);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.95)');
    grad.addColorStop(0.45, 'rgba(255, 255, 255, 0.48)');
    grad.addColorStop(0.80, 'rgba(255, 255, 255, 0.12)');
    grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, N, N);
    return new THREE.CanvasTexture(cv);
}

/**
 * Build the per-hoverbike PBR material palette from computed component `stats`.
 */
export function createHoverbikeMaterials(stats) {
    const primaryHex = stats?.bodyColor || '#1d787c';
    const secondaryHex = stats?.secondaryColor || '#ede3c8';
    const frameHex = stats?.trimColor || '#262c34';
    const copperHex = stats?.copperColor || '#c47c47';
    const dampHex = stats?.dampenerColor || '#c87d4b';
    const glowHex = stats?.glowColor || '#4ff0ff';

    return {
        primaryMat: new THREE.MeshStandardMaterial({
            color: primaryHex,
            metalness: 0.28,
            roughness: 0.28
        }),
        secondaryMat: new THREE.MeshStandardMaterial({
            color: secondaryHex,
            metalness: 0.14,
            roughness: 0.34
        }),
        frameMat: new THREE.MeshStandardMaterial({
            color: frameHex,
            metalness: 0.58,
            roughness: 0.42
        }),
        alloyMat: new THREE.MeshStandardMaterial({
            color: '#8f9aa6',
            metalness: 0.78,
            roughness: 0.26
        }),
        batteryBodyMat: new THREE.MeshStandardMaterial({
            color: '#4b5563',
            metalness: 0.52,
            roughness: 0.44
        }),
        seatMat: new THREE.MeshStandardMaterial({
            color: '#1b2028',
            metalness: 0.08,
            roughness: 0.88
        }),
        ventMat: new THREE.MeshStandardMaterial({
            color: '#11161d',
            metalness: 0.35,
            roughness: 0.75
        }),
        copperMat: new THREE.MeshStandardMaterial({
            color: copperHex,
            metalness: 0.82,
            roughness: 0.26
        }),
        dampenerMat: new THREE.MeshStandardMaterial({
            color: dampHex,
            emissive: '#d97706',
            emissiveIntensity: 0.08,
            metalness: 0.86,
            roughness: 0.20
        }),
        windshieldMat: new THREE.MeshStandardMaterial({
            color: '#d8f0ff',
            transparent: true,
            opacity: 0.30,
            roughness: 0.08,
            metalness: 0.18,
            side: THREE.DoubleSide,
            depthWrite: false
        }),
        casimirRingMat: new THREE.MeshStandardMaterial({
            color: glowHex,
            emissive: glowHex,
            emissiveIntensity: 1.35,
            transparent: true,
            opacity: 0.88,
            roughness: 0.15,
            metalness: 0.1,
            side: THREE.DoubleSide
        }),
        nullAuraMat: new THREE.MeshBasicMaterial({
            map: makeSoftAuraTexture(),
            color: glowHex,
            transparent: true,
            opacity: 0.34,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
            depthWrite: false
        }),
        headLightMat: new THREE.MeshBasicMaterial({ color: '#eefcff' }),
        tailLightMat: new THREE.MeshBasicMaterial({ color: '#ef4444' }),
        batGaugeMat: new THREE.MeshBasicMaterial({ color: '#34d399' }),
        dashGlowMat: new THREE.MeshBasicMaterial({ color: '#38bdf8' })
    };
}