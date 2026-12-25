/**
 * Mid-Tier Dedicated Track Racer Frame 3D Model: Velox Motorsport — "The Redline"
 *
 * Sculpted to match the Matte Black & Crimson High-Performance Track / Racing Concept Sheet:
 *  - Stripped-down ultra-aggressive carbon-composite racing silhouette (zero mirrors, zero cargo)
 *  - Pronounced MotoGP-style swept front aerodynamic downforce winglets with crimson under-trim
 *  - Sharp slanted LED headlights, crimson-lipped central ram-air nose intake & double-bubble race screen
 *  - Exposed matte-black trellis frame & rear subframe with a gold-spring racing mono-shock
 *  - Sculpted carbon side fairings with crimson lower belly wedge & crisp procedural "07" race livery
 *  - Low-slung clip-on track handlebars, red bar-end guards & compact TFT lap-timer dash
 *  - High-raked minimalist solo racing tail with crimson cowl accents & twin vertical LED slash taillights
 */

import * as THREE from 'three';
import { mk, makeExtrudedPanel, addStrut } from './helpers.js';

/**
 * Forward-facing low-drag aerodynamic racing double-bubble windscreen built directly in
 * bike local space (+X = forward, +Y = up, +Z = right).
 */
function makeRaceWindshieldGeometry() {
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
            const v = vRaw * (1 - 0.16 * u2);

            const halfW = 0.146 * (1 - 0.20 * v);
            const z = u * halfW;

            const xBase = 1.045 - 0.056 * u2;
            const xTop = 0.675 - 0.032 * u2;
            const x = xBase + (xTop - xBase) * v + 0.022 * Math.sin(v * Math.PI) * (1 - u2);

            const yBase = 0.855 + 0.014 * (1 - u2);
            const yTop = 1.135 + 0.034 * (1 - u2);
            const domeArch = 0.038 * Math.sin(v * Math.PI) * (1 - 0.65 * u2);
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
 * Procedural matte-carbon "07" racing fairing number plate texture (disposed automatically by `disposeHoverbikeMesh`).
 */
function makeRaceNumberMaterial(mirrorX = false) {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 128;
    const ctx = cv.getContext('2d');

    ctx.fillStyle = '#252930';
    ctx.fillRect(0, 0, 256, 128);

    // Subtle carbon weave diagonal micro-texture
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.lineWidth = 2;
    for (let i = -128; i < 384; i += 10) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 128, 128);
        ctx.stroke();
    }

    // Top crimson racing spec stripe
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(10, 10, 236, 14);

    ctx.save();
    if (mirrorX) {
        ctx.translate(256, 0);
        ctx.scale(-1, 1);
    }
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'italic 900 76px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('07', 128, 76);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('CASIMIR-EV', 128, 114);
    ctx.restore();

    const tex = new THREE.CanvasTexture(cv);
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.40,
        metalness: 0.25
    });
}

/**
 * Build the Velox Motorsport — "The Redline" Matte Black & Crimson Track Frame & Hardpoints.
 */
export function buildVeloxRedlineFrame(ctx) {
    const {
        primaryMat,    // Matte carbon charcoal-black (#23272e)
        secondaryMat,  // Deep Track Crimson (#dc2626)
        frameMat,      // Anodized dark titanium (#1a1e24)
        alloyMat,      // Machined billet aluminum (#8f9aa6)
        seatMat,       // Alcantara race pad (#14181f)
        ventMat,       // Recessed carbon vent (#0d1015)
        windshieldMat,
        headLightMat,
        tailLightMat,
        dashGlowMat
    } = ctx.mats;

    const carbonGlossMat = new THREE.MeshStandardMaterial({
        color: '#2d323b',
        metalness: 0.34,
        roughness: 0.32
    });
    const shockGoldMat = new THREE.MeshStandardMaterial({
        color: '#d4a338',
        metalness: 0.78,
        roughness: 0.25
    });
    const racePlateRightMat = makeRaceNumberMaterial(false);
    const racePlateLeftMat = makeRaceNumberMaterial(true);

    const group = new THREE.Group();
    group.name = 'Frame_VeloxRedline';

    /* 1. Featherweight Exposed Trellis Frame, Racing Swingarm & Gold Mono-Shock */
    const frameGrp = new THREE.Group();
    group.add(frameGrp);

    mk(frameGrp, new THREE.BoxGeometry(0.92, 0.20, 0.22), frameMat, 0.10, 0.45, 0);
    addStrut(frameGrp, [0.57, 0.85, 0], [0.66, 0.67, 0], 0.042, 0.042, frameMat, 12);
    mk(frameGrp, new THREE.BoxGeometry(0.10, 0.026, 0.33), frameMat, 0.58, 0.84, 0, 0, 0, -0.36);
    mk(frameGrp, new THREE.BoxGeometry(0.09, 0.030, 0.33), frameMat, 0.65, 0.68, 0, 0, 0, -0.36);

    // Sculpted Rear Racing Swingarm + Exposed Carbon Trellis Rails
    const swingarmGeo = makeExtrudedPanel([
        [-0.84, 0.29],
        [-0.22, 0.36],
        [-0.20, 0.47],
        [-0.48, 0.45],
        [-0.82, 0.39]
    ], 0.034, 0.007);

    for (const s of [-1, 1]) {
        const zIn = s * 0.17;
        // Exposed triangular racing trellis frame visible between tank & fairings
        addStrut(frameGrp, [0.54, 0.81, zIn], [0.16, 0.73, zIn], 0.017, 0.017, frameMat, 8);
        addStrut(frameGrp, [0.16, 0.73, zIn], [-0.22, 0.44, zIn], 0.017, 0.017, frameMat, 8);
        addStrut(frameGrp, [0.36, 0.77, zIn], [-0.04, 0.56, zIn], 0.014, 0.014, frameMat, 8);
        addStrut(frameGrp, [0.16, 0.73, zIn], [0.02, 0.50, zIn], 0.014, 0.014, frameMat, 8);

        // Minimalist exposed rear trellis subframe rising steeply into the solo race tail
        addStrut(frameGrp, [-0.18, 0.56, s * 0.14], [-0.82, 0.94, s * 0.09], 0.016, 0.018, frameMat, 8);
        addStrut(frameGrp, [-0.22, 0.44, s * 0.15], [-0.56, 0.80, s * 0.10], 0.014, 0.016, frameMat, 8);
        addStrut(frameGrp, [-0.42, 0.70, s * 0.12], [-0.44, 0.58, s * 0.13], 0.012, 0.012, frameMat, 6);

        // Cast aluminum swingarm & machined billet rearset footpegs
        mk(frameGrp, swingarmGeo, carbonGlossMat, 0, 0, s * 0.182);
        mk(frameGrp, new THREE.CylinderGeometry(0.046, 0.046, 0.042, 14), alloyMat, -0.22, 0.42, s * 0.20, Math.PI * 0.5, 0, 0);
        addStrut(frameGrp, [-0.30, 0.41, s * 0.20], [-0.34, 0.37, s * 0.31], 0.011, 0.011, alloyMat, 6);
    }

    // Gold-Spring Racing Piggyback Mono-Shock visible under the saddle (Side View!)
    addStrut(frameGrp, [-0.44, 0.50, 0], [-0.24, 0.67, 0], 0.036, 0.036, shockGoldMat, 10);
    addStrut(frameGrp, [-0.44, 0.50, 0], [-0.24, 0.67, 0], 0.020, 0.020, frameMat, 8);
    mk(frameGrp, new THREE.CylinderGeometry(0.022, 0.022, 0.10, 10), shockGoldMat, -0.28, 0.64, 0.065, 0, 0, 0.55);

    // Carbon Curved Rear Swingarm Aero Hugger arching above the rear Null Drive
    const huggerGeo = makeExtrudedPanel([
        [-0.68, 0.44],
        [-0.50, 0.56],
        [-0.30, 0.56],
        [-0.24, 0.48],
        [-0.36, 0.52],
        [-0.52, 0.52],
        [-0.66, 0.41]
    ], 0.22, 0.008);
    mk(frameGrp, huggerGeo, carbonGlossMat, 0, 0, 0);

    /* 2. Aggressive Carbon Superbike Bodywork, Crimson Belly Wedge & "07" Race Livery */
    const bodyGrp = new THREE.Group();
    group.add(bodyGrp);

    // Sculpted Matte-Black Race Tank with Sharp Knee Cutouts & Crimson Highlight Lines
    const tankSideGeo = makeExtrudedPanel([
        [-0.08, 0.72],
        [0.06, 0.91],
        [0.25, 0.97],
        [0.45, 0.92],
        [0.54, 0.81],
        [0.36, 0.73],
        [0.04, 0.69]
    ], 0.16, 0.036);
    for (const s of [-1, 1]) {
        mk(bodyGrp, tankSideGeo, primaryMat, 0, 0, s * 0.112, s * 0.07, s * -0.06, 0);
        // Subtle crimson accent crease along tank shoulder
        mk(bodyGrp, new THREE.BoxGeometry(0.24, 0.016, 0.014), secondaryMat, 0.28, 0.90, s * 0.198, s * 0.08, s * -0.06, -0.18);
    }
    const tankSpineGeo = makeExtrudedPanel([
        [-0.06, 0.74],
        [0.08, 0.93],
        [0.26, 0.985],
        [0.46, 0.93],
        [0.55, 0.83],
        [0.05, 0.72]
    ], 0.13, 0.020);
    mk(bodyGrp, tankSpineGeo, carbonGlossMat, 0, 0, 0);
    // Quick-release race cap on tank top
    mk(bodyGrp, new THREE.CylinderGeometry(0.050, 0.052, 0.016, 16), alloyMat, 0.25, 0.996, 0, 0, 0, -0.05);
    mk(bodyGrp, new THREE.CylinderGeometry(0.032, 0.032, 0.020, 14), frameMat, 0.25, 0.998, 0, 0, 0, -0.05);

    // Minimalist Alcantara Solo Track Seat + Crimson Stitching + High-Raked Hollow Race Tail
    mk(bodyGrp, new THREE.BoxGeometry(0.35, 0.068, 0.24), seatMat, -0.22, 0.715, 0, 0, 0, -0.07);
    mk(bodyGrp, new THREE.BoxGeometry(0.14, 0.085, 0.21), seatMat, -0.41, 0.775, 0, 0, 0, -0.46);

    const tailCoreGeo = makeExtrudedPanel([
        [-0.90, 1.02],
        [-0.84, 1.055],
        [-0.46, 0.87],
        [-0.36, 0.75],
        [-0.48, 0.73],
        [-0.80, 0.92]
    ], 0.17, 0.018);
    mk(bodyGrp, tailCoreGeo, primaryMat, 0, 0, 0);
    // Bold crimson racing cap & sculpted aero wing cheeks on the solo tail cowl!
    mk(bodyGrp, new THREE.BoxGeometry(0.28, 0.036, 0.155), secondaryMat, -0.68, 0.985, 0, 0, 0, -0.44);
    const tailCheekGeo = makeExtrudedPanel([
        [-0.86, 1.00],
        [-0.50, 0.85],
        [-0.43, 0.78],
        [-0.52, 0.77],
        [-0.80, 0.94]
    ], 0.028, 0.007);
    for (const s of [-1, 1]) {
        mk(bodyGrp, tailCheekGeo, carbonGlossMat, 0, 0, s * 0.118, 0, s * 0.12, 0);
        mk(bodyGrp, new THREE.BoxGeometry(0.34, 0.020, 0.016), secondaryMat, -0.66, 0.915, s * 0.132, 0, s * 0.12, -0.44);
        // Signature twin angled vertical red LED slash taillights (Rear View!)
        mk(bodyGrp, new THREE.BoxGeometry(0.038, 0.095, 0.026), tailLightMat, -0.885, 0.985, s * 0.052, s * -0.26, 0, -0.35);
    }

    // Swept Matte Carbon Side Fairings + Bold Crimson Belly Pan & "07" Number Plates
    const upperFairingGeo = makeExtrudedPanel([
        [0.16, 0.68],
        [0.52, 0.78],
        [0.98, 0.83],
        [1.06, 0.75],
        [0.86, 0.64],
        [0.42, 0.64]
    ], 0.036, 0.010);

    const midFairingGeo = makeExtrudedPanel([
        [0.14, 0.62],
        [0.48, 0.72],
        [0.92, 0.72],
        [0.74, 0.46],
        [0.54, 0.34],
        [0.32, 0.36],
        [0.20, 0.50]
    ], 0.042, 0.012);

    const bellyWedgeGeo = makeExtrudedPanel([
        [0.10, 0.28],
        [0.62, 0.28],
        [0.74, 0.44],
        [0.62, 0.48],
        [0.34, 0.36],
        [0.14, 0.35]
    ], 0.040, 0.010);

    for (const s of [-1, 1]) {
        mk(bodyGrp, upperFairingGeo, carbonGlossMat, 0, 0, s * 0.214, s * 0.08, s * -0.14, 0);
        mk(bodyGrp, midFairingGeo, primaryMat, 0, 0, s * 0.226, s * -0.05, s * -0.11, 0);

        // Bold crimson upper-fairing diagonal slash & lower belly pan leading edge!
        mk(bodyGrp, new THREE.BoxGeometry(0.32, 0.034, 0.018), secondaryMat, 0.64, 0.70, s * 0.246, 0, s * -0.12, -0.18);
        mk(bodyGrp, bellyWedgeGeo, primaryMat, 0, 0, s * 0.214, s * -0.12, s * -0.09, 0);
        // Crimson forward belly keel accent stripe sweeping up behind the front forks
        mk(bodyGrp, new THREE.BoxGeometry(0.24, 0.058, 0.022), secondaryMat, 0.58, 0.37, s * 0.236, s * -0.12, s * -0.09, 0.72);
        mk(bodyGrp, new THREE.BoxGeometry(0.34, 0.024, 0.018), secondaryMat, 0.32, 0.295, s * 0.232, s * -0.12, s * -0.09, 0.02);

        // Crisp procedural "07" race number plate mounted cleanly on the outer side fairing!
        const plateMat = s > 0 ? racePlateRightMat : racePlateLeftMat;
        mk(
            bodyGrp,
            new THREE.BoxGeometry(0.32, 0.16, 0.014),
            plateMat,
            0.52, 0.56, s * 0.252,
            s * -0.05, s * -0.11, -0.18
        );
    }
    // Matte carbon belly pan floor
    mk(bodyGrp, new THREE.BoxGeometry(0.56, 0.09, 0.31), frameMat, 0.42, 0.29, 0, 0, 0, 0.12);

    /* 3. Sharp Nose Cowl, MotoGP Aero Winglets, Crimson Intake, Slanted Eyes & Race Screen */
    const noseCoreGeo = makeExtrudedPanel([
        [0.64, 0.72],
        [0.86, 0.92],
        [1.06, 0.87],
        [1.15, 0.76],
        [1.00, 0.67],
        [0.72, 0.66]
    ], 0.30, 0.024);
    mk(bodyGrp, noseCoreGeo, primaryMat, 0, 0, 0);

    // Deep Central Ram-Air Intake Mouth with Signature Crimson Lower Lip!
    mk(bodyGrp, new THREE.BoxGeometry(0.11, 0.10, 0.12), ventMat, 1.12, 0.755, 0, 0, 0, -0.22);
    mk(bodyGrp, new THREE.BoxGeometry(0.12, 0.032, 0.19), secondaryMat, 1.10, 0.708, 0, 0, 0, -0.16);

    // Pronounced MotoGP Aerodynamic Downforce Winglets jutting cleanly from both nose sides!
    const wingletGeo = makeExtrudedPanel([
        [-0.08, -0.015],
        [0.14, -0.028],
        [0.18, 0.018],
        [-0.04, 0.034]
    ], 0.145, 0.006);

    for (const s of [-1, 1]) {
        // Sharp slanted white LED headlights with crimson lower eyeliner accent
        mk(bodyGrp, new THREE.BoxGeometry(0.17, 0.042, 0.135), headLightMat, 1.05, 0.805, s * 0.116, s * 0.14, s * -0.34, -0.34);
        mk(bodyGrp, new THREE.BoxGeometry(0.16, 0.018, 0.13), secondaryMat, 1.05, 0.778, s * 0.118, s * 0.14, s * -0.34, -0.34);

        // Bold crimson racing brow stripes framing the double-bubble windscreen!
        mk(bodyGrp, new THREE.BoxGeometry(0.32, 0.042, 0.034), secondaryMat, 0.88, 0.935, s * 0.140, s * 0.08, s * -0.10, -0.62);

        // Swept Carbon Aero Winglet + Crimson Under-Fin + Outer Vertical Endplate!
        mk(bodyGrp, wingletGeo, carbonGlossMat, 0.96, 0.725, s * 0.255, s * 0.06, s * -0.16, -0.10);
        mk(bodyGrp, new THREE.BoxGeometry(0.20, 0.014, 0.135), secondaryMat, 0.97, 0.708, s * 0.255, s * 0.06, s * -0.16, -0.10);
        mk(bodyGrp, new THREE.BoxGeometry(0.15, 0.065, 0.018), primaryMat, 0.96, 0.742, s * 0.325, 0, s * -0.16, -0.18);
    }

    // Forward-Facing Transparent Aerodynamic Racing Bubble Windscreen
    const screenMesh = new THREE.Mesh(makeRaceWindshieldGeometry(), windshieldMat);
    bodyGrp.add(screenMesh);

    // Compact Track TFT Lap-Timer Dash & Low Aggressive Clip-On Bars (Zero Mirrors!)
    mk(bodyGrp, new THREE.BoxGeometry(0.09, 0.075, 0.175), frameMat, 0.76, 0.905, 0, 0, 0, -0.56);
    mk(bodyGrp, new THREE.BoxGeometry(0.015, 0.055, 0.145), dashGlowMat, 0.715, 0.920, 0, 0, 0, -0.56);

    for (const s of [-1, 1]) {
        addStrut(bodyGrp, [0.58, 0.84, s * 0.15], [0.51, 0.79, s * 0.38], 0.015, 0.016, frameMat, 8);
        addStrut(bodyGrp, [0.525, 0.80, s * 0.27], [0.505, 0.788, s * 0.395], 0.022, 0.022, seatMat, 10);
        // Crimson racing brake/lever guard & anodized bar end!
        addStrut(bodyGrp, [0.56, 0.79, s * 0.24], [0.54, 0.78, s * 0.36], 0.007, 0.007, alloyMat, 6);
        mk(bodyGrp, new THREE.CylinderGeometry(0.021, 0.021, 0.028, 10), secondaryMat, 0.502, 0.786, s * 0.408, Math.PI * 0.5, 0, 0);
    }

    const hardpoints = {
        battery: {
            pos: [0.07, 0.48, 0]
        },
        nullDrive: {
            sidePodX: -0.44,
            sidePodY: 0.31,
            sidePodZ: 0.215,
            rearNozzle: [-0.88, 0.35, 0],
            rearHub: [-0.86, 0.35, 0],
            conduitTargets: [
                [0.36, 0.34, 0.16],
                [0.40, 0.31, 0.17]
            ],
            auraPos: [-0.24, 0.06, 0],
            auraSize: [2.05, 1.08]
        },
        shear: {
            forkTop: [0.59, 0.83, 0.142],
            forkMid: [0.74, 0.53, 0.142],
            forkBot: [0.87, 0.27, 0.142],
            pivotPos: [0.86, 0.25, 0.305],
            hasFender: true
        },
        dampener: {
            pos: [0.87, 0.30, 0],
            spanWidth: 0.28
        }
    };

    return { group, hardpoints };
}