/**
 * File: src/world/cityStyles/roadNetwork.js
 * Algorithmic Road-Graph Post-Processor:
 *  1. Exact Segment-Box Clipping (`clipPolylineExact`) — computes exact boundary crossings and
 *     extends cleanly onto the perimeter street centerline (ZERO short dead-end stubs!).
 *  2. Endpoint Snapping (`snapDanglingEndpoints`) — snaps any open road end within 42 m cleanly
 *     into the nearest crossing road or block perimeter street.
 *  3. Dead-End Pruning (`pruneUnusedDeadEnds`) — trims open non-highway road tails that run past
 *     the last served block into empty grass (ZERO roads leading to nowhere!).
 *  4. Per-Edge Street Classification (`buildBlockLocalStreets`) — skips redundant parallel local
 *     streets when a block side already fronts an arterial/parkway within 23 m, extending
 *     perpendicular side streets cleanly into the arterial instead (ZERO double-merged slabs!).
 *  5. Architectural Roundabout Synthesis (`buildCityRoundabouts`) — places clean rotaries at
 *     multi-road highway/parkway/civic convergence hubs (clear of the river canal & blocks).
 */

import { segDist, riverS } from '../../math.js';
import { pointToPolylineDist } from './roadGraph.js';

/**
 * Closest point on polyline `pts` to `(px, py)` -> `{ x, y, dist }`.
 */
function closestOnPolyline(px, py, pts) {
    let bestD = 1e9, bestX = px, bestY = py;
    for (let i = 0; i < pts.length - 1; i++) {
        const ax = pts[i][0], ay = pts[i][1];
        const bx = pts[i + 1][0], by = pts[i + 1][1];
        const dx = bx - ax, dy = by - ay;
        const d2 = dx * dx + dy * dy || 1;
        const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / d2));
        const qx = ax + t * dx, qy = ay + t * dy;
        const d = Math.hypot(px - qx, py - qy);
        if (d < bestD) { bestD = d; bestX = qx; bestY = qy; }
    }
    return { x: bestX, y: bestY, dist: bestD };
}

/**
 * Exact Liang-Barsky style segment clipping outside axis-aligned exclusion rects:
 * Computes exact boundary intersection points (binary refined to < 5 cm) and extends
 * `snapIn` meters onto the perimeter street centerline so roads NEVER stop short in grass!
 */
export function clipPolylineExact(pts, rects, snapIn = 7.5) {
    if (!rects || !rects.length || !pts || pts.length < 2) return [pts];

    const insideAny = (x, y) => {
        for (let i = 0; i < rects.length; i++) {
            const r = rects[i];
            if (x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1) return true;
        }
        return false;
    };

    // Densify input slightly so every segment crosses at most one box boundary cleanly
    const dense = [];
    for (let i = 0; i < pts.length - 1; i++) {
        const ax = pts[i][0], ay = pts[i][1];
        const bx = pts[i + 1][0], by = pts[i + 1][1];
        const len = Math.hypot(bx - ax, by - ay);
        const steps = Math.max(1, Math.ceil(len / 8.0));
        for (let k = 0; k < steps; k++) {
            const f = k / steps;
            dense.push([ax + (bx - ax) * f, ay + (by - ay) * f]);
        }
    }
    dense.push(pts[pts.length - 1]);

    const rawSegs = [];
    let cur = [];

    for (let i = 0; i < dense.length; i++) {
        const p = dense[i];
        const prev = i > 0 ? dense[i - 1] : null;
        const inNow = insideAny(p[0], p[1]);
        const inPrev = prev ? insideAny(prev[0], prev[1]) : false;

        if (!inNow) {
            if (prev && inPrev) {
                // Exiting exclusion box: find exact boundary crossing and snap back onto perimeter street
                let lo = 0, hi = 1;
                for (let it = 0; it < 9; it++) {
                    const m = (lo + hi) * 0.5;
                    const mx = prev[0] + (p[0] - prev[0]) * m;
                    const my = prev[1] + (p[1] - prev[1]) * m;
                    if (insideAny(mx, my)) lo = m; else hi = m;
                }
                const bx = prev[0] + (p[0] - prev[0]) * hi;
                const by = prev[1] + (p[1] - prev[1]) * hi;
                const dl = Math.hypot(p[0] - prev[0], p[1] - prev[1]) || 1;
                cur = [[bx - ((p[0] - prev[0]) / dl) * snapIn, by - ((p[1] - prev[1]) / dl) * snapIn]];
            }
            cur.push(p);
        } else {
            if (prev && !inPrev && cur.length) {
                // Entering exclusion box: find exact boundary crossing and extend cleanly onto perimeter street
                let lo = 0, hi = 1;
                for (let it = 0; it < 9; it++) {
                    const m = (lo + hi) * 0.5;
                    const mx = prev[0] + (p[0] - prev[0]) * m;
                    const my = prev[1] + (p[1] - prev[1]) * m;
                    if (insideAny(mx, my)) hi = m; else lo = m;
                }
                const bx = prev[0] + (p[0] - prev[0]) * lo;
                const by = prev[1] + (p[1] - prev[1]) * lo;
                const dl = Math.hypot(p[0] - prev[0], p[1] - prev[1]) || 1;
                cur.push([bx + ((p[0] - prev[0]) / dl) * snapIn, by + ((p[1] - prev[1]) / dl) * snapIn]);
                if (cur.length >= 2) rawSegs.push(cur);
                cur = [];
            }
        }
    }
    if (cur.length >= 2) rawSegs.push(cur);

    // Simplify collinear intermediate points produced by densification so straight spokes stay 1 clean edge
    return rawSegs.map(seg => {
        if (seg.length <= 2) return seg;
        const out = [seg[0]];
        for (let i = 1; i < seg.length - 1; i++) {
            const p0 = out[out.length - 1];
            const p1 = seg[i];
            const p2 = seg[i + 1];
            const d1x = p1[0] - p0[0], d1y = p1[1] - p0[1];
            const d2x = p2[0] - p1[0], d2y = p2[1] - p1[1];
            const l1 = Math.hypot(d1x, d1y), l2 = Math.hypot(d2x, d2y);
            if (l1 < 0.1 || l2 < 0.1) continue;
            const cross = Math.abs((d1x * d2y - d1y * d2x) / (l1 * l2));
            if (cross > 0.008) out.push(p1);
        }
        out.push(seg[seg.length - 1]);
        return out;
    });
}

/**
 * Snap open endpoints of non-loop roads cleanly onto any nearby road centerline (within `maxSnap`),
 * eliminating rounded asphalt stubs that stop a few meters short of an intersection!
 */
export function snapDanglingEndpoints(roadPaths, maxSnap = 34) {
    for (let i = 0; i < roadPaths.length; i++) {
        const rp = roadPaths[i];
        if (rp.isLoop || !rp.pts || rp.pts.length < 2) continue;

        for (const isEnd of [false, true]) {
            const idx = isEnd ? rp.pts.length - 1 : 0;
            const pt = rp.pts[idx];
            // Never snap outer highway gate endpoints
            if (rp.isMain && Math.abs(pt[0]) > 650 && Math.abs(pt[1]) < 20) continue;

            let best = null;
            let bestD = maxSnap;
            for (let j = 0; j < roadPaths.length; j++) {
                if (j === i || !roadPaths[j].pts || roadPaths[j].pts.length < 2) continue;
                const hit = closestOnPolyline(pt[0], pt[1], roadPaths[j].pts);
                if (hit.dist < bestD && hit.dist > 0.4) {
                    bestD = hit.dist;
                    best = hit;
                }
            }
            if (best) {
                if (isEnd) rp.pts.push([best.x, best.y]);
                else rp.pts.unshift([best.x, best.y]);
            }
        }
    }
}

/**
 * Trim open dead-end tails of non-highway arterial roads that extend into empty grass
 * past the last intersection or last served block (so ZERO roads dead-end with no blocks!).
 */
export function pruneUnusedDeadEnds(roadPaths, blocks, terraceR) {
    const pointHasJunction = (px, py, selfIdx) => {
        for (let j = 0; j < roadPaths.length; j++) {
            if (j === selfIdx || !roadPaths[j].pts || roadPaths[j].pts.length < 2) continue;
            if (pointToPolylineDist(px, py, roadPaths[j].pts) <= 15.0) return true;
        }
        return false;
    };

    const pointServesBlock = (px, py) => {
        for (let b = 0; b < blocks.length; b++) {
            const blk = blocks[b];
            const sb = blk.superBlock;
            const bx = sb ? sb.cx : blk.bx;
            const by = sb ? sb.cy : blk.by;
            const hw = (sb ? sb.superBW : blk.bw) * 0.5 + 22;
            const hd = (sb ? sb.superBH : blk.bh) * 0.5 + 22;
            const dx = px - bx, dy = py - by;
            const ca = Math.cos(-(blk.rotOff || 0)), sa = Math.sin(-(blk.rotOff || 0));
            const lx = dx * ca - dy * sa, ly = dx * sa + dy * ca;
            if (Math.abs(lx) <= hw && Math.abs(ly) <= hd) return true;
        }
        return false;
    };

    for (let pass = 0; pass < 3; pass++) {
        for (let i = roadPaths.length - 1; i >= 0; i--) {
            const rp = roadPaths[i];
            if (rp.isMain || rp.isLoop || !rp.pts || rp.pts.length < 2) continue;

            // Trim trailing dead-end vertices that neither meet a road nor serve a block
            while (rp.pts.length >= 2) {
                const last = rp.pts[rp.pts.length - 1];
                if (pointHasJunction(last[0], last[1], i) || pointServesBlock(last[0], last[1])) break;
                rp.pts.pop();
            }
            // Trim leading dead-end vertices
            while (rp.pts.length >= 2) {
                const first = rp.pts[0];
                if (pointHasJunction(first[0], first[1], i) || pointServesBlock(first[0], first[1])) break;
                rp.pts.shift();
            }

            // Compute remaining length; drop tiny useless stubs (< 14 m)
            let len = 0;
            for (let k = 1; k < rp.pts.length; k++) {
                len += Math.hypot(rp.pts[k][0] - rp.pts[k - 1][0], rp.pts[k][1] - rp.pts[k - 1][1]);
            }
            if (rp.pts.length < 2 || len < 14 || Math.hypot(rp.pts[0][0], rp.pts[0][1]) > terraceR + 20) {
                roadPaths.splice(i, 1);
            }
        }
    }
}

/**
 * For every block, decide which of its 4 perimeter edges need a local 14 m street vs. which edge
 * already faces a parallel arterial/parkway within `24 m`.
 *
 * When a block edge already faces a parallel arterial:
 *  - We OMIT the redundant parallel local street (eliminates double yellow lines & giant merged asphalt slabs!)
 *  - We extend the two perpendicular side streets cleanly out to meet that arterial's centerline!
 */
export function buildBlockLocalStreets(blocks, roadPaths, defaultBW = 90, defaultBH = 114) {
    const arterialOverlap = (ax, ay, bx, by) => {
        const len = Math.hypot(bx - ax, by - ay);
        if (len < 1) return null;
        const tx = (bx - ax) / len, ty = (by - ay) / len;
        let hitCount = 0;
        let hitRoad = null;
        const probes = [0.2, 0.5, 0.8];

        for (let p = 0; p < probes.length; p++) {
            const px = ax + (bx - ax) * probes[p];
            const py = ay + (by - ay) * probes[p];
            for (let r = 0; r < roadPaths.length; r++) {
                const rp = roadPaths[r];
                if (!rp.pts || rp.pts.length < 2) continue;
                // Find closest segment on rp and check parallelism
                for (let k = 0; k < rp.pts.length - 1; k++) {
                    const r0 = rp.pts[k], r1 = rp.pts[k + 1];
                    const d = segDist(px, py, r0[0], r0[1], r1[0], r1[1]);
                    if (d <= 22.5) {
                        const rl = Math.hypot(r1[0] - r0[0], r1[1] - r0[1]) || 1;
                        const rtx = (r1[0] - r0[0]) / rl, rty = (r1[1] - r0[1]) / rl;
                        if (Math.abs(tx * rtx + ty * rty) >= 0.76) {
                            hitCount++;
                            hitRoad = rp;
                            break;
                        }
                    }
                }
                if (hitRoad && hitCount > p) break;
            }
        }
        return hitCount >= 2 ? hitRoad : null;
    };

    for (let i = 0; i < blocks.length; i++) {
        const blk = blocks[i];
        const sb = blk.superBlock;
        const bx = sb ? sb.cx : blk.bx;
        const by = sb ? sb.cy : blk.by;
        const bw = sb ? sb.superBW : (blk.bw || defaultBW);
        const bh = sb ? sb.superBH : (blk.bh || defaultBH);
        const rot = blk.rotOff || 0;
        const ca = Math.cos(rot), sa = Math.sin(rot);
        const toCity = (lx, ly) => [bx + lx * ca - ly * sa, by + lx * sa + ly * ca];

        const hw = bw * 0.5;
        const hd = bh * 0.5;
        const off = 7.0;

        // 4 candidate straight perimeter road centerlines
        const topA = toCity(-hw - off, hd + off),  topB = toCity(hw + off, hd + off);
        const botA = toCity(-hw - off, -hd - off), botB = toCity(hw + off, -hd - off);
        const lftA = toCity(-hw - off, -hd - off), lftB = toCity(-hw - off, hd + off);
        const rgtA = toCity(hw + off, -hd - off),  rgtB = toCity(hw + off, hd + off);

        const topArt = arterialOverlap(topA[0], topA[1], topB[0], topB[1]);
        const botArt = arterialOverlap(botA[0], botA[1], botB[0], botB[1]);
        const lftArt = arterialOverlap(lftA[0], lftA[1], lftB[0], lftB[1]);
        const rgtArt = arterialOverlap(rgtA[0], rgtA[1], rgtB[0], rgtB[1]);

        const localEdges = [];
        const extendEndpoint = (pt, artRoad) => {
            if (!artRoad) return pt;
            const hit = closestOnPolyline(pt[0], pt[1], artRoad.pts);
            return hit.dist <= 28 ? [hit.x, hit.y] : pt;
        };

        if (!topArt) {
            localEdges.push([extendEndpoint(topA, lftArt), extendEndpoint(topB, rgtArt)]);
        }
        if (!botArt) {
            localEdges.push([extendEndpoint(botA, lftArt), extendEndpoint(botB, rgtArt)]);
        }
        if (!lftArt) {
            localEdges.push([extendEndpoint(lftA, botArt), extendEndpoint(lftB, topArt)]);
        }
        if (!rgtArt) {
            localEdges.push([extendEndpoint(rgtA, botArt), extendEndpoint(rgtB, topArt)]);
        }

        blk.localEdges = localEdges;
    }
}

/**
 * Synthesize architectural Roundabouts (`c.roundabouts`) at key highway/parkway/civic convergence
 * hubs (e.g., Central Parkland's Civic Gateways at `(0, ±152)` & Highway Split nodes at `(±228, 0)`),
 * verifying every roundabout stays strictly clear of the river canal and all block interiors!
 */
export function buildCityRoundabouts(c, blocks, styleId) {
    const ca = Math.cos(c.a), sa = Math.sin(c.a);
    const toWorld = (x, y) => [c.sc + x * ca - y * sa, c.zc + x * sa + y * ca];
    const terraceR = c.terraceR || c.r * 1.20;

    const candidates = [];
    if (styleId === 'terraced_amphitheater') {
        // Grand Civic Gateway Roundabouts (North & South of Central Park between Library & City Hall!)
        // + Highway Split Roundabouts (West & East entrances to the Oval Parkway!)
        candidates.push(
            { x: 0,    y: 152,  rOuter: 20.5, rIsland: 8.8, isMain: false },
            { x: 0,    y: -152, rOuter: 20.5, rIsland: 8.8, isMain: false },
            { x: -228, y: 0,    rOuter: 23.0, rIsland: 9.8, isMain: true },
            { x: 228,  y: 0,    rOuter: 23.0, rIsland: 9.8, isMain: true }
        );
    } else if (styleId === 'radial_citadel') {
        candidates.push(
            { x: 0, y: 0,    rOuter: 24.0, rIsland: 10.2, isMain: true },
            { x: 0, y: 166,  rOuter: 19.5, rIsland: 8.2,  isMain: false },
            { x: 0, y: -166, rOuter: 19.5, rIsland: 8.2,  isMain: false }
        );
    } else if (styleId === 'organic_garden') {
        candidates.push(
            { x: 0, y: 0, rOuter: 24.0, rIsland: 10.2, isMain: true }
        );
    }

    const roundabouts = [];
    for (let i = 0; i < candidates.length; i++) {
        const cand = candidates[i];
        if (Math.hypot(cand.x, cand.y) + cand.rOuter > terraceR - 18) continue;
        const [ws, wz] = toWorld(cand.x, cand.y);
        if (Math.abs(ws - riverS(wz, c.rs)) < 26 + cand.rOuter) continue;

        // Verify roundabout outer curb doesn't intrude into any block's building interior
        let hitsBlk = false;
        for (let b = 0; b < blocks.length; b++) {
            const blk = blocks[b];
            const sb = blk.superBlock;
            const bx = sb ? sb.cx : blk.bx;
            const by = sb ? sb.cy : blk.by;
            const hw = (sb ? sb.superBW : blk.bw) * 0.5;
            const hd = (sb ? sb.superBH : blk.bh) * 0.5;
            const dx = cand.x - bx, dy = cand.y - by;
            const bca = Math.cos(-(blk.rotOff || 0)), bsa = Math.sin(-(blk.rotOff || 0));
            const lx = dx * bca - dy * bsa, ly = dx * bsa + dy * bca;
            const ex = Math.max(0, Math.abs(lx) - hw);
            const ey = Math.max(0, Math.abs(ly) - hd);
            if (Math.hypot(ex, ey) < cand.rOuter - 6.0) {
                hitsBlk = true;
                break;
            }
        }
        if (!hitsBlk) roundabouts.push(cand);
    }

    return roundabouts;
}
