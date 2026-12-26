# O'Neill Cylinder ("Island Three") — Project Handoff Note

> **Context for the incoming agent:** You have direct access to the local repository (`C:\Users\black\oneill-cylinder`), but none of the prior chat history. Read this document end-to-end before proposing or making changes. Pay special attention to **Decisions We Made & Why**, **Things We Tried That Didn't Work**, **How the User Likes to Work**, and **Where I'm Unsure**.

---

## 1. What the Project Does & Who It's For

**O'Neill Cylinder ("Island Three")** is an interactive, first-person and vehicle-scale 3D space-habitat simulator built for the project owner's personal worldbuilding, architectural exploration, and logistics/life-sim gameplay loop.

- **Stack:** Vanilla ES Modules + **Three.js** (`WebGLRenderer` with `logarithmicDepthBuffer: true`, heavy `InstancedMesh` batching) + **Tailwind CSS** HUD/glassmorphic device panels, served locally via **Vite** (`localhost:5173`). No React, no TypeScript build pipeline.
- **Scale & Setting:**
  - Two counter-rotating O'Neill cylinders (**Cylinder A** CW, **Cylinder B** CCW), each `32 km` long × `8 km` diameter (`RADIUS = 4000 m`), spaced `60 km` center-to-center (`ISLAND_THREE_CENTER_DIST = 60000`), connected at both ends by non-rotating bridge arms.
  - Each cylinder has 3 land valleys, 3 window strips, and 3 articulated 45° exterior sunlight mirrors driving a 24-hour day/night cycle and mirror-closing condensation rainfall.
  - Streamed procedural **Tier-3 cities** (8 per valley, ~1.6 km diameter on `+8.0 m` engineered terraces) with Downtown glass skyscrapers, Mid-Rise apartments, Suburban houses with attached garages, Urban Parks with solar hoverbike chargers, **City Hall** (with a self-serve 2D CAD map & architectural floor-plan viewer), **Solstice Galleria** 2-story shopping mall (housing Suite 101: Apex Grav-Craft Hoverbike Workshop with 7 modular hoverbikes), **Orbital Vault** 3-story moving & storage, and Fresh Market Supermarkets.
  - Valley-wide highway network, elevated **Maglev** rail & stations, carved rivers & hydro-pump stations, **Distribution Centers** (walk-in warehouse, BOL paperwork clerk, electric semi-trucks, forklifts, autonomous & player-drivable electric Yard Dogs), farms, highway EV Rest Areas (with walk-in convenience stores + walk-in beverage fridge), and **Arm-Synchronized Inter-Cylinder End-Cap Shuttles**.
  - **Progression & Property Loop:** Players spawn inside a randomly assigned starter apartment in Cylinder A, carry a Personal Aero Card (`[P]`), deploy/ride a modular Back-slot hoverbike (`[B]` place/stow, `[F]` mount/dismount), haul freight or work DC jobs to earn **Aero**, lease 1 storage vault at Orbital Vault, and buy/sell houses (with live 3D storage crates in vaults, house garages, and a 1-box apartment closet).

---

## 2. File & Folder Responsibilities

*(The user color-codes folders in their editor; see `folder_color_guide.md` if present. Files marked with `*` were NOT fully visible in my final context—read them from disk before editing.)*

### Root (`src/`)
- `src/main.js` — Three.js scene/camera/renderer boot, counter-rotating cylinder loop, starter-apartment spawn, player physics & camera controller (on-foot, hoverbike, semi, maglev, forklift, yard dog, shuttle, exterior orbit).
- `src/state.js` — Shared mutable runtime singletons (`world`, `player`, `economy`, `equipment`, `home`, `extCam`, `keys`, `uiState`, `timeState`, `weatherState`, `lightingState`, `bike`, `maglev`, `truck`, `forklift`, `yardDog`, `shuttleRide`, `built`).
- `src/devMode.js` — **Single master `DEV_MODE` boolean** (`true` currently). Controls starting hoverbike (`meridian_monarch` vs `viceroy_hobbyist`), starting Aero (`1,000,000` vs `2,500`), `[C]` instant cylinder swap, `[V]` exterior orbit, `[N]` mirror skip, speed cheat modes, clock speed, and Goto DC warp.
- `src/config.js`*, `src/math.js`* — World constants (`RADIUS`, `LENGTH`, `OMEGA`, `VALLEY_W`, `SPEED_MODES`, palettes) and deterministic PRNG/cylinder math (`mulberry`, `wrapAngle`, `groundAt`, `riverS`, `terrainH`, `segAt`, `facToWorld`).

### UI & Input (`src/ui/`)
- `src/ui/input.js` — Global keyboard/mouse/wheel/touch bindings, pointer-lock management, `[Tab]` Free-Mouse Cursor Mode trigger, and HUD button wiring (gated via `DEV_CONFIG`).
- `src/ui/hud.js`*, `src/ui/cursorMode.js`* — Telemetry HUD DOM bindings, toasts, Free-Mouse raycast clickable registry (`registerClickableProvider`), and reusable glassmorphic device modal (`openDevicePanel`).

### Player & Property (`src/player/`, `src/property/`)
- `src/player/equipment.js`, `equipmentUI.js` — Back-slot hoverbike, Personal Aero Card wallet, hand-carried compact items, hoverbike Cargo Mod slot tracking, and `[P]` Gear panel.
- `src/property/access.js` — Unified doorway & LumaStat zone access rules (`house_door`, `apt_unit`, `storage_unit`, `tower_boss`, `mall_store_closed`).
- `src/property/events.js` — Ownership/storage change pub-sub bus.
- `src/property/storageBoxes.js` — Compatibility barrel re-exporting `storageLogic.js` (capacity/mass rules), `storageCrates3D.js` (live 3D crate meshes synced to vaults/garages/closets), and `storageTransferUI.js` (glassmorphic transfer modal).
- `src/property/housing.js`*, `storage.js`*, `constants.js`* — Deed ownership, starter apartment assignment, and storage tier definitions.

### Vehicles (`src/vehicles/`, `src/vehicles/hoverbike/`)
- `src/vehicles/hoverbike.js` & `hoverbike/parts.js` — Compatibility barrels for the modular hoverbike system.
- `src/vehicles/hoverbike/catalogParts.js`, `catalogFrames.js`, `stats.js` — Makes, Null Drives, Shears, Inertial Dampeners, Batteries, Frames, 8 model presets, stat engine, and frame-limit checks.
- `src/vehicles/hoverbike/physics.js` — Deploy/stow `[B]`, mount/dismount `[F]`, hover flight/drift/regen physics, cargo-loaded stow rules, and anti-wedge/double-tap escape safeguards.
- `src/vehicles/hoverbike/mesh.js` & `models/*` — Hardpoint-based 3D assembler (`frames.js`, `frame{Pathfinder,Workhorse,Envoy,Redline,Monarch,Zenith}.js`, `batteries.js`, `nullDrives{,Utility,Performance}.js`, `shears{,Utility,Performance}.js`, `dampeners.js`, `helpers.js`).
- `src/vehicles/yardDog.js`, `yardDogAI.js`, `yardDogHud.js` — DC terminal tractor fleet (2 autonomous NPCs + 1 player-drivable), obstacle-free yard waypoint routing, articulated trailer spotting, and HUD/beacon.
- `src/vehicles/semi.js`*, `semiMeshes.js`*, `maglev.js`*, `forklift.js`* — Highway semi-trucks, Maglev train, and warehouse forklifts.

### Logistics (`src/logistics/`)
- `src/logistics/dcOps.js`*, `dispatch.js`* — Distribution Center YMS state machine, BOL paperwork UI, dock doors/trailers, and highway semi dispatch beacons.

### World Core & Streaming (`src/world/`)
- `src/world/cylinder.js` — Cylinder land strips (`128×512` cached to `V.hGrid`), window strips, 45° mirrors, airtight end caps + river portals, dual-rail connecting bridges (`+Y` Cyan / `-Y` Amber), starfield, clouds, day/night & continuous space-sunlight lighting.
- `src/world/planner.js` — Deterministic macro-planner for 3 valleys/cylinder: 8 Tier-3 cities, highway & Maglev corridors, DCs, farms, EV stops, Valley 0 North/South End-Cap Shuttle sites + `isShuttleSpur` paved highways, and hydrology hook.
- `src/world/cities.js` & `cityPlan.js` — Streams cities in/out, pre-zones blocks into Downtown, Commercial Boulevard (including 2-block super-plots), Civic, Infrastructure, Midrise, Residential, and Parks.
- `src/world/cityTerrace.js` (barrel) + `cityTerrace/{bridges,quays,outfalls}.js` — Automatic bank-to-bank 3D city canal bridges, concrete quay seawalls + quay storm outfalls, circular perimeter retaining wall + Spawn Trail gateway, and curved concrete outer-embankment stormwater flumes.
- `src/world/weather.js` & `groundWetness.js` — Mirror-closing orbital rain streaks (single `LineSegments` draw call with 3D roof/canopy/interior occlusion), procedural Web Audio rain with indoor wall/roof muffling & vacuum silence, wet surface sheen, pooled raindrop splashes, and live stormwater outfall jets.
- `src/world/facilities.js` (barrel) + `facilities/{distributionCenter,farm,evStop,highway}.js` — Streamed DCs, farms, EV Rest Areas (slip ramps, megachargers, hoverbike charger, convenience store shell), and elevation-following highways/Maglev guideways.
- `src/world/cityStorage.js`, `realEstateUI.js`, `interiors.js` — Orbital Vault exterior block, Real Estate & Leasing modals, and main interior loop coordinator.
- `src/world/terrain.js`*, `spatial.js`*, `streaming.js`*, `collision.js`*, `assets.js`*, `bridges.js`*, `hydrology.js`*, `hydrologyPlan.js`*, `ownership.js`*, `homeBeacon.js`*, `spawnPlaza.js`*, `citySupermarket.js`* — Core terrain/datum/collision/streaming/hydrology modules (inspect on disk).

### Inter-Cylinder Shuttles (`src/world/shuttle/`)
- `shuttleSystem.js` — 4 permanent End-Cap Terminals (Valley 0 North & South on Cyl A & B), 4 paired shuttles (`N-1`, `N-2`, `S-1`, `S-2`) locked mathematically to `cylAGroup.rotation.z`, level H-Rail docking/switchyard animation, Down & Out bulkhead-to-arm latching, dynamic 3D OBB shuttle hull colliders, and 1st/3rd-person transit cameras.
- `shuttleMesh.js` — Pressurized Mag-Clasp Transfer Shuttle 3D mesh (separable exterior/interior cabin + live 3D rear cargo crates) and station exterior shell (24-stall parking lot, hoverbike pads, grounded H-Rail switchyard & twin ground-level bulkhead tunnels).
- `shuttleUI.js` — Terminal Dispatch Console (live arm clock, dual-side arm tracker, 6-slot cargo hold load/unload, boarding) and bottom-center In-Transit Passenger HUD.

### City Blocks & City-Wide Architectural Exteriors (`src/world/cityBlocks/`)
- `registry.js`, `index.js`, `decalPainter.js`, `yardSigns.js`, `parkChargers.js`, `shoppingMall.js`, `cityHall.js` — Plug-in city landmark handlers, 2×2 tiled ground decals, FOR SALE/OWNED yard signs, and interactive Park/EV Hoverbike Inductive Recharge Stations.
- `exteriors/builder.js`, `residential.js`, `tower.js`, `landmarks.js` — Batches every building's real 3D exterior shell across a streamed city into ~6–7 `InstancedMesh` draw calls using rigid per-building cylinder matrices, with clear daytime glass and custom GLSL warm nighttime window illumination (`extWindowMat` & `extCurtainGlassMat`).

### City Hall 2D CAD Map & Blueprints (`src/world/cityHall/`)
- `cityMapData.js`, `cityMapCanvas.js`, `cityHallUI.js` — Interactive 2D municipal base map (pan/zoom, district layers, live player pin, searchable directory).
- `blueprintExtractor.js`, `sitePlanExtractor.js`, `planRenderer.js`, `planDraw.js`, `planOverlays.js` — Runs any building's actual 3D interior builder in zero-GPU `_blueprintMode` to slice true 2D CAD floor plans + exterior site plans, complete with a 1:1 Player (`Ø 0.90 m`) / Hoverbike (`Ø 2.00 m`) clearance probe and tape-measure ruler.

### Walk-In Interiors (`src/world/interiors/`)
- `registry.js` — Maps every building/facility `type` to its builder and streaming pool weight.
- `runtime/{pool,hooks,interactions}.js` — Proximity interior streaming (`LOAD_DIST = 48 m`, `UNLOAD_DIST = 64 m`, `MAX_POOL_WEIGHT = 28`), seamless exterior-shell hiding/restoring, Free-Mouse raycast hooks, ownership lock sync, and `[E]`/`[F]` interaction priority.
- `builder.js` & `builder/{architecture,openings,materials,compiler}.js` — Canonical `(ux, y, uz)` interior builder, opening-punched walls, doors/shutters/LumaStats, curtain-wall glass shader, and `InstancedMesh` compiler (also records `lightFixtures` and `_blueprintMode` `planLedger`).
- `lightingConfig.js` & `fixtureLighting.js` — Centralized per-building ceiling-fixture lighting profiles (`dayIntensity` vs `nightIntensity`, `color`, `distance`, `decay`) driving a permanent 4-`PointLight` world pool anchored statically to physical ceiling panels (zero player glow).
- `house.js`, `apartment.js`, `residentialShared.js`, `residential.js` (barrel) — 1- & 2-story houses (attached garage, downstairs study, upstairs bath/bedrooms) and multi-floor apartments.
- `storage.js`, `shoppingMall.js`, `cityHall.js`, `cityHallTerrace.js`, `evConvenienceStore.js`, `mallShops/{index,registry,hoverbikeWorkshop}.js` — Landmark interiors & plug-in mall tenants (Suite 101 Hoverbike Workshop).
- `facilities/{maglevStation,farmBarn,greenhouse,dcWarehouse,shuttleStation}.js` & `facilitiesInteriors.js` (barrel) — Facility interiors.
- `commercial.js`*, `supermarket.js`*, `lumastat.js`*, `furniture/*`* — Skyscraper offices, supermarket, LumaStat smart-home panel/shutter controller, and furniture prefabs (inspect on disk).

---

## 3. How the Main Parts Connect

1. **Frame Loop (`src/main.js`):**
   - Counter-rotates `cylAGroup.rotation.z += OMEGA * dt` and `cylBGroup.rotation.z -= OMEGA * dt`.
   - Calls `updateDayNight` → `updateLightFrame` → beacons → `updateHydrology` → `updateInterCylinderShuttles`.
   - In habitat view: `updateWorldStreaming` (streams cities, highways, DCs, farms) → `updateDCOps` → `updateInteriors` (streams interiors within 48 m, updates doors, LumaStat zones, stationary `fixtureLighting`, prompts) → `updateCursorMode` → `updateParkedBike` → `updateParkChargers` → active vehicle/on-foot physics & camera → `updateWeather` → `updateGroundWetness` → `updateTelemetryHud` → `render`.
2. **Coordinate Alignment:**
   - World positions on a cylinder use `(theta, z, elev)` where `s = (theta - thv) * R`. `positionOnCylinder()` places any object cleanly on the curved inner hull.
   - Streamed cities compile exterior architectural shells (`cityBlocks/exteriors/`) using the exact same rigid per-building matrix (`bldgMat`) as `runtime/pool.js`. When a player walks within 48 m, `pool.js` zeros out ONLY that building's slice (`extRanges`, `mBIdx`, etc.) in the city-wide `InstancedMesh`es and mounts the walk-in interior group in its exact place—restoring the exterior matrices on unload.
   - `blueprintExtractor.js` calls the exact same `buildInteriorByType()` with `target._blueprintMode = true` so City Hall's 2D CAD floor plans automatically stay 1:1 with the real 3D geometry.
3. **Collision (`collision.js` + `pool.js`):**
   - Exterior static colliders live on `c.boxCols` / `sg.boxCols` / `dc.boxCols` (skipped via `_skipRanges` while an interior is loaded).
   - Interior colliders live on `entry.boxes` (8-float OBB stride). `shuttleStation.js` appends 2 dynamic OBB slots (16 floats) updated every frame by `shuttleSystem.js` so docked/moving shuttles are solid.
4. **Interaction Priority (`runtime/interactions.js`):**
   - Strictly separates `[E]` environment prompts (doors, terminals, consoles, chargers, yard signs, shutters, elevators) from `[F]` vehicle mounts (hoverbike, forklift, yard dog) so a parked vehicle beside a door never hijacks opening the door.

---

## 4. Key Decisions We Made & Why

- **Single `DEV_MODE` Toggle (`src/devMode.js`):** Consolidated all dev shortcuts (starting Monarch vs Hobbyist, Aero balance, `[C]` swap, `[V]` orbit, `[N]` skip, speed modes, Goto DC) into one boolean for trivial release/playtest switching.
- **Arm-Synchronized Non-Rocket Shuttles + Level H-Rail:** Shuttles are pressurized railcars paired 1:1 between opposite end-cap docks. All launches/arrivals are derived directly from `cylAGroup.rotation.z` so shuttles ONLY latch onto the Connecting Arm's literal `+Y` (Cyan, A→B) and `-Y` (Amber, B→A) outer rail surfaces (`y = ±161.4 m`) at the exact moment the arm clocks past—transferring rim-to-rim without visiting either cylinder's center hub. Stations use a flat H-Rail switchyard (Input Rail → curved S-switch → Horizontal 0° Boarding Dock / Output Rail → Down & Out through ground-level bulkhead tunnels) plus a 24-stall parking lot connected via flush `isShuttleSpur` highways.
- **City-Wide Architectural Exteriors Without Interior Bloat:** Distant cities stay unbuilt (`streaming.js`), and interiors only load within 48 m, but streamed cities show true exterior architecture (recessed open windows, balconies, sky-reflecting curtain walls) so the user can judge exterior visuals from afar without killing FPS.
- **Stationary Ceiling-Fixture Lighting (`lightingConfig.js` + `fixtureLighting.js`):** Removed player-emitted interior light completely and moved to a permanent **4-`PointLight` pool** permanently attached to `world.scene` (never added/removed dynamically). Split `dayIntensity` vs `nightIntensity` so sunlit halls like City Hall aren't blown out during the day, and forced off LumaStat rooms strictly to `0.0` so unlit rooms match exterior lighting.
- **Continuous Space Daylight & Vacuum Silence:** Interior colony night (closed mirrors) must NOT turn off the Sun outside in space (`cylinder.js` blends to inertial sunlight in vacuum/orbit), and rain audio/particles cut out completely in vacuum (`weather.js`, `groundWetness.js`).
- **Modularization & Compatibility Barrels:** Large files were broken into ~150–300 line modules behind thin barrels (`residential.js`, `facilitiesInteriors.js`, `storageBoxes.js`, `cityTerrace.js`, `hoverbike/parts.js`, `shears.js`, `nullDrives.js`) to keep navigation clean and preserve imports.

---

## 5. Things We Tried That Didn't Work

1. **Detouring shuttles to the cylinder center hub / elevated sky-ramp on stilts:** Physically wrong for rotating-arm transfer and looked awful. Replaced with direct rim-to-rim arm latching and grounded H-Rail switchyard + ground-level bulkhead tunnels.
2. **Timer-based shuttle interval decoupled from cylinder rotation:** Caused shuttles to arrive/depart before or after the physical arm passed. Replaced with pure rotation-angle milestones (`getCorridorMilestones`).
3. **Shuttle riding underneath the arm rail:** Initially placed shuttle origin at the rail center (`±146`), making the glowing rail float above the windshield. Fixed by riding atop `ARM_TRACK_SURFACE_Y = 161.4` with `up = (0, railSide, 0)`.
4. **Per-primitive cylinder curving + opaque interior backing boxes on city exteriors:** Caused tall skyscraper curtain walls to converge inward into the backing box at the top floors (black caps in daylight) and made house windows look obviously blocked. Fixed with rigid per-building `bldgMat` + removing backing boxes + unlit custom GLSL day-clear/night-glow shaders (`extWindowMat`, `extCurtainGlassMat`).
5. **Dynamic `add()`/`remove()` of 8 `PointLight`s (plus dummy PointLight stubs) in `world.scene`:** Triggered massive Three.js shader recompilation lag on apartment spawn and room transitions. Fixed with a permanent 4-light pool on `world.scene` and inert `THREE.Object3D` stubs for `lumastat.js`.
6. **Symmetric `±(hw + garageW)` interior bounds check in `runtime/pool.js`:** Walking near a house's non-garage exterior wall overlapped the neighboring house and snapped lighting to exterior. Fixed with exact asymmetric `garage.side` bounds.
7. **Letting `highway.js` apply the `+8.0 m` city-B ramp to shuttle access spurs:** Made the road float overhead in front of the shuttle station. Fixed with `getRoadElev()` handling `sg.isShuttleSpur`.
8. **Reading the blue channel of LumaStat off-panel material for dimmer level:** Left a faint glow even with lights OFF. Fixed by querying `getZoneState()` and checking warm-red > blue strictly returning `0`.
9. **Leaving a `0.36 m` gap between the 2-story house staircase and wall:** Left an overhanging Floor 2 slab lip that trapped players walking up the stairs near the wall. Fixed by placing `stairX` flush to `hw - extT` and extending the Floor 2 slab hole to `hw - extT`.

---

## 6. Known Bugs & Rough Edges

- **Interior Ceiling-Fixture Lighting Tuning:** The architecture is in place (`src/world/interiors/lightingConfig.js`), and daytime City Hall blowout + player glow are fixed, but the user specifically plans to **tune per-building lighting** (colors, intensities, throw distances, and night feel across houses, apartments, malls, City Hall, etc.).
- **Unverified Visual Check After Last Edit:** The very last change shifted the 2-story house staircase flush to the exterior wall in `src/world/interiors/house.js` and fixed a missing closing brace—verify in-game that walking up the stairs along the wall is completely smooth and check City Hall's 2D CAD floor plan for the 2-story house to confirm the updated stair alignment renders cleanly.
- **Shuttle Coverage:** End-Cap Shuttle Stations currently exist only in **Valley 0** (North & South on Cyl A & B), not Valleys 1 & 2. Also, the shuttle station interior's `onBoardDocked` / console works, but shuttle sound effects, exterior arm boarding animations from afar, and direct cargo-to-vehicle transfer aren't built yet.
- **Empty City Lots & Vacant Mall Suites:** Civic/Infrastructure/Commercial lots (`cityPlan.js`) and Solstice Galleria Suites `102–108` & `201–208` are intentionally reserved placeholders awaiting future buildings/stores.
- **LumaStat `roomBounds` Edge Cases:** Padded `house.js` LumaStat `roomBounds` and fixed `pool.js` house overlap; worth spot-checking apartments and multi-room buildings if the user reports any remaining wall-edge lighting flicker.

---

## 7. What's Next (Likely Priorities)

1. **Tune Per-Building Interior Lighting** using `src/world/interiors/lightingConfig.js` (and potentially adjust LumaStat defaults/ambient fill per room type).
2. **Exterior Architectural Iteration:** Now that all streamed cities render real 3D exteriors (`src/world/cityBlocks/exteriors/`), the user wants to evaluate and refine how building exteriors look (houses, apartments, skyscrapers, landmarks).
3. **Fill Reserved City Plots & Solstice Galleria Retail Suites:** Plug new civic/utility/commercial landmarks into `cityBlocks/registry.js` and new mall shops into `interiors/mallShops/` via `registerMallTenant()`.
4. **Expand Shuttle & Inter-Cylinder Gameplay:** Optional Valley 1 & 2 shuttle stations, shuttle audio/atmosphere, or inter-cylinder freight/cargo contracts once `DEV_MODE` is flipped to `false`.

---

## 8. How the User Likes You to Work

- **Strictly Scoped, Surgical Edits:** If the user asks to fix *one* specific thing (e.g., "fix the gap between the stairway and wall"), touch **only** that exact geometry/logic. Do **not** redesign rooms, move staircases, touch lighting, or refactor unrelated code unless explicitly asked.
- **Verify Physical & Visual Logic First:** The user tests in first-person and checks screenshots closely—grass clipping, z-fighting, door swings vs stairs/furniture, hitbox clearances (`0.45 m` player radius), backwards desks, floating roads, and physical realism (e.g., sun in space, silence in vacuum, shuttle riding *on top* of the arm's side rail, arm-synchronized timing). Always trace exact coordinates and facing signs (`mirror`, `facing`) before editing.
- **No Broken Merges or Partial Clips:** Always verify imports, matching braces, and no duplicate blocks before finishing an edit. Since you're in Antigravity with filesystem/terminal access, make clean surgical edits and double-check syntax.
- **Respect Modularity & Registries:** Keep new files lean (~150–300 lines soft cap), follow the established subfolder structure, and use the existing plug-in registries (`registerCityBlock`, `registerInteriorType`, `registerMallTenant`, `registerFrameModel`, etc.).
- **Keep Dev Tools Behind `src/devMode.js`:** Never scatter hardcoded dev cheats outside `DEV_MODE` / `DEV_CONFIG`.
- **Direct, Straightforward Communication:** Be concise, practical, and honest about trade-offs or uncertainties—no fluff.

---

## 9. Where I'm Unsure (Verify Directly on Disk!)

1. **Uninspected Core Files:** My final context did not include the full source of `config.js`, `math.js`, `terrain.js`, `spatial.js`, `streaming.js`, `collision.js`, `assets.js`, `bridges.js`, `hydrology.js`, `hydrologyPlan.js`, `ownership.js`, `homeBeacon.js`, `spawnPlaza.js`, `citySupermarket.js`, `lumastat.js`, `commercial.js`, `supermarket.js`, `furniture/*`, `dcOps.js`, `dispatch.js`, `semi.js`, `semiMeshes.js`, `maglev.js`, `forklift.js`, `hud.js`, `cursorMode.js`, `package.json`, or `index.html`. Read them directly before modifying anything that interacts with them.
2. **Exact Disk State of `src/world/interiors/mallShops/registry.js`:** The cached artifact snapshot in my context appeared truncated near the bottom of `registry.js` (inside `createShopInteractable`), though the user's local app runs fine. Inspect the real file on disk to confirm it's intact.
3. **Exact Disk State of Recent Multi-File Patches:** Because the user was manually copy-pasting files during our chat (and caught a couple of partial/missing pastes earlier), confirm on disk that `src/world/interiors/house.js` (latest stair-flush + brace fix), `src/world/interiors/fixtureLighting.js`, `src/world/interiors/builder/materials.js`, and `src/world/cityBlocks/exteriors/residential.js` match the final working versions with zero syntax or console errors.
4. **Nighttime City Skyscraper & Window Visual Balance:** The new `extWindowMat` (houses/apartments/landmarks) and `extCurtainGlassMat` (downtown towers) night shaders were just introduced alongside the apartment lag fix—double-check visually with the user whether brightness, lit-room ratio (~68%), and color warmth look right at night and dusk.
5. **Exact Player Collision Margin on the Latest 2-Story House Stairs:** In `house.js`, the Floor 2 stairwell hole now runs to `hw - extT` and `stairX = (hw - extT) - stairW * 0.5`; verify in-game that the exterior wall thickness (`extT = 0.24`) and step colliders don't catch the player's `0.45 m` radius anywhere along the climb.