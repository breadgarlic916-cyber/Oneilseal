/**
 * Hoverbike Inertial Dampener 3D Model Registry
 *
 * Snaps cleanly onto `hardpoints.dampener` (between the front Shears) provided by the
 * installed Frame model and returns `{ group, dampenerCore, gimbalOuter }` for live spin
 * and warm regenerative-braking glow animations.
 * Register new Dampener designs with `registerDampenerModel(dampenerId, fn)`.
 */

import * as THREE from 'three';
import { mk } from './helpers.js';

/**
 * Starter Inertial Dampener: SoftStop Copper Core ID-1
 */
function buildSoftStopCopperCoreID1(ctx, hardpoints) {
    const { alloyMat, frameMat, dampenerMat, casimirRingMat } = ctx.mats;
    const hp = hardpoints?.dampener || {};
    const pos = hp.pos || [0.86, 0.31, 0];
    const spanWidth = hp.spanWidth != null ? hp.spanWidth : 0.28;

    const group = new THREE.Group();
    group.name = 'Dampener_SoftStopCopperCoreID1';
    group.position.set(pos[0], pos[1], pos[2]);

    mk(group, new THREE.CylinderGeometry(0.018, 0.018, spanWidth, 10), alloyMat, 0, 0, 0, Math.PI * 0.5, 0, 0);
    const gimbalOuter = mk(group, new THREE.TorusGeometry(0.118, 0.012, 8, 22), frameMat, 0, 0, 0, 0, Math.PI * 0.5, 0);

    const dampenerCore = new THREE.Group();
    group.add(dampenerCore);
    mk(dampenerCore, new THREE.SphereGeometry(0.094, 20, 16), dampenerMat, 0, 0, 0);
    mk(dampenerCore, new THREE.TorusGeometry(0.096, 0.008, 8, 20), frameMat, 0, 0, 0, Math.PI * 0.5, 0, 0);
    mk(dampenerCore, new THREE.TorusGeometry(0.096, 0.007, 8, 20), casimirRingMat, 0, 0, 0, 0, 0, 0);

    return { group, dampenerCore, gimbalOuter };
}

/**
 * Expedition Inertial Dampener: Caged Copper Gyro ID-15
 */
function buildCagedCopperGyroID15(ctx, hardpoints) {
    const { primaryMat, alloyMat, frameMat, dampenerMat, casimirRingMat } = ctx.mats;
    const hp = hardpoints?.dampener || {};
    const pos = hp.pos || [0.87, 0.31, 0];
    const spanWidth = hp.spanWidth != null ? hp.spanWidth : 0.29;

    const group = new THREE.Group();
    group.name = 'Dampener_CagedCopperGyroID15';
    group.position.set(pos[0], pos[1], pos[2]);

    mk(group, new THREE.CylinderGeometry(0.022, 0.022, spanWidth, 12), alloyMat, 0, 0, 0, Math.PI * 0.5, 0, 0);
    const gimbalOuter = mk(group, new THREE.TorusGeometry(0.126, 0.014, 8, 22), primaryMat, 0, 0, 0, 0, Math.PI * 0.5, 0);
    mk(group, new THREE.TorusGeometry(0.126, 0.012, 8, 22), frameMat, 0, 0, 0, Math.PI * 0.25, 0, 0);
    mk(group, new THREE.TorusGeometry(0.126, 0.012, 8, 22), frameMat, 0, 0, 0, -Math.PI * 0.25, 0, 0);

    const dampenerCore = new THREE.Group();
    group.add(dampenerCore);
    mk(dampenerCore, new THREE.SphereGeometry(0.102, 22, 16), dampenerMat, 0, 0, 0);
    mk(dampenerCore, new THREE.TorusGeometry(0.104, 0.009, 8, 20), frameMat, 0, 0, 0, Math.PI * 0.5, 0, 0);
    mk(dampenerCore, new THREE.TorusGeometry(0.104, 0.008, 8, 20), casimirRingMat, 0, 0, 0, 0, 0, 0);

    return { group, dampenerCore, gimbalOuter };
}

/**
 * Heavy Industrial Inertial Dampener: Bastion AnchorCore ID-30
 */
function buildBastionAnchorCoreID30(ctx, hardpoints) {
    const { secondaryMat, alloyMat, frameMat, dampenerMat, casimirRingMat } = ctx.mats;
    const hp = hardpoints?.dampener || {};
    const pos = hp.pos || [0.92, 0.31, 0];
    const spanWidth = hp.spanWidth != null ? hp.spanWidth : 0.32;

    const group = new THREE.Group();
    group.name = 'Dampener_BastionAnchorCoreID30';
    group.position.set(pos[0], pos[1], pos[2]);

    mk(group, new THREE.CylinderGeometry(0.026, 0.026, spanWidth, 12), alloyMat, 0, 0, 0, Math.PI * 0.5, 0, 0);
    const gimbalOuter = mk(group, new THREE.TorusGeometry(0.136, 0.016, 8, 24), secondaryMat, 0, 0, 0, 0, Math.PI * 0.5, 0);
    mk(group, new THREE.TorusGeometry(0.136, 0.013, 8, 22), frameMat, 0, 0, 0, Math.PI * 0.5, 0, 0);
    mk(group, new THREE.TorusGeometry(0.136, 0.012, 8, 22), frameMat, 0, 0, 0, 0, 0, 0);

    const dampenerCore = new THREE.Group();
    group.add(dampenerCore);
    mk(dampenerCore, new THREE.SphereGeometry(0.112, 22, 16), dampenerMat, 0, 0, 0);
    mk(dampenerCore, new THREE.TorusGeometry(0.114, 0.010, 8, 20), frameMat, 0, 0, 0, Math.PI * 0.5, 0, 0);
    mk(dampenerCore, new THREE.TorusGeometry(0.114, 0.009, 8, 20), casimirRingMat, 0, 0, 0, 0, 0, 0);

    return { group, dampenerCore, gimbalOuter };
}

/**
 * Executive Precision Inertial Dampener: Aurelia WhisperGyro Precision ID-28
 */
function buildAureliaWhisperGyroID28(ctx, hardpoints) {
    const { alloyMat, secondaryMat, dampenerMat, casimirRingMat } = ctx.mats;
    const hp = hardpoints?.dampener || {};
    const pos = hp.pos || [0.87, 0.31, 0];
    const spanWidth = hp.spanWidth != null ? hp.spanWidth : 0.29;

    const group = new THREE.Group();
    group.name = 'Dampener_AureliaWhisperGyroID28';
    group.position.set(pos[0], pos[1], pos[2]);

    mk(group, new THREE.CylinderGeometry(0.018, 0.018, spanWidth, 12), alloyMat, 0, 0, 0, Math.PI * 0.5, 0, 0);
    const gimbalOuter = mk(group, new THREE.TorusGeometry(0.122, 0.012, 8, 24), alloyMat, 0, 0, 0, 0, Math.PI * 0.5, 0);
    mk(group, new THREE.TorusGeometry(0.124, 0.007, 8, 24), casimirRingMat, 0, 0, 0, Math.PI * 0.5, 0, 0);

    const dampenerCore = new THREE.Group();
    group.add(dampenerCore);
    mk(dampenerCore, new THREE.SphereGeometry(0.098, 22, 16), dampenerMat, 0, 0, 0);
    mk(dampenerCore, new THREE.TorusGeometry(0.100, 0.007, 8, 22), secondaryMat, 0, 0, 0, Math.PI * 0.5, 0, 0);
    mk(dampenerCore, new THREE.TorusGeometry(0.100, 0.007, 8, 22), casimirRingMat, 0, 0, 0, 0, 0, 0);

    return { group, dampenerCore, gimbalOuter };
}

/**
 * Track Racing Inertial Dampener: Velox TrackStop Carbon Gyro ID-35
 * Lightweight high-RPM copper gyro-sphere in a matte-carbon & crimson anodized gimbal ring.
 */
function buildVeloxTrackStopID35(ctx, hardpoints) {
    const { alloyMat, secondaryMat, frameMat, dampenerMat, casimirRingMat } = ctx.mats;
    const hp = hardpoints?.dampener || {};
    const pos = hp.pos || [0.87, 0.30, 0];
    const spanWidth = hp.spanWidth != null ? hp.spanWidth : 0.28;

    const group = new THREE.Group();
    group.name = 'Dampener_VeloxTrackStopID35';
    group.position.set(pos[0], pos[1], pos[2]);

    mk(group, new THREE.CylinderGeometry(0.018, 0.018, spanWidth, 12), alloyMat, 0, 0, 0, Math.PI * 0.5, 0, 0);
    const gimbalOuter = mk(group, new THREE.TorusGeometry(0.118, 0.012, 8, 24), frameMat, 0, 0, 0, 0, Math.PI * 0.5, 0);
    mk(group, new THREE.TorusGeometry(0.120, 0.007, 8, 24), secondaryMat, 0, 0, 0, Math.PI * 0.5, 0, 0);

    const dampenerCore = new THREE.Group();
    group.add(dampenerCore);
    mk(dampenerCore, new THREE.SphereGeometry(0.094, 22, 16), dampenerMat, 0, 0, 0);
    mk(dampenerCore, new THREE.TorusGeometry(0.096, 0.008, 8, 22), secondaryMat, 0, 0, 0, Math.PI * 0.5, 0, 0);
    mk(dampenerCore, new THREE.TorusGeometry(0.096, 0.007, 8, 22), casimirRingMat, 0, 0, 0, 0, 0, 0);

    return { group, dampenerCore, gimbalOuter };
}

/**
 * Top-Tier High-G Inertial Dampener: Meridian VelvetCore ID-90
 * High-capacity polished copper gyro-sphere cradled inside a brushed-silver & glowing cyan
 * dual-axis precision gimbal engineered to bring a 360 mph cruiser smoothly to rest.
 */
function buildMeridianVelvetCoreID90(ctx, hardpoints) {
    const { secondaryMat, alloyMat, frameMat, dampenerMat, casimirRingMat } = ctx.mats;
    const hp = hardpoints?.dampener || {};
    const pos = hp.pos || [0.97, 0.29, 0];
    const spanWidth = hp.spanWidth != null ? hp.spanWidth : 0.31;

    const group = new THREE.Group();
    group.name = 'Dampener_MeridianVelvetCoreID90';
    group.position.set(pos[0], pos[1], pos[2]);

    mk(group, new THREE.CylinderGeometry(0.022, 0.022, spanWidth, 14), alloyMat, 0, 0, 0, Math.PI * 0.5, 0, 0);
    const gimbalOuter = mk(group, new THREE.TorusGeometry(0.132, 0.014, 10, 26), secondaryMat, 0, 0, 0, 0, Math.PI * 0.5, 0);
    mk(group, new THREE.TorusGeometry(0.134, 0.008, 8, 26), casimirRingMat, 0, 0, 0, Math.PI * 0.5, 0, 0);

    const dampenerCore = new THREE.Group();
    group.add(dampenerCore);
    mk(dampenerCore, new THREE.SphereGeometry(0.106, 24, 18), dampenerMat, 0, 0, 0);
    mk(dampenerCore, new THREE.TorusGeometry(0.108, 0.008, 8, 24), frameMat, 0, 0, 0, Math.PI * 0.5, 0, 0);
    mk(dampenerCore, new THREE.TorusGeometry(0.108, 0.008, 8, 24), casimirRingMat, 0, 0, 0, 0, 0, 0);

    return { group, dampenerCore, gimbalOuter };
}

/**
 * Top-Tier Hyper-G Inertial Dampener: Verona AurumPulse ID-95
 * 24K Gold-anodized dual-axis gimbal housing a blazing hyper-G gold/copper gyro-sphere
 * engineered for 58 m/s² race braking and 78% regenerative energy recovery from 380 mph!
 */
function buildVeronaAurumPulseID95(ctx, hardpoints) {
    const { primaryMat, frameMat, dampenerMat, casimirRingMat } = ctx.mats;
    const hp = hardpoints?.dampener || {};
    const pos = hp.pos || [0.89, 0.30, 0];
    const spanWidth = hp.spanWidth != null ? hp.spanWidth : 0.29;

    const goldGimbalMat = new THREE.MeshStandardMaterial({
        color: '#e5be54',
        metalness: 0.88,
        roughness: 0.20
    });

    const group = new THREE.Group();
    group.name = 'Dampener_VeronaAurumPulseID95';
    group.position.set(pos[0], pos[1], pos[2]);

    mk(group, new THREE.CylinderGeometry(0.020, 0.020, spanWidth, 14), goldGimbalMat, 0, 0, 0, Math.PI * 0.5, 0, 0);
    const gimbalOuter = mk(group, new THREE.TorusGeometry(0.128, 0.014, 10, 26), goldGimbalMat, 0, 0, 0, 0, Math.PI * 0.5, 0);
    mk(group, new THREE.TorusGeometry(0.130, 0.008, 8, 26), primaryMat, 0, 0, 0, Math.PI * 0.5, 0, 0);

    const dampenerCore = new THREE.Group();
    group.add(dampenerCore);
    mk(dampenerCore, new THREE.SphereGeometry(0.102, 24, 18), dampenerMat, 0, 0, 0);
    mk(dampenerCore, new THREE.TorusGeometry(0.104, 0.008, 8, 24), frameMat, 0, 0, 0, Math.PI * 0.5, 0, 0);
    mk(dampenerCore, new THREE.TorusGeometry(0.104, 0.009, 8, 24), casimirRingMat, 0, 0, 0, 0, 0, 0);

    return { group, dampenerCore, gimbalOuter };
}

const DAMPENER_MODELS = new Map();
DAMPENER_MODELS.set('id_viceroy_softstop', buildSoftStopCopperCoreID1);
DAMPENER_MODELS.set('id_ridgeline_cagedcore', buildCagedCopperGyroID15);
DAMPENER_MODELS.set('id_bastion_anchorcore', buildBastionAnchorCoreID30);
DAMPENER_MODELS.set('id_aurelia_silkbrake', buildAureliaWhisperGyroID28);
DAMPENER_MODELS.set('id_velox_trackstop', buildVeloxTrackStopID35);
DAMPENER_MODELS.set('id_meridian_velvetcore', buildMeridianVelvetCoreID90);
DAMPENER_MODELS.set('id_verona_aurumpulse', buildVeronaAurumPulseID95);

export function registerDampenerModel(dampenerId, builderFn) {
    if (dampenerId && typeof builderFn === 'function') {
        DAMPENER_MODELS.set(dampenerId, builderFn);
    }
}

export function buildDampenerModel(dampenerId, ctx, hardpoints) {
    const fn = DAMPENER_MODELS.get(dampenerId) || buildSoftStopCopperCoreID1;
    return fn(ctx, hardpoints);
}