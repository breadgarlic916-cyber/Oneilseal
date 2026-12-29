/**
 * File: src/world/cityHall/cityMapData.js
 * City Hall Cartography Data Extractor
 *
 * Reads the live city object `c` (deterministic `c.blocks`, `c.buildings`, `c.districts`,
 * street grid lines, roundabout, river canal, parks, and planned empty plots) and compiles
 * a clean, self-contained 2D cartography dataset for the City Hall 2D Map & Blueprint UI.
 */

import { CONFIG } from '../../config.js';
import { player } from '../../state.js';
import { riverS, wrapAngle } from '../../math.js';
import { CITY_GRID, getActiveCityBlocks, streetLineY } from '../cityPlan.js';

export const DISTRICT_META = {
    downtown:       { label: 'Downtown Core',        fill: '#1e3a5f', stroke: '#38bdf8', badge: 'bg-sky-500/20 text-sky-200 border-sky-400/40' },
    commercial:     { label: 'Commercial Boulevard', fill: '#573614', stroke: '#f59e0b', badge: 'bg-amber-500/20 text-amber-200 border-amber-400/40' },
    civic:          { label: 'Civic District',       fill: '#133d57', stroke: '#22d3ee', badge: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40' },
    infrastructure: { label: 'Municipal Utilities',  fill: '#12423d', stroke: '#14b8a6', badge: 'bg-teal-500/20 text-teal-200 border-teal-400/40' },
    midrise:        { label: 'Midrise Mixed-Use',    fill: '#312e59', stroke: '#818cf8', badge: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/40' },
    residential:    { label: 'Residential',          fill: '#233c2e', stroke: '#4ade80', badge: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40' },
    park:           { label: 'Urban Park',           fill: '#1b4d32', stroke: '#34d399', badge: 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50' }
};

export const BUILDING_STYLE = {
    city_hall:       { label: 'City Hall',          fill: '#22d3ee', stroke: '#ecfeff', category: 'Civic' },
    library:         { label: 'Central Library',    fill: '#2dd4bf', stroke: '#ccfbf1', category: 'Civic' },
    shopping_mall:   { label: 'Shopping Mall',      fill: '#f59e0b', stroke: '#fef3c7', category: 'Commercial' },
    supermarket:     { label: 'Supermarket',        fill: '#fb923c', stroke: '#ffedd5', category: 'Commercial' },
    moving_storage:  { label: 'Moving & Storage',   fill: '#a78bfa', stroke: '#ede9fe', category: 'Commercial' },
    tower:           { label: 'High-Rise Tower',    fill: '#38bdf8', stroke: '#e0f2fe', category: 'Downtown' },
    apartment:       { label: 'Mid-Rise Apartment', fill: '#818cf8', stroke: '#e0e7ff', category: 'Residential' },
    house:           { label: 'Suburban House',     fill: '#60a5fa', stroke: '#dbeafe', category: 'Residential' }
};

/**
 * Convert a world point `(ws, wz)` into city-local coordinates `(x, y)`.
 */
export function worldToCityLocal(c, ws, wz) {
    const dx = ws - c.sc;
    const dz = wz - c.zc;
    const ca = Math.cos(c.a);
    const sa = Math.sin(c.a);
    return {
        x: dx * ca + dz * sa,
        y: -dx * sa + dz * ca
    };
}

/**
 * Return the player's current position in city-local coordinates (or null if in another cylinder).
 */
export function getPlayerInCityLocal(c) {
    if (!c || player.cylinder !== c.cyl) return null;
    const pS = wrapAngle(player.theta - c.thv) * CONFIG.RADIUS;
    return worldToCityLocal(c, pS, player.z);
}

/**
 * Build a complete 2D cartography snapshot for city `c`.
 * Every selectable entity (building, park, or planned empty plot) gets a stable `id`,
 * bounding box in city-local coordinates, district tag, and rich metadata for the 2D plan viewer.
 */
export function buildCityCartographyData(c) {
    if (!c) return null;
    const terraceR = c.terraceR || c.r * 1.20;
    const X = CITY_GRID.X;
    const Y = CITY_GRID.Y;
    const bw = CITY_GRID.BW;
    const bh = CITY_GRID.BH;
    const n = Math.ceil((terraceR * 1.05) / X) + 1;
    const m = Math.ceil((terraceR * 1.05) / Y) + 1;

    const activeBlocks = getActiveCityBlocks(c);
    const blocks = [];
    const parks = [];
    const plots = [];
    const districtCounts = {};

    // Index park chargers in city-local coords so Park Site Plans show exact solar charger placement
    const parkChargerLocals = (c.parkChargers || []).map(ch => ({
        id: ch.id,
        ...worldToCityLocal(c, ch.s, ch.z),
        headOff: ch.head - c.a
    }));

    for (let k = 0; k < activeBlocks.length; k++) {
        const blk = activeBlocks[k];
        if (blk.zone === 'superblock_part') continue;

        const sb = blk.superBlock || null;
        const bx = sb ? sb.cx : blk.bx;
        const by = sb ? sb.cy : blk.by;
        const w = sb ? sb.superBW : (blk.bw || bw);
        const h = sb ? sb.superBH : (blk.bh || bh);
        const rotOff = blk.rotOff || 0;
        const distKey = blk.zone === 'park' ? 'park' : (blk.district || 'residential');
        districtCounts[distKey] = (districtCounts[distKey] || 0) + 1;

        blocks.push({
            id: `block:${blk.key}`,
            key: blk.key,
            i: blk.i,
            j: blk.j,
            bx,
            by,
            w,
            h,
            rotOff,
            localEdges: blk.localEdges || null,
            curbPts: blk.curbPts || null,
            zone: blk.zone,
            district: distKey,
            parkStyle: blk.parkStyle || 'oval',
            plot: blk.plot || null,
            plotCount: blk.plotCount || 0,
            rawBlock: blk
        });

        if (blk.zone === 'park') {
            const matchedCharger = parkChargerLocals.find(
                ch => Math.abs(ch.x - bx) < w * 0.52 && Math.abs(ch.y - by) < h * 0.52
            ) || null;
            const parkIdx = parks.length + 1;
            parks.push({
                id: `park:${blk.key}`,
                kind: 'park',
                name: `Civic Park #${parkIdx}`,
                subtitle: `Urban Park Block (${blk.i}, ${blk.j})`,
                district: 'park',
                x: bx,
                y: by,
                w: w - 6,
                d: h - 6,
                rotOff,
                curbPts: blk.curbPts || null,
                parkStyle: blk.parkStyle || 'oval',
                block: blk,
                charger: matchedCharger,
                hasCharger: Boolean(matchedCharger),
                floors: 1
            });
        } else if (
            blk.zone === 'plot_civic' ||
            blk.zone === 'plot_infra' ||
            blk.zone === 'plot_commercial' ||
            blk.zone === 'civic_reserved'
        ) {
            const p = blk.plot || { label: 'RESERVED LOT', sublabel: 'Future Development', accent: '#38bdf8' };
            plots.push({
                id: `plot:${blk.key}`,
                kind: 'plot',
                name: p.label,
                subtitle: `${p.sublabel} (Planned Empty Plot)`,
                district: blk.district || 'civic',
                zone: blk.zone,
                x: bx,
                y: by,
                w: w - 10,
                d: h - 10,
                rotOff,
                curbPts: blk.curbPts || null,
                plot: p,
                floors: 1
            });
        }
    }

    // Extract every built 3D structure in the city
    const buildings = [];
    const rawBuildings = c.buildings || [];
    for (let i = 0; i < rawBuildings.length; i++) {
        const b = rawBuildings[i];
        const st = BUILDING_STYLE[b.type] || { label: b.type, fill: '#94a3b8', stroke: '#f8fafc', category: 'Structure' };
        // Compute total footprint including attached garage if house
        let drawX = b.lx;
        let drawW = b.w;
        if (b.type === 'house' && b.garage) {
            const gW = b.garage.w || 3.7;
            drawW = b.w + gW;
            drawX = b.lx + (b.garage.side || 1) * (gW * 0.5);
        }
        buildings.push({
            id: `bldg:${b.seed}:${b.type}:${i}`,
            kind: 'building',
            type: b.type,
            name: b.label || st.label,
            subtitle: `${st.category} • ${b.floors || 1} Floor${(b.floors || 1) > 1 ? 's' : ''} • ${Math.round(b.w)}m × ${Math.round(b.d)}m`,
            category: st.category,
            x: drawX,
            y: b.ly,
            w: drawW,
            d: b.d,
            rotOff: b.rotOff || 0,
            floors: b.floors || 1,
            bldg: b
        });
    }

    // Street grid lines (trimmed cleanly to terrace circle)
    const vxs = [];
    for (let i = -n; i <= n + 1; i++) {
        const vx = i * X;
        if (Math.abs(vx) < terraceR) vxs.push(vx);
    }
    const hys = [];
    for (let j = -m - 1; j <= m; j++) {
        const hy = streetLineY(j);
        if (Math.abs(hy) < terraceR) hys.push({ y: hy, width: j === -1 ? 17.2 : 14 });
    }

    // River canal polyline in city-local coordinates (if river passes near/through this city)
    const riverPts = [];
    const zMin = c.zc - terraceR - 90;
    const zMax = c.zc + terraceR + 90;
    for (let z = zMin; z <= zMax; z += 22) {
        const rs = riverS(z, c.rs);
        const loc = worldToCityLocal(c, rs, z);
        if (Math.hypot(loc.x, loc.y) < terraceR + 95) {
            riverPts.push(loc);
        }
    }

    return {
        city: c,
        cityName: `Sector ${c.cyl}-${c.v + 1} City #${(Math.abs(c.seed) % 97) + 1}`,
        layoutStyle: c.layoutStyle || 'classic_grid',
        planarGraph: c.planarGraph || null,
        roadPaths: c.roadPaths || null,
        centralPark: c.centralPark || null,
        hasRoundabout: c.hasRoundabout !== false,
        roundabouts: c.roundabouts || null,
        terraceWalls: c.terraceWalls || null,
        terraceRamps: c.terraceRamps || null,
        terraceStairs: c.terraceStairs || null,
        terraceR,
        rx: c.rx || terraceR,
        ry: c.ry || terraceR,
        tier: c.tier || 3,
        blocks,
        buildings,
        parks,
        plots,
        vxs,
        hys,
        riverPts,
        districtCounts,
        superBlockSeams: c.superBlockSeams || new Set()
    };
}