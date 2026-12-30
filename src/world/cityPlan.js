/**
 * Full Tier-3 City District & Empty Plot Master Planner
 *
 * Pre-zones every O'Neill Cylinder city (~1.55 - 1.68 km diameter, ~95 - 115 blocks) into
 * cohesive real-world districts with reserved empty development plots clearly recorded on
 * `c.blocks` and `c.districts`:
 *
 *  1. Downtown Core (`downtown`)
 *     - High-rise glass curtain-wall skyscrapers encircling the central roundabout
 *  2. Commercial Boulevard (`commercial`)
 *     - Runs along the main highway avenue (j = 0, -1): Fresh Market Supermarket +
 *       Orbital Vault Moving & Storage (prime commercial lot) + 7 empty Commercial Lots
 *  3. Civic & Public Services District (`civic`)
 *     - Clustered on the drier mid-ring quadrant: City Hall (Civic Lot 01) + 6 empty Civic Lots
 *  4. Municipal Infrastructure District (`infrastructure`)
 *     - Outer utilities quadrant (Utility Lot 01 prioritized near river): 4 empty Utility Lots
 *  5. Midrise Mixed-Use (`midrise`), Outer Residential (`residential`) & Parks (`park`)
 */

import { hash2, riverS } from '../math.js';
import { planStyledCityBlocks } from './cityStyles/layouts.js';
import { planMasterTerraceCity } from './cityStyles/masterPlanner/index.js';
import { planOverwalkCity } from './cityStyles/overwalk/overwalkPlanner.js';
import { DEFAULT_CITY_STYLE } from './cityStyles/registry.js';
import { getCitySemiAxes, cityLocalInsideRim } from './macro/islandMacroGeometry.js';

export const CITY_GRID = {
    X: 104,
    Y: 128,
    BW: 90,
    BH: 114
};

const CIVIC_PLOT_SPECS = [
    { purpose: 'city_hall', label: 'CITY HALL', sublabel: 'Civic Center & Planning', builtZone: 'city_hall' },
    { purpose: 'library', label: 'CENTRAL LIBRARY', sublabel: 'Civic Archives & Reading Halls', builtZone: 'library' },
    { purpose: 'civic_03', label: 'CIVIC LOT 03', sublabel: 'Public Services' },
    { purpose: 'civic_04', label: 'CIVIC LOT 04', sublabel: 'Public Services' },
    { purpose: 'civic_05', label: 'CIVIC LOT 05', sublabel: 'Public Services' },
    { purpose: 'civic_06', label: 'CIVIC LOT 06', sublabel: 'Public Services' },
    { purpose: 'civic_07', label: 'CIVIC LOT 07', sublabel: 'Public Services' }
];

const INFRA_PLOT_SPECS = [
    { purpose: 'infra_01', label: 'UTILITY LOT 01', sublabel: 'Waterfront Access', nearRiver: true },
    { purpose: 'infra_02', label: 'UTILITY LOT 02', sublabel: 'Municipal Systems' },
    { purpose: 'infra_03', label: 'UTILITY LOT 03', sublabel: 'Municipal Systems' },
    { purpose: 'infra_04', label: 'UTILITY LOT 04', sublabel: 'Municipal Systems' }
];

const COMMERCIAL_PLOT_SPECS = [
    { purpose: 'moving_storage', label: 'ORBITAL VAULT', sublabel: 'Moving & Storage', builtZone: 'moving_storage' },
    { purpose: 'shopping_mall', label: 'SOLSTICE GALLERIA', sublabel: 'Indoor Shopping Mall', builtZone: 'shopping_mall', spanX: 2 },
    { purpose: 'comm_03', label: 'COMMERCIAL LOT 03', sublabel: 'Boulevard Frontage' },
    { purpose: 'comm_04', label: 'COMMERCIAL LOT 04', sublabel: 'Boulevard Frontage' },
    { purpose: 'comm_05', label: 'COMMERCIAL LOT 05', sublabel: 'Boulevard Frontage' },
    { purpose: 'comm_06', label: 'COMMERCIAL LOT 06', sublabel: 'Boulevard Frontage' },
    { purpose: 'comm_07', label: 'COMMERCIAL LOT 07', sublabel: 'Boulevard Frontage' },
    { purpose: 'comm_08', label: 'COMMERCIAL LOT 08', sublabel: 'Boulevard Frontage' }
];

export function blockCenterY(j) {
    return (j + 0.5) * CITY_GRID.Y + (j >= 0 ? 1.6 : -1.6);
}

export function streetLineY(j) {
    return (blockCenterY(j) + blockCenterY(j + 1)) * 0.5;
}

/**
 * Deterministically plan every block and district for a full Tier-3 city `c`.
 */
export function planCityBlocks(c) {
    if (c && c.layoutStyle === 'overwalk_city') {
        return planOverwalkCity(c);
    }
    if (c && c.layoutStyle === 'master_terraces') {
        return planMasterTerraceCity(c);
    }
    if (c && c.layoutStyle && c.layoutStyle !== DEFAULT_CITY_STYLE) {
        return planStyledCityBlocks(c);
    }
    if (c) {
        c.planarGraph = null;
        c.elevGrid = null;
        c.masterElevModel = null;
        c.roadPaths = null;
        c.centralPark = null;
        c.hasRoundabout = true;
        c.roundabouts = null;
        c.levelPads = null;
        c.terraceWalls = null;
        c.terraceRamps = null;
        c.terraceStairs = null;
        c.canalStyle = 'concrete';
    }
    const X = CITY_GRID.X;
    const Y = CITY_GRID.Y;
    const ca = Math.cos(c.a);
    const sa = Math.sin(c.a);
    const terraceR = c.terraceR || c.maxTerraceR || c.r * 1.20;
    const { rx, ry } = getCitySemiAxes(c);
    const radii = c.tierRadii || [terraceR - 310, terraceR - 155, terraceR];

    const n = Math.ceil((rx * 1.05) / X) + 1;
    const m = Math.ceil((ry * 1.05) / Y) + 1;

    const toWorld = (bx, by) => [
        c.sc + bx * ca - by * sa,
        c.zc + bx * sa + by * ca
    ];

    const blocks = new Map();
    const list = [];

    for (let i = -n; i <= n; i++) {
        for (let j = -m; j <= m; j++) {
            const bx = (i + 0.5) * X;
            const by = blockCenterY(j);
            const distC = Math.hypot(bx, by);
            const ovalNorm = Math.hypot(bx / rx, by / ry);
            const h0 = hash2(i, j, c.seed);
            const isMarket = Boolean(c.mkt && i === c.mkt.mi && j === c.mkt.mj);

            if (!isMarket && !cityLocalInsideRim(c, bx, by, 40)) continue;

            let tier = 3;
            if (isMarket || ovalNorm <= 0.58) tier = 1;
            else if (ovalNorm <= 0.78) tier = 2;

            const [ws, wz] = toWorld(bx, by);
            const rivDist = Math.abs(ws - riverS(wz, c.rs));

            let district = 'residential';
            let zone = 'residential';
            let parkStyle = null;
            if (isMarket) {
                district = 'commercial';
                zone = 'supermarket';
            } else if (distC < 260) {
                district = 'downtown';
                zone = 'downtown';
            } else if (!cityLocalInsideRim(c, bx, by, 68)) {
                // Rim-hugging oval blocks become lush perimeter pocket groves cleanly framing the oval ring road
                district = 'residential';
                zone = 'park';
                parkStyle = 'pocket_grove';
            } else if (ovalNorm < 0.58) {
                district = 'midrise';
                zone = h0 < 0.14 ? 'park' : 'midrise';
            } else {
                district = 'residential';
                zone = h0 < 0.16 ? 'park' : 'residential';
            }

            const key = i + ',' + j;
            const blk = {
                key,
                i,
                j,
                bx,
                by,
                ws,
                wz,
                distC,
                rivDist,
                h0,
                tier,
                district,
                zone,
                parkStyle,
                plot: null,
                reservedSlot: 0,
                landmark: isMarket ? 'supermarket' : null
            };
            blocks.set(key, blk);
            list.push(blk);
        }
    }

    // Choose which side of the Main Boulevard hosts the Civic District (+1 or -1 in local Y)
    let dryPosY = 0;
    let dryNegY = 0;
    for (let k = 0; k < list.length; k++) {
        const b = list[k];
        if (b.distC < 180 || b.distC > 620 || b.rivDist <= 64) continue;
        if (b.j >= 1) dryPosY++;
        else if (b.j <= -2) dryNegY++;
    }
    const civicSign = dryPosY >= dryNegY ? 1 : -1;
    const infraSign = -civicSign;

    const claimed = new Set();
    for (let k = 0; k < list.length; k++) {
        if (list[k].zone === 'supermarket') claimed.add(list[k].key);
    }

    const isDryFree = (b) => !claimed.has(b.key) && b.rivDist > 64 && b.distC > 90;
    const superBlockSeams = new Set();
    let slotCounter = 0;

    const assignPlot = (blk, district, zone, category, spec, accent) => {
        claimed.add(blk.key);
        slotCounter++;
        blk.district = district;
        blk.zone = spec.builtZone || zone;
        blk.landmark = spec.builtZone || null;
        blk.reservedSlot = slotCounter;
        blk.plot = {
            slot: slotCounter,
            category,
            purpose: spec.purpose,
            label: spec.label,
            sublabel: spec.sublabel,
            accent,
            status: spec.builtZone ? 'built' : 'empty'
        };
    };

    const canFormSuperBlock2X = (blkA) => {
        if (!isDryFree(blkA)) return null;
        const blkB = blocks.get((blkA.i + 1) + ',' + blkA.j);
        if (!blkB || !isDryFree(blkB)) return null;
        if (Math.abs(blkA.bx) < 120 || Math.abs(blkB.bx) < 120) return null;

        const cx = (blkA.bx + blkB.bx) * 0.5;
        const cy = blkA.by;
        const halfW = (CITY_GRID.BW + CITY_GRID.X) * 0.5;
        const halfH = CITY_GRID.BH * 0.5;

        // Verify all 4 outer corners + center of the 194 m x 114 m super-plot clear rim & canal
        const probes = [
            [cx, cy],
            [cx - halfW, cy - halfH],
            [cx + halfW, cy - halfH],
            [cx - halfW, cy + halfH],
            [cx + halfW, cy + halfH]
        ];
        for (let p = 0; p < probes.length; p++) {
            const [px, py] = probes[p];
            if (!cityLocalInsideRim(c, px, py, 20)) return null;
            const [ws, wz] = toWorld(px, py);
            if (Math.abs(ws - riverS(wz, c.rs)) < 44) return null;
        }
        return { blkA, blkB, cx, cy };
    };

    // 1. COMMERCIAL BOULEVARD DISTRICT (Orbital Vault, 2-Block Solstice Galleria Mall + 6 Commercial Lots)
    const commercialPlots = [];
    const commCands = list
        .filter(b => isDryFree(b) && (b.j === 0 || b.j === -1) && Math.abs(b.bx) > 130 && cityLocalInsideRim(c, b.bx, b.by, 75))
        .sort((a, b) => {
            const saScore = Math.abs(a.distC - 340) + (a.rivDist < 95 ? 80 : 0);
            const sbScore = Math.abs(b.distC - 340) + (b.rivDist < 95 ? 80 : 0);
            return saScore - sbScore;
        });

    for (let sIdx = 0; sIdx < COMMERCIAL_PLOT_SPECS.length; sIdx++) {
        const spec = COMMERCIAL_PLOT_SPECS[sIdx];
        const wantSign = sIdx % 2 === 0 ? 1 : -1;

        if (spec.spanX === 2) {
            const pairPool = [...commCands, ...list.filter(b => isDryFree(b) && (b.j === 1 || b.j === -2))]
                .map(canFormSuperBlock2X)
                .filter(Boolean)
                .sort((p, q) => {
                    const pBlvd = (p.blkA.j === 0 || p.blkA.j === -1) ? 0 : 400;
                    const qBlvd = (q.blkA.j === 0 || q.blkA.j === -1) ? 0 : 400;
                    const pSign = Math.sign(p.cx) === wantSign ? 0 : 60;
                    const qSign = Math.sign(q.cx) === wantSign ? 0 : 60;
                    return (pBlvd + pSign + Math.abs(Math.hypot(p.cx, p.cy) - 360)) -
                        (qBlvd + qSign + Math.abs(Math.hypot(q.cx, q.cy) - 360));
                });

            if (pairPool.length) {
                const { blkA, blkB, cx, cy } = pairPool[0];
                assignPlot(blkA, 'commercial', 'plot_commercial', 'commercial', spec, '#f59e0b');
                blkA.superBlock = {
                    spanX: 2,
                    partnerKey: blkB.key,
                    cx,
                    cy,
                    superBW: CITY_GRID.BW + CITY_GRID.X,
                    superBH: CITY_GRID.BH
                };
                claimed.add(blkB.key);
                blkB.district = 'commercial';
                blkB.zone = 'superblock_part';
                blkB.landmark = spec.builtZone || null;
                blkB.parentKey = blkA.key;
                superBlockSeams.add((blkA.i + 1) + ',' + blkA.j);
                commercialPlots.push(blkA);
                continue;
            }
        }

        let pick = commCands.find(b => !claimed.has(b.key) && Math.sign(b.bx) === wantSign);
        if (!pick) pick = commCands.find(b => !claimed.has(b.key));
        if (!pick) {
            pick = list
                .filter(b => isDryFree(b) && (b.j === 1 || b.j === -2) && Math.abs(b.bx) > 130)
                .sort((a, b) => a.distC - b.distC)[0];
        }
        if (pick) {
            assignPlot(pick, 'commercial', 'plot_commercial', 'commercial', spec, '#f59e0b');
            commercialPlots.push(pick);
        }
    }

    // 2. CIVIC & PUBLIC SERVICES DISTRICT (7 cohesive plots clustered on the `civicSign` side)
    const civicPlots = [];
    const civicAnchorX = 0;
    const civicAnchorY = civicSign * 310;
    const civicCands = list
        .filter(b => isDryFree(b) && (civicSign > 0 ? b.j >= 1 : b.j <= -2) && b.distC >= 175 && cityLocalInsideRim(c, b.bx, b.by, 80))
        .sort((a, b) => {
            const da = Math.hypot(a.bx - civicAnchorX, (a.by - civicAnchorY) * 1.15);
            const db = Math.hypot(b.bx - civicAnchorX, (b.by - civicAnchorY) * 1.15);
            return da - db;
        });

    for (let sIdx = 0; sIdx < CIVIC_PLOT_SPECS.length; sIdx++) {
        const spec = CIVIC_PLOT_SPECS[sIdx];
        let pick = civicCands.find(b => !claimed.has(b.key));
        if (!pick) {
            pick = list
                .filter(b => isDryFree(b) && b.distC >= 180)
                .sort((a, b) => a.distC - b.distC)[0];
        }
        if (pick) {
            assignPlot(pick, 'civic', 'plot_civic', 'civic', spec, '#38bdf8');
            civicPlots.push(pick);
        }
    }

    // 3. MUNICIPAL INFRASTRUCTURE DISTRICT (4 utility plots in the outer `infraSign` quadrant)
    const infraPlots = [];
    const wtSpec = INFRA_PLOT_SPECS[0];
    const wtPool = list.filter(b => isDryFree(b) && b.distC >= 300);
    const wtPick = wtPool
        .sort((a, b) => {
            const sideBonusA = (infraSign > 0 ? a.j >= 1 : a.j <= -2) ? -140 : 0;
            const sideBonusB = (infraSign > 0 ? b.j >= 1 : b.j <= -2) ? -140 : 0;
            return (a.rivDist + sideBonusA) - (b.rivDist + sideBonusB);
        })[0];
    if (wtPick) {
        assignPlot(wtPick, 'infrastructure', 'plot_infra', 'infrastructure', wtSpec, '#14b8a6');
        infraPlots.push(wtPick);
    }

    const infraAnchorX = wtPick && (infraSign > 0 ? wtPick.j >= 1 : wtPick.j <= -2) ? wtPick.bx : 160;
    const infraAnchorY = infraSign * 500;
    const infraCands = list
        .filter(b => isDryFree(b) && (infraSign > 0 ? b.j >= 1 : b.j <= -2) && b.distC >= 320)
        .sort((a, b) => {
            const da = Math.hypot(a.bx - infraAnchorX, a.by - infraAnchorY);
            const db = Math.hypot(b.bx - infraAnchorX, b.by - infraAnchorY);
            return da - db;
        });

    for (let sIdx = 1; sIdx < INFRA_PLOT_SPECS.length; sIdx++) {
        const spec = INFRA_PLOT_SPECS[sIdx];
        let pick = infraCands.find(b => !claimed.has(b.key));
        if (!pick) {
            pick = list
                .filter(b => isDryFree(b) && b.distC >= 360)
                .sort((a, b) => b.distC - a.distC)[0];
        }
        if (pick) {
            assignPlot(pick, 'infrastructure', 'plot_infra', 'infrastructure', spec, '#14b8a6');
            infraPlots.push(pick);
        }
    }

    const reservedBlocks = [...civicPlots, ...infraPlots, ...commercialPlots];

    c.blocks = blocks;
    c.blockList = list;
    c.reservedBlocks = reservedBlocks;
    c.superBlockSeams = superBlockSeams;
    c.districts = {
        civicSign,
        infraSign,
        civicPlots,
        infraPlots,
        commercialPlots,
        totalBlocks: list.length
    };
    // Ensure Supermarket delivery coordinates stay synced when returning to classic_grid
    if (c.mkt) {
        const mktBlk = list.find(b => b.zone === 'supermarket');
        if (mktBlk) {
            const sgn = mktBlk.j >= 0 ? 1 : -1;
            const dockY = mktBlk.by + sgn * 31;
            const [dS, dZ] = toWorld(mktBlk.bx, dockY);
            c.mkt.dockS = dS;
            c.mkt.dockZ = dZ;
        }
    }
    return blocks;
}

/**
 * Return all active blocks for city `c` (all cities launch at full Tier 3).
 */
export function getActiveCityBlocks(c) {
    if (!c.blockList) planCityBlocks(c);
    const tier = c.tier || 3;
    return c.blockList.filter(b => b.tier <= tier);
}

/**
 * Return a clean inventory of empty plots grouped by district for UI/debugging/construction systems.
 */
export function getDistrictPlotSummary(c) {
    if (!c.districts) planCityBlocks(c);
    const filterEmpty = arr => arr.filter(b => b.plot && b.plot.status === 'empty');
    return {
        civic: filterEmpty(c.districts.civicPlots),
        infrastructure: filterEmpty(c.districts.infraPlots),
        commercial: filterEmpty(c.districts.commercialPlots)
    };
}

/**
 * Future-ready hook: build a specific landmark onto a planned plot block.
 */
export function assignBlockLandmark(c, i, j, landmarkType) {
    if (!c.blocks) planCityBlocks(c);
    const blk = c.blocks.get(i + ',' + j);
    if (!blk) return null;
    blk.landmark = landmarkType;
    if (blk.plot) blk.plot.status = landmarkType ? 'built' : 'empty';
    if (landmarkType) blk.zone = landmarkType;
    return blk;
}