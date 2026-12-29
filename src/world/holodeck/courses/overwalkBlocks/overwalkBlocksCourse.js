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

export const HOLODECK_OVERWALK_BLOCKS_COURSE_ID = 'holodeck_overwalk_block_predesign';

export const HOLODECK_OVERWALK_BLOCKS_COURSE = {
    id: HOLODECK_OVERWALK_BLOCKS_COURSE_ID,
    title: 'Overwalk Block & Structure Predesign',
    subtitle: 'Sim 3 • Block Sizes, Buildable Envelopes & Structure Massing Studio',
    duration: '1 Module (Growing Kit)',
    badge: 'BLOCK PREDESIGN • MODULE 1',
    description: 'Dedicated predesign lab for the 2.76 × 1.72 km Elongated Oval Overwalk City. Module 1 compares all 4 standardized Overwalk block sizes (Tier S 44×36 m, Tier M 64×48 m, Tier L 92×60 m, Tier XL 132×92 m) at shared 1:5 scale with live [E] Residential / Commercial / Civic massing toggles, a walkable +5.0 m Overwalk Balcony, and a true 1:1 footprint floor grid.',
    stages: [
        {
            id: 'ow_block_size_scale',
            title: '1. Block Size vs. Structure Scale Gallery',
            build: buildOverwalkBlockScaleGalleryStage
        }
    ]
};

registerHolodeckCourse(HOLODECK_OVERWALK_BLOCKS_COURSE);
