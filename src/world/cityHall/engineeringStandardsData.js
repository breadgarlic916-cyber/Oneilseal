/**
 * File: src/world/cityHall/engineeringStandardsData.js
 * City Hall Room 1B — Code Compliance Registry
 *
 * Categorized design-QA & scope-compliance reference archive cataloguing recurring failure
 * modes, explicit project constraints ("what we do not do"), engineering standards, fixes
 * applied across the project, and mandatory pre-ship verification checks.
 */

export const STANDARDS_CATEGORIES = [
    {
        id: 'scope_discipline',
        code: 'SCOPE',
        title: 'Scope, Rooms & Interaction Rules',
        subtitle: 'Strict room ownership, zero unrequested room swaps & zero duplicate interactables',
        accent: '#f43f5e',
        entries: [
            {
                id: 'SCOPE-01',
                title: 'No Duplicate Interactive Objects Across Rooms',
                severity: 'Critical',
                source: 'City Hall Code Compliance',
                pitfall: 'Placing an interactive terminal, kiosk, or shelf in another room (or redundant duplicates) that opens the exact same interface/feature already owned by another room without being explicitly asked.',
                standard: 'Give every room one distinct purpose and a single canonical interactive object per feature unless the user explicitly asks for a secondary access point.',
                verify: 'Audit interactables across every modified interior to confirm zero redundant cross-room or same-feature duplicates.'
            },
            {
                id: 'SCOPE-02',
                title: 'Never Relocate or Swap Established Room Locations Unprompted',
                severity: 'Critical',
                source: 'Library & City Hall Policy',
                pitfall: 'Moving, swapping, or reassigning which room occupies which wing or floor (e.g., Library halls 1A–1D / 2A or City Hall rooms 1A–2B) without explicit user instruction.',
                standard: 'Preserve every existing room’s established wing, floor, and plaque location verbatim. Only move or swap rooms when the user explicitly requests that exact relocation.',
                verify: 'Cross-check all wing/floor assignments and entrance plaques against the existing layout before modifying any civic interior.'
            },
            {
                id: 'SCOPE-03',
                title: 'No Unsolicited [E] Teleport/Vantage Cycling or Reordering',
                severity: 'High',
                source: 'Concept Lab Sim 3 Policy',
                pitfall: 'Adding or silently reordering [E] viewpoint teleport loops in 1:1 walkable prototypes, disorienting the user or hiding structures unexpectedly.',
                standard: 'Let 1:1 Concept Lab prototypes be walked naturally as-is without [E] teleport cycling. Reserve [E] strictly for explicit user-requested switches or diegetic atmosphere toggles (such as Day/Night lighting).',
                verify: 'Confirm walkable 1:1 stages do not hijack [E] for unsolicited teleport jumps or change established interaction order.'
            },
            {
                id: 'SCOPE-04',
                title: 'Mandatory Unified Post-Fix Code Compliance Gate (Zero Skipping)',
                severity: 'Critical',
                source: 'City Hall Room 1B Enforcement Policy',
                pitfall: 'Fixing one reported bug or adding a new module without re-verifying all prior Code Compliance standards afterward, allowing regressions (clipped signs, missing colliders, micro-seams, broken dropdown stage transitions, or unwalkable stairs) to slip through.',
                standard: 'Run the single unified Code Compliance gate (`npm run verify:compliance`) after EVERY feature rollout and EVERY bug fix — plus verify live `vite dev` dropdown transitions, self-healing spatial collider grid sync, and `npm run build` — before reporting work done.',
                verify: 'Assert `npm run verify:compliance` exits 0 with 100% green checks across INT-02/03/05/06/07/08, SCOPE-03/04, and PERF-04/05.'
            }
        ]
    },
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
                title: 'Coplanar Z-Fighting & Depth-Buffer Grid Bleed-Through',
                severity: 'Critical',
                source: 'Houses, Library & Concept Lab',
                pitfall: 'Floor overlays, basement ceiling beams, portico accent strips, teleport pads, or pod rings sharing the exact same surface coordinate and flickering in first-person — OR thin road slabs (0.08 m) placed directly over a y = 0 Holodeck GridHelper letting dotted grid lines bleed through asphalt under the main cylinder camera’s 480 km far plane.',
                standard: 'Enforce >= 10–25 mm physical step offsets on layered medallions, plaques, crosswalk markings, and wall trim; cut real openings instead of overlapping coplanar cover plates. In Holodeck stages, recess the GridHelper floor cleanly below road slabs (y <= -0.35 m) AND tighten world.camera.far to ~500 m while active (restoring exact cylinder near/far on exit).',
                verify: 'Audit exact world coordinates of adjacent surfaces, confirm zero GridHelper bleed-through across thin roads, and inspect oblique angles in first-person/WebGL.'
            },
            {
                id: 'INT-02',
                title: 'Overlapping Transparent Glass, Redundant/Visual-Only Stair Rails & Unsealed Traps',
                severity: 'High',
                source: 'Overwalk Concept Lab & Houses',
                pitfall: 'Adjacent glass guardrail panels overlapping at corners (doubling opacity), guardrails placed between identical elevations or redundantly along an existing full-height room wall, jarring shifts from solid divider walls to floating glass rails around a stairwell, sloped stair guardrails left visual-only with no collision, or unclosed gaps beside/under stairs.',
                standard: 'Butt glass segments cleanly edge-to-edge without overlap, offset stair and stairwell balustrades >= 25–30 mm outside stair side faces and floor cutout slab edges, clamp sloped interior stair guardrails cleanly below the upper slab underside (maxTopY) so they NEVER overlap the upper-floor stairwell balustrade, place guardrails strictly on true open drop-offs (never against existing solid room walls), use one unified guard style around each stairwell, generate solid stepped AABB barriers (~0.45 m slices) along every sloped stair guardrail, seal under-stair side walls completely, and verify every stair landing/doorway against the 0.45 m player radius and >= 2.1 m headroom.',
                verify: 'Trace exact corner coordinates, inspect sloped-stair-to-upper-slab glass transitions in 3D for zero z-fighting, walk-test every stair flight and landing, and assert sideways push tests against every sloped stair guardrail are 100% blocked.'
            },
            {
                id: 'INT-03',
                title: 'Backwards Signs, Wall-Clipping Signs, Clipped Canvas Text & Blocked Fixtures',
                severity: 'Critical',
                source: 'Concept Lab & Overwalk Mall Audit',
                pitfall: 'Canvas sign meshes rotated 180 deg backwards, mounted flush/coplanar (0 mm offset) against or slicing through an adjacent concrete wall/header (causing diagonal z-fighting and buried text), long strings overflowing sign margins, or fixtures placed on windows or inside doorway clearances.',
                standard: 'Always compute sign orientation via outward normal vectors, mount every PlaneGeometry sign >= 35–60 mm proud in front of its backing wall, header lintel, or fascia with zero penetration into perpendicular/adjacent walls, size/wrap text comfortably inside padded canvas frames, and verify zero fixtures block doors or windows.',
                verify: 'Run an automated PlaneGeometry Sign-vs-Box clipping & clearance audit confirming 0 coplanar/penetrating signs (>= 25 mm minimum clearance) across every sign in the stage, plus verify facing normals and text fit.'
            },
            {
                id: 'INT-04',
                title: 'Interior Partitions & Balcony Guardrails Terminating Into Glass Windows',
                severity: 'High',
                source: 'Overwalk Tier L Courtyard Apartments Audit',
                pitfall: 'Running an interior room/amenity partition wall OR an exterior balcony guardrail straight into a cutout glass window pane instead of a solid wall pier/frame, visibly slicing through glass or floating against glazing.',
                standard: 'Every interior partition wall meeting an exterior or courtyard wall must terminate squarely into a solid masonry pier (>= 0.30 m clear of glazing/frames), and every balcony/alcove guardrail returning to a facade must land on a solid wall pier or window mullion with a dedicated vertical structural anchor post — never into open glass.',
                verify: 'Cross-check every partition wall and balcony rail termination coordinate against all cutout window spans [start, end] across every floor and inspect window junctions in 3D.'
            },
            {
                id: 'INT-05',
                title: 'Automated Full-Scene Coplanar-Overlap Sweep (All Geometry Types) Before Sign-Off',
                severity: 'Critical',
                source: 'Overwalk Tier L Courtyard Apartments Audit',
                pitfall: 'Spot-checking only a few views OR auditing only BoxGeometry while ignoring custom BufferGeometry ribbons (such as addGuardrailPath glass sheets and bronze handrails), leaving z-fighting where handrails meet anchor posts, retaining corners, floor trim bands, or furniture.',
                standard: 'Before declaring any block, building, or interior module finished, run an automated pairwise coplanar-face + volume-overlap audit covering ALL meshes (BoxGeometry AND custom BufferGeometry swept ribbons/guardrails/handrails). Wherever a guardrail or handrail terminates into an anchor post or newel, butt the rail strictly flush to the post front face with zero penetration and size the post strictly wider (>= 20–30 mm) and taller (>= 30–40 mm) than the rail cap so zero top or side faces are coplanar.',
                verify: 'Execute the full-geometry coplanar audit script confirming 0 building Box-to-Box AND 0 Ribbon-to-Box overlaps, then visually inspect close-ups of every corner, stair rail, and post termination.'
            },
            {
                id: 'INT-06',
                title: 'Continuous Wall-to-Wall Floor Finish Coverage & Doorway Threshold Strips',
                severity: 'High',
                source: 'Overwalk Tier L Courtyard Apartments Audit',
                pitfall: 'Leaving bare structural concrete strips exposed where segmented room/corridor carpet or tile panels stop short of stairwells, wall faces, or inside 0.14–0.24 m doorway cutouts where adjacent room finishes terminate at ±halfT.',
                standard: 'Cover 100% of every walkable interior room, hallway, between-stair landing bridge, and doorway cutout with flush wall-to-wall floor finish panels (+15 mm above the structural deck) plus matching 0.14 m / 0.24 m threshold strips filling every interior doorway and exterior/balcony portal — with zero bare-slab gaps and zero overlap into solid walls or stair footprints.',
                verify: 'Run an automated 2D floor-finish coverage check across every walkable interior point and doorway center confirming 0 bare-slab gaps, alongside the 0-overlap coplanar audit.'
            },
            {
                id: 'INT-07',
                title: 'Complete 3D Model, Vehicle & Multi-Part Prop Collision Parity (No Walk-Through Models)',
                severity: 'Critical',
                source: 'Overwalk Tier L Indoor Mall Audit',
                pitfall: 'Adding visual-only multi-part 3D models (such as showroom hoverbikes, rotated semi-trucks/trailers, floating open-soffit staircases, exterior pilasters, or uncollided furniture) without matching full-footprint world-space AABB colliders — allowing the player to clip straight through or underneath entire 3D models.',
                standard: 'Every reachable 3D model, multi-part prop, vehicle, display pedestal+model, pilaster, and grounded staircase must register solid AABB colliders covering its full transformed world THREE.Box3 footprint (including rotated trailer reefers, semi mirrors, and under-stair spandrel enclosures) so zero reachable 3D models can ever be walked through or clipped under.',
                verify: 'Run an automated world-space Box3-vs-collider parity audit (0 uncovered model corners) AND live-engine 4-direction solid push tests across every reachable 3D model, vehicle, stair underside, and wall before sign-off.'
            },
            {
                id: 'INT-08',
                title: 'Automated Micro-Seam, T-Junction Corner & Stacked Vertical Wall Continuity Audit',
                severity: 'Critical',
                source: 'Overwalk Tier L Indoor Mall Seam Audit',
                pitfall: 'Leaving accidental 2–24 cm architectural air gaps where: (a) a staircase top step stops short of its landing/dock slab, (b) two perpendicular partition walls both terminate at centerline ±halfT leaving an 18 × 18 cm vertical hole at every T-corner, (c) a stacked stairwell divider wall or exterior pilaster stops 0.24 m short under a slab cutout where no slab exists, (d) an elevator shaft stops 6–16 cm short of an adjoining exterior wall, or (e) a pony-wall corner and cap rail leave an open notch.',
                standard: 'Before rollout, every wall T-junction must run one member continuous past the intersection with the perpendicular member butting 0.000 m flush; every stair top tread must touch its landing/dock flush; every stairwell divider inside an open slab cutout and every multi-story exterior pilaster must span full floor-to-floor rise (zero 0.24 m horizontal slots); every corner pony wall & cap must form a closed flush L-joint; and every perimeter elevator shaft must butt flush against exterior walls.',
                verify: 'Run the automated Micro-Seam & Air-Gap Scanner (checking 0 stacked vertical wall gaps, 0 wall/stair/elevator micro-slits 1.5–28 cm, and 0 pony-wall cap gaps) alongside the 0-overlap coplanar audit before rollout.'
            },
            {
                id: 'INT-09',
                title: 'Bottom-Up Dimensional Topology & Compositional Room Envelopes',
                severity: 'High',
                source: 'Architecture SpatialSpecs & Public Restroom Standard',
                pitfall: 'Sizing interior rooms top-down from guessed centerpoints without accounting for atomic fixture footprints, door swings, 0.45 m player radius clearances, or shared circulation aisles—resulting in cramped stalls, blocked fixtures, backwards wall mounts, or missing essential civic/mall amenities like public restrooms.',
                standard: 'Derive room footprints bottom-up from src/world/architecture/spatialSpecs.js (HUMAN_ENVELOPE -> FIXTURE_SPECS -> computeRoomSpec / assertFitsEnvelope) and place walls, doorway thresholds, fixtures, and proud signs via src/world/architecture/roomTopology.js so shared circulation aisles, stall clearances, and wall-normal orientations are enforced mathematically at build time.',
                verify: 'Assert assertFitsEnvelope() guards pass, run live-engine walk-in tests through doorways, privacy baffles, shared aisles, and stalls via npm run verify:compliance.'
            }
        ]
    },
    {
        id: 'house_architecture',
        code: 'HOUSE',
        title: 'House & Residential Architecture Standards',
        subtitle: 'Multi-room floor plans, full-height stairs, real room sizes & cutout windows',
        accent: '#fb923c',
        entries: [
            {
                id: 'HOUSE-01',
                title: 'Real Multi-Room Floor Plans (No Empty Box Shells)',
                severity: 'Critical',
                source: 'Overwalk Concept Lab & Residential Design',
                pitfall: 'Building walk-in houses as a single undifferentiated open room with scattered furniture instead of real partitioned living spaces.',
                standard: 'Subdivide every ground floor into distinct rooms (entry foyer, mudroom/garage entry, living room, kitchen & dining, enclosed study/office, and powder/half-bath) and every upper floor into enclosed bedrooms, full bathroom, and gallery hallway using real 0.14 m partition walls and >= 1.20 m doorways.',
                verify: 'Walk every room on Floor 1 and Floor 2 confirming enclosed partition walls, readable room identity, and smooth doorways.'
            },
            {
                id: 'HOUSE-02',
                title: 'True Multi-Story Vertical Access (Every Floor Walkable)',
                severity: 'Critical',
                source: 'Overwalk Concept Lab & Residential Design',
                pitfall: 'Building a two-story exterior shell with an opaque upper volume and no interior Floor 1 -> Floor 2 staircase or walkable upper floor.',
                standard: 'Every multi-story walk-in house must provide full walkable stairs between every level (Under-Block Garage / Basement -> Floor 1 -> Floor 2 -> Floor 3) with real floor-slab cutouts, solid under-stair enclosures (zero crawlspace traps), protective stair guardrails on exposed edges, <= 0.20 m risers, >= 1.50 m stair width, and >= 2.15 m headroom.',
                verify: 'Run automated first-person walk-tests from garage/street up to Floor 1 and up to Floor 2 entering every upstairs room.'
            },
            {
                id: 'HOUSE-03',
                title: 'Standard Full-House Room Dimensions & Block Sizing',
                severity: 'High',
                source: 'Default 2-Story House & Overwalk Tier L Standard',
                pitfall: 'Expanding a city block footprint without expanding the actual house footprint and interior room dimensions, leaving cramped or toy-scale rooms.',
                standard: 'Target full detached residential proportions (~18 × 14 m footprint on Tier L, 3.3–3.5 m ceiling height): Living >= 5.5 × 4.8 m, Kitchen/Dining >= 5.5 × 4.6 m, Primary Bedroom >= 5.2 × 4.5 m, Secondary Bedrooms >= 4.2 × 4.0 m, Full Bathroom >= 3.2 × 2.8 m, Study >= 3.6 × 3.4 m, Hallways >= 1.50 m wide.',
                verify: 'Verify net interior room dimensions and judge human-scale proportions in first-person across both floors.'
            },
            {
                id: 'HOUSE-04',
                title: 'Real Cutout Exterior Windows & Distinct Room Flooring',
                severity: 'High',
                source: 'Overwalk Concept Lab & Residential Design',
                pitfall: 'Pasting opaque glass decals onto solid exterior walls (blocking natural interior daylight/views) or using one uniform white/cream surface across walls and floors.',
                standard: 'Cut real window openings through exterior walls on every floor with framed translucent glazing so rooms look directly onto the Commons and yards. Differentiate living/bedroom hardwood from tiled bathrooms/kitchens/mudrooms (+15 mm step offset) and keep >= 1.10 m clear aisles around all doorways and stair landings.',
                verify: 'Inspect interior WebGL views confirming see-through exterior windows, balanced warm exposure, zero z-fighting, and unobstructed furniture clearances.'
            },
            {
                id: 'HOUSE-05',
                title: 'Fully Sealed Room Partitions & Flush Corner Geometry',
                severity: 'Critical',
                source: 'Overwalk Concept Lab (Tier L Floor 1 & 2 Audit)',
                pitfall: 'Ending a shared partition wall short of an adjoining perpendicular wall (leaving an open vertical gap into a bedroom) OR terminating both meeting walls at their centerlines so a visible half-thickness notch appears at the outer corner instead of a seamless flush corner.',
                standard: 'Verify every enclosed room forms a closed 4-sided polygon of exterior and interior partition walls meeting flush at all 4 corners (one wall extending to the outer face +halfT, the perpendicular wall butting cleanly against the inner face -halfT with zero notch and zero overlap), with intentional doorway openings as the ONLY breaks.',
                verify: 'Trace start/end coordinates of every adjacent partition wall on both floors and inspect interior room corners in 3D.'
            },
            {
                id: 'HOUSE-06',
                title: 'Flush Private Garage Bay Rear Walls (No Dead Alley Behind Stairs)',
                severity: 'High',
                source: 'Overwalk Concept Lab (Tier L Garage Audit)',
                pitfall: 'Leaving a residential under-block private garage bay open all the way back to the outer Overwalk retaining wall, creating an unused dark dead-end alley behind the switchback staircase.',
                standard: 'Close off the back of every private residential garage bay with a continuous solid rear wall flush with the back of the house and switchback stair shaft, seating workbenches/storage cleanly against that rear wall while keeping the outer Overwalk retaining wall sealed behind it.',
                verify: 'Inspect the rear of each open private garage bay in 3D confirming the back wall meets the rear of the staircase flush with zero wasted dead space.'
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
            },
            {
                id: 'PERF-03',
                title: 'Vertical Tier & Interior Zone Visibility Culling + Light Gating',
                severity: 'Critical',
                source: 'Overwalk Tier L Block & Multi-Room Houses',
                pitfall: 'Rendering the entire under-block garage, sunken streets, and all multi-room house interiors + 20+ PBR PointLights simultaneously (causing lag), OR aggressively hiding an enterable house interior/ceiling before the player crosses a stair or doorway (causing invisible walls/hollow shells).',
                standard: 'Batch static opaque geometry per zone and cull ONLY strictly occluded tiers/interiors: hide the under-block garage on Level 2 (except right above the open stairwell), hide sunken streets & the opposite house’s interior while enclosed inside a house, and hide the Commons while deep in the garage. NEVER hide a house’s interior/ceiling while the player is outside viewing its cutout windows or anywhere inside its private garage bay/stairwell.',
                verify: 'Verify 0 invisible walls across every doorway, stair step, and window sightline while confirming reduced active draw calls and PointLights inside houses and inside the garage.'
            },
            {
                id: 'PERF-04',
                title: 'Predictive Step-Up Headroom & Ceiling Anti-Wedge Physics',
                severity: 'High',
                source: 'First-Person Movement Engine (Cylinder & Holodeck)',
                pitfall: 'Allowing horizontal movement onto a higher stair tread/curb at the current Y height and then snapping player Y upward without checking overhead ceiling clearance, wedging the player’s head into an overhang or upper floor slab with all movement directions locked.',
                standard: 'Evaluate candidate step-up elevation BEFORE committing horizontal displacement (rejecting any step-up whose elevated height leaves < 1.76 m headroom), enforce ceiling collision on jumps, and provide escape-safe unsticking that always permits retreating to lower elevation or greater headroom if pinched.',
                verify: 'Test walking up stairs into a synthetic low overhang (clean stop before wedging + smooth walk-back) alongside normal full-clearance stair climbing.'
            },
            {
                id: 'PERF-05',
                title: 'Fixed-Slot Dynamic Light Pooling, Glass/Ribbon Batching & Self-Healing Spatial Collider Grid',
                severity: 'Critical',
                source: 'Overwalk Tier L Courtyard Apartments & Indoor Mall Physics Audit',
                pitfall: 'Placing 12–17+ live PointLights inside visibility zones (causing heavy PBR fragment cost AND synchronous WebGL GLSL shader recompilation freezes whenever zone visibility toggles), leaving dozens of transparent glass panes and UV-less handrail ribbons unbatched, using heavy GGX MeshStandardMaterial on matte drywall/concrete, scanning 1,000+ colliders linearly per physics substep, or letting the 2D spatial collider hash grid fall out of sync with stage colliders or drop keys across dropdown stage switches.',
                standard: 'Keep hardware PointLight count strictly constant via a fixed-slot dynamic light pool (<= 4 persistent PointLights tracking the nearest visible virtual fixtures to the player — zero shader recompiles ever), use fast MeshLambertMaterial for matte architectural surfaces (roughness >= 0.50, metalness <= 0.15), batch static opaque boxes, UV-less handrail ribbons, and depthWrite-false glass panes per zone, index all static AABB colliders in a self-healing non-negative 4 × 4 m spatial hash grid with <= 0.12 m physics substeps, and clear held movement keys & blur the stage dropdown on every stage switch.',
                verify: 'Profile active draw calls, active hardware PointLights (<= 4 constant), and run `npm run verify:compliance` asserting dropdown transitions M1..M4 -> M5 maintain 100% solid collision and stair climbs.'
            }
        ]
    }
];

export function getAllEngineeringStandards() {
    return STANDARDS_CATEGORIES.flatMap(cat =>
        cat.entries.map(entry => ({ ...entry, categoryId: cat.id, categoryTitle: cat.title, categoryCode: cat.code, accent: cat.accent }))
    );
}
