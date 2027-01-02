/**
 * File: src/world/holodeck/holodeckEngine.js
 * Sensory Deprivation Pod — Holodeck Simulation Engine, Course Selector UI & Course-Only HUD
 *
 * Manages:
 *  - `openSensoryPodUI()`: Course picker modal inside Hall 1D's Dry-Type Pod (only available courses shown)
 *  - `startHolodeckCourse(courseId)`: Saves cylinder player position, spins up isolated Cartesian `holodeck.scene`,
 *    mounts course-only HUD (including clickable `Exit Course` button visible ONLY during active courses),
 *    and teleports seamlessly between morphing 3D stages with a cyan holographic dissolve flash!
 *  - `updateHolodeck(dt)`: First-person WASD walking, Space jumping, AABB collision (`0.45 m` radius),
 *    spatial walk-through triggers, and camera rendering.
 *  - `exitHolodeckCourse()`: Disposes GPU resources, hides course HUD, and restores player cleanly in Hall 1D.
 */

import * as THREE from 'three';
import { CONFIG } from '../../config.js';
import { world, player, keys, uiState } from '../../state.js';
import { dom, showToast } from '../../ui/hud.js';
import { openDevicePanel, closeDevicePanel, enterCursorMode, exitCursorMode } from '../../ui/cursorMode.js';
import { holodeck, listHolodeckCourses, getHolodeckCourse } from './holodeckState.js';
import { silenceWeatherAudio } from '../weather.js';
import './courses/urbanMasterPlanStages.js';
import './courses/macroInfra/macroInfraCourse.js';
import './courses/overwalkBlocks/overwalkBlocksCourse.js';

let hudEl = null;
let flashEl = null;
let currentStageDef = null;
let currentStageBuilt = null;
let currentDialogueQueue = [];
const hiddenDefaultHUD = new Map();

// Fixed-Slot Dynamic PointLight Pool (`PERF-05`): keeps NUM_POINT_LIGHTS strictly constant (`4`),
// eliminating WebGL GLSL shader recompilation stutters on zone toggles and capping PBR light cost!
const MAX_POOL_LIGHTS = 4;
let lightPool = [];
let stageVirtualLights = [];

// Zero-Allocation 2D Spatial Hash Grid for Holodeck Colliders (`4 × 4 m` cells -> O(1) physics!)
const HOLO_GRID_CELL = 4.0;
let colliderGrid = new Map();
let colliderGridSource = null;
let colliderGridCount = -1;
let colliderQueryStamp = 1;

function holoCellKey(gx, gz) {
    return (gx + 2048) * 4096 + (gz + 2048);
}

function buildColliderGrid(colliders) {
    colliderGrid = new Map();
    colliderGridSource = colliders || null;
    colliderGridCount = colliders ? colliders.length : 0;
    if (!colliders || !colliders.length) return;
    for (let i = 0; i < colliders.length; i++) {
        const c = colliders[i];
        if (!c || !Number.isFinite(c.x0) || !Number.isFinite(c.x1) || !Number.isFinite(c.z0) || !Number.isFinite(c.z1)) {
            continue;
        }
        c._qs = 0;
        const gx0 = Math.floor(c.x0 / HOLO_GRID_CELL);
        const gx1 = Math.floor(c.x1 / HOLO_GRID_CELL);
        const gz0 = Math.floor(c.z0 / HOLO_GRID_CELL);
        const gz1 = Math.floor(c.z1 / HOLO_GRID_CELL);
        for (let gx = gx0; gx <= gx1; gx++) {
            for (let gz = gz0; gz <= gz1; gz++) {
                const key = holoCellKey(gx, gz);
                let bucket = colliderGrid.get(key);
                if (!bucket) {
                    bucket = [];
                    colliderGrid.set(key, bucket);
                }
                bucket.push(c);
            }
        }
    }
}

function ensureColliderGrid() {
    const cols = holodeck.colliders;
    if (!cols) return;
    if (colliderGridSource !== cols || colliderGridCount !== cols.length || (cols.length > 0 && colliderGrid.size === 0)) {
        buildColliderGrid(cols);
    }
}

function updateDynamicLightPool(px, py, pz) {
    if (!lightPool.length) return;
    if (!stageVirtualLights.length) {
        for (let i = 0; i < lightPool.length; i++) lightPool[i].intensity = 0;
        return;
    }
    // Select up to MAX_POOL_LIGHTS nearest visible virtual lights (weighting vertical floor separation!)
    const chosen = [];
    const chosenD2 = [];
    for (let i = 0; i < stageVirtualLights.length; i++) {
        const vl = stageVirtualLights[i];
        if (vl.parent && !vl.parent.visible) continue;
        const dx = vl.x - px;
        const dy = (vl.y - (py + 1.5)) * 2.4;
        const dz = vl.z - pz;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (chosen.length < MAX_POOL_LIGHTS) {
            chosen.push(vl);
            chosenD2.push(d2);
        } else {
            let worstIdx = 0;
            for (let k = 1; k < MAX_POOL_LIGHTS; k++) {
                if (chosenD2[k] > chosenD2[worstIdx]) worstIdx = k;
            }
            if (d2 < chosenD2[worstIdx]) {
                chosen[worstIdx] = vl;
                chosenD2[worstIdx] = d2;
            }
        }
    }
    for (let i = 0; i < lightPool.length; i++) {
        const pl = lightPool[i];
        if (i < chosen.length) {
            const vl = chosen[i];
            pl.position.set(vl.x, vl.y, vl.z);
            pl.color.copy(vl.color);
            pl.intensity = vl.intensity;
            pl.distance = vl.distance;
        } else {
            pl.intensity = 0;
        }
    }
}

/**
 * Cleanly hide all default O'Neill Cylinder habitat HUD panels while inside a Holodeck
 * course, and restore their exact previous display state on course exit.
 */
function setDefaultHabitatHUDVisible(visible) {
    if (typeof document === 'undefined') return;
    if (!visible) {
        const topRightBar = document.getElementById('hud-top-right') || (dom.btnBeacons ? dom.btnBeacons.parentElement : null);
        const targets = [
            document.getElementById('hud-top-left'),
            topRightBar,
            document.getElementById('home-beacon-pill'),
            document.getElementById('interior-prompt'),
            document.getElementById('truck-hud'),
            document.getElementById('forklift-hud'),
            document.getElementById('yarddog-hud')
        ];
        for (const el of targets) {
            if (!el || hiddenDefaultHUD.has(el)) continue;
            hiddenDefaultHUD.set(el, el.style.display);
            el.style.display = 'none';
        }
    } else {
        for (const [el, prevDisplay] of hiddenDefaultHUD.entries()) {
            if (el) el.style.display = prevDisplay;
        }
        hiddenDefaultHUD.clear();
    }
}

function ensureHolodeckDOM() {
    if (!flashEl) {
        flashEl = document.createElement('div');
        flashEl.id = 'holodeck-flash';
        flashEl.className = 'fixed inset-0 z-40 pointer-events-none transition-opacity duration-300';
        flashEl.style.background = 'radial-gradient(circle, rgba(34,211,238,0.55) 0%, rgba(2,6,23,0.92) 100%)';
        flashEl.style.opacity = '0';
        flashEl.style.display = 'none';
        document.body.appendChild(flashEl);
    }
    if (!hudEl) {
        hudEl = document.createElement('div');
        hudEl.id = 'holodeck-course-hud';
        hudEl.className = 'fixed inset-0 z-20 pointer-events-none hidden';
        document.body.appendChild(hudEl);
    }
}

function triggerHoloFlash() {
    ensureHolodeckDOM();
    flashEl.style.display = 'block';
    flashEl.style.opacity = '1';
    setTimeout(() => {
        if (flashEl) flashEl.style.opacity = '0';
        setTimeout(() => {
            if (flashEl && flashEl.style.opacity === '0') flashEl.style.display = 'none';
        }, 320);
    }, 110);
}

function disposeCurrentStage() {
    if (holodeck.stageGroup && holodeck.scene) {
        holodeck.scene.remove(holodeck.stageGroup);
    }
    for (const d of holodeck.disposables) {
        if (d && typeof d.dispose === 'function') d.dispose();
    }
    holodeck.stageGroup = null;
    holodeck.colliders = [];
    holodeck.triggers = [];
    holodeck.disposables = [];
    holodeck.firedTriggers.clear();
    holodeck.stageController = null;
    currentStageBuilt = null;
    lightPool = [];
    stageVirtualLights = [];
    colliderGrid.clear();
    colliderGridSource = null;
    colliderGridCount = -1;
}

function renderCourseHUD() {
    if (!hudEl || !holodeck.active) return;
    const course = getHolodeckCourse(holodeck.courseId);
    if (!course) return;
    const stageCount = course.stages.length;
    const stageTitle = currentStageDef ? currentStageDef.title : '';
    const dlg = currentDialogueQueue[holodeck.dialogueIdx] || currentDialogueQueue[currentDialogueQueue.length - 1] || null;
    const hasMoreDialogue = holodeck.dialogueIdx < currentDialogueQueue.length - 1;
    const isLastStage = holodeck.stageIdx >= stageCount - 1;
    const objective = currentStageBuilt?.objective || '';
    const actionLabel = currentStageBuilt?.actionLabel || '';

    hudEl.innerHTML =
        // Top-Left Stage Status Badge
        `<div class="fixed top-4 left-4 pointer-events-auto hud-panel rounded-xl px-3.5 py-2 border border-cyan-400/45 shadow-xl max-w-sm">` +
            `<div class="flex items-center gap-2">` +
                `<span class="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span>` +
                `<span class="text-[10px] font-extrabold uppercase tracking-wider text-cyan-300">Concept Lab • Holodeck</span>` +
                `<span class="text-[10px] font-mono text-slate-400">${holodeck.stageIdx + 1} / ${stageCount}</span>` +
            `</div>` +
            `<div class="text-xs font-bold text-white mt-0.5">${course.title} — ${stageTitle}</div>` +
            (objective ? `<div class="text-[10.5px] text-sky-200/90 mt-0.5 leading-snug">${objective}</div>` : '') +
        `</div>` +

        // Top-Right Concept-Only Control Strip (ALWAYS accessible when freeing mouse via [Tab] or [Esc]!)
        `<div class="fixed top-4 right-4 pointer-events-auto flex items-center gap-2 flex-wrap justify-end">` +
            `<span class="hidden sm:inline-block hud-panel rounded-lg px-2.5 py-1.5 text-[10.5px] text-slate-300 border border-slate-700/80">[Tab] Free Mouse</span>` +
            (course.stages.length > 1
                ? `<select data-holo-jump class="hud-panel rounded-lg px-2 py-1.5 text-[11px] font-bold text-cyan-100 bg-slate-900/95 border border-cyan-500/45 cursor-pointer max-w-[200px]">` +
                      course.stages.map((st, idx) =>
                          `<option value="${idx}" ${idx === holodeck.stageIdx ? 'selected' : ''}>${st.title}</option>`
                      ).join('') +
                  `</select>`
                : '') +
            (actionLabel
                ? `<button type="button" data-holo-action class="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-500/25 hover:bg-amber-500/40 border border-amber-400/70 text-amber-100 shadow-lg transition cursor-pointer">${actionLabel}</button>`
                : '') +
            (!isLastStage
                ? `<button type="button" data-holo-next class="px-3 py-1.5 rounded-lg text-xs font-bold bg-cyan-500/25 hover:bg-cyan-500/40 border border-cyan-400/70 text-cyan-100 shadow-lg transition cursor-pointer">Next →</button>`
                : '') +
            `<button type="button" data-holo-exit class="px-3.5 py-1.5 rounded-lg text-xs font-extrabold bg-rose-600/85 hover:bg-rose-500 border border-rose-300/60 text-white shadow-lg shadow-rose-950/50 transition cursor-pointer">Exit Concept</button>` +
        `</div>` +

        // Bottom Architect Mentor Dialogue Card
        (dlg
            ? `<div class="fixed bottom-5 left-1/2 -translate-x-1/2 w-[92vw] max-w-2xl pointer-events-auto hud-panel rounded-2xl px-4 py-3 border border-cyan-400/40 shadow-2xl">` +
                  `<div class="flex items-center justify-between gap-2 mb-1">` +
                      `<span class="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">${dlg.speaker}</span>` +
                      (hasMoreDialogue
                          ? `<button type="button" data-holo-dlg-next class="px-2.5 py-0.5 rounded-md text-[10.5px] font-bold bg-cyan-500/25 hover:bg-cyan-500/40 border border-cyan-400/60 text-cyan-100 cursor-pointer">Continue [E] →</button>`
                          : `<span class="text-[10px] font-mono text-slate-400">WASD Move • Mouse Look • [Tab] Mouse</span>`) +
                  `</div>` +
                  `<p class="text-xs text-slate-100 leading-relaxed">${dlg.text}</p>` +
              `</div>`
            : '');

    const jumpSel = hudEl.querySelector('[data-holo-jump]');
    if (jumpSel) {
        jumpSel.addEventListener('change', (e) => {
            const targetIdx = Number(e.target.value);
            e.target.blur();
            loadHolodeckStage(targetIdx);
        });
    }

    const exitBtn = hudEl.querySelector('[data-holo-exit]');
    if (exitBtn) exitBtn.addEventListener('click', (e) => { e.stopPropagation(); exitHolodeckCourse(); });

    const nextBtn = hudEl.querySelector('[data-holo-next]');
    if (nextBtn) nextBtn.addEventListener('click', (e) => { e.stopPropagation(); loadHolodeckStage(holodeck.stageIdx + 1); });

    const actBtn = hudEl.querySelector('[data-holo-action]');
    if (actBtn) actBtn.addEventListener('click', (e) => { e.stopPropagation(); handleHolodeckInteractKey(); });

    const dlgBtn = hudEl.querySelector('[data-holo-dlg-next]');
    if (dlgBtn) dlgBtn.addEventListener('click', (e) => { e.stopPropagation(); advanceHolodeckDialogue(); });
}

function advanceHolodeckDialogue() {
    if (holodeck.dialogueIdx < currentDialogueQueue.length - 1) {
        holodeck.dialogueIdx++;
        renderCourseHUD();
        return true;
    }
    return false;
}

export function handleHolodeckInteractKey() {
    if (!holodeck.active) return;
    if (uiState.activeDeviceUI) {
        exitCursorMode();
        return;
    }
    if (advanceHolodeckDialogue()) return;
    if (currentStageBuilt && typeof currentStageBuilt.onStageAction === 'function') {
        currentStageBuilt.onStageAction();
    }
}

function loadHolodeckStage(stageIdx) {
    const course = getHolodeckCourse(holodeck.courseId);
    if (!course) return;
    if (stageIdx < 0 || stageIdx >= course.stages.length) {
        exitHolodeckCourse(true);
        return;
    }

    closeDevicePanel(true);
    keys['KeyW'] = keys['KeyS'] = keys['KeyA'] = keys['KeyD'] = false;
    triggerHoloFlash();
    disposeCurrentStage();

    holodeck.stageIdx = stageIdx;
    currentStageDef = course.stages[stageIdx];

    if (!holodeck.scene) {
        holodeck.scene = new THREE.Scene();
    }
    // Reset scene lights cleanly per stage
    while (holodeck.scene.children.length) {
        holodeck.scene.remove(holodeck.scene.children[0]);
    }

    let stageAmb = null, stageHemi = null, stageSun = null;

    const stageApi = {
        nextStage: () => loadHolodeckStage(holodeck.stageIdx + 1),
        completeCourse: () => exitHolodeckCourse(true),
        setDialogue: (speaker, text) => {
            currentDialogueQueue = [{ speaker, text }];
            holodeck.dialogueIdx = 0;
            renderCourseHUD();
        },
        setAtmosphere: ({ skyColor, fogDensity, ambientIntensity, hemiIntensity, sunIntensity, sunColor } = {}) => {
            if (skyColor != null) {
                holodeck.scene.background = new THREE.Color(skyColor);
                holodeck.scene.fog = new THREE.FogExp2(skyColor, fogDensity ?? 0.012);
            }
            if (stageAmb && ambientIntensity != null) stageAmb.intensity = ambientIntensity;
            if (stageHemi && hemiIntensity != null) stageHemi.intensity = hemiIntensity;
            if (stageSun && sunIntensity != null) stageSun.intensity = sunIntensity;
            if (stageSun && sunColor != null) stageSun.color.set(sunColor);
        },
        teleport: (x, y, z, yaw = null, pitch = null) => {
            holodeck.player.x = x;
            holodeck.player.y = y;
            holodeck.player.z = z;
            holodeck.player.vy = 0;
            if (yaw != null) holodeck.player.yaw = yaw;
            if (pitch != null) holodeck.player.pitch = pitch;
            holodeck.player.onGround = true;
            if (currentStageBuilt && typeof currentStageBuilt.onStageUpdate === 'function') {
                currentStageBuilt.onStageUpdate(holodeck.player);
            }
        }
    };

    const built = currentStageDef.build(stageApi);
    currentStageBuilt = built;

    holodeck.scene.background = new THREE.Color(built.skyColor ?? 0x050b16);
    holodeck.scene.fog = new THREE.FogExp2(built.skyColor ?? 0x050b16, 0.012);

    stageAmb = new THREE.AmbientLight(built.ambientColor ?? 0xdbeafe, (built.ambientIntensity ?? 0.65) * 0.42);
    stageHemi = new THREE.HemisphereLight(0xe0f2fe, 0x334155, 0.34);
    stageSun = new THREE.DirectionalLight(0xfff7ed, 0.58);
    stageSun.position.set(24, 38, 18);
    holodeck.scene.add(stageAmb, stageHemi, stageSun);

    holodeck.stageGroup = built.group;
    holodeck.colliders = built.colliders || [];
    holodeck.triggers = built.triggers || [];
    holodeck.disposables = built.disposables || [];
    holodeck.scene.add(holodeck.stageGroup);
    buildColliderGrid(holodeck.colliders);

    // Mount fixed 4-slot PointLight pool once per stage (constant NUM_POINT_LIGHTS -> ZERO shader recompiles!)
    stageVirtualLights = built.virtualLights || [];
    lightPool = [];
    if (stageVirtualLights.length > 0) {
        const poolCount = Math.min(MAX_POOL_LIGHTS, stageVirtualLights.length);
        for (let i = 0; i < poolCount; i++) {
            const pl = new THREE.PointLight(0xffffff, 0, 32, 1.6);
            holodeck.scene.add(pl);
            lightPool.push(pl);
        }
    }

    // Teleport player seamlessly to the new stage's exact starting coordinates & facing angle
    const sp = built.spawn || { x: 0, y: 0, z: 6, yaw: 0, pitch: 0 };
    holodeck.player.x = sp.x;
    holodeck.player.y = sp.y;
    holodeck.player.z = sp.z;
    holodeck.player.vy = 0;
    holodeck.player.yaw = sp.yaw;
    holodeck.player.pitch = sp.pitch ?? 0;
    holodeck.player.onGround = true;

    currentDialogueQueue = Array.isArray(built.openingDialogue) ? built.openingDialogue : [];
    holodeck.dialogueIdx = 0;

    if (typeof built.onStageReady === 'function') {
        built.onStageReady();
    }
    if (typeof built.onStageUpdate === 'function') {
        built.onStageUpdate(holodeck.player);
    }
    updateDynamicLightPool(holodeck.player.x, holodeck.player.y, holodeck.player.z);

    renderCourseHUD();
}

export function startHolodeckCourse(courseId, startStageIdx = 0) {
    const course = getHolodeckCourse(courseId);
    if (!course) return;

    closeDevicePanel(true);
    ensureHolodeckDOM();

    // Save exact O'Neill Cylinder player state & camera frustum so exit restores verbatim
    holodeck.savedWorldState = {
        cylinder: player.cylinder,
        theta: player.theta,
        z: player.z,
        h: player.h,
        vh: player.vh,
        yaw: player.yaw,
        pitch: player.pitch,
        onGround: player.onGround,
        camNear: world.camera ? world.camera.near : 0.2,
        camFar: world.camera ? world.camera.far : 480000
    };
    if (world.camera) {
        world.camera.near = 0.2;
        world.camera.far = 500;
        world.camera.updateProjectionMatrix();
    }

    holodeck.active = true;
    holodeck.courseId = course.id;
    keys['KeyW'] = keys['KeyS'] = keys['KeyA'] = keys['KeyD'] = false;
    silenceWeatherAudio();

    setDefaultHabitatHUDVisible(false);
    hudEl.classList.remove('hidden');
    const clampedIdx = Math.max(0, Math.min(course.stages.length - 1, startStageIdx || 0));
    loadHolodeckStage(clampedIdx);

    // Seamless transition directly into first-person walking camera inside the Concept Lab Holodeck!
    exitCursorMode();
    showToast(`Concept Lab Active • ${course.title} (Press [Tab] to use Mouse / Exit Concept)`);
}

export function exitHolodeckCourse(completed = false) {
    if (!holodeck.active) return;

    closeDevicePanel(true);
    keys['KeyW'] = keys['KeyS'] = keys['KeyA'] = keys['KeyD'] = false;
    triggerHoloFlash();
    disposeCurrentStage();
    holodeck.active = false;
    holodeck.courseId = null;
    currentStageDef = null;
    currentDialogueQueue = [];

    if (hudEl) {
        hudEl.classList.add('hidden');
        hudEl.innerHTML = '';
    }
    setDefaultHabitatHUDVisible(true);

    // Restore player & exact cylinder camera frustum cleanly in Hall 1D
    if (holodeck.savedWorldState) {
        const { camNear, camFar, ...playerState } = holodeck.savedWorldState;
        Object.assign(player, playerState);
        if (world.camera && camNear != null && camFar != null) {
            world.camera.near = camNear;
            world.camera.far = camFar;
            world.camera.updateProjectionMatrix();
        }
        holodeck.savedWorldState = null;
    }
    keys['KeyW'] = keys['KeyS'] = keys['KeyA'] = keys['KeyD'] = false;

    // Return smoothly to camera control inside Hall 1D
    exitCursorMode();
    showToast(
        completed
            ? 'Concept Review Complete! Returned to Hall 1D Concept Lab.'
            : 'Exited Concept Lab — Returned to Hall 1D.'
    );
}

const HOLO_STEP_UP_MAX = 0.34;
const HOLO_PLAYER_H = 1.72;
const HOLO_HEADROOM_PAD = 0.04;
const HOLO_HEAD_R = 0.26; // Narrower head radius prevents false ceiling hits on vertical stairwell cutout edges!

function isBlockedHolo(x, y, z, r = 0.45, h = HOLO_PLAYER_H) {
    ensureColliderGrid();
    const stamp = ++colliderQueryStamp;
    const gx0 = Math.floor((x - r) / HOLO_GRID_CELL);
    const gx1 = Math.floor((x + r) / HOLO_GRID_CELL);
    const gz0 = Math.floor((z - r) / HOLO_GRID_CELL);
    const gz1 = Math.floor((z + r) / HOLO_GRID_CELL);
    for (let gx = gx0; gx <= gx1; gx++) {
        for (let gz = gz0; gz <= gz1; gz++) {
            const bucket = colliderGrid.get(holoCellKey(gx, gz));
            if (!bucket) continue;
            for (let i = 0; i < bucket.length; i++) {
                const c = bucket[i];
                if (c._qs === stamp) continue;
                c._qs = stamp;
                if (c.disabled) continue;
                if (c.y1 <= y + HOLO_STEP_UP_MAX) continue;
                if (y + h <= c.y0 + 0.06 || y >= c.y1 - 0.06) continue;
                if (x + r > c.x0 && x - r < c.x1 && z + r > c.z0 && z - r < c.z1) {
                    return true;
                }
            }
        }
    }
    return false;
}

function getFloorSupportHolo(x, y, z, r = 0.40) {
    ensureColliderGrid();
    let bestY = Number.isFinite(currentStageBuilt?.baseFloorY) ? currentStageBuilt.baseFloorY : 0;
    const stamp = ++colliderQueryStamp;
    const gx0 = Math.floor((x - r) / HOLO_GRID_CELL);
    const gx1 = Math.floor((x + r) / HOLO_GRID_CELL);
    const gz0 = Math.floor((z - r) / HOLO_GRID_CELL);
    const gz1 = Math.floor((z + r) / HOLO_GRID_CELL);
    for (let gx = gx0; gx <= gx1; gx++) {
        for (let gz = gz0; gz <= gz1; gz++) {
            const bucket = colliderGrid.get(holoCellKey(gx, gz));
            if (!bucket) continue;
            for (let i = 0; i < bucket.length; i++) {
                const c = bucket[i];
                if (c._qs === stamp) continue;
                c._qs = stamp;
                if (c.disabled) continue;
                if (x + r > c.x0 && x - r < c.x1 && z + r > c.z0 && z - r < c.z1) {
                    if (c.y1 <= y + HOLO_STEP_UP_MAX + 0.04 && c.y1 > bestY) {
                        bestY = c.y1;
                    }
                }
            }
        }
    }
    return bestY;
}

function getCeilingHolo(x, y, z, r = HOLO_HEAD_R) {
    ensureColliderGrid();
    let best = 1e9;
    const minBase = y + 0.45;
    const stamp = ++colliderQueryStamp;
    const gx0 = Math.floor((x - r) / HOLO_GRID_CELL);
    const gx1 = Math.floor((x + r) / HOLO_GRID_CELL);
    const gz0 = Math.floor((z - r) / HOLO_GRID_CELL);
    const gz1 = Math.floor((z + r) / HOLO_GRID_CELL);
    for (let gx = gx0; gx <= gx1; gx++) {
        for (let gz = gz0; gz <= gz1; gz++) {
            const bucket = colliderGrid.get(holoCellKey(gx, gz));
            if (!bucket) continue;
            for (let i = 0; i < bucket.length; i++) {
                const c = bucket[i];
                if (c._qs === stamp) continue;
                c._qs = stamp;
                if (c.disabled) continue;
                if (c.y0 >= minBase && c.y0 < best) {
                    if (x + r > c.x0 && x - r < c.x1 && z + r > c.z0 && z - r < c.z1) {
                        best = c.y0;
                    }
                }
            }
        }
    }
    return best;
}

/**
 * Predictive step-up headroom & anti-wedge check:
 * Prevents stepping up onto any stair/curb if the elevated head height would hit an overhead
 * ceiling/slab, and always lets a pinched player retreat back down or toward greater headroom.
 */
function canStepToHolo(curX, curY, curZ, nx, nz, onGround) {
    const candSup = onGround ? getFloorSupportHolo(nx, curY, nz) : curY;
    const stepUpY = (onGround && candSup > curY && candSup <= curY + HOLO_STEP_UP_MAX + 0.04) ? candSup : curY;

    // When stepping up onto a stair tread (`stepUpY > curY`), check collision at `stepUpY` so sprinting
    // up short treads (`0.28 m`) never falsely hits Step k+2 (`+0.38 m`) before rising to Step k+1!
    const clearAtTarget = stepUpY > curY
        ? !isBlockedHolo(nx, stepUpY, nz)
        : !isBlockedHolo(nx, curY, nz);

    if (clearAtTarget) {
        const ceilY = getCeilingHolo(nx, stepUpY, nz, HOLO_HEAD_R);
        if (ceilY >= stepUpY + HOLO_PLAYER_H + HOLO_HEADROOM_PAD) {
            return { ok: true, nextY: stepUpY };
        }
    }

    // Escape-safe unsticking if already pinched beneath an overhead slab/beam:
    // forbid stepping onto any higher surface or into a solid stair riser, while allowing flat/downhill retreat!
    const curCeil = getCeilingHolo(curX, curY, curZ, HOLO_HEAD_R);
    if (curCeil < curY + HOLO_PLAYER_H + HOLO_HEADROOM_PAD) {
        if (!isBlockedHolo(nx, curY, nz, 0.45, 1.15)) {
            const footCur = getFloorSupportHolo(curX, curY, curZ, 0.08);
            const footNext = getFloorSupportHolo(nx, curY, nz, 0.08);
            const nextCeil = getCeilingHolo(nx, curY, nz, HOLO_HEAD_R);
            if (footNext <= footCur + 0.01 && (nextCeil >= curCeil - 0.01)) {
                const effY = footNext < curY ? Math.max(footNext, curY - 0.35) : curY;
                return { ok: true, nextY: effY };
            }
        }
    }
    return { ok: false, nextY: curY };
}

/**
 * Per-frame Holodeck physics, spatial triggers, and first-person camera update.
 */
export function updateHolodeck(dt) {
    if (!holodeck.active || !holodeck.scene) return;
    const p = holodeck.player;
    const isSprinting = Boolean(keys['ShiftLeft'] || keys['ShiftRight']);
    const walkSpeed = isSprinting ? CONFIG.WALK_SPEED * 1.8 : CONFIG.WALK_SPEED;

    let fwd = 0;
    let right = 0;
    if (!uiState.cursorMode) {
        if (keys['KeyW']) fwd += 1;
        if (keys['KeyS']) fwd -= 1;
        if (keys['KeyD']) right += 1;
        if (keys['KeyA']) right -= 1;
    }

    if (fwd !== 0 || right !== 0) {
        const mag = Math.hypot(fwd, right);
        fwd /= mag;
        right /= mag;
        const sy = Math.sin(p.yaw);
        const cy = Math.cos(p.yaw);
        const totalDx = (fwd * sy + right * cy) * walkSpeed * dt;
        const totalDz = (-fwd * cy + right * sy) * walkSpeed * dt;
        const dist = Math.hypot(totalDx, totalDz);
        const steps = Math.max(1, Math.ceil(dist / 0.12));
        const stepDx = totalDx / steps;
        const stepDz = totalDz / steps;

        for (let s = 0; s < steps; s++) {
            const nx = p.x + stepDx;
            const nz = p.z + stepDz;
            let res = canStepToHolo(p.x, p.y, p.z, nx, nz, p.onGround);
            if (res.ok) {
                p.x = nx;
                p.z = nz;
                if (p.onGround) p.y = res.nextY;
            } else {
                res = canStepToHolo(p.x, p.y, p.z, nx, p.z, p.onGround);
                if (res.ok) {
                    p.x = nx;
                    if (p.onGround) p.y = res.nextY;
                } else {
                    res = canStepToHolo(p.x, p.y, p.z, p.x, nz, p.onGround);
                    if (res.ok) {
                        p.z = nz;
                        if (p.onGround) p.y = res.nextY;
                    }
                }
            }
        }
    }

    const supY = getFloorSupportHolo(p.x, p.y, p.z);
    if (p.onGround) {
        if (p.y > supY + 0.25) {
            p.onGround = false;
        } else if (supY <= p.y || getCeilingHolo(p.x, supY, p.z, HOLO_HEAD_R) >= supY + HOLO_PLAYER_H + HOLO_HEADROOM_PAD) {
            p.y = supY;
        }
    }
    if (!p.onGround) {
        const prevY = p.y;
        p.vy -= CONFIG.GRAVITY * dt;
        let nextY = p.y + p.vy * dt;
        if (p.vy > 0) {
            const ceilY = getCeilingHolo(p.x, prevY, p.z, HOLO_HEAD_R);
            if (nextY + HOLO_PLAYER_H + HOLO_HEADROOM_PAD > ceilY) {
                nextY = Math.max(prevY, ceilY - HOLO_PLAYER_H - HOLO_HEADROOM_PAD);
                p.vy = 0;
            }
        }
        if (p.vy <= 0 && nextY <= supY) {
            nextY = supY;
            p.vy = 0;
            p.onGround = true;
        }
        p.y = nextY;
    }

    // Per-frame stage visibility/LOD culling hook + dynamic 4-slot PointLight pool update
    if (currentStageBuilt && typeof currentStageBuilt.onStageUpdate === 'function') {
        currentStageBuilt.onStageUpdate(p);
    }
    updateDynamicLightPool(p.x, p.y, p.z);

    // Check 3D spatial walk-through triggers (including vertical Y band so Floor 2 never fires Floor 1 portals!)
    for (let i = 0; i < holodeck.triggers.length; i++) {
        const tr = holodeck.triggers[i];
        if (tr.once && holodeck.firedTriggers.has(tr.id)) continue;
        if (
            p.x >= tr.x0 && p.x <= tr.x1 &&
            p.z >= tr.z0 && p.z <= tr.z1 &&
            p.y >= (tr.yMin ?? -0.5) && p.y <= (tr.yMax ?? 2.6)
        ) {
            holodeck.firedTriggers.add(tr.id);
            if (typeof tr.onEnter === 'function') {
                tr.onEnter();
                break; // Stage may have morphed/teleported on trigger!
            }
        }
    }

    // Position first-person camera cleanly inside the Holodeck
    const eyeY = p.y + 1.70;
    const cp = Math.cos(p.pitch);
    const sp = Math.sin(p.pitch);
    const sy = Math.sin(p.yaw);
    const cy = Math.cos(p.yaw);
    world.camera.up.set(0, 1, 0);
    world.camera.position.set(p.x, eyeY, p.z);
    world.camera.lookAt(p.x + sy * cp * 20, eyeY + sp * 20, p.z - cy * cp * 20);

    // Suppress "Enter Habitat" overlay while inside an active Holodeck course so Exit Course is always clickable!
    if (dom.overlay && dom.overlay.style.display !== 'none') {
        dom.overlay.style.display = 'none';
        enterCursorMode(true);
    }
}

/**
 * Open the Sensory Deprivation Pod Concept Lab Selector UI inside Hall 1D.
 */
export function openSensoryPodUI() {
    const concepts = listHolodeckCourses();
    let selectedId = concepts[0]?.id || null;

    openDevicePanel({
        id: 'sensory_pod_selector',
        title: 'Hall 1D • Concept Lab — Sensory Immersion Pod',
        subtitle: `${concepts.length} Interactive 3D Concept Design${concepts.length === 1 ? '' : 's'} • Press [Tab] inside to Exit Concept`,
        widthClass: 'max-w-3xl',
        buildBody: (container) => {
            const render = () => {
                const activeConcept = concepts.find(c => c.id === selectedId) || concepts[0] || null;

                // Compact scrollable concept list (scales cleanly as you add new test prototypes!)
                const listHtml = concepts.map((c, idx) => {
                    const isSel = activeConcept && c.id === activeConcept.id;
                    const modCount = c.stages?.length || 0;
                    return (
                        `<button type="button" data-pick-course="${c.id}" class="w-full text-left rounded-xl px-3 py-2.5 border transition cursor-pointer ${
                            isSel
                                ? 'bg-cyan-950/55 border-cyan-400 text-white shadow-md shadow-cyan-950/40'
                                : 'bg-slate-950/75 hover:bg-slate-900 border-slate-800 text-slate-300'
                        }">` +
                            `<div class="flex items-center justify-between gap-2">` +
                                `<span class="text-xs font-extrabold truncate">${idx + 1}. ${c.title}</span>` +
                                `<span class="text-[9.5px] font-mono text-cyan-300 shrink-0">${modCount} mod${modCount === 1 ? '' : 's'}</span>` +
                            `</div>` +
                            `<div class="text-[10px] text-slate-400 mt-0.5 truncate">${c.badge || 'CONCEPT DESIGN'}</div>` +
                        `</button>`
                    );
                }).join('');

                const detailHtml = activeConcept
                    ? `<div class="bg-slate-950/80 rounded-xl p-3.5 border border-slate-800 flex flex-col justify-between gap-3">` +
                          `<div class="space-y-2">` +
                              `<div class="flex items-center justify-between gap-2 flex-wrap">` +
                                  `<span class="text-sm font-extrabold text-white">${activeConcept.title}</span>` +
                                  `<span class="px-2 py-0.5 rounded-full text-[9.5px] font-extrabold uppercase tracking-wider bg-cyan-500/20 text-cyan-200 border border-cyan-400/50">${activeConcept.badge || 'CONCEPT DESIGN'}</span>` +
                              `</div>` +
                              `<p class="text-[11.5px] text-slate-300 leading-relaxed">${activeConcept.description}</p>` +
                              `<div class="space-y-1 pt-1">` +
                                  `<div class="text-[10px] font-bold uppercase tracking-wider text-amber-300">Prototype Modules (Click Any to Jump Straight In)</div>` +
                                  `<div class="flex flex-wrap gap-1.5 max-h-[22vh] overflow-y-auto pr-1">` +
                                      activeConcept.stages.map((st, sIdx) =>
                                          `<button type="button" data-start-stage="${sIdx}" class="px-2 py-0.5 rounded bg-slate-900 hover:bg-cyan-950/80 border border-slate-700/80 hover:border-cyan-400 text-[10px] text-cyan-200 transition cursor-pointer">${st.title}</button>`
                                      ).join('') +
                                  `</div>` +
                              `</div>` +
                          `</div>` +
                          `<div class="flex items-center justify-end gap-2 pt-2.5 border-t border-slate-800 flex-wrap">` +
                              `<button type="button" data-start-course class="px-4 py-1.5 rounded-xl text-xs font-extrabold bg-gradient-to-r from-cyan-500 to-sky-500 hover:from-cyan-400 hover:to-sky-400 text-white shadow-lg shadow-cyan-500/25 cursor-pointer">Enter Pod &amp; Launch Concept →</button>` +
                          `</div>` +
                      `</div>`
                    : '';

                container.innerHTML =
                    `<div class="grid grid-cols-1 md:grid-cols-12 gap-3 items-stretch">` +
                        `<div class="md:col-span-5 space-y-1.5 max-h-[42vh] overflow-y-auto pr-1">${listHtml}</div>` +
                        `<div class="md:col-span-7 flex flex-col">${detailHtml}</div>` +
                    `</div>`;

                container.querySelectorAll('[data-pick-course]').forEach(btn => {
                    btn.addEventListener('click', () => {
                        selectedId = btn.getAttribute('data-pick-course');
                        render();
                    });
                });
                const startBtn = container.querySelector('[data-start-course]');
                if (startBtn && activeConcept) {
                    startBtn.addEventListener('click', () => startHolodeckCourse(activeConcept.id, 0));
                }
                container.querySelectorAll('[data-start-stage]').forEach(btn => {
                    btn.addEventListener('click', () => {
                        if (activeConcept) startHolodeckCourse(activeConcept.id, Number(btn.getAttribute('data-start-stage')));
                    });
                });
            };
            render();
        }
    });
}
