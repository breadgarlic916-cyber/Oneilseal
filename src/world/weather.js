/**
 * File: src/world/weather.js
 * Mirror-Driven Orbital Weather & Rain Engine
 *
 * When the giant exterior sunlight mirrors angle shut in the evening (17:00 -> 19:30),
 * upper air inside the O'Neill Cylinder cools and condenses into gentle orbital rainfall
 * that tapers off into starry night after closure.
 *
 * Features:
 *  - 1,800 cylindrical-gravity 3D rain streaks wrapped seamlessly in world space (single draw call)
 *  - Interior & canopy occlusion: rain pours outside building windows, canopies, and semi windshields
 *    while staying completely dry inside rooms, cabs, and covered platforms
 *  - Procedural Web Audio rainfall ambience with dynamic indoor/cab low-pass muffling ([U] to mute)
 */

import * as THREE from 'three';
import { CONFIG } from '../config.js';
import {
    player,
    bike,
    uiState,
    timeState,
    weatherState,
    truck,
    maglev,
    shuttleRide,
    built,
    activeCylGroup
} from '../state.js';
import { wrapAngle, groundAt, sstep } from '../math.js';
import { getRiverSurfaceAt } from './terrain.js';
import { positionOnCylinder } from './assets.js';
import { getSupportHeight, getCeilingHeight } from './collision.js';
import { getActiveInterior, getLoadedInteriors } from './interiors.js';
import { showToast } from '../ui/hud.js';

const DROP_COUNT = 1800;
const BOX_W = 58;
const BOX_H = 34;
const BOX_D = 58;
const MAX_OCCLUDERS = 96;

let rainLines = null;
let rainMat = null;
let rainParent = null;
let dropSeeds = null; // [ox, oy, oz, speedScale, streakLen] * DROP_COUNT
let fallOffset = 0;
let windOffsetX = 0;
let windOffsetZ = 0;

// Reusable flat buffer of nearby overhead roof/canopy/rail occluders in rain-local coords:
// stride 7 floats: [ox, oz, hw, hd, topH, ca, sa]
const occBuf = new Float32Array(MAX_OCCLUDERS * 7);
let occCount = 0;
let lastIntMeta = null;

// Procedural Web Audio rainfall synthesizer
let audioCtx = null;
let outdoorGain = null;
let patterGain = null;
let outdoorFilter = null;
let indoorWallGain = null;
let indoorWallFilter = null;
let indoorTapGain = null;
let indoorTapFilter = null;
let audioReady = false;

const modPos = (v, m) => ((v % m) + m) % m;

function isSkipped(source, idx) {
    const r = source._skipRanges;
    if (!r) return false;
    for (let k = 0; k < r.length; k += 2) {
        if (idx >= r[k] && idx < r[k + 1]) return true;
    }
    return false;
}

/**
 * Unlock & initialize synthesized Web Audio rain ambience on first user interaction.
 * Uses two distinct procedural stereo textures:
 *  - Outdoor wash + crisp droplet shimmer (scales down with height above surfaces)
 *  - Indoor exterior-impact layer (warm wall wash + damped roof/window raindrop taps)
 */
export function initWeatherAudio() {
    if (audioReady) {
        if (audioCtx && audioCtx.state === 'suspended') {
            audioCtx.resume().catch(() => {});
        }
        return;
    }
    try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
        const sr = audioCtx.sampleRate;

        // Buffer 1: 3-second seamless pink-tinted stereo buffer for outdoor rainfall
        const outLen = sr * 3;
        const outBuf = audioCtx.createBuffer(2, outLen, sr);
        for (let ch = 0; ch < 2; ch++) {
            const data = outBuf.getChannelData(ch);
            let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
            for (let i = 0; i < outLen; i++) {
                const white = Math.random() * 2 - 1;
                b0 = 0.99886 * b0 + white * 0.0555179;
                b1 = 0.99332 * b1 + white * 0.0750759;
                b2 = 0.96900 * b2 + white * 0.1538520;
                b3 = 0.86650 * b3 + white * 0.3104856;
                b4 = 0.55000 * b4 + white * 0.5329522;
                b5 = -0.7616 * b5 - white * 0.0168980;
                data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
                b6 = white * 0.115926;
            }
        }

        // Buffer 2: 4-second stereo buffer tailored for rain striking exterior walls, glass & roofs
        // Combines a warm muffled pink bed with soft, randomized micro-droplet roof/pane impacts
        const inLen = sr * 4;
        const inBuf = audioCtx.createBuffer(2, inLen, sr);
        for (let ch = 0; ch < 2; ch++) {
            const data = inBuf.getChannelData(ch);
            let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
            for (let i = 0; i < inLen; i++) {
                const white = Math.random() * 2 - 1;
                b0 = 0.99886 * b0 + white * 0.0555179;
                b1 = 0.99332 * b1 + white * 0.0750759;
                b2 = 0.96900 * b2 + white * 0.1538520;
                b3 = 0.86650 * b3 + white * 0.3104856;
                b4 = 0.55000 * b4 + white * 0.5329522;
                b5 = -0.7616 * b5 - white * 0.0168980;
                data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.068;
                b6 = white * 0.115926;
            }
            // Bake ~900 soft, exponentially damped raindrop taps per channel across the 4s loop
            const tapCount = 900;
            for (let t = 0; t < tapCount; t++) {
                const start = Math.floor(Math.random() * inLen);
                const amp = (0.045 + Math.random() * 0.085) * (Math.random() < 0.5 ? 1 : -1);
                const decay = 0.0018 + Math.random() * 0.0045; // 1.8 - 6.3 ms soft tap
                const freq = 650 + Math.random() * 950;
                const tapSamples = Math.min(480, Math.floor(decay * sr * 4.5));
                for (let k = 0; k < tapSamples; k++) {
                    const idx = (start + k) % inLen;
                    const sec = k / sr;
                    const env = Math.exp(-sec / decay);
                    data[idx] += Math.sin(sec * freq * Math.PI * 2) * env * amp;
                }
            }
        }

        // Outdoor Layer 1: Warm continuous rainfall body
        const srcBody = audioCtx.createBufferSource();
        srcBody.buffer = outBuf;
        srcBody.loop = true;

        outdoorFilter = audioCtx.createBiquadFilter();
        outdoorFilter.type = 'lowpass';
        outdoorFilter.frequency.value = 2500;
        outdoorFilter.Q.value = 0.7;

        outdoorGain = audioCtx.createGain();
        outdoorGain.gain.value = 0;

        srcBody.connect(outdoorFilter);
        outdoorFilter.connect(outdoorGain);
        outdoorGain.connect(audioCtx.destination);
        srcBody.start();

        // Outdoor Layer 2: Crisp open-air droplet splash/shimmer
        const srcPatter = audioCtx.createBufferSource();
        srcPatter.buffer = outBuf;
        srcPatter.loop = true;
        srcPatter.playbackRate.value = 1.28;

        const patterFilter = audioCtx.createBiquadFilter();
        patterFilter.type = 'bandpass';
        patterFilter.frequency.value = 1950;
        patterFilter.Q.value = 0.9;

        patterGain = audioCtx.createGain();
        patterGain.gain.value = 0;

        srcPatter.connect(patterFilter);
        patterFilter.connect(patterGain);
        patterGain.connect(audioCtx.destination);
        srcPatter.start();

        // Indoor Layer 1: Muffled low-mid exterior rain heard through walls/windows
        const srcInWall = audioCtx.createBufferSource();
        srcInWall.buffer = inBuf;
        srcInWall.loop = true;

        indoorWallFilter = audioCtx.createBiquadFilter();
        indoorWallFilter.type = 'lowpass';
        indoorWallFilter.frequency.value = 820;
        indoorWallFilter.Q.value = 0.65;

        indoorWallGain = audioCtx.createGain();
        indoorWallGain.gain.value = 0;

        srcInWall.connect(indoorWallFilter);
        indoorWallFilter.connect(indoorWallGain);
        indoorWallGain.connect(audioCtx.destination);
        srcInWall.start();

        // Indoor Layer 2: Soft resonant patter of rain striking exterior roofs & glass panes
        const srcInTap = audioCtx.createBufferSource();
        srcInTap.buffer = inBuf;
        srcInTap.loop = true;
        srcInTap.playbackRate.value = 1.07;

        indoorTapFilter = audioCtx.createBiquadFilter();
        indoorTapFilter.type = 'bandpass';
        indoorTapFilter.frequency.value = 1150;
        indoorTapFilter.Q.value = 1.05;

        indoorTapGain = audioCtx.createGain();
        indoorTapGain.gain.value = 0;

        srcInTap.connect(indoorTapFilter);
        indoorTapFilter.connect(indoorTapGain);
        indoorTapGain.connect(audioCtx.destination);
        srcInTap.start();

        audioReady = true;
    } catch {
        // Ignore if browser blocks Web Audio
    }
}

export function toggleWeatherMute() {
    weatherState.muted = !weatherState.muted;
    showToast(weatherState.muted ? 'Weather Audio: Muted (U)' : 'Weather Audio: On (U)');
}

/**
 * Immediately fade all outside rainfall audio layers to silence (e.g. when entering
 * the Sensory Deprivation Pod Holodeck where the main habitat weather loop pauses).
 */
export function silenceWeatherAudio() {
    if (!audioReady || !audioCtx) return;
    const now = audioCtx.currentTime;
    if (outdoorGain) outdoorGain.gain.setTargetAtTime(0, now, 0.06);
    if (patterGain) patterGain.gain.setTargetAtTime(0, now, 0.06);
    if (indoorWallGain) indoorWallGain.gain.setTargetAtTime(0, now, 0.06);
    if (indoorTapGain) indoorTapGain.gain.setTargetAtTime(0, now, 0.06);
}

function ensureRainMesh() {
    if (!rainLines) {
        dropSeeds = new Float32Array(DROP_COUNT * 5);
        for (let i = 0; i < DROP_COUNT; i++) {
            dropSeeds[i * 5 + 0] = Math.random() * BOX_W;
            dropSeeds[i * 5 + 1] = Math.random() * BOX_H;
            dropSeeds[i * 5 + 2] = Math.random() * BOX_D;
            dropSeeds[i * 5 + 3] = 0.85 + Math.random() * 0.35; // fall speed variance
            dropSeeds[i * 5 + 4] = 0.55 + Math.random() * 0.55; // streak length (m)
        }

        const positions = new Float32Array(DROP_COUNT * 2 * 3);
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        rainMat = new THREE.LineBasicMaterial({
            color: 0xcbe8ff,
            transparent: true,
            opacity: 0,
            depthWrite: false
        });

        rainLines = new THREE.LineSegments(geo, rainMat);
        rainLines.frustumCulled = false;
        rainLines.renderOrder = 4;
    }

    const grp = activeCylGroup();
    if (rainParent !== grp) {
        if (rainLines.parent) rainLines.parent.remove(rainLines);
        grp.add(rainLines);
        rainParent = grp;
    }
}

/**
 * Compute orbital condensation rain & overcast cloud cover from the 24-hour mirror schedule:
 *  - 17:00 -> 19:30: Mirrors closing => cooling air triggers steady orbital rain
 *  - 19:30 -> 20:15: Mirrors closed  => rain gently tapers off into a clear starry night
 */
export function computeWeatherFromClock() {
    const tod = timeState.tod;
    const inRamp = sstep(16.80, 17.45, tod);
    const outRamp = 1 - sstep(19.35, 20.25, tod);
    const rain = inRamp * outRamp;

    const cloudIn = sstep(16.35, 17.25, tod);
    const cloudOut = 1 - sstep(19.65, 20.90, tod);
    const cover = cloudIn * cloudOut;

    weatherState.rainIntensity = rain;
    weatherState.cloudCover = cover;

    if (rain > 0.65) weatherState.label = 'Rain';
    else if (rain > 0.12) weatherState.label = 'Drizzle';
    else if (cover > 0.35) weatherState.label = 'Overcast';
    else weatherState.label = 'Clear';
}

/**
 * Gather nearby overhead roofs, EV canopies, Maglev guideway decks, station roofs,
 * loaded visible interiors, and building shells within the 58 m x 58 m rain volume into `occBuf`.
 */
function collectRainOccluders(loadedInts) {
    occCount = 0;
    const reachW = BOX_W * 0.5 + 3.0;
    const reachD = BOX_D * 0.5 + 3.0;

    const pushOcc = (ox, oz, hw, hd, topH, ca, sa) => {
        if (occCount >= MAX_OCCLUDERS) return;
        const bound = hw + hd;
        if (Math.abs(ox) > reachW + bound || Math.abs(oz) > reachD + bound) return;
        const o7 = occCount * 7;
        occBuf[o7 + 0] = ox;
        occBuf[o7 + 1] = oz;
        occBuf[o7 + 2] = hw + 0.18;
        occBuf[o7 + 3] = hd + 0.18;
        occBuf[o7 + 4] = topH;
        occBuf[o7 + 5] = ca;
        occBuf[o7 + 6] = sa;
        occCount++;
    };
    const pushFromArr = (source, arr, thv, minBaseH = -1e9, minExtent = 0.8) => {
        if (!arr || occCount >= MAX_OCCLUDERS) return;
        const pS = wrapAngle(player.theta - thv) * CONFIG.RADIUS;
        for (let i = 0; i < arr.length; i += 8) {
            if (source && isSkipped(source, i)) continue;
            const hw = arr[i + 2];
            const hd = arr[i + 3];
            const baseH = arr[i + 4];
            const topH = arr[i + 5];
            if (topH < 2.2 || baseH < minBaseH) continue;
            // Skip narrow handrails/parapets (< 0.8 m half-width) so roofs, bridges & decks keep priority
            if (hw < minExtent || hd < minExtent) continue;
            pushOcc(arr[i] - pS, arr[i + 1] - player.z, hw, hd, topH, arr[i + 6], arr[i + 7]);
            if (occCount >= MAX_OCCLUDERS) return;
        }
    };

    // 1. All loaded nearby visible interiors (keeps every visible interior dry through its windows!)
    for (let m = 0; m < loadedInts.length; m++) {
        const ent = loadedInts[m];
        if (ent.cyl !== player.cylinder) continue;
        const t = ent.target;
        const baseH = t.baseH || 0;
        const pS = wrapAngle(player.theta - t.thv) * CONFIG.RADIUS;
        const ca = Math.cos(t.rot);
        const sa = Math.sin(t.rot);

        let hw = t.w * 0.5 + 0.25;
        let hd = t.d * 0.5 + 0.25;
        let roofY = baseH + (t.h || 6) + 0.35;
        if (t.type === 'maglev_station') {
            hw = 31.2;
            hd = 6.9;
            roofY = baseH + 12.6;
        } else if (t.type === 'house') {
            roofY = baseH + t.h + 0.1;
        } else if (t.type === 'apartment' || t.type === 'tower') {
            roofY = baseH + 0.34 + t.floors * t.floorH - 0.05;
        }
        pushOcc(t.originS - pS, t.originZ - player.z, hw, hd, roofY, ca, sa);
    }

    // 2. Hydro-Pump & Spillway Stations (walkable steel weir footbridge, turbine hall & control house)
    for (const pm of built.pumps) {
        if (pm.cyl !== player.cylinder || !pm.boxCols) continue;
        const pS = wrapAngle(player.theta - pm.thv) * CONFIG.RADIUS;
        if (Math.abs(pS - pm.s) > 95 || Math.abs(player.z - pm.z) > 95) continue;
        pushFromArr(pm, pm.boxCols, pm.thv);
    }

    // 3. Highway segments (EV canopies, Maglev guideway, station roofs & 3D Highway River Bridges)
    for (const sg of built.segs) {
        if (sg.cyl !== player.cylinder || !sg.boxCols) continue;
        const pS = wrapAngle(player.theta - sg.thv) * CONFIG.RADIUS;
        const bb = sg.bb;
        if (pS < bb[0] - reachW || pS > bb[2] + reachW || player.z < bb[1] - reachD || player.z > bb[3] + reachD) continue;
        pushFromArr(sg, sg.boxCols, sg.thv);
    }

    // 4. Distribution Centers (warehouses)
    for (const dc of built.dcs) {
        if (dc.cyl !== player.cylinder || !dc.boxCols) continue;
        const pS = wrapAngle(player.theta - dc.thv) * CONFIG.RADIUS;
        if (Math.abs(pS - dc.s) > 150 || Math.abs(player.z - dc.z) > 150) continue;
        pushFromArr(dc, dc.boxCols, dc.thv);
    }

    // 5. Farms (barns & greenhouses)
    for (const fm of built.farms) {
        if (fm.cyl !== player.cylinder || !fm.boxCols) continue;
        const pS = wrapAngle(player.theta - fm.thv) * CONFIG.RADIUS;
        if (Math.abs(pS - fm.s) > 160 || Math.abs(player.z - fm.z) > 160) continue;
        pushFromArr(fm, fm.boxCols, fm.thv);
    }

    // 6. Nearby City Buildings, Supermarkets & 3D Canal Bridges
    for (const c of built.cities) {
        if (c.cyl !== player.cylinder || !c.boxCols) continue;
        const pS = wrapAngle(player.theta - c.thv) * CONFIG.RADIUS;
        const rad = (c.colRad || c.r * 3.5) + reachW;
        if (Math.abs(pS - c.sc) > rad || Math.abs(player.z - c.zc) > rad) continue;
        pushFromArr(c, c.boxCols, c.thv);
    }
}

/**
 * Exact shared rain occlusion query at player-relative tangent offset `(lx, lz)` and absolute
 * elevation `elev`. Reuses `occBuf` & `lastIntMeta` populated by `updateWeather()` so ground
 * raindrop splashes respect every building roof, EV canopy, bridge, and Hydro-Pump footbridge!
 */
export function isRainOccludedAt(lx, lz, elev) {
    if (lastIntMeta && elev < lastIntMeta.roofY) {
        const ds = lastIntMeta.pRelS + lx;
        const dz = lastIntMeta.pRelZ + lz;
        const tx = ds * lastIntMeta.ca + dz * lastIntMeta.sa;
        const tz = -ds * lastIntMeta.sa + dz * lastIntMeta.ca;
        if (Math.abs(tx) < lastIntMeta.halfW && Math.abs(tz) < lastIntMeta.halfD) {
            return true;
        }
    }
    for (let k = 0; k < occCount; k++) {
        const o7 = k * 7;
        if (elev >= occBuf[o7 + 4]) continue;
        const dx = lx - occBuf[o7 + 0];
        const dz = lz - occBuf[o7 + 1];
        const hw = occBuf[o7 + 2];
        const hd = occBuf[o7 + 3];
        const bound = hw + hd;
        if (dx > bound || dx < -bound || dz > bound || dz < -bound) continue;
        const ca = occBuf[o7 + 5];
        const sa = occBuf[o7 + 6];
        const rx = dx * ca + dz * sa;
        const rz = -dx * sa + dz * ca;
        if (rx > -hw && rx < hw && rz > -hd && rz < hd) return true;
    }
    return false;
}

/**
 * Per-frame rain particle simulation, building/canopy occlusion, and adaptive audio update
 */
export function updateWeather(dt) {
    computeWeatherFromClock();
    ensureRainMesh();

    const rain = weatherState.rainIntensity;
    const activeInt = getActiveInterior();

    // Determine exact player elevation (works accurately even hovering below 0 m over carved river reaches!)
    const gAt = groundAt(player.theta, player.z);
    const playerElev = gAt + player.h;
    const surfaceBelow = Math.max(-5.5, getSupportHeight(player.theta, player.z, playerElev, 0.5));
    const altAboveSurface = Math.max(0, playerElev - surfaceBelow);
    const playerCeil = getCeilingHeight(player.theta, player.z, playerElev, 0.35);

    // Rain audio & streaks soften as you climb high above the ground/roofs, and clear above the cloud deck
    const surfaceFade = 1 / (1 + Math.max(0, altAboveSurface - 6) / 30);
    const cloudFade = 1 - sstep(620, 880, playerElev);
    const altAtten = surfaceFade * cloudFade;

    let insideLoadedBuilding = false;
    let indoorProx = 0;        // 1.0 right against exterior walls/windows -> quieter near building center
    let isGlassStructure = false;
    let openDoorBleed = 0;     // outdoor rain spill when standing near an open exterior door
    let intMeta = null;

    if (activeInt && activeInt.cyl === player.cylinder) {
        const t = activeInt.target;
        const baseH = t.baseH || 0;
        const ca = Math.cos(t.rot);
        const sa = Math.sin(t.rot);
        const pRelS = wrapAngle(player.theta - t.thv) * CONFIG.RADIUS - t.originS;
        const pRelZ = player.z - t.originZ;
        const px = pRelS * ca + pRelZ * sa;
        const pz = -pRelS * sa + pRelZ * ca;

        // Roof height above which open roof decks DO receive rain
        let roofY = baseH + (t.h || 4) + 0.35;
        let halfW = t.w / 2 + 0.35;
        let halfD = t.d / 2 + 0.35;
        let encloseW = t.w / 2;
        let encloseD = t.d / 2;
        let enclosedRoofY = roofY;

        if (t.type === 'maglev_station') {
            // Ground concourse (y < baseH + 5.5) is an enclosed glass hall; upper platform is open-sided under canopy
            halfW = 31.2;
            halfD = 6.9;
            roofY = baseH + 12.6;
            encloseW = t.w / 2;
            encloseD = t.d / 2;
            enclosedRoofY = baseH + 5.6;
        } else if (t.type === 'house') {
            roofY = baseH + t.h + 0.1;
            enclosedRoofY = roofY;
        } else if (t.type === 'apartment' || t.type === 'tower') {
            roofY = baseH + 0.34 + t.floors * t.floorH - 0.05;
            enclosedRoofY = roofY;
        }

        insideLoadedBuilding =
            Math.abs(px) < encloseW + 0.25 &&
            Math.abs(pz) < encloseD + 0.25 &&
            playerElev < enclosedRoofY;

        isGlassStructure = t.type === 'farm_greenhouse' || t.type === 'maglev_station';

        if (insideLoadedBuilding) {
            // Distance from nearest exterior wall/window (0 at wall -> largest at exact center of structure)
            const distWallX = Math.max(0, encloseW - Math.abs(px));
            const distWallZ = Math.max(0, encloseD - Math.abs(pz));
            const nearestWall = Math.min(distWallX, distWallZ);
            const minHalf = Math.max(3.5, Math.min(encloseW, encloseD));
            const relCenterDepth = Math.min(1, nearestWall / minHalf);

            // Exponential wall falloff + relative center attenuation so both small houses & huge towers quiet toward center
            const wallProx = Math.exp(-nearestWall / 8.5) * (1 - 0.28 * relCenterDepth);

            // Distance to the roof above (top floors & 1-story homes/greenhouses hear more roof rain than tower ground cores)
            const roofDist = Math.max(0, enclosedRoofY - playerElev);
            const roofWeight = isGlassStructure ? 0.58 : 0.34;
            const roofProx = Math.exp(-roofDist / 7.0) * roofWeight;

            const rawProx = Math.min(1, Math.max(wallProx, roofProx) + roofProx * 0.32);
            indoorProx = 0.15 + 0.85 * rawProx;

            // Let a subtle touch of crisp outdoor rain spill through any open exterior door right beside you
            if (activeInt.doors) {
                for (const d of activeInt.doors) {
                    if (d.isExterior && d.open && Math.abs((playerElev - baseH) - d.y0) < 2.6) {
                        const dd = Math.hypot(px - d.lx, pz - d.lz);
                        if (dd < 8.5) {
                            openDoorBleed = Math.max(openDoorBleed, 1 - dd / 8.5);
                        }
                    }
                }
            }
        }

        intMeta = { ca, sa, pRelS, pRelZ, halfW, halfD, roofY };
    }
    lastIntMeta = intMeta;

    const inVehicleCab =
        (truck.active && truck.cabView) ||
        Boolean(uiState.ride && !maglev.chase) ||
        Boolean(shuttleRide.active && !shuttleRide.inVacuum);
    const underCanopy = !insideLoadedBuilding && !inVehicleCab && playerCeil < 1e8;
    const inSpace = uiState.isExteriorView || Boolean(shuttleRide.active && shuttleRide.inVacuum);

    weatherState.sheltered = inSpace || insideLoadedBuilding || inVehicleCab || underCanopy;

    // Update adaptive Web Audio rainfall layers
    if (
        audioReady &&
        audioCtx &&
        outdoorGain &&
        patterGain &&
        outdoorFilter &&
        indoorWallGain &&
        indoorWallFilter &&
        indoorTapGain &&
        indoorTapFilter
    ) {
        const now = audioCtx.currentTime;
        const muted = weatherState.muted || inSpace;

        let outVol = 0;
        let outPatterVol = 0;
        let outCutoff = 1150 + 1450 * altAtten;
        let inWallVol = 0;
        let inWallCutoff = 760;
        let inTapVol = 0;
        let inTapFreq = 1150;

        if (!muted && rain > 0.005) {
            if (insideLoadedBuilding) {
                // Distinct indoor exterior-rain sound: warm wall wash + rain tapping on exterior roof/windows,
                // getting noticeably quieter & deeper the closer you move to the center of the structure
                inWallVol = rain * 0.21 * indoorProx;
                inTapVol = rain * (isGlassStructure ? 0.15 : 0.095) * indoorProx;
                inWallCutoff = (isGlassStructure ? 720 : 520) + (isGlassStructure ? 680 : 560) * indoorProx;
                inTapFreq = isGlassStructure ? 1520 : 1120;

                // Subtle open-air bleed when standing next to an open exterior doorway
                if (openDoorBleed > 0) {
                    outVol = rain * 0.09 * openDoorBleed;
                    outPatterVol = rain * 0.032 * openDoorBleed;
                    outCutoff = 1900;
                }
            } else if (inVehicleCab) {
                // Cozy enclosed semi cab / maglev cabin: rain drumming on windshield & roof
                inWallVol = rain * 0.175 * cloudFade;
                inTapVol = rain * 0.115 * cloudFade;
                inWallCutoff = 920;
                inTapFreq = 1420;
            } else if (underCanopy) {
                // Open-sided outdoor shelter (EV SuperStop, Maglev platform, house porch):
                // hear both the open rain around you AND rain drumming on the canopy overhead
                outVol = rain * 0.105 * altAtten;
                outPatterVol = rain * 0.032 * altAtten;
                outCutoff = 1850;
                inWallVol = rain * 0.055 * cloudFade;
                inTapVol = rain * 0.085 * cloudFade;
                inWallCutoff = 850;
                inTapFreq = 1320;
            } else {
                // Fully outdoors: crisp rain & ground splash at surface, smoothly quieting as you fly higher
                outVol = rain * 0.145 * altAtten;
                outPatterVol = rain * 0.055 * altAtten;
            }
        }

        outdoorGain.gain.setTargetAtTime(outVol, now, 0.22);
        patterGain.gain.setTargetAtTime(outPatterVol, now, 0.22);
        outdoorFilter.frequency.setTargetAtTime(outCutoff, now, 0.22);

        indoorWallGain.gain.setTargetAtTime(inWallVol, now, 0.22);
        indoorWallFilter.frequency.setTargetAtTime(inWallCutoff, now, 0.22);
        indoorTapGain.gain.setTargetAtTime(inTapVol, now, 0.22);
        indoorTapFilter.frequency.setTargetAtTime(inTapFreq, now, 0.22);
    }

    // Hide 3D rain streaks when clear, above the cloud deck, or outside the cylinder in vacuum
    if (rain < 0.02 || cloudFade < 0.02 || inSpace) {
        rainLines.visible = false;
        occCount = 0;
        return;
    }

    rainLines.visible = true;
    rainMat.opacity = Math.min(0.62, (0.12 + rain * 0.50) * cloudFade);
    // Tint streaks slightly warmer at dusk and cooler silvery-blue at night
    const d = timeState.dayFactor;
    rainMat.color.setRGB(0.76 + 0.14 * d, 0.86 + 0.08 * d, 0.98);

    // Advance continuous fall & gentle orbital cross-breeze
    const fallSpeed = 16.5 + rain * 6.5;
    fallOffset += fallSpeed * dt;
    windOffsetX += 1.6 * dt;
    windOffsetZ += 0.9 * dt;

    // Anchor the rain volume at the player's cylindrical surface point
    const anchorY = playerElev;
    positionOnCylinder(rainLines, player.theta, player.z, anchorY, 0);

    // Collect exact 3D oriented roof/canopy/rail/visible-interior occluders within the rain box
    collectRainOccluders(getLoadedInteriors());

    const sCur = player.theta * CONFIG.RADIUS;
    const zCur = player.z;
    const posAttr = rainLines.geometry.attributes.position;
    const arr = posAttr.array;

    const activeDrops = Math.floor(DROP_COUNT * (0.22 + 0.78 * rain));
    const slantX = 0.09;
    const slantZ = 0.05;
    const grp = activeCylGroup();
    const V = grp && grp.userData && grp.userData.valleys
        ? grp.userData.valleys[((Math.round(player.theta / (2 * Math.PI / 3)) % 3) + 3) % 3]
        : null;
    const rivSurf = V ? getRiverSurfaceAt(V, player.z) : -1.5;
    const floorRelY = Math.max(gAt, rivSurf) - anchorY;

    for (let i = 0; i < DROP_COUNT; i++) {
        const o6 = i * 6;
        if (i >= activeDrops) {
            arr[o6] = arr[o6 + 1] = arr[o6 + 2] = 0;
            arr[o6 + 3] = arr[o6 + 4] = arr[o6 + 5] = 0;
            continue;
        }

        const s5 = i * 5;
        const lx = modPos(dropSeeds[s5 + 0] - sCur + windOffsetX, BOX_W) - BOX_W * 0.5;
        const ly = modPos(dropSeeds[s5 + 1] - fallOffset * dropSeeds[s5 + 3] - anchorY, BOX_H) - BOX_H * 0.35;
        const lz = modPos(dropSeeds[s5 + 2] - zCur + windOffsetZ, BOX_D) - BOX_D * 0.5;
        const sLen = dropSeeds[s5 + 4];
        const yTop = ly + sLen;

        // 1. Discard streaks completely below ground / river surface
        if (yTop <= floorRelY) {
            arr[o6] = arr[o6 + 1] = arr[o6 + 2] = 0;
            arr[o6 + 3] = arr[o6 + 4] = arr[o6 + 5] = 0;
            continue;
        }

        let yBot = Math.max(floorRelY, ly);
        let occluded = false;
        const elevBot = anchorY + yBot;
        const elevTop = anchorY + yTop;

        // 2. Loaded Building / Facility Interior Occlusion (keeps rooms dry while rain pours outside windows!)
        if (intMeta && elevBot < intMeta.roofY) {
            const ds = intMeta.pRelS + lx;
            const dz = intMeta.pRelZ + lz;
            const tx = ds * intMeta.ca + dz * intMeta.sa;
            const tz = -ds * intMeta.sa + dz * intMeta.ca;
            if (Math.abs(tx) < intMeta.halfW && Math.abs(tz) < intMeta.halfD) {
                if (elevTop <= intMeta.roofY) {
                    occluded = true;
                } else {
                    const topRel = intMeta.roofY - anchorY;
                    if (topRel > yBot) yBot = topRel;
                }
            }
        }

        // 3. Semi Cab / Maglev Cabin Windshield Bubble
        if (!occluded && inVehicleCab && Math.abs(ly) < 3.5 && lx * lx + lz * lz < 7.5) {
            occluded = true;
        }

        // 4. Exact 3D Roof, EV Solar Canopy & Elevated Maglev Rail Occlusion
        if (!occluded && occCount > 0) {
            for (let k = 0; k < occCount; k++) {
                const o7 = k * 7;
                const topH = occBuf[o7 + 4];
                if (elevBot >= topH) continue;
                const dx = lx - occBuf[o7 + 0];
                const dz = lz - occBuf[o7 + 1];
                const hw = occBuf[o7 + 2];
                const hd = occBuf[o7 + 3];
                const bound = hw + hd;
                if (dx > bound || dx < -bound || dz > bound || dz < -bound) continue;
                const ca = occBuf[o7 + 5];
                const sa = occBuf[o7 + 6];
                const rx = dx * ca + dz * sa;
                const rz = -dx * sa + dz * ca;
                if (rx > -hw && rx < hw && rz > -hd && rz < hd) {
                    if (elevTop <= topH) {
                        occluded = true;
                        break;
                    }
                    const topRel = topH - anchorY;
                    if (topRel > yBot) yBot = topRel;
                }
            }
        }

        if (occluded || yTop <= yBot + 0.04) {
            arr[o6] = arr[o6 + 1] = arr[o6 + 2] = 0;
            arr[o6 + 3] = arr[o6 + 4] = arr[o6 + 5] = 0;
            continue;
        }

        // Keep clipped bottom tip on the exact slanted streak trajectory
        const botShift = yBot - ly;
        arr[o6 + 0] = lx - slantX * botShift;
        arr[o6 + 1] = yBot;
        arr[o6 + 2] = lz - slantZ * botShift;

        arr[o6 + 3] = lx - slantX * sLen;
        arr[o6 + 4] = yTop;
        arr[o6 + 5] = lz - slantZ * sLen;
    }

    posAttr.needsUpdate = true;
}