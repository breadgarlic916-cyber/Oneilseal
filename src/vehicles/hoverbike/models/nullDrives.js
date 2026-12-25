/**
 * File: src/vehicles/hoverbike/models/nullDrives.js
 * Hoverbike Casimir Null Drive 3D Model Registry
 *
 * Delegates individual Null Drive meshes to tier-grouped builders (`./nullDrivesUtility.js`
 * and `./nullDrivesPerformance.js`) while preserving `registerNullDriveModel` & `buildNullDriveModel`.
 */

import {
    buildQuietLiftND10,
    buildTrailCoreND14,
    buildForgeThrustND32
} from './nullDrivesUtility.js';
import {
    buildSilkLiftND34,
    buildVeloxApexJetND90,
    buildMeridianGrandFluxND360,
    buildVeronaZenithND380
} from './nullDrivesPerformance.js';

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