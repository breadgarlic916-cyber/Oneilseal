/**
 * File: src/world/interiors/plans/overwalkCityPlan.js
 * Hall 1A Active Implementation Plan — The Overwalk City (v2: Complete 10-Module Production Blueprint)
 *
 * Pure architectural, zoning, circulation, and rollout plan (zero code details) bridging:
 *  - Concept Lab Sim 1 (The Overwalk Elevation, Semi Clearance, Roundabouts, River & Rim Rules)
 *  - Concept Lab Sim 2 (Completed 2.76 × 1.72 km Elongated Oval Island Macro-Infrastructure)
 *  - Concept Lab Sim 3 (All 10 Signed-Off 1:1 Tier L `92 × 60 m` Overwalk Block Modules)
 *  - Planned Two-City World Lineup (Default Starting City + The Overwalk City) & City Hall 1B/2B Swap
 */

function addSmoothCurve(B, cx, y0, cz, t0, t1, steps, xFn, zFn, radius, height, color) {
    for (let i = 0; i <= steps; i++) {
        const t = t0 + (t1 - t0) * (i / steps);
        B.addCyl(cx + xFn(t), y0, cz + zFn(t), radius, height, color, false);
    }
}

export const OVERWALK_CITY_IMPLEMENTATION_PLAN = {
    id: 'overwalk_city_oval_v2',
    title: 'The Overwalk — Elongated Oval City Plan',
    subtitle: '2-City Lineup • Unified 92 × 60 m Tier L Kit (10 Modules) • Green Rim Collar • City Hall 1B/2B Swap',
    bannerTitle: 'ACTIVE PLAN • THE OVERWALK CITY (READY)',
    bannerSubtitle: '10 LOCKED TIER L MODULES • 2-CITY LINEUP • GREEN RIM COLLAR • ROLLOUT BLUEPRINT',
    legend: [
        { color: '#e5ded0', label: 'Level 2 Overwalk Promenade (+5.0 m) & Sky-Bridges' },
        { color: '#1e293b', label: 'Level 0 Sunken Arterial Streets (4.52 m Semi Clear)' },
        { color: '#64748b', label: 'Level 1 Under-Block Garages & 4-Deck Parking Blocks (M4)' },
        { color: '#a855f7', label: 'Civic Core — City Hall (M8) & Central Library (M7)' },
        { color: '#f59e0b', label: 'Commercial Hubs — Indoor Mall (M5) & Supermarkets (M9)' },
        { color: '#38bdf8', label: 'Skyscraper Towers (M6) & Courtyard Apartments (M3)' },
        { color: '#34d399', label: 'Residential Commons Blocks (M2)' },
        { color: '#22c55e', label: 'Curved Rim Collar Pocket Parks & Overlook Balconies' },
        { color: '#0284c7', label: 'Sub-Road River (-2.26 m) & Sunken Sanctuary Parks (M10)' }
    ],
    tabs: [
        {
            label: 'Overview & City Lineup',
            heading: 'Two-City World Lineup & Unified Tier L Overwalk Blueprint',
            accent: '#34d399',
            summary: 'All 10 Overwalk block archetypes are now signed off at full 1:1 scale in Concept Lab Sim 3. When we roll out the live Overwalk City, we will retire all experimental legacy city styles—keeping ONLY the Default Starting City and The Overwalk City—while moving Code Compliance upstairs to City Hall Room 2B so the streamlined City Selection Tool sits right off the entrance in Room 1B.',
            metrics: [
                { k: 'Live City Types', v: '2 (Default + Overwalk)', color: '#34d399' },
                { k: 'Oval Terrace', v: '2,760 × 1,720 m (3.73 km²)', color: '#e5ded0' },
                { k: 'Block Standard', v: 'Unified 92 × 60 m (Tier L)', color: '#38bdf8' },
                { k: 'City Hall Swap', v: '1B Selector • 2B Compliance', color: '#f59e0b' }
            ],
            barsTitle: 'Planned Block Allocation Across ~245 Full Tier L Blocks + Green Rim Collar',
            bars: [
                { label: 'Tier L Residential Commons Neighborhoods (Module 2)', value: '42% of Blocks', pct: 42, color: '#34d399' },
                { label: 'Tier L 5-Star Courtyard Apartments (Module 3)', value: '20% of Blocks', pct: 20, color: '#38bdf8' },
                { label: 'Commercial Spine: Indoor Mall (M5), Skyscrapers (M6) & Supermarkets (M9)', value: '15% of Blocks', pct: 15, color: '#f59e0b' },
                { label: 'Dedicated 4-Deck Parking Garages (M4) Paired Beside Semi-Hub Blocks', value: '9% of Blocks', pct: 9, color: '#64748b' },
                { label: 'Sunken Sanctuary River Parks (M10) & Green Rim Collar Overlooks', value: '10% of Area', pct: 10, color: '#22c55e' },
                { label: 'Civic Core: Central Library (M7) & City Hall (M8) w/ Grassy Promenades', value: '4% of Blocks', pct: 4, color: '#a855f7' }
            ]
        },
        {
            label: '10-Module Tier L Kit',
            heading: 'Complete Locked Architectural Kit (All 10 Sim 3 Modules Verified)',
            accent: '#38bdf8',
            summary: 'Every built block in the Overwalk City uses the exact same 92 × 60 m Tier L orthogonal footprint (83.8 × 51.8 m net buildable area inset inside a 4.10 m perimeter Overwalk promenade) so every block, street, sky-bridge, and semi dock snaps together seamlessly:',
            cards: [
                {
                    title: 'Residential & Living (Modules 2 & 3)',
                    badge: 'Neighborhood Fabric',
                    accent: '#34d399',
                    body: 'Module 2 packs full multi-room 2-story detached homes around a lush car-free Commons with private stairways down to reserved garage bays. Module 3 wraps 5-star Courtyard Apartments around a botanical garden above a shared under-block parking deck.'
                },
                {
                    title: 'Dedicated 4-Deck Parking Garage (Module 4)',
                    badge: 'Visitor Parking Anchor',
                    accent: '#64748b',
                    body: 'Because the Mall, Skyscrapers, Supermarkets, and Civic buildings dedicate their under-block Level 1 to semi-truck freight & fleet access, dedicated 4-Deck Parking Garage blocks sit directly next door—connected across the street by Level 2 sky-bridges.'
                },
                {
                    title: 'Mall, Skyscrapers & Supermarkets (Modules 5, 6 & 9)',
                    badge: 'Semi-Truck Freight Hubs',
                    accent: '#f59e0b',
                    body: 'Module 5 (Indoor Mall) houses a 4-bay 53-ft semi dock below a 2-floor skylit galleria + Hoverbike flagship + 4 public restrooms. Module 6 (Skyscraper) pairs a 2-bay dock, wide mailroom & executive car stalls below Security Command & office suites. Module 9 (Supermarket) pairs a 3-bay refrigerated cold-chain dock + storage vaults below a high-bay market.'
                },
                {
                    title: 'Civic Core & Sunken Sanctuary Parks (Modules 7, 8 & 10)',
                    badge: 'Landmarks & Refuge',
                    accent: '#a855f7',
                    body: 'Modules 7 & 8 (Library & City Hall) sit behind grassy ceremonial promenades with entrance-relative Halls 1A–2D / Rooms 1A–2B. Module 10 (Sanctuary Park) removes parking completely: enclosed at street level for safety & prospect from Level 2, descending through two 17-step wall-hugging tiers to a -1.80 m river oasis with arched Quiet Chess Galleries & restrooms.'
                }
            ]
        },
        {
            label: 'Oval Zoning, River & Rim',
            heading: 'District Placement, River Corridor & What Happens to Cut-Off Rim Blocks',
            accent: '#22c55e',
            summary: 'Orthogonal 92 × 60 m blocks never get sliced into awkward wedges or half-garages at the curved oval perimeter. Every partial edge cell is deliberately turned into a continuous Green Rim Collar framing the city:',
            cards: [
                {
                    title: 'Zero Sliced Blocks — The Full-Footprint Rule',
                    badge: 'Clean Rectangular Garages',
                    accent: '#38bdf8',
                    body: 'A 92 × 60 m Tier L block is placed ONLY when all four corners of its building, Overwalk ring, curbwalk, and bounding Level 0 street fit cleanly inside the oval terrace (>= 20 m clear of the outer retaining wall). No clipped houses, no slanted parking stalls, and no overhanging overhangs.'
                },
                {
                    title: 'Edge-Clipped Slivers → Green Rim Collar & Overlooks',
                    badge: 'Safety + Panorama',
                    accent: '#22c55e',
                    body: 'Every leftover curved pocket around the oval perimeter becomes an intentional Rim Overlook Park: sculpted emerald lawns, cherry-blossom groves, shaded walking paths, and cantilevered Level 2 Rim Overlook Balconies (Concept Lab 1 Module 9) with glass railings looking out over the farms, valley spurs, and sister islands.'
                },
                {
                    title: 'Terminating Streets & Utility Rim Aprons',
                    badge: 'Zero Ugly Dead-End Stubs',
                    accent: '#94a3b8',
                    body: 'Sunken Level 0 streets approaching the oval edge curve cleanly into a smooth perimeter collector loop (or semi-safe turnaround), while highway-side rim slivers host Highway Slip-Ramp Aprons, Maglev Station forecourts, and EV Hoverbike charging plazas—never wasting an interior buildable block.'
                },
                {
                    title: 'Sub-Road River (-2.26 m) & Chained Sanctuary Parks',
                    badge: 'River-First Hierarchy',
                    accent: '#0284c7',
                    body: 'Where the meandering river passes through an Overwalk city, it stays flat at -2.26 m completely beneath Level 0 roads (+0.08 m) inside illuminated sub-road culverts—canceling under-block garages along its path and opening straight into Sunken Sanctuary Park Blocks (Module 10) right along the river spine.'
                }
            ]
        },
        {
            label: 'Streets, Freight & City Hall',
            heading: 'Three-Tier Movement, Roundabouts & Planned City Hall Room Swap',
            accent: '#f59e0b',
            summary: 'How traffic, pedestrians, freight deliveries, and in-world city switching work together cleanly once the Overwalk City goes live:',
            cards: [
                {
                    title: 'Level 0 Semi Arterials & Convex Roundabouts',
                    badge: '4.52 m Clear Under Deck',
                    accent: '#38bdf8',
                    body: 'Sunken two-lane streets (+0.08 m) and curbed roadside walkways (+0.32 m) carry cars and 4.08 m semi-trucks cleanly beneath +5.00 m Overwalk sky-bridges. Major arterial intersections use smooth Convex Two-Tier Roundabouts (Concept Lab 1 Module 2) with clear sightlines and concave stairs down to Level 1.'
                },
                {
                    title: 'Continuous Car-Free +5.0 m Overwalk Network',
                    badge: 'Walk End-to-End Safely',
                    accent: '#e5ded0',
                    body: 'Every block’s 4.10 m perimeter promenade links across sunken streets via wide pedestrian sky-bridges, while 24-step wall-hugging stairs connect down to street curbwalks. You can walk across the entire 2.76 km city—visiting Library, City Hall, Mall, Parks, and homes—without ever crossing a car lane.'
                },
                {
                    title: 'City Hall Room 1B → City Selection Tool',
                    badge: 'Fast 2-City Switch',
                    accent: '#34d399',
                    body: 'During rollout, the streamlined City Selection Tool moves right off the main Floor 1 entrance into City Hall Room 1B for instant switching between our two official cities: Default Starting City and The Overwalk City (retiring all legacy experimental layouts).'
                },
                {
                    title: 'City Hall Room 2B → Code Compliance Hall',
                    badge: 'Relocated Cleanly Upstairs',
                    accent: '#c084fc',
                    body: 'The complete City Hall Code Compliance registry moves intact from Room 1B upstairs to Room 2B, keeping one dedicated room per tool with zero duplicate terminals (SCOPE-01 / SCOPE-02).'
                }
            ]
        },
        {
            label: 'Phased Rollout Plan',
            heading: '6-Phase Implementation Sequence (Zero Live Changes Until Approved)',
            accent: '#c084fc',
            summary: 'How we will roll out the live Overwalk City step by step once you give the green light:',
            cards: [
                {
                    title: 'Phase 1 • Retire Legacy Styles & Swap City Hall 1B ↔ 2B',
                    badge: 'Clean Slate',
                    accent: '#f59e0b',
                    body: 'Prune the unused legacy city styles so only Default Starting City and The Overwalk City remain; relocate Code Compliance to Room 2B and install the 2-City Selector in Room 1B.'
                },
                {
                    title: 'Phase 2 • Oval Terrace Grid, Roundabouts & Green Rim Collar',
                    badge: 'City Skeleton',
                    accent: '#22c55e',
                    body: 'Lay down the 92 × 60 m orthogonal Level 0 road network, convex roundabouts, perimeter collector loops, -2.26 m sub-road river culvert channel, and the curved Green Rim Collar pocket parks & Overlook Balconies.'
                },
                {
                    title: 'Phase 3 • Civic Core, Commercial Freight Hubs & Parking Garages',
                    badge: 'City Anchors',
                    accent: '#a855f7',
                    body: 'Seat City Hall (M8) and Central Library (M7) in the central Civic Core, build the Indoor Mall (M5), Skyscrapers (M6), and Supermarkets (M9) along the freight spine, and pair adjacent 4-Deck Parking Garages (M4).'
                },
                {
                    title: 'Phase 4 • Sunken Sanctuary Parks, Apartments & Commons',
                    badge: 'Living Fabric',
                    accent: '#34d399',
                    body: 'Open Sunken Sanctuary Park Blocks (M10) along the river corridor, ring the core with Courtyard Apartments (M3), and fill outer neighborhoods with full multi-room Residential Commons Blocks (M2).'
                },
                {
                    title: 'Phase 5 • Sky-Bridge Mesh, Wayfinding & Highway/Trail Links',
                    badge: 'Connectivity',
                    accent: '#38bdf8',
                    body: 'Connect all Level 2 Overwalk promenades across streets with sky-bridges, add Rim Overlook staircases down to the 32 km Trail, and verify highway semi-truck slip-ramps straight into Mall/Supermarket docks.'
                },
                {
                    title: 'Phase 6 • 5-Block LOD, Zone Culling & Full Code Compliance Gate',
                    badge: 'Performance & QA',
                    accent: '#c084fc',
                    body: 'Apply 5-block distance LOD proxies, vertical tier visibility culling, and fixed 4-slot dynamic lighting for smooth FPS across the full 2.76 km terrace—and verify every block against Room 2B Code Compliance.'
                }
            ]
        }
    ],

    /**
     * Build Hall 1A's Updated Production-Ready Overwalk City Exhibition:
     *  - Centerpiece Elongated Oval Overwalk City Diorama (Uniform Tier L Blocks + Sunken River Parks + Green Rim Collar!)
     *  - Close-Up Pedestal A: 3-Elevation Cutaway (Sub-Road River -2.26 m -> Semi Road +0.08 m -> Overwalk +5.0 m)
     *  - Close-Up Pedestal B: Rim-Edge Strategy Diorama (Full 92 × 60 m Tier L Blocks + Curved Green Rim Collar & Overlook Balcony)
     *  - Entrance Master Implementation Blueprint Lectern
     */
    buildCustomHallGeometry(B, { cx, cz, floorY }) {
        const tblH = 0.88;
        const ty = floorY + tblH + 0.04;

        // =====================================================================
        // 1. CENTERPIECE ELONGATED OVAL OVERWALK CITY DIORAMA (`2.76 × 1.72 km`)
        // =====================================================================
        B.addBox(cx, floorY, cz, 2.50, tblH - 0.08, 9.60, '#4a3423', true);
        B.addBox(cx, floorY + tblH - 0.08, cz, 2.82, 0.08, 9.90, '#1e293b', true, true);
        B.addBox(cx, floorY + tblH, cz, 2.40, 0.04, 9.30, '#166534', false);

        const ovW = 2.16;
        const ovMidL = 1.32; // Exact 1.61:1 Elongated Oval ratio!
        // Valley river (-2.26 m sub-road), Highway/Maglev (West), 32 km Trail (East) & Farms
        addSmoothCurve(B, cx, ty + 0.004, cz, -4.45, 4.45, 48, (z) => Math.sin(z * 0.65) * 0.22, (z) => z, 0.055, 0.012, '#0284c7');
        B.addBox(cx - 0.78, ty + 0.006, cz, 0.09, 0.012, 8.90, '#94a3b8', false);
        B.addBox(cx - 0.90, ty + 0.016, cz, 0.04, 0.014, 8.90, '#38bdf8', false);
        B.addBox(cx + 0.82, ty + 0.008, cz, 0.09, 0.014, 8.90, '#22c55e', false);
        B.addBox(cx + 0.82, ty + 0.022, cz, 0.028, 0.006, 8.90, '#f8fafc', false);
        for (const fz of [-3.35, 3.35]) {
            B.addBox(cx + 0.12, ty + 0.006, cz + fz, 1.05, 0.014, 1.25, '#ca8a04', false);
        }

        // Green Curved Rim Collar Base (`#22c55e`) wrapping the entire oval perimeter — zero sliced blocks!
        B.addBox(cx, ty + 0.014, cz, ovW, 0.050, ovMidL, '#22c55e', false);
        B.addCyl(cx, ty + 0.014, cz - ovMidL * 0.5, ovW * 0.5, 0.050, '#22c55e', false);
        B.addCyl(cx, ty + 0.014, cz + ovMidL * 0.5, ovW * 0.5, 0.050, '#22c55e', false);

        // Sunken Level 0 Orthogonal Street Basin inset cleanly inside the Green Rim Collar (`#1e293b`)
        B.addBox(cx, ty + 0.064, cz, 1.72, 0.014, 2.38, '#1e293b', false);

        // Uniform Orthogonal 92 × 60 m Tier L Block Grid strictly inside the oval (all 10 Sim 3 archetypes!)
        const tierLBlocks = [
            // Central Spine (x = 0): Library (M7), City Hall (M8), Mall (M5), Supermarket (M9), Sanctuary Parks (M10)
            [ 0.00, -0.94, 0.44, 0.30, '#0284c7', 0.02, true],  // North Sunken Sanctuary River Park (M10)
            [ 0.00, -0.56, 0.44, 0.30, '#a855f7', 0.11, false], // Central Library (M7)
            [ 0.00, -0.18, 0.44, 0.30, '#a855f7', 0.14, false], // City Hall w/ Dome (M8)
            [ 0.00,  0.20, 0.44, 0.30, '#f59e0b', 0.12, false], // Indoor Mall & Semi Hub (M5)
            [ 0.00,  0.58, 0.44, 0.30, '#f59e0b', 0.07, false], // Supermarket Cold-Chain Hub (M9)
            [ 0.00,  0.96, 0.44, 0.30, '#0284c7', 0.02, true],  // South Sunken Sanctuary River Park (M10)
            // West Flank (x = -0.54): Parking Garages (M4), Skyscrapers (M6), Courtyard Apts (M3), Commons (M2)
            [-0.54, -0.94, 0.44, 0.30, '#34d399', 0.06, false], // Residential Commons (M2)
            [-0.54, -0.56, 0.44, 0.30, '#64748b', 0.10, false], // 4-Deck Parking Garage (M4) beside Library
            [-0.54, -0.18, 0.44, 0.30, '#38bdf8', 0.22, false], // Skyscraper Suite Tower (M6)
            [-0.54,  0.20, 0.44, 0.30, '#64748b', 0.10, false], // 4-Deck Parking Garage (M4) beside Mall
            [-0.54,  0.58, 0.44, 0.30, '#38bdf8', 0.13, false], // Courtyard Apartments (M3)
            [-0.54,  0.96, 0.44, 0.30, '#34d399', 0.06, false], // Residential Commons (M2)
            // East Flank (x = +0.54): Courtyard Apartments (M3), Skyscraper (M6) & Residential Commons (M2)
            [ 0.54, -0.94, 0.44, 0.30, '#34d399', 0.06, false],
            [ 0.54, -0.56, 0.44, 0.30, '#38bdf8', 0.13, false],
            [ 0.54, -0.18, 0.44, 0.30, '#38bdf8', 0.20, false],
            [ 0.54,  0.20, 0.44, 0.30, '#38bdf8', 0.13, false],
            [ 0.54,  0.58, 0.44, 0.30, '#34d399', 0.06, false],
            [ 0.54,  0.96, 0.44, 0.30, '#34d399', 0.06, false]
        ];
        for (const [bx, bz, bw, bd, col, bh, isPark] of tierLBlocks) {
            if (isPark) {
                // Sunken Sanctuary Park: outer +5.0 m Overwalk frame with glowing turquoise river basin recessed inside!
                B.addBox(cx + bx, ty + 0.078, cz + bz, bw, 0.042, bd, '#64748b', false);
                B.addBox(cx + bx, ty + 0.120, cz + bz, bw + 0.02, 0.014, bd + 0.02, '#e5ded0', false);
                B.addBox(cx + bx, ty + 0.124, cz + bz, bw * 0.72, 0.016, bd * 0.64, '#0284c7', false);
            } else {
                B.addBox(cx + bx, ty + 0.078, cz + bz, bw, 0.042, bd, '#64748b', false);
                B.addBox(cx + bx, ty + 0.120, cz + bz, bw + 0.02, 0.014, bd + 0.02, '#e5ded0', false);
                B.addBox(cx + bx, ty + 0.134, cz + bz, bw * 0.76, bh, bd * 0.72, col, false);
            }
        }
        // Continuous Level 2 Sky-Bridge Web + Cantilevered Rim Overlook Balconies reaching the oval rim!
        for (const sz of [-0.56, -0.18, 0.20, 0.58]) {
            B.addBox(cx, ty + 0.122, cz + sz, 1.88, 0.010, 0.05, '#f8fafc', false); // extends to Rim Overlooks!
        }
        for (const sx of [-0.54, 0.0, 0.54]) {
            B.addBox(cx + sx, ty + 0.122, cz, 0.05, 0.010, 2.38, '#f8fafc', false);
        }

        // =====================================================================
        // 2. CLOSE-UP PEDESTAL A (SOUTH-WEST): 3-ELEVATION OVERWALK + SUB-ROAD RIVER
        // =====================================================================
        const pxW = -24.85;
        const pzA = 11.30;
        B.addBox(pxW, floorY, pzA, 2.10, tblH - 0.08, 2.10, '#4a3423', true);
        B.addBox(pxW, floorY + tblH - 0.08, pzA, 2.34, 0.08, 2.34, '#1e293b', true, true);
        B.addBox(pxW, floorY + tblH, pzA, 1.96, 0.04, 1.96, '#0f172a', false);
        // Deep Sub-Road River Culvert (`y = ty + 0.004`, flowing BELOW the Level 0 road!)
        B.addBox(pxW, ty + 0.006, pzA, 0.36, 0.030, 1.90, '#0284c7', false);
        // Level 0 Sunken Arterial Road deck bridging cleanly OVER the river culvert + 53-ft Semi-Truck
        B.addBox(pxW, ty + 0.068, pzA, 0.54, 0.016, 1.90, '#1e293b', false);
        B.addBox(pxW, ty + 0.086, pzA, 0.02, 0.006, 1.86, '#facc15', false);
        B.addBox(pxW + 0.10, ty + 0.086, pzA + 0.25, 0.12, 0.16, 0.54, '#f8fafc', false);
        // Flanking Level 1 curbwalks, Under-block semi docks/garages, Level 2 Overwalk & Sky-Bridge!
        for (const side of [-1, 1]) {
            B.addBox(pxW + side * 0.40, ty + 0.068, pzA, 0.24, 0.022, 1.90, '#cbd5e1', false);
            B.addBox(pxW + side * 0.74, ty + 0.090, pzA, 0.46, 0.20, 1.86, '#64748b', false);
            B.addBox(pxW + side * 0.70, ty + 0.290, pzA, 0.58, 0.024, 1.90, '#e5ded0', false);
            B.addBox(pxW + side * 0.78, ty + 0.314, pzA, 0.34, 0.26, 1.72, side < 0 ? '#f59e0b' : '#38bdf8', false);
        }
        B.addBox(pxW, ty + 0.290, pzA - 0.35, 0.86, 0.026, 0.28, '#e5ded0', false);
        B.addGlass(pxW, ty + 0.316, pzA - 0.48, 0.80, 0.07, 0.02, false);
        B.addGlass(pxW, ty + 0.316, pzA - 0.22, 0.80, 0.07, 0.02, false);

        // =====================================================================
        // 3. CLOSE-UP PEDESTAL B (NORTH-WEST): CURVED OVAL RIM COLLAR SOLUTION
        //    Shows full 92 × 60 m orthogonal Tier L blocks stopping cleanly before the
        //    curved terrace edge, while leftover slivers become Rim Overlook Parks!
        // =====================================================================
        const pzB = 17.95;
        B.addBox(pxW, floorY, pzB, 2.10, tblH - 0.08, 2.10, '#4a3423', true);
        B.addBox(pxW, floorY + tblH - 0.08, pzB, 2.34, 0.08, 2.34, '#1e293b', true, true);
        B.addBox(pxW, floorY + tblH, pzB, 1.96, 0.04, 1.96, '#14532d', false);
        // Curved terrace retaining wall arc & green Rim Collar lawn
        B.addCyl(pxW - 0.35, ty + 0.006, pzB, 1.18, 0.055, '#22c55e', false);
        // Two FULL untouched 92 × 60 m orthogonal Tier L blocks set cleanly inside the arc
        for (const [mx, mz, col, mh] of [[-0.38, -0.34, '#34d399', 0.10], [-0.38, 0.34, '#38bdf8', 0.16]]) {
            B.addBox(pxW + mx, ty + 0.061, pzB + mz, 0.68, 0.045, 0.46, '#64748b', false);
            B.addBox(pxW + mx, ty + 0.106, pzB + mz, 0.72, 0.016, 0.50, '#e5ded0', false);
            B.addBox(pxW + mx, ty + 0.122, pzB + mz, 0.56, mh, 0.36, col, false);
        }
        // Cantilevered Level 2 Rim Overlook Balcony projecting cleanly from the street out to the green oval edge!
        B.addBox(pxW + 0.34, ty + 0.106, pzB, 0.78, 0.018, 0.24, '#e5ded0', false);
        B.addGlass(pxW + 0.72, ty + 0.124, pzB, 0.02, 0.065, 0.24, false);
        // Blossom trees & garden benches filling the curved rim sliver cleanly (zero sliced garages!)
        for (const [tx, tz] of [[0.42, -0.46], [0.56, -0.26], [0.56, 0.26], [0.42, 0.46]]) {
            B.addCyl(pxW + tx, ty + 0.061, pzB + tz, 0.09, 0.10, '#f9a8d4', false);
        }

        // =====================================================================
        // 4. ENTRANCE MASTER BLUEPRINT LECTERN (`x = -16.10, z = +14.50`)
        // =====================================================================
        B.addBox(-16.10, floorY, 14.50, 0.62, 0.98, 0.88, '#4a3423', true, true);
        B.addBox(-16.10, floorY + 0.98, 14.50, 0.78, 0.08, 1.04, '#1e293b', true, true);
        B.addBox(-16.06, floorY + 1.06, 14.50, 0.66, 0.02, 0.92, '#0f2942', false);

        B.addPlant(-13.8, floorY, 22.3);
        B.addPlant(-13.8, floorY, 6.9);
    },

    getHallStations({ cx, cz, floorY }) {
        return {
            plaques: [
                {
                    ux: cx + 1.44, y: floorY + 2.55, uz: cz, w: 5.8, h: 0.72, nx: 1, nz: 0,
                    title: 'ACTIVE PLAN • THE OVERWALK CITY (READY)',
                    subtitle: '10 TIER L MODULES • 2-CITY LINEUP • GREEN RIM COLLAR • 1B/2B SWAP',
                    accent: '#34d399'
                },
                {
                    ux: -15.68, y: floorY + 1.48, uz: 14.50, w: 1.55, h: 0.44, nx: 1, nz: 0,
                    title: 'OVERWALK ROLLOUT PLAN',
                    subtitle: 'PRESS [E] TO INSPECT 6-PHASE PLAN',
                    accent: '#38bdf8'
                },
                {
                    ux: -23.65, y: floorY + 1.48, uz: 11.30, w: 2.15, h: 0.42, nx: 1, nz: 0,
                    title: 'CLOSE-UP A • 3-TIER SECTION',
                    subtitle: 'RIVER (-2.26 M) • SEMI ROAD • +5 M DECK',
                    accent: '#38bdf8'
                },
                {
                    ux: -23.65, y: floorY + 1.48, uz: 17.95, w: 2.15, h: 0.42, nx: 1, nz: 0,
                    title: 'CLOSE-UP B • RIM COLLAR RULE',
                    subtitle: 'NO SLICED BLOCKS • OVERLOOK PARKS',
                    accent: '#22c55e'
                }
            ],
            stations: [
                {
                    ux: -16.10, uz: 14.50, tabIdx: 0,
                    label: 'Overwalk Master Rollout Plan Lectern',
                    prompt: '[E] / [Tab]+Click: Read Complete Overwalk City Implementation Plan',
                    radius: 2.8, hitSize: [1.2, 1.8, 1.4]
                },
                {
                    ux: cx, uz: cz, tabIdx: 1,
                    label: 'Elongated Oval Overwalk City Diorama',
                    prompt: '[E] / [Tab]+Click: Inspect 10-Module Tier L Overwalk Kit & Layout',
                    radius: 3.4, hitSize: [3.0, 1.6, 10.0]
                },
                {
                    ux: -24.85, uz: 11.30, tabIdx: 3,
                    label: 'Close-Up A: 3-Elevation Overwalk Section',
                    prompt: '[E] / [Tab]+Click: Inspect Streets, Freight & City Hall 1B/2B Swap',
                    radius: 2.6, hitSize: [2.5, 1.6, 2.5]
                },
                {
                    ux: -24.85, uz: 17.95, tabIdx: 2,
                    label: 'Close-Up B: Curved Oval Rim Collar Rule',
                    prompt: '[E] / [Tab]+Click: Inspect Oval Zoning, River & Edge-Clipped Rim Rule',
                    radius: 2.6, hitSize: [2.5, 1.6, 2.5]
                }
            ]
        };
    }
};
