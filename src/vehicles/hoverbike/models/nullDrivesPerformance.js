/**
 * File: src/vehicles/hoverbike/models/nullDrivesPerformance.js
 * Executive, Track Racing, Grand-Cruiser & Hyperbike Casimir Null Drive 3D Models
 *
 * Extracted from `nullDrives.js`:
 *  - `buildSilkLiftND34`          (Mid-Tier Executive)
 *  - `buildVeloxApexJetND90`      (Mid-Tier Track Racer)
 *  - `buildMeridianGrandFluxND360` (Top-Tier Grand Cruiser)
 *  - `buildVeronaZenithND380`     (Limited Edition Trophy Hyperbike)
 */

import * as THREE from 'three';
import { mk, makeExtrudedPanel } from './helpers.js';

/**
 * Executive Luxury Null Drive: Aurelia SilkLift Quantum ND-34
 */
export function buildSilkLiftND34(ctx, hardpoints) {
    const { frameMat, alloyMat, ventMat, casimirRingMat, nullAuraMat } = ctx.mats;
    const hp = hardpoints?.nullDrive || {};

    const rearNozzle = hp.rearNozzle || hp.rearHub || [-0.88, 0.33, 0];
    const [rx, ry, rz] = rearNozzle;
    const chinPos = hp.chinPos || [0.64, 0.39, 0];
    const auraPos = hp.auraPos || [-0.22, 0.06, 0];
    const auraSize = hp.auraSize || [2.05, 1.12];

    const group = new THREE.Group();
    group.name = 'NullDrive_SilkLiftND34';
    const casimirRingMeshes = [];

    const shroudGeo = makeExtrudedPanel([
        [-0.32, -0.055],
        [0.24, -0.075],
        [0.32, -0.015],
        [0.18, 0.075],
        [-0.26, 0.095],
        [-0.36, 0.035]
    ], 0.088, 0.018);

    for (const s of [-1, 1]) {
        const shGrp = new THREE.Group();
        shGrp.position.set(-0.54, 0.325, s * 0.215);
        shGrp.rotation.set(s * -0.04, 0, -0.10);
        group.add(shGrp);

        mk(shGrp, shroudGeo, alloyMat, 0, 0, 0);
        mk(shGrp, new THREE.BoxGeometry(0.46, 0.032, 0.102), frameMat, -0.02, 0.01, 0);
        const strip = mk(shGrp, new THREE.BoxGeometry(0.16, 0.016, 0.108), casimirRingMat, -0.22, 0.045, 0, 0, 0, -0.20);
        casimirRingMeshes.push(strip);
    }

    const rearBody = mk(group, new THREE.CylinderGeometry(0.135, 0.148, 0.42, 20), frameMat, rx + 0.16, ry, rz, 0, 0, Math.PI * 0.5);
    rearBody.scale.set(0.86, 1.0, 1.42);
    const rearBezel = mk(group, new THREE.CylinderGeometry(0.132, 0.125, 0.08, 20), alloyMat, rx - 0.04, ry, rz, 0, 0, Math.PI * 0.5);
    rearBezel.scale.set(0.86, 1.0, 1.44);
    const rearGlow = mk(group, new THREE.CylinderGeometry(0.092, 0.092, 0.04, 18), casimirRingMat, rx - 0.078, ry, rz, 0, 0, Math.PI * 0.5);
    rearGlow.scale.set(0.76, 1.0, 1.62);
    casimirRingMeshes.push(rearGlow);

    mk(group, new THREE.BoxGeometry(0.14, 0.22, 0.24), ventMat, chinPos[0], chinPos[1], chinPos[2], 0, 0, 0.18);
    for (let f = -2; f <= 2; f++) {
        const fin = mk(
            group,
            new THREE.BoxGeometry(0.022, 0.165, 0.018),
            casimirRingMat,
            chinPos[0] + 0.068, chinPos[1] - 0.01, chinPos[2] + f * 0.042,
            0, 0, 0.18
        );
        casimirRingMeshes.push(fin);
    }

    for (const s of [-1, 1]) {
        const rail = mk(group, new THREE.BoxGeometry(0.56, 0.022, 0.034), casimirRingMat, 0.18, 0.225, s * 0.115);
        casimirRingMeshes.push(rail);
    }

    const auraGeo = new THREE.PlaneGeometry(auraSize[0], auraSize[1]);
    auraGeo.rotateX(-Math.PI / 2);
    const nullAura = mk(group, auraGeo, nullAuraMat, auraPos[0], auraPos[1], auraPos[2]);

    return { group, casimirRingMeshes, nullAura };
}

/**
 * High-Output Track Racing Null Drive: Velox ApexJet Casimir ND-90
 */
export function buildVeloxApexJetND90(ctx, hardpoints) {
    const { primaryMat, secondaryMat, frameMat, alloyMat, ventMat, casimirRingMat, nullAuraMat } = ctx.mats;
    const hp = hardpoints?.nullDrive || {};

    const rearNozzle = hp.rearNozzle || hp.rearHub || [-0.88, 0.35, 0];
    const [rx, ry, rz] = rearNozzle;
    const auraPos = hp.auraPos || [-0.24, 0.06, 0];
    const auraSize = hp.auraSize || [2.05, 1.08];

    const group = new THREE.Group();
    group.name = 'NullDrive_VeloxApexJetND90';
    const casimirRingMeshes = [];

    for (const s of [-1, 1]) {
        const podGrp = new THREE.Group();
        podGrp.position.set(-0.46, 0.315, s * 0.22);
        podGrp.rotation.set(s * -0.05, s * 0.08, -0.34);
        group.add(podGrp);

        mk(podGrp, new THREE.CylinderGeometry(0.066, 0.078, 0.44, 18), alloyMat, 0, 0, 0, 0, 0, Math.PI * 0.5);
        mk(podGrp, new THREE.CylinderGeometry(0.072, 0.064, 0.11, 16), frameMat, -0.24, 0, 0, 0, 0, Math.PI * 0.5);
        mk(podGrp, new THREE.CylinderGeometry(0.080, 0.062, 0.10, 16), frameMat, 0.24, 0, 0, 0, 0, Math.PI * 0.5);

        mk(podGrp, new THREE.BoxGeometry(0.24, 0.064, 0.022), ventMat, -0.02, 0.005, s * 0.068);
        const plasmaBar = mk(podGrp, new THREE.BoxGeometry(0.21, 0.042, 0.024), casimirRingMat, -0.02, 0.005, s * 0.074);
        casimirRingMeshes.push(plasmaBar);

        for (const gx of [-0.05, 0.03]) {
            mk(podGrp, new THREE.BoxGeometry(0.012, 0.058, 0.028), frameMat, gx, 0.005, s * 0.076);
        }
    }

    mk(group, new THREE.CylinderGeometry(0.145, 0.158, 0.42, 22), primaryMat, rx + 0.14, ry, rz, 0, 0, Math.PI * 0.5);
    mk(group, new THREE.CylinderGeometry(0.152, 0.140, 0.09, 22), frameMat, rx - 0.06, ry, rz, 0, 0, Math.PI * 0.5);
    for (const s of [-1, 1]) {
        mk(group, new THREE.BoxGeometry(0.22, 0.022, 0.018), secondaryMat, rx + 0.12, ry + 0.04, rz + s * 0.152);
    }
    mk(group, new THREE.CylinderGeometry(0.115, 0.115, 0.04, 22), ventMat, rx - 0.10, ry, rz, 0, 0, Math.PI * 0.5);
    const rearRing = mk(group, new THREE.TorusGeometry(0.102, 0.018, 10, 26), casimirRingMat, rx - 0.115, ry, rz, 0, Math.PI * 0.5, 0);
    casimirRingMeshes.push(rearRing);

    for (const s of [-1, 1]) {
        const rail = mk(group, new THREE.BoxGeometry(0.54, 0.020, 0.032), casimirRingMat, 0.18, 0.235, s * 0.11);
        casimirRingMeshes.push(rail);
    }

    const auraGeo = new THREE.PlaneGeometry(auraSize[0], auraSize[1]);
    auraGeo.rotateX(-Math.PI / 2);
    const nullAura = mk(group, auraGeo, nullAuraMat, auraPos[0], auraPos[1], auraPos[2]);

    return { group, casimirRingMeshes, nullAura };
}

/**
 * Top-Tier Grand-Touring Null Drive: Meridian GrandFlux Parallel Casimir ND-360
 */
export function buildMeridianGrandFluxND360(ctx, hardpoints) {
    const { primaryMat, secondaryMat, frameMat, alloyMat, ventMat, casimirRingMat, nullAuraMat } = ctx.mats;
    const hp = hardpoints?.nullDrive || {};

    const rearNozzle = hp.rearNozzle || hp.rearHub || [-1.02, 0.34, 0];
    const [rx, ry, rz] = rearNozzle;
    const auraPos = hp.auraPos || [-0.20, 0.06, 0];
    const auraSize = hp.auraSize || [2.42, 1.24];

    const group = new THREE.Group();
    group.name = 'NullDrive_MeridianGrandFluxND360';
    const casimirRingMeshes = [];

    const nacelleGeo = makeExtrudedPanel([
        [-0.42, -0.060],
        [0.26, -0.070],
        [0.36, -0.010],
        [0.22, 0.072],
        [-0.36, 0.082],
        [-0.46, 0.022]
    ], 0.092, 0.018);

    for (const s of [-1, 1]) {
        const nGrp = new THREE.Group();
        nGrp.position.set(-0.62, 0.32, s * 0.225);
        nGrp.rotation.set(s * -0.04, 0, -0.03);
        group.add(nGrp);

        mk(nGrp, nacelleGeo, secondaryMat, 0, 0, 0);
        mk(nGrp, new THREE.BoxGeometry(0.56, 0.026, 0.104), frameMat, -0.02, 0.008, 0);
        const sideGlow = mk(nGrp, new THREE.BoxGeometry(0.24, 0.018, 0.110), casimirRingMat, -0.26, -0.015, 0);
        casimirRingMeshes.push(sideGlow);
    }

    mk(group, new THREE.CylinderGeometry(0.155, 0.168, 0.44, 24), primaryMat, rx + 0.14, ry + 0.01, rz, 0, 0, Math.PI * 0.5);
    mk(group, new THREE.CylinderGeometry(0.162, 0.148, 0.09, 24), secondaryMat, rx - 0.07, ry + 0.01, rz, 0, 0, Math.PI * 0.5);
    mk(group, new THREE.CylinderGeometry(0.125, 0.125, 0.04, 24), ventMat, rx - 0.115, ry + 0.01, rz, 0, 0, Math.PI * 0.5);
    const rearRing = mk(group, new THREE.TorusGeometry(0.112, 0.018, 10, 26), casimirRingMat, rx - 0.130, ry + 0.01, rz, 0, Math.PI * 0.5, 0);
    casimirRingMeshes.push(rearRing);

    for (const s of [-1, 1]) {
        mk(group, new THREE.CylinderGeometry(0.056, 0.062, 0.18, 16), alloyMat, rx - 0.02, ry - 0.12, rz + s * 0.145, 0, 0, Math.PI * 0.5);
        mk(group, new THREE.CylinderGeometry(0.040, 0.040, 0.04, 14), ventMat, rx - 0.11, ry - 0.12, rz + s * 0.145, 0, 0, Math.PI * 0.5);
    }

    for (const s of [-1, 1]) {
        for (let tier = 0; tier < 3; tier++) {
            const plate = mk(
                group,
                new THREE.BoxGeometry(0.72 - tier * 0.06, 0.016, 0.036),
                casimirRingMat,
                0.08, 0.185 + tier * 0.028, s * (0.145 + tier * 0.016)
            );
            casimirRingMeshes.push(plate);
        }
    }

    const auraGeo = new THREE.PlaneGeometry(auraSize[0], auraSize[1]);
    auraGeo.rotateX(-Math.PI / 2);
    const nullAura = mk(group, auraGeo, nullAuraMat, auraPos[0], auraPos[1], auraPos[2]);

    return { group, casimirRingMeshes, nullAura };
}

/**
 * Top-Tier Limited Edition Trophy Null Drive: Verona Zenith Singularity Casimir ND-380
 */
export function buildVeronaZenithND380(ctx, hardpoints) {
    const { primaryMat, frameMat, ventMat, casimirRingMat, nullAuraMat } = ctx.mats;
    const hp = hardpoints?.nullDrive || {};

    const rearNozzle = hp.rearNozzle || hp.rearHub || [-0.94, 0.43, 0];
    const [rx, ry, rz] = rearNozzle;
    const auraPos = hp.auraPos || [-0.24, 0.06, 0];
    const auraSize = hp.auraSize || [2.25, 1.18];

    const goldTrimMat = new THREE.MeshStandardMaterial({
        color: '#e5be54',
        metalness: 0.86,
        roughness: 0.22
    });

    const group = new THREE.Group();
    group.name = 'NullDrive_VeronaZenithND380';
    const casimirRingMeshes = [];

    const drumX = rx + 0.44;
    mk(group, new THREE.CylinderGeometry(0.088, 0.092, 0.28, 20), frameMat, drumX, ry, rz, 0, 0, Math.PI * 0.5);
    for (const dxOff of [-0.095, -0.045, 0.005, 0.055, 0.105]) {
        const cRing = mk(
            group,
            new THREE.TorusGeometry(0.104, 0.015, 8, 22),
            casimirRingMat,
            drumX + dxOff, ry, rz,
            0, Math.PI * 0.5, 0
        );
        casimirRingMeshes.push(cRing);
    }
    mk(group, new THREE.CylinderGeometry(0.112, 0.105, 0.05, 20), goldTrimMat, drumX + 0.15, ry, rz, 0, 0, Math.PI * 0.5);
    mk(group, new THREE.CylinderGeometry(0.125, 0.118, 0.05, 20), goldTrimMat, drumX - 0.14, ry, rz, 0, 0, Math.PI * 0.5);

    mk(group, new THREE.CylinderGeometry(0.148, 0.180, 0.42, 24), primaryMat, rx + 0.12, ry + 0.01, rz, 0, 0, Math.PI * 0.5);
    mk(group, new THREE.CylinderGeometry(0.155, 0.142, 0.085, 24), goldTrimMat, rx - 0.09, ry + 0.01, rz, 0, 0, Math.PI * 0.5);
    for (const s of [-1, 1]) {
        mk(group, new THREE.BoxGeometry(0.32, 0.020, 0.018), goldTrimMat, rx + 0.12, ry + 0.045, rz + s * 0.172, 0, s * 0.08, 0);
    }

    mk(group, new THREE.CylinderGeometry(0.124, 0.124, 0.04, 24), ventMat, rx - 0.132, ry + 0.01, rz, 0, 0, Math.PI * 0.5);
    const outerNozzleRing = mk(group, new THREE.TorusGeometry(0.112, 0.016, 10, 28), casimirRingMat, rx - 0.145, ry + 0.01, rz, 0, Math.PI * 0.5, 0);
    const innerPlasmaCore = mk(group, new THREE.CylinderGeometry(0.088, 0.088, 0.03, 22), casimirRingMat, rx - 0.142, ry + 0.01, rz, 0, 0, Math.PI * 0.5);
    casimirRingMeshes.push(outerNozzleRing, innerPlasmaCore);

    const rearFinGeo = makeExtrudedPanel([
        [-0.22, -0.020],
        [0.14, -0.042],
        [0.18, 0.018],
        [-0.12, 0.044]
    ], 0.026, 0.006);

    for (const s of [-1, 1]) {
        const fin = new THREE.Group();
        fin.position.set(rx + 0.24, ry - 0.115, rz + s * 0.245);
        fin.rotation.set(s * -0.52, s * -0.24, 0.12);
        group.add(fin);
        mk(fin, rearFinGeo, goldTrimMat, 0, 0, 0);
        mk(fin, new THREE.BoxGeometry(0.24, 0.014, 0.032), frameMat, -0.02, 0.008, 0);
    }

    for (const s of [-1, 1]) {
        const strip = mk(group, new THREE.BoxGeometry(0.58, 0.020, 0.034), casimirRingMat, 0.14, 0.205, s * 0.115);
        casimirRingMeshes.push(strip);
    }

    const auraGeo = new THREE.PlaneGeometry(auraSize[0], auraSize[1]);
    auraGeo.rotateX(-Math.PI / 2);
    const nullAura = mk(group, auraGeo, nullAuraMat, auraPos[0], auraPos[1], auraPos[2]);

    return { group, casimirRingMeshes, nullAura };
}