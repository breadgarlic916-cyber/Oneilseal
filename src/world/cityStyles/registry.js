/**
 * File: src/world/cityStyles/registry.js
 * Plug-In City Layout Style Registry & In-City Elevation Engine
 *
 * Manages distinct architectural city styles (street topology, topography/elevation,
 * park styling, and river canal treatment) and provides the single-source-of-truth
 * `getCityElevationAt(c, s, z)` function shared across physics (`terrain.js`),
 * curved ground decals (`decalPainter.js`), 3D buildings (`cities.js`), and interiors (`pool.js`).
 */

import { riverS, sstep, vnoise } from '../../math.js';
import { sampleCityElevGrid } from './siteGrading.js';
import { sampleMasterTerraceElev } from './masterPlanner/terraceGrading.js';

export const DEFAULT_CITY_STYLE = 'classic_grid';

const CITY_STYLES = new Map();

export function registerCityStyle(id, spec) {
    if (!id || !spec) return;
    CITY_STYLES.set(id, { id, ...spec });
}

export function getCityStyle(id) {
    return CITY_STYLES.get(id) || CITY_STYLES.get(DEFAULT_CITY_STYLE);
}

export function getAllCityStyles() {
    return Array.from(CITY_STYLES.values());
}

/**
 * Evaluate exact continuous ground elevation inside city `c` at cylinder coordinates `(s, z)`.
 *
 * Guarantees:
 *  - `classic_grid` returns flat `c.baseH` (+8.0 m) with zero extra math.
 *  - All elevated/hilly styles taper smoothly back to `c.baseH` at the circular outer terrace
 *    rim (`terraceR`) AND along the urban river canal banks (`perpRiverDist < 65 m`) so outer
 *    retaining walls, highway entry gates, canal quays, bridges, and storm drains stay 100% flush.
 *  - Major landmark pads (`c.levelPads`: City Hall, Library, Mall, Storage, Supermarket) smoothly
 *    level out to their exact pad height so grand staircases, ramps, and truck docks sit millimeter-flush.
 */
export function getCityElevationAt(c, s, z) {
    const baseH = c && c.baseH != null ? c.baseH : 8.0;
    if (!c || !c.layoutStyle || c.layoutStyle === DEFAULT_CITY_STYLE) return baseH;

    const dx = s - c.sc;
    const dz = z - c.zc;
    const ca = Math.cos(c.a);
    const sa = Math.sin(c.a);
    const x = dx * ca + dz * sa;
    const y = -dx * sa + dz * ca;

    // Exact analytical stepped-terrace model (`master_terraces`): 0.0000 m flat on both lower & upper roads!
    if (c.masterElevModel) {
        return baseH + Math.max(0, sampleMasterTerraceElev(c, x, y, s, z));
    }

    // Single-source-of-truth rule-first graded elevation surface (`c.elevGrid`):
    // Guarantees 100% flat built blocks, smooth harmonic street ramps, and exact canal/rim flushness!
    if (c.elevGrid) {
        return baseH + Math.max(0, sampleCityElevGrid(c.elevGrid, x, y));
    }

    const dist = Math.hypot(x, y);
    const terraceR = c.terraceR || c.r * 1.20;
    if (dist >= terraceR - 14) return baseH;

    // Smooth boundary envelope: zero offset at outer retaining wall & river canal seawalls
    const rimEnv = 1 - sstep(terraceR - 68, terraceR - 20, dist);
    const rivD = Math.abs(s - riverS(z, c.rs));
    const rivEnv = sstep(25, 68, rivD);
    // Keep highway entry gates near (-terraceR, 0) & (+terraceR, 0) flush with valley ramps
    const gateEnv = 1 - (1 - sstep(terraceR - 95, terraceR - 35, Math.abs(x))) * (1 - sstep(18, 52, Math.abs(y)));
    const env = rimEnv * rivEnv * gateEnv;
    if (env <= 0.001) return baseH;

    let rawOff = 0;
    if (c.layoutStyle === 'radial_citadel') {
        // Stepped Civic Acropolis (+5.0 m inner core) -> Mid-Ring Terrace (+2.5 m) -> Outer Ring (0.0 m)
        const innerStep = 1 - sstep(238, 305, dist);
        const midStep = 1 - sstep(462, 535, dist);
        rawOff = innerStep * 2.5 + midStep * 2.5; // +5.0 m core, +2.5 m mid-ring, 0 m outer
    } else if (c.layoutStyle === 'organic_garden') {
        // Smooth rolling organic hills (0.0 m valleys .. +5.6 m ridges), damped near the main highway
        const n1 = vnoise(x / 250 + 4.2, y / 250 + 1.9, (c.seed || 1) + 31);
        const n2 = vnoise(x / 125 + 9.7, y / 125 + 6.3, (c.seed || 1) + 79);
        const hill = Math.max(0, (n1 * 0.72 + n2 * 0.28 - 0.22)) * 7.8; // 0.0 .. +5.6 m strictly above +8 m base
        const hwDamp = 0.42 + 0.58 * sstep(18, 72, Math.abs(y));
        rawOff = Math.max(0, Math.min(5.6, hill * hwDamp));
    } else if (c.layoutStyle === 'terraced_amphitheater') {
        // Sheltered Central Park Bowl (0.0 m valley) -> Midtown/Civic Collar (+2.4 m) -> Scenic Outer Ridges (+6.0 m)
        const collar = sstep(168, 240, dist);
        const ridge = sstep(440, 530, dist);
        rawOff = collar * 2.4 + ridge * 3.6; // 0.0 m central park, +2.4 m collar, +6.0 m outer ridge
    }

    let elevOff = Math.max(0, rawOff * env);

    // Smoothly level major landmark pads (City Hall, Library, Mall, Storage, Supermarket)
    if (c.levelPads && c.levelPads.length) {
        for (let i = 0; i < c.levelPads.length; i++) {
            const pad = c.levelPads[i];
            const dPad = Math.hypot(x - pad.x, y - pad.y);
            if (dPad < pad.r + 32) {
                const blend = 1 - sstep(pad.r, pad.r + 32, dPad);
                elevOff = elevOff * (1 - blend) + Math.max(0, pad.elevOff) * blend;
            }
        }
    }

    return baseH + Math.max(0, elevOff);
}

/**
 * Evaluate raw un-padded elevation offset at city-local `(x, y)` (used when planning landmark pad heights).
 */
export function computeRawCityElevOff(c, x, y) {
    const prevPads = c.levelPads;
    c.levelPads = null;
    const ca = Math.cos(c.a);
    const sa = Math.sin(c.a);
    const ws = c.sc + x * ca - y * sa;
    const wz = c.zc + x * sa + y * ca;
    const off = getCityElevationAt(c, ws, wz) - (c.baseH || 8.0);
    c.levelPads = prevPads;
    return off;
}

/* ============================================================================
 * BUILT-IN CITY LAYOUT STYLES
 * ============================================================================ */

registerCityStyle('classic_grid', {
    name: 'Classic Orbital Grid',
    shortName: 'Classic Grid',
    tagline: 'Orthogonal blocks, flat +8.0 m terrace, oval neighborhood parks & concrete canal quays.',
    streetSummary: 'Orthogonal 104×128 m Grid',
    elevationSummary: 'Flat (+8.0 m)',
    parkSummary: 'Oval Neighborhood Parks',
    canalSummary: 'Concrete Quays & Grid Bridges',
    canalStyle: 'concrete',
    accent: '#38bdf8',
    badgeClass: 'bg-sky-500/20 text-sky-200 border-sky-400/40'
});

registerCityStyle('radial_citadel', {
    name: 'Radiant Citadel',
    shortName: 'Radiant Citadel',
    tagline: 'Concentric ring avenues, 8 radial boulevards, an elevated +5.0 m Civic Acropolis & sandstone canal esplanade.',
    streetSummary: '3 Concentric Rings + 8 Radial Spokes',
    elevationSummary: 'Stepped Terraces (+0 / +2.5 / +5.0 m)',
    parkSummary: 'Formal Radial Plaza Parks',
    canalSummary: 'Sandstone Esplanade & Radial/Ring Bridges',
    canalStyle: 'esplanade',
    accent: '#f59e0b',
    badgeClass: 'bg-amber-500/20 text-amber-200 border-amber-400/40'
});

registerCityStyle('organic_garden', {
    name: 'Meandering Riverpark',
    shortName: 'Riverpark',
    tagline: 'Curving S-wave avenues, rolling green hills, winding meadow parks & a continuous riverfront greenway canal.',
    streetSummary: 'Organic Curved Boulevards & Loops',
    elevationSummary: 'Rolling Hills (+0.0 m to +5.6 m)',
    parkSummary: 'Riverfront Greenway & Meadow Ponds',
    canalSummary: 'Timber-Stone Greenway & Curved Bridges',
    canalStyle: 'greenway',
    accent: '#34d399',
    badgeClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
});

registerCityStyle('terraced_amphitheater', {
    name: 'Grand Central Parkland',
    shortName: 'Central Parkland',
    tagline: 'A sheltered Central Park botanical bowl ringed by a +2.4 m civic parkway collar & +6.0 m overlook residential ridges.',
    streetSummary: 'Split Oval Parkway & Crescent Ridges',
    elevationSummary: 'Park Bowl (+0) → Collar (+2.4) → Ridges (+6 m)',
    parkSummary: 'Monumental Central Park & Hillside Groves',
    canalSummary: 'Parkway Greenway & Sweeping Canal Bridges',
    canalStyle: 'greenway',
    accent: '#a78bfa',
    badgeClass: 'bg-violet-500/20 text-violet-200 border-violet-400/40'
});

registerCityStyle('master_terraces', {
    name: 'Cascading Terraces',
    shortName: 'Master Terraces',
    tagline: 'Rule-first recursive master plan with 3 dramatic stepped tiers (+0 / +4 / +8 m), buttressed retaining walls, monumental staircases & 5.7% vehicle ramp boulevards.',
    streetSummary: 'Recursive River-Aware Terraced Grid + Ramps',
    elevationSummary: '3 Stepped Tiers (+8 / +12 / +16 m) + Retaining Walls',
    parkSummary: 'Overlook Plazas & Riverfront Greenway',
    canalSummary: 'Sandstone Esplanade & Valley-Carved Terraces',
    canalStyle: 'esplanade',
    accent: '#f43f5e',
    badgeClass: 'bg-rose-500/20 text-rose-200 border-rose-400/40'
});
