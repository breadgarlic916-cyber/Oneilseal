/**
 * Hoverbike EV Modular Battery 3D Model Registry
 *
 * Snaps cleanly onto `hardpoints.battery` provided by the installed Frame model.
 * Register new battery pack visuals with `registerBatteryModel(batteryId, fn)`.
 */

import * as THREE from 'three';
import { mk, addConduit } from './helpers.js';

/**
 * Starter Battery: Viceroy Cell-120 (Exposed Mid-Frame Finned Pack + Live Charge Strip)
 */
function buildViceroyCell120(ctx, hardpoints) {
    const { batteryBodyMat, alloyMat, frameMat, batGaugeMat } = ctx.mats;
    const pos = hardpoints?.battery?.pos || [0.08, 0.50, 0];

    const group = new THREE.Group();
    group.name = 'Battery_ViceroyCell120';
    group.position.set(pos[0], pos[1], pos[2]);

    mk(group, new THREE.BoxGeometry(0.36, 0.30, 0.32), batteryBodyMat, 0, 0, 0);

    for (const s of [-1, 1]) {
        mk(group, new THREE.CylinderGeometry(0.115, 0.115, 0.038, 16), alloyMat, -0.02, -0.01, s * 0.168, Math.PI * 0.5, 0, 0);
        mk(group, new THREE.CylinderGeometry(0.082, 0.082, 0.046, 14), frameMat, -0.02, -0.01, s * 0.172, Math.PI * 0.5, 0, 0);
        for (let r = -2; r <= 2; r++) {
            mk(group, new THREE.BoxGeometry(0.22, 0.012, 0.018), alloyMat, 0.04, -0.01 + r * 0.034, s * 0.174);
        }
        const gaugeBar = mk(group, new THREE.BoxGeometry(0.16, 0.018, 0.014), batGaugeMat, 0.01, 0.12, s * 0.174);
        gaugeBar.name = 'batGauge';
    }

    return { group };
}

/**
 * Commercial Extended-Range Battery: Kestrel Cell-360 Commercial (360 Wh Fast-Swap Core)
 */
function buildKestrelCell360(ctx, hardpoints) {
    const { batteryBodyMat, secondaryMat, alloyMat, copperMat, frameMat, batGaugeMat } = ctx.mats;
    const pos = hardpoints?.battery?.pos || [0.08, 0.50, 0];

    const group = new THREE.Group();
    group.name = 'Battery_KestrelCell360';
    group.position.set(pos[0], pos[1], pos[2]);

    mk(group, new THREE.BoxGeometry(0.40, 0.32, 0.35), batteryBodyMat, 0, 0, 0);
    mk(group, new THREE.BoxGeometry(0.38, 0.04, 0.36), frameMat, 0, 0.155, 0);

    for (const s of [-1, 1]) {
        mk(group, new THREE.CylinderGeometry(0.125, 0.125, 0.042, 18), alloyMat, -0.02, -0.01, s * 0.180, Math.PI * 0.5, 0, 0);
        mk(group, new THREE.CylinderGeometry(0.088, 0.088, 0.050, 16), frameMat, -0.02, -0.01, s * 0.184, Math.PI * 0.5, 0, 0);
        mk(group, new THREE.CylinderGeometry(0.036, 0.036, 0.054, 12), copperMat, -0.02, -0.01, s * 0.186, Math.PI * 0.5, 0, 0);
        for (let r = -2; r <= 2; r++) {
            mk(group, new THREE.BoxGeometry(0.25, 0.014, 0.020), alloyMat, 0.05, -0.01 + r * 0.036, s * 0.186);
        }
        mk(group, new THREE.BoxGeometry(0.055, 0.10, 0.024), secondaryMat, -0.15, 0.06, s * 0.182);
        const gaugeBar = mk(group, new THREE.BoxGeometry(0.20, 0.022, 0.016), batGaugeMat, 0.02, 0.128, s * 0.188);
        gaugeBar.name = 'batGauge';
    }

    return { group };
}

/**
 * Expedition Armored Battery: Ridgeline FieldCell-220 (220 Wh Heavy-Duty Caged Core)
 */
function buildRidgelineField220(ctx, hardpoints) {
    const { batteryBodyMat, primaryMat, secondaryMat, alloyMat, copperMat, frameMat, batGaugeMat } = ctx.mats;
    const pos = hardpoints?.battery?.pos || [0.08, 0.50, 0];

    const group = new THREE.Group();
    group.name = 'Battery_RidgelineField220';
    group.position.set(pos[0], pos[1], pos[2]);

    mk(group, new THREE.BoxGeometry(0.42, 0.33, 0.34), batteryBodyMat, 0.01, 0, 0);
    mk(group, new THREE.BoxGeometry(0.36, 0.08, 0.32), frameMat, 0.03, 0.18, 0, 0, 0, -0.18);

    for (const s of [-1, 1]) {
        mk(group, new THREE.CylinderGeometry(0.118, 0.118, 0.044, 16), alloyMat, -0.04, -0.03, s * 0.174, Math.PI * 0.5, 0, 0);
        mk(group, new THREE.CylinderGeometry(0.084, 0.084, 0.052, 14), frameMat, -0.04, -0.03, s * 0.178, Math.PI * 0.5, 0, 0);
        mk(group, new THREE.CylinderGeometry(0.032, 0.032, 0.056, 12), copperMat, -0.04, -0.03, s * 0.180, Math.PI * 0.5, 0, 0);

        for (let r = -2; r <= 2; r++) {
            mk(group, new THREE.BoxGeometry(0.24, 0.016, 0.024), frameMat, 0.08, -0.02 + r * 0.040, s * 0.178);
        }
        mk(group, new THREE.BoxGeometry(0.045, 0.14, 0.026), primaryMat, 0.18, 0.03, s * 0.176);
        mk(group, new THREE.BoxGeometry(0.040, 0.06, 0.028), secondaryMat, -0.17, 0.08, s * 0.176);

        const gaugeBar = mk(group, new THREE.BoxGeometry(0.19, 0.020, 0.016), batGaugeMat, 0.03, 0.135, s * 0.182);
        gaugeBar.name = 'batGauge';
    }

    return { group };
}

/**
 * Heavy Industrial Battery Vault: Bastion VaultCell-640 Industrial (640 Wh Modular Power Core)
 */
function buildBastionVault640(ctx, hardpoints) {
    const { batteryBodyMat, primaryMat, secondaryMat, alloyMat, copperMat, frameMat, batGaugeMat } = ctx.mats;
    const pos = hardpoints?.battery?.pos || [0.12, 0.49, 0];

    const group = new THREE.Group();
    group.name = 'Battery_BastionVault640';
    group.position.set(pos[0], pos[1], pos[2]);

    mk(group, new THREE.BoxGeometry(0.56, 0.36, 0.44), batteryBodyMat, 0.01, -0.01, 0);
    mk(group, new THREE.BoxGeometry(0.52, 0.06, 0.46), frameMat, 0.01, 0.17, 0);
    mk(group, new THREE.BoxGeometry(0.54, 0.05, 0.45), frameMat, 0.01, -0.18, 0);

    for (const s of [-1, 1]) {
        mk(group, new THREE.BoxGeometry(0.48, 0.28, 0.024), primaryMat, 0.01, -0.01, s * 0.224);
        for (const rx of [-0.18, 0.0, 0.18]) {
            mk(group, new THREE.BoxGeometry(0.036, 0.32, 0.036), frameMat, 0.01 + rx, -0.01, s * 0.228);
        }
        mk(group, new THREE.BoxGeometry(0.46, 0.022, 0.028), secondaryMat, 0.01, 0.095, s * 0.234);
        mk(group, new THREE.BoxGeometry(0.08, 0.024, 0.028), alloyMat, -0.09, -0.02, s * 0.238);
        mk(group, new THREE.BoxGeometry(0.08, 0.024, 0.028), alloyMat, 0.11, -0.02, s * 0.238);
        mk(group, new THREE.CylinderGeometry(0.034, 0.034, 0.044, 12), copperMat, -0.22, -0.11, s * 0.222, Math.PI * 0.5, 0, 0);
        const gaugeBar = mk(group, new THREE.BoxGeometry(0.24, 0.024, 0.018), batGaugeMat, 0.01, 0.135, s * 0.236);
        gaugeBar.name = 'batGauge';
    }

    return { group };
}

/**
 * Executive Luxury Battery Core: Aurelia ExecCore-420 (420 Wh Seamless Fast-Swap Hub)
 */
function buildAureliaCore420(ctx, hardpoints) {
    const { batteryBodyMat, alloyMat, frameMat, casimirRingMat, batGaugeMat } = ctx.mats;
    const pos = hardpoints?.battery?.pos || [0.06, 0.47, 0];

    const group = new THREE.Group();
    group.name = 'Battery_AureliaCore420';
    group.position.set(pos[0], pos[1], pos[2]);

    mk(group, new THREE.BoxGeometry(0.42, 0.32, 0.34), frameMat, 0.04, 0, 0);

    for (const s of [-1, 1]) {
        const hz = s * 0.205;
        mk(group, new THREE.CylinderGeometry(0.142, 0.142, 0.044, 24), alloyMat, -0.10, -0.03, hz, Math.PI * 0.5, 0, 0);
        mk(group, new THREE.CylinderGeometry(0.118, 0.118, 0.052, 22), frameMat, -0.10, -0.03, hz, Math.PI * 0.5, 0, 0);
        mk(group, new THREE.CylinderGeometry(0.072, 0.072, 0.058, 20), batteryBodyMat, -0.10, -0.03, hz, Math.PI * 0.5, 0, 0);
        mk(group, new THREE.TorusGeometry(0.094, 0.012, 8, 24), casimirRingMat, -0.10, -0.03, hz + s * 0.028);
        const gaugeBar = mk(group, new THREE.BoxGeometry(0.14, 0.016, 0.014), batGaugeMat, -0.10, 0.118, hz + s * 0.020);
        gaugeBar.name = 'batGauge';
    }

    return { group };
}

/**
 * Track Racing High-Discharge Battery: Velox SprintCell-280 (280 Wh Carbon-Encased Core)
 * Compact lightweight pack with exposed circular machined alloy side clutch/core cover
 * matching the Matte Black & Crimson racer concept art.
 */
function buildVeloxSprint280(ctx, hardpoints) {
    const { batteryBodyMat, secondaryMat, alloyMat, frameMat, batGaugeMat } = ctx.mats;
    const pos = hardpoints?.battery?.pos || [0.07, 0.48, 0];

    const group = new THREE.Group();
    group.name = 'Battery_VeloxSprint280';
    group.position.set(pos[0], pos[1], pos[2]);

    mk(group, new THREE.BoxGeometry(0.36, 0.29, 0.31), frameMat, 0.02, 0, 0);

    for (const s of [-1, 1]) {
        const hz = s * 0.185;
        // Exposed machined circular track power-core housing
        mk(group, new THREE.CylinderGeometry(0.125, 0.125, 0.042, 22), batteryBodyMat, -0.08, -0.02, hz, Math.PI * 0.5, 0, 0);
        mk(group, new THREE.CylinderGeometry(0.096, 0.096, 0.050, 20), alloyMat, -0.08, -0.02, hz, Math.PI * 0.5, 0, 0);
        mk(group, new THREE.CylinderGeometry(0.068, 0.068, 0.056, 18), frameMat, -0.08, -0.02, hz, Math.PI * 0.5, 0, 0);
        mk(group, new THREE.TorusGeometry(0.096, 0.008, 8, 22), secondaryMat, -0.08, -0.02, hz + s * 0.024);

        const gaugeBar = mk(group, new THREE.BoxGeometry(0.14, 0.016, 0.014), batGaugeMat, -0.08, 0.115, hz + s * 0.016);
        gaugeBar.name = 'batGauge';
    }

    return { group };
}

/**
 * Top-Tier Liquid-Cooled Solid-State Battery Vault: Meridian SolidState Vault-1100 (1,100 Wh)
 * Matches the Navy & Silver Cruiser's exposed brushed-silver ribbed battery block with
 * signature high-voltage orange power cables curving forward into the front fairing!
 */
function buildMeridianSolid1100(ctx, hardpoints) {
    const { secondaryMat, alloyMat, frameMat, batGaugeMat } = ctx.mats;
    const pos = hardpoints?.battery?.pos || [0.06, 0.49, 0];

    const hvOrangeMat = new THREE.MeshStandardMaterial({
        color: '#ea580c',
        metalness: 0.22,
        roughness: 0.42
    });

    const group = new THREE.Group();
    group.name = 'Battery_MeridianSolid1100';
    group.position.set(pos[0], pos[1], pos[2]);

    // Solid brushed-silver liquid-cooled vault core
    mk(group, new THREE.BoxGeometry(0.46, 0.27, 0.39), secondaryMat, -0.02, -0.01, 0);
    mk(group, new THREE.BoxGeometry(0.48, 0.04, 0.41), frameMat, -0.02, 0.125, 0);
    mk(group, new THREE.BoxGeometry(0.48, 0.04, 0.41), frameMat, -0.02, -0.145, 0);

    for (const s of [-1, 1]) {
        const hz = s * 0.198;
        // Ribbed liquid-cooling side plate & recessed alloy module panels
        mk(group, new THREE.BoxGeometry(0.40, 0.21, 0.022), alloyMat, -0.02, -0.01, hz);
        for (let r = -2; r <= 2; r++) {
            mk(group, new THREE.BoxGeometry(0.36, 0.012, 0.028), frameMat, -0.02, -0.01 + r * 0.036, hz + s * 0.004);
        }
        // Signature triple high-voltage orange power cables curving out of the front of the vault!
        for (let k = 0; k < 3; k++) {
            const ky = -0.075 + k * 0.065;
            addConduit(group, [
                [0.21, ky, s * 0.145],
                [0.31, ky + 0.012, s * 0.185],
                [0.42, ky + 0.025, s * 0.135]
            ], 0.013, hvOrangeMat);
        }
        const gaugeBar = mk(group, new THREE.BoxGeometry(0.22, 0.018, 0.016), batGaugeMat, -0.02, 0.098, hz + s * 0.016);
        gaugeBar.name = 'batGauge';
    }

    return { group };
}

/**
 * Trophy-Spec 24K Gold-Plated Solid-State Battery Array: Verona TrophyVault-1200 (1,200 Wh)
 * Matches the Purple & Gold Trophy concept sheet's signature exposed array of vertical
 * hand-crafted gold-plated solid-state battery cells with braided HV conduits!
 */
function buildVeronaTrophy1200(ctx, hardpoints) {
    const { secondaryMat, frameMat, copperMat, casimirRingMat, batGaugeMat } = ctx.mats;
    const pos = hardpoints?.battery?.pos || [0.06, 0.48, 0];

    const goldCellMat = new THREE.MeshStandardMaterial({
        color: '#e6c057',
        metalness: 0.85,
        roughness: 0.24
    });

    const group = new THREE.Group();
    group.name = 'Battery_VeronaTrophy1200';
    group.position.set(pos[0], pos[1], pos[2]);

    // Dark obsidian core housing + top/bottom gold bus rails
    mk(group, new THREE.BoxGeometry(0.46, 0.26, 0.36), frameMat, 0.01, -0.01, 0);
    mk(group, new THREE.BoxGeometry(0.48, 0.036, 0.38), secondaryMat, 0.01, 0.118, 0);
    mk(group, new THREE.BoxGeometry(0.48, 0.036, 0.38), secondaryMat, 0.01, -0.138, 0);

    for (const s of [-1, 1]) {
        const hz = s * 0.186;
        // 6 sculpted vertical 24K gold-plated solid-state cell modules (Side & 3/4 Views!)
        for (let c = 0; c < 6; c++) {
            const cx = -0.175 + c * 0.072;
            mk(group, new THREE.BoxGeometry(0.056, 0.215, 0.036), goldCellMat, cx, -0.01, hz);
            mk(group, new THREE.BoxGeometry(0.038, 0.016, 0.042), frameMat, cx, 0.055, hz + s * 0.004);
            mk(group, new THREE.BoxGeometry(0.038, 0.016, 0.042), frameMat, cx, -0.075, hz + s * 0.004);
        }
        // Braided gold/copper HV bus conduits sweeping forward & aft from the battery vault
        addConduit(group, [
            [0.22, -0.04, s * 0.155],
            [0.31, -0.02, s * 0.185],
            [0.39, 0.02, s * 0.135]
        ], 0.012, copperMat);
        addConduit(group, [
            [-0.22, -0.06, s * 0.155],
            [-0.31, -0.07, s * 0.175],
            [-0.40, -0.04, s * 0.145]
        ], 0.012, copperMat);

        // Glowing cyan telemetry accent strip + live battery charge gauge bar
        mk(group, new THREE.BoxGeometry(0.36, 0.012, 0.014), casimirRingMat, 0.01, -0.120, hz + s * 0.016);
        const gaugeBar = mk(group, new THREE.BoxGeometry(0.24, 0.018, 0.016), batGaugeMat, 0.01, 0.100, hz + s * 0.018);
        gaugeBar.name = 'batGauge';
    }

    return { group };
}

const BATTERY_MODELS = new Map();
BATTERY_MODELS.set('bat_viceroy_cell120', buildViceroyCell120);
BATTERY_MODELS.set('bat_kestrel_cell360', buildKestrelCell360);
BATTERY_MODELS.set('bat_ridgeline_field220', buildRidgelineField220);
BATTERY_MODELS.set('bat_bastion_vault640', buildBastionVault640);
BATTERY_MODELS.set('bat_aurelia_core420', buildAureliaCore420);
BATTERY_MODELS.set('bat_velox_sprint280', buildVeloxSprint280);
BATTERY_MODELS.set('bat_meridian_solid1100', buildMeridianSolid1100);
BATTERY_MODELS.set('bat_verona_trophy1200', buildVeronaTrophy1200);

export function registerBatteryModel(batteryId, builderFn) {
    if (batteryId && typeof builderFn === 'function') {
        BATTERY_MODELS.set(batteryId, builderFn);
    }
}

export function buildBatteryModel(batteryId, ctx, hardpoints) {
    const fn = BATTERY_MODELS.get(batteryId) || buildViceroyCell120;
    return fn(ctx, hardpoints);
}