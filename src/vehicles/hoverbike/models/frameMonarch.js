/**
 * Top-Tier Grand-Touring Cruiser Frame 3D Model: Meridian Grand — "The Monarch"
 *
 * Sculpted to match the Navy & Silver High-End Cruiser Concept Sheet:
 *  - Long, low-slung grand-touring cruiser silhouette with deep Metallic Navy bodywork
 *  - Swept Brushed-Silver perimeter boomerang frame arch framing the exposed liquid-cooled
 *    solid-state EV Battery Vault and its high-voltage orange power cables
 *  - Sculpted wide cruiser nose cowl, slanted white/cyan LED headlights, silver V-crest &
 *    curved transparent cruiser touring windscreen
 *  - Swept-back wide cruiser handlebars, flush avionics cockpit & glowing cyan top charge ring
 *  - Plush quilted chestnut-brown leather cruiser saddle with stepped passenger backrest
 *    (sissy-bar cushion on twin brushed-silver stays)
 *  - Low-slung integrated Navy hard touring saddlebags with silver side trim & slim red taillights
 */

import * as THREE from 'three';
import { mk, makeExtrudedPanel, addStrut } from './helpers.js';

/**
 * Forward-facing wide cruiser touring windscreen built directly in bike local space
 * (+X = forward, +Y = up, +Z = right) so curvature and transparency stay exact.
 */
function makeCruiserWindshieldGeometry() {
    const segU = 16;
    const segV = 12;
    const pos = [];
    const uvs = [];
    const idx = [];

    for (let iv = 0; iv <= segV; iv++) {
        const vRaw = iv / segV;
        for (let iu = 0; iu <= segU; iu++) {
            const u = (iu / segU) * 2 - 1;
            const u2 = u * u;
            const v = vRaw * (1 - 0.12 * u2);

            const halfW = 0.168 * (1 - 0.18 * v);
            const z = u * halfW;

            const xBase = 1.07 - 0.062 * u2;
            const xTop = 0.72 - 0.034 * u2;
            const x = xBase + (xTop - xBase) * v + 0.024 * Math.sin(v * Math.PI) * (1 - u2);

            const yBase = 0.84 + 0.015 * (1 - u2);
            const yTop = 1.155 + 0.032 * (1 - u2);
            const domeArch = 0.036 * Math.sin(v * Math.PI) * (1 - 0.58 * u2);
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
 * Build the Meridian Grand — "The Monarch" Navy & Silver High-End Cruiser Frame & Hardpoints.
 */
export function buildMeridianMonarchFrame(ctx) {
    const {
        primaryMat,      // Deep Metallic Navy (#243c5a)
        secondaryMat,    // Brushed Liquid Silver (#c9d3de)
        frameMat,        // Anodized Dark Slate (#1b2430)
        alloyMat,        // Machined Satin Alloy (#9aa6b5)
        seatMat,         // Dark handlebar grip / console trim
        ventMat,         // Deep recessed intake dark
        windshieldMat,
        casimirRingMat,  // Glowing Electric Cyan (#38f2ff)
        headLightMat,
        tailLightMat,
        dashGlowMat
    } = ctx.mats;

    // Rich quilted chestnut saddle leather matching the cruiser concept art
    const chestnutLeatherMat = new THREE.MeshStandardMaterial({
        color: '#8e5e3c',
        metalness: 0.06,
        roughness: 0.68
    });
    const leatherQuiltMat = new THREE.MeshStandardMaterial({
        color: '#71472c',
        metalness: 0.05,
        roughness: 0.74
    });

    const group = new THREE.Group();
    group.name = 'Frame_MeridianMonarch';

    /* 1. Long Low-Slung Cruiser Spine, Brushed-Silver Boomerang Arch & Forward Floorboards */
    const frameGrp = new THREE.Group();
    group.add(frameGrp);

    // Low stretched structural keel spine & raked cruiser steering head
    mk(frameGrp, new THREE.BoxGeometry(1.24, 0.18, 0.28), frameMat, 0.04, 0.36, 0);
    addStrut(frameGrp, [0.64, 0.85, 0], [0.76, 0.65, 0], 0.046, 0.046, frameMat, 12);
    mk(frameGrp, new THREE.BoxGeometry(0.11, 0.032, 0.36), secondaryMat, 0.65, 0.84, 0, 0, 0, -0.42);
    mk(frameGrp, new THREE.BoxGeometry(0.11, 0.034, 0.36), secondaryMat, 0.74, 0.66, 0, 0, 0, -0.42);

    // Signature Swept Brushed-Silver Boomerang Perimeter Frame Arch framing the Battery Vault!
    const archGeo = makeExtrudedPanel([
        [-0.44, 0.44],
        [-0.22, 0.64],
        [0.36, 0.68],
        [0.48, 0.56],
        [0.42, 0.50],
        [0.32, 0.61],
        [-0.18, 0.57],
        [-0.36, 0.42]
    ], 0.038, 0.010);

    const lowerCradleGeo = makeExtrudedPanel([
        [-0.38, 0.36],
        [0.42, 0.34],
        [0.54, 0.44],
        [0.48, 0.48],
        [0.38, 0.40],
        [-0.32, 0.42]
    ], 0.034, 0.008);

    for (const s of [-1, 1]) {
        mk(frameGrp, archGeo, secondaryMat, 0, 0, s * 0.225);
        mk(frameGrp, lowerCradleGeo, alloyMat, 0, 0, s * 0.215);

        // Sleek brushed-silver cruiser rider floorboards tucked right beneath the battery vault
        mk(frameGrp, new THREE.BoxGeometry(0.46, 0.030, 0.13), secondaryMat, 0.10, 0.295, s * 0.275);
        mk(frameGrp, new THREE.BoxGeometry(0.42, 0.016, 0.095), seatMat, 0.10, 0.314, s * 0.275);

        // Long rear subframe rails carrying the cruiser saddle, passenger backrest & hard bags
        addStrut(frameGrp, [-0.26, 0.56, s * 0.17], [-0.94, 0.68, s * 0.15], 0.020, 0.022, frameMat, 8);
        addStrut(frameGrp, [-0.32, 0.42, s * 0.18], [-0.88, 0.46, s * 0.17], 0.018, 0.020, frameMat, 8);
    }

    /* 2. Sweeping Navy Cruiser Tank, Sculpted Side Cowls & Front Nose Fairing */
    const bodyGrp = new THREE.Group();
    group.add(bodyGrp);

    // Long teardrop sweeping Navy cruiser tank flowing seamlessly into the low saddle
    const tankSideGeo = makeExtrudedPanel([
        [-0.14, 0.64],
        [0.08, 0.84],
        [0.32, 0.90],
        [0.56, 0.88],
        [0.68, 0.76],
        [0.44, 0.68],
        [-0.02, 0.62]
    ], 0.19, 0.044);

    for (const s of [-1, 1]) {
        mk(bodyGrp, tankSideGeo, primaryMat, 0, 0, s * 0.118, s * 0.05, s * -0.05, 0);
        // Swept brushed-silver upper shoulder pinstripe along the tank & fairing crest!
        mk(bodyGrp, new THREE.BoxGeometry(0.56, 0.020, 0.018), secondaryMat, 0.36, 0.865, s * 0.214, s * 0.06, s * -0.10, -0.08);
    }

    const tankSpineGeo = makeExtrudedPanel([
        [-0.12, 0.66],
        [0.10, 0.86],
        [0.34, 0.915],
        [0.58, 0.89],
        [0.68, 0.78],
        [0.00, 0.64]
    ], 0.155, 0.024);
    mk(bodyGrp, tankSpineGeo, primaryMat, 0, 0, 0);

    // Signature Top-View Glowing Cyan Flush Inductive Charging Interface Ring on the tank!
    mk(bodyGrp, new THREE.CylinderGeometry(0.068, 0.072, 0.016, 22), frameMat, 0.34, 0.922, 0, 0, 0, -0.02);
    mk(bodyGrp, new THREE.TorusGeometry(0.052, 0.008, 8, 22), casimirRingMat, 0.34, 0.931, 0, Math.PI * 0.5, 0, 0);

    // Sweeping Full-Width Navy Cruiser Side Shrouds + Lower Chin Scoop wrapping the nose
    const upperCowlGeo = makeExtrudedPanel([
        [0.24, 0.66],
        [0.58, 0.78],
        [1.04, 0.82],
        [1.14, 0.72],
        [0.88, 0.60],
        [0.44, 0.58]
    ], 0.048, 0.016);

    const frontLegScoopGeo = makeExtrudedPanel([
        [0.38, 0.32],
        [0.64, 0.34],
        [0.82, 0.62],
        [0.62, 0.68],
        [0.44, 0.50]
    ], 0.046, 0.014);

    const bellyKeelSideGeo = makeExtrudedPanel([
        [-0.36, 0.21],
        [0.52, 0.21],
        [0.66, 0.32],
        [0.46, 0.36],
        [-0.28, 0.34]
    ], 0.044, 0.012);

    for (const s of [-1, 1]) {
        mk(bodyGrp, upperCowlGeo, primaryMat, 0, 0, s * 0.238, s * 0.06, s * -0.14, 0);
        mk(bodyGrp, frontLegScoopGeo, primaryMat, 0, 0, s * 0.232, s * -0.06, s * -0.10, 0);
        // Brushed-silver vertical intake accent trim on the front leg scoop
        mk(bodyGrp, new THREE.BoxGeometry(0.028, 0.24, 0.018), secondaryMat, 0.56, 0.48, s * 0.258, s * -0.06, s * -0.10, -0.44);
        mk(bodyGrp, bellyKeelSideGeo, primaryMat, 0, 0, s * 0.212, s * -0.10, s * -0.04, 0);
    }
    // Deep Navy sculpted underbelly fairing pan
    mk(bodyGrp, new THREE.BoxGeometry(0.96, 0.08, 0.36), primaryMat, 0.08, 0.22, 0, 0, 0, 0.02);

    // Wide Grand-Cruiser Nose Cowl, Silver V-Crest, Recessed Radiator Grille & Slanted LED Eyes
    const noseCoreGeo = makeExtrudedPanel([
        [0.68, 0.68],
        [0.92, 0.90],
        [1.12, 0.84],
        [1.20, 0.73],
        [1.04, 0.64],
        [0.74, 0.63]
    ], 0.36, 0.030);
    mk(bodyGrp, noseCoreGeo, primaryMat, 0, 0, 0);
    mk(bodyGrp, new THREE.BoxGeometry(0.12, 0.22, 0.22), ventMat, 0.72, 0.45, 0, 0, 0, 0.22);

    for (const s of [-1, 1]) {
        // Sharp swept twin white/cyan cruiser headlights
        mk(bodyGrp, new THREE.BoxGeometry(0.19, 0.046, 0.148), headLightMat, 1.09, 0.785, s * 0.132, s * 0.14, s * -0.34, -0.30);
        mk(bodyGrp, new THREE.BoxGeometry(0.17, 0.018, 0.138), casimirRingMat, 1.09, 0.760, s * 0.135, s * 0.14, s * -0.34, -0.30);
        // Swept brushed-silver brow V-trim framing the touring windscreen
        mk(bodyGrp, new THREE.BoxGeometry(0.32, 0.036, 0.032), secondaryMat, 0.91, 0.915, s * 0.155, s * 0.08, s * -0.10, -0.58);
    }

    // Forward-Facing Transparent Cruiser Touring Windscreen
    const screenMesh = new THREE.Mesh(makeCruiserWindshieldGeometry(), windshieldMat);
    bodyGrp.add(screenMesh);

    // Flush Avionics Cockpit & Wide Swept-Back Cruiser Handlebars
    mk(bodyGrp, new THREE.BoxGeometry(0.10, 0.085, 0.24), frameMat, 0.80, 0.91, 0, 0, 0, -0.50);
    mk(bodyGrp, new THREE.BoxGeometry(0.016, 0.064, 0.205), dashGlowMat, 0.755, 0.922, 0, 0, 0, -0.50);

    for (const s of [-1, 1]) {
        addStrut(bodyGrp, [0.65, 0.84, s * 0.11], [0.58, 0.91, s * 0.15], 0.018, 0.020, secondaryMat, 8);
        addStrut(bodyGrp, [0.58, 0.91, s * 0.15], [0.46, 0.92, s * 0.42], 0.016, 0.017, frameMat, 8);
        addStrut(bodyGrp, [0.50, 0.918, s * 0.28], [0.46, 0.92, s * 0.425], 0.024, 0.024, seatMat, 10);
        addStrut(bodyGrp, [0.54, 0.905, s * 0.27], [0.50, 0.905, s * 0.39], 0.008, 0.008, secondaryMat, 6);
        mk(bodyGrp, new THREE.CylinderGeometry(0.024, 0.024, 0.028, 12), secondaryMat, 0.456, 0.920, s * 0.436, Math.PI * 0.5, 0, 0);
    }

    /* 3. Quilted Chestnut Leather Cruiser Saddle & Iconic Passenger Backrest Cushion */
    // Deep low-slung quilted rider bucket
    mk(bodyGrp, new THREE.BoxGeometry(0.40, 0.095, 0.32), chestnutLeatherMat, -0.26, 0.625, 0, 0, 0, -0.06);
    mk(bodyGrp, new THREE.BoxGeometry(0.32, 0.024, 0.25), leatherQuiltMat, -0.25, 0.672, 0, 0, 0, -0.06);
    // Sculpted rider lumbar step bolster
    mk(bodyGrp, new THREE.BoxGeometry(0.16, 0.13, 0.28), chestnutLeatherMat, -0.47, 0.695, 0, 0, 0, -0.34);
    // Plush stepped passenger pillion cushion
    mk(bodyGrp, new THREE.BoxGeometry(0.30, 0.088, 0.27), chestnutLeatherMat, -0.66, 0.745, 0, 0, 0, -0.04);
    mk(bodyGrp, new THREE.BoxGeometry(0.24, 0.022, 0.21), leatherQuiltMat, -0.66, 0.788, 0, 0, 0, -0.04);

    // Signature Cruiser Upright Passenger Backrest (Sissy-Bar Cushion on Brushed-Silver Stays!)
    for (const s of [-1, 1]) {
        addStrut(bodyGrp, [-0.74, 0.72, s * 0.125], [-0.82, 0.90, s * 0.11], 0.014, 0.015, secondaryMat, 8);
    }
    mk(bodyGrp, new THREE.BoxGeometry(0.088, 0.185, 0.23), chestnutLeatherMat, -0.825, 0.925, 0, 0, 0, -0.14);
    mk(bodyGrp, new THREE.BoxGeometry(0.036, 0.195, 0.242), secondaryMat, -0.858, 0.928, 0, 0, 0, -0.14);

    /* 4. Sculpted Navy Tail Deck & Integrated Long Cruiser Hard Touring Saddlebags */
    const tailCoreGeo = makeExtrudedPanel([
        [-1.02, 0.56],
        [-0.96, 0.70],
        [-0.56, 0.75],
        [-0.44, 0.60],
        [-0.56, 0.48],
        [-0.96, 0.48]
    ], 0.28, 0.028);
    mk(bodyGrp, tailCoreGeo, primaryMat, 0, 0, 0);

    // Long low-slung integrated Navy hard cruiser saddlebags hugging both sides of the tail!
    const bagGeo = makeExtrudedPanel([
        [-0.32, -0.11],
        [0.24, -0.11],
        [0.34, 0.02],
        [0.22, 0.12],
        [-0.24, 0.11],
        [-0.36, -0.01]
    ], 0.145, 0.036);

    for (const s of [-1, 1]) {
        const bagGrp = new THREE.Group();
        bagGrp.position.set(-0.74, 0.56, s * 0.285);
        bagGrp.rotation.set(s * -0.05, s * 0.05, -0.04);
        bodyGrp.add(bagGrp);

        mk(bagGrp, bagGeo, primaryMat, 0, 0, 0);
        // Sleek brushed-silver horizontal cruiser trim strip along the saddlebag flank
        mk(bagGrp, new THREE.BoxGeometry(0.46, 0.020, 0.020), secondaryMat, -0.02, 0.045, s * 0.092);
        mk(bagGrp, new THREE.BoxGeometry(0.42, 0.014, 0.155), frameMat, -0.02, 0.105, 0);
        // Slim ruby-red LED taillight slit integrated flush into the rear shoulder of each bag!
        mk(bagGrp, new THREE.BoxGeometry(0.042, 0.030, 0.13), tailLightMat, -0.345, 0.055, s * -0.01, 0, 0, -0.18);
    }

    // Hardpoints tailored to the Monarch's stretched grand-touring cruiser stance
    const hardpoints = {
        battery: {
            pos: [0.06, 0.49, 0]
        },
        nullDrive: {
            rearNozzle: [-1.02, 0.34, 0],
            rearHub: [-1.00, 0.34, 0],
            sidePodX: -0.52,
            sidePodY: 0.32,
            sidePodZ: 0.22,
            conduitTargets: [
                [0.40, 0.34, 0.17],
                [0.44, 0.30, 0.18]
            ],
            auraPos: [-0.20, 0.06, 0],
            auraSize: [2.42, 1.24]
        },
        shear: {
            forkTop: [0.65, 0.83, 0.158],
            forkMid: [0.82, 0.52, 0.158],
            forkBot: [0.97, 0.26, 0.158],
            pivotPos: [0.96, 0.24, 0.345],
            hasFender: true
        },
        dampener: {
            pos: [0.97, 0.29, 0],
            spanWidth: 0.31
        }
    };

    return { group, hardpoints };
}