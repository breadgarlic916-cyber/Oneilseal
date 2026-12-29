/**
 * File: src/world/holodeck/courses/macroInfra/macroInfraCourse.js
 * Hall 1D Concept Lab — Concept #2: "Island Macro-Infrastructure — Concept Lab"
 *
 * Registers the 7-module macro cylinder overhaul concept alongside The Overwalk inside
 * Hall 1D's Sensory Deprivation Pod selector.
 */

import { registerHolodeckCourse } from '../../holodeckState.js';
import { buildMacroLandBudgetStage } from './macroLandBudget.js';
import { buildMacroCityArchetypesStage } from './macroCityArchetypes.js';
import { buildMacroWalkwayParkStage } from './macroWalkwayPark.js';
import { buildMacroFarmCorridorsStage } from './macroFarmCorridors.js';
import { buildMacroTrailScreeningStage } from './macroTrailScreening.js';
import { buildMacroRiverWindowRuleStage } from './macroRiverWindowRule.js';
import { buildMacroTerrainSightlinesStage } from './macroTerrainSightlines.js';

export const HOLODECK_MACRO_INFRA_COURSE_ID = 'holodeck_island_macro_infrastructure';

export const HOLODECK_MACRO_INFRA_COURSE = {
    id: HOLODECK_MACRO_INFRA_COURSE_ID,
    title: 'Island Macro-Infrastructure — Concept Lab',
    subtitle: '7-Module 32 × 4.19 km Cylinder Overhaul Prototype',
    duration: '7 Modules (Macro + 1:1)',
    badge: 'MACRO INFRA • 7 MODULES',
    description: 'Walk-around 1:1000, 1:500, 1:400, and 1:1 Holodeck lab for overhauling Island Three\'s 32 × 4.19 km (134 km²) landstrips: (1) City Count vs. Size at fixed 18.4 km², (2) City Shapes Gallery with district zoning & pros/cons, (3) 1:1 Walkable 32 km Walkway Park & River Arch Bridge, (4) Self-Sustaining Land Mix & Food-Security Buffer, (5) 1:1 Dual-Side Trail Sightline Screening (Window + Close City), (6) River vs. Large City Window-Boundary Tunnel Override, and (7) River-Safe Inter-City Terrain & Sightline Breaks.',
    stages: [
        { id: 'macro_land_budget', title: '1. City Count vs. Size (Fixed 18.4 km²)', build: buildMacroLandBudgetStage },
        { id: 'macro_city_archetypes', title: '2. City Shapes Gallery (Pros & Cons)', build: buildMacroCityArchetypesStage },
        { id: 'macro_walkway_park', title: '3. 32 km Walkway Park & River Bridge (1:1)', build: buildMacroWalkwayParkStage },
        { id: 'macro_farm_corridors', title: '4. Sustainable Land Mix & Food Buffer', build: buildMacroFarmCorridorsStage },
        { id: 'macro_trail_screening', title: '5. 32 km Trail Dual-Side Screening (1:1)', build: buildMacroTrailScreeningStage },
        { id: 'macro_river_window_rule', title: '6. River-Window Boundary Override Rule', build: buildMacroRiverWindowRuleStage },
        { id: 'macro_terrain_sightlines', title: '7. Inter-City Terrain & Sightline Breaks', build: buildMacroTerrainSightlinesStage }
    ]
};

registerHolodeckCourse(HOLODECK_MACRO_INFRA_COURSE);
