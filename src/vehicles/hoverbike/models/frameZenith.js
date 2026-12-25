/**
 * Top-Tier Limited Edition Trophy Hyperbike Frame 3D Model:
 * Verona Atelier — "The Zenith" (N° 01/50 • Royal Purple & 24K Gold)
 *
 * Sculpted to match the Deep Purple & Gold Limited Edition "Trophy" Concept Sheet:
 *  - Aggressive Italian hyperbike silhouette finished in metallic Deep Royal Purple
 *  - Exposed hand-crafted 24K Gold tubular trellis exoskeleton framing the gold-plated
 *    solid-state EV Battery Vault and connecting cleanly to the rear mono-shock & pod
 *  - Sharp sculpted nose cowl with 24K Gold V-crest, gold filigree brow accents,
 *    slanted white/cyan LED optics & low-drag transparent double-bubble windscreen
 *  - Flush gold-rimmed top tank charging ring, bespoke glass avionics dash & gold-accented
 *    low clip-on hyperbike bars with billet gold bar ends
 *  - Quilted dark-plum leather stepped trophy saddle & high-raked purple/gold tail cowl
 *    with twin slanted ruby LED slash taillights
 */

import * as THREE from 'three';
import { mk, makeExtrudedPanel, addStrut } from './helpers.js';

/**
 * Forward-facing low-drag hyperbike double-bubble windscreen built directly in bike
 * local space (+X = forward, +Y = up, +Z = right).
 */
function makeZenithWindshieldGeometry() {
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
            const v = vRaw * (1 - 0.15 * u2);

            const halfW = 0.148 * (1 - 0.20 * v);
            const z = u * halfW;

            const xBase = 1.055 - 0.056 * u2;
            const xTop = 0.685 - 0.032 * u2;
            const x = xBase + (xTop - xBase) * v + 0.022 * Math.sin(v * Math.PI) * (1 - u2);

            const yBase = 0.865 + 0.015 * (1 - u2);
            const yTop = 1.150 + 0.034 * (1 - u2);
            const domeArch = 0.040 * Math.sin(v * Math.PI) * (1 - 0.64 * u2);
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
 * Build the Verona Atelier — "The Zenith" Royal Purple & 24K Gold Trophy Frame & Hardpoints.
 */
export function buildVeronaZenithFrame(ctx) {
    const {
        primaryMat,      // Deep Metallic Royal Purple (#4c2673)
        secondaryMat,    // 24K Brushed Trophy Gold (#d9ae46)
        frameMat,        // Deep Obsidian-Plum Chassis (#22182b)
        alloyMat,        // Satin Alloy
        seatMat,         // Dark Grip / Trim
        ventMat,         // Recessed Dark Intake
        windshieldMat,
        casimirRingMat,  // Glowing Electric Cyan (#38f2ff)
        headLightMat,
        tailLightMat,
        dashGlowMat
    } = ctx.mats;

    // Polished 24K gold for exposed trellis tubes, filigree crests & top hardware
    const goldPolishedMat = new THREE.MeshStandardMaterial({
        color: '#e5be54',
        metalness: 0.86,
        roughness: 0.22
    });
    // Quilted dark plum leather matching the trophy concept sheet saddle
    const plumLeatherMat = new THREE.MeshStandardMaterial({
        color: '#462c4a',
        metalness: 0.08,
        roughness: 0.72
    });
    const plumQuiltMat = new THREE.MeshStandardMaterial({
        color: '#321d36',
        metalness: 0.06,
        roughness: 0.78
    });

    const group = new THREE.Group();
    group.name = 'Frame_VeronaZenith';

    /* 1. Exposed 24K Gold Tubular Trellis Exoskeleton, Triple Clamps & Rider Pegs */
    const frameGrp = new THREE.Group();
    group.add(frameGrp);

    mk(frameGrp, new THREE.BoxGeometry(0.96, 0.20, 0.24), frameMat, 0.08, 0.44, 0);
    addStrut(frameGrp, [0.58, 0.86, 0], [0.68, 0.67, 0], 0.044, 0.044, frameMat, 12);
    mk(frameGrp, new THREE.BoxGeometry(0.10, 0.028, 0.34), goldPolishedMat, 0.59, 0.85, 0, 0, 0, -0.37);
    mk(frameGrp, new THREE.BoxGeometry(0.10, 0.032, 0.34), goldPolishedMat, 0.66, 0.68, 0, 0, 0, -0.37);

    // Signature Sculpted 24K Gold Perimeter Trellis Cage framing the Gold-Plated Battery Vault!
    for (const s of [-1, 1]) {
        const zCage = s * 0.225;
        const zIn = s * 0.175;

        // Upper & lower gold perimeter truss beams around the mid-frame battery array
        addStrut(frameGrp, [0.46, 0.76, zCage], [0.06, 0.74, zCage], 0.021, 0.021, goldPolishedMat, 10);
        addStrut(frameGrp, [0.06, 0.74, zCage], [-0.26, 0.58, zCage], 0.021, 0.021, goldPolishedMat, 10);
        addStrut(frameGrp, [-0.26, 0.58, zCage], [-0.30, 0.34, zCage], 0.020, 0.020, goldPolishedMat, 10);
        addStrut(frameGrp, [-0.30, 0.34, zCage], [0.36, 0.31, zCage], 0.021, 0.021, goldPolishedMat, 10);
        addStrut(frameGrp, [0.36, 0.31, zCage], [0.46, 0.76, zCage], 0.020, 0.020, goldPolishedMat, 10);

        // Exposed diagonal gold trellis cross-bracing right above the gold battery cells (Side View!)
        addStrut(frameGrp, [0.42, 0.74, zIn], [0.16, 0.60, zIn], 0.015, 0.015, secondaryMat, 8);
        addStrut(frameGrp, [0.16, 0.60, zIn], [-0.14, 0.71, zIn], 0.015, 0.015, secondaryMat, 8);
        addStrut(frameGrp, [0.38, 0.60, zIn], [-0.22, 0.60, zIn], 0.014, 0.014, goldPolishedMat, 8);
        addStrut(frameGrp, [0.46, 0.76, zCage], [0.58, 0.85, zIn], 0.017, 0.017, goldPolishedMat, 8);

        // Compact sleek rider footboards & gold heel guards tucked below the battery cradle
        mk(frameGrp, new THREE.BoxGeometry(0.32, 0.028, 0.115), frameMat, 0.02, 0.275, s * 0.265);
        mk(frameGrp, new THREE.BoxGeometry(0.34, 0.014, 0.125), goldPolishedMat, 0.02, 0.262, s * 0.265);

        // Exposed 24K Gold rear subframe truss & machined billet pivot linking to rear thruster pod
        addStrut(frameGrp, [-0.24, 0.59, s * 0.16], [-0.82, 0.88, s * 0.10], 0.018, 0.020, goldPolishedMat, 8);
        addStrut(frameGrp, [-0.28, 0.44, s * 0.17], [-0.58, 0.75, s * 0.12], 0.015, 0.017, secondaryMat, 8);
        addStrut(frameGrp, [-0.30, 0.36, s * 0.19], [-0.62, 0.36, s * 0.18], 0.020, 0.022, goldPolishedMat, 8);
        mk(frameGrp, new THREE.CylinderGeometry(0.052, 0.052, 0.044, 16), goldPolishedMat, -0.28, 0.41, s * 0.215, Math.PI * 0.5, 0, 0);
        mk(frameGrp, new THREE.CylinderGeometry(0.028, 0.028, 0.052, 14), frameMat, -0.28, 0.41, s * 0.215, Math.PI * 0.5, 0, 0);
    }

    // Gold-Spring Rear Trophy Mono-Shock visible beneath the stepped saddle
    addStrut(frameGrp, [-0.46, 0.46, 0], [-0.24, 0.66, 0], 0.038, 0.038, goldPolishedMat, 12);
    addStrut(frameGrp, [-0.46, 0.46, 0], [-0.24, 0.66, 0], 0.020, 0.020, frameMat, 8);

    /* 2. Sculpted Deep Royal Purple Hyperbike Bodywork & 24K Gold Filigree Accents */
    const bodyGrp = new THREE.Group();
    group.add(bodyGrp);

    // Sculpted Muscular Purple Fuel/Avionics Tank + Gold-Rimmed Flush Top Charging Port
    const tankSideGeo = makeExtrudedPanel([
        [-0.10, 0.72],
        [0.06, 0.93],
        [0.26, 0.99],
        [0.46, 0.94],
        [0.56, 0.82],
        [0.36, 0.73],
        [0.02, 0.70]
    ], 0.17, 0.040);

    for (const s of [-1, 1]) {
        mk(bodyGrp, tankSideGeo, primaryMat, 0, 0, s * 0.115, s * 0.06, s * -0.05, 0);
        // Sculpted 24K gold crest emblem & shoulder filigree pinstripe on tank flanks
        mk(bodyGrp, new THREE.BoxGeometry(0.18, 0.016, 0.012), goldPolishedMat, 0.28, 0.91, s * 0.208, s * 0.06, s * -0.08, -0.14);
        mk(bodyGrp, new THREE.BoxGeometry(0.055, 0.042, 0.014), goldPolishedMat, 0.40, 0.89, s * 0.195, s * 0.08, s * -0.14, 0.40);
    }

    const tankSpineGeo = makeExtrudedPanel([
        [-0.08, 0.74],
        [0.08, 0.95],
        [0.27, 1.005],
        [0.47, 0.95],
        [0.57, 0.84],
        [0.04, 0.72]
    ], 0.14, 0.024);
    mk(bodyGrp, tankSpineGeo, primaryMat, 0, 0, 0);

    // Signature Gold-Rimmed Limited-Edition Flush Top Charging Interface & Cyan Halo (Top & 3/4 View!)
    mk(bodyGrp, new THREE.CylinderGeometry(0.064, 0.068, 0.018, 22), goldPolishedMat, 0.30, 1.012, 0, 0, 0, -0.04);
    mk(bodyGrp, new THREE.CylinderGeometry(0.048, 0.048, 0.022, 20), frameMat, 0.30, 1.015, 0, 0, 0, -0.04);
    mk(bodyGrp, new THREE.TorusGeometry(0.054, 0.007, 8, 22), casimirRingMat, 0.30, 1.024, 0, Math.PI * 0.5, 0, 0);

    // Quilted Dark-Plum Leather Stepped Trophy Saddle & High-Raked Royal Purple Tail Cowl
    mk(bodyGrp, new THREE.BoxGeometry(0.38, 0.075, 0.26), plumLeatherMat, -0.22, 0.71, 0, 0, 0, -0.07);
    mk(bodyGrp, new THREE.BoxGeometry(0.32, 0.022, 0.22), plumQuiltMat, -0.22, 0.748, 0, 0, 0, -0.07);
    mk(bodyGrp, new THREE.BoxGeometry(0.14, 0.085, 0.22), plumLeatherMat, -0.43, 0.775, 0, 0, 0, -0.44);
    mk(bodyGrp, new THREE.BoxGeometry(0.24, 0.055, 0.20), plumLeatherMat, -0.60, 0.875, 0, 0, 0, -0.22);

    const tailCoreGeo = makeExtrudedPanel([
        [-0.94, 0.94],
        [-0.86, 0.99],
        [-0.48, 0.86],
        [-0.36, 0.74],
        [-0.50, 0.71],
        [-0.84, 0.85]
    ], 0.20, 0.024);
    mk(bodyGrp, tailCoreGeo, primaryMat, 0, 0, 0);

    for (const s of [-1, 1]) {
        // Swept 24K Gold filigree edge trim tracing the upper tail cowl
        mk(bodyGrp, new THREE.BoxGeometry(0.42, 0.018, 0.018), goldPolishedMat, -0.68, 0.885, s * 0.118, 0, s * 0.10, -0.30);
        // Twin slanted Ferrari-style ruby LED slash taillights (Rear View!)
        mk(bodyGrp, new THREE.BoxGeometry(0.042, 0.056, 0.092), tailLightMat, -0.92, 0.925, s * 0.068, s * 0.24, s * -0.18, -0.28);
    }
    mk(bodyGrp, new THREE.BoxGeometry(0.04, 0.022, 0.10), goldPolishedMat, -0.93, 0.955, 0, 0, 0, -0.25);

    // Sweeping Deep Purple Forward Hyperbike Fairings & Lower Chin Pan (leaving Gold Battery Vault exposed!)
    const upperFairingGeo = makeExtrudedPanel([
        [0.26, 0.70],
        [0.58, 0.80],
        [1.02, 0.84],
        [1.10, 0.75],
        [0.86, 0.64],
        [0.44, 0.64]
    ], 0.040, 0.012);

    const frontCowlWingGeo = makeExtrudedPanel([
        [0.34, 0.34],
        [0.64, 0.34],
        [0.86, 0.62],
        [0.62, 0.72],
        [0.44, 0.56]
    ], 0.044, 0.014);

    const bellyKeelGeo = makeExtrudedPanel([
        [-0.08, 0.23],
        [0.56, 0.23],
        [0.68, 0.34],
        [0.52, 0.38],
        [-0.02, 0.31]
    ], 0.042, 0.012);

    for (const s of [-1, 1]) {
        mk(bodyGrp, upperFairingGeo, primaryMat, 0, 0, s * 0.222, s * 0.07, s * -0.14, 0);
        mk(bodyGrp, frontCowlWingGeo, primaryMat, 0, 0, s * 0.224, s * -0.05, s * -0.10, 0);
        mk(bodyGrp, bellyKeelGeo, primaryMat, 0, 0, s * 0.208, s * -0.10, s * -0.06, 0);

        // Signature 24K Gold filigree edge trim & N° 01/50 collector plaque on upper side fairing!
        mk(bodyGrp, new THREE.BoxGeometry(0.40, 0.020, 0.018), goldPolishedMat, 0.68, 0.745, s * 0.246, s * 0.07, s * -0.14, -0.16);
        mk(bodyGrp, new THREE.BoxGeometry(0.24, 0.020, 0.018), goldPolishedMat, 0.52, 0.42, s * 0.248, s * -0.05, s * -0.10, 0.64);
        mk(bodyGrp, new THREE.BoxGeometry(0.11, 0.042, 0.014), goldPolishedMat, 0.58, 0.62, s * 0.252, s * -0.05, s * -0.10, -0.10);
    }
    // Deep purple lower chin keel pan
    mk(bodyGrp, new THREE.BoxGeometry(0.68, 0.085, 0.33), primaryMat, 0.30, 0.24, 0, 0, 0, 0.06);

    /* 3. Sculpted Royal Purple Nose Cowl, 24K Gold V-Crest, Slanted Eyes & Double-Bubble Screen */
    const noseCoreGeo = makeExtrudedPanel([
        [0.64, 0.73],
        [0.88, 0.94],
        [1.08, 0.88],
        [1.17, 0.77],
        [1.02, 0.68],
        [0.72, 0.67]
    ], 0.32, 0.028);
    mk(bodyGrp, noseCoreGeo, primaryMat, 0, 0, 0);
    // Dark recessed center nose intake grille framed in 24K Gold
    mk(bodyGrp, new THREE.BoxGeometry(0.12, 0.20, 0.16), ventMat, 0.74, 0.46, 0, 0, 0, 0.20);
    mk(bodyGrp, new THREE.BoxGeometry(0.10, 0.10, 0.10), ventMat, 1.13, 0.76, 0, 0, 0, -0.22);

    for (const s of [-1, 1]) {
        // Sharp swept white/cyan LED headlights
        mk(bodyGrp, new THREE.BoxGeometry(0.18, 0.046, 0.140), headLightMat, 1.07, 0.815, s * 0.122, s * 0.14, s * -0.34, -0.32);
        mk(bodyGrp, new THREE.BoxGeometry(0.16, 0.016, 0.130), casimirRingMat, 1.07, 0.790, s * 0.124, s * 0.14, s * -0.34, -0.32);
        // Signature 24K Gold V-crest framing the windscreen & nose brow (Front & 3/4 Views!)
        mk(bodyGrp, new THREE.BoxGeometry(0.34, 0.038, 0.032), goldPolishedMat, 0.90, 0.945, s * 0.142, s * 0.08, s * -0.10, -0.60);
        // Sculpted gold lower radiator scoop trim
        mk(bodyGrp, new THREE.BoxGeometry(0.026, 0.22, 0.026), goldPolishedMat, 0.74, 0.46, s * 0.115, 0, 0, 0.20);
    }

    // Forward-Facing Transparent Hyperbike Windscreen
    const screenMesh = new THREE.Mesh(makeZenithWindshieldGeometry(), windshieldMat);
    bodyGrp.add(screenMesh);

    // Bespoke Gold-Trimmed Digital Avionics Cockpit & Low Hyperbike Clip-On Bars
    mk(bodyGrp, new THREE.BoxGeometry(0.09, 0.082, 0.20), goldPolishedMat, 0.77, 0.92, 0, 0, 0, -0.54);
    mk(bodyGrp, new THREE.BoxGeometry(0.018, 0.062, 0.175), dashGlowMat, 0.725, 0.935, 0, 0, 0, -0.54);

    for (const s of [-1, 1]) {
        addStrut(bodyGrp, [0.59, 0.85, s * 0.14], [0.52, 0.82, s * 0.39], 0.016, 0.017, goldPolishedMat, 8);
        addStrut(bodyGrp, [0.535, 0.825, s * 0.28], [0.515, 0.818, s * 0.405], 0.023, 0.023, seatMat, 10);
        addStrut(bodyGrp, [0.57, 0.82, s * 0.25], [0.55, 0.81, s * 0.37], 0.008, 0.008, goldPolishedMat, 6);
        mk(bodyGrp, new THREE.CylinderGeometry(0.023, 0.023, 0.028, 12), goldPolishedMat, 0.512, 0.816, s * 0.418, Math.PI * 0.5, 0, 0);
    }

    // Hardpoints tailored to the Zenith's exposed Gold Battery Vault & purple/gold rear thruster pod
    const hardpoints = {
        battery: {
            pos: [0.06, 0.48, 0]
        },
        nullDrive: {
            rearNozzle: [-0.94, 0.43, 0],
            rearHub: [-0.92, 0.43, 0],
            sidePodX: -0.46,
            sidePodY: 0.41,
            sidePodZ: 0.20,
            conduitTargets: [
                [0.34, 0.34, 0.17],
                [0.38, 0.30, 0.18]
            ],
            auraPos: [-0.24, 0.06, 0],
            auraSize: [2.25, 1.18]
        },
        shear: {
            forkTop: [0.60, 0.84, 0.148],
            forkMid: [0.76, 0.53, 0.148],
            forkBot: [0.89, 0.27, 0.148],
            pivotPos: [0.88, 0.25, 0.325],
            hasFender: true
        },
        dampener: {
            pos: [0.89, 0.30, 0],
            spanWidth: 0.29
        }
    };

    return { group, hardpoints };
}