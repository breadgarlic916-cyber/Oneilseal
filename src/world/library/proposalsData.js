/**
 * File: src/world/library/proposalsData.js
 * Central Library — Hall 1B Proposal Room Catalog (9 Categories with Subcategories)
 *
 * Organized into 9 distinct proposal categories tailored specifically to Island Three
 * (two 32 km O'Neill Cylinders, 6 end-to-end valley islands, cities, rivers, logistics,
 * hoverbikes, inter-cylinder shuttles, and the Aero economy):
 *   1. New Structures            (Residential, Multi-Family Housing, High-Rise & Commercial Towers,
 *                                 Utility & Habitat Services, Commercial & Retail, Civic & Cultural)
 *   2. New Infrastructure        (Inter-Island & Orbital Transit, Agriculture & Food Supply,
 *                                 Logistics & Freight, Power, Water & Atmosphere)
 *   3. Island Attractions        (Motorsport & Flight, Zero-G & High-Altitude, Nature & Wilderness,
 *                                 Culture & Entertainment)
 *   4. New Game Systems          (Vehicles & Mobility, Living World & Ecology, Home Living & Sandbox,
 *                                 Economy & Careers)
 *   5. System Expansions         (Logistics & Trucking, Hoverbikes & Mall, Cities & Architecture,
 *                                 Weather, Time & Atmosphere)
 *   6. Visual & Graphical        (Lighting & Sky, Water & Terrain, Architecture & Materials, Interior Polish)
 *   7. City Style Proposals      (Realistic Styles, Fictional/Sci-Fi/Dystopian, Block & Plot Shapes)
 *   8. World Games & Recreation  (Bundled in-world card/tabletop, arcade & parlor games + standalone solo options)
 *   9. Quality of Life & UX      (Standalone non-bundled HUD, navigation, camera, audio & save ergonomics)
 */

export const PROPOSAL_BOOKSHELVES = [
    // ==================== SHELF 1: NEW STRUCTURES ====================
    {
        id: 'new_structures',
        title: 'New Structures',
        plaqueText: 'NEW STRUCTURES',
        accent: '#38bdf8',
        bookColor: '#1e3a5f',
        description: 'New walk-in building archetypes across residential, housing, towers, utilities, commercial, and civic districts.',
        subcategories: [
            {
                id: 'residential',
                name: 'Residential',
                proposals: [
                    {
                        title: 'Courtyard Garden Villa',
                        summary: 'Single- or two-story home wrapping around a private sunlit central patio with sliding glass walls and perimeter rooms.'
                    },
                    {
                        title: 'Canal-Front Boathouse Residence',
                        summary: 'Residential blueprint built for waterfront plots with a recessed lower-level dock slip opening directly onto the city canal.'
                    },
                    {
                        title: 'Split-Level Hillside Home',
                        summary: 'Staggered half-story house engineered specifically for Cascading Terraces plots with a walk-out lower level.'
                    },
                    {
                        title: 'Multi-Gen Compound & Detached Studio',
                        summary: 'Main family home paired with a compact backyard studio apartment/workshop on wider subdivided plots.'
                    }
                ]
            },
            {
                id: 'multi_family',
                name: 'Multi-Family Housing',
                proposals: [
                    {
                        title: 'Terraced Garden Condominiums',
                        summary: 'Step-back 4-story residential block where every upper unit gets a planted balcony overlooking the valley curve.'
                    },
                    {
                        title: 'Canal-Side Loft Walk-Ups',
                        summary: 'Double-height brick-and-steel loft units along urban river quays with ground-floor bike storage and roof decks.'
                    },
                    {
                        title: 'Courtyard Commons Apartments',
                        summary: 'Mid-rise U-shaped complex enclosing a shared resident garden, mailroom lobby, and rooftop lounge.'
                    },
                    {
                        title: 'Crew & Starter Micro-Studios',
                        summary: 'Compact high-density transit housing near Maglev stations offering affordable stepping-stone units.'
                    }
                ]
            },
            {
                id: 'high_rise',
                name: 'High-Rise & Commercial Towers',
                proposals: [
                    {
                        title: 'Sky-Garden Mixed-Use Tower',
                        summary: 'Multi-floor downtown spire punctuated by open-air green sky-lobbies every 5 floors with panoramic cylinder views.'
                    },
                    {
                        title: 'Civic Observation Spire',
                        summary: 'Tall landmark tower with an express glass elevator rising to a 360° glass observation deck looking up at the opposite valleys.'
                    },
                    {
                        title: 'Vertical Hydroponic Tower',
                        summary: 'Glass-facade urban greenhouse high-rise producing fresh greens right inside dense city centers.'
                    },
                    {
                        title: 'Corporate Atrium Headquarters',
                        summary: 'Walk-in office tower with a soaring multi-story lobby, conference mezzanines, and rooftop hoverbike landing pad.'
                    }
                ]
            },
            {
                id: 'utility',
                name: 'Utility & Habitat Services',
                proposals: [
                    {
                        title: 'Municipal Water Treatment & Pump House',
                        summary: 'Walk-in filtration hall connected to the river canal and storm-drain network with visible settling tanks and turbines.'
                    },
                    {
                        title: 'District Battery & Power Substation',
                        summary: 'Industrial transformer yard and solid-state flywheel storage building feeding city lighting and EV/hoverbike chargers.'
                    },
                    {
                        title: 'Atmospheric Scrubber & HVAC Plant',
                        summary: 'Habitat life-support facility regulating city CO₂ scrubbing, humidity balance, and thermal exchange.'
                    },
                    {
                        title: 'Emergency Fire & Rescue Station',
                        summary: 'Civic bay with drive-through apparatus doors, dispatch center, and rooftop medical hover-pad.'
                    }
                ]
            },
            {
                id: 'commercial',
                name: 'Commercial & Retail',
                proposals: [
                    {
                        title: 'Waterfront Promenade Café & Diner',
                        summary: 'Open-terrace canal-side restaurant with outdoor seating overlooking passing river bridges.'
                    },
                    {
                        title: 'Home Furnishings & Hardware Showroom',
                        summary: 'Retail store displaying placeable furniture, lighting, workshop benches, and residential upgrades.'
                    },
                    {
                        title: 'Boutique Habitat Hotel & Inn',
                        summary: 'Traveler lodging near Maglev stations and endcap ports with lobby desk, suites, and sky-view lounge.'
                    },
                    {
                        title: 'Open-Air Farmers Market Pavilion',
                        summary: 'Timber-and-glass covered market hall linking valley farms directly to city neighborhoods.'
                    }
                ]
            },
            {
                id: 'civic',
                name: 'Civic & Cultural',
                proposals: [
                    {
                        title: 'Habitat Museum & Space-View Planetarium',
                        summary: 'Domed cultural hall showcasing O’Neill Cylinder construction history, orbital mechanics, and live star projections.'
                    },
                    {
                        title: 'Community Medical Clinic & Hospital',
                        summary: 'Multi-wing civic health center with atrium reception, clinics, and zero-G rehabilitation wing.'
                    },
                    {
                        title: 'Botanical Conservatory & Arboretum',
                        summary: 'Curved glass bio-dome housing rare Earth flora and climate-controlled biome rooms.'
                    },
                    {
                        title: 'Performing Arts Amphitheater',
                        summary: 'Terraced outdoor acoustic bowl nestled into a city park for evening concerts under the curved valley sky.'
                    }
                ]
            }
        ]
    },

    // ==================== SHELF 2: NEW INFRASTRUCTURE ====================
    {
        id: 'new_infrastructure',
        title: 'New Infrastructure',
        plaqueText: 'NEW INFRASTRUCTURE',
        accent: '#f59e0b',
        bookColor: '#7c2d12',
        description: 'Cylinder-wide & inter-island backbone networks (like the inter-cylinder shuttle, valley farms, and distribution centers).',
        subcategories: [
            {
                id: 'transit_links',
                name: 'Inter-Island & Orbital Transit',
                proposals: [
                    {
                        title: 'Endcap Axis Zero-G Transfer Hub',
                        summary: 'Central spindle concourse connecting Cylinder A & B shuttles with low-gravity lounges and orbital docking ports.'
                    },
                    {
                        title: 'Cross-Island Mountain Tunnel & Viaduct',
                        summary: 'Pressurized tunnel bores and dramatic glass viaducts connecting adjacent valley islands across the window-strip dividers.'
                    },
                    {
                        title: 'Ridge Cable-Car Tramway',
                        summary: 'Scenic suspended gondolas climbing valley walls to ridge overlooks and neighboring window-strip walkways.'
                    },
                    {
                        title: 'Regional Valley Airfields',
                        summary: 'Short paved runways and hangars sited in open valley flats for personal ultralights and gliders.'
                    }
                ]
            },
            {
                id: 'agriculture_infra',
                name: 'Agriculture & Food Supply',
                proposals: [
                    {
                        title: 'Agricultural Ring / Endcap Agri-Domes',
                        summary: 'Dedicated external/endcap farming pods with tuned day-length and humidity feeding bulk produce into the cylinders.'
                    },
                    {
                        title: 'Irrigation Aqueducts & Weir Locks',
                        summary: 'Branching concrete irrigation channels and controllable lock gates tying the weir river pump system to valley farmlands.'
                    },
                    {
                        title: 'Grain Silos & Cold-Storage Processing Hub',
                        summary: 'Mid-valley bulk processing depot converting raw farm harvests into palletized supermarket freight.'
                    },
                    {
                        title: 'Weir-Pool Aquaculture Hatchery',
                        summary: 'River-fed fish and algae cultivation basins situated beside weir pump stations.'
                    }
                ]
            },
            {
                id: 'logistics_infra',
                name: 'Logistics & Freight',
                proposals: [
                    {
                        title: 'Intermodal Freight Maglev Spur & Yard',
                        summary: 'Dedicated cargo rail sidings at distribution centers allowing bulk transfers between Maglev freight trains and semi-trucks.'
                    },
                    {
                        title: 'Endcap Orbital Cargo Port',
                        summary: 'Zero-G receiving dock where asteroid/lunar raw materials enter the cylinder and ride heavy freight elevators down to valley depots.'
                    },
                    {
                        title: 'Under-Hull Utility & Maintenance Tunnels',
                        summary: 'Subterranean service corridors running beneath the 12 m soil layer with inspection rail-carts, conduits, and aqueducts.'
                    }
                ]
            },
            {
                id: 'power_atmos',
                name: 'Power, Water & Atmosphere',
                proposals: [
                    {
                        title: 'Solar Mirror Louver Control Station',
                        summary: 'Endcap engineering complex controlling the 45° external sunlight mirrors that drive the cylinder’s day/night and seasonal cycles.'
                    },
                    {
                        title: 'High-Voltage Microgrid & Substations',
                        summary: 'Visible transmission towers, buried conduits, and switching stations routing solar power across all 6 islands.'
                    },
                    {
                        title: 'Weir Hydro-Turbine Energy Recovery',
                        summary: 'Micro-hydro generators integrated into river weir drops to recapture energy from circulating valley water.'
                    },
                    {
                        title: 'Weather & Condensation Control Towers',
                        summary: 'Endcap cooling towers and atmospheric misting arrays that trigger controlled rainstorms and maintain valley humidity.'
                    }
                ]
            }
        ]
    },

    // ==================== SHELF 3: ISLAND ATTRACTIONS ====================
    {
        id: 'island_attractions',
        title: 'Island Attractions',
        plaqueText: 'ISLAND ATTRACTIONS',
        accent: '#34d399',
        bookColor: '#14532d',
        description: 'Signature destination landmarks placed uniquely across the 6 islands (3 per cylinder) to reward inter-island & inter-cylinder travel.',
        subcategories: [
            {
                id: 'motorsport_flight',
                name: 'Motorsport & Flight',
                proposals: [
                    {
                        title: 'Hoverbike Canyon Racing Circuit',
                        status: 'ON TO-DO LIST',
                        summary: 'Dedicated motorsport island featuring high-speed canyon, bridge, and holographic gate time-trials built to test custom hoverbike builds.'
                    },
                    {
                        title: 'Thermal Glider & Ultralight Ridge Park',
                        summary: 'Open-valley aviation island with launch strips, ridge thermals, and Coriolis crosswind soaring courses.'
                    },
                    {
                        title: 'River & Canal Hydro-Skiff Slalom',
                        summary: 'Whitewater weir chutes and urban canal buoy courses for high-speed watercraft time trials.'
                    }
                ]
            },
            {
                id: 'zerog_altitude',
                name: 'Zero-G & High-Altitude',
                proposals: [
                    {
                        title: 'Central Axis Zero-G Sports & Flight Arena',
                        summary: 'Weightless sphere at the cylinder axis for human-powered flight, zero-G handball, and panoramic 360° views of all 3 islands below.'
                    },
                    {
                        title: 'Window-Strip Glass Cliff Skywalk',
                        summary: 'Cantilevered transparent promenade jutting out over the giant space-facing window panels between islands.'
                    },
                    {
                        title: 'Low-G Paragliding Launch Towers',
                        summary: 'Tall mountain spires near the endcaps where reduced spin-gravity lets players glide effortlessly across the valley.'
                    }
                ]
            },
            {
                id: 'nature_wilderness',
                name: 'Nature & Wilderness',
                proposals: [
                    {
                        title: 'Alpine Pine & Waterfall National Reserve',
                        summary: 'Untouched wilderness island with steep forested ridges, cascading waterfalls feeding the river, and backcountry hiking trails.'
                    },
                    {
                        title: 'Wetland Marsh & Wildlife Sanctuary',
                        summary: 'Elevated timber boardwalks winding through reed marshes, bird-watching towers, and peaceful fishing lagoons.'
                    },
                    {
                        title: 'Terraced Botanical Canyon Gardens',
                        summary: 'Sculpted flowering terraces and glass pavilions celebrating Earth biomes along a meandering river bend.'
                    }
                ]
            },
            {
                id: 'culture_leisure',
                name: 'Culture & Entertainment',
                proposals: [
                    {
                        title: 'Waterfront Night Market & Marina District',
                        summary: 'Lantern-lit canal harbor island packed with floating docks, street food stalls, plazas, and evening ambiance.'
                    },
                    {
                        title: 'Grand Orbital Observatory & Spaceport Deck',
                        summary: 'Endcap viewing gallery watching inter-cylinder shuttles dock against deep space and Earth/Luna outside.'
                    },
                    {
                        title: 'Island Heritage & Aviation Expo Grounds',
                        summary: 'Fairground and open-air museum showcasing classic hoverbike prototypes, logistics rigs, and habitat engineering.'
                    }
                ]
            }
        ]
    },

    // ==================== SHELF 4: NEW GAME SYSTEMS ====================
    {
        id: 'new_systems',
        title: 'New Game Systems',
        plaqueText: 'NEW GAME SYSTEMS',
        accent: '#a78bfa',
        bookColor: '#581c87',
        description: 'Brand-new gameplay pillars & mechanics (on the scale of hoverbikes with recharging or the Aero economy).',
        subcategories: [
            {
                id: 'vehicles_mobility',
                name: 'Vehicles & Mobility',
                proposals: [
                    {
                        title: 'River & Canal Hydro-Skiff Watercraft',
                        summary: 'Buyable, dockable river skiffs that skim down the 32 km valley river, pass through city canals, and navigate weir locks.'
                    },
                    {
                        title: 'Fixed-Wing Ultralights & Thermal Gliders',
                        summary: 'True aerodynamic flight physics (lift, drag, stall, thermals, Coriolis drift) launching from valley airstrips.'
                    },
                    {
                        title: 'Electric Commuter Cars & Utility Vans',
                        summary: 'Personal road vehicles for cruising city street networks, parking in residential garages, and hauling home cargo.'
                    }
                ]
            },
            {
                id: 'living_world',
                name: 'Living World & Ecology',
                proposals: [
                    {
                        title: 'Autonomous Street Traffic & Pedestrians',
                        summary: 'AI vehicles obeying road graphs, roundabouts, and bridges alongside pedestrians strolling parks, sidewalks, and malls on daily routines.'
                    },
                    {
                        title: 'Living Biome Wildlife & Field Bio-Scanner',
                        summary: 'Flocks of birds riding cylinder thermals, woodland wildlife, and river fish catalogued with a handheld scanner into a Library Species Codex.'
                    },
                    {
                        title: 'True Spin-Gravity Altitude Physics (g = g₀ · r/R)',
                        summary: 'Gravity smoothly decreasing as you ascend toward the cylinder axis, transitioning naturally into zero-G EVA thruster control.'
                    }
                ]
            },
            {
                id: 'home_sandbox',
                name: 'Home Living & Sandbox',
                proposals: [
                    {
                        title: 'Free-Placement Interior Decorating & Furniture',
                        summary: 'Purchase, carry, rotate, and freely arrange furniture, lighting, art, plants, and trophies inside any owned home or basement.'
                    },
                    {
                        title: 'Functional Home Appliances & Time Control',
                        summary: 'Interactive beds (sleep to advance time of day), music systems, kitchen prep, and personal basement workbenches.'
                    }
                ]
            },
            {
                id: 'economy_careers',
                name: 'Economy & Careers',
                proposals: [
                    {
                        title: 'Working Valley Agriculture & Harvest Chains',
                        summary: 'Own valley farmland, plant and irrigate crops tied to the real rain/daylight cycle, harvest with farm gear, and sell to city supermarkets.'
                    },
                    {
                        title: 'Residential Real-Estate Leasing & Renovation',
                        summary: 'Buy homes, upgrade them with higher-tier blueprints and basements, and lease them to cylinder residents for recurring Aero.'
                    },
                    {
                        title: 'Habitat Engineering & Fault-Response Jobs',
                        summary: 'Live power/water/atmosphere telemetry with physical control rooms and field repair contracts across all 6 islands.'
                    }
                ]
            }
        ]
    },

    // ==================== SHELF 5: SYSTEM EXPANSIONS ====================
    {
        id: 'system_expansions',
        title: 'System Expansions',
        plaqueText: 'SYSTEM EXPANSIONS',
        accent: '#fb7185',
        bookColor: '#78350f',
        description: 'Deepening and polishing the core systems already running inside Island Three.',
        subcategories: [
            {
                id: 'logistics_exp',
                name: 'Logistics & Trucking',
                proposals: [
                    {
                        title: 'Multi-Stop & Express Timed Hauls',
                        summary: 'Chain multiple supermarket/warehouse stops on one run with bonus Aero payouts for clean, punctual delivery.'
                    },
                    {
                        title: 'Specialized Trailer Types',
                        summary: 'Add refrigerated produce trailers, liquid tankers (for water/fuel), and flatbed machinery hauls alongside standard dry vans.'
                    },
                    {
                        title: 'Inter-Cylinder Cross-Shuttle Freight Contracts',
                        summary: 'High-value cargo routes requiring transfer between Cylinder A and Cylinder B via the endcap shuttle system.'
                    }
                ]
            },
            {
                id: 'hoverbike_mall_exp',
                name: 'Hoverbikes & Shopping Mall',
                proposals: [
                    {
                        title: 'New Shopping Mall Tenants',
                        summary: 'Populate empty storefronts via registerMallTenant: Home Furnishings Store, AeroGP Race Lounge, Outdoor/Marine Gear, and Mall Café.'
                    },
                    {
                        title: 'Hoverbike Paint, Livery & Tuning Presets',
                        summary: 'Custom color schemes, trim accents, and saveable Street / Canyon / Heavy-Cargo component loadouts at the workshop.'
                    },
                    {
                        title: 'Quick-Swap Battery Pods & Garage Chargers',
                        summary: 'Installable home garage charging pads and portable spare battery packs for long valley expeditions.'
                    }
                ]
            },
            {
                id: 'city_arch_exp',
                name: 'Cities, Architecture & Rivers',
                proposals: [
                    {
                        title: 'Expanded Hand-Crafted House Blueprint Catalog',
                        summary: 'Add new architectural styles (Mid-Century, A-Frame, Courtyard, Canal-Front) and exterior material/color customization on-plot.'
                    },
                    {
                        title: 'Branching Rivers, Tributaries & Valley Lakes',
                        summary: 'Richer hydrological terrain where rivers split around islands, widen into recreation lakes, and flow through multi-branch city canals.'
                    },
                    {
                        title: 'Commercial & Civic Block Zoning in City Hall',
                        summary: 'Extend City Hall’s Block Editor to customize parks, commercial blocks, and landmark placements alongside residential plots.'
                    }
                ]
            },
            {
                id: 'weather_atmos_exp',
                name: 'Weather, Time & Atmosphere',
                proposals: [
                    {
                        title: 'Mirror-Driven Seasons & Regional Microclimates',
                        summary: 'Adjust mirror angles to shift sunlight warmth, dawn/dusk length, and island-specific weather patterns.'
                    },
                    {
                        title: 'Dynamic Rain Runoff & Storm-Drain Flow',
                        summary: 'Visible water surging out of canal and embankment storm drains during heavy rainstorms, feeding the weir river pumps.'
                    },
                    {
                        title: 'Atmospheric Fog & Window-Strip Sunbeams',
                        summary: 'Morning valley mist along river bends and volumetric light shafts streaming through the giant cylinder windows.'
                    }
                ]
            }
        ]
    },

    // ==================== CATEGORY 6: VISUAL & GRAPHICAL IMPROVEMENTS ====================
    {
        id: 'visual_improvements',
        title: 'Visual & Graphical',
        plaqueText: 'VISUAL & GRAPHICAL',
        accent: '#f472b6',
        bookColor: '#831843',
        description: 'Targeted graphical, lighting, shader, material, and environmental detail upgrades to elevate Island Three’s visual fidelity.',
        subcategories: [
            {
                id: 'lighting_atmos',
                name: 'Lighting & Atmosphere',
                proposals: [
                    {
                        title: 'Volumetric Window-Strip Sunbeams',
                        summary: 'Soft angled light shafts streaming through the giant cylinder windows across the curved valleys during golden hour and misty mornings.'
                    },
                    {
                        title: 'Horizon Haze & Aerial Perspective',
                        summary: 'Subtle distance-scaled atmospheric scattering so far-away islands curving overhead look genuinely 4–8 km distant.'
                    },
                    {
                        title: 'Dynamic Cloud Deck & Cylinder Shadow Bands',
                        summary: 'Drifting translucent cloud wisps at mid-altitude casting soft moving shadows across valley forests and city streets.'
                    },
                    {
                        title: 'Warm Nighttime City Glow & Streetlamp Halos',
                        summary: 'Soft additive glow sprites on streetlamps, canal lamps, and lit apartment windows so cities shimmer cleanly from across the cylinder at night.'
                    }
                ]
            },
            {
                id: 'water_terrain',
                name: 'Water, Terrain & Foliage',
                proposals: [
                    {
                        title: 'Animated River Ripples & Specular Glint',
                        summary: 'Flow-aligned normal/bump scrolling and sunlight specular highlights along rivers, canals, weir spillways, and bridge pilings.'
                    },
                    {
                        title: 'Shoreline Boulders, Gravel Bars & River Reeds',
                        summary: 'Instanced riverbanks transitioning organically from grass to pebble beds, mossy stones, and swaying reeds.'
                    },
                    {
                        title: 'Multi-Species Tree Canopies & Forest Understory',
                        summary: 'Varied broadleaf, cedar, cypress, and birch silhouettes paired with instanced bushes and sunlit wildflower patches.'
                    },
                    {
                        title: 'Storm-Drain Waterfall Streams & Foam',
                        summary: 'Animated water jets pouring from canal and terrace outfall grates with gentle foam rings where water hits the river.'
                    }
                ]
            },
            {
                id: 'architecture_materials',
                name: 'Architecture & Surface Detail',
                proposals: [
                    {
                        title: 'Procedural Micro-Grain & Brick/Concrete Normal Maps',
                        summary: 'Canvas-generated bump/roughness maps for stucco, brick, asphalt, timber planks, and concrete quays so surfaces catch oblique sunlight.'
                    },
                    {
                        title: 'Rooftop Mechanical Penthouses, AC Units & Skylights',
                        summary: 'Low-cost instanced rooftop details on towers, apartments, and commercial roofs so aerial hoverbike flyovers look rich and believable.'
                    },
                    {
                        title: 'Window Frames, Recessed Sills & Curtain Depth',
                        summary: 'Crisp perimeter mullions, deeper interior parallax tinting, and subtle curtains/blinds on residential and apartment facades.'
                    },
                    {
                        title: 'Curb Weathering, Crosswalk Striping & Street Props',
                        summary: 'Benches, planters, bollards, fire hydrants, and crisp painted crosswalk/stop bars at major city intersections.'
                    }
                ]
            },
            {
                id: 'interior_polish',
                name: 'Interior Polish & Realism',
                proposals: [
                    {
                        title: 'Soft Baseboard & Ceiling Crown Trim',
                        summary: 'Subtle baseboards and ceiling molding in houses, libraries, and civic halls to ground walls cleanly against floors and ceilings.'
                    },
                    {
                        title: 'Baked Contact Shadows Under Furniture',
                        summary: 'Soft dark ambient-occlusion drop quads beneath beds, sofas, tables, and bookshelves so interiors feel grounded without heavy real-time shadow cost.'
                    },
                    {
                        title: 'Reflective Glass & Floor Polish Specularity',
                        summary: 'Tuned roughness contrast between matte plaster walls, satin wood planks, and glossy ceramic tiles & display glass.'
                    }
                ]
            }
        ]
    },

    // ==================== CATEGORY 7: CITY STYLE PROPOSALS ====================
    {
        id: 'city_styles',
        title: 'City Style Proposals',
        plaqueText: 'CITY STYLE PROPOSALS',
        accent: '#22d3ee',
        bookColor: '#164e63',
        description: 'Proposed city layout styles (realistic & fictional/sci-fi/dystopian) plus new block and plot geometry systems.',
        subcategories: [
            {
                id: 'realistic_styles',
                name: 'Realistic City Styles',
                proposals: [
                    {
                        title: 'Haussmann Radial Boulevard (Realistic)',
                        summary: 'Grand diagonal star avenues radiating from circular civic plazas, carving crisp triangular and trapezoidal wedge blocks.'
                    },
                    {
                        title: 'Venetian Canal Lattice (Realistic)',
                        summary: 'Branching secondary waterways splitting off the main river into walkable stone-bridge neighborhoods where half the streets are canals.'
                    },
                    {
                        title: 'Machiya Narrow-Lane Grid (Realistic)',
                        summary: 'Dense human-scale Kyoto-inspired rectangular superblocks subdivided internally by quiet pedestrian alleys, pocket shrines, and deep narrow house plots.'
                    },
                    {
                        title: 'Mediterranean Hilltown Terraces (Realistic)',
                        summary: 'Winding contour-hugging streets stepping gracefully up a sloped rise with stepped staircases, whitewashed courtyards, and hilltop civic plazas.'
                    }
                ]
            },
            {
                id: 'fictional_styles',
                name: 'Fictional, Sci-Fi & Dystopian Styles',
                proposals: [
                    {
                        title: 'Solarpunk Canopy Terraces (Sci-Fi Utopian)',
                        summary: 'Curved eco-rings interwoven with elevated sky-bridges, terraced rooftop gardens, car-free greenways, and central solar spires.'
                    },
                    {
                        title: 'Cyberpunk Megablock Arcology (Sci-Fi Dystopian)',
                        summary: 'Towering multi-tier concrete superblocks connected by upper walkways, neon canyon streets, dense mid-level service decks, and tight shadowy alleys.'
                    },
                    {
                        title: 'Brutalist Monolith Ring (Dystopian)',
                        summary: 'Stark concentric concrete fortifications, austere ceremonial axes, massive slab housing blocks, and sunken floodlit utility trenches.'
                    },
                    {
                        title: 'Industrial Foundry Sprawl (Dystopian)',
                        summary: 'Gritty freight-rail corridors slicing diagonally through heavy warehouse districts, smokestack poweryards, and crammed worker housing pockets.'
                    }
                ]
            },
            {
                id: 'block_plot_shapes',
                name: 'Block & Plot Shape Proposals',
                proposals: [
                    {
                        title: 'Hexagonal Honeycomb Blocks',
                        summary: 'Six-sided city blocks meeting at clean 120° Y-intersections (eliminating 4-way deadlocks) with radial pie-wedge residential plots and central pocket parks.'
                    },
                    {
                        title: 'Concentric Ring-Sector Wedge Plots',
                        summary: 'Curved fan-shaped blocks between radial spokes where outer plots widen naturally for estate homes and inner plots tighten for townhouses.'
                    },
                    {
                        title: 'Courtyard Perimeter Superblocks',
                        summary: 'Large hollow-square blocks whose buildings form a continuous street facade around a quiet, car-free shared interior park or plaza.'
                    },
                    {
                        title: 'Organic Voronoi & Cul-de-Sac Pockets',
                        summary: 'Irregular multi-sided suburban blocks feeding short circular cul-de-sac loops with fan-shaped backyard parcels tucked against woodland edges.'
                    }
                ]
            }
        ]
    },

    // ==================== CATEGORY 8: WORLD GAMES & RECREATION ====================
    {
        id: 'world_games',
        title: 'World Games & Recreation',
        plaqueText: 'WORLD GAMES & RECREATION',
        accent: '#f472b6',
        bookColor: '#831843',
        description: 'Playable games-within-the-game & recreational parlors. Most entries are Bundled Proposals pairing a playable game engine with its in-world venue (mall shop, parlor, park table, or home furniture), alongside lightweight standalone options.',
        subcategories: [
            {
                id: 'card_tabletop',
                name: 'Card & Tabletop Games',
                proposals: [
                    {
                        title: 'Habitat Collectible Card Game (CCG)',
                        bundled: true,
                        bundleParts: ['Mall Tenant: Card & Hobby Shop', 'Card Engine & Deck Builder UI', 'Aero Booster Packs & Binder'],
                        summary: 'Strategy card game themed around O\'Neill engineering, valley factions, and colony vehicles—buy booster packs at the Mall Card Shop and duel AI opponents at play tables or your home table.'
                    },
                    {
                        title: 'High-Stakes Poker & Blackjack Lounge',
                        bundled: true,
                        bundleParts: ['Mall Tenant / Downtown Lounge', 'Card Table Engine & Betting UI', 'Aero Buy-In & Payouts'],
                        summary: 'Walk-in parlor with felt card tables offering Texas Hold\'em and Blackjack against distinct AI personalities with configurable Aero stakes.'
                    },
                    {
                        title: 'Park & Plaza Chess / Checkers Tables',
                        bundled: true,
                        bundleParts: ['City Park & Library Stone Tables', 'Board Engine & Difficulty AI', 'Optional Casual Aero Wagers'],
                        summary: 'Walk-up stone chess and checkers tables set in city parks, civic plazas, and the Library courtyard with beginner-to-master AI opponents.'
                    },
                    {
                        title: 'Colony Logistics Strategy Board Game',
                        bundled: true,
                        bundleParts: ['Mall Hobby Lounge / Home Table', 'Turn-Based Hex Board UI', 'Unlockable Board Editions'],
                        summary: 'Cozy hex-tile resource & route-building tabletop board game playable at the Mall Hobby Shop or purchased as an interactive home living-room centerpiece.'
                    }
                ]
            },
            {
                id: 'arcade_cabinet',
                name: 'Arcade & Cabinet Games',
                proposals: [
                    {
                        title: 'Retro Colony Arcade Hall',
                        bundled: true,
                        bundleParts: ['Mall Tenant: Pixel Arcade', '3–5 Playable Retro Cabinets', 'Token Dispenser & Prize Counter'],
                        summary: 'Neon-lit mall arcade housing playable retro cabinets (orbital asteroid shooter, pixel hoverbike runner, cylinder brick breaker) with local high-score boards and prize unlocks.'
                    },
                    {
                        title: 'Orbital Pinball Parlor',
                        bundled: true,
                        bundleParts: ['Mall Arcade / Home Rec Room', '2D Physics Pinball Table', 'Persistent High-Score Board'],
                        summary: 'Playable Island Three–themed pinball machines with ramp combos, zero-G multiball modes, and home-purchasable basement cabinets.'
                    },
                    {
                        title: '6-DOF Shuttle & Canyon Sim Pods',
                        bundled: true,
                        bundleParts: ['Mall Tech Boutique / Spaceport Lounge', 'Cockpit Docking & Slalom Minigame', 'Medal Ranks & Time Trials'],
                        summary: 'Sit-in simulator pods where players practice zero-G shuttle docking and tight canyon slalom runs for timed medals and Aero prizes.'
                    }
                ]
            },
            {
                id: 'parlor_sports',
                name: 'Parlor & Venue Sports',
                proposals: [
                    {
                        title: 'Billiards & 8-Ball Pool Hall',
                        bundled: true,
                        bundleParts: ['Mall Rec Lounge / Standalone Parlor', 'Cue-Aim & Ball Physics Engine', 'Purchasable Home Pool Table'],
                        summary: 'Walk-in pool hall featuring playable 8-ball and 9-ball tables with cue power/spin controls, plus an unlockable pool table for custom house basements.'
                    },
                    {
                        title: 'Ten-Pin Cylinder Bowling Alley',
                        bundled: true,
                        bundleParts: ['Commercial Structure: Bowling Alley', 'Lane Aim, Hook & Pin Physics', 'Scoring Overhead & League Nights'],
                        summary: 'Dedicated commercial bowling alley with automated overhead scoring screens, adjustable ball weight and hook, and subtle O\'Neill spin-drift flair.'
                    },
                    {
                        title: 'Pub Darts & Table Tennis Lounge',
                        bundled: true,
                        bundleParts: ['Mall Rec Lounge / Home Basement', 'Precision Aim & Rally Minigames', 'Aero Match Challenges'],
                        summary: 'Compact wall-mounted dartboards (501 & Cricket) and ping-pong tables playable in commercial lounges or installed inside your own home.'
                    }
                ]
            },
            {
                id: 'portable_recreation',
                name: 'Portable & Solo Recreation',
                proposals: [
                    {
                        title: 'Handheld Pocket Mini-Console',
                        qol: true,
                        summary: 'Lightweight portable game device opened from your HUD/equipment menu for quick solitaire, sliding-tile puzzles, or retro snake during Maglev and inter-cylinder shuttle rides—no building required.'
                    },
                    {
                        title: 'Game Rules Compendium & Personal Stats Log',
                        qol: true,
                        summary: 'Unified in-HUD reference log tracking win/loss records, arcade high scores, saved card decks, and quick-reference rules across every in-world game.'
                    },
                    {
                        title: 'Home Table Game-Surface Toggle',
                        qol: true,
                        summary: 'Allows owned living-room or basement tables to host any tabletop or card game pack you already own without making a separate trip to the mall.'
                    }
                ]
            }
        ]
    },

    // ==================== CATEGORY 9: QUALITY OF LIFE & UX ====================
    {
        id: 'quality_of_life',
        title: 'Quality of Life & UX',
        plaqueText: 'QUALITY OF LIFE & UX',
        accent: '#a3e635',
        bookColor: '#365314',
        description: 'Standalone, non-bundled improvements to navigation, HUD ergonomics, camera comfort, audio controls, and save management—no new structures or venues required.',
        subcategories: [
            {
                id: 'navigation_hud',
                name: 'Navigation, Maps & HUD',
                proposals: [
                    {
                        title: 'Interactive Minimap & Custom Waypoint Pins',
                        qol: true,
                        summary: 'Toggleable corner radar displaying nearby streets, civic landmarks, owned properties, and custom player-dropped beacon pins.'
                    },
                    {
                        title: 'Live Maglev & Shuttle Timetable Widget',
                        qol: true,
                        summary: 'Compact arrival countdown overlay for the valley Maglev loop and Inter-Cylinder Shuttles so you know exact boarding windows before traveling to a station.'
                    },
                    {
                        title: 'Minimal / Cinematic HUD Toggle & Density Presets',
                        qol: true,
                        summary: 'One-keystroke clean-HUD mode for immersive exploration alongside configurable telemetry and compass visibility presets.'
                    },
                    {
                        title: 'Context-Sensitive Controls & Keybind Sheet',
                        qol: true,
                        summary: 'Searchable quick-reference overlay showing active controls for walking, hoverbikes, semi-trucks, forklifts, and civic planning terminals.'
                    }
                ]
            },
            {
                id: 'camera_photo',
                name: 'Camera, Photo Mode & Comfort',
                proposals: [
                    {
                        title: 'Free-Cam Photo Mode with Time Freeze',
                        qol: true,
                        summary: 'Pause cylinder motion and fly a free camera with FOV slider, composition grid, and clean UI-free screenshot capture.'
                    },
                    {
                        title: 'FOV, Mouse Sensitivity & Head-Bob Comfort Sliders',
                        qol: true,
                        summary: 'In-game settings modal to tune field of view, look sensitivity, invert-Y, and optional subtle walking head-bob.'
                    },
                    {
                        title: 'Vehicle Chase-Cam Distance Presets',
                        qol: true,
                        summary: 'Cycle cleanly between tight cockpit, standard follow, and wide scenic camera distances on hoverbikes and freight trucks.'
                    }
                ]
            },
            {
                id: 'audio_ambience',
                name: 'Audio & Ambience Controls',
                proposals: [
                    {
                        title: 'Procedural Habitat Soundscape & Volume Mixer',
                        qol: true,
                        summary: 'WebAudio ambient breeze, river flow, footsteps, hoverbike hum, and authentic vacuum silence transitions with Master, SFX, and Ambience sliders.'
                    },
                    {
                        title: 'Toggleable Vehicle & Home Ambient Radio',
                        qol: true,
                        summary: 'Optional mellow synth, lo-fi, and colony weather-bulletin channels inside vehicles and homes that fade cleanly in exterior space vacuum.'
                    }
                ]
            },
            {
                id: 'saves_workflow',
                name: 'Saves, Properties & Parking QoL',
                proposals: [
                    {
                        title: 'Multi-Slot Local Save Profiles & JSON Export',
                        qol: true,
                        summary: 'Name, duplicate, and export/import complete world states including city styles, custom house blueprints, Aero balance, ownership, and to-do items.'
                    },
                    {
                        title: 'Owned Property Directory & One-Click Beacon Retarget',
                        qol: true,
                        summary: 'Single directory listing every apartment, house, and plot you own across both cylinders with instant Home Beacon retargeting.'
                    },
                    {
                        title: 'Hoverbike Smart-Park Alignment & Battery Badge',
                        qol: true,
                        summary: 'Gentle curb/driveway/charger-pad snap alignment when dismounting hoverbikes plus a crisp charge-percentage indicator above parked bikes.'
                    }
                ]
            }
        ]
    }
];

export function getProposalBookshelf(shelfId) {
    return PROPOSAL_BOOKSHELVES.find(s => s.id === shelfId) || PROPOSAL_BOOKSHELVES[0];
}
