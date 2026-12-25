/**
 * File: src/vehicles/hoverbike/models/shearsPerformance.js
 * Executive, Track Racing, Grand-Cruiser & Hyperbike Front Shear 3D Models
 *
 * Extracted from `shears.js`:
 *  - `buildAureliaAeroBladeShear` (Mid-Tier Executive)
 *  - `buildVeloxTrackVaneShear`   (Mid-Tier Track Racer)
 *  - `buildMeridianGrandWingShear` (Top-Tier Grand Cruiser)
 *  - `buildVeronaAurum24KShear`   (Limited Edition Trophy Hyperbike)
 */

import * as THREE from 'three';
import { mk, makeExtrudedPanel, addStrut } from './helpers.js';

/**
 * Executive Precision Shear: Aurelia AeroBlade Shear
 */
export function buildAureliaAeroBladeShear(ctx, hardpoints) {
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
 */
export function buildVeloxTrackVaneShear(ctx, hardpoints) {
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
        mk(pv, new THREE.BoxGeometry(0.24, 0.018, 0.034), secondaryMat, 0.01, -0.050, s * -0.04, s * 0.46, s * 0.18, -0.22);
        mk(pv, sideFinGeo, frameMat, 0.01, 0.03, s * -0.01, s * -0.38, s * -0.14, 0);

        group.add(pv);
        shearPivots.push(pv);
    }

    return { group, shearPivots };
}

/**
 * Top-Tier Cruiser Shear: Meridian GrandWing Articulating Shear
 */
export function buildMeridianGrandWingShear(ctx, hardpoints) {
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
 */
export function buildVeronaAurum24KShear(ctx, hardpoints) {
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
        mk(group, new THREE.BoxGeometry(0.32, 0.024, 0.038), gold24kMat, 0.94, 0.635, 0, 0, 0, -0.18);
    }

    for (const s of [-1, 1]) {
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

        mk(pv, goldBladeGeo, gold24kMat, -0.02, -0.02, s * -0.04, s * 0.48, s * 0.18, 0);
        mk(pv, new THREE.BoxGeometry(0.24, 0.018, 0.038), frameMat, 0.01, -0.050, s * -0.04, s * 0.48, s * 0.18, -0.20);
        mk(pv, goldUpperFinGeo, gold24kMat, 0.01, 0.038, s * -0.01, s * -0.40, s * -0.14, 0);
        mk(pv, new THREE.BoxGeometry(0.18, 0.018, 0.030), primaryMat, 0.01, 0.058, s * -0.01, s * -0.40, s * -0.14, -0.18);

        group.add(pv);
        shearPivots.push(pv);
    }

    return { group, shearPivots };
}