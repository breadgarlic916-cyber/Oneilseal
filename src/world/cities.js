/**
 * Streaming procedural elevated cities (+8.0 m terraces, curved roundabout, Fresh Market
 * supermarkets, Orbital Vault Moving & Storage, planned Civic/Utility/Commercial lots,
 * 2x2 high-resolution tiled decals, readable 3D Front-Yard For-Sale/Owned House Signs,
 * buildings/roofs, woodland) with urban river canal cutouts.
 */

import * as THREE from 'three';
import { CONFIG, PAL, ROOFS } from '../config.js';
import { mulberry, riverS, forestD, terrainH } from '../math.js';
import { getCityAssets, placeAt, positionOnCylinder, mkInst, addTrees } from './assets.js';
import { wildBlocked } from './planner.js';
import { unloadInteriorsForSource } from './interiors.js';
import { buildCityTerrace } from './cityTerrace.js';
import { buildSpawn } from './spawnPlaza.js';
import { CITY_GRID, getActiveCityBlocks, streetLineY } from './cityPlan.js';
import { buildSupermarketBlock3D, paintSupermarketBlock } from './citySupermarket.js';
import { buildStorageBlock3D, paintStorageBlock } from './cityStorage.js';
import { isHouseForSale, ownsBuilding, getBuildingKey, getHousePrice } from './ownership.js';

export { buildSpawn };

// Cached crisp textures & shared geometries for 3D Front-Yard Real Estate Signs
let yardSignRes = null;

function getYardSignResources() {
    if (yardSignRes) return yardSignRes;

    const makeBoardMat = (header, priceLine, subLine, bgHex, accentHex) => {
        const cv = document.createElement('canvas');
        cv.width = 256;
        cv.height = 192;
        const ctx = cv.getContext('2d');

        ctx.fillStyle = bgHex;
        ctx.fillRect(0, 0, 256, 192);
        ctx.strokeStyle = accentHex;
        ctx.lineWidth = 10;
        ctx.strokeRect(5, 5, 246, 182);

        ctx.fillStyle = accentHex;
        ctx.fillRect(10, 10, 236, 48);

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 30px Inter, sans-serif';
        ctx.fillText(header, 128, 35);

        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 30px monospace';
        ctx.fillText(priceLine, 128, 105);

        ctx.fillStyle = '#475569';
        ctx.font = 'bold 18px Inter, sans-serif';
        ctx.fillText(subLine, 128, 152);

        const tex = new THREE.CanvasTexture(cv);
        tex.anisotropy = 4;
        return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.08 });
    };

    const postMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5, metalness: 0.1 });
    const edgeMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.55, metalness: 0.25 });
    const sale80Mat = makeBoardMat('FOR SALE', '80,000 AERO', '1-STORY • [E] INSPECT', '#f8fafc', '#10b981');
    const sale240Mat = makeBoardMat('FOR SALE', '240,000 AERO', '2-STORY • [E] INSPECT', '#f8fafc', '#059669');
    const ownedMat = makeBoardMat('OWNED', 'YOUR HOME', '[E] MANAGE / SELL', '#f0f9ff', '#0284c7');

    const postGeo = new THREE.BoxGeometry(0.11, 1.55, 0.11);
    const armGeo = new THREE.BoxGeometry(1.18, 0.09, 0.09);
    const boardGeo = new THREE.BoxGeometry(0.98, 0.72, 0.06);
    const hitGeo = new THREE.BoxGeometry(1.4, 1.8, 0.9);
    const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });

    yardSignRes = {
        postMat, edgeMat, sale80Mat, sale240Mat, ownedMat,
        postGeo, armGeo, boardGeo, hitGeo, hitMat
    };
    return yardSignRes;
}

function getSignFaceMats(bldg) {
    const R = getYardSignResources();
    const owned = ownsBuilding(getBuildingKey(bldg));
    const face = owned
        ? R.ownedMat
        : getHousePrice(bldg) >= 200000
            ? R.sale240Mat
            : R.sale80Mat;
    return [R.edgeMat, R.edgeMat, R.edgeMat, R.edgeMat, face, face];
}

function createYardSignGroup(bldg) {
    const R = getYardSignResources();
    const g = new THREE.Group();

    const post = new THREE.Mesh(R.postGeo, R.postMat);
    post.position.set(-0.52, 0.775, 0);
    const arm = new THREE.Mesh(R.armGeo, R.postMat);
    arm.position.set(0.02, 1.48, 0);
    const board = new THREE.Mesh(R.boardGeo, getSignFaceMats(bldg));
    board.position.set(0.06, 1.04, 0);
    const hitMesh = new THREE.Mesh(R.hitGeo, R.hitMat);
    hitMesh.position.set(0, 0.95, 0);

    g.add(post, arm, board, hitMesh);
    g.userData = { board, hitMesh };
    return g;
}

/**
 * Refresh all 3D yard sign board faces in streamed city `c` after buying or selling a house.
 */
export function refreshCityYardSigns(c) {
    if (!c || !c.yardSigns) return;
    for (let i = 0; i < c.yardSigns.length; i++) {
        const ys = c.yardSigns[i];
        if (ys.board) {
            ys.board.material = getSignFaceMats(ys.bldg);
        }
    }
}

export function buildCity(c, parent) {
    const R = CONFIG.RADIUS;
    const A = getCityAssets();
    const baseH = c.baseH || 0;
    const terraceR = c.terraceR || c.r * 1.20;
    const hs = terraceR + 24;
    const ca = Math.cos(c.a);
    const sa = Math.sin(c.a);

    const rv = (x, y) => Math.abs(c.sc + x * ca - y * sa - riverS(c.zc + x * sa + y * ca, c.rs));
    const nearHw = (x, y, pad) => Math.hypot(x, y) < pad + 27;

    const X = CITY_GRID.X;
    const Y = CITY_GRID.Y;
    const bw = CITY_GRID.BW;
    const bh = CITY_GRID.BH;
    const n = Math.ceil((terraceR * 1.05) / X) + 1;
    const m = Math.ceil((terraceR * 1.05) / Y) + 1;

    const bld = [];
    const towerBld = [];
    const roofs = [];
    const trees = [];
    const boxCols = [];
    const cylCols = [];
    const lamps = [];
    const specials = [];
    const exitSigns = [];
    const buildings = [];
    const blockPaintList = [];
    const yardSignSpecs = [];

    const pushBoxCol = (lx, ly, w, dd, relBaseH, relTopH) => {
        const ws = c.sc + lx * ca - ly * sa;
        const wz = c.zc + lx * sa + ly * ca;
        boxCols.push(ws, wz, w / 2, dd / 2, baseH + relBaseH, baseH + relTopH, ca, sa);
    };

    const registerBuilding = (meta) => {
        const f = meta.facing;
        const frontY = meta.ly + f * (meta.d / 2);
        const backY = meta.ly - f * (meta.d / 2);
        meta.c = c;
        meta.baseH = baseH;
        meta.frontS = c.sc + meta.lx * ca - frontY * sa;
        meta.frontZ = c.zc + meta.lx * sa + frontY * ca;
        meta.backS = c.sc + meta.lx * ca - backY * sa;
        meta.backZ = c.zc + meta.lx * sa + backY * ca;
        buildings.push(meta);
        return meta;
    };

    const has = new Set();
    const addTree = (x, y, h, type, okPad) => {
        if (Math.hypot(x, y) < terraceR - 4 && rv(x, y) > 26 && !nearHw(x, y, okPad)) {
            trees.push([x, y, h, type, baseH]);
        }
    };

    // 1. Deterministic Block & 3D Building Generation from Persistent `c.blocks` Registry
    const activeBlocks = getActiveCityBlocks(c);

    for (let bIdx = 0; bIdx < activeBlocks.length; bIdx++) {
        const blk = activeBlocks[bIdx];
        const { i, j, bx, by, h0, zone } = blk;
        const bRnd = mulberry(((c.seed * 73856093) ^ (i * 19349663) ^ (j * 83492791)) >>> 0);
        has.add(blk.key);

        // Supermarket Block
        if (zone === 'supermarket') {
            buildSupermarketBlock3D(c, blk, {
                ca, sa, baseH, terraceR,
                bld, specials, exitSigns, boxCols, lamps, blockPaintList,
                pushBoxCol, registerBuilding, rv, nearHw
            });
            continue;
        }

        // Orbital Vault Moving & Storage Commercial Facility
        if (zone === 'moving_storage') {
            buildStorageBlock3D(c, blk, {
                ca, sa, baseH, terraceR,
                bld, specials, exitSigns, boxCols, lamps, blockPaintList,
                pushBoxCol, registerBuilding, rv, nearHw
            });
            continue;
        }

        // Empty Planned Development Plots (Civic, Infrastructure & Commercial Districts)
        if (zone === 'plot_civic' || zone === 'plot_infra' || zone === 'plot_commercial' || zone === 'civic_reserved') {
            const plot = blk.plot || {
                category: 'civic',
                label: 'CIVIC PLAZA',
                sublabel: 'Reserved Lot',
                accent: '#38bdf8'
            };
            const sgn = j >= 0 ? 1 : -1;
            blockPaintList.push({ kind: 'plot', zone, plot, bx, by, sgn });

            const pxOff = bw / 2 - 9.0;
            const pyOff = bh / 2 - 11.0;
            for (const sx of [-1, 1]) {
                for (const sy of [-1, 1]) {
                    const cx = bx + sx * pxOff;
                    const cy = by + sy * pyOff;
                    specials.push([cx, cy, 0.55, 0.55, 1.05, 0, '#475569']);
                    specials.push([cx, cy, 0.62, 0.62, 0.22, 1.05, plot.accent]);
                    if (zone !== 'plot_infra') {
                        addTree(bx + sx * (bw / 2 - 5.5), by + sy * (bh / 2 - 6.5), 6.0 + bRnd() * 2.2, 0, 4);
                    }
                }
            }
            continue;
        }

        // Urban Park Block
        if (zone === 'park') {
            blockPaintList.push({ kind: 'park', bx, by });
            for (let t = 0; t < 90; t++) {
                const tx = bx + (bRnd() - 0.5) * (bw - 10);
                const ty = by + (bRnd() - 0.5) * (bh - 10);
                const pine = bRnd() < 0.25;
                if (Math.hypot(tx - bx, ty - by) < 11 || Math.abs(tx - bx) < 2.5 || Math.abs(ty - by) < 2.5) continue;
                addTree(tx, ty, pine ? 7 + bRnd() * 7 : 5 + bRnd() * 7, pine ? 1 : 0, 4);
            }
            continue;
        }

        // Standard Built City Block (0 = Downtown Towers, 1 = Midrise Apartments, 2 = Houses)
        const zoneIdx = zone === 'downtown' ? 0 : zone === 'midrise' ? 1 : 2;
        const lw = zoneIdx === 0 ? 44.5 : zoneIdx === 1 ? 22.25 : 15;
        const nx = Math.round((bw - 7) / lw);
        const rd = (bh - 11) / 2;
        const cw = (bw - 7) / nx;
        const cut = zoneIdx >= 1 && h0 > 0.5 ? Math.floor(nx / 2) : -1;
        const blockDriveways = [];

        blockPaintList.push({ kind: 'zone', zoneIdx, bx, by, cw, cut, driveways: blockDriveways });

        if (cut >= 0) {
            const cxq = bx - (bw - 7) / 2 + (cut + 0.5) * cw;
            for (let t = 0; t < 6; t++) {
                for (const sd of [-1, 1]) {
                    if (t !== 2 && t !== 3) addTree(cxq + sd * (cw / 2 - 2.5), by + (t - 2.5) * 17, 5 + bRnd() * 3, 0, 4);
                }
            }
        }

        for (let r2 = 0; r2 < 2; r2++) {
            for (let q = 0; q < nx; q++) {
                const lotX = bx - (bw - 7) / 2 + (q + 0.5) * cw;
                const ly = by + (r2 ? 1 : -1) * (rd / 2 + 2);
                const bPad = Math.max(cw, rd) / 2;
                if (
                    q === cut ||
                    rv(lotX, ly) < 42 + bPad * 0.45 ||
                    Math.hypot(lotX, ly) + bPad > terraceR - 8 ||
                    nearHw(lotX, ly, bPad + 4) ||
                    (zoneIdx === 2 && bRnd() < 0.08)
                ) continue;

                let lx = lotX;
                const f = r2 ? 1 : -1;
                const col = PAL[zoneIdx][bRnd() * PAL[zoneIdx].length | 0];
                const bSeed = Math.abs((c.seed * 193) ^ (i * 73856093) ^ (j * 19349663) ^ (q * 83492791) ^ (r2 * 1337));
                const mBStart = bld.length;
                const mTStart = towerBld.length;
                const mSStart = specials.length;
                const mEStart = exitSigns.length;
                const colStart = boxCols.length;

                let w, dd, h, floors, floorH, type, label, roofCol = null, garageMeta = null;

                if (zoneIdx === 0) {
                    type = 'tower';
                    w = cw - 2;
                    dd = rd * 0.88;
                    floorH = 4.0;
                    floors = 8 + Math.floor(Math.pow(bRnd(), 1.6) * 13);
                    h = floors * floorH;
                    label = `Tower (${floors}F)`;

                    const tTint = ['#e6f0f8', '#dbeafe', '#e2ecf5', '#d5e6f2', '#ecf3f8'][Math.floor(bRnd() * 5)];
                    towerBld.push([lx, ly, w, dd, h, 0, tTint]);
                    pushBoxCol(lx, ly, w, dd, 0, h);
                    if (h > 56) {
                        const topH = Math.round((h * 0.25) / 4) * 4;
                        towerBld.push([lx, ly, w * 0.68, dd * 0.68, topH, h, tTint]);
                        pushBoxCol(lx, ly, w * 0.68, dd * 0.68, h, h + topH);
                    }
                    specials.push([lx, ly + f * (dd / 2 + 1.3), 8.0, 2.6, 0.28, 3.6, '#334155']);
                    specials.push([lx, ly + f * (dd / 2 + 0.12), 3.6, 0.28, 2.8, 0, '#1e3a5f']);
                    specials.push([lx, ly - f * (dd / 2 + 0.12), 2.0, 0.28, 2.4, 0, '#b91c1c']);
                    exitSigns.push([lx, ly - f * (dd / 2 + 0.26), 0.85, 0.14, 0.30, 2.65]);
                } else if (zoneIdx === 1) {
                    type = 'apartment';
                    w = cw - 2.0;
                    dd = rd * 0.74;
                    floorH = 3.4;
                    floors = 3 + Math.floor(bRnd() * 4);
                    h = floors * floorH;
                    label = `Apartments (${floors}F)`;

                    bld.push([lx, ly, w, dd, h, 0, col]);
                    pushBoxCol(lx, ly, w, dd, 0, h);

                    specials.push([lx, ly + f * (dd / 2 + 1.05), 4.6, 2.1, 0.24, 3.05, '#334155']);
                    specials.push([lx, ly + f * (dd / 2 + 0.12), 2.3, 0.26, 2.45, 0, '#1e3a5f']);
                    specials.push([lx, ly - f * (dd / 2 + 0.12), 1.85, 0.26, 2.35, 0, '#b91c1c']);
                    exitSigns.push([lx, ly - f * (dd / 2 + 0.26), 0.80, 0.14, 0.28, 2.58]);

                    for (let fl = 1; fl < floors; fl++) {
                        const fy = fl * floorH;
                        specials.push([lx, ly + f * (dd / 2 + 1.05), w + 0.3, 2.1, 0.20, fy, '#64748b']);
                        specials.push([lx, ly + f * (dd / 2 + 2.05), w + 0.3, 0.12, 0.95, fy + 0.20, '#334155']);
                    }
                } else {
                    type = 'house';
                    w = 8.4;
                    dd = 13.5 + bRnd() * 4.0;
                    floorH = 3.2;
                    floors = bRnd() < 0.55 ? 2 : 1;
                    h = floors * floorH + 0.1;
                    roofCol = ROOFS[bRnd() * ROOFS.length | 0];
                    label = floors === 2 ? '2-Story House' : '1-Story House';

                    const gSide = (q + r2) % 2 === 0 ? 1 : -1;
                    const gW = 3.70;
                    const gD = 6.50;
                    const gH = 3.15;
                    lx = lotX - gSide * 1.85;
                    const gx = lx + gSide * (w / 2 + gW / 2);
                    const frontY = ly + f * (dd / 2);
                    const gFrontY = frontY + f * 0.30;
                    const gy = gFrontY - f * (gD / 2);

                    bld.push([lx, ly, w, dd, h, 0, col]);
                    pushBoxCol(lx, ly, w, dd, 0, h);
                    const rh = 2.2 + bRnd() * 1.3;
                    roofs.push([lx, ly, w + 0.9, dd + 0.9, rh, h, roofCol]);
                    pushBoxCol(lx, ly, w * 0.65, dd * 0.65, h, h + rh * 0.55);

                    bld.push([gx, gy, gW, gD, gH, 0, col]);
                    pushBoxCol(gx, gy, gW, gD, 0, gH + 0.24);
                    specials.push([gx + gSide * 0.04, gy, gW + 0.16, gD + 0.24, 0.24, gH, roofCol]);
                    specials.push([gx, gFrontY + f * 0.04, 3.06, 0.10, 2.40, 0.04, '#334155']);
                    specials.push([gx, gFrontY + f * 0.09, 2.90, 0.06, 2.30, 0.06, '#e2e8f0']);
                    specials.push([gx, gFrontY + f * 0.13, 2.55, 0.04, 0.36, 1.88, '#1e3a5f']);

                    const pw = Math.min(w * 0.64, 5.1);
                    specials.push([lx, frontY + f * 1.15, pw, 2.2, 0.22, 0, '#94a3b8']);
                    specials.push([lx, frontY + f * 1.15, pw + 0.2, 2.35, 0.20, 2.75, roofCol]);
                    specials.push([lx, frontY + f * 0.12, 1.50, 0.24, 2.35, 0.1, '#7c3f2a']);
                    specials.push([lx, ly - f * (dd / 2 + 0.12), 1.65, 0.24, 2.35, 0.1, '#475569']);

                    garageMeta = { side: gSide, w: gW, d: gD, h: gH, frontProud: 0.30 };

                    const curbY = by + f * (bh / 2);
                    const swInY = by + f * (bh / 2 - 3.5);
                    if (
                        rv(gx, curbY) > 26 &&
                        Math.hypot(gx, curbY) < terraceR - 5 &&
                        !nearHw(gx, curbY, 2)
                    ) {
                        blockDriveways.push({
                            gx,
                            gFrontY,
                            lx,
                            frontY,
                            curbY,
                            swInY,
                            f,
                            gSide
                        });
                    }
                }

                const bMeta = registerBuilding({
                    seed: bSeed,
                    type,
                    label,
                    lx, ly,
                    w, d: dd, h,
                    floors, floorH,
                    unloadW: garageMeta ? w + garageMeta.w * 2 + 2 : w,
                    col, roofCol,
                    garage: garageMeta,
                    facing: f,
                    mBIdx: Array.from({ length: bld.length - mBStart }, (_, k2) => mBStart + k2),
                    mTIdx: Array.from({ length: towerBld.length - mTStart }, (_, k2) => mTStart + k2),
                    mSIdx: Array.from({ length: specials.length - mSStart }, (_, k2) => mSStart + k2),
                    mEIdx: Array.from({ length: exitSigns.length - mEStart }, (_, k2) => mEStart + k2),
                    colStart, colEnd: boxCols.length
                });

                // Place a readable 3D Front-Yard Real Estate Sign for every For-Sale or Owned house!
                if (type === 'house' && (isHouseForSale(bMeta) || ownsBuilding(getBuildingKey(bMeta)))) {
                    const gSide = garageMeta ? garageMeta.side : 1;
                    const sx = lx - gSide * 3.05;
                    const sy = ly + f * (dd / 2 + 3.65);
                    if (Math.hypot(sx, sy) < terraceR - 6 && rv(sx, sy) > 26) {
                        yardSignSpecs.push({
                            bldg: bMeta,
                            ws: c.sc + sx * ca - sy * sa,
                            wz: c.zc + sx * sa + sy * ca,
                            head: f > 0 ? c.a : c.a + Math.PI
                        });
                    }
                }

                const sg = r2 ? 1 : -1;
                if (zoneIdx === 2 && bRnd() < 0.72) {
                    const tSide = garageMeta ? -garageMeta.side : (bRnd() < 0.5 ? -1 : 1);
                    addTree(lx + tSide * (1.2 + bRnd() * 2.0), ly + sg * (dd / 2 + 6.4 + bRnd() * 3.0), 5 + bRnd() * 4, 0, 4);
                }
                if (zoneIdx === 1 && bRnd() < 0.35) addTree(lx + (bRnd() - 0.5) * (cw - 3), ly + sg * (dd / 2 + 4.0), 6 + bRnd() * 4, 0, 4);
            }
        }
    }

    // Street grid lines & crosswalks
    const e = terraceR;
    const vxs = [];
    const hys = [];
    for (let i = -n; i <= n + 1; i++) vxs.push(i * X);
    for (let j = -m - 1; j <= m; j++) hys.push([streetLineY(j), j === -1 ? 17.2 : 14]);

    // 2. Crisp 2x2 Tiled Curved City Decals
    const grp = new THREE.Group();
    const decalMats = [];
    const tileN = 1536;
    const tileHS = hs * 0.5;
    const tileSize = hs;
    const tileK = tileN / tileSize;
    const patchR = R - (baseH + 0.10);
    const TRK = '#3a3e45';
    const WALK = '#c2bba6';

    const paintTile = (ctx, tileCenterS, tileCenterZ) => {
        const base = () => {
            ctx.setTransform(tileK, 0, 0, -tileK, tileN / 2, tileN / 2);
            ctx.translate(-tileCenterS, -tileCenterZ);
        };
        const rot = () => {
            ctx.setTransform(tileK, 0, 0, -tileK, tileN / 2, tileN / 2);
            ctx.translate(c.sc - tileCenterS, c.zc - tileCenterZ);
            ctx.rotate(c.a);
        };
        const rr = (x, y, w, h, r, stroke) => {
            ctx.beginPath();
            ctx.moveTo(x + r, y);
            ctx.arcTo(x + w, y, x + w, y + h, r);
            ctx.arcTo(x + w, y + h, x, y + h, r);
            ctx.arcTo(x, y + h, x, y, r);
            ctx.arcTo(x, y, x + w, y, r);
            ctx.closePath();
            stroke ? ctx.stroke() : ctx.fill();
        };

        ctx.save();
        rot();
        ctx.beginPath();
        ctx.arc(0, 0, terraceR, 0, Math.PI * 2);
        ctx.clip();

        ctx.fillStyle = '#5c9352';
        ctx.beginPath();
        ctx.arc(0, 0, terraceR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#9ea5af';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(0, 0, terraceR - 3.5, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = TRK;
        ctx.fillRect(-terraceR - 10, -9, (terraceR + 10) * 2, 18);

        for (let bIdx = 0; bIdx < blockPaintList.length; bIdx++) {
            const bp = blockPaintList[bIdx];
            const { bx, by } = bp;

            ctx.fillStyle = TRK;
            ctx.fillRect(bx - X / 2, by - Y / 2, X, Y);
            ctx.fillStyle = '#8f949b';
            rr(bx - bw / 2 - 0.4, by - bh / 2 - 0.4, bw + 0.8, bh + 0.8, 7);
            ctx.fillStyle = '#aab0b8';
            rr(bx - bw / 2, by - bh / 2, bw, bh, 6.5);

            if (bp.kind === 'supermarket') {
                paintSupermarketBlock(ctx, bp, { Y, bw, bh, TRK, rr });
            } else if (bp.kind === 'moving_storage') {
                paintStorageBlock(ctx, bp, { Y, bw, bh, TRK, rr });
            } else if (bp.kind === 'plot') {
                const { plot, zone, sgn } = bp;
                const isComm = zone === 'plot_commercial';
                const isInfra = zone === 'plot_infra';

                ctx.fillStyle = isInfra ? '#6f7782' : isComm ? '#737982' : '#5e9c58';
                rr(bx - bw / 2 + 3.5, by - bh / 2 + 3.5, bw - 7, bh - 7, 3);

                if (isComm) {
                    ctx.fillStyle = TRK;
                    ctx.fillRect(bx - 14, sgn > 0 ? by - Y / 2 - 2 : by + bh / 2 - 2, 28, 18);
                }

                const padX = bx - bw / 2 + 9.5;
                const padY = by - bh / 2 + 11.5;
                const padW = bw - 19;
                const padH = bh - 23;
                ctx.fillStyle = isInfra ? '#8d96a3' : isComm ? '#9da4af' : '#c2c8d1';
                rr(padX, padY, padW, padH, 4);

                ctx.save();
                ctx.strokeStyle = plot.accent;
                ctx.lineWidth = 2.2;
                ctx.setLineDash([6, 4]);
                rr(padX + 2.5, padY + 2.5, padW - 5, padH - 5, 3, true);
                ctx.restore();

                ctx.strokeStyle = 'rgba(30, 41, 59, 0.20)';
                ctx.lineWidth = 0.8;
                ctx.beginPath();
                ctx.moveTo(padX + 8, by); ctx.lineTo(padX + padW - 8, by);
                ctx.moveTo(bx, padY + 8); ctx.lineTo(bx, padY + padH - 8);
                ctx.stroke();

                ctx.save();
                ctx.translate(bx, by);
                ctx.scale(-1, -1);
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';

                const catTag = isInfra ? 'INFRASTRUCTURE' : isComm ? 'COMMERCIAL ZONE' : 'CIVIC DISTRICT';
                ctx.fillStyle = isInfra ? '#0f766e' : isComm ? '#b45309' : '#0369a1';
                ctx.font = 'bold 5.2px Inter, sans-serif';
                ctx.fillText(catTag, 0, -14.5);

                ctx.fillStyle = '#0f172a';
                ctx.font = 'bold 7.2px Inter, sans-serif';
                ctx.fillText(plot.label, 0, -2.5);

                ctx.fillStyle = '#334155';
                ctx.font = '600 4.6px Inter, sans-serif';
                ctx.fillText(plot.sublabel, 0, 7.5);

                ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
                ctx.font = 'bold 4.2px monospace';
                ctx.fillText('[ EMPTY PLOT ]', 0, 16.5);
                ctx.restore();
            } else if (bp.kind === 'park') {
                ctx.fillStyle = '#4d9a52';
                rr(bx - bw / 2 + 3.5, by - bh / 2 + 3.5, bw - 7, bh - 7, 3);
                ctx.strokeStyle = WALK;
                ctx.lineWidth = 2.6;
                ctx.beginPath();
                ctx.ellipse(bx, by, bw / 2 - 13, bh / 2 - 13, 0, 0, 7);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(bx - bw / 2 + 3.5, by); ctx.lineTo(bx + bw / 2 - 3.5, by);
                ctx.moveTo(bx, by - bh / 2 + 3.5); ctx.lineTo(bx, by + bh / 2 - 3.5);
                ctx.stroke();
                ctx.fillStyle = WALK; ctx.beginPath(); ctx.arc(bx, by, 9, 0, 7); ctx.fill();
                ctx.fillStyle = '#3b82c4'; ctx.beginPath(); ctx.arc(bx, by, 4.2, 0, 7); ctx.fill();
            } else {
                ctx.fillStyle = bp.zoneIdx === 2 ? '#6aa35c' : '#9a9da3';
                rr(bx - bw / 2 + 3.5, by - bh / 2 + 3.5, bw - 7, bh - 7, 3);
                if (bp.cut >= 0) {
                    const cxq = bx - (bw - 7) / 2 + (bp.cut + 0.5) * bp.cw;
                    ctx.fillStyle = '#62a85d'; ctx.fillRect(cxq - bp.cw / 2, by - bh / 2 + 3.5, bp.cw, bh - 7);
                    ctx.fillStyle = WALK; ctx.fillRect(bx - bw / 2 + 3.5, by - 2, bw - 7, 4); ctx.fillRect(cxq - 2, by - bh / 2 + 3.5, 4, bh - 7);
                } else {
                    ctx.fillStyle = WALK;
                    ctx.fillRect(bx - bw / 2 + 3.5, by - 2, bw - 7, 4);
                }

                if (bp.zoneIdx === 2 && bp.driveways && bp.driveways.length) {
                    for (let di = 0; di < bp.driveways.length; di++) {
                        const dw = bp.driveways[di];
                        const yStart = dw.gFrontY - dw.f * 0.25;
                        const ySw = dw.swInY;
                        const yCurb = dw.curbY;
                        const yMin = Math.min(yStart, ySw);
                        const lenMain = Math.abs(ySw - yStart);

                        ctx.fillStyle = '#8b929c';
                        ctx.fillRect(dw.gx - 2.05, yMin, 4.10, lenMain);
                        ctx.fillStyle = '#c5cad2';
                        ctx.fillRect(dw.gx - 1.85, yMin, 3.70, lenMain);

                        ctx.fillStyle = '#b9c0ca';
                        ctx.beginPath();
                        ctx.moveTo(dw.gx - 1.85, ySw);
                        ctx.lineTo(dw.gx + 1.85, ySw);
                        ctx.lineTo(dw.gx + 2.45, yCurb);
                        ctx.lineTo(dw.gx - 2.45, yCurb);
                        ctx.closePath();
                        ctx.fill();

                        ctx.fillStyle = 'rgba(100, 116, 139, 0.35)';
                        for (let step = 4.0; step < lenMain - 1.0; step += 4.2) {
                            ctx.fillRect(dw.gx - 1.85, yStart + dw.f * step, 3.70, 0.16);
                        }

                        const walkY = dw.frontY + dw.f * 3.0;
                        const x0 = Math.min(dw.lx, dw.gx);
                        const x1 = Math.max(dw.lx, dw.gx);
                        ctx.fillStyle = '#d1d5db';
                        ctx.fillRect(dw.lx - 0.62, Math.min(dw.frontY + dw.f * 2.1, walkY), 1.24, Math.abs(walkY - (dw.frontY + dw.f * 2.1)) + 0.62);
                        ctx.fillRect(x0 - 0.62, walkY - 0.62, (x1 - x0) + 0.62, 1.24);
                    }
                }
            }
        }

        // Street grid lines & crosswalks
        ctx.lineCap = 'butt';
        ctx.strokeStyle = TRK;
        vxs.forEach(x => { if (Math.abs(x) < terraceR) { ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(x, -e); ctx.lineTo(x, e); ctx.stroke(); } });
        hys.forEach(([y, w]) => { if (Math.abs(y) < terraceR) { ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(-e, y); ctx.lineTo(e, y); ctx.stroke(); } });
        ctx.setLineDash([5, 7]);
        ctx.strokeStyle = '#d9d28a';
        ctx.lineWidth = 0.5;
        vxs.forEach(x => { if (Math.abs(x) < terraceR) { ctx.beginPath(); ctx.moveTo(x, -e); ctx.lineTo(x, e); ctx.stroke(); } });
        hys.forEach(([y]) => { if (Math.abs(y) < terraceR) { ctx.beginPath(); ctx.moveTo(-e, y); ctx.lineTo(e, y); ctx.stroke(); } });
        ctx.setLineDash([]);

        for (let ii = -n; ii <= n + 1; ii++) {
            for (let jj = -m - 1; jj <= m; jj++) {
                const x = ii * X;
                const y = streetLineY(jj);
                const w = jj === -1 ? 17.2 : 14;
                const sw = has.has((ii - 1) + ',' + jj);
                const se = has.has(ii + ',' + jj);
                const nw = has.has((ii - 1) + ',' + (jj + 1));
                const ne = has.has(ii + ',' + (jj + 1));
                if (!(sw || se || nw || ne)) continue;
                ctx.fillStyle = TRK;
                ctx.fillRect(x - 7, y - w / 2, 14, w);
                ctx.fillStyle = '#e8e8e8';
                const cn = Math.floor((w - 1.6) / 1.9) + 1;
                const y0 = y - ((cn - 1) * 1.9 + 1) / 2;
                if (se && ne) for (let q = 0; q < cn; q++) ctx.fillRect(x + 8, y0 + q * 1.9, 3, 1);
                if (sw && nw) for (let q = 0; q < cn; q++) ctx.fillRect(x - 11, y0 + q * 1.9, 3, 1);
                if (nw && ne) for (let q = 0; q < 7; q++) ctx.fillRect(x - 6.2 + q * 1.9, y + w / 2 + 1, 1, 3);
                if (sw && se) for (let q = 0; q < 7; q++) ctx.fillRect(x - 6.2 + q * 1.9, y - w / 2 - 4, 1, 3);
            }
        }

        // Central roundabout
        ctx.fillStyle = '#8f949b'; ctx.beginPath(); ctx.arc(0, 0, 25.4, 0, 7); ctx.fill();
        ctx.fillStyle = TRK; ctx.beginPath(); ctx.arc(0, 0, 24.0, 0, 7); ctx.fill();
        ctx.save();
        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 0.6; ctx.setLineDash([4.5, 5.5]);
        ctx.beginPath(); ctx.arc(0, 0, 17.5, 0, 7); ctx.stroke();
        ctx.restore();
        ctx.fillStyle = '#e8e8e8';
        ctx.fillRect(24.2, -7.8, 1.4, 15.6);
        ctx.fillRect(-25.6, -7.8, 1.4, 15.6);
        ctx.fillRect(-6.5, 24.2, 13.0, 1.4);
        ctx.fillRect(-6.5, -25.6, 13.0, 1.4);
        ctx.fillStyle = '#cbd5e1'; ctx.beginPath(); ctx.arc(0, 0, 11.2, 0, 7); ctx.fill();
        ctx.fillStyle = '#4d9a52'; ctx.beginPath(); ctx.arc(0, 0, 10.2, 0, 7); ctx.fill();
        ctx.fillStyle = '#d6cfc0'; ctx.beginPath(); ctx.arc(0, 0, 6.4, 0, 7); ctx.fill();
        ctx.fillStyle = '#3b82c4'; ctx.beginPath(); ctx.arc(0, 0, 3.6, 0, 7); ctx.fill();

        // Canal cutout
        base();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 42.5;
        ctx.beginPath();
        for (let z = c.zc - hs; z <= c.zc + hs; z += 24) {
            const s = riverS(z, c.rs);
            z === c.zc - hs ? ctx.moveTo(s, z) : ctx.lineTo(s, z);
        }
        ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
        ctx.restore();
    };

    for (const qz of [0, 1]) {
        for (const qx of [0, 1]) {
            const tileCenterS = c.sc + (qx === 0 ? -tileHS : tileHS);
            const tileCenterZ = c.zc + (qz === 0 ? -tileHS : tileHS);
            const cv = document.createElement('canvas');
            cv.width = cv.height = tileN;
            paintTile(cv.getContext('2d'), tileCenterS, tileCenterZ);

            const tex = new THREE.CanvasTexture(cv);
            tex.wrapS = THREE.ClampToEdgeWrapping;
            tex.wrapT = THREE.ClampToEdgeWrapping;
            tex.anisotropy = 8;

            const patch = new THREE.CylinderGeometry(
                patchR, patchR, tileSize, 40, 1, true,
                c.thv + (tileCenterS - tileHS) / R,
                tileSize / R
            );
            patch.rotateX(Math.PI / 2);
            const mat = new THREE.MeshStandardMaterial({
                map: tex,
                alphaTest: 0.5,
                transparent: false,
                roughness: 0.95,
                metalness: 0,
                side: THREE.DoubleSide,
                depthWrite: true
            });
            const dm = new THREE.Mesh(patch, mat);
            dm.position.z = tileCenterZ;
            dm.renderOrder = 1;
            grp.add(dm);
            decalMats.push(mat);
        }
    }

    // 4 perimeter lamps & 4 ornamental trees on the roundabout island
    for (let k2 = 0; k2 < 4; k2++) {
        const ang = (k2 * Math.PI) / 2 + Math.PI / 4;
        const lx = Math.cos(ang) * 26.8;
        const ly = Math.sin(ang) * 26.8;
        lamps.push([c.sc + lx * ca - ly * sa, c.zc + lx * sa + ly * ca, baseH]);
        const tx = Math.cos(ang) * 7.9;
        const ty = Math.sin(ang) * 7.9;
        trees.push([tx, ty, 6.5, 0, baseH + 0.35]);
    }

    // Surrounding woodland
    const V = c.V;
    const wRnd = mulberry(c.seed * 7 + 913);
    for (let t = 0, wc = 0; t < 1500 && wc < 700; t++) {
        const ang = wRnd() * 6.283;
        const rr2 = terraceR + 130 + 620 * Math.sqrt(wRnd());
        const x = Math.cos(ang) * rr2;
        const y = Math.sin(ang) * rr2;
        const s = c.sc + x * ca - y * sa;
        const z = c.zc + x * sa + y * ca;
        const fd = forestD(c.rs, s, z);
        if (Math.abs(s) > 2060 || (fd < 0.58 && wRnd() > 0.04)) continue;
        const gH = terrainH(V, s, z);
        if (gH < -0.3 || wildBlocked(V, s, z)) continue;
        const pine = (fd > 0.66 || gH > 5) && wRnd() < 0.55;
        trees.push([x, y, pine ? 8 + wRnd() * 8 : 6 + wRnd() * 7, pine ? 1 : 0, gH]);
        wc++;
    }

    const dum = new THREE.Object3D();
    const col = new THREE.Color();
    const put = (mesh, idx, x, y, bs, sx, sy, sz, color) => {
        const s = c.sc + x * ca - y * sa;
        const z = c.zc + x * sa + y * ca;
        const th = c.thv + s / R;
        const rr = R - (baseH + bs);
        dum.position.set(Math.sin(th) * rr, -Math.cos(th) * rr, z);
        dum.rotation.set(0, -c.a, th, 'ZYX');
        dum.scale.set(sx, sy, sz);
        dum.updateMatrix();
        mesh.setMatrixAt(idx, dum.matrix);
        mesh.setColorAt(idx, col.set(color));
    };

    const mB = mkInst(grp, A.box, A.bMat, bld.length);
    const mT = mkInst(grp, A.box, A.towerMat, towerBld.length);
    const mR = mkInst(grp, A.roof, A.rMat, roofs.length);
    const mS = mkInst(grp, A.box, A.rMat, specials.length);
    const mE = mkInst(grp, A.box, A.greenGlow, exitSigns.length);
    bld.forEach((b, i) => put(mB, i, b[0], b[1], b[5], b[2], b[4], b[3], b[6]));
    towerBld.forEach((b, i) => put(mT, i, b[0], b[1], b[5], b[2], b[4], b[3], b[6]));
    roofs.forEach((r, i) => put(mR, i, r[0], r[1], r[5], r[2], r[4], r[3], r[6]));
    specials.forEach((sp, i) => put(mS, i, sp[0], sp[1], sp[5], sp[2], sp[4], sp[3], sp[6]));
    if (mE) {
        exitSigns.forEach((es, i) => {
            const s = c.sc + es[0] * ca - es[1] * sa;
            const z = c.zc + es[0] * sa + es[1] * ca;
            const th = c.thv + s / R;
            const rr = R - (baseH + es[5]);
            dum.position.set(Math.sin(th) * rr, -Math.cos(th) * rr, z);
            dum.rotation.set(0, -c.a, th, 'ZYX');
            dum.scale.set(es[2], es[4], es[3]);
            dum.updateMatrix();
            mE.setMatrixAt(i, dum.matrix);
        });
    }

    // Spawn 3D Front-Yard Real Estate Signs (shared geometries & cached readable textures)
    const yardSigns = [];
    for (let i = 0; i < yardSignSpecs.length; i++) {
        const sp = yardSignSpecs[i];
        const signGrp = createYardSignGroup(sp.bldg);
        positionOnCylinder(signGrp, c.thv + sp.ws / R, sp.wz, baseH + 0.10, sp.head);
        grp.add(signGrp);
        yardSigns.push({
            cyl: c.cyl,
            thv: c.thv,
            s: sp.ws,
            z: sp.wz,
            baseH,
            bldg: sp.bldg,
            group: signGrp,
            board: signGrp.userData.board,
            hitMesh: signGrp.userData.hitMesh
        });
    }

    addTrees(grp, c.thv, trees.map(t => [c.sc + t[0] * ca - t[1] * sa, c.zc + t[0] * sa + t[1] * ca, t[2], t[3] || 0, t[4] || 0]));
    trees.forEach(t => {
        const ws = c.sc + t[0] * ca - t[1] * sa;
        const wz = c.zc + t[0] * sa + t[1] * ca;
        const g0 = t[4] || 0;
        cylCols.push(ws, wz, 0.42, g0, g0 + t[2]);
    });

    const mIsland = mkInst(grp, A.cyl, A.rMat, 3);
    placeAt(mIsland, 0, c.thv, c.sc, c.zc, baseH - 0.06, 10.2, 0.44, 10.2, 0, '#4d9a52');
    placeAt(mIsland, 1, c.thv, c.sc, c.zc, baseH + 0.35, 3.6, 0.65, 3.6, 0, '#cbd5e1');
    placeAt(mIsland, 2, c.thv, c.sc, c.zc, baseH + 0.95, 1.1, 3.4, 1.1, 0, '#94a3b8');
    cylCols.push(c.sc, c.zc, 10.2, baseH, baseH + 0.38);
    cylCols.push(c.sc, c.zc, 3.6, baseH + 0.35, baseH + 1.0);
    cylCols.push(c.sc, c.zc, 1.15, baseH + 0.95, baseH + 4.35);

    buildCityTerrace(c, grp, vxs, hys, boxCols, lamps);

    c.colRad = terraceR + 820;
    c.decalMats = decalMats;
    c.boxCols = new Float32Array(boxCols);
    c.cylCols = new Float32Array(cylCols);
    c.mB = mB;
    c.mT = mT;
    c.mR = mR;
    c.mS = mS;
    c.mE = mE;
    c.buildings = buildings;
    c.yardSigns = yardSigns;
    c.built = grp;
    parent.add(grp);
}

export function disposeCity(c) {
    const g = c.built;
    if (!g) return;
    unloadInteriorsForSource(c);
    const A = getCityAssets();
    const RSign = yardSignRes;
    const sharedMats = new Set([
        A.rMat, A.bMat, A.towerMat, A.tMat, A.cMat, A.metalMat, A.glassMat,
        A.poleMat, A.headMat, A.glowMat, A.roadMat, A.apronMat, A.padMat,
        A.trailMat, A.cyanGlow, A.greenGlow, A.orangeGlow, A.limeGlow,
        ...(RSign ? [RSign.postMat, RSign.edgeMat, RSign.sale80Mat, RSign.sale240Mat, RSign.ownedMat, RSign.hitMat] : [])
    ]);
    const sharedGeos = new Set(
        RSign ? [RSign.postGeo, RSign.armGeo, RSign.boardGeo, RSign.hitGeo] : []
    );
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
    c.built = null;
    c.decalMats = null;
    c.boxCols = null;
    c.cylCols = null;
    c.mB = null;
    c.mT = null;
    c.mR = null;
    c.mS = null;
    c.mE = null;
    c.buildings = null;
    c.yardSigns = null;
    c.canalOutfalls = [];
}