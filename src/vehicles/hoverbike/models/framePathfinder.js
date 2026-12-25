/**
 * Exploration / Adventure Frame 3D Model: Ridgeline Works — "The Pathfinder"
 *
 * Sculpted to match the Olive & Sand Off-Road Adventure / Expedition Concept Sheet:
 *  - Upright rally/adventure riding silhouette (high stance, tall transparent rally windscreen)
 *  - Signature pointed olive-drab adventure beak beneath a wide twin-optic rectangular LED rally lamp
 *  - Wide upright adventure handlebars with wrap-around olive brush/knuckle handguards
 *  - Sculpted desert-sand fuel/battery shroud with dark knee-grip pads & flush top charge port
 *  - Exposed olive-drab tubular trellis crash cage wrapping protectively around the mid-frame battery
 *  - Perforated desert-sand armored belly bash/skid plate shielding the forward Casimir conduits
 *  - Stepped two-piece adventure saddle, open olive tubular rear expedition rack, and twin
 *    weather-sealed desert-sand expedition side panniers with charcoal straps & armor caps
 */

import * as THREE from 'three';
import { mk, makeExtrudedPanel, addStrut } from './helpers.js';

/**
 * Forward-facing tall upright adventure rally windscreen built directly in bike local space
 * (+X = forward, +Y = up, +Z = right) so orientation & transparency stay razor-clean.
 */
function makeRallyWindshieldGeometry() {
    const segU = 14;
    const segV = 12;
    const pos = [];
    const uvs = [];
    const idx = [];

    for (let iv = 0; iv <= segV; iv++) {
        const vRaw = iv / segV;
        for (let iu = 0; iu <= segU; iu++) {
            const u = (iu / segU) * 2 - 1;
            const u2 = u * u;
            const v = vRaw * (1 - 0.08 * u2);

            // Broad rally base tapering gently toward the arched top lip
            const halfW = 0.145 * (1 - 0.22 * v);
            const z = u * halfW;

            // Upright rally rake (tilts cleanly back from headlight brow at x=0.92 up to x=0.73)
            const xBase = 0.915 - 0.048 * u2;
            const xTop = 0.725 - 0.026 * u2;
            const x = xBase + (xTop - xBase) * v + 0.016 * Math.sin(v * Math.PI) * (1 - u2);

            const yBase = 0.96 + 0.014 * (1 - u2);
            const yTop = 1.34 + 0.028 * (1 - u2);
            const y = yBase + (yTop - yBase) * v + 0.014 * Math.sin(v * Math.PI) * (1 - 0.5 * u2);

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
 * Build the Ridgeline Works — "The Pathfinder" Olive & Sand Expedition Frame & Hardpoints.
 */
export function buildRidgelinePathfinderFrame(ctx) {
    const {
        primaryMat,    // Field olive-drab (#586646)
        secondaryMat,  // Desert sand (#c4b38b)
        frameMat,      // Dark gunmetal (#2b3036)
        alloyMat,
        seatMat,
        ventMat,
        windshieldMat,
        headLightMat,
        tailLightMat,
        dashGlowMat
    } = ctx.mats;

    const strapMat = new THREE.MeshStandardMaterial({
        color: '#20242a',
        metalness: 0.25,
        roughness: 0.72
    });
    const oliveDarkMat = new THREE.MeshStandardMaterial({
        color: '#434f35',
        metalness: 0.35,
        roughness: 0.52
    });

    const group = new THREE.Group();
    group.name = 'Frame_RidgelinePathfinder';

    /* 1. Exposed Tubular Trellis Chassis, Heavy Adventure Subframe, Triple Clamps & Swingarm */
    const frameGrp = new THREE.Group();
    group.add(frameGrp);

    // Core inner spine + steering head + triple clamps
    mk(frameGrp, new THREE.BoxGeometry(0.92, 0.20, 0.23), frameMat, 0.12, 0.48, 0);
    addStrut(frameGrp, [0.58, 0.90, 0], [0.66, 0.70, 0], 0.044, 0.044, frameMat, 12);
    mk(frameGrp, new THREE.BoxGeometry(0.11, 0.032, 0.36), frameMat, 0.59, 0.89, 0, 0, 0, -0.34);
    mk(frameGrp, new THREE.BoxGeometry(0.10, 0.034, 0.36), frameMat, 0.65, 0.71, 0, 0, 0, -0.34);

    // Exposed Olive Tubular Trellis Frame & Protective Battery Exoskeleton Crash Cage
    for (const s of [-1, 1]) {
        const zIn = s * 0.175;
        const zCage = s * 0.245;

        // Upper trellis rails from steering neck back to pivot
        addStrut(frameGrp, [0.56, 0.84, zIn], [0.16, 0.74, zIn], 0.020, 0.020, primaryMat, 8);
        addStrut(frameGrp, [0.16, 0.74, zIn], [-0.22, 0.44, zIn], 0.020, 0.020, primaryMat, 8);
        addStrut(frameGrp, [0.56, 0.84, zIn], [0.34, 0.60, zIn], 0.017, 0.017, primaryMat, 8);
        addStrut(frameGrp, [0.34, 0.60, zIn], [-0.16, 0.40, zIn], 0.017, 0.017, primaryMat, 8);

        // Iconic outer olive crash-bar cage wrapping around the mid-frame battery bay!
        addStrut(frameGrp, [0.58, 0.78, zCage], [0.22, 0.76, zCage], 0.018, 0.018, primaryMat, 8);
        addStrut(frameGrp, [0.22, 0.76, zCage], [-0.10, 0.58, zCage], 0.018, 0.018, primaryMat, 8);
        addStrut(frameGrp, [0.58, 0.78, zCage], [0.46, 0.40, zCage], 0.018, 0.018, primaryMat, 8);
        addStrut(frameGrp, [0.46, 0.40, zCage], [-0.12, 0.36, zCage], 0.018, 0.018, primaryMat, 8);
        addStrut(frameGrp, [-0.10, 0.58, zCage], [-0.12, 0.36, zCage], 0.017, 0.017, primaryMat, 8);
        // Diagonal & mid-bar cage cross-bracing
        addStrut(frameGrp, [0.54, 0.62, zCage], [0.12, 0.56, zCage], 0.015, 0.015, primaryMat, 8);
        addStrut(frameGrp, [0.22, 0.76, zCage], [0.14, 0.38, zCage], 0.015, 0.015, primaryMat, 8);
        addStrut(frameGrp, [0.40, 0.77, zCage], [0.26, 0.39, zCage], 0.014, 0.014, primaryMat, 8);
        // Standoff mounts tying outer crash cage cleanly into the main chassis
        addStrut(frameGrp, [0.56, 0.78, zIn], [0.58, 0.78, zCage], 0.015, 0.015, oliveDarkMat, 8);
        addStrut(frameGrp, [0.44, 0.40, zIn], [0.46, 0.40, zCage], 0.015, 0.015, oliveDarkMat, 8);
        addStrut(frameGrp, [-0.12, 0.38, zIn], [-0.12, 0.36, zCage], 0.015, 0.015, oliveDarkMat, 8);

        // Exposed olive tubular rear trellis subframe supporting seat, rack & expedition panniers
        addStrut(frameGrp, [-0.18, 0.58, zIn], [-0.88, 0.90, s * 0.13], 0.018, 0.018, primaryMat, 8);
        addStrut(frameGrp, [-0.22, 0.44, zIn], [-0.62, 0.74, s * 0.14], 0.016, 0.016, primaryMat, 8);
        addStrut(frameGrp, [-0.62, 0.74, s * 0.14], [-0.88, 0.90, s * 0.13], 0.015, 0.015, primaryMat, 8);
        addStrut(frameGrp, [-0.42, 0.68, s * 0.16], [-0.46, 0.58, s * 0.16], 0.014, 0.014, primaryMat, 8);
    }

    // Rugged Heavy-Duty Cast Adventure Swingarm & Rear Shock Spring
    const swingarmGeo = makeExtrudedPanel([
        [-0.86, 0.27],
        [-0.22, 0.36],
        [-0.20, 0.48],
        [-0.48, 0.46],
        [-0.84, 0.40]
    ], 0.042, 0.008);
    for (const s of [-1, 1]) {
        mk(frameGrp, swingarmGeo, frameMat, 0, 0, s * 0.185);
        mk(frameGrp, new THREE.CylinderGeometry(0.052, 0.052, 0.048, 14), alloyMat, -0.22, 0.42, s * 0.208, Math.PI * 0.5, 0, 0);
    }
    // Central angled mono-shock damper linking swingarm to subframe
    addStrut(frameGrp, [-0.46, 0.48, 0], [-0.24, 0.68, 0], 0.042, 0.042, secondaryMat, 10);
    addStrut(frameGrp, [-0.46, 0.48, 0], [-0.24, 0.68, 0], 0.022, 0.022, frameMat, 8);

    /* 2. Armored Perforated Sand Belly Bash / Skid Plate */
    const skidSideGeo = makeExtrudedPanel([
        [0.08, 0.20],
        [0.44, 0.22],
        [0.64, 0.38],
        [0.58, 0.45],
        [0.36, 0.31],
        [0.10, 0.29]
    ], 0.030, 0.006);
    for (const s of [-1, 1]) {
        mk(frameGrp, skidSideGeo, secondaryMat, 0, 0, s * 0.185);
        // Dark skid-plate ventilation slots
        for (let k = 0; k < 3; k++) {
            mk(frameGrp, new THREE.BoxGeometry(0.042, 0.022, 0.036), ventMat, 0.22 + k * 0.085, 0.25 + k * 0.015, s * 0.190, 0, 0, 0.25);
        }
    }
    // Underbelly & forward bash-guard floor plate
    mk(frameGrp, new THREE.BoxGeometry(0.46, 0.045, 0.34), secondaryMat, 0.28, 0.21, 0, 0, 0, 0.08);
    mk(frameGrp, new THREE.BoxGeometry(0.30, 0.042, 0.32), secondaryMat, 0.54, 0.33, 0, 0, 0, 0.72);
    mk(frameGrp, new THREE.BoxGeometry(0.18, 0.052, 0.22), ventMat, 0.56, 0.34, 0, 0, 0, 0.72);

    /* 3. Sculpted Sand Adventure Tank, Olive Side Shrouds, Stepped Saddle & Rear Expedition Rack */
    const bodyGrp = new THREE.Group();
    group.add(bodyGrp);

    // Tall Sculpted Desert-Sand Adventure Tank Bulges
    const tankSideGeo = makeExtrudedPanel([
        [-0.08, 0.74],
        [0.08, 0.96],
        [0.28, 1.03],
        [0.48, 0.98],
        [0.58, 0.85],
        [0.42, 0.74],
        [0.06, 0.72]
    ], 0.165, 0.038);
    for (const s of [-1, 1]) {
        mk(bodyGrp, tankSideGeo, secondaryMat, 0, 0, s * 0.115, s * 0.06, s * -0.05, 0);
        // Dark rubber off-road knee grip pads along lower tank flanks
        mk(bodyGrp, new THREE.BoxGeometry(0.24, 0.11, 0.025), seatMat, 0.08, 0.82, s * 0.205, s * 0.08, s * -0.06, -0.18);
        // Sand radiator cheek shroud tucked neatly inside the upper olive crash cage
        const shroudGeo = makeExtrudedPanel([
            [0.34, 0.62],
            [0.54, 0.73],
            [0.64, 0.68],
            [0.48, 0.50]
        ], 0.032, 0.008);
        mk(bodyGrp, shroudGeo, secondaryMat, 0, 0, s * 0.205, s * -0.04, s * -0.10, 0);
    }

    // Center Olive/Charcoal Tank Spine & Flush Alloy Cap
    const tankSpineGeo = makeExtrudedPanel([
        [-0.06, 0.76],
        [0.09, 0.98],
        [0.28, 1.045],
        [0.48, 0.99],
        [0.58, 0.86],
        [0.05, 0.74]
    ], 0.125, 0.020);
    mk(bodyGrp, tankSpineGeo, oliveDarkMat, 0, 0, 0);
    mk(bodyGrp, new THREE.CylinderGeometry(0.052, 0.054, 0.020, 16), alloyMat, 0.27, 1.055, 0, 0, 0, -0.05);
    mk(bodyGrp, new THREE.CylinderGeometry(0.034, 0.034, 0.024, 14), frameMat, 0.27, 1.058, 0, 0, 0, -0.05);

    // Stepped Two-Piece Upright Adventure Seat
    mk(bodyGrp, new THREE.BoxGeometry(0.36, 0.085, 0.26), seatMat, -0.20, 0.74, 0, 0, 0, -0.05);
    mk(bodyGrp, new THREE.BoxGeometry(0.12, 0.075, 0.22), seatMat, -0.39, 0.79, 0, 0, 0, -0.34);
    mk(bodyGrp, new THREE.BoxGeometry(0.24, 0.072, 0.22), seatMat, -0.54, 0.86, 0, 0, 0, -0.10);

    // Tail Under-Cowl & LED Brake Lamp
    mk(bodyGrp, new THREE.BoxGeometry(0.46, 0.08, 0.20), primaryMat, -0.66, 0.82, 0, 0, 0, -0.14);
    mk(bodyGrp, new THREE.BoxGeometry(0.05, 0.052, 0.16), tailLightMat, -0.895, 0.86, 0, 0, 0, -0.18);

    /* 4. Open Tubular Olive Rear Expedition Rack & Twin Strapped Sand Side Panniers */
    const rackGrp = new THREE.Group();
    group.add(rackGrp);

    // Open rectangular tubular luggage grid right behind the pillion seat (matches Top View!)
    const rackY = 0.905;
    addStrut(rackGrp, [-0.62, rackY, -0.145], [-0.94, rackY + 0.02, -0.13], 0.014, 0.014, primaryMat, 8);
    addStrut(rackGrp, [-0.62, rackY, 0.145], [-0.94, rackY + 0.02, 0.13], 0.014, 0.014, primaryMat, 8);
    addStrut(rackGrp, [-0.62, rackY, -0.145], [-0.62, rackY, 0.145], 0.014, 0.014, primaryMat, 8);
    addStrut(rackGrp, [-0.94, rackY + 0.02, -0.13], [-0.94, rackY + 0.02, 0.13], 0.014, 0.014, primaryMat, 8);
    // Internal X-bracing & crossbars of the expedition luggage grid
    addStrut(rackGrp, [-0.64, rackY, -0.13], [-0.92, rackY + 0.02, 0.12], 0.010, 0.010, oliveDarkMat, 6);
    addStrut(rackGrp, [-0.64, rackY, 0.13], [-0.92, rackY + 0.02, -0.12], 0.010, 0.010, oliveDarkMat, 6);
    addStrut(rackGrp, [-0.78, rackY + 0.01, -0.138], [-0.78, rackY + 0.01, 0.138], 0.010, 0.010, oliveDarkMat, 6);
    // Grab handles flanking the rear rack
    for (const s of [-1, 1]) {
        addStrut(rackGrp, [-0.56, 0.87, s * 0.155], [-0.88, 0.91, s * 0.155], 0.013, 0.013, frameMat, 6);
    }

    // Twin Rugged Desert-Sand Weather-Sealed Expedition Side Panniers with Vertical Charcoal Straps
    for (const s of [-1, 1]) {
        addStrut(rackGrp, [-0.56, 0.78, s * 0.14], [-0.58, 0.70, s * 0.21], 0.012, 0.012, primaryMat, 6);
        addStrut(rackGrp, [-0.80, 0.86, s * 0.13], [-0.80, 0.76, s * 0.21], 0.012, 0.012, primaryMat, 6);

        const pGrp = new THREE.Group();
        pGrp.position.set(-0.69, 0.71, s * 0.265);
        pGrp.rotation.set(s * -0.04, 0, -0.10);
        rackGrp.add(pGrp);

        // Desert-sand molded expedition case body + charcoal armored lid & corner guards
        mk(pGrp, new THREE.BoxGeometry(0.35, 0.23, 0.135), secondaryMat, 0, 0, 0);
        mk(pGrp, new THREE.BoxGeometry(0.362, 0.044, 0.144), frameMat, 0, 0.122, 0);
        mk(pGrp, new THREE.BoxGeometry(0.358, 0.028, 0.142), frameMat, 0, -0.112, 0);
        // Corner vertical armor bumpers
        mk(pGrp, new THREE.BoxGeometry(0.032, 0.22, 0.144), frameMat, -0.168, 0, 0);
        mk(pGrp, new THREE.BoxGeometry(0.032, 0.22, 0.144), frameMat, 0.168, 0, 0);
        // Twin vertical dark retention straps & alloy expedition clasps
        for (const sx of [-0.08, 0.08]) {
            mk(pGrp, new THREE.BoxGeometry(0.026, 0.236, 0.146), strapMat, sx, 0, 0);
            mk(pGrp, new THREE.BoxGeometry(0.034, 0.038, 0.022), alloyMat, sx, 0.078, s * 0.072);
        }
        // Subtle olive side relief strip
        mk(pGrp, new THREE.BoxGeometry(0.24, 0.022, 0.010), primaryMat, 0, -0.02, s * 0.070);
    }

    /* 5. Iconic Pointed Olive Adventure Beak, Rectangular Twin-LED Rally Headlight & Tall Windscreen */
    // Pointed ADV Upper Beak jutting out cleanly below the headlight!
    const beakGeo = makeExtrudedPanel([
        [0.64, 0.76],
        [0.88, 0.85],
        [1.18, 0.77],
        [1.14, 0.74],
        [0.86, 0.79],
        [0.68, 0.72]
    ], 0.21, 0.014);
    mk(bodyGrp, beakGeo, primaryMat, 0, 0, 0);

    // Sculpted Olive Upper Wing Cheeks bridging tank shroud into the beak
    const cheekGeo = makeExtrudedPanel([
        [0.44, 0.78],
        [0.66, 0.84],
        [0.92, 0.82],
        [0.84, 0.75],
        [0.54, 0.72]
    ], 0.036, 0.008);
    for (const s of [-1, 1]) {
        mk(bodyGrp, cheekGeo, primaryMat, 0, 0, s * 0.185, s * 0.08, s * -0.18, 0);
    }

    // Upright Rally Headlight Mask (Desert-Sand Side Cowls + Dark Recessed Bezel + Twin Rectangular LEDs)
    const maskGeo = makeExtrudedPanel([
        [0.68, 0.84],
        [0.82, 1.04],
        [0.95, 1.00],
        [1.00, 0.86],
        [0.86, 0.82]
    ], 0.25, 0.022);
    mk(bodyGrp, maskGeo, secondaryMat, 0, 0, 0);

    // Wide Dark Recessed Rally Headlight Housing & Twin Bright Rectangular LED Optics
    mk(bodyGrp, new THREE.BoxGeometry(0.08, 0.115, 0.205), frameMat, 0.965, 0.925, 0, 0, 0, -0.24);
    mk(bodyGrp, new THREE.BoxGeometry(0.04, 0.072, 0.074), headLightMat, 0.996, 0.928, -0.048, 0, 0, -0.24);
    mk(bodyGrp, new THREE.BoxGeometry(0.04, 0.072, 0.074), headLightMat, 0.996, 0.928, 0.048, 0, 0, -0.24);

    // Tall Upright Transparent Adventure Rally Windscreen + Mounting Brackets
    const screenMesh = new THREE.Mesh(makeRallyWindshieldGeometry(), windshieldMat);
    bodyGrp.add(screenMesh);
    for (const s of [-1, 1]) {
        addStrut(bodyGrp, [0.85, 0.98, s * 0.105], [0.78, 1.16, s * 0.095], 0.010, 0.010, frameMat, 6);
    }

    /* 6. Upright Rally Navigation Tower, TFT Dash & Wide Adventure Bars with Olive Handguards */
    mk(bodyGrp, new THREE.BoxGeometry(0.09, 0.11, 0.19), frameMat, 0.76, 1.05, 0, 0, 0, -0.32);
    mk(bodyGrp, new THREE.BoxGeometry(0.016, 0.082, 0.155), dashGlowMat, 0.715, 1.06, 0, 0, 0, -0.32);

    // Raised handlebar clamps + wide upright adventure bar + wrap-around olive brush handguards!
    for (const s of [-1, 1]) {
        addStrut(bodyGrp, [0.58, 0.89, s * 0.06], [0.55, 0.98, s * 0.07], 0.018, 0.020, alloyMat, 8);
        addStrut(bodyGrp, [0.55, 0.98, s * 0.06], [0.52, 1.01, s * 0.25], 0.015, 0.016, frameMat, 8);
        addStrut(bodyGrp, [0.52, 1.01, s * 0.25], [0.49, 1.00, s * 0.43], 0.015, 0.015, frameMat, 8);
        // Grips
        addStrut(bodyGrp, [0.51, 1.006, s * 0.29], [0.49, 1.00, s * 0.425], 0.022, 0.022, seatMat, 10);
        // Olive Wrap-Around Brush / Knuckle Handguards
        mk(bodyGrp, new THREE.BoxGeometry(0.045, 0.082, 0.155), primaryMat, 0.565, 1.015, s * 0.365, s * 0.10, s * -0.18, -0.14);
        addStrut(bodyGrp, [0.53, 1.01, s * 0.24], [0.57, 1.015, s * 0.295], 0.010, 0.010, frameMat, 6);
        addStrut(bodyGrp, [0.49, 1.00, s * 0.43], [0.55, 1.01, s * 0.435], 0.010, 0.010, frameMat, 6);
    }

    // Hardpoints for all 4 modular component assemblies (standardized to fit any compatible part!)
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
            auraSize: [2.05, 1.12]
        },
        shear: {
            forkTop: [0.60, 0.87, 0.148],
            forkMid: [0.75, 0.55, 0.148],
            forkBot: [0.87, 0.29, 0.148],
            pivotPos: [0.86, 0.27, 0.345],
            hasFender: true
        },
        dampener: {
            pos: [0.87, 0.31, 0],
            spanWidth: 0.29
        }
    };

    return { group, hardpoints };
}