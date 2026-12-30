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
                tier: ovalNorm <= 0.55 ? 1 : (ovalNorm <= 0.78 ? 2 : 3),
                district: nearRiver ? 'park' : 'residential',
                zone: nearRiver ? 'overwalk_park' : 'overwalk_residential',
                overwalkModuleId: nearRiver ? 'm10_park' : 'm2_residential',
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

    // Helper: claim ONE pure `92 × 60 m` dry Tier L block for a landmark Sim 3 module
    const claimSingleLandmark = (zone, moduleId, district, landmark, prefList) => {
        let pick = null;
        for (const [pi, pj] of prefList) {
            const b = blocks.get(`${pi},${pj}`);
            if (b && !b.landmark && !b.nearRiver) { pick = b; break; }
        }
        if (!pick) {
            pick = list.filter(b => !b.landmark && !b.nearRiver).sort((a, b) => a.distC - b.distC)[0] || null;
        }
        if (!pick) return null;
        pick.zone = zone;
        pick.overwalkModuleId = moduleId;
        pick.district = district;
        pick.landmark = landmark;
        return pick;
    };

    // 2. Seat the 4 Core Civic & Commercial Landmark Sim 3 Modules (`92 × 60 m` each!)
    const hallBlk = claimSingleLandmark('city_hall',     'm8_city_hall',   'civic',      'city_hall',     [[0, 0], [-1, 0], [1, 0], [0, -1], [-1, -1]]);
    const libBlk  = claimSingleLandmark('library',       'm7_library',     'civic',      'library',       [[-1, 0], [1, 0], [-2, 0], [0, 1], [-1, 1]]);
    const mallBlk = claimSingleLandmark('shopping_mall', 'm5_mall',        'commercial', 'shopping_mall', [[0, -1], [-1, -1], [1, -1], [1, 0], [-2, -1]]);
    const mktBlk  = claimSingleLandmark('supermarket',   'm9_supermarket', 'commercial', 'supermarket',   [[2, -1], [-2, -1], [2, 0], [-2, 0], [1, -1]]);
    // Add 2 extra neighborhood Supermarkets (M9) in outer East & West quadrants!
    claimSingleLandmark('supermarket', 'm9_supermarket', 'commercial', 'supermarket_east', [[5, 0], [4, 0], [4, -1], [3, 0]]);
    claimSingleLandmark('supermarket', 'm9_supermarket', 'commercial', 'supermarket_west', [[-6, 0], [-5, 0], [-5, -1], [-4, 0]]);

    // Sync `c.mkt` semi delivery dock point onto the Overwalk Supermarket's Level 1 receiving apron
    if (mktBlk && c.mkt) {
        const [ds, dz] = toWorld(mktBlk.bx - 30, mktBlk.by + 6);
        c.mkt.mi = mktBlk.i;
        c.mkt.mj = mktBlk.j;
        c.mkt.dockS = ds;
        c.mkt.dockZ = dz;
    }

    // 3. Pair Dedicated 4-Deck Parking Garages (M4) directly adjacent to City Hall, Library, Mall & Supermarket!
    const anchors = [hallBlk, libBlk, mallBlk, mktBlk].filter(Boolean);
    const garageUsed = new Set();
    for (const anc of anchors) {
        const ring = [
            [anc.i + 1, anc.j], [anc.i - 1, anc.j],
            [anc.i, anc.j + 1], [anc.i, anc.j - 1]
        ];
        for (const [gi, gj] of ring) {
            const gb = blocks.get(`${gi},${gj}`);
            if (gb && !gb.landmark && gb.overwalkModuleId === 'm2_residential' && !garageUsed.has(gb.key)) {
                gb.zone = 'overwalk_garage';
                gb.overwalkModuleId = 'm4_garage';
                gb.district = 'commercial';
                garageUsed.add(gb.key);
                break;
            }
        }
    }

    // 4. Zone Remaining Tier L Blocks across our exact Sim 3 Modules (`M2, M3, M4, M6, M10`)
    for (let k = 0; k < list.length; k++) {
        const b = list[k];
        if (b.landmark || b.overwalkModuleId === 'm4_garage' || b.overwalkModuleId === 'm10_park') continue;

        if (b.distC < 300 && Math.abs(b.j) <= 2 && b.h0 < 0.56) {
            b.zone = 'overwalk_skyscraper';
            b.overwalkModuleId = 'm6_skyscraper';
            b.district = 'downtown';
        } else if (b.ovalNorm < 0.62) {
            if (b.h0 < 0.10) {
                b.zone = 'overwalk_park';
                b.overwalkModuleId = 'm10_park';
                b.district = 'park';
            } else if (b.h0 < 0.18) {
                b.zone = 'overwalk_garage';
                b.overwalkModuleId = 'm4_garage';
                b.district = 'commercial';
            } else {
                b.zone = 'overwalk_apartments';
                b.overwalkModuleId = 'm3_apartments';
                b.district = 'midrise';
            }
        } else {
            if (b.h0 < 0.09) {
                b.zone = 'overwalk_park';
                b.overwalkModuleId = 'm10_park';
                b.district = 'park';
            } else if (b.h0 < 0.24) {
                b.zone = 'overwalk_apartments';
                b.overwalkModuleId = 'm3_apartments';
                b.district = 'midrise';
            } else {
                b.zone = 'overwalk_residential';
                b.overwalkModuleId = 'm2_residential';
                b.district = 'residential';
            }
        }
    }

    // 5. Record Sunken Sanctuary Park Basins (`83.8 × 51.8 m`) for ground cutout & `-1.80 m` walkability!
    const parkBasins = [];
    for (let k = 0; k < list.length; k++) {
        if (list[k].overwalkModuleId === 'm10_park') {
            parkBasins.push({ bx: list[k].bx, by: list[k].by, hw: 41.9, hd: 25.9 });
        }
    }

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
