/**
 * File: src/world/holodeck/courses/macroInfra/macroCityArchetypes.js
 * Hall 1D Concept Lab — Island Macro-Infrastructure • Module 2: City Shapes Gallery (Pros & Cons)
 *
 * Purely focused on CITY SHAPE (independent of city count or total island budget):
 * Six large 1:400 scale (`2.5 m = 1.0 km`) architectural sculpture plinths displaying distinct
 * city footprints—showing road geometry, river/trail integration, skyline massing, and perimeter
 * behavior—under a central 4.5 m Elevated Bird's-Eye Observation Deck + [E] Pros & Cons Inspector.
 */

import { createHolodeckBuilder } from '../../holodeckBuilder.js';
import { addElevatedOverlookDeck, openMacroReviewPanel } from './macroReviewHelper.js';

const MODULE2_LEGEND = [
    { color: '#a855f7', label: 'Civic District (City Hall, Library, Plaza)' },
    { color: '#f59e0b', label: 'Commercial / Mall & Downtown Retail' },
    { color: '#e5ded0', label: 'Residential Neighborhoods (Overwalk / Homes)' },
    { color: '#64748b', label: 'Utility, Logistics & Freight Edge' },
    { color: '#22c55e', label: 'Urban Parks, Commons & 32 km Trail' },
    { color: '#0284c7', label: 'Meandering River / Canal' },
    { color: '#38bdf8', label: 'Maglev / Transit Spine' }
];

function addShapePlinth(H, cx, cz, title, subtitle, accent, signDirZ, buildShapeFn) {
    const w = 9.40;
    const d = 6.00;
    H.addBox(cx, 0.00, cz, w - 0.5, 0.76, d - 0.5, '#1e293b', true);
    H.addBox(cx, 0.76, cz, w + 0.3, 0.08, d + 0.3, '#334155', true);
    H.addBox(cx, 0.84, cz, w, 0.06, d, '#166534', false);
    const ty = 0.90;
    buildShapeFn(cx, ty, cz);
    H.addSign(cx, 2.15, cz - signDirZ * (d * 0.5 + 0.25), 8.6, 0.92, 0, signDirZ, title, subtitle, accent);
}

export function buildMacroCityArchetypesStage(api) {
    const H = createHolodeckBuilder();
    H.addHolodeckFloor(92, -0.28, '#070e1a', '#1e293b');
    H.addBox(0, -0.24, 0, 48.0, 0.24, 32.0, '#0f172a', true);

    // =========================================================================
    // NORTH ROW (`z = -7.80`, signs on North outer edge facing South `+Z`)
    // =========================================================================

    // ---- SHAPE 1: CIRCULAR / RADIAL HUB (`x = -12.20, z = -7.80`) ----
    addShapePlinth(H, -12.20, -7.80, '1. CIRCULAR / RADIAL HUB', 'CIVIC CORE • COMMERCIAL RING • RESIDENTIAL OUTER • UTILITY EDGE', '#94a3b8', 1, (cx, ty, cz) => {
        // Outer Residential Ring (`#e5ded0`), Middle Commercial Ring (`#f59e0b`), Central Civic Plaza (`#a855f7`)
        H.addCyl(cx, ty + 0.01, cz, 2.35, 0.14, '#e5ded0', false, {}, 32);
        H.addCyl(cx, ty + 0.15, cz, 1.28, 0.14, '#f59e0b', false, {}, 24);
        H.addCyl(cx, ty + 0.29, cz, 0.56, 0.24, '#a855f7', false, {}, 16);
        // Compact Utility / Logistics sector tucked on North highway flank (`z = -1.78`)
        H.addBox(cx, ty + 0.155, cz - 1.78, 1.45, 0.13, 0.65, '#64748b', false);
        // 3 Pocket Park wedges cutting into the Residential Ring
        for (const [px, pz] of [[-1.70, 0.90], [1.70, 0.90], [0.0, 1.82]]) {
            H.addCyl(cx + px, ty + 0.155, cz + pz, 0.34, 0.04, '#22c55e', false, {}, 12);
        }
        // 6 radial avenues cutting cleanly to center
        for (let k = 0; k < 3; k++) {
            const m = H.addBox(cx, ty + 0.152, cz, 4.55, 0.018, 0.12, '#475569', false);
            m.rotation.y = (k * Math.PI) / 3;
        }
        // River & Trail skirting around the circular bulge
        H.addBox(cx, ty + 0.01, cz + 2.58, 9.1, 0.025, 0.36, '#0284c7', false, { emissive: '#0ea5e9', emissiveIntensity: 0.65 });
        H.addBox(cx, ty + 0.012, cz - 2.58, 9.1, 0.025, 0.24, '#22c55e', false);
    });

    // ---- SHAPE 2: ELONGATED OVAL / STADIUM CORRIDOR (`x = 0.00, z = -7.80`) ----
    addShapePlinth(H, 0.00, -7.80, '2. ELONGATED OVAL / STADIUM', 'CIVIC CENTER • COMMERCIAL SPINE • RESIDENTIAL WINGS • NORTH UTILITY', '#38bdf8', 1, (cx, ty, cz) => {
        // Residential outer stadium footprint (`#e5ded0`)
        H.addBox(cx, ty + 0.01, cz - 0.15, 4.20, 0.15, 2.60, '#e5ded0', false);
        H.addCyl(cx - 2.10, ty + 0.01, cz - 0.15, 1.30, 0.15, '#e5ded0', false, {}, 24);
        H.addCyl(cx + 2.10, ty + 0.01, cz - 0.15, 1.30, 0.15, '#e5ded0', false, {}, 24);
        // Central Civic District (`#a855f7`) flanked East & West by Commercial/Mall Spine (`#f59e0b`)
        H.addBox(cx, ty + 0.16, cz - 0.15, 1.15, 0.28, 1.10, '#a855f7', false);
        for (const dx of [-1.45, 1.45]) {
            H.addBox(cx + dx, ty + 0.16, cz - 0.15, 1.35, 0.18, 1.00, '#f59e0b', false);
        }
        // Utility / Logistics district tucked along North highway side (`z = -1.10`)
        H.addBox(cx - 0.80, ty + 0.16, cz - 1.10, 1.90, 0.14, 0.56, '#64748b', false);
        // Green neighborhood commons at both rounded residential endcaps
        for (const dx of [-2.65, 2.65]) {
            H.addCyl(cx + dx, ty + 0.165, cz - 0.15, 0.42, 0.04, '#22c55e', false, {}, 14);
        }
        // Longitudinal maglev spine + generous parallel river & trail buffers
        H.addBox(cx, ty + 0.17, cz - 0.15, 8.9, 0.03, 0.12, '#38bdf8', false, { emissive: '#0284c7', emissiveIntensity: 0.7 });
        H.addBox(cx, ty + 0.01, cz + 2.10, 9.1, 0.025, 0.44, '#0284c7', false, { emissive: '#0ea5e9', emissiveIntensity: 0.65 });
        H.addBox(cx, ty + 0.015, cz + 1.50, 9.1, 0.03, 0.34, '#22c55e', false);
    });

    // ---- SHAPE 3: CRESCENT / RIVER-HUGGER (`x = +12.20, z = -7.80`) ----
    addShapePlinth(H, 12.20, -7.80, '3. CRESCENT / RIVER-HUGGER', 'WATERFRONT COMMERCIAL • CIVIC COVE CORE • OUTER RESIDENTIAL ARC', '#f59e0b', 1, (cx, ty, cz) => {
        // Sweeping curved river bend through center-south of plinth
        const segs = 18;
        for (let i = 0; i < segs; i++) {
            const t0 = i / segs, t1 = (i + 1) / segs;
            const x0 = -4.5 + t0 * 9.0, x1 = -4.5 + t1 * 9.0;
            const z0 = 0.85 - Math.sin(t0 * Math.PI) * 1.45;
            const z1 = 0.85 - Math.sin(t1 * Math.PI) * 1.45;
            const m = H.addBox(cx + (x0 + x1) * 0.5, ty + 0.01, cz + (z0 + z1) * 0.5, Math.hypot(x1 - x0, z1 - z0) + 0.05, 0.025, 0.52, '#0284c7', false, {
                emissive: '#0ea5e9', emissiveIntensity: 0.7
            });
            m.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
        }
        // Crescent city districts hugging the river arc:
        //  - Center focal arc (`k = 4`): Purple Civic Plaza facing the cove
        //  - Inner river-facing arc (`k = 2..6` inner strip): Amber Waterfront Commercial Promenade
        //  - Outer hillside arc: Cream Residential Neighborhoods
        //  - West outer tip (`k = 0`): Slate Utility / Logistics node
        const arcCount = 9;
        for (let k = 0; k < arcCount; k++) {
            const ang = -0.95 + (k / (arcCount - 1)) * 1.90;
            const rx = Math.sin(ang) * 2.55;
            const rz = 0.95 - Math.cos(ang) * 2.45;
            const baseCol = (k === 0) ? '#64748b' : '#e5ded0';
            const blk = H.addBox(cx + rx, ty + 0.02, cz + rz, 0.98, 0.15, 1.32, baseCol, false);
            blk.rotation.y = -ang;
            if (k === 4) {
                const civ = H.addBox(cx + rx * 0.92, ty + 0.17, cz + rz * 0.92, 0.78, 0.30, 0.72, '#a855f7', false);
                civ.rotation.y = -ang;
            } else if (k >= 2 && k <= 6) {
                const com = H.addBox(cx + rx * 0.86, ty + 0.17, cz + rz * 0.86, 0.74, 0.18, 0.54, '#f59e0b', false);
                com.rotation.y = -ang;
            }
        }
        // Green waterfront park inside the crescent cove
        H.addCyl(cx, ty + 0.015, cz + 1.35, 1.35, 0.04, '#22c55e', false, {}, 20);
    });

    // =========================================================================
    // SOUTH ROW (`z = +7.80`, signs on South outer edge facing North `-Z`)
    // =========================================================================

    // ---- SHAPE 4: TWIN-BANK CANAL CITY (`x = -12.20, z = +7.80`) ----
    addShapePlinth(H, -12.20, 7.80, '4. TWIN-BANK CANAL CITY', 'NORTH: CIVIC + COMMERCIAL + UTILITY • SOUTH: QUIET RESIDENTIAL', '#0ea5e9', -1, (cx, ty, cz) => {
        // River & lush park banks running straight through downtown center
        H.addBox(cx, ty + 0.01, cz, 9.1, 0.025, 0.56, '#0284c7', false, { emissive: '#0ea5e9', emissiveIntensity: 0.7 });
        for (const sz of [-1, 1]) {
            H.addBox(cx, ty + 0.015, cz + sz * 0.44, 9.1, 0.03, 0.32, '#22c55e', false);
            H.addBox(cx, ty + 0.02, cz + sz * 1.48, 5.20, 0.15, 1.65, '#e5ded0', false);
        }
        // NORTH BANK (`z - 1.48`): Civic Center (purple), Commercial/Mall strip (amber), Utility flank (slate)
        H.addBox(cx, ty + 0.17, cz - 1.32, 1.15, 0.28, 0.95, '#a855f7', false);
        H.addBox(cx + 1.55, ty + 0.17, cz - 1.32, 1.45, 0.18, 0.95, '#f59e0b', false);
        H.addBox(cx - 1.65, ty + 0.17, cz - 1.72, 1.45, 0.15, 0.85, '#64748b', false);
        // SOUTH BANK (`z + 1.48`): Quiet Residential Neighborhoods + pocket commons + waterfront cafe strip
        H.addBox(cx, ty + 0.17, cz + 0.92, 2.20, 0.14, 0.42, '#f59e0b', false); // riverfront cafes
        for (const px of [-1.75, 1.75]) {
            H.addCyl(cx + px, ty + 0.175, cz + 1.55, 0.38, 0.04, '#22c55e', false, {}, 14);
        }
        // 3 Signature Bridges stitching both banks together
        for (const bx of [-1.9, 0.0, 1.9]) {
            H.addBox(cx + bx, ty + 0.14, cz, 0.42, 0.06, 1.40, '#facc15', false, { emissive: '#eab308', emissiveIntensity: 0.65 });
        }
    });

    // ---- SHAPE 5: LINEAR RIDGE / SPINE BAR (`x = 0.00, z = +7.80`) ----
    addShapePlinth(H, 0.00, 7.80, '5. LINEAR RIDGE / SPINE BAR', 'CENTRAL COMMERCIAL + CIVIC SPINE • RESIDENTIAL FLANKS • WEST UTILITY', '#34d399', -1, (cx, ty, cz) => {
        // Outer walkable Residential flanks (`#e5ded0`) along both long edges
        H.addBox(cx, ty + 0.02, cz, 7.40, 0.15, 1.85, '#e5ded0', false);
        // Central Commercial / Mall corridor (`#f59e0b`) + Central Civic Node (`#a855f7`) + West Utility Cap (`#64748b`)
        H.addBox(cx + 0.45, ty + 0.17, cz, 5.20, 0.14, 0.68, '#f59e0b', false);
        H.addBox(cx + 0.20, ty + 0.31, cz, 1.10, 0.22, 0.72, '#a855f7', false);
        H.addBox(cx - 3.00, ty + 0.17, cz, 1.25, 0.15, 1.60, '#64748b', false);
        // Cyan Maglev Spine cutting straight down center
        H.addBox(cx, ty + 0.32, cz, 7.60, 0.03, 0.14, '#38bdf8', false, { emissive: '#0284c7', emissiveIntensity: 0.75 });
        // Green parks & trail hugging BOTH long faces + river far clear
        H.addBox(cx, ty + 0.015, cz - 1.35, 9.1, 0.03, 0.52, '#22c55e', false);
        H.addBox(cx, ty + 0.015, cz + 1.35, 9.1, 0.03, 0.52, '#22c55e', false);
        H.addBox(cx, ty + 0.01, cz + 2.35, 9.1, 0.025, 0.42, '#0284c7', false, { emissive: '#0ea5e9', emissiveIntensity: 0.65 });
    });

    // ---- SHAPE 6: HEXAGONAL / POLYGONAL CLUSTER (`x = +12.20, z = +7.80`) ----
    addShapePlinth(H, 12.20, 7.80, '6. HEXAGONAL / POLYGONAL CLUSTER', 'CIVIC CENTER HEX • COMMERCIAL SIDE HEXES • RESIDENTIAL & UTILITY PODS', '#c084fc', -1, (cx, ty, cz) => {
        // Distinct District Hex Pods:
        //  - Center: Civic Hex (`#a855f7`)
        //  - West & East: Commercial / Market Hexes (`#f59e0b`)
        //  - South-West & South-East (facing river): Quiet Residential Hexes (`#e5ded0` + green commons)
        //  - North (highway side): Utility & Logistics Hex (`#64748b`)
        const hexes = [
            [0.0, 0.0, 1.00, 0.28, '#a855f7'],      // Civic Center Hex
            [-1.72, -0.45, 0.94, 0.20, '#f59e0b'],  // West Commercial / Mall Hex
            [1.72, -0.45, 0.94, 0.20, '#f59e0b'],   // East Commercial / Office Hex
            [-1.02, 1.25, 0.96, 0.15, '#e5ded0'],   // SW Residential Hex
            [1.02, 1.25, 0.96, 0.15, '#e5ded0'],    // SE Residential Hex
            [0.0, -1.55, 0.88, 0.16, '#64748b']     // North Utility / Logistics Hex
        ];
        for (const [hx, hz, r, h, col] of hexes) {
            H.addCyl(cx + hx, ty + 0.02, cz + hz, r, h, col, false, {}, 6);
            if (col === '#e5ded0') {
                H.addCyl(cx + hx, ty + 0.02 + h, cz + hz, 0.34, 0.04, '#22c55e', false, {}, 6); // neighborhood green commons!
            }
        }
        // Crisp green buffers & river along South
        H.addBox(cx, ty + 0.01, cz + 2.58, 9.1, 0.025, 0.36, '#0284c7', false, { emissive: '#0ea5e9', emissiveIntensity: 0.65 });
        H.addBox(cx, ty + 0.015, cz - 2.58, 9.1, 0.03, 0.28, '#22c55e', false);
    });

    // Elevated E-W Bird's-Eye Observation Deck (`y = 4.50 m`) down the wide central promenade
    addElevatedOverlookDeck(H, {
        mode: 'ew_west_stair',
        x0: -13.00, x1: 13.00,
        z0: -1.40, z1: 1.40,
        yTop: 4.50,
        stairCenter: 0.0,
        stairW: 1.80,
        piers: [
            [-12.7, -1.15], [-12.7, 1.15],
            [-6.1, -1.15], [-6.1, 1.15],
            [0.0, -1.15], [0.0, 1.15],
            [6.1, -1.15], [6.1, 1.15],
            [12.7, -1.15], [12.7, 1.15]
        ],
        signLabel: 'INSPECT ALL 6 CITY SHAPES FROM ABOVE • [E] PROS & CONS'
    });

    // Lighting
    H.addPointLight(-12, 8.2, 0, 0xe0f2fe, 1.9, 36);
    H.addPointLight(0, 8.4, 0, 0xfef3c7, 2.0, 38);
    H.addPointLight(12, 8.2, 0, 0xe0f2fe, 1.9, 36);

    H.addPortal(20.5, 0.00, 0.0, 'MODULE 3 • 32km GREENWAY BRIDGE', '#22d3ee');
    H.addTrigger('macro_m2_next', 20.5, 0.0, 1.4, 1.4, () => api.nextStage(), true, -0.5, 2.6);

    const openReview = () => openMacroReviewPanel(api, {
        title: 'Module 2 Review • City Shapes Gallery (Pros, Cons & Sky-View Aesthetics)',
        subtitle: '6 distinct 1:400 city shapes — independent of city size or count',
        legend: MODULE2_LEGEND,
        vantages: [
            { label: 'Bird’s-Eye: Full Gallery', x: -11.5, y: 4.50, z: 0.0, yaw: Math.PI / 2, pitch: -0.35, featured: true },
            { label: '1. Circular / Radial', x: -12.2, y: 4.50, z: -1.0, yaw: 0.0, pitch: -0.62 },
            { label: '2. Elongated Oval', x: 0.0, y: 4.50, z: -1.0, yaw: 0.0, pitch: -0.62 },
            { label: '3. Crescent River-Hugger', x: 12.2, y: 4.50, z: -1.0, yaw: 0.0, pitch: -0.62 },
            { label: '4. Twin-Bank Canal', x: -12.2, y: 4.50, z: 1.0, yaw: Math.PI, pitch: -0.62 },
            { label: '5. Linear Spine Bar', x: 0.0, y: 4.50, z: 1.0, yaw: Math.PI, pitch: -0.62 },
            { label: '6. Hexagonal Cluster', x: 12.2, y: 4.50, z: 1.0, yaw: Math.PI, pitch: -0.62 }
        ],
        tabs: [
            {
                label: 'All 6 Shapes Matrix',
                heading: 'Comparing City Shapes — Ground Experience vs. Opposite-Island Sky View',
                accent: '#38bdf8',
                summary: 'In an O’Neill Cylinder, every city is viewed TWO ways: up close on the street AND hanging upside-down in the sky 8 km away from the other two islands. Mixing shapes gives each city its own architectural identity.',
                cards: [
                    { title: '1. Circular / Radial', badge: 'Classic • Best Small', accent: '#94a3b8', body: 'Iconic focal plaza & effortless ring roads, but widens fast across the 4.19 km valley and creates wedge-shaped outer blocks.' },
                    { title: '2. Elongated Oval', badge: 'Best Large Metro', accent: '#38bdf8', body: 'Stretches gracefully along the 32 km cylinder axis, preserving wide river/trail/farm flanks while feeling natural from across the cylinder.' },
                    { title: '3. Crescent River-Hugger', badge: 'Most Organic Sky-View', accent: '#f59e0b', body: 'Follows a meandering river bend like a coastal bay—gorgeous from sister islands and gives maximum waterfront park views.' },
                    { title: '4. Twin-Bank Canal', badge: 'Dramatic Waterfront', accent: '#0ea5e9', body: 'Splits across both sides of the river linked by signature bridges. Turns the river into the city’s grand central park spine.' },
                    { title: '5. Linear Ridge / Bar', badge: 'Peak Transit & Nature', accent: '#34d399', body: 'Ultra-clean Overwalk + Maglev corridor where every resident lives steps from both downtown and open greenbelt. Needs softened edges.' },
                    { title: '6. Hexagonal Cluster', badge: 'Modular & Architectural', accent: '#c084fc', body: 'Distinct honeycomb districts with flat edges that mate cleanly to rectangular Overwalk blocks and stepped hill terraces.' }
                ]
            },
            {
                label: '1. Circular / Radial',
                heading: 'Shape 1 — Circular / Radial Hub (Current Standard)',
                accent: '#94a3b8',
                summary: 'Districts layer concentrically: Civic Core (purple) in the exact center → Commercial/Mall Ring (amber) around it → Residential Neighborhoods & Pocket Parks (cream/green) in the outer ring → Utility/Freight (slate) tucked along the North highway flank.',
                pros: [
                    'Equal travel distance from every perimeter gate to the downtown core.',
                    'Intuitive landmark orientation—you always know which way is inward vs outward.',
                    'Looks clean and jewel-like from opposite islands when kept small (~1.2–1.7 km).'
                ],
                tradeoffs: [
                    'Scales poorly in width: doubling city area widens diameter across the 4.19 km valley quickly.',
                    'Curved outer rims waste corner space around rectangular Overwalk blocks & underground parking garages.',
                    'Feels repetitive if every city on the island is a circle.'
                ]
            },
            {
                label: '2. Elongated Oval',
                heading: 'Shape 2 — Elongated Oval / Stadium Corridor',
                accent: '#38bdf8',
                summary: 'Districts stretch along the 32 km axis: Civic Center (purple) in the middle flanked East & West by Commercial/Mall corridors (amber) along the Maglev spine, wrapped by Residential Wings & green endcaps (cream/green), with Utility/Freight (slate) tucked on the North highway side.',
                pros: [
                    'Scales cleanly to 4–9+ km² without pinching the river, 32 km trail, or cylinder glass strips.',
                    'Internal blocks stay cleanly rectangular (ideal for Overwalk blocks + rectangular parking garages!).',
                    'Soft curved ends look far more organic from opposite islands than a hard brick rectangle.'
                ],
                tradeoffs: [
                    'Longer end-to-end distance requires a central transit spine (or future in-city maglev stops) so far ends stay well connected.'
                ]
            },
            {
                label: '3. Crescent River-Hugger',
                heading: 'Shape 3 — Crescent / River-Hugger',
                accent: '#f59e0b',
                summary: 'Districts fan organically around the river cove: Civic Amphitheater (purple) at the center focal point, Commercial Promenade (amber) lining the inner waterfront arc, Residential Terraces (cream) rising along the outer hillside, and Utility/Logistics (slate) tucked cleanly at the far outer tip.',
                pros: [
                    'Arguably the most natural, scenic silhouette when viewed upside-down from the other two islands.',
                    'Maximizes waterfront promenade & hillside overlook views for almost every district.',
                    'Respects the river first—zero culverting or forcing the river straight.'
                ],
                tradeoffs: [
                    'Curved/stepped crescent perimeter makes rectangular street grids trickier near the inner bend.',
                    'Longer travel between the two tips of the crescent unless bridged across the cove.'
                ]
            },
            {
                label: '4. Twin-Bank Canal',
                heading: 'Shape 4 — Twin-Bank Canal City (Split Across River)',
                accent: '#0ea5e9',
                summary: 'Natural two-bank zoning split by the river park & 3 bridges: North Bank hosts Civic (purple), Commercial/Mall (amber), and Highway-side Utility (slate); South Bank stays peaceful Residential Neighborhoods (cream) with neighborhood parks and riverfront cafes.',
                pros: [
                    'Turns the river + 32 km trail into an unforgettable living centerpiece right through downtown.',
                    'Breaks up visual mass from opposite islands—reads as two graceful waterfront districts framing shimmering water instead of one solid gray block.',
                    'Natural fit for terraced river parks and waterfront cafes/shops.'
                ],
                tradeoffs: [
                    'Requires multiple bridges to avoid traffic bottlenecks between East and West banks.',
                    'Highway & freight bypass must hug one outer flank so heavy trucks do not clog downtown bridges.'
                ]
            },
            {
                label: '5. Linear Ridge / Bar',
                heading: 'Shape 5 — Linear Ridge / Spine Bar',
                accent: '#34d399',
                summary: 'Layered symmetrically around a central transit spine: Civic Hub (purple) + Commercial/Retail Strip (amber) down the center along the Maglev, flanked on BOTH sides by walkable Residential Strips (cream) stepping straight onto green trails, with Utility/Logistics (slate) capped at the West end.',
                pros: [
                    'Highest possible transit efficiency—a single straight maglev/avenue spine reaches every block.',
                    'Every resident is within a 5-minute walk of open greenbelt/trail on BOTH sides of town.',
                    '100% crisp rectangular geometry—zero wasted corner lots.'
                ],
                tradeoffs: [
                    'Can look overly rigid or artificial from opposite islands unless broken up with green cross-parks and varied rooflines.',
                    'Lacks a single grand 360° central downtown hub unless one node widens into a civic square.'
                ]
            },
            {
                label: '6. Hexagonal Cluster',
                heading: 'Shape 6 — Hexagonal / Polygonal District Cluster',
                accent: '#c084fc',
                summary: 'Each hexagonal pod serves one clear district role: Civic Center Hex (purple) at heart, East & West Commercial/Market Hexes (amber), two quiet River-facing Residential Hexes with central commons (cream/green), and a North Highway Utility/Logistics Hex (slate).',
                pros: [
                    'Unmistakable futuristic O’Neill-habitat character without looking like a sterile box.',
                    'Modular growth: you can add 3, 5, or 7 district pods cleanly to fit local terrain.',
                    'Green pockets tucked between outer facets break up the urban mass nicely from opposite islands.'
                ],
                tradeoffs: [
                    '120° avenue junctions need custom roundabout/plaza intersections between pods.',
                    'Internal rectangular blocks still need trimmed triangular plazas where they meet angled hex walls.'
                ]
            }
        ]
    });

    return {
        ...H,
        skyColor: 0x081120,
        ambientColor: 0xdbeafe,
        ambientIntensity: 0.70,
        spawn: { x: -22.2, y: 0.00, z: 0.0, yaw: Math.PI / 2, pitch: -0.06 },
        actionLabel: 'Review 6 City Shapes & Vantages [E]',
        onStageAction: openReview,
        objective: 'Climb the center Overlook Deck to inspect all 6 city shapes from 4.5 m above, or press [E] to compare each shape’s pros, cons, and opposite-island sky-view appearance.',
        openingDialogue: [
            {
                speaker: 'Concept Lab • Island Macro-Infrastructure — Module 2: City Shapes',
                text: 'Purely about shape (not count or size): compare 6 distinct 1:400 city silhouettes—Circular, Elongated Oval, Crescent River-Hugger, Twin-Bank Canal, Linear Spine Bar, and Hexagonal Cluster. Climb the center Overlook or press [E] for pros, cons, and instant overhead jumps.'
            }
        ]
    };
}
