/**
 * File: src/world/holodeck/courses/macroInfra/macroTerrainSightlines.js
 * Hall 1D Concept Lab — Island Macro-Infrastructure • Module 7: Inter-City Terrain & Sightline Breaks
 *
 * Four 1:500 (`8.40 m = 4.19 km` window-to-window × `11.60 m = 5.8 km` city-to-city valley) tables
 * under a `4.50 m` Elevated Bird's-Eye Observation Deck showing how to prevent neighboring cities on
 * the same ruler-straight 32 km cylinder island from seeing each other—while strictly respecting
 * flat continuous river elevation (`y = 0`) AND preserving the 28% Food-Secure Balanced farmland budget:
 *   1. Staggered Interlocking Valley Spurs (S-Bend River Gap — Recommended)
 *   2. River-Gorge Saddle & Terraced Orchard Hills (Slopes Double as Orchards/Pasture!)
 *   3. Multi-Band Woodland Shelterbelts (Zero-Earthwork Flat Mechanized Farmland)
 *   4. Diagonal City Stagger + Rolling Moraine Spine (Offset Horizon Basins)
 */

import { createHolodeckBuilder } from '../../holodeckBuilder.js';
import { addElevatedOverlookDeck, openMacroReviewPanel } from './macroReviewHelper.js';

const MODULE7_LEGEND = [
    { color: '#e5ded0', label: 'Neighboring Cities (City A South ↔ City B North)' },
    { color: '#0284c7', label: 'Continuous Flat-Grade River (Strictly y = 0, Never Dammed!)' },
    { color: '#14532d', label: 'Forested Sightline Ridges / Interlocking Spurs (40–55 m)' },
    { color: '#22c55e', label: 'Woodland Shelterbelts & 32 km Trail Corridor' },
    { color: '#ca8a04', label: 'Flat Prime Staple Grain Fields (Food-Secure Budget)' },
    { color: '#84cc16', label: 'Terraced Hillside Orchards, Vineyards & Pasture' },
    { color: '#94a3b8', label: 'Highway + Maglev (Curves Gently Around Spurs)' }
];

function addRibbonZ(H, cx, ty, cz, pts, width, height, color, opts = {}) {
    for (let i = 0; i < pts.length - 1; i++) {
        const [x0, z0] = pts[i];
        const [x1, z1] = pts[i + 1];
        const len = Math.hypot(x1 - x0, z1 - z0) + 0.05;
        const m = H.addBox(cx + (x0 + x1) * 0.5, ty, cz + (z0 + z1) * 0.5, width, height, len, color, false, opts);
        m.rotation.y = Math.atan2(x1 - x0, z1 - z0);
    }
}

/**
 * Sculpt a smooth terraced natural ridge/hill mound (`3` stepped contour layers + forest crown).
 */
function addTerracedRidge(H, cx, ty, cz, w, d, maxH, isOrchardSlope = false) {
    const h1 = maxH * 0.34, h2 = maxH * 0.33, h3 = maxH * 0.33;
    H.addBox(cx, ty, cz, w, h1, d, isOrchardSlope ? '#84cc16' : '#15803d', false);
    H.addBox(cx, ty + h1, cz, w * 0.76, h2, d * 0.74, isOrchardSlope ? '#65a30d' : '#166534', false);
    H.addBox(cx, ty + h1 + h2, cz, w * 0.50, h3, d * 0.48, '#14532d', false);
    // Scattered hilltop forest canopy tufts so ridge reads organically as wooded foothills
    for (let tx = -w * 0.22; tx <= w * 0.22 + 0.01; tx += Math.max(0.55, w * 0.22)) {
        H.addCyl(cx + tx, ty + maxH, cz, 0.24, 0.14, '#166534', false, {}, 8);
    }
}

function addValleyTableBase(H, cx, cz, title, subtitle, accent, signDirZ, buildValleyFn) {
    const w = 8.40;
    const d = 11.60;
    H.addBox(cx, 0.00, cz, w - 0.5, 0.76, d - 0.5, '#1e293b', true);
    H.addBox(cx, 0.76, cz, w + 0.25, 0.08, d + 0.25, '#334155', true);
    H.addBox(cx, 0.84, cz, w, 0.06, d, '#166534', false);
    for (const sx of [-1, 1]) {
        H.addGlass(cx + sx * (w * 0.5 + 0.09), 0.90, cz, 0.16, 0.26, d, false, '#38bdf8');
    }
    const ty = 0.90;
    buildValleyFn(cx, ty, cz);
    H.addSign(cx, 2.25, cz - signDirZ * (d * 0.5 + 0.30), 8.2, 0.95, 0, signDirZ, title, subtitle, accent);
}

function addCityEndcap(H, cx, ty, cz, offX, offZ) {
    H.addCyl(cx + offX, ty + 0.02, cz + offZ, 1.32, 0.14, '#e5ded0', false, {}, 24);
    H.addCyl(cx + offX, ty + 0.16, cz + offZ, 0.62, 0.18, '#cbd5e1', false, {}, 16);
}

export function buildMacroTerrainSightlinesStage(api) {
    const H = createHolodeckBuilder();
    H.addHolodeckFloor(92, -0.28, '#070e1a', '#1e293b');
    H.addBox(0, -0.24, 0, 44.0, 0.24, 38.0, '#0f172a', true);

    // =========================================================================
    // NORTH ROW (`z = -8.80`, signs on North outer lip facing South `+Z`)
    // =========================================================================

    // ---- 1. STAGGERED INTERLOCKING VALLEY SPURS (`x = -8.20, z = -8.80`) — RECOMMENDED ----
    addValleyTableBase(
        H, -8.20, -8.80,
        '1. INTERLOCKING VALLEY SPURS (RECOMMENDED)',
        'OVERLAPPING 50 m RIDGES BLOCK SIGHTLINE • S-BEND RIVER STAYS FLAT AT y = 0',
        '#34d399', 1,
        (cx, ty, cz) => {
            addCityEndcap(H, cx, ty, cz, -0.35, 4.35);
            addCityEndcap(H, cx, ty, cz, 0.35, -4.35);
            // River winds smoothly in an S-bend at EXACT low elevation (`y = ty + 0.015`) between overlapping spurs!
            const sRiver = [[-0.4, 5.6], [0.9, 3.2], [1.65, 1.3], [0.0, 0.0], [-1.65, -1.3], [-0.9, -3.2], [0.4, -5.6]];
            addRibbonZ(H, cx, ty + 0.015, cz, sRiver, 0.40, 0.03, '#0284c7', { emissive: '#0ea5e9', emissiveIntensity: 0.75 });
            // West Spur (`z = +1.35`) projecting from West window past center + East Spur (`z = -1.35`) from East window!
            addTerracedRidge(H, cx - 1.55, ty + 0.02, cz + 1.35, 4.80, 1.75, 0.62, false);
            addTerracedRidge(H, cx + 1.55, ty + 0.02, cz - 1.35, 4.80, 1.75, 0.62, false);
            // Prime flat grain farmland thriving untouched on the wide sunlit valley aprons!
            for (const [fx, fz, fw, fd, col] of [
                [-2.60, -2.65, 2.40, 2.60, '#ca8a04'], [2.60, 2.65, 2.40, 2.60, '#ca8a04'],
                [2.65, -3.65, 2.20, 1.90, '#84cc16'], [-2.65, 3.65, 2.20, 1.90, '#84cc16']
            ]) {
                H.addBox(cx + fx, ty + 0.015, cz + fz, fw, 0.04, fd, col, false);
            }
            // Highway curves gracefully through the S-bend pass
            addRibbonZ(H, cx, ty + 0.02, cz, [[-1.6, 5.6], [1.9, 2.8], [2.4, 1.3], [0.6, 0.0], [-2.4, -1.3], [-1.9, -2.8], [1.6, -5.6]], 0.16, 0.025, '#94a3b8');
        }
    );

    // ---- 2. RIVER-GORGE SADDLE & TERRACED ORCHARD HILLS (`x = +8.20, z = -8.80`) ----
    addValleyTableBase(
        H, 8.20, -8.80,
        '2. RIVER-GORGE SADDLE & ORCHARD HILLS',
        'HILLS FLANK CARVED RIVER GORGE • SUNNY SLOPES DOUBLE AS 28% FOOD ORCHARDS',
        '#84cc16', 1,
        (cx, ty, cz) => {
            addCityEndcap(H, cx, ty, cz, 0.0, 4.35);
            addCityEndcap(H, cx, ty, cz, 0.0, -4.35);
            // River passes gently curved through the low carved central gorge (`y = 0`)
            const gorgeRiv = [[0.2, 5.6], [-0.4, 2.4], [0.35, 0.0], [-0.45, -2.4], [0.2, -5.6]];
            addRibbonZ(H, cx, ty + 0.015, cz, gorgeRiv, 0.40, 0.03, '#0284c7', { emissive: '#0ea5e9', emissiveIntensity: 0.75 });
            // Two broad terraced orchard hills (`#84cc16` flanks + wooded tops) pinching cleanly around the river gorge
            addTerracedRidge(H, cx - 2.20, ty + 0.02, cz + 0.35, 3.55, 2.65, 0.56, true);
            addTerracedRidge(H, cx + 2.25, ty + 0.02, cz - 0.35, 3.55, 2.65, 0.56, true);
            // Tall forested riparian grove bridging the river curve sightline at low gorge floor
            for (const [gx, gz] of [[-0.25, 0.9], [0.15, 0.0], [-0.15, -0.9]]) {
                H.addCyl(cx + gx, ty + 0.04, cz + gz, 0.38, 0.32, '#15803d', false, {}, 10);
            }
            // Flat staple grain fields filling both wide basins north & south of the hills
            for (const [fx, fz, fw, fd] of [[-2.5, 3.4, 2.6, 2.2], [2.5, 3.4, 2.6, 2.2], [-2.5, -3.4, 2.6, 2.2], [2.5, -3.4, 2.6, 2.2]]) {
                H.addBox(cx + fx, ty + 0.015, cz + fz, fw, 0.04, fd, '#ca8a04', false);
            }
        }
    );

    // =========================================================================
    // SOUTH ROW (`z = +8.80`, signs on South outer lip facing North `-Z`)
    // =========================================================================

    // ---- 3. MULTI-BAND WOODLAND SHELTERBELTS (`x = -8.20, z = +8.80`) ----
    addValleyTableBase(
        H, -8.20, 8.80,
        '3. WOODLAND SHELTERBELTS (ZERO-HILL FLAT FARMS)',
        'STAGGERED 30 m FOREST WINDBREAKS SCREEN VIEW • MAX FLAT GRAIN FARMLAND',
        '#22c55e', -1,
        (cx, ty, cz) => {
            addCityEndcap(H, cx, ty, cz, 0.0, 4.35);
            addCityEndcap(H, cx, ty, cz, 0.0, -4.35);
            // Sweeping 100% flat mechanized grain fields across entire valley!
            for (const fz of [-2.05, 0.0, 2.05]) {
                H.addBox(cx - 2.15, ty + 0.015, cz + fz, 3.50, 0.04, 1.55, '#ca8a04', false);
                H.addBox(cx + 2.15, ty + 0.015, cz + fz, 3.50, 0.04, 1.55, '#eab308', false);
            }
            // Flat river straight down valley center
            addRibbonZ(H, cx, ty + 0.02, cz, [[0.0, 5.6], [0.25, 1.5], [-0.25, -1.5], [0.0, -5.6]], 0.40, 0.03, '#0284c7', { emissive: '#0ea5e9', emissiveIntensity: 0.75 });
            // 3 Dense Staggered Tall Woodland Shelterbelts (`25–35 m` tall forest curtains!) cutting across the valley
            for (const sz of [-2.95, -1.00, 1.00, 2.95]) {
                H.addBox(cx - 2.15, ty + 0.06, cz + sz, 3.70, 0.34, 0.38, '#14532d', false);
                H.addBox(cx + 2.15, ty + 0.06, cz + sz, 3.70, 0.34, 0.38, '#14532d', false);
                // Riparian canopy framing river banks without obstructing water
                for (const rx of [-0.42, 0.42]) {
                    H.addCyl(cx + rx, ty + 0.06, cz + sz, 0.24, 0.38, '#15803d', false, {}, 8);
                }
            }
        }
    );

    // ---- 4. DIAGONAL CITY STAGGER + ROLLING MORAINE (`x = +8.20, z = +8.80`) ----
    addValleyTableBase(
        H, 8.20, 8.80,
        '4. DIAGONAL CITY STAGGER + ROLLING MORAINE',
        'OFFSET WEST/EAST CITIES + DIAGONAL FORESTED BLUFF • HUGE FARM BASINS',
        '#38bdf8', -1,
        (cx, ty, cz) => {
            // City A sits West (`-1.95, +4.2`), City B sits East (`+1.95, -4.2`) — NOT even facing each other!
            addCityEndcap(H, cx, ty, cz, -1.95, 4.15);
            addCityEndcap(H, cx, ty, cz, 1.95, -4.15);
            // River meanders diagonally right along the forested central moraine valley at flat `y = 0`!
            const diagRiv = [[1.4, 5.6], [0.6, 2.2], [0.0, 0.0], [-0.6, -2.2], [-1.4, -5.6]];
            addRibbonZ(H, cx, ty + 0.015, cz, diagRiv, 0.40, 0.03, '#0284c7', { emissive: '#0ea5e9', emissiveIntensity: 0.75 });
            // Diagonal rolling wooded moraine ridge separating the two cities cleanly across the valley
            for (const [rx, rz] of [[-1.20, 0.65], [0.0, 0.0], [1.20, -0.65]]) {
                addTerracedRidge(H, cx + rx, ty + 0.02, cz + rz, 2.10, 1.55, 0.46, false);
            }
            // Two massive uninterrupted diagonal farm basins (SW-to-NW & SE-to-NE!)
            H.addBox(cx - 2.35, ty + 0.015, cz - 2.85, 3.10, 0.04, 4.20, '#ca8a04', false);
            H.addBox(cx + 2.35, ty + 0.015, cz + 2.85, 3.10, 0.04, 4.20, '#84cc16', false);
        }
    );

    // =========================================================================
    // ELEVATED E-W BIRD'S-EYE OBSERVATION DECK (`y = 4.50 m`) DOWN CENTER PROMENADE
    // =========================================================================
    addElevatedOverlookDeck(H, {
        mode: 'ew_west_stair',
        x0: -11.50, x1: 11.50,
        z0: -1.30, z1: 1.30,
        yTop: 4.50,
        stairCenter: 0.0,
        stairW: 1.80,
        piers: [
            [-11.2, -1.05], [-11.2, 1.05],
            [0.0, -1.05], [0.0, 1.05],
            [11.2, -1.05], [11.2, 1.05]
        ],
        signLabel: 'COMPARE 4 SIGHTLINE SOLUTIONS • [E] REVIEW & CITY SIZE MATH'
    });

    // Lighting
    H.addPointLight(-8.2, 8.4, 0, 0xe0f2fe, 1.9, 36);
    H.addPointLight(8.2, 8.4, 0, 0xfef3c7, 1.9, 36);
    H.addPointLight(0, 8.2, -8, 0xd1fae5, 1.5, 30);
    H.addPointLight(0, 8.2, 8, 0xd1fae5, 1.5, 30);

    H.addPortal(18.5, 0.00, 0.0, 'FINISH INFRA CONCEPT • EXIT POD', '#facc15');
    H.addTrigger('macro_m7_finish', 18.5, 0.0, 1.4, 1.4, () => api.completeCourse(), true, -0.5, 2.6);

    const openReview = () => openMacroReviewPanel(api, {
        title: 'Module 7 Review • Inter-City Sightline Terrain, Farm Impact & 4-City Size Math',
        subtitle: 'Blocking city-to-city sightlines on a straight 32 km strip while keeping river elevation flat & food secure',
        legend: MODULE7_LEGEND,
        vantages: [
            { label: 'Bird’s-Eye: Compare All 4', x: -9.5, y: 4.50, z: 0.0, yaw: Math.PI / 2, pitch: -0.36, featured: true },
            { label: '1. Interlocking Spurs (NW)', x: -8.2, y: 4.50, z: -0.9, yaw: 0.0, pitch: -0.62 },
            { label: '2. Orchard Gorge Hills (NE)', x: 8.2, y: 4.50, z: -0.9, yaw: 0.0, pitch: -0.62 },
            { label: '3. Woodland Shelterbelts (SW)', x: -8.2, y: 4.50, z: 0.9, yaw: Math.PI, pitch: -0.62 },
            { label: '4. Diagonal Stagger (SE)', x: 8.2, y: 4.50, z: 0.9, yaw: Math.PI, pitch: -0.62 },
            { label: 'Ground Floor: Finish Portal', x: 12.0, y: 0.00, z: 0.0, yaw: Math.PI / 2, pitch: -0.05 }
        ],
        tabs: [
            {
                label: '4-City + Food-Secure Size Math',
                heading: 'How Big Are 4 Cities Under the Food-Secure Balanced Mix vs. Current Cities?',
                accent: '#34d399',
                summary: 'Good news: in our Food-Secure Balanced mix (28% farms + 44% wild forests/hills + 5% infra + 9.3% river/trail/hwy), cities KEEP our full 13.7% (18.4 km²) share—AND inter-city wooded hills live INSIDE the 44% wild forest/ecological buffer (and orchard slopes even count toward the 28% food budget!). So 4 cities do NOT shrink at all—they DOUBLE in area compared to now!',
                metrics: [
                    { k: 'Current (8 Cities)', v: '2.0–2.3 km² (1.6–1.7 km ⌀)', color: '#94a3b8' },
                    { k: '4 Cities @ 13.7% (Food-Secure)', v: '4.60 km² (2.42 km ⌀ • 2×!)', color: '#34d399' },
                    { k: 'Even If Cut to 10%', v: '3.35 km² (2.07 km ⌀ • 1.5×)', color: '#38bdf8' },
                    { k: 'Break-Even With Now', v: '6.8% Urban (9.2 km² total)', color: '#f59e0b' }
                ],
                barsTitle: 'City Area Comparison Per City (km²) vs. Current 8-City Baseline',
                bars: [
                    { label: '4 Cities @ Food-Secure 13.7% (Recommended)', value: '4.60 km² each (+100% larger!)', pct: 100, color: '#34d399' },
                    { label: '4 Cities @ Tighter 10.0% Urban Share', value: '3.35 km² each (+46% larger)', pct: 73, color: '#38bdf8' },
                    { label: '4 Cities @ Ultra-Green 8.0% Urban Share', value: '2.68 km² each (+17% larger)', pct: 58, color: '#84cc16' },
                    { label: 'Current 8-City Baseline (Today)', value: '2.30 km² each (1.0× baseline)', pct: 50, color: '#94a3b8' }
                ],
                pros: [
                    'Going from 8 cities to 4 cities gives you 2× larger cities EVEN WITH the full 28% Food-Secure farm budget AND 44% wild forests/hills!',
                    'Inter-city wooded ridges belong inside the 44% ecological forest buffer, so they cost ZERO city space and ZERO farmland.'
                ],
                tradeoffs: [
                    'Only if you deliberately wanted extra wilderness (>50%) would you trim cities toward 10%—and even then, 4 cities are still ~1.5× larger than today.'
                ]
            },
            {
                label: 'All 4 Sightline Solutions',
                heading: 'Comparing 4 Ways to Hide Neighboring Cities Without Damming the River',
                accent: '#38bdf8',
                summary: 'Because a cylinder strip is ruler-straight along its 32 km axis (zero Earth horizon drop!), you need a ~30–50 m visual break between cities spaced 6–7 km apart while keeping the river flowing downhill at y = 0:',
                cards: [
                    { title: '1. Interlocking Valley Spurs (Rec.)', badge: '100% Block • Best Realism', accent: '#34d399', body: 'Two offset forested foothill spurs project from opposite windows while the river curves through an S-bend gap at flat y = 0. Zero straight sightline, zero river damming, prime flat grain fields on both aprons.' },
                    { title: '2. Orchard Gorge Hills', badge: 'Zero Farm Loss', accent: '#84cc16', body: 'Broad rounded hills flanking a carved river gorge. Sunny lower slopes host terraced orchards, vineyards & pastures—directly serving the 28% Food-Secure mix!' },
                    { title: '3. Woodland Shelterbelts', badge: 'Max Flat Grain Farms', accent: '#22c55e', body: 'Zero-earthwork solution: 3–4 staggered dense 30 m tall forest windbreaks across flat farmland. Boosts crop microclimate and needs zero hill grading (tallest towers may peek slightly).' },
                    { title: '4. Diagonal City Stagger', badge: 'Huge Farm Basins', accent: '#38bdf8', body: 'Staggers cities West/East across a diagonal wooded moraine & river corridor so cities do not even face each other, leaving two giant uninterrupted farm basins.' }
                ]
            },
            {
                label: '1. Interlocking Spurs',
                heading: 'Solution 1 — Staggered Interlocking Valley Spurs (S-Bend River Pass)',
                accent: '#34d399',
                summary: 'Borrowed directly from natural river valleys: overlapping hillside spurs extend from opposite sides of the 4.19 km valley so the river winds calmly at y = 0 in an S-bend through the gap—completely sealing off the sightline even down the river channel.',
                pros: [
                    '100% sightline occlusion from city edges, highways, AND the river itself.',
                    'Respects river elevation completely—zero dams, tunnels, or awkward uphill water.',
                    'Counts cleanly inside our 44% wild forest/ecological buffer while keeping prime valley floors flat for mechanized grain farming.'
                ],
                tradeoffs: [
                    'Highway & 32 km trail curve gently around the spur toes (actually makes driving & walking much more scenic!).'
                ]
            },
            {
                label: '2. Orchard Gorge Hills',
                heading: 'Solution 2 — River-Gorge Saddle & Terraced Orchard Hills',
                accent: '#84cc16',
                summary: 'Turns the visual barrier itself into productive agricultural land: broad 45 m hills flanking a low carved river gorge, planted with terraced orchards, vineyards, and sheep pastures on their lower slopes and forest crowns on top.',
                pros: [
                    'Turns "lost hill space" directly into the 5% Orchard & Pasture slice of our 28% Food-Secure budget!',
                    'Frees even more flat river bottomland for staple grain production.'
                ],
                tradeoffs: [
                    'Requires a curved riparian forest grove inside the gorge floor so you cannot peek straight through the river cut.'
                ]
            },
            {
                label: '3. Woodland Shelterbelts',
                heading: 'Solution 3 — Multi-Band Tall Woodland Shelterbelts (No Hills)',
                accent: '#22c55e',
                summary: 'Replaces earthwork hills with 3–4 dense staggered curtains of 25–35 m tall timber & evergreen shelterbelts crossing flat valley farmland.',
                pros: [
                    'Preserves 100% flat terrain for easy mechanized grain harvesting and straight roads.',
                    'Windbreak shelterbelts reduce soil erosion and boost crop yield while serving as wildlife corridors.'
                ],
                tradeoffs: [
                    'Blocks ground-level views cleanly, though tall skyscrapers (>35 m) can still peek slightly over tree canopies.'
                ]
            },
            {
                label: '4. Diagonal Stagger',
                heading: 'Solution 4 — Diagonal City Stagger + Rolling Moraine',
                accent: '#38bdf8',
                summary: 'Combines city placement with low 30 m rolling terrain: placing City A West and City B East with a gentle diagonal wooded moraine down the center breaks direct visual alignment completely.',
                pros: [
                    'Requires lower hills (~30 m instead of 50 m) because cities are not lined up head-on.',
                    'Opens up two huge, uninterrupted diagonal farm basins with clean river irrigation.'
                ],
                tradeoffs: [
                    'Works best with 4 cities alternating West/East down the 32 km island.'
                ]
            }
        ]
    });

    return {
        ...H,
        skyColor: 0x081120,
        ambientColor: 0xdbeafe,
        ambientIntensity: 0.70,
        spawn: { x: -20.6, y: 0.00, z: 0.0, yaw: Math.PI / 2, pitch: -0.06 },
        actionLabel: 'Review Terrain, Farms & Size Math [E]',
        onStageAction: openReview,
        objective: 'Climb the center Overlook Deck to inspect 4 river-safe inter-city sightline solutions & their farm impact, or press [E] for the 4-City + Food-Secure size comparison math.',
        openingDialogue: [
            {
                speaker: 'Concept Lab • Island Macro-Infrastructure — Module 7: Inter-City Terrain',
                text: 'Compare 4 river-safe ways to hide neighboring cities on a straight 32 km strip—Interlocking Spurs, Terraced Orchard Hills, Woodland Shelterbelts, and Diagonal Stagger—and press [E] to see why 4 cities under the Food-Secure mix are actually 2× LARGER than our current cities.'
            }
        ]
    };
}
