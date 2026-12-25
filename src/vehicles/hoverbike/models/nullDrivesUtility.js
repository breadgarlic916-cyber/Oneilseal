/**
 * File: src/vehicles/hoverbike/models/nullDrivesUtility.js
 * Entry, Adventure & Heavy Industrial Casimir Null Drive 3D Models
 *
 * Extracted from `nullDrives.js`:
 *  - `buildQuietLiftND10`   (Entry Commuter & Courier)
 *  - `buildTrailCoreND14`   (Wilderness Adventure)
 *  - `buildForgeThrustND32` (Heavy Industrial Hauler)
 */

import * as THREE from 'three';
import { mk, addConduit, addStrut } from './helpers.js';

/**
 * Starter Null Drive: QuietLift Casimir ND-10
 */
export function buildQuietLiftND10(ctx, hardpoints) {
    const { frameMat, copperMat, alloyMat, casimirRingMat, nullAuraMat } = ctx.mats;
    const hp = hardpoints?.nullDrive || {};

    const podX = hp.sidePodX != null ? hp.sidePodX : -0.14;
    const podY = hp.sidePodY != null ? hp.sidePodY : 0.22;
    const podZOff = hp.sidePodZ != null ? hp.sidePodZ : 0.22;
    const rearHub = hp.rearHub || [-0.84, 0.33, 0];
    const ct = hp.conduitTargets || [[0.39, 0.34, 0.16], [0.42, 0.31, 0.17]];
    const auraPos = hp.auraPos || [-0.22, 0.06, 0];
    const auraSize = hp.auraSize || [1.95, 1.05];

    const group = new THREE.Group();
    group.name = 'NullDrive_QuietLiftND10';
    const casimirRingMeshes = [];

    const ringOffsets = [-0.27, -0.21, -0.15, -0.09, 0.10, 0.16, 0.22, 0.28];
    for (const s of [-1, 1]) {
        const podZ = s * podZOff;

        mk(group, new THREE.CylinderGeometry(0.068, 0.068, 0.62, 14), frameMat, podX, podY, podZ, 0, 0, Math.PI * 0.5);
        mk(group, new THREE.CylinderGeometry(0.078, 0.078, 0.15, 14), copperMat, podX, podY, podZ, 0, 0, Math.PI * 0.5);
        mk(group, new THREE.CylinderGeometry(0.075, 0.075, 0.045, 14), alloyMat, podX - 0.32, podY, podZ, 0, 0, Math.PI * 0.5);
        mk(group, new THREE.CylinderGeometry(0.075, 0.075, 0.045, 14), alloyMat, podX + 0.32, podY, podZ, 0, 0, Math.PI * 0.5);

        for (let r = 0; r < ringOffsets.length; r++) {
            const ring = mk(
                group,
                new THREE.TorusGeometry(0.088, 0.015, 8, 18),
                casimirRingMat,
                podX + ringOffsets[r], podY, podZ,
                0, Math.PI * 0.5, 0
            );
            casimirRingMeshes.push(ring);
        }

        addConduit(group, [
            [podX + 0.33, podY + 0.018, podZ - s * 0.015],
            [podX + 0.45, podY + 0.030, podZ - s * 0.030],
            [ct[0][0], ct[0][1], s * ct[0][2]]
        ], 0.016, copperMat);
        addConduit(group, [
            [podX + 0.33, podY - 0.022, podZ + s * 0.012],
            [podX + 0.47, podY - 0.006, podZ - s * 0.015],
            [ct[1][0], ct[1][1], s * ct[1][2]]
        ], 0.015, copperMat);
    }

    const [rx, ry, rz] = rearHub;
    mk(group, new THREE.CylinderGeometry(0.125, 0.125, 0.30, 18), alloyMat, rx, ry, rz, Math.PI * 0.5, 0, 0);
    mk(group, new THREE.CylinderGeometry(0.105, 0.105, 0.35, 16), frameMat, rx, ry, rz, Math.PI * 0.5, 0, 0);
    for (const s of [-1, 1]) {
        mk(group, new THREE.TorusGeometry(0.115, 0.014, 8, 18), copperMat, rx, ry, rz + s * 0.145);
        const rearRing = mk(group, new THREE.TorusGeometry(0.142, 0.017, 8, 20), casimirRingMat, rx, ry, rz + s * 0.12);
        casimirRingMeshes.push(rearRing);
    }
    const rearCenterRing = mk(group, new THREE.TorusGeometry(0.145, 0.018, 8, 20), casimirRingMat, rx, ry, rz);
    casimirRingMeshes.push(rearCenterRing);

    const auraGeo = new THREE.PlaneGeometry(auraSize[0], auraSize[1]);
    auraGeo.rotateX(-Math.PI / 2);
    const nullAura = mk(group, auraGeo, nullAuraMat, auraPos[0], auraPos[1], auraPos[2]);

    return { group, casimirRingMeshes, nullAura };
}

/**
 * Expedition Null Drive: TrailCore Armored ND-14
 */
export function buildTrailCoreND14(ctx, hardpoints) {
    const { primaryMat, frameMat, copperMat, alloyMat, casimirRingMat, nullAuraMat } = ctx.mats;
    const hp = hardpoints?.nullDrive || {};

    const podX = hp.sidePodX != null ? hp.sidePodX : -0.14;
    const podY = hp.sidePodY != null ? hp.sidePodY : 0.22;
    const podZOff = hp.sidePodZ != null ? hp.sidePodZ : 0.22;
    const rearHub = hp.rearHub || [-0.84, 0.33, 0];
    const ct = hp.conduitTargets || [[0.39, 0.34, 0.16], [0.42, 0.31, 0.17]];
    const auraPos = hp.auraPos || [-0.22, 0.06, 0];
    const auraSize = hp.auraSize || [2.05, 1.12];

    const group = new THREE.Group();
    group.name = 'NullDrive_TrailCoreND14';
    const casimirRingMeshes = [];

    const ringOffsets = [-0.29, -0.22, -0.15, -0.08, 0.09, 0.16, 0.23, 0.30];
    for (const s of [-1, 1]) {
        const podZ = s * podZOff;

        mk(group, new THREE.CylinderGeometry(0.074, 0.074, 0.68, 16), frameMat, podX, podY, podZ, 0, 0, Math.PI * 0.5);
        mk(group, new THREE.CylinderGeometry(0.088, 0.088, 0.16, 16), copperMat, podX, podY, podZ, 0, 0, Math.PI * 0.5);
        mk(group, new THREE.CylinderGeometry(0.084, 0.084, 0.052, 16), alloyMat, podX - 0.35, podY, podZ, 0, 0, Math.PI * 0.5);
        mk(group, new THREE.CylinderGeometry(0.084, 0.084, 0.052, 16), alloyMat, podX + 0.35, podY, podZ, 0, 0, Math.PI * 0.5);

        addStrut(
            group,
            [podX - 0.34, podY - 0.065, podZ + s * 0.085],
            [podX + 0.34, podY - 0.065, podZ + s * 0.085],
            0.012, 0.012, primaryMat, 8
        );
        addStrut(
            group,
            [podX - 0.34, podY - 0.065, podZ + s * 0.085],
            [podX - 0.34, podY, podZ],
            0.011, 0.011, frameMat, 6
        );
        addStrut(
            group,
            [podX + 0.34, podY - 0.065, podZ + s * 0.085],
            [podX + 0.34, podY, podZ],
            0.011, 0.011, frameMat, 6
        );

        for (let r = 0; r < ringOffsets.length; r++) {
            const ring = mk(
                group,
                new THREE.TorusGeometry(0.096, 0.016, 8, 18),
                casimirRingMat,
                podX + ringOffsets[r], podY, podZ,
                0, Math.PI * 0.5, 0
            );
            casimirRingMeshes.push(ring);
        }

        addConduit(group, [
            [podX + 0.36, podY + 0.025, podZ - s * 0.015],
            [podX + 0.47, podY + 0.045, podZ - s * 0.028],
            [ct[0][0], ct[0][1] + 0.03, s * ct[0][2]]
        ], 0.016, copperMat);
        addConduit(group, [
            [podX + 0.36, podY - 0.005, podZ],
            [podX + 0.48, podY + 0.010, podZ - s * 0.020],
            [ct[0][0], ct[0][1], s * ct[0][2]]
        ], 0.016, copperMat);
        addConduit(group, [
            [podX + 0.36, podY - 0.032, podZ + s * 0.015],
            [podX + 0.49, podY - 0.015, podZ - s * 0.010],
            [ct[1][0], ct[1][1], s * ct[1][2]]
        ], 0.015, copperMat);
    }

    const [rx, ry, rz] = rearHub;
    mk(group, new THREE.CylinderGeometry(0.138, 0.138, 0.32, 20), alloyMat, rx, ry, rz, Math.PI * 0.5, 0, 0);
    mk(group, new THREE.CylinderGeometry(0.115, 0.115, 0.37, 18), frameMat, rx, ry, rz, Math.PI * 0.5, 0, 0);
    for (const s of [-1, 1]) {
        mk(group, new THREE.TorusGeometry(0.125, 0.015, 8, 20), copperMat, rx, ry, rz + s * 0.155);
        const rearRing = mk(group, new THREE.TorusGeometry(0.156, 0.019, 8, 22), casimirRingMat, rx, ry, rz + s * 0.125);
        casimirRingMeshes.push(rearRing);
    }
    const rearCenterRing = mk(group, new THREE.TorusGeometry(0.160, 0.020, 8, 22), casimirRingMat, rx, ry, rz);
    casimirRingMeshes.push(rearCenterRing);

    const auraGeo = new THREE.PlaneGeometry(auraSize[0], auraSize[1]);
    auraGeo.rotateX(-Math.PI / 2);
    const nullAura = mk(group, auraGeo, nullAuraMat, auraPos[0], auraPos[1], auraPos[2]);

    return { group, casimirRingMeshes, nullAura };
}

/**
 * Heavy Industrial Null Drive: Bastion ForgeThrust ND-32
 */
export function buildForgeThrustND32(ctx, hardpoints) {
    const { primaryMat, secondaryMat, frameMat, copperMat, alloyMat, casimirRingMat, nullAuraMat } = ctx.mats;
    const hp = hardpoints?.nullDrive || {};

    const mainPod = hp.mainPod || [-0.78, 0.36, 0];
    const [mx, my, mz] = mainPod;
    const auraPos = hp.auraPos || [-0.36, 0.06, 0];
    const auraSize = hp.auraSize || [2.28, 1.26];

    const group = new THREE.Group();
    group.name = 'NullDrive_ForgeThrustND32';
    const casimirRingMeshes = [];

    const mainCasing = mk(group, new THREE.CylinderGeometry(0.165, 0.175, 0.56, 20), primaryMat, mx, my, mz, 0, 0, Math.PI * 0.5);
    mainCasing.scale.set(1.0, 1.0, 1.38);

    const frontCollar = mk(group, new THREE.CylinderGeometry(0.178, 0.178, 0.08, 20), frameMat, mx + 0.25, my, mz, 0, 0, Math.PI * 0.5);
    frontCollar.scale.set(1.0, 1.0, 1.38);

    const rearCollar = mk(group, new THREE.CylinderGeometry(0.172, 0.155, 0.09, 20), frameMat, mx - 0.28, my, mz, 0, 0, Math.PI * 0.5);
    rearCollar.scale.set(1.0, 1.0, 1.38);

    const bandMid = mk(group, new THREE.CylinderGeometry(0.176, 0.176, 0.042, 20), secondaryMat, mx - 0.02, my, mz, 0, 0, Math.PI * 0.5);
    bandMid.scale.set(1.0, 1.0, 1.40);

    const rearGlowCore = mk(group, new THREE.CylinderGeometry(0.105, 0.105, 0.04, 18), casimirRingMat, mx - 0.325, my, mz, 0, 0, Math.PI * 0.5);
    rearGlowCore.scale.set(0.82, 1.0, 1.65);
    casimirRingMeshes.push(rearGlowCore);

    mk(group, new THREE.CylinderGeometry(0.095, 0.115, 0.36, 16), alloyMat, mx + 0.44, my, mz, 0, 0, Math.PI * 0.5);
    for (const rxOff of [0.32, 0.39, 0.46, 0.53]) {
        const ring = mk(
            group,
            new THREE.TorusGeometry(0.125, 0.020, 8, 20),
            casimirRingMat,
            mx + rxOff, my, mz,
            0, Math.PI * 0.5, 0
        );
        ring.scale.set(1.22, 1.0, 1.0);
        casimirRingMeshes.push(ring);
    }

    for (const s of [-1, 1]) {
        const podZ = s * 0.215;
        mk(group, new THREE.CylinderGeometry(0.058, 0.058, 0.34, 14), frameMat, mx + 0.48, my - 0.07, podZ, 0, 0, Math.PI * 0.5);
        mk(group, new THREE.CylinderGeometry(0.066, 0.066, 0.09, 14), copperMat, mx + 0.48, my - 0.07, podZ, 0, 0, Math.PI * 0.5);
        for (const rOff of [-0.11, 0.0, 0.11]) {
            const auxRing = mk(
                group,
                new THREE.TorusGeometry(0.075, 0.014, 8, 16),
                casimirRingMat,
                mx + 0.48 + rOff, my - 0.07, podZ,
                0, Math.PI * 0.5, 0
            );
            casimirRingMeshes.push(auxRing);
        }

        addConduit(group, [
            [mx + 0.64, my - 0.05, podZ],
            [mx + 0.78, my - 0.02, podZ - s * 0.02],
            [-0.14, 0.37, s * 0.20]
        ], 0.020, copperMat);

        addStrut(group, [mx - 0.12, my + 0.15, s * 0.16], [mx - 0.12, 0.62, s * 0.20], 0.020, 0.020, frameMat, 8);
        addStrut(group, [mx + 0.16, my + 0.15, s * 0.16], [mx + 0.16, 0.62, s * 0.20], 0.020, 0.020, frameMat, 8);
    }

    const auraGeo = new THREE.PlaneGeometry(auraSize[0], auraSize[1]);
    auraGeo.rotateX(-Math.PI / 2);
    const nullAura = mk(group, auraGeo, nullAuraMat, auraPos[0], auraPos[1], auraPos[2]);

    return { group, casimirRingMeshes, nullAura };
}