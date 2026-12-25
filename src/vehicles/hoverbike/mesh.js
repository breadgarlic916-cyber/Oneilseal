/**
 * Modular Hardpoint-Based Hoverbike 3D Assembler
 *
 * Delegates each physical hoverbike subsystem to its own model registry inside `./models/`:
 *  - `./models/frames.js`     -> Frame chassis + bodywork + component `hardpoints`
 *  - `./models/batteries.js`  -> EV Modular Battery pack mounted to `hardpoints.battery`
 *  - `./models/nullDrives.js` -> Casimir Null Drive pods/hub mounted to `hardpoints.nullDrive`
 *  - `./models/shears.js`     -> Front Shear steering vanes mounted to `hardpoints.shear`
 *  - `./models/dampeners.js`  -> Inertial Dampener gyro core mounted to `hardpoints.dampener`
 *
 * Adding a new Frame or component visual later only requires registering a small builder
 * in its matching `./models/*.js` file — zero edits needed here or in `physics.js`!
 */

import * as THREE from 'three';
import { createHoverbikeMaterials } from './models/helpers.js';
import { buildFrameModel, registerFrameModel } from './models/frames.js';
import { buildBatteryModel, registerBatteryModel } from './models/batteries.js';
import { buildNullDriveModel, registerNullDriveModel } from './models/nullDrives.js';
import { buildShearModel, registerShearModel } from './models/shears.js';
import { buildDampenerModel, registerDampenerModel } from './models/dampeners.js';

export {
    registerFrameModel,
    registerBatteryModel,
    registerNullDriveModel,
    registerShearModel,
    registerDampenerModel
};

/**
 * Assemble a complete 3D hoverbike mesh from computed component `stats`.
 */
export function makeHoverbikeMesh(stats) {
    const root = new THREE.Group();
    const inner = new THREE.Group();
    root.add(inner);

    const mats = createHoverbikeMaterials(stats);
    const parts = stats?.parts || {};
    const ctx = { stats, parts, mats };

    // 1. Build Frame first to establish exact 3D hardpoint anchors for all other parts
    const frameBuilt = buildFrameModel(parts.frame?.id, ctx);
    const hardpoints = frameBuilt.hardpoints || {};
    inner.add(frameBuilt.group);

    // 2. Snap installed Battery, Null Drive, Shear & Inertial Dampener onto Frame hardpoints
    const batteryBuilt = buildBatteryModel(parts.battery?.id, ctx, hardpoints);
    const nullDriveBuilt = buildNullDriveModel(parts.nullDrive?.id, ctx, hardpoints);
    const shearBuilt = buildShearModel(parts.shear?.id, ctx, hardpoints);
    const dampenerBuilt = buildDampenerModel(parts.inertialDampener?.id, ctx, hardpoints);

    inner.add(batteryBuilt.group, nullDriveBuilt.group, shearBuilt.group, dampenerBuilt.group);

    // 3. Expose standardized animation handles consumed by `physics.js`
    root.userData = {
        inner,
        hardpoints,
        nullGlowMat: mats.casimirRingMat,
        casimirRingMeshes: nullDriveBuilt.casimirRingMeshes || [],
        nullAura: nullDriveBuilt.nullAura || null,
        nullAuraMat: mats.nullAuraMat,
        shearPivots: shearBuilt.shearPivots || [],
        dampenerCore: dampenerBuilt.dampenerCore || null,
        dampenerMat: mats.dampenerMat,
        gimbalOuter: dampenerBuilt.gimbalOuter || null,
        batGaugeMat: mats.batGaugeMat
    };

    return root;
}

/**
 * Safely dispose all unique geometries, textures, and materials inside a hoverbike 3D group.
 */
export function disposeHoverbikeMesh(mesh) {
    if (!mesh) return;
    if (mesh.parent) mesh.parent.remove(mesh);

    const geos = new Set();
    const mats = new Set();
    mesh.traverse(o => {
        if (o.isMesh) {
            if (o.geometry) geos.add(o.geometry);
            if (Array.isArray(o.material)) {
                for (let i = 0; i < o.material.length; i++) {
                    if (o.material[i]) mats.add(o.material[i]);
                }
            } else if (o.material) {
                mats.add(o.material);
            }
        }
    });

    for (const g of geos) g.dispose();
    for (const m of mats) {
        if (m.map) m.map.dispose();
        m.dispose();
    }
}