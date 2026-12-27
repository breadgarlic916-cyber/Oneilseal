/**
 * Built-In City Block Handler Barrel
 *
 * Registers all custom city landmarks (`supermarket`, `moving_storage`, `shopping_mall`)
 * into the plug-in City Block Registry so `cities.js` and `decalPainter.js` stay completely
 * decoupled from individual building implementations.
 */

import { registerCityBlock, getCityBlockHandler, getRegisteredCityBlockTypes } from './registry.js';
import { buildSupermarketBlock3D, paintSupermarketBlock } from '../citySupermarket.js';
import { buildStorageBlock3D, paintStorageBlock } from '../cityStorage.js';
import { buildMallBlock3D, paintMallBlock } from './shoppingMall.js';
import { buildCityHallBlock3D, paintCityHallBlock } from './cityHall.js';
import { buildLibraryBlock3D, paintLibraryBlock } from './library.js';

registerCityBlock('supermarket', {
    build3D: buildSupermarketBlock3D,
    paintDecal: paintSupermarketBlock
});

registerCityBlock('moving_storage', {
    build3D: buildStorageBlock3D,
    paintDecal: paintStorageBlock
});

registerCityBlock('shopping_mall', {
    build3D: buildMallBlock3D,
    paintDecal: paintMallBlock
});

registerCityBlock('city_hall', {
    build3D: buildCityHallBlock3D,
    paintDecal: paintCityHallBlock
});

registerCityBlock('library', {
    build3D: buildLibraryBlock3D,
    paintDecal: paintLibraryBlock
});

export {
    registerCityBlock,
    getCityBlockHandler,
    getRegisteredCityBlockTypes
};