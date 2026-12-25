/**
 * File: src/property/storageBoxes.js
 * Compatibility Barrel for Physical Storage Crates, Capacity Logic & Transfer UI
 *
 * Keeps all existing imports (`storage.js`, `house.js`, `apartment.js`, `hoverbikeWorkshop.js`)
 * 100% intact while each concern lives in its own focused module:
 *  - `./storageLogic.js`      -> data accessors, capacity limits, deposit & withdraw
 *  - `./storageCrates3D.js`   -> 3D shipping crate / box meshes & live anchor sync
 *  - `./storageTransferUI.js` -> glassmorphic Storage & Hoverbike Transfer modal
 */

export {
    getStorageItems,
    allowsHoverbikesInStorage,
    getStorageMaxItems,
    getStorageCapacityKg,
    getStorageMassKg,
    canFitInStorageTarget,
    depositItemToStorage,
    withdrawItemFromStorage
} from './storageLogic.js';

export {
    syncStorageBoxesInGroup,
    refreshLiveStorageAnchors
} from './storageCrates3D.js';

export { openStorageTransferUI } from './storageTransferUI.js';