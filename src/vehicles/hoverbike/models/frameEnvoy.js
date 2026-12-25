/**
 * Mid-Tier Executive Luxury Commuter Frame 3D Model: Aurelia Motors — "The Envoy"
 *
 * Sculpted to match the Pearl White & Cyan Executive Luxury Commuter Concept Sheet:
 *  - Seamless Pearl White full-enclosed aerodynamic touring fairings with Champagne Gold pinstripes
 *  - Glowing Electric Cyan shoulder accents, vertical fairing intake slots & lower belly light strips
 *  - Sleek low-profile nose with twin slanted white/cyan LED headlights & curved transparent windscreen
 *  - Minimalist curved glass digital HUD cockpit, low-profile bars & sculpted stalked wing mirrors
 *  - Ergonomic warm Tan Leather stepped luxury saddle with raised quilted bolster & cream stitching
 *  - Smooth tapered Pearl White tail cowl with wrap-around red LED taillight & flush aesthetic aero pods
 */

import * as THREE from 'three';
import { mk, makeExtrudedPanel, addStrut } from './helpers.js';

/**
 * Forward-facing sleek double-bubble executive touring windscreen built directly in
 * bike local space (+X = forward, +Y = up, +Z = right).
 */
function makeEnvoyWindshieldGeometry() {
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
            const v = vRaw * (1 - 0.14 * u2);

            const halfW = 0.156 * (1 - 0.19 * v);
            const z = u * halfW;

            const xBase = 1.04 - 0.058 * u2;
            const xTop = 0.67 - 0.032 * u2;
            const x = xBase + (xTop - xBase) * v + 0.025 * Math.sin(v * Math.PI) * (1 - u2);

            const yBase = 0.88 + 0.016 * (1 - u2);
            const yTop = 1.175 + 0.036 * (1 - u2);
            const domeArch = 0.044 * Math.sin(v * Math.PI) * (1 - 0.62 * u2);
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
 * Build the Aurelia Motors — "The Envoy" Pearl White & Cyan Luxury Commuter Frame & Hardpoints.
 */
export function buildAureliaEnvoyFrame(ctx) {
    const {
        primaryMat,      // Satin Pearl White (#f1f5f9)
        secondaryMat,    // Champagne Gold / Warm Silver trim (#c9b38c)
        frameMat,        // Anodized Graphite (#333b46)
        alloyMat,        // Brushed Silver Alloy (#9aa4b0)
        seatMat,         // Dark grip / dash accent
        ventMat,         // Deep recessed intake dark
        windshieldMat,
        casimirRingMat,  // Glowing Electric Cyan (#22d3ee)
        headLightMat,
        tailLightMat,
        dashGlowMat
    } = ctx.mats;

    // Warm hand-stitched tan leather for the signature executive commuter saddle
    const leatherMat = new THREE.MeshStandardMaterial({
        color: '#b88b58',
        metalness: 0.06,
        roughness: 0.72
    });
    const stitchMat = new THREE.MeshStandardMaterial({
        color: '#efe2cb',
        metalness: 0.05,
        roughness: 0.65
    });
    const cyanPaintMat = new THREE.MeshStandardMaterial({
        color: '#18b8d6',
        emissive: '#0891b2',
        emissiveIntensity: 0.35,
        metalness: 0.38,
        roughness: 0.24
    });

    const group = new THREE.Group();
    group.name = 'Frame_AureliaEnvoy';

    /* 1. Sculpted Alloy Chassis, Triple Clamps & Sleek Rear Swingarm */
    const frameGrp = new THREE.Group();
    group.add(frameGrp);

    mk(frameGrp, new THREE.BoxGeometry(0.96, 0.22, 0.24), frameMat, 0.10, 0.47, 0);
    addStrut(frameGrp, [0.57, 0.87, 0], [0.66, 0.68, 0], 0.042, 0.042, frameMat, 12);
    mk(frameGrp, new THREE.BoxGeometry(0.10, 0.028, 0.34), alloyMat, 0.58, 0.86, 0, 0, 0, -0.35);
    mk(frameGrp, new THREE.BoxGeometry(0.09, 0.030, 0.34), alloyMat, 0.64, 0.70, 0, 0, 0, -0.35);

    const sparGeo = makeExtrudedPanel([
        [-0.26, 0.38],
        [-0.12, 0.38],
        [0.10, 0.64],
        [0.54, 0.80],
        [0.56, 0.85],
        [0.06, 0.72],
        [-0.24, 0.52]
    ], 0.042, 0.008);

    const swingarmGeo = makeExtrudedPanel([
        [-0.86, 0.29],
        [-0.22, 0.38],
        [-0.20, 0.49],
        [-0.52, 0.46],
        [-0.84, 0.40]
    ], 0.036, 0.008);

    for (const s of [-1, 1]) {
        mk(frameGrp, sparGeo, alloyMat, 0, 0, s * 0.175);
        mk(frameGrp, swingarmGeo, alloyMat, 0, 0, s * 0.182);
        // Sculpted subframe struts supporting the cantilevered luxury tail
        addStrut(frameGrp, [-0.18, 0.58, s * 0.14], [-0.74, 0.88, s * 0.10], 0.018, 0.022, alloyMat, 8);
        addStrut(frameGrp, [-0.22, 0.45, s * 0.15], [-0.56, 0.78, s * 0.11], 0.015, 0.018, frameMat, 8);
    }

    /* 2. Sculpted Pearl White Aero Bodywork, Cyan Light Blades & Champagne Gold Trim */
    const bodyGrp = new THREE.Group();
    group.add(bodyGrp);

    // Smooth Pearl White Sculpted Fuel/Electronics Tank with Champagne Gold Side Emblem
    const tankSideGeo = makeExtrudedPanel([
        [-0.08, 0.73],
        [0.06, 0.93],
        [0.25, 1.00],
        [0.45, 0.95],
        [0.54, 0.83],
        [0.36, 0.74],
        [0.04, 0.71]
    ], 0.175, 0.042);

    for (const s of [-1, 1]) {
        mk(bodyGrp, tankSideGeo, primaryMat, 0, 0, s * 0.115, s * 0.06, s * -0.05, 0);
        // Subtle champagne-gold luxury badge trim on tank flank
        mk(bodyGrp, new THREE.BoxGeometry(0.14, 0.018, 0.012), secondaryMat, 0.30, 0.915, s * 0.214, 0, s * -0.08, -0.10);
    }
    const tankSpineGeo = makeExtrudedPanel([
        [-0.06, 0.75],
        [0.08, 0.95],
        [0.26, 1.015],
        [0.46, 0.96],
        [0.55, 0.85],
        [0.05, 0.74]
    ], 0.14, 0.024);
    mk(bodyGrp, tankSpineGeo, primaryMat, 0, 0, 0);
    // Flush silver charge port ring on top of tank
    mk(bodyGrp, new THREE.CylinderGeometry(0.050, 0.052, 0.016, 18), alloyMat, 0.26, 1.024, 0, 0, 0, -0.04);
    mk(bodyGrp, new THREE.TorusGeometry(0.036, 0.005, 8, 18), casimirRingMat, 0.26, 1.032, 0, Math.PI * 0.5, 0, 0);

    // Sweeping Full-Enclosed Pearl White Side Fairings (matches Side & 3/4 Views!)
    const mainFairingGeo = makeExtrudedPanel([
        [0.14, 0.36],
        [0.48, 0.30],
        [0.82, 0.54],
        [0.98, 0.78],
        [0.62, 0.78],
        [0.22, 0.62],
        [0.10, 0.48]
    ], 0.046, 0.016);

    const upperShoulderCyanGeo = makeExtrudedPanel([
        [0.04, 0.58],
        [0.46, 0.79],
        [0.66, 0.82],
        [0.62, 0.75],
        [0.12, 0.53]
    ], 0.036, 0.008);

    const bellyCowlGeo = makeExtrudedPanel([
        [0.02, 0.25],
        [0.54, 0.24],
        [0.68, 0.35],
        [0.52, 0.40],
        [0.10, 0.34]
    ], 0.044, 0.012);

    for (const s of [-1, 1]) {
        // Primary seamless Pearl White outer fairing panel
        mk(bodyGrp, mainFairingGeo, primaryMat, 0, 0, s * 0.226, s * -0.04, s * -0.10, 0);
        // Signature Electric Cyan swept shoulder blade framing the upper fairing edge!
        mk(bodyGrp, upperShoulderCyanGeo, cyanPaintMat, 0, 0, s * 0.218, s * 0.06, s * -0.12, 0);
        // Vertical glowing Electric Cyan aero intake accent slot on the mid-fairing flank
        mk(bodyGrp, new THREE.BoxGeometry(0.034, 0.20, 0.018), ventMat, 0.54, 0.60, s * 0.254, s * -0.04, s * -0.10, -0.52);
        mk(bodyGrp, new THREE.BoxGeometry(0.018, 0.175, 0.018), casimirRingMat, 0.54, 0.60, s * 0.258, s * -0.04, s * -0.10, -0.52);
        // Subtle Champagne Gold luxury pinstripe along the lower fairing sweep
        mk(bodyGrp, new THREE.BoxGeometry(0.46, 0.016, 0.016), secondaryMat, 0.42, 0.35, s * 0.252, s * -0.04, s * -0.10, -0.24);
        // Sculpted Pearl White lower chin/belly pan + glowing horizontal cyan accent strip!
        mk(bodyGrp, bellyCowlGeo, primaryMat, 0, 0, s * 0.215, s * -0.10, s * -0.08, 0);
        mk(bodyGrp, new THREE.BoxGeometry(0.38, 0.018, 0.018), casimirRingMat, 0.28, 0.275, s * 0.242, s * -0.10, s * -0.08, -0.04);
    }
    // Clean Pearl White closed under-chin keel plate
    mk(bodyGrp, new THREE.BoxGeometry(0.56, 0.08, 0.34), primaryMat, 0.34, 0.26, 0, 0, 0, 0.06);

    /* 3. Ergonomic Hand-Stitched Tan Leather Executive Saddle & Tapered Tail Cowl */
    // Contoured Rider Seat Cushion
    mk(bodyGrp, new THREE.BoxGeometry(0.36, 0.085, 0.27), leatherMat, -0.20, 0.72, 0, 0, 0, -0.06);
    mk(bodyGrp, new THREE.BoxGeometry(0.32, 0.025, 0.24), stitchMat, -0.20, 0.758, 0, 0, 0, -0.06);
    // Raised Ergonomic Sculpted Lumbar Bolster Backrest (signature feature of the Envoy!)
    mk(bodyGrp, new THREE.BoxGeometry(0.15, 0.125, 0.24), leatherMat, -0.40, 0.80, 0, 0, 0, -0.36);
    mk(bodyGrp, new THREE.BoxGeometry(0.12, 0.032, 0.21), stitchMat, -0.39, 0.858, 0, 0, 0, -0.36);
    // Flush luxury pillion/tail leather cap
    mk(bodyGrp, new THREE.BoxGeometry(0.18, 0.055, 0.20), leatherMat, -0.53, 0.885, 0, 0, 0, -0.16);

    // Tapered Pearl White Tail Cowl with Glowing Cyan Edge Accent & Wrap-Around Red Taillight
    const tailCoreGeo = makeExtrudedPanel([
        [-0.86, 0.88],
        [-0.80, 0.93],
        [-0.46, 0.87],
        [-0.36, 0.76],
        [-0.48, 0.73],
        [-0.78, 0.81]
    ], 0.22, 0.026);
    mk(bodyGrp, tailCoreGeo, primaryMat, 0, 0, 0);
    for (const s of [-1, 1]) {
        mk(bodyGrp, new THREE.BoxGeometry(0.28, 0.020, 0.018), casimirRingMat, -0.68, 0.875, s * 0.128, 0, s * 0.14, -0.18);
    }
    // Sleek recessed wrap-around ruby LED taillight
    mk(bodyGrp, new THREE.BoxGeometry(0.055, 0.048, 0.19), tailLightMat, -0.865, 0.885, 0, 0, 0, -0.26);

    /* 4. Flush Pearl White Aerodynamic Side Tail Cowls (Purely Aesthetic Touring Styling — Zero Cargo Slots) */
    const aeroPodGeo = makeExtrudedPanel([
        [-0.24, -0.09],
        [0.14, -0.10],
        [0.24, 0.02],
        [0.16, 0.11],
        [-0.16, 0.11],
        [-0.25, 0.02]
    ], 0.115, 0.034);

    for (const s of [-1, 1]) {
        addStrut(bodyGrp, [-0.54, 0.74, s * 0.13], [-0.58, 0.68, s * 0.22], 0.014, 0.014, alloyMat, 6);
        addStrut(bodyGrp, [-0.76, 0.80, s * 0.12], [-0.76, 0.72, s * 0.22], 0.014, 0.014, alloyMat, 6);

        const podGrp = new THREE.Group();
        podGrp.position.set(-0.69, 0.685, s * 0.285);
        podGrp.rotation.set(s * -0.07, s * 0.06, -0.10);
        bodyGrp.add(podGrp);

        // Smooth rounded Pearl White teardrop executive touring fairing shell
        mk(podGrp, aeroPodGeo, primaryMat, 0, 0, 0);
        // Champagne-gold luxury trim accent band along upper shoulder
        mk(podGrp, new THREE.BoxGeometry(0.32, 0.018, 0.128), secondaryMat, -0.01, 0.095, 0);
        // Brushed-silver flush side crease trim
        mk(podGrp, new THREE.BoxGeometry(0.28, 0.014, 0.016), alloyMat, 0, -0.02, s * 0.088);
    }

    /* 5. Sleek Pearl White Nose Cowl, Slanted LED Eyes, Bubble Windscreen & Wing Mirrors */
    const noseCoreGeo = makeExtrudedPanel([
        [0.64, 0.74],
        [0.86, 0.94],
        [1.06, 0.88],
        [1.15, 0.78],
        [1.01, 0.69],
        [0.72, 0.68]
    ], 0.31, 0.028);
    mk(bodyGrp, noseCoreGeo, primaryMat, 0, 0, 0);
    // Dark recessed center chin grille with glowing cyan intake lip
    mk(bodyGrp, new THREE.BoxGeometry(0.11, 0.11, 0.11), ventMat, 1.12, 0.77, 0, 0, 0, -0.25);
    mk(bodyGrp, new THREE.BoxGeometry(0.08, 0.022, 0.16), casimirRingMat, 1.07, 0.725, 0, 0, 0, -0.18);

    for (const s of [-1, 1]) {
        // Sharp slanted white/cyan LED headlights + champagne brow pinstripes
        mk(bodyGrp, new THREE.BoxGeometry(0.18, 0.042, 0.135), headLightMat, 1.05, 0.82, s * 0.118, s * 0.14, s * -0.34, -0.32);
        mk(bodyGrp, new THREE.BoxGeometry(0.16, 0.016, 0.125), casimirRingMat, 1.05, 0.798, s * 0.122, s * 0.14, s * -0.34, -0.32);
        mk(bodyGrp, new THREE.BoxGeometry(0.28, 0.020, 0.024), secondaryMat, 0.88, 0.952, s * 0.148, s * 0.08, s * -0.10, -0.62);
    }

    // Forward-Facing Transparent Executive Sport-Touring Bubble Windscreen
    const screenMesh = new THREE.Mesh(makeEnvoyWindshieldGeometry(), windshieldMat);
    bodyGrp.add(screenMesh);

    // Minimalist Wide Curved Glass Digital Cockpit Display
    mk(bodyGrp, new THREE.BoxGeometry(0.08, 0.095, 0.22), frameMat, 0.76, 0.935, 0, 0, 0, -0.52);
    mk(bodyGrp, new THREE.BoxGeometry(0.016, 0.072, 0.195), dashGlowMat, 0.72, 0.948, 0, 0, 0, -0.52);

    // Sleek Low-Profile Touring Handlebars & Iconic Stalked Aero Wing Rearview Mirrors!
    for (const s of [-1, 1]) {
        addStrut(bodyGrp, [0.58, 0.86, s * 0.15], [0.52, 0.84, s * 0.39], 0.015, 0.016, alloyMat, 8);
        addStrut(bodyGrp, [0.535, 0.845, s * 0.28], [0.515, 0.838, s * 0.405], 0.022, 0.022, seatMat, 10);
        addStrut(bodyGrp, [0.57, 0.84, s * 0.25], [0.55, 0.83, s * 0.37], 0.007, 0.007, alloyMat, 6);
        mk(bodyGrp, new THREE.CylinderGeometry(0.022, 0.022, 0.024, 10), secondaryMat, 0.512, 0.836, s * 0.415, Math.PI * 0.5, 0, 0);

        // Swept Aero Wing Mirrors rising cleanly from the upper nose shoulders!
        addStrut(bodyGrp, [0.85, 0.94, s * 0.155], [0.82, 1.07, s * 0.315], 0.011, 0.014, frameMat, 8);
        mk(bodyGrp, new THREE.BoxGeometry(0.068, 0.058, 0.135), primaryMat, 0.815, 1.08, s * 0.355, s * 0.10, s * -0.22, -0.08);
        mk(bodyGrp, new THREE.BoxGeometry(0.018, 0.044, 0.115), frameMat, 0.785, 1.078, s * 0.352, s * 0.10, s * -0.22, -0.08);
        mk(bodyGrp, new THREE.BoxGeometry(0.022, 0.012, 0.095), casimirRingMat, 0.846, 1.082, s * 0.358, s * 0.10, s * -0.22, -0.08);
    }

    // Hardpoints tailored to the Envoy's sleek executive fairing cutouts
    const hardpoints = {
        battery: {
            pos: [0.06, 0.47, 0]
        },
        nullDrive: {
            shroudPos: [-0.54, 0.33, 0.215],
            rearNozzle: [-0.88, 0.33, 0],
            chinPos: [0.64, 0.39, 0],
            sidePodX: -0.16,
            sidePodY: 0.22,
            sidePodZ: 0.22,
            rearHub: [-0.86, 0.33, 0],
            conduitTargets: [
                [0.36, 0.34, 0.16],
                [0.40, 0.30, 0.17]
            ],
            auraPos: [-0.22, 0.06, 0],
            auraSize: [2.05, 1.12]
        },
        shear: {
            forkTop: [0.59, 0.84, 0.145],
            forkMid: [0.74, 0.54, 0.145],
            forkBot: [0.87, 0.28, 0.145],
            pivotPos: [0.86, 0.26, 0.32],
            hasFender: true
        },
        dampener: {
            pos: [0.87, 0.31, 0],
            spanWidth: 0.29
        }
    };

    return { group, hardpoints };
}