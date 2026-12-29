/**
 * File: src/world/holodeck/courses/macroInfra/macroTrailScreening.js
 * Hall 1D Concept Lab — Island Macro-Infrastructure • Module 5: 32 km Trail Window-Edge Sightline Screening (1:1)
 *
 * True 1:1 walkable demonstration of how the 32 km Continuous Trail handles passing near one of the
 * cylinder's massive glass window panels so hikers aren't staring into a giant exposed window wall:
 *  - Zone A (South, z = +21 → +4): Unscreened flat lawn straight to the 15 m cylinder glass window (the problem)
 *  - Zone B (North, z = +4 → -21): 3-Layer Natural Landscape Screen (Sculpted Foothill Berm + Dense Staggered
 *    Evergreen/Broadleaf Tree Belt + Understory Shrubs) that completely hides the glass window at eye level
 *  - Curated Scenic Window Alcove (z = -10.6..-5.4): Optional 3-step timber overlook deck tucked into a
 *    bend of the berm so walkers who WANT to view the giant cylinder window can step in intentionally!
 */

import { createHolodeckBuilder } from '../../holodeckBuilder.js';
import { openMacroReviewPanel } from './macroReviewHelper.js';

const MODULE5_LEGEND = [
    { color: '#38bdf8', label: 'Giant Cylinder Glass Window Wall (West Edge)' },
    { color: '#64748b', label: 'Too-Close Overwalk City Wall (East Edge)' },
    { color: '#e5ded0', label: 'Limestone Pedestrian Promenade (4.4 m)' },
    { color: '#cbd5e1', label: 'Dedicated Bike / Hover-Cruiser Ribbon (4.4 m)' },
    { color: '#15803d', label: 'Layer 1: Stepped Sculpted Earth Berm (0 → 2.75 m)' },
    { color: '#22c55e', label: 'Layer 2: Staggered Shrubs, Broadleaf & Evergreen Screen' },
    { color: '#b48a60', label: 'Layer 3: Optional Curated Scenic Window Alcove' }
];

export function buildMacroTrailScreeningStage(api) {
    const H = createHolodeckBuilder();
    H.addHolodeckFloor(96, -3.2, '#020617', '#0f172a');

    // =========================================================================
    // GIANT CYLINDER GLASS WINDOW WALL ON WEST EDGE (`x = -12.00`, `15 m` tall!)
    // =========================================================================
    H.addGlass(-12.05, -2.50, 0.0, 0.14, 15.0, 44.0, true, '#38bdf8');
    // Structural steel/aluminum cylinder window mullions & transoms so scale reads immediately
    for (let mz = -18; mz <= 18; mz += 6) {
        H.addBox(-12.18, -2.50, mz, 0.34, 15.0, 0.32, '#334155', false);
    }
    for (const my of [0.0, 4.2, 8.4, 12.4]) {
        H.addBox(-12.18, my, 0.0, 0.30, 0.24, 44.0, '#475569', false);
    }
    // Deep-space exterior backdrop stars beyond the glass (`x = -21`)
    for (const [sy, sz] of [[3.2, 14], [7.4, 9], [1.8, 1], [9.6, -4], [5.5, -9], [8.2, -16], [4.0, 17]]) {
        H.addBox(-20.5, sy, sz, 0.18, 0.18, 0.18, '#e0f2fe', false, { emissive: '#bae6fd', emissiveIntensity: 1.8 });
    }

    // =========================================================================
    // STRICTLY DISJOINT 1:1 GREENWAY GROUND STRIPS (`z ∈ [-22, +22]`, `y = -0.24..0.00`)
    // =========================================================================
    H.addBox(-7.075, -0.24, 0.0, 9.75, 0.24, 44.0, '#16a34a', true); // West Lawn (`-11.95..-2.20`)
    H.addBox(0.00, -0.24, 0.0, 4.40, 0.24, 44.0, '#e5ded0', true);   // Limestone Stroll Trail (`-2.20..+2.20`)
    H.addBox(3.60, -0.24, 0.0, 2.80, 0.24, 44.0, '#15803d', true);   // Shaded Tree Median (`+2.20..+5.00`)
    H.addBox(7.20, -0.24, 0.0, 4.40, 0.24, 44.0, '#cbd5e1', true);   // Bike / Cruiser Ribbon (`+5.00..+9.40`)
    H.addBox(13.90, -0.24, 0.0, 9.00, 0.24, 44.0, '#16a34a', true);  // East Buffer Lawn (`+9.40..+18.40`)

    // =========================================================================
    // TOO-CLOSE OVERWALK CITY EDGE ON EAST SIDE (`x = +18.20`, `z ∈ [-22, +22]`)
    // Shows why BOTH sides of the walkway get layered natural screening when a city sits close!
    // =========================================================================
    H.addBox(18.20, 0.00, 0.0, 1.60, 5.00, 44.0, '#64748b', true);
    for (let cz = -17; cz <= 17; cz += 6.8) {
        H.addBox(18.40, 5.00, cz, 2.20, 4.60, 5.20, '#cbd5e1', false);
        H.addGlass(17.28, 5.80, cz, 0.08, 2.80, 4.20, false, '#bae6fd');
    }

    // Cyan edge strips on Bike Ribbon + East Median trees & warm path lanterns
    H.addBox(5.15, 0.008, 0.0, 0.10, 0.012, 43.0, '#22d3ee', false, { emissive: '#06b6d4', emissiveIntensity: 0.7 });
    H.addBox(9.25, 0.008, 0.0, 0.10, 0.012, 43.0, '#22d3ee', false, { emissive: '#06b6d4', emissiveIntensity: 0.7 });
    for (let tz = -17; tz <= 17; tz += 6.8) {
        H.addCyl(3.60, 0.0, tz, 0.18, 2.8, '#5c4028', true);
        H.addCyl(3.60, 2.65, tz, 1.55, 1.8, '#22c55e', false);
        H.addCyl(-1.95, 0.0, tz, 0.08, 2.6, '#334155', false);
        H.addBox(-1.95, 2.62, tz, 0.24, 0.20, 0.24, '#fde68a', false, { emissive: '#fbbf24', emissiveIntensity: 1.4 });
    }

    // =========================================================================
    // ZONE A (SOUTH, z = +4.0..+21.5): UNSCREENED RAW EDGES (WINDOW LEFT + CLOSE CITY RIGHT!)
    // =========================================================================
    H.addGuardrailPath([[-11.55, 0.00, 21.5], [-11.55, 0.00, 4.0]], 0.00, 1.02, true);
    H.addSign(0.0, 4.25, 12.5, 8.2, 0.92, 0, 1, 'ZONE A • UNSCREENED TRAIL EDGES', 'GIANT WINDOW (LEFT) + CLOSE CITY WALL (RIGHT) BREAK IMMERSION', '#f87171');
    H.addSign(-7.2, 2.45, 12.5, 5.4, 0.80, 1, 0, 'RAW CYLINDER WINDOW WALL', 'FEELS INDUSTRIAL & BREAKS PARK IMMERSION', '#f87171');
    H.addSign(14.5, 2.45, 12.5, 5.6, 0.80, -1, 0, 'TOO-CLOSE CITY TERRACE', 'UNSCREENED URBAN EDGE LOOMS OVER TRAIL', '#f87171');

    // =========================================================================
    // ZONE B (NORTH, z = -21.5..+4.0): 3-LAYER NATURAL LANDSCAPE SCREENING
    // Split cleanly around the Curated Window Alcove (`z ∈ [-10.6, -5.4]`)
    // =========================================================================
    const bermSections = [
        { z0: -5.4, z1: 4.0 },     // South Screened Berm (`cz = -0.7, d = 9.4`)
        { z0: -21.5, z1: -10.6 }   // North Screened Berm (`cz = -16.05, d = 10.9`)
    ];
    for (const sec of bermSections) {
        const cz = (sec.z0 + sec.z1) * 0.5;
        const d = sec.z1 - sec.z0;
        // Limestone garden border curb along trail edge (`x = -3.85`)
        H.addBox(-3.85, 0.00, cz, 0.36, 0.48, d, '#94a3b8', true);
        // Layer 1: 3-tier sculpted foothill earth berm rising smoothly (`0.0 → 2.75 m`)
        H.addBox(-7.95, 0.00, cz, 7.80, 0.90, d, '#15803d', false);
        H.addBox(-8.80, 0.90, cz, 6.10, 0.95, d, '#166534', false);
        H.addBox(-9.75, 1.85, cz, 4.20, 0.90, d, '#14532d', false);
        // Solid low collider keeping player from clipping into the berm slope
        H.addCollider(-11.85, -4.05, 0.0, 3.0, sec.z0, sec.z1);

        // Layer 2: Staggered 3-depth botanical screen (ZERO straight sightline gaps to the glass!)
        for (let bz = sec.z0 + 1.3; bz <= sec.z1 - 1.1; bz += 2.6) {
            // Front understory flowering/evergreen shrubs (`x = -4.9`, height `0.9 → 2.7 m`)
            H.addCyl(-4.90, 0.90, bz, 1.15, 1.75, '#22c55e', false, {}, 12);
            // Mid broadleaf trees (`x = -7.0`, trunks `1.85 → 4.6`, lush canopies `4.1 → 7.0 m`)
            H.addCyl(-7.05, 1.85, bz + 0.55, 0.22, 2.75, '#5c4028', false, {}, 10);
            H.addCyl(-7.05, 4.10, bz + 0.55, 1.95, 2.80, '#16a34a', false, {}, 12);
            // Back tall evergreen screen (`x = -9.6`, canopies `3.6 → 10.6 m` masking upper window!)
            H.addCyl(-9.60, 2.75, bz - 0.45, 0.26, 4.20, '#4a321f', false, {}, 10);
            H.addCyl(-9.60, 3.80, bz - 0.45, 2.15, 3.20, '#15803d', false, {}, 12);
            H.addCyl(-9.60, 6.60, bz - 0.45, 1.85, 3.80, '#14532d', false, {}, 12);
        }
    }

    // =========================================================================
    // LAYER 3: CURATED SCENIC WINDOW ALCOVE (`z ∈ [-10.6, -5.4]`, OPTIONAL VIEW!)
    // =========================================================================
    // 3 smooth cedar steps rising West (`x = -2.20 → -4.00`, `0.18 m` rise × `0.60 m` run -> `y = 0.54 m`)
    for (let s = 0; s < 3; s++) {
        const topY = (s + 1) * 0.18;
        const sx = -2.50 - s * 0.60;
        H.addBox(sx, 0.00, -8.00, 0.60, topY, 3.60, '#b48a60', true);
    }
    // Raised Cedar Window Overlook Deck (`x = -11.40..-4.00`, `z = -10.20..-5.80`, `y = 0.30..0.54 m`)
    H.addBox(-7.70, 0.30, -8.00, 7.40, 0.24, 4.40, '#b48a60', true);
    // Flanking timber privacy pergola posts framing the optional window alcove
    for (const pz of [-9.95, -6.05]) {
        H.addBox(-4.20, 0.54, pz, 0.24, 2.85, 0.24, '#5c4028', true);
        H.addBox(-10.80, 0.54, pz, 0.24, 2.85, 0.24, '#5c4028', false);
        H.addBox(-7.50, 3.39, pz, 6.90, 0.20, 0.26, '#5c4028', false);
    }
    // Cedar overlook bench + unified seamless glass balustrade along deck edges
    H.addBox(-8.20, 0.54, -9.45, 2.60, 0.46, 0.62, '#92400e', true);
    H.addGuardrailPath([
        [-4.04, 0.54, -9.85], [-4.04, 0.54, -10.16], [-11.36, 0.54, -10.16],
        [-11.36, 0.54, -5.84], [-4.04, 0.54, -5.84], [-4.04, 0.54, -6.15]
    ], 0.54, 1.02, true);
    H.addSign(-4.20, 3.85, -8.00, 4.6, 0.72, 1, 0, 'CURATED WINDOW ALCOVE', 'OPTIONAL FRAMED VIEWPOINT • STEP UP TO LOOK OUT', '#38bdf8');

    // =========================================================================
    // EAST-SIDE 3-LAYER NATURAL SCREEN IN ZONE B (`z ∈ [-21.5, +4.0]`)
    // Screens a too-close city edge on the RIGHT side identically to the window edge on the LEFT!
    // =========================================================================
    const eCz = -8.75;
    const eD = 25.5;
    H.addBox(9.85, 0.00, eCz, 0.36, 0.48, eD, '#94a3b8', true);
    H.addBox(13.70, 0.00, eCz, 7.40, 0.90, eD, '#15803d', false);
    H.addBox(14.50, 0.90, eCz, 5.80, 0.95, eD, '#166534', false);
    H.addBox(15.40, 1.85, eCz, 4.00, 0.90, eD, '#14532d', false);
    H.addCollider(10.05, 17.40, 0.0, 3.0, -21.5, 4.0);
    for (let bz = -20.2; bz <= 2.9; bz += 2.6) {
        H.addCyl(10.90, 0.90, bz, 1.15, 1.75, '#22c55e', false, {}, 12);
        H.addCyl(13.05, 1.85, bz + 0.55, 0.22, 2.75, '#5c4028', false, {}, 10);
        H.addCyl(13.05, 4.10, bz + 0.55, 1.95, 2.80, '#16a34a', false, {}, 12);
        H.addCyl(15.60, 2.75, bz - 0.45, 0.26, 4.20, '#4a321f', false, {}, 10);
        H.addCyl(15.60, 3.80, bz - 0.45, 2.15, 3.20, '#15803d', false, {}, 12);
        H.addCyl(15.60, 6.60, bz - 0.45, 1.85, 3.80, '#14532d', false, {}, 12);
    }

    // Zone B Header Sign
    H.addSign(0.0, 4.25, 2.6, 8.6, 0.92, 0, 1, 'ZONE B • DUAL-SIDE 3-LAYER NATURAL SCREEN', 'HIDES WINDOW (LEFT) & TOO-CLOSE CITY EDGE (RIGHT) • ALCOVE AHEAD', '#34d399');

    // Lighting
    H.addPointLight(0, 9.5, 13, 0xfef3c7, 1.8, 34);
    H.addPointLight(0, 9.5, 0, 0xe0f2fe, 2.0, 36);
    H.addPointLight(0, 9.5, -13, 0xfef3c7, 1.8, 34);
    H.addPointLight(-7.8, 4.8, -8.0, 0xbae6fd, 1.5, 20);

    H.addPortal(0.00, 0.00, -19.00, 'MODULE 6 • RIVER-WINDOW RULE', '#22d3ee');
    H.addTrigger('macro_m5_next', 0.00, -19.00, 1.4, 1.4, () => api.nextStage(), true, -0.5, 2.6);

    const openReview = () => openMacroReviewPanel(api, {
        title: 'Module 5 Review • 32 km Trail Dual-Side Sightline Screening',
        subtitle: '1:1 Walkable Prototype — Hiding both giant cylinder windows AND too-close city edges naturally',
        legend: MODULE5_LEGEND,
        vantages: [
            { label: 'Zone A: Unscreened Window (Left)', x: 0.0, y: 0.00, z: 14.0, yaw: -0.65, pitch: 0.04, featured: true },
            { label: 'Zone A: Unscreened Close City (Right)', x: 7.2, y: 0.00, z: 14.0, yaw: 0.85, pitch: 0.04 },
            { label: 'Zone B: Dual-Side Screened Trail', x: 2.0, y: 0.00, z: -1.0, yaw: 0.0, pitch: 0.02 },
            { label: 'Curated Scenic Window Alcove', x: -8.5, y: 0.54, z: -8.0, yaw: -Math.PI / 2, pitch: 0.06 },
            { label: 'North Trail -> Module 6 Portal', x: 0.0, y: 0.00, z: -14.5, yaw: 0.0, pitch: -0.02 }
        ],
        tabs: [
            {
                label: 'Dual-Side 3-Layer Screen',
                heading: 'Hiding Both the Cylinder Window (Left) & Too-Close Cities (Right)',
                accent: '#34d399',
                summary: 'Whenever the 32 km trail passes close to a cylinder glass wall OR skirts tightly past a city edge, applying the same 7.5 m layered earth berm + staggered 3-depth tree screen on BOTH sides keeps the entire walkway feeling like a secluded forest park.',
                cards: [
                    { title: 'Layer 1: Stepped Earth Berm (0 → 2.75 m)', badge: 'Blocks Ground & Eye-Level Glass', accent: '#15803d', body: 'Raises the terrain organically right past 1.70 m human eye height so you never see the industrial metal window sill or space drop-off.' },
                    { title: 'Layer 2: Staggered 3-Depth Canopy', badge: 'Masks Upper 3 → 11 m Glass', accent: '#22c55e', body: 'Shrubs in front, broadleaf trees mid-slope, and tall dense evergreens at the ridge eliminate straight sightline gaps up to 10+ m.' },
                    { title: 'Layer 3: Curated Window Alcoves', badge: 'Turns Eyesore into Feature', accent: '#38bdf8', body: 'Every few km, a quiet timber spur lets curious hikers step off the main trail for a dramatic, intentionally framed space-window vista.' }
                ],
                pros: [
                    'Walking the main trail feels 100% like a natural valley forest park—even 10 m away from deep space.',
                    'Needs only ~8–10 m of lateral setback inside the 180 m wide Greenway Park corridor.',
                    'Curated alcoves preserve the awe of living in an O’Neill Cylinder on demand instead of forcing it nonstop.'
                ],
                tradeoffs: [
                    'Evergreen species must be kept dense year-round (mixed conifers + broadleaf) so winter leaf drop does not expose the glass.'
                ]
            }
        ]
    });

    return {
        ...H,
        skyColor: 0x061020,
        ambientColor: 0xdbeafe,
        ambientIntensity: 0.72,
        spawn: { x: 0.0, y: 0.00, z: 18.5, yaw: 0.0, pitch: -0.04 },
        actionLabel: 'Review Screening & Vantages [E]',
        onStageAction: openReview,
        objective: 'Walk North from Zone A (raw exposed window on your left) into Zone B (3-layer berm & canopy screen), step into the Curated Window Alcove on the left, then enter Module 6.',
        openingDialogue: [
            {
                speaker: 'Concept Lab • Island Macro-Infrastructure — Module 5: Trail Window Screening',
                text: 'Start in Zone A and glance left at the giant exposed cylinder window, then walk straight ahead into Zone B to feel how a sculpted earth berm + staggered multi-tier trees erase the window—with an optional Curated Overlook Alcove ahead on your left.'
            }
        ]
    };
}
