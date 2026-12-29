/**
 * File: src/world/cityTerrace/outfalls.js
 * Outer-Embankment Stormwater Outfall Headwalls & Curved Concrete Drainage Flumes
 *
 * Extracted from `src/world/cityTerrace.js` so inland city stormwater drainage headwalls,
 * Hermite-spline concrete channels, culvert crossings, and runoff geometry stay modular.
 */

import * as THREE from 'three';
import { CONFIG } from '../../config.js';
import { riverS, corridorDist, segDist, sstep } from '../../math.js';
import {
    DATUM,
    renderedTerrainH,
    getRiverSurfaceAt,
    getRiverBedAt,
    computeRiverBankProfile
} from '../terrain.js';
import { perpRiverDist } from './bridges.js';
import { getCitySemiAxes, cityWorldSignedRimDist } from '../macro/islandMacroGeometry.js';

/**
 * Append a continuous, smoothly sloped & curved 3D concrete beam following drainage channel points
 * `pts[kStart..kEnd]` along per-point lateral normals `(pt.nx, pt.nz)`.
 */
function appendFlumeBeam(verts, pts, kStart, kEnd, thv, lat0, lat1, yBotFn, yTopFn) {
    const R = CONFIG.RADIUS;
    const cylPt = (s, z, h) => {
        const th = thv + s / R;
        const rr = R - h;
        return [Math.sin(th) * rr, -Math.cos(th) * rr, z];
    };
    const pushQuad = (a, b, c, d) => {
        verts.push(
            a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2],
            a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2]
        );
    };

    const rings = [];
    for (let k = kStart; k <= kEnd; k++) {
        const pt = pts[k];
        const sL = pt.s + pt.nx * lat0;
        const zL = pt.z + pt.nz * lat0;
        const sR = pt.s + pt.nx * lat1;
        const zR = pt.z + pt.nz * lat1;
        const yb = yBotFn(pt);
        const yt = yTopFn(pt);
        rings.push([
            cylPt(sL, zL, yb),
            cylPt(sR, zR, yb),
            cylPt(sR, zR, yt),
            cylPt(sL, zL, yt)
        ]);
    }

    for (let i = 0; i < rings.length - 1; i++) {
        const r0 = rings[i];
        const r1 = rings[i + 1];
        pushQuad(r0[3], r0[2], r1[2], r1[3]);
        pushQuad(r0[0], r1[0], r1[1], r0[1]);
        pushQuad(r0[0], r0[3], r1[3], r1[0]);
        pushQuad(r0[1], r1[1], r1[2], r0[2]);
    }

    const rStart = rings[0];
    const rEnd = rings[rings.length - 1];
    pushQuad(rStart[0], rStart[1], rStart[2], rStart[3]);
    pushQuad(rEnd[0], rEnd[3], rEnd[2], rEnd[1]);
}

function addFlumeMesh(grp, verts, colorHex) {
    if (!verts.length) return;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({
        color: colorHex,
        roughness: 0.88,
        metalness: 0.06,
        side: THREE.DoubleSide
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    grp.add(mesh);
}

/**
 * Build daylighted outer-embankment stormwater outfall headwalls & curved concrete flumes
 * for inland (non-canal) cities, populating `c.embankmentOutfalls`.
 */
export function buildEmbankmentOutfalls(c, grp, terraceR, baseH, pushBox, boxCols) {
    c.embankmentOutfalls = [];
    if (baseH <= DATUM.VALLEY_H + 0.5 || !c.outfalls || !c.outfalls.length || !c.V) return;

    // Cities with an urban river canal drain directly into the canal; skip outer-embankment flumes
    let hasUrbanCanal = Boolean(c.canalOutfalls && c.canalOutfalls.length > 0);
    if (!hasUrbanCanal) {
        const { rx } = getCitySemiAxes(c);
        for (let zTest = c.zc - rx; zTest <= c.zc + rx; zTest += 16) {
            const rsTest = riverS(zTest, c.rs);
            if (cityWorldSignedRimDist(c, rsTest, zTest) < 22) {
                hasUrbanCanal = true;
                break;
            }
        }
    }
    if (hasUrbanCanal) return;

    const { rx, ry } = getCitySemiAxes(c);
    const ca = Math.cos(c.a);
    const sa = Math.sin(c.a);

    const trailEnd = c.V.path ? c.V.path[c.V.path.length - 1] : null;
    const fH = DATUM.STORM_TUNNEL_FLOOR_H; // +3.6 m
    const rH = DATUM.STORM_TUNNEL_ROOF_H;  // +6.8 m
    const tunnelH = rH - fH;               // 3.2 m

    const flumeFloorVerts = [];
    const flumeWallVerts = [];
    const flumeCapVerts = [];

    for (let i = 0; i < c.outfalls.length; i++) {
        const ofp = c.outfalls[i];
        const dx = Math.cos(ofp.outAngle);
        const dz = Math.sin(ofp.outAngle);
        const head = ofp.outAngle + Math.PI * 0.5;
        const tX = Math.cos(head);
        const tZ = Math.sin(head);

        const lxD = dx * ca + dz * sa;
        const lyD = -dx * sa + dz * ca;
        const rimAlongRay = 1 / (Math.hypot(lxD / rx, lyD / ry) || (1 / terraceR));

        let faceR = rimAlongRay + DATUM.CITY_SHELF_PAD + DATUM.CITY_SLOPE_LEN * 0.62;
        for (let rTest = rimAlongRay + 36; rTest <= rimAlongRay + 128; rTest += 4) {
            const ts = c.sc + dx * rTest;
            const tz = c.zc + dz * rTest;
            if (renderedTerrainH(c.V, ts, tz) <= fH - 0.25) {
                faceR = rTest;
                break;
            }
        }

        const faceS = c.sc + dx * faceR;
        const faceZ = c.zc + dz * faceR;
        if (trailEnd && Math.hypot(faceS - trailEnd[0], faceZ - trailEnd[1]) < 34) continue;

        const barrelLen = Math.max(10.0, faceR - rimAlongRay + 2.0);
        const barrelS = faceS - dx * (barrelLen * 0.5 - 0.3);
        const barrelZ = faceZ - dz * (barrelLen * 0.5 - 0.3);
        pushBox(barrelS, barrelZ, 6.4, tunnelH + 1.0, barrelLen, fH - 0.45, head, '#94a3b8', true);

        const beamSpan = Math.max(2.0, faceR - rimAlongRay);
        const beamMidR = rimAlongRay + beamSpan * 0.5;
        for (const side of [-1, 1]) {
            const bS = c.sc + dx * beamMidR + tX * (side * 2.35);
            const bZ = c.zc + dz * beamMidR + tZ * (side * 2.35);
            pushBox(bS, bZ, 0.72, 0.82, beamSpan + 0.6, fH - 0.35, head, '#7c8591', true);
        }

        const colFootBase = -7.5;
        for (const side of [-1, 1]) {
            const fColS = faceS + dx * 0.15 + tX * (side * 3.15);
            const fColZ = faceZ + dz * 0.15 + tZ * (side * 3.15);
            pushBox(fColS, fColZ, 0.95, (fH - 0.45) - colFootBase, 0.95, colFootBase, head, '#64748b', true);

            const mColS = faceS - dx * Math.min(4.8, barrelLen * 0.55) + tX * (side * 2.75);
            const mColZ = faceZ - dz * Math.min(4.8, barrelLen * 0.55) + tZ * (side * 2.75);
            const mTer = renderedTerrainH(c.V, mColS, mColZ);
            const mBot = mTer < DATUM.VALLEY_H - 0.6 ? colFootBase : Math.min(fH - 0.45, mTer - 1.2);
            pushBox(mColS, mColZ, 0.85, (fH - 0.45) - mBot, 0.85, mBot, head, '#64748b', true);
        }

        pushBox(faceS, faceZ, 7.4, 0.65, 0.9, rH + 0.05, head, '#cbd5e1', true);
        pushBox(faceS + tX * 2.72, faceZ + tZ * 2.72, 1.4, tunnelH + 0.6, 0.9, fH - 0.45, head, '#cbd5e1', true);
        pushBox(faceS - tX * 2.72, faceZ - tZ * 2.72, 1.4, tunnelH + 0.6, 0.9, fH - 0.45, head, '#cbd5e1', true);

        const mouthS = faceS + dx * 0.22;
        const mouthZ = faceZ + dz * 0.22;
        pushBox(mouthS, mouthZ, 4.04, tunnelH, 0.45, fH, head, '#0f172a', false);
        for (let gx = -1.44; gx <= 1.45; gx += 0.72) {
            const bs = mouthS + tX * gx + dx * 0.24;
            const bz = mouthZ + tZ * gx + dz * 0.24;
            pushBox(bs, bz, 0.10, tunnelH, 0.12, fH, head, '#64748b', false);
        }

        const apronLen = 4.8;
        const apronS = faceS + dx * (apronLen * 0.5);
        const apronZ = faceZ + dz * (apronLen * 0.5);
        const apronTer = renderedTerrainH(c.V, apronS, apronZ);
        const apronBase = apronTer < DATUM.VALLEY_H - 0.6
            ? colFootBase
            : Math.min(fH - 0.72, apronTer - 1.2);
        pushBox(apronS, apronZ, 5.08, fH - apronBase, apronLen, apronBase, head, '#5c6470', true);
        for (const side of [-1, 1]) {
            const w1S = faceS + dx * 1.05 + tX * (side * 2.28);
            const w1Z = faceZ + dz * 1.05 + tZ * (side * 2.28);
            pushBox(w1S, w1Z, 0.52, 1.55, 2.1, fH, head, '#cbd5e1', true);
            pushBox(w1S, w1Z, 0.60, 0.10, 2.14, fH + 1.55, head, '#64748b', false);
            const w2S = faceS + dx * 3.4 + tX * (side * 2.28);
            const w2Z = faceZ + dz * 3.4 + tZ * (side * 2.28);
            pushBox(w2S, w2Z, 0.52, 0.64, 2.8, fH, head, '#aeb6c2', true);
            pushBox(w2S, w2Z, 0.60, 0.08, 2.84, fH + 0.64, head, '#64748b', false);
        }

        const dropEndS = faceS + dx * 6.4;
        const dropEndZ = faceZ + dz * 6.4;
        const dropEndTer = renderedTerrainH(c.V, dropEndS, dropEndZ);

        // Smooth Curved Downhill Concrete Stormwater Flume (Hermite Spline + Ground-Clearance Check)
        const pStartS = faceS + dx * (apronLen - 0.02);
        const pStartZ = faceZ + dz * (apronLen - 0.02);
        let zRiv = Math.max(-15940, Math.min(15940, pStartZ));
        for (let it = 0; it < 3; it++) {
            const dsr = pStartS - riverS(zRiv, c.rs);
            const slp = (riverS(zRiv + 6, c.rs) - riverS(zRiv - 6, c.rs)) / 12;
            zRiv = Math.max(-15940, Math.min(15940, zRiv + (dsr * slp + (pStartZ - zRiv)) / (slp * slp + 1)));
        }
        const sRivC = riverS(zRiv, c.rs);
        const vToStartS = pStartS - sRivC;
        const vToStartZ = pStartZ - zRiv;
        const distToRiv = Math.hypot(vToStartS, vToStartZ);
        const endDirS = -vToStartS / Math.max(1, distToRiv);
        const endDirZ = -vToStartZ / Math.max(1, distToRiv);
        const dirDot = dx * endDirS + dz * endDirZ;

        let channelData = null;
        if (distToRiv > 26.0 && distToRiv < 1250.0 && dirDot > 0.12) {
            const pEndS = sRivC - endDirS * 22.8;
            const pEndZ = zRiv - endDirZ * 22.8;
            const chordLen = Math.hypot(pEndS - pStartS, pEndZ - pStartZ);
            const endSurfH = getRiverSurfaceAt(c.V, pEndZ);
            const endBedH = getRiverBedAt(c.V, pEndZ);

            const tanScale = Math.min(chordLen * 0.44, 88.0);
            const hermiteAt = (u) => {
                const u2 = u * u;
                const u3 = u2 * u;
                const h00 = 2 * u3 - 3 * u2 + 1;
                const h10 = u3 - 2 * u2 + u;
                const h01 = -2 * u3 + 3 * u2;
                const h11 = u3 - u2;
                return [
                    h00 * pStartS + h10 * (dx * tanScale) + h01 * pEndS + h11 * (endDirS * tanScale),
                    h00 * pStartZ + h10 * (dz * tanScale) + h01 * pEndZ + h11 * (endDirZ * tanScale)
                ];
            };

            const exactSurfaceAt = (ps, pz) => {
                const th = renderedTerrainH(c.V, ps, pz);
                const dR = perpRiverDist(ps, pz, c.rs);
                if (dR >= 94.0) return th;
                const bankTopH = Math.max(DATUM.VALLEY_H, th);
                if (dR >= 79.0) return Math.max(th, bankTopH + 0.055);
                const bH = getRiverBedAt(c.V, pz);
                const sH = getRiverSurfaceAt(c.V, pz);
                const prof = computeRiverBankProfile(dR, bH, sH, bankTopH, 0) + (dR >= 54.0 ? 0.04 : 0);
                return Math.max(th, prof);
            };

            const isBlockedForOpenFlume = (ps, pz) => {
                if (corridorDist(c.V, ps, pz) < 24) return true;
                if (c.V.dcs && c.V.dcs.some(dc => Math.hypot(ps - dc.s, pz - dc.z) < 108)) return true;
                if (c.V.farms && c.V.farms.some(fm => Math.hypot(ps - fm.s, pz - fm.z) < 118)) return true;
                if (c.V.stops && c.V.stops.some(st => Math.hypot(ps - st.s, pz - st.z) < 88)) return true;
                if (c.V.cs && c.V.cs.some(oc => oc !== c && Math.hypot(ps - oc.sc, pz - oc.zc) < (oc.terraceR || oc.r * 1.2) + 24)) return true;
                if (c.V.lakes && c.V.lakes.some(lk => Math.hypot(ps - lk.s, pz - lk.z) < lk.r * 1.08)) return true;
                if (c.V.v === 0 && Math.hypot(ps, pz - 26) < 42) return true;
                if (c.V.pathC) {
                    for (let pi = 0; pi < c.V.pathC.length - 1; pi++) {
                        if (segDist(ps, pz, c.V.pathC[pi][0], c.V.pathC[pi][1], c.V.pathC[pi + 1][0], c.V.pathC[pi + 1][1]) < 9) {
                            return true;
                        }
                    }
                }
                return false;
            };

            const nSteps = Math.max(8, Math.ceil(chordLen / 4.2));
            const rawPts = [];
            let totalLen = 0;
            for (let k = 0; k <= nSteps; k++) {
                const [ps, pz] = hermiteAt(k / nSteps);
                if (k > 0) totalLen += Math.hypot(ps - rawPts[k - 1].s, pz - rawPts[k - 1].z);
                rawPts.push({ s: ps, z: pz, cum: totalLen });
            }

            const crestDist = Math.max(10.0, totalLen - 32.0);
            const pts = [];

            for (let k = 0; k <= nSteps; k++) {
                const cur = rawPts[k];
                let tx, tz;
                if (k === 0) {
                    tx = dx; tz = dz;
                } else if (k === nSteps) {
                    tx = endDirS; tz = endDirZ;
                } else {
                    const prev = rawPts[k - 1];
                    const next = rawPts[k + 1];
                    const dl = Math.hypot(next.s - prev.s, next.z - prev.z) || 1;
                    tx = (next.s - prev.s) / dl;
                    tz = (next.z - prev.z) / dl;
                }
                const nx = -tz;
                const nz = tx;
                const ptHead = Math.atan2(tz, tx);

                const dRiv = perpRiverDist(cur.s, cur.z, c.rs);
                const surfC = exactSurfaceAt(cur.s, cur.z);
                const surfL = exactSurfaceAt(cur.s + nx * 2.15, cur.z + nz * 2.15);
                const surfR = exactSurfaceAt(cur.s - nx * 2.15, cur.z - nz * 2.15);
                const groundMax = Math.max(surfC, surfL, surfR);

                const uFlat = Math.min(1, cur.cum / crestDist);
                const yFlat = (fH - 0.04) + ((DATUM.VALLEY_H + 0.24) - (fH - 0.04)) * uFlat;
                let yBed = yFlat;

                if (dRiv < 54.0) {
                    const bankProfile = computeRiverBankProfile(dRiv, endBedH, endSurfH, yFlat, 0);
                    const proudLift = 0.16 * sstep(24.0, 31.0, dRiv);
                    const mouthDip = 0.16 * (1 - sstep(22.6, 25.4, dRiv));
                    yBed = Math.max(bankProfile, groundMax) + proudLift - mouthDip;
                }
                if (k > 0 && yBed > pts[k - 1].y) yBed = pts[k - 1].y;

                const terrainClipsFloor = k > 0 && dRiv >= 25.5 && groundMax > yBed - 0.01;
                pts.push({
                    s: cur.s,
                    z: cur.z,
                    y: yBed,
                    nx,
                    nz,
                    head: ptHead,
                    covered: k > 0 && (isBlockedForOpenFlume(cur.s, cur.z) || terrainClipsFloor)
                });
            }

            for (let k = 1; k < nSteps; k++) {
                if (!pts[k].covered && pts[k - 1].covered && pts[k + 1].covered) {
                    pts[k].covered = true;
                }
            }

            let runStart = -1;
            const emitOpenRun = (kA, kB) => {
                if (kB <= kA) return;
                appendFlumeBeam(flumeFloorVerts, pts, kA, kB, c.thv, -2.10, 2.10, pt => pt.y - 0.72, pt => pt.y + 0.04);
                for (const [w0, w1] of [[-2.54, -2.02], [2.02, 2.54]]) {
                    appendFlumeBeam(flumeWallVerts, pts, kA, kB, c.thv, w0, w1, pt => pt.y - 0.72, pt => pt.y + 0.68);
                    appendFlumeBeam(flumeCapVerts, pts, kA, kB, c.thv, w0 - 0.04, w1 + 0.04, pt => pt.y + 0.68, pt => pt.y + 0.76);
                }
                for (let k = kA; k < kB; k++) {
                    const a = pts[k];
                    const b = pts[k + 1];
                    const ms = (a.s + b.s) * 0.5;
                    const mz = (a.z + b.z) * 0.5;
                    const my = (a.y + b.y) * 0.5;
                    const segL = Math.hypot(b.s - a.s, b.z - a.z);
                    const sHead = Math.atan2(b.z - a.z, b.s - a.s);
                    const sCos = Math.cos(sHead);
                    const sSin = Math.sin(sHead);
                    const sNx = -sSin;
                    const sNz = sCos;
                    for (const side of [-1, 1]) {
                        boxCols.push(
                            ms + sNx * (side * 2.28),
                            mz + sNz * (side * 2.28),
                            segL * 0.55,
                            0.28,
                            my - 0.5,
                            my + 0.76,
                            sCos,
                            sSin
                        );
                    }
                }
            };

            for (let k = 0; k <= nSteps; k++) {
                if (!pts[k].covered) {
                    if (runStart < 0) runStart = k;
                } else if (runStart >= 0) {
                    emitOpenRun(runStart, k - 1);
                    runStart = -1;
                }
            }
            if (runStart >= 0) emitOpenRun(runStart, nSteps);

            for (let k = 0; k < nSteps; k++) {
                const a = pts[k];
                const b = pts[k + 1];
                if (a.covered !== b.covered) {
                    const p = a.covered ? b : a;
                    pushBox(p.s, p.z, 0.90, 1.35, 5.2, p.y - 0.35, p.head, '#cbd5e1', true);
                    pushBox(p.s, p.z, 1.00, 0.74, 3.85, p.y + 0.04, p.head, '#0f172a', false);
                }
            }

            const lastP = pts[nSteps];
            channelData = {
                pts,
                head: lastP.head,
                width: 3.92,
                endS: lastP.s,
                endZ: lastP.z,
                endY: endSurfH
            };
        }

        c.embankmentOutfalls.push({
            s: mouthS,
            z: mouthZ,
            outDx: dx,
            outDz: dz,
            head: ofp.outAngle,
            floorH: fH,
            dropH: channelData ? 0.04 : Math.max(0.8, fH - Math.max(-2.5, dropEndTer)),
            channel: channelData
        });
    }

    addFlumeMesh(grp, flumeFloorVerts, '#5c6470');
    addFlumeMesh(grp, flumeWallVerts, '#aeb6c2');
    addFlumeMesh(grp, flumeCapVerts, '#64748b');
}