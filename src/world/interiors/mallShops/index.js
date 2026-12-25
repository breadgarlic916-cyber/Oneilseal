/**
 * Solstice Galleria Retail Shops Barrel
 *
 * Each future store lives in its own standalone file inside `src/world/interiors/mallShops/`
 * and calls `registerMallTenant(suiteNum, { ... })` upon import.
 */

import './hoverbikeWorkshop.js'; // Suite 101: Apex Grav-Craft Hoverbike Workshop

export {
    registerMallTenant,
    getMallTenant,
    getAllMallTenants,
    createShopClerkNPC,
    createShopInteractable
} from './registry.js';