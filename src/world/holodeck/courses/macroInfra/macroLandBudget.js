/**
 * File: src/world/holodeck/courses/macroInfra/macroLandBudget.js
 * Hall 1D Concept Lab — Island Macro-Infrastructure • Module 1: City Count vs. City Size (Fixed 18.4 km²)
 *
 * Keeps our current total city space CONSTANT (~18.4 km² / 13.7% of one 32 × 4.19 km = 134 km² island)
 * alongside the three permanent island corridors (Meandering River, 32 km Continuous Trail, and
 * Highway + Maglev spine) and shows at exact 1:1000 scale (`1.0 m = 1.0 km`) how city footprint,
 * spacing, valley clearance, and opposite-island sky-view change as count drops from 8 → 4 → 2 → 1.
 */

import { createHolodeckBuilder } from '../../holodeckBuilder.js';
import { addElevatedOverlookDeck, openMacroReviewPanel } from './macroReviewHelper.js';

const MODULE1_LEGEND = [
    { color: '#e5ded0', label: 'Urban Footprint (Always 18.4 km² Total)' },
    { color: '#cbd5e1', label: 'Downtown / High-Density Core' },
    { color: '#ef4444', label: 'Equal-Area Circle Reference (Shows Width Pinch!)' },
    { color: '#0284c7', label: 'Meandering Island River' },
    { color: '#22c55e', label: '32 km Continuous Trail / Park' },
    { color: '#facc15', label: 'Trail River-Crossing Bridges' },
    { color: '#94a3b8', label: 'Highway Spine' },
    { color: '#38bdf8', label: 'Maglev Line & Cylinder Glass Windows' }
];

function addRibbonCurve(H, cx, ty, cz, lenX, ptsFn, width, height, color, opts = {}) {
    const segs = 34;
    const dx = lenX / segs;
    for (let i = 0; i < segs; i++) {
        const x0 = -lenX * 0.5 + i * dx;
        const x1 = x0 + dx;
        const z0 = ptsFn(x0);
        const z1 = ptsFn(x1);
        const segLen = Math.hypot(dx, z1 - z0) + 0.04;
        const m = H.addBox(cx + (x0 + x1) * 0.5, ty, cz + (z0 + z1) * 0.5, segLen, height, width, color, false, opts);
        m.rotation.y = -Math.atan2(z1 - z0, dx);
    }
}

function addReferenceRing(H, cx, ty, cz, radius) {
    // Segmented translucent red ring showing how wide a pure circle of identical area would be
    const segs = 28;
    for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2;
        const a1 = ((i + 1) / segs) * Math.PI * 2;
        const x0 = Math.cos(a0) * radius, z0 = Math.sin(a0) * radius;
        const x1 = Math.cos(a1) * radius, z1 = Math.sin(a1) * radius;
        const len = Math.hypot(x1 - x0, z1 - z0) + 0.02;
        const m = H.addBox(cx + (x0 + x1) * 0.5, ty, cz + (z0 + z1) * 0.5, len, 0.045, 0.07, '#ef4444', false, {
            opacity: 0.78, emissive: '#dc2626', emissiveIntensity: 0.65
        });
        m.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    }
}

function addConstantCorridorTable(H, cz, title, subtitle, accent, signDirZ, buildCitiesFn) {
    const lenX = 32.0;
    const widthZ = 4.20;
    H.addBox(0, 0.00, cz, lenX - 0.6, 0.76, widthZ - 0.4, '#1e293b', true);
    H.addBox(0, 0.76, cz, lenX + 0.3, 0.08, widthZ + 0.3, '#334155', true);
    H.addBox(0, 0.84, cz, lenX, 0.06, widthZ, '#166534', false);
    for (const sz of [-1, 1]) {
        H.addGlass(0, 0.90, cz + sz * (widthZ * 0.5 + 0.08), lenX, 0.20, 0.12, false, '#38bdf8');
    }
    const ty = 0.90;

    // Permanent baseline corridors on EVERY island: River, 32 km Trail (+ bridges), Highway + Maglev
    const riverFn = (x) => Math.sin(x * 0.25 + 0.3) * 0.85 + Math.cos(x * 0.58) * 0.22;
    const trailFn = (x) => -Math.sin(x * 0.21 - 0.5) * 1.15;
    const hwyFn = (x) => -1.55 + Math.sin(x * 0.18) * 0.16;

    addRibbonCurve(H, 0, ty + 0.006, cz, 31.8, riverFn, 0.16, 0.02, '#0284c7', { emissive: '#0ea5e9', emissiveIntensity: 0.7 });
    addRibbonCurve(H, 0, ty + 0.015, cz, 31.8, trailFn, 0.18, 0.022, '#22c55e', { emissive: '#16a34a', emissiveIntensity: 0.3 });
    addRibbonCurve(H, 0, ty + 0.038, cz, 31.8, trailFn, 0.05, 0.012, '#f8fafc');
    for (const bx of [-10.2, 0.9, 12.1]) {
        H.addBox(bx, ty + 0.055, cz + (riverFn(bx) + trailFn(bx)) * 0.5, 0.34, 0.06, 0.38, '#facc15', false, {
            emissive: '#eab308', emissiveIntensity: 0.8
        });
    }
    addRibbonCurve(H, 0, ty + 0.012, cz, 31.2, hwyFn, 0.10, 0.02, '#94a3b8');
    addRibbonCurve(H, 0, ty + 0.032, cz, 31.2, (x) => hwyFn(x) - 0.12, 0.045, 0.025, '#38bdf8', {
        emissive: '#0284c7', emissiveIntensity: 0.65
    });

    buildCitiesFn(ty);
    // Twin signs on West & East halves (`x = ±8.2`, `w = 11.2` -> `x ∈ [±2.6, ±13.8]`) strictly clear of `x ∈ [-1.3, +1.3]` Overlook piers!
    for (const sx of [-1, 1]) {
        H.addSign(sx * 8.2, 2.15, cz - signDirZ * (widthZ * 0.5 + 0.28), 11.2, 0.95, 0, signDirZ, title, subtitle, accent);
    }
}

export function buildMacroLandBudgetStage(api) {
    const H = createHolodeckBuilder();
    H.addHolodeckFloor(84, -0.28, '#070e1a', '#1e293b');
    H.addBox(0, -0.24, 0, 44.0, 0.24, 38.0, '#0f172a', true);

    // ---- TABLE 1 (z = -12.6): 8 CITIES @ 2.30 km² EACH (CURRENT BASELINE = 18.4 km²) ----
    addConstantCorridorTable(
        H, -12.60,
        'A. 8 CITIES — 2.30 km² EACH (CURRENT BASELINE • 18.4 km² TOTAL)',
        '1.71 km DIAMETER • FREQUENT 3.9 km STOPS • EVEN SKY-VIEW ACROSS CYLINDER',
        '#94a3b8', 1,
        (ty) => {
            for (let k = 0; k < 8; k++) {
                const cx = -13.65 + k * 3.90;
                const cz = (k % 2 === 0) ? 0.56 : -0.56;
                H.addCyl(cx, ty + 0.02, -12.60 + cz, 0.855, 0.13, '#e5ded0', false, {}, 24);
                H.addCyl(cx, ty + 0.15, -12.60 + cz, 0.38, 0.12, '#cbd5e1', false, {}, 16);
            }
        }
    );

    // ---- TABLE 2 (z = -4.2): 4 CIRCULAR CITIES @ 4.60 km² EACH (MID CONSOLIDATION = 18.4 km²) ----
    addConstantCorridorTable(
        H, -4.20,
        'B. 4 CITIES — 4.60 km² EACH (2× AREA • 18.4 km² TOTAL)',
        '2.42 km CIRCLES (58% WIDTH) • 6–7 km OPEN COUNTRY • CLEAN SKY-VIEW',
        '#34d399', 1,
        (ty) => {
            const centers = [[-11.4, -0.35], [-3.8, 0.35], [3.8, -0.35], [11.4, 0.35]];
            for (const [cx, cz] of centers) {
                H.addCyl(cx, ty + 0.02, -4.20 + cz, 1.21, 0.15, '#e5ded0', false, {}, 28);
                H.addCyl(cx, ty + 0.17, -4.20 + cz, 0.58, 0.16, '#cbd5e1', false, {}, 20);
            }
        }
    );

    // ---- TABLE 3 (z = +4.2): 2 CIRCULAR CITIES @ 9.20 km² EACH (TWIN METROS = 18.4 km²) ----
    addConstantCorridorTable(
        H, 4.20,
        'C. 2 CITIES — 9.20 km² EACH (4× AREA • 18.4 km² TOTAL)',
        '3.42 km CIRCLES (82% WIDTH — TIGHT FLANKS!) • 11+ km OPEN VALLEYS',
        '#f59e0b', -1,
        (ty) => {
            for (const [cx, cz] of [[-7.8, -0.18], [7.8, 0.18]]) {
                H.addCyl(cx, ty + 0.02, 4.20 + cz, 1.71, 0.16, '#e5ded0', false, {}, 32);
                H.addCyl(cx, ty + 0.18, 4.20 + cz, 0.90, 0.18, '#cbd5e1', false, {}, 24);
                H.addCyl(cx, ty + 0.36, 4.20 + cz, 0.40, 0.16, '#94a3b8', false, {}, 16);
            }
        }
    );

    // ---- TABLE 4 (z = +12.6): 1 SINGLE MEGA-CITY @ 18.40 km² (FULL CONSOLIDATION) ----
    addConstantCorridorTable(
        H, 12.60,
        'D. 1 SINGLE MEGA-CITY — 18.40 km² (ALL URBAN SPACE IN ONE PLACE)',
        '7.4 × 2.5 km BLOCK • GREAT ON FOOT • HEAVY CONCRETE PATCH SEEN FROM OTHER ISLANDS',
        '#f87171', -1,
        (ty) => {
            H.addBox(0.0, ty + 0.02, 12.60, 7.36, 0.18, 2.50, '#e5ded0', false);
            H.addBox(0.0, ty + 0.20, 12.60, 4.20, 0.20, 1.35, '#cbd5e1', false);
            H.addBox(0.0, ty + 0.40, 12.60, 1.85, 0.22, 0.72, '#94a3b8', false);
            // Equal-area 18.4 km² circle (r = 2.42 km = 4.84 km!) physically OVERHANGS the 4.19 km windows!
            addReferenceRing(H, 0.0, ty + 0.22, 12.60, 2.42);
        }
    );

    // Elevated N-S Bird's-Eye Observation Bridge (`y = 4.50 m`) directly above all 4 count models
    addElevatedOverlookDeck(H, {
        mode: 'ns_west_stair',
        x0: -1.30, x1: 1.30,
        z0: -15.30, z1: 15.30,
        yTop: 4.50,
        stairCenter: 0.0,
        stairW: 1.80,
        piers: [
            [-1.05, -15.15], [1.05, -15.15],
            [-1.05, -10.10], [1.05, -10.10],
            [1.05, -1.75], [1.05, 1.75],
            [-1.05, 10.10], [1.05, 10.10],
            [-1.05, 15.15], [1.05, 15.15]
        ],
        signLabel: 'WALK ABOVE 8 → 4 → 2 → 1 CITIES • [E] REVIEW'
    });

    // Lighting
    H.addPointLight(-10, 8.2, -6, 0xe0f2fe, 1.8, 38);
    H.addPointLight(10, 8.2, -6, 0xfef3c7, 1.8, 38);
    H.addPointLight(-10, 8.2, 6, 0xfef3c7, 1.8, 38);
    H.addPointLight(10, 8.2, 6, 0xe0f2fe, 1.8, 38);

    H.addPortal(19.0, 0.00, 0.0, 'MODULE 2 • CITY SHAPES GALLERY', '#22d3ee');
    H.addTrigger('macro_m1_next', 19.0, 0.0, 1.4, 1.4, () => api.nextStage(), true, -0.5, 2.6);

    const openReview = () => openMacroReviewPanel(api, {
        title: 'Module 1 Review • City Count vs. Size (Fixed 18.4 km² Urban Footprint)',
        subtitle: 'Same ~13.7% city area across all 4 tables • River + 32 km Trail + Highway/Maglev always present',
        legend: MODULE1_LEGEND,
        vantages: [
            { label: 'Bird’s-Eye: Center Gallery', x: 0.0, y: 4.50, z: 0.0, yaw: 0.0, pitch: -0.45, featured: true },
            { label: 'Overlook A: 8 Cities (2.3 km²)', x: 0.0, y: 4.50, z: -8.6, yaw: 0.0, pitch: -0.78 },
            { label: 'Overlook B: 4 Cities (4.6 km²)', x: 0.0, y: 4.50, z: -0.4, yaw: 0.0, pitch: -0.78 },
            { label: 'Overlook C: 2 Cities (9.2 km²)', x: 0.0, y: 4.50, z: 0.4, yaw: Math.PI, pitch: -0.78 },
            { label: 'Overlook D: 1 Mega-City (18.4 km²)', x: 0.0, y: 4.50, z: 8.6, yaw: Math.PI, pitch: -0.78 },
            { label: 'Ground Floor: West Entry', x: -18.8, y: 0.00, z: 0.0, yaw: Math.PI / 2, pitch: -0.06 }
        ],
        tabs: [
            {
                label: 'Count Comparison Overview',
                heading: 'Keeping City Area Fixed (~18.4 km²) While Reducing City Count',
                accent: '#38bdf8',
                summary: 'Our current ~18.4 km² (13.7%) of urban space per island is already a great proportion. Every time we halve the number of cities while holding that space constant, each city doubles in area—fundamentally changing city feel, transit rhythm, AND how the island looks in the sky from the other two islands.',
                cards: [
                    { title: 'A. 8 Cities (Current)', badge: '2.30 km² each', accent: '#94a3b8', body: 'Small ~1.7 km towns every 3.9 km. Light visual speckle from opposite islands, but every town feels modest and close together.' },
                    { title: 'B. 4 Cities (Sweet Spot)', badge: '4.60 km² each', accent: '#34d399', body: 'Twice the city area (2.42 km circles = 58% of valley width) with 6–7 km of sweeping open terrain between them. Still fits cleanly as circles with a balanced sky-view.' },
                    { title: 'C. 2 Twin Metropolises', badge: '9.20 km² each', accent: '#f59e0b', body: 'Major 3.42 km circular cities (82% of valley width!) flanking massive 11+ km rural valleys. Fits physically as circles, though river/trail/highway flanks get tight.' },
                    { title: 'D. 1 Single Mega-City', badge: '18.40 km² total', accent: '#f87171', body: 'A single 7.4 × 2.5 km metropolis (impossible as a circle—4.84 km > 4.19 km strip!). Incredible on foot inside, but reads as one heavy gray concrete slab hanging in the sky from the other islands.' }
                ]
            },
            {
                label: 'A. 8 Cities (Baseline)',
                heading: '8 Cities × 2.30 km² = 18.4 km² (Current Layout)',
                accent: '#94a3b8',
                summary: 'Splits the urban budget into 8 compact towns (~1.71 km across) evenly spaced down the 32 km strip alongside the river, trail, and highway+maglev.',
                metrics: [
                    { k: 'Area Per City', v: '2.30 km²', color: '#e5ded0' },
                    { k: 'Center-to-Center', v: '~3.9 km apart', color: '#94a3b8' },
                    { k: 'Circle Width', v: '1.71 km (41% width)', color: '#38bdf8' },
                    { k: 'Opposite-Island View', v: 'Even light clusters', color: '#34d399' }
                ],
                pros: [
                    'Short, frequent hops down the highway and trail—never far from a town or recharge station.',
                    'Viewed overhead from the other two islands, 8 small towns blend softly into the green valley.'
                ],
                tradeoffs: [
                    'No single town has enough footprint to feel like a true metropolis with distinct neighborhoods.',
                    'Breaks up open countryside every 2.2 km so wilderness/farms feel chopped into small patches.'
                ]
            },
            {
                label: 'B. 4 Cities (2× Scale)',
                heading: '4 Cities × 4.60 km² = 18.4 km² (Mid Consolidation)',
                accent: '#34d399',
                summary: 'Doubles every city’s area as clean 2.42 km circles (58% of the 4.19 km valley width) while opening up genuine 6–7 km countryside stretches between cities.',
                metrics: [
                    { k: 'Area Per City', v: '4.60 km² (2× current)', color: '#34d399' },
                    { k: 'Center-to-Center', v: '~7.6 km apart', color: '#38bdf8' },
                    { k: 'Circle Diameter', v: '2.42 km (58% width)', color: '#e5ded0' },
                    { k: 'Opposite-Island View', v: 'Clean green-to-urban rhythm', color: '#34d399' }
                ],
                pros: [
                    'Each city is large enough for real districts (Civic, Commercial, Overwalk Residential, Parks) without dominating the whole valley.',
                    'Viewed from the other islands, 4 distinct hubs look intentional, natural, and well-proportioned against green valleys.',
                    'Great spacing for a highway + maglev line (and works smoothly if maglev moves into city centers later).'
                ],
                tradeoffs: [
                    'Pure circular footprints start eating >57% of the 4.19 km valley width, encouraging better city shapes (see Module 2).'
                ]
            },
            {
                label: 'C. 2 Cities (4× Scale)',
                heading: '2 Metropolises × 9.20 km² = 18.4 km² (Twin Anchors)',
                accent: '#f59e0b',
                summary: 'Consolidates all urban space into two grand 3.42 km circular cities (82% of the 4.19 km valley width) separated by an expansive 11+ km valley of uninterrupted river, 32 km trail, and countryside.',
                metrics: [
                    { k: 'Area Per City', v: '9.20 km² (4× current)', color: '#f59e0b' },
                    { k: 'Open Valley Gap', v: '~11+ km unbroken', color: '#22c55e' },
                    { k: 'Circle Diameter', v: '3.42 km (82% width)', color: '#ef4444' },
                    { k: 'Opposite-Island View', v: 'Two bold urban anchors', color: '#f59e0b' }
                ],
                pros: [
                    'True big-city scale with multi-mile skylines and room for internal transit/maglev stops.',
                    'Leaves huge, breathtaking uninterrupted wilderness and farm valleys between the two cities.'
                ],
                tradeoffs: [
                    'As circles (3.42 km wide), only ~0.77 km of valley width remains across both sides combined—pinching the highway/trail or forcing the river through town (which is why Module 2 explores better shapes!).',
                    'Seen overhead from the opposite islands, two huge urban patches are very prominent and need generous internal green space.'
                ]
            },
            {
                label: 'D. 1 Mega-City (8× Scale)',
                heading: '1 Single Mega-City = 18.40 km² (Full Consolidation)',
                accent: '#f87171',
                summary: 'Puts 100% of the island’s urban area into a single massive 7.4 × 2.5 km metropolis. Look at the red circle overhang: an 18.4 km² circle (4.84 km diameter) literally does not fit inside the 4.19 km landstrip!',
                metrics: [
                    { k: 'Area Per City', v: '18.40 km² (8× current)', color: '#f87171' },
                    { k: 'Footprint', v: '7.4 × 2.5 km mega-strip', color: '#e5ded0' },
                    { k: 'Circle Fit', v: '4.84 km > 4.19 km (FAIL)', color: '#ef4444' },
                    { k: 'Opposite-Island View', v: 'Heavy gray patch in sky', color: '#f87171' }
                ],
                pros: [
                    'Exploring on foot inside a single 7.4 km metropolis feels truly grand and continuous.',
                    '24+ km of the island becomes completely untouched countryside, river, trail, and farmland.'
                ],
                tradeoffs: [
                    'Overhead sky-view problem: from the other two islands 8 km across the cylinder, a 7.4 × 2.5 km block reads as one big industrial/concrete scar in the sky instead of a lush pastoral cylinder.',
                    'Zero inter-city road trip variety on that island—once you leave the city, there is no other urban destination.'
                ]
            }
        ]
    });

    return {
        ...H,
        skyColor: 0x081120,
        ambientColor: 0xdbeafe,
        ambientIntensity: 0.70,
        spawn: { x: -18.8, y: 0.00, z: 0.0, yaw: Math.PI / 2, pitch: -0.06 },
        actionLabel: 'Review City Counts & Vantages [E]',
        onStageAction: openReview,
        objective: 'Climb the center Overlook Bridge to compare 8 → 4 → 2 → 1 cities at CONSTANT 18.4 km² total urban space (notice the red equal-area circle rings!), or press [E] for the full breakdown & overhead vantages.',
        openingDialogue: [
            {
                speaker: 'Concept Lab • Island Macro-Infrastructure — Module 1: City Count vs. Size',
                text: 'Every table holds the EXACT same ~18.4 km² of city space (plus river, 32 km trail, and highway+maglev) while dropping city count from 8 → 4 → 2 → 1. Climb the Overlook Bridge or press [E] to compare city growth, width pinch, and how each looks from the other islands.'
            }
        ]
    };
}
