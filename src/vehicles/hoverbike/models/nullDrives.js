/**
 * Hoverbike Casimir Null Drive 3D Model Registry
 *
 * Snaps cleanly onto `hardpoints.nullDrive` provided by the installed Frame model
 * and returns `{ group, casimirRingMeshes, nullAura }` for live throttle/lift pulse animation.
 * Register new Null Drive visuals with `registerNullDriveModel(driveId, fn)`.
 */

import * as THREE from 'three';
import { mk, addConduit, addStrut, makeExtrudedPanel } from './helpers.js';

/**
 * Starter Null Drive: QuietLift Casimir ND-10
 */
function buildQuietLiftND10(ctx, hardpoints) {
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
function buildTrailCoreND14(ctx, hardpoints) {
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
function buildForgeThrustND32(ctx, hardpoints) {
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

/**
 * Executive Luxury Null Drive: Aurelia SilkLift Quantum ND-34
 */
function buildSilkLiftND34(ctx, hardpoints) {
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
 * Matches the Matte Black & Crimson racer concept art's signature upswept titanium/carbon
 * side thruster pods with glowing cyan plasma slot emitters + massive circular cyan ring
 * rear afterburner thruster!
 */
function buildVeloxApexJetND90(ctx, hardpoints) {
    const { primaryMat, secondaryMat, frameMat, alloyMat, ventMat, casimirRingMat, nullAuraMat } = ctx.mats;
    const hp = hardpoints?.nullDrive || {};

    const rearNozzle = hp.rearNozzle || hp.rearHub || [-0.88, 0.35, 0];
    const [rx, ry, rz] = rearNozzle;
    const auraPos = hp.auraPos || [-0.24, 0.06, 0];
    const auraSize = hp.auraSize || [2.05, 1.08];

    const group = new THREE.Group();
    group.name = 'NullDrive_VeloxApexJetND90';
    const casimirRingMeshes = [];

    // 1. Twin Upswept Exhaust-Style Titanium & Carbon Side Casimir Thruster Pods (3/4 & Side Views!)
    for (const s of [-1, 1]) {
        const podGrp = new THREE.Group();
        podGrp.position.set(-0.46, 0.315, s * 0.22);
        podGrp.rotation.set(s * -0.05, s * 0.08, -0.34); // aggressive track exhaust upsweep
        group.add(podGrp);

        // Brushed titanium canister body + dark carbon end-caps
        mk(podGrp, new THREE.CylinderGeometry(0.066, 0.078, 0.44, 18), alloyMat, 0, 0, 0, 0, 0, Math.PI * 0.5);
        mk(podGrp, new THREE.CylinderGeometry(0.072, 0.064, 0.11, 16), frameMat, -0.24, 0, 0, 0, 0, Math.PI * 0.5);
        mk(podGrp, new THREE.CylinderGeometry(0.080, 0.062, 0.10, 16), frameMat, 0.24, 0, 0, 0, 0, Math.PI * 0.5);

        // Signature recessed glowing cyan longitudinal plasma emitter slot on outer canister face!
        mk(podGrp, new THREE.BoxGeometry(0.24, 0.064, 0.022), ventMat, -0.02, 0.005, s * 0.068);
        const plasmaBar = mk(podGrp, new THREE.BoxGeometry(0.21, 0.042, 0.024), casimirRingMat, -0.02, 0.005, s * 0.074);
        casimirRingMeshes.push(plasmaBar);

        // Twin fine vertical plasma grill fins across the cyan slot
        for (const gx of [-0.05, 0.03]) {
            mk(podGrp, new THREE.BoxGeometry(0.012, 0.058, 0.028), frameMat, gx, 0.005, s * 0.076);
        }
    }

    // 2. Central Matte-Carbon Rear Thruster Housing & Large Circular Glowing Cyan Ring Nozzle (Rear View!)
    mk(group, new THREE.CylinderGeometry(0.145, 0.158, 0.42, 22), primaryMat, rx + 0.14, ry, rz, 0, 0, Math.PI * 0.5);
    mk(group, new THREE.CylinderGeometry(0.152, 0.140, 0.09, 22), frameMat, rx - 0.06, ry, rz, 0, 0, Math.PI * 0.5);
    // Subtle crimson race accent strips on sides of rear thruster housing
    for (const s of [-1, 1]) {
        mk(group, new THREE.BoxGeometry(0.22, 0.022, 0.018), secondaryMat, rx + 0.12, ry + 0.04, rz + s * 0.152);
    }
    // Deep recessed dark nozzle throat + bright circular Electric Cyan plasma ring!
    mk(group, new THREE.CylinderGeometry(0.115, 0.115, 0.04, 22), ventMat, rx - 0.10, ry, rz, 0, 0, Math.PI * 0.5);
    const rearRing = mk(group, new THREE.TorusGeometry(0.102, 0.018, 10, 26), casimirRingMat, rx - 0.115, ry, rz, 0, Math.PI * 0.5, 0);
    casimirRingMeshes.push(rearRing);

    // 3. Flush Ground-Effect Underbelly Casimir Strip Rails
    for (const s of [-1, 1]) {
        const rail = mk(group, new THREE.BoxGeometry(0.54, 0.020, 0.032), casimirRingMat, 0.18, 0.235, s * 0.11);
        casimirRingMeshes.push(rail);
    }

    // 4. Soft Underside Levitation Field Aura
    const auraGeo = new THREE.PlaneGeometry(auraSize[0], auraSize[1]);
    auraGeo.rotateX(-Math.PI / 2);
    const nullAura = mk(group, auraGeo, nullAuraMat, auraPos[0], auraPos[1], auraPos[2]);

    return { group, casimirRingMeshes, nullAura };
}

/**
 * Top-Tier Grand-Touring Null Drive: Meridian GrandFlux Parallel Casimir ND-360
 * Matches the Navy & Silver Cruiser's signature parallel horizontal glowing cyan
 * under-keel vacuum-gap plates, brushed-silver side exhaust nacelles, and circular
 * glowing cyan rear thruster ring flanked by twin lower auxiliary ducts.
 */
function buildMeridianGrandFluxND360(ctx, hardpoints) {
    const { primaryMat, secondaryMat, frameMat, alloyMat, ventMat, casimirRingMat, nullAuraMat } = ctx.mats;
    const hp = hardpoints?.nullDrive || {};

    const rearNozzle = hp.rearNozzle || hp.rearHub || [-1.02, 0.34, 0];
    const [rx, ry, rz] = rearNozzle;
    const auraPos = hp.auraPos || [-0.20, 0.06, 0];
    const auraSize = hp.auraSize || [2.42, 1.24];

    const group = new THREE.Group();
    group.name = 'NullDrive_MeridianGrandFluxND360';
    const casimirRingMeshes = [];

    // 1. Twin Brushed-Silver Rear Grand-Cruiser Side Nacelle Shrouds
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

    // 2. Central Rear Thruster Cowling + Large Circular Glowing Cyan Plasma Ring & Twin Lower Ducts
    mk(group, new THREE.CylinderGeometry(0.155, 0.168, 0.44, 24), primaryMat, rx + 0.14, ry + 0.01, rz, 0, 0, Math.PI * 0.5);
    mk(group, new THREE.CylinderGeometry(0.162, 0.148, 0.09, 24), secondaryMat, rx - 0.07, ry + 0.01, rz, 0, 0, Math.PI * 0.5);
    mk(group, new THREE.CylinderGeometry(0.125, 0.125, 0.04, 24), ventMat, rx - 0.115, ry + 0.01, rz, 0, 0, Math.PI * 0.5);
    const rearRing = mk(group, new THREE.TorusGeometry(0.112, 0.018, 10, 26), casimirRingMat, rx - 0.130, ry + 0.01, rz, 0, Math.PI * 0.5, 0);
    casimirRingMeshes.push(rearRing);

    for (const s of [-1, 1]) {
        mk(group, new THREE.CylinderGeometry(0.056, 0.062, 0.18, 16), alloyMat, rx - 0.02, ry - 0.12, rz + s * 0.145, 0, 0, Math.PI * 0.5);
        mk(group, new THREE.CylinderGeometry(0.040, 0.040, 0.04, 14), ventMat, rx - 0.11, ry - 0.12, rz + s * 0.145, 0, 0, Math.PI * 0.5);
    }

    // 3. Signature Parallel Horizontal Under-Keel Quantum Vacuum-Gap Emitter Plates (Side & 3/4 Views!)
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

    // 4. Soft Underside Levitation Field Aura
    const auraGeo = new THREE.PlaneGeometry(auraSize[0], auraSize[1]);
    auraGeo.rotateX(-Math.PI / 2);
    const nullAura = mk(group, auraGeo, nullAuraMat, auraPos[0], auraPos[1], auraPos[2]);

    return { group, casimirRingMeshes, nullAura };
}

/**
 * Top-Tier Limited Edition Trophy Null Drive: Verona Zenith Singularity Casimir ND-380
 * Matches the Purple & Gold Trophy concept sheet:
 *  - Exposed glowing cyan parallel-plate Casimir emitter drum right behind the gold trellis
 *  - Sculpted metallic Deep Royal Purple tapered rear jet nacelle with 24K Gold filigree collar
 *  - Signature swept-back 24K Gold rear stabilizer winglets jutting from the lower thruster pod
 *  - Bright circular Electric Cyan plasma afterburner core framed in a 24K Gold nozzle ring!
 */
function buildVeronaZenithND380(ctx, hardpoints) {
    const { primaryMat, secondaryMat, frameMat, ventMat, casimirRingMat, nullAuraMat } = ctx.mats;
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

    // 1. Exposed Glowing Cyan Casimir Magnetic Emitter Cylinder Drum ahead of the rear pod (Side & 3/4 Views!)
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
    // 24K Gold front mounting collar & structural forks clamping the emitter drum
    mk(group, new THREE.CylinderGeometry(0.112, 0.105, 0.05, 20), goldTrimMat, drumX + 0.15, ry, rz, 0, 0, Math.PI * 0.5);
    mk(group, new THREE.CylinderGeometry(0.125, 0.118, 0.05, 20), goldTrimMat, drumX - 0.14, ry, rz, 0, 0, Math.PI * 0.5);

    // 2. Sculpted Deep Royal Purple Tapered Torpedo Rear Thruster Pod (Side, Top & Rear Views!)
    mk(group, new THREE.CylinderGeometry(0.148, 0.180, 0.42, 24), primaryMat, rx + 0.12, ry + 0.01, rz, 0, 0, Math.PI * 0.5);
    mk(group, new THREE.CylinderGeometry(0.155, 0.142, 0.085, 24), goldTrimMat, rx - 0.09, ry + 0.01, rz, 0, 0, Math.PI * 0.5);
    // Gold filigree accent ridges along the purple rear thruster cowling
    for (const s of [-1, 1]) {
        mk(group, new THREE.BoxGeometry(0.32, 0.020, 0.018), goldTrimMat, rx + 0.12, ry + 0.045, rz + s * 0.172, 0, s * 0.08, 0);
    }

    // 3. Large Circular Glowing Electric Cyan Plasma Core Nozzle (Rear View!)
    mk(group, new THREE.CylinderGeometry(0.124, 0.124, 0.04, 24), ventMat, rx - 0.132, ry + 0.01, rz, 0, 0, Math.PI * 0.5);
    const outerNozzleRing = mk(group, new THREE.TorusGeometry(0.112, 0.016, 10, 28), casimirRingMat, rx - 0.145, ry + 0.01, rz, 0, Math.PI * 0.5, 0);
    const innerPlasmaCore = mk(group, new THREE.CylinderGeometry(0.088, 0.088, 0.03, 22), casimirRingMat, rx - 0.142, ry + 0.01, rz, 0, 0, Math.PI * 0.5);
    casimirRingMeshes.push(outerNozzleRing, innerPlasmaCore);

    // 4. Signature Swept-Back 24K Gold Rear Aerodynamic Stabilizer Winglets (3/4, Side, Top & Rear Views!)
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

    // 5. Sleek Underbelly Parallel Cyan Casimir Emitter Strips
    for (const s of [-1, 1]) {
        const strip = mk(group, new THREE.BoxGeometry(0.58, 0.020, 0.034), casimirRingMat, 0.14, 0.205, s * 0.115);
        casimirRingMeshes.push(strip);
    }

    // 6. Soft Underside Levitation Field Aura
    const auraGeo = new THREE.PlaneGeometry(auraSize[0], auraSize[1]);
    auraGeo.rotateX(-Math.PI / 2);
    const nullAura = mk(group, auraGeo, nullAuraMat, auraPos[0], auraPos[1], auraPos[2]);

    return { group, casimirRingMeshes, nullAura };
}

const NULL_DRIVE_MODELS = new Map();
NULL_DRIVE_MODELS.set('nd_viceroy_quietlift', buildQuietLiftND10);
NULL_DRIVE_MODELS.set('nd_ridgeline_trailcore', buildTrailCoreND14);
NULL_DRIVE_MODELS.set('nd_bastion_forgethrust', buildForgeThrustND32);
NULL_DRIVE_MODELS.set('nd_aurelia_silklift', buildSilkLiftND34);
NULL_DRIVE_MODELS.set('nd_velox_apex90', buildVeloxApexJetND90);
NULL_DRIVE_MODELS.set('nd_meridian_grandflux', buildMeridianGrandFluxND360);
NULL_DRIVE_MODELS.set('nd_verona_zenith380', buildVeronaZenithND380);

export function registerNullDriveModel(driveId, builderFn) {
    if (driveId && typeof builderFn === 'function') {
        NULL_DRIVE_MODELS.set(driveId, builderFn);
    }
}

export function buildNullDriveModel(driveId, ctx, hardpoints) {
    const fn = NULL_DRIVE_MODELS.get(driveId) || buildQuietLiftND10;
    return fn(ctx, hardpoints);
}