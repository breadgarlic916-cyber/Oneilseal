/**
 * O'Neill Cylinder hull (128x512 terrain strips with exact cached heightgrid `V.hGrid`),
 * 96-segment window strips, sunlight mirrors with 4-stage skip cycle, end caps, bridges,
 * starfield, clouds, and weather-reactive lighting.
 */

import * as THREE from 'three';
import { CONFIG, VALLEY_W, TIME_SPEEDS } from '../config.js';
import { DEV_CONFIG } from '../devMode.js';
import { world, player, uiState, timeState, weatherState, lightingState, shuttleRide, activeCylGroup } from '../state.js';
import { wrapAngle, mulberry, riverS, forestD, terrainH, sstep } from '../math.js';
import { DATUM } from './terrain.js';
import { createWindowTexture, getWaterMat, getCachedCityAssets } from './assets.js';
import { planValleys } from './planner.js';
import { buildSpawn } from './cities.js';
import { buildValleyRivers } from './hydrology.js';
import { positionOnCylinder } from './assets.js';
import { updateInteriorGlassUniforms } from './interiors/builder.js';
import { updateExteriorBackingNightGlow } from './cityBlocks/exteriors/builder.js';
import { dom, showToast } from '../ui/hud.js';

const LAND_RADIAL_SEGS = 128;
const LAND_HEIGHT_SEGS = 512;

/**
 * Shared GPU uniforms for clipping the cylinder land strip strictly inside:
 *  1. The solid foundation walls of a house the player is currently inside (`BASEMENT_CUT_UNIFORMS`)
 *  2. Every built Overwalk City's inner oval footprint (`OVERWALK_CITY_CUT_UNIFORMS`, inset 10 m
 *     inside the solid outer retaining wall & parapet) — since the high-res 2x2 city ground decal
 *     already covers 100% of the ground and cuts out every sunken Sanctuary Park basin cleanly,
 *     discarding the coarse `#8b8f97` cylinder land mesh across the built oval guarantees zero
 *     terrain protrusion through ANY river or off-river park with zero 32-park limit!
 */
export const MAX_OVERWALK_CITY_CUTS = 8;

export const BASEMENT_CUT_UNIFORMS = {
    uBasementActive: { value: 0.0 },
    uBasementCenter: { value: new THREE.Vector3(0, 0, 0) }, // (originS, originZ, thv)
    uBasementHalf:   { value: new THREE.Vector2(3.8, 6.2) }, // (hw - 0.36, hd - 0.36)
    uBasementAxes:   { value: new THREE.Vector2(1.0, 0.0) }  // (cosRot, sinRot)
};

export const OVERWALK_CITY_CUT_UNIFORMS = {
    uCityCutCount:   { value: 0 },
    uCityCutCenters: { value: Array.from({ length: MAX_OVERWALK_CITY_CUTS }, () => new THREE.Vector4(0, 0, 0, 0)) },
    uCityCutAxes:    { value: Array.from({ length: MAX_OVERWALK_CITY_CUTS }, () => new THREE.Vector4(1 / 1370, 1 / 850, 0.0, 1.0)) }
};

function attachBasementCutShader(mat) {
    mat.customProgramCacheKey = () => 'land_basement_overwalk_city_cut_v2';
    mat.onBeforeCompile = (shader) => {
        shader.uniforms.uBasementActive = BASEMENT_CUT_UNIFORMS.uBasementActive;
        shader.uniforms.uBasementCenter = BASEMENT_CUT_UNIFORMS.uBasementCenter;
        shader.uniforms.uBasementHalf   = BASEMENT_CUT_UNIFORMS.uBasementHalf;
        shader.uniforms.uBasementAxes   = BASEMENT_CUT_UNIFORMS.uBasementAxes;
        shader.uniforms.uCityCutCount   = OVERWALK_CITY_CUT_UNIFORMS.uCityCutCount;
        shader.uniforms.uCityCutCenters = OVERWALK_CITY_CUT_UNIFORMS.uCityCutCenters;
        shader.uniforms.uCityCutAxes    = OVERWALK_CITY_CUT_UNIFORMS.uCityCutAxes;

        shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nvarying vec3 vLandObjPos;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLandObjPos = position;');

        shader.fragmentShader = shader.fragmentShader
            .replace(
                '#include <common>',
                `#include <common>
                varying vec3 vLandObjPos;
                uniform float uBasementActive;
                uniform vec3 uBasementCenter;
                uniform vec2 uBasementHalf;
                uniform vec2 uBasementAxes;
                uniform float uCityCutCount;
                uniform vec4 uCityCutCenters[${MAX_OVERWALK_CITY_CUTS}];
                uniform vec4 uCityCutAxes[${MAX_OVERWALK_CITY_CUTS}];`
            )
            .replace(
                '#include <clipping_planes_fragment>',
                `#include <clipping_planes_fragment>
                if (uBasementActive > 0.5 || uCityCutCount > 0.5) {
                    float fragTh = atan(vLandObjPos.x, -vLandObjPos.y);
                    if (uBasementActive > 0.5) {
                        float dTh = mod(fragTh - uBasementCenter.z + 3.14159265, 6.2831853) - 3.14159265;
                        float ds = dTh * ${CONFIG.RADIUS.toFixed(1)} - uBasementCenter.x;
                        float dz = vLandObjPos.z - uBasementCenter.y;
                        float blx = ds * uBasementAxes.x + dz * uBasementAxes.y;
                        float blz = -ds * uBasementAxes.y + dz * uBasementAxes.x;
                        if (abs(blx) < uBasementHalf.x && abs(blz) < uBasementHalf.y) discard;
                    }
                    for (int ci = 0; ci < ${MAX_OVERWALK_CITY_CUTS}; ci++) {
                        if (float(ci) >= uCityCutCount - 0.5) break;
                        vec4 cc = uCityCutCenters[ci];
                        vec4 ca = uCityCutAxes[ci];
                        float cDTh = mod(fragTh - cc.z + 3.14159265, 6.2831853) - 3.14159265;
                        float cds = cDTh * ${CONFIG.RADIUS.toFixed(1)} - cc.x;
                        float cdz = vLandObjPos.z - cc.y;
                        float clx = (cds * ca.z + cdz * ca.w) * ca.x;
                        float cly = (-cds * ca.w + cdz * ca.z) * ca.y;
                        if (clx * clx + cly * cly < 1.0) discard;
                    }
                }`
            );
    };
}

// Authentic Gerard K. O'Neill Island Three exterior proportions:
//  - 45° daytime mirror angle reflects axial sunlight at 90° straight into the opposite valleys
//  - 60 km center-to-center spacing leaves ~7.6 km of clearance between open 45° mirror tips
export const ISLAND_THREE_CENTER_DIST = 60000;
export const ISLAND_THREE_MIRROR_ANGLE = Math.PI / 4;

const LC = {
    ambN: new THREE.Color(0x1a2742),
    ambD: new THREE.Color(0xdbeafe),
    ambR: new THREE.Color(0x647a96),
    skyN: new THREE.Color(0x0b1530),
    skyD: new THREE.Color(0x93c5fd),
    skyR: new THREE.Color(0x475e78),
    sunD: new THREE.Color(0xfffbeb),
    sunW: new THREE.Color(0xff9a55),
    sunSpace: new THREE.Color(0xfffdf5),
    ambSpace: new THREE.Color(0xb8cbe0),
    skySpace: new THREE.Color(0xc8dcf2),
    cloudD: new THREE.Color(0xffffff),
    cloudR: new THREE.Color(0x6c7c92),
    cloudEmD: new THREE.Color(0x9db4cf),
    cloudEmR: new THREE.Color(0x3a4a60)
};

let spaceLightBlend = 0;

export const MIRROR_PHASES = [
    {
        name: 'Mirrors Closing',
        tod: 17.30,
        toast: 'Fast-forwarding to Mirrors Closing (Orbital rain rolling in)...'
    },
    {
        name: 'Mirrors Closed',
        tod: 19.83,
        toast: 'Fast-forwarding to Mirrors Closed (Nightfall)...'
    },
    {
        name: 'Mirrors Opening',
        tod: 6.25,
        toast: 'Fast-forwarding to Mirrors Opening (Dawn)...'
    },
    {
        name: 'Mirrors Open',
        tod: 8.15,
        toast: 'Fast-forwarding to Mirrors Open (Full Daylight)...'
    }
];

function getNextPhaseIdx(refTod) {
    let bestIdx = 0;
    let bestDist = 99;
    for (let i = 0; i < MIRROR_PHASES.length; i++) {
        const d = (MIRROR_PHASES[i].tod - refTod + 24) % 24;
        if (d > 0.25 && d < bestDist) {
            bestDist = d;
            bestIdx = i;
        }
    }
    return bestIdx;
}

/**
 * Displace cylinder land strip vertices by `terrainH` AND cache the exact 129x513 vertex heightmap
 * on `V.hGrid` so `renderedTerrainH()` matches every rendered triangle to the millimeter.
 */
export function shapeTerrain(geo, V) {
    const p = geo.attributes.position;
    const R = CONFIG.RADIUS;
    const cols = LAND_RADIAL_SEGS + 1;
    const rows = LAND_HEIGHT_SEGS + 1;
    const hGrid = p.count === cols * rows ? new Float32Array(p.count) : null;

    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i);
        const y = p.getY(i);
        const z = p.getZ(i);
        const d = wrapAngle(Math.atan2(x, -y) - V.thv);
        const hh = terrainH(V, d * R, z);
        if (hGrid) hGrid[i] = hh;
        if (hh) {
            const k = (R - hh) / R;
            p.setXYZ(i, x * k, y * k, z);
        }
    }

    if (hGrid) {
        V.hGrid = hGrid;
        V.hCols = cols;
        V.hRows = rows;
    }
    V.landGeo = geo;
    geo.computeVertexNormals();
}

/**
 * Real-time localized terrain morph (< 2 ms): updates ONLY the terrain vertices and `V.hGrid`
 * inside `(sc, zc) +- radius` when a city expands its +8.0 m terrace live!
 */
export function updateTerrainPatch(V, sc, zc, radius) {
    const geo = V && V.landGeo;
    if (!geo || !V.hGrid) return;
    const p = geo.attributes.position;
    const R = CONFIG.RADIUS;
    const cols = V.hCols;
    const rows = V.hRows;
    const halfW = VALLEY_W * 0.5;
    const halfL = CONFIG.LENGTH * 0.5;

    const ixMin = Math.max(0, Math.floor(((sc - radius + halfW) / VALLEY_W) * (cols - 1)) - 2);
    const ixMax = Math.min(cols - 1, Math.ceil(((sc + radius + halfW) / VALLEY_W) * (cols - 1)) + 2);
    const iyMin = Math.max(0, Math.floor(((halfL - (zc + radius)) / CONFIG.LENGTH) * (rows - 1)) - 2);
    const iyMax = Math.min(rows - 1, Math.ceil(((halfL - (zc - radius)) / CONFIG.LENGTH) * (rows - 1)) + 2);

    for (let iy = iyMin; iy <= iyMax; iy++) {
        for (let ix = ixMin; ix <= ixMax; ix++) {
            const idx = iy * cols + ix;
            const x = p.getX(idx);
            const y = p.getY(idx);
            const z = p.getZ(idx);
            const d = wrapAngle(Math.atan2(x, -y) - V.thv);
            const hh = terrainH(V, d * R, z);
            V.hGrid[idx] = hh;
            const curRad = Math.hypot(x, y) || R;
            const k = (R - hh) / curRad;
            p.setXYZ(idx, x * k, y * k, z);
        }
    }

    p.needsUpdate = true;
    geo.computeVertexNormals();
}

/**
 * Repaint a freshly expanded city's macro circle onto its valley albedo texture (< 1 ms)
 * so distant views from across the cylinder reflect the larger terrace immediately.
 */
export function repaintCityOnValleyMap(V, c) {
    if (!V || !V.valleyCanvas || !V.valleyTex) return;
    const cv = V.valleyCanvas;
    const W = cv.width;
    const H = cv.height;
    const ctx = cv.getContext('2d');
    const rx = c.rx || c.terraceR || c.r * 1.20;
    const ry = c.ry || c.terraceR || c.r * 1.20;
    const drawR = Math.max(rx, ry);

    ctx.save();
    ctx.setTransform(W / VALLEY_W, 0, 0, -H / CONFIG.LENGTH, W / 2, H / 2);
    ctx.translate(c.sc, c.zc);
    ctx.rotate(c.a);
    ctx.fillStyle = '#8b8f97';
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = '#a8adb5';
    ctx.lineWidth = 5;
    const linesX = Math.ceil(rx / 104);
    const linesY = Math.ceil(ry / 128);
    for (let i = -linesX; i <= linesX; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 104, -ry); ctx.lineTo(i * 104, ry);
        ctx.stroke();
    }
    for (let j = -linesY; j <= linesY; j++) {
        ctx.beginPath();
        ctx.moveTo(-rx, j * 128); ctx.lineTo(rx, j * 128);
        ctx.stroke();
    }
    ctx.restore();
    ctx.restore();

    // Keep natural riverbed cobble visible along any urban canal cutting through the city
    ctx.save();
    ctx.setTransform(W / VALLEY_W, 0, 0, -H / CONFIG.LENGTH, W / 2, H / 2);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const zMin = Math.max(-16000, c.zc - drawR - 80);
    const zMax = Math.min(16000, c.zc + drawR + 80);
    [[56, '#4c524f'], [38, '#373c3a']].forEach(([w, col]) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = w;
        ctx.beginPath();
        for (let z = zMin; z <= zMax; z += 50) {
            const s = riverS(z, V.rs);
            z === zMin ? ctx.moveTo(s, z) : ctx.lineTo(s, z);
        }
        ctx.stroke();
    });
    ctx.restore();

    V.valleyTex.needsUpdate = true;
}

export function createValleyTexture(V) {
    const W = 1024;
    const H = 2048;
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const ctx = cv.getContext('2d');
    const rnd = mulberry(V.rs * 53 + 3);
    const rs = V.rs;

    const g = ctx.createLinearGradient(0, 0, W, 0);
    [[0, '#1f3b28'], [0.12, '#2d5a37'], [0.5, '#3f7d49'], [0.88, '#2d5a37'], [1, '#1f3b28']].forEach(([o, c]) => g.addColorStop(o, c));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.setTransform(W / VALLEY_W, 0, 0, -H / CONFIG.LENGTH, W / 2, H / 2);

    const greens = ['#32693c', '#3e7d47', '#4b8a4e', '#2a5733', '#56914e', '#6d9451', '#8a9a4a'];
    ctx.globalAlpha = 0.4;
    for (let i = 0; i < 500; i++) {
        ctx.fillStyle = greens[rnd() * greens.length | 0];
        ctx.fillRect((rnd() - 0.5) * VALLEY_W, (rnd() - 0.5) * 32000, 60 + rnd() * 220, 200 + rnd() * 900);
    }
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = '#1e4a2a';
    for (let z = -16000; z < 16000; z += 70) {
        for (let x = -2090; x < 2090; x += 70) {
            if (forestD(rs, x, z) > 0.58) ctx.fillRect(x - 35, z - 35, 70, 70);
        }
    }
    ctx.globalAlpha = 1;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Natural earthy riverbank & riverbed silt/cobble tones (NO fake painted blue water on terrain!)
    [[96, '#5c7849'], [68, '#7a7562'], [48, '#4a4b44']].forEach(([w, c]) => {
        ctx.strokeStyle = c;
        ctx.lineWidth = w;
        ctx.beginPath();
        for (let z = -16000; z <= 16000; z += 100) {
            const s = riverS(z, rs);
            z === -16000 ? ctx.moveTo(s, z) : ctx.lineTo(s, z);
        }
        ctx.stroke();
    });
    // Paint 28% Food-Secure Balanced Agricultural Belts (Staple Grains, Orchards, Hydroponics & Fallow!)
    if (V.agriZones && V.agriZones.length) {
        V.agriZones.forEach(az => {
            ctx.save();
            ctx.translate(az.s, az.z);
            if (az.kind === 'hydroponic') {
                // Crisp concrete service yard + 2x4 dark-green crop greenhouse bays with light glass borders
                ctx.fillStyle = '#64748b';
                ctx.fillRect(-az.wS * 0.44, -az.dZ * 0.48, az.wS * 0.88, az.dZ * 0.96);
                for (let r = 0; r < 4; r++) {
                    for (let c = 0; c < 2; c++) {
                        const gx = (c - 0.5) * 56 - 21;
                        const gz = (r - 1.5) * 44 + 12 - 15;
                        ctx.fillStyle = '#2d6a4f';
                        ctx.fillRect(gx, gz, 42, 30);
                        ctx.strokeStyle = '#bae6fd';
                        ctx.lineWidth = 3;
                        ctx.strokeRect(gx, gz, 42, 30);
                    }
                }
            } else if (az.kind === 'orchard') {
                ctx.fillStyle = '#5a8834';
                ctx.fillRect(-az.wS * 0.5, -az.dZ * 0.5, az.wS, az.dZ);
                ctx.fillStyle = '#3d6b28';
                for (let gx = -az.wS * 0.46; gx < az.wS * 0.46; gx += 36) {
                    ctx.fillRect(gx, -az.dZ * 0.46, 12, az.dZ * 0.92);
                }
            } else if (az.kind === 'fallow') {
                ctx.fillStyle = '#8b6f3d';
                ctx.fillRect(-az.wS * 0.5, -az.dZ * 0.5, az.wS, az.dZ);
                ctx.fillStyle = '#765c30';
                for (let gx = -az.wS * 0.46; gx < az.wS * 0.46; gx += 44) {
                    ctx.fillRect(gx, -az.dZ * 0.46, 18, az.dZ * 0.92);
                }
            } else {
                // Golden Staple Grain Belt with crisp plowed rows & farm track dividers
                ctx.fillStyle = az.cropHue > 0.5 ? '#b39535' : '#9ea438';
                ctx.fillRect(-az.wS * 0.5, -az.dZ * 0.5, az.wS, az.dZ);
                ctx.fillStyle = az.cropHue > 0.5 ? '#9c7f28' : '#858d2c';
                for (let gx = -az.wS * 0.46; gx < az.wS * 0.46; gx += 32) {
                    ctx.fillRect(gx, -az.dZ * 0.46, 12, az.dZ * 0.92);
                }
                ctx.fillStyle = '#6f5c3e';
                ctx.fillRect(-az.wS * 0.5, -6, az.wS, 12);
            }
            ctx.restore();
        });
    }

    // Paint Natural Lake beaches & beds AFTER agricultural belts as defense-in-depth so beaches stay crisp
    ctx.fillStyle = '#d8c98f';
    V.lakes.forEach(L => { ctx.beginPath(); ctx.ellipse(L.s, L.z, L.r * 1.25, L.r * 1.25, 0, 0, 7); ctx.fill(); });
    ctx.fillStyle = '#5c5b4f';
    V.lakes.forEach(L => { ctx.beginPath(); ctx.ellipse(L.s, L.z, L.r * 0.95, L.r * 0.95, 0, 0, 7); ctx.fill(); });

    // Paint Forested Interlocking Valley Spurs (rich deep woodland crowns hiding neighboring cities!)
    if (V.spurs && V.spurs.length) {
        V.spurs.forEach(sp => {
            const sMid = (sp.toeS + sp.rootS) * 0.5;
            const halfS = Math.abs(sp.rootS - sp.toeS) * 0.5;
            ctx.save();
            ctx.globalAlpha = 0.78;
            ctx.fillStyle = '#1d4d2a';
            ctx.beginPath();
            ctx.ellipse(sMid, sp.z, halfS, sp.halfZ * 0.85, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#153b20';
            ctx.beginPath();
            ctx.ellipse(sMid + sp.side * (halfS * 0.16), sp.z, halfS * 0.62, sp.halfZ * 0.54, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });
    }

    // Paint the Continuous 32 km Linear Greenway Park & Trail + 3 Golden River-Crossing Bridges!
    if (V.greenway && V.greenway.coarse && V.greenway.coarse.length > 1) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#2d8242';
        ctx.lineWidth = 42;
        ctx.beginPath();
        V.greenway.coarse.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]));
        ctx.stroke();
        ctx.strokeStyle = '#dfd9c7';
        ctx.lineWidth = 9;
        ctx.beginPath();
        V.greenway.coarse.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]));
        ctx.stroke();
        if (V.greenway.bridges) {
            ctx.fillStyle = '#facc15';
            V.greenway.bridges.forEach(br => {
                ctx.beginPath();
                ctx.arc(br.s, br.z, 26, 0, Math.PI * 2);
                ctx.fill();
            });
        }
        // Paint South & North 32 km Trailhead Landmark Plaza medallions
        const firstG = V.greenway.coarse[0];
        const lastG = V.greenway.coarse[V.greenway.coarse.length - 1];
        for (const tp of [firstG, lastG]) {
            ctx.fillStyle = '#dfd9c7';
            ctx.beginPath();
            ctx.arc(tp[0], tp[1], 32, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#3898eb';
            ctx.beginPath();
            ctx.arc(tp[0], tp[1], 9, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    V.farms.forEach(fm => {
        ctx.save(); ctx.translate(fm.s, fm.z); ctx.rotate(fm.head);
        ctx.fillStyle = '#8b9d3b'; ctx.fillRect(-100, -20, 200, 120);
        ctx.fillStyle = '#738530';
        for (let x = -95; x < 95; x += 18) ctx.fillRect(x, -15, 8, 110);
        ctx.fillStyle = '#6c727a'; ctx.fillRect(-55, -55, 110, 42);
        ctx.restore();
    });
    V.dcs.forEach(dc => {
        ctx.save(); ctx.translate(dc.s, dc.z); ctx.rotate(dc.head);
        ctx.fillStyle = '#5f656e'; ctx.fillRect(-85, -62, 170, 128);
        ctx.fillStyle = '#cbd5e1'; ctx.fillRect(-42, 16, 84, 38);
        ctx.restore();
    });
    V.stops.forEach(st => {
        ctx.save(); ctx.translate(st.s, st.z); ctx.rotate(st.head);
        ctx.fillStyle = '#474c54'; ctx.fillRect(-60, -22, 120, 44);
        ctx.fillStyle = '#0ea5e9'; ctx.fillRect(-24, -14, 48, 28);
        ctx.restore();
    });

    if (V.path) {
        ctx.strokeStyle = '#cdbd91';
        ctx.lineWidth = 6;
        ctx.beginPath();
        V.path.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]));
        ctx.stroke();
    }
    ctx.strokeStyle = '#6b7078';
    ctx.lineWidth = 16;
    ctx.beginPath();
    V.segs.forEach(g => g.pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
    ctx.stroke();

    V.cs.forEach(c => {
        const rx = c.rx || c.terraceR || c.r * 1.05;
        const ry = c.ry || c.terraceR || c.r * 1.05;
        const linesX = Math.ceil(rx / 104);
        const linesY = Math.ceil(ry / 128);
        ctx.save(); ctx.translate(c.sc, c.zc); ctx.rotate(c.a);
        ctx.fillStyle = '#8b8f97';
        ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
        ctx.save(); ctx.clip();
        ctx.strokeStyle = '#a8adb5'; ctx.lineWidth = 5;
        for (let i = -linesX; i <= linesX; i++) {
            ctx.beginPath(); ctx.moveTo(i * 104, -ry); ctx.lineTo(i * 104, ry); ctx.stroke();
        }
        for (let j = -linesY; j <= linesY; j++) {
            ctx.beginPath(); ctx.moveTo(-rx, j * 128); ctx.lineTo(rx, j * 128); ctx.stroke();
        }
        ctx.restore();
        ctx.restore();
    });

    // Repaint natural dark cobble/silt riverbed over city macro circles so urban canal bottoms look natural
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    [[56, '#4c524f'], [38, '#373c3a']].forEach(([w, c]) => {
        ctx.strokeStyle = c;
        ctx.lineWidth = w;
        ctx.beginPath();
        for (let z = -16000; z <= 16000; z += 100) {
            const s = riverS(z, rs);
            z === -16000 ? ctx.moveTo(s, z) : ctx.lineTo(s, z);
        }
        ctx.stroke();
    });

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 0, 6, H);
    ctx.fillRect(W - 6, 0, 6, H);

    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = 8;
    V.valleyCanvas = cv;
    V.valleyTex = tex;
    return tex;
}

export function createLightsTexture(V) {
    const W = 512;
    const H = 1024;
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const ctx = cv.getContext('2d');
    const rnd = mulberry(V.rs * 29 + 5);

    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    ctx.setTransform(W / VALLEY_W, 0, 0, -H / CONFIG.LENGTH, W / 2, H / 2);

    ctx.fillStyle = '#ffcf8a';
    V.cs.forEach(c => {
        const rx = c.rx || c.r;
        const ry = c.ry || c.r;
        const ca = Math.cos(c.a), sa = Math.sin(c.a);
        for (let i = 0; i < 160; i++) {
            const a = rnd() * 6.283;
            const d = Math.sqrt(rnd());
            const lx = Math.cos(a) * d * rx * 0.92;
            const ly = Math.sin(a) * d * ry * 0.92;
            ctx.globalAlpha = 0.35 + rnd() * 0.65;
            ctx.fillRect(c.sc + lx * ca - ly * sa, c.zc + lx * sa + ly * ca, 42, 72);
        }
    });
    if (V.agriZones) {
        ctx.globalAlpha = 0.70;
        ctx.fillStyle = '#67e8f9';
        V.agriZones.forEach(az => {
            if (az.kind === 'hydroponic') ctx.fillRect(az.s - az.wS * 0.4, az.z - az.dZ * 0.4, az.wS * 0.8, az.dZ * 0.8);
        });
    }
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = '#38bdf8';
    V.dcs.forEach(dc => ctx.fillRect(dc.s - 50, dc.z - 50, 100, 100));
    V.stops.forEach(st => ctx.fillRect(st.s - 35, st.z - 35, 70, 70));

    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = '#ffb060';
    ctx.lineWidth = 10;
    ctx.setLineDash([60, 90]);
    ctx.beginPath();
    V.segs.forEach(g => g.pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
    ctx.stroke();

    return new THREE.CanvasTexture(cv);
}

export function addClouds(group, seed) {
    const rnd = mulberry(seed * 11 + 99);
    const im = new THREE.InstancedMesh(
        new THREE.IcosahedronGeometry(1, 1),
        new THREE.MeshStandardMaterial({
            color: 0xffffff,
            emissive: 0x9db4cf,
            emissiveIntensity: 0.55,
            roughness: 1,
            flatShading: true
        }),
        350
    );
    const d = new THREE.Object3D();
    for (let i = 0; i < 70; i++) {
        const th = rnd() * 6.283;
        const alt = 800 + rnd() * 900;
        const z = (rnd() - 0.5) * CONFIG.LENGTH * 0.96;
        const b = 180 + rnd() * 220;
        for (let j = 0; j < 5; j++) {
            const tt = th + (rnd() - 0.5) * ((b * 3) / CONFIG.RADIUS);
            const rr = CONFIG.RADIUS - alt;
            d.position.set(Math.sin(tt) * rr, -Math.cos(tt) * rr, z + (rnd() - 0.5) * b * 3);
            d.rotation.set(0, 0, tt);
            d.scale.set(b * (0.6 + rnd() * 0.6), b * 0.28, b * (0.7 + rnd() * 0.7));
            d.updateMatrix();
            im.setMatrixAt(i * 5 + j, d.matrix);
        }
    }
    im.frustumCulled = false;
    group.userData.cloudMat = im.material;
    const cl = new THREE.Group();
    cl.add(im);
    group.add(cl);
    group.userData.clouds = cl;
}

export function buildONeillCylinder(name, valleySeed) {
    const group = new THREE.Group();
    group.name = name;

    const R = CONFIG.RADIUS;
    const L = CONFIG.LENGTH;
    const segArc = Math.PI / 3;
    const windowTex = createWindowTexture();
    const waterMat = getWaterMat();

    const valleys = planValleys(valleySeed, name.slice(-1));
    group.userData.valleys = valleys;
    group.userData.cities = valleys.flatMap(V => V.cs);
    group.userData.segs = valleys.flatMap(V => V.segs);
    group.userData.dcs = valleys.flatMap(V => V.dcs);
    group.userData.farms = valleys.flatMap(V => V.farms);
    group.userData.stops = valleys.flatMap(V => V.stops);
    group.userData.pumps = valleys.flatMap(V => (V.hydro ? V.hydro.pumps : []));
    group.userData.greenwayChunks = valleys.flatMap(V => (V.greenway ? V.greenway.chunks : []));
    group.userData.agriZones = valleys.flatMap(V => (V.agriZones ? V.agriZones : []));

    for (let i = 0; i < 3; i++) {
        const landStart = i * (2 * segArc) - segArc / 2;
        const winStart = landStart + segArc;

        // 1. Land Valley Strip (128x512 grid, cached to V.hGrid for exact triangle lookup)
        const landGeo = new THREE.CylinderGeometry(
            R, R, L, LAND_RADIAL_SEGS, LAND_HEIGHT_SEGS, true, landStart, segArc
        );
        landGeo.rotateX(Math.PI / 2);
        shapeTerrain(landGeo, valleys[i]);

        const landMat = new THREE.MeshStandardMaterial({
            map: createValleyTexture(valleys[i]),
            emissive: 0xffffff,
            emissiveMap: createLightsTexture(valleys[i]),
            emissiveIntensity: 0,
            roughness: 0.9,
            metalness: 0.05,
            side: THREE.DoubleSide
        });
        attachBasementCutShader(landMat);
        group.add(new THREE.Mesh(landGeo, landMat));
        world.landMats.push(landMat);

        valleys[i].lakes.forEach(Lk => {
            const lakeWaterR = R - (DATUM.VALLEY_H - 0.6);
            const wg = new THREE.CylinderGeometry(
                lakeWaterR, lakeWaterR, Lk.r * 2.6, 24, 1, true,
                valleys[i].thv + (Lk.s - Lk.r * 1.3) / R,
                (Lk.r * 2.6) / R
            );
            wg.rotateX(Math.PI / 2);
            const wm = new THREE.Mesh(wg, waterMat);
            wm.position.z = Lk.z;
            group.add(wm);
        });

        // 2. Window Strip
        const winGeo = new THREE.CylinderGeometry(R, R, L, 96, 16, true, winStart, segArc);
        winGeo.rotateX(Math.PI / 2);
        const winMat = new THREE.MeshBasicMaterial({
            map: windowTex,
            transparent: true,
            opacity: 0.32,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        group.add(new THREE.Mesh(winGeo, winMat));

        // 3. External Sunlight Mirror
        const midAngle = winStart + segArc / 2;
        const mirrorWidth = 2 * R * Math.sin(segArc / 2) * 1.05;
        const mirrorLength = L * 0.98;

        const mirrorPivot = new THREE.Group();
        mirrorPivot.position.set(Math.sin(midAngle) * R, -Math.cos(midAngle) * R, -L / 2);
        mirrorPivot.rotation.z = midAngle + Math.PI;

        const mirrorTilt = new THREE.Group();
        mirrorTilt.rotation.x = -ISLAND_THREE_MIRROR_ANGLE;
        (group.userData.mirrors = group.userData.mirrors || []).push(mirrorTilt);
        mirrorPivot.add(mirrorTilt);

        const mirrorGeo = new THREE.PlaneGeometry(mirrorWidth, mirrorLength);
        mirrorGeo.rotateX(-Math.PI / 2);
        const mirrorMat = new THREE.MeshStandardMaterial({
            color: 0xe2e8f0,
            emissive: 0x1e3a8a,
            emissiveIntensity: 0.25,
            metalness: 0.85,
            roughness: 0.15,
            side: THREE.DoubleSide
        });
        const mirrorMesh = new THREE.Mesh(mirrorGeo, mirrorMat);
        mirrorMesh.position.z = mirrorLength / 2;
        mirrorTilt.add(mirrorMesh);
        group.add(mirrorPivot);
    }

    // 4. High-Resolution Airtight End Caps (256 radial segments -> < 0.3 m sagitta),
    //    Solid Perimeter Bulkhead Seal Rings, Outer Hull Collars & River Conduit Portals
    const capMat = new THREE.MeshStandardMaterial({
        color: 0x475569,
        roughness: 0.7,
        metalness: 0.4,
        side: THREE.DoubleSide
    });
    const bulkheadMat = new THREE.MeshStandardMaterial({
        color: 0x526071,
        roughness: 0.75,
        metalness: 0.35,
        side: THREE.DoubleSide
    });
    const portalFrameMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.7, metalness: 0.25 });
    const portalVoidMat = new THREE.MeshBasicMaterial({ color: 0x070d18 });
    const portalBeaconMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    // Oversized 256-segment hemispheres (R + 12) overlap cleanly behind the terrain ends
    const capFrontGeo = new THREE.SphereGeometry(R + 12, 256, 28, 0, Math.PI * 2, 0, Math.PI / 2);
    capFrontGeo.rotateX(Math.PI / 2);
    const capFront = new THREE.Mesh(capFrontGeo, capMat);
    capFront.position.z = L / 2 - 4;
    group.add(capFront);

    const capRearGeo = new THREE.SphereGeometry(R + 12, 256, 28, 0, Math.PI * 2, 0, Math.PI / 2);
    capRearGeo.rotateX(-Math.PI / 2);
    const capRear = new THREE.Mesh(capRearGeo, capMat);
    capRear.position.z = -L / 2 + 4;
    group.add(capRear);

    // Airtight Perimeter Bulkhead Seal Rings (span from h = -16 m below riverbed up to h = +18 m)
    // plus outer hull sleeves so zero stars or space gaps can EVER peek under the end caps!
    const sealRingGeo = new THREE.RingGeometry(R - 18, R + 16, 256);
    const sealCollarGeo = new THREE.CylinderGeometry(R + 12, R + 12, 36, 256, 1, true);
    sealCollarGeo.rotateX(Math.PI / 2);

    for (const endSign of [-1, 1]) {
        const ring = new THREE.Mesh(sealRingGeo, bulkheadMat);
        ring.position.z = endSign * (L / 2 - 2);
        group.add(ring);

        const collar = new THREE.Mesh(sealCollarGeo, capMat);
        collar.position.z = endSign * (L / 2 - 14);
        group.add(collar);

        // Recessed End-Cap Hydro-Conduit Portals where each valley's river enters/exits the bulkhead
        const zPortal = endSign * (L / 2 - 3.2);
        for (let vIdx = 0; vIdx < valleys.length; vIdx++) {
            const V = valleys[vIdx];
            const sRiv = riverS(zPortal, V.rs);
            const thRiv = V.thv + sRiv / R;
            const portalGrp = new THREE.Group();

            // Heavy concrete surround, recessed dark intake/outfall mouth, and cyan hydro beacon bar
            const surround = new THREE.Mesh(new THREE.BoxGeometry(56, 13.5, 4.0), portalFrameMat);
            surround.position.set(0, -0.5, 0);
            const mouth = new THREE.Mesh(new THREE.BoxGeometry(44, 8.8, 4.6), portalVoidMat);
            mouth.position.set(0, -2.4, 0);
            const lintel = new THREE.Mesh(new THREE.BoxGeometry(58, 1.4, 5.2), portalFrameMat);
            lintel.position.set(0, 6.2, 0);
            const beacon = new THREE.Mesh(new THREE.BoxGeometry(36, 0.75, 5.4), portalBeaconMat);
            beacon.position.set(0, 4.2, 0);

            portalGrp.add(surround, mouth, lintel, beacon);
            positionOnCylinder(portalGrp, thRiv, zPortal, 0, Math.PI * 0.5);
            group.add(portalGrp);
        }
    }

    const hubGeo = new THREE.CylinderGeometry(350, 350, 1200, 16);
    hubGeo.rotateX(Math.PI / 2);
    const hubMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.3 });
    const hubFront = new THREE.Mesh(hubGeo, hubMat);
    hubFront.position.z = L / 2 + 400;
    const hubRear = new THREE.Mesh(hubGeo, hubMat);
    hubRear.position.z = -L / 2 - 400;
    group.add(hubFront, hubRear);

    // 5. External Agricultural Rings
    const ringGeo = new THREE.TorusGeometry(R + 900, 160, 8, 48);
    const ringMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.5, roughness: 0.5 });
    const agriRing1 = new THREE.Mesh(ringGeo, ringMat);
    agriRing1.position.z = L / 2 - 1500;
    const agriRing2 = new THREE.Mesh(ringGeo, ringMat);
    agriRing2.position.z = -L / 2 + 1500;
    group.add(agriRing1, agriRing2);

    buildValleyRivers(group, valleys);
    buildSpawn(group, valleys[0]);
    addClouds(group, valleySeed);
    return group;
}

export function buildConnectingBridges() {
    const bridge = new THREE.Group();
    const trussMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.35 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 });
    const cyanRailMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const amberRailMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    const span = ISLAND_THREE_CENTER_DIST;
    const bridgeGeo = new THREE.BoxGeometry(span, 240, 240);

    // Dual Shuttle Guideways mounted on the LITERAL SIDES (+Y and -Y flanks in the rotation plane!)
    // of the Connecting Arm — spanning outer-rim to outer-rim (`x = 4,060 m .. 55,940 m`):
    //  +Y Side = Outbound Cyl A -> Cyl B (Cyan)  |  -Y Side = Inbound Cyl B -> Cyl A (Amber)
    const rimStartX = CONFIG.RADIUS + 60; // 4,060 m
    const rimSpan = span - rimStartX * 2;
    const guideRailGeo = new THREE.BoxGeometry(rimSpan, 28, 34);
    const guideGlowGeo = new THREE.BoxGeometry(rimSpan, 2.2, 4.4);
    const bracketGeo = new THREE.BoxGeometry(28, 316, 38);
    const captureClampGeo = new THREE.BoxGeometry(72, 28, 48);

    for (const endSign of [1, -1]) {
        const zArm = endSign * (CONFIG.LENGTH / 2 + 650);
        const truss = new THREE.Mesh(bridgeGeo, trussMat);
        truss.position.set(span / 2, 0, zArm);
        bridge.add(truss);

        // +Y Literal Side of Arm (Cyan: Cyl A -> Cyl B, outer riding surface flush at y = +161.3)
        const outRail = new THREE.Mesh(guideRailGeo, railMat);
        outRail.position.set(span / 2, 146, zArm);
        const outGlow = new THREE.Mesh(guideGlowGeo, cyanRailMat);
        outGlow.position.set(span / 2, 160.2, zArm);

        // -Y Literal Side of Arm (Amber: Cyl B -> Cyl A, outer riding surface flush at y = -161.3)
        const inRail = new THREE.Mesh(guideRailGeo, railMat);
        inRail.position.set(span / 2, -146, zArm);
        const inGlow = new THREE.Mesh(guideGlowGeo, amberRailMat);
        inGlow.position.set(span / 2, -160.2, zArm);
        bridge.add(outRail, outGlow, inRail, inGlow);

        // Structural cross-brackets tying both side guideways rigidly onto the main truss
        for (let x = 5000; x < span - 4500; x += 4000) {
            const br = new THREE.Mesh(bracketGeo, railMat);
            br.position.set(x, 0, zArm);
            bridge.add(br);
        }

        // Outer-Rim Side Capture Sockets at Cylinder A (`x = 4,060`) & Cylinder B (`x = 55,940`)
        for (const rx of [rimStartX, span - rimStartX]) {
            const cPos = new THREE.Mesh(captureClampGeo, railMat);
            cPos.position.set(rx, 146, zArm);
            const cNeg = new THREE.Mesh(captureClampGeo, railMat);
            cNeg.position.set(rx, -146, zArm);
            bridge.add(cPos, cNeg);
        }
    }

    const beaconMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    for (let x = 6000; x < span - 5000; x += 3000) {
        const b1 = new THREE.Mesh(new THREE.SphereGeometry(80, 8, 8), beaconMat);
        b1.position.set(x, 0, CONFIG.LENGTH / 2 + 650);
        const b2 = b1.clone();
        b2.position.z = -CONFIG.LENGTH / 2 - 650;
        bridge.add(b1, b2);
    }
    return bridge;
}

export function buildStarfield() {
    const starCount = 3500;
    const positions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
        const dist = 180000 + Math.random() * 160000;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        positions[i * 3] = dist * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = dist * Math.sin(phi) * Math.sin(theta);
        positions[i * 3 + 2] = dist * Math.cos(phi);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 380, sizeAttenuation: true });
    return new THREE.Points(starGeo, starMat);
}

export function updateLightFrame() {
    const inSpace = uiState.isExteriorView || Boolean(shuttleRide.active && shuttleRide.inVacuum);
    if (inSpace) {
        // In open orbital space, the Sun shines continuously from a steady inertial direction
        world.hemiLight.position.set(0.35, 0.85, 0.40);
        world.sunLight.position.set(24000, 34000, 42000);
        return;
    }
    const g = activeCylGroup();
    const wt = player.theta + g.rotation.z;
    const ux = -Math.sin(wt);
    const uy = Math.cos(wt);
    const rx = Math.cos(wt);
    const ry = Math.sin(wt);
    world.hemiLight.position.set(ux, uy, 0);
    world.sunLight.position.set((ux * 0.72 + rx * 0.5) * 30000, (uy * 0.72 + ry * 0.5) * 30000, 10000);
}

export function advanceMirrorPhase() {
    let nextIdx;
    if (timeState.timeTarget !== null && timeState.targetPhaseIdx !== null) {
        nextIdx = (timeState.targetPhaseIdx + 1) % MIRROR_PHASES.length;
    } else {
        nextIdx = getNextPhaseIdx(timeState.tod);
    }
    const phase = MIRROR_PHASES[nextIdx];
    timeState.targetPhaseIdx = nextIdx;
    timeState.timeTarget = phase.tod;
    showToast(phase.toast);
}

export const toggleNight = advanceMirrorPhase;

export function cycleTimeSpeed() {
    timeState.timeSpeedIdx = (timeState.timeSpeedIdx + 1) % TIME_SPEEDS.length;
    showToast('Clock speed: ' + TIME_SPEEDS[timeState.timeSpeedIdx] + 'x');
}

export function updateDayNight(dt) {
    let step = (TIME_SPEEDS[timeState.timeSpeedIdx] / 3600) * dt;
    if (timeState.timeTarget !== null) {
        step = 4.5 * dt;
        const rem = (timeState.timeTarget - timeState.tod + 24) % 24;
        if (rem <= step) {
            timeState.tod = timeState.timeTarget;
            timeState.timeTarget = null;
            timeState.targetPhaseIdx = null;
            step = 0;
        }
    }
    timeState.tod = (timeState.tod + step) % 24;

    const tod = timeState.tod;
    let D = 0;
    if (tod >= 6.0 && tod < 8.0) {
        D = sstep(6.0, 8.0, tod);
    } else if (tod >= 8.0 && tod < 17.0) {
        D = 1.0;
    } else if (tod >= 17.0 && tod < 19.5) {
        D = 1.0 - sstep(17.0, 19.5, tod);
    }

    const N = 1 - D;
    const W = 4 * D * N;
    const rain = weatherState.rainIntensity;
    const cover = weatherState.cloudCover;
    const shade = lightingState.indoorShade;
    timeState.dayFactor = D;

    const sunDim = (1 - 0.58 * cover) * (1 - 0.94 * shade);
    const ambDim = (1 - 0.18 * cover) * (1 - 0.80 * shade);
    const hemiDim = (1 - 0.15 * cover) * (1 - 0.82 * shade);

    // Outside the cylinders in open space (Exterior Orbit or Inter-Cylinder Shuttle in vacuum),
    // the Sun NEVER turns off when the colonies close their mirrors for interior night!
    const inSpace = uiState.isExteriorView || Boolean(shuttleRide.active && shuttleRide.inVacuum);
    const targetSpace = inSpace ? 1 : 0;
    spaceLightBlend += (targetSpace - spaceLightBlend) * Math.min(1, (dt || 0.016) * 3.5);
    const sp = spaceLightBlend;

    const intSunI = 0.72 * D * sunDim;
    const intAmbI = (0.06 + 0.28 * D) * ambDim;
    const intHemiI = (0.05 + 0.22 * D) * hemiDim;

    world.sunLight.intensity = intSunI + (1.55 - intSunI) * sp;
    world.sunLight.color.copy(LC.sunD).lerp(LC.sunW, W * (1 - 0.45 * cover)).lerp(LC.sunSpace, sp);

    world.ambientLight.intensity = intAmbI + (0.34 - intAmbI) * sp;
    world.ambientLight.color.copy(LC.ambN).lerp(LC.ambD, D).lerp(LC.ambR, cover * 0.55).lerp(LC.ambSpace, sp);

    world.hemiLight.intensity = intHemiI + (0.28 - intHemiI) * sp;
    world.hemiLight.color.copy(LC.skyN).lerp(LC.skyD, D).lerp(LC.skyR, cover * 0.6).lerp(LC.skySpace, sp);

    for (const g of [world.cylAGroup, world.cylBGroup]) {
        g.userData.mirrors.forEach(m => { m.rotation.x = -ISLAND_THREE_MIRROR_ANGLE * D; });

        g.userData.cloudMat.color.copy(LC.cloudD).lerp(LC.cloudR, cover * 0.85);
        g.userData.cloudMat.emissive.copy(LC.cloudEmD).lerp(LC.cloudEmR, cover * 0.8);
        g.userData.cloudMat.emissiveIntensity = (0.05 + 0.5 * D) * (1 - 0.55 * cover);
    }

    const lightBoost = Math.min(1, N + cover * 0.25);
    world.landMats.forEach(m => { m.emissiveIntensity = lightBoost * 1.1; });

    const CA = getCachedCityAssets();
    if (CA) {
        CA.bMat.emissiveIntensity = lightBoost * 1.3;
        if (CA.towerMat) {
            CA.towerMat.emissiveIntensity = lightBoost * 1.45;
            CA.towerMat.roughness = 0.14 + 0.14 * N;
            CA.towerMat.metalness = 0.42 * D + 0.14 * N;
        }
        CA.headMat.color.setRGB(0.3 + 0.7 * lightBoost, 0.3 + 0.55 * lightBoost, 0.3 + 0.2 * lightBoost);
        CA.glowMat.opacity = lightBoost * 0.55;
    }

    updateInteriorGlassUniforms(D, cover, world.sunLight ? world.sunLight.position : null, dt);
    updateExteriorBackingNightGlow(lightBoost);

    const hh = Math.floor(tod);
    const mm = Math.floor((tod - hh) * 60);
    const clock = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
    dom.hudTime.textContent = clock;

    const t1 = DEV_CONFIG.allowTimeSkip
        ? ('Clock ' + clock + ' \u2022 ' + TIME_SPEEDS[timeState.timeSpeedIdx] + 'x')
        : ('Clock ' + clock);
    const nextIdx = timeState.timeTarget !== null && timeState.targetPhaseIdx !== null
        ? (timeState.targetPhaseIdx + 1) % MIRROR_PHASES.length
        : getNextPhaseIdx(tod);
    const t2 = 'Skip: ' + MIRROR_PHASES[nextIdx].name + ' (N)';

    if (dom.btnTime.textContent !== t1) dom.btnTime.textContent = t1;
    if (dom.btnNight.textContent !== t2) dom.btnNight.textContent = t2;
}