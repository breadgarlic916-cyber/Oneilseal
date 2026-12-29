/**
 * File: src/world/library/courses/architecture/partTypologiesB.js
 * Part III (Chapters 14–18) — Site & Large-Scale Architecture:
 * Landscape, Urban Master Planning, Themed Entertainment / Park Layout,
 * Industrial/Logistics & O'Neill Cylinder Habitat Architecture + Part III Assessment
 */

import { ARCH_DIAGRAMS } from './diagrams.js';

export const TYPOLOGY_UNITS_B = [
    {
        id: 'typology_landscape',
        number: 14,
        title: 'Landscape & Site Architecture',
        subtitle: 'Grading, Outdoor Rooms, Hardscape/Softscape & Edge Psychology',
        readTime: '4 min',
        whyItMatters: 'Landscape architecture is not "sprinkling trees around a building after it is done." It shapes the ground plane itself—grading slopes, managing drainage, sculpting outdoor rooms, and framing every view before you even reach a doorway.',
        sections: [
            {
                heading: 'Sculpting Outdoor Rooms (Floor, Walls & Canopy)',
                body: 'Great parks and gardens work just like indoor architecture: Paving & lawn form the Floor; low stone seat-walls, clipped hedges, and terrain berms form the Walls; and overlapping tree canopies or pergolas form the Ceiling. Without enclosure, open grass feels like an empty sports field rather than a place to linger.'
            },
            {
                heading: 'Hardscape vs. Softscape & Water Reflections',
                body: 'Balance durable Hardscape (stone plazas, paths, retaining walls, steps) with living Softscape (trees, layered shrubs, wildflowers, water). Reflecting pools double sky light and calm movement; placing benches along sheltered edges facing active paths ("the Edge Effect") ensures people actually sit and enjoy the space.'
            }
        ],
        glossary: [
            { term: 'Hardscape vs. Softscape', def: 'Built stone/timber/paving surfaces versus living planting, lawns, and water features.' },
            { term: 'The Edge Effect', def: 'People strongly prefer sitting at the sheltered perimeter of a plaza looking inward rather than exposed in the middle.' }
        ],
        habitatNote: 'City Hall\'s twin forecourt reflecting pools and perimeter stone walkways use hardscape/softscape framing to turn a civic lot into a calm ceremonial garden.'
    },
    {
        id: 'typology_urban_master_planning',
        number: 15,
        title: 'Urban Master Planning',
        subtitle: 'Districts, Street Hierarchy, Terraced Topography & Hydrology First',
        readTime: '5 min',
        whyItMatters: 'Master planning operates at city scale: orchestrating how terrain, rivers, highways, transit, civic cores, neighborhoods, and parks fit together into a single legible system that grows smoothly instead of colliding.',
        sections: [
            {
                heading: 'The Rule-First Master Planning Order',
                body: 'Never stamp fixed city layouts onto terrain and patch the collisions afterward. Real master planners solve systems in dependency order: 1) Topography & Hydrology (elevation terraces, river channels, drainage outfalls, bridge crossings); 2) Street Hierarchy (regional highway → primary boulevards → local neighborhood loops → pedestrian walkways); 3) District Zoning (civic heart, commercial main street, residential edges, industrial fringe); 4) Parcel & Block Subdivision (ensuring every single plot has clean road frontage and grade alignment).'
            },
            {
                heading: 'Kevin Lynch\'s 5 Elements of a Memorable City',
                body: 'Urban theorist Kevin Lynch proved humans navigate cities mentally using five anchors: Paths (streets/promenades), Edges (riverbanks, terrace walls, forest rims), Districts (distinct neighborhood characters), Nodes (plazas, roundabouts, transit stations), and Landmarks (tall civic domes, spires, bridges). When all five are clear, you never feel lost.'
            }
        ],
        glossary: [
            { term: 'Street Hierarchy', def: 'Separating fast regional arterials from calm local residential streets and pedestrian promenades.' },
            { term: 'Mental Map (Lynch)', def: 'Paths, Edges, Districts, Nodes, and Landmarks—the 5 cues making a city intuitive to navigate.' }
        ],
        habitatNote: 'Island Three\'s Master City Planner follows this exact order for Cascading Terraces, Meandering Riverpark, and Grand Central Parkland—solving elevation, canals, bridges, and road loops before placing plots and chargers.'
    },
    {
        id: 'typology_themed_entertainment',
        number: 16,
        title: 'Themed Entertainment & Experiential Park Layout',
        subtitle: 'Hub-and-Spoke, Visual Magnets ("Weenies"), Berming & Reveal Pacing',
        readTime: '5 min',
        diagramSvg: ARCH_DIAGRAMS.themeParkHub,
        whyItMatters: 'Whether you eventually build your own Disneyland-scale theme park, a glowing Light Garden, or a waterfront cultural boardwalk, Themed Entertainment Design is the master art of spatial storytelling and crowd choreography.',
        sections: [
            {
                heading: '1. Hub-and-Spoke + Outer Connecting Loop',
                body: 'Walt Disney perfected the Hub-and-Spoke park plan: guests enter through a nostalgic, lively Arrival Street (compressed scale, shops, anticipatory music) that opens dramatically onto a Central Hub crowned by an unmistakable landmark. Radiating spokes lead into distinct themed lands—and an outer Perimeter Loop connects neighboring lands together so guests never get trapped in dead ends.'
            },
            {
                heading: '2. Visual Magnets ("Weenies") & Sightline Screening',
                body: 'Disney Imagineers call tall focal landmarks "Weenies"—a spire, glowing pavilion, mountain peak, or Ferris wheel peeking over trees to pull guests forward naturally without ugly directional signs. Equally crucial is Sightline Control: wrapping the park and separating lands with landscaped Earth Berms and dense tree walls so a futuristic sci-fi tower never visually leaks into a quiet woodland garden.'
            },
            {
                heading: '3. Forced Perspective, Pacing & Transitional Portals',
                body: 'To make buildings feel grander without overwhelming human streets, Imagineers use Forced Perspective—building Floor 1 at 100% scale, Floor 2 at ~80%, and Floor 3 at ~65% so facades look taller while staying cozy. Between two themed lands, always insert a 15–30 m Transitional Threshold (a bridge, tunnel, curved tree path, or paving-color shift) that gently resets lighting, foliage, and atmosphere before the next big reveal!'
            }
        ],
        doAvoid: {
            doText: 'Anchor every zone with a focal landmark ("Weenie"), curve paths slightly to create reveal moments, and screen adjacent themes with berms/foliage.',
            avoidText: 'Dropping two clashing themed lands side-by-side on a flat open lawn where you can see the entire park and back-of-house fences all at once.'
        },
        glossary: [
            { term: 'Visual Magnet ("Weenie")', def: 'A tall, irresistible focal landmark guiding guest movement naturally across a park.' },
            { term: 'Berming / Sightline Screen', def: 'Raised earth mounds and layered planting blocking unwanted views of outside roads or neighboring lands.' },
            { term: 'Forced Perspective', def: 'Subtly shrinking upper-story windows and trim to make structures read taller and more monumental.' }
        ],
        habitatNote: 'When you eventually design your own Light Garden or Island Three theme park in one of the open valleys, pairing a curved entry street + central Hub + bermed themed lands + outer loop will make it feel genuinely magical.'
    },
    {
        id: 'typology_industrial_logistics',
        number: 17,
        title: 'Industrial & Logistics Architecture',
        subtitle: 'Flow-First Engineering, Turning Radii & Clear-Span Bays',
        readTime: '3 min',
        whyItMatters: 'Distribution centers, farms, ports, and power stations succeed when physics and operational flow dictate every meter—clean, legible, zero wasted maneuvers.',
        sections: [
            {
                heading: 'Vehicle Geometry Dictates the Yard',
                body: 'Semi-trucks with trailers need 15–18 m turning radii and 35–42 m deep dock aprons to back cleanly into loading bays. Good industrial architecture designs one-way freight loops around the warehouse perimeter so yard dogs, forklifts, and highway semis never deadlock head-to-head.'
            },
            {
                heading: 'Clear-Span Trusses & Human-Safe Separation',
                body: 'Inside freight halls, wide steel roof trusses eliminate interior columns so racking and forklifts move freely. Always keep pedestrian entrances, dispatch offices, and employee parking strictly separated from heavy truck aprons.'
            }
        ],
        glossary: [
            { term: 'Dock Apron', def: 'The wide paved maneuvering zone in front of truck loading bays sized for trailer swing.' },
            { term: 'One-Way Freight Loop', def: 'Unidirectional truck circulation eliminating backing conflicts and bottlenecks.' }
        ],
        habitatNote: 'Island Three\'s Valley Distribution Centers, yard-dog staging zones, and farm-to-DC highway ramps mirror real-world freight yard geometry.'
    },
    {
        id: 'typology_oneill_habitat',
        number: 18,
        title: 'O\'Neill Cylinder & Orbital Habitat Architecture',
        subtitle: 'Designing for Curved Horizons, Spin Gravity & Overhead Valleys',
        readTime: '4 min',
        diagramSvg: ARCH_DIAGRAMS.oneillHabitat,
        whyItMatters: 'You aren\'t designing on a flat Earth plain—you are building inside twin 32 km-long rotating cylinders with realistic physics. Embracing what makes Island Three physically unique creates unforgettable architecture.',
        sections: [
            {
                heading: 'The Fifth Facade Matters More Than on Earth',
                body: 'Because the cylinder curves gently upward around you, rooftops are never hidden—anyone walking in the opposite valley 8 km overhead or flying a hoverbike looks straight down onto your roofs, courtyards, and terraces. Treat rooftops as a designed "Fifth Facade" with crisp skylights, stepped gardens, solar arrays, and clean geometry.'
            },
            {
                heading: 'Upward Sightlines, Solar Mirrors & Human Warmth',
                body: 'Frame civic plazas and luxury apartment balconies to celebrate the soaring view of the opposite valleys and giant end-cap mirrors arching across the sky. Inside a colossal metallic space habitat, warm Earth-familiar materials—timber, limestone, flowing water, lush trees—keep human psychology grounded and joyful.'
            }
        ],
        glossary: [
            { term: 'Fifth Facade', def: 'The roof plane treated with the same architectural care as the four exterior walls.' },
            { term: 'Biophilic Design', def: 'Weaving daylight, plants, water, and natural wood/stone into built environments to nurture human well-being.' }
        ],
        habitatNote: 'Every terraced riverfront, sunlit rotunda, and landscaped valley park you add strengthens Island Three\'s biophilic balance between grand orbital engineering and cozy human living.'
    }
];

export const PART_TYPOLOGIES_ASSESSMENT = {
    title: 'Part III Assessment — Types of Architecture & Master Planning',
    subtitle: 'Put five-star apartments, retail malls, urban master planning, and themed park layout principles to the test.',
    questions: [
        {
            question: 'You want to design a 65 m² apartment so it feels like a five-star hotel suite. Where should you place the walk-in closet and bathroom?',
            options: [
                'Directly behind the front door so guests step straight into the bathroom.',
                'Between the open living room and the bedroom suite to act as an acoustic sound buffer while keeping a clean foyer vista to the window.',
                'In the dead center of the living room blocking the window view.'
            ],
            correctIndex: 1,
            explanation: 'Correct! Placing closets and bathrooms between living and sleeping zones creates a free acoustic buffer while keeping the entry vista focused on daylight.'
        },
        {
            question: 'Why do multi-level shopping malls carve wide open skylit atriums instead of sealing each floor solid for extra rental space?',
            options: [
                'Visual connectivity—shoppers on Floor 1 must be able to see glowing upper storefronts, balconies, and escalators or upper floors feel dead and get ignored.',
                'Because concrete slabs cannot span more than 6 meters.',
                'To keep air conditioning turned off.'
            ],
            correctIndex: 0,
            explanation: 'Exactly right! Vertical sightlines and natural skylight pull shoppers naturally upward—turning a two-story mall into one lively unified space.'
        },
        {
            question: 'In Themed Entertainment / Park Master Planning (like a Disney-style park or multi-zone attraction), what is the role of an earth Berm + dense tree line between two neighboring themed lands?',
            options: [
                'To make visitors walk uphill as much as possible.',
                'Sightline Screening—preventing buildings and colors from one themed land from visually leaking into and spoiling the immersion of the adjacent land.',
                'To hide all paths so guests need a compass.'
            ],
            correctIndex: 1,
            explanation: 'Spot on! Controlling sightlines with berms, trees, and curved transitional portals ensures each zone feels completely transportive.'
        },
        {
            question: 'Why is the "Fifth Facade" (rooftop design) especially critical inside a rotating O\'Neill Cylinder?',
            options: [
                'Because rooftops receive zero sunlight.',
                'Because the curving cylinder walls and aerial hoverbike routes expose rooftops directly to viewers across and above the valley.',
                'Because O\'Neill Cylinders have no gravity.'
            ],
            correctIndex: 1,
            explanation: 'Correct! In a curved habitat where opposite valleys arch overhead, clean roof geometry, skylights, and rooftop gardens are constantly visible.'
        }
    ]
};
