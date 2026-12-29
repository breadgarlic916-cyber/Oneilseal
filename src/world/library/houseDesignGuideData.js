/**
 * File: src/world/library/houseDesignGuideData.js
 * Central Library — Hall 1A Architectural Exhibit: "Hand-Crafted Blueprints vs. Procedural Generation"
 *
 * Explains clearly why curated, hand-crafted architectural blueprints paired with modular
 * socket-contract room templates consistently outperform freeform procedural house generators
 * in spatial realism, structural honesty, circulation clarity, and exhaustive verifiability.
 */

export const HOUSE_DESIGN_STEPS = [
    {
        step: 1,
        shortTitle: 'The Conundrum',
        title: 'Principle 1 — Why Freeform Procedural Architecture Breaks Down',
        subtitle: 'Being able to design a great building is not the same as encoding human spatial intuition into a blind generator.',
        diagramCaption: 'Combinatorial Explosion • Arbitrary Room Counts × Doors × Windows × Stairs × Roofs',
        principles: [
            'When an architect designs a house directly, every 3D relationship is held together in one closed picture: back doors clear counters, stairs clear slabs, windows align with rooms, and roofs cap the whole volume cleanly.',
            'A freeform procedural generator has to guess arbitrary combinations of floor counts, room sizes, corridors, stairs, openings, and furniture independently — causing pairwise failures like counters blocking back doors, switches on windows, or awkward leftover strips.',
            'Patching one procedural bug exposes the next unforeseen edge case. The flaw is not tuning — it is trying to invent infinite unconstrained layouts instead of authoring intentional architecture.'
        ],
        checklist: [
            'Freeform packing creates unbounded pairwise edge cases',
            'Blind rules lack holistic 3D spatial & aesthetic judgment',
            'Real architectural quality starts with deliberate design'
        ]
    },
    {
        step: 2,
        shortTitle: 'Hand-Crafted',
        title: 'Principle 2 — Holistic Spatial Intent in Hand-Crafted Blueprints',
        subtitle: 'Human-proportioned blueprints align entry sightlines, open social spaces, and natural light from the very first sketch.',
        diagramCaption: 'Closed Architectural Composition • Intentional Foyer, Open Great Room & Daylight Views',
        principles: [
            'Hand-crafted blueprints establish the Front Foyer, Open-Plan Living Room, and adjacent Kitchen as one cohesive landscape — never separated by accidental hallways or closed doors.',
            'Every room earns honest, livable proportions tuned to real furniture and walking lanes instead of stretching into leftover geometric scraps.',
            'Sightlines from the porch through the living room, kitchen, and rear garden are composed deliberately so every house feels like an architect actually drew it.'
        ],
        checklist: [
            'Intentional entry foyers clear of living & kitchen furniture',
            'Honest room proportions with zero skinny leftover strips',
            'Cohesive open-plan social flow designed as a single whole'
        ]
    },
    {
        step: 3,
        shortTitle: 'Wall Contracts',
        title: 'Principle 3 — Explicit Door, Window & Solid-Wall Contracts',
        subtitle: 'When every room slot declares its exact openings up front, furniture can never fight the architecture.',
        diagramCaption: 'Socket-Contract Walls • Explicit Exterior Doors, Interior Doors, Windows & Solid Anchors',
        principles: [
            'In a hand-crafted blueprint, every exterior door (Front, Back, Garage), interior room door, and window is declared explicitly on the building shell before a single object is placed.',
            'Kitchens never collide with a Back Door because the Back Door sits cleanly in a dedicated rear passage while counters anchor to solid or under-window walls.',
            'Tall objects (refrigerators, wardrobes, bookshelves, fireplaces) and wall switches (LumaStats) honor every declared opening automatically — zero guesswork required.'
        ],
        checklist: [
            'Universal 1.50 m entry keep-out on EVERY exterior & interior door',
            'Tall furniture (> 0.90 m) strictly excluded from window spans',
            'LumaStat switches placed on verified solid, unobstructed walls'
        ]
    },
    {
        step: 4,
        shortTitle: 'Real Roofs',
        title: 'Principle 4 — Structural Honesty & Purposeful Roof Architecture',
        subtitle: 'Blueprints match real pitched hip roofs to classic homes and clean single-rim parapets to modern stepped designs.',
        diagramCaption: 'Purposeful Roof Silhouettes • Classic Pitched Hip Roofs vs. Intentional Modern L-Wings',
        principles: [
            'Freeform box-stackers often default to flat slabs with overlapping seam rims because arbitrary upper-floor polygons cannot cleanly receive a traditional roof.',
            'Curated architectural archetypes let Classic 1F Ranches, 2F Colonials, 3F Townhouses, and Estate Villas wear crisp, traditional pitched hip roofs that harmonize with the surrounding neighborhood.',
            'When a stepped modern silhouette (like a 2-Story L-Wing with a front roof terrace) is chosen intentionally, its perimeter parapet is authored cleanly with zero interior double-rim seams.'
        ],
        checklist: [
            'Classic 1F/2F/3F blueprints wear real pitched hip roofs',
            'Modern stepped silhouettes are an intentional architectural choice',
            'Zero accidental flat roofs or overlapping parapet seam artifacts'
        ]
    },
    {
        step: 5,
        shortTitle: 'Vertical Core',
        title: 'Principle 5 — Stacked Stair Cores & Modular Basements',
        subtitle: 'Fix the vertical core once with exact 3D headroom, then scale modular underground rooms cleanly beneath it.',
        diagramCaption: 'Stacked Exterior-Wall Core • Enclosed Under-Stair Basement Door → 0–8 Underground Rooms',
        principles: [
            'Staircases are the most unforgiving 3D geometry in a house: rear-heel foot support (0.42 m) and front head reach (0.45 m) demand exact cutouts and step alignment.',
            'Hand-crafting one rock-solid stacked exterior-wall stair core across B1, F1, F2, and F3 — with solid stepped drywall enclosing the Basement Door — guarantees smooth walking UP and DOWN every flight.',
            'Beneath Floor 1, a deterministic modular basement hall cleanly serves 1 to 8 specialized underground rooms (Rec, Gym, Workshop, Laundry, Storage, Utility) off that single enclosed stairwell.'
        ],
        checklist: [
            'Stacked stair core with +0.145 m clearance on both walls',
            'Stepped solid drywall encloses the under-stair Basement Door',
            'Basement ceiling lights mounted visibly below the F1 slab underside'
        ]
    },
    {
        step: 6,
        shortTitle: 'Modular Variety',
        title: 'Principle 6 — Curated Variety Without Chaos (Kit-of-Parts)',
        subtitle: 'Combine hand-crafted architectural shells with swappable room functions and object-layout variants.',
        diagramCaption: 'Finite Kit-of-Parts • 6 Hand-Crafted Blueprints × Swappable Slot Functions × Layout Variants',
        principles: [
            'The best architectural games (and real-world modular homebuilders) separate macro architecture from interior customization: architects author the shells, and owners customize each room.',
            'Players pick the architectural blueprint that fits their lot (1F Ranch, 2F Colonial, 2F Modern L-Wing, 3F Townhouse, Dual-Living 2F, or 3F Estate Villa), then tailor each slot’s function and furniture layout.',
            'You get genuine creative freedom — Study vs. Bath, Cozy Lounge vs. Grand Hearth, Galley vs. Chef’s Island, 0 to 8 Basement Rooms — without ever risking a broken house.'
        ],
        checklist: [
            '6 distinct blueprints scaled cleanly to standard, medium & estate plots',
            'Per-slot room function & layout-variant customization',
            'Predictable lot envelopes with zero plot-count or neighbor drift'
        ]
    },
    {
        step: 7,
        shortTitle: '100% Audited',
        title: 'Principle 7 — Exhaustive 100% Verification Beats Hope',
        subtitle: 'Infinite procedural spaces can only be spot-checked. Finite hand-crafted catalogs can be verified exhaustively.',
        diagramCaption: 'Exhaustive Invariant Matrix • Every Blueprint × Every Variant × Every Basement Count Verified',
        principles: [
            'Because a freeform generator has millions of possible states, automated tests only sample a handful — leaving unseen room combinations to fail in first-person.',
            'With a finite catalog of hand-crafted blueprints and modular room variants, an automated 3D physics auditor tests 100% of every possible combination before a single house is ever built.',
            'Every combination is proven to have 0 blocked exterior or interior doors, 0 tall objects blocking windows, 0 LumaStat overlaps, and 100% walkable paths from Front Door to Back Door, Garage, upper floors, and basement.'
        ],
        checklist: [
            '100% of blueprint × variant × basement combinations verified offline',
            'Real 0.45 m player BFS from Front Door to Back, Garage & all rooms',
            'Zero furniture blocking doors; zero tall objects occluding windows'
        ]
    }
];
