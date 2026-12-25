/**
 * Hoverbike Front Shear (Steering & Vectoring Assembly) 3D Model Registry
 *
 * Snaps cleanly onto `hardpoints.shear` provided by the installed Frame model
 * and returns `{ group, shearPivots }` so turning [A]/[D] and braking [S] dynamically
 * articulate any installed Shear assembly.
 * Register new Shear designs with `registerShearModel(shearId, fn)`.
 */

import * as THREE from 'three';
import { mk, makeExtrudedPanel, addStrut } from './helpers.js';

/**
 * Starter Shear: Viceroy Glide-1 Shear
 */
function buildViceroyGlide1Shear(ctx, hardpoints) {
    const { primaryMat, secondaryMat, frameMat, alloyMat } = ctx.mats;
    const hp = hardpoints?.shear || {};

    const forkTop = hp.forkTop || [0.58, 0.83, 0.145];
    const forkMid = hp.forkMid || [0.73, 0.54, 0.145];
    const forkBot = hp.forkBot || [0.86, 0.29, 0.145];
    const pivotPos = hp.pivotPos || [0.85, 0.27, 0.34];
    const hasFender = hp.hasFender !== false;

    const group = new THREE.Group();
    group.name = 'Shear_ViceroyGlide1';

    if (hasFender) {
        const fenderGeo = makeExtrudedPanel([
            [0.64, 0.54],
            [0.78, 0.65],
            [0.98, 0.65],
            [1.10, 0.60],
            [1.00, 0.58],
            [0.82, 0.59],
            [0.70, 0.50]
        ], 0.22, 0.014);
        mk(group, fenderGeo, primaryMat, 0, 0, 0);
    }

    for (const s of [-1, 1]) {
        addStrut(
            group,
            [forkTop[0], forkTop[1], s * forkTop[2]],
            [forkMid[0], forkMid[1], s * forkMid[2]],
            0.028, 0.026, frameMat, 10
        );
        addStrut(
            group,
            [forkMid[0], forkMid[1], s * forkMid[2]],
            [forkBot[0], forkBot[1], s * forkBot[2]],
            0.020, 0.022, alloyMat, 10
        );
        mk(group, new THREE.BoxGeometry(0.085, 0.09, 0.065), frameMat, forkBot[0], forkBot[1], s * forkBot[2]);
    }

    const shearPivots = [];
    const outerPlateGeo = makeExtrudedPanel([
        [-0.14, -0.07],
        [0.14, -0.10],
        [0.18, 0.08],
        [0.02, 0.13],
        [-0.14, 0.05]
    ], 0.026, 0.006);

    const lowerFlapGeo = makeExtrudedPanel([
        [-0.22, -0.03],
        [0.08, -0.11],
        [0.16, -0.06],
        [-0.10, 0.04]
    ], 0.036, 0.006);

    for (const s of [-1, 1]) {
        addStrut(
            group,
            [forkBot[0], forkBot[1], s * (forkBot[2] + 0.015)],
            [pivotPos[0], pivotPos[1] - 0.01, s * (pivotPos[2] - 0.01)],
            0.018, 0.016, alloyMat, 8
        );
        addStrut(
            group,
            [forkBot[0] - 0.08, forkBot[1] + 0.11, s * (forkBot[2] + 0.015)],
            [pivotPos[0] - 0.01, pivotPos[1] + 0.05, s * (pivotPos[2] - 0.02)],
            0.012, 0.012, frameMat, 6
        );

        const pv = new THREE.Group();
        pv.position.set(pivotPos[0], pivotPos[1], s * pivotPos[2]);
        pv.userData.side = s;

        mk(pv, outerPlateGeo, frameMat, 0, 0, 0, s * -0.44, s * -0.16, 0);
        mk(pv, new THREE.BoxGeometry(0.24, 0.024, 0.032), primaryMat, 0.02, 0.08, s * -0.01, s * -0.44, s * -0.16, -0.22);
        mk(pv, lowerFlapGeo, secondaryMat, -0.05, -0.02, s * -0.09, s * 0.36, s * 0.22, 0);
        mk(pv, new THREE.BoxGeometry(0.24, 0.026, 0.044), primaryMat, -0.06, -0.05, s * -0.09, s * 0.36, s * 0.22, -0.26);

        group.add(pv);
        shearPivots.push(pv);
    }

    return { group, shearPivots };
}

/**
 * Expedition Shear: RidgeGuard Vane Shear
 */
function buildRidgeGuardShear(ctx, hardpoints) {
    const { primaryMat, secondaryMat, frameMat, alloyMat } = ctx.mats;
    const hp = hardpoints?.shear || {};

    const forkTop = hp.forkTop || [0.60, 0.87, 0.148];
    const forkMid = hp.forkMid || [0.75, 0.55, 0.148];
    const forkBot = hp.forkBot || [0.87, 0.29, 0.148];
    const pivotPos = hp.pivotPos || [0.86, 0.27, 0.345];
    const hasFender = hp.hasFender !== false;

    const bronzeForkMat = new THREE.MeshStandardMaterial({
        color: '#a38d5d',
        metalness: 0.72,
        roughness: 0.28
    });

    const group = new THREE.Group();
    group.name = 'Shear_RidgeGuardVane';

    if (hasFender) {
        const fenderGeo = makeExtrudedPanel([
            [0.64, 0.52],
            [0.78, 0.63],
            [1.00, 0.62],
            [1.14, 0.55],
            [1.02, 0.55],
            [0.82, 0.57],
            [0.70, 0.48]
        ], 0.23, 0.015);
        mk(group, fenderGeo, primaryMat, 0, 0, 0);
    }

    for (const s of [-1, 1]) {
        addStrut(
            group,
            [forkTop[0], forkTop[1], s * forkTop[2]],
            [forkMid[0], forkMid[1], s * forkMid[2]],
            0.032, 0.030, bronzeForkMat, 12
        );
        addStrut(
            group,
            [forkMid[0], forkMid[1], s * forkMid[2]],
            [forkBot[0], forkBot[1], s * forkBot[2]],
            0.022, 0.024, alloyMat, 10
        );
        mk(group, new THREE.BoxGeometry(0.095, 0.10, 0.072), frameMat, forkBot[0], forkBot[1], s * forkBot[2]);
        mk(group, new THREE.BoxGeometry(0.028, 0.22, 0.064), primaryMat, forkBot[0] + 0.038, forkBot[1] + 0.13, s * forkBot[2], 0, 0, 0.42);
    }

    const shearPivots = [];
    const outerPlateGeo = makeExtrudedPanel([
        [-0.16, -0.08],
        [0.16, -0.11],
        [0.20, 0.09],
        [0.02, 0.15],
        [-0.16, 0.06]
    ], 0.030, 0.007);

    const lowerFlapGeo = makeExtrudedPanel([
        [-0.25, -0.03],
        [0.10, -0.12],
        [0.18, -0.06],
        [-0.12, 0.05]
    ], 0.042, 0.007);

    for (const s of [-1, 1]) {
        addStrut(
            group,
            [forkBot[0], forkBot[1], s * (forkBot[2] + 0.015)],
            [pivotPos[0], pivotPos[1] - 0.01, s * (pivotPos[2] - 0.01)],
            0.020, 0.018, alloyMat, 8
        );
        addStrut(
            group,
            [forkBot[0] - 0.08, forkBot[1] + 0.12, s * (forkBot[2] + 0.015)],
            [pivotPos[0] - 0.01, pivotPos[1] + 0.06, s * (pivotPos[2] - 0.02)],
            0.014, 0.014, primaryMat, 6
        );

        const pv = new THREE.Group();
        pv.position.set(pivotPos[0], pivotPos[1], s * pivotPos[2]);
        pv.userData.side = s;

        mk(pv, outerPlateGeo, frameMat, 0, 0, 0, s * -0.44, s * -0.16, 0);
        mk(pv, new THREE.BoxGeometry(0.28, 0.030, 0.036), primaryMat, 0.02, 0.09, s * -0.01, s * -0.44, s * -0.16, -0.22);
        mk(pv, lowerFlapGeo, primaryMat, -0.05, -0.02, s * -0.09, s * 0.36, s * 0.22, 0);
        for (let st = 0; st < 2; st++) {
            mk(
                pv,
                new THREE.BoxGeometry(0.045, 0.028, 0.048),
                secondaryMat,
                -0.12 + st * 0.095, -0.015 - st * 0.028, s * -0.092,
                s * 0.36, s * 0.22, -0.26
            );
        }

        group.add(pv);
        shearPivots.push(pv);
    }

    return { group, shearPivots };
}

/**
 * Heavy Industrial Shear: Bastion Heavy Vector Shear
 */
function buildBastionHeavyVectorShear(ctx, hardpoints) {
    const { primaryMat, secondaryMat, frameMat, alloyMat, ventMat } = ctx.mats;
    const hp = hardpoints?.shear || {};

    const forkTop = hp.forkTop || [0.64, 0.85, 0.165];
    const forkMid = hp.forkMid || [0.79, 0.55, 0.165];
    const forkBot = hp.forkBot || [0.92, 0.29, 0.165];
    const pivotPos = hp.pivotPos || [0.91, 0.27, 0.34];

    const hazardMat = new THREE.MeshStandardMaterial({
        color: '#eab308',
        metalness: 0.15,
        roughness: 0.42
    });

    const group = new THREE.Group();
    group.name = 'Shear_BastionHeavyVector';

    for (const s of [-1, 1]) {
        addStrut(
            group,
            [forkTop[0], forkTop[1], s * forkTop[2]],
            [forkMid[0], forkMid[1], s * forkMid[2]],
            0.036, 0.034, primaryMat, 12
        );
        addStrut(
            group,
            [forkMid[0], forkMid[1], s * forkMid[2]],
            [forkBot[0], forkBot[1], s * forkBot[2]],
            0.026, 0.028, alloyMat, 12
        );
        addStrut(
            group,
            [forkTop[0] - 0.08, forkTop[1] - 0.08, s * (forkTop[2] - 0.01)],
            [forkBot[0] - 0.06, forkBot[1] + 0.08, s * (forkBot[2] - 0.01)],
            0.016, 0.016, frameMat, 8
        );
        mk(group, new THREE.BoxGeometry(0.11, 0.11, 0.085), frameMat, forkBot[0], forkBot[1], s * forkBot[2]);
    }

    const bullX = forkBot[0] + 0.19;
    const bullYBot = forkBot[1] - 0.03;
    const bullYTop = forkBot[1] + 0.19;
    const bullW = 0.245;

    addStrut(group, [bullX, bullYTop, -bullW], [bullX, bullYTop, bullW], 0.022, 0.022, primaryMat, 10);
    addStrut(group, [bullX, bullYBot, -bullW], [bullX, bullYBot, bullW], 0.024, 0.024, primaryMat, 10);
    addStrut(group, [bullX, (bullYBot + bullYTop) * 0.5, -bullW], [bullX, (bullYBot + bullYTop) * 0.5, bullW], 0.016, 0.016, frameMat, 8);
    mk(group, new THREE.BoxGeometry(0.022, 0.16, 0.26), ventMat, bullX - 0.018, (bullYBot + bullYTop) * 0.5, 0);

    for (const s of [-1, 1]) {
        addStrut(group, [bullX, bullYBot, s * bullW], [bullX, bullYTop, s * bullW], 0.022, 0.022, primaryMat, 10);
        addStrut(group, [bullX, bullYBot, s * bullW], [forkBot[0], forkBot[1], s * forkBot[2]], 0.020, 0.020, frameMat, 8);
        addStrut(group, [bullX, bullYTop, s * bullW], [forkBot[0] - 0.05, forkBot[1] + 0.14, s * forkBot[2]], 0.018, 0.018, frameMat, 8);
        mk(group, new THREE.BoxGeometry(0.045, 0.055, 0.045), frameMat, bullX + 0.02, bullYBot + 0.045, s * 0.145);
        mk(group, new THREE.TorusGeometry(0.028, 0.009, 8, 14), secondaryMat, bullX + 0.048, bullYBot + 0.045, s * 0.145, 0, Math.PI * 0.5, 0);
    }

    const shearPivots = [];
    const heavyPlateGeo = makeExtrudedPanel([
        [-0.20, -0.10],
        [0.16, -0.12],
        [0.20, 0.08],
        [0.02, 0.16],
        [-0.18, 0.10]
    ], 0.036, 0.008);

    const lowerScoopGeo = makeExtrudedPanel([
        [-0.26, -0.04],
        [0.10, -0.12],
        [0.18, -0.06],
        [-0.12, 0.05]
    ], 0.046, 0.007);

    for (const s of [-1, 1]) {
        addStrut(
            group,
            [forkBot[0], forkBot[1], s * (forkBot[2] + 0.018)],
            [pivotPos[0], pivotPos[1] - 0.01, s * (pivotPos[2] - 0.01)],
            0.022, 0.020, alloyMat, 8
        );

        const pv = new THREE.Group();
        pv.position.set(pivotPos[0], pivotPos[1], s * pivotPos[2]);
        pv.userData.side = s;

        mk(pv, heavyPlateGeo, primaryMat, 0, 0, 0, s * -0.36, s * -0.14, 0);
        for (let hz = 0; hz < 3; hz++) {
            mk(
                pv,
                new THREE.BoxGeometry(0.034, 0.072, 0.044),
                hazardMat,
                -0.08 + hz * 0.068, 0.078 - hz * 0.014, s * -0.012,
                s * -0.36, s * -0.14, -0.42
            );
        }
        mk(pv, lowerScoopGeo, frameMat, -0.05, -0.04, s * -0.085, s * 0.30, s * 0.20, 0);

        group.add(pv);
        shearPivots.push(pv);
    }

    return { group, shearPivots };
}

/**
 * Executive Precision Shear: Aurelia AeroBlade Shear
 */
function buildAureliaAeroBladeShear(ctx, hardpoints) {
    const { primaryMat, frameMat, alloyMat, casimirRingMat } = ctx.mats;
    const hp = hardpoints?.shear || {};

    const forkTop = hp.forkTop || [0.59, 0.84, 0.145];
    const forkMid = hp.forkMid || [0.74, 0.54, 0.145];
    const forkBot = hp.forkBot || [0.87, 0.28, 0.145];
    const pivotPos = hp.pivotPos || [0.86, 0.26, 0.32];
    const hasFender = hp.hasFender !== false;

    const group = new THREE.Group();
    group.name = 'Shear_AureliaAeroBlade';

    if (hasFender) {
        const fenderGeo = makeExtrudedPanel([
            [0.64, 0.54],
            [0.78, 0.66],
            [1.00, 0.66],
            [1.14, 0.59],
            [1.02, 0.58],
            [0.82, 0.60],
            [0.70, 0.50]
        ], 0.23, 0.016);
        mk(group, fenderGeo, primaryMat, 0, 0, 0);
    }

    for (const s of [-1, 1]) {
        addStrut(
            group,
            [forkTop[0], forkTop[1], s * forkTop[2]],
            [forkMid[0], forkMid[1], s * forkMid[2]],
            0.028, 0.026, alloyMat, 12
        );
        addStrut(
            group,
            [forkMid[0], forkMid[1], s * forkMid[2]],
            [forkBot[0], forkBot[1], s * forkBot[2]],
            0.021, 0.022, primaryMat, 12
        );
        mk(group, new THREE.BoxGeometry(0.082, 0.088, 0.062), frameMat, forkBot[0], forkBot[1], s * forkBot[2]);
    }

    const shearPivots = [];
    const bladeGeo = makeExtrudedPanel([
        [-0.22, -0.03],
        [0.14, -0.09],
        [0.20, -0.04],
        [-0.08, 0.06]
    ], 0.032, 0.008);

    const stabilizerGeo = makeExtrudedPanel([
        [-0.12, -0.05],
        [0.12, -0.08],
        [0.15, 0.06],
        [-0.08, 0.08]
    ], 0.022, 0.006);

    for (const s of [-1, 1]) {
        addStrut(
            group,
            [forkBot[0], forkBot[1], s * (forkBot[2] + 0.015)],
            [pivotPos[0], pivotPos[1], s * (pivotPos[2] - 0.02)],
            0.017, 0.015, alloyMat, 8
        );
        addStrut(
            group,
            [forkBot[0] - 0.06, forkBot[1] + 0.11, s * (forkBot[2] + 0.015)],
            [pivotPos[0] - 0.01, pivotPos[1] + 0.05, s * (pivotPos[2] - 0.03)],
            0.011, 0.011, alloyMat, 6
        );

        const pv = new THREE.Group();
        pv.position.set(pivotPos[0], pivotPos[1], s * pivotPos[2]);
        pv.userData.side = s;

        mk(pv, bladeGeo, primaryMat, -0.02, -0.02, s * -0.04, s * 0.48, s * 0.18, 0);
        mk(pv, new THREE.BoxGeometry(0.18, 0.022, 0.038), casimirRingMat, 0.02, -0.04, s * -0.04, s * 0.48, s * 0.18, -0.22);
        mk(pv, stabilizerGeo, alloyMat, 0.01, 0.03, s * -0.01, s * -0.38, s * -0.14, 0);

        group.add(pv);
        shearPivots.push(pv);
    }

    return { group, shearPivots };
}

/**
 * Track Racing Shear: Velox TrackVane Carbon Shear
 * Matte-carbon inverted race forks, crimson radial caliper accents, compact carbon
 * aero fender, and sharp matte-black & crimson-lipped track vectoring vanes.
 */
function buildVeloxTrackVaneShear(ctx, hardpoints) {
    const { primaryMat, secondaryMat, frameMat, alloyMat } = ctx.mats;
    const hp = hardpoints?.shear || {};

    const forkTop = hp.forkTop || [0.59, 0.83, 0.142];
    const forkMid = hp.forkMid || [0.74, 0.53, 0.142];
    const forkBot = hp.forkBot || [0.87, 0.27, 0.142];
    const pivotPos = hp.pivotPos || [0.86, 0.25, 0.305];
    const hasFender = hp.hasFender !== false;

    const group = new THREE.Group();
    group.name = 'Shear_VeloxTrackVane';

    if (hasFender) {
        const fenderGeo = makeExtrudedPanel([
            [0.64, 0.52],
            [0.78, 0.63],
            [0.98, 0.63],
            [1.12, 0.57],
            [1.00, 0.56],
            [0.82, 0.58],
            [0.70, 0.48]
        ], 0.21, 0.012);
        mk(group, fenderGeo, primaryMat, 0, 0, 0);
    }

    for (const s of [-1, 1]) {
        addStrut(
            group,
            [forkTop[0], forkTop[1], s * forkTop[2]],
            [forkMid[0], forkMid[1], s * forkMid[2]],
            0.027, 0.025, frameMat, 10
        );
        addStrut(
            group,
            [forkMid[0], forkMid[1], s * forkMid[2]],
            [forkBot[0], forkBot[1], s * forkBot[2]],
            0.019, 0.021, alloyMat, 10
        );
        mk(group, new THREE.BoxGeometry(0.080, 0.086, 0.058), frameMat, forkBot[0], forkBot[1], s * forkBot[2]);
        // Signature crimson radial caliper block on lower fork legs
        mk(group, new THREE.BoxGeometry(0.052, 0.072, 0.032), secondaryMat, forkBot[0] - 0.035, forkBot[1] + 0.055, s * (forkBot[2] + 0.024));
    }

    const shearPivots = [];
    const trackBladeGeo = makeExtrudedPanel([
        [-0.22, -0.025],
        [0.14, -0.085],
        [0.20, -0.035],
        [-0.08, 0.055]
    ], 0.028, 0.006);

    const sideFinGeo = makeExtrudedPanel([
        [-0.12, -0.05],
        [0.12, -0.08],
        [0.15, 0.06],
        [-0.08, 0.08]
    ], 0.020, 0.005);

    for (const s of [-1, 1]) {
        addStrut(
            group,
            [forkBot[0], forkBot[1], s * (forkBot[2] + 0.014)],
            [pivotPos[0], pivotPos[1], s * (pivotPos[2] - 0.02)],
            0.016, 0.014, alloyMat, 8
        );
        addStrut(
            group,
            [forkBot[0] - 0.06, forkBot[1] + 0.10, s * (forkBot[2] + 0.014)],
            [pivotPos[0] - 0.01, pivotPos[1] + 0.05, s * (pivotPos[2] - 0.03)],
            0.010, 0.010, frameMat, 6
        );

        const pv = new THREE.Group();
        pv.position.set(pivotPos[0], pivotPos[1], s * pivotPos[2]);
        pv.userData.side = s;

        mk(pv, trackBladeGeo, primaryMat, -0.02, -0.02, s * -0.04, s * 0.46, s * 0.18, 0);
        // Crimson aerodynamic leading-edge lip on the track shear vanes
        mk(pv, new THREE.BoxGeometry(0.24, 0.018, 0.034), secondaryMat, 0.01, -0.050, s * -0.04, s * 0.46, s * 0.18, -0.22);
        mk(pv, sideFinGeo, frameMat, 0.01, 0.03, s * -0.01, s * -0.38, s * -0.14, 0);

        group.add(pv);
        shearPivots.push(pv);
    }

    return { group, shearPivots };
}

/**
 * Top-Tier Cruiser Shear: Meridian GrandWing Articulating Shear
 * Long raked brushed-silver forks, wide sculpted Metallic Navy cruiser fender, and
 * sleek wide brushed-silver articulating vectoring blades built for 360 mph stability.
 */
function buildMeridianGrandWingShear(ctx, hardpoints) {
    const { primaryMat, secondaryMat, frameMat, alloyMat } = ctx.mats;
    const hp = hardpoints?.shear || {};

    const forkTop = hp.forkTop || [0.65, 0.83, 0.158];
    const forkMid = hp.forkMid || [0.82, 0.52, 0.158];
    const forkBot = hp.forkBot || [0.97, 0.26, 0.158];
    const pivotPos = hp.pivotPos || [0.96, 0.24, 0.345];
    const hasFender = hp.hasFender !== false;

    const group = new THREE.Group();
    group.name = 'Shear_MeridianGrandWing';

    if (hasFender) {
        const fenderGeo = makeExtrudedPanel([
            [0.68, 0.52],
            [0.86, 0.64],
            [1.10, 0.63],
            [1.24, 0.55],
            [1.10, 0.55],
            [0.88, 0.58],
            [0.74, 0.48]
        ], 0.25, 0.018);
        mk(group, fenderGeo, primaryMat, 0, 0, 0);
    }

    for (const s of [-1, 1]) {
        addStrut(
            group,
            [forkTop[0], forkTop[1], s * forkTop[2]],
            [forkMid[0], forkMid[1], s * forkMid[2]],
            0.032, 0.030, secondaryMat, 12
        );
        addStrut(
            group,
            [forkMid[0], forkMid[1], s * forkMid[2]],
            [forkBot[0], forkBot[1], s * forkBot[2]],
            0.024, 0.026, alloyMat, 12
        );
        mk(group, new THREE.BoxGeometry(0.095, 0.095, 0.072), frameMat, forkBot[0], forkBot[1], s * forkBot[2]);
    }

    const shearPivots = [];
    const grandBladeGeo = makeExtrudedPanel([
        [-0.25, -0.03],
        [0.16, -0.095],
        [0.24, -0.04],
        [-0.08, 0.065]
    ], 0.036, 0.008);

    const upperVaneGeo = makeExtrudedPanel([
        [-0.14, -0.055],
        [0.14, -0.085],
        [0.17, 0.065],
        [-0.10, 0.090]
    ], 0.024, 0.006);

    for (const s of [-1, 1]) {
        addStrut(
            group,
            [forkBot[0], forkBot[1], s * (forkBot[2] + 0.016)],
            [pivotPos[0], pivotPos[1], s * (pivotPos[2] - 0.02)],
            0.019, 0.017, secondaryMat, 8
        );
        addStrut(
            group,
            [forkBot[0] - 0.07, forkBot[1] + 0.12, s * (forkBot[2] + 0.016)],
            [pivotPos[0] - 0.01, pivotPos[1] + 0.06, s * (pivotPos[2] - 0.03)],
            0.013, 0.013, frameMat, 6
        );

        const pv = new THREE.Group();
        pv.position.set(pivotPos[0], pivotPos[1], s * pivotPos[2]);
        pv.userData.side = s;

        mk(pv, grandBladeGeo, secondaryMat, -0.02, -0.02, s * -0.04, s * 0.48, s * 0.18, 0);
        mk(pv, new THREE.BoxGeometry(0.24, 0.020, 0.042), frameMat, 0.01, -0.048, s * -0.04, s * 0.48, s * 0.18, -0.20);
        mk(pv, upperVaneGeo, alloyMat, 0.01, 0.035, s * -0.01, s * -0.36, s * -0.14, 0);

        group.add(pv);
        shearPivots.push(pv);
    }

    return { group, shearPivots };
}

/**
 * Top-Tier Trophy Hyperbike Shear: Verona Aurum-24K Vector Shear
 * Matches the Purple & Gold Trophy concept sheet:
 *  - 24K Gold inverted upper fork stanchions + sculpted Deep Royal Purple lower fork shrouds
 *  - Deep Purple aero front fender with a gold centerline crest
 *  - Signature articulating 24K Gold vectoring shear blades & swept V-winglets!
 */
function buildVeronaAurum24KShear(ctx, hardpoints) {
    const { primaryMat, frameMat, alloyMat } = ctx.mats;
    const hp = hardpoints?.shear || {};

    const forkTop = hp.forkTop || [0.60, 0.84, 0.148];
    const forkMid = hp.forkMid || [0.76, 0.53, 0.148];
    const forkBot = hp.forkBot || [0.89, 0.27, 0.148];
    const pivotPos = hp.pivotPos || [0.88, 0.25, 0.325];
    const hasFender = hp.hasFender !== false;

    const gold24kMat = new THREE.MeshStandardMaterial({
        color: '#e5be54',
        metalness: 0.86,
        roughness: 0.22
    });

    const group = new THREE.Group();
    group.name = 'Shear_VeronaAurum24K';

    if (hasFender) {
        const fenderGeo = makeExtrudedPanel([
            [0.64, 0.52],
            [0.80, 0.64],
            [1.02, 0.64],
            [1.15, 0.58],
            [1.02, 0.56],
            [0.82, 0.58],
            [0.70, 0.48]
        ], 0.22, 0.015);
        mk(group, fenderGeo, primaryMat, 0, 0, 0);
        // Gold center crest stripe along front fender
        mk(group, new THREE.BoxGeometry(0.32, 0.024, 0.038), gold24kMat, 0.94, 0.635, 0, 0, 0, -0.18);
    }

    for (const s of [-1, 1]) {
        // 24K Gold upper fork tubes + Deep Royal Purple armored lower fork shrouds!
        addStrut(
            group,
            [forkTop[0], forkTop[1], s * forkTop[2]],
            [forkMid[0], forkMid[1], s * forkMid[2]],
            0.030, 0.028, gold24kMat, 12
        );
        addStrut(
            group,
            [forkMid[0], forkMid[1], s * forkMid[2]],
            [forkBot[0], forkBot[1], s * forkBot[2]],
            0.026, 0.028, primaryMat, 12
        );
        // Gold decorative lower fork collar & machined axle knuckle
        mk(group, new THREE.BoxGeometry(0.090, 0.092, 0.068), gold24kMat, forkBot[0], forkBot[1], s * forkBot[2]);
        mk(group, new THREE.BoxGeometry(0.030, 0.24, 0.022), gold24kMat, forkBot[0] - 0.045, forkBot[1] + 0.14, s * (forkBot[2] + 0.026), 0, 0, 0.46);
    }

    const shearPivots = [];
    const goldBladeGeo = makeExtrudedPanel([
        [-0.25, -0.028],
        [0.16, -0.095],
        [0.24, -0.036],
        [-0.08, 0.062]
    ], 0.032, 0.007);

    const goldUpperFinGeo = makeExtrudedPanel([
        [-0.14, -0.055],
        [0.15, -0.085],
        [0.19, 0.068],
        [-0.10, 0.095]
    ], 0.024, 0.006);

    for (const s of [-1, 1]) {
        addStrut(
            group,
            [forkBot[0], forkBot[1], s * (forkBot[2] + 0.015)],
            [pivotPos[0], pivotPos[1], s * (pivotPos[2] - 0.02)],
            0.018, 0.016, gold24kMat, 8
        );
        addStrut(
            group,
            [forkBot[0] - 0.06, forkBot[1] + 0.11, s * (forkBot[2] + 0.015)],
            [pivotPos[0] - 0.01, pivotPos[1] + 0.055, s * (pivotPos[2] - 0.03)],
            0.012, 0.012, alloyMat, 6
        );

        const pv = new THREE.Group();
        pv.position.set(pivotPos[0], pivotPos[1], s * pivotPos[2]);
        pv.userData.side = s;

        // Articulating 24K Gold primary lower vectoring blade & upper stabilizer winglet!
        mk(pv, goldBladeGeo, gold24kMat, -0.02, -0.02, s * -0.04, s * 0.48, s * 0.18, 0);
        mk(pv, new THREE.BoxGeometry(0.24, 0.018, 0.038), frameMat, 0.01, -0.050, s * -0.04, s * 0.48, s * 0.18, -0.20);
        mk(pv, goldUpperFinGeo, gold24kMat, 0.01, 0.038, s * -0.01, s * -0.40, s * -0.14, 0);
        mk(pv, new THREE.BoxGeometry(0.18, 0.018, 0.030), primaryMat, 0.01, 0.058, s * -0.01, s * -0.40, s * -0.14, -0.18);

        group.add(pv);
        shearPivots.push(pv);
    }

    return { group, shearPivots };
}

const SHEAR_MODELS = new Map();
SHEAR_MODELS.set('sh_viceroy_glide1', buildViceroyGlide1Shear);
SHEAR_MODELS.set('sh_ridgeline_brushguard', buildRidgeGuardShear);
SHEAR_MODELS.set('sh_bastion_heavyvector', buildBastionHeavyVectorShear);
SHEAR_MODELS.set('sh_aurelia_aerovane', buildAureliaAeroBladeShear);
SHEAR_MODELS.set('sh_velox_trackvane', buildVeloxTrackVaneShear);
SHEAR_MODELS.set('sh_meridian_glidewing', buildMeridianGrandWingShear);
SHEAR_MODELS.set('sh_verona_aurum24k', buildVeronaAurum24KShear);

export function registerShearModel(shearId, builderFn) {
    if (shearId && typeof builderFn === 'function') {
        SHEAR_MODELS.set(shearId, builderFn);
    }
}

export function buildShearModel(shearId, ctx, hardpoints) {
    const fn = SHEAR_MODELS.get(shearId) || buildViceroyGlide1Shear;
    return fn(ctx, hardpoints);
}