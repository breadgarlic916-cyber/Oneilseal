/**
 * File: src/world/cityHall/masterArchitect/roomCatalog.js
 * Master Architect — Residential Room Types, Object-Layout Variants & Plot Setback Envelope Rules
 *
 * Variants define distinct physical footprints, furniture objects, and spatial layouts
 * (NOT color palettes). Each variant specifies `minW`, `minD`, and `targetArea` used by
 * the recursive architectural floor-plan solver (`recursiveHousePlanner.js`).
 */

import { RESIDENTIAL_GARAGE_W, RESIDENTIAL_GARAGE_D } from './plotPlanner.js';

export const MAX_HOUSE_FLOORS = 3;

export const PLOT_PADDING_RULES = {
    SIDE_PAD: 0.90,       // Side-yard setback on each side (~1.80 m clear gap between neighbors, matching default houses!)
    FRONT_SETBACK: 10.6,  // Default front-yard setback for planar blocks (overridden by lot's exact neighborhood setback!)
    REAR_PAD: 3.5,        // Backyard buffer from rear of parcel
    MIN_HOUSE_W: 8.0,     // Exact 1.0 m grid integer matching standard 13.83 m lots (`8.0 + 3.7 garage = 11.7 m`)
    MIN_HOUSE_D: 13.0,    // Exact 1.0 m grid integer matching default neighborhood house depth
    MAX_HOUSE_W: 26.0,
    MAX_HOUSE_D: 24.0
};

/**
 * Compute the exact buildable house footprint envelope inside residential plot `lot`
 * respecting side, front (matched to neighboring houses on the block!), and rear yard padding.
 * Snapped to exact 1.0 m integers so half-extents align cleanly on the 0.50 m structural grid.
 */
export function computePlotEnvelope(lot) {
    const parcelW = lot && lot.parcelW ? lot.parcelW : 15.6;
    const parcelD = lot && lot.parcelDepth ? lot.parcelDepth : 32.0;
    const gW = lot && lot.gW ? lot.gW : RESIDENTIAL_GARAGE_W;
    const gD = lot && lot.gD ? lot.gD : RESIDENTIAL_GARAGE_D;
    const frontSetback = (lot && lot.frontSetback != null)
        ? lot.frontSetback
        : PLOT_PADDING_RULES.FRONT_SETBACK;

    const rawW = parcelW - PLOT_PADDING_RULES.SIDE_PAD * 2 - gW;
    const rawD = parcelD - frontSetback - PLOT_PADDING_RULES.REAR_PAD;

    const maxHouseW = Math.max(
        PLOT_PADDING_RULES.MIN_HOUSE_W,
        Math.min(PLOT_PADDING_RULES.MAX_HOUSE_W, Math.floor(rawW + 1e-6))
    );
    const maxHouseD = Math.max(
        PLOT_PADDING_RULES.MIN_HOUSE_D,
        Math.min(PLOT_PADDING_RULES.MAX_HOUSE_D, Math.floor(rawD + 1e-6))
    );

    return {
        parcelW,
        parcelD,
        garageW: gW,
        garageD: gD,
        sidePad: PLOT_PADDING_RULES.SIDE_PAD,
        frontSetback,
        rearPad: PLOT_PADDING_RULES.REAR_PAD,
        minHouseW: Math.min(PLOT_PADDING_RULES.MIN_HOUSE_W, maxHouseW),
        minHouseD: Math.min(PLOT_PADDING_RULES.MIN_HOUSE_D, maxHouseD),
        maxHouseW,
        maxHouseD,
        maxFootprintArea: maxHouseW * maxHouseD
    };
}

/**
 * Canonical Residential Room & Object-Layout Variant Catalog.
 */
export const ROOM_CATALOG = [
    // ======================== ABOVE-GROUND ROOMS (FLOORS 1–3) ========================
    // Proportions calibrated to match & glow-up the default 2-story house standard (`house.js`)!
    {
        id: 'living',
        name: 'Living Room',
        category: 'above',
        preferredFloor: 1,
        floorMat: 'wood',
        color: '#38bdf8',
        variants: [
            {
                id: 'cozy_lounge',
                name: 'Cozy Lounge',
                minW: 4.4,
                minD: 4.6,
                targetArea: 24.0,
                objectsDesc: 'Sofa, coffee table, wall media stand & corner plant'
            },
            {
                id: 'grand_hearth',
                name: 'Grand Hearth & Sectional',
                minW: 5.0,
                minD: 5.4,
                targetArea: 32.0,
                objectsDesc: 'L-sectional sofa, stone fireplace hearth, dual armchairs & large rug'
            },
            {
                id: 'bay_sunroom',
                name: 'Sunlit Bay Lounge',
                minW: 4.8,
                minD: 4.8,
                targetArea: 26.0,
                objectsDesc: 'Window-facing reading pair, sideboard credenza & twin indoor palms'
            }
        ]
    },
    {
        id: 'kitchen',
        name: 'Kitchen & Dining',
        category: 'above',
        preferredFloor: 1,
        floorMat: 'tile',
        color: '#f59e0b',
        variants: [
            {
                id: 'galley',
                name: 'Compact Galley',
                minW: 4.0,
                minD: 4.2,
                targetArea: 20.0,
                objectsDesc: 'Single counter bank, appliances & 4-seat compact dinette'
            },
            {
                id: 'island_chef',
                name: "Chef's Island Kitchen",
                minW: 4.6,
                minD: 4.8,
                targetArea: 26.0,
                objectsDesc: 'L-shaped counter run, central granite island with barstools & fridge bank'
            },
            {
                id: 'banquet_hall',
                name: 'Kitchen & Formal Banquet',
                minW: 5.2,
                minD: 5.4,
                targetArea: 32.0,
                objectsDesc: 'Full culinary wall, 8-seat formal banquet dining table & buffet sideboard'
            }
        ]
    },
    {
        id: 'bedroom',
        name: 'Bedroom',
        category: 'above',
        preferredFloor: 'upper',
        floorMat: 'wood',
        color: '#818cf8',
        variants: [
            {
                id: 'standard',
                name: 'Standard Bedroom',
                minW: 3.8,
                minD: 4.2,
                targetArea: 19.0,
                objectsDesc: 'Queen bed, nightstand, wardrobe dresser & woven rug'
            },
            {
                id: 'master_suite',
                name: 'Master Suite',
                minW: 4.4,
                minD: 4.8,
                targetArea: 25.0,
                objectsDesc: 'King bed, dual nightstands, lounge loveseat, dresser & walk-in wardrobe'
            },
            {
                id: 'twin_study',
                name: 'Twin / Study Bedroom',
                minW: 4.2,
                minD: 4.4,
                targetArea: 21.0,
                objectsDesc: 'Dual single beds, twin study desks & corner bookcase'
            }
        ]
    },
    {
        id: 'bathroom',
        name: 'Bathroom',
        category: 'above',
        preferredFloor: 'any',
        floorMat: 'tile',
        color: '#2dd4bf',
        variants: [
            {
                id: 'powder_room',
                name: 'Powder Room (Half Bath)',
                minW: 2.4,
                minD: 2.4,
                targetArea: 6.5,
                objectsDesc: 'Vanity sink cabinet, wall mirror & toilet'
            },
            {
                id: 'full_bath',
                name: 'Full Bathroom',
                minW: 3.0,
                minD: 2.9,
                targetArea: 10.5,
                objectsDesc: 'Bathtub/shower alcove, vanity sink, toilet & linen cabinet'
            },
            {
                id: 'spa_suite',
                name: 'Spa Master Bath',
                minW: 4.0,
                minD: 3.6,
                targetArea: 16.0,
                objectsDesc: 'Freestanding soaking tub, glass walk-in shower, double vanity & bench'
            }
        ]
    },
    {
        id: 'study',
        name: 'Study / Office',
        category: 'above',
        preferredFloor: 'any',
        floorMat: 'wood',
        color: '#a78bfa',
        variants: [
            {
                id: 'compact_office',
                name: 'Compact Office',
                minW: 3.0,
                minD: 3.2,
                targetArea: 11.0,
                objectsDesc: 'Executive desk, chair, bookshelf & floor plant'
            },
            {
                id: 'library_study',
                name: 'Library Study',
                minW: 4.4,
                minD: 4.2,
                targetArea: 20.0,
                objectsDesc: 'Wall-to-wall floor-to-ceiling bookcases, central reading desk & armchair'
            }
        ]
    },

    // ======================== BASEMENT ROOMS (UNDERGROUND LEVEL B1) ========================
    {
        id: 'basement_rec',
        name: 'Basement Rec Room',
        category: 'basement',
        preferredFloor: 'basement',
        floorMat: 'wood',
        color: '#34d399',
        variants: [
            {
                id: 'media_lounge',
                name: 'Media Lounge',
                minW: 3.4,
                minD: 3.4,
                targetArea: 14.0,
                objectsDesc: 'Wide theater screen, deep sofa, coffee table & area rug'
            },
            {
                id: 'game_hall',
                name: 'Billiards & Bar Hall',
                minW: 4.6,
                minD: 4.2,
                targetArea: 22.0,
                objectsDesc: 'Central game/billiards table, basement bar counter & lounge bench'
            }
        ]
    },
    {
        id: 'basement_utility',
        name: 'Basement Utility',
        category: 'basement',
        preferredFloor: 'basement',
        floorMat: 'concrete',
        color: '#94a3b8',
        variants: [
            {
                id: 'standard_mech',
                name: 'Mechanical Room',
                minW: 2.5,
                minD: 2.4,
                targetArea: 7.0,
                objectsDesc: 'Water heater tank, HVAC unit & breaker cabinet'
            },
            {
                id: 'full_plant',
                name: 'Full Utility Plant',
                minW: 3.6,
                minD: 3.2,
                targetArea: 13.0,
                objectsDesc: 'Dual thermal tanks, air handler, service workbench & tool locker'
            }
        ]
    },
    {
        id: 'basement_laundry',
        name: 'Basement Laundry',
        category: 'basement',
        preferredFloor: 'basement',
        floorMat: 'tile',
        color: '#67e8f9',
        variants: [
            {
                id: 'compact_laundry',
                name: 'Compact Laundry',
                minW: 2.5,
                minD: 2.4,
                targetArea: 7.0,
                objectsDesc: 'Washer & dryer pair + wall supply shelf'
            },
            {
                id: 'folding_suite',
                name: 'Laundry & Folding Suite',
                minW: 3.6,
                minD: 3.2,
                targetArea: 12.5,
                objectsDesc: 'Washer/dryer bank, central folding table, utility sink & wall cabinets'
            }
        ]
    },
    {
        id: 'basement_storage',
        name: 'Basement Storage',
        category: 'basement',
        preferredFloor: 'basement',
        floorMat: 'concrete',
        color: '#fbbf24',
        variants: [
            {
                id: 'rack_bay',
                name: 'Storage Bay',
                minW: 2.5,
                minD: 2.4,
                targetArea: 7.5,
                objectsDesc: 'Heavy-duty steel rack shelves & stacked supply crates'
            },
            {
                id: 'archive_vault',
                name: 'Double-Aisle Vault',
                minW: 3.8,
                minD: 3.4,
                targetArea: 14.5,
                objectsDesc: 'Opposing steel shelf aisles, central sorting bench & secure cabinets'
            }
        ]
    },
    {
        id: 'basement_gym',
        name: 'Basement Gym',
        category: 'basement',
        preferredFloor: 'basement',
        floorMat: 'concrete',
        color: '#f472b6',
        variants: [
            {
                id: 'cardio_corner',
                name: 'Cardio & Mat Studio',
                minW: 3.2,
                minD: 3.0,
                targetArea: 11.0,
                objectsDesc: 'Treadmill deck, floor exercise mat & dumbbell rack'
            },
            {
                id: 'full_gym',
                name: 'Full Strength Gym',
                minW: 4.4,
                minD: 3.8,
                targetArea: 19.0,
                objectsDesc: 'Power squat rack, weight bench, treadmill & wall mirror'
            }
        ]
    },
    {
        id: 'basement_workshop',
        name: 'Basement Workshop',
        category: 'basement',
        preferredFloor: 'basement',
        floorMat: 'concrete',
        color: '#fb923c',
        variants: [
            {
                id: 'bench_bay',
                name: 'Workbench Bay',
                minW: 3.2,
                minD: 3.0,
                targetArea: 11.0,
                objectsDesc: 'Heavy timber workbench, pegboard wall & rolling tool chest'
            },
            {
                id: 'maker_shop',
                name: 'Maker Fabrication Shop',
                minW: 4.4,
                minD: 3.8,
                targetArea: 19.0,
                objectsDesc: 'Perimeter workbenches, central assembly island & parts cabinetry'
            }
        ]
    }
];

export function getRoomTypeSpec(typeId) {
    return ROOM_CATALOG.find(r => r.id === typeId) || null;
}

export function getRoomVariantSpec(typeId, variantId) {
    const rt = getRoomTypeSpec(typeId);
    if (!rt) return null;
    return rt.variants.find(v => v.id === variantId) || rt.variants[0];
}

/**
 * Default sensible starter program when opening a plot for the first time.
 */
export function createDefaultHouseProgram(floors = 2) {
    const clampedF = Math.max(1, Math.min(MAX_HOUSE_FLOORS, floors));
    const rooms = [
        { typeId: 'living', variantId: 'cozy_lounge' },
        { typeId: 'kitchen', variantId: 'galley' },
        { typeId: 'bathroom', variantId: 'full_bath' },
        { typeId: 'bedroom', variantId: 'standard' }
    ];
    if (clampedF >= 2) {
        rooms.push({ typeId: 'bedroom', variantId: 'standard' });
    }
    rooms.push(
        { typeId: 'basement_rec', variantId: 'media_lounge' },
        { typeId: 'basement_utility', variantId: 'standard_mech' }
    );
    return { floors: clampedF, rooms };
}
