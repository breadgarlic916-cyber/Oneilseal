/**
 * File: src/world/interiors/plans/islandMacroPlan.js
 * Hall 1A Active Implementation Plan — Island Three Macro-Infrastructure Overhaul
 *
 * Encodes the user-approved spatial & architectural plan (zero code details) + builds Hall 1A's
 * full-room 3D museum exhibition:
 *  - Centerpiece `11.5 × 2.3 m` True-Proportion 32 × 4.19 km Master Island Diorama
 *  - Close-Up Pedestal A: Single Elongated Oval City (2.7 × 1.7 km) & Corridor Hookups
 *  - Close-Up Pedestal B: Inter-City Valley Pass (Interlocking Spurs, S-Bend River & Farms)
 *  - Entrance Master Implementation Blueprint Lectern
 */

/**
 * Smooth rounded ribbon along a 2D curve `(xFn(t), zFn(t))` using GPU-batched interior cylinders.
 */
function addSmoothCurve(B, cx, y0, cz, t0, t1, steps, xFn, zFn, radius, height, color) {
    for (let i = 0; i <= steps; i++) {
        const t = t0 + (t1 - t0) * (i / steps);
        B.addCyl(cx + xFn(t), y0, cz + zFn(t), radius, height, color, false);
    }
}

/**
 * Sculpt one miniature Elongated Oval City (`wX × dZ` oriented along cylinder Z) with color-coded districts:
 *  - Residential outer stadium (`#e5ded0`) + green endcap parks (`#22c55e`)
 *  - Central Civic Core (`#a855f7`)
 *  - North/South Commercial & Mall Spine (`#f59e0b`)
 *  - Highway-side Utility / Logistics flank (`#64748b`) + adjacent Hydroponic Greenhouses (`#67e8f9`)
 */
function addOvalCityMini(B, ux, ty, uz, wX, dZ, utilitySideX = -1, hasTunnelCutaway = false) {
    const rCap = wX * 0.5;
    const midLen = Math.max(0.05, dZ - wX);
    if (!hasTunnelCutaway) {
        B.addBox(ux, ty + 0.008, uz, wX, 0.055, midLen, '#e5ded0', false);
        B.addCyl(ux, ty + 0.008, uz - midLen * 0.5, rCap, 0.055, '#e5ded0', false);
        B.addCyl(ux, ty + 0.008, uz + midLen * 0.5, rCap, 0.055, '#e5ded0', false);
    } else {
        // Split cleanly around the buried central culvert cutaway so the underground river glows through!
        B.addBox(ux - wX * 0.30, ty + 0.008, uz, wX * 0.40, 0.055, dZ * 0.88, '#e5ded0', false);
        B.addBox(ux + wX * 0.30, ty + 0.008, uz, wX * 0.40, 0.055, dZ * 0.88, '#e5ded0', false);
        B.addGlass(ux, ty + 0.048, uz, wX * 0.22, 0.014, dZ * 0.88, false);
        B.addBox(ux, ty + 0.012, uz, wX * 0.16, 0.024, dZ * 0.94, '#38bdf8', false);
    }
    // Civic Core (purple), Commercial/Mall wings (amber), Utility flank (slate)
    const coreOffX = hasTunnelCutaway ? (wX * 0.28) : 0;
    B.addBox(ux + coreOffX, ty + 0.063, uz, wX * 0.34, 0.075, midLen * 0.48, '#a855f7', false);
    for (const sz of [-1, 1]) {
        B.addBox(ux + coreOffX, ty + 0.063, uz + sz * (midLen * 0.52), wX * 0.30, 0.048, midLen * 0.42, '#f59e0b', false);
        B.addCyl(ux, ty + 0.063, uz + sz * (dZ * 0.44), rCap * 0.36, 0.016, '#22c55e', false);
    }
    // Utility / Logistics flank facing Highway + small Hydroponic Greenhouse bay right next door
    B.addBox(ux + utilitySideX * (wX * 0.36), ty + 0.063, uz, wX * 0.24, 0.042, midLen * 0.72, '#64748b', false);
    B.addGlass(ux + utilitySideX * (wX * 0.62), ty + 0.010, uz + midLen * 0.25, 0.12, 0.042, 0.22, false);
}

/**
 * Sculpt one miniature terraced Interlocking Valley Spur ridge (`3` stepped contour tiers).
 */
function addSpurMini(B, ux, ty, uz, wX, dZ, maxH) {
    const h1 = maxH * 0.36, h2 = maxH * 0.34, h3 = maxH * 0.30;
    B.addBox(ux, ty + 0.005, uz, wX, h1, dZ, '#84cc16', false); // Sunny lower orchard/meadow slope
    B.addBox(ux, ty + 0.005 + h1, uz, wX * 0.74, h2, dZ * 0.74, '#166534', false);
    B.addBox(ux, ty + 0.005 + h1 + h2, uz, wX * 0.48, h3, dZ * 0.48, '#14532d', false);
}

export const ISLAND_MACRO_IMPLEMENTATION_PLAN = {
    id: 'island_macro_overhaul_v1',
    title: 'Island Macro-Infrastructure Overhaul',
    subtitle: '4 Elongated Oval Cities • Interlocking Valley Spurs • Food-Secure Balanced Mix • Dual-Side Screened 32 km Trail',
    bannerTitle: 'ACTIVE PLAN • ISLAND MACRO-INFRASTRUCTURE',
    bannerSubtitle: '4 ELONGATED OVAL CITIES • INTERLOCKING SPURS • 28% FOOD-SECURE MIX',
    legend: [
        { color: '#a855f7', label: 'Civic Core (City Hall, Library, Plaza)' },
        { color: '#f59e0b', label: 'Commercial / Mall Spine & Regional DCs' },
        { color: '#e5ded0', label: 'Residential Stadium Wings (4.60 km²/city)' },
        { color: '#64748b', label: 'Utility / Logistics Flank (Highway Side)' },
        { color: '#0284c7', label: 'Flat Meandering River & Irrigation Lake (3.3%)' },
        { color: '#22c55e', label: '32 km Continuous Trail & Dual-Side Screens (4%)' },
        { color: '#94a3b8', label: 'Highway + Maglev Spine (2%)' },
        { color: '#ca8a04', label: 'Staple Grain Belts (18%) & Fallow Reserve (2%)' },
        { color: '#84cc16', label: 'Foothill Orchards & Pastures (5%)' },
        { color: '#67e8f9', label: 'City-Edge Hydroponic Greenhouses (3%)' },
        { color: '#14532d', label: 'Interlocking Valley Spurs & Wild Forests (44%)' }
    ],
    tabs: [
        {
            label: 'Master Plan Overview',
            heading: 'Locked-In Island Master Plan (134.1 km² per 32 × 4.19 km Strip)',
            accent: '#34d399',
            summary: 'Unifies all four approved Concept Lab decisions into one cohesive 32 km island blueprint: 4 large Elongated Oval cities spaced ~7.6 km apart, separated by staggered Interlocking Valley Spurs that hide neighboring cities while keeping the meandering river flat at ground datum, feeding the entire population with a resilient ~2.2× Food-Secure Balanced land mix.',
            metrics: [
                { k: 'Cities / Island', v: '4 Elongated Ovals (4.60 km² ea)', color: '#e5ded0' },
                { k: 'Size vs. Today', v: '2× Larger Area (2.7 × 1.7 km)', color: '#34d399' },
                { k: 'Inter-City Terrain', v: '3 Interlocking Spur Passes', color: '#22c55e' },
                { k: 'Food Margin', v: '~2.2× Surplus (28% Food)', color: '#eab308' }
            ],
            barsTitle: 'Approved 134.1 km² Space Allocation per Island Strip',
            bars: [
                { label: 'Wild Forests, Wetlands & Interlocking Valley Spurs', value: '59.0 km² (44.0%)', pct: 44, color: '#166534' },
                { label: 'Staple Grain & Open Crop Valleys', value: '24.1 km² (18.0%)', pct: 18, color: '#ca8a04' },
                { label: '4 Elongated Oval Cities (Fixed Urban Share)', value: '18.4 km² (13.7%)', pct: 13.7, color: '#e5ded0' },
                { label: 'Foothill Orchards, Vineyards & Pastures', value: '6.7 km² (5.0%)', pct: 5, color: '#84cc16' },
                { label: 'Closed-Loop Infra (Regional DCs, Silos, Compost, Power, Shuttle)', value: '6.7 km² (5.0%)', pct: 5, color: '#f59e0b' },
                { label: '32 km Continuous Trail, Arch Bridges & Natural Screens', value: '5.4 km² (4.0%)', pct: 4, color: '#22c55e' },
                { label: 'Flat Meandering River & Mid-Island Reservoir', value: '4.4 km² (3.3%)', pct: 3.3, color: '#0284c7' },
                { label: 'City-Edge Year-Round Hydroponic Greenhouses', value: '4.0 km² (3.0%)', pct: 3, color: '#67e8f9' },
                { label: 'Fallow Soil-Rotation & Seed Reserve', value: '2.7 km² (2.0%)', pct: 2, color: '#a16207' },
                { label: 'Highway + Maglev Spine', value: '2.7 km² (2.0%)', pct: 2, color: '#94a3b8' }
            ]
        },
        {
            label: 'Corridors: Highway, Trail & River',
            heading: 'Where the River, Highway, Maglev & 32 km Trail Go Across the Island',
            accent: '#38bdf8',
            summary: 'Every continuous corridor obeys a strict priority hierarchy—River first (gravity & flatness), then Valley Spurs, then Cities, then Highway/Maglev and the 32 km Trail—so nothing collides or pinches against the glass windows.',
            cards: [
                {
                    title: '1. Meandering River (Priority #1 • Flat y = 0)',
                    badge: '350 m Window Override',
                    accent: '#0284c7',
                    body: 'Winds end-to-end strictly at flat elevation with zero dams. Curves in graceful S-bends between every pair of Interlocking Valley Spurs and feeds a mid-island irrigation lake. Whenever a city sits within 350 m of a glass edge, the river cancels rim-wrapping and flows straight beneath that city inside a deep sub-road culvert tunnel.'
                },
                {
                    title: '2. Highway & Maglev Spine (West/Utility Flank)',
                    badge: 'Curves Around Spur Toes',
                    accent: '#94a3b8',
                    body: 'Runs continuously from South Endcap to North Endcap hugging the Utility/Logistics side of all 4 cities and Regional DCs—never bisecting quiet residential neighborhoods. Curves smoothly around the low toes of the Interlocking Valley Spurs so semi-trucks never climb steep hills. Maglev tracks sit beside the highway today, with reserved downtown spine right-of-way inside every oval city for future city-center stations.'
                },
                {
                    title: '3. 32 km Continuous Trail (East/Scenic Flank)',
                    badge: '3 Arch Bridges + Dual Screen',
                    accent: '#22c55e',
                    body: 'Travels end-to-end on the calm scenic side opposite the Highway, crossing the meandering river at 3 signature Cedar Arch Bridges with rest pavilions. Automatically adds a 3-layer natural screen (earth berm + staggered trees) on BOTH sides wherever the trail nears a cylinder glass edge OR skirts close to a city terrace, with occasional Curated Window Alcoves.'
                },
                {
                    title: '4. Freight & Energy Connectors',
                    badge: 'Zero Downtown Truck Clutter',
                    accent: '#f59e0b',
                    body: 'Two Regional Distribution Centers, grain silos, solar arrays, compost/water plants, and the Inter-Cylinder Shuttle Port sit directly off highway slip-ramps inside the wide agricultural aprons—keeping heavy freight moving smoothly between farms, cities, and neighboring cylinders.'
                }
            ]
        },
        {
            label: '4 Elongated Oval Cities',
            heading: 'Where the 4 Cities Sit & How Each Elongated Oval Is Zoned',
            accent: '#c084fc',
            summary: 'Consolidating from 8 small circles to 4 Elongated Oval cities (~2.7 × 1.7 km, 4.60 km² each) doubles every city’s size while opening 5–6 km of scenic countryside between neighboring urban rims and keeping a clean, balanced silhouette when viewed overhead from the other two islands.',
            cards: [
                {
                    title: 'Stationing Along the 32 km Strip',
                    badge: '~7.6 km Center-to-Center',
                    accent: '#38bdf8',
                    body: 'City 1 at ~4.2 km (West offset), City 2 at ~11.8 km (East offset), City 3 at ~19.8 km (West offset, demonstrating the River Sub-City Culvert Tunnel), and City 4 at ~27.6 km (East offset). Slight alternating offsets keep the valley skyline natural from across the cylinder.'
                },
                {
                    title: 'Internal Oval District Layout',
                    badge: '2.7 km Long × 1.7 km Wide',
                    accent: '#a855f7',
                    body: 'Civic Core (City Hall, Library, Central Plaza) anchors the exact center; Commercial & Mall wings extend North and South along the central spine; Residential Neighborhoods & green endcap commons wrap the outer oval; Utility & Logistics sit neatly along the Highway flank.'
                },
                {
                    title: 'City-Edge Fresh Produce & Transit',
                    badge: 'Walkable + Maglev-Ready',
                    accent: '#67e8f9',
                    body: 'Each city’s Utility flank pairs directly with year-round Hydroponic Greenhouses and a Highway interchange, while its opposite green flank connects seamlessly onto the 32 km Trail via screened park gateways.'
                },
                {
                    title: 'Sky-View Aesthetics From Sister Islands',
                    badge: 'Soft Curves, Zero Brick Blob',
                    accent: '#34d399',
                    body: 'Rounded oval endcaps, generous central commons, and 5–6 km green gaps between cities ensure the island looks lush and organic when hanging upside-down 8 km overhead from the other two islands.'
                }
            ]
        },
        {
            label: 'Inter-City Terrain & Farms',
            heading: 'Interlocking Valley Spurs & Food-Secure Balanced Farmland Layout',
            accent: '#eab308',
            summary: 'Each of the 3 countryside gaps between our 4 cities pairs Staggered Interlocking Valley Spurs with sunlit flat agricultural basins—100% hiding neighboring cities along the straight 32 km strip while delivering a ~2.2× food-security buffer.',
            cards: [
                {
                    title: 'Interlocking Valley Spurs (3 Passes)',
                    badge: '~50 m Forested Foothills',
                    accent: '#14532d',
                    body: 'Between each pair of cities, two offset wooded foothill ridges project from opposite cylinder glass edges so the flat y = 0 river snakes through an S-bend pass. Even looking straight down the river gap, the opposite spur closes the horizon—zero city-to-city sightlines.'
                },
                {
                    title: 'Staple Grain Valleys (18% = 24.1 km²)',
                    badge: 'Flat Sunlit Aprons',
                    accent: '#ca8a04',
                    body: 'Placed across the wide, level valley aprons between each city and the next Valley Spur toe, directly beside the Highway and Regional DCs for fast bulk harvesting and distribution.'
                },
                {
                    title: 'Orchards, Hydroponics & Fallow (10%)',
                    badge: '2.2× Resilient Buffer',
                    accent: '#84cc16',
                    body: '5% Orchards, Vineyards & Pastures hug the sunny lower slopes of the Valley Spurs; 3% Hydroponic Greenhouses sit beside each city for year-round greens; 2% Fallow Rotation fields rest soil nutrients and hold emergency seed stock.'
                },
                {
                    title: 'Living Ecological Stabilizer (44%)',
                    badge: 'Air, Water & Climate Loop',
                    accent: '#166534',
                    body: 'Dense forests crowning the Valley Spurs, river wetlands, and the mid-island irrigation lake naturally filter agricultural runoff, regulate humidity, and stabilize the habitat’s closed oxygen/carbon cycle.'
                }
            ]
        },
        {
            label: 'Phased Rollout Plan',
            heading: 'Step-by-Step World Implementation Sequence',
            accent: '#f59e0b',
            summary: 'How the island overhaul will be built in order so every later layer respects the physical geometry and sightlines established before it:',
            cards: [
                { title: 'Phase 1 • River & 350 m Window Setbacks', badge: 'Foundation', accent: '#0284c7', body: 'Establish the continuous flat-grade meandering river, mid-island irrigation reservoir, and hard 350 m glass-edge no-river setback zones.' },
                { title: 'Phase 2 • 3 Interlocking Valley Spur Passes', badge: 'Sightlines', accent: '#14532d', body: 'Sculpt the 3 pairs of staggered ~50 m wooded foothill ridges between the 4 future city sites, shaping S-bend river passes and wide flat farm aprons.' },
                { title: 'Phase 3 • 4 Elongated Oval Cities & Culverts', badge: 'Urban Core', accent: '#a855f7', body: 'Grade the 4 alternating 2.7 × 1.7 km oval terraces, build underground river culvert tunnels wherever a city lies within 350 m of glass, and zone Civic, Commercial, Residential, and Utility districts.' },
                { title: 'Phase 4 • Highway, Maglev, DCs & Shuttle Port', badge: 'Logistics', accent: '#94a3b8', body: 'Curve the highway + maglev smoothly around the spur toes linking all 4 city Utility flanks, both Regional Distribution Centers, grain silos, and the Inter-Cylinder Shuttle Port.' },
                { title: 'Phase 5 • Food-Secure Farm Belts & Greenhouses', badge: 'Food Security', accent: '#ca8a04', body: 'Fill the flat valley aprons with 18% staple grain belts, plant 5% orchards along sunny spur slopes, attach 3% hydroponic greenhouses beside cities, and designate 2% fallow rotation plots.' },
                { title: 'Phase 6 • 32 km Trail, Bridges & Dual Screens', badge: 'Recreation', accent: '#22c55e', body: 'Build the continuous end-to-end trail, install 3 Cedar Arch river-crossing bridges, add dual-side 3-layer natural screening near windows and close cities, and carve optional Curated Window Alcoves.' }
            ]
        }
    ],

    /**
     * Build Hall 1A's full spatial exhibition:
     *  - Centerpiece 11.5 × 2.3 m True-Proportion 32 km Master Island Diorama
     *  - Close-Up Pedestal A (Single Elongated Oval City & Hookups)
     *  - Close-Up Pedestal B (Interlocking Spurs Valley Pass & Farms)
     *  - Entrance Master Blueprint Lectern
     */
    buildCustomHallGeometry(B, { cx, cz, floorY }) {
        const tblH = 0.88;
        const ty = floorY + tblH + 0.04; // Top of green island valley slab

        // =====================================================================
        // 1. CENTERPIECE 32 km MASTER ISLAND DIORAMA (`cx = -20.09, cz = +14.64`)
        //    True 32.0 × 4.19 km proportion (`10.80 m × 1.42 m` island strip!)
        // =====================================================================
        B.addBox(cx, floorY, cz, 2.00, tblH - 0.08, 11.20, '#4a3423', true);
        B.addBox(cx, floorY + tblH - 0.08, cz, 2.30, 0.08, 11.50, '#1e293b', true, true);
        B.addBox(cx, floorY + tblH, cz, 1.42, 0.04, 10.80, '#166534', false);
        // Translucent cylinder glass window borders along both 32 km edges (`x = cx ± 0.74`)
        for (const sx of [-1, 1]) {
            B.addGlass(cx + sx * 0.74, ty, cz, 0.05, 0.14, 10.80, false);
        }

        // Continuous Flat Meandering River (`z ∈ [-5.3, +5.3]` local to cz) snaking through S-bends!
        const riverX = (lz) => Math.sin(lz * 0.88 + 0.4) * 0.34 + Math.cos(lz * 1.65) * 0.08;
        const trailX = (lz) => 0.42 - Math.sin(lz * 0.58 - 0.6) * 0.24;
        const hwyX = (lz) => -0.52 + Math.sin(lz * 0.72) * 0.11;

        addSmoothCurve(B, cx, ty + 0.004, cz, -5.25, 5.25, 68, riverX, (z) => z, 0.048, 0.012, '#0284c7');
        // Mid-island Irrigation Reservoir & Wetland fed by the river
        B.addCyl(cx + riverX(0.0), ty + 0.004, cz + 0.0, 0.17, 0.014, '#0284c7', false);

        // 32 km Continuous Trail (`#22c55e` + white ribbon `#f8fafc`) + 3 Golden Arch Bridges
        addSmoothCurve(B, cx, ty + 0.008, cz, -5.25, 5.25, 68, trailX, (z) => z, 0.052, 0.014, '#22c55e');
        addSmoothCurve(B, cx, ty + 0.022, cz, -5.25, 5.25, 68, trailX, (z) => z, 0.016, 0.006, '#f8fafc');
        for (const bz of [-2.85, 0.45, 3.35]) {
            B.addBox(cx + (riverX(bz) + trailX(bz)) * 0.5, ty + 0.028, cz + bz, 0.16, 0.026, 0.14, '#facc15', false);
        }

        // Highway + Maglev Spine curving smoothly around Spur toes along West/Utility flank
        addSmoothCurve(B, cx, ty + 0.008, cz, -5.20, 5.20, 64, hwyX, (z) => z, 0.032, 0.012, '#94a3b8');
        addSmoothCurve(B, cx, ty + 0.020, cz, -5.20, 5.20, 64, (z) => hwyX(z) - 0.045, (z) => z, 0.014, 0.012, '#38bdf8');

        // 4 Elongated Oval Cities (`~0.94 m × 0.58 m` = `2.7 × 1.7 km` each, spaced ~`2.65 m` = `7.6 km`!)
        // City 3 sits near West glass & showcases the Window-Boundary Tunnel Override cutaway!
        addOvalCityMini(B, cx - 0.16, ty, cz - 3.95, 0.58, 0.94, -1, false);
        addOvalCityMini(B, cx + 0.14, ty, cz - 1.32, 0.58, 0.94, -1, false);
        addOvalCityMini(B, cx - 0.24, ty, cz + 1.32, 0.58, 0.94, -1, true); // Tunnel Override!
        addOvalCityMini(B, cx + 0.16, ty, cz + 3.95, 0.58, 0.94, -1, false);

        // 3 Pairs of Staggered Interlocking Valley Spurs between the 4 cities (blocking sightlines cleanly!)
        for (const [szA, szB] of [[-2.90, -2.35], [-0.30, 0.30], [2.35, 2.90]]) {
            addSpurMini(B, cx - 0.28, ty, cz + szA, 0.78, 0.42, 0.14);
            addSpurMini(B, cx + 0.28, ty, cz + szB, 0.78, 0.42, 0.14);
        }

        // 28% Food-Secure Balanced Farm Belts (Staple Grains `#ca8a04`, Orchards `#84cc16`, Fallow `#a16207`)
        const farmPlots = [
            [-0.42, -4.85, 0.44, 0.60, '#ca8a04'], [0.36, -3.55, 0.48, 0.90, '#ca8a04'],
            [-0.40, -1.95, 0.46, 0.72, '#84cc16'], [0.38, -0.75, 0.46, 0.70, '#a16207'], // Fallow rotation!
            [-0.42, 0.65, 0.44, 0.58, '#ca8a04'],  [0.36, 1.55, 0.48, 0.92, '#ca8a04'],
            [-0.40, 3.45, 0.48, 0.88, '#84cc16'],  [0.34, 4.82, 0.48, 0.62, '#ca8a04']
        ];
        for (const [fx, fz, fw, fd, col] of farmPlots) {
            B.addBox(cx + fx, ty + 0.005, cz + fz, fw, 0.016, fd, col, false);
        }
        // Regional DCs, Grain Silos & Shuttle Port (5% Closed-Loop Infra)
        for (const [ix, iz, col] of [[-0.50, -3.15, '#f59e0b'], [-0.50, 2.05, '#f59e0b'], [0.46, -4.85, '#a855f7']]) {
            B.addBox(cx + ix, ty + 0.008, cz + iz, 0.22, 0.042, 0.16, col, false);
        }

        // =====================================================================
        // 2. COMPANION CLOSE-UP PEDESTAL A (SOUTH-WEST, `x = -24.85, z = +11.30`)
        //    Detailed Single Elongated Oval City (`2.7 × 1.7 km`) & Corridor Hookups
        // =====================================================================
        const pxW = -24.85;
        const pzA = 11.30;
        B.addBox(pxW, floorY, pzA, 2.10, tblH - 0.08, 2.10, '#4a3423', true);
        B.addBox(pxW, floorY + tblH - 0.08, pzA, 2.34, 0.08, 2.34, '#1e293b', true, true);
        B.addBox(pxW, floorY + tblH, pzA, 1.96, 0.04, 1.96, '#166534', false);
        // Large scale Oval City showing exact district zoning + Highway/Maglev + Screened Trail + Greenhouses!
        addOvalCityMini(B, pxW, ty, pzA, 0.92, 1.48, -1, false);
        B.addBox(pxW - 0.72, ty + 0.008, pzA, 0.12, 0.014, 1.90, '#94a3b8', false); // Highway on Utility flank
        B.addBox(pxW - 0.82, ty + 0.018, pzA, 0.05, 0.016, 1.90, '#38bdf8', false); // Maglev track
        B.addBox(pxW + 0.70, ty + 0.008, pzA, 0.16, 0.016, 1.90, '#22c55e', false); // 32 km Trail on East park side
        B.addBox(pxW + 0.70, ty + 0.024, pzA, 0.04, 0.008, 1.90, '#f8fafc', false);
        // Dual-side screening berm between close city edge and 32 km Trail (`x = pxW + 0.54`)
        B.addBox(pxW + 0.54, ty + 0.008, pzA, 0.10, 0.065, 1.56, '#14532d', false);
        B.addBox(pxW + 0.86, ty + 0.008, pzA, 0.10, 0.065, 1.56, '#14532d', false);

        // =====================================================================
        // 3. COMPANION CLOSE-UP PEDESTAL B (NORTH-WEST, `x = -24.85, z = +17.95`)
        //    Detailed Inter-City Valley Pass (Interlocking Spurs + S-Bend River + Farms)
        // =====================================================================
        const pzB = 17.95;
        B.addBox(pxW, floorY, pzB, 2.10, tblH - 0.08, 2.10, '#4a3423', true);
        B.addBox(pxW, floorY + tblH - 0.08, pzB, 2.34, 0.08, 2.34, '#1e293b', true, true);
        B.addBox(pxW, floorY + tblH, pzB, 1.96, 0.04, 1.96, '#166534', false);
        for (const sx of [-1, 1]) {
            B.addGlass(pxW + sx * 0.96, ty, pzB, 0.04, 0.14, 1.96, false);
        }
        // S-bend flat river + overlapping forested valley spurs + sunlit grain aprons!
        addSmoothCurve(B, pxW, ty + 0.006, pzB, -0.92, 0.92, 26, (z) => Math.sin(z * 2.4) * 0.36, (z) => z, 0.065, 0.014, '#0284c7');
        addSpurMini(B, pxW - 0.34, ty, pzB - 0.28, 1.15, 0.56, 0.22);
        addSpurMini(B, pxW + 0.34, ty, pzB + 0.28, 1.15, 0.56, 0.22);
        B.addBox(pxW - 0.52, ty + 0.006, pzB + 0.58, 0.72, 0.018, 0.62, '#ca8a04', false);
        B.addBox(pxW + 0.52, ty + 0.006, pzB - 0.58, 0.72, 0.018, 0.62, '#ca8a04', false);
        addSmoothCurve(B, pxW, ty + 0.010, pzB, -0.92, 0.92, 26, (z) => Math.sin(z * 2.4) * 0.36 - 0.14, (z) => z, 0.028, 0.012, '#94a3b8');

        // =====================================================================
        // 4. ENTRANCE MASTER BLUEPRINT LECTERN (`x = -16.10, z = +14.50`)
        // =====================================================================
        B.addBox(-16.10, floorY, 14.50, 0.62, 0.98, 0.88, '#4a3423', true, true);
        B.addBox(-16.10, floorY + 0.98, 14.50, 0.78, 0.08, 1.04, '#1e293b', true, true);
        B.addBox(-16.06, floorY + 1.06, 14.50, 0.66, 0.02, 0.92, '#0f2942', false);

        // Warm decorative corner plants framing the exhibition hall cleanly
        B.addPlant(-13.8, floorY, 22.3);
        B.addPlant(-13.8, floorY, 6.9);
    },

    /**
     * Return clickable stations & crisp CanvasTexture museum labels inside Hall 1A.
     */
    getHallStations({ cx, cz, floorY }) {
        return {
            plaques: [
                {
                    ux: cx + 1.18, y: floorY + 2.55, uz: cz, w: 5.8, h: 0.72, nx: 1, nz: 0,
                    title: 'ACTIVE PLAN • ISLAND MACRO-INFRASTRUCTURE',
                    subtitle: '4 ELONGATED OVAL CITIES • INTERLOCKING SPURS • 28% FOOD-SECURE MIX',
                    accent: '#34d399'
                },
                {
                    ux: -15.68, y: floorY + 1.48, uz: 14.50, w: 1.55, h: 0.44, nx: 1, nz: 0,
                    title: 'MASTER IMPLEMENTATION PLAN',
                    subtitle: 'PRESS [E] TO INSPECT FULL ROLLOUT',
                    accent: '#38bdf8'
                },
                {
                    ux: -23.65, y: floorY + 1.48, uz: 11.30, w: 2.15, h: 0.42, nx: 1, nz: 0,
                    title: 'CLOSE-UP A • ELONGATED OVAL CITY',
                    subtitle: 'DISTRICTS • HWY/MAGLEV • SCREENED TRAIL',
                    accent: '#c084fc'
                },
                {
                    ux: -23.65, y: floorY + 1.48, uz: 17.95, w: 2.15, h: 0.42, nx: 1, nz: 0,
                    title: 'CLOSE-UP B • INTERLOCKING SPURS',
                    subtitle: 'S-BEND RIVER • BLOCKED SIGHTLINE • FARMS',
                    accent: '#eab308'
                }
            ],
            stations: [
                {
                    ux: -16.10, uz: 14.50, tabIdx: 0,
                    label: 'Master Implementation Plan Lectern',
                    prompt: '[E] / [Tab]+Click: Read Island Macro Implementation Plan',
                    radius: 2.8, hitSize: [1.2, 1.8, 1.4]
                },
                {
                    ux: cx, uz: cz, tabIdx: 1,
                    label: '32 km Master Island Diorama',
                    prompt: '[E] / [Tab]+Click: Inspect 32 km Island Master Plan & Corridors',
                    radius: 3.2, hitSize: [2.6, 1.6, 11.6]
                },
                {
                    ux: -24.85, uz: 11.30, tabIdx: 2,
                    label: 'Close-Up A: Elongated Oval City',
                    prompt: '[E] / [Tab]+Click: Inspect 4 Elongated Oval Cities Plan',
                    radius: 2.6, hitSize: [2.5, 1.6, 2.5]
                },
                {
                    ux: -24.85, uz: 17.95, tabIdx: 3,
                    label: 'Close-Up B: Interlocking Spurs & Farms',
                    prompt: '[E] / [Tab]+Click: Inspect Inter-City Terrain & Farmland Plan',
                    radius: 2.6, hitSize: [2.5, 1.6, 2.5]
                }
            ]
        };
    }
};
