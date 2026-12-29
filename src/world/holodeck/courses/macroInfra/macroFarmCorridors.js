/**
 * File: src/world/holodeck/courses/macroInfra/macroFarmCorridors.js
 * Hall 1D Concept Lab — Island Macro-Infrastructure • Module 4: Self-Sustaining Land Mix & Food-Security Buffer
 *
 * Three true 1:1000 full-island (`32 m × 4.2 m` = 134 km²) land-use mix scenarios—all preserving
 * our ~13.7% (18.4 km²) city space, meandering river, 32 km trail, and highway+maglev—comparing
 * how much farmland, greenhouse capacity, fallow crop buffer, utility infra, and ecological
 * wilderness/wetlands we actually need to keep a closed habitat stable and guarantee everyone eats.
 */

import { createHolodeckBuilder } from '../../holodeckBuilder.js';
import { addElevatedOverlookDeck, openMacroReviewPanel } from './macroReviewHelper.js';

const MODULE4_LEGEND = [
    { color: '#e5ded0', label: 'Cities (Fixed 13.7% / 18.4 km²)' },
    { color: '#ca8a04', label: 'Staple Grain & Open Crop Belts' },
    { color: '#84cc16', label: 'Orchards, Pasture & Pollinator Fields' },
    { color: '#67e8f9', label: 'Controlled Hydroponic Glass Greenhouses' },
    { color: '#a16207', label: 'Fallow Rotation & Food-Security Reserve' },
    { color: '#166534', label: 'Wild Forests, Wetlands & O₂/Water Buffer' },
    { color: '#f59e0b', label: 'DCs, Silos, Compost & Water/Power Infra' },
    { color: '#0284c7', label: 'River & Irrigation Reservoirs (3.3%)' },
    { color: '#22c55e', label: '32 km Continuous Trail (4.0%)' }
];

function addRibbonCurve(H, ty, cz, lenX, ptsFn, width, height, color, opts = {}) {
    const segs = 34;
    const dx = lenX / segs;
    for (let i = 0; i < segs; i++) {
        const x0 = -lenX * 0.5 + i * dx;
        const x1 = x0 + dx;
        const z0 = ptsFn(x0);
        const z1 = ptsFn(x1);
        const m = H.addBox((x0 + x1) * 0.5, ty, cz + (z0 + z1) * 0.5, Math.hypot(dx, z1 - z0) + 0.04, height, width, color, false, opts);
        m.rotation.y = -Math.atan2(z1 - z0, dx);
    }
}

function addScenarioIslandBase(H, cz, title, subtitle, accent, signDirZ, buildScenarioFn) {
    const lenX = 32.0;
    const widthZ = 4.20;
    H.addBox(0, 0.00, cz, lenX - 0.6, 0.76, widthZ - 0.4, '#1e293b', true);
    H.addBox(0, 0.76, cz, lenX + 0.3, 0.08, widthZ + 0.3, '#334155', true);
    H.addBox(0, 0.84, cz, lenX, 0.06, widthZ, '#166534', false);
    for (const sz of [-1, 1]) {
        H.addGlass(0, 0.90, cz + sz * (widthZ * 0.5 + 0.08), lenX, 0.20, 0.12, false, '#38bdf8');
    }
    const ty = 0.90;

    // Permanent baseline: River (3.3%), 32 km Trail (4.0%), Highway + Maglev (2.0%), 4 Cities (13.7% = 18.4 km²)
    const riverFn = (x) => Math.sin(x * 0.24 + 0.25) * 0.82;
    const trailFn = (x) => -Math.sin(x * 0.21 - 0.45) * 1.15;
    const hwyFn = (x) => -1.58 + Math.sin(x * 0.16) * 0.14;

    addRibbonCurve(H, ty + 0.006, cz, 31.8, riverFn, 0.16, 0.02, '#0284c7', { emissive: '#0ea5e9', emissiveIntensity: 0.7 });
    addRibbonCurve(H, ty + 0.015, cz, 31.8, trailFn, 0.18, 0.022, '#22c55e', { emissive: '#16a34a', emissiveIntensity: 0.3 });
    addRibbonCurve(H, ty + 0.038, cz, 31.8, trailFn, 0.05, 0.012, '#f8fafc');
    addRibbonCurve(H, ty + 0.012, cz, 31.2, hwyFn, 0.10, 0.02, '#94a3b8');
    addRibbonCurve(H, ty + 0.032, cz, 31.2, (x) => hwyFn(x) - 0.12, 0.045, 0.025, '#38bdf8', { emissive: '#0284c7', emissiveIntensity: 0.6 });

    // Constant 4 consolidated cities (total 18.4 km² = 13.7%) across all 3 scenarios for apples-to-apples comparison!
    for (const [cx, oz] of [[-11.8, -0.55], [-3.8, 0.50], [4.0, -0.55], [11.8, 0.50]]) {
        H.addBox(cx, ty + 0.02, cz + oz, 2.70, 0.15, 1.70, '#e5ded0', false);
        H.addBox(cx, ty + 0.17, cz + oz, 1.35, 0.15, 0.80, '#cbd5e1', false);
    }

    buildScenarioFn(ty);
    // Place crisp twin signs on West & East wings (`x = ±8.2`, `w = 11.2` -> `x ∈ [±2.6, ±13.8]`),
    // completely clear of the central `x ∈ [-1.3, +1.3]` Overlook Catwalk and its support beams!
    for (const sx of [-1, 1]) {
        H.addSign(sx * 8.2, 2.15, cz - signDirZ * (widthZ * 0.5 + 0.28), 11.2, 0.95, 0, signDirZ, title, subtitle, accent);
    }
}

export function buildMacroFarmCorridorsStage(api) {
    const H = createHolodeckBuilder();
    H.addHolodeckFloor(84, -0.28, '#070e1a', '#1e293b');
    H.addBox(0, -0.24, 0, 44.0, 0.24, 32.0, '#0f172a', true);

    // =========================================================================
    // TABLE 1 (NORTH, z = -9.60): SCENARIO A — LEAN HIGH-TECH MINIMUM (15% FARMS)
    // =========================================================================
    addScenarioIslandBase(
        H, -9.60,
        'A. LEAN HIGH-TECH MINIMUM — 15% FARMS • 58% WILDERNESS (~1.1× FOOD MARGIN)',
        '10% OPEN CROPS + 5% HYDROPONIC DOMES • THIN RESERVE IF POWER OR CROPS FAIL',
        '#f87171', 1,
        (ty) => {
            // Small scattered open fields (10%) + concentrated glass hydroponics (5%) + 2 DCs (4%)
            for (const [fx, fz, fw, fd, col] of [
                [-8.0, 1.20, 3.2, 1.10, '#ca8a04'], [0.0, -1.15, 3.4, 1.10, '#84cc16'],
                [8.0, 1.20, 3.2, 1.10, '#ca8a04']
            ]) {
                H.addBox(fx, ty + 0.015, -9.60 + fz, fw, 0.04, fd, col, false);
            }
            // Concentrated glowing hydroponic glass blocks (tech-dependent food supply)
            for (const [gx, gz] of [[-7.6, -1.10], [0.2, 1.25], [8.2, -1.10]]) {
                H.addGlass(gx, ty + 0.02, -9.60 + gz, 1.80, 0.14, 0.95, false, '#67e8f9');
            }
            for (const ix of [-6.0, 6.2]) {
                H.addBox(ix, ty + 0.02, -9.60 - 1.55, 0.70, 0.12, 0.42, '#f59e0b', false);
            }
        }
    );

    // =========================================================================
    // TABLE 2 (CENTER, z = 0.00): SCENARIO B — FOOD-SECURE BALANCED (28% FARMS — RECOMMENDED!)
    // =========================================================================
    addScenarioIslandBase(
        H, 0.00,
        'B. FOOD-SECURE BALANCED — 28% FARMS + FALLOW BUFFER • 44% WILD (~2.2× SURPLUS)',
        '18% CROPS • 5% ORCHARDS • 3% HYDROPONICS • 2% FALLOW RESERVE • 5% CLOSED-LOOP INFRA',
        '#34d399', -1,
        (ty) => {
            // Generous multi-crop open belts (18%) + orchards/pasture (5%) + fallow soil rotation (2%)
            const belts = [
                [-14.4, 1.10, 2.2, 1.35, '#ca8a04'], [-7.9, 1.15, 3.8, 1.25, '#ca8a04'],
                [-7.8, -1.10, 3.6, 1.20, '#84cc16'], [0.1, -1.15, 4.2, 1.25, '#ca8a04'],
                [0.2, 1.18, 3.8, 1.20, '#a16207'],   // Fallow & soil-rest rotation reserve!
                [7.9, 1.15, 3.8, 1.25, '#84cc16'],   [7.9, -1.15, 3.6, 1.20, '#ca8a04'],
                [14.4, -1.10, 2.2, 1.35, '#84cc16']
            ];
            for (const [fx, fz, fw, fd, col] of belts) {
                H.addBox(fx, ty + 0.015, fz, fw, 0.04, fd, col, false);
                H.addBox(fx, ty + 0.056, fz, fw - 0.14, 0.012, 0.04, '#78350f', false);
            }
            // Year-round Hydroponic Greenhouses (3%) right beside cities for fresh produce
            for (const [gx, gz] of [[-9.9, -0.55], [2.1, -0.55], [9.9, 0.50]]) {
                H.addGlass(gx, ty + 0.02, gz, 0.95, 0.14, 0.90, false, '#67e8f9');
            }
            // Closed-loop Infrastructure (5%: Regional DCs, Grain Silos, Compost/Water Plant, Solar, Reservoirs)
            for (const [ix, iz, iw, id] of [[-5.8, -1.55, 0.78, 0.44], [6.0, -1.55, 0.78, 0.44], [-14.2, -1.35, 1.10, 0.58], [14.2, 1.30, 1.10, 0.58]]) {
                H.addBox(ix, ty + 0.02, iz, iw, 0.12, id, '#f59e0b', false);
            }
            // Central Ecological Wetland & Irrigation Reservoir fed by the river
            H.addCyl(0.1, ty + 0.012, -0.05, 0.58, 0.028, '#0284c7', false, { emissive: '#0ea5e9', emissiveIntensity: 0.7 }, 24);
        }
    );

    // =========================================================================
    // TABLE 3 (SOUTH, z = +9.60): SCENARIO C — MAX BREADBASKET EXPORT (42% FARMS)
    // =========================================================================
    addScenarioIslandBase(
        H, 9.60,
        'C. EXPORT BREADBASKET — 42% FARMS • 29% WILDERNESS (~3.5× SURPLUS)',
        'FEEDS 2–3 SISTER ISLANDS • LOW ECOLOGICAL FOREST BUFFER (SPECIALIZED ISLAND ONLY)',
        '#f59e0b', -1,
        (ty) => {
            // Sweeping wall-to-wall agricultural patchwork covering 42% of the landstrip
            const belts = [
                [-14.4, 0.85, 2.4, 1.95, '#ca8a04'], [-14.4, -1.25, 2.4, 1.15, '#84cc16'],
                [-7.8, 1.05, 4.4, 1.55, '#ca8a04'],  [-7.8, -1.05, 4.4, 1.55, '#eab308'],
                [0.1, 1.05, 4.6, 1.55, '#84cc16'],   [0.1, -1.05, 4.6, 1.55, '#ca8a04'],
                [7.9, 1.05, 4.4, 1.55, '#eab308'],   [7.9, -1.05, 4.4, 1.55, '#a16207'],
                [14.4, -0.85, 2.4, 1.95, '#ca8a04'], [14.4, 1.25, 2.4, 1.15, '#84cc16']
            ];
            for (const [fx, fz, fw, fd, col] of belts) {
                H.addBox(fx, ty + 0.015, 9.60 + fz, fw, 0.04, fd, col, false);
                H.addBox(fx, ty + 0.056, 9.60 + fz, fw - 0.14, 0.012, 0.04, '#78350f', false);
            }
            for (const [gx, gz] of [[-9.8, -0.55], [-1.8, 0.50], [6.0, -0.55], [13.8, 0.50]]) {
                H.addGlass(gx, ty + 0.02, 9.60 + gz, 0.95, 0.14, 0.90, false, '#67e8f9');
            }
            // Heavy agri-logistics hubs & grain silos (6%)
            for (const [ix, iz] of [[-5.6, -1.55], [1.8, -1.55], [6.0, -1.55], [13.9, -1.45]]) {
                H.addBox(ix, ty + 0.02, 9.60 + iz, 0.95, 0.14, 0.52, '#f59e0b', false);
            }
        }
    );

    // Elevated N-S Bird's-Eye Observation Bridge (`y = 4.50 m`) directly over all 3 land-mix tables
    // Stair climbs cleanly in Aisle 1 (`z = -4.80`), leaving Aisle 2 (`z = +4.80`) wide open to Finish Portal!
    addElevatedOverlookDeck(H, {
        mode: 'ns_west_stair',
        x0: -1.30, x1: 1.30,
        z0: -12.20, z1: 12.20,
        yTop: 4.50,
        stairCenter: -4.80,
        stairW: 1.80,
        piers: [
            [-1.05, -12.05], [1.05, -12.05],
            [-1.05, -7.15], [1.05, -7.15],
            [-1.05, -2.45], [1.05, -2.45],
            [-1.05, 2.45], [1.05, 2.45],
            [-1.05, 7.15], [1.05, 7.15],
            [-1.05, 12.05], [1.05, 12.05]
        ],
        signLabel: 'COMPARE 15% vs 28% vs 42% FOOD MIX • [E] REVIEW'
    });

    // Lighting
    H.addPointLight(-10, 8.2, -5, 0xe0f2fe, 1.8, 38);
    H.addPointLight(10, 8.2, -5, 0xfef3c7, 1.8, 38);
    H.addPointLight(-10, 8.2, 5, 0xfef3c7, 1.8, 38);
    H.addPointLight(10, 8.2, 5, 0xe0f2fe, 1.8, 38);

    H.addPortal(19.0, 0.00, 4.80, 'MODULE 5 • TRAIL WINDOW SCREEN', '#22d3ee');
    H.addTrigger('macro_m4_next', 19.0, 4.80, 1.4, 1.4, () => api.nextStage(), true, -0.5, 2.6);

    const openReview = () => openMacroReviewPanel(api, {
        title: 'Module 4 Review • Self-Sustaining Land Mix & Food-Security Buffer',
        subtitle: '134 km² closed habitat strip — how much land keeps the ecosystem stable and guarantees everyone eats?',
        legend: MODULE4_LEGEND,
        vantages: [
            { label: 'Bird’s-Eye: Center Overlook', x: 0.0, y: 4.50, z: -4.80, yaw: Math.PI, pitch: -0.42, featured: true },
            { label: 'Overlook A: Lean 15% Farms', x: 0.0, y: 4.50, z: -5.40, yaw: 0.0, pitch: -0.74 },
            { label: 'Overlook B: Balanced 28% (Rec.)', x: 0.0, y: 4.50, z: -4.40, yaw: Math.PI, pitch: -0.74 },
            { label: 'Overlook C: Export 42% Farms', x: 0.0, y: 4.50, z: 5.40, yaw: Math.PI, pitch: -0.74 },
            { label: 'Ground Floor: Finish Portal Aisle', x: 8.0, y: 0.00, z: 4.80, yaw: Math.PI / 2, pitch: -0.05 }
        ],
        tabs: [
            {
                label: 'B. Balanced 28% (Recommended)',
                heading: 'Scenario B — Food-Secure Balanced Ecosystem (28% Food • 44% Wild Stabilizer)',
                accent: '#34d399',
                summary: 'The ecological sweet spot for a closed O’Neill Cylinder landstrip: reserves 28% (~37.5 km²) for diverse food production + soil-rest fallow reserve (~2.2× safety buffer so a crop blight or greenhouse outage NEVER causes a shortage) while keeping 44% (~59 km²) as living forests, wetlands, and lakes that stabilize O₂, humidity, and water quality.',
                metrics: [
                    { k: 'Food Margin', v: '~2.2× Surplus Buffer', color: '#34d399' },
                    { k: 'Total Food Land', v: '37.5 km² (28.0%)', color: '#eab308' },
                    { k: 'Ecological Wild', v: '59.0 km² (44.0%)', color: '#22c55e' },
                    { k: 'Closed-Loop Infra', v: '6.7 km² (5.0%)', color: '#f59e0b' }
                ],
                barsTitle: 'Recommended 134 km² Self-Sustaining Land Allocation',
                bars: [
                    { label: 'Wild Forests, Wetlands & Carbon/O₂ Buffer', value: '59.0 km² (44.0%)', pct: 44, color: '#166534' },
                    { label: 'Staple Grains & Open Field Crops', value: '24.1 km² (18.0%)', pct: 18, color: '#ca8a04' },
                    { label: 'Cities (Fixed Baseline)', value: '18.4 km² (13.7%)', pct: 13.7, color: '#e5ded0' },
                    { label: 'Orchards, Pasture & Pollinator Meadows', value: '6.7 km² (5.0%)', pct: 5, color: '#84cc16' },
                    { label: 'Closed-Loop Infra (DCs, Silos, Compost, Water, Power)', value: '6.7 km² (5.0%)', pct: 5, color: '#f59e0b' },
                    { label: '32 km Continuous Trail & Recreation Parks', value: '5.4 km² (4.0%)', pct: 4, color: '#22c55e' },
                    { label: 'Meandering River & Irrigation Reservoirs', value: '4.4 km² (3.3%)', pct: 3.3, color: '#0284c7' },
                    { label: 'Year-Round Hydroponic Glass Greenhouses', value: '4.0 km² (3.0%)', pct: 3, color: '#67e8f9' },
                    { label: 'Fallow Soil-Rotation & Emergency Seed Reserve', value: '2.7 km² (2.0%)', pct: 2, color: '#a16207' },
                    { label: 'Highway + Maglev Spine', value: '2.7 km² (2.0%)', pct: 2, color: '#94a3b8' }
                ],
                pros: [
                    'Resilient ~2.2× food buffer: even losing 40% of a harvest to blight or power downtime still feeds 100% of residents comfortably.',
                    '2% fallow rotation + compost plants keep soil fertile for centuries without exhausting nutrients.',
                    '44% wild forests & wetlands keep the closed air/water cycle self-regulating and make the island look lush from sister islands.'
                ],
                tradeoffs: [
                    'Leaves ~44% wild instead of ~60%, requiring thoughtful placement of farm belts along highways & irrigation canals.'
                ]
            },
            {
                label: 'A. Lean 15% (Risky)',
                heading: 'Scenario A — Lean Tech-Heavy Minimum (15% Food • 58% Wilderness)',
                accent: '#f87171',
                summary: 'Tries to feed the island using only 10% open fields plus 5% intensive high-energy hydroponic domes so 58% stays untouched forest. Works only when every mechanical system runs flawlessly.',
                metrics: [
                    { k: 'Food Margin', v: '~1.1× (Razor-Thin!)', color: '#f87171' },
                    { k: 'Total Food Land', v: '20.1 km² (15.0%)', color: '#eab308' },
                    { k: 'Hydroponic Load', v: '33% of all calories', color: '#67e8f9' },
                    { k: 'Wilderness', v: '77.7 km² (58.0%)', color: '#22c55e' }
                ],
                barsTitle: 'Lean 134 km² Allocation',
                bars: [
                    { label: 'Wild Forests & Open Terrain', value: '77.7 km² (58.0%)', pct: 58, color: '#166534' },
                    { label: 'Cities (Fixed Baseline)', value: '18.4 km² (13.7%)', pct: 13.7, color: '#e5ded0' },
                    { label: 'Open Field Crops', value: '13.4 km² (10.0%)', pct: 10, color: '#ca8a04' },
                    { label: 'Intensive Hydroponic Glass Domes', value: '6.7 km² (5.0%)', pct: 5, color: '#67e8f9' },
                    { label: 'River + 32 km Trail + Hwy/Maglev + Infra', value: '17.8 km² (13.3%)', pct: 13.3, color: '#94a3b8' }
                ],
                pros: [
                    'Maximizes untouched wilderness (58%) for scenic trails and wildlife.',
                    'Smaller logistics footprint for farm hauling.'
                ],
                tradeoffs: [
                    'Fragile in a closed space habitat: zero fallow rotation land and only ~1.1× food buffer.',
                    'Heavy reliance on power-hungry hydroponic domes—a grid fault or pathogen immediately threatens food security.'
                ]
            },
            {
                label: 'C. Export 42% (Breadbasket)',
                heading: 'Scenario C — Export Breadbasket Island (42% Food • 29% Wilderness)',
                accent: '#f59e0b',
                summary: 'Dedicates nearly half the strip (56 km²) to sweeping crop belts, silos, and greenhouses—producing enough surplus to feed 2–3 sister islands while shrinking local forests/wetlands to 29%.',
                metrics: [
                    { k: 'Food Margin', v: '~3.5×+ (Net Exporter)', color: '#f59e0b' },
                    { k: 'Total Food Land', v: '56.3 km² (42.0%)', pct: 42, color: '#eab308' },
                    { k: 'Wilderness Buffer', v: '38.9 km² (29.0%)', color: '#f87171' },
                    { k: 'Best Role', v: '1 of 6 Sister Islands', color: '#38bdf8' }
                ],
                barsTitle: 'Breadbasket 134 km² Allocation',
                bars: [
                    { label: 'Sweeping Macro Farms, Orchards & Fallow', value: '56.3 km² (42.0%)', pct: 42, color: '#ca8a04' },
                    { label: 'Reduced Wild Forests & Wetlands', value: '38.9 km² (29.0%)', pct: 29, color: '#166534' },
                    { label: 'Cities (Fixed Baseline)', value: '18.4 km² (13.7%)', pct: 13.7, color: '#e5ded0' },
                    { label: 'Heavy Agri-Logistics, Silos & Shuttle Freight', value: '8.0 km² (6.0%)', pct: 6, color: '#f59e0b' },
                    { label: 'River + 32 km Trail + Hwy/Maglev', value: '12.5 km² (9.3%)', pct: 9.3, color: '#0284c7' }
                ],
                pros: [
                    'Massive ~3.5×+ surplus guarantees habitat-wide food security across both cylinders via inter-cylinder shuttles.',
                    'Great showcase for bulk agricultural trucking and mega-silo logistics.'
                ],
                tradeoffs: [
                    '29% wild forest/wetland buffer is below the ~40% closed-ecology comfort zone if repeated on every island.',
                    'Best used on 1–2 specialized breadbasket strips balanced by greener sister strips.'
                ]
            },
            {
                label: 'Closed-Loop Stability Checklist',
                heading: 'The 5 Pillars Required to Keep an O’Neill Cylinder Self-Sustaining',
                accent: '#38bdf8',
                summary: 'Feeding everyone safely in space is never just "farms + cities"—you need five coupled land allocations working in balance:',
                cards: [
                    { title: '1. Diverse Food Portfolio (25–30%)', badge: 'No Single Point of Failure', accent: '#ca8a04', body: 'Mix open-field grains (caloric backbone), orchards/pastures (dietary variety), and glass hydroponics (year-round fast greens) so no single blight or power glitch starves the habitat.' },
                    { title: '2. Fallow & Compost Loop (2–3%)', badge: 'Centuries of Soil Health', accent: '#a16207', body: 'Every closed ecosystem must recycle organic waste back into living topsoil and rest ~10% of cropland in rotation so yields never collapse.' },
                    { title: '3. Forests & Wetlands (40–45%)', badge: 'Living Air & Water Filter', accent: '#166534', body: 'Natural forests, soil microbes, and river wetlands buffer CO₂/O₂ swings, filter agricultural runoff before it hits drinking water, and regulate cylinder humidity.' },
                    { title: '4. Storage, Silos & Distribution (5%)', badge: 'Shock Absorber', accent: '#f59e0b', body: 'Regional DCs, grain silos, cold storage, and inter-cylinder shuttle freight turn seasonal harvests into steady year-round supply across all 6 islands.' }
                ]
            }
        ]
    });

    return {
        ...H,
        skyColor: 0x081120,
        ambientColor: 0xdbeafe,
        ambientIntensity: 0.70,
        spawn: { x: -18.8, y: 0.00, z: -4.80, yaw: Math.PI / 2, pitch: -0.06 },
        actionLabel: 'Review Land Mix & Food Buffer [E]',
        onStageAction: openReview,
        objective: 'Climb the Overlook Bridge straight ahead to compare 15% Lean vs 28% Food-Secure Balanced vs 42% Breadbasket land mixes, or press [E] for the full closed-loop breakdown & overhead vantages.',
        openingDialogue: [
            {
                speaker: 'Concept Lab • Island Macro-Infrastructure — Module 4: Sustainable Land Mix',
                text: 'Keeping our ~13.7% city space, river, 32 km trail, and highway+maglev fixed, compare three real habitat land mixes: 15% Lean High-Tech (thin margin), 28% Food-Secure Balanced with fallow reserve & 44% wild stabilizer (recommended), and 42% Export Breadbasket. Climb the Overlook or press [E] to review.'
            }
        ]
    };
}
