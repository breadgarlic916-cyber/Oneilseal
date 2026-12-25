/**
 * File: src/vehicles/hoverbike/models/shearsUtility.js
 * Entry, Adventure & Heavy Industrial Front Shear 3D Models
 *
 * Extracted from `shears.js`:
 *  - `buildViceroyGlide1Shear`      (Entry Commuter & Courier)
 *  - `buildRidgeGuardShear`         (Wilderness Adventure)
 *  - `buildBastionHeavyVectorShear` (Heavy Industrial Hauler)
 */

import * as THREE from 'three';
import { mk, makeExtrudedPanel, addStrut } from './helpers.js';

/**
 * Starter Shear: Viceroy Glide-1 Shear
 */
export function buildViceroyGlide1Shear(ctx, hardpoints) {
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
export function buildRidgeGuardShear(ctx, hardpoints) {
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
export function buildBastionHeavyVectorShear(ctx, hardpoints) {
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