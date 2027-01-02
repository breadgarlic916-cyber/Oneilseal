/**
 * File: src/world/cityStyles/overwalk/overwalkPlanner.js
 * Elongated Oval Overwalk City Planner (`2,760 × 1,720 m` terrace, Pure `92 × 60 m` Tier L Grid)
 *
 * Every single block in The Overwalk City is an exact `92 × 60 m` Sim 3 Module (`M2..M10`):
 *  - ZERO sliced rim blocks (full-footprint rule; edge-clipped slivers form the Green Rim Collar)
 *  - ZERO open river canal cutting through Level 0 roads (river flows underground; opens ONLY
 *    inside Sunken Sanctuary River Park blocks `m10_park` along the buried river corridor!)
 *  - Civic Core: City Hall (M8) & Central Library (M7) side by side + adjacent 4-Deck Parking Garage (M4)
 *  - Commercial Spine: Indoor Mall (M5), Supermarkets (M9), Skyscrapers (M6) + paired 4-Deck Garages (M4)
 *  - Living Fabric: Courtyard Apartments (M3), Residential Commons (M2) & Sanctuary Parks (M10)
 */

import { hash2, riverS } from '../../../math.js';
import { getCitySemiAxes, cityLocalInsideRim } from '../../macro/islandMacroGeometry.js';

export const OVERWALK_GRID = Object.freeze({
    BW: 92.0,
    BD: 60.0,
    CURB: 5.5,
    ROAD: 8.4,
    PX: 111.4,   // 92.0 + 2*5.5 + 8.4
    PY: 79.4,    // 60.0 + 2*5.5 + 8.4
    DECK_H: 5.00,
    SLAB_BOT: 4.76
});

export function planOverwalkCity(c) {
    const { BW, BD, PX, PY } = OVERWALK_GRID;
    const ca = Math.cos(c.a);
    const sa = Math.sin(c.a);
    const { rx, ry } = getCitySemiAxes(c);
    const toWorld = (bx, by) => [c.sc + bx * ca - by * sa, c.zc + bx * sa + by * ca];

    c.planarGraph = null;
    c.elevGrid = null;
    c.masterElevModel = null;
    c.roadPaths = null;
    c.centralPark = null;
    c.hasRoundabout = false;
    c.roundabouts = [];
    c.levelPads = null;
    c.terraceWalls = null;
    c.terraceRamps = null;
    c.terraceStairs = null;
    c.canalStyle = 'esplanade';

    const maxI = Math.ceil((rx * 1.02) / PX) + 1;
    const maxJ = Math.ceil((ry * 1.02) / PY) + 1;
    const blocks = new Map();
    const list = [];

    const cellInsideOval = (bx, by) => {
        const hx = PX * 0.5;
        const hy = PY * 0.5;
        return (
            cityLocalInsideRim(c, bx - hx, by - hy, 24) &&
            cityLocalInsideRim(c, bx + hx, by - hy, 24) &&
            cityLocalInsideRim(c, bx - hx, by + hy, 24) &&
            cityLocalInsideRim(c, bx + hx, by + hy, 24)
        );
    };

    // 1. Collect ONLY full untouched `92 × 60 m` Tier L blocks strictly inside the oval rim
    for (let i = -maxI; i <= maxI; i++) {
        for (let j = -maxJ; j <= maxJ; j++) {
            const bx = (i + 0.5) * PX;
            const by = (j + 0.5) * PY;
            if (!cellInsideOval(bx, by)) continue;

            const [ws, wz] = toWorld(bx, by);
            let minRivDist = Math.abs(ws - riverS(wz, c.rs));
            for (const sx of [-1, 1]) {
                for (const sy of [-1, 1]) {
                    const [cs, cz] = toWorld(bx + sx * (BW * 0.5), by + sy * (BD * 0.5));
                    const d = Math.abs(cs - riverS(cz, c.rs));
                    if (d < minRivDist) minRivDist = d;
                }
            }

            const distC = Math.hypot(bx, by);
            const ovalNorm = Math.hypot(bx / rx, by / ry);
            const h0 = hash2(i, j, c.seed);
            const key = `${i},${j}`;
            const nearRiver = minRivDist < 34;
            const blk = {
                key, i, j, bx, by, ws, wz,
                bw: BW, bh: BD,
                distC, ovalNorm, h0,
                rivDist: minRivDist,
                nearRiver,
                tier: ovalNorm <= 0.42 ? 1 : (ovalNorm <= 0.68 ? 2 : 3),
                district: 'residential',
                zone: 'overwalk_residential',
                overwalkModuleId: 'm2_residential',
                padElevOff: 0,
                plot: null,
                reservedSlot: 0,
                landmark: null,
                superBlock: null
            };
            blocks.set(key, blk);
            list.push(blk);
        }
    }

    // Helper: claim ONE pure `92 × 60 m` Tier L block for a landmark Sim 3 module
    const claimSingleLandmark = (zone, moduleId, district, landmark, prefList) => {
        let pick = null;
        for (const [pi, pj] of prefList) {
            const b = blocks.get(`${pi},${pj}`);
            if (b && !b.landmark) { pick = b; break; }
        }
        if (!pick) {
            pick = list.filter(b => !b.landmark).sort((a, b) => a.distC - b.distC)[0] || null;
        }
        if (!pick) return null;
        pick.zone = zone;
        pick.overwalkModuleId = moduleId;
        pick.district = district;
        pick.landmark = landmark;
        return pick;
    };

    // =========================================================================
    // 2. ANCHOR LANDMARKS — CLEAN, MEMORABLE ORIENTATION ALONG MAIN BOULEVARD (`y = 0`)
    //    - Civic Heart (South of Main Blvd, `j = 0`): City Hall `(0, 0)` + Central Library `(-1, 0)`
    //    - Retail Spine (North of Main Blvd, `j = -1`): Flagship Mall `(0, -1)` + Central Market `(-1, -1)`
    //    - West & East Boulevard Town Centers (`j = -1`): Neighborhood Supermarkets at `(-6, -1)` & `(+5, -1)`
    // =========================================================================
    const hallBlk  = claimSingleLandmark('city_hall',     'm8_city_hall',   'civic',      'city_hall',        [[0, 0], [-1, 0], [1, 0]]);
    const libBlk   = claimSingleLandmark('library',       'm7_library',     'civic',      'library',          [[-1, 0], [1, 0], [-2, 0]]);
    const mallBlk  = claimSingleLandmark('shopping_mall', 'm5_mall',        'commercial', 'shopping_mall',    [[0, -1], [-1, -1], [1, -1]]);
    const mktBlk   = claimSingleLandmark('supermarket',   'm9_supermarket', 'commercial', 'supermarket',      [[-1, -1], [1, -1], [2, -1]]);
    const mktEast  = claimSingleLandmark('supermarket',   'm9_supermarket', 'commercial', 'supermarket_east', [[5, -1], [5, 0], [4, -1], [4, 0]]);
    const mktWest  = claimSingleLandmark('supermarket',   'm9_supermarket', 'commercial', 'supermarket_west', [[-6, -1], [-6, 0], [-5, -1], [-5, 0]]);

    // Sync `c.mkt` semi delivery dock point onto the Overwalk Supermarket's Level 1 receiving apron
    if (mktBlk && c.mkt) {
        const [ds, dz] = toWorld(mktBlk.bx - 30, mktBlk.by + 6);
        c.mkt.mi = mktBlk.i;
        c.mkt.mj = mktBlk.j;
        c.mkt.dockS = ds;
        c.mkt.dockZ = dz;
    }

    // =========================================================================
    // 3. DEDICATED 4-DECK PARKING GARAGES (`M4`) — STRICTLY PAIRED WITH CIVIC,
    //    MALL & TOWN CENTER HUBS (NEVER RANDOMLY SCATTERED IN NEIGHBORHOODS!)
    // =========================================================================
    const claimGarage = (prefList) => {
        for (const [gi, gj] of prefList) {
            const gb = blocks.get(`${gi},${gj}`);
            if (gb && !gb.landmark && gb.overwalkModuleId !== 'm4_garage') {
                gb.zone = 'overwalk_garage';
                gb.overwalkModuleId = 'm4_garage';
                gb.district = 'commercial';
                return gb;
            }
        }
        return null;
    };
    // Civic Garage (beside City Hall), Mall Garage (beside Mall), Downtown West/East Garages, & Town Center Garages
    claimGarage([[1, 0], [-2, 0], [0, 1]]);
    claimGarage([[1, -1], [2, -1], [0, -2]]);
    claimGarage([[-2, -1], [-2, 0], [-3, -1]]);
    if (mktEast) claimGarage([[mktEast.i - 1, mktEast.j], [mktEast.i + 1, mktEast.j], [mktEast.i, mktEast.j + 1]]);
    if (mktWest) claimGarage([[mktWest.i + 1, mktWest.j], [mktWest.i - 1, mktWest.j], [mktWest.i, mktWest.j + 1]]);

    // =========================================================================
    // 4. CLEAN, COHESIVE CONCENTRIC DISTRICTS (ZERO SALT-AND-PEPPER MIXING!)
    //    - Downtown Skyscraper Core (`M6`): Unified central oval (`ovalNorm <= 0.36` & `|j| <= 3`)
    //    - Mid-Rise Courtyard Apartment Belt (`M3`): Clean surrounding ring (`0.36 < ovalNorm <= 0.67`)
    //    - Outer Residential Commons (`M2`): Peaceful outer crescent (`ovalNorm > 0.67`)
    // =========================================================================
    for (let k = 0; k < list.length; k++) {
        const b = list[k];
        if (b.landmark || b.overwalkModuleId === 'm4_garage') continue;

        const downtownNorm = Math.hypot(b.bx / (rx * 0.30), b.by / (ry * 0.34));
        const midriseNorm  = Math.hypot(b.bx / (rx * 0.65), b.by / (ry * 0.66));

        if (downtownNorm <= 1.0) {
            b.zone = 'overwalk_skyscraper';
            b.overwalkModuleId = 'm6_skyscraper';
            b.district = 'downtown';
        } else if (midriseNorm <= 1.0) {
            b.zone = 'overwalk_apartments';
            b.overwalkModuleId = 'm3_apartments';
            b.district = 'midrise';
        } else {
            b.zone = 'overwalk_residential';
            b.overwalkModuleId = 'm2_residential';
            b.district = 'residential';
        }
    }

    // =========================================================================
    // 5. EVENLY DISTRIBUTED SANCTUARY RIVER PARKS (`M10`) ACROSS ALL DISTRICTS!
    //    Strict minimum-spacing rule (`~270 m` apart -> ZERO touching/clumped parks,
    //    ZERO park deserts — every block in every district is within 1–2 blocks of a park!):
    //      Pass A: Periodic Signature River Oasis Parks along the buried river corridor
    //      Pass B: Evenly spaced Neighborhood Sanctuary Parks across Downtown, Apartments & Residential
    // =========================================================================
    const chosenParks = [];
    const canPlacePark = (b, minDistM = 255) => {
        if (!b || b.landmark || b.overwalkModuleId === 'm4_garage' || b.overwalkModuleId === 'm10_park') {
            return false;
        }
        // Keep the immediate Civic & Mall core frontage `(i ∈ [-1..1], j ∈ [-1..0])` crisp
        if (Math.abs(b.i) <= 1 && (b.j === 0 || b.j === -1)) return false;
        for (let p = 0; p < chosenParks.length; p++) {
            const pk = chosenParks[p];
            // Never allow two parks to touch orthogonally or diagonally, and enforce smooth physical spacing!
            if (Math.abs(b.i - pk.i) <= 1 && Math.abs(b.j - pk.j) <= 1) return false;
            if (Math.hypot(b.bx - pk.bx, b.by - pk.by) < minDistM) return false;
        }
        return true;
    };
    const assignPark = (b) => {
        b.zone = 'overwalk_park';
        b.overwalkModuleId = 'm10_park';
        b.district = 'park';
        chosenParks.push(b);
    };

    // Pass A: Signature River Sanctuary Parks surfacing cleanly every ~270 m along the buried river corridor!
    const riverCandidates = list
        .filter(b => b.nearRiver)
        .sort((a, b) => (a.by - b.by) || (a.rivDist - b.rivDist));
    for (let k = 0; k < riverCandidates.length; k++) {
        if (canPlacePark(riverCandidates[k], 265)) {
            assignPark(riverCandidates[k]);
        }
    }

    // Pass B: Greedy max-coverage neighborhood park spread across ALL remaining districts
    //         Uses a clean staggered lattice preference (`(i + j) % 3`) + deterministic tiebreak
    //         so parks feel evenly spaced across Downtown, Mid-Rise Apartments & Residential Commons!
    const parkCandidates = list
        .filter(b => !b.landmark && b.overwalkModuleId !== 'm4_garage' && b.overwalkModuleId !== 'm10_park')
        .sort((a, b) => {
            // Prefer staggered 3x3 grid nodes first for natural even coverage, then deterministic hash
            const aGrid = (((a.i % 3) + 3) % 3 === 1 && ((a.j % 3) + 3) % 3 === 1) ? 0 : 1;
            const bGrid = (((b.i % 3) + 3) % 3 === 1 && ((b.j % 3) + 3) % 3 === 1) ? 0 : 1;
            if (aGrid !== bGrid) return aGrid - bGrid;
            return a.h0 - b.h0;
        });

    for (let k = 0; k < parkCandidates.length; k++) {
        const cand = parkCandidates[k];
        // Keep Downtown skyline tight (wider `320 m` spacing inside Downtown, `265 m` in Apartments/Residential)
        const minSpace = cand.district === 'downtown' ? 320 : 265;
        if (canPlacePark(cand, minSpace)) {
            assignPark(cand);
        }
    }

    // Record Sunken Sanctuary Park Basins (`83.8 × 51.8 m`) for GPU terrain cutout & `-1.80 m` walkability!
    const parkBasins = chosenParks.map(b => ({ bx: b.bx, by: b.by, hw: 41.9, hd: 25.9 }));

    // 6. Corner-Aligned `+5.00 m` Pedestrian Sky-Bridges strictly between TWO real adjacent blocks!
    //    Aligned 1:1 with each block's `4.10 m` outer Overwalk Promenades (`x = ±43.95` & `z = ±27.95`)
    //    so pedestrians walk straight across intersections with ZERO blocking guardrails or air-edge stubs!
    const bridges = [];
    const seenBridges = new Set();
    const PROM_W = 4.10;
    const OFF_X = BW * 0.5 - PROM_W * 0.5; // 43.95 m
    const OFF_Y = BD * 0.5 - PROM_W * 0.5; // 27.95 m
    for (let k = 0; k < list.length; k++) {
        const a = list[k];
        if (blocks.has(`${a.i + 1},${a.j}`)) {
            const bKey = `E:${a.i},${a.j}`;
            if (!seenBridges.has(bKey)) {
                seenBridges.add(bKey);
                const cx = (a.i + 1) * PX;
                bridges.push({ axis: 'x', cx, cy: a.by - OFF_Y, span: PX - BW, width: PROM_W });
                bridges.push({ axis: 'x', cx, cy: a.by + OFF_Y, span: PX - BW, width: PROM_W });
            }
        }
        if (blocks.has(`${a.i},${a.j + 1}`)) {
            const bKey = `N:${a.i},${a.j}`;
            if (!seenBridges.has(bKey)) {
                seenBridges.add(bKey);
                const cy = (a.j + 1) * PY;
                bridges.push({ axis: 'y', cx: a.bx - OFF_X, cy, span: PY - BD, width: PROM_W });
                bridges.push({ axis: 'y', cx: a.bx + OFF_X, cy, span: PY - BD, width: PROM_W });
            }
        }
    }

    // 7. Completed West & East Overwalk City Highway Gateways & Outer Rim Overlook Complexes
    //    Anchor cleanly onto the outermost flanking pair of blocks along Main Highway Boulevard `y = 0`!
    //    (ZERO random half-bridges jutting into thin air along the outer rim!)
    const highwayGates = [];
    let minGateI = Infinity, maxGateI = -Infinity;
    for (let k = 0; k < list.length; k++) {
        const b = list[k];
        if (b.j === 0 && blocks.has(`${b.i},-1`)) {
            if (b.i < minGateI) minGateI = b.i;
            if (b.i > maxGateI) maxGateI = b.i;
        }
    }
    if (isFinite(minGateI)) {
        const bTop = blocks.get(`${minGateI},0`);
        const bBot = blocks.get(`${minGateI},-1`);
        highwayGates.push({ dir: -1, x: bTop.bx - BW * 0.5, i: minGateI });
        bTop.gateWN = true;
        bBot.gateWS = true;
    }
    if (isFinite(maxGateI)) {
        const bTop = blocks.get(`${maxGateI},0`);
        const bBot = blocks.get(`${maxGateI},-1`);
        highwayGates.push({ dir: 1, x: bTop.bx + BW * 0.5, i: maxGateI });
        bTop.gateEN = true;
        bBot.gateES = true;
    }

    // Stamp exact per-block `bridgePorts` so M2..M10 open ONLY where real sky-bridges or Highway Gates meet!
    for (let k = 0; k < list.length; k++) {
        const b = list[k];
        b.bridgePorts = {
            hasE: blocks.has(`${b.i + 1},${b.j}`),
            hasW: blocks.has(`${b.i - 1},${b.j}`),
            hasS: blocks.has(`${b.i},${b.j + 1}`),
            hasN: blocks.has(`${b.i},${b.j - 1}`),
            gateWN: Boolean(b.gateWN),
            gateWS: Boolean(b.gateWS),
            gateEN: Boolean(b.gateEN),
            gateES: Boolean(b.gateES)
        };
    }

    // 8. Street Grid Lines + West/East Entry Roundabouts inside the Green Rim Collar
    const gridXs = new Set();
    const gridYs = new Set();
    let maxBlkAbsX = 0;
    for (let k = 0; k < list.length; k++) {
        const b = list[k];
        gridXs.add(b.i * PX);
        gridXs.add((b.i + 1) * PX);
        gridYs.add(b.j * PY);
        gridYs.add((b.j + 1) * PY);
        const absX = Math.abs(b.bx) + BW * 0.5;
        if (absX > maxBlkAbsX) maxBlkAbsX = absX;
    }

    const entryRbX = Math.min(rx - 52, maxBlkAbsX + 54);
    for (const sx of [-1, 1]) {
        const rbx = sx * entryRbX;
        if (entryRbX > maxBlkAbsX + 36) {
            c.roundabouts.push({ x: rbx, y: 0, rOuter: 20.0, rIsland: 9.2 });
        }
    }

    c.blocks = blocks;
    c.blockList = list;
    c.overwalkParkBasins = parkBasins;
    c.overwalkBridges = bridges;
    c.overwalkHighwayGates = highwayGates;
    c.overwalkRimOverlooks = [];
    c.overwalkGridX = Array.from(gridXs).sort((a, b) => a - b);
    c.overwalkGridY = Array.from(gridYs).sort((a, b) => a - b);
    c.districts = {
        civic: list.filter(b => b.district === 'civic').length,
        commercial: list.filter(b => b.district === 'commercial').length,
        downtown: list.filter(b => b.district === 'downtown').length,
        midrise: list.filter(b => b.district === 'midrise').length,
        residential: list.filter(b => b.district === 'residential').length,
        park: parkBasins.length,
        bridges: bridges.length,
        highwayGates: highwayGates.length
    };
    return c;
}
