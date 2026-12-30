/**
 * File: src/world/holodeck/courses/overwalkBlocks/overwalkBlocksCourse.js
 * Hall 1D Concept Lab — Sim 3: "Overwalk Block & Structure Predesign"
 *
 * Separate dedicated simulation for predesigning Overwalk blocks and structures sized for
 * our completed 2.76 × 1.72 km Elongated Oval cities. Starts with Module 1 (Block Size vs.
 * Structure Scale Gallery) and will expand module by module until every block & structure
 * type is signed off for the live Overwalk city build.
 */

import { registerHolodeckCourse } from '../../holodeckState.js';
import { buildOverwalkBlockScaleGalleryStage } from './blockSizeScaleGallery.js';
import { buildTierLResidentialBlockStage } from './tierLResidentialBlock.js';
import { buildTierLApartmentBlockStage } from './tierLApartmentBlock.js';
import { buildTierLParkingGarageBlockStage } from './tierLParkingGarageBlock.js';
import { buildTierLMallBlockStage } from './tierLMallBlock.js';
import { buildTierLSkyscraperBlockStage } from './tierLSkyscraperBlock.js';
import { buildTierLCivicBlockStage } from './tierLCivicBlock.js';
import { buildTierLCityHallBlockStage } from './tierLCityHallBlock.js';
import { buildTierLSupermarketBlockStage } from './tierLSupermarketBlock.js';
import { buildTierLParkBlockStage } from './tierLParkBlock.js';

export const HOLODECK_OVERWALK_BLOCKS_COURSE_ID = 'holodeck_overwalk_block_predesign';

export const HOLODECK_OVERWALK_BLOCKS_COURSE = {
    id: HOLODECK_OVERWALK_BLOCKS_COURSE_ID,
    title: 'Overwalk Block & Structure Predesign',
    subtitle: 'Sim 3 • Block Sizes, Buildable Envelopes & Full 1:1 Block Studies',
    duration: '10 Modules (Complete Kit)',
    badge: 'BLOCK PREDESIGN • 10 MODULES',
    description: 'Dedicated predesign lab for the 2.76 × 1.72 km Elongated Oval Overwalk City: (1) Block Size vs. Structure Scale Gallery, (2) Tier L Residential Block, (3) Tier L Courtyard Apartments, (4) Tier L 4-Deck Parking Garage, (5) Tier L Indoor Mall & Semi Freight Hub, (6) Tier L Skyscraper & Suite Tower, (7) Tier L Civic Block — Central Library, (8) Tier L Civic Block — City Hall, (9) Tier L Supermarket & Cold-Chain Semi Receiving Hub, and (10) Tier L Sanctuary Park Block (92 × 60 m).',
    stages: [
        {
            id: 'ow_block_size_scale',
            title: '1. Block Size vs. Structure Scale Gallery',
            build: buildOverwalkBlockScaleGalleryStage
        },
        {
            id: 'ow_tier_l_full_block',
            title: '2. Full 1:1 Tier L Residential Block (92 × 60 m)',
            build: buildTierLResidentialBlockStage
        },
        {
            id: 'ow_tier_l_apartments',
            title: '3. Full 1:1 Tier L Courtyard Apartments (92 × 60 m)',
            build: buildTierLApartmentBlockStage
        },
        {
            id: 'ow_tier_l_parking_garage',
            title: '4. Full 1:1 Tier L Parking Garage Block (92 × 60 m)',
            build: buildTierLParkingGarageBlockStage
        },
        {
            id: 'ow_tier_l_indoor_mall',
            title: '5. Full 1:1 Tier L Indoor Mall & Freight Hub (92 × 60 m)',
            build: buildTierLMallBlockStage
        },
        {
            id: 'ow_tier_l_skyscraper',
            title: '6. Full 1:1 Tier L Skyscraper & Suite Tower (92 × 60 m)',
            build: buildTierLSkyscraperBlockStage
        },
        {
            id: 'ow_tier_l_civic_library',
            title: '7. Full 1:1 Tier L Civic Block — Central Library (92 × 60 m)',
            build: buildTierLCivicBlockStage
        },
        {
            id: 'ow_tier_l_civic_city_hall',
            title: '8. Full 1:1 Tier L Civic Block — City Hall (92 × 60 m)',
            build: buildTierLCityHallBlockStage
        },
        {
            id: 'ow_tier_l_supermarket',
            title: '9. Full 1:1 Tier L Supermarket & Semi Hub (92 × 60 m)',
            build: buildTierLSupermarketBlockStage
        },
        {
            id: 'ow_tier_l_sanctuary_park',
            title: '10. Full 1:1 Tier L Sanctuary Park Block (92 × 60 m)',
            build: buildTierLParkBlockStage
        }
    ]
};

registerHolodeckCourse(HOLODECK_OVERWALK_BLOCKS_COURSE);
