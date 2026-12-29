/**
 * File: src/world/library/courses/introArchitecture.js
 * Central Library — Hall 1D Study Curriculum: Introduction to Architecture
 *
 * Modular 4-Part Foundation & Practical Design Handbook:
 *   - Part I:   The Design Pipeline (7-stage workflow, Light Garden worked case study, topologies + Assessment)
 *   - Part II:  Core Spatial Craft (human scale, grids, sequence, 3-layer lighting, materiality + Assessment)
 *   - Part III: Types of Architecture & Master Planning (10 disciplines incl. 5-star apartments, retail malls,
 *               urban master planning, themed entertainment/park layout & O'Neill habitats + Assessment)
 *   - Part IV:  Practical Designer's Toolkit (master dimensions cheat sheet + 10-point Five-Star diagnostic)
 */

import { registerStudyCourse } from '../studyRegistry.js';
import { PART_PIPELINE } from './architecture/partPipeline.js';
import { PART_FUNDAMENTALS } from './architecture/partFundamentals.js';
import { TYPOLOGY_UNITS_A } from './architecture/partTypologiesA.js';
import { TYPOLOGY_UNITS_B, PART_TYPOLOGIES_ASSESSMENT } from './architecture/partTypologiesB.js';
import { PART_TOOLKIT } from './architecture/partToolkit.js';

export const INTRO_ARCH_COURSE_ID = 'intro_architecture';

const PART_TYPOLOGIES = {
    id: 'part_typologies',
    label: 'Part III',
    title: 'Types of Architecture & Master Planning',
    subtitle: 'How residential, retail/mall, hospitality, commercial, civic, landscape, master planning, theme parks, industrial & O\'Neill habitats actually work',
    units: [...TYPOLOGY_UNITS_A, ...TYPOLOGY_UNITS_B],
    assessment: PART_TYPOLOGIES_ASSESSMENT
};

export const INTRO_ARCHITECTURE_COURSE = {
    id: INTRO_ARCH_COURSE_ID,
    hallCode: 'HALL 1D',
    title: 'Introduction to Architecture',
    subtitle: 'Design Pipeline • Core Spatial Craft • Architectural Disciplines • Practical Reference Toolkit',
    discipline: 'Architecture, Master Planning & Spatial Design',
    accent: '#f59e0b',
    overview: 'A practical architectural handbook built to help you design with confidence—covering the 7-stage design pipeline (from Light Gardens to city districts), the spatial craft behind five-star interiors, 10 distinct architectural disciplines including retail malls and themed park layout, and dedicated end-of-part assessments.',
    parts: [
        PART_PIPELINE,
        PART_FUNDAMENTALS,
        PART_TYPOLOGIES,
        PART_TOOLKIT
    ]
};

registerStudyCourse(INTRO_ARCHITECTURE_COURSE);
