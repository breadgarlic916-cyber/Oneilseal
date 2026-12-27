/**
 * File: src/world/cityStyles/planarGraph.js
 * Step-by-Step Planar Road-Graph, Dead-End Pruning, Half-Edge Face Extraction & Polygon Insetting
 *
 * Guarantees by construction (rather than post-hoc patching):
 *  1. Planarity: every road crossing splits both edges at the exact intersection node.
 *  2. Zero Dead Ends: every non-gate node has degree >= 2 (iteratively pruned), and only the
 *     highway-connected component is kept.
 *  3. Zero Overlapping Roads/Markings: every street segment is a single unique graph edge `(u, v)`
 *     drawn once with one centered dashed yellow line trimmed cleanly outside every intersection.
 *  4. True Polygonal Blocks: every city block IS a closed face polygon extracted from the planar
 *     graph, inset by each bounding edge's exact road half-width (`curbPts`) so blocks fit
 *     flush against straight, curved, radial, and angled roads with zero awkward gaps!
 */

const EPS = 1e-6;

function segIntersect(ax, ay, bx, by, cx, cy, dx, dy) {
    const rX = bx - ax, rY = by - ay;
    const sX = dx - cx, sY = dy - cy;
    const denom = rX * sY - rY * sX;
    if (Math.abs(denom) < 1e-7) return null;
    const qpx = cx - ax, qpy = cy - ay;
    const t = (qpx * sY - qpy * sX) / denom;
    const u = (qpx * rY - qpy * rX) / denom;
    if (t >= -1e-4 && t <= 1 + 1e-4 && u >= -1e-4 && u <= 1 + 1e-4) {
        return {
            t: Math.max(0, Math.min(1, t)),
            u: Math.max(0, Math.min(1, u)),
            x: ax + t * rX,
            y: ay + t * rY
        };
    }
    return null;
}

/**
 * Compute signed area of a 2D polygon (`> 0` for CCW in standard math XY).
 */
export function polygonSignedArea(pts) {
    let a = 0;
    for (let i = 0, n = pts.length; i < n; i++) {
        const p = pts[i];
        const q = pts[(i + 1) % n];
        a += p[0] * q[1] - q[0] * p[1];
    }
    return a * 0.5;
}

/**
 * Point-in-polygon raycast test.
 */
export function pointInPolygon(px, py, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const xi = pts[i][0], yi = pts[i][1];
        const xj = pts[j][0], yj = pts[j][1];
        const hit = ((yi > py) !== (yj > py)) &&
            (px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-12) + xi);
        if (hit) inside = !inside;
    }
    return inside;
}

/**
 * Exact inward offset of a CCW polygon where edge `i -> (i+1)` shifts inward by `offsets[i]`.
 * Clips miters cleanly so acute corners never spike.
 */
export function insetPolygonCCW(pts, offsets) {
    const n = pts.length;
    if (n < 3) return [];
    const lines = [];
    for (let i = 0; i < n; i++) {
        const p = pts[i];
        const q = pts[(i + 1) % n];
        const dx = q[0] - p[0], dy = q[1] - p[1];
        const len = Math.hypot(dx, dy) || 1;
        // Inward normal for CCW polygon is (-dy/len, dx/len)
        const nx = -dy / len, ny = dx / len;
        const off = offsets[i] != null ? offsets[i] : 7.0;
        lines.push({
            ax: p[0] + nx * off, ay: p[1] + ny * off,
            dx: dx / len, dy: dy / len,
            nx, ny
        });
    }

    const out = [];
    for (let i = 0; i < n; i++) {
        const l1 = lines[(i - 1 + n) % n];
        const l2 = lines[i];
        const det = l1.dx * l2.dy - l1.dy * l2.dx;
        if (Math.abs(det) < 0.08) {
            out.push([l2.ax, l2.ay]);
        } else {
            const rx = l2.ax - l1.ax;
            const ry = l2.ay - l1.ay;
            const t = (rx * l2.dy - ry * l2.dx) / det;
            let ix = l1.ax + t * l1.dx;
            let iy = l1.ay + t * l1.dy;
            // Clamp extreme acute miter spikes proportionally to the edge offset so 90° corners
            // with large terrace insets (e.g. 25 m -> 35.4 m diagonal) are NEVER pulled outward!
            const ox = pts[i][0], oy = pts[i][1];
            const dM = Math.hypot(ix - ox, iy - oy);
            const offMax = Math.max(offsets[(i - 1 + n) % n] || 7.0, offsets[i] || 7.0);
            const miterLimit = Math.max(22, offMax * 2.4);
            if (dM > miterLimit) {
                ix = ox + ((ix - ox) / dM) * miterLimit;
                iy = oy + ((iy - oy) / dM) * miterLimit;
            }
            out.push([ix, iy]);
        }
    }
    if (polygonSignedArea(out) < 250) return [];
    return out;
}

/**
 * Find the largest cleanly inscribed oriented rectangle `{ bx, by, bw, bh, rotOff }` inside a
 * convex/nearly-convex curb polygon `curbPts`, testing both 0° (for orthogonal landmarks) and
 * the polygon's longest straight edges!
 */
export function fitRectangleInPolygon(curbPts, { preferOrtho = false, margin = 0.5 } = {}) {
    if (!curbPts || curbPts.length < 3) return null;

    // Collect candidate orientations: 0° plus the directions of the 2 longest edges
    const edgeAngles = [{ ang: 0, len: preferOrtho ? 1e6 : 1 }];
    for (let i = 0; i < curbPts.length; i++) {
        const p = curbPts[i];
        const q = curbPts[(i + 1) % curbPts.length];
        const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (len > 18) {
            let ang = Math.atan2(q[1] - p[1], q[0] - p[0]);
            while (ang > Math.PI * 0.5) ang -= Math.PI;
            while (ang <= -Math.PI * 0.5) ang += Math.PI;
            edgeAngles.push({ ang, len });
        }
    }
    edgeAngles.sort((a, b) => b.len - a.len);
    const tested = [];
    for (let i = 0; i < edgeAngles.length && tested.length < 3; i++) {
        const a = edgeAngles[i].ang;
        if (tested.every(t => Math.abs(t - a) > 0.08)) tested.push(a);
    }

    // Polygon centroid
    let cx = 0, cy = 0, areaSum = 0;
    for (let i = 0; i < curbPts.length; i++) {
        const p = curbPts[i], q = curbPts[(i + 1) % curbPts.length];
        const cr = p[0] * q[1] - q[0] * p[1];
        areaSum += cr;
        cx += (p[0] + q[0]) * cr;
        cy += (p[1] + q[1]) * cr;
    }
    if (Math.abs(areaSum) < 1e-3) return null;
    cx /= 3 * areaSum;
    cy /= 3 * areaSum;
    if (!pointInPolygon(cx, cy, curbPts)) return null;

    // Verify if an axis-aligned box in rotated frame fits completely inside `curbPts`
    const rectFits = (rPts, x0, x1, y0, y1) => {
        // Test 4 corners + 4 edge midpoints against rotated polygon
        const mx = (x0 + x1) * 0.5, my = (y0 + y1) * 0.5;
        const probes = [
            [x0, y0], [x1, y0], [x1, y1], [x0, y1],
            [mx, y0], [mx, y1], [x0, my], [x1, my]
        ];
        for (let i = 0; i < probes.length; i++) {
            if (!pointInPolygon(probes[i][0], probes[i][1], rPts)) return false;
        }
        // Also ensure no polygon vertex pokes strictly inside the rectangle (for non-convex faces)
        for (let i = 0; i < rPts.length; i++) {
            const v = rPts[i];
            if (v[0] > x0 + 0.5 && v[0] < x1 - 0.5 && v[1] > y0 + 0.5 && v[1] < y1 - 0.5) return false;
        }
        return true;
    };

    let best = null;
    let bestScore = -1;

    for (let ti = 0; ti < tested.length; ti++) {
        const ang = tested[ti];
        const ca = Math.cos(-ang), sa = Math.sin(-ang);
        const rPts = curbPts.map(([px, py]) => {
            const dx = px - cx, dy = py - cy;
            return [dx * ca - dy * sa, dx * sa + dy * ca];
        });

        let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
        for (let i = 0; i < rPts.length; i++) {
            if (rPts[i][0] < minX) minX = rPts[i][0];
            if (rPts[i][0] > maxX) maxX = rPts[i][0];
            if (rPts[i][1] < minY) minY = rPts[i][1];
            if (rPts[i][1] > maxY) maxY = rPts[i][1];
        }

        // Binary shrink from bounding box until cleanly inscribed, then try slight aspect refinements
        const maxHW = Math.max(0, Math.min(-minX, maxX) - margin);
        const maxHD = Math.max(0, Math.min(-minY, maxY) - margin);
        if (maxHW < 6 || maxHD < 6) continue;

        let lo = 0.05, hi = 1.0, okFrac = 0;
        for (let it = 0; it < 12; it++) {
            const mid = (lo + hi) * 0.5;
            if (rectFits(rPts, -maxHW * mid, maxHW * mid, -maxHD * mid, maxHD * mid)) {
                okFrac = mid;
                lo = mid;
            } else {
                hi = mid;
            }
        }
        if (okFrac <= 0.05) continue;

        // Expand X and Y independently from okFrac to maximize usable building area
        let hw = maxHW * okFrac;
        let hd = maxHD * okFrac;
        for (let step = 0; step < 6; step++) {
            const tryW = Math.min(maxHW, hw * 1.12);
            if (rectFits(rPts, -tryW, tryW, -hd, hd)) hw = tryW;
            const tryD = Math.min(maxHD, hd * 1.12);
            if (rectFits(rPts, -hw, hw, -tryD, tryD)) hd = tryD;
        }

        const bw = hw * 2;
        const bh = hd * 2;
        const score = bw * bh * (preferOrtho && Math.abs(ang) < 0.01 ? 1.12 : 1.0);
        if (score > bestScore) {
            bestScore = score;
            best = { bx: cx, by: cy, bw, bh, rotOff: ang };
        }
    }
    return best;
}

/**
 * Create a mutable Planar Road Graph builder.
 */
export function createPlanarRoadGraph() {
    const rawSegs = []; // { ax, ay, bx, by, width, isMain, style }

    function addSegment(ax, ay, bx, by, width = 14.0, meta = {}) {
        if (Math.hypot(bx - ax, by - ay) < 0.5) return;
        rawSegs.push({
            ax, ay, bx, by,
            width,
            isMain: Boolean(meta.isMain),
            isProtected: Boolean(meta.isProtected || meta.isMain),
            style: meta.style || 'street'
        });
    }

    function addPolyline(pts, width = 14.0, meta = {}) {
        if (!pts || pts.length < 2) return;
        for (let i = 0; i < pts.length - 1; i++) {
            addSegment(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], width, meta);
        }
    }

    /**
     * Step 1B–1D:
     *  - Split every pair of intersecting segments at exact crossing points
     *  - Merge nodes closer than `mergeDist` (eliminates tiny sliver triangles!)
     *  - Deduplicate parallel/duplicate edges (keeping widest/highest-priority road)
     *  - Iteratively prune all non-gate degree <= 1 dead-end edges
     *  - Keep ONLY the connected component reachable from `isMain` (100% highway connectivity!)
     */
    function compile({ terraceR = 780, mergeDist = 11.0 } = {}) {
        // 1. Collect all exact split parameters `t` along every raw segment
        const splits = rawSegs.map(() => [0, 1]);
        for (let i = 0; i < rawSegs.length; i++) {
            const A = rawSegs[i];
            const minAX = Math.min(A.ax, A.bx) - 1, maxAX = Math.max(A.ax, A.bx) + 1;
            const minAY = Math.min(A.ay, A.by) - 1, maxAY = Math.max(A.ay, A.by) + 1;
            for (let j = i + 1; j < rawSegs.length; j++) {
                const B = rawSegs[j];
                if (
                    Math.max(B.ax, B.bx) < minAX || Math.min(B.ax, B.bx) > maxAX ||
                    Math.max(B.ay, B.by) < minAY || Math.min(B.ay, B.by) > maxAY
                ) continue;
                const hit = segIntersect(A.ax, A.ay, A.bx, A.by, B.ax, B.ay, B.bx, B.by);
                if (hit) {
                    splits[i].push(hit.t);
                    splits[j].push(hit.u);
                }
            }
        }

        // 2. Build merged Nodes & deduplicated Edges
        const nodes = [];
        const findOrAddNode = (x, y) => {
            for (let i = 0; i < nodes.length; i++) {
                if (Math.hypot(nodes[i].x - x, nodes[i].y - y) <= mergeDist) return i;
            }
            const id = nodes.length;
            const isGate = Math.abs(x) >= terraceR - 14 && Math.abs(y) < 18;
            nodes.push({ id, x, y, isGate, adj: [] });
            return id;
        };

        const edgeMap = new Map();
        const edges = [];

        for (let i = 0; i < rawSegs.length; i++) {
            const S = rawSegs[i];
            const ts = splits[i].sort((a, b) => a - b);
            for (let k = 0; k < ts.length - 1; k++) {
                if (ts[k + 1] - ts[k] < 1e-4) continue;
                const x0 = S.ax + (S.bx - S.ax) * ts[k];
                const y0 = S.ay + (S.by - S.ay) * ts[k];
                const x1 = S.ax + (S.bx - S.ax) * ts[k + 1];
                const y1 = S.ay + (S.by - S.ay) * ts[k + 1];
                const u = findOrAddNode(x0, y0);
                const v = findOrAddNode(x1, y1);
                if (u === v) continue;
                const key = u < v ? `${u}|${v}` : `${v}|${u}`;
                const existing = edgeMap.get(key);
                if (existing) {
                    if (S.width > existing.width) existing.width = S.width;
                    if (S.isMain) existing.isMain = true;
                    if (S.isProtected) existing.isProtected = true;
                } else {
                    const edge = { id: edges.length, u, v, width: S.width, isMain: S.isMain, isProtected: S.isProtected, style: S.style, alive: true };
                    edges.push(edge);
                    edgeMap.set(key, edge);
                }
            }
        }

        // 3. Rebuild adjacency & iteratively prune ALL non-gate degree-1 dead-end edges!
        const rebuildAdj = () => {
            for (let i = 0; i < nodes.length; i++) nodes[i].adj.length = 0;
            for (let i = 0; i < edges.length; i++) {
                const e = edges[i];
                if (!e.alive) continue;
                nodes[e.u].adj.push(e);
                nodes[e.v].adj.push(e);
            }
        };

        const pruneDeadEnds = () => {
            rebuildAdj();
            let pruned = true;
            while (pruned) {
                pruned = false;
                for (let i = 0; i < nodes.length; i++) {
                    const nd = nodes[i];
                    if (nd.isGate || nd.adj.length !== 1) continue;
                    nd.adj[0].alive = false;
                    pruned = true;
                }
                if (pruned) rebuildAdj();
            }
        };

        const segPtDist = (px, py, ax, ay, bx, by) => {
            const dx = bx - ax, dy = by - ay;
            const l2 = dx * dx + dy * dy || 1;
            const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
            return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
        };

        pruneDeadEnds();

        // 3B. Remove parallel double-road sliver edges (< 18.5 m apart & nearly parallel to another
        // non-adjacent road — keeps highway/boulevard priority, then re-prunes any resulting tails!)
        let droppedSliver = false;
        for (let i = 0; i < edges.length; i++) {
            const ea = edges[i];
            if (!ea.alive || ea.isMain || ea.isProtected) continue;
            const a0 = nodes[ea.u], a1 = nodes[ea.v];
            const al = Math.hypot(a1.x - a0.x, a1.y - a0.y);
            if (al < 8) continue;
            const ax = (a1.x - a0.x) / al, ay = (a1.y - a0.y) / al;
            const amx = (a0.x + a1.x) * 0.5, amy = (a0.y + a1.y) * 0.5;
            const prioA = (ea.style === 'boulevard' ? 2 : 1) * 100 + ea.width;

            for (let j = 0; j < edges.length; j++) {
                if (i === j) continue;
                const eb = edges[j];
                if (!eb.alive) continue;
                if (ea.u === eb.u || ea.u === eb.v || ea.v === eb.u || ea.v === eb.v) continue;
                const prioB = (eb.isMain ? 3 : eb.style === 'boulevard' ? 2 : 1) * 100 + eb.width;
                if (prioB < prioA) continue;
                if (prioB === prioA && j < i) continue;

                const b0 = nodes[eb.u], b1 = nodes[eb.v];
                const bl = Math.hypot(b1.x - b0.x, b1.y - b0.y);
                if (bl < 8) continue;
                const bx = (b1.x - b0.x) / bl, by = (b1.y - b0.y) / bl;
                if (Math.abs(ax * bx + ay * by) < 0.82) continue;

                const d1 = segPtDist(amx, amy, b0.x, b0.y, b1.x, b1.y);
                const bmx = (b0.x + b1.x) * 0.5, bmy = (b0.y + b1.y) * 0.5;
                const d2 = segPtDist(bmx, bmy, a0.x, a0.y, a1.x, a1.y);
                if (Math.min(d1, d2) < 18.5) {
                    ea.alive = false;
                    droppedSliver = true;
                    break;
                }
            }
        }
        if (droppedSliver) pruneDeadEnds();

        // Helper: Half-Edge Planar Face Extraction for a set of live edges
        const extractFaces = (activeEdges) => {
            const halfEdges = [];
            const outByNode = nodes.map(() => []);
            for (let i = 0; i < activeEdges.length; i++) {
                const e = activeEdges[i];
                const nu = nodes[e.u], nv = nodes[e.v];
                const h0 = { id: halfEdges.length, from: e.u, to: e.v, edge: e, ang: Math.atan2(nv.y - nu.y, nv.x - nu.x), visited: false };
                const h1 = { id: halfEdges.length + 1, from: e.v, to: e.u, edge: e, ang: Math.atan2(nu.y - nv.y, nu.x - nv.x), visited: false };
                h0.twin = h1;
                h1.twin = h0;
                halfEdges.push(h0, h1);
                outByNode[e.u].push(h0);
                outByNode[e.v].push(h1);
            }
            for (let i = 0; i < outByNode.length; i++) {
                outByNode[i].sort((a, b) => a.ang - b.ang);
                for (let k = 0; k < outByNode[i].length; k++) outByNode[i][k].outIdx = k;
            }
            const outFaces = [];
            for (let i = 0; i < halfEdges.length; i++) {
                const start = halfEdges[i];
                if (start.visited) continue;
                const ring = [];
                let cur = start;
                let guard = 0;
                let closed = false;
                while (cur && !cur.visited && guard++ < 400) {
                    cur.visited = true;
                    ring.push(cur);
                    const listAtTo = outByNode[cur.to];
                    if (!listAtTo.length) break;
                    const nextIdx = (cur.twin.outIdx - 1 + listAtTo.length) % listAtTo.length;
                    cur = listAtTo[nextIdx];
                    if (cur === start) { closed = true; break; }
                }
                if (!closed || ring.length < 3) continue;
                const pts = ring.map(h => [nodes[h.from].x, nodes[h.from].y]);
                const area = polygonSignedArea(pts);
                if (area <= 1) continue; // Skip outer unbounded clockwise face
                const edgeOffsets = ring.map(h => h.edge.width * 0.5);
                const curbPts = insetPolygonCCW(pts, edgeOffsets);
                const curbArea = curbPts && curbPts.length >= 3 ? polygonSignedArea(curbPts) : 0;
                let perim = 0;
                for (let k = 0; k < pts.length; k++) {
                    const p = pts[k], q = pts[(k + 1) % pts.length];
                    perim += Math.hypot(q[0] - p[0], q[1] - p[1]);
                }
                outFaces.push({ pts, curbPts, area, curbArea, perim, ring, edges: ring.map(h => h.edge) });
            }
            return outFaces;
        };

        // 3C. Eliminate tiny useless triangular road bumps & sliver cycles (faces too small/narrow
        // to hold any block or park, such as a short triangle loop branching off & right back onto a road!)
        for (let pass = 0; pass < 16; pass++) {
            const curLive = edges.filter(e => e.alive);
            const rawFaces = extractFaces(curLive);
            let removedAny = false;

            for (let fi = 0; fi < rawFaces.length; fi++) {
                const f = rawFaces[fi];
                // Any interior cycle too small or skinny to yield a usable >= 700 m² block/park curb polygon
                const isTinyBump = f.area < 3400 || f.curbArea < 700 || (f.ring.length <= 4 && f.perim < 175 && f.area < 4200);
                if (!isTinyBump) continue;

                // Pick lowest-priority non-main edge (preferring an edge touching a degree-2 detour node
                // so removing it makes `pruneDeadEnds()` collapse the entire triangular bump!)
                let victim = null;
                let bestScore = -1e9;
                for (let k = 0; k < f.edges.length; k++) {
                    const e = f.edges[k];
                    if (!e.alive || e.isMain || e.isProtected) continue;
                    const nu = nodes[e.u], nv = nodes[e.v];
                    const len = Math.hypot(nv.x - nu.x, nv.y - nu.y);
                    const deg2Bonus = (nu.adj.length === 2 || nv.adj.length === 2) ? 500 : 0;
                    const styleBonus = e.style === 'boulevard' ? -200 : 100;
                    const score = deg2Bonus + styleBonus - len;
                    if (score > bestScore) {
                        bestScore = score;
                        victim = e;
                    }
                }
                if (victim) {
                    victim.alive = false;
                    removedAny = true;
                }
            }
            if (!removedAny) break;
            pruneDeadEnds();
        }

        // 4. Keep ONLY the single connected component reachable from `isMain` Highway!
        const visitedNode = new Set();
        const q = [];
        for (let i = 0; i < edges.length; i++) {
            if (edges[i].alive && edges[i].isMain) {
                for (const nid of [edges[i].u, edges[i].v]) {
                    if (!visitedNode.has(nid)) { visitedNode.add(nid); q.push(nid); }
                }
            }
        }
        while (q.length) {
            const u = q.shift();
            for (let k = 0; k < nodes[u].adj.length; k++) {
                const e = nodes[u].adj[k];
                const nb = e.u === u ? e.v : e.u;
                if (!visitedNode.has(nb)) { visitedNode.add(nb); q.push(nb); }
            }
        }
        for (let i = 0; i < edges.length; i++) {
            const e = edges[i];
            if (e.alive && (!visitedNode.has(e.u) || !visitedNode.has(e.v))) e.alive = false;
        }
        pruneDeadEnds();

        // Compact active edges & compute per-node max incident road width
        const liveEdges = edges.filter(e => e.alive);
        for (let i = 0; i < nodes.length; i++) {
            let maxW = 14.0;
            for (let k = 0; k < nodes[i].adj.length; k++) {
                if (nodes[i].adj[k].width > maxW) maxW = nodes[i].adj[k].width;
            }
            nodes[i].maxW = maxW;
            nodes[i].degree = nodes[i].adj.length;
        }

        // 5. Final Half-Edge Planar Face Extraction (every remaining face is a clean road-bounded block!)
        const faces = [];
        const finalRaw = extractFaces(liveEdges);
        for (let i = 0; i < finalRaw.length; i++) {
            const f = finalRaw[i];
            if (f.area <= 1200 || !f.curbPts || f.curbPts.length < 3) continue;
            let sumX = 0, sumY = 0;
            for (let k = 0; k < f.curbPts.length; k++) { sumX += f.curbPts[k][0]; sumY += f.curbPts[k][1]; }
            faces.push({
                pts: f.pts,
                curbPts: f.curbPts,
                area: f.area,
                cx: sumX / f.curbPts.length,
                cy: sumY / f.curbPts.length,
                edges: f.edges
            });
        }

        return { nodes, edges: liveEdges, faces };
    }

    return { addSegment, addPolyline, compile };
}
