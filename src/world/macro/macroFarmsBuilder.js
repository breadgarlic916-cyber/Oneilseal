/**
 * File: src/world/macro/macroFarmsBuilder.js
 * Distance-Streamed 3D Builder for Island Three's 28% Food-Secure Agricultural Belts
 *
 * Brings the broad macro farmland painted on the valley texture to life in 3D near the player:
 *  - City-Edge Hydroponic Glass Greenhouse Complexes (3% year-round fresh produce):
 *    pitched A-frame translucent glass houses with aluminum ribs & visible lush interior crop beds
 *  - Foothill Fruit Orchards & Pollinator Groves (5% hugging sunny lower Valley Spur slopes)
 *  - Staple Grain Silos, Irrigation Channels & Timber Windbreaks (18% grain + 2% fallow belts)
 */

import * as THREE from 'three';
import { mulberry } from '../../math.js';
import { renderedTerrainH } from '../terrain.js';
import { getCityAssets, placeAt, mkInst, addTrees } from '../assets.js';

let _ghRoofGeo = null;
let _ghGlassMat = null;

function getGreenhouseSharedAssets() {
    if (!_ghRoofGeo) {
        // Unit pitched A-frame gable roof prism: X in [-0.5..+0.5] (span), Y in [0..1] (rise), Z in [-0.5..+0.5] (length)
        const v = [
            // -X sloped roof pane
            -0.5, 0, -0.5,   -0.5, 0,  0.5,    0.0, 1,  0.5,
            -0.5, 0, -0.5,    0.0, 1,  0.5,    0.0, 1, -0.5,
            // +X sloped roof pane
             0.5, 0,  0.5,    0.5, 0, -0.5,    0.0, 1, -0.5,
             0.5, 0,  0.5,    0.0, 1, -0.5,    0.0, 1,  0.5,
            // -Z triangular gable end
            -0.5, 0, -0.5,    0.0, 1, -0.5,    0.5, 0, -0.5,
            // +Z triangular gable end
             0.5, 0,  0.5,    0.0, 1,  0.5,   -0.5, 0,  0.5
        ];
        _ghRoofGeo = new THREE.BufferGeometry();
        _ghRoofGeo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
        _ghRoofGeo.computeVertexNormals();
    }
    if (!_ghGlassMat) {
        _ghGlassMat = new THREE.MeshStandardMaterial({
            color: 0xdbeafe,
            transparent: true,
            opacity: 0.36,
            roughness: 0.12,
            metalness: 0.25,
            depthWrite: false,
            side: THREE.DoubleSide
        });
    }
    return { ghRoofGeo: _ghRoofGeo, ghGlassMat: _ghGlassMat };
}

export function buildMacroAgriZone(zone, parent) {
    const A = getCityAssets();
    const V = zone.V;
    const thv = zone.thv;
    const grp = new THREE.Group();
    const rnd = mulberry((zone.v + 1) * 4099 + Math.round(zone.s + zone.z) * 17);

    const boxes = [];
    const metals = [];
    const cyls = [];
    const glassWalls = [];
    const glassRoofs = [];
    const glows = [];
    const trees = [];
    const boxCols = [];

    const hAt = (s, z) => renderedTerrainH(V, s, z);

    if (zone.kind === 'hydroponic') {
        // Year-Round Controlled Glass Botanical Greenhouse Complex (2 x 4 pitched glass halls + packhouse)
        const cols = 2;
        const rows = 4;
        const spX = 56;
        const spZ = 44;
        const houseW = 42; // along S
        const houseD = 30; // along Z
        const curbH = 0.85;
        const wallH = 4.10;
        const peakH = 2.60;

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const gs = zone.s + (c - 0.5) * spX;
                const gz = zone.z + (r - 1.5) * spZ + 12;
                const gH = hAt(gs, gz);

                // Grounded concrete stem wall & interior service floor
                boxes.push([gs, gz, houseW, curbH, houseD, gH - 0.15, 0, '#94a3b8']);
                boxes.push([gs, gz, houseW - 1.4, 0.12, houseD - 1.4, gH + curbH - 0.16, 0, '#475569']);

                // 4 Lush interior hydroponic crop rows clearly visible through the glass walls & pitched roof!
                for (let rowIdx = 0; rowIdx < 4; rowIdx++) {
                    const rz = gz + (rowIdx - 1.5) * 6.0;
                    // Raised hydroponic tray trough
                    boxes.push([gs, rz, houseW - 5.2, 0.72, 3.0, gH + curbH - 0.05, 0, '#cbd5e1']);
                    // Dense leafy green crop canopy atop each trough
                    const cropCol = (rowIdx + r + c) % 2 === 0 ? '#16a34a' : '#22c55e';
                    boxes.push([gs, rz, houseW - 5.8, 0.92, 2.7, gH + curbH + 0.67, 0, cropCol]);
                }

                // Subtle overhead interior LED grow-light bars along the rafters
                for (const lz of [-6.0, 6.0]) {
                    glows.push([gs, gz + lz, houseW - 6.0, 0.18, 0.35, gH + curbH + wallH - 0.15, 0]);
                }

                // Dark anodized aluminum structural ribs, end mullions, eave beams & roof ridge beam
                const halfW = houseW * 0.5 - 0.25;
                const halfD = houseD * 0.5 - 0.25;
                const eaveY = gH + curbH + wallH - 0.15;
                // Eave purlins along S
                for (const dz of [-halfD, halfD]) {
                    metals.push([gs, gz + dz, houseW - 0.3, 0.24, 0.24, eaveY - 0.12, 0, '#334155']);
                }
                // Central ridge beam along S (roof pitches along Z -> rotate roof 90 deg!)
                metals.push([gs, gz, houseW - 0.2, 0.28, 0.28, eaveY + peakH - 0.14, 0, '#334155']);
                // Vertical perimeter frame mullions every 10 m
                for (const mx of [-halfW, -halfW * 0.5, 0, halfW * 0.5, halfW]) {
                    for (const dz of [-halfD, halfD]) {
                        metals.push([gs + mx, gz + dz, 0.22, wallH, 0.22, gH + curbH - 0.15, 0, '#475569']);
                    }
                }
                // End-wall entry door frame on the central aisle side
                const aisleSide = c === 0 ? 1 : -1;
                metals.push([gs + aisleSide * (halfW + 0.05), gz, 0.24, 2.8, 3.2, gH + curbH - 0.15, 0, '#1e293b']);

                // Translucent glazed glass walls & pitched A-frame glass roof (span = houseD along Z, length = houseW along S!)
                glassWalls.push([gs, gz, houseW - 0.6, wallH, houseD - 0.6, gH + curbH - 0.15, 0]);
                glassRoofs.push([gs, gz, houseD - 0.4, peakH, houseW - 0.4, eaveY, Math.PI * 0.5]);

                boxCols.push(gs, gz, houseW * 0.5, houseD * 0.5, gH, eaveY + peakH, 1, 0);
            }
        }

        // Operations Packhouse & Twin Rainwater/Nutrient Cisterns on the South (-Z) service apron
        const pZ = zone.z - 98;
        const chH = hAt(zone.s, pZ);
        boxes.push([zone.s - 10, pZ, 38, 6.8, 18, chH - 0.1, 0, '#e2e8f0']);
        boxes.push([zone.s - 10, pZ, 39.4, 0.65, 19.4, chH + 6.7, 0, '#475569']);
        // Blue receiving bay door on North face facing greenhouses
        boxes.push([zone.s - 10, pZ + 9.05, 5.2, 4.2, 0.28, chH, 0, '#0284c7']);
        boxCols.push(zone.s - 10, pZ, 19.0, 9.0, chH, chH + 7.35, 1, 0);

        for (let ti = 0; ti < 2; ti++) {
            const ts = zone.s + 22 + ti * 14;
            const tH = hAt(ts, pZ);
            cyls.push([ts, pZ, 5.4, 9.5, 5.4, tH - 0.1, '#cbd5e1']);
            cyls.push([ts, pZ, 5.8, 0.8, 5.8, tH + 9.4, '#475569']);
            boxCols.push(ts, pZ, 5.6, 5.6, tH, tH + 10.2, 1, 0);
        }
    } else if (zone.kind === 'orchard') {
        // Neat sunlit Orchard & Vineyard tree rows following lower Valley Spur slopes
        const stepS = 34;
        const stepZ = 38;
        const halfS = Math.min(240, zone.wS * 0.42);
        const halfZ = Math.min(340, zone.dZ * 0.42);
        for (let ds = -halfS; ds <= halfS; ds += stepS) {
            for (let dz = -halfZ; dz <= halfZ; dz += stepZ) {
                if (rnd() < 0.16) continue;
                const ts = zone.s + ds + (rnd() - 0.5) * 6;
                const tz = zone.z + dz + (rnd() - 0.5) * 6;
                const gH = hAt(ts, tz);
                if (gH < 0.5 || gH > 34) continue;
                trees.push([ts, tz, 4.8 + rnd() * 2.4, 0, gH]);
            }
        }
        // Orchard sorting barn on flat edge
        const bS = zone.s, bZ = zone.z - halfZ - 26;
        const bH = hAt(bS, bZ);
        boxes.push([bS, bZ, 26, 7.2, 16, bH, 0, '#8c3b2b']);
        boxes.push([bS, bZ, 27.5, 0.8, 17.5, bH + 7.2, 0, '#cbd5e1']);
        boxCols.push(bS, bZ, 13.0, 8.0, bH, bH + 8.0, 1, 0);
    } else {
        // Staple Grain Belt (`grain`) or Fallow Soil-Rotation Reserve (`fallow`):
        // Twin Grain Silo cluster + equipment barn + perimeter shelterbelt trees
        const cS = zone.s;
        const cZ = zone.z;
        const gH = hAt(cS, cZ);
        if (zone.kind === 'grain') {
            for (let k = -1; k <= 1; k++) {
                const ss = cS + k * 14.5;
                cyls.push([ss, cZ, 6.2, 22.0, 6.2, gH, '#cbd5e1']);
                cyls.push([ss, cZ, 6.6, 1.4, 6.6, gH + 22.0, '#64748b']);
                boxCols.push(ss, cZ, 6.4, 6.4, gH, gH + 23.4, 1, 0);
            }
            boxes.push([cS, cZ + 22, 34, 8.0, 18, gH, 0, '#9a4630']);
            boxes.push([cS, cZ + 22, 35.5, 0.9, 19.5, gH + 8.0, 0, '#94a3b8']);
            boxCols.push(cS, cZ + 22, 17.0, 9.0, gH, gH + 8.9, 1, 0);
        }
        // Perimeter windbreak tree line along North & South field borders
        const halfS = Math.min(280, zone.wS * 0.44);
        const halfZ = Math.min(360, zone.dZ * 0.44);
        for (const sz of [-1, 1]) {
            for (let ds = -halfS; ds <= halfS; ds += 38) {
                const ts = cS + ds;
                const tz = cZ + sz * halfZ;
                const tH = hAt(ts, tz);
                if (tH > 0.5) trees.push([ts, tz, 9 + rnd() * 5, 1, tH]);
            }
        }
    }

    const mB = mkInst(grp, A.box, A.rMat, boxes.length);
    boxes.forEach((b, i) => placeAt(mB, i, thv, b[0], b[1], b[5], b[2], b[3], b[4], b[6], b[7]));
    if (metals.length) {
        const mM = mkInst(grp, A.box, A.metalMat, metals.length);
        metals.forEach((b, i) => placeAt(mM, i, thv, b[0], b[1], b[5], b[2], b[3], b[4], b[6], b[7]));
    }
    const mC = mkInst(grp, A.cyl, A.metalMat, cyls.length);
    cyls.forEach((c, i) => placeAt(mC, i, thv, c[0], c[1], c[5], c[2], c[3], c[4], 0, c[6]));
    const mG = mkInst(grp, A.box, A.cyanGlow, glows.length);
    glows.forEach((gl, i) => placeAt(mG, i, thv, gl[0], gl[1], gl[5], gl[2], gl[3], gl[4], gl[6]));
    if (glassWalls.length || glassRoofs.length) {
        const { ghRoofGeo, ghGlassMat } = getGreenhouseSharedAssets();
        if (glassWalls.length) {
            const mGW = mkInst(grp, A.box, ghGlassMat, glassWalls.length);
            mGW.renderOrder = 2;
            glassWalls.forEach((g, i) => placeAt(mGW, i, thv, g[0], g[1], g[5], g[2], g[3], g[4], g[6]));
        }
        if (glassRoofs.length) {
            const mGR = mkInst(grp, ghRoofGeo, ghGlassMat, glassRoofs.length);
            mGR.renderOrder = 3;
            glassRoofs.forEach((g, i) => placeAt(mGR, i, thv, g[0], g[1], g[5], g[2], g[3], g[4], g[6]));
        }
    }
    addTrees(grp, thv, trees);

    zone.built = grp;
    zone.boxCols = new Float32Array(boxCols);
    parent.add(grp);
}

export function disposeMacroAgriZone(zone) {
    if (!zone || !zone.built) return;
    if (zone.built.parent) zone.built.parent.remove(zone.built);
    zone.built.traverse(o => {
        if (o.isInstancedMesh) o.dispose && o.dispose();
        else if (o.isMesh && o.geometry && o.geometry !== _ghRoofGeo) o.geometry.dispose();
    });
    zone.built = null;
    zone.boxCols = null;
}
