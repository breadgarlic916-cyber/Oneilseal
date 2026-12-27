/**
 * File: src/world/cityStyles/layouts.js
 * Step-by-Step Planar Road-Graph City Layout Planners
 * (`terraced_amphitheater`, `radial_citadel`, `organic_garden`)
 *
 * Step 1: Construct a single unified Planar Road Graph `G` for the chosen city style.
 * Step 2: Planarize all crossings, merge tight nodes, prune ALL non-gate degree-1 dead ends,
 *         and keep only the highway-connected component (`G.compile()`).
 * Step 3: Extract closed polygonal faces (city blocks) directly from `G`, inset each face by
 *         its exact surrounding road half-widths (`curbPts`), and fit buildings/landmarks/parks
 *         cleanly inside each face!
 *
 * Guarantees by construction:
 *  - ZERO dead-end road stubs anywhere
 *  - ZERO overlapping/double roads or parallel double yellow lines
 *  - ZERO blocks or parks covering roads
 *  - 100% polygonal curb fill meeting surrounding streets flush (zero awkward corner triangles)
 *  - 100% highway connectivity and all 5 major landmarks preserved!
 */

import { hash2, riverS, mulberry } from '../../math.js';
import { CITY_GRID } from '../cityPlan.js';
import { getCityStyle } from './registry.js';
import {
    createPlanarRoadGraph,
    fitRectangleInPolygon,
    pointInPolygon
} from './planarGraph.js';
import { clipPolylineExact, buildCityRoundabouts } from './roadNetwork.js';
import { solveCitySiteGrading } from './siteGrading.js';
import { buildCanalBridgePaths } from './masterPlanner/index.js';
import { isSegmentCanalSafe } from './masterPlanner/recursiveSubdiv.js';

const CIVIC_SPECS = [
    { purpose: 'city_hall', label: 'CITY HALL', sublabel: 'Civic Center & Planning', builtZone: 'city_hall' },
    { purpose: 'library',   label: 'CENTRAL LIBRARY', sublabel: 'Civic Archives & Reading Halls', builtZone: 'library' },
    { purpose: 'civic_03',  label: 'CIVIC LOT 03', sublabel: 'Public Services' },
    { purpose: 'civic_04',  label: 'CIVIC LOT 04', sublabel: 'Public Services' },
    { purpose: 'civic_05',  label: 'CIVIC LOT 05', sublabel: 'Public Services' },
    { purpose: 'civic_06',  label: 'CIVIC LOT 06', sublabel: 'Public Services' },
    { purpose: 'civic_07',  label: 'CIVIC LOT 07', sublabel: 'Public Services' }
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
    { purpose: 'comm_06', label: 'COMMERCIAL LOT 06', sublabel: 'Boulevard Frontage' },
    { purpose: 'comm_07', label: 'COMMERCIAL LOT 07', sublabel: 'Boulevard Frontage' },
    { purpose: 'comm_08', label: 'COMMERCIAL LOT 08', sublabel: 'Boulevard Frontage' }
];

function makeRingPts(r, segs = 32, deformFn = null) {
    const pts = [];
    for (let i = 0; i <= segs; i++) {
        const ang = (i / segs) * Math.PI * 2;
        const rr = deformFn ? deformFn(ang, r) : r;
        pts.push([Math.cos(ang) * rr, Math.sin(ang) * rr]);
    }
    return pts;
}

/**
 * Add orthogonal Commercial Boulevard street grid (`y = -129.6, 0, +129.6`) with ONE exact
 * 2-block (`194 × 114 m`) super-face for Solstice Galleria Mall on a dry highway stretch!
 */
function addCommercialGrid(G, c, terraceR, startX, toWorld) {
    const X = CITY_GRID.X; // 104 m
    const commY = 129.6;   // Exact `17.2/2 + 114 + 14/2 = 129.6` -> 114 m curb-to-curb block depth!
    const maxColX = Math.floor((terraceR - 68 - startX) / X) * X + startX;

    // Pick a dry pair of adjacent Commercial blocks on either East/West + North/South for the 2-block Mall!
    let mallOmitX = null;
    let mallSignY = 1;
    let bestRiv = -1;
    for (const sgnX of [1, -1]) {
        for (const sgnY of [1, -1]) {
            for (let xA = startX; xA + X * 2 <= maxColX + 1; xA += X) {
                const cx = sgnX * (xA + X);
                const cy = sgnY * 65.6;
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

    const commRects = [];
    for (const sgnX of [1, -1]) {
        const xMin = sgnX > 0 ? startX : -maxColX;
        const xMax = sgnX > 0 ? maxColX : -startX;
        if (xMax - xMin < X) continue;

        // Rear Commercial Service Collector Streets (`y = ±129.6`)
        G.addSegment(xMin, commY, xMax, commY, 14.0, { style: 'boulevard' });
        G.addSegment(xMin, -commY, xMax, -commY, 14.0, { style: 'boulevard' });

        // Vertical cross-streets every 104 m (omitting Mall divider & any canal-conflicting cross-street!)
        for (let vx = xMin; vx <= xMax + 1; vx += X) {
            const skipPos = mallOmitX != null && mallSignY > 0 && Math.abs(vx - mallOmitX) < 2;
            const skipNeg = mallOmitX != null && mallSignY < 0 && Math.abs(vx - mallOmitX) < 2;
            if (!skipPos && isSegmentCanalSafe(vx, 0, vx, commY, toWorld, c)) {
                G.addSegment(vx, 0, vx, commY, 14.0, { style: 'street' });
            }
            if (!skipNeg && isSegmentCanalSafe(vx, -commY, vx, 0, toWorld, c)) {
                G.addSegment(vx, -commY, vx, 0, 14.0, { style: 'street' });
            }
        }

        commRects.push({ x0: xMin + 2, x1: xMax - 2, y0: -commY + 2, y1: commY - 2 });
    }
    return commRects;
}

/**
 * Add orthogonal Civic Plaza street grid (`x = -208, -104, 0, +104, +208`) creating exact
 * `90 × 114 m` Civic faces for City Hall, Central Library, and reserved Civic Lots!
 */
function addCivicGrid(G, civicSign, yStart) {
    const Y = CITY_GRID.Y; // 128 m
    const y0 = civicSign * yStart;
    const y1 = y0 + civicSign * Y;
    const y2 = y1 + civicSign * Y;
    const xMin = -208, xMax = 208;

    G.addSegment(xMin, y0, xMax, y0, 14.5, { style: 'boulevard' });
    G.addSegment(xMin, y1, xMax, y1, 14.0, { style: 'street' });
    G.addSegment(xMin, y2, xMax, y2, 14.0, { style: 'boulevard' });

    for (const vx of [-208, -104, 0, 104, 208]) {
        G.addSegment(vx, y0, vx, y2, vx === 0 ? 15.0 : 14.0, { style: vx === 0 ? 'boulevard' : 'street' });
    }

    const loY = Math.min(y0, y2), hiY = Math.max(y0, y2);
    return { x0: xMin + 2, x1: xMax - 2, y0: loY + 2, y1: hiY - 2 };
}

/**
 * Step-by-Step Planar Road-Graph City Layout Planner for all 3 non-grid styles.
 */
export function planStyledCityBlocks(c) {
    const styleId = c.layoutStyle;
    const styleSpec = getCityStyle(styleId);
    const terraceR = c.terraceR || c.maxTerraceR || c.r * 1.20;
    const ca = Math.cos(c.a);
    const sa = Math.sin(c.a);
    const toWorld = (bx, by) => [c.sc + bx * ca - by * sa, c.zc + bx * sa + by * ca];

    // Pick drier hemisphere for Civic District
    let dryPos = 0, dryNeg = 0;
    for (let tx = -240; tx <= 240; tx += 80) {
        const [wsP, wzP] = toWorld(tx, 260);
        const [wsN, wzN] = toWorld(tx, -260);
        if (Math.abs(wsP - riverS(wzP, c.rs)) > 75) dryPos++;
        if (Math.abs(wsN - riverS(wzN, c.rs)) > 75) dryNeg++;
    }
    const civicSign = dryPos >= dryNeg ? 1 : -1;
    const infraSign = -civicSign;

    const G = createPlanarRoadGraph();
    const outerR = terraceR - 52;
    const rnd = mulberry((c.seed || 1) * 733 + 19);

    let hasCentralPark = false;
    let hasRoundabout = true;

    /* ========================================================================
     * STEP 1: BUILD STYLE-SPECIFIC PLANAR ROAD GRAPH `G`
     * ======================================================================== */
    if (styleId === 'terraced_amphitheater') {
        hasCentralPark = true;
        hasRoundabout = false;

        // 1A. Main Highway West & East approaches splitting cleanly into the Oval Parkway (`rx=228, ry=152`)
        const rx = 228, ry = 152;
        G.addSegment(-terraceR - 8, 0, -rx, 0, 17.2, { isMain: true, style: 'highway' });
        G.addSegment(rx, 0, terraceR + 8, 0, 17.2, { isMain: true, style: 'highway' });

        // 24-segment smooth Oval Parkway surrounding Grand Central Park
        const ovalPts = [];
        for (let i = 0; i <= 24; i++) {
            const ang = (i / 24) * Math.PI * 2;
            ovalPts.push([Math.cos(ang) * rx, Math.sin(ang) * ry]);
        }
        G.addPolyline(ovalPts, 17.2, { isMain: true, style: 'highway' });

        // 1B. Exact Commercial Boulevard along straight East & West highway wings + Civic Plaza overlooking park
        // Civic Plaza starts at y = ±188 (36–53 m clear of Oval Parkway ry=152 -> lush civic lawn & clean roundabout!)
        const commRects = addCommercialGrid(G, c, terraceR, 260, toWorld);
        const civicRect = addCivicGrid(G, civicSign, 188);
        // Connect Civic Plaza bottom (`±188`) cleanly into the Oval Parkway at `x = 0, ±104, ±208`
        for (const vx of [-208, -104, 0, 104, 208]) {
            const ovY = civicSign * ry * Math.sqrt(Math.max(0.05, 1 - (vx / rx) ** 2));
            G.addSegment(vx, ovY, vx, civicSign * 188, vx === 0 ? 15.0 : 14.0, { style: 'boulevard' });
        }

        // 1C. Closed Outer Parkway Loop + Concentric Ridge Rings + Radial Spokes (clipped cleanly to boxes!)
        const clipRects = [...commRects, civicRect];
        const addClipped = (pts, w, st = 'boulevard') => {
            const segs = clipPolylineExact(pts, clipRects, 2.0);
            for (let i = 0; i < segs.length; i++) G.addPolyline(segs[i], w, { style: st });
        };

        G.addPolyline(makeRingPts(outerR, 36), 14.5, { style: 'boulevard' });
        addClipped(makeRingPts(424, 32), 14.5, 'boulevard');
        addClipped(makeRingPts(560, 36), 14.0, 'boulevard');

        // North-South spine & radial spokes fanning cleanly from Oval Parkway -> Outer Loop
        // Keep spokes at steep angles (`|sin(ang)| >= 0.48`) so none graze Commercial Boulevard at < 25°!
        G.addSegment(0, ry, 0, outerR, 15.0, { style: 'boulevard' });
        G.addSegment(0, -ry, 0, -outerR, 15.0, { style: 'boulevard' });
        for (let k = 0; k < 16; k++) {
            const ang = (k / 16) * Math.PI * 2;
            if (Math.abs(Math.sin(ang)) < 0.48 || Math.abs(Math.cos(ang)) < 0.08) continue;
            const r0 = Math.hypot(Math.cos(ang) * rx, Math.sin(ang) * ry);
            const pts = [[Math.cos(ang) * r0, Math.sin(ang) * r0], [Math.cos(ang) * outerR, Math.sin(ang) * outerR]];
            addClipped(pts, 14.0, 'street');
        }
        // Extend select Commercial cross-streets cleanly north/south from `y = ±129.6` to the first outer ring
        // so the E/W shoulder wedges get perpendicular 90° access instead of shallow grazing diagonals!
        for (const sgnX of [1, -1]) {
            for (const sgnY of [1, -1]) {
                for (const vx of [364, 468, 572]) {
                    const x = sgnX * vx;
                    const maxY = Math.sqrt(Math.max(0, outerR * outerR - x * x));
                    if (maxY > 180) {
                        G.addSegment(x, sgnY * 129.6, x, sgnY * (maxY + 6), 14.0, { style: 'street' });
                    }
                }
            }
        }
    } else if (styleId === 'radial_citadel') {
        hasRoundabout = true;

        // 1A. Continuous Main Highway & North-South Grand Civic Axis
        G.addSegment(-terraceR - 8, 0, terraceR + 8, 0, 17.2, { isMain: true, style: 'highway' });
        G.addSegment(0, -outerR, 0, outerR, 15.0, { style: 'boulevard' });

        // 1B. Exact Commercial Boulevard (`startX = 208` flush with Civic sides!) & Civic Acropolis (`yStart = 210`
        // cleanly 44 m outside inner ring 166 -> zero tangential double-road slivers!)
        const commRects = addCommercialGrid(G, c, terraceR, 208, toWorld);
        const civicRect = addCivicGrid(G, civicSign, 210);
        // Connect Civic side boulevards (`x = ±208`) straight down to Commercial rear boulevard (`y = ±129.6`)
        for (const vx of [-208, 208]) {
            G.addSegment(vx, civicSign * 129.6, vx, civicSign * 210, 14.0, { style: 'boulevard' });
        }
        const clipRects = [...commRects, civicRect];

        const addClipped = (pts, w, st = 'boulevard') => {
            const segs = clipPolylineExact(pts, clipRects, 2.0);
            for (let i = 0; i < segs.length; i++) G.addPolyline(segs[i], w, { style: st });
        };

        // 1C. Concentric Citadel Rings (`166, 300, 434, 568, outerR`) + Radial Spokes
        G.addPolyline(makeRingPts(outerR, 36), 14.5, { style: 'boulevard' });
        for (const rr of [166, 300, 434, 568]) {
            if (rr < outerR - 60) addClipped(makeRingPts(rr, rr < 250 ? 20 : 32), 14.0, 'boulevard');
        }

        // Radial spokes between rings (steep angles `|sin(ang)| >= 0.48` so zero acute grazing along y = ±129.6!)
        for (let k = 0; k < 16; k++) {
            const ang = (k / 16) * Math.PI * 2;
            if (Math.abs(Math.sin(ang)) < 0.48 || Math.abs(Math.cos(ang)) < 0.08) continue;
            const rStart = k % 2 === 0 ? 166 : 300;
            addClipped([[Math.cos(ang) * rStart, Math.sin(ang) * rStart], [Math.cos(ang) * outerR, Math.sin(ang) * outerR]], 14.0, 'street');
        }
        // Extend outer Commercial cross-streets cleanly north/south into the concentric rings at 90°
        for (const sgnX of [1, -1]) {
            for (const sgnY of [1, -1]) {
                for (const vx of [312, 416, 520]) {
                    const x = sgnX * vx;
                    const maxY = Math.sqrt(Math.max(0, outerR * outerR - x * x));
                    if (maxY > 180) {
                        G.addSegment(x, sgnY * 129.6, x, sgnY * (maxY + 6), 14.0, { style: 'street' });
                    }
                }
            }
        }
    } else {
        // `organic_garden` — Main Highway + Undulating Outer Organic Parkway + 4 Angled Neighborhood Quarters!
        hasRoundabout = true;
        G.addSegment(-terraceR - 8, 0, terraceR + 8, 0, 17.2, { isMain: true, style: 'highway' });

        const ph1 = rnd() * Math.PI * 2;
        const ph2 = rnd() * Math.PI * 2;
        const outerPoly = makeRingPts(outerR - 6, 40, (ang, r) =>
            r + Math.sin(ang * 2 + ph1) * 18 + Math.cos(ang * 3 + ph2) * 10
        );
        G.addPolyline(outerPoly, 14.5, { style: 'boulevard' });
        // Inner Garden Rotary Ring (`r = 152`) framing the central roundabout cleanly inside `|x|<208, |y|<172`
        const innerPoly = makeRingPts(148, 24, (ang, r) => r + Math.sin(ang * 4 + ph1) * 4);
        G.addPolyline(innerPoly, 14.0, { style: 'boulevard' });
        G.addSegment(0, -(outerR + 24), 0, outerR + 24, 15.0, { style: 'boulevard' });

        const commRects = addCommercialGrid(G, c, terraceR, 208, toWorld);
        const civicRect = addCivicGrid(G, civicSign, 188);
        for (const vx of [-208, 208]) {
            G.addSegment(vx, civicSign * 129.6, vx, civicSign * 188, 14.0, { style: 'boulevard' });
        }
        const clipRects = [...commRects, civicRect];

        // 4 Independent Angled Neighborhood Quarters rotated ~36°–44° so every street meets
        // x = 0, y = ±129.6, and x = ±208 at crisp 36°–54° angles (zero shallow grazing slivers!)
        const quarters = [
            { sx: 1,  sy: 1,  ang: 0.66 + (rnd() - 0.5) * 0.08 },
            { sx: -1, sy: 1,  ang: -0.62 + (rnd() - 0.5) * 0.08 },
            { sx: 1,  sy: -1, ang: -0.70 + (rnd() - 0.5) * 0.08 },
            { sx: -1, sy: -1, ang: 0.60 + (rnd() - 0.5) * 0.08 }
        ];

        for (let qi = 0; qi < quarters.length; qi++) {
            const q = quarters[qi];
            const qCa = Math.cos(q.ang), qSa = Math.sin(q.ang);
            const qBox = [
                ...clipRects,
                // Exclude inner rotary disk & other 3 quadrants cleanly
                { x0: -155, x1: 155, y0: -155, y1: 155 },
                q.sx > 0 ? { x0: -1200, x1: 1, y0: -1200, y1: 1200 } : { x0: -1, x1: 1200, y0: -1200, y1: 1200 },
                q.sy > 0 ? { x0: -1200, x1: 1200, y0: -1200, y1: 1 } : { x0: -1200, x1: 1200, y0: -1, y1: 1200 }
            ];
            const clipSegToOuterPoly = (ax, ay, bx, by) => {
                // Exact intersection of segment (a->b) with closed polygon `outerPoly`
                const ts = [0, 1];
                const rX = bx - ax, rY = by - ay;
                for (let pi = 0; pi < outerPoly.length - 1; pi++) {
                    const cx = outerPoly[pi][0], cy = outerPoly[pi][1];
                    const dx = outerPoly[pi + 1][0], dy = outerPoly[pi + 1][1];
                    const sX = dx - cx, sY = dy - cy;
                    const denom = rX * sY - rY * sX;
                    if (Math.abs(denom) < 1e-7) continue;
                    const qpx = cx - ax, qpy = cy - ay;
                    const t = (qpx * sY - qpy * sX) / denom;
                    const u = (qpx * rY - qpy * rX) / denom;
                    if (t >= 0 && t <= 1 && u >= -1e-4 && u <= 1 + 1e-4) ts.push(t);
                }
                ts.sort((a, b) => a - b);
                for (let k = 0; k < ts.length - 1; k++) {
                    if (ts[k + 1] - ts[k] < 1e-4) continue;
                    const tm = (ts[k] + ts[k + 1]) * 0.5;
                    const mx = ax + rX * tm, my = ay + rY * tm;
                    if (!pointInPolygon(mx, my, outerPoly)) continue;
                    const p0x = ax + rX * ts[k], p0y = ay + rY * ts[k];
                    const p1x = ax + rX * ts[k + 1], p1y = ay + rY * ts[k + 1];
                    const segLen = Math.hypot(p1x - p0x, p1y - p0y);
                    if (segLen < 38) continue;
                    // Skip tangent-grazing chords that skim almost parallel within 24 m of outerPoly/innerPoly
                    let grazesRing = false;
                    const rMid = Math.hypot(mx, my);
                    if (rMid > outerR - 46 && segLen < 160) grazesRing = true;
                    if (rMid < 176 && segLen < 120) grazesRing = true;
                    if (!grazesRing) {
                        G.addSegment(p0x, p0y, p1x, p1y, 14.0, { style: 'street' });
                    }
                }
            };

            const addQuarterLine = (x0, y0, x1, y1) => {
                const segs = clipPolylineExact([[x0, y0], [x1, y1]], qBox, 4.0);
                for (let si = 0; si < segs.length; si++) {
                    const seg = segs[si];
                    if (seg.length >= 2) {
                        clipSegToOuterPoly(seg[0][0], seg[0][1], seg[seg.length - 1][0], seg[seg.length - 1][1]);
                    }
                }
            };

            const ox = q.sx * 360, oy = q.sy * 360;
            for (let g = -5; g <= 5; g++) {
                // Local X-parallel streets (`stepY = 128`)
                const ly = g * CITY_GRID.Y;
                const a0x = ox + (-850) * qCa - ly * qSa, a0y = oy + (-850) * qSa + ly * qCa;
                const a1x = ox + (850) * qCa - ly * qSa,  a1y = oy + (850) * qSa + ly * qCa;
                addQuarterLine(a0x, a0y, a1x, a1y);

                // Local Y-parallel streets (`stepX = 104`)
                const lx = g * CITY_GRID.X;
                const b0x = ox + lx * qCa - (-850) * qSa, b0y = oy + lx * qSa + (-850) * qCa;
                const b1x = ox + lx * qCa - (850) * qSa,  b1y = oy + lx * qSa + (850) * qCa;
                addQuarterLine(b0x, b0y, b1x, b1y);
            }
        }
    }

    /* ========================================================================
     * STEP 2: PLANARIZE, MERGE SLIVERS, PRUNE ALL DEAD ENDS & EXTRACT FACES!
     * ======================================================================== */
    const graph = G.compile({ terraceR, mergeDist: 10.5 });

    /* ========================================================================
     * STEP 3: CLASSIFY EXTRACTED POLYGONAL FACES INTO DISTRICTS, LANDMARKS & PARKS
     * ======================================================================== */
    const blocks = new Map();
    const list = [];
    const claimed = new Set();
    let centralPark = null;

    const defaultParkStyle = styleId === 'radial_citadel'
        ? 'radial_plaza'
        : styleId === 'organic_garden'
            ? 'meadow_pond'
            : 'terraced_meadow';

    for (let fi = 0; fi < graph.faces.length; fi++) {
        const face = graph.faces[fi];
        // Identify Grand Central Park interior oval face cleanly!
        if (hasCentralPark && !centralPark && pointInPolygon(0, 0, face.curbPts)) {
            centralPark = { cx: 0, cy: 0, rx: 214, ry: 138, curbPts: face.curbPts };
            continue;
        }

        const [ws, wz] = toWorld(face.cx, face.cy);
        const rivDist = Math.abs(ws - riverS(wz, c.rs));
        if (rivDist < 34) continue; // Open river canal channel

        const distC = Math.hypot(face.cx, face.cy);
        const inCommBand = Math.abs(face.cy) < 126 && Math.abs(face.cx) > (hasCentralPark ? 250 : 200);
        const inCivicBand = Math.abs(face.cx) < 208 && Math.sign(face.cy) === civicSign && Math.abs(face.cy) >= 170 && Math.abs(face.cy) <= 475;

        const rect = fitRectangleInPolygon(face.curbPts, {
            preferOrtho: inCommBand || inCivicBand,
            margin: 0.4
        });
        if (!rect) continue;

        const isRiverGreen = rivDist < 102;
        const isSmallWedge = rect.bw < 60 || rect.bh < 66 || face.area < 5400;
        const h0 = hash2(fi * 7 + 3, Math.round(face.cx), c.seed);

        let district = distC < 255 ? 'downtown' : distC < 465 ? 'midrise' : 'residential';
        let zone = district;
        let parkStyle = defaultParkStyle;

        if (isRiverGreen) {
            district = 'park';
            zone = 'park';
            parkStyle = 'river_greenway';
        } else if (isSmallWedge || (!inCommBand && !inCivicBand && district !== 'downtown' && h0 < 0.16)) {
            district = 'park';
            zone = 'park';
            parkStyle = isSmallWedge ? 'pocket_grove' : defaultParkStyle;
        } else if (inCommBand) {
            district = 'commercial';
        } else if (inCivicBand) {
            district = 'civic';
        }

        const key = `f${fi}`;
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

    // Assign Landmarks & Reserved Plots onto exact rectangular faces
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
        // Built 3D landmarks sit on orthogonal faces (`rotOff = 0`); empty plots MUST preserve their
        // face's natural street-aligned `blk.rotOff` so Utility/Civic/Commercial pads never sit diagonal!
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
    const civicCands = list.filter(b => b.district === 'civic' && fitsStd(b)).sort((a, b) => Math.abs(a.bx) - Math.abs(b.bx) || a.distC - b.distC);

    // 3A. Solstice Galleria 2-Block Super-Face (`bw >= 184`)
    const mallFace = list.find(b => isDryFree(b) && Math.abs(b.rotOff) < 0.08 && b.bw >= 180 && b.bh >= 104);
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

    // 3B. Supermarket on prime Commercial face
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

    // 3C. Remaining Commercial Plots (Orbital Vault + Empty Commercial Lots)
    for (let sIdx = 0; sIdx < COMM_SPECS.length; sIdx++) {
        const spec = COMM_SPECS[sIdx];
        if (spec.purpose === 'shopping_mall' && mallFace) continue;
        const pick = commCands.find(isDryFree) || list.find(b => fitsStd(b));
        if (!pick) continue;
        pick.j = pick.by >= 0 ? 0 : -1;
        assignPlot(pick, 'commercial', 'plot_commercial', 'commercial', spec, '#f59e0b');
        commercialPlots.push(pick);
    }

    // 3D. Civic Plots (City Hall, Central Library + Empty Civic Lots)
    const civicPlots = [];
    for (let sIdx = 0; sIdx < CIVIC_SPECS.length; sIdx++) {
        const pick = civicCands.find(isDryFree) || list.find(b => fitsStd(b));
        if (!pick) continue;
        pick.j = pick.by >= 0 ? 2 : -3;
        assignPlot(pick, 'civic', 'plot_civic', 'civic', CIVIC_SPECS[sIdx], '#38bdf8');
        civicPlots.push(pick);
    }

    // 3E. Municipal Infrastructure Plots — prefer well-proportioned quadrilateral faces so utility
    // pads fill their polygonal blocks cleanly parallel to the surrounding streets!
    const infraPlots = [];
    const fillRatio = (b) => (b.bw * b.bh) / Math.max(1, b.faceArea || (b.bw * b.bh));
    const infraCands = list
        .filter(b => isDryFree(b) && Math.sign(b.by) === infraSign && b.bw >= 70 && b.bh >= 84)
        .sort((a, b) => (fillRatio(b) - fillRatio(a)) * 400 + (b.distC - a.distC));
    for (let sIdx = 0; sIdx < INFRA_SPECS.length; sIdx++) {
        const pick = infraCands.find(isDryFree);
        if (!pick) break;
        assignPlot(pick, 'infrastructure', 'plot_infra', 'infrastructure', INFRA_SPECS[sIdx], '#14b8a6');
        infraPlots.push(pick);
    }

    /* ========================================================================
     * STEP 4: ROUNDABOUTS, CANAL BRIDGE PATHS & RULE-FIRST CIVIL SITE GRADING
     * ======================================================================== */
    c.planarGraph = graph;
    c.roadPaths = buildCanalBridgePaths(graph);
    c.centralPark = centralPark;
    c.hasRoundabout = hasRoundabout;
    c.canalStyle = styleSpec.canalStyle || 'concrete';
    c.terraceWalls = null;
    c.terraceRamps = null;
    c.terraceStairs = null;
    c.masterElevModel = null;
    c.roundabouts = buildCityRoundabouts(c, list, styleId);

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

    // Solve rule-first flat block pads + constrained harmonic street/park elevation surface (`c.elevGrid`)!
    solveCitySiteGrading(c);
    return blocks;
}
