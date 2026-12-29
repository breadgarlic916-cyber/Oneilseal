/**
 * File: src/world/library/courses/architecture/partFundamentals.js
 * Part II — Core Spatial Craft (Dimensions, Structure, Sequence, 3-Layer Lighting & Materiality)
 */

import { ARCH_DIAGRAMS } from './diagrams.js';

export const PART_FUNDAMENTALS = {
    id: 'part_fundamentals',
    label: 'Part II',
    title: 'Core Spatial Craft',
    subtitle: 'The concrete rules of human scale, structural grids, spatial sequence, layered lighting, and finishes',
    units: [
        {
            id: 'human_scale_dimensions',
            number: 4,
            title: 'Proportion, Human Scale & Exact Dimensions',
            subtitle: 'Why Real Numbers Turn Awkward Boxes Into Comfortable Rooms',
            readTime: '4 min',
            whyItMatters: 'The fastest way a 3D building feels "off" is sloppy dimensions—doors too skinny, ceilings too low for the room width, or stairs that feel like ladders. Learning real architectural dimensions immediately raises the floor of everything you design.',
            sections: [
                {
                    heading: 'Ergonomic Clearances Around the Human Body',
                    body: 'An adult human needs roughly 0.65 m of shoulder width while standing and 0.90 m while walking comfortably. That dictates real standards: interior room doors are 0.85–0.90 m wide, front entry doors 1.0–1.2 m, residential hallways at least 1.1–1.2 m (1.4 m feels generous and upscale), and dining chairs need 0.90 m pull-out clearance behind the table edge.'
                },
                {
                    heading: 'Ceiling Height Scales With Room Width',
                    body: 'A 2.4 m ceiling feels cozy in a 3 m × 3 m study, but oppressive in a 10 m wide living room. As a reliable architectural rule: keep domestic ceiling height around 2.7–3.0 m (3.2–3.6 m for luxury apartments or grand living rooms), retail floors 4.2–5.0 m, and civic halls 4.5–6.0 m+.'
                },
                {
                    heading: 'The Blondel Stair Formula',
                    body: 'Comfortable stairs obey 2 × Riser + Tread ≈ 60–64 cm (for example, 17.5 cm riser height + 28 cm tread depth). Always maintain at least 2.15 m vertical headroom above every single step—especially where one staircase passes over a basement stair.'
                }
            ],
            table: {
                caption: 'Essential Human-Scale Benchmarks',
                headers: ['Element', 'Standard', 'Upscale / Generous'],
                rows: [
                    ['Residential Door Width', '0.85 – 0.90 m', '0.95 – 1.05 m (2.2–2.4 m tall)'],
                    ['Residential Corridor', '1.10 – 1.20 m', '1.35 – 1.50 m'],
                    ['Apartment Ceiling', '2.50 – 2.70 m', '2.95 – 3.30 m'],
                    ['Kitchen Work Aisle', '1.05 – 1.20 m', '1.30 – 1.50 m'],
                    ['Stair Headroom Clearance', '2.15 m min', '2.40 m+']
                ]
            },
            glossary: [
                { term: 'Human Scale', def: 'Sizing heights, widths, and details to feel natural relative to the 1.7 m human body.' },
                { term: 'Blondel Formula', def: 'Classic ergonomic stair rule: 2R + T ≈ 60–64 cm for effortless climbing rhythm.' }
            ],
            habitatNote: 'In Island Three, your first-person avatar has a 0.45 m collision radius (0.90 m diameter) and 1.75 m eye height—matching real architectural clearances almost 1-to-1.'
        },
        {
            id: 'structural_grids_tectonics',
            number: 5,
            title: 'Structural Logic, Column Grids & Tectonics',
            subtitle: 'How Gravity, Load Paths & Repeating Structural Bays Organize Buildings',
            readTime: '4 min',
            diagramSvg: ARCH_DIAGRAMS.loadPaths,
            whyItMatters: 'Buildings look believable when their structure makes physical sense. Real architects lay out a regular Structural Grid first so columns, walls, windows, and ceiling beams align rhythmically across every floor.',
            sections: [
                {
                    heading: 'Continuous Load Paths & Vertical Alignment',
                    body: 'Every roof, slab, and occupant load must travel continuously down through beams → columns or bearing walls → foundations → ground. Stacking upper walls directly over lower walls (or keeping upper footprints within the lower floor) looks honest and grounded instead of awkwardly cantilevered.'
                },
                {
                    heading: 'Structural Bays — The Hidden Skeleton of Great Buildings',
                    body: 'Instead of placing columns randomly, commercial buildings, malls, and apartments use repeatable Structural Bays: typically 6.0 m × 6.0 m for residential concrete frames, 7.5–9.0 m for offices and retail malls (matching parking stall widths below and storefront modules above!), and 15–30 m clear-span steel trusses for warehouses and arenas.'
                },
                {
                    heading: 'Compression, Tension & Spanning Choices',
                    body: 'Post-and-Lintel works cleanly for short spans; True Masonry Arches convert gravity into pure compression (needing solid abutments for outward thrust); Triangulated Trusses span huge open interiors lightly because triangles cannot rack out of shape.'
                }
            ],
            glossary: [
                { term: 'Structural Bay', def: 'The repeating center-to-center spacing between structural columns (e.g. 6 m or 8 m grid).' },
                { term: 'Tectonics', def: 'The art of letting structural joints, columns, beams, and materials express how a building stands up.' },
                { term: 'Clear Span', def: 'An unobstructed interior width free of interior columns, usually carried by trusses or arches.' }
            ],
            habitatNote: 'Notice how the Shopping Mall\'s storefronts and upper balconies march along a crisp repeating structural rhythm—that grid is why the mall feels architecturally cohesive.'
        },
        {
            id: 'threshold_sequence',
            number: 6,
            title: 'Threshold Choreography & Spatial Sequence',
            subtitle: 'Approach → Entry → Compression → Release → Terminated Vista',
            readTime: '4 min',
            diagramSvg: ARCH_DIAGRAMS.compressionRelease,
            whyItMatters: 'Great architecture is experienced in motion over time—like music. The difference between a forgettable box and a breathtaking building is how it choreographs the 10 seconds before and after you cross the doorway.',
            sections: [
                {
                    heading: 'The Five Beats of Arrival',
                    body: '1) Approach: seeing the building\'s entry clearly framed from afar (plinth, canopy, steps). 2) Threshold: a tactile transition (porch, portico, mat, material change from concrete to warm wood or stone) signaling you left the street. 3) Compression: a slightly lower, cozier foyer that calms the eye. 4) Release: stepping out into a taller, brighter main hall or view. 5) Terminated Vista: placing a focal window, sculpture, fireplace, or warm lit feature dead ahead so your eye lands on beauty instead of drywall.'
                },
                {
                    heading: 'Prospect and Refuge',
                    body: 'Humans instinctively feel comfortable in spaces that balance Refuge (a protected back, warm lower ceiling, or framed alcove) with Prospect (an open view outward over a room, plaza, river, or valley). That is why window banquettes, mezzanine balconies, and covered porches are universally loved.'
                }
            ],
            doAvoid: {
                doText: 'Give every significant building an exterior threshold (canopy, plinth, or recessed alcove) and align every interior axis onto a focal vista.',
                avoidText: 'Cutting a flat door straight into a blank exterior wall that dumps you immediately into a dark corner or toilet door.'
            },
            glossary: [
                { term: 'Threshold', def: 'The architectural transition zone mediating outside public space and inside private/civic space.' },
                { term: 'Compression & Release', def: 'Contrasting a snug entry height against a tall main volume to amplify emotional awe.' },
                { term: 'Prospect & Refuge', def: 'Pairing a sheltered place to stand/sit (refuge) with a commanding view outward (prospect).' }
            ],
            habitatNote: 'Walking into this Central Library demonstrates all five beats: elevated sandstone terrace (approach) → deep portico & vestibule (compression) → 3-story skylit Rotunda (release) → framed study halls.'
        },
        {
            id: 'three_layer_lighting_section',
            number: 7,
            title: 'Three-Layer Lighting, Section & Acoustics',
            subtitle: 'Why Flat Overhead Grids Feel Like a DMV — And How Warm Layers Fix It',
            readTime: '4 min',
            diagramSvg: ARCH_DIAGRAMS.lightingLayers,
            whyItMatters: 'If you ask why a five-star hotel suite feels relaxing while a cheap apartment feels sterile—even with the exact same floor plan—over 60% of the answer is lighting layers, color temperature, and ceiling section.',
            sections: [
                {
                    heading: 'The Three Layers of Architectural Lighting',
                    body: '1) Ambient Layer: soft, even background glow—ideally bounced indirectly off ceilings via concealed coves or high clerestory windows rather than harsh bare bulbs. 2) Task Layer: focused pools of light where hands work (kitchen island pendants, reading lamps, drafting desk lights). 3) Accent Layer: grazing light along textured stone, wood slats, shelving niches, or artwork to create visual depth and warm shadows.'
                },
                {
                    heading: 'Color Temperature Sets the Emotional Mood',
                    body: 'Warm white (2700K–3000K) signals hospitality, rest, dining, and five-star residential luxury. Neutral daylight (3500K–4000K) signals focus, retail clarity, museums, and civic offices. Cold blue-white (5000K+) feels clinical—keep it strictly to workshops, hospitals, and industrial bays.'
                },
                {
                    heading: 'Section & Acoustic Softness',
                    body: 'Echo ruins luxury. Hard stone and glass look grand in civic atriums, but in apartments, lounges, and study halls you must balance reflective surfaces with acoustic absorbers: woven area rugs, timber slats, upholstered sofas, curtains, and stepped ceiling coffers.'
                }
            ],
            glossary: [
                { term: 'Cove Lighting', def: 'Concealed LED strips tucked inside a ceiling recess that bounce soft indirect light across the ceiling.' },
                { term: 'Wall Grazing', def: 'Aiming close accent light down textured stone, brick, or fluted wood to dramatize relief.' },
                { term: 'Color Temperature (K)', def: 'Warmth of light: 2700K golden hospitality vs. 4000K crisp workspace clarity.' }
            ],
            habitatNote: 'Notice how dropping a ceiling soffit 25–35 cm over a kitchen or foyer and tucking warm indirect glow along the edge defines rooms visually without building a single extra wall.'
        },
        {
            id: 'materiality_trim_grounding',
            number: 8,
            title: 'Materiality, Trim & Visual Grounding',
            subtitle: 'The 60-30-10 Palette Rule & Why Joints Matter More Than Colors',
            readTime: '3 min',
            whyItMatters: 'Amateur interiors either look sterile (one flat gray everywhere) or chaotic (eight competing loud textures). Professionals create calm richness by controlling material ratios and grounding every edge where two surfaces meet.',
            sections: [
                {
                    heading: 'The 60-30-10 Material & Finish Rule',
                    body: '60% Dominant Quiet Field: calm plaster, warm limestone, or continuous oak flooring that unifies the space. 30% Secondary Structural Contrast: walnut millwork, slate tile, dark bronze frames, or linen upholstery. 10% Crisp Accent: brushed brass hardware, ceramic vessels, greenery, or a single bold artwork. Restricting palettes to 3–4 honest materials makes spaces feel effortlessly cohesive.'
                },
                {
                    heading: 'Matte vs. Satin vs. Specular Contrast',
                    body: 'Even an all-neutral palette feels five-star when textures contrast: matte plaster walls + satin wood planks + honed stone countertops + crisp reflective glass and brushed metal trims.'
                },
                {
                    heading: 'Visual Grounding — Baseboards, Plinths & Reveals',
                    body: 'Whenever a wall meets a floor, a column meets a ceiling, or a building meets grass, the joint needs an intentional transition: a subtle baseboard, a recessed shadow reveal, a window sill, a stone foundation plinth, or a doorway casing. Those crisp 4–12 cm details are what convince the human eye a building is real.'
                }
            ],
            glossary: [
                { term: '60-30-10 Rule', def: 'Balancing 60% calm primary surface, 30% secondary texture, and 10% focal accent.' },
                { term: 'Shadow Reveal', def: 'A crisp 1–2 cm recessed dark gap separating wall and ceiling/floor for sleek modern detailing.' },
                { term: 'Plinth', def: 'A solid base pedestal or stone skirt anchoring a building or column visually to the ground.' }
            ],
            habitatNote: 'Look at the difference between a plain extruded box house and Island Three\'s City Hall or Library: stepped terraces, window mullions, roof cornices, and floor-to-wall material shifts do the heavy lifting.'
        }
    ],
    assessment: {
        title: 'Part II Assessment — Core Spatial Craft',
        subtitle: 'Test your grasp of human dimensions, structural grids, arrival sequence, lighting layers, and materials.',
        questions: [
            {
                question: 'Two identical apartments have the exact same walls and furniture. One feels like a five-star hotel; the other feels like an office waiting room. Which design change creates the biggest jump in luxury feel?',
                options: [
                    'Replacing flat uniform 5000K ceiling lights with 2700K 3-layer lighting (indirect cove wash + task lamps + accent grazing) and grounded warm materials.',
                    'Shrinking the corridors from 1.2 m down to 0.75 m to add closet space.',
                    'Using 8 different bright wall colors so every wall looks unique.'
                ],
                correctIndex: 0,
                explanation: 'Correct! Warm 2700K layered lighting, indirect ceiling glow, and a disciplined 60-30-10 material palette transform atmosphere far more than sheer square footage.'
            },
            {
                question: 'Why do commercial malls and multi-story buildings organize columns on a consistent Structural Bay grid (e.g., 7.5–9.0 m)?',
                options: [
                    'Because columns cannot be built closer than 7 meters apart.',
                    'It aligns vertical load paths cleanly floor-to-floor while matching repeating storefront widths, office modules, and parking bays.',
                    'It eliminates the need for exterior walls.'
                ],
                correctIndex: 1,
                explanation: 'Exactly! A repeating structural grid aligns gravity loads cleanly down to foundations while creating natural modular rhythm for storefronts, windows, and upper layouts.'
            },
            {
                question: 'In Threshold Choreography, what is a "Terminated Vista"?',
                options: [
                    'Closing off a corridor with a locked utility door.',
                    'Placing an intentional focal feature—such as a framed window, artwork, or lit niche—directly at the end of a sightline.',
                    'Building a roof terrace with no railing.'
                ],
                correctIndex: 1,
                explanation: 'Spot on. Ending a hallway or entry axis on a deliberate focal point turns walking through a building into a series of framed pictures instead of staring at blank drywall.'
            }
        ]
    }
};
