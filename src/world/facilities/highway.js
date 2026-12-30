/**
 * Streaming 3D Builder & Disposal for Elevation-Following Highway Segments,
 * Elevated Maglev Guideways & Stations, River Bridges & EV Rest Areas (`buildSeg`, `disposeSeg`)
 *
 * Extracted from `src/world/facilities.js`.
 */

import * as THREE from 'three';
import { CONFIG } from '../../config.js';
import { segAt, segDist, riverS } from '../../math.js';
import { DATUM, getHighwayElevation, renderedTerrainH } from '../terrain.js';
import { getCityAssets, placeAt, mkInst, mkLamps } from '../assets.js';
import { unloadInteriorsForSource } from '../interiors.js';
import { buildHighwayBridges } from '../bridges.js';
import { getParkChargerSharedAssets } from '../cityBlocks/parkChargers.js';
import { buildEVStop } from './evStop.js';

export function buildSeg(sg, parent) {
    const R = CONFIG.RADIUS;
    const A = getCityAssets();
    const grp = new THREE.Group();
    const L = sg.L;
    const lamps = [];
    const boxCols = [];
    const segInteriors = [];
    const hoverbikeChargers = [];
    const V = sg.A ? sg.A.V : null;

    const hAt = (s, z) => (V ? renderedTerrainH(V, s, z) : DATUM.VALLEY_H);
    const inBridgeZone = (t) =>
        Boolean(sg.bridges && sg.bridges.some(br => Math.abs(t - br.t) <= br.spanLen * 0.5 + 58));
    const inBridgeSpan = (t) =>
        Boolean(sg.bridges && sg.bridges.some(br => Math.abs(t - br.t) <= br.spanLen * 0.5 + 4));

    // Exact distance from (s, z) to the 32 km Greenway Trail centerline (and closest trail tangent)
    const trailInfoAt = (s, z) => {
        if (!V || !V.greenway || !V.greenway.pts || V.greenway.pts.length < 2) {
            return { dist: 1e9, s: 0, z: 0, nx: 1, nz: 0 };
        }
        const pts = V.greenway.pts;
        let bestD = 1e9;
        let bestI = -1;
        for (let i = 0; i < pts.length - 1; i++) {
            const a = pts[i], b = pts[i + 1];
            if (z < Math.min(a.z, b.z) - 120 || z > Math.max(a.z, b.z) + 120) continue;
            const d = segDist(s, z, a.s, a.z, b.s, b.z);
            if (d < bestD) { bestD = d; bestI = i; }
        }
        if (bestI < 0) return { dist: bestD, s: 0, z: 0, nx: 1, nz: 0 };
        const a = pts[bestI], b = pts[bestI + 1];
        const ds = b.s - a.s, dz = b.z - a.z;
        const len2 = ds * ds + dz * dz || 1;
        const frac = Math.max(0, Math.min(1, ((s - a.s) * ds + (z - a.z) * dz) / len2));
        const len = Math.sqrt(len2);
        return {
            dist: bestD,
            s: a.s + ds * frac,
            z: a.z + dz * frac,
            nx: dz / len,
            nz: -ds / len
        };
    };
    const trailDistAt = (s, z) => trailInfoAt(s, z).dist;

    // On Shuttle Access Highway Spurs (`sg.isShuttleSpur`), `sg.B` is the ground-level Shuttle
    // Terminal Parking Lot — NEVER apply the +8.0 m City-B ramp on the second half of the spur!
    const getRoadElev = (t) => {
        if (!sg.isShuttleSpur || t <= L * 0.5) return getHighwayElevation(sg, t);
        const stBaseH = sg.B && sg.B.baseH != null ? sg.B.baseH : DATUM.VALLEY_H;
        const u = Math.max(0, Math.min(1, (t - (L - 75)) / 75));
        const sm = u * u * (3 - 2 * u);
        return DATUM.VALLEY_H + (stBaseH - DATUM.VALLEY_H) * sm;
    };

    // Elevation-following highway & sidewalk ribbon over +9.0 m city ramps & 3D river bridges
    const getSurfElev = (t, l0, l1) => {
        const q0 = segAt(sg, t, l0);
        const q1 = segAt(sg, t, l1);
        const qM = segAt(sg, t, (l0 + l1) * 0.5);
        const hRoad = getRoadElev(t);
        return inBridgeSpan(t)
            ? hRoad
            : Math.max(hRoad, hAt(q0[0], q0[1]), hAt(qM[0], qM[1]), hAt(q1[0], q1[1]));
    };

    const ribbon = (ta, tb, l0, l1, mat, vl, yOff = 0.14, segStep = 4) => {
        const t0 = Math.max(0, Math.min(L, ta));
        const t1 = Math.max(0, Math.min(L, tb));
        const len = t1 - t0;
        if (len < 0.5) return;
        const n = Math.max(2, Math.ceil(len / segStep));
        const P = [];
        const Nm = [];
        const UV = [];
        const IDX = [];
        for (let i = 0; i <= n; i++) {
            const t = t0 + (len * i) / n;
            const q0 = segAt(sg, t, l0);
            const q1 = segAt(sg, t, l1);
            const hSec = getSurfElev(t, l0, l1);
            const rr = R - (hSec + yOff);

            [q0, q1].forEach((q, k) => {
                const th = sg.thv + q[0] / R;
                P.push(Math.sin(th) * rr, -Math.cos(th) * rr, q[1]);
                Nm.push(-Math.sin(th), Math.cos(th), 0);
                UV.push(k, (t - t0) / vl);
            });
            if (i) {
                const a = (i - 1) * 2;
                IDX.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
            }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
        geo.setAttribute('normal', new THREE.Float32BufferAttribute(Nm, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
        geo.setIndex(IDX);
        grp.add(new THREE.Mesh(geo, mat));
    };

    const tA = sg.st[0] ? sg.st[0].t : 300;
    const tB = sg.st[1] ? sg.st[1].t : L - 300;
    const tRoadStart = Math.max(0, (sg.tStart || 0) - 0.5);
    const tRoadEnd = Math.min(L, (sg.tEnd != null ? sg.tEnd : L) + 0.5);

    ribbon(tRoadStart, tRoadEnd, -12, 12, A.roadMat, 16, 0.14, 4);
    ribbon(tRoadStart, tRoadEnd, 12, 16, A.padMat, 4, 0.15, 4);
    if (!sg.noMaglev) {
        [tA, tB].forEach(t => ribbon(t - 50, t + 50, 16, 38, A.padMat, 4, 0.15, 6));
    }

    // Smooth Continuous Extruded Concrete Highway Approach Viaducts & Walkable/Drivable Deck Colliders
    // Uses continuous vertex-interpolated BufferGeometry matching the exact ramp slope (zero Riemann-sum steps!)
    const cylPt = (t, lat, h) => {
        const q = segAt(sg, t, lat);
        const th = sg.thv + q[0] / R;
        const rr = R - h;
        return [Math.sin(th) * rr, -Math.cos(th) * rr, q[1]];
    };
    const pushTri = (arr, a, b, c) => {
        arr.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    };
    const pushQuad = (arr, a, b, c, d) => {
        pushTri(arr, a, b, c);
        pushTri(arr, a, c, d);
    };
    const addExtrudedLoop = (verts, stations, loopFn) => {
        if (stations.length < 2) return;
        const rings = stations.map(st => loopFn(st).map(([lat, h]) => cylPt(st.t, lat, h)));
        const m = rings[0].length;
        for (let i = 0; i < rings.length - 1; i++) {
            const r0 = rings[i];
            const r1 = rings[i + 1];
            for (let k = 0; k < m; k++) {
                const kn = (k + 1) % m;
                pushQuad(verts, r0[k], r0[kn], r1[kn], r1[k]);
            }
        }
        // Seal start & end faces cleanly (fan from vertex 0)
        for (const ring of [rings[0], rings[rings.length - 1]]) {
            for (let k = 1; k < m - 1; k++) {
                pushTri(verts, ring[0], ring[k], ring[k + 1]);
            }
        }
    };

    const viaductBodyVerts = [];
    const parapetVerts = [];
    const copingVerts = [];

    const rampSpan = Math.max(0, DATUM.CITY_SHELF_PAD) + DATUM.RAMP_LENGTH + 32;
    const rampRanges = [[tRoadStart, Math.min(tRoadEnd, tRoadStart + rampSpan)]];
    if (!sg.isShuttleSpur) {
        rampRanges.push([Math.max(tRoadStart, tRoadEnd - rampSpan), tRoadEnd]);
    }
    for (let ri = 0; ri < rampRanges.length; ri++) {
        const [rStart, rEnd] = rampRanges[ri];
        if (rEnd - rStart < 4) continue;

        // Collect continuous non-bridge ramp runs at 4 m resolution
        const runs = [];
        let curRun = [];
        const nSteps = Math.max(2, Math.ceil((rEnd - rStart) / 4.0));
        for (let si = 0; si <= nSteps; si++) {
            const t = rStart + ((rEnd - rStart) * si) / nSteps;
            const hRoad = getRoadElev(t);
            if (inBridgeSpan(t) || hRoad <= DATUM.VALLEY_H + 0.04) {
                if (curRun.length >= 2) runs.push(curRun);
                curRun = [];
                continue;
            }
            const hSurf = getSurfElev(t, -12, 16);
            const qL = segAt(sg, t, -12.2);
            const qC = segAt(sg, t, 2.0);
            const qR = segAt(sg, t, 16.2);
            const hBot = Math.min(DATUM.VALLEY_H - 1.8, hAt(qL[0], qL[1]), hAt(qC[0], qC[1]), hAt(qR[0], qR[1])) - 2.2;
            const lift = Math.max(0, hRoad - DATUM.VALLEY_H);
            const pBlend = Math.min(1, Math.max(0, (lift - 0.15) / 0.85));
            const pSmooth = pBlend * pBlend * (3 - 2 * pBlend);
            curRun.push({ t, hRoad, hSurf, hBot, parapetH: 0.94 * pSmooth });
        }
        if (curRun.length >= 2) runs.push(curRun);

        for (let rIdx = 0; rIdx < runs.length; rIdx++) {
            const run = runs[rIdx];
            // 1. Solid smooth sloped viaduct embankment & concrete under-deck (deck top sits strictly
            //    0.26 m BELOW asphalt `hSurf + 0.14` so concrete NEVER pokes through the road!)
            addExtrudedLoop(viaductBodyVerts, run, (st) => [
                [-12.42, st.hBot],
                [ 16.42, st.hBot],
                [ 16.42, st.hSurf + 0.13],
                [ 15.96, st.hSurf + 0.13],
                [ 15.96, st.hSurf - 0.12],
                [-11.96, st.hSurf - 0.12],
                [-11.96, st.hSurf + 0.13],
                [-12.42, st.hSurf + 0.13]
            ]);

            // 2. Smooth continuous sloped side parapets & dark coping caps along elevated span
            const parRun = run.filter(st => st.parapetH > 0.06);
            if (parRun.length >= 2) {
                for (const [e0, e1] of [[-12.42, -11.98], [15.98, 16.42]]) {
                    addExtrudedLoop(parapetVerts, parRun, (st) => [
                        [e0, st.hSurf + 0.10],
                        [e1, st.hSurf + 0.10],
                        [e1, st.hSurf + 0.12 + st.parapetH],
                        [e0, st.hSurf + 0.12 + st.parapetH]
                    ]);
                    addExtrudedLoop(copingVerts, parRun, (st) => [
                        [e0 - 0.05, st.hSurf + 0.12 + st.parapetH],
                        [e1 + 0.05, st.hSurf + 0.12 + st.parapetH],
                        [e1 + 0.05, st.hSurf + 0.24 + st.parapetH],
                        [e0 - 0.05, st.hSurf + 0.24 + st.parapetH]
                    ]);
                }
            }
        }

        // 3. Fine 2.5 m walkable/drivable deck & parapet colliders (max 0.12 m step -> effortless climb!)
        const stepCol = 2.5;
        for (let t0 = rStart; t0 < rEnd; t0 += stepCol) {
            const t1 = Math.min(rEnd, t0 + stepCol);
            const tm = (t0 + t1) * 0.5;
            if (inBridgeSpan(tm)) continue;
            const hRoad = getRoadElev(tm);
            if (hRoad <= DATUM.VALLEY_H + 0.08) continue;
            const hSurf = getSurfElev(tm, -12, 16);
            const qC = segAt(sg, tm, 2.0);
            const csR = Math.cos(qC[2]), snR = Math.sin(qC[2]);
            const halfLen = (t1 - t0) * 0.5 + 0.20;
            boxCols.push(qC[0], qC[1], halfLen, 14.1, hSurf - 1.5, hSurf + 0.14, csR, snR);
            if (hRoad > DATUM.VALLEY_H + 0.45) {
                for (const edgeLat of [-12.20, 16.20]) {
                    const qE = segAt(sg, tm, edgeLat);
                    boxCols.push(qE[0], qE[1], halfLen, 0.26, hSurf + 0.10, hSurf + 1.18, csR, snR);
                }
            }
        }
    }

    // Universal Riverbank / Depression Grounding Pass (`CORR-02`):
    // Wherever the valley highway or sidewalk passes over a carved riverbank, shoreline, or depression
    // outside a bridge span or city ramp (`hSurf - minTer > 0.22 m`), extrude a solid concrete retaining
    // embankment down into the riverbed AND emit continuous walkable/drivable `boxCols` so the road is
    // NEVER a paper-thin decal that the player can fall through!
    {
        const bankRuns = [];
        let curBank = [];
        const stepB = 4.0;
        const nBank = Math.max(2, Math.ceil((tRoadEnd - tRoadStart) / stepB));
        const inCityRamp = (t) => rampRanges.some(([a, b]) => t >= a && t <= b && getRoadElev(t) > DATUM.VALLEY_H + 0.08);
        for (let bi = 0; bi <= nBank; bi++) {
            const t = tRoadStart + ((tRoadEnd - tRoadStart) * bi) / nBank;
            const qL = segAt(sg, t, -12.0);
            const qC = segAt(sg, t,   2.0);
            const qR = segAt(sg, t,  16.0);
            const hSurf = getSurfElev(t, -12, 16);
            const minTer = Math.min(hAt(qL[0], qL[1]), hAt(qC[0], qC[1]), hAt(qR[0], qR[1]));
            const needsSupport = !inBridgeSpan(t) && !inCityRamp(t) && (hSurf - minTer > 0.22);
            if (needsSupport) {
                curBank.push({ t, hSurf, hBot: minTer - 2.4 });
            } else {
                if (curBank.length >= 2) bankRuns.push(curBank);
                curBank = [];
            }
        }
        if (curBank.length >= 2) bankRuns.push(curBank);

        for (let rIdx = 0; rIdx < bankRuns.length; rIdx++) {
            const run = bankRuns[rIdx];
            // Extend 3 m past both ends so concrete embankment keys cleanly into adjacent terrain & bridge abutments
            const first = run[0], last = run[run.length - 1];
            const tPre = Math.max(tRoadStart, first.t - 3.0);
            const tPost = Math.min(tRoadEnd, last.t + 3.0);
            const padded = [
                { t: tPre, hSurf: getSurfElev(tPre, -12, 16), hBot: first.hBot },
                ...run,
                { t: tPost, hSurf: getSurfElev(tPost, -12, 16), hBot: last.hBot }
            ];
            addExtrudedLoop(viaductBodyVerts, padded, (st) => [
                [-12.25, st.hBot],
                [ 16.25, st.hBot],
                [ 16.25, st.hSurf + 0.12],
                [ 15.96, st.hSurf + 0.12],
                [ 15.96, st.hSurf - 0.10],
                [-11.96, st.hSurf - 0.10],
                [-11.96, st.hSurf + 0.12],
                [-12.25, st.hSurf + 0.12]
            ]);
            // Continuous walkable/drivable deck colliders across the entire riverbank embankment
            for (let k = 0; k < padded.length - 1; k++) {
                const ta = padded[k].t, tb = padded[k + 1].t;
                if (tb - ta < 0.2) continue;
                const tm = (ta + tb) * 0.5;
                const hSurf = getSurfElev(tm, -12, 16);
                const qC = segAt(sg, tm, 2.0);
                const csR = Math.cos(qC[2]), snR = Math.sin(qC[2]);
                boxCols.push(qC[0], qC[1], (tb - ta) * 0.5 + 0.25, 14.2, Math.min(padded[k].hBot, hSurf - 2.0), hSurf + 0.14, csR, snR);
            }
        }
    }

    const addSmoothMesh = (verts, color, roughness = 0.88) => {
        if (!verts.length) return;
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
        geo.computeVertexNormals();
        const mat = new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.06, side: THREE.DoubleSide });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.frustumCulled = false;
        grp.add(mesh);
    };
    addSmoothMesh(viaductBodyVerts, 0x8a93a0, 0.90);
    addSmoothMesh(parapetVerts, 0xcbd5e1, 0.82);
    addSmoothMesh(copingVerts, 0x475569, 0.72);

    // Highway street lamps (skip EV Rest Area ramps, DC/Farm driveway mouths, 3D River Bridges & 32 km Trail crossings!)
    for (let t = tRoadStart + 20; t < tRoadEnd - 10; t += 48) {
        if (inBridgeZone(t)) continue;
        for (const sd of [-1, 1]) {
            if (sd === -1 && sg.stops && sg.stops.some(ev => Math.abs(t - ev.t) < 182)) continue;
            if (sg.driveways && sg.driveways.some(dw => dw.sideSign === sd && Math.abs(t - dw.t) < dw.halfW)) continue;
            const q = segAt(sg, t, 10 * sd);
            if (trailDistAt(q[0], q[1]) < 13.0) continue;
            const hLamp = Math.max(getRoadElev(t), hAt(q[0], q[1]));
            lamps.push([q[0], q[1], hLamp]);
        }
    }

    // Engineered Signalized Greenway-Highway Grade Crossings (zebra crosswalk, emerald bike lane, amber beacons)
    const crossBoxes = [];
    const crossMetals = [];
    const crossGlows = [];
    if (V && V.greenway && V.greenway.pts && V.greenway.pts.length > 1) {
        const crossings = [];
        let curRun = null;
        for (let t = tRoadStart + 24; t < tRoadEnd - 24; t += 6) {
            if (inBridgeZone(t)) { curRun = null; continue; }
            const q = segAt(sg, t, 2.0);
            if (trailDistAt(q[0], q[1]) < 10.5) {
                if (!curRun) curRun = { tMin: t, tMax: t };
                else curRun.tMax = t;
            } else if (curRun) {
                crossings.push(curRun);
                curRun = null;
            }
        }
        if (curRun) crossings.push(curRun);

        // Merge crossings within 36 m into a single clean crossing zone
        const merged = [];
        for (let ci = 0; ci < crossings.length; ci++) {
            const cr = crossings[ci];
            if (merged.length && cr.tMin - merged[merged.length - 1].tMax < 36) {
                merged[merged.length - 1].tMax = cr.tMax;
            } else {
                merged.push({ ...cr });
            }
        }

        for (let ci = 0; ci < merged.length; ci++) {
            const cr = merged[ci];
            const tMid = (cr.tMin + cr.tMax) * 0.5;
            const crossLen = Math.max(12.0, Math.min(28.0, (cr.tMax - cr.tMin) + 10.0));
            const halfLen = crossLen * 0.5;
            const qC = segAt(sg, tMid, 0);
            const hC = Math.max(getRoadElev(tMid), hAt(qC[0], qC[1]));

            // High-visibility white zebra pedestrian crosswalk stripes across highway lanes (-7.2..+7.2)
            for (let dt = -halfLen + 1.4; dt <= halfLen - 1.4; dt += 2.4) {
                const qS = segAt(sg, tMid + dt, 0);
                crossBoxes.push([qS[0], qS[1], 0.95, 0.032, 14.2, hC + 0.145, qS[2], '#f8fafc']);
            }
            // Dedicated Emerald Bike-Crossing Band alongside crosswalk edges + crisp white stop lines
            for (const endSign of [-1, 1]) {
                const qStop = segAt(sg, tMid + endSign * (halfLen + 2.4), 0);
                crossBoxes.push([qStop[0], qStop[1], 0.55, 0.032, 14.6, hC + 0.145, qStop[2], '#f8fafc']);
                const qBand = segAt(sg, tMid + endSign * (halfLen + 0.4), 0);
                crossBoxes.push([qBand[0], qBand[1], 1.35, 0.030, 14.4, hC + 0.144, qBand[2], '#16a34a']);
            }

            // Twin Architectural Crossing Signal Beacons flanking both highway shoulders (strictly clear of paved trail!)
            for (const edgeLat of [-12.5, 16.5]) {
                for (const endSign of [-1, 1]) {
                    let tPost = tMid + endSign * (halfLen + 2.2);
                    let qP = segAt(sg, tPost, edgeLat);
                    for (let nudge = 0; nudge < 5 && trailDistAt(qP[0], qP[1]) < 8.5; nudge++) {
                        tPost += endSign * 3.5;
                        qP = segAt(sg, tPost, edgeLat);
                    }
                    const hP = Math.max(getRoadElev(tPost), hAt(qP[0], qP[1]));
                    // Tall dark-steel crossing signal mast with amber LED warning beacon & greenway placard
                    crossMetals.push([qP[0], qP[1], 0.26, 3.6, 0.26, hP, qP[2], '#334155']);
                    crossGlows.push([qP[0], qP[1], 0.42, 0.42, 0.42, hP + 3.6, qP[2]]);
                    crossBoxes.push([qP[0], qP[1], 0.18, 0.72, 1.05, hP + 2.55, qP[2], '#10b981']);
                    boxCols.push(qP[0], qP[1], 0.18, 0.18, hP, hP + 3.6, Math.cos(qP[2]), Math.sin(qP[2]));
                }
            }
        }
    }
    if (crossBoxes.length) {
        const mCB = mkInst(grp, A.box, A.rMat, crossBoxes.length);
        crossBoxes.forEach((b, i) => placeAt(mCB, i, sg.thv, b[0], b[1], b[5], b[2], b[3], b[4], b[6], b[7]));
    }
    if (crossMetals.length) {
        const mCM = mkInst(grp, A.box, A.metalMat, crossMetals.length);
        crossMetals.forEach((b, i) => placeAt(mCM, i, sg.thv, b[0], b[1], b[5], b[2], b[3], b[4], b[6], b[7]));
    }
    if (crossGlows.length) {
        const mCG = mkInst(grp, A.box, A.orangeGlow, crossGlows.length);
        crossGlows.forEach((b, i) => placeAt(mCG, i, sg.thv, b[0], b[1], b[5], b[2], b[3], b[4], b[6]));
    }

    // Elevated Maglev Guideway (skipped on Shuttle Access Highway Spurs where `sg.noMaglev === true`)
    // Every support pillar checks `trailDistAt` and either shifts cleanly along `t` OR converts into
    // a wide straddle portal bent flanking the 32 km trail -> ZERO pillars ever stand on the trail!
    const deckBase = sg.baseH || DATUM.VALLEY_H;
    if (!sg.noMaglev) {
        const gStart = Math.max(18, tA - 36);
        const gEnd = Math.min(L - 18, tB + 36);
        const cnt = Math.max(0, Math.floor((gEnd - gStart) / 36));
        const mD = mkInst(grp, A.box, A.rMat, cnt);
        const pillarBoxes = [];
        let prevPillarT = -1e9;

        for (let i = 0; i <= cnt; i++) {
            const tNom = gStart + i * 36;
            let tUse = tNom;
            let q = segAt(sg, tUse, 24);
            let placedStraddle = false;

            if (trailDistAt(q[0], q[1]) < 12.2) {
                let foundT = null;
                for (let step = 4; step <= 44; step += 4) {
                    for (const sgn of [1, -1]) {
                        const candT = tNom + sgn * step;
                        if (candT < gStart || candT > gEnd) continue;
                        if (Math.abs(candT - prevPillarT) < 12) continue;
                        const qCand = segAt(sg, candT, 24);
                        if (trailDistAt(qCand[0], qCand[1]) >= 12.8) {
                            foundT = candT;
                            break;
                        }
                    }
                    if (foundT !== null) break;
                }

                if (foundT !== null) {
                    tUse = foundT;
                    q = segAt(sg, tUse, 24);
                } else {
                    // Wide Straddle Portal Bent flanking both edges of the 32 km trail with overhead crosshead beam!
                    const ti = trailInfoAt(q[0], q[1]);
                    const pHead = Math.atan2(ti.nz, ti.nx);
                    const pierOff = 10.2;
                    for (const side of [-1, 1]) {
                        const ps = ti.s + ti.nx * (side * pierOff);
                        const pz = ti.z + ti.nz * (side * pierOff);
                        const pyGround = Math.min(deckBase, hAt(ps, pz) - 0.5);
                        const pyH = (deckBase + 6.0) - pyGround;
                        pillarBoxes.push([ps, pz, 1.8, pyH, 2.2, pyGround, pHead, '#8f96a1']);
                        boxCols.push(ps, pz, 0.95, 1.15, pyGround, deckBase + 6.0, Math.cos(pHead), Math.sin(pHead));
                    }
                    // Overhead portal crosshead beam clear above cyclists (`+5.1..+6.0 m` above valley floor!)
                    pillarBoxes.push([ti.s, ti.z, pierOff * 2 + 2.2, 0.95, 2.4, deckBase + 5.05, pHead, '#94a3b8']);
                    placedStraddle = true;
                }
            }

            if (!placedStraddle) {
                const nearRiv = V && Math.abs(q[0] - riverS(q[1], V.rs)) < 38;
                const pyGround = nearRiv ? -7.5 : Math.min(deckBase, hAt(q[0], q[1]) - 0.5);
                const pyH = (deckBase + 6.0) - pyGround;
                pillarBoxes.push([q[0], q[1], 2.2, pyH, 3.2, pyGround, q[2], '#8f96a1']);
                boxCols.push(q[0], q[1], 1.15, 1.65, pyGround, deckBase + 6.0, Math.cos(q[2]), Math.sin(q[2]));
                prevPillarT = tUse;
            }

            if (i < cnt) {
                const m = segAt(sg, gStart + i * 36 + 18, 24);
                placeAt(mD, i, sg.thv, m[0], m[1], deckBase + 6.0, 36.5, 1.2, 6.5, m[2], '#c6cbd3');
                boxCols.push(m[0], m[1], 18.25, 3.25, deckBase + 6.0, deckBase + 7.2, Math.cos(m[2]), Math.sin(m[2]));
            }
        }
        const mP = mkInst(grp, A.box, A.rMat, pillarBoxes.length);
        pillarBoxes.forEach((b, i) => placeAt(mP, i, sg.thv, b[0], b[1], b[5], b[2], b[3], b[4], b[6], b[7]));
    }

    // Maglev Stations
    sg.st.forEach((st, stIdx) => {
        const s = st.p[0];
        const z = st.p[1];
        const h = st.head;
        const stH = deckBase;
        const cs = Math.cos(h);
        const sn = Math.sin(h);
        const at = (d, c) => [s + cs * d - sn * c, z + sn * d + cs * c];

        // Grounded solid concrete station plaza plinth bridging highway sidewalk straight to station doors
        const plinthBot = Math.min(stH - 1.2, hAt(s, z) - 2.4);
        const plinthH = Math.max(1.2, (stH + 0.08) - plinthBot);
        const plinth = mkInst(grp, A.box, A.rMat, 1);
        const pCenter = at(0, -1.5);
        placeAt(plinth, 0, sg.thv, pCenter[0], pCenter[1], plinthBot, 72, plinthH, 24, h, '#94a3b8');
        boxCols.push(pCenter[0], pCenter[1], 36.0, 12.0, plinthBot, stH + 0.08, cs, sn);

        const hall = mkInst(grp, A.box, A.bMat, 1);
        placeAt(hall, 0, sg.thv, s, z, stH, 26, 5.5, 14, h, '#c9d3de');
        const hallColStart = boxCols.length;
        boxCols.push(s, z, 13.0, 7.0, stH, stH + 5.5, cs, sn);
        const hallColEnd = boxCols.length;

        const doorFrames = mkInst(grp, A.box, A.rMat, 2);
        const df1 = at(-2.0, -7.12);
        const df2 = at(-2.0, 7.12);
        placeAt(doorFrames, 0, sg.thv, df1[0], df1[1], stH, 3.6, 2.85, 0.32, h, '#0284c7');
        placeAt(doorFrames, 1, sg.thv, df2[0], df2[1], stH, 3.6, 2.85, 0.32, h, '#0284c7');

        const top = mkInst(grp, A.box, A.rMat, 5);
        placeAt(top, 0, sg.thv, s, z, stH + 12, 62, 0.6, 12, h, '#dfe5ec');
        boxCols.push(s, z, 31.0, 6.0, stH + 12.0, stH + 12.6, cs, sn);

        [[-26, -4.5], [-26, 4.5], [26, -4.5], [26, 4.5]].forEach(([d, c], i) => {
            const q = at(d, c);
            placeAt(top, i + 1, sg.thv, q[0], q[1], stH + 7.1, 0.9, 4.9, 0.9, h, '#aeb5bf');
            boxCols.push(q[0], q[1], 0.5, 0.5, stH + 7.1, stH + 12.0, cs, sn);
        });
        lamps.push(
            [...at(-20, 17), stH],
            [...at(20, 17), stH],
            [...at(-20, 31), stH],
            [...at(20, 31), stH]
        );

        const target = {
            type: 'maglev_station',
            label: `Maglev Station (${stIdx === 0 ? 'South' : 'North'})`,
            cyl: sg.cyl,
            thv: sg.thv,
            baseH: stH,
            originS: s,
            originZ: z,
            rot: h,
            facing: 1,
            w: 26, d: 14, h: 12, floors: 2, floorH: 7.1,
            unloadW: 48, unloadD: 18,
            frontS: df1[0], frontZ: df1[1],
            backS: df2[0], backZ: df2[1],
            extMeshes: [
                { mesh: hall, indices: [0] },
                { mesh: doorFrames, indices: [0, 1] }
            ],
            colSource: sg,
            colStart: hallColStart,
            colEnd: hallColEnd
        };
        st.interiorTarget = target;
        segInteriors.push(target);
    });

    if (sg.stops) {
        sg.stops.forEach(ev => buildEVStop(ev, grp, lamps, boxCols, sg, segInteriors, hoverbikeChargers));
    }

    buildHighwayBridges(sg, grp, lamps, boxCols);

    mkLamps(grp, sg.thv, lamps, deckBase);
    sg.boxCols = new Float32Array(boxCols);
    sg.interiors = segInteriors;
    sg.hoverbikeChargers = hoverbikeChargers;
    sg.built = grp;
    parent.add(grp);
}

export function disposeSeg(sg) {
    const g = sg.built;
    if (!g) return;
    unloadInteriorsForSource(sg);
    const A = getCityAssets();
    const chargerShared = getParkChargerSharedAssets();
    const sharedGeos = new Set([
        A.box, A.roof, A.trunk, A.pine, A.cyl, A.canopy, A.glow, A.disc,
        ...chargerShared.geos
    ]);
    const sharedMats = new Set([
        A.rMat, A.bMat, A.towerMat, A.tMat, A.cMat, A.metalMat, A.glassMat,
        A.poleMat, A.headMat, A.glowMat, A.roadMat, A.apronMat, A.padMat,
        A.trailMat, A.cyanGlow, A.greenGlow, A.orangeGlow, A.limeGlow,
        ...chargerShared.mats
    ]);
    g.parent.remove(g);
    g.traverse(o => {
        if (o.isInstancedMesh) o.dispose && o.dispose();
        else if (o.isMesh) {
            if (o.geometry && !sharedGeos.has(o.geometry)) o.geometry.dispose();
            const mats = Array.isArray(o.material) ? o.material : [o.material];
            for (const mat of mats) {
                if (mat && !sharedMats.has(mat)) {
                    if (mat.map) mat.map.dispose();
                    mat.dispose();
                }
            }
        }
    });
    sg.st.forEach(st => { st.interiorTarget = null; });
    sg.boxCols = null;
    sg.interiors = null;
    sg.hoverbikeChargers = null;
    sg.built = null;
}