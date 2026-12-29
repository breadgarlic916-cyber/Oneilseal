/**
 * File: src/world/cityHall/engineeringStandardsData.js
 * City Hall Room 2B — Engineering Standards & Build Verification Registry
 *
 * Categorized design-QA reference archive cataloguing recurring failure modes,
 * engineering standards, fixes applied across the project, and mandatory pre-ship
 * verification checks. Organized by the type of world/system change requested so
 * future planning and implementation passes can reference specific categories or rule IDs.
 */

export const STANDARDS_CATEGORIES = [
    {
        id: 'macro_land',
        code: 'LAND',
        title: 'Macro Land & Zoning',
        subtitle: 'Lakes, farmland, city footprints, window setbacks & facility separation',
        accent: '#34d399',
        entries: [
            {
                id: 'LAND-01',
                title: 'Natural Lakes Overlapping Agricultural Fields',
                severity: 'Critical',
                source: 'Valley Macro Layout',
                pitfall: 'Macro grain, fallow, or orchard rectangles painted or spawned over carved lake basins and sandy beaches, leaving crop rows visible under lake water.',
                standard: 'Carve lake exclusions in both interval subtraction and OBB validation using full water + beach + meadow clearance (L.r * 1.55 + 185 m). Paint lake shorelines after agricultural belts in createValleyTexture as defense-in-depth.',
                verify: 'Assert minLakeFarmMarginPastBeach >= 200 m across all 6 valleys (Cylinders A & B) and verify zero terrain dips (< +2.6 m) inside agricultural zones.'
            },
            {
                id: 'LAND-02',
                title: 'Industrial / Greenhouse Complexes Crowding Scenic Trails',
                severity: 'High',
                source: 'Valley Macro Layout',
                pitfall: 'City-edge hydroponic complexes defaulting to the same wide valley flank as the 32 km greenway trail and rendering as unrecognizable opaque white boxes on a blurry blue pad.',
                standard: 'Detect which flank of each city the 32 km trail occupies and place hydroponic complexes on the opposite flank (>= 260 m trail pad). Build pitched translucent glass greenhouses (depthWrite: false) with aluminum ribs and visible green interior crop rows.',
                verify: 'Assert 100% of hydroponic sites sit clear of the trail (>= 260 m) and visually inspect 3D greenhouse glazing and crop visibility.'
            },
            {
                id: 'LAND-03',
                title: 'Distribution Center & Farm Yard Overlaps',
                severity: 'Critical',
                source: 'Valley Macro Layout',
                pitfall: 'Regional Distribution Centers and interactive haulable farms placed on the same highway segment or overlapping macro agricultural belts.',
                standard: 'Assign interactive farms strictly to non-DC highway segments via SpatialRegistry OBB clearance, and subtract DCs, farms, EV stops, and hydro-pumps before placing macro farmland.',
                verify: 'Assert 0 OBB collisions across all DCs, farms, EV stops, pumps, and macro agricultural zones in both cylinders.'
            },
            {
                id: 'LAND-04',
                title: 'City Terrace Shape & Window-Setback Drift',
                severity: 'High',
                source: 'Valley Macro Layout',
                pitfall: 'Terrain plateaus, perimeter retaining walls, road decals, and lot planners using mismatched circular vs. oval radii, or cities/rivers encroaching on cylinder window strips.',
                standard: 'Drive terrain elevation, exposed concrete retaining walls, city street decals, and plotPlanner clipping from one single signed oval rim function (cityWorldSignedRimDist) with >= 350 m window setback, keeping green lawn margins cleanly clear of canal bridge edges (no perimeter ring road decal).',
                verify: 'Verify oval perimeter wall, terrain plateau, road decals, and plots align flush around all 24 cities with zero window intrusion.'
            }
        ]
    },
    {
        id: 'corridors',
        code: 'CORR',
        title: 'Highways, Bridges, Maglev & Trails',
        subtitle: 'Smooth viaducts, walkable ramps, Maglev pillars & trail-highway crossings',
        accent: '#38bdf8',
        entries: [
            {
                id: 'CORR-01',
                title: 'Stepped ("Riemann Sum") Ramps, Viaducts & Arch Bridges',
                severity: 'Critical',
                source: 'Valley Macro Layout',
                pitfall: 'Approximating sloped highway approaches, bridge approach ramps, or curved steel arches with discrete axis-aligned boxes, producing visible stair-stepped ridges.',
                standard: 'Extrude continuous tangent-aligned BufferGeometry ribbons/tubes for sloped highway viaducts, parapets, stone bridge approaches, and 28-segment curved steel arch ribs.',
                verify: 'Render 3D WebGL side-profile views of city approach viaducts and trail arch bridges confirming smooth continuous profiles with zero stepping.'
            },
            {
                id: 'CORR-02',
                title: 'Paper-Thin / Unwalkable Ramps & Missing Bridge Collision',
                severity: 'Critical',
                source: 'Valley Macro Layout',
                pitfall: 'Visual road ramps or trail bridge approaches built as thin floating strips with no grounded substructure or missing walkable boxCols so the player falls through or hits an unclimable ledge.',
                standard: 'Ground every elevated deck down into renderedTerrainH with solid masonry/concrete skirts and generate dense continuous OBB deck colliders (2.4–2.5 m slices) meeting the main bridge/city deck seamlessly.',
                verify: 'Run automated longitudinal walk-test along boxCols asserting gaps === 0 and maxStep <= 0.22 m end-to-end.'
            },
            {
                id: 'CORR-03',
                title: 'Maglev Support Pillars & Street Lamps Standing on Trails',
                severity: 'Critical',
                source: 'Valley Macro Layout',
                pitfall: 'Fixed 36 m Maglev guideway pillar intervals and 48 m highway lamps placing solid concrete piers or poles directly in the middle of the 32 km greenway path.',
                standard: 'Check every Maglev pillar against trailDistAt: shift piers cleanly along t (>= 12.8 m trail clearance) or build a wide straddle portal bent flanking both trail edges with an overhead crosshead beam. Skip highway lamps within 13 m of crossings.',
                verify: 'Assert 0 Maglev pillars or highway lamps within 11.5 m of the 32 km trail centerline across all segments in Cylinders A & B.'
            },
            {
                id: 'CORR-04',
                title: 'Trails Cutting Through Cities or Slicing Blindly Across Roads',
                severity: 'Critical',
                source: 'Valley Macro Layout',
                pitfall: 'Linear trails cutting through or beneath elevated city terraces, or trail path ribbons smearing straight over highway asphalt and yellow centerlines with no crossing geometry.',
                standard: 'Pre-commit wide city bypass flanks (>= 235 m rim clearance) before planning farms. At highway grade crossings, tuck trail ribbons below road asphalt (0.05 vs. 0.14), pause trail trees/lights/berms, and build zebra crosswalks, emerald bike lanes, and amber signal beacons nudged clear of the path.',
                verify: 'Assert 0 city terrace penetrations and visually inspect trail-highway crossings in 3D for crisp crosswalks and unobstructed lanes.'
            },
            {
                id: 'CORR-05',
                title: 'Trail Divider Layout & Maglev Station Access Clearance',
                severity: 'Standard',
                source: 'Valley Macro Layout',
                pitfall: 'Planting shade trees down the narrow center median between dual trail paths, omitting hoverbike EV spacing, or placing Maglev stations too close to sloped city approach ramps.',
                standard: 'Place warm light posts in the center median (lat = 0) and stagger shade trees on the outside shoulders (lat = ±8.2 m) clear of EV stations (~1.75 km arc spacing) and rest pavilions. Seat Maglev stations past flat ramp exits with grounded concrete aprons.',
                verify: 'Confirm center median lamps, outer shoulder trees, EV station arc spacing, and flat station apron access.'
            }
        ]
    },
    {
        id: 'water_edges',
        code: 'WATER',
        title: 'Canals, Quays & Retaining Walls',
        subtitle: 'Portal corner clipping, seawall slabs, bridges & storm outfalls',
        accent: '#60a5fa',
        entries: [
            {
                id: 'WATER-01',
                title: 'Backing Slabs Protruding Past Seawalls Into Open Canals',
                severity: 'Critical',
                source: 'Valley Macro Layout',
                pitfall: 'Inward terrace retaining-wall backing slabs extending past QUAY_WALL_DIST at oblique oval-to-canal portal corners, leaving floating gray concrete rectangles inside the river canal.',
                standard: 'Validate all 9 OBB sample points (4 corners, 4 edge midpoints, center) of every perimeter backing slab against perpRiverDist >= QUAY_WALL_DIST + 0.9, trimming or skipping corner segments where canal-parallel quay slabs already cover the deck.',
                verify: 'Verify 0 backing-slab vertices inside QUAY_WALL_DIST and inspect 3D WebGL close-ups of city canal portal corners.'
            },
            {
                id: 'WATER-02',
                title: 'Road Rings Cut Off by Canals Without Matching Bridges',
                severity: 'High',
                source: 'Terraced City & Quays',
                pitfall: 'Circular or grid roads terminating abruptly at an open city canal, or waterfront safety guardrails running straight across bridge openings.',
                standard: 'Build continuous curved/spanning canal bridges wherever a city road crosses the river, complete with grounded piers, storm-outfall water flow, and binary-clipped waterfront railings terminating cleanly into bridge newel posts.',
                verify: 'Check every road-canal crossing for continuous drivable/walkable deck, zero railing obstructions, and active storm outfall flow.'
            }
        ]
    },
    {
        id: 'interiors_ui',
        code: 'INT',
        title: 'Interiors, Glass, Z-Fighting & Signage',
        subtitle: 'Coplanar surfaces, transparent rails, stair clearance, doors & text',
        accent: '#f59e0b',
        entries: [
            {
                id: 'INT-01',
                title: 'Coplanar Z-Fighting on Floors, Beams, Strips & Trim',
                severity: 'Critical',
                source: 'Houses, Library & Concept Lab',
                pitfall: 'Floor overlays, basement ceiling beams, portico accent strips, teleport pads, or pod rings sharing the exact same surface coordinate and flickering in first-person.',
                standard: 'Enforce >= 10–25 mm physical step offsets on layered medallions, plaques, crosswalk markings, and wall trim; cut real openings instead of overlapping coplanar cover plates.',
                verify: 'Audit exact world coordinates of adjacent surfaces and inspect oblique angles in first-person/WebGL.'
            },
            {
                id: 'INT-02',
                title: 'Overlapping Transparent Glass & Unsealed Stair/Wall Traps',
                severity: 'High',
                source: 'Overwalk Concept Lab & Houses',
                pitfall: 'Adjacent glass guardrail panels overlapping at corners (doubling opacity), guardrails placed between identical elevations, or unclosed gaps beside/under stairs where the player can get stuck.',
                standard: 'Butt glass segments cleanly edge-to-edge without overlap, place guardrails strictly on true drop-offs, seal under-stair side walls completely, and verify every stair landing/doorway against the 0.45 m player radius and >= 2.1 m headroom.',
                verify: 'Trace exact corner coordinates and walk-test every stair flight, basement entry, and landing.'
            },
            {
                id: 'INT-03',
                title: 'Backwards Signs, Clipped Canvas Text & Blocked Fixtures',
                severity: 'High',
                source: 'Concept Lab & Master Architect',
                pitfall: 'Canvas sign meshes rotated 180 deg backwards, long strings overflowing sign margins, or lumostats/furniture placed on windows, walls seams, or inside doorway clearances.',
                standard: 'Always compute sign orientation via B.toLocal(nx, nz) normal vectors, size/wrap text comfortably inside padded canvas frames, and use vetted handcrafted room layouts with strict doorway/window exclusions.',
                verify: 'Verify facing normals, text fit within canvas margins, and zero fixtures blocking doors or windows.'
            }
        ]
    },
    {
        id: 'perf_physics',
        code: 'PERF',
        title: 'Performance, LOD & Movement Physics',
        subtitle: 'City draw distance, streaming & high-speed collision stability',
        accent: '#c084fc',
        entries: [
            {
                id: 'PERF-01',
                title: 'Full-City Frame Drops Looking Across Large Terraces',
                severity: 'High',
                source: 'Valley Macro Layout',
                pitfall: 'Rendering full high-detail geometry for every residential and commercial block across a 2.76 km city simultaneously causing severe FPS lag.',
                standard: 'Apply distance-based building LOD ~5 blocks (~320–420 m) from the player, swapping distant blocks to lean silhouette proxies while keeping nearby blocks full-detail.',
                verify: 'Verify smooth streaming transitions and stable frame times across full city overlooks.'
            },
            {
                id: 'PERF-02',
                title: 'High-Speed Hoverbike Wall Tunneling',
                severity: 'High',
                source: 'Hoverbike Physics',
                pitfall: 'Fast hoverbike speeds stepping completely across thin walls or building facades in a single frame tick.',
                standard: 'Sub-step horizontal displacement against world and building colliders whenever frame step distance exceeds safe collider thickness.',
                verify: 'Test full-speed hoverbike impacts against exterior walls and retaining walls with zero pass-through.'
            }
        ]
    }
];

export function getAllEngineeringStandards() {
    return STANDARDS_CATEGORIES.flatMap(cat =>
        cat.entries.map(entry => ({ ...entry, categoryId: cat.id, categoryTitle: cat.title, categoryCode: cat.code, accent: cat.accent }))
    );
}
