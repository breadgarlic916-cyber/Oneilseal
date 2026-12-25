/**
 * File: src/vehicles/hoverbike/models/shears.js
 * Hoverbike Front Shear (Steering & Vectoring Assembly) 3D Model Registry
 *
 * Delegates individual Shear meshes to tier-grouped builders (`./shearsUtility.js` and
 * `./shearsPerformance.js`) while preserving `registerShearModel` & `buildShearModel`.
 */

import {
    buildViceroyGlide1Shear,
    buildRidgeGuardShear,
    buildBastionHeavyVectorShear
} from './shearsUtility.js';
import {
    buildAureliaAeroBladeShear,
    buildVeloxTrackVaneShear,
    buildMeridianGrandWingShear,
    buildVeronaAurum24KShear
} from './shearsPerformance.js';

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