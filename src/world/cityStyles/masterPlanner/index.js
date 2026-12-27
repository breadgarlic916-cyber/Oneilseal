/**
 * File: src/world/cityStyles/masterPlanner/index.js
 * Rule-First Recursive Master-Planner Orchestrator (`master_terraces` — "Cascading Terraces")
 *
 * Executes the complete 5-stage master-planning pipeline:
 *   Stage 1 (`macroField.js`)     : River-aware Tier 0 / 1 / 2 plateau synthesis
 *   Stage 2 (`recursiveSubdiv.js`): Fit-first landmarks, oblique ramps, stairs & recursive subdivision
 *   Stage 3 (`planarGraph.js`)    : Planarity, sliver/triangle cleanup, zero dead ends & curbPts
 *   Stage 4 (`index.js`)          : Districting, landmark assignment, parks & roundabouts
 *   Stage 5 (`terraceGrading.js`) : Strict multi-tier civil elevation grid (`c.elevGrid`)
 */

import { hash2, riverS, mulberry } from '../../../math.js';
import { CITY_GRID } from '../../cityPlan.js';
import { getCityStyle } from '../registry.js';
import {
    createPlanarRoadGraph,
    fitRectangleInPolygon,
    pointInPolygon
} from '../planarGraph.js';
import { buildCityRoundabouts } from '../roadNetwork.js';
import { CITY_LAWS } from './laws.js';
import { buildMacroTerraceField } from './macroField.js';
import { buildMasterPlanSkeleton } from './recursiveSubdiv.js';
import { solveMasterTerraceGrading } from './terraceGrading.js';

const CIVIC_SPECS = [
    { purpose: 'city_hall', label: 'CITY HALL', sublabel: 'Civic Center & Planning', builtZone: 'city_hall' },
    { purpose: 'library',   label: 'CENTRAL LIBRARY', sublabel: 'Civic Archives & Reading Halls', builtZone: 'library' },
    { purpose: 'civic_03',  label: 'CIVIC LOT 03', sublabel: 'Public Services' },
    { purpose: 'civic_04',  label: 'CIVIC LOT 04', sublabel: 'Public Services' },
    { purpose: 'civic_05',  label: 'CIVIC LOT 05', sublabel: 'Public Services' },
    { purpose: 'civic_06',  label: 'CIVIC LOT 06', sublabel: 'Public Services' }
];

const INFRA_SPECS = [
    { purpose: 'infra_01', label: 'UTILITY LOT 01', sublabel: 'Waterfront Access', nearRiver: true },
    { purpose: 'infra_02', label: 'UTILITY LOT 02', sublabel: 'Municipal Systems' },
    { purpose: 'infra_03', label: 'UTILITY LOT 03', sublabel: 'Municipal Systems' },
    { purpose: 'infra_04', label: 'UTILITY LOT 04', sublabel: 'Municipal Systems' }
];

const COMM_SPECS = [
    { purpose: 'moving_storage', label: 'ORBITAL VAULT', sublabel: 'Moving & Storage', builtZone: 'moving_storage' },
    { purpose: 'shopping_mall',  label: 'SOLSTICE GALLERIA', sublabel: 'Indoor Shopping Mall', builtZone: 'shopping_mall', spanX: 2 },
    { purpose: 'comm_03', label: 'COMMERCIAL LOT 03', sublabel: 'Boulevard Frontage' },
    { purpose: 'comm_04', label: 'COMMERCIAL LOT 04', sublabel: 'Boulevard Frontage' },
    { purpose: 'comm_05', label: 'COMMERCIAL LOT 05', sublabel: 'Boulevard Frontage' },
    { purpose: 'comm_06', label: 'COMMERCIAL LOT 06', sublabel: 'Boulevard Frontage' }
];

/**
 * Chain contiguous & straight-through continuing edges of `graph` into smooth continuous polylines
 * for `bridges.js` (`detectPolylineCanalBridges`). Unlike naive degree-2 stopping, this continues
 * straight through dry-bank T/4-way junctions along the straightest matching-width partner edge
 * (`dot > 0.85`), ensuring circular Outer Ring Parkways and major boulevards stay unbroken across
 * river canals!
 */
export function buildCanalBridgePaths(graph) {
    const { nodes, edges } = graph;
    const used = new Set();
    const paths = [];
    const edgeCompat = (a, b) => a.isMain === b.isMain && Math.abs(a.width - b.width) < 1.2;

    const unitDir = (fromId, edge) => {
        const toId = edge.u === fromId ? edge.v : edge.u;
        const dx = nodes[toId].x - nodes[fromId].x;
        const dy = nodes[toId].y - nodes[fromId].y;
        const l = Math.hypot(dx, dy) || 1;
        return [dx / l, dy / l];
    };

    const pickContinuation = (curEdge, curNode, nextNode) => {
        const nd = nodes[nextNode];
        if (nd.adj.length < 2) return null;
        if (nd.adj.length === 2) {
            const other = nd.adj[0].id === curEdge.id ? nd.adj[1] : nd.adj[0];
            return !used.has(other.id) && edgeCompat(curEdge, other) ? other : null;
        }
        // Degree >= 3 junction: follow the straightest compatible outgoing edge (`dot > 0.85`, < 31° bend)
        const [inDx, inDy] = unitDir(curNode, curEdge);
        let best = null;
        let bestDot = 0.85;
        for (let i = 0; i < nd.adj.length; i++) {
            const cand = nd.adj[i];
            if (cand.id === curEdge.id || used.has(cand.id) || !edgeCompat(curEdge, cand)) continue;
            const [outDx, outDy] = unitDir(nextNode, cand);
            const dot = inDx * outDx + inDy * outDy;
            if (dot > bestDot) {
                bestDot = dot;
                best = cand;
            }
        }
        return best;
    };

    const hasStraightPartner = (edge, nodeId) => {
        const nd = nodes[nodeId];
        if (nd.adj.length < 2) return false;
        const otherId = edge.u === nodeId ? edge.v : edge.u;
        const [inDx, inDy] = unitDir(otherId, edge);
        for (let i = 0; i < nd.adj.length; i++) {
            const cand = nd.adj[i];
            if (cand.id === edge.id || !edgeCompat(edge, cand)) continue;
            const [outDx, outDy] = unitDir(nodeId, cand);
            if (inDx * outDx + inDy * outDy > 0.85) return true;
        }
        return false;
    };

    const traceChain = (startEdge, startNode) => {
        const pts = [[nodes[startNode].x, nodes[startNode].y]];
        let curEdge = startEdge;
        let curNode = startNode;
        while (curEdge) {
            used.add(curEdge.id);
            const nextNode = curEdge.u === curNode ? curEdge.v : curEdge.u;
            pts.push([nodes[nextNode].x, nodes[nextNode].y]);
            const nextEdge = pickContinuation(curEdge, curNode, nextNode);
            if (!nextEdge) break;
            curEdge = nextEdge;
            curNode = nextNode;
        }
        return pts;
    };

    // Pass 1: Trace all chains that start at a true terminal or sharp corner (no straight partner)
    for (let i = 0; i < edges.length; i++) {
        const e = edges[i];
        if (used.has(e.id)) continue;
        const uStop = !hasStraightPartner(e, e.u);
        const vStop = !hasStraightPartner(e, e.v);
        if (uStop || vStop) {
            paths.push({ pts: traceChain(e, uStop ? e.u : e.v), width: e.width, isMain: e.isMain, style: e.style });
        }
    }
    // Pass 2: Trace closed rings / continuous loops (e.g. Outer Perimeter Ring Parkway)
    for (let i = 0; i < edges.length; i++) {
        const e = edges[i];
        if (used.has(e.id)) continue;
        paths.push({ pts: traceChain(e, e.u), width: e.width, isMain: e.isMain, style: e.style, isLoop: true });
    }
    return paths;
}

/**
 * Check if a point `(x, y)` lies too close to any retaining wall or vehicle ramp corridor.
 */
function pointNearScarpWall(x, y, walls, minDist = 11.0) {
    for (let i = 0; i < walls.length; i++) {
        const w = walls[i];
        const dx = w.bx - w.ax, dy = w.by - w.ay;
        const l2 = dx * dx + dy * dy || 1;
        const t = Math.max(0, Math.min(1, ((x - w.ax) * dx + (y - w.ay) * dy) / l2));
        if (Math.hypot(x - (w.ax + t * dx), y - (w.ay + t * dy)) < minDist) return true;
    }
    return false;
}

/**
 * Master-Plan `master_terraces` ("Cascading Terraces") for city `c`.
 */
export function planMasterTerraceCity(c) {
    const styleSpec = getCityStyle(c.layoutStyle);
    const rnd = mulberry((c.seed || 1) * 919 + 37);

    // STAGE 1: Hydrology-First Macro Tier Field
    const field = buildMacroTerraceField(c);
    const { terraceR, civicSign, infraSign, tier1Lobes, tier2Lobes, toWorld } = field;

    // STAGE 2: Fit-First Landmarks, Ramps, Stairs & Recursive Region Subdivision
    const G = createPlanarRoadGraph();
    const { terraceWalls, terraceRamps, terraceStairs, scarpBands, lobeMeta } = buildMasterPlanSkeleton(G, c, field, rnd);

    // STAGE 3: Planar Road Graph Compilation (Zero dead ends, zero tiny triangles, exact curbPts)
    const graph = G.compile({ terraceR, mergeDist: 10.5 });

    // STAGE 4: Classify Faces strictly by Tier (NEVER straddling a retaining wall or scarp band!)
    const blocks = new Map();
    const list = [];
    const claimed = new Set();

    // Helper: identify which clean Tier (0, 1, 2) a face belongs to, or -1 if it straddles a retaining wall / scarp!
    const classifyFaceTier = (face) => {
        const cx = face.cx, cy = face.cy;
        // Skip scarp promenade strips between lower-toe and upper-crest boulevards
        for (let i = 0; i < scarpBands.length; i++) {
            const b = scarpBands[i];
            if (cx >= b.x0 && cx <= b.x1 && cy >= b.y0 && cy <= b.y1) return -1;
        }
        // Check if centroid lies strictly inside a Tier 2 crest polygon
        for (let i = 0; i < lobeMeta.length; i++) {
            if (lobeMeta[i].lobe.tier === 2 && pointInPolygon(cx, cy, lobeMeta[i].crestPoly)) {
                return 2;
            }
        }
        // Check if centroid lies strictly inside a Tier 1 crest polygon (and outside any Tier 2 outer scarp!)
        for (let i = 0; i < lobeMeta.length; i++) {
            if (lobeMeta[i].lobe.tier === 1 && pointInPolygon(cx, cy, lobeMeta[i].crestPoly)) {
                let inT2 = false;
                for (let j = 0; j < tier2Lobes.length; j++) {
                    if (pointInPolygon(cx, cy, tier2Lobes[j].poly)) { inT2 = true; break; }
                }
                return inT2 ? -1 : 1;
            }
        }
        // Otherwise check if strictly outside ALL Tier 1 retaining wall polygons -> clean Tier 0!
        for (let i = 0; i < tier1Lobes.length; i++) {
            if (pointInPolygon(cx, cy, tier1Lobes[i].poly)) return -1;
        }
        if (pointNearScarpWall(cx, cy, terraceWalls, 14.0)) return -1;
        return 0;
    };

    const civicCrest = lobeMeta.find(m => m.isCivic)?.crestPoly || null;

    for (let fi = 0; fi < graph.faces.length; fi++) {
        const face = graph.faces[fi];
        const tierLevel = classifyFaceTier(face);
        if (tierLevel < 0) continue; // Scarp promenade / ramp strip — reserved for retaining wall & stairs!

        const [ws, wz] = toWorld(face.cx, face.cy);
        const rivDist = Math.abs(ws - riverS(wz, c.rs));
        if (rivDist < 34) continue;

        const distC = Math.hypot(face.cx, face.cy);
        const inCommBand = tierLevel === 0 && Math.abs(face.cy) < 126 && Math.abs(face.cx) >= 98;
        const inCivicAcropolis = civicCrest ? pointInPolygon(face.cx, face.cy, civicCrest) : false;

        const rect = fitRectangleInPolygon(face.curbPts, {
            preferOrtho: inCommBand || inCivicAcropolis,
            margin: 0.4
        });
        if (!rect) continue;

        const isRiverGreen = tierLevel === 0 && rivDist < 96;
        const isSmallWedge = rect.bw < 58 || rect.bh < 64 || face.area < 5400;
        const h0 = hash2(fi * 11 + 5, Math.round(face.cx), c.seed);

        let district = tierLevel === 2
            ? 'civic'
            : tierLevel === 1
                ? (Math.abs(face.cy) < 280 ? 'midrise' : 'residential')
                : (distC < 220 ? 'downtown' : 'residential');
        let zone = district;
        let parkStyle = tierLevel >= 1 ? 'radial_plaza' : 'terraced_meadow';

        if (isRiverGreen) {
            district = 'park';
            zone = 'park';
            parkStyle = 'river_greenway';
        } else if (isSmallWedge || (!inCommBand && !inCivicAcropolis && h0 < 0.16)) {
            district = 'park';
            zone = 'park';
            parkStyle = isSmallWedge ? 'pocket_grove' : (tierLevel >= 1 ? 'radial_plaza' : 'terraced_meadow');
        } else if (inCommBand) {
            district = 'commercial';
            zone = 'commercial';
        } else if (inCivicAcropolis) {
            district = 'civic';
            zone = 'midrise'; // Non-plot Acropolis faces get elegant midrise blocks
        }

        const key = `mt${fi}`;
        const blk = {
            key,
            i: fi,
            j: face.cy >= 0 ? 1 : -2,
            bx: rect.bx,
            by: rect.by,
            bw: rect.bw,
            bh: rect.bh,
            rotOff: rect.rotOff,
            curbPts: face.curbPts,
            faceEdges: face.edges,
            faceArea: face.area,
            tierLevel,
            padElevOff: tierLevel * CITY_LAWS.TIER_STEP_H,
            ws,
            wz,
            distC,
            rivDist,
            h0,
            tier: 3,
            district,
            zone,
            parkStyle,
            plot: null,
            reservedSlot: 0,
            landmark: null
        };
        blocks.set(key, blk);
        list.push(blk);
    }

    // Assign Landmarks & Reserved Plots
    let slotCounter = 0;
    const isDryFree = (b) => b && !claimed.has(b.key) && b.rivDist > 62;
    const fitsStd = (b, minW = 82, minH = 104) =>
        isDryFree(b) && Math.abs(b.rotOff) < 0.08 && b.bw >= minW && b.bh >= minH;

    const assignPlot = (blk, district, zone, category, spec, accent) => {
        claimed.add(blk.key);
        slotCounter++;
        blk.district = district;
        blk.zone = spec.builtZone || zone;
        blk.landmark = spec.builtZone || null;
        if (spec.builtZone) blk.rotOff = 0;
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

    const commCands = list.filter(b => b.district === 'commercial' && fitsStd(b)).sort((a, b) => a.distC - b.distC);
    const civicCands = list
        .filter(b => b.district === 'civic' && fitsStd(b, 76, 92))
        .sort((a, b) => (b.tierLevel - a.tierLevel) * 1000 + Math.abs(a.bx) - Math.abs(b.bx) || a.distC - b.distC);

    // 4A. Solstice Galleria 2-Block Mall on Tier 0 Commercial Boulevard
    const mallFace = list.find(b => b.tierLevel === 0 && isDryFree(b) && Math.abs(b.rotOff) < 0.08 && b.bw >= 180 && b.bh >= 104);
    const commercialPlots = [];
    if (mallFace) {
        const mallSpec = COMM_SPECS.find(s => s.purpose === 'shopping_mall');
        assignPlot(mallFace, 'commercial', 'plot_commercial', 'commercial', mallSpec, '#f59e0b');
        mallFace.superBlock = {
            spanX: 2,
            partnerKey: null,
            cx: mallFace.bx,
            cy: mallFace.by,
            superBW: Math.min(CITY_GRID.BW + CITY_GRID.X, mallFace.bw),
            superBH: Math.min(CITY_GRID.BH, mallFace.bh)
        };
        commercialPlots.push(mallFace);
    }

    // 4B. Supermarket on Tier 0 Commercial Boulevard
    const mktPick = commCands.find(isDryFree) || list.find(b => fitsStd(b));
    if (mktPick) {
        claimed.add(mktPick.key);
        mktPick.district = 'commercial';
        mktPick.zone = 'supermarket';
        mktPick.landmark = 'supermarket';
        mktPick.rotOff = 0;
        mktPick.j = mktPick.by >= 0 ? 0 : -1;
        const sgn = mktPick.j >= 0 ? 1 : -1;
        const [dS, dZ] = toWorld(mktPick.bx, mktPick.by + sgn * 31);
        if (c.mkt) {
            c.mkt.mi = mktPick.i;
            c.mkt.mj = mktPick.j;
            c.mkt.dockS = dS;
            c.mkt.dockZ = dZ;
        }
    }

    // 4C. Remaining Commercial Plots (Orbital Vault + Empty Commercial Lots)
    for (let sIdx = 0; sIdx < COMM_SPECS.length; sIdx++) {
        const spec = COMM_SPECS[sIdx];
        if (spec.purpose === 'shopping_mall' && mallFace) continue;
        const pick = commCands.find(isDryFree) || list.find(b => fitsStd(b));
        if (!pick) continue;
        pick.j = pick.by >= 0 ? 0 : -1;
        assignPlot(pick, 'commercial', 'plot_commercial', 'commercial', spec, '#f59e0b');
        commercialPlots.push(pick);
    }

    // 4D. Civic Plots atop the +16.0 m Tier 2 Acropolis (City Hall, Central Library + Civic Lots)
    const civicPlots = [];
    for (let sIdx = 0; sIdx < CIVIC_SPECS.length; sIdx++) {
        const pick = civicCands.find(isDryFree) || list.find(b => fitsStd(b));
        if (!pick) continue;
        pick.j = pick.by >= 0 ? 2 : -3;
        assignPlot(pick, 'civic', 'plot_civic', 'civic', CIVIC_SPECS[sIdx], '#38bdf8');
        civicPlots.push(pick);
    }

    // 4E. Municipal Utilities Plots (well-proportioned faces on `infraSign` hemisphere)
    const infraPlots = [];
    const fillRatio = (b) => (b.bw * b.bh) / Math.max(1, b.faceArea || (b.bw * b.bh));
    const infraCands = list
        .filter(b => isDryFree(b) && Math.sign(b.by) === infraSign && b.bw >= 68 && b.bh >= 80)
        .sort((a, b) => (fillRatio(b) - fillRatio(a)) * 400 + (b.distC - a.distC));
    for (let sIdx = 0; sIdx < INFRA_SPECS.length; sIdx++) {
        const pick = infraCands.find(isDryFree);
        if (!pick) break;
        assignPlot(pick, 'infrastructure', 'plot_infra', 'infrastructure', INFRA_SPECS[sIdx], '#14b8a6');
        infraPlots.push(pick);
    }

    // Attach all master-plan structures onto `c`
    c.planarGraph = graph;
    c.roadPaths = buildCanalBridgePaths(graph);
    c.centralPark = null;
    c.hasRoundabout = true;
    c.canalStyle = styleSpec.canalStyle || 'esplanade';
    c.terraceWalls = terraceWalls;
    c.terraceRamps = terraceRamps;
    c.terraceStairs = terraceStairs;
    c.roundabouts = buildCityRoundabouts(c, list, 'organic_garden'); // Clean central Tier 0 roundabout at (0, 0)!

    c.blocks = blocks;
    c.blockList = list;
    c.reservedBlocks = [...civicPlots, ...infraPlots, ...commercialPlots];
    c.superBlockSeams = new Set();
    c.districts = {
        civicSign,
        infraSign,
        civicPlots,
        infraPlots,
        commercialPlots,
        totalBlocks: list.length
    };

    // STAGE 5: Strict Multi-Tier Civil Elevation Grid (`c.elevGrid`)
    solveMasterTerraceGrading(c, field);
    return blocks;
}
