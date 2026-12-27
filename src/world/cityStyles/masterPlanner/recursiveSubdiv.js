/**
 * File: src/world/cityStyles/masterPlanner/recursiveSubdiv.js
 * Stage 2: Fit-First Landmarks, Ramp/Stair Portal Placement & Recursive Region Subdivision
 *
 * Implements genuine top-down recursive polygon subdivision with exact Sutherland-Hodgman
 * half-plane splitting and live invariant validation (backtracking when a candidate split
 * would violate minimum area, span, or corner-angle laws).
 */

import { riverS } from '../../../math.js';
import { CITY_GRID } from '../../cityPlan.js';
import { riverHeadingAt } from '../../hydrologyPlan.js';
import { perpRiverDist } from '../../cityTerrace/bridges.js';
import { CITY_LAWS } from './laws.js';
import {
    insetPolygonCCW,
    polygonSignedArea,
    pointInPolygon
} from '../planarGraph.js';

/**
 * Master-Planner River-Crossing Law:
 * Verify a candidate secondary/vertical street segment `(ax, ay) -> (bx, by)` NEVER places a road
 * junction inside or on the quay lip of the river canal (`perpRiverDist < CANAL_JUNCTION_CLEARANCE`)
 * and NEVER enters the canal at an unbridgeable longitudinal/shallow grazing angle (`sinCross < 0.48`).
 */
export function isSegmentCanalSafe(ax, ay, bx, by, toWorld, c, terraceR = 0) {
    const [wsA, wzA] = toWorld(ax, ay);
    const [wsB, wzB] = toWorld(bx, by);
    const clearR = CITY_LAWS.CANAL_JUNCTION_CLEARANCE;
    if (perpRiverDist(wsA, wzA, c.rs) < clearR || perpRiverDist(wsB, wzB, c.rs) < clearR) {
        return false;
    }

    const segLen = Math.hypot(bx - ax, by - ay);
    if (segLen < 1) return true;
    const head = Math.atan2(wzB - wzA, wsB - wsA);
    const steps = Math.max(8, Math.ceil(segLen / 6.0));
    let canalHits = 0;
    for (let k = 1; k < steps; k++) {
        const f = k / steps;
        const lx = ax + (bx - ax) * f;
        const ly = ay + (by - ay) * f;
        const [ws, wz] = toWorld(lx, ly);
        if (perpRiverDist(ws, wz, c.rs) < 25.5) {
            canalHits++;
            const rHead = riverHeadingAt(wz, c.rs);
            const sinCross = Math.abs(Math.sin(head - rHead));
            if (sinCross < CITY_LAWS.MIN_BRIDGE_SIN_CROSS) return false;
            // Secondary cross-streets near the outer rim cannot land a skewed bridge cleanly inside terraceR
            if (terraceR > 0 && Math.hypot(lx, ly) > terraceR - 72) return false;
        }
    }
    const canalSpan = (canalHits / steps) * segLen;
    if (canalSpan > 80.0) return false;
    return true;
}

/**
 * Exact Sutherland-Hodgman clip of polygon `pts` against half-plane `(x - px)*nx + (y - py)*ny >= 0`.
 */
function clipPolygonHalfPlane(pts, px, py, nx, ny) {
    if (!pts || pts.length < 3) return [];
    const out = [];
    const n = pts.length;
    const evalPt = (p) => (p[0] - px) * nx + (p[1] - py) * ny;

    for (let i = 0; i < n; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % n];
        const da = evalPt(a);
        const db = evalPt(b);
        const inA = da >= -1e-6;
        const inB = db >= -1e-6;
        if (inA && inB) {
            out.push(b);
        } else if (inA && !inB) {
            const t = da / (da - db || 1e-9);
            out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        } else if (!inA && inB) {
            const t = da / (da - db || 1e-9);
            out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
            out.push(b);
        }
    }
    return out;
}

/**
 * Measure polygon's bounding extents along principal axis `ang` (aligned to longest edge).
 */
function measurePolygon(pts) {
    const area = Math.abs(polygonSignedArea(pts));
    if (pts.length < 3 || area < 10) return { area: 0, ang: 0, spanU: 0, spanV: 0, minU: 0, maxU: 0, minV: 0, maxV: 0, cx: 0, cy: 0, minAngle: 0 };

    let bestLen = -1, bestAng = 0;
    let cx = 0, cy = 0;
    let minAngle = Math.PI;
    for (let i = 0; i < pts.length; i++) {
        const pPrev = pts[(i - 1 + pts.length) % pts.length];
        const p = pts[i];
        const pNext = pts[(i + 1) % pts.length];
        cx += p[0]; cy += p[1];
        const len = Math.hypot(pNext[0] - p[0], pNext[1] - p[1]);
        if (len > bestLen) {
            bestLen = len;
            bestAng = Math.atan2(pNext[1] - p[1], pNext[0] - p[0]);
        }
        const v1x = pPrev[0] - p[0], v1y = pPrev[1] - p[1];
        const v2x = pNext[0] - p[0], v2y = pNext[1] - p[1];
        const l1 = Math.hypot(v1x, v1y), l2 = Math.hypot(v2x, v2y);
        if (l1 > 1 && l2 > 1) {
            const cosA = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (l1 * l2)));
            const ang = Math.acos(cosA);
            if (ang < minAngle) minAngle = ang;
        }
    }
    cx /= pts.length; cy /= pts.length;

    const ca = Math.cos(-bestAng), sa = Math.sin(-bestAng);
    let minU = 1e9, maxU = -1e9, minV = 1e9, maxV = -1e9;
    for (let i = 0; i < pts.length; i++) {
        const dx = pts[i][0] - cx, dy = pts[i][1] - cy;
        const u = dx * ca - dy * sa;
        const v = dx * sa + dy * ca;
        if (u < minU) minU = u;
        if (u > maxU) maxU = u;
        if (v < minV) minV = v;
        if (v > maxV) maxV = v;
    }
    return { area, ang: bestAng, spanU: maxU - minU, spanV: maxV - minV, minU, maxU, minV, maxV, cx, cy, minAngle };
}

/**
 * Intersect an infinite line `(px, py) + t*(dx, dy)` with polygon `pts` -> `[pStart, pEnd]` chord.
 */
function clipLineToPolygon(pts, px, py, dx, dy) {
    const ts = [];
    for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        const sx = b[0] - a[0], sy = b[1] - a[1];
        const denom = dx * sy - dy * sx;
        if (Math.abs(denom) < 1e-7) continue;
        const qpx = a[0] - px, qpy = a[1] - py;
        const t = (qpx * sy - qpy * sx) / denom;
        const u = (qpx * dy - qpy * dx) / denom;
        if (u >= -1e-4 && u <= 1 + 1e-4) ts.push(t);
    }
    if (ts.length < 2) return null;
    ts.sort((a, b) => a - b);
    const t0 = ts[0], t1 = ts[ts.length - 1];
    if (t1 - t0 < 20) return null;
    return [
        [px + dx * t0, py + dy * t0],
        [px + dx * t1, py + dy * t1]
    ];
}

/**
 * Bounded Recursive Polygon Subdivision with live invariant checking & backtracking.
 * Splits oversized macro regions cleanly into street-bounded city blocks without slivers.
 */
export function subdivideRegionRecursive(poly, { depth = 0, maxDepth = 5, rnd, outSegments }) {
    const m = measurePolygon(poly);
    if (m.area <= CITY_LAWS.MAX_BLOCK_AREA || depth >= maxDepth) return;
    if (Math.max(m.spanU, m.spanV) < CITY_LAWS.MIN_BLOCK_SPAN * 1.95) return;

    // Split perpendicular to the longer bounding axis
    const splitAlongU = m.spanU >= m.spanV;
    const ca = Math.cos(m.ang), sa = Math.sin(m.ang);
    // Normal of split plane & tangent direction of street edge
    const nx = splitAlongU ? ca : -sa;
    const ny = splitAlongU ? sa : ca;
    const tx = -ny;
    const ty = nx;

    const minCoord = splitAlongU ? m.minU : m.minV;
    const maxCoord = splitAlongU ? m.maxU : m.maxV;
    const span = maxCoord - minCoord;

    // Propose -> Validate -> Backtrack across candidate split ratios
    const jitter = (rnd() - 0.5) * 0.08;
    const ratios = [0.50 + jitter, 0.44, 0.56];

    for (let ri = 0; ri < ratios.length; ri++) {
        const sVal = minCoord + span * ratios[ri];
        const px = m.cx + nx * sVal;
        const py = m.cy + ny * sVal;

        const leftPoly = clipPolygonHalfPlane(poly, px, py, nx, ny);
        const rightPoly = clipPolygonHalfPlane(poly, px, py, -nx, -ny);
        const mL = measurePolygon(leftPoly);
        const mR = measurePolygon(rightPoly);

        const validChild = (cm) =>
            cm.area >= CITY_LAWS.MIN_SUBDIV_AREA &&
            Math.min(cm.spanU, cm.spanV) >= CITY_LAWS.MIN_BLOCK_SPAN &&
            cm.minAngle >= CITY_LAWS.MIN_CORNER_ANGLE_RAD;

        if (!validChild(mL) || !validChild(mR)) continue;

        const chord = clipLineToPolygon(poly, px, py, tx, ty);
        if (!chord) continue;

        // Extend slightly (1.5 m) so planar graph snaps exact intersection nodes on parent boundary
        const cl = Math.hypot(chord[1][0] - chord[0][0], chord[1][1] - chord[0][1]) || 1;
        const ux = (chord[1][0] - chord[0][0]) / cl;
        const uy = (chord[1][1] - chord[0][1]) / cl;
        outSegments.push([
            [chord[0][0] - ux * 1.5, chord[0][1] - uy * 1.5],
            [chord[1][0] + ux * 1.5, chord[1][1] + uy * 1.5]
        ]);

        // Recurse independently into both validated child regions!
        subdivideRegionRecursive(leftPoly, { depth: depth + 1, maxDepth, rnd, outSegments });
        subdivideRegionRecursive(rightPoly, { depth: depth + 1, maxDepth, rnd, outSegments });
        return;
    }
}

/**
 * Trim a retaining wall polyline `poly` cleanly around all vehicle ramp openings and pedestrian
 * staircase cutouts, emitting concrete wall segments `{ ax, ay, bx, by, nxOut, nyOut, lowerH, upperH, tier }`.
 */
function buildTrimmedRetainingWalls(lobe, ramps, stairs, toWorld, c) {
    const pts = lobe.poly;
    const lowerH = (lobe.tier - 1) * CITY_LAWS.TIER_STEP_H;
    const upperH = lobe.tier * CITY_LAWS.TIER_STEP_H;
    const walls = [];

    const isGap = (x, y) => {
        const [ws, wz] = toWorld(x, y);
        if (Math.abs(ws - riverS(wz, c.rs)) < 46) return true;

        // Cut exact perpendicular 90° portal opening (`±7.4 m`) meeting the `±7.65 m` Portal Cheek Walls flush!
        for (let i = 0; i < ramps.length; i++) {
            const r = ramps[i];
            if (r.upperTier !== lobe.tier) continue;
            if (Math.abs(y - r.wallY) < 7.0 && Math.abs(x - r.bx) < r.width * 0.5 + 0.4) return true;
        }

        // Cut clean portal opening for any Monumental Pedestrian Staircase + flanking ADA switchback
        for (let i = 0; i < stairs.length; i++) {
            const s = stairs[i];
            if (s.upperTier !== lobe.tier) continue;
            if (Math.abs(y - s.wallY) < 6.0 && Math.abs(x - s.cx) < s.cutoutHalfW) return true;
        }
        return false;
    };

    for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        const dx = b[0] - a[0], dy = b[1] - a[1];
        const len = Math.hypot(dx, dy);
        if (len < 3) continue;
        // Outward normal for CCW polygon points toward the lower tier: (ty, -tx)
        const nxOut = dy / len;
        const nyOut = -dx / len;

        // Sub-sample every 2.0 m to locate exact portal cutouts cleanly
        const steps = Math.max(2, Math.ceil(len / 2.0));
        let runStart = null;
        for (let k = 0; k <= steps; k++) {
            const f = k / steps;
            const px = a[0] + dx * f, py = a[1] + dy * f;
            const gap = isGap(px, py);
            if (!gap && runStart === null) {
                runStart = [px, py];
            } else if ((gap || k === steps) && runStart !== null) {
                const endPt = gap ? [a[0] + dx * ((k - 1) / steps), a[1] + dy * ((k - 1) / steps)] : [px, py];
                if (Math.hypot(endPt[0] - runStart[0], endPt[1] - runStart[1]) >= 4.0) {
                    walls.push({
                        ax: runStart[0], ay: runStart[1],
                        bx: endPt[0], by: endPt[1],
                        nxOut, nyOut,
                        lowerH, upperH,
                        tier: lobe.tier
                    });
                }
                runStart = null;
            }
        }
    }
    return walls;
}

/**
 * Build the complete Tier 0 / Tier 1 / Tier 2 street skeleton, fit-first Mall & Civic Acropolis,
 * oblique vehicle ramps, monumental pedestrian staircases, and recursive block subdivisions!
 */
export function buildMasterPlanSkeleton(G, c, field, rnd) {
    const { terraceR, civicSign, yWall1, yWall2, tier1Lobes, tier2Lobes, toWorld } = field;
    const outerR = terraceR - CITY_LAWS.RIM_OUTER_RING_INSET;
    const X = CITY_GRID.X; // 104 m
    const commY = 129.6;

    const terraceRamps = [];
    const terraceStairs = [];
    const terraceWalls = [];
    const scarpBands = []; // Non-buildable retaining-wall promenade zones

    // 1. Tier 0 Main Highway + Outer Perimeter Ring Parkway + Central N-S Connector (`|y| <= 129.6`)
    G.addSegment(-terraceR - 8, 0, terraceR + 8, 0, 17.2, { isMain: true, isProtected: true, style: 'highway' });
    if (isSegmentCanalSafe(0, -commY, 0, 0, toWorld, c)) {
        G.addSegment(0, -commY, 0, 0, 15.0, { isProtected: true, style: 'boulevard' });
    }
    if (isSegmentCanalSafe(0, 0, 0, commY, toWorld, c)) {
        G.addSegment(0, 0, 0, commY, 15.0, { isProtected: true, style: 'boulevard' });
    }

    // Build Outer Perimeter Ring Parkway: smoothly circular around dry rim, and whenever an
    // edge-grazing river runs tangentially along the rim (unbridgeable shallow angle `sinCross < 0.44`
    // or grazing right through the Highway/Ring intersection), pull the ring cleanly inward to hug
    // the dry inner riverbank (`perpRiverDist >= 42 m`) as a scenic waterfront esplanade!
    const ringSegs = 36;
    const ringPts = [];
    for (let i = 0; i < ringSegs; i++) {
        const ang = (i / ringSegs) * Math.PI * 2;
        const cosA = Math.cos(ang), sinA = Math.sin(ang);
        let rr = outerR;
        const px = cosA * rr, py = sinA * rr;
        const [ws, wz] = toWorld(px, py);
        const rDist = perpRiverDist(ws, wz, c.rs);
        if (rDist < 42.0) {
            const tanHead = c.a + ang + Math.PI * 0.5;
            const rHead = riverHeadingAt(wz, c.rs);
            const sinCross = Math.abs(Math.sin(tanHead - rHead));
            const nearMainHwy = Math.abs(py) < 42.0;
            if (sinCross < 0.48 || nearMainHwy) {
                // Pull inward radially onto the dry city-side riverbank (`perpRiverDist >= 44 m`)
                for (let pull = 12; pull <= 140; pull += 6) {
                    const tr = outerR - pull;
                    const [tws, twz] = toWorld(cosA * tr, sinA * tr);
                    if (perpRiverDist(tws, twz, c.rs) >= 44.0) {
                        rr = tr;
                        break;
                    }
                }
            }
        }
        ringPts.push([cosA * rr, sinA * rr]);
    }
    ringPts.push(ringPts[0]);
    G.addPolyline(ringPts, 14.5, { isProtected: true, style: 'boulevard' });

    // Compute exact horizontal intersection of `y = ±commY` with the actual `ringPts` polygon
    const ringXAtY = (yLine, sgnX) => {
        let bestX = sgnX * Math.sqrt(Math.max(100, outerR * outerR - yLine * yLine));
        let found = false;
        for (let i = 0; i < ringPts.length - 1; i++) {
            const a = ringPts[i], b = ringPts[i + 1];
            if ((a[1] - yLine) * (b[1] - yLine) <= 0 && Math.abs(b[1] - a[1]) > 1e-4) {
                const f = (yLine - a[1]) / (b[1] - a[1]);
                const ix = a[0] + (b[0] - a[0]) * f;
                if (Math.sign(ix) === sgnX && (!found || Math.abs(ix) < Math.abs(bestX))) {
                    bestX = ix;
                    found = true;
                }
            }
        }
        return bestX + sgnX * 4;
    };
    const xRingAtComm = Math.min(
        Math.abs(ringXAtY(commY, 1)),
        Math.abs(ringXAtY(commY, -1)),
        Math.abs(ringXAtY(-commY, 1)),
        Math.abs(ringXAtY(-commY, -1))
    );
    const startX = 104;
    const maxColX = Math.floor((xRingAtComm - 52 - startX) / X) * X + startX;

    // 2. Fit-First Commercial Boulevard on Tier 0 (with 1 guaranteed 2-block Solstice Galleria Mall!)
    let mallOmitX = null, mallSignY = 1, bestRiv = -1;
    for (const sgnX of [1, -1]) {
        for (const sgnY of [1, -1]) {
            for (let xA = startX; xA + X * 2 <= maxColX + 1; xA += X) {
                const cx = sgnX * (xA + X), cy = sgnY * 65.6;
                const [ws, wz] = toWorld(cx, cy);
                const [wsL, wzL] = toWorld(cx - 60, cy);
                const [wsR, wzR] = toWorld(cx + 60, cy);
                const minR = Math.min(
                    Math.abs(ws - riverS(wz, c.rs)),
                    Math.abs(wsL - riverS(wzL, c.rs)),
                    Math.abs(wsR - riverS(wzR, c.rs))
                );
                if (minR > 82 && minR > bestRiv) {
                    bestRiv = minR;
                    mallOmitX = sgnX * (xA + X);
                    mallSignY = sgnY;
                }
            }
        }
    }

    const dryCommXsPos = [];
    const dryCommXsNeg = [];
    for (const sgnX of [1, -1]) {
        for (let vx = startX; vx <= maxColX + 1; vx += X) {
            const x = sgnX * vx;
            const skipPos = mallOmitX != null && mallSignY > 0 && Math.abs(x - mallOmitX) < 2;
            const skipNeg = mallOmitX != null && mallSignY < 0 && Math.abs(x - mallOmitX) < 2;
            if (!skipPos && isSegmentCanalSafe(x, 0, x, commY, toWorld, c)) {
                G.addSegment(x, 0, x, commY, 14.0, { isProtected: true, style: 'street' });
                dryCommXsPos.push(x);
            }
            if (!skipNeg && isSegmentCanalSafe(x, -commY, x, 0, toWorld, c)) {
                G.addSegment(x, -commY, x, 0, 14.0, { isProtected: true, style: 'street' });
                dryCommXsNeg.push(x);
            }
        }
    }
    dryCommXsPos.sort((a, b) => a - b);
    dryCommXsNeg.sort((a, b) => a - b);

    for (const sgnY of [1, -1]) {
        const yLine = sgnY * commY;
        const dryXs = sgnY > 0 ? dryCommXsPos : dryCommXsNeg;
        const rawL = ringXAtY(yLine, -1);
        const rawR = ringXAtY(yLine, 1);
        const [wsL, wzL] = toWorld(rawL, yLine);
        const [wsR, wzR] = toWorld(rawR, yLine);
        const xLeft = perpRiverDist(wsL, wzL, c.rs) < CITY_LAWS.CANAL_JUNCTION_CLEARANCE
            ? (dryXs.length ? dryXs[0] : -maxColX)
            : rawL;
        const xRight = perpRiverDist(wsR, wzR, c.rs) < CITY_LAWS.CANAL_JUNCTION_CLEARANCE
            ? (dryXs.length ? dryXs[dryXs.length - 1] : maxColX)
            : rawR;
        if (xRight - xLeft > 80) {
            G.addSegment(xLeft, yLine, xRight, yLine, 14.5, { isProtected: true, style: 'boulevard' });
        }
    }

    // 3. Process Every Tier 1 (+4.0 m) & Tier 2 (+8.0 m) Plateau Lobe!
    const allLobes = [...tier1Lobes, ...tier2Lobes];
    const lobeMeta = [];

    // First find which Tier 2 lobe (or largest Tier 1 civicSign lobe) hosts the Fit-First Civic Acropolis!
    const civicLobe = tier2Lobes.slice().sort((a, b) => b.area - a.area)[0]
        || tier1Lobes.filter(l => l.hemSign === civicSign).sort((a, b) => b.area - a.area)[0]
        || null;

    for (let li = 0; li < allLobes.length; li++) {
        const lobe = allLobes[li];
        const crestInset = CITY_LAWS.CREST_INSET_FROM_WALL; // 21.5 m (curb at 14.5 m flush with 14.6 m deck!)
        const offsets = lobe.poly.map(() => crestInset);
        const crestPoly = insetPolygonCCW(lobe.poly, offsets);
        if (!crestPoly || crestPoly.length < 4) continue;

        // Add closed Upper-Crest Promenade Boulevard strictly 21.5 m inside retaining wall
        const crestLoop = [...crestPoly, crestPoly[0]];
        G.addPolyline(crestLoop, 14.0, { isProtected: true, style: 'boulevard' });

        const yLower = lobe.hemSign * (lobe.yWall - CITY_LAWS.WALL_OFFSET_FROM_LOWER);
        const ySlip  = lobe.hemSign * (lobe.yWall - CITY_LAWS.WALL_OFFSET_FROM_LOWER + CITY_LAWS.SLIP_OFFSET_FROM_LOWER);
        const yUpper = lobe.hemSign * (lobe.yWall + crestInset);
        const lowerH = (lobe.tier - 1) * CITY_LAWS.TIER_STEP_H;
        const upperH = lobe.tier * CITY_LAWS.TIER_STEP_H;

        // For Tier 2, ensure the Tier 1 lower-toe boulevard (`y = ±330.0`) exists across the front of the lobe
        const [fx0, fx1] = lobe.frontSpan;
        if (lobe.tier === 2) {
            const parentT1 = tier1Lobes.find(t1 => t1.hemSign === lobe.hemSign && pointInPolygon((fx0 + fx1) * 0.5, yLower, t1.poly));
            if (parentT1) {
                const pCrest = insetPolygonCCW(parentT1.poly, parentT1.poly.map(() => crestInset));
                if (pCrest && pCrest.length >= 4) {
                    const chord = clipLineToPolygon(pCrest, 0, yLower, 1, 0);
                    if (chord) {
                        G.addSegment(chord[0][0] - 2, chord[0][1], chord[1][0] + 2, chord[1][1], 14.0, { isProtected: true, style: 'boulevard' });
                    }
                }
            }
        }

        // Place Parallel Terrace Slip-Ramps with 90° flat T-junctions at bottom (`yLower`) & top (`yUpper`)!
        //   Leg 1 (flat lowerH):  (xStart, yLower) -> (xStart, ySlip)     [90° turn off lower boulevard]
        //   Leg 2 (5.88% climb):  (xStart, ySlip)  -> (xEnd,   ySlip)     [68 m parallel alongside retaining wall]
        //   Leg 3 (flat upperH):  (xEnd,   ySlip)  -> (xEnd,   yUpper)    [90° flat portal through retaining wall!]
        const spanW = fx1 - fx0;
        const rampRunX = CITY_LAWS.RAMP_RUN_X; // 68.0 m -> 4.0 / 68.0 = 5.88% grade!
        const lobeRamps = [];
        const tryAddRamp = (xStart, dirX) => {
            const xEnd = xStart + dirX * rampRunX;
            const minX = Math.min(xStart, xEnd), maxX = Math.max(xStart, xEnd);
            if (minX < fx0 + 22 || maxX > fx1 - 22) return false;
            // Verify clear of river canal across the entire 68 m slip-ramp
            for (const px of [xStart, (xStart + xEnd) * 0.5, xEnd]) {
                const [ws, wz] = toWorld(px, ySlip);
                if (Math.abs(ws - riverS(wz, c.rs)) < 58) return false;
            }

            const ramp = {
                kind: 'parallel_slip',
                ax: xStart, ay: ySlip,
                bx: xEnd,   by: ySlip,
                dirX,
                yLower,
                ySlip,
                wallY: lobe.hemSign * lobe.yWall,
                yUpper,
                lowerH,
                upperH,
                lowerTier: lobe.tier - 1,
                upperTier: lobe.tier,
                width: CITY_LAWS.RAMP_WIDTH,
                hemSign: lobe.hemSign
            };
            terraceRamps.push(ramp);
            lobeRamps.push(ramp);

            // Add all 3 orthogonal legs into the Planar Road Graph!
            G.addSegment(xStart, yLower, xStart, ySlip, ramp.width, { isProtected: true, style: 'ramp' });
            G.addSegment(xStart, ySlip,  xEnd,   ySlip, ramp.width, { isProtected: true, style: 'ramp' });
            G.addSegment(xEnd,   ySlip,  xEnd,   yUpper, ramp.width, { isProtected: true, style: 'ramp' });
            return true;
        };

        if (spanW >= 300) {
            tryAddRamp(fx0 + 30, 1);
            tryAddRamp(fx1 - 30, -1);
        } else if (spanW >= 125) {
            const mid = (fx0 + fx1) * 0.5;
            tryAddRamp(mid - rampRunX * 0.5, 1);
        }

        // Place Monumental Pedestrian Staircases (+ flanking ADA ramps) strictly clear of slip-ramps!
        const stairSlots = spanW >= 360
            ? [fx0 + spanW * 0.5, fx0 + spanW * 0.28, fx0 + spanW * 0.72]
            : [fx0 + spanW * 0.5];
        for (let si = 0; si < stairSlots.length; si++) {
            const sx = stairSlots[si];
            if (sx < fx0 + 28 || sx > fx1 - 28) continue;
            // Keep completely outside every slip-ramp's [minX - 24 .. maxX + 24] footprint!
            let hitsRamp = false;
            for (let ri = 0; ri < lobeRamps.length; ri++) {
                const r = lobeRamps[ri];
                const rMinX = Math.min(r.ax, r.bx) - 24;
                const rMaxX = Math.max(r.ax, r.bx) + 24;
                if (sx >= rMinX && sx <= rMaxX) { hitsRamp = true; break; }
            }
            if (hitsRamp) continue;
            const [ws, wz] = toWorld(sx, lobe.hemSign * lobe.yWall);
            if (Math.abs(ws - riverS(wz, c.rs)) < 58) continue;

            terraceStairs.push({
                cx: sx,
                wallY: lobe.hemSign * lobe.yWall,
                lowerY: lobe.hemSign * (lobe.yWall - 11.2),
                upperY: lobe.hemSign * (lobe.yWall + 1.5),
                hemSign: lobe.hemSign,
                lowerH,
                upperH,
                lowerTier: lobe.tier - 1,
                upperTier: lobe.tier,
                width: CITY_LAWS.STAIR_WIDTH,
                cutoutHalfW: 11.5
            });
        }

        // Record Scarp Band (`yLower` to `yUpper` across `[fx0, fx1]`) so no buildings ever spawn inside it
        scarpBands.push({
            x0: fx0 - 16, x1: fx1 + 16,
            y0: Math.min(yLower, yUpper), y1: Math.max(yLower, yUpper)
        });

        // Build exact portal-trimmed 3D Retaining Walls around the entire plateau lobe!
        const walls = buildTrimmedRetainingWalls(lobe, terraceRamps, terraceStairs, toWorld, c);
        for (let wi = 0; wi < walls.length; wi++) terraceWalls.push(walls[wi]);

        lobeMeta.push({ lobe, crestPoly, isCivic: lobe === civicLobe });
    }

    const segHitsWall = (ax, ay, bx, by, minClr = 0) => {
        const rX = bx - ax, rY = by - ay;
        const rLen2 = rX * rX + rY * rY || 1;
        for (let wi = 0; wi < terraceWalls.length; wi++) {
            const w = terraceWalls[wi];
            const sX = w.bx - w.ax, sY = w.by - w.ay;
            const den = rX * sY - rY * sX;
            if (Math.abs(den) > 1e-7) {
                const t = ((w.ax - ax) * sY - (w.ay - ay) * sX) / den;
                const u = ((w.ax - ax) * rY - (w.ay - ay) * rX) / den;
                if (t >= -0.02 && t <= 1.02 && u >= -0.02 && u <= 1.02) return true;
            }
            if (minClr > 0) {
                for (const [px, py] of [[w.ax, w.ay], [w.bx, w.by]]) {
                    const t = Math.max(0, Math.min(1, ((px - ax) * rX + (py - ay) * rY) / rLen2));
                    if (Math.hypot(px - (ax + t * rX), py - (ay + t * rY)) < minClr) return true;
                }
            }
        }
        return false;
    };

    // 4. Subdivide Interior of Every Tier 1 & Tier 2 Plateau!
    for (let i = 0; i < lobeMeta.length; i++) {
        const { lobe, crestPoly, isCivic } = lobeMeta[i];
        const mCrest = measurePolygon(crestPoly);

        // If this is the Civic Acropolis lobe, carve fit-first orthogonal Civic Plaza blocks FIRST!
        if (isCivic) {
            const yBase = lobe.hemSign * (lobe.yWall + CITY_LAWS.CREST_INSET_FROM_WALL);
            const yRow1 = yBase + lobe.hemSign * CITY_GRID.Y;
            const yRow2 = yRow1 + lobe.hemSign * CITY_GRID.Y;
            const cX0 = Math.round(mCrest.cx / X) * X;

            // Add clean horizontal Civic avenues clipped strictly to `crestPoly`
            for (const cyLine of [yRow1, yRow2]) {
                const ch = clipLineToPolygon(crestPoly, 0, cyLine, 1, 0);
                if (ch) G.addSegment(ch[0][0] - 2, ch[0][1], ch[1][0] + 2, ch[1][1], 14.0, { isProtected: true, style: 'street' });
            }
            // Add clean vertical Civic cross-streets every 104 m across the Acropolis!
            for (let k = -3; k <= 3; k++) {
                const vx = cX0 + k * X;
                const ch = clipLineToPolygon(crestPoly, vx, 0, 0, 1);
                if (ch) G.addSegment(ch[0][0], ch[0][1] - 2, ch[1][0], ch[1][1] + 2, 14.0, { isProtected: Math.abs(k) <= 2, style: 'street' });
            }
            continue;
        }

        // For Tier 1 lobe that has Tier 2 Acropolis lobe(s) nested inside it:
        // Subdivide the front collar band (`y = ±189 .. ±335`) + outer flanks strictly clear of ALL Tier 2 walls!
        if (lobe.tier === 1 && lobe.hemSign === civicSign && tier2Lobes.length) {
            const yCut = lobe.hemSign * (yWall2 - CITY_LAWS.WALL_OFFSET_FROM_LOWER); // ±335.0
            const frontBand = clipPolygonHalfPlane(crestPoly, 0, yCut, 0, -lobe.hemSign);
            const splitSegs = [];
            if (frontBand.length >= 3) {
                subdivideRegionRecursive(frontBand, { depth: 0, maxDepth: 5, rnd, outSegments: splitSegs });
            }
            // Compute union X-extent of ALL Tier 2 lobes on this hemisphere (+ 22 m wall clearance)
            let t2MinX = 1e9, t2MaxX = -1e9;
            for (let k = 0; k < tier2Lobes.length; k++) {
                if (tier2Lobes[k].frontSpan[0] < t2MinX) t2MinX = tier2Lobes[k].frontSpan[0];
                if (tier2Lobes[k].frontSpan[1] > t2MaxX) t2MaxX = tier2Lobes[k].frontSpan[1];
            }
            const backBand = clipPolygonHalfPlane(crestPoly, 0, yCut, 0, lobe.hemSign);
            if (backBand.length >= 3) {
                const westFlank = clipPolygonHalfPlane(backBand, t2MinX - 24, 0, -1, 0);
                const eastFlank = clipPolygonHalfPlane(backBand, t2MaxX + 24, 0, 1, 0);
                if (westFlank.length >= 3) subdivideRegionRecursive(westFlank, { depth: 0, maxDepth: 4, rnd, outSegments: splitSegs });
                if (eastFlank.length >= 3) subdivideRegionRecursive(eastFlank, { depth: 0, maxDepth: 4, rnd, outSegments: splitSegs });
            }
            // Master-planner rule enforcement: reject ANY Tier 1 split segment that enters or grazes ANY Tier 2 wall/polygon!
            for (let s = 0; s < splitSegs.length; s++) {
                const a = splitSegs[s][0], b = splitSegs[s][1];
                let hitsT2 = segHitsWall(a[0], a[1], b[0], b[1]);
                for (let k = 0; k <= 8 && !hitsT2; k++) {
                    const f = k / 8;
                    const px = a[0] + (b[0] - a[0]) * f, py = a[1] + (b[1] - a[1]) * f;
                    for (let j = 0; j < tier2Lobes.length; j++) {
                        if (pointInPolygon(px, py, tier2Lobes[j].poly)) { hitsT2 = true; break; }
                    }
                }
                if (!hitsT2) G.addSegment(a[0], a[1], b[0], b[1], 14.0, { style: 'street' });
            }
            continue;
        }

        // Pure Recursive Validated Polygon Subdivision on all other Tier 1 plateaus!
        const splitSegs = [];
        subdivideRegionRecursive(crestPoly, { depth: 0, maxDepth: 5, rnd, outSegments: splitSegs });
        for (let s = 0; s < splitSegs.length; s++) {
            const a = splitSegs[s][0], b = splitSegs[s][1];
            if (!segHitsWall(a[0], a[1], b[0], b[1])) {
                G.addSegment(a[0], a[1], b[0], b[1], 14.0, { style: 'street' });
            }
        }
    }

    // 5. Connect Tier 0 Outer Ring Parkway across river valley openings (where outside Tier 1)
    for (const sgnY of [1, -1]) {
        for (let vx = -520; vx <= 520; vx += 104) {
            const maxY = Math.sqrt(Math.max(0, outerR * outerR - vx * vx));
            if (maxY < commY + 60) continue;
            // Only add Tier 0 connector if it stays completely outside ALL Tier 1 lobes & retaining walls
            // AND obeys the River-Crossing Law (zero mid-canal junctions or longitudinal river streets!)
            const y0 = sgnY * commY;
            const y1 = sgnY * (maxY + 4);
            if (!isSegmentCanalSafe(vx, y0, vx, sgnY * maxY, toWorld, c, terraceR)) continue;
            if (segHitsWall(vx, y0, vx, y1, 14.0)) continue;
            let insideT1 = false;
            const nChk = Math.max(12, Math.ceil(Math.abs(y1 - y0) / 14));
            for (let k = 0; k <= nChk && !insideT1; k++) {
                const py = y0 + (y1 - y0) * (k / nChk);
                for (let t = 0; t < tier1Lobes.length; t++) {
                    if (pointInPolygon(vx, py, tier1Lobes[t].poly)) { insideT1 = true; break; }
                }
            }
            if (!insideT1) {
                G.addSegment(vx, y0, vx, y1, 14.0, { style: 'street' });
            }
        }
    }

    return { terraceWalls, terraceRamps, terraceStairs, scarpBands, lobeMeta };
}
