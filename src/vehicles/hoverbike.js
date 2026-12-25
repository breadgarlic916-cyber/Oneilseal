/**
 * Compatibility Barrel for the Modular Hoverbike System (`src/vehicles/hoverbike/`)
 */

export {
    HOVERBIKE_MAKES,
    HOVERBIKE_MODELS,
    NULL_DRIVES,
    SHEARS,
    INERTIAL_DAMPENERS,
    BATTERIES,
    FRAMES,
    resolveHoverbikeParts,
    computeHoverbikeStats,
    createHoverbikeItem,
    syncHoverbikeItemMass
} from './hoverbike/parts.js';
export { makeHoverbikeMesh, disposeHoverbikeMesh } from './hoverbike/mesh.js';
export {
    getEquippedHoverbike,
    applyStowedBatteryRecharge,
    dockBikeAtSpot,
    forceStowBike,
    findNearbyDeployedBike,
    toggleBike,
    handleBikeMountKey,
    updateParkedBike,
    updateBike
} from './hoverbike/physics.js';