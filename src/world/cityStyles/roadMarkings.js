/**
 * File: src/world/cityStyles/roadMarkings.js
 * Clean Road Centerline Deduplication, Midpoint-Merging & Intersection-Clearing Engine
 *
 * Solves two classic multi-road overlap artifacts in organic/radial/angled-quarter cities:
 *  1. Parallel Double/Triple Yellow Lines: When adjacent blocks' perimeter streets or a block
 *     edge and an arterial highway overlap, higher-priority arterial lines suppress parallel
 *     block-edge ghosts within `9.5 m`, and two facing block edges across a shared street merge
 *     to their exact geometric midpoint -> ONE crisp centered yellow line per road!
 *  2. Messy Intersection Crossings & Corner Curls: Straight block-edge centerlines terminate
 *     cleanly before corners (no curved yellow corner arcs), and every non-parallel road
 *     crossing/T-junction clears a clean `10.5 m` intersection box so yellow dashes stop
 *     neatly before intersections and resume cleanly after!
 */

const CELL_SIZE = 14.0;
const SAMPLE_STEP = 2.0;
const PARALLEL_DOT = 0.72;       // cos(~44 deg): lines within ~44 deg count as parallel
const SUPPRESS_DIST = 16.5;      // suppress duplicate parallel lines within 16.5 m (zero double yellow lines!)
const MERGE_DIST = 9.5;          // midpoint-merge facing equal-priority block edges within 9.5 m
const INTERSECTION_CLEAR = 11.2; // clear yellow markings inside 11.2 m radius of crossings

function cellKey(cx, cy) {
    return `${cx},${cy}`;
}

function addToGrid(grid, item) {
    const cx = Math.floor(item.x / CELL_SIZE);
    const cy = Math.floor(item.y / CELL_SIZE);
    const k = cellKey(cx, cy);
    let arr = grid.get(k);
    if (!arr) {
        arr = [];
        grid.set(k, arr);
    }
    arr.push(item);
}

function queryGrid(grid, x, y, radius, out) {
    out.length = 0;
    const rCells = Math.ceil(radius / CELL_SIZE);
    const cx0 = Math.floor(x / CELL_SIZE);
    const cy0 = Math.floor(y / CELL_SIZE);
    const r2 = radius * radius;
    for (let gx = cx0 - rCells; gx <= cx0 + rCells; gx++) {
        for (let gy = cy0 - rCells; gy <= cy0 + rCells; gy++) {
            const arr = grid.get(cellKey(gx, gy));
            if (!arr) continue;
            for (let i = 0; i < arr.length; i++) {
                const it = arr[i];
                const dx = it.x - x;
                const dy = it.y - y;
                if (dx * dx + dy * dy <= r2) out.push(it);
            }
        }
    }
}

/**
 * Sample a polyline `pts` into evenly spaced oriented points `{ x, y, tx, ty, roadId, prio }`.
 */
function samplePolyline(pts, roadId, prio) {
    const out = [];
    if (!pts || pts.length < 2) return out;
    for (let i = 0; i < pts.length - 1; i++) {
        const ax = pts[i][0], ay = pts[i][1];
        const bx = pts[i + 1][0], by = pts[i + 1][1];
        const len = Math.hypot(bx - ax, by - ay);
        if (len < 0.2) continue;
        const tx = (bx - ax) / len;
        const ty = (by - ay) / len;
        const n = Math.max(1, Math.ceil(len / SAMPLE_STEP));
        for (let k = 0; k < n; k++) {
            const f = k / n;
            out.push({
                x: ax + (bx - ax) * f,
                y: ay + (by - ay) * f,
                tx,
                ty,
                roadId,
                prio,
                suppressed: false,
                merged: false
            });
        }
    }
    const last = pts[pts.length - 1];
    const prev = pts[pts.length - 2];
    const dl = Math.hypot(last[0] - prev[0], last[1] - prev[1]) || 1;
    out.push({
        x: last[0],
        y: last[1],
        tx: (last[0] - prev[0]) / dl,
        ty: (last[1] - prev[1]) / dl,
        roadId,
        prio,
        suppressed: false,
        merged: false
    });
    return out;
}

/**
 * Emit the 4 straight perimeter road centerlines of a block (`+7.0 m` outside each curb,
 * trimmed back cleanly from corners so NO curved corner dashes ever curl into intersections).
 */
function extractBlockEdgeLines(bp, defaultBW, defaultBH, gridX) {
    const pbw = bp.isSuperBlock ? (bp.superBW || (defaultBW + gridX)) : (bp.bw || defaultBW);
    const pbh = bp.isSuperBlock ? (bp.superBH || defaultBH) : (bp.bh || defaultBH);
    const rot = bp.rotOff || 0;
    const ca = Math.cos(rot);
    const sa = Math.sin(rot);
    const toCity = (lx, ly) => [bp.bx + lx * ca - ly * sa, bp.by + lx * sa + ly * ca];

    const hw = pbw * 0.5;
    const hd = pbh * 0.5;
    const off = 7.0;  // Dead center of the 14 m wrap-around street
    const trim = 3.5; // Stop cleanly before the corner intersection radius

    const edges = [];
    if (hw - trim > 4) {
        edges.push([toCity(-(hw - trim), -(hd + off)), toCity(hw - trim, -(hd + off))]);
        edges.push([toCity(-(hw - trim), hd + off),    toCity(hw - trim, hd + off)]);
    }
    if (hd - trim > 4) {
        edges.push([toCity(-(hw + off), -(hd - trim)), toCity(-(hw + off), hd - trim)]);
        edges.push([toCity(hw + off, -(hd - trim)),    toCity(hw + off, hd - trim)]);
    }
    return edges;
}

/**
 * Compute clean, deduplicated, midpoint-merged, intersection-cleared yellow road centerline
 * polylines (`Array<Array<[x, y]>>`) in city-local coordinates for any styled city.
 */
export function computeCleanRoadMarkings(c, blockPaintList, { bw = 90, bh = 114, X = 104 } = {}) {
    const candidates = []; // { roadId, prio, samples }
    let nextId = 1;

    // Priority 3: Main Highway & Oval Parkway (`isMain`)
    // Priority 2: Ring Boulevards, Radial Spokes & Connectors
    const roads = c.roadPaths || [];
    for (let i = 0; i < roads.length; i++) {
        const rp = roads[i];
        if (!rp.pts || rp.pts.length < 2) continue;
        const prio = rp.isMain ? 3 : rp.style === 'connector' ? 1.5 : 2;
        const samples = samplePolyline(rp.pts, nextId, prio);
        if (samples.length >= 2) candidates.push({ roadId: nextId++, prio, samples });
    }

    // Priority 1: Active non-redundant straight perimeter road edges (`bp.localEdges` if classified)
    for (let i = 0; i < blockPaintList.length; i++) {
        const bp = blockPaintList[i];
        const edges = bp.localEdges
            ? bp.localEdges
            : extractBlockEdgeLines(bp, bw, bh, X);
        for (let e = 0; e < edges.length; e++) {
            const samples = samplePolyline(edges[e], nextId, 1);
            if (samples.length >= 2) candidates.push({ roadId: nextId++, prio: 1, samples });
        }
    }

    // Process highest-priority roads first (Highways -> Boulevards -> Connectors -> Block Edges)
    candidates.sort((a, b) => b.prio - a.prio);

    // Pre-index Priority-1 block-edge samples so facing parallel block edges can midpoint-merge!
    const blockGrid = new Map();
    for (let i = 0; i < candidates.length; i++) {
        if (candidates[i].prio !== 1) continue;
        const sArr = candidates[i].samples;
        for (let k = 0; k < sArr.length; k++) addToGrid(blockGrid, sArr[k]);
    }

    const acceptedGrid = new Map();
    const nearby = [];

    // PASS 1: Deduplicate parallel lines & midpoint-merge facing block edges
    for (let i = 0; i < candidates.length; i++) {
        const cand = candidates[i];
        const sArr = cand.samples;

        for (let k = 0; k < sArr.length; k++) {
            const pt = sArr[k];
            if (pt.suppressed) continue;

            // Check against already-accepted higher-or-equal-priority road centerlines
            queryGrid(acceptedGrid, pt.x, pt.y, SUPPRESS_DIST, nearby);
            let dup = false;
            for (let n = 0; n < nearby.length; n++) {
                const other = nearby[n];
                if (other.roadId === pt.roadId) continue;
                const align = Math.abs(pt.tx * other.tx + pt.ty * other.ty);
                if (align >= PARALLEL_DOT) {
                    dup = true;
                    break;
                }
            }
            if (dup) {
                pt.suppressed = true;
                continue;
            }

            // If this is a Priority-1 block edge, check for a parallel partner edge across a shared street
            // and shift this point to the exact midpoint (suppressing the partner so ONLY 1 centered line exists!)
            if (cand.prio === 1) {
                queryGrid(blockGrid, pt.x, pt.y, MERGE_DIST, nearby);
                let bestPartner = null;
                let bestD2 = MERGE_DIST * MERGE_DIST;
                for (let n = 0; n < nearby.length; n++) {
                    const other = nearby[n];
                    if (other.roadId === pt.roadId || other.suppressed) continue;
                    const align = Math.abs(pt.tx * other.tx + pt.ty * other.ty);
                    if (align < PARALLEL_DOT) continue;
                    const d2 = (other.x - pt.x) ** 2 + (other.y - pt.y) ** 2;
                    if (d2 < bestD2) {
                        bestD2 = d2;
                        bestPartner = other;
                    }
                }
                if (bestPartner) {
                    pt.x = (pt.x + bestPartner.x) * 0.5;
                    pt.y = (pt.y + bestPartner.y) * 0.5;
                    bestPartner.suppressed = true;
                    pt.merged = true;
                }
            }

            addToGrid(acceptedGrid, pt);
        }
    }

    // PASS 2: Detect all non-parallel road crossings / T-junctions & build intersection-clearing set
    const intersections = [];
    const interGrid = new Map();
    for (let i = 0; i < candidates.length; i++) {
        const sArr = candidates[i].samples;
        for (let k = 0; k < sArr.length; k++) {
            const pt = sArr[k];
            if (pt.suppressed) continue;

            queryGrid(acceptedGrid, pt.x, pt.y, 10.5, nearby);
            for (let n = 0; n < nearby.length; n++) {
                const other = nearby[n];
                if (other.roadId === pt.roadId) continue;
                const align = Math.abs(pt.tx * other.tx + pt.ty * other.ty);
                if (align < PARALLEL_DOT) {
                    const ix = (pt.x + other.x) * 0.5;
                    const iy = (pt.y + other.y) * 0.5;
                    // Deduplicate nearby intersection cluster centers within 7 m
                    const nearI = [];
                    queryGrid(interGrid, ix, iy, 7.0, nearI);
                    if (!nearI.length) {
                        const node = { x: ix, y: iy };
                        intersections.push(node);
                        addToGrid(interGrid, node);
                    }
                    break;
                }
            }
        }
    }

    // PASS 3: Emit clean contiguous polylines, breaking cleanly outside every intersection box & roundabout!
    const lines = [];
    const roundabouts = (c.roundabouts && c.roundabouts.length)
        ? c.roundabouts
        : (c.hasRoundabout !== false ? [{ x: 0, y: 0, rOuter: 24.0 }] : []);
    const clearR2 = INTERSECTION_CLEAR * INTERSECTION_CLEAR;
    const nearI = [];

    for (let i = 0; i < candidates.length; i++) {
        const sArr = candidates[i].samples;
        let run = [];

        const flushRun = () => {
            if (run.length >= 2) {
                let len = 0;
                for (let j = 1; j < run.length; j++) {
                    len += Math.hypot(run[j][0] - run[j - 1][0], run[j][1] - run[j - 1][1]);
                }
                if (len >= 7.0) lines.push(run);
            }
            run = [];
        };

        for (let k = 0; k < sArr.length; k++) {
            const pt = sArr[k];
            if (pt.suppressed) {
                flushRun();
                continue;
            }
            let inRb = false;
            for (let r = 0; r < roundabouts.length; r++) {
                const rb = roundabouts[r];
                const rbR = (rb.rOuter || 24.0) + 4.0;
                const rdx = pt.x - rb.x, rdy = pt.y - rb.y;
                if (rdx * rdx + rdy * rdy < rbR * rbR) {
                    inRb = true;
                    break;
                }
            }
            if (inRb) {
                flushRun();
                continue;
            }

            // Clear intersection box around crossings & T-junctions
            queryGrid(interGrid, pt.x, pt.y, INTERSECTION_CLEAR, nearI);
            let inInter = false;
            for (let m = 0; m < nearI.length; m++) {
                const dx = nearI[m].x - pt.x;
                const dy = nearI[m].y - pt.y;
                if (dx * dx + dy * dy < clearR2) {
                    inInter = true;
                    break;
                }
            }

            if (inInter) {
                flushRun();
            } else {
                // Break if midpoint-merge caused a sudden lateral jump (> 4.5 m)
                if (run.length > 0) {
                    const prev = run[run.length - 1];
                    if (Math.hypot(pt.x - prev[0], pt.y - prev[1]) > 4.5) flushRun();
                }
                run.push([pt.x, pt.y]);
            }
        }
        flushRun();
    }

    return lines;
}
