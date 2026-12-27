/**
 * File: src/world/interiors/lightingConfig.js
 * Centralized Per-Building Ceiling-Fixture Lighting Profiles
 *
 * Each archetype defines separate `dayIntensity` (subtle fill when sunlight already enters
 * windows/skylights so halls like City Hall never blow out in daylight) and `nightIntensity`
 * (full warm/crisp illumination at night or when privacy shutters are closed).
 * All lights anchor statically to physical ceiling fixtures (`addLightPanel`), NEVER to the player!
 */

export const MAX_INTERIOR_FIXTURE_LIGHTS = 4;

export const DEFAULT_LIGHTING_PROFILE = {
    color: 0xfff4e0,        // Warm architectural neutral
    dayIntensity: 0.08,     // Subtle daytime fill (zero daylight blowout!)
    nightIntensity: 0.56,   // Full intensity at night or with shutters closed
    distance: 18,           // Light throw radius (meters)
    decay: 1.55,            // Realistic distance attenuation
    maxActiveLights: 4      // Max simultaneous ceiling PointLights active near the player
};

export const BUILDING_LIGHTING_PROFILES = {
    house: {
        color: 0xffe8c6,    // Cozy warm residential light
        dayIntensity: 0.07,
        nightIntensity: 0.54,
        distance: 13,
        decay: 1.60,
        maxActiveLights: 3
    },
    apartment: {
        color: 0xffebd0,    // Warm residential suite & corridor light
        dayIntensity: 0.07,
        nightIntensity: 0.52,
        distance: 14,
        decay: 1.60,
        maxActiveLights: 3
    },
    city_hall: {
        color: 0xf4f8ff,    // Crisp civic architectural daylight-white
        dayIntensity: 0.05, // Sunlit rotunda & tall windows keep daytime natural — zero glare!
        nightIntensity: 0.62,
        distance: 26,
        decay: 1.45,
        maxActiveLights: 4
    },
    library: {
        color: 0xfff4e0,    // Warm scholarly architectural reading light
        dayIntensity: 0.06, // Tall clerestory rotunda keeps daytime bright and glare-free
        nightIntensity: 0.62,
        distance: 26,
        decay: 1.45,
        maxActiveLights: 4
    },
    shopping_mall: {
        color: 0xfff8eb,    // Bright retail promenade & skylight atrium gallery
        dayIntensity: 0.08,
        nightIntensity: 0.64,
        distance: 26,
        decay: 1.45,
        maxActiveLights: 4
    },
    tower: {
        color: 0xf0f6ff,    // Clean modern commercial office white
        dayIntensity: 0.09,
        nightIntensity: 0.60,
        distance: 22,
        decay: 1.5,
        maxActiveLights: 4
    },
    supermarket: {
        color: 0xf8fbff,    // Bright retail grocery aisle lighting
        dayIntensity: 0.14,
        nightIntensity: 0.68,
        distance: 22,
        decay: 1.45,
        maxActiveLights: 4
    },
    moving_storage: {
        color: 0xedf4ff,    // Clean climate-controlled storage bay lighting
        dayIntensity: 0.12,
        nightIntensity: 0.64,
        distance: 24,
        decay: 1.45,
        maxActiveLights: 4
    },
    ev_convenience_store: {
        color: 0xf7fbff,    // Bright 24-hour travel center lighting
        dayIntensity: 0.12,
        nightIntensity: 0.60,
        distance: 16,
        decay: 1.5,
        maxActiveLights: 4
    },
    dc_warehouse: {
        color: 0xeaf2ff,    // High-bay industrial warehouse LEDs
        dayIntensity: 0.18,
        nightIntensity: 0.80,
        distance: 34,
        decay: 1.4,
        maxActiveLights: 4
    },
    maglev_station: {
        color: 0xedf7ff,    // Transit concourse & platform canopy lighting
        dayIntensity: 0.08,
        nightIntensity: 0.62,
        distance: 24,
        decay: 1.45,
        maxActiveLights: 4
    },
    shuttle_station: {
        color: 0xeaf6ff,    // Aerospace high-bay terminal lighting
        dayIntensity: 0.12,
        nightIntensity: 0.72,
        distance: 28,
        decay: 1.4,
        maxActiveLights: 4
    },
    farm_barn: {
        color: 0xffdfad,    // Warm hanging timber barn lamps
        dayIntensity: 0.12,
        nightIntensity: 0.64,
        distance: 22,
        decay: 1.45,
        maxActiveLights: 3
    },
    farm_greenhouse: {
        color: 0xf8f0ff,    // Crisp greenhouse white + magenta horticultural strips
        growColor: 0xe879f9,
        dayIntensity: 0.06,
        nightIntensity: 0.60,
        distance: 20,
        decay: 1.45,
        maxActiveLights: 4
    }
};

/**
 * Look up the lighting profile for an interior `type`, falling back to `DEFAULT_LIGHTING_PROFILE`.
 */
export function getBuildingLightingProfile(type) {
    return (type && BUILDING_LIGHTING_PROFILES[type]) || DEFAULT_LIGHTING_PROFILE;
}