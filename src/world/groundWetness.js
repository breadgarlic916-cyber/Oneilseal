/**
 * File: src/world/groundWetness.js
 * Drop 4 — Ground Rain Response Engine
 *
 * Drives all surface-level visual reactions to mirror-closing orbital storms:
 *  1. Dynamic Surface Wetness & Sheen: smoothly darkens and polishes highway asphalt,
 *     EV aprons, sidewalks, city streets, trails, and valley turf as rain accumulates,
 *     then dries gradually once clear skies return.
 *  2. Pooled Near-Player Raindrop Impact Splashes & Water Ripples (1 InstancedMesh draw call):
 *     lands on elevated +8.0 m city streets, bridges, rooftops, valley roads, and flowing
 *     river water while strictly respecting all 3D roof, canopy, and weir-bridge occluders.
 *  3. Live City Stormwater Outfall Runoff Jets: activates frothy parabolic water streams
 *     and bottom splash plumes pouring out of every +3.6 m canal and embankment storm drain
 *     during rain, tapering back to dry dark tunnels afterward.
 */

import * as THREE from 'three';
import { CONFIG } from '../config.js';
import {
    world,
    player,
    bike,
    uiState,
    timeState,
    weatherState,
    shuttleRide,
    built,
    activeCylGroup
} from '../state.js';
import { wrapAngle, groundAt, sstep } from '../math.js';
import { DATUM, getRiverSurfaceAt } from './terrain.js';
import { getCachedCityAssets, positionOnCylinder } from './assets.js';
import { getSupportHeight } from './collision.js';
import { isRainOccludedAt } from './weather.js';

const SPLASH_COUNT = 220;
const SPLASH_RADIUS = 22.0;

// Reusable color helpers for wet material darkening
const COL_WHITE = new THREE.Color(0xffffff);
const COL_WET_ROAD = new THREE.Color(0xa6b4c4);
const COL_WET_APRON = new THREE.Color(0xa2b0c2);
const COL_WET_PAD = new THREE.Color(0xbcc6d4);
const COL_WET_TRAIL = new THREE.Color(0xc4baaa);
const COL_WET_CITY = new THREE.Color(0xc2ccd8);
const TMP_OBJ = new THREE.Object3D();
const TMP_COL = new THREE.Color();

// Near-player raindrop impact splash pool
let splashGroup = null;
let splashMesh = null;
let splashParent = null;
let splashPool = null;
let splashCursor = 0;
let splashSpawnAccum = 0;

// Active city stormwater outfall runoff jets
let outfallTex = null;
let outfallJetMat = null;
let outfallSprayMat = null;
const outfallGroups = new Map(); // Map<cityObj, THREE.Group>

/**
 * Procedural radial concentric ripple & micro-crown splash texture (used with AdditiveBlending)
 */
function createSplashTexture() {
    const N = 64;
    const cv = document.createElement('canvas');
    cv.width = cv.height = N;
    const ctx = cv.getContext('2d');
    const c = N / 2;

    // Outer expanding water ring
    const ring = ctx.createRadialGradient(c, c, c * 0.42, c, c, c * 0.96);
    ring.addColorStop(0.0, 'rgba(186, 230, 253, 0.0)');
    ring.addColorStop(0.45, 'rgba(224, 242, 254, 0.55)');
    ring.addColorStop(0.75, 'rgba(255, 255, 255, 0.85)');
    ring.addColorStop(1.0, 'rgba(186, 230, 253, 0.0)');
    ctx.fillStyle = ring;
    ctx.beginPath();
    ctx.arc(c, c, c * 0.96, 0, Math.PI * 2);
    ctx.fill();

    // Bright center droplet impact core
    const core = ctx.createRadialGradient(c, c, 0, c, c, c * 0.34);
    core.addColorStop(0.0, 'rgba(255, 255, 255, 0.72)');
    core.addColorStop(1.0, 'rgba(186, 230, 253, 0.0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(c, c, c * 0.34, 0, Math.PI * 2);
    ctx.fill();

    const tex = new THREE.CanvasTexture(cv);
    return tex;
}

function ensureSplashPool() {
    if (!splashMesh) {
        splashGroup = new THREE.Group();
        splashGroup.name = 'RainImpactSplashes';

        const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
        const mat = new THREE.MeshBasicMaterial({
            map: createSplashTexture(),
            transparent: true,
            opacity: 0.75,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
            depthWrite: false
        });

        splashMesh = new THREE.InstancedMesh(geo, mat, SPLASH_COUNT);
        splashMesh.frustumCulled = false;
        splashMesh.renderOrder = 3;

        splashPool = [];
        TMP_OBJ.position.set(0, 0, 0);
        TMP_OBJ.scale.set(0, 0, 0);
        TMP_OBJ.updateMatrix();
        TMP_COL.setRGB(0, 0, 0);

        for (let i = 0; i < SPLASH_COUNT; i++) {
            splashPool.push({
                active: false,
                th: 0,
                z: 0,
                y: 0,
                age: 0,
                life: 0.3,
                maxSize: 0.5,
                isWater: false
            });
            splashMesh.setMatrixAt(i, TMP_OBJ.matrix);
            splashMesh.setColorAt(i, TMP_COL);
        }
        splashMesh.instanceMatrix.needsUpdate = true;
        if (splashMesh.instanceColor) splashMesh.instanceColor.needsUpdate = true;
        splashGroup.add(splashMesh);
    }

    const grp = activeCylGroup();
    if (splashParent !== grp) {
        if (splashGroup.parent) splashGroup.parent.remove(splashGroup);
        grp.add(splashGroup);
        splashParent = grp;
        // Clear stale splashes from the previous cylinder
        for (let i = 0; i < SPLASH_COUNT; i++) splashPool[i].active = false;
    }
}

/**
 * Shared scrolling frothy-water materials for active city stormwater outfall jets & splash mist
 */
function getOutfallMaterials() {
    if (outfallJetMat && outfallSprayMat) {
        return { jetMat: outfallJetMat, sprayMat: outfallSprayMat };
    }

    const W = 128;
    const H = 128;
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const ctx = cv.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, W, 0);
    grad.addColorStop(0.0, 'rgba(186, 230, 253, 0.25)');
    grad.addColorStop(0.18, 'rgba(224, 242, 254, 0.88)');
    grad.addColorStop(0.50, 'rgba(147, 197, 253, 0.92)');
    grad.addColorStop(0.82, 'rgba(224, 242, 254, 0.88)');
    grad.addColorStop(1.0, 'rgba(186, 230, 253, 0.25)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Rapid rushing foam streaks along Y (V axis = downstream along jet)
    for (let i = 0; i < 90; i++) {
        const x = 10 + ((i * 37) % (W - 20));
        const y = (i * 53) % H;
        const h = 18 + (i % 5) * 10;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.65)' : 'rgba(186, 230, 253, 0.45)';
        ctx.fillRect(x, y, 3, h);
        if (y + h > H) ctx.fillRect(x, 0, 3, (y + h) - H);
    }

    outfallTex = new THREE.CanvasTexture(cv);
    outfallTex.wrapS = THREE.ClampToEdgeWrapping;
    outfallTex.wrapT = THREE.RepeatWrapping;
    outfallTex.anisotropy = 4;

    outfallJetMat = new THREE.MeshStandardMaterial({
        map: outfallTex,
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0,
        roughness: 0.18,
        metalness: 0.1,
        side: THREE.DoubleSide,
        depthWrite: false
    });

    const sc = document.createElement('canvas');
    sc.width = sc.height = 64;
    const sx = sc.getContext('2d');
    const sg = sx.createRadialGradient(32, 32, 4, 32, 32, 30);
    sg.addColorStop(0.0, 'rgba(240, 249, 255, 0.92)');
    sg.addColorStop(0.45, 'rgba(186, 230, 253, 0.50)');
    sg.addColorStop(1.0, 'rgba(186, 230, 253, 0.0)');
    sx.fillStyle = sg;
    sx.fillRect(0, 0, 64, 64);

    outfallSprayMat = new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(sc),
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false
    });

    return { jetMat: outfallJetMat, sprayMat: outfallSprayMat };
}

/**
 * Create a curved parabolic stormwater jet mesh + impact spray ring in outfall local space
 * (+X = outward from grate, +Y = up, +Z = across grate width).
 */
function createOutfallJetMesh(width, reach, drop, apronLen = 0, withSpray = true) {
    const { jetMat, sprayMat } = getOutfallMaterials();
    const grp = new THREE.Group();
    const hw = width * 0.5;
    const steps = 12;

    const pos = [];
    const uv = [];
    const idx = [];
    let cum = 0;
    let prevX = 0;
    let prevY = 0;

    for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        let x, y, wScale;
        if (apronLen > 0) {
            if (!withSpray) {
                // Smooth flush water sheet rushing straight across the concrete outfall apron into the curved flume
                x = u * (apronLen + reach);
                y = 0.14 - u * 0.02;
                wScale = 0.94 + 0.08 * u;
            } else {
                // Outer embankment (unchanneled): rush across the apron then plunge off the lip
                const splitU = 0.55;
                if (u <= splitU) {
                    const a = u / splitU;
                    x = a * apronLen;
                    y = 0.08 - a * 0.06;
                    wScale = 0.92 + 0.14 * a;
                } else {
                    const b = (u - splitU) / (1 - splitU);
                    x = apronLen + b * reach;
                    y = 0.02 - drop * (b * b);
                    wScale = 1.06 + 0.24 * b;
                }
            }
        } else {
            // Canal seawall portal: crisp parabolic jet arcing straight down into the flowing river
            x = 0.12 + u * reach;
            y = 0.12 - drop * (u * u);
            wScale = 0.88 + 0.34 * u;
        }

        if (i > 0) cum += Math.hypot(x - prevX, y - prevY);
        prevX = x;
        prevY = y;

        const wNow = hw * wScale;
        // Slight arched cross-section crown (+0.10 m at center) so jet reads as a thick 3D water sheet
        pos.push(
            x, y, -wNow,
            x, y + 0.10, 0,
            x, y, wNow
        );
        uv.push(
            0.0, cum / 3.2,
            0.5, cum / 3.2,
            1.0, cum / 3.2
        );
        if (i > 0) {
            const r0 = (i - 1) * 3;
            const r1 = i * 3;
            idx.push(
                r0, r1, r0 + 1, r0 + 1, r1, r1 + 1,
                r0 + 1, r1 + 1, r0 + 2, r0 + 2, r1 + 1, r1 + 2
            );
        }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();

    const jetMesh = new THREE.Mesh(geo, jetMat);
    jetMesh.renderOrder = 3;
    grp.add(jetMesh);

    // Bottom frothy splash impact ring (omitted when seamlessly feeding a continuous drainage channel)
    if (withSpray) {
        const sprayGeo = new THREE.PlaneGeometry(width * 1.45, width * 1.85).rotateX(-Math.PI / 2);
        const sprayMesh = new THREE.Mesh(sprayGeo, sprayMat);
        sprayMesh.position.set(apronLen + reach + 0.2, -drop + 0.12, 0);
        sprayMesh.renderOrder = 3;
        grp.add(sprayMesh);
    }

    return grp;
}

/**
 * Build a scrolling stormwater water ribbon flowing directly inside an engineered concrete
 * drainage channel from an outer-embankment outfall all the way into the river, plus an
 * animated confluence splash plume where it enters the river!
 */
function createChannelRunoffMesh(channel, c) {
    const { jetMat, sprayMat } = getOutfallMaterials();
    const grp = new THREE.Group();
    const R = CONFIG.RADIUS;
    const pts = channel.pts;
    if (!pts || pts.length < 2) return grp;

    const hw = (channel.width || 3.9) * 0.5;
    const fallbackNx = -Math.sin(channel.head);
    const fallbackNz = Math.cos(channel.head);

    const pos = [];
    const uv = [];
    const idx = [];
    let vertCursor = 0;
    let cum = 0;

    for (let k = 0; k < pts.length - 1; k++) {
        const a = pts[k];
        const b = pts[k + 1];
        const segLen = Math.hypot(b.s - a.s, b.z - a.z);
        const c0 = cum;
        cum += segLen;
        if (a.covered || b.covered) continue;

        const pair = [
            [a, c0],
            [b, cum]
        ];
        for (let p = 0; p < 2; p++) {
            const pt = pair[p][0];
            const vDist = pair[p][1] / 5.0;
            const ySurf = Math.max(pt.y + 0.16, channel.endY + 0.06);
            const rr = R - ySurf;
            const rrMid = R - (ySurf + 0.05);
            const nx = pt.nx != null ? pt.nx : fallbackNx;
            const nz = pt.nz != null ? pt.nz : fallbackNz;

            const sL = pt.s - nx * hw;
            const zL = pt.z - nz * hw;
            const sR = pt.s + nx * hw;
            const zR = pt.z + nz * hw;
            const thL = c.thv + sL / R;
            const thM = c.thv + pt.s / R;
            const thR = c.thv + sR / R;

            pos.push(
                Math.sin(thL) * rr, -Math.cos(thL) * rr, zL,
                Math.sin(thM) * rrMid, -Math.cos(thM) * rrMid, pt.z,
                Math.sin(thR) * rr, -Math.cos(thR) * rr, zR
            );
            uv.push(0.0, vDist, 0.5, vDist, 1.0, vDist);
        }

        const r0 = vertCursor;
        const r1 = vertCursor + 3;
        idx.push(
            r0, r1, r0 + 1, r0 + 1, r1, r1 + 1,
            r0 + 1, r1 + 1, r0 + 2, r0 + 2, r1 + 1, r1 + 2
        );
        vertCursor += 6;
    }

    if (idx.length) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        geo.setIndex(idx);
        geo.computeVertexNormals();
        const mesh = new THREE.Mesh(geo, jetMat);
        mesh.renderOrder = 3;
        mesh.frustumCulled = false;
        grp.add(mesh);
    }

    // Animated frothy confluence splash plume right where the drainage channel pours into the river
    const plumeGeo = new THREE.PlaneGeometry(7.2, 9.5).rotateX(-Math.PI / 2);
    const plumeMesh = new THREE.Mesh(plumeGeo, sprayMat);
    positionOnCylinder(
        plumeMesh,
        c.thv + (channel.endS + Math.cos(channel.head) * 2.2) / R,
        channel.endZ + Math.sin(channel.head) * 2.2,
        channel.endY + 0.14,
        channel.head
    );
    plumeMesh.renderOrder = 3;
    grp.add(plumeMesh);

    return grp;
}

/**
 * Keep city stormwater outfall runoff groups synced to currently streamed cities (`built.cities`).
 */
function syncCityOutfallRunoff(dt, wet) {
    const activeCities = new Set(built.cities);

    // Dispose outfall groups for unloaded cities OR cities whose `c.built` group was rebuilt
    // (e.g. live layout style switches in City Hall or tier expansion)
    for (const [city, grp] of outfallGroups.entries()) {
        if (!activeCities.has(city) || !city.built || grp.parent !== city.built) {
            if (grp.parent) grp.parent.remove(grp);
            grp.traverse(o => {
                if (o.isMesh && o.geometry) o.geometry.dispose();
            });
            outfallGroups.delete(city);
        }
    }

    const runoff = sstep(0.04, 0.52, wet);

    for (let i = 0; i < built.cities.length; i++) {
        const c = built.cities[i];
        if (!c.built) continue;

        let grp = outfallGroups.get(c);
        if (!grp) {
            grp = new THREE.Group();
            grp.name = 'CityStormOutfallRunoff';

            // 1. Urban Canal & Riverfront Seawall Outfalls (+4.2 m grate -> river surface below)
            if (c.canalOutfalls && c.canalOutfalls.length) {
                for (let k = 0; k < c.canalOutfalls.length; k++) {
                    const ofp = c.canalOutfalls[k];
                    if (ofp.outDx == null || ofp.outDz == null) continue;
                    const outHead = Math.atan2(ofp.outDz, ofp.outDx);
                    const surfH = c.V ? getRiverSurfaceAt(c.V, ofp.z) : -1.5;
                    const drop = Math.max(1.2, ofp.floorH - surfH);
                    const jet = createOutfallJetMesh(3.4, 4.2, drop, 0);
                    positionOnCylinder(
                        jet,
                        c.thv + ofp.s / CONFIG.RADIUS,
                        ofp.z,
                        ofp.floorH,
                        outHead
                    );
                    grp.add(jet);
                }
            }

            // 2. Daylighted Outer-Embankment Storm Drain Outfalls (+4.2 m grate -> splash apron -> drainage channel -> river)
            if (c.embankmentOutfalls && c.embankmentOutfalls.length) {
                for (let k = 0; k < c.embankmentOutfalls.length; k++) {
                    const ofp = c.embankmentOutfalls[k];
                    const hasChan = Boolean(ofp.channel);
                    const drop = hasChan ? 0.04 : Math.max(0.8, ofp.dropH || 2.8);
                    const jet = createOutfallJetMesh(3.85, hasChan ? 0.25 : 2.8, drop, hasChan ? 4.65 : 4.8, !hasChan);
                    positionOnCylinder(
                        jet,
                        c.thv + ofp.s / CONFIG.RADIUS,
                        ofp.z,
                        ofp.floorH,
                        ofp.head
                    );
                    grp.add(jet);

                    if (hasChan) {
                        grp.add(createChannelRunoffMesh(ofp.channel, c));
                    }
                }
            }

            c.built.add(grp);
            outfallGroups.set(c, grp);
        }

        grp.visible = runoff > 0.01;
    }

    // Update shared scrolling outfall materials once per frame (after any lazy rebuild above)
    if (outfallTex && outfallJetMat && outfallSprayMat) {
        if (runoff > 0.005) {
            outfallTex.offset.y = (outfallTex.offset.y - (2.8 + runoff * 3.8) * dt) % 1;
            const d = timeState.dayFactor;
            outfallJetMat.color.setRGB(0.62 + 0.34 * d, 0.74 + 0.24 * d, 0.86 + 0.14 * d);
            outfallJetMat.opacity = Math.min(0.88, runoff * 0.88);
            outfallSprayMat.opacity = Math.min(0.80, runoff * 0.80);
        } else {
            outfallJetMat.opacity = 0;
            outfallSprayMat.opacity = 0;
        }
    }
}

/**
 * Smoothly polish and darken road, sidewalk, apron, trail, terrain, and city decal materials
 * based on `wet` (0 = dry matte -> 1 = rain-slick glossy sheen).
 */
function updateWetSurfaceMaterials(wet) {
    const A = getCachedCityAssets();
    if (A) {
        if (A.roadMat) {
            A.roadMat.roughness = 0.90 - 0.66 * wet;
            A.roadMat.metalness = 0.22 * wet;
            A.roadMat.color.copy(COL_WHITE).lerp(COL_WET_ROAD, wet);
        }
        if (A.apronMat) {
            A.apronMat.roughness = 0.92 - 0.70 * wet;
            A.apronMat.metalness = 0.24 * wet;
            A.apronMat.color.copy(COL_WHITE).lerp(COL_WET_APRON, wet);
        }
        if (A.padMat) {
            A.padMat.roughness = 0.90 - 0.56 * wet;
            A.padMat.metalness = 0.14 * wet;
            A.padMat.color.copy(COL_WHITE).lerp(COL_WET_PAD, wet);
        }
        if (A.trailMat) {
            A.trailMat.roughness = 1.00 - 0.42 * wet;
            A.trailMat.color.copy(COL_WHITE).lerp(COL_WET_TRAIL, wet);
        }
    }

    for (let i = 0; i < world.landMats.length; i++) {
        const lm = world.landMats[i];
        lm.roughness = 0.90 - 0.38 * wet;
    }

    // Streamed elevated city street/sidewalk decals (all 2x2 tiles)
    for (let i = 0; i < built.cities.length; i++) {
        const c = built.cities[i];
        const mats = c.decalMats || (c.built && c.built.children.length ? [c.built.children[0].material] : null);
        if (!mats) continue;
        for (let m = 0; m < mats.length; m++) {
            const decalMat = mats[m];
            if (decalMat && decalMat.roughness !== undefined && decalMat.color) {
                decalMat.roughness = 0.95 - 0.64 * wet;
                decalMat.metalness = 0.18 * wet;
                decalMat.color.copy(COL_WHITE).lerp(COL_WET_CITY, wet);
            }
        }
    }
}

/**
 * Spawn & animate occluder-aware near-player raindrop impact splashes and water ripples.
 */
function updateRainSplashes(dt, rain) {
    ensureSplashPool();

    const gAt = groundAt(player.theta, player.z);
    const playerElev = gAt + player.h;
    const grp = activeCylGroup();
    const V = grp && grp.userData && grp.userData.valleys
        ? grp.userData.valleys[((Math.round(player.theta / (2 * Math.PI / 3)) % 3) + 3) % 3]
        : null;

    if (
        uiState.isExteriorView ||
        (shuttleRide.active && shuttleRide.inVacuum) ||
        (rain < 0.03 && weatherState.groundWetness < 0.01) ||
        playerElev > 240
    ) {
        splashGroup.visible = false;
        return;
    }

    splashGroup.visible = true;
    positionOnCylinder(splashGroup, player.theta, player.z, playerElev, 0);

    // Spawn new raindrop splashes proportional to rain intensity (up to ~520/sec across 22 m radius)
    if (rain >= 0.04) {
        splashSpawnAccum += dt * (95 + rain * 420);
        const toSpawn = Math.min(24, Math.floor(splashSpawnAccum));
        splashSpawnAccum -= toSpawn;

        for (let k = 0; k < toSpawn; k++) {
            const ang = Math.random() * Math.PI * 2;
            const rad = 0.9 + Math.sqrt(Math.random()) * (SPLASH_RADIUS - 0.9);
            const lx = Math.cos(ang) * rad;
            const lz = Math.sin(ang) * rad;
            const th = player.theta + lx / CONFIG.RADIUS;
            const z = player.z + lz;

            const rawG = groundAt(th, z);
            const rivSurf = V ? getRiverSurfaceAt(V, z) : -1.5;
            const isOverRiver = rawG < rivSurf - 0.08;
            const baseSurface = isOverRiver ? rivSurf : rawG;

            // Test solid surfaces (bridges, roofs, city terraces, weir footbridges) up to playerElev + 16 m
            const probeTop = Math.max(playerElev + 16, baseSurface + 12);
            const supH = getSupportHeight(th, z, probeTop, 0.20);
            const isWater = isOverRiver && supH <= rivSurf + 0.15;
            const surfY = isWater ? rivSurf : Math.max(baseSurface, supH);

            // Strictly skip any point underneath a roof, canopy, bridge deck, or weir footbridge!
            if (isRainOccludedAt(lx, lz, surfY + 0.18)) continue;

            const sp = splashPool[splashCursor];
            splashCursor = (splashCursor + 1) % SPLASH_COUNT;
            sp.active = true;
            sp.th = th;
            sp.z = z;
            sp.y = surfY;
            sp.age = 0;
            sp.life = isWater ? (0.34 + Math.random() * 0.22) : (0.18 + Math.random() * 0.14);
            sp.maxSize = isWater ? (0.72 + Math.random() * 0.48) : (0.32 + Math.random() * 0.22);
            sp.isWater = isWater;
        }
    }

    const d = timeState.dayFactor;
    const baseR = 0.58 + 0.28 * d;
    const baseG = 0.72 + 0.22 * d;
    const baseB = 0.90 + 0.10 * d;

    for (let i = 0; i < SPLASH_COUNT; i++) {
        const sp = splashPool[i];
        if (!sp.active) {
            TMP_OBJ.position.set(0, 0, 0);
            TMP_OBJ.scale.set(0, 0, 0);
            TMP_OBJ.updateMatrix();
            splashMesh.setMatrixAt(i, TMP_OBJ.matrix);
            continue;
        }

        sp.age += dt;
        if (sp.age >= sp.life) {
            sp.active = false;
            TMP_OBJ.scale.set(0, 0, 0);
            TMP_OBJ.updateMatrix();
            splashMesh.setMatrixAt(i, TMP_OBJ.matrix);
            continue;
        }

        const t = sp.age / sp.life;
        const lx = wrapAngle(sp.th - player.theta) * CONFIG.RADIUS;
        const lz = sp.z - player.z;
        if (lx * lx + lz * lz > (SPLASH_RADIUS + 6) * (SPLASH_RADIUS + 6)) {
            sp.active = false;
            TMP_OBJ.scale.set(0, 0, 0);
            TMP_OBJ.updateMatrix();
            splashMesh.setMatrixAt(i, TMP_OBJ.matrix);
            continue;
        }

        // Compensate gentle cylinder arc sagitta so splashes kiss the surface cleanly out to 22 m
        const sagitta = (lx * lx) / (2 * CONFIG.RADIUS);
        const ly = (sp.y - playerElev) + 0.055 - sagitta;
        const sz = sp.maxSize * (0.28 + 0.72 * Math.sqrt(t));
        const fade = (1 - t) * (1 - t) * (sp.isWater ? 0.78 : 0.62) * Math.min(1, 0.35 + rain * 0.85);

        TMP_OBJ.position.set(lx, ly, lz);
        TMP_OBJ.rotation.set(0, 0, -lx / CONFIG.RADIUS);
        TMP_OBJ.scale.set(sz, 1, sz);
        TMP_OBJ.updateMatrix();
        splashMesh.setMatrixAt(i, TMP_OBJ.matrix);

        TMP_COL.setRGB(baseR * fade, baseG * fade, baseB * fade);
        splashMesh.setColorAt(i, TMP_COL);
    }

    splashMesh.instanceMatrix.needsUpdate = true;
    if (splashMesh.instanceColor) splashMesh.instanceColor.needsUpdate = true;
}

/**
 * Per-frame Ground Rain Response update (called right after `updateWeather(dt)` in `main.js`).
 */
export function updateGroundWetness(dt) {
    const rain = weatherState.rainIntensity;
    const isTimeSkipping = timeState.timeTarget !== null;

    // Accumulate surface wetness during rain; evaporate cleanly afterward (faster in warm daylight)
    if (rain > 0.05) {
        const wetRate = (0.045 + rain * 0.095) * (isTimeSkipping ? 6.0 : 1.0);
        weatherState.groundWetness = Math.min(1, weatherState.groundWetness + wetRate * dt);
    } else {
        const dryRate = (0.012 + timeState.dayFactor * 0.022) * (isTimeSkipping ? 6.0 : 1.0);
        weatherState.groundWetness = Math.max(0, weatherState.groundWetness - dryRate * dt);
    }

    const wet = weatherState.groundWetness;
    updateWetSurfaceMaterials(wet);
    syncCityOutfallRunoff(dt, wet);
    updateRainSplashes(dt, rain);
}