/**
 * File: src/world/interiors/plans/overwalkCityPlan.js
 * Hall 1A Active Implementation Plan — The Overwalk City (Elongated Oval Edition)
 *
 * Bridges the completed Island Macro-Infrastructure overhaul (`2.76 × 1.72 km` Elongated Oval
 * cities) with our upcoming Overwalk City build and Concept Lab Sim 3 (Block & Structure
 * Predesign). Pure architectural & spatial plan — zero code details.
 */

function addSmoothCurve(B, cx, y0, cz, t0, t1, steps, xFn, zFn, radius, height, color) {
    for (let i = 0; i <= steps; i++) {
        const t = t0 + (t1 - t0) * (i / steps);
        B.addCyl(cx + xFn(t), y0, cz + zFn(t), radius, height, color, false);
    }
}

export const OVERWALK_CITY_IMPLEMENTATION_PLAN = {
    id: 'overwalk_city_oval_v1',
    title: 'The Overwalk — Elongated Oval City Plan',
    subtitle: '2.76 × 1.72 km Oval Footprint • +5.0 m Mezzanine Overwalk • 4 Block Tiers • Sim 3 Predesign Prep',
    bannerTitle: 'ACTIVE PLAN • THE OVERWALK CITY',
    bannerSubtitle: '2.76 × 1.72 KM ELONGATED OVAL • +5.0 M MEZZANINE • BLOCK PREDESIGN PREP',
    legend: [
        { color: '#e5ded0', label: 'Level 2 Overwalk Promenade (+5.0 m) & Sky-Bridges' },
        { color: '#1e293b', label: 'Level 0 Sunken Roadways (4.52 m Semi Clearance)' },
        { color: '#64748b', label: 'Level 1 Orthogonal Under-Block Parking Garages' },
        { color: '#a855f7', label: 'Civic Core (City Hall, Library & Grassy Promenade)' },
        { color: '#f59e0b', label: 'Commercial Spine, Mall Super-Block & Mezzanine Retail' },
        { color: '#38bdf8', label: '5-Star Courtyard Apartments & Avenue Towers (Tier L)' },
        { color: '#34d399', label: 'Residential Commons Blocks (Tier M) & Rim Parks' },
        { color: '#0284c7', label: 'Sub-Road River Culvert & Terraced River Park' }
    ],
    tabs: [
        {
            label: 'Overview & Oval Fit',
            heading: 'Adapting The Overwalk to Our 2.76 × 1.72 km Elongated Oval Cities',
            accent: '#34d399',
            summary: 'Now that our 4 island cities are locked into their true 2.76 × 1.72 km Elongated Oval footprint (3.73 km² terrace), we are staging the Overwalk City with full architectural discipline—starting by predesigning standardized block sizes and structure envelopes in Concept Lab Sim 3 before replacing any live city geometry.',
            metrics: [
                { k: 'Oval City Size', v: '2,760 × 1,720 m', color: '#e5ded0' },
                { k: 'Overwalk Deck', v: '+5.00 m (+4.52 m Semi Clear)', color: '#38bdf8' },
                { k: 'Block Tiers', v: '4 Sizes (S / M / L / XL)', color: '#f59e0b' },
                { k: 'Predesign Lab', v: 'Concept Lab • Sim 3', color: '#34d399' }
            ],
            barsTitle: 'Planned Elongated Oval District Share Inside the Overwalk City',
            bars: [
                { label: 'Tier M Residential Commons & Townhouse Neighborhoods', value: '44% of Blocks', pct: 44, color: '#34d399' },
                { label: 'Tier L Mixed-Use Avenues, 5-Star Courtyard Apartments & Towers', value: '24% of Blocks', pct: 24, color: '#38bdf8' },
                { label: 'Tier XL Civic Core (City Hall, Library + Grassy Promenades) & Mall', value: '14% of Blocks', pct: 14, color: '#a855f7' },
                { label: 'Tier S Compact Rim Infill, Corner Cafes & Rim Overlook Balconies', value: '10% of Blocks', pct: 10, color: '#f59e0b' },
                { label: 'Terraced River Canal Parks & Utility/Logistics Flank', value: '8% of Blocks', pct: 8, color: '#0284c7' }
            ]
        },
        {
            label: '4 Block Tiers (Sim 3)',
            heading: 'Standardized Overwalk Block Sizes & Buildable Structure Envelopes',
            accent: '#f59e0b',
            summary: 'Every Overwalk block reserves a 4.1 m public pedestrian promenade around all 4 perimeter edges (8.2 m off gross width & depth) above its orthogonal under-block garage. Concept Lab Sim 3 • Module 1 lets you inspect all 4 tiers side-by-side and swap between Residential, Commercial, and Civic structure massings.',
            cards: [
                {
                    title: 'Tier S • Compact / Rim Block (44 × 36 m)',
                    badge: '35.8 × 27.8 m Net (995 m²)',
                    accent: '#f59e0b',
                    body: 'Fits 2–3 boutique corner shops or cafés, 3 paired row townhouses with a rear patio, or a landscaped Rim Overlook Pavilion where the orthogonal grid meets the curved oval rim.'
                },
                {
                    title: 'Tier M • Standard Block (64 × 48 m)',
                    badge: '55.8 × 39.8 m Net (2,221 m²)',
                    accent: '#34d399',
                    body: 'The primary neighborhood workhorse: fits 6 full-size detached homes (11 × 9 m) around a generous central car-free Commons with private stair bays below, OR 4 corner arcade storefronts around a market court.'
                },
                {
                    title: 'Tier L • Avenue / Mixed-Use Block (92 × 60 m)',
                    badge: '83.8 × 51.8 m Net (4,341 m²)',
                    accent: '#38bdf8',
                    body: 'Built for grand multi-wing architecture: fits a 5-star resort-style Courtyard Apartment Quadrangle wrapping a 44 × 22 m botanical garden, a Supermarket + Office Tower + Arcade row, or twin civic annexes.'
                },
                {
                    title: 'Tier XL • Civic & Anchor Super-Block (132 × 92 m)',
                    badge: '123.8 × 83.8 m Net (10,375 m²)',
                    accent: '#c084fc',
                    body: 'Dedicated landmark scale: fits City Hall (68 × 56.5 m) or Central Library (64 × 56 m) with a full 28 m grassy civic promenade frontage, the Regional Shopping Mall (108 × 68 m), or a Terraced River Canal Park.'
                }
            ]
        },
        {
            label: 'Elevation, Parking & River',
            heading: 'Locked Physical Standards From Concept Lab Sim 1',
            accent: '#38bdf8',
            summary: 'Every structure designed in Sim 3 inherits the exact vertical stack, semi-truck headroom, parking circulation, and river-respecting rules proven in Concept Lab Sim 1:',
            cards: [
                {
                    title: 'Sunken Roadways & Sky-Bridge Headroom',
                    badge: '4.52 m Clear Under Deck',
                    accent: '#38bdf8',
                    body: 'Level 0 two-lane streets sit at +0.08 m with +0.32 m curbed roadside walkways. Sky-bridge girders clear +4.60 m so full 4.075 m semi-trucks pass cleanly beneath the +5.00 m Level 2 Overwalk deck.'
                },
                {
                    title: 'Rectangular Under-Block Garages & 90° Stairs',
                    badge: '24 × 0.195 m Risers',
                    accent: '#64748b',
                    body: 'Every block rests on an orthogonal rectangular parking garage (even near curved oval edges, where leftover slivers become landscaped rim overlooks). Parallel 24-step stairs hug the retaining wall between Level 1 walkways and Level 2 promenades.'
                },
                {
                    title: 'Civic Grassy Promenades & Private Residential Bays',
                    badge: 'Zero Crowded Entrances',
                    accent: '#a855f7',
                    body: 'Major civic buildings sit back behind lush grassy promenades on XL Super-Blocks. Detached homes in Tier M Commons blocks connect downward via sealed private stairways directly to reserved under-block parking bays.'
                },
                {
                    title: 'River-Respecting Culvert & Terraced River Parks',
                    badge: 'Quiet Archway Chess Tunnels',
                    accent: '#0284c7',
                    body: 'Where the river cuts through the city, it flows cleanly through an illuminated sub-city channel (canceling garages along its footprint) and opens into 2-tier terraced riverfront parks with semicircular-arch chess rooms tucked beneath the upper promenade.'
                }
            ]
        },
        {
            label: 'Sim 3 Predesign Roadmap',
            heading: 'Step-by-Step Predesign Sequence Before Building the Live Overwalk City',
            accent: '#c084fc',
            summary: 'We will predesign and sign off each architectural kit piece inside Concept Lab Sim 3 before touching live world generation—referencing City Hall Room 1B (Code Compliance) at every step:',
            cards: [
                {
                    title: 'Module 1 • Block Size vs. Structure Scale Gallery',
                    badge: 'LIVE IN SIM 3',
                    accent: '#34d399',
                    body: 'Compare all 4 Overwalk block sizes (S / M / L / XL) at shared 1:5 scale, toggle Residential / Commercial / Civic structure massings live with [E], and walk the 1:1 true-scale floor grid & +5.0 m Overwalk balcony.'
                },
                {
                    title: 'Module 2 • Residential Block & Hotel-Grade Apartments',
                    badge: 'UPCOMING',
                    accent: '#38bdf8',
                    body: 'Predesign Overwalk-native houses (Tier M Commons + private bay stairs) and 5-star courtyard apartment architecture (Tier L) with lobbies, balconies, and Level 2 storefronts.'
                },
                {
                    title: 'Module 3 • Commercial Avenues, Retail & Mall Integration',
                    badge: 'UPCOMING',
                    accent: '#f59e0b',
                    body: 'Predesign mezzanine-level retail arcades, corner cafés, supermarket anchors, and how the Regional Mall integrates its Overwalk wrap and under-block freight docks.'
                },
                {
                    title: 'Module 4 • Civic Super-Blocks, Roundabouts & Rim Overlooks',
                    badge: 'UPCOMING',
                    accent: '#c084fc',
                    body: 'Finalize City Hall / Library XL promenade layouts, convex two-tier roundabouts, and curved oval rim overlook parks so the entire 2.76 × 1.72 km Overwalk city snaps together cleanly.'
                }
            ]
        }
    ],

    /**
     * Build Hall 1A's Overwalk City Master Exhibition:
     *  - Centerpiece Elongated Oval Overwalk City Diorama (`2.76 × 1.72 km` true proportion)
     *  - Close-Up Pedestal A: 2-Tier Overwalk Cross-Section Cutaway (Road -> Garage -> Stairs -> Level 2)
     *  - Close-Up Pedestal B: 4-Tier Overwalk Block-Size Hierarchy Mini-Matrix (S / M / L / XL)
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

        // Elongated Oval Terrace Base (`2.00 m` wide × `3.20 m` long? Scale cleanly inside `2.4 × 9.3` -> `2.04 m × 3.28 m`? Even bigger: `2.10 m × 7.60 m` oval stadium!)
        // Exact 2.76 : 1.72 = 1.605 ratio -> `wX = 2.08 m` (1.72 km), `dZ = 3.34 m`? Let's make a grand `2.08 m × 3.34 m` Oval Centerpiece OR orient 2.76 km along Z at `3.60 m` (`wX = 2.24 m`) + Highway & River approaches North & South!
        const ovW = 2.16;
        const ovMidL = 1.32; // total oval length = 1.32 + 2.16 = 3.48 m (exact 1.61:1 Elongated Oval ratio!)
        // Valley floor river & highway approaching from North & South into the Oval Overwalk City
        addSmoothCurve(B, cx, ty + 0.004, cz, -4.45, 4.45, 48, (z) => Math.sin(z * 0.65) * 0.24, (z) => z, 0.055, 0.012, '#0284c7');
        B.addBox(cx - 0.72, ty + 0.006, cz, 0.09, 0.012, 8.90, '#94a3b8', false); // Highway spine
        B.addBox(cx - 0.84, ty + 0.016, cz, 0.04, 0.014, 8.90, '#38bdf8', false); // Maglev track

        // Sunken Level 0/1 Oval City Road Base (`#1e293b`)
        B.addBox(cx, ty + 0.014, cz, ovW, 0.055, ovMidL, '#1e293b', false);
        B.addCyl(cx, ty + 0.014, cz - ovMidL * 0.5, ovW * 0.5, 0.055, '#1e293b', false);
        B.addCyl(cx, ty + 0.014, cz + ovMidL * 0.5, ovW * 0.5, 0.055, '#1e293b', false);

        // Elevated +5.0 m Level 2 Overwalk Block Grid (orthogonal rectangular blocks inside the oval!)
        const blockLayout = [
            // Civic XL Super-Block (center) + Grassy Promenade
            [0.0,   0.0,   0.54, 0.56, '#a855f7', 0.14],
            // North & South Commercial / Mall & Avenue L Blocks
            [0.0,  -0.78,  0.54, 0.44, '#f59e0b', 0.11],
            [0.0,   0.78,  0.54, 0.44, '#f59e0b', 0.11],
            // Avenue Tier L 5-Star Apartments & Towers flanking Civic Core
            [-0.58, -0.42, 0.36, 0.44, '#38bdf8', 0.17],
            [ 0.58, -0.42, 0.36, 0.44, '#38bdf8', 0.17],
            [-0.58,  0.42, 0.36, 0.44, '#38bdf8', 0.17],
            [ 0.58,  0.42, 0.36, 0.44, '#38bdf8', 0.17],
            // Outer Residential Tier M Commons Blocks
            [-0.58, -1.04, 0.34, 0.34, '#34d399', 0.08],
            [ 0.58, -1.04, 0.34, 0.34, '#34d399', 0.08],
            [-0.58,  1.04, 0.34, 0.34, '#34d399', 0.08],
            [ 0.58,  1.04, 0.34, 0.34, '#34d399', 0.08],
            // Endcap Rim Overlook Parks (North & South curved oval tips)
            [ 0.0,  -1.36, 0.46, 0.28, '#22c55e', 0.05],
            [ 0.0,   1.36, 0.46, 0.28, '#22c55e', 0.05]
        ];
        for (const [bx, bz, bw, bd, col, bh] of blockLayout) {
            // Level 1 rectangular under-block garage podium
            B.addBox(cx + bx, ty + 0.069, cz + bz, bw, 0.042, bd, '#64748b', false);
            // Level 2 limestone Overwalk deck
            B.addBox(cx + bx, ty + 0.111, cz + bz, bw + 0.04, 0.016, bd + 0.04, '#e5ded0', false);
            // Structure massing envelope atop the deck
            B.addBox(cx + bx, ty + 0.127, cz + bz, bw * 0.72, bh, bd * 0.72, col, false);
        }
        // Glowing Level 2 Sky-Bridge Spine linking blocks over sunken streets
        for (const sz of [-0.42, 0.0, 0.42]) {
            B.addBox(cx, ty + 0.113, cz + sz, 1.44, 0.012, 0.06, '#f8fafc', false);
        }
        for (const sx of [-0.58, 0.0, 0.58]) {
            B.addBox(cx + sx, ty + 0.113, cz, 0.06, 0.012, 2.35, '#f8fafc', false);
        }

        // Flanking North & South Sunlit Valley Context (32 km Greenway Trail + Farms outside the oval)
        B.addBox(cx + 0.78, ty + 0.008, cz, 0.09, 0.014, 8.90, '#22c55e', false);
        B.addBox(cx + 0.78, ty + 0.022, cz, 0.028, 0.006, 8.90, '#f8fafc', false);
        for (const fz of [-3.35, 3.35]) {
            B.addBox(cx + 0.12, ty + 0.006, cz + fz, 1.05, 0.014, 1.25, '#ca8a04', false);
        }

        // =====================================================================
        // 2. CLOSE-UP PEDESTAL A (SOUTH-WEST): 2-TIER OVERWALK CROSS-SECTION
        // =====================================================================
        const pxW = -24.85;
        const pzA = 11.30;
        B.addBox(pxW, floorY, pzA, 2.10, tblH - 0.08, 2.10, '#4a3423', true);
        B.addBox(pxW, floorY + tblH - 0.08, pzA, 2.34, 0.08, 2.34, '#1e293b', true, true);
        B.addBox(pxW, floorY + tblH, pzA, 1.96, 0.04, 1.96, '#1e293b', false);
        // Sunken central roadway + yellow centerline + semi-truck box
        B.addBox(pxW, ty + 0.004, pzA, 0.44, 0.008, 1.90, '#0f172a', false);
        B.addBox(pxW, ty + 0.012, pzA, 0.02, 0.006, 1.86, '#facc15', false);
        B.addBox(pxW + 0.10, ty + 0.012, pzA + 0.25, 0.12, 0.18, 0.56, '#f8fafc', false);
        // Flanking Level 1 curbwalks + Under-block garage podiums + Level 2 Overwalk decks & Storefronts!
        for (const side of [-1, 1]) {
            B.addBox(pxW + side * 0.36, ty + 0.004, pzA, 0.26, 0.022, 1.90, '#cbd5e1', false);
            B.addBox(pxW + side * 0.72, ty + 0.026, pzA, 0.50, 0.22, 1.86, '#64748b', false);
            B.addBox(pxW + side * 0.68, ty + 0.246, pzA, 0.62, 0.024, 1.90, '#e5ded0', false);
            B.addBox(pxW + side * 0.78, ty + 0.270, pzA, 0.36, 0.28, 1.72, side < 0 ? '#f59e0b' : '#38bdf8', false);
        }
        // Overhead Level 2 Pedestrian Sky-Bridge clearing the semi-truck below!
        B.addBox(pxW, ty + 0.246, pzA - 0.35, 0.86, 0.026, 0.28, '#e5ded0', false);
        B.addGlass(pxW, ty + 0.272, pzA - 0.48, 0.80, 0.07, 0.02, false);
        B.addGlass(pxW, ty + 0.272, pzA - 0.22, 0.80, 0.07, 0.02, false);

        // =====================================================================
        // 3. CLOSE-UP PEDESTAL B (NORTH-WEST): 4-TIER BLOCK SIZE MINI-MATRIX
        //    Previews Concept Lab Sim 3 • Module 1 (`S / M / L / XL`)
        // =====================================================================
        const pzB = 17.95;
        B.addBox(pxW, floorY, pzB, 2.10, tblH - 0.08, 2.10, '#4a3423', true);
        B.addBox(pxW, floorY + tblH - 0.08, pzB, 2.34, 0.08, 2.34, '#1e293b', true, true);
        B.addBox(pxW, floorY + tblH, pzB, 1.96, 0.04, 1.96, '#0f172a', false);
        const miniTiers = [
            [-0.54, -0.52, 0.36, 0.30, '#f59e0b', 0.10], // Tier S (44×36)
            [ 0.34, -0.52, 0.52, 0.40, '#34d399', 0.12], // Tier M (64×48)
            [-0.44,  0.34, 0.72, 0.48, '#38bdf8', 0.20], // Tier L (92×60)
            [ 0.44,  0.36, 0.88, 0.62, '#a855f7', 0.24]  // Tier XL (132×92)
        ];
        for (const [mx, mz, mw, md, col, mh] of miniTiers) {
            B.addBox(pxW + mx, ty + 0.006, pzB + mz, mw, 0.04, md, '#64748b', false);
            B.addBox(pxW + mx, ty + 0.046, pzB + mz, mw + 0.03, 0.015, md + 0.03, '#e5ded0', false);
            B.addBox(pxW + mx, ty + 0.061, pzB + mz, mw * 0.74, mh, md * 0.74, col, false);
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
                    title: 'ACTIVE PLAN • THE OVERWALK CITY',
                    subtitle: '2.76 × 1.72 KM OVAL • +5.0 M MEZZANINE • SIM 3 PREDESIGN',
                    accent: '#34d399'
                },
                {
                    ux: -15.68, y: floorY + 1.48, uz: 14.50, w: 1.55, h: 0.44, nx: 1, nz: 0,
                    title: 'OVERWALK MASTER PLAN',
                    subtitle: 'PRESS [E] TO INSPECT BLUEPRINT',
                    accent: '#38bdf8'
                },
                {
                    ux: -23.65, y: floorY + 1.48, uz: 11.30, w: 2.15, h: 0.42, nx: 1, nz: 0,
                    title: 'CLOSE-UP A • 2-TIER SECTION',
                    subtitle: 'SEMI ROAD • GARAGE • +5 M OVERWALK',
                    accent: '#38bdf8'
                },
                {
                    ux: -23.65, y: floorY + 1.48, uz: 17.95, w: 2.15, h: 0.42, nx: 1, nz: 0,
                    title: 'CLOSE-UP B • 4 BLOCK TIERS',
                    subtitle: 'S / M / L / XL • SEE SIM 3 LAB',
                    accent: '#f59e0b'
                }
            ],
            stations: [
                {
                    ux: -16.10, uz: 14.50, tabIdx: 0,
                    label: 'Overwalk Master Plan Lectern',
                    prompt: '[E] / [Tab]+Click: Read Overwalk City Implementation Plan',
                    radius: 2.8, hitSize: [1.2, 1.8, 1.4]
                },
                {
                    ux: cx, uz: cz, tabIdx: 0,
                    label: 'Elongated Oval Overwalk City Diorama',
                    prompt: '[E] / [Tab]+Click: Inspect Oval Overwalk City Master Plan',
                    radius: 3.4, hitSize: [3.0, 1.6, 10.0]
                },
                {
                    ux: -24.85, uz: 11.30, tabIdx: 2,
                    label: 'Close-Up A: 2-Tier Overwalk Section',
                    prompt: '[E] / [Tab]+Click: Inspect Elevation, Parking & River Standards',
                    radius: 2.6, hitSize: [2.5, 1.6, 2.5]
                },
                {
                    ux: -24.85, uz: 17.95, tabIdx: 1,
                    label: 'Close-Up B: 4 Overwalk Block Tiers',
                    prompt: '[E] / [Tab]+Click: Inspect 4 Block Sizes & Sim 3 Roadmap',
                    radius: 2.6, hitSize: [2.5, 1.6, 2.5]
                }
            ]
        };
    }
};
