/**
 * File: src/world/macro/greenwayTrail.js
 * Distance-Streamed 3D Builder for the Continuous 32 km Linear Greenway Park & Trail
 *
 * Builds per-chunk (`2 km` segments) walkable 1:1 infrastructure matching Concept Lab Modules 3 & 5:
 *  - Dual-corridor linear park: 4.4 m Limestone Pedestrian Promenade + 2.8 m Tree Median +
 *    4.4 m Bike / Hover-Cruiser Ribbon smoothly following `renderedTerrainH`
 *  - Signature Cedar & Steel Arch River-Crossing Bridges with walkable collision decks
 *  - Automatic Dual-Side 3-Layer Natural Screening (sculpted earth berms + staggered broadleaf
 *    & evergreen tree belts) wherever the trail approaches cylinder windows OR close city edges
 *  - Warm trailside lanterns & periodic Timber Greenway Rest Pavilions
 */

import * as THREE from 'three';
import { CONFIG } from '../../config.js';
import { riverS, mulberry, sstep, segDist } from '../../math.js';
import { DATUM, renderedTerrainH } from '../terrain.js';
import { getCityAssets, placeAt, positionOnCylinder, mkInst, mkLamps, addTrees } from '../assets.js';
import { createParkChargerGroup, getParkChargerSharedAssets } from '../cityBlocks/parkChargers.js';
import { buildTrailheadPlaza } from '../spawnPlaza.js';

const BRIDGE_APPROACH_LEN = 36.0;
const BRIDGE_LIFT = 2.10; // Smoothly rises +2.10 m above valley floor (+5.10 m abs -> ~6 m over river!)

function getBridgeArchBoost(chunk, s, z) {
    const list = (chunk.approachBridges && chunk.approachBridges.length) ? chunk.approachBridges : chunk.bridges;
    if (!list || !list.length) return 0;
    let best = 0;
    for (let i = 0; i < list.length; i++) {
        const br = list[i];
        const dx = s - br.s;
        const dz = z - br.z;
        const cs = Math.cos(br.head);
        const sn = Math.sin(br.head);
        const uAlong = Math.abs(dx * cs + dz * sn);
        const uCross = Math.abs(-dx * sn + dz * cs);
        const halfSpan = br.spanLen * 0.5;
        const halfTotal = halfSpan + BRIDGE_APPROACH_LEN;
        if (uAlong < halfTotal && uCross < 22.0) {
            const lift = 1 - sstep(halfSpan, halfTotal, uAlong);
            const hBoost = lift * BRIDGE_LIFT;
            if (hBoost > best) best = hBoost;
        }
    }
    return best;
}

function buildTrackRibbon(grp, thv, pts, lat0, lat1, mat, vScale, hFn, yOffFn = 0.16) {
    const R = CONFIG.RADIUS;
    const P = [];
    const Nm = [];
    const UV = [];
    const IDX = [];
    let cum = 0;

    for (let i = 0; i < pts.length; i++) {
        const cur = pts[i];
        const prev = pts[Math.max(0, i - 1)];
        const next = pts[Math.min(pts.length - 1, i + 1)];
        const ds = next.s - prev.s;
        const dz = next.z - prev.z;
        const len = Math.hypot(ds, dz) || 1;
        // Perpendicular unit normal in (s, z) plane (`+lat` points East-ish when heading +Z)
        const nx = dz / len;
        const nz = -ds / len;
        if (i > 0) cum += Math.hypot(cur.s - pts[i - 1].s, cur.z - pts[i - 1].z);

        const s0 = cur.s + nx * lat0, z0 = cur.z + nz * lat0;
        const s1 = cur.s + nx * lat1, z1 = cur.z + nz * lat1;
        const hSec = Math.max(hFn(s0, z0), hFn(cur.s, cur.z), hFn(s1, z1));
        const yOff = typeof yOffFn === 'function' ? yOffFn(cur, s0, z0, s1, z1) : yOffFn;
        const rr = R - (hSec + yOff);

        const th0 = thv + s0 / R;
        const th1 = thv + s1 / R;
        P.push(Math.sin(th0) * rr, -Math.cos(th0) * rr, z0);
        P.push(Math.sin(th1) * rr, -Math.cos(th1) * rr, z1);
        Nm.push(-Math.sin(th0), Math.cos(th0), 0);
        Nm.push(-Math.sin(th1), Math.cos(th1), 0);
        UV.push(0, cum / vScale, 1, cum / vScale);

        if (i > 0) {
            const a = (i - 1) * 2;
            IDX.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(Nm, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
    geo.setIndex(IDX);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    grp.add(mesh);
}

/**
 * Build one streamed 2 km 32-km Greenway Park chunk (paths, arch bridges, dual-side screens, pavilions).
 */
export function buildGreenwayChunk(chunk, parent) {
    const A = getCityAssets();
    const V = chunk.V;
    const thv = chunk.thv;
    const grp = new THREE.Group();
    const rnd = mulberry((chunk.v + 1) * 7919 + Math.round(chunk.midZ) * 13);

    // Fast highway & Maglev proximity check against V.segs for this chunk
    const nearSegs = (V.segs || []).filter(sg =>
        !sg.bb || !(chunk.bb[3] + 60 < sg.bb[1] || chunk.bb[1] - 60 > sg.bb[3] ||
                    chunk.bb[2] + 60 < sg.bb[0] || chunk.bb[0] - 60 > sg.bb[2])
    );
    const hwDistAt = (s, z) => {
        let best = 1e9;
        for (let si = 0; si < nearSegs.length; si++) {
            const pts = nearSegs[si].pc || nearSegs[si].pts;
            if (!pts || pts.length < 2) continue;
            for (let j = 0; j < pts.length - 1; j++) {
                const a = pts[j], b = pts[j + 1];
                if (z < Math.min(a[1], b[1]) - 90 || z > Math.max(a[1], b[1]) + 90) continue;
                const d = segDist(s, z, a[0], a[1], b[0], b[1]);
                if (d < best) best = d;
            }
        }
        return best;
    };

    // Densify the 100 m chunk points into 20 m samples (and 4 m samples near bridges or highway crossings!)
    const dense = [];
    const src = chunk.pts;
    for (let i = 0; i < src.length - 1; i++) {
        const a = src[i], b = src[i + 1];
        const segMidS = (a.s + b.s) * 0.5;
        const segMidZ = (a.z + b.z) * 0.5;
        const brList = (chunk.approachBridges && chunk.approachBridges.length) ? chunk.approachBridges : chunk.bridges;
        const nearBr = brList && brList.some(br =>
            Math.hypot(segMidS - br.s, segMidZ - br.z) < br.spanLen * 0.5 + BRIDGE_APPROACH_LEN + 85
        );
        const nearHw = hwDistAt(segMidS, segMidZ) < 95;
        const steps = (nearBr || nearHw) ? 25 : 5;
        for (let k = 0; k < steps; k++) {
            const f = k / steps;
            const ps = a.s + (b.s - a.s) * f;
            const pz = a.z + (b.z - a.z) * f;
            dense.push({
                s: ps,
                z: pz,
                cum: (a.cum || 0) + ((b.cum || 0) - (a.cum || 0)) * f,
                screenWest: f < 0.5 ? a.screenWest : b.screenWest,
                screenEast: f < 0.5 ? a.screenEast : b.screenEast,
                nearBr,
                hwD: nearHw ? hwDistAt(ps, pz) : 999
            });
        }
    }
    const lastPt = src[src.length - 1];
    dense.push({ ...lastPt, nearBr: false, hwD: hwDistAt(lastPt.s, lastPt.z) });

    // Detect South / North 32 km Trailhead Plaza endpoints so ribbons start/end cleanly under the
    // Trailhead Welcome Archway (`r = 25.8 m`) and trail trees/lamps stay clear of the plaza court!
    const startPlaza = chunk.isStartChunk ? { s: dense[0].s, z: dense[0].z } : null;
    const endPlaza = chunk.isEndChunk ? { s: dense[dense.length - 1].s, z: dense[dense.length - 1].z } : null;
    const nearPlazaDist = (s, z) => {
        let d = 1e9;
        if (startPlaza) d = Math.min(d, Math.hypot(s - startPlaza.s, z - startPlaza.z));
        if (endPlaza) d = Math.min(d, Math.hypot(s - endPlaza.s, z - endPlaza.z));
        return d;
    };

    // Build trimmed ribbon polyline terminating neatly at r = 25.5 m inside the Trailhead Archway
    const ribbonPts = [];
    for (let i = 0; i < dense.length; i++) {
        const pt = dense[i];
        if (startPlaza && Math.hypot(pt.s - startPlaza.s, pt.z - startPlaza.z) < 25.5) continue;
        if (endPlaza && Math.hypot(pt.s - endPlaza.s, pt.z - endPlaza.z) < 25.5) continue;
        ribbonPts.push(pt);
    }
    if (startPlaza && ribbonPts.length) {
        const nxt = ribbonPts[0];
        const ds = nxt.s - startPlaza.s, dz = nxt.z - startPlaza.z;
        const dl = Math.hypot(ds, dz) || 1;
        ribbonPts.unshift({
            ...nxt,
            s: startPlaza.s + (ds / dl) * 25.5,
            z: startPlaza.z + (dz / dl) * 25.5
        });
    }
    if (endPlaza && ribbonPts.length) {
        const prv = ribbonPts[ribbonPts.length - 1];
        const ds = prv.s - endPlaza.s, dz = prv.z - endPlaza.z;
        const dl = Math.hypot(ds, dz) || 1;
        ribbonPts.push({
            ...prv,
            s: endPlaza.s + (ds / dl) * 25.5,
            z: endPlaza.z + (dz / dl) * 25.5
        });
    }

    const hAt = (s, z) => {
        const gH = renderedTerrainH(V, s, z);
        const boost = getBridgeArchBoost(chunk, s, z);
        if (boost > 0.05) {
            return Math.max(gH, DATUM.VALLEY_H + boost);
        }
        return Math.max(DATUM.VALLEY_H - 0.1, gH);
    };

    // Smoothly tuck trail ribbons just below highway asphalt (`0.14`) across marked highway grade crossings
    // and cleanly flush into the outer stone ring (`0.145`) at Trailhead Plazas -> ZERO z-fighting!
    const ribbonYOff = (cur, s0, z0, s1, z1) => {
        const dPl = nearPlazaDist(cur.s, cur.z);
        if (dPl < 32.0) {
            return 0.132 + 0.048 * sstep(26.0, 32.0, dPl);
        }
        const d = Math.min(cur.hwD, hwDistAt(s0, z0), hwDistAt(s1, z1));
        if (d < 17.5) {
            const t = sstep(13.5, 17.5, d);
            return 0.05 + 0.13 * t;
        }
        return 0.18;
    };

    // 1. Dual-Corridor Greenway Paths: Limestone Stroll Promenade (-5.8..-1.4) + Bike Ribbon (+1.4..+5.8)
    if (ribbonPts.length >= 2) {
        buildTrackRibbon(grp, thv, ribbonPts, -5.8, -1.4, A.trailMat, 6, hAt, ribbonYOff);
        buildTrackRibbon(grp, thv, ribbonPts, 1.4, 5.8, A.padMat, 6, hAt, ribbonYOff);
    }

    const boxes = [];
    const metals = [];
    const trees = [];
    const lamps = [];
    const boxCols = [];
    const cylCols = [];
    const hoverbikeChargers = [];

    // Pre-pick EV Station indices BEFORE planting outer shoulder trees so ZERO trees clip into EV bays!
    const EV_SPACING = 1750;
    const cumStart = dense[0].cum || 0;
    const cumEnd = dense[dense.length - 1].cum || 0;
    const firstMark = Math.ceil(cumStart / EV_SPACING) * EV_SPACING;
    const placedEvIndices = [];

    for (let targetCum = firstMark; targetCum < cumEnd; targetCum += EV_SPACING) {
        if (targetCum < 250) continue;
        let bestI = 2;
        let bestDiff = 1e9;
        for (let di = 2; di < dense.length - 2; di++) {
            const diff = Math.abs((dense[di].cum || 0) - targetCum);
            if (diff < bestDiff) { bestDiff = diff; bestI = di; }
        }
        let chargerIdx = -1;
        for (let off = 0; off < 35; off++) {
            for (const sgn of (off === 0 ? [1] : [1, -1])) {
                const ci = bestI + off * sgn;
                if (ci <= 2 || ci >= dense.length - 3) continue;
                const pt = dense[ci];
                const rvD = Math.abs(pt.s - riverS(pt.z, V.rs));
                if (rvD > 78 && pt.hwD > 42 && getBridgeArchBoost(chunk, pt.s, pt.z) < 0.05) {
                    chargerIdx = ci;
                    break;
                }
            }
            if (chargerIdx >= 0) break;
        }
        if (chargerIdx >= 0 && !placedEvIndices.includes(chargerIdx)) {
            placedEvIndices.push(chargerIdx);
        }
    }

    const evCums = placedEvIndices.map(idx => dense[idx].cum || 0);
    const pavIdx = Math.floor(dense.length * 0.5);
    const pavPt = dense[pavIdx];
    const hasPavilion = pavPt && Math.abs(pavPt.s - riverS(pavPt.z, V.rs)) > 95 && pavPt.hwD > 42 && !pavPt.nearBr;
    const pavCum = hasPavilion ? (pavPt.cum || 0) : -1e9;

    // 2. Center Median Warm Light Posts, Outer Shoulder Trees & Dual-Side 3-Layer Natural Screening!
    //    Use arc-length (`cum`) spacing so densified 4 m bridge/highway segments never double-pack lights/trees!
    let nextLampCum = Math.ceil(cumStart / 60) * 60;
    let nextTreeCum = Math.ceil(cumStart / 40) * 40;
    let treeToggle = Math.floor(cumStart / 40) % 2;
    let nextBermCum = cumStart;

    for (let i = 1; i < dense.length - 1; i++) {
        const cur = dense[i];
        const prev = dense[i - 1];
        const next = dense[i + 1];
        const ds = next.s - prev.s;
        const dz = next.z - prev.z;
        const len = Math.hypot(ds, dz) || 1;
        const head = Math.atan2(dz, ds);
        const nx = dz / len;
        const nz = -ds / len;
        const cCum = cur.cum || 0;

        const rvD = Math.abs(cur.s - riverS(cur.z, V.rs));
        const overRiver = cur.nearBr || rvD < 48 || getBridgeArchBoost(chunk, cur.s, cur.z) > 0.05;
        const inHighway = cur.hwD < 30;
        const inPlaza = nearPlazaDist(cur.s, cur.z) < 42;
        if (overRiver || inHighway || inPlaza) {
            while (nextLampCum <= cCum) nextLampCum += 60;
            while (nextTreeCum <= cCum) { nextTreeCum += 40; treeToggle ^= 1; }
            if (nextBermCum < cCum) nextBermCum = cCum;
            continue;
        }

        const gH = hAt(cur.s, cur.z);

        // CENTER MEDIAN Warm Pedestrian Lanterns every 60 m cleanly dividing the stroll & bike paths!
        if (cCum >= nextLampCum) {
            nextLampCum += 60;
            lamps.push([cur.s, cur.z, gH]);
        }

        // OUTSIDE SHOULDER Shade Trees every 40 m (staggered West -8.2 m & East +8.2 m, clear of EV & Pavilions!)
        if (cCum >= nextTreeCum) {
            nextTreeCum += 40;
            const side = treeToggle === 0 ? -1 : 1;
            treeToggle ^= 1;
            const screenedThisSide = side < 0 ? cur.screenWest : cur.screenEast;
            const nearEv = side > 0 && evCums.some(ec => Math.abs(cCum - ec) < 22);
            const nearPav = side < 0 && Math.abs(cCum - pavCum) < 18;
            if (!screenedThisSide && !nearEv && !nearPav) {
                const ts = cur.s + nx * (side * 8.2);
                const tz = cur.z + nz * (side * 8.2);
                if (hwDistAt(ts, tz) > 26) {
                    const pine = rnd() < 0.28;
                    trees.push([ts, tz, pine ? 8 + rnd() * 5 : 6 + rnd() * 5, pine ? 1 : 0, hAt(ts, tz)]);
                }
            }
        }

        // DUAL-SIDE 3-LAYER NATURAL SCREENING (Berm + Staggered Broadleaf & Tall Evergreens) every 20 m
        // Activates on West (`-1`) and/or East (`+1`) wherever trail nears a window OR a close city!
        if (cCum >= nextBermCum) {
            nextBermCum += 20;
            for (const side of [-1, 1]) {
                const needsScreen = side < 0 ? cur.screenWest : cur.screenEast;
                if (!needsScreen) continue;
                const nearEv = side > 0 && evCums.some(ec => Math.abs(cCum - ec) < 24);
                const nearPav = side < 0 && Math.abs(cCum - pavCum) < 20;
                if (nearEv || nearPav) continue;

                const bs = cur.s + nx * (side * 10.2);
                const bz = cur.z + nz * (side * 10.2);
                if (hwDistAt(bs, bz) < 30) continue;
                const bH = renderedTerrainH(V, bs, bz);
                boxes.push([bs, bz, 21.5, 2.2, 5.4, bH - 0.3, head, '#166534']);
                boxes.push([bs + nx * (side * 2.2), bz + nz * (side * 2.2), 21.5, 1.4, 3.2, bH + 1.8, head, '#14532d']);

                const ts1 = cur.s + nx * (side * 9.5);
                const tz1 = cur.z + nz * (side * 9.5);
                trees.push([ts1, tz1, 8 + rnd() * 4, 0, bH + 1.4]);
                const ts2 = cur.s + nx * (side * 12.8);
                const tz2 = cur.z + nz * (side * 12.8);
                trees.push([ts2, tz2, 11 + rnd() * 5, 1, bH + 2.4]);
            }
        }

        // Periodic Cedar Greenway Rest Pavilion every ~2 km (clear of bridges, river & highways)
        if (hasPavilion && i === pavIdx) {
            const ps = cur.s - nx * 10.5;
            const pz = cur.z - nz * 10.5;
            const pH = renderedTerrainH(V, ps, pz);
            boxes.push([ps, pz, 5.6, 0.24, 5.6, pH, head, '#b48a60']);
            boxes.push([ps, pz, 6.2, 0.28, 6.2, pH + 3.35, head, '#334155']);
            const cs = Math.cos(head), sn = Math.sin(head);
            for (const px of [-2.4, 2.4]) {
                for (const pzOff of [-2.4, 2.4]) {
                    boxes.push([ps + cs * px - sn * pzOff, pz + sn * px + cs * pzOff, 0.24, 3.15, 0.24, pH + 0.24, head, '#5c4028']);
                }
            }
            boxCols.push(ps, pz, 2.8, 2.8, pH, pH + 0.26, cs, sn);
        }
    }

    for (let ei = 0; ei < placedEvIndices.length; ei++) {
        const chargerIdx = placedEvIndices[ei];
        const cur = dense[chargerIdx];
        const prev = dense[chargerIdx - 1];
        const next = dense[chargerIdx + 1];
        const ds = next.s - prev.s;
        const dz = next.z - prev.z;
        const len = Math.hypot(ds, dz) || 1;
        const head = Math.atan2(dz, ds);
        const nx = dz / len;
        const nz = -ds / len;

        // Place right beside the bike ribbon (`+lat` side, open drive-in `+X` facing back toward the bike lane!)
        const chS = cur.s + nx * 8.4;
        const chZ = cur.z + nz * 8.4;
        const chH = Math.max(DATUM.VALLEY_H - 0.05, renderedTerrainH(V, chS, chZ));
        const chHead = head + Math.PI * 0.5;
        const chCs = Math.cos(chHead);
        const chSn = Math.sin(chHead);
        const toChW = (lx, lz) => [chS + lx * chCs - lz * chSn, chZ + lx * chSn + lz * chCs];

        // Clean stone turnout apron linking the bike ribbon flush into the inductive charging bay
        boxes.push([chS - nx * 0.9, chZ - nz * 0.9, 6.2, 0.22, 4.4, chH - 0.10, chHead, '#c2bba6']);

        const chGrp = createParkChargerGroup();
        positionOnCylinder(chGrp, thv + chS / CONFIG.RADIUS, chZ, chH + 0.12, chHead);
        grp.add(chGrp);

        const [pedS, pedZ] = toChW(-0.35, 1.38);
        boxCols.push(pedS, pedZ, 0.28, 0.24, chH, chH + 1.65, chCs, chSn);
        for (const pz of [-1.24, 1.24]) {
            const [pS, pZ] = toChW(-1.62, pz);
            boxCols.push(pS, pZ, 0.12, 0.12, chH, chH + 2.75, chCs, chSn);
        }

        const kmMark = Math.max(1, Math.round((cur.cum || 0) / 1000));
        hoverbikeChargers.push({
            id: `${chunk.id}-ev-${ei}`,
            label: `Greenway KM ${kmMark} Hoverbike EV Station`,
            cyl: chunk.cyl,
            thv,
            s: chS,
            z: chZ,
            pedS,
            pedZ,
            head: chHead,
            baseH: chH + 0.12,
            group: chGrp,
            hitMesh: chGrp.userData.hitMesh,
            ringMat: chGrp.userData.ringMat,
            statusMat: chGrp.userData.statusMat,
            outerRing: chGrp.userData.outerRing
        });
    }

    // 3. Signature Cedar & Smooth Continuous Steel Arch River-Crossing Bridges + Solid Walkable Approach Ramps!
    const R = CONFIG.RADIUS;
    const cylVtx = (s, z, h) => {
        const th = thv + s / R;
        const rr = R - h;
        return [Math.sin(th) * rr, -Math.cos(th) * rr, z];
    };
    const pushTri = (arr, a, b, c) => {
        arr.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    };
    const pushQuad = (arr, a, b, c, d) => {
        pushTri(arr, a, b, c);
        pushTri(arr, a, c, d);
    };
    const addExtrudedTube = (verts, rings) => {
        if (rings.length < 2) return;
        const m = rings[0].length;
        for (let i = 0; i < rings.length - 1; i++) {
            const r0 = rings[i];
            const r1 = rings[i + 1];
            for (let k = 0; k < m; k++) {
                const kn = (k + 1) % m;
                pushQuad(verts, r0[k], r0[kn], r1[kn], r1[k]);
            }
        }
        for (const ring of [rings[0], rings[rings.length - 1]]) {
            for (let k = 1; k < m - 1; k++) {
                pushTri(verts, ring[0], ring[k], ring[k + 1]);
            }
        }
    };

    const archSteelVerts = [];
    const approachStoneVerts = [];
    const approachRailVerts = [];
    const approachCapVerts = [];

    for (let bi = 0; bi < chunk.bridges.length; bi++) {
        const br = chunk.bridges[bi];
        const deckY = DATUM.VALLEY_H + BRIDGE_LIFT; // +5.10 m abs (~6–8 m clear above river surface!)
        const cs = Math.cos(br.head);
        const sn = Math.sin(br.head);
        const nx = -sn;
        const nz = cs;
        const span = br.spanLen;
        const halfSpan = span * 0.5;
        const halfTotal = halfSpan + BRIDGE_APPROACH_LEN;
        const ptOnBr = (uAlong, lat, h) => cylVtx(br.s + cs * uAlong + nx * lat, br.z + sn * uAlong + nz * lat, h);

        // Main Center Cedar Bridge Deck & Structural Stringers (top strictly below +0.18 path ribbons!)
        boxes.push([br.s, br.z, span + 0.6, 0.52, 12.2, deckY - 0.44, br.head, '#b48a60']);
        // Walkable/rideable main deck collider matching approach ramp colliders (`deckY + 0.16`) seamlessly!
        boxCols.push(br.s, br.z, halfSpan + 0.3, 6.05, deckY - 0.55, deckY + 0.16, cs, sn);

        // Twin Smooth Continuous Curved Steel Arch Ribs (28 tangent-aligned segments -> zero stepping!)
        for (const side of [-1, 1]) {
            const latRail = side * 5.95;
            const rs = br.s + nx * latRail;
            const rz = br.z + nz * latRail;
            // Main span bridge side guardrails & collider
            metals.push([rs, rz, span + 0.4, 1.02, 0.24, deckY + 0.04, br.head, '#475569']);
            metals.push([rs, rz, span + 0.4, 0.10, 0.30, deckY + 1.06, br.head, '#cbd5e1']);
            boxCols.push(rs, rz, halfSpan + 0.2, 0.22, deckY, deckY + 1.14, cs, sn);

            // Continuous 28-segment smooth parabolic/cosine arch rib tube (`0.46 m` tall × `0.44 m` wide)
            const ARCH_SEGS = 28;
            const ARCH_PEAK = 5.6;
            const halfTubeH = 0.24;
            const halfTubeW = 0.22;
            const archRings = [];
            for (let k = 0; k <= ARCH_SEGS; k++) {
                const u = -0.5 + k / ARCH_SEGS;
                const uAlong = u * span;
                const yMid = deckY + Math.cos(u * Math.PI) * ARCH_PEAK + 0.22;
                const dyDu = -(Math.PI * ARCH_PEAK / span) * Math.sin(u * Math.PI);
                const tLen = Math.hypot(1, dyDu) || 1;
                // In-plane unit normal perpendicular to the smooth arch curve
                const nu = -dyDu / tLen;
                const ny = 1 / tLen;

                const uBot = uAlong - nu * halfTubeH, yBot = yMid - ny * halfTubeH;
                const uTop = uAlong + nu * halfTubeH, yTop = yMid + ny * halfTubeH;
                archRings.push([
                    ptOnBr(uBot, latRail - halfTubeW, yBot),
                    ptOnBr(uBot, latRail + halfTubeW, yBot),
                    ptOnBr(uTop, latRail + halfTubeW, yTop),
                    ptOnBr(uTop, latRail - halfTubeW, yTop)
                ]);
            }
            addExtrudedTube(archSteelVerts, archRings);

            // Clean vertical steel suspender hanger rods meeting the exact smooth arch curve
            for (let hi = -4; hi <= 4; hi++) {
                const u = hi * 0.1;
                const uAlong = u * span;
                const yArch = deckY + Math.cos(u * Math.PI) * ARCH_PEAK + 0.12;
                const rodH = Math.max(0.4, yArch - deckY);
                const hs = rs + cs * uAlong;
                const hz = rz + sn * uAlong;
                metals.push([hs, hz, 0.12, rodH, 0.12, deckY + 0.04, br.head, '#94a3b8']);
            }

            // Anchored riverbank concrete abutments
            for (const end of [-1, 1]) {
                const abS = rs + cs * (end * (halfSpan - 1.2));
                const abZ = rz + sn * (end * (halfSpan - 1.2));
                boxes.push([abS, abZ, 3.8, (deckY + 0.06) - (-7.0), 2.4, -7.0, br.head, '#64748b']);
            }
        }

        // Solid Continuous Sloped Approach Ramps & Walkable/Rideable Colliders on BOTH ends (`dir = -1, +1`)
        for (const dir of [-1, 1]) {
            const N_RAMP = 14;
            const u0 = dir < 0 ? -halfTotal : halfSpan;
            const u1 = dir < 0 ? -halfSpan : halfTotal;
            const rampBodyRings = [];
            const railRingsL = [];
            const railRingsR = [];
            const capRingsL = [];
            const capRingsR = [];

            const evalApproachAt = (u) => {
                const pS = br.s + cs * u;
                const pZ = br.z + sn * u;
                const gH = renderedTerrainH(V, pS, pZ);
                const lift = 1 - sstep(halfSpan, halfTotal, Math.abs(u));
                const hDeck = Math.max(gH, DATUM.VALLEY_H + lift * BRIDGE_LIFT);
                const hBot = Math.min(DATUM.VALLEY_H - 1.6, gH - 2.0);
                return { pS, pZ, gH, lift, hDeck, hBot };
            };

            for (let k = 0; k <= N_RAMP; k++) {
                const f = k / N_RAMP;
                const u = u0 + (u1 - u0) * f;
                const st = evalApproachAt(u);
                // Solid grounded stone-concrete embankment & recessed under-deck (`hDeck - 0.10` strictly below ribbons!)
                rampBodyRings.push([
                    ptOnBr(u, -6.18, st.hBot),
                    ptOnBr(u,  6.18, st.hBot),
                    ptOnBr(u,  6.18, st.hDeck + 0.14),
                    ptOnBr(u,  5.82, st.hDeck + 0.14),
                    ptOnBr(u,  5.82, st.hDeck - 0.10),
                    ptOnBr(u, -5.82, st.hDeck - 0.10),
                    ptOnBr(u, -5.82, st.hDeck + 0.14),
                    ptOnBr(u, -6.18, st.hDeck + 0.14)
                ]);

                // Smoothly tapering continuous sloped steel approach guardrails on both edges
                const rBlend = sstep(0.06, 0.35, st.lift);
                const rH = 1.02 * rBlend;
                for (const [rArr, cArr, lat0, lat1] of [
                    [railRingsL, capRingsL, -6.10, -5.84],
                    [railRingsR, capRingsR,  5.84,  6.10]
                ]) {
                    rArr.push([
                        ptOnBr(u, lat0, st.hDeck + 0.04),
                        ptOnBr(u, lat1, st.hDeck + 0.04),
                        ptOnBr(u, lat1, st.hDeck + 0.04 + rH),
                        ptOnBr(u, lat0, st.hDeck + 0.04 + rH)
                    ]);
                    cArr.push([
                        ptOnBr(u, lat0 - 0.03, st.hDeck + 0.04 + rH),
                        ptOnBr(u, lat1 + 0.03, st.hDeck + 0.04 + rH),
                        ptOnBr(u, lat1 + 0.03, st.hDeck + 0.14 + rH),
                        ptOnBr(u, lat0 - 0.03, st.hDeck + 0.14 + rH)
                    ]);
                }
            }
            addExtrudedTube(approachStoneVerts, rampBodyRings);
            addExtrudedTube(approachRailVerts, railRingsL);
            addExtrudedTube(approachRailVerts, railRingsR);
            addExtrudedTube(approachCapVerts, capRingsL);
            addExtrudedTube(approachCapVerts, capRingsR);

            // Fine 2.5 m walkable & hoverbike-rideable deck & guardrail colliders (max step ~0.20 m!)
            const N_COL = 15;
            const du = (u1 - u0) / N_COL;
            for (let k = 0; k < N_COL; k++) {
                const um = u0 + (k + 0.5) * du;
                const st = evalApproachAt(um);
                const halfL = Math.abs(du) * 0.5 + 0.25;
                boxCols.push(st.pS, st.pZ, halfL, 6.05, st.hBot, st.hDeck + 0.16, cs, sn);
                if (st.lift > 0.18) {
                    for (const side of [-1, 1]) {
                        const rS = st.pS + nx * (side * 5.95);
                        const rZ = st.pZ + nz * (side * 5.95);
                        boxCols.push(rS, rZ, halfL, 0.22, st.hDeck, st.hDeck + 1.12, cs, sn);
                    }
                }
            }
        }
    }

    const addBridgeSmoothMesh = (verts, color, roughness, metalness) => {
        if (!verts.length) return;
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
        geo.computeVertexNormals();
        const mat = new THREE.MeshStandardMaterial({ color, roughness, metalness, side: THREE.DoubleSide });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.frustumCulled = false;
        grp.add(mesh);
    };
    addBridgeSmoothMesh(archSteelVerts, 0xcbd5e1, 0.35, 0.72);
    addBridgeSmoothMesh(approachStoneVerts, 0x8a93a0, 0.90, 0.05);
    addBridgeSmoothMesh(approachRailVerts, 0x475569, 0.42, 0.65);
    addBridgeSmoothMesh(approachCapVerts, 0xcbd5e1, 0.35, 0.72);

    // 4. Landmark Trailhead Plazas at BOTH ends of the 32 km Greenway Trail (South & North Welcome Courts!)
    if (startPlaza && dense.length >= 2) {
        const ref = dense[Math.min(dense.length - 1, 3)];
        const headOut = Math.atan2(ref.z - startPlaza.z, ref.s - startPlaza.s);
        buildTrailheadPlaza(grp, V, thv, startPlaza.s, startPlaza.z, headOut, 1, boxCols, cylCols);
    }
    if (endPlaza && dense.length >= 2) {
        const ref = dense[Math.max(0, dense.length - 4)];
        const headOut = Math.atan2(ref.z - endPlaza.z, ref.s - endPlaza.s);
        buildTrailheadPlaza(grp, V, thv, endPlaza.s, endPlaza.z, headOut, 2, boxCols, cylCols);
    }

    const mB = mkInst(grp, A.box, A.rMat, boxes.length);
    boxes.forEach((b, i) => placeAt(mB, i, thv, b[0], b[1], b[5], b[2], b[3], b[4], b[6], b[7]));
    const mM = mkInst(grp, A.box, A.metalMat, metals.length);
    metals.forEach((m, i) => placeAt(mM, i, thv, m[0], m[1], m[5], m[2], m[3], m[4], m[6], m[7]));
    mkLamps(grp, thv, lamps, DATUM.VALLEY_H);
    addTrees(grp, thv, trees);

    chunk.built = grp;
    chunk.boxCols = new Float32Array(boxCols);
    chunk.cylCols = cylCols.length ? new Float32Array(cylCols) : null;
    chunk.hoverbikeChargers = hoverbikeChargers;
    parent.add(grp);
}

export function disposeGreenwayChunk(chunk) {
    if (!chunk || !chunk.built) return;
    const A = getCityAssets();
    const chargerShared = getParkChargerSharedAssets();
    const sharedGeos = new Set([A.box, A.disc, A.cyl, A.trunk, A.pine, A.canopy, A.glow, ...chargerShared.geos]);
    const sharedMats = new Set([
        A.rMat, A.metalMat, A.tMat, A.cMat, A.poleMat, A.headMat, A.glowMat, A.trailMat, A.padMat, A.cyanGlow,
        ...chargerShared.mats
    ]);
    if (chunk.built.parent) chunk.built.parent.remove(chunk.built);
    chunk.built.traverse(o => {
        if (o.isInstancedMesh) o.dispose && o.dispose();
        else if (o.isMesh) {
            if (o.geometry && !sharedGeos.has(o.geometry)) o.geometry.dispose();
            const mats = Array.isArray(o.material) ? o.material : [o.material];
            for (const m of mats) {
                if (m && !sharedMats.has(m)) m.dispose();
            }
        }
    });
    chunk.built = null;
    chunk.boxCols = null;
    chunk.cylCols = null;
    chunk.hoverbikeChargers = null;
}
