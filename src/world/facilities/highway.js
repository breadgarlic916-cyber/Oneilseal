/**
 * Streaming 3D Builder & Disposal for Elevation-Following Highway Segments,
 * Elevated Maglev Guideways & Stations, River Bridges & EV Rest Areas (`buildSeg`, `disposeSeg`)
 *
 * Extracted from `src/world/facilities.js`.
 */

import * as THREE from 'three';
import { CONFIG } from '../../config.js';
import { segAt, riverS } from '../../math.js';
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

    // On Shuttle Access Highway Spurs (`sg.isShuttleSpur`), `sg.B` is the ground-level Shuttle
    // Terminal Parking Lot — NEVER apply the +8.0 m City-B ramp on the second half of the spur!
    const getRoadElev = (t) => {
        if (!sg.isShuttleSpur || t <= L * 0.5) return getHighwayElevation(sg, t);
        const stBaseH = sg.B && sg.B.baseH != null ? sg.B.baseH : DATUM.VALLEY_H;
        const u = Math.max(0, Math.min(1, (t - (L - 75)) / 75));
        const sm = u * u * (3 - 2 * u);
        return DATUM.VALLEY_H + (stBaseH - DATUM.VALLEY_H) * sm;
    };

    // Elevation-following highway & sidewalk ribbon over +8.0 m city ramps & 3D river bridges
    const ribbon = (ta, tb, l0, l1, mat, vl, yOff = 0.14) => {
        const t0 = Math.max(0, Math.min(L, ta));
        const t1 = Math.max(0, Math.min(L, tb));
        const len = t1 - t0;
        if (len < 0.5) return;
        const n = Math.max(2, Math.ceil(len / 6));
        const P = [];
        const Nm = [];
        const UV = [];
        const IDX = [];
        for (let i = 0; i <= n; i++) {
            const t = t0 + (len * i) / n;
            const q0 = segAt(sg, t, l0);
            const q1 = segAt(sg, t, l1);
            const qM = segAt(sg, t, (l0 + l1) * 0.5);
            const hRoad = getRoadElev(t);
            const hSec = inBridgeSpan(t)
                ? hRoad
                : Math.max(hRoad, hAt(q0[0], q0[1]), hAt(qM[0], qM[1]), hAt(q1[0], q1[1]));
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

    const tA = sg.st[0] ? sg.st[0].t : 175;
    const tB = sg.st[1] ? sg.st[1].t : L - 175;
    const tRoadStart = Math.max(0, (sg.tStart || 0) - 0.5);
    const tRoadEnd = Math.min(L, (sg.tEnd != null ? sg.tEnd : L) + 0.5);

    ribbon(tRoadStart, tRoadEnd, -12, 12, A.roadMat, 16, 0.14);
    ribbon(tRoadStart, tRoadEnd, 12, 16, A.padMat, 4, 0.15);
    if (!sg.noMaglev) {
        [tA, tB].forEach(t => ribbon(t - 50, t + 50, 16, 38, A.padMat, 4, 0.15));
    }

    // Highway street lamps (skip EV Rest Area ramps, DC/Farm driveway mouths & 3D River Bridges)
    for (let t = tRoadStart + 20; t < tRoadEnd - 10; t += 48) {
        if (inBridgeZone(t)) continue;
        for (const sd of [-1, 1]) {
            if (sd === -1 && sg.stops && sg.stops.some(ev => Math.abs(t - ev.t) < 182)) continue;
            if (sg.driveways && sg.driveways.some(dw => dw.sideSign === sd && Math.abs(t - dw.t) < dw.halfW)) continue;
            const q = segAt(sg, t, 10 * sd);
            const hLamp = Math.max(getRoadElev(t), hAt(q[0], q[1]));
            lamps.push([q[0], q[1], hLamp]);
        }
    }

    // Elevated Maglev Guideway (skipped on Shuttle Access Highway Spurs where `sg.noMaglev === true`)
    const deckBase = sg.baseH || DATUM.VALLEY_H;
    if (!sg.noMaglev) {
        const gStart = Math.max(18, tA - 36);
        const gEnd = Math.min(L - 18, tB + 36);
        const cnt = Math.max(0, Math.floor((gEnd - gStart) / 36));
        const mD = mkInst(grp, A.box, A.rMat, cnt);
        const mP = mkInst(grp, A.box, A.rMat, cnt + 1);
        for (let i = 0; i <= cnt; i++) {
            const q = segAt(sg, gStart + i * 36, 24);
            const nearRiv = V && Math.abs(q[0] - riverS(q[1], V.rs)) < 38;
            const pyGround = nearRiv ? -7.5 : Math.min(deckBase, hAt(q[0], q[1]) - 0.5);
            const pyH = (deckBase + 6.0) - pyGround;
            placeAt(mP, i, sg.thv, q[0], q[1], pyGround, 2.2, pyH, 3.2, q[2], '#8f96a1');
            boxCols.push(q[0], q[1], 1.15, 1.65, pyGround, deckBase + 6.0, Math.cos(q[2]), Math.sin(q[2]));
            if (i < cnt) {
                const m = segAt(sg, gStart + i * 36 + 18, 24);
                placeAt(mD, i, sg.thv, m[0], m[1], deckBase + 6.0, 36.5, 1.2, 6.5, m[2], '#c6cbd3');
                boxCols.push(m[0], m[1], 18.25, 3.25, deckBase + 6.0, deckBase + 7.2, Math.cos(m[2]), Math.sin(m[2]));
            }
        }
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