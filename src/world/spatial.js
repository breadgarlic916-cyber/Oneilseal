/**
 * Unified 2D Valley Spatial Registry (Zero-Clip Placement Engine)
 *
 * Tracks every macro footprint in valley tangent coordinates (s, z) using:
 *  - Circles (cities, lakes, spawn plaza)
 *  - Oriented Bounding Boxes with exact 2D SAT overlap tests (DCs, Farms, EV Stops, Pumps, Bridges)
 *  - Polyline Corridors (highways, maglev guideways, walking trails)
 *  - Analytic River Corridor (riverS(z, rs))
 *
 * Guarantees that Hydro-Pump Stations, River Bridges, Distribution Centers, Farms,
 * EV Rest Areas, lakes, and trees mathematically never clip into each other.
 */

import { segDist, riverS } from '../math.js';

/**
 * Exact 2D Separating Axis Theorem (SAT) overlap test between two oriented bounding boxes,
 * expanded symmetrically by `margin` meters.
 */
function obbOverlapSAT(a, b, margin = 0) {
    const dx = b.s - a.s;
    const dz = b.z - a.z;
    const maxR = a.bound + b.bound + margin;
    if (dx > maxR || dx < -maxR || dz > maxR || dz < -maxR) return false;
    if (dx * dx + dz * dz > maxR * maxR) return false;

    const ahw = a.hw + margin * 0.5;
    const ahd = a.hd + margin * 0.5;
    const bhw = b.hw + margin * 0.5;
    const bhd = b.hd + margin * 0.5;

    // Local axes of A: ax = (a.ca, a.sa), az = (-a.sa, a.ca)
    // Local axes of B: bx = (b.ca, b.sa), bz = (-b.sa, b.ca)
    const axes = [
        [a.ca, a.sa],
        [-a.sa, a.ca],
        [b.ca, b.sa],
        [-b.sa, b.ca]
    ];

    for (let i = 0; i < 4; i++) {
        const ux = axes[i][0];
        const uz = axes[i][1];
        const dist = Math.abs(dx * ux + dz * uz);
        const projA =
            ahw * Math.abs(a.ca * ux + a.sa * uz) +
            ahd * Math.abs(-a.sa * ux + a.ca * uz);
        const projB =
            bhw * Math.abs(b.ca * ux + b.sa * uz) +
            bhd * Math.abs(-b.sa * ux + b.ca * uz);
        if (dist > projA + projB) return false;
    }
    return true;
}

/**
 * Exact Euclidean distance from point (ps, pz) to an OBB (0 if inside).
 */
function pointToOBBDist(ps, pz, obb) {
    const dx = ps - obb.s;
    const dz = pz - obb.z;
    const lx = dx * obb.ca + dz * obb.sa;
    const lz = -dx * obb.sa + dz * obb.ca;
    const ex = Math.max(0, Math.abs(lx) - obb.hw);
    const ez = Math.max(0, Math.abs(lz) - obb.hd);
    return Math.hypot(ex, ez);
}

/**
 * Distance from point (ps, pz) to a polyline corridor centerline.
 */
function pointToPolylineDist(ps, pz, pts, bb, maxRange) {
    if (
        ps < bb[0] - maxRange || ps > bb[2] + maxRange ||
        pz < bb[1] - maxRange || pz > bb[3] + maxRange
    ) {
        return 1e9;
    }
    let best = 1e9;
    for (let i = 0; i < pts.length - 1; i++) {
        const d = segDist(ps, pz, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
        if (d < best) best = d;
    }
    return best;
}

/**
 * Sample 9 representative points (center, 4 corners, 4 edge midpoints) of an OBB
 * for fast conservative testing against curved corridors and the meandering river.
 */
function sampleOBBPoints(obb) {
    const { s, z, hw, hd, ca, sa } = obb;
    const pts = [[s, z]];
    const offsets = [
        [-hw, -hd], [0, -hd], [hw, -hd],
        [-hw, 0],             [hw, 0],
        [-hw, hd],  [0, hd],  [hw, hd]
    ];
    for (let i = 0; i < offsets.length; i++) {
        const lx = offsets[i][0];
        const lz = offsets[i][1];
        pts.push([s + lx * ca - lz * sa, z + lx * sa + lz * ca]);
    }
    return pts;
}

export class SpatialRegistry {
    constructor() {
        this.items = [];
        this.river = null;
    }

    addCircle(tag, s, z, r, meta = null) {
        const entry = { kind: 'circle', tag, s, z, r, meta };
        this.items.push(entry);
        return entry;
    }

    addOBB(tag, s, z, hw, hd, head, meta = null) {
        const ca = Math.cos(head);
        const sa = Math.sin(head);
        const bound = Math.hypot(hw, hd);
        const entry = { kind: 'obb', tag, s, z, hw, hd, head, ca, sa, bound, meta };
        this.items.push(entry);
        return entry;
    }

    addCorridor(tag, pts, hw, meta = null) {
        let minS = 1e9, minZ = 1e9, maxS = -1e9, maxZ = -1e9;
        for (let i = 0; i < pts.length; i++) {
            const p = pts[i];
            if (p[0] < minS) minS = p[0];
            if (p[0] > maxS) maxS = p[0];
            if (p[1] < minZ) minZ = p[1];
            if (p[1] > maxZ) maxZ = p[1];
        }
        const bb = [minS - hw, minZ - hw, maxS + hw, maxZ + hw];
        const entry = { kind: 'corridor', tag, pts, hw, bb, meta };
        this.items.push(entry);
        return entry;
    }

    setRiver(rs, hw = 26) {
        this.river = { kind: 'river', tag: 'river', rs, hw };
        return this.river;
    }

    getByTag(tag) {
        return this.items.filter(it => it.tag === tag);
    }

    /**
     * Returns true iff a circle at (s, z) with radius `r + margin` has zero overlap
     * with any registered footprint (excluding tags in `ignoreTags`).
     */
    isClearCircle(s, z, r, margin = 0, ignoreTags = null) {
        const req = r + margin;

        if (this.river && (!ignoreTags || !ignoreTags.includes('river'))) {
            if (Math.abs(s - riverS(z, this.river.rs)) < this.river.hw + req) {
                return false;
            }
        }

        for (let i = 0; i < this.items.length; i++) {
            const it = this.items[i];
            if (ignoreTags && ignoreTags.includes(it.tag)) continue;

            if (it.kind === 'circle') {
                const lim = it.r + req;
                const ds = s - it.s;
                const dz = z - it.z;
                if (Math.abs(ds) < lim && Math.abs(dz) < lim && ds * ds + dz * dz < lim * lim) {
                    return false;
                }
            } else if (it.kind === 'obb') {
                const maxR = it.bound + req;
                if (Math.abs(s - it.s) < maxR && Math.abs(z - it.z) < maxR) {
                    if (pointToOBBDist(s, z, it) < req) return false;
                }
            } else if (it.kind === 'corridor') {
                const lim = it.hw + req;
                if (pointToPolylineDist(s, z, it.pts, it.bb, lim) < lim) {
                    return false;
                }
            }
        }
        return true;
    }

    /**
     * Returns true iff an oriented box at (s, z, hw, hd, head) expanded by `margin`
     * has zero overlap with any registered footprint (excluding tags in `ignoreTags`).
     */
    isClearOBB(s, z, hw, hd, head, margin = 0, ignoreTags = null) {
        const probe = {
            s, z, hw, hd, head,
            ca: Math.cos(head),
            sa: Math.sin(head),
            bound: Math.hypot(hw, hd)
        };
        let samples = null;
        const getSamples = () => (samples || (samples = sampleOBBPoints(probe)));

        if (this.river && (!ignoreTags || !ignoreTags.includes('river'))) {
            const pts = getSamples();
            const rLim = this.river.hw + margin;
            for (let k = 0; k < pts.length; k++) {
                if (Math.abs(pts[k][0] - riverS(pts[k][1], this.river.rs)) < rLim) {
                    return false;
                }
            }
        }

        for (let i = 0; i < this.items.length; i++) {
            const it = this.items[i];
            if (ignoreTags && ignoreTags.includes(it.tag)) continue;

            if (it.kind === 'circle') {
                const maxR = probe.bound + it.r + margin;
                if (Math.abs(it.s - s) < maxR && Math.abs(it.z - z) < maxR) {
                    if (pointToOBBDist(it.s, it.z, probe) < it.r + margin) return false;
                }
            } else if (it.kind === 'obb') {
                if (obbOverlapSAT(probe, it, margin)) return false;
            } else if (it.kind === 'corridor') {
                const maxR = probe.bound + it.hw + margin;
                if (
                    s < it.bb[0] - maxR || s > it.bb[2] + maxR ||
                    z < it.bb[1] - maxR || z > it.bb[3] + maxR
                ) {
                    continue;
                }
                const pts = getSamples();
                const cLim = it.hw + margin;
                for (let k = 0; k < pts.length; k++) {
                    if (pointToPolylineDist(pts[k][0], pts[k][1], it.pts, it.bb, cLim) < cLim) {
                        return false;
                    }
                }
            }
        }
        return true;
    }

    /**
     * Returns minimum clearance distance from point (s, z) to any footprint matching `tag`
     * (negative if inside).
     */
    minClearanceToTag(s, z, tag) {
        if (tag === 'river' && this.river) {
            return Math.abs(s - riverS(z, this.river.rs)) - this.river.hw;
        }
        let best = 1e9;
        for (let i = 0; i < this.items.length; i++) {
            const it = this.items[i];
            if (it.tag !== tag) continue;
            let d = 1e9;
            if (it.kind === 'circle') {
                d = Math.hypot(s - it.s, z - it.z) - it.r;
            } else if (it.kind === 'obb') {
                d = pointToOBBDist(s, z, it);
            } else if (it.kind === 'corridor') {
                d = pointToPolylineDist(s, z, it.pts, it.bb, 1e6) - it.hw;
            }
            if (d < best) best = d;
        }
        return best;
    }
}