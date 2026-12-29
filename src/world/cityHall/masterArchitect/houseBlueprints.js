/**
 * File: src/world/cityHall/masterArchitect/houseBlueprints.js
 * Hand-Crafted Architectural House Blueprint Registry & Modular Basement Builder
 *
 * Replaces freeform procedural rectangle packing with 6 human-proportioned, hand-authored
 * residential architectural archetypes (1F, 2F, and 3F) whose exterior walls, windows,
 * Front/Back/Garage/Basement doors, stacked stair cores, roof styles, and room slot contracts
 * are designed together as closed, verified 3D architecture:
 *  - `ranch_1f`       (8×15 m, 1F, Pitched Hip Roof)
 *  - `colonial_2f`    (8×15 m, 2F, Pitched Hip Roof)
 *  - `modern_l_2f`    (8×15 m, 2F, Clean Single-Rim Modern Stepped Roof)
 *  - `townhouse_3f`   (8×15 m, 3F, Pitched Hip Roof)
 *  - `dual_living_2f` (10×17 m, 2F, Pitched Hip Roof)
 *  - `estate_3f`      (14×19 m, 3F, Pitched Hip Roof)
 */

import { getRoomTypeSpec, getRoomVariantSpec } from './roomCatalog.js';
import { HOUSE_YG, HOUSE_FH, HOUSE_SLAB_UP, HOUSE_EXT_T } from './walkabilitySim.js';

export const BLUEPRINT_STAIR_W = 1.50;
export const BLUEPRINT_DOOR_W = 1.16;

/**
 * Curated catalog of hand-crafted architectural blueprints.
 */
export const HOUSE_BLUEPRINTS = [
    // ==================== 1. CLASSIC 1-STORY RANCH (8 × 15 m, PITCHED ROOF) ====================
    {
        id: 'ranch_1f',
        name: 'Classic 1-Story Ranch',
        tagline: 'Single-level open living & kitchen with private rear bedroom & full bath',
        floors: 1,
        houseW: 8,
        houseD: 15,
        roofStyle: 'pitched',
        maxBasementRooms: 5,
        frontDoorUX: 1.50,
        backDoorUX: null,
        garageDoorZ: 5.95,
        upperStair: null,
        basementStairZ: [-2.5, 1.0],
        floorsSpec: [
            {
                level: 0,
                key: 'F1',
                bounds: { x0: -4.0, x1: 4.0, z0: -7.5, z1: 7.5 },
                circRects: [{ x0: -4.0, x1: 4.0, z0: -7.5, z1: 7.5, w: 8.0, d: 15.0, cx: 0, cz: 0 }],
                hallway: { x0: 0.5, x1: 2.5, z0: -4.0, z1: 7.26 },
                slots: [
                    {
                        slotId: 'f1_living', label: 'Front Living', floor: 0,
                        x0: -4.0, x1: 0.5, z0: 1.5, z1: 7.5,
                        isOpenPlan: true, hallSide: 'x1', openEdges: ['x1', 'z0'],
                        allowedTypes: ['living'], defaultType: 'living', defaultVariant: 'cozy_lounge'
                    },
                    {
                        slotId: 'f1_kitchen', label: 'Open Kitchen', floor: 0,
                        x0: -4.0, x1: 0.5, z0: -3.0, z1: 1.5,
                        isOpenPlan: true, hallSide: 'x1', openEdges: ['x1', 'z1'],
                        allowedTypes: ['kitchen'], defaultType: 'kitchen', defaultVariant: 'galley'
                    },
                    {
                        slotId: 'f1_bed1', label: 'Rear Bedroom', floor: 0,
                        x0: -4.0, x1: 0.5, z0: -7.5, z1: -3.0,
                        isOpenPlan: false, hallSide: 'z1',
                        door: { wall: 'z1', ux: -0.45, uz: -3.0, alongX: true, width: BLUEPRINT_DOOR_W },
                        allowedTypes: ['bedroom', 'study'], defaultType: 'bedroom', defaultVariant: 'standard'
                    },
                    {
                        slotId: 'f1_bath1', label: 'Full Bathroom', floor: 0,
                        x0: 0.5, x1: 4.0, z0: -7.5, z1: -4.0,
                        isOpenPlan: false, hallSide: 'z1',
                        door: { wall: 'z1', ux: 1.55, uz: -4.0, alongX: true, width: BLUEPRINT_DOOR_W },
                        allowedTypes: ['bathroom'], defaultType: 'bathroom', defaultVariant: 'full_bath'
                    }
                ],
                intWalls: [
                    { axis: 'x', fixed: -3.0, a: -4.0, b: 0.5, doorSlot: 'f1_bed1' },
                    { axis: 'z', fixed: 0.5, a: -7.5, b: -3.0 },
                    { axis: 'x', fixed: -4.0, a: 0.5, b: 4.0, doorSlot: 'f1_bath1' }
                ],
                windows: [
                    { wall: 'z1', uCenter: -1.85, width: 1.90, label: 'Living Front Window' },
                    { wall: 'x0', uCenter: 4.50, width: 1.90, label: 'Living Side Window' },
                    { wall: 'x0', uCenter: -0.75, width: 1.65, label: 'Kitchen Side Window' },
                    { wall: 'x0', uCenter: -5.25, width: 1.75, label: 'Bedroom Side Window' },
                    { wall: 'z0', uCenter: -1.75, width: 1.75, label: 'Bedroom Rear Window' },
                    { wall: 'z0', uCenter: 2.25, width: 1.15, label: 'Bathroom Rear Window' }
                ]
            }
        ]
    },

    // ==================== 2. CLASSIC 2-STORY COLONIAL (8 × 15 m, PITCHED ROOF) ====================
    {
        id: 'colonial_2f',
        name: 'Classic 2-Story Colonial',
        tagline: 'Generous open F1 living & kitchen, 2 large upstairs suites, bath & study under a pitched roof',
        floors: 2,
        houseW: 8,
        houseD: 15,
        roofStyle: 'pitched',
        maxBasementRooms: 5,
        frontDoorUX: 1.40,
        backDoorUX: 0.10,
        garageDoorZ: 5.95,
        upperStairZ: [2.5, -2.0],
        basementStairZ: [-2.5, 1.0],
        floorsSpec: [
            {
                level: 0,
                key: 'F1',
                bounds: { x0: -4.0, x1: 4.0, z0: -7.5, z1: 7.5 },
                circRects: [{ x0: -4.0, x1: 4.0, z0: -7.5, z1: 7.5, w: 8.0, d: 15.0, cx: 0, cz: 0 }],
                hallway: { x0: 1.0, x1: 2.5, z0: -4.0, z1: 7.26 },
                slots: [
                    {
                        slotId: 'f1_living', label: 'Front Great Room', floor: 0,
                        x0: -4.0, x1: 2.5, z0: 0.5, z1: 7.5,
                        isOpenPlan: true, hallSide: 'x1', openEdges: ['x1', 'z0'],
                        allowedTypes: ['living'], defaultType: 'living', defaultVariant: 'cozy_lounge'
                    },
                    {
                        slotId: 'f1_kitchen', label: 'Open Kitchen & Dining', floor: 0,
                        x0: -4.0, x1: 1.0, z0: -7.5, z1: 0.5,
                        isOpenPlan: true, hallSide: 'x1', openEdges: ['x1', 'z1'],
                        allowedTypes: ['kitchen'], defaultType: 'kitchen', defaultVariant: 'island_chef'
                    },
                    {
                        slotId: 'f1_flex', label: 'Downstairs Study / Bath', floor: 0,
                        x0: 1.0, x1: 4.0, z0: -7.5, z1: -4.0,
                        isOpenPlan: false, hallSide: 'z1',
                        door: { wall: 'z1', ux: 1.95, uz: -4.0, alongX: true, width: BLUEPRINT_DOOR_W },
                        allowedTypes: ['study', 'bathroom'], defaultType: 'study', defaultVariant: 'compact_office'
                    }
                ],
                intWalls: [
                    { axis: 'z', fixed: 1.0, a: -7.5, b: -4.0 },
                    { axis: 'x', fixed: -4.0, a: 1.0, b: 4.0, doorSlot: 'f1_flex' }
                ],
                windows: [
                    { wall: 'z1', uCenter: -1.85, width: 2.00, label: 'Living Front Window' },
                    { wall: 'x0', uCenter: 4.00, width: 2.00, label: 'Living Side Window' },
                    { wall: 'x0', uCenter: -2.00, width: 1.75, label: 'Kitchen Side Window' },
                    { wall: 'z0', uCenter: -2.25, width: 1.65, label: 'Kitchen Rear Window' },
                    { wall: 'z0', uCenter: 2.50, width: 1.25, label: 'Study Rear Window' }
                ]
            },
            {
                level: 1,
                key: 'F2',
                bounds: { x0: -4.0, x1: 4.0, z0: -7.5, z1: 7.5 },
                circRects: [{ x0: -4.0, x1: 4.0, z0: -7.5, z1: 7.5, w: 8.0, d: 15.0, cx: 0, cz: 0 }],
                hallway: { x0: 1.0, x1: 2.5, z0: -4.0, z1: 3.5 },
                slots: [
                    {
                        slotId: 'f2_master', label: 'Master Suite', floor: 1,
                        x0: -4.0, x1: 1.0, z0: -7.5, z1: 0.0,
                        isOpenPlan: false, hallSide: 'x1',
                        door: { wall: 'x1', ux: 1.0, uz: -1.75, alongX: false, width: BLUEPRINT_DOOR_W },
                        allowedTypes: ['bedroom'], defaultType: 'bedroom', defaultVariant: 'master_suite'
                    },
                    {
                        slotId: 'f2_bed2', label: 'Front Bedroom', floor: 1,
                        x0: -4.0, x1: 1.0, z0: 0.0, z1: 7.5,
                        isOpenPlan: false, hallSide: 'x1',
                        door: { wall: 'x1', ux: 1.0, uz: 1.75, alongX: false, width: BLUEPRINT_DOOR_W },
                        allowedTypes: ['bedroom', 'study'], defaultType: 'bedroom', defaultVariant: 'standard'
                    },
                    {
                        slotId: 'f2_bath', label: 'Upstairs Full Bath', floor: 1,
                        x0: 1.0, x1: 4.0, z0: -7.5, z1: -4.0,
                        isOpenPlan: false, hallSide: 'z1',
                        door: { wall: 'z1', ux: 2.15, uz: -4.0, alongX: true, width: BLUEPRINT_DOOR_W },
                        allowedTypes: ['bathroom'], defaultType: 'bathroom', defaultVariant: 'full_bath'
                    },
                    {
                        slotId: 'f2_nook', label: 'Front Study / Flex', floor: 1,
                        x0: 1.0, x1: 4.0, z0: 3.5, z1: 7.5,
                        isOpenPlan: false, hallSide: 'z0',
                        door: { wall: 'z0', ux: 1.85, uz: 3.5, alongX: true, width: BLUEPRINT_DOOR_W },
                        allowedTypes: ['study', 'bathroom'], defaultType: 'study', defaultVariant: 'compact_office'
                    }
                ],
                intWalls: [
                    { axis: 'x', fixed: 0.0, a: -4.0, b: 1.0 },
                    { axis: 'z', fixed: 1.0, a: -7.5, b: 0.0, doorSlot: 'f2_master' },
                    { axis: 'z', fixed: 1.0, a: 0.0, b: 7.5, doorSlot: 'f2_bed2' },
                    { axis: 'x', fixed: -4.0, a: 1.0, b: 4.0, doorSlot: 'f2_bath' },
                    { axis: 'x', fixed: 3.5, a: 1.0, b: 4.0, doorSlot: 'f2_nook' }
                ],
                windows: [
                    { wall: 'z1', uCenter: -1.65, width: 1.90, label: 'Front Bedroom Window' },
                    { wall: 'z1', uCenter: 2.50, width: 1.40, label: 'Study Front Window' },
                    { wall: 'x0', uCenter: 3.75, width: 1.90, label: 'Front Bedroom Side Window' },
                    { wall: 'x0', uCenter: -3.75, width: 1.90, label: 'Master Side Window' },
                    { wall: 'z0', uCenter: -1.65, width: 1.90, label: 'Master Rear Window' },
                    { wall: 'z0', uCenter: 2.50, width: 1.15, label: 'Bath Rear Window' },
                    { wall: 'x1', uCenter: 5.50, width: 1.40, label: 'Study East Window' }
                ]
            }
        ]
    },

    // ==================== 3. MODERN 2-STORY L-WING (8 × 15 m, STEPPED MODERN ROOF) ====================
    {
        id: 'modern_l_2f',
        name: 'Modern 2-Story L-Wing',
        tagline: 'Contemporary stepped silhouette with front terrace roof, open F1 & private upper master wing',
        floors: 2,
        houseW: 8,
        houseD: 15,
        roofStyle: 'modern_parapet',
        maxBasementRooms: 5,
        frontDoorUX: 1.40,
        backDoorUX: 0.10,
        garageDoorZ: 5.95,
        upperStairZ: [2.5, -2.0],
        basementStairZ: [-2.5, 1.0],
        floorsSpec: [
            {
                level: 0,
                key: 'F1',
                bounds: { x0: -4.0, x1: 4.0, z0: -7.5, z1: 7.5 },
                circRects: [{ x0: -4.0, x1: 4.0, z0: -7.5, z1: 7.5, w: 8.0, d: 15.0, cx: 0, cz: 0 }],
                hallway: { x0: 1.0, x1: 2.5, z0: -4.0, z1: 7.26 },
                slots: [
                    {
                        slotId: 'f1_living', label: 'Modern Great Room', floor: 0,
                        x0: -4.0, x1: 2.5, z0: 0.5, z1: 7.5,
                        isOpenPlan: true, hallSide: 'x1', openEdges: ['x1', 'z0'],
                        allowedTypes: ['living'], defaultType: 'living', defaultVariant: 'bay_sunroom'
                    },
                    {
                        slotId: 'f1_kitchen', label: 'Open Kitchen & Dining', floor: 0,
                        x0: -4.0, x1: 1.0, z0: -7.5, z1: 0.5,
                        isOpenPlan: true, hallSide: 'x1', openEdges: ['x1', 'z1'],
                        allowedTypes: ['kitchen'], defaultType: 'kitchen', defaultVariant: 'island_chef'
                    },
                    {
                        slotId: 'f1_flex', label: 'Downstairs Powder / Study', floor: 0,
                        x0: 1.0, x1: 4.0, z0: -7.5, z1: -4.0,
                        isOpenPlan: false, hallSide: 'z1',
                        door: { wall: 'z1', ux: 1.95, uz: -4.0, alongX: true, width: BLUEPRINT_DOOR_W },
                        allowedTypes: ['bathroom', 'study'], defaultType: 'bathroom', defaultVariant: 'powder_room'
                    }
                ],
                intWalls: [
                    { axis: 'z', fixed: 1.0, a: -7.5, b: -4.0 },
                    { axis: 'x', fixed: -4.0, a: 1.0, b: 4.0, doorSlot: 'f1_flex' }
                ],
                windows: [
                    { wall: 'z1', uCenter: -1.85, width: 2.20, label: 'Great Room Front Window' },
                    { wall: 'x0', uCenter: 4.00, width: 2.20, label: 'Great Room Side Window' },
                    { wall: 'x0', uCenter: -2.00, width: 1.75, label: 'Kitchen Side Window' },
                    { wall: 'z0', uCenter: -2.25, width: 1.65, label: 'Kitchen Rear Window' },
                    { wall: 'z0', uCenter: 2.50, width: 1.15, label: 'Rear Window' }
                ],
                // Clean single rectangular step-back roof deck over the front F1 wing (`z = +3.0..+7.5`)
                stepBackRoofCaps: [
                    { x0: -4.0, x1: 4.0, z0: 3.0, z1: 7.5, w: 8.0, d: 4.5, cx: 0, cz: 5.25, openEdges: ['z0'] }
                ]
            },
            {
                level: 1,
                key: 'F2',
                bounds: { x0: -4.0, x1: 4.0, z0: -7.5, z1: 3.0 },
                circRects: [{ x0: -4.0, x1: 4.0, z0: -7.5, z1: 3.0, w: 8.0, d: 10.5, cx: 0, cz: -2.25 }],
                hallway: { x0: 1.0, x1: 2.5, z0: -4.0, z1: 3.0 },
                slots: [
                    {
                        slotId: 'f2_master', label: 'Upper Master Suite', floor: 1,
                        x0: -4.0, x1: 1.0, z0: -7.5, z1: -2.0,
                        isOpenPlan: false, hallSide: 'x1',
                        door: { wall: 'x1', ux: 1.0, uz: -3.20, alongX: false, width: BLUEPRINT_DOOR_W },
                        allowedTypes: ['bedroom'], defaultType: 'bedroom', defaultVariant: 'master_suite'
                    },
                    {
                        slotId: 'f2_bed2', label: 'Terrace Bedroom', floor: 1,
                        x0: -4.0, x1: 1.0, z0: -2.0, z1: 3.0,
                        isOpenPlan: false, hallSide: 'x1',
                        door: { wall: 'x1', ux: 1.0, uz: 0.50, alongX: false, width: BLUEPRINT_DOOR_W },
                        allowedTypes: ['bedroom', 'study'], defaultType: 'bedroom', defaultVariant: 'standard'
                    },
                    {
                        slotId: 'f2_bath', label: 'Upstairs Full Bath', floor: 1,
                        x0: 1.0, x1: 4.0, z0: -7.5, z1: -4.0,
                        isOpenPlan: false, hallSide: 'z1',
                        door: { wall: 'z1', ux: 2.15, uz: -4.0, alongX: true, width: BLUEPRINT_DOOR_W },
                        allowedTypes: ['bathroom'], defaultType: 'bathroom', defaultVariant: 'full_bath'
                    }
                ],
                intWalls: [
                    { axis: 'x', fixed: -2.0, a: -4.0, b: 1.0 },
                    { axis: 'z', fixed: 1.0, a: -7.5, b: -2.0, doorSlot: 'f2_master' },
                    { axis: 'z', fixed: 1.0, a: -2.0, b: 3.0, doorSlot: 'f2_bed2' },
                    { axis: 'x', fixed: -4.0, a: 1.0, b: 4.0, doorSlot: 'f2_bath' }
                ],
                windows: [
                    { wall: 'z1', uCenter: -1.65, width: 2.10, label: 'Terrace View Window' },
                    { wall: 'x0', uCenter: 0.50, width: 1.85, label: 'Terrace Bedroom Window' },
                    { wall: 'x0', uCenter: -4.75, width: 1.90, label: 'Master Side Window' },
                    { wall: 'z0', uCenter: -1.65, width: 1.90, label: 'Master Rear Window' },
                    { wall: 'z0', uCenter: 2.50, width: 1.15, label: 'Bath Rear Window' }
                ]
            }
        ]
    },

    // ==================== 4. CLASSIC 3-STORY TOWNHOUSE (8 × 15 m, PITCHED ROOF) ====================
    {
        id: 'townhouse_3f',
        name: 'Classic 3-Story Townhouse',
        tagline: 'Three full levels with penthouse master suite, family bedrooms & pitched roof',
        floors: 3,
        houseW: 8,
        houseD: 15,
        roofStyle: 'pitched',
        maxBasementRooms: 5,
        frontDoorUX: 1.40,
        backDoorUX: 0.10,
        garageDoorZ: 5.95,
        upperStairZ: [2.5, -2.0],
        basementStairZ: [-2.5, 1.0],
        floorsSpec: [
            {
                level: 0,
                key: 'F1',
                bounds: { x0: -4.0, x1: 4.0, z0: -7.5, z1: 7.5 },
                circRects: [{ x0: -4.0, x1: 4.0, z0: -7.5, z1: 7.5, w: 8.0, d: 15.0, cx: 0, cz: 0 }],
                hallway: { x0: 1.0, x1: 2.5, z0: -4.0, z1: 7.26 },
                slots: [
                    {
                        slotId: 'f1_living', label: 'Front Living Room', floor: 0,
                        x0: -4.0, x1: 2.5, z0: 0.5, z1: 7.5,
                        isOpenPlan: true, hallSide: 'x1', openEdges: ['x1', 'z0'],
                        allowedTypes: ['living'], defaultType: 'living', defaultVariant: 'cozy_lounge'
                    },
                    {
                        slotId: 'f1_kitchen', label: 'Open Kitchen & Dining', floor: 0,
                        x0: -4.0, x1: 1.0, z0: -7.5, z1: 0.5,
                        isOpenPlan: true, hallSide: 'x1', openEdges: ['x1', 'z1'],
                        allowedTypes: ['kitchen'], defaultType: 'kitchen', defaultVariant: 'island_chef'
                    },
                    {
                        slotId: 'f1_flex', label: 'Downstairs Powder / Study', floor: 0,
                        x0: 1.0, x1: 4.0, z0: -7.5, z1: -4.0,
                        isOpenPlan: false, hallSide: 'z1',
                        door: { wall: 'z1', ux: 1.95, uz: -4.0, alongX: true, width: BLUEPRINT_DOOR_W },
                        allowedTypes: ['bathroom', 'study'], defaultType: 'bathroom', defaultVariant: 'powder_room'
                    }
                ],
                intWalls: [
                    { axis: 'z', fixed: 1.0, a: -7.5, b: -4.0 },
                    { axis: 'x', fixed: -4.0, a: 1.0, b: 4.0, doorSlot: 'f1_flex' }
                ],
                windows: [
                    { wall: 'z1', uCenter: -1.85, width: 2.00, label: 'Living Front Window' },
                    { wall: 'x0', uCenter: 4.00, width: 2.00, label: 'Living Side Window' },
                    { wall: 'x0', uCenter: -2.00, width: 1.75, label: 'Kitchen Side Window' },
                    { wall: 'z0', uCenter: -2.25, width: 1.65, label: 'Kitchen Rear Window' },
                    { wall: 'z0', uCenter: 2.50, width: 1.15, label: 'Rear Window' }
                ]
            },
            {
                level: 1,
                key: 'F2',
                bounds: { x0: -4.0, x1: 4.0, z0: -7.5, z1: 7.5 },
                circRects: [{ x0: -4.0, x1: 4.0, z0: -7.5, z1: 7.5, w: 8.0, d: 15.0, cx: 0, cz: 0 }],
                hallway: { x0: 1.0, x1: 2.5, z0: -4.0, z1: 4.0 },
                slots: [
                    {
                        slotId: 'f2_bed1', label: 'F2 Rear Bedroom', floor: 1,
                        x0: -4.0, x1: 1.0, z0: -7.5, z1: 0.0,
                        isOpenPlan: false, hallSide: 'x1',
                        door: { wall: 'x1', ux: 1.0, uz: -1.75, alongX: false, width: BLUEPRINT_DOOR_W },
                        allowedTypes: ['bedroom'], defaultType: 'bedroom', defaultVariant: 'standard'
                    },
                    {
                        slotId: 'f2_bed2', label: 'F2 Front Bedroom', floor: 1,
                        x0: -4.0, x1: 1.0, z0: 0.0, z1: 7.5,
                        isOpenPlan: false, hallSide: 'x1',
                        door: { wall: 'x1', ux: 1.0, uz: 1.75, alongX: false, width: BLUEPRINT_DOOR_W },
                        allowedTypes: ['bedroom', 'study'], defaultType: 'bedroom', defaultVariant: 'twin_study'
                    },
                    {
                        slotId: 'f2_bath', label: 'F2 Full Bath', floor: 1,
                        x0: 1.0, x1: 4.0, z0: -7.5, z1: -4.0,
                        isOpenPlan: false, hallSide: 'z1',
                        door: { wall: 'z1', ux: 2.15, uz: -4.0, alongX: true, width: BLUEPRINT_DOOR_W },
                        allowedTypes: ['bathroom'], defaultType: 'bathroom', defaultVariant: 'full_bath'
                    },
                    {
                        slotId: 'f2_study', label: 'F2 Front Study', floor: 1,
                        x0: 1.0, x1: 4.0, z0: 4.0, z1: 7.5,
                        isOpenPlan: false, hallSide: 'z0',
                        door: { wall: 'z0', ux: 1.95, uz: 4.0, alongX: true, width: BLUEPRINT_DOOR_W },
                        allowedTypes: ['study', 'bathroom'], defaultType: 'study', defaultVariant: 'compact_office'
                    }
                ],
                intWalls: [
                    { axis: 'x', fixed: 0.0, a: -4.0, b: 1.0 },
                    { axis: 'z', fixed: 1.0, a: -7.5, b: 0.0, doorSlot: 'f2_bed1' },
                    { axis: 'z', fixed: 1.0, a: 0.0, b: 7.5, doorSlot: 'f2_bed2' },
                    { axis: 'x', fixed: -4.0, a: 1.0, b: 4.0, doorSlot: 'f2_bath' },
                    { axis: 'x', fixed: 4.0, a: 1.0, b: 4.0, doorSlot: 'f2_study' }
                ],
                windows: [
                    { wall: 'z1', uCenter: -1.65, width: 1.90, label: 'F2 Front Window' },
                    { wall: 'z1', uCenter: 2.50, width: 1.40, label: 'F2 Study Front Window' },
                    { wall: 'x0', uCenter: 3.75, width: 1.90, label: 'F2 Front Side Window' },
                    { wall: 'x0', uCenter: -3.75, width: 1.90, label: 'F2 Rear Side Window' },
                    { wall: 'z0', uCenter: -1.65, width: 1.90, label: 'F2 Rear Window' },
                    { wall: 'z0', uCenter: 2.50, width: 1.15, label: 'F2 Bath Window' }
                ]
            },
            {
                level: 2,
                key: 'F3',
                bounds: { x0: -4.0, x1: 4.0, z0: -7.5, z1: 7.5 },
                circRects: [{ x0: -4.0, x1: 4.0, z0: -7.5, z1: 7.5, w: 8.0, d: 15.0, cx: 0, cz: 0 }],
                hallway: { x0: 1.0, x1: 2.5, z0: -4.0, z1: 3.5 },
                slots: [
                    {
                        slotId: 'f3_master', label: 'Penthouse Master Suite', floor: 2,
                        x0: -4.0, x1: 1.0, z0: -7.5, z1: 0.0,
                        isOpenPlan: false, hallSide: 'x1',
                        door: { wall: 'x1', ux: 1.0, uz: -1.75, alongX: false, width: BLUEPRINT_DOOR_W },
                        allowedTypes: ['bedroom'], defaultType: 'bedroom', defaultVariant: 'master_suite'
                    },
                    {
                        slotId: 'f3_lounge', label: 'Penthouse Suite / Library', floor: 2,
                        x0: -4.0, x1: 1.0, z0: 0.0, z1: 7.5,
                        isOpenPlan: false, hallSide: 'x1',
                        door: { wall: 'x1', ux: 1.0, uz: 1.75, alongX: false, width: BLUEPRINT_DOOR_W },
                        allowedTypes: ['study', 'bedroom', 'living'], defaultType: 'study', defaultVariant: 'library_study'
                    },
                    {
                        slotId: 'f3_bath', label: 'Penthouse Bath', floor: 2,
                        x0: 1.0, x1: 4.0, z0: -7.5, z1: -4.0,
                        isOpenPlan: false, hallSide: 'z1',
                        door: { wall: 'z1', ux: 2.15, uz: -4.0, alongX: true, width: BLUEPRINT_DOOR_W },
                        allowedTypes: ['bathroom'], defaultType: 'bathroom', defaultVariant: 'full_bath'
                    },
                    {
                        slotId: 'f3_study', label: 'Penthouse Den', floor: 2,
                        x0: 1.0, x1: 4.0, z0: 3.5, z1: 7.5,
                        isOpenPlan: false, hallSide: 'z0',
                        door: { wall: 'z0', ux: 1.85, uz: 3.5, alongX: true, width: BLUEPRINT_DOOR_W },
                        allowedTypes: ['study', 'bathroom'], defaultType: 'study', defaultVariant: 'compact_office'
                    }
                ],
                intWalls: [
                    { axis: 'x', fixed: 0.0, a: -4.0, b: 1.0 },
                    { axis: 'z', fixed: 1.0, a: -7.5, b: 0.0, doorSlot: 'f3_master' },
                    { axis: 'z', fixed: 1.0, a: 0.0, b: 7.5, doorSlot: 'f3_lounge' },
                    { axis: 'x', fixed: -4.0, a: 1.0, b: 4.0, doorSlot: 'f3_bath' },
                    { axis: 'x', fixed: 3.5, a: 1.0, b: 4.0, doorSlot: 'f3_study' }
                ],
                windows: [
                    { wall: 'z1', uCenter: -1.65, width: 1.90, label: 'Penthouse Front Window' },
                    { wall: 'z1', uCenter: 2.50, width: 1.40, label: 'Den Front Window' },
                    { wall: 'x0', uCenter: 3.75, width: 1.90, label: 'Penthouse Side Window' },
                    { wall: 'x0', uCenter: -3.75, width: 1.90, label: 'Master Side Window' },
                    { wall: 'z0', uCenter: -1.65, width: 1.90, label: 'Master Rear Window' },
                    { wall: 'z0', uCenter: 2.50, width: 1.15, label: 'Bath Rear Window' }
                ]
            }
        ]
    },

    // ==================== 5. GRAND DUAL-LIVING 2-STORY (10 × 17 m, PITCHED ROOF) ====================
    {
        id: 'dual_living_2f',
        name: 'Grand Dual-Living 2-Story',
        tagline: 'Front formal hearth lounge, rear family room, central banquet kitchen & spacious suites',
        floors: 2,
        houseW: 10,
        houseD: 17,
        roofStyle: 'pitched',
        maxBasementRooms: 6,
        frontDoorUX: 2.20,
        backDoorUX: 0.60,
        garageDoorZ: 6.95,
        upperStairZ: [2.5, -2.0],
        basementStairZ: [-2.5, 1.0],
        floorsSpec: [
            {
                level: 0,
                key: 'F1',
                bounds: { x0: -5.0, x1: 5.0, z0: -8.5, z1: 8.5 },
                circRects: [{ x0: -5.0, x1: 5.0, z0: -8.5, z1: 8.5, w: 10.0, d: 17.0, cx: 0, cz: 0 }],
                hallway: { x0: 1.5, x1: 3.5, z0: -4.5, z1: 8.26 },
                slots: [
                    {
                        slotId: 'f1_living_front', label: 'Front Formal Living', floor: 0,
                        x0: -5.0, x1: 3.5, z0: 2.5, z1: 8.5,
                        isOpenPlan: true, hallSide: 'x1', openEdges: ['x1', 'z0'],
                        allowedTypes: ['living'], defaultType: 'living', defaultVariant: 'grand_hearth'
                    },
                    {
                        slotId: 'f1_kitchen', label: 'Central Chef Kitchen', floor: 0,
                        x0: -5.0, x1: 1.5, z0: -3.0, z1: 2.5,
                        isOpenPlan: true, hallSide: 'x1', openEdges: ['x1', 'z0', 'z1'],
                        allowedTypes: ['kitchen'], defaultType: 'kitchen', defaultVariant: 'island_chef'
                    },
                    {
                        slotId: 'f1_living_rear', label: 'Rear Family Lounge', floor: 0,
                        x0: -5.0, x1: 1.5, z0: -8.5, z1: -3.0,
                        isOpenPlan: true, hallSide: 'x1', openEdges: ['x1', 'z1'],
                        allowedTypes: ['living'], defaultType: 'living', defaultVariant: 'bay_sunroom'
                    },
                    {
                        slotId: 'f1_flex', label: 'Downstairs Study / Bath', floor: 0,
                        x0: 1.5, x1: 5.0, z0: -8.5, z1: -4.5,
                        isOpenPlan: false, hallSide: 'z1',
                        door: { wall: 'z1', ux: 2.65, uz: -4.5, alongX: true, width: BLUEPRINT_DOOR_W },
                        allowedTypes: ['study', 'bathroom'], defaultType: 'study', defaultVariant: 'library_study'
                    }
                ],
                intWalls: [
                    { axis: 'z', fixed: 1.5, a: -8.5, b: -4.5 },
                    { axis: 'x', fixed: -4.5, a: 1.5, b: 5.0, doorSlot: 'f1_flex' }
                ],
                windows: [
                    { wall: 'z1', uCenter: -2.00, width: 2.20, label: 'Formal Living Front Window' },
                    { wall: 'x0', uCenter: 5.50, width: 2.10, label: 'Formal Living Side Window' },
                    { wall: 'x0', uCenter: -0.25, width: 1.75, label: 'Kitchen Side Window' },
                    { wall: 'x0', uCenter: -5.75, width: 2.10, label: 'Family Lounge Side Window' },
                    { wall: 'z0', uCenter: -2.40, width: 2.10, label: 'Family Lounge Rear Window' },
                    { wall: 'z0', uCenter: 3.25, width: 1.40, label: 'Study Rear Window' }
                ]
            },
            {
                level: 1,
                key: 'F2',
                bounds: { x0: -5.0, x1: 5.0, z0: -8.5, z1: 8.5 },
                circRects: [{ x0: -5.0, x1: 5.0, z0: -8.5, z1: 8.5, w: 10.0, d: 17.0, cx: 0, cz: 0 }],
                hallway: { x0: 1.5, x1: 3.5, z0: -4.5, z1: 3.5 },
                slots: [
                    {
                        slotId: 'f2_master', label: 'Grand Master Suite', floor: 1,
                        x0: -5.0, x1: 1.5, z0: -8.5, z1: 0.0,
                        isOpenPlan: false, hallSide: 'x1',
                        door: { wall: 'x1', ux: 1.5, uz: -2.0, alongX: false, width: BLUEPRINT_DOOR_W },
                        allowedTypes: ['bedroom'], defaultType: 'bedroom', defaultVariant: 'master_suite'
                    },
                    {
                        slotId: 'f2_bed2', label: 'Front Suite', floor: 1,
                        x0: -5.0, x1: 1.5, z0: 0.0, z1: 8.5,
                        isOpenPlan: false, hallSide: 'x1',
                        door: { wall: 'x1', ux: 1.5, uz: 2.0, alongX: false, width: BLUEPRINT_DOOR_W },
                        allowedTypes: ['bedroom', 'study'], defaultType: 'bedroom', defaultVariant: 'standard'
                    },
                    {
                        slotId: 'f2_bath', label: 'Master Spa Bath', floor: 1,
                        x0: 1.5, x1: 5.0, z0: -8.5, z1: -4.5,
                        isOpenPlan: false, hallSide: 'z1',
                        door: { wall: 'z1', ux: 2.80, uz: -4.5, alongX: true, width: BLUEPRINT_DOOR_W },
                        allowedTypes: ['bathroom'], defaultType: 'bathroom', defaultVariant: 'full_bath'
                    },
                    {
                        slotId: 'f2_study', label: 'Front Studio / Guest', floor: 1,
                        x0: 1.5, x1: 5.0, z0: 3.5, z1: 8.5,
                        isOpenPlan: false, hallSide: 'z0',
                        door: { wall: 'z0', ux: 2.60, uz: 3.5, alongX: true, width: BLUEPRINT_DOOR_W },
                        allowedTypes: ['study', 'bathroom'], defaultType: 'study', defaultVariant: 'library_study'
                    }
                ],
                intWalls: [
                    { axis: 'x', fixed: 0.0, a: -5.0, b: 1.5 },
                    { axis: 'z', fixed: 1.5, a: -8.5, b: 0.0, doorSlot: 'f2_master' },
                    { axis: 'z', fixed: 1.5, a: 0.0, b: 8.5, doorSlot: 'f2_bed2' },
                    { axis: 'x', fixed: -4.5, a: 1.5, b: 5.0, doorSlot: 'f2_bath' },
                    { axis: 'x', fixed: 3.5, a: 1.5, b: 5.0, doorSlot: 'f2_study' }
                ],
                windows: [
                    { wall: 'z1', uCenter: -1.90, width: 2.10, label: 'Front Suite Window' },
                    { wall: 'z1', uCenter: 3.25, width: 1.60, label: 'Studio Front Window' },
                    { wall: 'x0', uCenter: 4.25, width: 2.10, label: 'Front Suite Side Window' },
                    { wall: 'x0', uCenter: -4.25, width: 2.10, label: 'Master Side Window' },
                    { wall: 'z0', uCenter: -1.90, width: 2.10, label: 'Master Rear Window' },
                    { wall: 'z0', uCenter: 3.25, width: 1.35, label: 'Spa Bath Window' },
                    { wall: 'x1', uCenter: 6.00, width: 1.60, label: 'Studio East Window' }
                ]
            }
        ]
    },

    // ==================== 6. GRAND 3-STORY ESTATE VILLA (14 × 19 m, PITCHED ROOF) ====================
    {
        id: 'estate_3f',
        name: 'Grand 3-Story Estate Villa',
        tagline: 'Flagship 3-story residence for wide estate plots with dual living, banquet kitchen & 8-room basement',
        floors: 3,
        houseW: 14,
        houseD: 19,
        roofStyle: 'pitched',
        maxBasementRooms: 8,
        frontDoorUX: 4.00,
        backDoorUX: 2.20,
        garageDoorZ: 7.95,
        upperStairZ: [2.5, -2.0],
        basementStairZ: [-2.5, 1.0],
        floorsSpec: [
            {
                level: 0,
                key: 'F1',
                bounds: { x0: -7.0, x1: 7.0, z0: -9.5, z1: 9.5 },
                circRects: [{ x0: -7.0, x1: 7.0, z0: -9.5, z1: 9.5, w: 14.0, d: 19.0, cx: 0, cz: 0 }],
                hallway: { x0: 3.0, x1: 5.5, z0: -4.5, z1: 9.26 },
                slots: [
                    {
                        slotId: 'f1_living_front', label: 'Grand Hearth Salon', floor: 0,
                        x0: -7.0, x1: 5.5, z0: 3.0, z1: 9.5,
                        isOpenPlan: true, hallSide: 'x1', openEdges: ['x1', 'z0'],
                        allowedTypes: ['living'], defaultType: 'living', defaultVariant: 'grand_hearth'
                    },
                    {
                        slotId: 'f1_kitchen', label: 'Banquet Kitchen', floor: 0,
                        x0: -7.0, x1: 3.0, z0: -3.0, z1: 3.0,
                        isOpenPlan: true, hallSide: 'x1', openEdges: ['x1', 'z0', 'z1'],
                        allowedTypes: ['kitchen'], defaultType: 'kitchen', defaultVariant: 'banquet_hall'
                    },
                    {
                        slotId: 'f1_living_rear', label: 'Garden Sunroom Lounge', floor: 0,
                        x0: -7.0, x1: 3.0, z0: -9.5, z1: -3.0,
                        isOpenPlan: true, hallSide: 'x1', openEdges: ['x1', 'z1'],
                        allowedTypes: ['living'], defaultType: 'living', defaultVariant: 'bay_sunroom'
                    },
                    {
                        slotId: 'f1_flex', label: 'Ground Floor Study / Spa', floor: 0,
                        x0: 3.0, x1: 7.0, z0: -9.5, z1: -4.5,
                        isOpenPlan: false, hallSide: 'z1',
                        door: { wall: 'z1', ux: 4.50, uz: -4.5, alongX: true, width: BLUEPRINT_DOOR_W },
                        allowedTypes: ['study', 'bathroom'], defaultType: 'study', defaultVariant: 'library_study'
                    }
                ],
                intWalls: [
                    { axis: 'z', fixed: 3.0, a: -9.5, b: -4.5 },
                    { axis: 'x', fixed: -4.5, a: 3.0, b: 7.0, doorSlot: 'f1_flex' }
                ],
                windows: [
                    { wall: 'z1', uCenter: -2.00, width: 2.40, label: 'Salon Front Window' },
                    { wall: 'z1', uCenter: 1.50, width: 2.00, label: 'Foyer Front Window' },
                    { wall: 'x0', uCenter: 6.25, width: 2.20, label: 'Salon Side Window' },
                    { wall: 'x0', uCenter: 0.00, width: 2.00, label: 'Kitchen Side Window' },
                    { wall: 'x0', uCenter: -6.25, width: 2.20, label: 'Sunroom Side Window' },
                    { wall: 'z0', uCenter: -2.50, width: 2.40, label: 'Sunroom Rear Window' },
                    { wall: 'z0', uCenter: 5.00, width: 1.60, label: 'Study Rear Window' }
                ]
            },
            {
                level: 1,
                key: 'F2',
                bounds: { x0: -7.0, x1: 7.0, z0: -9.5, z1: 9.5 },
                circRects: [{ x0: -7.0, x1: 7.0, z0: -9.5, z1: 9.5, w: 14.0, d: 19.0, cx: 0, cz: 0 }],
                hallway: { x0: 3.0, x1: 5.5, z0: -4.5, z1: 4.0 },
                slots: [
                    {
                        slotId: 'f2_bed1', label: 'F2 Rear Suite', floor: 1,
                        x0: -7.0, x1: 3.0, z0: -9.5, z1: 0.0,
                        isOpenPlan: false, hallSide: 'x1',
                        door: { wall: 'x1', ux: 3.0, uz: -2.0, alongX: false, width: BLUEPRINT_DOOR_W },
                        allowedTypes: ['bedroom'], defaultType: 'bedroom', defaultVariant: 'master_suite'
                    },
                    {
                        slotId: 'f2_bed2', label: 'F2 Front Suite', floor: 1,
                        x0: -7.0, x1: 3.0, z0: 0.0, z1: 9.5,
                        isOpenPlan: false, hallSide: 'x1',
                        door: { wall: 'x1', ux: 3.0, uz: 2.0, alongX: false, width: BLUEPRINT_DOOR_W },
                        allowedTypes: ['bedroom', 'study'], defaultType: 'bedroom', defaultVariant: 'twin_study'
                    },
                    {
                        slotId: 'f2_bath', label: 'F2 Spa Bath', floor: 1,
                        x0: 3.0, x1: 7.0, z0: -9.5, z1: -4.5,
                        isOpenPlan: false, hallSide: 'z1',
                        door: { wall: 'z1', ux: 4.50, uz: -4.5, alongX: true, width: BLUEPRINT_DOOR_W },
                        allowedTypes: ['bathroom'], defaultType: 'bathroom', defaultVariant: 'spa_suite'
                    },
                    {
                        slotId: 'f2_study', label: 'F2 Front Library', floor: 1,
                        x0: 3.0, x1: 7.0, z0: 4.0, z1: 9.5,
                        isOpenPlan: false, hallSide: 'z0',
                        door: { wall: 'z0', ux: 4.40, uz: 4.0, alongX: true, width: BLUEPRINT_DOOR_W },
                        allowedTypes: ['study', 'bathroom'], defaultType: 'study', defaultVariant: 'library_study'
                    }
                ],
                intWalls: [
                    { axis: 'x', fixed: 0.0, a: -7.0, b: 3.0 },
                    { axis: 'z', fixed: 3.0, a: -9.5, b: 0.0, doorSlot: 'f2_bed1' },
                    { axis: 'z', fixed: 3.0, a: 0.0, b: 9.5, doorSlot: 'f2_bed2' },
                    { axis: 'x', fixed: -4.5, a: 3.0, b: 7.0, doorSlot: 'f2_bath' },
                    { axis: 'x', fixed: 4.0, a: 3.0, b: 7.0, doorSlot: 'f2_study' }
                ],
                windows: [
                    { wall: 'z1', uCenter: -2.00, width: 2.40, label: 'F2 Front Window' },
                    { wall: 'z1', uCenter: 5.00, width: 1.80, label: 'F2 Library Window' },
                    { wall: 'x0', uCenter: 4.75, width: 2.20, label: 'F2 Front Side Window' },
                    { wall: 'x0', uCenter: -4.75, width: 2.20, label: 'F2 Rear Side Window' },
                    { wall: 'z0', uCenter: -2.00, width: 2.40, label: 'F2 Rear Window' },
                    { wall: 'z0', uCenter: 5.00, width: 1.50, label: 'F2 Spa Window' }
                ]
            },
            {
                level: 2,
                key: 'F3',
                bounds: { x0: -7.0, x1: 7.0, z0: -9.5, z1: 9.5 },
                circRects: [{ x0: -7.0, x1: 7.0, z0: -9.5, z1: 9.5, w: 14.0, d: 19.0, cx: 0, cz: 0 }],
                hallway: { x0: 3.0, x1: 5.5, z0: -4.5, z1: 3.5 },
                slots: [
                    {
                        slotId: 'f3_master', label: 'Penthouse Primary Suite', floor: 2,
                        x0: -7.0, x1: 3.0, z0: -9.5, z1: 0.0,
                        isOpenPlan: false, hallSide: 'x1',
                        door: { wall: 'x1', ux: 3.0, uz: -2.0, alongX: false, width: BLUEPRINT_DOOR_W },
                        allowedTypes: ['bedroom'], defaultType: 'bedroom', defaultVariant: 'master_suite'
                    },
                    {
                        slotId: 'f3_lounge', label: 'Penthouse Observatory Lounge', floor: 2,
                        x0: -7.0, x1: 3.0, z0: 0.0, z1: 9.5,
                        isOpenPlan: false, hallSide: 'x1',
                        door: { wall: 'x1', ux: 3.0, uz: 2.0, alongX: false, width: BLUEPRINT_DOOR_W },
                        allowedTypes: ['living', 'study', 'bedroom'], defaultType: 'living', defaultVariant: 'bay_sunroom'
                    },
                    {
                        slotId: 'f3_bath', label: 'Penthouse Spa Bath', floor: 2,
                        x0: 3.0, x1: 7.0, z0: -9.5, z1: -4.5,
                        isOpenPlan: false, hallSide: 'z1',
                        door: { wall: 'z1', ux: 4.50, uz: -4.5, alongX: true, width: BLUEPRINT_DOOR_W },
                        allowedTypes: ['bathroom'], defaultType: 'bathroom', defaultVariant: 'spa_suite'
                    },
                    {
                        slotId: 'f3_study', label: 'Penthouse Executive Study', floor: 2,
                        x0: 3.0, x1: 7.0, z0: 3.5, z1: 9.5,
                        isOpenPlan: false, hallSide: 'z0',
                        door: { wall: 'z0', ux: 4.40, uz: 3.5, alongX: true, width: BLUEPRINT_DOOR_W },
                        allowedTypes: ['study', 'bathroom'], defaultType: 'study', defaultVariant: 'library_study'
                    }
                ],
                intWalls: [
                    { axis: 'x', fixed: 0.0, a: -7.0, b: 3.0 },
                    { axis: 'z', fixed: 3.0, a: -9.5, b: 0.0, doorSlot: 'f3_master' },
                    { axis: 'z', fixed: 3.0, a: 0.0, b: 9.5, doorSlot: 'f3_lounge' },
                    { axis: 'x', fixed: -4.5, a: 3.0, b: 7.0, doorSlot: 'f3_bath' },
                    { axis: 'x', fixed: 3.5, a: 3.0, b: 7.0, doorSlot: 'f3_study' }
                ],
                windows: [
                    { wall: 'z1', uCenter: -2.00, width: 2.40, label: 'Penthouse Front Window' },
                    { wall: 'z1', uCenter: 5.00, width: 1.80, label: 'Study Front Window' },
                    { wall: 'x0', uCenter: 4.75, width: 2.20, label: 'Lounge Side Window' },
                    { wall: 'x0', uCenter: -4.75, width: 2.20, label: 'Master Side Window' },
                    { wall: 'z0', uCenter: -2.00, width: 2.40, label: 'Master Rear Window' },
                    { wall: 'z0', uCenter: 5.00, width: 1.50, label: 'Spa Window' }
                ]
            }
        ]
    }
];

export function getHouseBlueprint(id) {
    return HOUSE_BLUEPRINTS.find(bp => bp.id === id) || null;
}

/**
 * Return all hand-crafted blueprints whose exterior footprint fits cleanly inside `envelope`.
 */
export function getFittingBlueprints(envelope) {
    if (!envelope) return HOUSE_BLUEPRINTS.slice();
    const maxW = Math.floor(envelope.maxHouseW + 1e-6);
    const maxD = Math.floor(envelope.maxHouseD + 1e-6);
    return HOUSE_BLUEPRINTS.filter(bp => bp.houseW <= maxW && bp.houseD <= maxD);
}

/**
 * Create a clean default blueprint selection program for `blueprintId` (with optional starter basement).
 */
export function createBlueprintProgram(blueprintId, { includeDefaultBasement = true } = {}) {
    const bp = getHouseBlueprint(blueprintId) || HOUSE_BLUEPRINTS[1];
    const slotChoices = {};
    for (const flSpec of bp.floorsSpec) {
        for (const sl of flSpec.slots) {
            slotChoices[sl.slotId] = { typeId: sl.defaultType, variantId: sl.defaultVariant };
        }
    }
    const basementRooms = includeDefaultBasement
        ? [
            { typeId: 'basement_rec', variantId: 'media_lounge' },
            { typeId: 'basement_utility', variantId: 'standard_mech' }
        ]
        : [];
    return {
        blueprintId: bp.id,
        floors: bp.floors,
        slotChoices,
        basementRooms
    };
}

/**
 * Pick the best matching default blueprint for a plot envelope & existing house floor count.
 */
export function pickDefaultBlueprintForPlot(envelope, preferFloors = 2) {
    const fitting = getFittingBlueprints(envelope);
    if (!fitting.length) return HOUSE_BLUEPRINTS[0];
    const exact = fitting.find(bp => bp.floors === preferFloors && bp.roofStyle === 'pitched')
        || fitting.find(bp => bp.floors === preferFloors);
    return exact || fitting[0];
}

/**
 * Subtract rectangular stair cutouts cleanly from an outer floor rectangle `[x0..x1, z0..z1]`.
 */
function subtractHolesFromRect(outer, holes, insetM = 0) {
    let rects = [{
        x0: outer.x0 + insetM,
        x1: outer.x1 - insetM,
        z0: outer.z0 + insetM,
        z1: outer.z1 - insetM
    }];
    for (const h of (holes || [])) {
        if (!h || h.x1 <= h.x0 + 0.04 || h.z1 <= h.z0 + 0.04) continue;
        const next = [];
        for (const r of rects) {
            const ox0 = Math.max(r.x0, h.x0), ox1 = Math.min(r.x1, h.x1);
            const oz0 = Math.max(r.z0, h.z0), oz1 = Math.min(r.z1, h.z1);
            if (ox1 <= ox0 + 0.02 || oz1 <= oz0 + 0.02) { next.push(r); continue; }
            if (ox0 > r.x0 + 0.03) next.push({ x0: r.x0, x1: ox0, z0: r.z0, z1: r.z1 });
            if (r.x1 > ox1 + 0.03) next.push({ x0: ox1, x1: r.x1, z0: r.z0, z1: r.z1 });
            if (oz0 > r.z0 + 0.03) next.push({ x0: ox0, x1: ox1, z0: r.z0, z1: oz0 });
            if (r.z1 > oz1 + 0.03) next.push({ x0: ox0, x1: ox1, z0: oz1, z1: r.z1 });
        }
        rects = next;
    }
    return rects.map(r => ({
        x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1,
        w: r.x1 - r.x0, d: r.z1 - r.z0,
        cx: (r.x0 + r.x1) * 0.5, cz: (r.z0 + r.z1) * 0.5
    }));
}

/**
 * Build the 4 crisp exterior walls for a rectangular floor `bounds` with pre-declared doors & windows.
 */
function buildFloorExteriorWalls(bounds, { doors = [], windows = [], zoneId }) {
    const walls = [
        { key: 'z1', axis: 'x', fixed: bounds.z1, a: bounds.x0, b: bounds.x1, outSign: 1, openings: [] },
        { key: 'z0', axis: 'x', fixed: bounds.z0, a: bounds.x0, b: bounds.x1, outSign: -1, openings: [] },
        { key: 'x0', axis: 'z', fixed: bounds.x0, a: bounds.z0, b: bounds.z1, outSign: -1, openings: [] },
        { key: 'x1', axis: 'z', fixed: bounds.x1, a: bounds.z0, b: bounds.z1, outSign: 1, openings: [] }
    ];
    const byKey = new Map(walls.map(w => [w.key, w]));

    for (const d of doors) {
        const w = byKey.get(d.wall);
        if (!w) continue;
        w.openings.push({
            kind: 'door',
            uCenter: d.uCenter,
            width: d.width,
            yBottom: 0,
            yTop: d.yTop || 2.35,
            glass: false,
            isExterior: Boolean(d.isExterior),
            accessTag: d.accessTag,
            doorColor: d.doorColor || '#7c3f2a',
            label: d.label,
            shutterZone: zoneId
        });
    }
    for (const win of windows) {
        const w = byKey.get(win.wall);
        if (!w) continue;
        w.openings.push({
            kind: 'window',
            uCenter: win.uCenter,
            width: win.width,
            yBottom: 0.90,
            yTop: 2.35,
            glass: true,
            shutterZone: zoneId,
            shutterLabel: win.label || 'Window'
        });
    }
    for (const w of walls) {
        w.openings.sort((p, q) => p.uCenter - q.uCenter);
    }
    return walls;
}

/**
 * Build the enclosed stepped drywall panels under upper stairs (or full enclosure on 1F)
 * so the `Basement Door` always sits inside a real solid stairwell wall.
 */
function buildUnderStairPanels(upStair, baseStair) {
    if (!baseStair || !baseStair.door) return [];
    const panels = [];
    const innerH = HOUSE_FH - HOUSE_SLAB_UP;
    const wallX = baseStair.x0;
    const zStart = baseStair.door.uz;

    if (upStair) {
        // Extend stepped solid drywall ALL THE WAY from the Basement Door (`zStart`) to the
        // very bottom riser of the upper staircase (`upStair.zStart`) — ZERO gap into basement!
        const zEnd = Math.max(baseStair.holeZ1 + 0.04, upStair.zStart);
        const nSegs = 14;
        const segLen = (zEnd - zStart) / nSegs;
        const upRun = upStair.zStart - upStair.zEnd;
        for (let s = 0; s < nSegs; s++) {
            const sz0 = zStart + s * segLen;
            const sz1 = sz0 + segLen;
            const szMid = (sz0 + sz1) * 0.5;
            const frac = Math.max(0, Math.min(1, (upStair.zStart - szMid) / Math.max(0.5, upRun)));
            // Match each segment's top cleanly up into the upper stair riser/soffit (no peek-hole!)
            const hSeg = Math.max(0.28, Math.min(innerH, frac * HOUSE_FH + 0.04));
            panels.push({ ux: wallX, y0: HOUSE_YG, uz: szMid, sx: 0.14, sy: hSeg, sz: segLen + 0.03 });
        }
    } else {
        const zEnd = baseStair.holeZ1 + 0.04;
        panels.push({ ux: wallX, y0: HOUSE_YG, uz: (zStart + zEnd) * 0.5, sx: 0.14, sy: innerH, sz: (zEnd - zStart) + 0.06 });
        panels.push({ ux: baseStair.cx, y0: HOUSE_YG, uz: zEnd, sx: baseStair.w + 0.10, sy: innerH, sz: 0.14 });
    }
    return panels;
}

/**
 * Build the clean, deterministic modular underground Basement (`B1`) serving 1..8 rooms off
 * ONE single stacked Floor-1 Basement Stair & central underground hall.
 */
function buildModularBasementFloor(bp, basementList, baseStair) {
    const count = Math.min(bp.maxBasementRooms || 5, basementList.length);
    if (count <= 0) return null;

    const hw = bp.houseW * 0.5;
    const hd = bp.houseD * 0.5;
    const bounds = { x0: -hw, x1: hw, z0: -hd, z1: hd };
    const stairX0 = baseStair.x0;
    const hallX0 = stairX0 - 1.50;
    const bRearZ = baseStair.z0 - 1.50; // -4.0 m
    const bFrontZ = baseStair.z1 + 1.50; // +2.5 m

    const rooms = [];
    const intWalls = [];
    const branchHalls = [];

    const mkRoom = (entry, idx, { x0, x1, z0, z1, hallSide, door }) => {
        const rt = getRoomTypeSpec(entry.typeId) || getRoomTypeSpec('basement_storage');
        const vt = getRoomVariantSpec(rt.id, entry.variantId);
        return {
            uid: `b_${idx}_${rt.id}`,
            index: idx,
            typeId: rt.id,
            variantId: vt.id,
            name: rt.name,
            variantName: vt.name,
            category: 'basement',
            floorMat: 'concrete',
            color: rt.color,
            isOpenPlan: false,
            x0, x1, z0, z1,
            w: x1 - x0, d: z1 - z0,
            cx: (x0 + x1) * 0.5, cz: (z0 + z1) * 0.5,
            minW: vt.minW, minD: vt.minD, targetArea: vt.targetArea,
            hallSide,
            door: { ...door, width: BLUEPRINT_DOOR_W, label: `${rt.name} Door` },
            entryTarget: { x: (x0 + x1) * 0.5, z: (z0 + z1) * 0.5 },
            openings: []
        };
    };

    const items = basementList.slice(0, count);
    // Split rooms into West Wing (up to 3 in single strip, or up to 6 via T-branch hall on >=10m wide),
    // Rear-East Cap (4th room), and Front-East Cap (5th room).
    const useTBranch = count >= 6 && (hallX0 - (-hw)) >= 5.5;
    let rearCapItem = null, frontCapItem = null, westItems = [];
    if (count >= 4) {
        rearCapItem = items[count - 1];
        if (count >= 5) {
            frontCapItem = items[count - 2];
            westItems = items.slice(0, count - 2);
        } else {
            westItems = items.slice(0, count - 1);
        }
    } else {
        westItems = items.slice();
    }

    // 1. Rear-East Cap (`hallX0 .. hw, -hd .. bRearZ`)
    if (rearCapItem) {
        const rm = mkRoom(rearCapItem, rooms.length, {
            x0: hallX0, x1: hw, z0: -hd, z1: bRearZ, hallSide: 'z1',
            door: { wall: 'z1', ux: hallX0 + 1.15, uz: bRearZ, alongX: true }
        });
        rooms.push(rm);
        intWalls.push({
            axis: 'x', fixed: bRearZ, a: hallX0, b: hw,
            openings: [{ kind: 'door', uCenter: rm.door.ux, width: BLUEPRINT_DOOR_W, yBottom: 0, yTop: 2.20, label: rm.door.label, doorColor: '#9c7a54' }]
        });
    }

    // 2. Front-East Cap (`hallX0 .. hw, bFrontZ .. hd`)
    if (frontCapItem) {
        const rm = mkRoom(frontCapItem, rooms.length, {
            x0: hallX0, x1: hw, z0: bFrontZ, z1: hd, hallSide: 'z0',
            door: { wall: 'z0', ux: hallX0 + 1.15, uz: bFrontZ, alongX: true }
        });
        rooms.push(rm);
        intWalls.push({
            axis: 'x', fixed: bFrontZ, a: hallX0, b: hw,
            openings: [{ kind: 'door', uCenter: rm.door.ux, width: BLUEPRINT_DOOR_W, yBottom: 0, yTop: 2.20, label: rm.door.label, doorColor: '#9c7a54' }]
        });
    }

    // 3. West Wing Rooms
    const hallZ0 = rearCapItem ? bRearZ : -hd;
    const hallZ1 = frontCapItem ? bFrontZ : hd;

    if (useTBranch) {
        // Clean 1.50 m perpendicular T-branch corridor (`z = -1.5 .. 0.0`) feeding 2 rows of 3 rooms!
        const bhZ0 = -1.5, bhZ1 = 0.0;
        branchHalls.push({ x0: -hw, x1: hallX0, z0: bhZ0, z1: bhZ1 });
        const topN = Math.ceil(westItems.length / 2);
        const botN = westItems.length - topN;
        const westSpan = hallX0 - (-hw);

        // Rear row (`-hd .. bhZ0`), doors on `z = bhZ0`
        const topW = westSpan / topN;
        const topOps = [];
        for (let i = 0; i < topN; i++) {
            const rx0 = -hw + i * topW;
            const rx1 = i === topN - 1 ? hallX0 : (-hw + (i + 1) * topW);
            const doorUX = (rx0 + rx1) * 0.5;
            const rm = mkRoom(westItems[i], rooms.length, {
                x0: rx0, x1: rx1, z0: -hd, z1: bhZ0, hallSide: 'z1',
                door: { wall: 'z1', ux: doorUX, uz: bhZ0, alongX: true }
            });
            rooms.push(rm);
            topOps.push({ kind: 'door', uCenter: doorUX, width: BLUEPRINT_DOOR_W, yBottom: 0, yTop: 2.20, label: rm.door.label, doorColor: '#9c7a54' });
            if (i > 0) intWalls.push({ axis: 'z', fixed: rx0, a: -hd, b: bhZ0, openings: [] });
        }
        intWalls.push({ axis: 'x', fixed: bhZ0, a: -hw, b: hallX0, openings: topOps });
        intWalls.push({ axis: 'z', fixed: hallX0, a: -hd, b: bhZ0, openings: [] });

        // Front row (`bhZ1 .. hd`), doors on `z = bhZ1`
        const botW = westSpan / botN;
        const botOps = [];
        for (let i = 0; i < botN; i++) {
            const rx0 = -hw + i * botW;
            const rx1 = i === botN - 1 ? hallX0 : (-hw + (i + 1) * botW);
            const doorUX = (rx0 + rx1) * 0.5;
            const rm = mkRoom(westItems[topN + i], rooms.length, {
                x0: rx0, x1: rx1, z0: bhZ1, z1: hd, hallSide: 'z0',
                door: { wall: 'z0', ux: doorUX, uz: bhZ1, alongX: true }
            });
            rooms.push(rm);
            botOps.push({ kind: 'door', uCenter: doorUX, width: BLUEPRINT_DOOR_W, yBottom: 0, yTop: 2.20, label: rm.door.label, doorColor: '#9c7a54' });
            if (i > 0) intWalls.push({ axis: 'z', fixed: rx0, a: bhZ1, b: hd, openings: [] });
        }
        intWalls.push({ axis: 'x', fixed: bhZ1, a: -hw, b: hallX0, openings: botOps });
        intWalls.push({ axis: 'z', fixed: hallX0, a: bhZ1, b: hd, openings: [] });
    } else if (westItems.length) {
        // Single clean West strip (`-hw .. hallX0`) along Z with every door opening onto open central hall!
        const nW = westItems.length;
        const zSpan = (hd - (-hd)) / nW;
        const westOps = [];
        for (let i = 0; i < nW; i++) {
            const rz0 = -hd + i * zSpan;
            const rz1 = i === nW - 1 ? hd : (-hd + (i + 1) * zSpan);
            // Clamp door Z strictly into open central hall `[hallZ0 + 0.85 .. hallZ1 - 0.85]`!
            const safeMin = Math.max(rz0 + 0.85, hallZ0 + 0.85);
            const safeMax = Math.min(rz1 - 0.85, hallZ1 - 0.85);
            const doorUZ = safeMax >= safeMin
                ? Math.max(safeMin, Math.min(safeMax, (rz0 + rz1) * 0.5))
                : (rz0 + rz1) * 0.5;
            const rm = mkRoom(westItems[i], rooms.length, {
                x0: -hw, x1: hallX0, z0: rz0, z1: rz1, hallSide: 'x1',
                door: { wall: 'x1', ux: hallX0, uz: doorUZ, alongX: false }
            });
            rooms.push(rm);
            westOps.push({ kind: 'door', uCenter: doorUZ, width: BLUEPRINT_DOOR_W, yBottom: 0, yTop: 2.20, label: rm.door.label, doorColor: '#9c7a54' });
            if (i > 0) intWalls.push({ axis: 'x', fixed: rz0, a: -hw, b: hallX0, openings: [] });
        }
        intWalls.push({ axis: 'z', fixed: hallX0, a: -hd, b: hd, openings: westOps });
    }

    const extWalls = buildFloorExteriorWalls(bounds, { doors: [], windows: [], zoneId: 'house_b1' });
    const slabRects = subtractHolesFromRect(bounds, [], HOUSE_EXT_T + 0.01);

    return {
        level: -1,
        key: 'B1',
        label: `Basement • ${rooms.length} Room${rooms.length === 1 ? '' : 's'}`,
        bounds,
        hallway: { x0: hallX0, x1: stairX0, z0: hallZ0, z1: hallZ1 },
        branchHalls,
        rooms,
        extWalls,
        intWalls,
        slabRects,
        roofCaps: [],
        circRects: [{ x0: -hw, x1: hw, z0: -hd, z1: hd, w: bp.houseW, d: bp.houseD, cx: 0, cz: 0 }],
        underStairPanels: [],
        lights: [],
        furnitureBoxes: [],
        lumastat: null
    };
}

/**
 * Compile a hand-crafted `blueprint` + user `program` (`slotChoices` & `basementRooms`)
 * into the unified Single-Source-of-Truth architectural `plan` consumed by `walkabilitySim`,
 * `mindfulFurnisher`, `fixturePlacer`, `housePlanCanvas`, `residential.js`, and `customHouseBuilder.js`.
 */
export function compileHouseBlueprintPlan(program, { hasGarage = true } = {}) {
    const bp = getHouseBlueprint(program && program.blueprintId) || HOUSE_BLUEPRINTS[1];
    const hw = bp.houseW * 0.5;
    const hd = bp.houseD * 0.5;
    const basementList = (program && program.basementRooms) || [];
    const hasBasement = basementList.length > 0;
    const hasUpper = bp.floors >= 2;

    // Stacked East Stair Core centered cleanly inside interior clear span `[stairX0+0.07 .. hw-HOUSE_EXT_T]`
    const stairX0 = hw - BLUEPRINT_STAIR_W;
    const stairX1 = hw;
    const stairInnerX0 = stairX0 + 0.07;
    const stairInnerX1 = hw - HOUSE_EXT_T;
    const stairCX = (stairInnerX0 + stairInnerX1) * 0.5;
    const stairTreadW = Math.max(1.06, stairInnerX1 - stairInnerX0 - 0.02);

    const upperStair = (hasUpper && bp.upperStairZ) ? {
        x0: stairX0, x1: stairX1, cx: stairCX, w: BLUEPRINT_STAIR_W, treadW: stairTreadW,
        zStart: bp.upperStairZ[0], zEnd: bp.upperStairZ[1],
        z0: bp.upperStairZ[1], z1: bp.upperStairZ[0],
        holeZ0: bp.upperStairZ[1], holeZ1: bp.upperStairZ[0],
        midHoleZ1: bp.upperStairZ[0] - 0.55,
        openSide: 'x0', flushExterior: true
    } : null;

    const bZ0 = bp.basementStairZ[0], bZ1 = bp.basementStairZ[1];
    const basementStair = hasBasement ? {
        x0: stairX0, x1: stairX1, cx: stairCX, w: BLUEPRINT_STAIR_W, treadW: stairTreadW,
        z0: bZ0, z1: bZ1,
        holeZ0: bZ0 - 0.06, holeZ1: bZ1 + 0.08,
        flushExterior: true, stackedUnderUpper: hasUpper,
        door: {
            ux: stairCX, uz: bZ0 - 0.06, hallX: stairCX, hallZ: bZ0 - 0.85,
            alongX: true, width: Math.min(1.14, stairTreadW - 0.03), label: 'Basement Door'
        }
    } : null;

    const floorPlans = [];
    if (hasBasement) {
        const b1 = buildModularBasementFloor(bp, basementList, basementStair);
        if (b1) floorPlans.push(b1);
    }

    const choices = (program && program.slotChoices) || {};

    for (let fi = 0; fi < bp.floorsSpec.length; fi++) {
        const fs = bp.floorsSpec[fi];
        const isTop = fi === bp.floorsSpec.length - 1;
        const zoneId = fs.level === 0 ? 'house_f1' : fs.level === 1 ? 'house_f2' : 'house_f3';
        const rooms = [];
        const slotRoomMap = new Map();

        for (let si = 0; si < fs.slots.length; si++) {
            const sl = fs.slots[si];
            const picked = choices[sl.slotId] || { typeId: sl.defaultType, variantId: sl.defaultVariant };
            const validType = sl.allowedTypes.includes(picked.typeId) ? picked.typeId : sl.defaultType;
            const rt = getRoomTypeSpec(validType) || getRoomTypeSpec(sl.defaultType);
            const vt = getRoomVariantSpec(rt.id, picked.variantId);
            const rm = {
                uid: sl.slotId,
                slotId: sl.slotId,
                slotLabel: sl.label,
                index: si,
                typeId: rt.id,
                variantId: vt.id,
                name: rt.name,
                variantName: vt.name,
                category: rt.category,
                floorMat: rt.floorMat,
                color: rt.color,
                isOpenPlan: Boolean(sl.isOpenPlan),
                openEdges: sl.openEdges ? sl.openEdges.slice() : [],
                x0: sl.x0, x1: sl.x1, z0: sl.z0, z1: sl.z1,
                w: sl.x1 - sl.x0, d: sl.z1 - sl.z0,
                cx: (sl.x0 + sl.x1) * 0.5, cz: (sl.z0 + sl.z1) * 0.5,
                minW: vt.minW, minD: vt.minD, targetArea: vt.targetArea,
                hallSide: sl.hallSide,
                door: sl.door ? { ...sl.door, label: `${rt.name} Door` } : null,
                entryTarget: { x: (sl.x0 + sl.x1) * 0.5, z: (sl.z0 + sl.z1) * 0.5 },
                openings: []
            };
            rooms.push(rm);
            slotRoomMap.set(sl.slotId, rm);
        }

        // Exterior doors on Floor 1
        const extDoors = [];
        if (fs.level === 0) {
            extDoors.push({
                wall: 'z1', uCenter: bp.frontDoorUX, width: 1.44, yTop: 2.35,
                isExterior: true, accessTag: 'house_door', doorColor: '#7c3f2a', label: 'Front Door'
            });
            if (bp.backDoorUX != null) {
                extDoors.push({
                    wall: 'z0', uCenter: bp.backDoorUX, width: 1.44, yTop: 2.35,
                    isExterior: true, accessTag: 'house_door', doorColor: '#475569', label: 'Back Door'
                });
            }
            if (hasGarage && bp.garageDoorZ != null) {
                extDoors.push({
                    wall: 'x1', uCenter: bp.garageDoorZ, width: 1.15, yTop: 2.25,
                    isExterior: false, doorColor: '#64748b', label: 'Garage Interior Door'
                });
            }
        }
        const extWalls = buildFloorExteriorWalls(fs.bounds, { doors: extDoors, windows: fs.windows || [], zoneId });

        // Interior partition walls with exact pre-placed doors
        const intWalls = (fs.intWalls || []).map(iw => {
            const ops = [];
            if (iw.doorSlot) {
                const rm = slotRoomMap.get(iw.doorSlot);
                if (rm && rm.door) {
                    ops.push({
                        kind: 'door',
                        uCenter: iw.axis === 'x' ? rm.door.ux : rm.door.uz,
                        width: rm.door.width,
                        yBottom: 0,
                        yTop: 2.22,
                        label: rm.door.label,
                        doorColor: '#9c7a54'
                    });
                }
            }
            return { axis: iw.axis, fixed: iw.fixed, a: iw.a, b: iw.b, openings: ops };
        });

        // Pre-cut floor slab rectangles around stair cutouts (inset on upper floors -> zero z-fighting!)
        const holes = [];
        if (fs.level === 0 && hasBasement && basementStair) {
            holes.push({ x0: basementStair.x0 - 0.04, x1: basementStair.x1 + 0.04, z0: basementStair.holeZ0 - 0.04, z1: basementStair.holeZ1 + 0.04 });
        }
        if (fs.level > 0 && upperStair) {
            const hz1 = isTop ? (upperStair.holeZ1 + 0.06) : upperStair.midHoleZ1;
            holes.push({ x0: upperStair.x0 - 0.04, x1: upperStair.x1 + 0.04, z0: upperStair.holeZ0 - 0.04, z1: hz1 });
        }
        const slabRects = subtractHolesFromRect(fs.bounds, holes, fs.level === 0 ? 0 : (HOUSE_EXT_T + 0.01));

        // Roof caps: step-back terraces on lower floors + top floor ceiling/roof deck
        const roofCaps = [];
        if (fs.stepBackRoofCaps) {
            for (const rc of fs.stepBackRoofCaps) roofCaps.push({ ...rc });
        }
        if (isTop) {
            const b = fs.bounds;
            roofCaps.push({
                x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1,
                w: b.x1 - b.x0, d: b.z1 - b.z0,
                cx: (b.x0 + b.x1) * 0.5, cz: (b.z0 + b.z1) * 0.5,
                openEdges: []
            });
        }

        const names = rooms.map(r => r.name).filter((v, i, a) => a.indexOf(v) === i).slice(0, 3).join(', ');
        floorPlans.push({
            level: fs.level,
            key: fs.key,
            label: `Floor ${fs.level + 1} • ${names}`,
            bounds: fs.bounds,
            hallway: fs.hallway,
            branchHalls: [],
            rooms,
            extWalls,
            intWalls,
            slabRects,
            roofCaps,
            circRects: fs.circRects,
            underStairPanels: fs.level === 0 ? buildUnderStairPanels(upperStair, basementStair) : [],
            lights: [],
            furnitureBoxes: [],
            lumastat: null
        });
    }

    return {
        blueprintId: bp.id,
        blueprintName: bp.name,
        roofStyle: bp.roofStyle,
        usesSteppedRoof: bp.roofStyle === 'modern_parapet',
        houseW: bp.houseW,
        houseD: bp.houseD,
        floors: bp.floors,
        hasBasement,
        hasGarage,
        frontDoorUX: bp.frontDoorUX,
        backDoorUX: bp.backDoorUX,
        garageDoorZ: bp.garageDoorZ,
        upperStair,
        basementStair,
        stairCore: upperStair || basementStair,
        atriumVoid: null,
        floorPlans
    };
}
