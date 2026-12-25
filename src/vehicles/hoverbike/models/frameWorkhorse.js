/**
 * Mid-Tier Heavy Hauler Frame 3D Model: Bastion Heavy Works — "The Workhorse"
 *
 * Sculpted to match the Gunmetal & Amber Heavy Industrial Freight & Towing Concept Sheet:
 *  - Squared-off heavy gunmetal front cowl with twin circular warm-LED headlights inside an
 *    amber tubular protective face-guard and compact upright transparent windscreen
 *  - Wide industrial handlebars with charcoal knuckle handguards and rugged TFT telemetry dash
 *  - Thick amber tubular exoskeleton crash-cage framing the massive Industrial EV Battery Vault
 *  - Wide flat textured metal rider floorboards flanking both lower sides of the battery bay
 *  - Stepped utility saddle with amber rear bolster rail
 *  - Extended Heavy Freight Flatbed deck with yellow/charcoal hazard side skirts, amber tubular
 *    cargo rails, heavy rear tow pintle/hitch, twin utility taillights, and strapped modular crates
 */

import * as THREE from 'three';
import { mk, makeExtrudedPanel, addStrut } from './helpers.js';

/**
 * Forward-facing compact upright industrial windscreen built directly in bike local space
 * (+X = forward, +Y = up, +Z = right) so orientation & transparency stay exact.
 */
function makeWorkhorseWindshieldGeometry() {
    const segU = 12;
    const segV = 10;
    const pos = [];
    const uvs = [];
    const idx = [];

    for (let iv = 0; iv <= segV; iv++) {
        const vRaw = iv / segV;
        for (let iu = 0; iu <= segU; iu++) {
            const u = (iu / segU) * 2 - 1;
            const u2 = u * u;
            const v = vRaw * (1 - 0.08 * u2);

            const halfW = 0.138 * (1 - 0.18 * v);
            const z = u * halfW;

            const xBase = 0.895 - 0.036 * u2;
            const xTop = 0.760 - 0.022 * u2;
            const x = xBase + (xTop - xBase) * v + 0.012 * Math.sin(v * Math.PI) * (1 - u2);

            const yBase = 0.995 + 0.010 * (1 - u2);
            const yTop = 1.245 + 0.020 * (1 - u2);
            const y = yBase + (yTop - yBase) * v + 0.010 * Math.sin(v * Math.PI) * (1 - 0.5 * u2);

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
 * Build the Bastion Heavy Works — "The Workhorse" Gunmetal & Amber Heavy Hauler Frame & Hardpoints.
 */
export function buildBastionWorkhorseFrame(ctx) {
    const {
        primaryMat,    // Matte industrial gunmetal (#434a54)
        secondaryMat,  // Industrial ochre/amber roll-cage & trim (#c98830)
        frameMat,      // Heavy dark steel chassis (#252a31)
        alloyMat,
        seatMat,
        ventMat,
        windshieldMat,
        tailLightMat,
        dashGlowMat
    } = ctx.mats;

    const crateDarkMat = new THREE.MeshStandardMaterial({
        color: '#4e565e',
        metalness: 0.25,
        roughness: 0.65
    });
    const crateTanMat = new THREE.MeshStandardMaterial({
        color: '#8e7c5a',
        metalness: 0.16,
        roughness: 0.72
    });
    const hazardMat = new THREE.MeshStandardMaterial({
        color: '#eab308',
        metalness: 0.15,
        roughness: 0.42
    });
    const strapMat = new THREE.MeshStandardMaterial({
        color: '#1b1f25',
        metalness: 0.20,
        roughness: 0.80
    });
    const warmLampMat = new THREE.MeshBasicMaterial({ color: '#fef08a' });

    const group = new THREE.Group();
    group.name = 'Frame_BastionWorkhorse';

    /* 1. Heavy Industrial Spine, Amber Tubular Roll-Cage & Rider Floorboards */
    const frameGrp = new THREE.Group();
    group.add(frameGrp);

    // Massive dark steel lower spine, steering column & beefy triple clamps
    mk(frameGrp, new THREE.BoxGeometry(1.10, 0.22, 0.28), frameMat, 0.06, 0.44, 0);
    addStrut(frameGrp, [0.60, 0.88, 0], [0.69, 0.68, 0], 0.048, 0.048, frameMat, 12);
    mk(frameGrp, new THREE.BoxGeometry(0.12, 0.036, 0.39), frameMat, 0.61, 0.87, 0, 0, 0, -0.34);
    mk(frameGrp, new THREE.BoxGeometry(0.12, 0.038, 0.39), frameMat, 0.68, 0.69, 0, 0, 0, -0.34);

    // Iconic Heavy Amber Tubular Exoskeleton Crash-Cage framing the Battery Vault & Chassis
    for (const s of [-1, 1]) {
        const zIn = s * 0.19;
        const zCage = s * 0.275;

        // Upper & lower perimeter amber cage rails around the Industrial EV Battery Vault
        addStrut(frameGrp, [0.56, 0.78, zCage], [0.22, 0.78, zCage], 0.022, 0.022, secondaryMat, 10);
        addStrut(frameGrp, [0.22, 0.78, zCage], [-0.14, 0.64, zCage], 0.022, 0.022, secondaryMat, 10);
        addStrut(frameGrp, [-0.14, 0.64, zCage], [-0.22, 0.34, zCage], 0.022, 0.022, secondaryMat, 10);
        addStrut(frameGrp, [-0.22, 0.34, zCage], [0.46, 0.32, zCage], 0.022, 0.022, secondaryMat, 10);
        addStrut(frameGrp, [0.46, 0.32, zCage], [0.56, 0.78, zCage], 0.022, 0.022, secondaryMat, 10);

        // Diagonal gusset bar & upper backbone link tying crash cage into steering head & seat frame
        addStrut(frameGrp, [0.52, 0.64, zCage], [-0.18, 0.44, zCage], 0.017, 0.017, secondaryMat, 8);
        addStrut(frameGrp, [0.22, 0.78, zCage], [0.58, 0.86, zIn], 0.018, 0.018, secondaryMat, 8);
        addStrut(frameGrp, [-0.14, 0.64, zCage], [-0.42, 0.76, s * 0.22], 0.018, 0.018, secondaryMat, 8);

        // Steel mounting standoffs from inner spine to amber cage
        addStrut(frameGrp, [0.44, 0.34, zIn], [0.46, 0.32, zCage], 0.016, 0.016, frameMat, 8);
        addStrut(frameGrp, [-0.18, 0.35, zIn], [-0.22, 0.34, zCage], 0.016, 0.016, frameMat, 8);
        addStrut(frameGrp, [0.52, 0.76, zIn], [0.56, 0.78, zCage], 0.016, 0.016, frameMat, 8);

        // Wide Industrial Flat Metal Rider Floorboards along both lower sides of the battery vault!
        mk(frameGrp, new THREE.BoxGeometry(0.48, 0.036, 0.14), frameMat, 0.12, 0.27, s * 0.295);
        mk(frameGrp, new THREE.BoxGeometry(0.44, 0.016, 0.11), alloyMat, 0.12, 0.292, s * 0.295);
        for (let rib = -2; rib <= 2; rib++) {
            mk(frameGrp, new THREE.BoxGeometry(0.024, 0.014, 0.105), seatMat, 0.12 + rib * 0.085, 0.300, s * 0.295);
        }

        // Heavy-Duty Box-Section Rear Subframe Girder supporting the Freight Flatbed & Rear Null Drive
        const girderGeo = makeExtrudedPanel([
            [-1.10, 0.60],
            [-0.40, 0.60],
            [-0.22, 0.42],
            [-0.26, 0.33],
            [-0.50, 0.50],
            [-1.08, 0.52]
        ], 0.044, 0.007);
        mk(frameGrp, girderGeo, frameMat, 0, 0, s * 0.205);
    }

    // Rear heavy coil-over shock struts supporting the flatbed load
    for (const s of [-1, 1]) {
        addStrut(frameGrp, [-0.36, 0.42, s * 0.19], [-0.46, 0.62, s * 0.20], 0.036, 0.036, secondaryMat, 10);
        addStrut(frameGrp, [-0.36, 0.42, s * 0.19], [-0.46, 0.62, s * 0.20], 0.018, 0.018, frameMat, 8);
    }

    // Thick armored dark-steel underbelly skid plate shielding the battery vault
    mk(frameGrp, new THREE.BoxGeometry(0.76, 0.055, 0.42), frameMat, 0.12, 0.24, 0);

    /* 2. Industrial Tank Housing, Heavy Nose Cowl, Twin Round Headlights & Upright Windscreen */
    const bodyGrp = new THREE.Group();
    group.add(bodyGrp);

    // Faceted Gunmetal Upper Tank / Auxiliary Power Shroud
    const tankGeo = makeExtrudedPanel([
        [-0.08, 0.72],
        [0.08, 0.91],
        [0.30, 0.96],
        [0.50, 0.92],
        [0.58, 0.80],
        [0.42, 0.72],
        [0.04, 0.70]
    ], 0.32, 0.024);
    mk(bodyGrp, tankGeo, primaryMat, 0, 0, 0);
    mk(bodyGrp, new THREE.BoxGeometry(0.36, 0.036, 0.15), frameMat, 0.26, 0.968, 0, 0, 0, 0.06);
    mk(bodyGrp, new THREE.CylinderGeometry(0.048, 0.050, 0.022, 16), alloyMat, 0.26, 0.985, 0);

    // Side armored cheek plates linking steering head to the heavy nose
    const cheekGeo = makeExtrudedPanel([
        [0.44, 0.76],
        [0.64, 0.92],
        [0.92, 0.94],
        [0.96, 0.74],
        [0.68, 0.66]
    ], 0.052, 0.010);
    for (const s of [-1, 1]) {
        mk(bodyGrp, cheekGeo, primaryMat, 0, 0, s * 0.185);
        mk(bodyGrp, new THREE.BoxGeometry(0.16, 0.024, 0.014), secondaryMat, 0.74, 0.84, s * 0.218, 0, 0, -0.35);
    }

    // Squared-Off Industrial Headlight Housing + Twin Circular Warm Halogen-LED Lamps
    mk(bodyGrp, new THREE.BoxGeometry(0.30, 0.24, 0.34), primaryMat, 0.83, 0.87, 0, 0, 0, -0.18);
    mk(bodyGrp, new THREE.BoxGeometry(0.05, 0.18, 0.28), ventMat, 0.965, 0.865, 0, 0, 0, -0.18);
    for (const s of [-1, 1]) {
        mk(bodyGrp, new THREE.CylinderGeometry(0.062, 0.062, 0.04, 16), frameMat, 0.975, 0.865, s * 0.072, 0, 0, Math.PI * 0.5);
        mk(bodyGrp, new THREE.CylinderGeometry(0.048, 0.048, 0.046, 16), warmLampMat, 0.980, 0.865, s * 0.072, 0, 0, Math.PI * 0.5);
    }

    // Signature Rectangular Amber Tubular Face-Guard Cage around the Twin Headlights!
    const fgXTop = 0.995;
    const fgXBot = 1.035;
    const fgYTop = 0.965;
    const fgYBot = 0.755;
    const fgZ = 0.195;
    addStrut(bodyGrp, [fgXTop, fgYTop, -fgZ], [fgXTop, fgYTop, fgZ], 0.017, 0.017, secondaryMat, 8);
    addStrut(bodyGrp, [fgXBot, fgYBot, -fgZ], [fgXBot, fgYBot, fgZ], 0.017, 0.017, secondaryMat, 8);
    for (const s of [-1, 1]) {
        addStrut(bodyGrp, [fgXTop, fgYTop, s * fgZ], [fgXBot, fgYBot, s * fgZ], 0.017, 0.017, secondaryMat, 8);
        addStrut(bodyGrp, [fgXTop, fgYTop, s * fgZ], [0.68, 0.94, s * 0.185], 0.016, 0.016, secondaryMat, 8);
        addStrut(bodyGrp, [fgXBot, fgYBot, s * fgZ], [0.76, 0.71, s * 0.185], 0.016, 0.016, secondaryMat, 8);
    }

    // Compact Upright Transparent Industrial Windscreen
    const screenMesh = new THREE.Mesh(makeWorkhorseWindshieldGeometry(), windshieldMat);
    bodyGrp.add(screenMesh);
    for (const s of [-1, 1]) {
        addStrut(bodyGrp, [0.85, 1.00, s * 0.105], [0.79, 1.14, s * 0.098], 0.010, 0.010, frameMat, 6);
    }

    // Heavy Cockpit Dash & Wide Industrial Handlebars with Charcoal Brush Handguards
    mk(bodyGrp, new THREE.BoxGeometry(0.10, 0.095, 0.21), frameMat, 0.76, 1.02, 0, 0, 0, -0.35);
    mk(bodyGrp, new THREE.BoxGeometry(0.016, 0.070, 0.17), dashGlowMat, 0.71, 1.03, 0, 0, 0, -0.35);

    for (const s of [-1, 1]) {
        addStrut(bodyGrp, [0.60, 0.87, s * 0.065], [0.56, 0.97, s * 0.075], 0.019, 0.021, alloyMat, 8);
        addStrut(bodyGrp, [0.56, 0.97, s * 0.065], [0.53, 1.00, s * 0.27], 0.016, 0.017, frameMat, 8);
        addStrut(bodyGrp, [0.53, 1.00, s * 0.27], [0.50, 0.99, s * 0.44], 0.016, 0.016, frameMat, 8);
        addStrut(bodyGrp, [0.52, 0.995, s * 0.30], [0.50, 0.99, s * 0.435], 0.023, 0.023, seatMat, 10);
        // Chunky gunmetal knuckle handguards
        mk(bodyGrp, new THREE.BoxGeometry(0.048, 0.084, 0.155), primaryMat, 0.575, 1.00, s * 0.375, s * 0.08, s * -0.15, -0.14);
        addStrut(bodyGrp, [0.54, 1.00, s * 0.26], [0.58, 1.00, s * 0.305], 0.010, 0.010, frameMat, 6);
        addStrut(bodyGrp, [0.50, 0.99, s * 0.44], [0.56, 1.00, s * 0.445], 0.010, 0.010, frameMat, 6);
    }

    // Rider Utility Saddle + Amber Backrest Roll-Bar Hoop
    mk(bodyGrp, new THREE.BoxGeometry(0.36, 0.085, 0.27), seatMat, -0.20, 0.74, 0, 0, 0, -0.04);
    mk(bodyGrp, new THREE.BoxGeometry(0.11, 0.135, 0.25), seatMat, -0.39, 0.80, 0, 0, 0, -0.22);
    // Amber bolster hoop rising cleanly behind rider seat & framing the front of the flatbed
    addStrut(bodyGrp, [-0.43, 0.72, -0.19], [-0.45, 0.91, -0.17], 0.018, 0.018, secondaryMat, 8);
    addStrut(bodyGrp, [-0.43, 0.72, 0.19], [-0.45, 0.91, 0.17], 0.018, 0.018, secondaryMat, 8);
    addStrut(bodyGrp, [-0.45, 0.91, -0.17], [-0.45, 0.91, 0.17], 0.018, 0.018, secondaryMat, 8);

    /* 3. Extended Heavy Freight Flatbed, Amber Rails, Hazard Skirts, Rear Tow Hitch & Cargo Crates */
    const bedGrp = new THREE.Group();
    group.add(bedGrp);

    // Main Industrial Flatbed Deck (`x = -1.14 .. -0.42`, width `0.68 m`)
    mk(bedGrp, new THREE.BoxGeometry(0.74, 0.075, 0.70), frameMat, -0.78, 0.675, 0);
    mk(bedGrp, new THREE.BoxGeometry(0.70, 0.020, 0.64), primaryMat, -0.78, 0.718, 0);

    // Side Utility Skirts with Diagonal Amber Hazard Chevrons & Rear Bumper Taillights
    for (const s of [-1, 1]) {
        mk(bedGrp, new THREE.BoxGeometry(0.74, 0.068, 0.022), frameMat, -0.78, 0.675, s * 0.355);
        for (let hz = 0; hz < 5; hz++) {
            mk(bedGrp, new THREE.BoxGeometry(0.036, 0.052, 0.026), hazardMat, -1.04 + hz * 0.125, 0.675, s * 0.358, 0, 0, -0.45);
        }
        // Perimeter amber tubular cargo tie-down rail along each side of the flatbed
        addStrut(bedGrp, [-0.44, 0.81, s * 0.335], [-1.12, 0.81, s * 0.335], 0.014, 0.014, secondaryMat, 8);
        for (const px of [-0.46, -0.68, -0.90, -1.11]) {
            addStrut(bedGrp, [px, 0.71, s * 0.335], [px, 0.81, s * 0.335], 0.013, 0.013, secondaryMat, 6);
        }
    }
    // Rear amber rail bar, heavy tow pintle hook & dual rear taillights
    addStrut(bedGrp, [-1.12, 0.81, -0.335], [-1.12, 0.81, 0.335], 0.014, 0.014, secondaryMat, 8);
    mk(bedGrp, new THREE.BoxGeometry(0.04, 0.048, 0.14), tailLightMat, -1.155, 0.685, -0.22);
    mk(bedGrp, new THREE.BoxGeometry(0.04, 0.048, 0.14), tailLightMat, -1.155, 0.685, 0.22);
    mk(bedGrp, new THREE.BoxGeometry(0.04, 0.038, 0.12), hazardMat, -1.155, 0.685, 0);

    // Heavy Rear Tow Rig / Pintle Hitch Assembly extending from rear beam (`x = -1.17`)
    mk(bedGrp, new THREE.BoxGeometry(0.09, 0.09, 0.16), frameMat, -1.14, 0.615, 0);
    mk(bedGrp, new THREE.TorusGeometry(0.042, 0.013, 8, 16), alloyMat, -1.19, 0.605, 0, Math.PI * 0.5, 0, 0);
    // Side under-bed tow tie-down eye rings
    for (const s of [-1, 1]) {
        mk(bedGrp, new THREE.TorusGeometry(0.028, 0.009, 6, 12), frameMat, -1.04, 0.61, s * 0.31);
    }

    // Modular Secured Industrial Freight Crates on the Flatbed (matching Top, Side & 3/4 Views!)
    // Crate 1: Large heavy dark-gunmetal chest (front-left)
    mk(bedGrp, new THREE.BoxGeometry(0.32, 0.28, 0.31), crateDarkMat, -0.63, 0.865, -0.13);
    mk(bedGrp, new THREE.BoxGeometry(0.335, 0.042, 0.325), frameMat, -0.63, 0.995, -0.13);
    mk(bedGrp, new THREE.BoxGeometry(0.026, 0.27, 0.322), frameMat, -0.475, 0.865, -0.13);
    mk(bedGrp, new THREE.BoxGeometry(0.026, 0.27, 0.322), frameMat, -0.785, 0.865, -0.13);
    mk(bedGrp, new THREE.BoxGeometry(0.18, 0.028, 0.024), alloyMat, -0.63, 0.96, -0.292);

    // Crate 2: Medium dark-gunmetal tactical case (rear-left)
    mk(bedGrp, new THREE.BoxGeometry(0.25, 0.22, 0.27), crateDarkMat, -0.95, 0.835, -0.15);
    mk(bedGrp, new THREE.BoxGeometry(0.264, 0.036, 0.284), frameMat, -0.95, 0.94, -0.15);
    mk(bedGrp, new THREE.BoxGeometry(0.024, 0.21, 0.280), frameMat, -1.072, 0.835, -0.15);

    // Crate 3: Rugged tan/khaki industrial supply crate (front-right)
    mk(bedGrp, new THREE.BoxGeometry(0.27, 0.19, 0.23), crateTanMat, -0.62, 0.820, 0.175);
    mk(bedGrp, new THREE.BoxGeometry(0.284, 0.034, 0.244), frameMat, -0.62, 0.910, 0.175);
    mk(bedGrp, new THREE.BoxGeometry(0.026, 0.18, 0.240), frameMat, -0.488, 0.820, 0.175);
    mk(bedGrp, new THREE.BoxGeometry(0.026, 0.18, 0.240), frameMat, -0.752, 0.820, 0.175);

    // Crate 4: Low dark-gunmetal tools/parts container (rear-right)
    mk(bedGrp, new THREE.BoxGeometry(0.26, 0.14, 0.23), crateDarkMat, -0.94, 0.795, 0.175);
    mk(bedGrp, new THREE.BoxGeometry(0.272, 0.028, 0.242), frameMat, -0.94, 0.862, 0.175);

    // Criss-crossing heavy black lashing straps tying crates down to the flatbed amber rails
    addStrut(bedGrp, [-0.52, 0.79, 0.33], [-0.63, 1.02, -0.12], 0.011, 0.011, strapMat, 6);
    addStrut(bedGrp, [-0.63, 1.02, -0.12], [-0.74, 0.79, -0.33], 0.011, 0.011, strapMat, 6);
    addStrut(bedGrp, [-0.84, 0.79, 0.33], [-0.95, 0.96, -0.14], 0.011, 0.011, strapMat, 6);
    addStrut(bedGrp, [-0.95, 0.96, -0.14], [-1.05, 0.79, -0.33], 0.011, 0.011, strapMat, 6);

    // Hardpoints tailored to the Workhorse's heavy industrial proportions
    const hardpoints = {
        battery: {
            pos: [0.12, 0.49, 0]
        },
        nullDrive: {
            mainPod: [-0.78, 0.36, 0],
            sidePodX: -0.14,
            sidePodY: 0.23,
            sidePodZ: 0.24,
            rearHub: [-0.84, 0.36, 0],
            conduitTargets: [
                [-0.24, 0.36, 0.18],
                [-0.18, 0.33, 0.19]
            ],
            auraPos: [-0.36, 0.06, 0],
            auraSize: [2.28, 1.26]
        },
        shear: {
            forkTop: [0.64, 0.85, 0.165],
            forkMid: [0.79, 0.55, 0.165],
            forkBot: [0.92, 0.29, 0.165],
            pivotPos: [0.91, 0.27, 0.34],
            hasFender: false
        },
        dampener: {
            pos: [0.92, 0.31, 0],
            spanWidth: 0.32
        }
    };

    return { group, hardpoints };
}