/**
 * File: src/world/holodeck/courses/macroInfra/macroRiverWindowRule.js
 * Hall 1D Concept Lab — Island Macro-Infrastructure • Module 6: River vs. Large City & Window-Boundary Rule
 *
 * Three 1:500 full-width (`8.40 m = 4.19 km` window-to-window × `12.60 m = 6.3 km`) cutaway slice tables
 * under a `4.50 m` Elevated Bird's-Eye Observation Deck proving the hard Master-Planner override rule when
 * a large Overwalk city sits near a cylinder glass edge:
 *   - Table 1 (West): FAILURE — Blind Rim-Wrap pushes the river OVER the glass window panel (FORBIDDEN!)
 *   - Table 2 (Center): SOLUTION — Window-Boundary Tunnel Override (`d_window < 350 m` -> route straight
 *     THROUGH the city inside the deep Overwalk sub-road culvert tunnel, keeping the glass 100% dry!)
 *   - Table 3 (East): SAFE FAR-SIDE WRAP — When the river approaches the valley-center flank (`>= 350 m`
 *     clearance away from glass), wrapping smoothly around the non-window city rim works cleanly!
 */

import { createHolodeckBuilder } from '../../holodeckBuilder.js';
import { addElevatedOverlookDeck, openMacroReviewPanel } from './macroReviewHelper.js';

const MODULE6_LEGEND = [
    { color: '#38bdf8', label: 'Cylinder Glass Window Edge (Hard No-River Boundary!)' },
    { color: '#0284c7', label: 'Open Meandering River Channel' },
    { color: '#7dd3fc', label: 'Sub-Road Overwalk Box Culvert Tunnel (Cutaway View)' },
    { color: '#ef4444', label: 'ILLEGAL Window Breach (River Wrapping Over Glass!)' },
    { color: '#e5ded0', label: 'Large Overwalk City Terrace (2.4 × 2.4 km)' },
    { color: '#cbd5e1', label: 'City Blocks & Overwalk Skyline' },
    { color: '#22c55e', label: 'Safe Terraced Riverfront Park Buffer (>= 350 m)' }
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

function addSliceBase(H, cx, cz, title, subtitle, accent, buildContentFn) {
    const w = 8.40;
    const d = 12.60;
    H.addBox(cx, 0.00, cz, w - 0.5, 0.76, d - 0.5, '#1e293b', true);
    H.addBox(cx, 0.76, cz, w + 0.25, 0.08, d + 0.25, '#334155', true);
    H.addBox(cx, 0.84, cz, w, 0.06, d, '#166534', false);
    // Translucent cyan cylinder glass window panels along BOTH outer 4.19 km edges (`±4.20 m`)
    for (const sx of [-1, 1]) {
        H.addGlass(cx + sx * (w * 0.5 + 0.09), 0.90, cz, 0.16, 0.34, d, false, '#38bdf8');
    }
    const ty = 0.90;
    buildContentFn(cx, ty, cz);
    // Sign cleanly on North back-edge (`z = cz - 6.60`), facing South `(0, 1)` toward Overlook Deck (15+ m clear of piers!)
    H.addSign(cx, 2.25, cz - (d * 0.5 + 0.30), 8.2, 0.95, 0, 1, title, subtitle, accent);
}

function addLargeOverwalkCity(H, cx, ty, cz, cityOffX, hasTunnelCutaway = false) {
    const ccx = cx + cityOffX;
    // Large 2.4 × 2.4 km (`4.80 × 4.80 m` @ 1:500) circular-cornered Overwalk city near West glass
    if (!hasTunnelCutaway) {
        H.addBox(ccx, ty + 0.02, cz, 4.80, 0.22, 4.80, '#e5ded0', false);
        for (const bx of [-1.45, 0.0, 1.45]) {
            for (const bz of [-1.45, 0.0, 1.45]) {
                H.addBox(ccx + bx, ty + 0.24, cz + bz, 1.05, (bx === 0 && bz === 0) ? 0.36 : 0.22, 1.05, '#cbd5e1', false);
            }
        }
    } else {
        // Split cleanly into West & East decks framing a translucent glass cutaway showing the underground river tunnel!
        H.addBox(ccx - 1.45, ty + 0.02, cz, 1.90, 0.22, 4.80, '#e5ded0', false);
        H.addBox(ccx + 1.45, ty + 0.02, cz, 1.90, 0.22, 4.80, '#e5ded0', false);
        // Translucent viewing roof over the central sub-road box culvert (`w = 1.00 m`) so player sees the tunnel below!
        H.addGlass(ccx, ty + 0.20, cz, 1.00, 0.04, 4.80, false, '#bae6fd');
        // Dark concrete tunnel portal headwalls at North & South city rims (`z = ±2.40`)
        for (const sz of [-1, 1]) {
            H.addBox(ccx, ty + 0.14, cz + sz * 2.42, 1.24, 0.14, 0.18, '#334155', false);
        }
        // Urban Overwalk blocks flanking BOTH sides of the buried tunnel spine cleanly
        for (const bx of [-1.45, 1.45]) {
            for (const bz of [-1.50, 0.0, 1.50]) {
                H.addBox(ccx + bx, ty + 0.24, cz + bz, 1.15, bz === 0 ? 0.34 : 0.22, 1.08, '#cbd5e1', false);
            }
        }
    }
}

export function buildMacroRiverWindowRuleStage(api) {
    const H = createHolodeckBuilder();
    H.addHolodeckFloor(96, -0.28, '#070e1a', '#1e293b');
    H.addBox(0, -0.24, 0, 48.0, 0.24, 32.0, '#0f172a', true);

    const zTables = -2.20;

    // =========================================================================
    // TABLE 1 (WEST, x = -12.0): FAILURE — BLIND RIM-WRAP SPILLS OVER GLASS WINDOW!
    // =========================================================================
    addSliceBase(
        H, -12.0, zTables,
        '1. FAILURE: BLIND RIM-WRAP OVER GLASS',
        'LARGE CITY NEAR WINDOW (225 m GAP) -> WRAP BREACHES GLASS EDGE!',
        '#ef4444',
        (cx, ty, cz) => {
            // City West edge at `cx - 3.75` (only `0.45 m` = `225 m` from West glass at `cx - 4.20`!)
            addLargeOverwalkCity(H, cx, ty, cz, -1.35, false);
            // River approaches from South, tries to wrap West around city, and ILLEGALLY crosses the glass edge!
            const badRiver = [
                [-2.20, 6.1], [-2.55, 3.8], [-3.85, 2.7], [-4.72, 1.4],
                [-4.85, 0.0], [-4.72, -1.4], [-3.85, -2.7], [-2.55, -3.8], [-2.10, -6.1]
            ];
            addRibbonZ(H, cx, ty + 0.015, cz, badRiver, 0.42, 0.035, '#0284c7', { emissive: '#0ea5e9', emissiveIntensity: 0.75 });
            // Glowing red hazard strip & beacons highlighting the illegal spill OUTSIDE the glass window!
            H.addBox(cx - 4.72, ty + 0.08, cz, 0.75, 0.06, 4.40, '#ef4444', false, {
                opacity: 0.72, emissive: '#dc2626', emissiveIntensity: 1.0
            });
            for (const hz of [-1.8, 0.0, 1.8]) {
                H.addCyl(cx - 4.72, ty + 0.14, cz + hz, 0.14, 0.55, '#ef4444', false, { emissive: '#dc2626', emissiveIntensity: 1.2 }, 12);
            }
        }
    );

    // =========================================================================
    // TABLE 2 (CENTER, x = 0.0): SOLUTION — WINDOW-BOUNDARY TUNNEL OVERRIDE!
    // =========================================================================
    addSliceBase(
        H, 0.0, zTables,
        '2. RULE: WINDOW-BOUNDARY TUNNEL OVERRIDE',
        'GAP < 350 m TO GLASS -> ROUTE STRAIGHT THROUGH CITY UNDERGROUND TUNNEL!',
        '#34d399',
        (cx, ty, cz) => {
            // Exact same large Overwalk city near West glass, now with cutaway revealing the deep culvert tunnel!
            addLargeOverwalkCity(H, cx, ty, cz, -1.35, true);
            // Open river flows straight into South portal, runs safely UNDER city in box culvert, exits North!
            addRibbonZ(H, cx, ty + 0.015, cz, [[-1.55, 6.1], [-1.35, 2.4]], 0.44, 0.035, '#0284c7', { emissive: '#0ea5e9', emissiveIntensity: 0.75 });
            addRibbonZ(H, cx, ty + 0.025, cz, [[-1.35, 2.4], [-1.35, -2.4]], 0.52, 0.04, '#7dd3fc', { emissive: '#38bdf8', emissiveIntensity: 1.05 });
            addRibbonZ(H, cx, ty + 0.015, cz, [[-1.35, -2.4], [-1.50, -6.1]], 0.44, 0.035, '#0284c7', { emissive: '#0ea5e9', emissiveIntensity: 0.75 });
            // Clean green dry setback strip along the West glass window (`x = cx - 3.98`) proving ZERO breach!
            H.addBox(cx - 3.98, ty + 0.015, cz, 0.36, 0.025, 12.2, '#22c55e', false);
        }
    );

    // =========================================================================
    // TABLE 3 (EAST, x = +12.0): SAFE FAR-SIDE RIM WRAP (`CLEARANCE >= 350 m`)
    // =========================================================================
    addSliceBase(
        H, 12.0, zTables,
        '3. SAFE FAR-SIDE WRAP (VALLEY SIDE >= 350 m)',
        'RIVER ON VALLEY SIDE WRAPS CLEANLY WITH TERRACED PARK • GLASS UNTOUCHED',
        '#38bdf8',
        (cx, ty, cz) => {
            addLargeOverwalkCity(H, cx, ty, cz, -1.35, false);
            // River on the wide East (valley-center) side wraps smoothly around East city rim (`x = cx + 1.75`)
            const safeRiver = [
                [0.90, 6.1], [1.25, 3.6], [1.85, 2.2], [2.05, 0.0],
                [1.85, -2.2], [1.25, -3.6], [0.95, -6.1]
            ];
            // Terraced green riverfront park ribbon cushioning the East city rim
            addRibbonZ(H, cx, ty + 0.012, cz, safeRiver, 1.15, 0.022, '#22c55e', false);
            addRibbonZ(H, cx, ty + 0.035, cz, safeRiver, 0.44, 0.03, '#0284c7', { emissive: '#0ea5e9', emissiveIntensity: 0.75 });
            // Dry protected West window setback
            H.addBox(cx - 3.98, ty + 0.015, cz, 0.36, 0.025, 12.2, '#22c55e', false);
        }
    );

    // =========================================================================
    // ELEVATED E-W BIRD'S-EYE OBSERVATION DECK (`y = 4.50 m`) ALONG SOUTH PROMENADE
    // =========================================================================
    addElevatedOverlookDeck(H, {
        mode: 'ew_west_stair',
        x0: -13.50, x1: 13.50,
        z0: 6.80, z1: 9.60,
        yTop: 4.50,
        stairCenter: 8.20,
        stairW: 1.80,
        piers: [
            [-13.2, 7.05], [-13.2, 9.35],
            [-6.0, 7.05], [-6.0, 9.35],
            [0.0, 7.05], [0.0, 9.35],
            [6.0, 7.05], [6.0, 9.35],
            [13.2, 7.05], [13.2, 9.35]
        ],
        signLabel: 'INSPECT WINDOW-BOUNDARY RIVER RULE • [E] REVIEW'
    });

    // Lighting
    H.addPointLight(-12.0, 8.2, 1.0, 0xfecaca, 1.7, 34);
    H.addPointLight(0.0, 8.4, 1.0, 0xd1fae5, 2.0, 36);
    H.addPointLight(12.0, 8.2, 1.0, 0xe0f2fe, 1.8, 34);

    H.addPortal(19.0, 0.00, 5.50, 'MODULE 7 • INTER-CITY TERRAIN', '#22d3ee');
    H.addTrigger('macro_m6_next', 19.0, 5.50, 1.4, 1.4, () => api.nextStage(), true, -0.5, 2.6);

    const openReview = () => openMacroReviewPanel(api, {
        title: 'Module 6 Review • River vs. Large City & Window-Boundary Override Rule',
        subtitle: 'Hard geometric rule preventing rivers from ever wrapping across cylinder glass windows',
        legend: MODULE6_LEGEND,
        vantages: [
            { label: 'Bird’s-Eye: Compare All 3 Cases', x: 0.0, y: 4.50, z: 8.20, yaw: 0.0, pitch: -0.42, featured: true },
            { label: '1. Failure: Wrap Over Glass', x: -12.0, y: 4.50, z: 7.40, yaw: 0.0, pitch: -0.46 },
            { label: '2. Fix: Sub-City Tunnel Override', x: 0.0, y: 4.50, z: 7.40, yaw: 0.0, pitch: -0.46 },
            { label: '3. Safe Valley-Side Wrap', x: 12.0, y: 4.50, z: 7.40, yaw: 0.0, pitch: -0.46 },
            { label: 'Ground Floor: Finish Portal', x: 12.0, y: 0.00, z: 5.50, yaw: Math.PI / 2, pitch: -0.04 }
        ],
        tabs: [
            {
                label: 'The Window-Boundary Rule',
                heading: 'Never Let a Rim-Wrapping River Cross the Cylinder Glass Edge',
                accent: '#34d399',
                summary: 'When a large Overwalk city sits near a cylinder glass window, blindly applying the "rim-graze wrap" pushes the river channel straight out onto the glass panel. The Master Planner enforces a hard 350 m Window Setback check: if wrapping would breach it, the river overrides directly into the deep Overwalk underground tunnel.',
                metrics: [
                    { k: 'Hard Glass Setback', v: '>= 350 m Clear Buffer', color: '#38bdf8' },
                    { k: 'Override Trigger', v: 'd_window < 350 m', color: '#ef4444' },
                    { k: 'Override Route', v: 'Sub-Road Box Culvert', color: '#34d399' },
                    { k: 'Garage Conflict', v: 'Zero (Culvert Below)', color: '#e5ded0' }
                ],
                cards: [
                    { title: 'Case 1: Blind Rim-Wrap (Forbidden)', badge: 'Breaches Glass!', accent: '#ef4444', body: 'Trying to bend a river around a 2.4+ km city sitting 225 m from the glass pushes the channel physically onto the window strip—structurally and visually broken.' },
                    { title: 'Case 2: Tunnel Override (Required)', badge: 'Straight Through Under City', accent: '#34d399', body: 'Detects d_window < 350 m, cancels the rim wrap, and routes the river straight through the city via the deep Overwalk sub-road culvert tunnel (with optional glass viewing plazas & terraced river parks!).' },
                    { title: 'Case 3: Safe Far-Side Wrap', badge: 'Valley Clearance >= 350 m', accent: '#38bdf8', body: 'When the river grazes the valley-center flank (far away from the cylinder window), rim-wrapping around the city with a terraced park remains completely valid.' }
                ],
                pros: [
                    '100% deterministic geometric safeguard—guarantees no city size or river meander can EVER put water over a cylinder window.',
                    'Reuses the exact Option A deep sub-road culvert tunnel already designed in The Overwalk concept (zero garage conflicts!).',
                    'Naturally unlocks indoor/underground river-viewing plazas and sunken river parks right inside large cities.'
                ],
                tradeoffs: [
                    'Requires the Overwalk culvert tunnel to span the full city length (e.g. 2.4–3.0 km) with clear North/South headwall portals.'
                ]
            }
        ]
    });

    return {
        ...H,
        skyColor: 0x081120,
        ambientColor: 0xdbeafe,
        ambientIntensity: 0.70,
        spawn: { x: -22.6, y: 0.00, z: 8.20, yaw: Math.PI / 2, pitch: -0.06 },
        actionLabel: 'Review River-Window Rule & Vantages [E]',
        onStageAction: openReview,
        objective: 'Climb the South Overlook Deck to compare Failure (wrap over glass) vs Required Fix (straight-through Overwalk culvert tunnel) vs Safe Far-Side Wrap, or press [E] for the full setback rule.',
        openingDialogue: [
            {
                speaker: 'Concept Lab • Island Macro-Infrastructure — Module 6: River-Window Rule',
                text: 'Climb the Overlook Deck ahead to compare all three 1:500 river edge cases side-by-side: why wrapping around a large city near the glass fails (left), how the Tunnel Override routes the river straight under the city instead (center), and when valley-side wrapping is safe (right).'
            }
        ]
    };
}
