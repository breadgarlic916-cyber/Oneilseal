/**
 * Hoverbike Frame 3D Model Registry & Component Hardpoint Definitions
 *
 * Each registered frame builder returns `{ group, hardpoints }` so any Null Drive,
 * Shear, Inertial Dampener, or Battery model can mount cleanly onto any chassis.
 * To add a new frame later, register a builder with `registerFrameModel(frameId, fn)`.
 */

import * as THREE from 'three';
import { mk, makeExtrudedPanel, addStrut } from './helpers.js';
import { buildRidgelinePathfinderFrame } from './framePathfinder.js';
import { buildBastionWorkhorseFrame } from './frameWorkhorse.js';
import { buildAureliaEnvoyFrame } from './frameEnvoy.js';
import { buildVeloxRedlineFrame } from './frameRedline.js';
import { buildMeridianMonarchFrame } from './frameMonarch.js';
import { buildVeronaZenithFrame } from './frameZenith.js';

/**
 * Forward-facing parametric curved double-bubble sportbike windscreen built directly in
 * bike local space (+X = forward, +Y = up, +Z = right) so orientation is exact.
 */
function makeBubbleWindshieldGeometry() {
    const segU = 14;
    const segV = 10;
    const pos = [];
    const uvs = [];
    const idx = [];

    for (let iv = 0; iv <= segV; iv++) {
        const vRaw = iv / segV;
        for (let iu = 0; iu <= segU; iu++) {
            const u = (iu / segU) * 2 - 1;
            const u2 = u * u;
            const v = vRaw * (1 - 0.16 * u2);

            const halfW = 0.148 * (1 - 0.18 * v);
            const z = u * halfW;

            const xBase = 1.03 - 0.055 * u2;
            const xTop = 0.69 - 0.030 * u2;
            const x = xBase + (xTop - xBase) * v + 0.022 * Math.sin(v * Math.PI) * (1 - u2);

            const yBase = 0.87 + 0.018 * (1 - u2);
            const yTop = 1.125 + 0.038 * (1 - u2);
            const domeArch = 0.042 * Math.sin(v * Math.PI) * (1 - 0.65 * u2);
            const y = yBase + (yTop - yBase) * v + domeArch;

            pos.push(x, y, z);
            uvs.push(iu / segU, vRaw);
        }
    }

    const rowStride = segU + 1;
    for (let iv = 0; iv < segV; iv++) {
        for (let iu = 0; iu < segU; iu++) {
            const a = iv * rowStride + iu;
            const b = a + 1;
            const c = a + rowStride;
            const d = c + 1;
            idx.push(a, c, b, b, c, d);
        }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
}

/**
 * Starter Frame: Viceroy "The Hobbyist" Sportbike Frame (Teal & Cream Crotch-Rocket)
 */
function buildViceroyHobbyistFrame(ctx) {
    const {
        primaryMat,
        secondaryMat,
        frameMat,
        alloyMat,
        seatMat,
        ventMat,
        windshieldMat,
        headLightMat,
        tailLightMat,
        dashGlowMat
    } = ctx.mats;

    const group = new THREE.Group();
    group.name = 'Frame_ViceroyHobbyist';

    const frameGrp = new THREE.Group();
    group.add(frameGrp);

    const sparGeo = makeExtrudedPanel([
        [-0.26, 0.36],
        [-0.14, 0.36],
        [0.08, 0.62],
        [0.54, 0.78],
        [0.56, 0.84],
        [0.04, 0.70],
        [-0.24, 0.50]
    ], 0.045, 0.008);
    for (const s of [-1, 1]) {
        mk(frameGrp, sparGeo, frameMat, 0, 0, s * 0.175);
        addStrut(frameGrp, [-0.18, 0.56, s * 0.14], [-0.74, 0.90, s * 0.09], 0.018, 0.022, frameMat, 8);
        addStrut(frameGrp, [-0.22, 0.44, s * 0.15], [-0.58, 0.80, s * 0.10], 0.015, 0.018, frameMat, 8);
    }

    addStrut(frameGrp, [0.56, 0.86, 0], [0.64, 0.68, 0], 0.042, 0.042, frameMat, 12);
    mk(frameGrp, new THREE.BoxGeometry(0.10, 0.028, 0.34), frameMat, 0.57, 0.85, 0, 0, 0, -0.36);
    mk(frameGrp, new THREE.BoxGeometry(0.09, 0.032, 0.34), frameMat, 0.63, 0.69, 0, 0, 0, -0.36);
    mk(frameGrp, new THREE.BoxGeometry(0.95, 0.22, 0.24), frameMat, 0.12, 0.46, 0);

    const swingarmGeo = makeExtrudedPanel([
        [-0.86, 0.28],
        [-0.22, 0.37],
        [-0.20, 0.48],
        [-0.50, 0.45],
        [-0.84, 0.39]
    ], 0.036, 0.007);
    for (const s of [-1, 1]) {
        mk(frameGrp, swingarmGeo, frameMat, 0, 0, s * 0.185);
        mk(frameGrp, new THREE.CylinderGeometry(0.048, 0.048, 0.045, 14), alloyMat, -0.22, 0.42, s * 0.205, Math.PI * 0.5, 0, 0);
        mk(frameGrp, new THREE.BoxGeometry(0.32, 0.03, 0.26), frameMat, -0.45, 0.55, 0, 0, 0, 0.32);
    }

    const bodyGrp = new THREE.Group();
    group.add(bodyGrp);

    const tankSideGeo = makeExtrudedPanel([
        [-0.08, 0.72],
        [0.06, 0.92],
        [0.24, 0.98],
        [0.44, 0.93],
        [0.52, 0.82],
        [0.36, 0.74],
        [0.04, 0.70]
    ], 0.16, 0.038);
    for (const s of [-1, 1]) {
        mk(bodyGrp, tankSideGeo, secondaryMat, 0, 0, s * 0.115, s * 0.08, s * -0.06, 0);
        mk(bodyGrp, new THREE.BoxGeometry(0.22, 0.11, 0.045), primaryMat, 0.36, 0.89, s * 0.175, s * 0.18, s * -0.22, -0.24);
        for (let g = 0; g < 3; g++) {
            mk(bodyGrp, new THREE.BoxGeometry(0.016, 0.042, 0.02), ventMat, 0.30 + g * 0.032, 0.91, s * 0.198, 0, 0, -0.35);
        }
    }
    const tankSpineGeo = makeExtrudedPanel([
        [-0.06, 0.74],
        [0.08, 0.94],
        [0.26, 0.995],
        [0.45, 0.94],
        [0.54, 0.84],
        [0.05, 0.73]
    ], 0.13, 0.022);
    mk(bodyGrp, tankSpineGeo, primaryMat, 0, 0, 0);
    mk(bodyGrp, new THREE.CylinderGeometry(0.052, 0.054, 0.018, 16), alloyMat, 0.25, 1.008, 0, 0, 0, -0.05);
    mk(bodyGrp, new THREE.CylinderGeometry(0.034, 0.034, 0.022, 14), frameMat, 0.25, 1.010, 0, 0, 0, -0.05);

    mk(bodyGrp, new THREE.BoxGeometry(0.36, 0.075, 0.25), seatMat, -0.22, 0.72, 0, 0, 0, -0.08);
    mk(bodyGrp, new THREE.BoxGeometry(0.14, 0.07, 0.20), seatMat, -0.42, 0.77, 0, 0, 0, -0.42);
    mk(bodyGrp, new THREE.BoxGeometry(0.20, 0.05, 0.18), seatMat, -0.60, 0.93, 0, 0, 0, -0.28);

    const tailCoreGeo = makeExtrudedPanel([
        [-0.86, 0.99],
        [-0.82, 1.02],
        [-0.46, 0.87],
        [-0.36, 0.76],
        [-0.48, 0.74],
        [-0.78, 0.90]
    ], 0.18, 0.022);
    mk(bodyGrp, tailCoreGeo, primaryMat, 0, 0, 0);

    const tailSideCreamGeo = makeExtrudedPanel([
        [-0.78, 0.95],
        [-0.46, 0.83],
        [-0.40, 0.77],
        [-0.50, 0.76],
        [-0.74, 0.90]
    ], 0.032, 0.008);
    for (const s of [-1, 1]) {
        mk(bodyGrp, tailSideCreamGeo, secondaryMat, 0, 0, s * 0.105, 0, s * 0.10, 0);
    }
    mk(bodyGrp, new THREE.BoxGeometry(0.05, 0.045, 0.16), tailLightMat, -0.855, 0.975, 0, 0, 0, -0.35);

    const upperFairingGeo = makeExtrudedPanel([
        [0.18, 0.70],
        [0.52, 0.79],
        [0.98, 0.84],
        [1.06, 0.76],
        [0.86, 0.66],
        [0.44, 0.66]
    ], 0.036, 0.010);

    const creamFairingGeo = makeExtrudedPanel([
        [0.14, 0.64],
        [0.46, 0.74],
        [0.92, 0.74],
        [0.74, 0.50],
        [0.56, 0.36],
        [0.34, 0.38],
        [0.24, 0.52]
    ], 0.042, 0.012);

    const bellySideGeo = makeExtrudedPanel([
        [0.16, 0.31],
        [0.58, 0.31],
        [0.76, 0.44],
        [0.64, 0.49],
        [0.34, 0.40],
        [0.18, 0.38]
    ], 0.040, 0.010);

    const ventCutoutGeo = makeExtrudedPanel([
        [0.40, 0.62],
        [0.60, 0.64],
        [0.52, 0.48],
        [0.36, 0.52]
    ], 0.025, 0.005);

    for (const s of [-1, 1]) {
        mk(bodyGrp, upperFairingGeo, primaryMat, 0, 0, s * 0.215, s * 0.08, s * -0.14, 0);
        mk(bodyGrp, creamFairingGeo, secondaryMat, 0, 0, s * 0.228, s * -0.05, s * -0.11, 0);
        mk(bodyGrp, ventCutoutGeo, ventMat, 0, 0, s * 0.248, s * -0.05, s * -0.11, 0);
        mk(bodyGrp, new THREE.BoxGeometry(0.34, 0.032, 0.016), primaryMat, 0.62, 0.70, s * 0.252, 0, s * -0.12, -0.12);
        mk(bodyGrp, bellySideGeo, primaryMat, 0, 0, s * 0.215, s * -0.12, s * -0.09, 0);
    }
    mk(bodyGrp, new THREE.BoxGeometry(0.54, 0.10, 0.32), primaryMat, 0.44, 0.32, 0, 0, 0, 0.14);

    const noseCoreGeo = makeExtrudedPanel([
        [0.64, 0.74],
        [0.86, 0.94],
        [1.06, 0.88],
        [1.14, 0.78],
        [1.00, 0.69],
        [0.72, 0.68]
    ], 0.30, 0.026);
    mk(bodyGrp, noseCoreGeo, primaryMat, 0, 0, 0);
    mk(bodyGrp, new THREE.BoxGeometry(0.10, 0.11, 0.09), ventMat, 1.11, 0.78, 0, 0, 0, -0.25);

    for (const s of [-1, 1]) {
        mk(bodyGrp, new THREE.BoxGeometry(0.16, 0.048, 0.13), headLightMat, 1.04, 0.82, s * 0.115, s * 0.14, s * -0.34, -0.34);
        mk(bodyGrp, new THREE.BoxGeometry(0.30, 0.040, 0.034), secondaryMat, 0.87, 0.955, s * 0.142, s * 0.08, s * -0.10, -0.64);
    }

    const screenMesh = new THREE.Mesh(makeBubbleWindshieldGeometry(), windshieldMat);
    bodyGrp.add(screenMesh);

    mk(bodyGrp, new THREE.BoxGeometry(0.10, 0.08, 0.18), frameMat, 0.76, 0.92, 0, 0, 0, -0.55);
    mk(bodyGrp, new THREE.BoxGeometry(0.015, 0.058, 0.145), dashGlowMat, 0.71, 0.935, 0, 0, 0, -0.55);

    for (const s of [-1, 1]) {
        addStrut(bodyGrp, [0.57, 0.85, s * 0.16], [0.51, 0.82, s * 0.39], 0.015, 0.016, frameMat, 8);
        addStrut(bodyGrp, [0.525, 0.825, s * 0.28], [0.505, 0.818, s * 0.405], 0.022, 0.022, seatMat, 10);
        addStrut(bodyGrp, [0.56, 0.82, s * 0.25], [0.54, 0.81, s * 0.37], 0.007, 0.007, alloyMat, 6);
        mk(bodyGrp, new THREE.CylinderGeometry(0.022, 0.022, 0.025, 10), alloyMat, 0.502, 0.816, s * 0.415, Math.PI * 0.5, 0, 0);
    }

    const hardpoints = {
        battery: {
            pos: [0.08, 0.50, 0]
        },
        nullDrive: {
            sidePodX: -0.14,
            sidePodY: 0.22,
            sidePodZ: 0.22,
            rearHub: [-0.84, 0.33, 0],
            conduitTargets: [
                [0.39, 0.34, 0.16],
                [0.42, 0.31, 0.17]
            ],
            auraPos: [-0.22, 0.06, 0],
            auraSize: [1.95, 1.05]
        },
        shear: {
            forkTop: [0.58, 0.83, 0.145],
            forkMid: [0.73, 0.54, 0.145],
            forkBot: [0.86, 0.29, 0.145],
            pivotPos: [0.85, 0.27, 0.34],
            hasFender: true
        },
        dampener: {
            pos: [0.86, 0.31, 0],
            spanWidth: 0.28
        }
    };

    return { group, hardpoints };
}

/**
 * Commercial Delivery Frame: Kestrel "The Courier" (Safety Orange & Charcoal Cargo Variant)
 */
function buildKestrelCourierFrame(ctx) {
    const {
        primaryMat,
        secondaryMat,
        frameMat,
        alloyMat,
        seatMat,
        ventMat,
        windshieldMat,
        headLightMat,
        tailLightMat,
        dashGlowMat
    } = ctx.mats;

    const hazardMat = new THREE.MeshStandardMaterial({
        color: '#f59e0b',
        metalness: 0.12,
        roughness: 0.36
    });
    const stripeWhiteMat = new THREE.MeshStandardMaterial({
        color: '#f8fafc',
        metalness: 0.08,
        roughness: 0.32
    });

    const group = new THREE.Group();
    group.name = 'Frame_KestrelCourier';

    const frameGrp = new THREE.Group();
    group.add(frameGrp);

    const sparGeo = makeExtrudedPanel([
        [-0.26, 0.36],
        [-0.14, 0.36],
        [0.08, 0.62],
        [0.54, 0.78],
        [0.56, 0.84],
        [0.04, 0.70],
        [-0.24, 0.50]
    ], 0.048, 0.008);
    for (const s of [-1, 1]) {
        mk(frameGrp, sparGeo, frameMat, 0, 0, s * 0.175);
        addStrut(frameGrp, [-0.18, 0.56, s * 0.14], [-0.82, 0.90, s * 0.11], 0.022, 0.024, frameMat, 8);
        addStrut(frameGrp, [-0.22, 0.44, s * 0.15], [-0.66, 0.78, s * 0.12], 0.018, 0.020, frameMat, 8);
        addStrut(frameGrp, [-0.66, 0.78, s * 0.12], [-0.84, 0.88, s * 0.11], 0.016, 0.016, frameMat, 8);
    }

    addStrut(frameGrp, [0.56, 0.86, 0], [0.64, 0.68, 0], 0.042, 0.042, frameMat, 12);
    mk(frameGrp, new THREE.BoxGeometry(0.10, 0.028, 0.34), frameMat, 0.57, 0.85, 0, 0, 0, -0.36);
    mk(frameGrp, new THREE.BoxGeometry(0.09, 0.032, 0.34), frameMat, 0.63, 0.69, 0, 0, 0, -0.36);
    mk(frameGrp, new THREE.BoxGeometry(0.95, 0.22, 0.24), frameMat, 0.12, 0.46, 0);

    const swingarmGeo = makeExtrudedPanel([
        [-0.86, 0.28],
        [-0.22, 0.37],
        [-0.20, 0.48],
        [-0.50, 0.45],
        [-0.84, 0.39]
    ], 0.038, 0.007);
    for (const s of [-1, 1]) {
        mk(frameGrp, swingarmGeo, primaryMat, 0, 0, s * 0.185);
        mk(frameGrp, new THREE.CylinderGeometry(0.048, 0.048, 0.045, 14), alloyMat, -0.22, 0.42, s * 0.205, Math.PI * 0.5, 0, 0);
        mk(frameGrp, new THREE.BoxGeometry(0.32, 0.03, 0.26), frameMat, -0.45, 0.55, 0, 0, 0, 0.32);
    }

    const bodyGrp = new THREE.Group();
    group.add(bodyGrp);

    const tankSideGeo = makeExtrudedPanel([
        [-0.08, 0.72],
        [0.06, 0.92],
        [0.24, 0.98],
        [0.44, 0.93],
        [0.52, 0.82],
        [0.36, 0.74],
        [0.04, 0.70]
    ], 0.16, 0.038);
    for (const s of [-1, 1]) {
        mk(bodyGrp, tankSideGeo, secondaryMat, 0, 0, s * 0.115, s * 0.08, s * -0.06, 0);
        mk(bodyGrp, new THREE.BoxGeometry(0.24, 0.11, 0.045), primaryMat, 0.35, 0.89, s * 0.175, s * 0.18, s * -0.22, -0.24);
        for (let g = 0; g < 3; g++) {
            mk(bodyGrp, new THREE.BoxGeometry(0.016, 0.042, 0.02), ventMat, 0.29 + g * 0.032, 0.91, s * 0.198, 0, 0, -0.35);
        }
    }
    const tankSpineGeo = makeExtrudedPanel([
        [-0.06, 0.74],
        [0.08, 0.94],
        [0.26, 0.995],
        [0.45, 0.94],
        [0.54, 0.84],
        [0.05, 0.73]
    ], 0.13, 0.022);
    mk(bodyGrp, tankSpineGeo, primaryMat, 0, 0, 0);
    mk(bodyGrp, new THREE.CylinderGeometry(0.052, 0.054, 0.018, 16), alloyMat, 0.25, 1.008, 0, 0, 0, -0.05);
    mk(bodyGrp, new THREE.CylinderGeometry(0.034, 0.034, 0.022, 14), frameMat, 0.25, 1.010, 0, 0, 0, -0.05);

    mk(bodyGrp, new THREE.BoxGeometry(0.36, 0.075, 0.25), seatMat, -0.22, 0.72, 0, 0, 0, -0.08);
    mk(bodyGrp, new THREE.BoxGeometry(0.14, 0.07, 0.20), seatMat, -0.41, 0.77, 0, 0, 0, -0.42);

    const tailCoreGeo = makeExtrudedPanel([
        [-0.86, 0.93],
        [-0.82, 0.96],
        [-0.46, 0.85],
        [-0.36, 0.76],
        [-0.48, 0.74],
        [-0.78, 0.86]
    ], 0.20, 0.022);
    mk(bodyGrp, tailCoreGeo, primaryMat, 0, 0, 0);

    const tailSideOrangeGeo = makeExtrudedPanel([
        [-0.78, 0.92],
        [-0.46, 0.83],
        [-0.40, 0.77],
        [-0.50, 0.76],
        [-0.74, 0.88]
    ], 0.032, 0.008);
    for (const s of [-1, 1]) {
        mk(bodyGrp, tailSideOrangeGeo, secondaryMat, 0, 0, s * 0.112, 0, s * 0.08, 0);
    }
    mk(bodyGrp, new THREE.BoxGeometry(0.05, 0.055, 0.16), tailLightMat, -0.855, 0.935, 0, 0, 0, -0.28);

    const cargoGrp = new THREE.Group();
    group.add(cargoGrp);

    mk(cargoGrp, new THREE.BoxGeometry(0.36, 0.032, 0.28), frameMat, -0.64, 0.925, 0, 0, 0, -0.08);
    mk(cargoGrp, new THREE.BoxGeometry(0.33, 0.145, 0.27), secondaryMat, -0.65, 1.015, 0, 0, 0, -0.06);
    mk(cargoGrp, new THREE.BoxGeometry(0.345, 0.052, 0.285), primaryMat, -0.655, 1.095, 0, 0, 0, -0.06);
    for (const rz of [-0.08, 0, 0.08]) {
        mk(cargoGrp, new THREE.BoxGeometry(0.28, 0.016, 0.022), frameMat, -0.655, 1.125, rz, 0, 0, -0.06);
    }
    for (const lz of [-0.075, 0.075]) {
        mk(cargoGrp, new THREE.BoxGeometry(0.022, 0.052, 0.028), alloyMat, -0.822, 1.045, lz, 0, 0, -0.06);
        mk(cargoGrp, new THREE.BoxGeometry(0.022, 0.052, 0.028), alloyMat, -0.482, 1.025, lz, 0, 0, -0.06);
    }
    for (const cx of [-0.155, 0.155]) {
        for (const cz of [-0.128, 0.128]) {
            mk(cargoGrp, new THREE.BoxGeometry(0.038, 0.165, 0.034), frameMat, -0.65 + cx, 1.02, cz, 0, 0, -0.06);
        }
    }
    for (const s of [-1, 1]) {
        mk(cargoGrp, new THREE.BoxGeometry(0.20, 0.022, 0.010), stripeWhiteMat, -0.65, 1.015, s * 0.138, 0, 0, -0.06);
    }

    for (const s of [-1, 1]) {
        addStrut(cargoGrp, [-0.56, 0.80, s * 0.12], [-0.58, 0.72, s * 0.20], 0.012, 0.012, frameMat, 6);
        addStrut(cargoGrp, [-0.76, 0.86, s * 0.11], [-0.76, 0.76, s * 0.20], 0.012, 0.012, frameMat, 6);

        const pGrp = new THREE.Group();
        pGrp.position.set(-0.67, 0.72, s * 0.245);
        pGrp.rotation.set(s * -0.06, 0, -0.14);
        cargoGrp.add(pGrp);

        mk(pGrp, new THREE.BoxGeometry(0.34, 0.20, 0.115), secondaryMat, 0, 0, 0);
        mk(pGrp, new THREE.BoxGeometry(0.352, 0.044, 0.124), primaryMat, 0, 0.112, 0);
        mk(pGrp, new THREE.BoxGeometry(0.348, 0.028, 0.122), frameMat, 0, -0.095, 0);
        mk(pGrp, new THREE.BoxGeometry(0.024, 0.048, 0.018), alloyMat, -0.09, 0.075, s * 0.062);
        mk(pGrp, new THREE.BoxGeometry(0.024, 0.048, 0.018), alloyMat, 0.09, 0.075, s * 0.062);
        mk(pGrp, new THREE.BoxGeometry(0.028, 0.19, 0.122), frameMat, -0.162, 0, 0);
        mk(pGrp, new THREE.BoxGeometry(0.028, 0.19, 0.122), frameMat, 0.162, 0, 0);
        mk(pGrp, new THREE.BoxGeometry(0.16, 0.020, 0.008), stripeWhiteMat, 0, -0.01, s * 0.060);
    }

    const upperFairingGeo = makeExtrudedPanel([
        [0.18, 0.70],
        [0.52, 0.79],
        [0.98, 0.84],
        [1.06, 0.76],
        [0.86, 0.66],
        [0.44, 0.66]
    ], 0.036, 0.010);

    const orangeFairingGeo = makeExtrudedPanel([
        [0.14, 0.64],
        [0.46, 0.74],
        [0.92, 0.74],
        [0.74, 0.50],
        [0.56, 0.36],
        [0.34, 0.38],
        [0.24, 0.52]
    ], 0.042, 0.012);

    const bellySideGeo = makeExtrudedPanel([
        [0.16, 0.31],
        [0.58, 0.31],
        [0.76, 0.44],
        [0.64, 0.49],
        [0.34, 0.40],
        [0.18, 0.38]
    ], 0.040, 0.010);

    const ventCutoutGeo = makeExtrudedPanel([
        [0.40, 0.62],
        [0.60, 0.64],
        [0.52, 0.48],
        [0.36, 0.52]
    ], 0.025, 0.005);

    for (const s of [-1, 1]) {
        mk(bodyGrp, upperFairingGeo, primaryMat, 0, 0, s * 0.215, s * 0.08, s * -0.14, 0);
        mk(bodyGrp, orangeFairingGeo, secondaryMat, 0, 0, s * 0.228, s * -0.05, s * -0.11, 0);
        mk(bodyGrp, ventCutoutGeo, ventMat, 0, 0, s * 0.248, s * -0.05, s * -0.11, 0);
        for (let st = 0; st < 3; st++) {
            mk(
                bodyGrp,
                new THREE.BoxGeometry(0.032, 0.13, 0.014),
                stripeWhiteMat,
                0.28 + st * 0.055, 0.55 + st * 0.025, s * 0.256,
                s * -0.05, s * -0.11, -0.48
            );
        }
        mk(bodyGrp, new THREE.BoxGeometry(0.34, 0.034, 0.016), primaryMat, 0.62, 0.70, s * 0.252, 0, s * -0.12, -0.12);
        mk(bodyGrp, bellySideGeo, primaryMat, 0, 0, s * 0.215, s * -0.12, s * -0.09, 0);
        for (let hz = 0; hz < 4; hz++) {
            mk(
                bodyGrp,
                new THREE.BoxGeometry(0.022, 0.046, 0.014),
                hazardMat,
                0.30 + hz * 0.062, 0.35 + hz * 0.012, s * 0.242,
                s * -0.12, s * -0.09, -0.42
            );
            mk(
                bodyGrp,
                new THREE.BoxGeometry(0.020, 0.034, 0.014),
                hazardMat,
                0.78 + hz * 0.052, 0.775 - hz * 0.014, s * 0.205,
                s * 0.08, s * -0.16, -0.45
            );
        }
    }
    mk(bodyGrp, new THREE.BoxGeometry(0.54, 0.10, 0.32), primaryMat, 0.44, 0.32, 0, 0, 0, 0.14);

    const noseCoreGeo = makeExtrudedPanel([
        [0.64, 0.74],
        [0.86, 0.94],
        [1.06, 0.88],
        [1.14, 0.78],
        [1.00, 0.69],
        [0.72, 0.68]
    ], 0.30, 0.026);
    mk(bodyGrp, noseCoreGeo, primaryMat, 0, 0, 0);
    mk(bodyGrp, new THREE.BoxGeometry(0.10, 0.11, 0.09), ventMat, 1.11, 0.78, 0, 0, 0, -0.25);

    for (const s of [-1, 1]) {
        mk(bodyGrp, new THREE.BoxGeometry(0.16, 0.048, 0.13), headLightMat, 1.04, 0.82, s * 0.115, s * 0.14, s * -0.34, -0.34);
        mk(bodyGrp, new THREE.BoxGeometry(0.32, 0.046, 0.038), secondaryMat, 0.87, 0.955, s * 0.142, s * 0.08, s * -0.10, -0.64);
    }

    const screenMesh = new THREE.Mesh(makeBubbleWindshieldGeometry(), windshieldMat);
    bodyGrp.add(screenMesh);

    mk(bodyGrp, new THREE.BoxGeometry(0.10, 0.08, 0.18), frameMat, 0.76, 0.92, 0, 0, 0, -0.55);
    mk(bodyGrp, new THREE.BoxGeometry(0.015, 0.058, 0.145), dashGlowMat, 0.71, 0.935, 0, 0, 0, -0.55);

    for (const s of [-1, 1]) {
        addStrut(bodyGrp, [0.57, 0.85, s * 0.16], [0.51, 0.82, s * 0.39], 0.015, 0.016, frameMat, 8);
        addStrut(bodyGrp, [0.525, 0.825, s * 0.28], [0.505, 0.818, s * 0.405], 0.022, 0.022, seatMat, 10);
        addStrut(bodyGrp, [0.56, 0.82, s * 0.25], [0.54, 0.81, s * 0.37], 0.007, 0.007, alloyMat, 6);
        mk(bodyGrp, new THREE.CylinderGeometry(0.022, 0.022, 0.025, 10), alloyMat, 0.502, 0.816, s * 0.415, Math.PI * 0.5, 0, 0);
    }

    const hardpoints = {
        battery: {
            pos: [0.08, 0.50, 0]
        },
        nullDrive: {
            sidePodX: -0.14,
            sidePodY: 0.22,
            sidePodZ: 0.22,
            rearHub: [-0.84, 0.33, 0],
            conduitTargets: [
                [0.39, 0.34, 0.16],
                [0.42, 0.31, 0.17]
            ],
            auraPos: [-0.22, 0.06, 0],
            auraSize: [1.95, 1.05]
        },
        shear: {
            forkTop: [0.58, 0.83, 0.145],
            forkMid: [0.73, 0.54, 0.145],
            forkBot: [0.86, 0.29, 0.145],
            pivotPos: [0.85, 0.27, 0.34],
            hasFender: true
        },
        dampener: {
            pos: [0.86, 0.31, 0],
            spanWidth: 0.28
        }
    };

    return { group, hardpoints };
}

const FRAME_MODELS = new Map();
FRAME_MODELS.set('fr_viceroy_hobbyist', buildViceroyHobbyistFrame);
FRAME_MODELS.set('fr_kestrel_courier', buildKestrelCourierFrame);
FRAME_MODELS.set('fr_ridgeline_pathfinder', buildRidgelinePathfinderFrame);
FRAME_MODELS.set('fr_bastion_workhorse', buildBastionWorkhorseFrame);
FRAME_MODELS.set('fr_aurelia_envoy', buildAureliaEnvoyFrame);
FRAME_MODELS.set('fr_velox_redline', buildVeloxRedlineFrame);
FRAME_MODELS.set('fr_meridian_monarch', buildMeridianMonarchFrame);
FRAME_MODELS.set('fr_verona_zenith', buildVeronaZenithFrame);

export function registerFrameModel(frameId, builderFn) {
    if (frameId && typeof builderFn === 'function') {
        FRAME_MODELS.set(frameId, builderFn);
    }
}

export function buildFrameModel(frameId, ctx) {
    const fn = FRAME_MODELS.get(frameId) || buildViceroyHobbyistFrame;
    return fn(ctx);
}