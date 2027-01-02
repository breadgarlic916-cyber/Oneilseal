/**
 * Approach B Hydrology Engine:
 *  - Live 3D Flowing Terraced River Water (6 reaches per valley sloping -1.0 m -> -3.0 m,
 *    running continuously from z = -15996 to +15996 right into the sealed end-cap conduits)
 *  - High-Resolution Smooth Curved Riverbed & Shoreline Bank Mesh (+-80 m opaque + feathered
 *    grass skirt out to +-94 m, zero coarse-terrain zig-zags, zero city-terrace drainage dips)
 *  - Live 1D Rain + City Storm-Drain Runoff Flow & Storm-Surge Simulation (1.75 -> 7.8 m/s)
 *  - Streamed Clip-Free Hydro-Pump & Spillway Stations (concrete weir dams, wing walls,
 *    turbine pump halls, control houses, walkable steel footbridges, and downstream-aligned
 *    3D turquoise spillway chutes with feathered whitewater foam plumes)
 */

import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { world, timeState, weatherState } from '../state.js';
import { riverS, sstep } from '../math.js';
import {
    DATUM,
    getRiverSurfaceAt,
    getRiverBedAt,
    computeRiverBankProfile,
    renderedTerrainH
} from './terrain.js';
import { riverHeadingAt } from './hydrologyPlan.js';
import { getCityAssets, placeAt, positionOnCylinder, mkInst, mkLamps } from './assets.js';
import { cityWorldSignedRimDist } from './macro/islandMacroGeometry.js';

let riverWaterTex = null;
let riverWaterMat = null;
let foamTex = null;
let foamMat = null;
let waterfallFoamMat = null;
let spillwayWaterMat = null;
let bankOpaqueMat = null;
let bankFeatherMat = null;

/**
 * Shared animated river water & downstream-aligned spillway/waterfall whitewater materials.
 * Exported so Overwalk Sanctuary Parks share the exact live-scrolling cylinder water system!
 */
export function getRiverWaterMaterials() {
    if (riverWaterMat && foamMat && waterfallFoamMat && spillwayWaterMat) {
        return { riverWaterMat, foamMat, waterfallFoamMat, spillwayWaterMat };
    }

    // 1. Flowing azure river surface texture (V axis = downstream along river)
    const W = 256;
    const H = 256;
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const ctx = cv.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, W, 0);
    grad.addColorStop(0.00, '#3a86d6');
    grad.addColorStop(0.10, '#2370c4');
    grad.addColorStop(0.50, '#1c5fb0');
    grad.addColorStop(0.90, '#2370c4');
    grad.addColorStop(1.00, '#3a86d6');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle downstream current ripples (V = Y axis)
    for (let i = 0; i < 240; i++) {
        const x = 10 + ((i * 53) % (W - 20));
        const y = (i * 97) % H;
        const w = 2 + (i % 3);
        const h = 18 + (i % 5) * 9;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(191, 226, 255, 0.22)' : 'rgba(125, 195, 252, 0.14)';
        ctx.fillRect(x, y, w, h);
        if (y + h > H) ctx.fillRect(x, 0, w, (y + h) - H);
    }

    // Delicate aerated edge foam strictly on the outermost 2.5% border (hugs concrete canal walls,
    // tucks cleanly underneath the sloped wilderness riverbank with zero mid-channel stripes)
    const leftEdge = ctx.createLinearGradient(0, 0, 7, 0);
    leftEdge.addColorStop(0.0, 'rgba(224, 242, 254, 0.42)');
    leftEdge.addColorStop(1.0, 'rgba(224, 242, 254, 0.0)');
    ctx.fillStyle = leftEdge;
    ctx.fillRect(0, 0, 7, H);

    const rightEdge = ctx.createLinearGradient(W - 7, 0, W, 0);
    rightEdge.addColorStop(0.0, 'rgba(224, 242, 254, 0.0)');
    rightEdge.addColorStop(1.0, 'rgba(224, 242, 254, 0.42)');
    ctx.fillStyle = rightEdge;
    ctx.fillRect(W - 7, 0, 7, H);

    riverWaterTex = new THREE.CanvasTexture(cv);
    riverWaterTex.wrapS = THREE.ClampToEdgeWrapping;
    riverWaterTex.wrapT = THREE.RepeatWrapping;
    riverWaterTex.anisotropy = 8;

    riverWaterMat = new THREE.MeshStandardMaterial({
        map: riverWaterTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0.84,
        roughness: 0.14,
        metalness: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false
    });
    riverWaterMat.userData.shared = true;

    spillwayWaterMat = new THREE.MeshStandardMaterial({
        map: riverWaterTex,
        color: 0x93c5fd,
        transparent: true,
        opacity: 0.90,
        roughness: 0.14,
        metalness: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false
    });
    spillwayWaterMat.userData.shared = true;

    // 2. Downstream-aligned whitewater spillway foam texture (streaks run strictly along V/Y)
    const fc = document.createElement('canvas');
    fc.width = 128;
    fc.height = 128;
    const fx = fc.getContext('2d');
    fx.clearRect(0, 0, 128, 128);

    const fGrad = fx.createLinearGradient(0, 0, 128, 0);
    fGrad.addColorStop(0.00, 'rgba(224, 242, 254, 0.0)');
    fGrad.addColorStop(0.12, 'rgba(224, 242, 254, 0.65)');
    fGrad.addColorStop(0.50, 'rgba(240, 249, 255, 0.82)');
    fGrad.addColorStop(0.88, 'rgba(224, 242, 254, 0.65)');
    fGrad.addColorStop(1.00, 'rgba(224, 242, 254, 0.0)');
    fx.fillStyle = fGrad;
    fx.fillRect(0, 0, 128, 128);

    for (let i = 0; i < 140; i++) {
        const x = 8 + ((i * 29) % 112);
        const y = (i * 47) % 128;
        const w = 2 + (i % 3);
        const h = 16 + (i % 5) * 9;
        fx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.78)' : 'rgba(186, 230, 253, 0.45)';
        fx.fillRect(x, y, w, h);
        if (y + h > 128) fx.fillRect(x, 0, w, (y + h) - 128);
    }

    foamTex = new THREE.CanvasTexture(fc);
    foamTex.wrapS = THREE.ClampToEdgeWrapping;
    foamTex.wrapT = THREE.RepeatWrapping;
    foamTex.anisotropy = 4;

    foamMat = new THREE.MeshBasicMaterial({
        map: foamTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0.80,
        blending: THREE.AdditiveBlending,
        vertexColors: true,
        side: THREE.DoubleSide,
        depthWrite: false
    });
    foamMat.userData.shared = true;

    waterfallFoamMat = new THREE.MeshBasicMaterial({
        map: foamTex,
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.68,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false
    });
    waterfallFoamMat.userData.shared = true;

    return { riverWaterMat, foamMat, waterfallFoamMat, spillwayWaterMat };
}

/**
 * Shared isotropic micro-speckle materials for the high-resolution smooth curved riverbanks
 * (opaque inner bed/shoreline out to +-80 m + soft alpha-feathered grass skirt from 79 -> 94 m).
 */
function getRiverBankMaterials() {
    if (bankOpaqueMat && bankFeatherMat) {
        return { bankOpaqueMat, bankFeatherMat };
    }

    const N = 128;
    const cv = document.createElement('canvas');
    cv.width = cv.height = N;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#efefef';
    ctx.fillRect(0, 0, N, N);
    for (let i = 0; i < 900; i++) {
        const x = (i * 53 + (i >> 3) * 19) % N;
        const y = (i * 97 + (i >> 2) * 31) % N;
        const v = 224 + ((i * 17) % 30);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, y, 2, 2);
    }
    const speckleTex = new THREE.CanvasTexture(cv);
    speckleTex.wrapS = THREE.RepeatWrapping;
    speckleTex.wrapT = THREE.RepeatWrapping;
    speckleTex.anisotropy = 4;

    bankOpaqueMat = new THREE.MeshStandardMaterial({
        map: speckleTex,
        vertexColors: true,
        roughness: 0.92,
        metalness: 0.04,
        side: THREE.DoubleSide
    });

    // Horizontal alpha-fade mask (U = 0 opaque inner seam -> U = 1 transparent outer grass feather)
    const af = document.createElement('canvas');
    af.width = 64;
    af.height = 16;
    const ax = af.getContext('2d');
    const ag = ax.createLinearGradient(0, 0, 64, 0);
    ag.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    ag.addColorStop(0.45, 'rgba(255, 255, 255, 0.75)');
    ag.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    ax.fillStyle = ag;
    ax.fillRect(0, 0, 64, 16);
    const alphaTex = new THREE.CanvasTexture(af);
    alphaTex.wrapS = THREE.ClampToEdgeWrapping;
    alphaTex.wrapT = THREE.RepeatWrapping;

    bankFeatherMat = new THREE.MeshStandardMaterial({
        map: speckleTex,
        alphaMap: alphaTex,
        vertexColors: true,
        transparent: true,
        roughness: 0.92,
        metalness: 0.04,
        side: THREE.DoubleSide,
        depthWrite: false
    });

    return { bankOpaqueMat, bankFeatherMat };
}

/**
 * Helper: vertex color across the smooth riverbank cross-section
 * (dark submerged riverbed silt -> wet sandy shoreline -> warm dry cobble -> natural valley turf).
 */
function bankColorForLat(absLat, pumpT, outCol) {
    const shoreW = 24.5 - pumpT * 2.9;
    const crestW = 33.5 - pumpT * 9.8;
    const grassW = 46.0 - pumpT * 14.0;

    if (absLat <= 16.5) {
        outCol.setRGB(0.24, 0.26, 0.24); // submerged cobble/silt bed
    } else if (absLat <= shoreW) {
        const t = sstep(16.5, shoreW, absLat);
        outCol.setRGB(0.24 + 0.24 * t, 0.26 + 0.20 * t, 0.24 + 0.14 * t);
    } else if (absLat <= crestW) {
        const t = sstep(shoreW, crestW, absLat);
        outCol.setRGB(0.48 + 0.06 * t, 0.46 + 0.04 * t, 0.38 + 0.01 * t); // sandy earth bank
    } else if (absLat <= grassW) {
        const t = sstep(crestW, grassW, absLat);
        outCol.setRGB(0.54 - 0.30 * t, 0.50 - 0.01 * t, 0.39 - 0.11 * t); // earth -> valley turf blend
    } else {
        outCol.setRGB(0.24, 0.49, 0.28); // matches natural valley grass green
    }
}

/**
 * Build (or rebuild) the 3D water surface, opaque smooth riverbank, and feathered grass skirt
 * for a single river reach. Used both at cylinder startup and live when a city terrace expands!
 */
function buildSingleReachMeshes(V, reach, riverGroup) {
    const R = CONFIG.RADIUS;
    const { riverWaterMat } = getRiverWaterMaterials();
    const { bankOpaqueMat, bankFeatherMat } = getRiverBankMaterials();
    const bankLats = [-80, -64, -54, -42, -33.5, -24.5, -21.6, -16.5, 0, 16.5, 21.6, 24.5, 33.5, 42, 54, 64, 80];
    const nCols = bankLats.length;
    const tmpCol = new THREE.Color();

    const zA = reach.zStart;
    const zB = reach.zEnd;
    const spanZ = zB - zA;
    const steps = Math.max(40, Math.ceil(spanZ / 22));

    const wPos = [];
    const wNorm = [];
    const wUV = [];
    const wIdx = [];

    const bPos = [];
    const bCol = [];
    const bUV = [];
    const bIdx = [];

    const fPos = [];
    const fCol = [];
    const fUV = [];
    const fIdx = [];
    let fVertCursor = 0;

    let cumLen = 0;
    let prevS = riverS(zA, V.rs);
    let prevZ = zA;

    for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const z = zA + spanZ * u;
        const sC = riverS(z, V.rs);
        if (i > 0) {
            cumLen += Math.hypot(sC - prevS, z - prevZ);
        }
        prevS = sC;
        prevZ = z;

        const head = riverHeadingAt(z, V.rs);
        const nx = -Math.sin(head);
        const nz = Math.cos(head);

        let urbanT = 0;
        if (V.cs) {
            for (let ci = 0; ci < V.cs.length; ci++) {
                const c = V.cs[ci];
                const rimD = cityWorldSignedRimDist(c, sC, z);
                if (rimD < 34) {
                    const ut = 1 - sstep(-4, 34, rimD);
                    if (ut > urbanT) urbanT = ut;
                }
            }
        }
        let pumpT = 0;
        if (V.hydro.pumps) {
            for (let pi = 0; pi < V.hydro.pumps.length; pi++) {
                const dzP = Math.abs(z - V.hydro.pumps[pi].z);
                if (dzP < 78) {
                    const pt = 1 - sstep(28, 78, dzP);
                    if (pt > pumpT) pumpT = pt;
                }
            }
        }

        const surfH = reach.surfaceTopH + (reach.surfaceBotH - reach.surfaceTopH) * u;
        const bedH = surfH - reach.bedDepth;

        const narrowT = Math.max(urbanT, pumpT);
        const waterHW = 28.0 - 6.2 * narrowT;
        const rrW = R - surfH;
        const vWater = cumLen / 36;

        for (let side = 0; side < 2; side++) {
            const lat = side === 0 ? -waterHW : waterHW;
            const ws = sC + nx * lat;
            const wz = z + nz * lat;
            const th = V.thv + ws / R;
            wPos.push(Math.sin(th) * rrW, -Math.cos(th) * rrW, wz);
            wNorm.push(-Math.sin(th), Math.cos(th), 0);
            wUV.push(side, vWater);
        }
        if (i > 0) {
            const a = (i - 1) * 2;
            wIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }

        const vBank = cumLen / 32;
        for (let cIdx = 0; cIdx < nCols; cIdx++) {
            const lat = bankLats[cIdx];
            const absLat = Math.abs(lat);
            const ps = sC + nx * lat;
            const pz = z + nz * lat;
            const th = V.thv + ps / R;

            let insideCityDeck = false;
            if (V.cs) {
                for (let ci = 0; ci < V.cs.length; ci++) {
                    const c = V.cs[ci];
                    if (cityWorldSignedRimDist(c, ps, pz) < -0.8) {
                        insideCityDeck = true;
                        break;
                    }
                }
            }

            const terH = renderedTerrainH(V, ps, pz);
            let bh;
            if (insideCityDeck && absLat > 21.4) {
                bh = bedH - 0.4;
            } else {
                const bankTopH = Math.max(DATUM.VALLEY_H, terH);
                bh = computeRiverBankProfile(absLat, bedH, surfH, bankTopH, pumpT);
                if (absLat >= 54) bh += 0.04;
            }

            const rrB = R - bh;
            bPos.push(Math.sin(th) * rrB, -Math.cos(th) * rrB, pz);
            bankColorForLat(absLat, pumpT, tmpCol);
            bCol.push(tmpCol.r, tmpCol.g, tmpCol.b);
            bUV.push(absLat / 18, vBank);
        }
        if (i > 0) {
            const r0 = (i - 1) * nCols;
            const r1 = i * nCols;
            for (let cIdx = 0; cIdx < nCols - 1; cIdx++) {
                bIdx.push(
                    r0 + cIdx, r0 + cIdx + 1, r1 + cIdx,
                    r0 + cIdx + 1, r1 + cIdx + 1, r1 + cIdx
                );
            }
        }

        for (const sgn of [-1, 1]) {
            const inLat = sgn * 79.0;
            const outLat = sgn * 94.0;
            const pInS = sC + nx * inLat;
            const pInZ = z + nz * inLat;
            const pOutS = sC + nx * outLat;
            const pOutZ = z + nz * outLat;

            let hideSkirt = false;
            if (V.cs) {
                for (let ci = 0; ci < V.cs.length; ci++) {
                    const c = V.cs[ci];
                    if (
                        cityWorldSignedRimDist(c, pInS, pInZ) < 2 ||
                        cityWorldSignedRimDist(c, pOutS, pOutZ) < 2
                    ) {
                        hideSkirt = true;
                        break;
                    }
                }
            }

            const hIn = hideSkirt ? (bedH - 1.5) : (Math.max(DATUM.VALLEY_H, renderedTerrainH(V, pInS, pInZ)) + 0.055);
            const hOut = hideSkirt ? (bedH - 1.5) : (Math.max(DATUM.VALLEY_H, renderedTerrainH(V, pOutS, pOutZ)) + 0.055);
            const thIn = V.thv + pInS / R;
            const thOut = V.thv + pOutS / R;
            const rrIn = R - hIn;
            const rrOut = R - hOut;

            fPos.push(
                Math.sin(thIn) * rrIn, -Math.cos(thIn) * rrIn, pInZ,
                Math.sin(thOut) * rrOut, -Math.cos(thOut) * rrOut, pOutZ
            );
            fCol.push(0.24, 0.49, 0.28, 0.24, 0.49, 0.28);
            fUV.push(0.0, vBank, 1.0, vBank);
        }

        if (i > 0) {
            const prevBase = fVertCursor - 4;
            const curBase = fVertCursor;
            fIdx.push(
                prevBase + 0, prevBase + 1, curBase + 0,
                prevBase + 1, curBase + 1, curBase + 0,
                prevBase + 2, curBase + 2, prevBase + 3,
                prevBase + 3, curBase + 2, curBase + 3
            );
        }
        fVertCursor += 4;
    }

    const bGeo = new THREE.BufferGeometry();
    bGeo.setAttribute('position', new THREE.Float32BufferAttribute(bPos, 3));
    bGeo.setAttribute('color', new THREE.Float32BufferAttribute(bCol, 3));
    bGeo.setAttribute('uv', new THREE.Float32BufferAttribute(bUV, 2));
    bGeo.setIndex(bIdx);
    bGeo.computeVertexNormals();
    const bMesh = new THREE.Mesh(bGeo, bankOpaqueMat);
    bMesh.frustumCulled = false;
    bMesh.renderOrder = 0;
    riverGroup.add(bMesh);

    const fGeo = new THREE.BufferGeometry();
    fGeo.setAttribute('position', new THREE.Float32BufferAttribute(fPos, 3));
    fGeo.setAttribute('color', new THREE.Float32BufferAttribute(fCol, 3));
    fGeo.setAttribute('uv', new THREE.Float32BufferAttribute(fUV, 2));
    fGeo.setIndex(fIdx);
    fGeo.computeVertexNormals();
    const fMesh = new THREE.Mesh(fGeo, bankFeatherMat);
    fMesh.frustumCulled = false;
    fMesh.renderOrder = 1;
    riverGroup.add(fMesh);

    const wGeo = new THREE.BufferGeometry();
    wGeo.setAttribute('position', new THREE.Float32BufferAttribute(wPos, 3));
    wGeo.setAttribute('normal', new THREE.Float32BufferAttribute(wNorm, 3));
    wGeo.setAttribute('uv', new THREE.Float32BufferAttribute(wUV, 2));
    wGeo.setIndex(wIdx);
    const wMesh = new THREE.Mesh(wGeo, riverWaterMat);
    wMesh.frustumCulled = false;
    wMesh.renderOrder = 2;
    riverGroup.add(wMesh);

    reach.mesh = wMesh;
    reach.bankMesh = bMesh;
    reach.featherMesh = fMesh;
    reach.parentGroup = riverGroup;
}

/**
 * Rebuild any river reaches overlapping `[zMin, zMax]` after a live city terrace expansion.
 */
export function rebuildValleyRiverReachesInRange(V, zMin, zMax) {
    if (!V || !V.hydro || !V.hydro.reaches) return;
    for (let rIdx = 0; rIdx < V.hydro.reaches.length; rIdx++) {
        const reach = V.hydro.reaches[rIdx];
        if (reach.zEnd < zMin || reach.zStart > zMax) continue;
        const parent = reach.parentGroup;
        if (!parent) continue;
        for (const m of [reach.mesh, reach.bankMesh, reach.featherMesh]) {
            if (!m) continue;
            if (m.parent) m.parent.remove(m);
            if (m.geometry) m.geometry.dispose();
        }
        buildSingleReachMeshes(V, reach, parent);
    }
}

/**
 * Build all 6 live terraced flowing river water reaches + high-resolution smooth curved
 * riverbanks for all 3 valleys of a cylinder.
 */
export function buildValleyRivers(group, valleys) {
    const riverGroup = new THREE.Group();
    riverGroup.name = 'ValleyRivers';

    for (let vIdx = 0; vIdx < valleys.length; vIdx++) {
        const V = valleys[vIdx];
        if (!V.hydro || !V.hydro.reaches) continue;
        for (let rIdx = 0; rIdx < V.hydro.reaches.length; rIdx++) {
            buildSingleReachMeshes(V, V.hydro.reaches[rIdx], riverGroup);
        }
    }

    group.add(riverGroup);
    group.userData.riverGroup = riverGroup;
}

/**
 * Create a sloped 3D turquoise spillway cascade chute + downstream-flowing feathered
 * whitewater foam plume in station local space (+X = downstream, +Y = up, +Z = across channel).
 */
function createSpillwayCascadeMesh(chuteWidth, crestY, tailY) {
    const { spillwayWaterMat, foamMat } = getRiverWaterMaterials();
    const grp = new THREE.Group();
    const hw = chuteWidth * 0.5;

    // 1. Sloped 3D turquoise water sheet cascading down the concrete weir face (x = 1.6 -> 11.8)
    const steps = 10;
    const sPos = [];
    const sUV = [];
    const sIdx = [];
    let cum = 0;
    let pX = 1.6;
    let pY = crestY;

    for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = 1.6 + u * 10.2;
        const y = crestY + (tailY - crestY) * (u * u * (3 - 2 * u));
        if (i > 0) cum += Math.hypot(x - pX, y - pY);
        pX = x;
        pY = y;

        sPos.push(x, y, -hw, x, y, hw);
        sUV.push(0.0, cum / 6.0, 1.0, cum / 6.0);
        if (i > 0) {
            const a = (i - 1) * 2;
            sIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.Float32BufferAttribute(sPos, 3));
    sGeo.setAttribute('uv', new THREE.Float32BufferAttribute(sUV, 2));
    sGeo.setIndex(sIdx);
    sGeo.computeVertexNormals();
    const sMesh = new THREE.Mesh(sGeo, spillwayWaterMat);
    sMesh.renderOrder = 3;
    grp.add(sMesh);

    // 2. Downstream-flowing feathered additive whitewater foam plume (chute + tailrace boil x = 2.0 -> 26.0)
    const fSteps = 14;
    const fPos = [];
    const fCol = [];
    const fUV = [];
    const fIdx = [];
    let fCum = 0;
    let fpX = 2.0;
    let fpY = crestY + 0.08;

    for (let i = 0; i <= fSteps; i++) {
        const u = i / fSteps;
        let x, y, alpha;
        if (u <= 0.45) {
            const a = u / 0.45;
            x = 2.0 + a * 9.8;
            y = crestY + (tailY - crestY) * (a * a * (3 - 2 * a)) + 0.09;
            alpha = 0.25 + 0.75 * a;
        } else {
            const b = (u - 0.45) / 0.55;
            x = 11.8 + b * 14.2;
            y = tailY + 0.08 * (1 - b);
            alpha = (1 - b) * (1 - b);
        }
        if (i > 0) fCum += Math.hypot(x - fpX, y - fpY);
        fpX = x;
        fpY = y;

        const wNow = hw * (0.94 + 0.08 * Math.sin(u * Math.PI));
        fPos.push(x, y, -wNow, x, y, wNow);
        fCol.push(alpha, alpha, alpha, alpha, alpha, alpha);
        fUV.push(0.0, fCum / 6.0, 1.0, fCum / 6.0);
        if (i > 0) {
            const a = (i - 1) * 2;
            fIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
    }

    const fGeo = new THREE.BufferGeometry();
    fGeo.setAttribute('position', new THREE.Float32BufferAttribute(fPos, 3));
    fGeo.setAttribute('color', new THREE.Float32BufferAttribute(fCol, 3));
    fGeo.setAttribute('uv', new THREE.Float32BufferAttribute(fUV, 2));
    fGeo.setIndex(fIdx);
    fGeo.computeVertexNormals();
    const fMesh = new THREE.Mesh(fGeo, foamMat);
    fMesh.renderOrder = 3;
    grp.add(fMesh);

    return grp;
}

/**
 * Streamed 3D builder for a clip-free Hydro-Pump & Spillway Station (`pm.kind`: 'weir_lift',
 * 'headworks', or 'return_intake'), complete with concrete weir dam, bank wing walls,
 * turbine pump hall, control house, walkable steel footbridge, and downstream spillway cascade.
 */
export function buildPumpStation(pm, parent) {
    const A = getCityAssets();
    const grp = new THREE.Group();
    const baseH = DATUM.VALLEY_H; // +3.0 m dry valley datum
    const cs = Math.cos(pm.head);
    const sn = Math.sin(pm.head);
    const toW = (lx, lz) => [pm.s + lx * cs - lz * sn, pm.z + lx * sn + lz * cs];

    const boxes = [];
    const cyls = [];
    const glows = [];
    const lamps = [];
    const boxCols = [];

    const pushB = (lx, lz, sx, sy, sz, yBase, col, collide = true, hOff = 0) => {
        const [ws, wz] = toW(lx, lz);
        const hd = pm.head + hOff;
        boxes.push([ws, wz, sx, sy, sz, yBase, hd, col]);
        if (collide) {
            boxCols.push(ws, wz, sx * 0.5, sz * 0.5, yBase, yBase + sy, Math.cos(hd), Math.sin(hd));
        }
    };
    const pushG = (lx, lz, sx, sy, sz, yBase, hOff = 0) => {
        const [ws, wz] = toW(lx, lz);
        glows.push([ws, wz, sx, sy, sz, yBase, pm.head + hOff]);
    };
    const pushC = (lx, lz, r, h, yBase, col) => {
        const [ws, wz] = toW(lx, lz);
        cyls.push([ws, wz, r, h, r, yBase, pm.head, col]);
    };

    const isWeir = pm.kind === 'weir_lift';
    const weirCrest = isWeir ? (DATUM.RIVER_UPPER_SURFACE_H + 0.12) : (DATUM.RIVER_UPPER_SURFACE_H - 0.15);

    // 1. Concrete Weir Dam Wall spanning the +-22.8 m river channel (-7.5 m -> weir crest)
    pushB(0, 0, 5.2, weirCrest - (-7.5), 45.6, -7.5, '#64748b', true);
    // Sloped spillway concrete apron on downstream (+X) face
    pushB(4.6, 0, 6.2, (DATUM.RIVER_LOWER_SURFACE_H - 0.35) - (-7.5), 42.0, -7.5, '#475569', true);

    // 2. Heavy Left & Right Concrete Bank Wing Walls (lat = +-22.8 m, cleanly containing +-21.8 m water!)
    for (const side of [-1, 1]) {
        const wz = side * 22.8;
        pushB(0, wz, 34.0, (baseH + 1.25) - (-7.5), 2.8, -7.5, '#8a93a0', true);
        pushB(0, wz, 34.4, 0.20, 3.1, baseH + 1.25, '#475569', false);
        // Illuminated upstream/downstream water-level gauge bar
        pushG(-10.0, side * 21.35, 0.45, 3.6, 0.20, -2.6);
    }

    // 3. Walkable Steel Service Footbridge spanning across the weir (deck at baseH + 0.40 = +3.40 m)
    const bridgeY = baseH + 0.40;
    pushB(0, 0, 4.4, 0.55, 48.0, bridgeY - 0.55, '#64748b', true);
    // Support piers beneath footbridge
    for (const pz of [-13.5, 0, 13.5]) {
        pushB(0, pz, 2.2, (bridgeY - 0.55) - (-7.5), 2.2, -7.5, '#475569', true);
    }
    // Footbridge safety railings (narrow so rain occluder stays focused on the 4.4 m deck!)
    for (const rx of [-2.05, 2.05]) {
        pushB(rx, 0, 0.22, 1.05, 46.0, bridgeY, '#cbd5e1', true);
        pushB(rx, 0, 0.28, 0.12, 46.0, bridgeY + 1.05, '#334155', false);
    }

    // 4. Main Hydro-Turbine Pump Hall on +Z Bank (seated on deep foundation down to -7.5 m)
    pushB(0, 31.8, 28.0, (baseH + 0.25) - (-7.5), 16.5, -7.5, '#64748b', true);
    pushB(0, 31.8, 24.0, 8.8, 13.5, baseH + 0.25, '#dbe3ec', true);
    pushB(0, 31.8, 25.0, 0.8, 14.4, baseH + 9.05, '#334155', true);
    pushG(0, 24.95, 19.5, 0.75, 0.25, baseH + 7.2);
    pushG(0, 38.65, 19.5, 0.75, 0.25, baseH + 7.2);
    // Twin vertical steel intake/lift penstock risers on the channel face of the pump hall
    for (const px of [-5.5, 5.5]) {
        pushC(px, 24.2, 1.35, 9.2, -2.5, '#475569');
        pushC(px, 24.2, 1.50, 0.45, 6.5, '#334155');
    }

    // 5. Telemetry & Control House on -Z Bank
    pushB(0, -30.5, 18.0, (baseH + 0.25) - (-7.5), 13.0, -7.5, '#64748b', true);
    pushB(0, -30.5, 14.5, 6.4, 10.0, baseH + 0.25, '#e2e8f0', true);
    pushB(0, -30.5, 15.4, 0.65, 10.8, baseH + 6.65, '#334155', true);
    pushG(0, -25.4, 10.5, 0.65, 0.25, baseH + 4.8);

    // Station Flood Lamps
    for (const lx of [-12, 12]) {
        lamps.push([...toW(lx, -22.8), baseH + 1.35]);
        lamps.push([...toW(lx, 22.8), baseH + 1.35]);
    }

    // 6. Sloped 3D Turquoise Spillway Cascade & Downstream-Flowing Feathered Whitewater Foam Plume
    if (isWeir || pm.kind === 'headworks') {
        const crestH = DATUM.RIVER_UPPER_SURFACE_H + 0.04;
        const tailH = isWeir ? (DATUM.RIVER_LOWER_SURFACE_H + 0.06) : (DATUM.RIVER_UPPER_SURFACE_H - 0.10);
        const cascade = createSpillwayCascadeMesh(40.8, crestH, tailH);
        positionOnCylinder(cascade, pm.thv + pm.s / CONFIG.RADIUS, pm.z, 0, pm.head);
        grp.add(cascade);
    }

    const mB = mkInst(grp, A.box, A.rMat, boxes.length);
    boxes.forEach((b, i) => placeAt(mB, i, pm.thv, b[0], b[1], b[5], b[2], b[3], b[4], b[6], b[7]));
    const mC = mkInst(grp, A.cyl, A.metalMat, cyls.length);
    cyls.forEach((c, i) => placeAt(mC, i, pm.thv, c[0], c[1], c[5], c[2], c[3], c[4], c[6], c[7]));
    const mG = mkInst(grp, A.box, A.cyanGlow, glows.length);
    glows.forEach((g, i) => placeAt(mG, i, pm.thv, g[0], g[1], g[5], g[2], g[3], g[4], g[6]));
    mkLamps(grp, pm.thv, lamps, baseH);

    pm.boxCols = new Float32Array(boxCols);
    pm.built = grp;
    parent.add(grp);
}

export function disposePumpStation(pm) {
    const g = pm.built;
    if (!g) return;
    g.parent.remove(g);
    g.traverse(o => {
        if (o.isInstancedMesh) o.dispose && o.dispose();
        else if (o.isMesh && o.geometry) o.geometry.dispose();
    });
    pm.boxCols = null;
    pm.built = null;
}

/**
 * Per-frame 1D Approach B River Hydrology Simulation & Animated Water Currents
 * Accelerates river current from 1.75 m/s calm baseline up to ~7.8 m/s when rainfall &
 * active city stormwater drainage channels dump peak runoff into the terraced reaches.
 */
export function updateHydrology(dt) {
    const rain = weatherState.rainIntensity;
    const stormDrainFeed = weatherState.groundWetness || 0;
    const runoffSurge = Math.min(1, rain * 0.55 + stormDrainFeed * 0.78);
    const baseFlowSpeed = 1.75 + rain * 2.15 + stormDrainFeed * 3.90;

    // Scroll flowing river texture & spillway whitewater downstream (+Z direction)
    if (riverWaterTex) {
        riverWaterTex.offset.y = (riverWaterTex.offset.y - (baseFlowSpeed * dt) / 36) % 1;
        const d = timeState.dayFactor;
        const c = weatherState.cloudCover;
        if (riverWaterMat) {
            riverWaterMat.color.setRGB(
                0.55 + 0.45 * d * (1 - 0.35 * c),
                0.65 + 0.35 * d * (1 - 0.25 * c),
                0.78 + 0.22 * d * (1 - 0.15 * c)
            );
        }
    }
    if (foamTex) {
        foamTex.offset.y = (foamTex.offset.y - (baseFlowSpeed * 2.35 * dt) / 6) % 1;
    }

    // 1D Reach mass-balance step across both cylinders
    for (const cylGroup of [world.cylAGroup, world.cylBGroup]) {
        if (!cylGroup || !cylGroup.userData || !cylGroup.userData.valleys) continue;
        const valleys = cylGroup.userData.valleys;

        for (let vIdx = 0; vIdx < valleys.length; vIdx++) {
            const V = valleys[vIdx];
            if (!V.hydro || !V.hydro.reaches) continue;
            const reaches = V.hydro.reaches;
            const radX = -Math.sin(V.thv);
            const radY = Math.cos(V.thv);

            for (let rIdx = 0; rIdx < reaches.length; rIdx++) {
                const reach = reaches[rIdx];
                const prevSurge = rIdx > 0 ? reaches[rIdx - 1].waterOffset : 0;
                // Combined direct rainfall + city stormwater outfall discharge vs pump drawdown
                const targetSurge = Math.min(0.58, runoffSurge * 0.48 + prevSurge * 0.20);
                const rate = targetSurge > reach.waterOffset ? 0.22 : 0.08;
                reach.waterOffset += (targetSurge - reach.waterOffset) * Math.min(1, dt * rate);
                reach.flowSpeed = baseFlowSpeed + reach.waterOffset * 2.4;

                if (reach.mesh) {
                    reach.mesh.position.set(radX * reach.waterOffset, radY * reach.waterOffset, 0);
                }
            }
        }
    }
}