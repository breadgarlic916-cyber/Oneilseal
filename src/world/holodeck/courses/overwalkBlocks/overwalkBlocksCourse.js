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

export const HOLODECK_OVERWALK_BLOCKS_COURSE_ID = 'holodeck_overwalk_block_predesign';

export const HOLODECK_OVERWALK_BLOCKS_COURSE = {
    id: HOLODECK_OVERWALK_BLOCKS_COURSE_ID,
    title: 'Overwalk Block & Structure Predesign',
    subtitle: 'Sim 3 • Block Sizes, Buildable Envelopes & Full 1:1 Block Studies',
    duration: '3 Modules (Growing Kit)',
    badge: 'BLOCK PREDESIGN • 3 MODULES',
    description: 'Dedicated predesign lab for the 2.76 × 1.72 km Elongated Oval Overwalk City: (1) Block Size vs. Structure Scale Gallery (S / M / L / XL), (2) Full 1:1 Walkable Tier L Residential Block (92 × 60 m) with 18 × 14 m two-story multi-room houses, and (3) Full 1:1 Walkable Tier L 5-Star Courtyard Apartment Block (92 × 60 m) with Under-Block Resident Garage, Hotel Lobby, Lap-Pool Courtyard, Fitness Club, and multi-floor walk-in suites.',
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
        }
    ]
};

registerHolodeckCourse(HOLODECK_OVERWALK_BLOCKS_COURSE);
