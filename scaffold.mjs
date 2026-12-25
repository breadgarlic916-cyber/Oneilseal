/**
 * O'NEILL CYLINDER (ISLAND THREE) — ONE-CLICK VITE PROJECT SCAFFOLDER
 *
 * Usage:
 *   1. Save this file as `scaffold.mjs` in the root of your `oneill-cylinder` folder
 *      (right next to `package.json` and `vite.config.js`).
 *   2. Run:  node scaffold.mjs
 *   3. Run:  npm run dev
 */

import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();

if (!fs.existsSync(path.join(root, 'package.json'))) {
  console.warn(
    'Warning: package.json was not found in this directory. Make sure you run this inside your oneill-cylinder folder.'
  );
}

const files = {
  // =========================================================================
  // 1. HTML SHELL
  // =========================================================================
  'index.html': `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>O'Neill Cylinder (Island Three) - Walkable 1:1 Scale</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link rel="stylesheet" href="/styles/main.css">
</head>
<body>
    <!-- Main 3D Canvas Container -->
    <div id="canvas-container" class="w-full h-full fixed inset-0"></div>

    <!-- Center Crosshair -->
    <div id="reticle"></div>

    <!-- Top-Left Telemetry HUD -->
    <div id="hud-top-left" class="fixed top-4 left-4 z-20 hud-panel rounded-xl p-3 sm:p-4 max-w-xs sm:max-w-sm pointer-events-none">
        <div class="flex items-center gap-2 mb-1">
            <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <h1 class="text-xs sm:text-sm font-bold tracking-wider uppercase text-sky-300">O'Neill Cylinder &bull; Island Three</h1>
        </div>
        <div class="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] sm:text-xs mono text-slate-300 mt-2">
            <div><span class="text-slate-400">HABITAT:</span> <span id="hud-cyl" class="text-white font-semibold">Cyl A (CW)</span></div>
            <div><span class="text-slate-400">SCALE:</span> <span class="text-emerald-300">1:1 (1.7m)</span></div>
            <div><span class="text-slate-400">AXIAL Z:</span> <span id="hud-z" class="text-white">0.0 m</span></div>
            <div><span class="text-slate-400">ANGLE θ:</span> <span id="hud-theta" class="text-white">0.0°</span></div>
            <div><span class="text-slate-400">SPEED:</span> <span id="hud-speed" class="text-white">1.4 m/s</span></div>
            <div><span class="text-slate-400">ROT RPM:</span> <span id="hud-rpm" class="text-amber-300">0.47</span></div>
            <div><span class="text-slate-400">TIME:</span> <span id="hud-time" class="text-white">10:00</span></div>
            <div><span class="text-slate-400">BALANCE:</span> <span id="hud-money" class="text-emerald-300 font-semibold">250 Aero</span></div>
            <div><span class="text-slate-400">LOADS:</span> <span id="hud-loads" class="text-amber-300 font-semibold">0</span></div>
        </div>
        <div class="mt-2 pt-2 border-t border-slate-700/60 text-[10px] text-slate-400 flex justify-between">
            <span>L: 32 km &bull; Ø: 8 km</span>
            <span>Gap: 8 km</span>
        </div>
    </div>

    <!-- Top-Right Quick Actions -->
    <div class="fixed top-4 right-4 z-20 flex flex-col gap-2 items-end">
        <button id="btn-swap-cyl" class="hud-panel hover:bg-sky-600/40 active:scale-95 transition px-3 py-2 rounded-lg text-xs font-semibold text-sky-200 border border-sky-400/30 cursor-pointer flex items-center gap-1.5">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"/></svg>
            <span>Cross Cap to Cyl B</span>
        </button>
        <button id="btn-speed-toggle" class="hud-panel hover:bg-emerald-600/40 active:scale-95 transition px-3 py-2 rounded-lg text-xs font-semibold text-emerald-200 border border-emerald-400/30 cursor-pointer">
            Mode: Walk (1.4 m/s)
        </button>
        <button id="btn-view-mode" class="hud-panel hover:bg-amber-600/40 active:scale-95 transition px-3 py-2 rounded-lg text-xs font-semibold text-amber-200 border border-amber-400/30 cursor-pointer">
            View: Inside (1.7m)
        </button>
        <button id="btn-night" class="hud-panel hover:bg-indigo-600/40 active:scale-95 transition px-3 py-2 rounded-lg text-xs font-semibold text-indigo-200 border border-indigo-400/30 cursor-pointer">
            Switch to Night (N)
        </button>
        <button id="btn-time" class="hud-panel hover:bg-slate-600/40 active:scale-95 transition px-3 py-2 rounded-lg text-xs font-semibold text-slate-200 border border-slate-400/30 cursor-pointer">
            Clock 10:00 &bull; 1x
        </button>
        <button id="btn-goto-dc" class="hud-panel hover:bg-cyan-600/40 active:scale-95 transition px-3 py-2 rounded-lg text-xs font-semibold text-cyan-200 border border-cyan-400/30 cursor-pointer">
            Go to Dist. Center
        </button>
        <button id="btn-beacons" class="hud-panel hover:bg-teal-600/40 active:scale-95 transition px-3 py-2 rounded-lg text-xs font-semibold text-teal-200 border border-teal-400/30 cursor-pointer">
            Beacons: Truck Only (M)
        </button>
    </div>

    <!-- Electric Semi-Truck & Dispatch HUD (Visible during Logistics Mode) -->
    <div id="truck-hud" class="fixed bottom-5 left-1/2 -translate-x-1/2 z-20 hidden w-[92vw] max-w-xl pointer-events-none">
        <div class="hud-panel rounded-2xl p-3 sm:p-4 border border-cyan-400/30">
            <div class="flex items-center justify-between gap-2 mb-1.5">
                <div class="flex items-center gap-2 min-w-0">
                    <span id="th-dot" class="w-2.5 h-2.5 rounded-full bg-cyan-400 shrink-0 animate-pulse"></span>
                    <span id="th-title" class="text-xs font-bold uppercase tracking-wider text-cyan-300 truncate">Electric Semi Dispatch</span>
                </div>
                <span id="th-pay" class="mono text-xs font-bold text-emerald-300 shrink-0">+0 Aero</span>
            </div>
            <div class="flex items-center justify-between gap-3 bg-slate-900/70 rounded-xl px-3 py-2 mb-2">
                <div class="min-w-0">
                    <div id="th-step" class="text-xs sm:text-sm font-semibold text-white truncate">Waiting for dispatch...</div>
                    <div id="th-sub" class="text-[11px] text-slate-400 truncate">Pull into the highlighted bay</div>
                </div>
                <div class="text-right mono shrink-0">
                    <div id="th-dir" class="text-sm font-bold text-sky-300">▲ 0 m</div>
                    <div id="th-trailer" class="text-[10px] uppercase text-amber-300">Bobtail</div>
                </div>
            </div>
            <!-- Loading / Charging Progress Bar -->
            <div id="th-prog-wrap" class="hidden mb-2">
                <div class="flex justify-between text-[10px] mono mb-0.5">
                    <span id="th-prog-label" class="text-cyan-300">Loading...</span>
                    <span id="th-prog-pct" class="text-white">0%</span>
                </div>
                <div class="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div id="th-prog-bar" class="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-75" style="width: 0%"></div>
                </div>
            </div>
            <!-- Telemetry Row: Speed, EV Battery, Controls -->
            <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] mono">
                <div class="flex items-center gap-3">
                    <span class="text-slate-300">SPD: <b id="th-spd" class="text-white">0 mph</b></span>
                    <div class="flex items-center gap-1.5">
                        <span class="text-cyan-300">⚡ EV:</span>
                        <div class="w-20 h-2 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
                            <div id="th-bat-bar" class="h-full bg-emerald-400 transition-all duration-150" style="width: 100%"></div>
                        </div>
                        <span id="th-bat" class="text-emerald-300">100%</span>
                    </div>
                </div>
                <div class="text-[10px] text-slate-400">
                    <span class="text-sky-300">[T]</span> Cam &bull;
                    <span class="text-sky-300">[H]</span> Hitch &bull;
                    <span class="text-sky-300">[R]</span> EV Stop &bull;
                    <span class="text-sky-300">[L]</span> Home &bull;
                    <span class="text-sky-300">[M]</span> Beacon &bull;
                    <span class="text-sky-300">[F]</span> Park
                </div>
            </div>
        </div>
    </div>

    <!-- Start / Pause Overlay (Pointer Lock Prompt) -->
    <div id="overlay" class="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
        <div class="hud-panel rounded-2xl p-6 sm:p-8 max-w-md w-full text-center border border-sky-400/30">
            <div class="w-12 h-12 mx-auto mb-4 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center">
                <svg class="w-7 h-7 text-sky-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"/>
                </svg>
            </div>
            <h2 class="text-xl sm:text-2xl font-bold text-white mb-2">O'Neill Cylinder Twin Habitat</h2>
            <p class="text-xs sm:text-sm text-slate-300 mb-5 leading-relaxed">
                True 1:1 scale simulation. Two counter-rotating cylinders (<span class="text-sky-300 font-semibold">32 km long</span>, <span class="text-sky-300 font-semibold">8 km diameter</span>) spaced <span class="text-sky-300 font-semibold">8 km</span> apart. Walk the valleys, ride maglevs or hoverbikes, or haul electric semi loads between Farms, Distribution Centers, and City Supermarkets to earn <span class="text-emerald-300 font-semibold">Aero</span>.
            </p>
            <div class="grid grid-cols-2 gap-2 text-left text-xs text-slate-300 bg-slate-900/60 p-3 rounded-xl mb-6 mono">
                <div><span class="text-sky-300 font-bold">W A S D</span> Walk / Drive</div>
                <div><span class="text-sky-300 font-bold">Mouse</span> Look Around</div>
                <div><span class="text-sky-300 font-bold">Shift</span> Sprint / Lower</div>
                <div><span class="text-sky-300 font-bold">Space</span> Jump / Brake</div>
                <div><span class="text-sky-300 font-bold">V</span> Exterior / Interior</div>
                <div><span class="text-sky-300 font-bold">C</span> Switch Cylinder</div>
                <div><span class="text-sky-300 font-bold">N</span> Night / Day</div>
                <div><span class="text-sky-300 font-bold">E</span> Board Maglev</div>
                <div><span class="text-sky-300 font-bold">B</span> Hover Bike</div>
                <div><span class="text-sky-300 font-bold">F</span> Semi / Park</div>
                <div><span class="text-sky-300 font-bold">T / L / R</span> Cab / Home / EV</div>
                <div><span class="text-sky-300 font-bold">M</span> Toggle Beacons</div>
            </div>
            <button id="btn-enter" class="w-full py-3 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white font-bold text-sm shadow-lg shadow-sky-500/25 transition active:scale-95 cursor-pointer">
                Enter Habitat
            </button>
            <p class="text-[11px] text-slate-400 mt-3">Press <span class="mono text-slate-300">ESC</span> anytime to release mouse cursor.</p>
        </div>
    </div>

    <!-- Bottom Message / Notification Toast -->
    <div id="toast" class="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 hud-panel px-4 py-2 rounded-full text-xs font-medium text-sky-200 opacity-0 pointer-events-none transition-opacity duration-300">
        Notification
    </div>

    <!-- Mobile Touch Controls (Shown only on touch devices) -->
    <div id="touch-controls" class="fixed bottom-6 left-4 right-4 z-20 hidden justify-between items-end pointer-events-none">
        <div class="grid grid-cols-3 gap-2 w-36 pointer-events-auto">
            <div></div>
            <button data-key="KeyW" class="touch-btn h-11 text-lg">▲</button>
            <div></div>
            <button data-key="KeyA" class="touch-btn h-11 text-lg">◀</button>
            <button data-key="KeyS" class="touch-btn h-11 text-lg">▼</button>
            <button data-key="KeyD" class="touch-btn h-11 text-lg">▶</button>
        </div>
        <button id="touch-jump" class="touch-btn w-16 h-16 rounded-full text-xs font-bold pointer-events-auto">JUMP</button>
    </div>

    <script type="module" src="/src/main.js"></script>
</body>
</html>
`,

  // =========================================================================
  // 2. STYLESHEET
  // =========================================================================
  'styles/main.css': `@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;600;700&family=JetBrains+Mono:wght@400;600&display=swap');

* {
    box-sizing: border-box;
    user-select: none;
    -webkit-user-select: none;
}

html, body {
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background-color: #02040a;
    font-family: 'Inter', sans-serif;
    color: #e2e8f0;
}

canvas {
    display: block;
    width: 100%;
    height: 100%;
}

.mono {
    font-family: 'JetBrains Mono', monospace;
}

/* Subtle glassmorphism HUD */
.hud-panel {
    background: rgba(8, 15, 30, 0.68);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border: 1px solid rgba(148, 163, 184, 0.22);
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.45);
}

/* Center crosshair reticle */
#reticle {
    position: fixed;
    top: 50%;
    left: 50%;
    width: 6px;
    height: 6px;
    background: rgba(255, 255, 255, 0.75);
    border-radius: 50%;
    transform: translate(-50%, -50%);
    pointer-events: none;
    z-index: 10;
    box-shadow: 0 0 6px rgba(0, 0, 0, 0.8);
    display: none;
}

/* Touch controls */
.touch-btn {
    background: rgba(15, 23, 42, 0.6);
    border: 1px solid rgba(255, 255, 255, 0.25);
    border-radius: 12px;
    color: white;
    display: flex;
    align-items: center;
    justify-content: center;
    touch-action: none;
}

.touch-btn:active {
    background: rgba(56, 189, 248, 0.5);
}
`,

  // =========================================================================
  // 3. CONFIGURATION & STATIC DATA TABLES
  // =========================================================================
  'src/config.js': `/**
 * Core physical constants, movement presets, palettes, and cargo definitions
 */

export const CONFIG = {
    LENGTH: 32000,            // 32 km cylinder length
    RADIUS: 4000,             // 4 km radius (8 km diameter)
    GAP: 8000,                // 8 km clear gap between hulls
    CENTER_DIST: 16000,       // 16 km axis-to-axis spacing
    MIRROR_ANGLE: 6 * Math.PI / 180,
    PLAYER_HEIGHT: 1.7,       // 1.7 m eye height
    GRAVITY: 9.81,            // m/s^2
    OMEGA: Math.sqrt(9.81 / 4000), // ~0.0495 rad/s (~0.473 RPM)
    WALK_SPEED: 1.4,
    SPRINT_SPEED: 8.5,
    ROVER_SPEED: 120.0,
    JET_SPEED: 800.0,
    JUMP_VELOCITY: 4.8
};

export const VALLEY_W = CONFIG.RADIUS * Math.PI / 3;
export const BIKE_MAX = 40.23; // ~90 mph
export const CLOUD_COROT = 0;  // 0 = fixed in space, 1 = co-rotates with hull

export const SPEED_MODES = [
    { name: 'Walk (1.4 m/s)', speed: CONFIG.WALK_SPEED },
    { name: 'Sprint (8.5 m/s)', speed: CONFIG.SPRINT_SPEED },
    { name: 'Rover (120 m/s)', speed: CONFIG.ROVER_SPEED },
    { name: 'Survey Jet (800 m/s)', speed: CONFIG.JET_SPEED }
];

export const BEACON_MODES = ['Truck Only', 'Always On', 'Off'];
export const TIME_SPEEDS = [1, 60, 600];

export const PAL = [
    ['#9aa7b8', '#b6bfcc', '#7f8da1', '#c7ccd4', '#8e99a8'],
    ['#d9c7a9', '#c9b79a', '#b9a58a', '#cfc2b0', '#a8b4a0'],
    ['#e6d5b8', '#d8a88a', '#c97b63', '#e9e2d0', '#b8c4cf']
];
export const ROOFS = ['#8a4b3a', '#6b4a3d', '#5b6770', '#7a3f3a'];
export const LEAVES = ['#2f7d3a', '#3c8f45', '#4a9a3f', '#2a6b34', '#5a9e48'];
export const PINES = ['#1f5c33', '#245f3a', '#2a6b3a'];

export const CROPS = [
    { name: 'Hydroponic Wheat', weight: '18 tons', rate: 1.0 },
    { name: 'Orbital Apples & Greens', weight: '15 tons', rate: 1.15 },
    { name: 'Heirloom Tomatoes', weight: '14 tons', rate: 1.2 },
    { name: 'Sweet Corn & Soy', weight: '20 tons', rate: 1.05 }
];

export const GROCERIES = [
    { name: 'Chilled Produce Pallets', weight: '16 tons', rate: 1.25 },
    { name: 'Fresh Bakery & Dairy', weight: '14 tons', rate: 1.3 },
    { name: 'Organic Market Crates', weight: '17 tons', rate: 1.2 }
];

export const FARM_NAMES = [
    'Sunridge Agri-Farm',
    'Horizon Hydro-Farms',
    'Emerald Valley Growers',
    'Zenith Crop Terrace'
];

export const MKT_NAMES = [
    'FreshOrbit Market',
    'Solstice Grocers',
    'GreenRing Supermarket',
    'Apex Fresh Mart',
    'Canopy Foods'
];

export const TRAILER_COLORS = ['#f1f5f9', '#e2e8f0', '#dbeafe', '#ecfdf5', '#fef3c7'];
`,

  // =========================================================================
  // 4. SHARED MUTABLE GAME STATE
  // =========================================================================
  'src/state.js': `/**
 * Shared mutable runtime state across rendering, physics, vehicles, and UI
 */

export const world = {
    scene: null,
    camera: null,
    renderer: null,
    cylAGroup: null,
    cylBGroup: null,
    bridgeGroup: null,
    starfield: null,
    ambientLight: null,
    hemiLight: null,
    sunLight: null,
    landMats: []
};

export const player = {
    cylinder: 'A',
    theta: 0,
    z: 0,
    h: 0,
    vh: 0,
    yaw: 0,
    pitch: 0.08,
    onGround: true
};

export const economy = {
    aero: 250,
    loadsCompleted: 0
};

export const extCam = {
    distance: 38000,
    angleX: 0.45,
    angleY: 0.35
};

export const keys = {};

export const uiState = {
    isPointerLocked: false,
    isExteriorView: false,
    speedModeIndex: 0,
    beaconModeIdx: 0, // 0 = Truck Only, 1 = Always On, 2 = Off
    ride: null,
    nearSt: null
};

export const timeState = {
    tod: 10,
    timeSpeedIdx: 0,
    timeTarget: null,
    dayFactor: 1
};

export const bike = {
    on: false,
    head: Math.PI / 2,
    speed: 0,
    vy: 0,
    bank: 0,
    mesh: null,
    parentCyl: null
};

export const truck = {
    active: false,
    homeDc: null,
    theta: 0,
    z: 0,
    head: 0,
    speed: 0,
    steer: 0,
    battery: 100,
    cabView: false,
    camYaw: 0,
    chasePitch: 0.25,
    cabPitch: 0.02,
    trailer: null,
    dispatch: null,
    dispatchCount: 0,
    gpsMode: 'dispatch', // 'dispatch' | 'home' | 'ev'
    towTimer: 0,
    towTarget: null,
    charging: false,
    mesh: null,
    parentCyl: null
};

export const built = {
    cities: [],
    segs: [],
    dcs: [],
    farms: []
};

export function activeCylGroup() {
    return player.cylinder === 'A' ? world.cylAGroup : world.cylBGroup;
}

export function currentValleyIndex() {
    return ((Math.round(player.theta / (2 * Math.PI / 3)) % 3) + 3) % 3;
}
`,

  // =========================================================================
  // 5. DETERMINISTIC MATH, NOISE & TERRAIN HEIGHT
  // =========================================================================
  'src/math.js': `/**
 * Seeded PRNG, value noise, highway spline interpolation, and terrain height queries
 */

import { CONFIG, VALLEY_W } from './config.js';
import { player, activeCylGroup } from './state.js';

export function wrapAngle(a) {
    return Math.atan2(Math.sin(a), Math.cos(a));
}

export function mulberry(a) {
    return function () {
        a |= 0;
        a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export const hash2 = (i, j, s) =>
    mulberry((i * 73856093) ^ (j * 19349663) ^ (s * 83492791))();

export const riverS = (z, rs) =>
    430 * Math.sin(z / 2300 + rs) + 150 * Math.cos(z / 830 + rs * 2.1);

export const sstep = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
};

export const segDist = (px, pz, ax, az, bx, bz) => {
    const dx = bx - ax;
    const dz = bz - az;
    const d2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / d2));
    return Math.hypot(px - ax - t * dx, pz - az - t * dz);
};

export const h2 = (ix, iy, s) => {
    let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(s | 0, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

export function vnoise(x, y, sd) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const u = fx * fx * (3 - 2 * fx);
    const w = fy * fy * (3 - 2 * fy);
    const a = h2(ix, iy, sd);
    const b = h2(ix + 1, iy, sd);
    const c = h2(ix, iy + 1, sd);
    const d = h2(ix + 1, iy + 1, sd);
    return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w;
}

export function facToWorld(fac, lx, lz) {
    const cs = Math.cos(fac.head);
    const sn = Math.sin(fac.head);
    return [fac.s + lx * cs - lz * sn, fac.z + lx * sn + lz * cs];
}

export function segAt(sg, t, lat) {
    const c = sg.cum;
    t = Math.max(0, Math.min(sg.L, t));
    let lo = 0;
    let hi = c.length - 1;
    while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (c[mid] <= t) lo = mid;
        else hi = mid;
    }
    const f = (t - c[lo]) / (c[hi] - c[lo] || 1);
    const a = sg.pts[lo];
    const b = sg.pts[hi];
    const dl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const ux = (b[0] - a[0]) / dl;
    const uz = (b[1] - a[1]) / dl;
    return [a[0] + (b[0] - a[0]) * f - uz * lat, a[1] + (b[1] - a[1]) * f + ux * lat, Math.atan2(uz, ux)];
}

export function corridorDist(V, s, z) {
    let best = 1e9;
    for (const g of V.segs) {
        if (s < g.bb[0] || s > g.bb[2] || z < g.bb[1] || z > g.bb[3]) continue;
        for (let i = 0; i < g.pc.length - 1; i++) {
            best = Math.min(best, segDist(s, z, g.pc[i][0], g.pc[i][1], g.pc[i + 1][0], g.pc[i + 1][1]));
        }
    }
    return best;
}

export const forestD = (rs, s, z) =>
    vnoise(s / 300, z / 380, rs + 11) * 0.65 + vnoise(s / 90, z / 120, rs + 17) * 0.35;

export function terrainH(V, s, z) {
    const as = Math.abs(s);
    if (as >= VALLEY_W / 2) return 0;
    const n = vnoise(s / 450, z / 600, V.rs) * 0.7 + vnoise(s / 160, z / 210, V.rs + 5) * 0.3;
    let h = Math.max(0, n - 0.45) * 60;
    let m = 1 - sstep(1800, 2094, as);
    for (const c of V.cs) m = Math.min(m, sstep(c.r * 1.9, c.r * 3, Math.hypot(s - c.sc, z - c.zc)));
    if (V.dcs) for (const dc of V.dcs) m = Math.min(m, sstep(120, 210, Math.hypot(s - dc.s, z - dc.z)));
    if (V.farms) for (const fm of V.farms) m = Math.min(m, sstep(135, 225, Math.hypot(s - fm.s, z - fm.z)));
    if (V.stops) for (const st of V.stops) m = Math.min(m, sstep(70, 145, Math.hypot(s - st.s, z - st.z)));
    m = Math.min(m, sstep(45, 150, corridorDist(V, s, z)));
    if (V.v === 0) m = Math.min(m, sstep(250, 500, Math.hypot(s, z)));
    if (V.pathC) {
        for (let i = 0; i < V.pathC.length - 1; i++) {
            m = Math.min(m, sstep(14, 80, segDist(s, z, V.pathC[i][0], V.pathC[i][1], V.pathC[i + 1][0], V.pathC[i + 1][1])));
        }
    }
    m = Math.min(m, sstep(40, 180, Math.abs(s - riverS(z, V.rs))));
    h *= m;
    for (const L of V.lakes) {
        const lk = 1 - sstep(0.75, 1.25, Math.hypot(s - L.s, z - L.z) / L.r);
        if (lk > 0) h = h * (1 - lk) - 4.2 * lk;
    }
    return h;
}

export function groundAt(theta, z) {
    const g = activeCylGroup();
    const V = g.userData.valleys[((Math.round(theta / (2 * Math.PI / 3)) % 3) + 3) % 3];
    const d = wrapAngle(theta - V.thv);
    return terrainH(V, d * CONFIG.RADIUS, z);
}

export function posDist3(thv, s, z, px, py) {
    const th = thv + s / CONFIG.RADIUS;
    return Math.hypot(Math.sin(th) * CONFIG.RADIUS - px, -Math.cos(th) * CONFIG.RADIUS - py, z - player.z);
}

export function segDist3(sg, px, py) {
    const th = sg.thv + (sg.A.sc + sg.B.sc) / 2 / CONFIG.RADIUS;
    return Math.hypot(
        Math.sin(th) * CONFIG.RADIUS - px,
        -Math.cos(th) * CONFIG.RADIUS - py,
        (sg.A.zc + sg.B.zc) / 2 - player.z
    ) - sg.L / 2;
}
`,

  // =========================================================================
  // 6. HUD & TOAST NOTIFICATIONS
  // =========================================================================
  'src/ui/hud.js': `/**
 * DOM bindings for telemetry HUD, Trucking HUD, buttons, and toast notifications
 */

import { CONFIG } from '../config.js';
import { player, economy } from '../state.js';

export const dom = {};
let toastTimer = null;

export function initDom() {
    const byId = id => document.getElementById(id);
    Object.assign(dom, {
        canvasContainer: byId('canvas-container'),
        overlay: byId('overlay'),
        reticle: byId('reticle'),
        hudCyl: byId('hud-cyl'),
        hudZ: byId('hud-z'),
        hudTheta: byId('hud-theta'),
        hudSpeed: byId('hud-speed'),
        hudRpm: byId('hud-rpm'),
        hudTime: byId('hud-time'),
        hudMoney: byId('hud-money'),
        hudLoads: byId('hud-loads'),
        btnSwapCyl: byId('btn-swap-cyl'),
        btnSpeedToggle: byId('btn-speed-toggle'),
        btnViewMode: byId('btn-view-mode'),
        btnNight: byId('btn-night'),
        btnTime: byId('btn-time'),
        btnGotoDc: byId('btn-goto-dc'),
        btnBeacons: byId('btn-beacons'),
        btnEnter: byId('btn-enter'),
        toastEl: byId('toast'),
        touchControls: byId('touch-controls'),
        touchJump: byId('touch-jump'),
        truckHud: byId('truck-hud'),
        thDot: byId('th-dot'),
        thTitle: byId('th-title'),
        thPay: byId('th-pay'),
        thStep: byId('th-step'),
        thSub: byId('th-sub'),
        thDir: byId('th-dir'),
        thTrailer: byId('th-trailer'),
        thProgWrap: byId('th-prog-wrap'),
        thProgLabel: byId('th-prog-label'),
        thProgPct: byId('th-prog-pct'),
        thProgBar: byId('th-prog-bar'),
        thSpd: byId('th-spd'),
        thBat: byId('th-bat'),
        thBatBar: byId('th-bat-bar')
    });
}

export function showToast(msg) {
    if (!dom.toastEl) return;
    dom.toastEl.textContent = msg;
    dom.toastEl.style.opacity = '1';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        dom.toastEl.style.opacity = '0';
    }, 3000);
}

export function updateEconomyHud() {
    dom.hudMoney.textContent = economy.aero.toLocaleString() + ' Aero';
    dom.hudLoads.textContent = String(economy.loadsCompleted);
}

export function updateTelemetryHud() {
    dom.hudZ.textContent = player.z.toFixed(1) + ' m';
    const deg = ((player.theta * 180 / Math.PI) % 360 + 360) % 360;
    dom.hudTheta.textContent = deg.toFixed(1) + '°';
    dom.hudRpm.textContent = (CONFIG.OMEGA * 60 / (2 * Math.PI)).toFixed(2);
}
`,

  // =========================================================================
  // 7. SHARED WORLD ASSETS, INSTANCING & PLACEMENT HELPERS
  // =========================================================================
  'src/world/assets.js': `/**
 * Shared procedural textures, geometries, materials, and cylinder-surface placement helpers
 */

import * as THREE from 'three';
import { CONFIG, LEAVES, PINES } from '../config.js';
import { h2 } from '../math.js';

let CA = null;
let waterMat = null;

const PD = new THREE.Object3D();
const PC = new THREE.Color();

export function getWaterMat() {
    if (!waterMat) {
        waterMat = new THREE.MeshStandardMaterial({
            color: 0x2b7fd0,
            transparent: true,
            opacity: 0.78,
            roughness: 0.15,
            metalness: 0.2,
            side: THREE.DoubleSide,
            depthWrite: false
        });
    }
    return waterMat;
}

export function createWindowTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = 'rgba(135, 206, 250, 0.16)';
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = 'rgba(180, 200, 220, 0.55)';
    ctx.lineWidth = 6;
    for (let x = 0; x <= 512; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 512);
        ctx.stroke();
    }
    ctx.lineWidth = 10;
    for (let y = 0; y <= 512; y += 128) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(512, y);
        ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 24);
    return tex;
}

export function getCachedCityAssets() {
    return CA;
}

export function getCityAssets() {
    if (CA) return CA;

    const f = document.createElement('canvas');
    f.width = f.height = 64;
    const x = f.getContext('2d');
    x.fillStyle = '#f1f1f4'; x.fillRect(0, 0, 64, 64);
    x.fillStyle = '#3b5878'; x.fillRect(12, 22, 40, 26);
    x.fillStyle = '#9aa3ad'; x.fillRect(12, 48, 40, 3);
    const ft = new THREE.CanvasTexture(f);
    ft.wrapS = ft.wrapT = THREE.RepeatWrapping;
    ft.anisotropy = 8;

    const e = document.createElement('canvas');
    e.width = e.height = 64;
    const ex = e.getContext('2d');
    ex.fillStyle = '#000'; ex.fillRect(0, 0, 64, 64);
    ex.fillStyle = '#ffd9a0'; ex.fillRect(12, 22, 40, 26);
    const et = new THREE.CanvasTexture(e);
    et.wrapS = et.wrapT = THREE.RepeatWrapping;

    const bMat = new THREE.MeshStandardMaterial({
        map: ft,
        roughness: 0.8,
        metalness: 0.05,
        emissive: 0xffffff,
        emissiveMap: et,
        emissiveIntensity: 0
    });
    bMat.onBeforeCompile = sh => {
        sh.vertexShader = sh.vertexShader
            .replace('#include <common>', '#include <common>\\nvarying vec2 vSeed;')
            .replace(
                '#include <uv_vertex>',
                '#include <uv_vertex>\\n' +
                'vec3 isz = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));\\n' +
                'float fu = abs(normal.x) > 0.5 ? position.z * isz.z : position.x * isz.x;\\n' +
                'vUv = abs(normal.y) > 0.5 ? vec2(0.03) : vec2(fu / 4.0, position.y * isz.y / 3.6);\\n' +
                'vSeed = instanceMatrix[3].xz * 0.013;'
            );
        sh.fragmentShader = sh.fragmentShader
            .replace('#include <common>', '#include <common>\\nvarying vec2 vSeed;')
            .replace(
                '#include <emissivemap_fragment>',
                '#include <emissivemap_fragment>\\n' +
                'totalEmissiveRadiance *= step(0.5, fract(sin(dot(floor(vUv) + vSeed, vec2(12.9898, 78.233))) * 43758.5453));'
            );
    };
    bMat.customProgramCacheKey = () => 'facade';

    const gc = document.createElement('canvas');
    gc.width = gc.height = 64;
    const gx = gc.getContext('2d');
    const gg = gx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gg.addColorStop(0, 'rgba(255,255,255,1)');
    gg.addColorStop(1, 'rgba(255,255,255,0)');
    gx.fillStyle = gg;
    gx.fillRect(0, 0, 64, 64);

    const rc = document.createElement('canvas');
    rc.width = rc.height = 128;
    const rx = rc.getContext('2d');
    const lp = m => ((m + 12) / 24) * 128;
    rx.fillStyle = '#a7acb4'; rx.fillRect(0, 0, 128, 128);
    rx.fillStyle = '#8d9097'; rx.fillRect(lp(-8.6), 0, lp(8.6) - lp(-8.6), 128);
    rx.fillStyle = '#2f3237'; rx.fillRect(lp(-8), 0, lp(8) - lp(-8), 128);
    rx.fillStyle = '#d8d8d8'; rx.fillRect(lp(-7.4), 0, 2, 128); rx.fillRect(lp(7.4) - 2, 0, 2, 128);
    rx.fillStyle = '#d9c24a'; rx.fillRect(lp(0) - 1, 0, 2, 64);
    rx.fillStyle = '#9aa0a8'; rx.fillRect(0, 0, lp(-8.6), 1); rx.fillRect(lp(8.6), 0, 128 - lp(8.6), 1);
    const rt = new THREE.CanvasTexture(rc);
    rt.wrapS = rt.wrapT = THREE.RepeatWrapping;
    rt.anisotropy = 8;

    const pc = document.createElement('canvas');
    pc.width = pc.height = 64;
    const pq = pc.getContext('2d');
    pq.fillStyle = '#a9aeb6'; pq.fillRect(0, 0, 64, 64);
    pq.fillStyle = '#9aa0a8'; pq.fillRect(0, 0, 64, 1); pq.fillRect(0, 0, 1, 64); pq.fillRect(63, 0, 1, 64);
    const pt = new THREE.CanvasTexture(pc);
    pt.wrapS = pt.wrapT = THREE.RepeatWrapping;
    pt.anisotropy = 8;

    const tc = document.createElement('canvas');
    tc.width = tc.height = 64;
    const tq = tc.getContext('2d');
    tq.fillStyle = '#cdbd91'; tq.fillRect(0, 0, 64, 64);
    for (let q = 0; q < 160; q++) {
        tq.fillStyle = q % 2 ? '#b8a878' : '#dccda2';
        tq.fillRect((q * 37) % 64, (q * 53) % 64, 2, 2);
    }
    tq.fillStyle = '#8f8466'; tq.fillRect(0, 0, 4, 64); tq.fillRect(60, 0, 4, 64);
    const tt = new THREE.CanvasTexture(tc);
    tt.wrapS = tt.wrapT = THREE.RepeatWrapping;
    tt.anisotropy = 8;

    CA = {
        bMat,
        box: new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
        roof: new THREE.ConeGeometry(0.7071, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0),
        trunk: new THREE.CylinderGeometry(0.5, 0.7, 1, 5, 1, true).translate(0, 0.5, 0),
        pine: new THREE.ConeGeometry(1, 1, 6).translate(0, 0.5, 0),
        cyl: new THREE.CylinderGeometry(1, 1, 1, 20).translate(0, 0.5, 0),
        canopy: new THREE.IcosahedronGeometry(1, 0),
        rMat: new THREE.MeshStandardMaterial({ roughness: 0.9 }),
        tMat: new THREE.MeshStandardMaterial({ roughness: 1 }),
        cMat: new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }),
        metalMat: new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.75 }),
        glassMat: new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.45, roughness: 0.15, metalness: 0.1 }),
        glow: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
        poleMat: new THREE.MeshStandardMaterial({ color: 0x3a3f47, roughness: 0.7 }),
        headMat: new THREE.MeshBasicMaterial({ color: 0x555555 }),
        glowMat: new THREE.MeshBasicMaterial({
            map: new THREE.CanvasTexture(gc),
            color: 0xffcf8a,
            transparent: true,
            opacity: 0,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        }),
        roadMat: new THREE.MeshStandardMaterial({ map: rt, roughness: 0.9, side: THREE.DoubleSide }),
        padMat: new THREE.MeshStandardMaterial({ map: pt, roughness: 0.9, side: THREE.DoubleSide }),
        trailMat: new THREE.MeshStandardMaterial({ map: tt, roughness: 1, side: THREE.DoubleSide }),
        disc: new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2),
        cyanGlow: new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
        greenGlow: new THREE.MeshBasicMaterial({ color: 0x34d399 }),
        orangeGlow: new THREE.MeshBasicMaterial({ color: 0xfb923c }),
        limeGlow: new THREE.MeshBasicMaterial({ color: 0xa3e635 })
    };
    return CA;
}

export function placeAt(mesh, idx, thv, s, z, bs, sx, sy, sz, head, color) {
    const th = thv + s / CONFIG.RADIUS;
    const rr = CONFIG.RADIUS - bs;
    PD.position.set(Math.sin(th) * rr, -Math.cos(th) * rr, z);
    PD.rotation.set(0, -head, th, 'ZYX');
    PD.scale.set(sx, sy, sz);
    PD.updateMatrix();
    mesh.setMatrixAt(idx, PD.matrix);
    if (color) mesh.setColorAt(idx, PC.set(color));
}

export function positionOnCylinder(obj, theta, z, h, head) {
    const rr = CONFIG.RADIUS - h;
    obj.position.set(Math.sin(theta) * rr, -Math.cos(theta) * rr, z);
    obj.rotation.set(0, -head, theta, 'ZYX');
}

export function mkInst(grp, geo, mat, n) {
    const im = new THREE.InstancedMesh(geo, mat, Math.max(n, 1));
    im.count = n;
    im.frustumCulled = false;
    grp.add(im);
    return im;
}

export function mkLamps(grp, thv, list) {
    const A = getCityAssets();
    const n = list.length;
    const p = mkInst(grp, A.trunk, A.poleMat, n);
    const h = mkInst(grp, A.canopy, A.headMat, n);
    const g = mkInst(grp, A.glow, A.glowMat, n);
    list.forEach(([s, z], i) => {
        placeAt(p, i, thv, s, z, 0, 0.25, 5.6, 0.25, 0);
        placeAt(h, i, thv, s, z, 5.5, 0.4, 0.3, 0.4, 0);
        placeAt(g, i, thv, s, z, 0.25, 18, 1, 18, 0);
    });
}

export function addTrees(grp, thv, list) {
    const A = getCityAssets();
    const nP = list.filter(t => t[3] === 1).length;
    const mT = mkInst(grp, A.trunk, A.tMat, list.length);
    const mC = mkInst(grp, A.canopy, A.cMat, list.length - nP);
    const mP = mkInst(grp, A.pine, A.cMat, nP);
    let i = 0;
    let b = 0;
    let p = 0;
    for (const t of list) {
        const s = t[0];
        const z = t[1];
        const h = t[2];
        const g0 = t[4] || 0;
        const pine = t[3] === 1;
        const th = pine ? h * 0.18 : h * 0.35;
        const cr = h * 0.28;
        const hv = h2(s * 7 | 0, z * 7 | 0, 3);
        placeAt(mT, i++, thv, s, z, g0, 0.5, th, 0.5, 0, '#5c4033');
        if (pine) placeAt(mP, p++, thv, s, z, g0 + th, cr * 0.9, h - th, cr * 0.9, 0, PINES[hv * PINES.length | 0]);
        else placeAt(mC, b++, thv, s, z, g0 + th + cr * 0.6, cr, cr * 1.15, cr, 0, LEAVES[hv * LEAVES.length | 0]);
    }
}

export function polyRibbon(grp, thv, pts, hw, mat, vl) {
    const R = CONFIG.RADIUS;
    const Pp = [];
    const Nm = [];
    const UV = [];
    const IDX = [];
    let cum = 0;
    pts.forEach((p, i) => {
        const q = pts[Math.min(i + 1, pts.length - 1)];
        const o = pts[Math.max(i - 1, 0)];
        const dx = q[0] - o[0];
        const dz = q[1] - o[1];
        const dl = Math.hypot(dx, dz) || 1;
        const nx = -dz / dl;
        const nz = dx / dl;
        if (i) cum += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
        [-hw, hw].forEach((lat, k) => {
            const s = p[0] + nx * lat;
            const z = p[1] + nz * lat;
            const th = thv + s / R;
            const rr = R - 0.12;
            Pp.push(Math.sin(th) * rr, -Math.cos(th) * rr, z);
            Nm.push(-Math.sin(th), Math.cos(th), 0);
            UV.push(k, cum / vl);
        });
        if (i) {
            const a = (i - 1) * 2;
            IDX.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(Pp, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(Nm, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
    geo.setIndex(IDX);
    grp.add(new THREE.Mesh(geo, mat));
}
`,

  // =========================================================================
  // 8. VALLEY PLANNER (CITIES, LAKES, HIGHWAYS, DCs, FARMS, EV STOPS)
  // =========================================================================
  'src/world/planner.js': `/**
 * Deterministic macro-layout planner for all 3 valleys per O'Neill cylinder
 */

import { VALLEY_W, CROPS, FARM_NAMES, MKT_NAMES, TRAILER_COLORS } from '../config.js';
import { mulberry, riverS, segDist, segAt, corridorDist, facToWorld } from '../math.js';

export function planPath(cs, rs) {
    const C = [0, 26];
    const c = cs.reduce((a, b) =>
        Math.hypot(b.sc - C[0], b.zc - C[1]) < Math.hypot(a.sc - C[0], a.zc - C[1]) ? b : a
    );
    const dx = c.sc - C[0];
    const dz = c.zc - C[1];
    const D = Math.hypot(dx, dz);
    const ux = dx / D;
    const uz = dz / D;
    const P0 = [C[0] + ux * 27, C[1] + uz * 27];
    const P1 = [c.sc - ux * (c.r * 1.15 + 12), c.zc - uz * (c.r * 1.15 + 12)];
    const L = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]);
    const rnd = mulberry(rs * 13 + 7);
    const p1 = rnd() * 6.283;
    const p2 = rnd() * 6.283;
    const a1 = 0.07 * L;
    const a2 = 0.02 * L;
    const n = Math.ceil(L / 4);
    const pts = [];
    for (let i = 0; i <= n; i++) {
        const t = i / n;
        const env = Math.pow(Math.sin(Math.PI * t), 0.7);
        const off = env * (a1 * Math.sin(2 * Math.PI * 1.3 * t + p1) + a2 * Math.sin(2 * Math.PI * 3.3 * t + p2));
        pts.push([
            Math.max(-2000, Math.min(2000, P0[0] + (P1[0] - P0[0]) * t - uz * off)),
            P0[1] + (P1[1] - P0[1]) * t + ux * off
        ]);
    }
    return pts;
}

export function wildBlocked(V, s, z) {
    if (Math.abs(s - riverS(z, V.rs)) < 26) return true;
    if (corridorDist(V, s, z) < 45) return true;
    for (const q of V.cs) if (Math.hypot(s - q.sc, z - q.zc) < q.r * 1.25) return true;
    if (V.dcs) for (const dc of V.dcs) if (Math.hypot(s - dc.s, z - dc.z) < 125) return true;
    if (V.farms) for (const fm of V.farms) if (Math.hypot(s - fm.s, z - fm.z) < 140) return true;
    if (V.stops) for (const st of V.stops) if (Math.hypot(s - st.s, z - st.z) < 72) return true;
    if (V.pathC) for (const p of V.pathC) if (Math.hypot(s - p[0], z - p[1]) < 16) return true;
    return false;
}

export function planValleys(seed, cyl) {
    const out = [];
    for (let v = 0; v < 3; v++) {
        const rnd = mulberry(seed * 977 + v * 131 + 7);
        const rs = seed + v * 7;
        const thv = (v * 2 * Math.PI) / 3;
        const cs = [];

        for (let k = 0; k < 9; k++) {
            const r = 220 + rnd() * 230;
            let zc = -14400 + k * 3600 + (rnd() - 0.5) * 1400;
            if (v === 0 && Math.abs(zc) < r * 1.4 + 250) zc = r * 1.4 + 350;
            const lim = VALLEY_W / 2 - r * 1.4 - 60;
            cs.push({
                cyl, v, rs, r, zc,
                sc: (rnd() * 2 - 1) * lim,
                a: rnd() - 0.5,
                seed: seed * 31 + v * 7 + k,
                thv, built: null, fp: null, links: [], mkt: null
            });
        }
        cs.sort((a, b) => a.zc - b.zc);
        cs.forEach((c, i) => { c.links = [cs[i - 1], cs[i + 1]].filter(Boolean); });

        cs.forEach((c, idx) => {
            const dir = o => {
                const d = Math.hypot(o.sc - c.sc, o.zc - c.zc);
                return [(o.sc - c.sc) / d, (o.zc - c.zc) / d];
            };
            const nx_ = c.links.find(l => l.zc > c.zc);
            const pv = c.links.find(l => l.zc < c.zc);
            let ux = 0;
            let uz = 0;
            if (nx_) { const d = dir(nx_); ux += d[0]; uz += d[1]; }
            if (pv) { const d = dir(pv); ux -= d[0]; uz -= d[1]; }
            c.a = Math.atan2(uz, ux);

            // Supermarket reserved on a block bordering the main highway avenue (y = 0)
            const ca = Math.cos(c.a);
            const sa = Math.sin(c.a);
            const cands = [[0, 0], [-1, 0], [0, -1], [-1, -1], [1, 0]];
            let bestCand = cands[0];
            let bestRv = -1;
            for (const [mi, mj] of cands) {
                const bx = (mi + 0.5) * 104;
                const by = (mj + 0.5) * 128 + (mj >= 0 ? 1.6 : -1.6);
                const ws = c.sc + bx * ca - by * sa;
                const wz = c.zc + bx * sa + by * ca;
                const rd = Math.abs(ws - riverS(wz, rs));
                if (rd > bestRv) { bestRv = rd; bestCand = [mi, mj]; }
            }
            const [mi, mj] = bestCand;
            const dockX = (mi + 0.5) * 104;
            const dockY = (mj + 0.5) * 128 + (mj >= 0 ? 1.6 - 24 : -1.6 + 24);
            c.mkt = {
                name: MKT_NAMES[(idx + v * 2) % MKT_NAMES.length] + ' #' + (idx + 1),
                mi, mj,
                dockS: c.sc + dockX * ca - dockY * sa,
                dockZ: c.zc + dockX * sa + dockY * ca
            };
        });

        let path = null;
        let pathC = null;
        if (v === 0) {
            path = planPath(cs, rs);
            pathC = path.filter((q, i) => i % 5 === 0 || i === path.length - 1);
        }

        const lakes = [];
        const segs = [];
        const dcs = [];
        const farms = [];
        const stops = [];

        for (let i = 0; i < cs.length - 1; i++) {
            const A = cs[i];
            const B = cs[i + 1];
            const r = 140 + rnd() * 130;
            const off = 650 + rnd() * 300;
            const sgDir = rnd() < 0.5 ? -1 : 1;
            const lim = VALLEY_W / 2 - r - 120;
            const zm = (A.zc + B.zc) / 2;
            const sm = (A.sc + B.sc) / 2;
            let s = sm + sgDir * off;
            if (Math.abs(s) > lim) s = sm - sgDir * off;
            if (
                rnd() < 0.4 &&
                Math.abs(s) < lim &&
                segDist(s, zm, A.sc, A.zc, B.sc, B.zc) > r + 80 &&
                Math.abs(s - riverS(zm, rs)) > r + 100 &&
                (!pathC || pathC.every(q => Math.hypot(q[0] - s, q[1] - zm) > r + 60))
            ) {
                lakes.push({ s, z: zm, r });
            }

            const dirTo = (c, o) => {
                const u = [Math.cos(c.a), Math.sin(c.a)];
                const sgn = Math.sign(u[0] * (o.sc - c.sc) + u[1] * (o.zc - c.zc)) || 1;
                return [u[0] * sgn, u[1] * sgn];
            };
            const uA = dirTo(A, B);
            const uB = dirTo(B, A);
            const p0 = [A.sc + uA[0] * A.r * 1.2, A.zc + uA[1] * A.r * 1.2];
            const p1 = [B.sc + uB[0] * B.r * 1.2, B.zc + uB[1] * B.r * 1.2];
            const ch = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
            const kk = ch * 0.9;
            const nn = Math.max(8, Math.ceil(ch / 12));
            const pts = [];
            const cum = [0];
            for (let j = 0; j <= nn; j++) {
                const t = j / nn;
                const t2 = t * t;
                const t3 = t2 * t;
                const h00 = 2 * t3 - 3 * t2 + 1;
                const h10 = t3 - 2 * t2 + t;
                const h01 = -2 * t3 + 3 * t2;
                const h11 = t3 - t2;
                pts.push([
                    h00 * p0[0] + h10 * uA[0] * kk + h01 * p1[0] - h11 * uB[0] * kk,
                    h00 * p0[1] + h10 * uA[1] * kk + h01 * p1[1] - h11 * uB[1] * kk
                ]);
                if (j) cum.push(cum[j - 1] + Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]));
            }
            const L = cum[nn];
            const pc = pts.filter((q, j) => j % 6 === 0 || j === nn);
            const bb = [
                Math.min(...pts.map(q => q[0])) - 180,
                Math.min(...pts.map(q => q[1])) - 180,
                Math.max(...pts.map(q => q[0])) + 180,
                Math.max(...pts.map(q => q[1])) + 180
            ];
            const seg = { cyl, v, thv, A, B, p0, p1, pts, cum, pc, bb, L, built: null, st: [], stops: [] };
            const sa = segAt(seg, 90, 24);
            const sb = segAt(seg, L - 90, 24);
            seg.st = [
                { seg, end: 0, t: 90, p: [sa[0], sa[1]], head: sa[2] },
                { seg, end: 1, t: L - 90, p: [sb[0], sb[1]], head: sb[2] }
            ];
            segs.push(seg);
        }

        const pickSite = (seg, frac, latDist) => {
            const t = seg.L * frac;
            const qL = segAt(seg, t, -latDist);
            const qR = segAt(seg, t, latDist + 24);
            const score = q => {
                if (Math.abs(q[0]) > VALLEY_W / 2 - 140) return -1e6;
                return Math.min(260, Math.abs(q[0] - riverS(q[1], rs)));
            };
            const useL = score(qL) >= score(qR);
            const q = useL ? qL : qR;
            const head = useL ? q[2] + Math.PI : q[2];
            return { s: q[0], z: q[1], head, t, seg };
        };

        // 1 Distribution Center per valley (all 3 sections get one!)
        let dcSegIdx = 0;
        let bestZ = 1e9;
        segs.forEach((sg, idx) => {
            const mid = segAt(sg, sg.L * 0.5, 0);
            if (Math.abs(mid[1]) < bestZ) { bestZ = Math.abs(mid[1]); dcSegIdx = idx; }
        });
        const dcSite = pickSite(segs[dcSegIdx], 0.48, 86);
        const dc = {
            id: 'DC-' + cyl + '-' + (v + 1),
            name: 'Sector ' + cyl + '-' + (v + 1) + ' Distribution Center',
            cyl, v, thv,
            s: dcSite.s, z: dcSite.z, head: dcSite.head,
            seg: dcSite.seg, t: dcSite.t,
            built: null,
            homeLot: null,
            dockBay: null,
            yardSlots: [],
            parkedSemiMesh: null
        };
        const hlW = facToWorld(dc, -36, -24);
        dc.homeLot = { s: hlW[0], z: hlW[1], head: dc.head };
        const dbW = facToWorld(dc, 8, 12);
        dc.dockBay = { s: dbW[0], z: dbW[1], head: dc.head };
        for (let k = 0; k < 4; k++) {
            const slW = facToWorld(dc, 28 + k * 10, -28);
            dc.yardSlots.push({
                idx: k,
                s: slW[0], z: slW[1],
                head: dc.head + Math.PI / 2,
                occupied: true,
                color: TRAILER_COLORS[(k + v) % TRAILER_COLORS.length],
                mesh: null
            });
        }
        dcs.push(dc);

        // 3 Farm Areas per valley
        const farmSegChoices = [1, 5, 7, 2, 6, 0]
            .filter(idx => idx < segs.length && idx !== dcSegIdx)
            .slice(0, 3);
        farmSegChoices.forEach((sIdx, fIdx) => {
            const fSite = pickSite(segs[sIdx], 0.52, 95);
            const fm = {
                id: 'FARM-' + cyl + '-' + (v + 1) + '-' + (fIdx + 1),
                name: FARM_NAMES[(fIdx + v) % FARM_NAMES.length] + ' #' + (fIdx + 1),
                cyl, v, thv,
                s: fSite.s, z: fSite.z, head: fSite.head,
                seg: fSite.seg, t: fSite.t,
                cropIdx: (fIdx + v) % CROPS.length,
                built: null,
                loadBay: null
            };
            const lbW = facToWorld(fm, 0, -32);
            fm.loadBay = { s: lbW[0], z: lbW[1], head: fm.head };
            farms.push(fm);
        });

        // Electric Truck Stops (EV SuperStops) on mid-highway stretches
        segs.forEach((sg, idx) => {
            if (sg.L < 550) return;
            let frac = 0.5;
            if (idx === dcSegIdx || farmSegChoices.includes(idx)) frac = 0.25;
            const t = sg.L * frac;
            const q = segAt(sg, t, -42);
            if (Math.abs(q[0]) > VALLEY_W / 2 - 90) return;
            const evStop = {
                id: 'EV-' + cyl + '-' + (v + 1) + '-' + (idx + 1),
                name: 'EV SuperStop ' + cyl + (v + 1) + '-' + (idx + 1),
                cyl, v, thv,
                s: q[0], z: q[1],
                head: q[2] + Math.PI,
                seg: sg, t,
                stalls: []
            };
            for (let k = 0; k < 4; k++) {
                const stW = facToWorld(evStop, -15 + k * 10, -4);
                evStop.stalls.push({ s: stW[0], z: stW[1] });
            }
            sg.stops.push(evStop);
            stops.push(evStop);
        });

        const Vo = { cyl, v, thv, rs, cs, lakes, segs, dcs, farms, stops, path, pathC };
        cs.forEach(c => { c.V = Vo; });
        out.push(Vo);
    }
    return out;
}
`,

  // =========================================================================
  // 9. PROCEDURAL CITIES, SUPERMARKETS & SPAWN PLAZA
  // =========================================================================
  'src/world/cities.js': `/**
 * Streaming procedural cities (blocks, parks, Fresh Market supermarkets, woodland) and arrival plaza
 */

import * as THREE from 'three';
import { CONFIG, PAL, ROOFS } from '../config.js';
import { mulberry, hash2, riverS, forestD, terrainH } from '../math.js';
import { getCityAssets, placeAt, mkInst, mkLamps, addTrees, polyRibbon } from './assets.js';
import { wildBlocked } from './planner.js';

export function buildCity(c, parent) {
    const R = CONFIG.RADIUS;
    const A = getCityAssets();
    const rnd = mulberry(c.seed * 7 + 1);
    const hs = c.r * 1.45;
    const N = 2048;
    const k = N / (hs * 2);
    const ca = Math.cos(c.a);
    const sa = Math.sin(c.a);

    const cv = document.createElement('canvas');
    cv.width = cv.height = N;
    const ctx = cv.getContext('2d');
    const base = () => { ctx.setTransform(k, 0, 0, -k, N / 2, N / 2); ctx.translate(-c.sc, -c.zc); };
    const rot = () => { ctx.setTransform(k, 0, 0, -k, N / 2, N / 2); ctx.rotate(c.a); };
    const rv = (x, y) => Math.abs(c.sc + x * ca - y * sa - riverS(c.zc + x * sa + y * ca, c.rs));
    const nearHw = (x, y, pad) => Math.hypot(x, y) < pad + 18;

    const X = 104;
    const Y = 128;
    const bw = 90;
    const bh = 114;
    const n = Math.ceil((c.r * 1.1) / X) + 1;
    const m = Math.ceil((c.r * 1.1) / Y) + 1;

    const bld = [];
    const roofs = [];
    const trees = [];
    const fp = [];
    const lamps = [];
    const specials = [];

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

    const has = new Set();
    const TRK = '#3a3e45';
    const WALK = '#c2bba6';
    const yb = j => (j + 0.5) * Y + (j >= 0 ? 1.6 : -1.6);
    const yc = j => (yb(j) + yb(j + 1)) / 2;
    const addTree = (x, y, h, type, okPad) => {
        if (rv(x, y) > 30 && !nearHw(x, y, okPad)) trees.push([x, y, h, type, 0]);
    };

    rot();
    ctx.fillStyle = TRK;
    ctx.fillRect(-c.r * 1.25, -9, c.r * 2.5, 18);

    for (let i = -n; i <= n; i++) {
        for (let j = -m; j <= m; j++) {
            const bx = (i + 0.5) * X;
            const by = yb(j);
            const d = Math.hypot(bx, by) / c.r;
            const h0 = hash2(i, j, c.seed);
            const isMarket = c.mkt && i === c.mkt.mi && j === c.mkt.mj;
            if (!isMarket && d > 1 + (h0 - 0.5) * 0.3) continue;
            has.add(i + ',' + j);

            ctx.fillStyle = TRK;
            ctx.fillRect(bx - X / 2, by - Y / 2, X, Y);
            ctx.fillStyle = '#8f949b';
            rr(bx - bw / 2 - 0.4, by - bh / 2 - 0.4, bw + 0.8, bh + 0.8, 7);
            ctx.fillStyle = '#aab0b8';
            rr(bx - bw / 2, by - bh / 2, bw, bh, 6.5);

            // Dedicated City Supermarket Block with wide truck apron facing avenue y = 0
            if (isMarket) {
                const sgn = j >= 0 ? 1 : -1;
                ctx.fillStyle = '#474c54';
                rr(bx - bw / 2 + 2, by - bh / 2 + 2, bw - 4, bh - 4, 4);
                ctx.fillStyle = TRK;
                ctx.fillRect(bx - 16, sgn > 0 ? by - Y / 2 - 2 : by + bh / 2 - 2, 32, 22);
                ctx.strokeStyle = '#fb923c';
                ctx.lineWidth = 2.5;
                ctx.strokeRect(bx - 14, by - sgn * 24 - 8, 28, 16);

                const bldgY = by + sgn * 22;
                bld.push([bx, bldgY, 72, 42, 11, 0, '#f8fafc']);
                specials.push([bx, bldgY - sgn * 21.5, 58, 1.4, 2.2, 8.2, '#f97316']);
                specials.push([bx, bldgY - sgn * 22.2, 34, 1.2, 3.2, 11, '#22c55e']);
                fp.push(bx, bldgY, 36, 21, 13);
                for (let lx = -30; lx <= 30; lx += 30) {
                    const px = bx + lx;
                    const py = by - sgn * 44;
                    lamps.push([c.sc + px * ca - py * sa, c.zc + px * sa + py * ca]);
                }
                continue;
            }

            const park = d > 0.3 && h0 < 0.14;
            const zone = d < 0.22 ? 0 : d < 0.55 ? 1 : 2;
            ctx.fillStyle = park ? '#4d9a52' : zone === 2 ? '#6aa35c' : '#9a9da3';
            rr(bx - bw / 2 + 3.5, by - bh / 2 + 3.5, bw - 7, bh - 7, 3);

            for (let t = 9; t < bh - 6; t += 14) {
                for (const sx of [-1, 1]) addTree(bx + sx * (bw / 2 - 1.8), by - bh / 2 + t, 5 + rnd() * 3, 0, 14);
            }
            for (let t = 12; t < bw - 8; t += 14) {
                for (const sy of [-1, 1]) addTree(bx - bw / 2 + t, by + sy * (bh / 2 - 1.8), 5 + rnd() * 3, 0, 14);
            }
            for (let t = 0; t < 4; t++) {
                for (const sx of [-1, 1]) {
                    const lx = bx + sx * (bw / 2 - 1.8);
                    const ly = by - bh / 2 + 16 + t * 27;
                    if (rv(lx, ly) > 30 && !nearHw(lx, ly, 14)) {
                        lamps.push([c.sc + lx * ca - ly * sa, c.zc + lx * sa + ly * ca]);
                    }
                }
            }

            if (park) {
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
                for (let t = 0; t < 90; t++) {
                    const tx = bx + (rnd() - 0.5) * (bw - 10);
                    const ty = by + (rnd() - 0.5) * (bh - 10);
                    const pine = rnd() < 0.25;
                    if (Math.hypot(tx - bx, ty - by) < 11 || Math.abs(tx - bx) < 2.5 || Math.abs(ty - by) < 2.5) continue;
                    addTree(tx, ty, pine ? 7 + rnd() * 7 : 5 + rnd() * 7, pine ? 1 : 0, 14);
                }
                continue;
            }

            const lw = zone === 0 ? 44.5 : zone === 1 ? 22.25 : 15;
            const nx = Math.round((bw - 7) / lw);
            const rd = (bh - 11) / 2;
            const cw = (bw - 7) / nx;
            const cut = zone >= 1 && h0 > 0.5 ? Math.floor(nx / 2) : -1;

            if (cut >= 0) {
                const cxq = bx - (bw - 7) / 2 + (cut + 0.5) * cw;
                ctx.fillStyle = '#62a85d'; ctx.fillRect(cxq - cw / 2, by - bh / 2 + 3.5, cw, bh - 7);
                ctx.fillStyle = WALK; ctx.fillRect(bx - bw / 2 + 3.5, by - 2, bw - 7, 4); ctx.fillRect(cxq - 2, by - bh / 2 + 3.5, 4, bh - 7);
                for (let t = 0; t < 6; t++) {
                    for (const sd of [-1, 1]) {
                        if (t !== 2 && t !== 3) addTree(cxq + sd * (cw / 2 - 2.5), by + (t - 2.5) * 17, 5 + rnd() * 3, 0, 14);
                    }
                }
            } else {
                ctx.fillStyle = WALK;
                ctx.fillRect(bx - bw / 2 + 3.5, by - 2, bw - 7, 4);
            }

            for (let r2 = 0; r2 < 2; r2++) {
                for (let q = 0; q < nx; q++) {
                    const lx = bx - (bw - 7) / 2 + (q + 0.5) * cw;
                    const ly = by + (r2 ? 1 : -1) * (rd / 2 + 2);
                    if (q === cut || rv(lx, ly) < 45 || nearHw(lx, ly, 14 + Math.max(cw, rd) / 2) || (zone === 2 && rnd() < 0.08)) continue;
                    const w = cw - (zone === 2 ? 4 : 2);
                    const dd = rd * (zone === 0 ? 0.9 : zone === 1 ? 0.85 : 0.6);
                    const h = zone === 0 ? 32 + Math.pow(rnd(), 1.8) * 95 : zone === 1 ? 11 + rnd() * 20 : 5.5 + rnd() * 3.5;
                    const col = PAL[zone][rnd() * PAL[zone].length | 0];
                    bld.push([lx, ly, w, dd, h, 0, col]);
                    fp.push(lx, ly, w / 2, dd / 2, zone === 2 ? h + 4 : zone === 0 && h > 55 ? h * 1.28 : h);
                    if (zone === 0 && h > 55) bld.push([lx, ly, w * 0.7, dd * 0.7, h * 0.28, h, col]);
                    if (zone === 2) roofs.push([lx, ly, w + 1, dd + 1, 2.2 + rnd() * 1.5, h, ROOFS[rnd() * ROOFS.length | 0]]);
                    const sg = r2 ? 1 : -1;
                    if (zone === 2 && rnd() < 0.75) addTree(lx + (rnd() - 0.5) * (cw - 3), ly + sg * (dd / 2 + 4 + rnd() * 3), 5 + rnd() * 4, 0, 14);
                    if (zone === 1 && rnd() < 0.35) addTree(lx + (rnd() - 0.5) * (cw - 3), ly + sg * (dd / 2 + 3), 6 + rnd() * 4, 0, 14);
                }
            }
        }
    }

    // River overlay
    base();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    [[50, '#60a5fa'], [36, '#2563eb']].forEach(([w, cl]) => {
        ctx.strokeStyle = cl;
        ctx.lineWidth = w;
        ctx.beginPath();
        for (let z = c.zc - hs; z <= c.zc + hs; z += 40) {
            const s = riverS(z, c.rs);
            z === c.zc - hs ? ctx.moveTo(s, z) : ctx.lineTo(s, z);
        }
        ctx.stroke();
    });

    const e = c.r * 1.1;
    const vxs = [];
    const hys = [];
    for (let i = -n; i <= n + 1; i++) vxs.push(i * X);
    for (let j = -m - 1; j <= m; j++) hys.push([yc(j), j === -1 ? 17.2 : 14]);
    rot();
    ctx.lineCap = 'butt';
    ctx.strokeStyle = TRK;
    vxs.forEach(x => { if (Math.abs(x) < c.r) { ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(x, -e); ctx.lineTo(x, e); ctx.stroke(); } });
    hys.forEach(([y, w]) => { if (Math.abs(y) < c.r) { ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(-e, y); ctx.lineTo(e, y); ctx.stroke(); } });
    ctx.setLineDash([5, 7]);
    ctx.strokeStyle = '#d9d28a';
    ctx.lineWidth = 0.5;
    vxs.forEach(x => { if (Math.abs(x) < c.r) { ctx.beginPath(); ctx.moveTo(x, -e); ctx.lineTo(x, e); ctx.stroke(); } });
    hys.forEach(([y]) => { if (Math.abs(y) < c.r) { ctx.beginPath(); ctx.moveTo(-e, y); ctx.lineTo(e, y); ctx.stroke(); } });
    ctx.setLineDash([]);

    for (let ii = -n; ii <= n + 1; ii++) {
        for (let jj = -m - 1; jj <= m; jj++) {
            const x = ii * X;
            const y = yc(jj);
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

    // Surrounding woodland
    const V = c.V;
    for (let t = 0, wc = 0; t < 1500 && wc < 700; t++) {
        const ang = rnd() * 6.283;
        const rr2 = c.r * (1.25 + 2.1 * Math.sqrt(rnd()));
        const x = Math.cos(ang) * rr2;
        const y = Math.sin(ang) * rr2;
        const s = c.sc + x * ca - y * sa;
        const z = c.zc + x * sa + y * ca;
        const fd = forestD(c.rs, s, z);
        if (Math.abs(s) > 2060 || (fd < 0.58 && rnd() > 0.04)) continue;
        const gH = terrainH(V, s, z);
        if (gH < -0.3 || wildBlocked(V, s, z)) continue;
        const pine = (fd > 0.66 || gH > 5) && rnd() < 0.55;
        trees.push([x, y, pine ? 8 + rnd() * 8 : 6 + rnd() * 7, pine ? 1 : 0, gH]);
        wc++;
    }

    const grp = new THREE.Group();
    const tex = new THREE.CanvasTexture(cv);
    tex.anisotropy = 8;
    const patch = new THREE.CylinderGeometry(R - 0.1, R - 0.1, hs * 2, 64, 1, true, c.thv + (c.sc - hs) / R, (hs * 2) / R);
    patch.rotateX(Math.PI / 2);
    const dm = new THREE.Mesh(
        patch,
        new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.95, metalness: 0, side: THREE.DoubleSide, depthWrite: false })
    );
    dm.position.z = c.zc;
    dm.renderOrder = 1;
    grp.add(dm);

    const dum = new THREE.Object3D();
    const col = new THREE.Color();
    const put = (mesh, idx, x, y, bs, sx, sy, sz, color) => {
        const s = c.sc + x * ca - y * sa;
        const z = c.zc + x * sa + y * ca;
        const th = c.thv + s / R;
        const rr = R - bs;
        dum.position.set(Math.sin(th) * rr, -Math.cos(th) * rr, z);
        dum.rotation.set(0, -c.a, th, 'ZYX');
        dum.scale.set(sx, sy, sz);
        dum.updateMatrix();
        mesh.setMatrixAt(idx, dum.matrix);
        mesh.setColorAt(idx, col.set(color));
    };

    const mB = mkInst(grp, A.box, A.bMat, bld.length);
    const mR = mkInst(grp, A.roof, A.rMat, roofs.length);
    const mS = mkInst(grp, A.box, A.rMat, specials.length);
    bld.forEach((b, i) => put(mB, i, b[0], b[1], b[5], b[2], b[4], b[3], b[6]));
    roofs.forEach((r, i) => put(mR, i, r[0], r[1], r[5], r[2], r[4], r[3], r[6]));
    specials.forEach((sp, i) => put(mS, i, sp[0], sp[1], sp[5], sp[2], sp[4], sp[3], sp[6]));

    addTrees(grp, c.thv, trees.map(t => [c.sc + t[0] * ca - t[1] * sa, c.zc + t[0] * sa + t[1] * ca, t[2], t[3] || 0, t[4] || 0]));
    mkLamps(grp, c.thv, lamps);

    const mDisc = mkInst(grp, A.disc, A.rMat, 2);
    placeAt(mDisc, 0, c.thv, c.sc, c.zc, 0.13, 30, 1, 30, 0, '#2f3237');
    placeAt(mDisc, 1, c.thv, c.sc, c.zc, 0.16, 9, 1, 9, 0, '#4d9a52');

    c.fp = new Float32Array(fp);
    c.built = grp;
    parent.add(grp);
}

export function disposeCity(c) {
    const g = c.built;
    if (!g) return;
    const A = getCityAssets();
    g.parent.remove(g);
    g.traverse(o => {
        if (o.isInstancedMesh) o.dispose && o.dispose();
        else if (o.isMesh) {
            o.geometry.dispose();
            if (o.material.map && o.material !== A.rMat) o.material.map.dispose();
            if (o.material && o.material !== A.rMat && o.material !== A.bMat) o.material.dispose();
        }
    });
    c.built = null;
    c.fp = null;
}

export function buildSpawn(group, V) {
    const A = getCityAssets();
    const g = new THREE.Group();
    const thv = V.thv;
    const C = [0, 26];
    const P = V.path;
    const trees = [];
    const lamps = [];
    const discs = [];
    const cyls = [];
    const boxes = [];
    const rnd = mulberry(V.rs * 31 + 3);
    const psi = Math.atan2(P[3][1] - C[1], P[3][0] - C[0]);
    const pol = (r, a) => [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r];
    const away = a => Math.abs(Math.atan2(Math.sin(a - psi), Math.cos(a - psi))) > 0.4;

    discs.push(
        [C[0], C[1], 27.2, 0.11, '#8d8576'],
        [C[0], C[1], 26, 0.13, '#cdc6b2'],
        [C[0], C[1], 15.6, 0.14, '#b7b09b'],
        [C[0], C[1], 14.8, 0.15, '#d8d2bf'],
        [C[0], C[1], 5.5, 0.93, '#2b7fd0'],
        [C[0], C[1], 2.0, 3.93, '#2b7fd0']
    );
    cyls.push(
        [C[0], C[1], 6.2, 0.9, 6.2, 0, '#b9b4a6'],
        [C[0], C[1], 0.9, 4.3, 0.9, 0.9, '#d4cfc2'],
        [C[0], C[1], 2.4, 0.5, 2.4, 3.4, '#b9b4a6']
    );

    const beds = ['#e11d74', '#f5c518', '#ffffff', '#7c3aed', '#f97316'];
    for (let k = 0; k < 12; k++) {
        const a = (k / 12) * 6.283 + 0.13;
        if (away(a)) { const q = pol(21, a); discs.push([q[0], q[1], 2.0, 0.16, beds[k % beds.length]]); }
    }
    for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4 + 0.4;
        if (away(a)) lamps.push(pol(24, a));
    }
    for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3 + 0.5;
        if (!away(a)) continue;
        const q = pol(12, a);
        const hd = a + Math.PI / 2;
        boxes.push(
            [q[0], q[1], 2.2, 0.45, 0.7, 0.2, hd, '#7a5c3a'],
            [q[0] + Math.cos(a) * 0.33, q[1] + Math.sin(a) * 0.33, 2.2, 0.6, 0.12, 0.5, hd, '#7a5c3a']
        );
    }
    for (let k = 0; k < 16; k++) {
        const a = (k / 16) * 6.283 + 0.2;
        if (away(a)) { const q = pol(31, a); trees.push([q[0], q[1], 9 + rnd() * 3, 0, 0]); }
    }
    for (let k = 0; k < 40; k++) {
        const a = rnd() * 6.283;
        const q = pol(40 + rnd() * 60, a);
        const pine = rnd() < 0.3;
        if (Math.abs(Math.atan2(Math.sin(a - psi), Math.cos(a - psi))) > 0.5) {
            trees.push([q[0], q[1], pine ? 8 + rnd() * 7 : 6 + rnd() * 7, pine ? 1 : 0, 0]);
        }
    }

    let cum = 0;
    let nt = 8;
    let nl = 20;
    let nb = 90;
    let sd = 1;
    for (let i = 1; i < P.length - 1; i++) {
        cum += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
        const dx = P[i + 1][0] - P[i - 1][0];
        const dz = P[i + 1][1] - P[i - 1][1];
        const dl = Math.hypot(dx, dz);
        const ux = dx / dl;
        const uz = dz / dl;
        const nx = -uz;
        const nz = ux;
        const at = lat => [P[i][0] + nx * lat, P[i][1] + nz * lat];
        if (cum > nt) {
            nt = cum + 9 + rnd() * 9;
            const q = at(sd * (5 + rnd() * 9));
            const pine = rnd() < 0.3;
            sd = -sd;
            trees.push([q[0], q[1], pine ? 8 + rnd() * 6 : 6 + rnd() * 6, pine ? 1 : 0, 0]);
            if (rnd() < 0.4) {
                const q2 = at(-sd * (6 + rnd() * 10));
                trees.push([q2[0], q2[1], 6 + rnd() * 6, 0, 0]);
            }
        }
        if (cum > nl) {
            nl = cum + 32;
            lamps.push(at(Math.floor(cum / 32) % 2 ? 3.4 : -3.4));
        }
        if (cum > nb) {
            nb = cum + 110;
            const q = at(3.3);
            const hd = Math.atan2(uz, ux);
            boxes.push(
                [q[0], q[1], 2.2, 0.45, 0.7, 0.2, hd, '#7a5c3a'],
                [q[0] + nx * 0.33, q[1] + nz * 0.33, 2.2, 0.6, 0.12, 0.5, hd, '#7a5c3a']
            );
        }
    }

    const E = P[P.length - 1];
    discs.push([E[0], E[1], 9.8, 0.11, '#8d8576'], [E[0], E[1], 9, 0.13, '#cdc6b2']);
    for (let k = 0; k < 3; k++) lamps.push([E[0] + Math.cos(k * 2.09) * 8, E[1] + Math.sin(k * 2.09) * 8]);

    const mD = mkInst(g, A.disc, A.rMat, discs.length);
    discs.forEach((d, i) => placeAt(mD, i, thv, d[0], d[1], d[3], d[2], 1, d[2], 0, d[4]));
    const mC = mkInst(g, A.cyl, A.rMat, cyls.length);
    cyls.forEach((d, i) => placeAt(mC, i, thv, d[0], d[1], d[5], d[2], d[3], d[4], 0, d[6]));
    const mK = mkInst(g, A.pine, A.rMat, 1);
    placeAt(mK, 0, thv, C[0], C[1], 3.9, 0.55, 2.6, 0.55, 0, '#bfe3ff');
    const mB = mkInst(g, A.box, A.rMat, boxes.length);
    boxes.forEach((b, i) => placeAt(mB, i, thv, b[0], b[1], b[5], b[2], b[3], b[4], b[6], b[7]));

    polyRibbon(g, thv, P, 2, A.trailMat, 4);
    mkLamps(g, thv, lamps);
    addTrees(g, thv, trees);
    group.add(g);
}
`,

  // =========================================================================
  // 10. ELECTRIC SEMI & 53-FT TRAILER 3D MESHES
  // =========================================================================
  'src/vehicles/semiMeshes.js': `/**
 * 3D mesh builders for the Electric Semi-Truck (exterior + open cab cockpit) and 53-ft Refrigerated Trailer
 */

import * as THREE from 'three';

export function createSemiMesh(withInterior) {
    const g = new THREE.Group();
    const exterior = new THREE.Group();
    const interior = new THREE.Group();
    g.add(exterior);
    if (withInterior) g.add(interior);
    g.userData.exterior = exterior;
    g.userData.interior = interior;

    const cabMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.35, roughness: 0.3 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.45, roughness: 0.25 });
    const chassisMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.5 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
    const glassDark = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.85, roughness: 0.1 });
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
    const tailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const cyanMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    const mk = (parent, geo, mat, x, y, z) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        parent.add(m);
        return m;
    };

    // Shared Chassis, Hood, Lights, Fifth-Wheel, Side Mirrors & 6 Wheels
    mk(g, new THREE.BoxGeometry(7.2, 0.55, 2.3), chassisMat, -0.6, 0.85, 0);
    mk(g, new THREE.BoxGeometry(2.2, 1.35, 2.25), cabMat, 2.35, 1.55, 0);
    mk(g, new THREE.BoxGeometry(0.15, 0.8, 1.9), accentMat, 3.46, 1.45, 0);
    mk(g, new THREE.BoxGeometry(0.18, 0.25, 0.5), headMat, 3.48, 1.25, -0.78);
    mk(g, new THREE.BoxGeometry(0.18, 0.25, 0.5), headMat, 3.48, 1.25, 0.78);
    mk(g, new THREE.BoxGeometry(0.18, 0.24, 0.45), tailMat, -4.22, 0.95, -0.8);
    mk(g, new THREE.BoxGeometry(0.18, 0.24, 0.45), tailMat, -4.22, 0.95, 0.8);
    mk(g, new THREE.CylinderGeometry(0.55, 0.55, 0.22, 14), chassisMat, -2.8, 1.22, 0);

    for (const sz of [-1, 1]) {
        mk(g, new THREE.BoxGeometry(0.12, 0.08, 0.55), chassisMat, 1.15, 2.35, sz * 1.42);
        mk(g, new THREE.BoxGeometry(0.16, 0.65, 0.24), cabMat, 1.15, 2.45, sz * 1.68);
    }

    const wheelGeo = new THREE.CylinderGeometry(0.52, 0.52, 0.38, 14);
    wheelGeo.rotateX(Math.PI / 2);
    for (const wx of [2.15, -2.05, -3.35]) {
        for (const wz of [-1.18, 1.18]) {
            mk(g, wheelGeo, tireMat, wx, 0.52, wz);
        }
    }

    // Exterior Cab Shell (hidden during 1st-person Cab View)
    mk(exterior, new THREE.BoxGeometry(2.9, 2.35, 2.45), cabMat, -0.15, 2.25, 0);
    mk(exterior, new THREE.BoxGeometry(2.7, 0.45, 2.35), accentMat, -0.2, 3.6, 0);
    mk(exterior, new THREE.BoxGeometry(0.12, 0.95, 2.25), glassDark, 1.32, 2.68, 0);
    mk(exterior, new THREE.BoxGeometry(1.15, 0.82, 2.48), glassDark, 0.55, 2.68, 0);
    mk(exterior, new THREE.BoxGeometry(2.95, 0.22, 2.5), cyanMat, -0.15, 1.42, 0);

    // Open Cockpit Interior (shown only during 1st-person Cab View)
    if (withInterior) {
        const dashMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
        const trimMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
        mk(interior, new THREE.BoxGeometry(0.65, 0.55, 2.3), dashMat, 1.12, 2.02, 0);
        mk(interior, new THREE.BoxGeometry(0.06, 0.22, 0.52), cyanMat, 0.86, 2.22, -0.62);
        mk(interior, new THREE.BoxGeometry(0.10, 1.05, 0.10), trimMat, 1.25, 2.75, -1.16);
        mk(interior, new THREE.BoxGeometry(0.10, 1.05, 0.10), trimMat, 1.25, 2.75, 1.16);
        mk(interior, new THREE.BoxGeometry(2.6, 0.12, 2.36), trimMat, -0.05, 3.32, 0);
        mk(interior, new THREE.BoxGeometry(0.18, 2.1, 2.36), trimMat, -1.35, 2.3, 0);

        const wheelGrp = new THREE.Group();
        wheelGrp.position.set(0.82, 2.25, -0.62);
        wheelGrp.rotation.y = Math.PI / 2;
        wheelGrp.rotation.x = -0.35;
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 8, 20), dashMat);
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.03), trimMat);
        wheelGrp.add(rim, spoke);
        interior.add(wheelGrp);
        g.userData.steeringWheel = wheelGrp;
        interior.visible = false;
    }

    return g;
}

export function createTrailerMesh(colorHex) {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex || '#f1f5f9', roughness: 0.45, metalness: 0.15 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.4, metalness: 0.3 });
    const chassisMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.6 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
    const tailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const mk = (geo, mat, x, y, z) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        g.add(m);
        return m;
    };

    // Kingpin at local X = 0; body runs from +1.2 m to -14.8 m
    mk(new THREE.BoxGeometry(16.0, 2.85, 2.55), bodyMat, -6.8, 2.65, 0);
    mk(new THREE.BoxGeometry(16.05, 0.32, 2.58), stripeMat, -6.8, 2.55, 0);
    mk(new THREE.BoxGeometry(0.7, 1.3, 1.6), chassisMat, 1.45, 3.2, 0);
    mk(new THREE.BoxGeometry(15.6, 0.35, 2.2), chassisMat, -6.8, 1.05, 0);
    mk(new THREE.BoxGeometry(0.12, 0.25, 0.5), tailMat, -14.82, 1.25, -0.95);
    mk(new THREE.BoxGeometry(0.12, 0.25, 0.5), tailMat, -14.82, 1.25, 0.95);

    const wheelGeo = new THREE.CylinderGeometry(0.52, 0.52, 0.38, 14);
    wheelGeo.rotateX(Math.PI / 2);
    for (const wx of [-12.2, -13.5]) {
        for (const wz of [-1.18, 1.18]) mk(wheelGeo, tireMat, wx, 0.52, wz);
    }
    return g;
}
`,

  // =========================================================================
  // 11. DISTRIBUTION CENTERS, FARMS, HIGHWAYS & EV TRUCK STOPS
  // =========================================================================
  'src/world/facilities.js': `/**
 * Streaming 3D builders for Distribution Centers, Farm Areas, Highways/Maglev, and EV SuperStops
 */

import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { truck } from '../state.js';
import { facToWorld, segAt } from '../math.js';
import { getCityAssets, placeAt, positionOnCylinder, mkInst, mkLamps } from './assets.js';
import { createSemiMesh, createTrailerMesh } from '../vehicles/semiMeshes.js';

export function buildDC(dc, parent) {
    const A = getCityAssets();
    const grp = new THREE.Group();
    const boxes = [];
    const lamps = [];
    const putB = (lx, lz, sx, sy, sz, bs, col, hOff = 0) => {
        const w = facToWorld(dc, lx, lz);
        boxes.push([w[0], w[1], sx, sy, sz, bs, dc.head + hOff, col]);
    };

    // Concrete yard pad & access apron to highway
    putB(0, 2, 165, 0.28, 122, 0, '#4b525c');
    putB(0, -68, 42, 0.24, 34, 0, '#3a3f47');

    // Main Logistics Warehouse & 4 Loading Docks
    putB(4, 36, 94, 15, 42, 0.25, '#e2e8f0');
    putB(4, 14.5, 96, 2.2, 1.4, 12.8, '#0284c7');
    putB(4, 14.2, 34, 3.0, 1.0, 15.2, '#0ea5e9');
    for (let k = 0; k < 4; k++) {
        putB(-20 + k * 16, 14.8, 5.2, 5.6, 0.8, 0.4, '#1e293b');
    }

    // Active Dock Loading Bay (cyan)
    putB(8, 12, 24, 0.34, 10, 0, '#0284c7');
    putB(8, 12, 22, 0.36, 8, 0, '#334155');

    // Emerald Home Semi Parking Lot + Home EV Charger pedestal
    putB(-36, -24, 22, 0.34, 12, 0, '#10b981');
    putB(-36, -24, 19.6, 0.36, 9.6, 0, '#1e293b');
    putB(-49, -24, 1.4, 3.2, 1.4, 0.25, '#06b6d4');

    // Trailer Yard Stall Stripes
    for (let k = 0; k < 4; k++) {
        putB(28 + k * 10, -28, 5.2, 0.34, 19, 0, '#f59e0b');
        putB(28 + k * 10, -28, 4.2, 0.36, 18, 0, '#3f4650');
    }

    for (let lx = -70; lx <= 70; lx += 35) {
        lamps.push(facToWorld(dc, lx, -52));
        lamps.push(facToWorld(dc, lx, 60));
    }

    const mB = mkInst(grp, A.box, A.rMat, boxes.length);
    boxes.forEach((b, i) => placeAt(mB, i, dc.thv, b[0], b[1], b[5], b[2], b[3], b[4], b[6], b[7]));
    mkLamps(grp, dc.thv, lamps);

    dc.yardSlots.forEach(sl => {
        const tm = createTrailerMesh(sl.color);
        positionOnCylinder(tm, dc.thv + sl.s / CONFIG.RADIUS, sl.z, 0.28, sl.head);
        tm.visible = sl.occupied;
        sl.mesh = tm;
        grp.add(tm);
    });

    const semiMesh = createSemiMesh(false);
    positionOnCylinder(semiMesh, dc.thv + dc.homeLot.s / CONFIG.RADIUS, dc.homeLot.z, 0.28, dc.homeLot.head);
    semiMesh.visible = !(truck.active && truck.homeDc === dc);
    dc.parkedSemiMesh = semiMesh;
    grp.add(semiMesh);

    dc.built = grp;
    parent.add(grp);
}

export function disposeDC(dc) {
    const g = dc.built;
    if (!g) return;
    g.parent.remove(g);
    dc.yardSlots.forEach(sl => { sl.mesh = null; });
    dc.parkedSemiMesh = null;
    dc.built = null;
}

export function buildFarm(fm, parent) {
    const A = getCityAssets();
    const grp = new THREE.Group();
    const boxes = [];
    const cyls = [];
    const lamps = [];
    const glasses = [];
    const putB = (lx, lz, sx, sy, sz, bs, col, hOff = 0) => {
        const w = facToWorld(fm, lx, lz);
        boxes.push([w[0], w[1], sx, sy, sz, bs, fm.head + hOff, col]);
    };
    const putC = (lx, lz, r, h, bs, col) => {
        const w = facToWorld(fm, lx, lz);
        cyls.push([w[0], w[1], r, h, r, bs, fm.head, col]);
    };

    putB(0, -34, 118, 0.26, 46, 0, '#646b73');
    putB(0, -68, 34, 0.22, 34, 0, '#555b63');

    // Lime-green Crop Pickup Loading Bay
    putB(0, -32, 24, 0.34, 11, 0, '#84cc16');
    putB(0, -32, 21.5, 0.36, 8.6, 0, '#36413b');

    // Red Agri-Barn + White Trim
    putB(-34, -22, 28, 12, 18, 0.25, '#b91c1c');
    putB(-34, -22, 30, 1.5, 20, 12.2, '#e2e8f0');

    // 3 Metallic Grain Silos
    for (let k = 0; k < 3; k++) {
        putC(32 + k * 12, -22, 4.6, 22, 0.25, '#cbd5e1');
        putC(32 + k * 12, -22, 4.9, 1.4, 22.2, '#64748b');
    }

    // 3 Hydroponic Greenhouses
    for (let k = 0; k < 3; k++) {
        const gx = -56 + k * 56;
        putB(gx, 14, 42, 1.2, 18, 0.25, '#4d7c0f');
        const gw = facToWorld(fm, gx, 14);
        glasses.push([gw[0], gw[1], 44, 6.5, 20, 0.25, fm.head]);
    }

    // Striped Raised Crop Field Rows
    const rowColors = ['#65a30d', '#4d7c0f', '#84cc16', '#ca8a04'];
    const cropCol = rowColors[fm.cropIdx % rowColors.length];
    for (let r = 0; r < 8; r++) {
        putB(0, 38 + r * 8, 170, 0.65, 4.5, 0.1, r % 2 ? cropCol : '#3f6212');
    }

    lamps.push(facToWorld(fm, -28, -50), facToWorld(fm, 28, -50), facToWorld(fm, 0, -14));

    const mB = mkInst(grp, A.box, A.rMat, boxes.length);
    boxes.forEach((b, i) => placeAt(mB, i, fm.thv, b[0], b[1], b[5], b[2], b[3], b[4], b[6], b[7]));
    const mC = mkInst(grp, A.cyl, A.metalMat, cyls.length);
    cyls.forEach((c, i) => placeAt(mC, i, fm.thv, c[0], c[1], c[5], c[2], c[3], c[4], c[6], c[7]));
    const mG = mkInst(grp, A.box, A.glassMat, glasses.length);
    glasses.forEach((g, i) => placeAt(mG, i, fm.thv, g[0], g[1], g[5], g[2], g[3], g[4], g[6]));
    mkLamps(grp, fm.thv, lamps);

    fm.built = grp;
    parent.add(grp);
}

export function disposeFarm(fm) {
    const g = fm.built;
    if (!g) return;
    g.parent.remove(g);
    fm.built = null;
}

export function buildEVStop(st, grp, lamps) {
    const A = getCityAssets();
    const boxes = [];
    const glows = [];
    const putB = (lx, lz, sx, sy, sz, bs, col) => {
        const w = facToWorld(st, lx, lz);
        boxes.push([w[0], w[1], sx, sy, sz, bs, st.head, col]);
    };
    const putG = (lx, lz, sx, sy, sz, bs) => {
        const w = facToWorld(st, lx, lz);
        glows.push([w[0], w[1], sx, sy, sz, bs, st.head]);
    };

    // Pull-through charging plaza + highway entry/exit ramps
    putB(0, 0, 74, 0.24, 44, 0, '#333942');
    putB(-26, -26, 20, 0.22, 16, 0, '#2f3237');
    putB(26, -26, 20, 0.22, 16, 0, '#2f3237');

    // Solar Canopy Roof + Support Columns
    putB(0, -4, 48, 0.9, 18, 7.6, '#0f172a');
    putG(0, -4, 49, 0.4, 18.6, 7.2);
    for (const cx of [-21, 21]) {
        for (const cz of [-11, 3]) {
            putB(cx, cz, 1.1, 7.6, 1.1, 0.24, '#94a3b8');
        }
    }

    // 4 Megacharger Stall Islands & Glowing Cyan Chargers
    for (let k = 0; k < 4; k++) {
        const sx = -15 + k * 10;
        putB(sx, -4, 6.2, 0.32, 15, 0, '#0284c7');
        putB(sx, -4, 5.2, 0.34, 14, 0, '#1e293b');
        putB(sx + 3.6, -4, 1.1, 2.8, 1.6, 0.25, '#e2e8f0');
        putG(sx + 3.6, -4, 1.25, 0.7, 1.75, 2.2);
    }

    // Driver Lounge behind canopy
    putB(0, 14, 34, 5.5, 11, 0.25, '#cbd5e1');
    putG(0, 8.4, 34.4, 0.6, 0.5, 4.8);

    // Tall Highway EV Pylon Sign
    putB(-32, -16, 1.2, 22, 1.2, 0.25, '#64748b');
    putB(-32, -16, 7.5, 4.5, 1.8, 19.5, '#0f172a');
    putG(-32, -16, 7.8, 3.2, 2.0, 20.1);

    lamps.push(facToWorld(st, -28, 16), facToWorld(st, 28, 16));

    const mB = mkInst(grp, A.box, A.rMat, boxes.length);
    boxes.forEach((b, i) => placeAt(mB, i, st.thv, b[0], b[1], b[5], b[2], b[3], b[4], b[6], b[7]));
    const mG = mkInst(grp, A.box, A.cyanGlow, glows.length);
    glows.forEach((g, i) => placeAt(mG, i, st.thv, g[0], g[1], g[5], g[2], g[3], g[4], g[6]));
}

export function buildSeg(sg, parent) {
    const R = CONFIG.RADIUS;
    const A = getCityAssets();
    const grp = new THREE.Group();
    const L = sg.L;
    const lamps = [];

    const ribbon = (ta, tb, l0, l1, mat, vl) => {
        const len = tb - ta;
        const n = Math.max(1, Math.ceil(len / 24));
        const P = [];
        const Nm = [];
        const UV = [];
        const IDX = [];
        for (let i = 0; i <= n; i++) {
            const t = ta + (len * i) / n;
            [l0, l1].forEach((lat, k) => {
                const q = segAt(sg, t, lat);
                const th = sg.thv + q[0] / R;
                const rr = R - 0.12;
                P.push(Math.sin(th) * rr, -Math.cos(th) * rr, q[1]);
                Nm.push(-Math.sin(th), Math.cos(th), 0);
                UV.push(k, (t - ta) / vl);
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

    const tA = 90;
    const tB = L - 90;
    ribbon(0, L, -12, 12, A.roadMat, 16);
    ribbon(0, L, 12, 16, A.padMat, 4);
    [tA, tB].forEach(t => ribbon(t - 50, t + 50, 16, 38, A.padMat, 4));
    for (let t = 20; t < L - 10; t += 48) {
        for (const sd of [-1, 1]) {
            const q = segAt(sg, t, 10 * sd);
            lamps.push([q[0], q[1]]);
        }
    }

    // Elevated Maglev Guideway
    const cnt = Math.max(0, Math.floor((tB - tA) / 36));
    const mD = mkInst(grp, A.box, A.rMat, cnt);
    const mP = mkInst(grp, A.box, A.rMat, cnt + 1);
    for (let i = 0; i <= cnt; i++) {
        const q = segAt(sg, tA + i * 36, 24);
        placeAt(mP, i, sg.thv, q[0], q[1], 0, 2.2, 6, 3.2, q[2], '#8f96a1');
        if (i < cnt) {
            const m = segAt(sg, tA + i * 36 + 18, 24);
            placeAt(mD, i, sg.thv, m[0], m[1], 6, 36.5, 1.2, 6.5, m[2], '#c6cbd3');
        }
    }

    // Maglev Stations
    sg.st.forEach(st => {
        const s = st.p[0];
        const z = st.p[1];
        const h = st.head;
        const cs = Math.cos(h);
        const sn = Math.sin(h);
        const at = (d, c) => [s + cs * d - sn * c, z + sn * d + cs * c];
        const hall = mkInst(grp, A.box, A.bMat, 1);
        placeAt(hall, 0, sg.thv, s, z, 0, 26, 5.5, 14, h, '#c9d3de');
        const top = mkInst(grp, A.box, A.rMat, 5);
        placeAt(top, 0, sg.thv, s, z, 12, 62, 0.6, 12, h, '#dfe5ec');
        [[-26, -4.5], [-26, 4.5], [26, -4.5], [26, 4.5]].forEach(([d, c], i) => {
            const q = at(d, c);
            placeAt(top, i + 1, sg.thv, q[0], q[1], 7.1, 0.9, 4.9, 0.9, h, '#aeb5bf');
        });
        lamps.push(at(-20, 17), at(20, 17), at(-20, 31), at(20, 31));
    });

    if (sg.stops) {
        sg.stops.forEach(ev => buildEVStop(ev, grp, lamps));
    }

    mkLamps(grp, sg.thv, lamps);
    sg.built = grp;
    parent.add(grp);
}

export function disposeSeg(sg) {
    const g = sg.built;
    if (!g) return;
    g.parent.remove(g);
    g.traverse(o => {
        if (o.isInstancedMesh) o.dispose && o.dispose();
        else if (o.isMesh) o.geometry.dispose();
    });
    sg.built = null;
}
`,

  // =========================================================================
  // 12. O'NEILL CYLINDER STRUCTURE, BRIDGES, STARS, CLOUDS & DAY/NIGHT
  // =========================================================================
  'src/world/cylinder.js': `/**
 * O'Neill Cylinder hull, 96-segment window strips, mirrors, caps, bridges, starfield, clouds, and day/night cycle
 */

import * as THREE from 'three';
import { CONFIG, VALLEY_W, TIME_SPEEDS } from '../config.js';
import { world, player, timeState, activeCylGroup } from '../state.js';
import { wrapAngle, mulberry, riverS, forestD, terrainH, sstep } from '../math.js';
import { createWindowTexture, getWaterMat, getCachedCityAssets } from './assets.js';
import { planValleys } from './planner.js';
import { buildSpawn } from './cities.js';
import { dom, showToast } from '../ui/hud.js';

const LC = {
    ambN: new THREE.Color(0x1a2742),
    ambD: new THREE.Color(0xdbeafe),
    skyN: new THREE.Color(0x0b1530),
    skyD: new THREE.Color(0x93c5fd),
    sunD: new THREE.Color(0xfffbeb),
    sunW: new THREE.Color(0xff9a55),
    hazeN: new THREE.Color(0x050a18),
    hazeD: new THREE.Color(0x7dd3fc),
    hazeW: new THREE.Color(0xffa066)
};

export function shapeTerrain(geo, V) {
    const p = geo.attributes.position;
    const R = CONFIG.RADIUS;
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i);
        const y = p.getY(i);
        const z = p.getZ(i);
        const d = wrapAngle(Math.atan2(x, -y) - V.thv);
        const hh = terrainH(V, d * R, z);
        if (hh) {
            const k = (R - hh) / R;
            p.setXYZ(i, x * k, y * k, z);
        }
    }
    geo.computeVertexNormals();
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
    [[50, '#60a5fa'], [36, '#2563eb']].forEach(([w, c]) => {
        ctx.strokeStyle = c;
        ctx.lineWidth = w;
        ctx.beginPath();
        for (let z = -16000; z <= 16000; z += 100) {
            const s = riverS(z, rs);
            z === -16000 ? ctx.moveTo(s, z) : ctx.lineTo(s, z);
        }
        ctx.stroke();
    });
    ctx.fillStyle = '#d8c98f';
    V.lakes.forEach(L => { ctx.beginPath(); ctx.ellipse(L.s, L.z, L.r * 1.25, L.r * 1.25, 0, 0, 7); ctx.fill(); });
    ctx.fillStyle = '#2b6cb0';
    V.lakes.forEach(L => { ctx.beginPath(); ctx.ellipse(L.s, L.z, L.r * 0.95, L.r * 0.95, 0, 0, 7); ctx.fill(); });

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
        ctx.save(); ctx.translate(c.sc, c.zc); ctx.rotate(c.a);
        ctx.fillStyle = '#8b8f97'; ctx.beginPath(); ctx.ellipse(0, 0, c.r * 1.05, c.r * 1.05, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = '#a8adb5'; ctx.lineWidth = 5;
        for (let i = -4; i <= 4; i++) {
            ctx.beginPath();
            ctx.moveTo(i * 104, -c.r); ctx.lineTo(i * 104, c.r);
            ctx.moveTo(-c.r, i * 128); ctx.lineTo(c.r, i * 128);
            ctx.stroke();
        }
        ctx.restore();
    });

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 0, 6, H);
    ctx.fillRect(W - 6, 0, 6, H);

    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = 8;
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
        for (let i = 0; i < 90; i++) {
            const a = rnd() * 6.283;
            const d = Math.sqrt(rnd()) * c.r;
            ctx.globalAlpha = 0.35 + rnd() * 0.65;
            ctx.fillRect(c.sc + Math.cos(a) * d, c.zc + Math.sin(a) * d, 40, 70);
        }
    });
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = '#38bdf8';
    V.dcs.forEach(dc => ctx.fillRect(dc.s - 50, dc.z - 50, 100, 100));
    V.stops.forEach(st => ctx.fillRect(st.s - 25, st.z - 25, 50, 50));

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

    for (let i = 0; i < 3; i++) {
        const landStart = i * (2 * segArc) - segArc / 2;
        const winStart = landStart + segArc;

        // 1. Land Valley Strip
        const landGeo = new THREE.CylinderGeometry(R, R, L, 96, 256, true, landStart, segArc);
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
        group.add(new THREE.Mesh(landGeo, landMat));
        world.landMats.push(landMat);

        valleys[i].lakes.forEach(Lk => {
            const wg = new THREE.CylinderGeometry(
                R + 0.6, R + 0.6, Lk.r * 2.6, 24, 1, true,
                valleys[i].thv + (Lk.s - Lk.r * 1.3) / R,
                (Lk.r * 2.6) / R
            );
            wg.rotateX(Math.PI / 2);
            const wm = new THREE.Mesh(wg, waterMat);
            wm.position.z = Lk.z;
            group.add(wm);
        });

        // 2. Window Strip (96 radial segments to match the exact 4 km cylinder arc)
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
        mirrorTilt.rotation.x = -CONFIG.MIRROR_ANGLE;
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

    // 4. End Caps & Docking Hubs
    const capMat = new THREE.MeshStandardMaterial({
        color: 0x475569,
        roughness: 0.7,
        metalness: 0.4,
        side: THREE.DoubleSide
    });
    const capFrontGeo = new THREE.SphereGeometry(R, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2);
    capFrontGeo.rotateX(Math.PI / 2);
    const capFront = new THREE.Mesh(capFrontGeo, capMat);
    capFront.position.z = L / 2;
    group.add(capFront);

    const capRearGeo = new THREE.SphereGeometry(R, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2);
    capRearGeo.rotateX(-Math.PI / 2);
    const capRear = new THREE.Mesh(capRearGeo, capMat);
    capRear.position.z = -L / 2;
    group.add(capRear);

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

    // 6. Internal Atmospheric Haze Layer
    const atmoGeo = new THREE.CylinderGeometry(R - 45, R - 45, L - 100, 32, 1, true);
    atmoGeo.rotateX(Math.PI / 2);
    const atmoMat = new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.08,
        side: THREE.BackSide,
        depthWrite: false
    });
    group.add(new THREE.Mesh(atmoGeo, atmoMat));
    group.userData.atmo = atmoMat;

    buildSpawn(group, valleys[0]);
    addClouds(group, valleySeed);
    return group;
}

export function buildConnectingBridges() {
    const bridge = new THREE.Group();
    const trussMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.35 });
    const span = CONFIG.CENTER_DIST;
    const bridgeGeo = new THREE.BoxGeometry(span, 240, 240);

    const frontTruss = new THREE.Mesh(bridgeGeo, trussMat);
    frontTruss.position.set(span / 2, 0, CONFIG.LENGTH / 2 + 650);
    bridge.add(frontTruss);

    const rearTruss = new THREE.Mesh(bridgeGeo, trussMat);
    rearTruss.position.set(span / 2, 0, -CONFIG.LENGTH / 2 - 650);
    bridge.add(rearTruss);

    const beaconMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    for (let x = 2000; x < span; x += 2000) {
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
        const dist = 90000 + Math.random() * 140000;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        positions[i * 3] = dist * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = dist * Math.sin(phi) * Math.sin(theta);
        positions[i * 3 + 2] = dist * Math.cos(phi);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 320, sizeAttenuation: true });
    return new THREE.Points(starGeo, starMat);
}

export function updateLightFrame() {
    const g = activeCylGroup();
    const wt = player.theta + g.rotation.z;
    const ux = -Math.sin(wt);
    const uy = Math.cos(wt);
    const rx = Math.cos(wt);
    const ry = Math.sin(wt);
    world.hemiLight.position.set(ux, uy, 0);
    world.sunLight.position.set((ux * 0.72 + rx * 0.5) * 30000, (uy * 0.72 + ry * 0.5) * 30000, 10000);
}

export function toggleNight() {
    timeState.timeTarget = timeState.dayFactor > 0.5 ? 22 : 9;
    showToast(timeState.timeTarget === 22 ? 'Fast-forwarding to night...' : 'Fast-forwarding to morning...');
}

export function cycleTimeSpeed() {
    timeState.timeSpeedIdx = (timeState.timeSpeedIdx + 1) % TIME_SPEEDS.length;
    showToast('Clock speed: ' + TIME_SPEEDS[timeState.timeSpeedIdx] + 'x');
}

export function updateDayNight(dt) {
    let step = (TIME_SPEEDS[timeState.timeSpeedIdx] / 3600) * dt;
    if (timeState.timeTarget !== null) {
        step = 3 * dt;
        if ((timeState.timeTarget - timeState.tod + 24) % 24 <= step) {
            timeState.tod = timeState.timeTarget;
            timeState.timeTarget = null;
            step = 0;
        }
    }
    timeState.tod = (timeState.tod + step) % 24;
    const e = Math.sin(((timeState.tod - 6) / 24) * 2 * Math.PI);
    const D = sstep(-0.12, 0.38, e);
    const N = 1 - D;
    const W = 4 * D * N;
    timeState.dayFactor = D;

    world.sunLight.intensity = 0.7 * D;
    world.sunLight.color.copy(LC.sunD).lerp(LC.sunW, W);
    world.ambientLight.intensity = 0.06 + 0.28 * D;
    world.ambientLight.color.copy(LC.ambN).lerp(LC.ambD, D);
    world.hemiLight.intensity = 0.05 + 0.22 * D;
    world.hemiLight.color.copy(LC.skyN).lerp(LC.skyD, D);

    for (const g of [world.cylAGroup, world.cylBGroup]) {
        g.userData.mirrors.forEach(m => { m.rotation.x = -CONFIG.MIRROR_ANGLE * D; });
        g.userData.atmo.color.copy(LC.hazeN).lerp(LC.hazeD, D).lerp(LC.hazeW, W * 0.6);
        g.userData.cloudMat.emissiveIntensity = 0.05 + 0.5 * D;
    }
    world.landMats.forEach(m => { m.emissiveIntensity = N * 1.1; });

    const CA = getCachedCityAssets();
    if (CA) {
        CA.bMat.emissiveIntensity = N * 1.3;
        CA.headMat.color.setRGB(0.3 + 0.7 * N, 0.3 + 0.55 * N, 0.3 + 0.2 * N);
        CA.glowMat.opacity = N * 0.55;
    }

    const hh = Math.floor(timeState.tod);
    const mm = Math.floor((timeState.tod - hh) * 60);
    const clock = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
    dom.hudTime.textContent = clock;

    const t1 = 'Clock ' + clock + ' \\u2022 ' + TIME_SPEEDS[timeState.timeSpeedIdx] + 'x';
    const t2 = D > 0.5 ? 'Switch to Night (N)' : 'Switch to Day (N)';
    if (dom.btnTime.textContent !== t1) dom.btnTime.textContent = t1;
    if (dom.btnNight.textContent !== t2) dom.btnNight.textContent = t2;
}
`,

  // =========================================================================
  // 13. STREAMING & COLLISION CHECKS
  // =========================================================================
  'src/world/streaming.js': `/**
 * Distance-based streaming for cities, highway segments, Distribution Centers, and Farms + collision checks
 */

import { CONFIG } from '../config.js';
import { player, bike, truck, built, activeCylGroup } from '../state.js';
import { wrapAngle, groundAt, posDist3, segDist3 } from '../math.js';
import { buildCity, disposeCity } from './cities.js';
import { buildSeg, disposeSeg, buildDC, disposeDC, buildFarm, disposeFarm } from './facilities.js';

export function updateWorldStreaming() {
    const g = activeCylGroup();
    const px = Math.sin(player.theta) * CONFIG.RADIUS;
    const py = -Math.cos(player.theta) * CONFIG.RADIUS;

    // Cities
    for (let i = built.cities.length - 1; i >= 0; i--) {
        const c = built.cities[i];
        if (c.cyl !== player.cylinder || posDist3(c.thv, c.sc, c.zc, px, py) > 4500) {
            disposeCity(c);
            built.cities.splice(i, 1);
        }
    }
    for (const c of g.userData.cities) {
        if (!c.built && posDist3(c.thv, c.sc, c.zc, px, py) < 3200) {
            buildCity(c, g);
            built.cities.push(c);
            break;
        }
    }

    // Highway segments + EV Truck Stops
    for (let i = built.segs.length - 1; i >= 0; i--) {
        const sg = built.segs[i];
        if (sg.cyl !== player.cylinder || segDist3(sg, px, py) > 4800) {
            disposeSeg(sg);
            built.segs.splice(i, 1);
        }
    }
    for (const sg of g.userData.segs) {
        if (!sg.built && segDist3(sg, px, py) < 3800) {
            buildSeg(sg, g);
            built.segs.push(sg);
            break;
        }
    }

    // Distribution Centers
    for (let i = built.dcs.length - 1; i >= 0; i--) {
        const dc = built.dcs[i];
        if (dc.cyl !== player.cylinder || posDist3(dc.thv, dc.s, dc.z, px, py) > 4800) {
            disposeDC(dc);
            built.dcs.splice(i, 1);
        }
    }
    for (const dc of g.userData.dcs) {
        if (!dc.built && posDist3(dc.thv, dc.s, dc.z, px, py) < 3800) {
            buildDC(dc, g);
            built.dcs.push(dc);
            break;
        }
    }

    // Farms
    for (let i = built.farms.length - 1; i >= 0; i--) {
        const fm = built.farms[i];
        if (fm.cyl !== player.cylinder || posDist3(fm.thv, fm.s, fm.z, px, py) > 4800) {
            disposeFarm(fm);
            built.farms.splice(i, 1);
        }
    }
    for (const fm of g.userData.farms) {
        if (!fm.built && posDist3(fm.thv, fm.s, fm.z, px, py) < 3800) {
            buildFarm(fm, g);
            built.farms.push(fm);
            break;
        }
    }
}

export function cityBlocked(theta, z, pad = 0.5) {
    if (!bike.on && !truck.active && groundAt(theta, z) < -0.9) return true;
    for (const c of built.cities) {
        if (c.cyl !== player.cylinder || !c.fp) continue;
        const d = wrapAngle(theta - c.thv);
        const rs = d * CONFIG.RADIUS - c.sc;
        const rz = z - c.zc;
        if (Math.abs(rs) > c.r * 1.5 || Math.abs(rz) > c.r * 1.5) continue;
        const ca = Math.cos(c.a);
        const sa = Math.sin(c.a);
        const x = rs * ca + rz * sa;
        const y = -rs * sa + rz * ca;
        const f = c.fp;
        for (let i = 0; i < f.length; i += 5) {
            if (
                Math.abs(x - f[i]) < f[i + 2] + pad &&
                Math.abs(y - f[i + 1]) < f[i + 3] + pad &&
                player.h < f[i + 4] + 1
            ) {
                return true;
            }
        }
    }
    return false;
}
`,

  // =========================================================================
  // 14. ELEVATED MAGLEV TRANSIT
  // =========================================================================
  'src/vehicles/maglev.js': `/**
 * Inter-city elevated Maglev station detection and high-speed transit
 */

import { CONFIG, SPEED_MODES } from '../config.js';
import { player, bike, truck, uiState, activeCylGroup } from '../state.js';
import { wrapAngle, segAt } from '../math.js';
import { dom, showToast } from '../ui/hud.js';

export function stationNear() {
    const g = activeCylGroup();
    for (const sg of g.userData.segs) {
        for (const st of sg.st) {
            const d = wrapAngle(player.theta - sg.thv);
            if (Math.hypot(d * CONFIG.RADIUS - st.p[0], player.z - st.p[1]) < 40) return st;
        }
    }
    return null;
}

export function boardMaglev() {
    if (uiState.ride) return;
    if (truck.active) { showToast('Park the semi at your Home Lot first (F)'); return; }
    if (bike.on) { showToast('Stow the hover bike first (B)'); return; }
    const st = stationNear();
    if (!st) { showToast('No maglev station nearby'); return; }
    const to = st.seg.st[1 - st.end];
    uiState.ride = { sg: st.seg, t0: st.t, t1: to.t, d: 0, len: Math.abs(to.t - st.t) };
    player.onGround = true;
    player.vh = 0;
    showToast('Maglev departing...');
}

export function updateRide(dt) {
    if (uiState.ride) {
        const r = uiState.ride;
        const sp = Math.max(4, Math.min(100, Math.sqrt(10 * r.d), Math.sqrt(10 * (r.len - r.d))));
        r.d = Math.min(r.len, r.d + sp * dt);
        const q = segAt(r.sg, r.t0 + Math.sign(r.t1 - r.t0) * r.d, 24);
        player.theta = r.sg.thv + q[0] / CONFIG.RADIUS;
        player.z = q[1];
        player.h = 7.1;
        dom.hudSpeed.textContent = (sp * 3.6).toFixed(0) + ' km/h';
        if (r.d >= r.len) {
            uiState.ride = null;
            player.h = 0;
            dom.hudSpeed.textContent = SPEED_MODES[uiState.speedModeIndex].speed + ' m/s';
            showToast('Arrived at maglev station');
        }
    } else {
        const st = stationNear();
        if (st && !uiState.nearSt && !truck.active) showToast('Press E to board the maglev');
        uiState.nearSt = st;
    }
}
`,

  // =========================================================================
  // 15. INDEPENDENT, LEVEL WORLD-SPACE HOVERBIKE
  // =========================================================================
  'src/vehicles/hoverbike.js': `/**
 * World-space hoverbike with independent A/D steering, turn banking, and level horizon under free-look
 */

import * as THREE from 'three';
import { CONFIG, BIKE_MAX, SPEED_MODES } from '../config.js';
import { player, keys, bike, truck, uiState, activeCylGroup } from '../state.js';
import { groundAt } from '../math.js';
import { positionOnCylinder } from '../world/assets.js';
import { cityBlocked } from '../world/streaming.js';
import { dom, showToast } from '../ui/hud.js';

function makeBikeWorldMesh() {
    const g = new THREE.Group();
    const inner = new THREE.Group();
    g.add(inner);
    g.userData.inner = inner;

    const dark = new THREE.MeshStandardMaterial({ color: 0x2d3748, metalness: 0.65, roughness: 0.35 });
    const body = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.25 });
    const glow = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.3 });
    const mk = (geo, mat, x, y, z) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        inner.add(m);
        return m;
    };

    mk(new THREE.BoxGeometry(2.3, 0.28, 0.56), body, 0.45, 0.45, 0);
    mk(new THREE.BoxGeometry(0.85, 0.16, 0.42), glow, 1.55, 0.54, 0);
    mk(new THREE.BoxGeometry(0.10, 0.08, 1.05), dark, 0.85, 0.78, 0);
    mk(new THREE.BoxGeometry(1.5, 0.05, 0.92), glow, 0.45, 0.22, 0);
    for (const sz of [-1, 1]) {
        mk(new THREE.BoxGeometry(0.28, 0.10, 0.12), dark, 0.85, 0.78, sz * 0.52);
        const thr = mk(new THREE.CylinderGeometry(0.16, 0.21, 0.95, 10), dark, 0.1, 0.34, sz * 0.42);
        thr.rotation.z = Math.PI / 2;
        mk(new THREE.BoxGeometry(1.7, 0.06, 0.06), glow, 0.4, 0.52, sz * 0.29);
    }
    return g;
}

function attachBikeToActiveCyl() {
    if (!bike.mesh) bike.mesh = makeBikeWorldMesh();
    const grp = activeCylGroup();
    if (bike.parentCyl !== grp) {
        if (bike.mesh.parent) bike.mesh.parent.remove(bike.mesh);
        grp.add(bike.mesh);
        bike.parentCyl = grp;
    }
}

export function toggleBike() {
    if (uiState.ride || uiState.isExteriorView || truck.active) return;
    if (bike.on) {
        if (groundAt(player.theta, player.z) < -0.9) {
            showToast('Cannot dismount over water');
            return;
        }
        bike.on = false;
        if (bike.mesh) bike.mesh.visible = false;
        player.onGround = player.h <= 0.01;
        player.vh = 0;
        dom.hudSpeed.textContent = SPEED_MODES[uiState.speedModeIndex].speed + ' m/s';
        showToast('Hover bike stowed');
        return;
    }
    attachBikeToActiveCyl();
    bike.on = true;
    bike.head = Math.atan2(Math.cos(player.yaw), Math.sin(player.yaw));
    bike.speed = 0;
    bike.vy = 0;
    bike.bank = 0;
    bike.mesh.visible = true;
    player.h = Math.max(player.h, 0.9);
    player.onGround = true;
    player.vh = 0;
    showToast('Hover bike: W/S speed, A/D steer, Space/Shift altitude, Mouse free-look');
}

export function updateBike(dt, fw, rt) {
    attachBikeToActiveCyl();
    const turnRate = 1.65 * (1 - 0.35 * Math.min(1, Math.abs(bike.speed) / BIKE_MAX));
    if (rt) {
        bike.head += rt * turnRate * dt;
        player.yaw -= rt * turnRate * dt;
    }

    if (fw > 0) {
        bike.speed += 14 * dt;
    } else if (fw < 0) {
        bike.speed -= (bike.speed > 0.5 ? 28 : 8) * dt;
    } else {
        const drag = (3.5 + 0.0022 * bike.speed * bike.speed) * dt;
        if (Math.abs(bike.speed) <= drag) bike.speed = 0;
        else bike.speed -= Math.sign(bike.speed) * drag;
    }
    bike.speed = Math.max(-10, Math.min(BIKE_MAX, bike.speed));

    const upInput = (keys['Space'] ? 1 : 0) - (keys['ShiftLeft'] || keys['ShiftRight'] ? 1 : 0);
    bike.vy += (upInput * 10 - bike.vy) * Math.min(1, 4.5 * dt);
    player.h = Math.min(180, Math.max(0.85, player.h + bike.vy * dt));
    player.vh = 0;
    player.onGround = true;

    const ds = Math.cos(bike.head) * bike.speed * dt;
    const dz = Math.sin(bike.head) * bike.speed * dt;
    const nz = Math.max(-CONFIG.LENGTH / 2 + 120, Math.min(CONFIG.LENGTH / 2 - 120, player.z + dz));
    const nt = player.theta + ds / CONFIG.RADIUS;

    if (!cityBlocked(nt, nz, 1.0)) { player.z = nz; player.theta = nt; }
    else if (!cityBlocked(player.theta, nz, 1.0)) { player.z = nz; bike.speed *= 0.35; }
    else if (!cityBlocked(nt, player.z, 1.0)) { player.theta = nt; bike.speed *= 0.35; }
    else { bike.speed *= 0.1; }

    const gAt = Math.max(groundAt(player.theta, player.z), -0.5);
    positionOnCylinder(bike.mesh, player.theta, player.z, gAt + player.h, bike.head);
    const targetBank = rt * 0.24 * Math.min(1, Math.abs(bike.speed) / 14);
    bike.bank += (targetBank - bike.bank) * Math.min(1, 7 * dt);
    bike.mesh.userData.inner.rotation.x = bike.bank;
    bike.mesh.userData.inner.rotation.z = Math.max(-0.12, Math.min(0.12, bike.vy * 0.01));

    dom.hudSpeed.textContent = (Math.abs(bike.speed) * 2.23694).toFixed(0) + ' mph / ' + player.h.toFixed(0) + ' m';
}
`,

  // =========================================================================
  // 16. AUTOMATIC DISPATCHES & TOGGLEABLE GPS BEACONS
  // =========================================================================
  'src/logistics/dispatch.js': `/**
 * Automatic logistics dispatches (Farm -> DC, DC -> Supermarket, Express), EV stop routing, and GPS beacons
 */

import * as THREE from 'three';
import { CONFIG, CROPS, GROCERIES, BEACON_MODES } from '../config.js';
import { truck, uiState, activeCylGroup, currentValleyIndex } from '../state.js';
import { wrapAngle, groundAt } from '../math.js';
import { positionOnCylinder } from '../world/assets.js';
import { dom, showToast } from '../ui/hud.js';

let gpsBeacon = null;

function ensureBeacon() {
    if (gpsBeacon) return gpsBeacon;
    const g = new THREE.Group();
    const beamGeo = new THREE.CylinderGeometry(3.2, 3.2, 240, 12, 1, true);
    beamGeo.translate(0, 120, 0);
    const beamMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false
    });
    const ringGeo = new THREE.RingGeometry(8.5, 11.5, 24);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
        depthWrite: false
    });
    const diaGeo = new THREE.OctahedronGeometry(5.5, 0);
    const diaMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.65;
    const dia = new THREE.Mesh(diaGeo, diaMat);
    dia.position.y = 32;
    g.add(beam, ring, dia);
    g.userData = { beamMat, ringMat, diaMat, dia };
    gpsBeacon = g;
    return g;
}

export function createDispatch(dc) {
    const grp = activeCylGroup();
    const V = grp.userData.valleys[dc.v];
    truck.dispatchCount++;
    const r = Math.random();
    const type = r < 0.38 ? 'FARM_TO_DC' : r < 0.76 ? 'DC_TO_MARKET' : 'FARM_TO_MARKET';
    const farm = V.farms[Math.floor(Math.random() * V.farms.length)];
    const farCities = V.cs.filter(c => Math.hypot(c.sc - dc.s, c.zc - dc.z) > 1200);
    const pool = farCities.length ? farCities : V.cs;
    const city = pool[Math.floor(Math.random() * pool.length)];
    const cargoPool = type === 'DC_TO_MARKET' ? GROCERIES : CROPS;
    const cargo = cargoPool[Math.floor(Math.random() * cargoPool.length)];

    let dist = 0;
    if (type === 'FARM_TO_DC') {
        dist = Math.hypot(farm.loadBay.s - dc.dockBay.s, farm.loadBay.z - dc.dockBay.z);
    } else if (type === 'DC_TO_MARKET') {
        dist = Math.hypot(city.mkt.dockS - dc.dockBay.s, city.mkt.dockZ - dc.dockBay.z);
    } else {
        dist =
            Math.hypot(farm.loadBay.s - dc.s, farm.loadBay.z - dc.z) +
            Math.hypot(city.mkt.dockS - farm.loadBay.s, city.mkt.dockZ - farm.loadBay.z);
    }

    const pay = Math.round(((750 + dist * 0.28) * cargo.rate) / 10) * 10;
    const slot = dc.yardSlots.find(s => s.occupied) || dc.yardSlots[0];
    const stage = truck.trailer ? (type === 'DC_TO_MARKET' ? 'LOAD_DC' : 'LOAD_FARM') : 'HITCH';
    const title =
        type === 'FARM_TO_DC'
            ? 'Harvest Inbound'
            : type === 'DC_TO_MARKET'
                ? 'Supermarket Delivery'
                : 'Farm-to-Market Express';

    truck.dispatch = { id: truck.dispatchCount, type, title, stage, farm, city, cargo, pay, slot, progress: 0 };
    truck.gpsMode = 'dispatch';
    showToast('New Dispatch #' + truck.dispatchCount + ': ' + title + ' (+' + pay.toLocaleString() + ' Aero)');
}

export function findNearestEVStop(theta, z) {
    const grp = activeCylGroup();
    const V = grp.userData.valleys[((Math.round(theta / (2 * Math.PI / 3)) % 3) + 3) % 3];
    const curS = wrapAngle(theta - V.thv) * CONFIG.RADIUS;
    let best = null;
    let bestD = 1e9;
    for (const st of V.stops) {
        const d = Math.hypot(st.s - curS, st.z - z);
        if (d < bestD) { bestD = d; best = st; }
    }
    return best;
}

export function getActiveTruckTarget() {
    const dc = truck.homeDc;
    if (!dc) return null;

    if (truck.gpsMode === 'home') {
        return {
            th: dc.thv + dc.homeLot.s / CONFIG.RADIUS,
            z: dc.homeLot.z,
            label: 'Return to Semi Home Lot',
            sub: 'Stop inside the emerald Home Lot & press [F] to end shift',
            color: 0x10b981,
            radius: 18
        };
    }
    if (truck.gpsMode === 'ev') {
        const ev = findNearestEVStop(truck.theta, truck.z);
        if (ev) {
            return {
                th: ev.thv + ev.s / CONFIG.RADIUS,
                z: ev.z,
                label: 'Recharge at ' + ev.name,
                sub: 'Pull under the cyan solar canopy & slow down to Megacharge',
                color: 0x38bdf8,
                radius: 34
            };
        }
    }

    const dp = truck.dispatch;
    if (!dp) return null;

    if (dp.stage === 'HITCH') {
        const sl = dp.slot;
        return {
            th: dc.thv + sl.s / CONFIG.RADIUS,
            z: sl.z,
            label: 'Pick Up Trailer in Yard',
            sub: 'Drive to the amber Trailer Yard & press [H] to hitch',
            color: 0xf59e0b,
            radius: 22
        };
    }
    if (dp.stage === 'LOAD_FARM') {
        return {
            th: dp.farm.thv + dp.farm.loadBay.s / CONFIG.RADIUS,
            z: dp.farm.loadBay.z,
            label: 'Load ' + dp.cargo.name + ' at ' + dp.farm.name,
            sub: 'Pull into the lime-green Farm Loading Bay & stop',
            color: 0x84cc16,
            radius: 22
        };
    }
    if (dp.stage === 'LOAD_DC') {
        return {
            th: dc.thv + dc.dockBay.s / CONFIG.RADIUS,
            z: dc.dockBay.z,
            label: 'Load ' + dp.cargo.name + ' at Distribution Center',
            sub: 'Pull into the cyan DC Loading Dock & stop',
            color: 0x38bdf8,
            radius: 22
        };
    }
    if (dp.stage === 'DELIVER_DC') {
        return {
            th: dc.thv + dc.dockBay.s / CONFIG.RADIUS,
            z: dc.dockBay.z,
            label: 'Deliver ' + dp.cargo.name + ' to Distribution Center',
            sub: 'Stop at the cyan DC Receiving Dock to unload',
            color: 0x38bdf8,
            radius: 22
        };
    }
    if (dp.stage === 'DELIVER_MARKET') {
        return {
            th: dp.city.thv + dp.city.mkt.dockS / CONFIG.RADIUS,
            z: dp.city.mkt.dockZ,
            label: 'Deliver to ' + dp.city.mkt.name,
            sub: 'Pull into the orange Supermarket Delivery Apron & stop',
            color: 0xf97316,
            radius: 24
        };
    }
    return null;
}

export function updateBeaconVisual(nowSec) {
    const b = ensureBeacon();
    const grp = activeCylGroup();
    if (b.parent !== grp) {
        if (b.parent) b.parent.remove(b);
        grp.add(b);
    }

    const mode = BEACON_MODES[uiState.beaconModeIdx];
    if (mode === 'Off' || uiState.isExteriorView) {
        b.visible = false;
        return;
    }
    if (mode === 'Truck Only' && !truck.active) {
        b.visible = false;
        return;
    }

    let target = null;
    if (truck.active) {
        target = getActiveTruckTarget();
    } else {
        const dc = grp.userData.dcs[currentValleyIndex()] || grp.userData.dcs[0];
        if (dc) {
            target = { th: dc.thv + dc.homeLot.s / CONFIG.RADIUS, z: dc.homeLot.z, color: 0x10b981 };
        }
    }

    if (!target) { b.visible = false; return; }
    b.visible = true;
    const gAt = groundAt(target.th, target.z);
    positionOnCylinder(b, target.th, target.z, Math.max(0, gAt), 0);
    b.userData.beamMat.color.setHex(target.color);
    b.userData.ringMat.color.setHex(target.color);
    b.userData.diaMat.color.setHex(target.color);
    b.userData.dia.rotation.y = nowSec * 1.8;
    b.userData.dia.position.y = 30 + Math.sin(nowSec * 3) * 3.5;
}

export function toggleBeaconMode() {
    uiState.beaconModeIdx = (uiState.beaconModeIdx + 1) % BEACON_MODES.length;
    const label = BEACON_MODES[uiState.beaconModeIdx];
    dom.btnBeacons.textContent = 'Beacons: ' + label + ' (M)';
    showToast('GPS Beacons: ' + label);
}
`,

  // =========================================================================
  // 17. ELECTRIC SEMI-TRUCK PHYSICS, EV CHARGING, TOWING & PARKING
  // =========================================================================
  'src/vehicles/semi.js': `/**
 * Electric Semi-Truck kinematics, trailer articulation, EV Megacharging, roadside tow, and Home Lot parking
 */

import { CONFIG, SPEED_MODES } from '../config.js';
import { player, economy, keys, bike, truck, uiState, activeCylGroup, currentValleyIndex } from '../state.js';
import { wrapAngle, facToWorld, groundAt } from '../math.js';
import { positionOnCylinder } from '../world/assets.js';
import { cityBlocked } from '../world/streaming.js';
import { createSemiMesh, createTrailerMesh } from './semiMeshes.js';
import { toggleBike } from './hoverbike.js';
import { createDispatch, findNearestEVStop, getActiveTruckTarget } from '../logistics/dispatch.js';
import { dom, showToast, updateEconomyHud } from '../ui/hud.js';

function attachTruckToActiveCyl() {
    if (!truck.mesh) truck.mesh = createSemiMesh(true);
    const grp = activeCylGroup();
    if (truck.parentCyl !== grp) {
        if (truck.mesh.parent) truck.mesh.parent.remove(truck.mesh);
        grp.add(truck.mesh);
        truck.parentCyl = grp;
    }
}

export function attachTrailer(slot) {
    if (truck.trailer) return;
    slot.occupied = false;
    if (slot.mesh) slot.mesh.visible = false;
    const tMesh = createTrailerMesh(slot.color);
    activeCylGroup().add(tMesh);

    const hitchS = -2.8 * Math.cos(truck.head);
    const hitchZ = -2.8 * Math.sin(truck.head);
    truck.trailer = {
        theta: truck.theta + hitchS / CONFIG.RADIUS,
        z: truck.z + hitchZ,
        head: truck.head,
        color: slot.color,
        cargo: null,
        slot,
        mesh: tMesh
    };
    positionOnCylinder(tMesh, truck.trailer.theta, truck.trailer.z, 0.28, truck.trailer.head);
    showToast('53-ft Refrigerated Trailer hitched!');
}

export function detachTrailer(returnToSlot) {
    if (!truck.trailer) return;
    const tr = truck.trailer;
    if (tr.mesh && tr.mesh.parent) tr.mesh.parent.remove(tr.mesh);
    if (returnToSlot && tr.slot) {
        tr.slot.occupied = true;
        if (tr.slot.mesh) tr.slot.mesh.visible = true;
    }
    truck.trailer = null;
}

export function applyTruckCameraMode() {
    if (!truck.mesh) return;
    truck.mesh.userData.exterior.visible = !truck.cabView;
    truck.mesh.userData.interior.visible = truck.cabView;
    dom.reticle.style.display = uiState.isPointerLocked && !uiState.isExteriorView && truck.cabView ? 'block' : 'none';
}

export function toggleTruckCam() {
    if (!truck.active) return;
    truck.cabView = !truck.cabView;
    truck.camYaw = 0;
    applyTruckCameraMode();
    showToast(truck.cabView ? 'Semi Camera: 1st-Person Cab View' : 'Semi Camera: 3rd-Person Chase View');
}

export function handleTruckKey() {
    if (uiState.isExteriorView || uiState.ride) return;
    if (bike.on) { showToast('Stow the hover bike first (B)'); return; }

    // Already driving: enforce Home Lot parking rule
    if (truck.active) {
        const dc = truck.homeDc;
        const dS = wrapAngle(truck.theta - (dc.thv + dc.homeLot.s / CONFIG.RADIUS)) * CONFIG.RADIUS;
        const dZ = truck.z - dc.homeLot.z;
        const dist = Math.hypot(dS, dZ);
        if (dist > 20) {
            showToast('Must park in the Semi Home Lot to end trucking! Press [L] for GPS');
            return;
        }
        if (Math.abs(truck.speed) > 1.8) {
            showToast('Come to a complete stop (Space) before parking');
            return;
        }
        if (truck.trailer) detachTrailer(true);
        truck.active = false;
        truck.speed = 0;
        truck.steer = 0;
        truck.dispatch = null;
        truck.towTimer = 0;
        if (truck.mesh) truck.mesh.visible = false;
        if (dc.parkedSemiMesh) dc.parkedSemiMesh.visible = true;
        dom.truckHud.classList.add('hidden');

        const exitW = facToWorld(dc, -36, -15);
        player.theta = dc.thv + exitW[0] / CONFIG.RADIUS;
        player.z = exitW[1];
        player.h = 0;
        player.vh = 0;
        player.onGround = true;
        dom.hudSpeed.textContent = SPEED_MODES[uiState.speedModeIndex].speed + ' m/s';
        showToast('Semi parked in Home Lot. Shift ended!');
        return;
    }

    // On foot: enter parked Semi at any Distribution Center
    const grp = activeCylGroup();
    let nearDc = null;
    let best = 24;
    for (const dc of grp.userData.dcs) {
        const dS = wrapAngle(player.theta - (dc.thv + dc.homeLot.s / CONFIG.RADIUS)) * CONFIG.RADIUS;
        const dZ = player.z - dc.homeLot.z;
        const dist = Math.hypot(dS, dZ);
        if (dist < best) { best = dist; nearDc = dc; }
    }
    if (!nearDc) {
        showToast('Walk up to a parked Semi at a Distribution Center (or click Go to Dist. Center)');
        return;
    }

    attachTruckToActiveCyl();
    truck.active = true;
    truck.homeDc = nearDc;
    truck.theta = nearDc.thv + nearDc.homeLot.s / CONFIG.RADIUS;
    truck.z = nearDc.homeLot.z;
    truck.head = nearDc.homeLot.head;
    truck.speed = 0;
    truck.steer = 0;
    truck.battery = Math.max(truck.battery, 60);
    truck.camYaw = 0;
    truck.chasePitch = 0.25;
    truck.cabPitch = 0.02;
    truck.towTimer = 0;
    truck.mesh.visible = true;
    if (nearDc.parkedSemiMesh) nearDc.parkedSemiMesh.visible = false;
    dom.truckHud.classList.remove('hidden');
    applyTruckCameraMode();
    createDispatch(nearDc);
}

export function handleHitchKey() {
    if (!truck.active) return;
    const dc = truck.homeDc;
    if (truck.trailer) {
        const dS = wrapAngle(truck.theta - (dc.thv + dc.s / CONFIG.RADIUS)) * CONFIG.RADIUS;
        const dZ = truck.z - dc.z;
        if (Math.hypot(dS, dZ) > 95) {
            showToast('Return to the Distribution Center Trailer Yard to drop your trailer');
            return;
        }
        if (Math.abs(truck.speed) > 2.0) {
            showToast('Slow down to unhitch trailer');
            return;
        }
        detachTrailer(true);
        showToast('Trailer unhitched in yard');
    } else {
        const curS = wrapAngle(truck.theta - dc.thv) * CONFIG.RADIUS;
        let nearSlot = null;
        let best = 24;
        for (const sl of dc.yardSlots) {
            if (!sl.occupied) continue;
            const dd = Math.hypot(curS - sl.s, truck.z - sl.z);
            if (dd < best) { best = dd; nearSlot = sl; }
        }
        if (!nearSlot) {
            showToast('Pull up next to a trailer in the Trailer Yard to hitch');
            return;
        }
        attachTrailer(nearSlot);
        if (truck.dispatch && truck.dispatch.stage === 'HITCH') {
            truck.dispatch.stage = truck.dispatch.type === 'DC_TO_MARKET' ? 'LOAD_DC' : 'LOAD_FARM';
        }
    }
}

export function gotoNearestDC(toggleViewModeFn) {
    if (truck.active) { showToast('Park the semi in the Home Lot first (F)'); return; }
    if (uiState.ride) { showToast('Wait for maglev arrival'); return; }
    if (bike.on) toggleBike();

    const grp = activeCylGroup();
    const dcs = grp.userData.dcs;
    let vIdx = currentValleyIndex();
    const curDc = dcs[vIdx];
    const dS = wrapAngle(player.theta - (curDc.thv + curDc.homeLot.s / CONFIG.RADIUS)) * CONFIG.RADIUS;
    const dZ = player.z - curDc.homeLot.z;
    if (Math.hypot(dS, dZ) < 120) {
        vIdx = (vIdx + 1) % dcs.length;
    }
    const dc = dcs[vIdx];
    const spot = facToWorld(dc, -36, -14);
    player.theta = dc.thv + spot[0] / CONFIG.RADIUS;
    player.z = spot[1];
    player.h = 0;
    player.vh = 0;
    player.onGround = true;
    if (uiState.isExteriorView && toggleViewModeFn) toggleViewModeFn();
    showToast('Arrived at ' + dc.name + ' — walk to the emerald semi & press [F]');
}

function syncTruckVisualsAndHud() {
    const gAt = Math.max(0, groundAt(truck.theta, truck.z));
    positionOnCylinder(truck.mesh, truck.theta, truck.z, gAt + 0.08, truck.head);
    if (truck.mesh.userData.steeringWheel) {
        truck.mesh.userData.steeringWheel.rotation.z = -truck.steer * 3.8;
    }
    if (truck.trailer && truck.trailer.mesh) {
        const tgAt = Math.max(0, groundAt(truck.trailer.theta, truck.trailer.z));
        positionOnCylinder(truck.trailer.mesh, truck.trailer.theta, truck.trailer.z, tgAt + 0.08, truck.trailer.head);
    }

    const mph = Math.abs(truck.speed) * 2.23694;
    dom.thSpd.textContent = mph.toFixed(0) + ' mph';
    dom.hudSpeed.textContent = mph.toFixed(0) + ' mph';
    const bat = Math.round(truck.battery);
    dom.thBat.textContent = bat + '%';
    dom.thBatBar.style.width = bat + '%';
    dom.thBatBar.className = 'h-full transition-all duration-150 ' + (bat > 35 ? 'bg-emerald-400' : bat > 15 ? 'bg-amber-400' : 'bg-rose-500');
    dom.thBat.className = bat > 35 ? 'text-emerald-300' : bat > 15 ? 'text-amber-300' : 'text-rose-400';

    if (truck.trailer) {
        dom.thTrailer.textContent = truck.trailer.cargo ? 'Loaded: ' + truck.trailer.cargo.weight : '53ft Empty';
        dom.thTrailer.className = 'text-[10px] uppercase ' + (truck.trailer.cargo ? 'text-emerald-300' : 'text-sky-300');
    } else {
        dom.thTrailer.textContent = 'Bobtail';
        dom.thTrailer.className = 'text-[10px] uppercase text-amber-300';
    }

    const dp = truck.dispatch;
    dom.thTitle.textContent =
        truck.gpsMode === 'home'
            ? 'Returning to Home Lot'
            : truck.gpsMode === 'ev'
                ? 'Routing to EV SuperStop'
                : dp
                    ? 'Dispatch #' + dp.id + ': ' + dp.title
                    : 'Electric Semi Dispatch';
    dom.thPay.textContent = dp ? '+' + dp.pay.toLocaleString() + ' Aero' : '';

    const tgt = getActiveTruckTarget();
    if (tgt) {
        dom.thStep.textContent = tgt.label;
        dom.thSub.textContent = tgt.sub;
        const dS = wrapAngle(tgt.th - truck.theta) * CONFIG.RADIUS;
        const dZ = tgt.z - truck.z;
        const dist = Math.hypot(dS, dZ);
        const brg = wrapAngle(Math.atan2(dZ, dS) - truck.head);
        const arrow = Math.abs(brg) < 0.45 ? '▲' : Math.abs(brg) > 2.65 ? '▼' : brg > 0 ? '▶' : '◀';
        dom.thDir.textContent = dist >= 1000 ? arrow + ' ' + (dist / 1000).toFixed(2) + ' km' : arrow + ' ' + Math.round(dist) + ' m';
    }
}

export function updateTruck(dt) {
    attachTruckToActiveCyl();

    // 1. Automatic EV Roadside Tow countdown when depleted
    if (truck.towTimer > 0) {
        truck.towTimer -= dt;
        truck.speed = 0;
        dom.thProgWrap.classList.remove('hidden');
        dom.thProgLabel.textContent = 'EV Roadside Tow to Megacharger...';
        const pct = Math.min(100, Math.round((1 - Math.max(0, truck.towTimer) / 2.2) * 100));
        dom.thProgPct.textContent = pct + '%';
        dom.thProgBar.style.width = pct + '%';

        if (truck.towTimer <= 0 && truck.towTarget) {
            const ev = truck.towTarget;
            const stall = ev.stalls[1] || { s: ev.s, z: ev.z };
            truck.theta = ev.thv + stall.s / CONFIG.RADIUS;
            truck.z = stall.z;
            truck.head = ev.head;
            truck.speed = 0;
            truck.battery = 5;
            if (truck.trailer) {
                const hs = -2.8 * Math.cos(truck.head);
                const hz = -2.8 * Math.sin(truck.head);
                truck.trailer.theta = truck.theta + hs / CONFIG.RADIUS;
                truck.trailer.z = truck.z + hz;
                truck.trailer.head = truck.head;
            }
            if (truck.dispatch) {
                truck.dispatch.pay = Math.max(200, truck.dispatch.pay - 1000);
            } else {
                economy.aero = Math.max(0, economy.aero - 1000);
                updateEconomyHud();
            }
            truck.towTarget = null;
            showToast('Towed to ' + ev.name + ' (-1,000 Aero penalty). Megacharging now!');
        }
        syncTruckVisualsAndHud();
        return;
    }

    // 2. Throttle, Braking & Regenerative Coasting
    const maxFwd = truck.trailer ? 31.3 : 35.8;
    const maxRev = -8.5;
    const accel = truck.trailer ? 5.2 : 7.0;
    const brake = keys['Space'];

    if (brake) {
        const dec = 22 * dt;
        if (Math.abs(truck.speed) <= dec) truck.speed = 0;
        else truck.speed -= Math.sign(truck.speed) * dec;
    } else if (keys['KeyW'] && truck.battery > 0) {
        if (truck.speed < 0) truck.speed = Math.min(0, truck.speed + 18 * dt);
        else truck.speed = Math.min(maxFwd, truck.speed + accel * dt);
    } else if (keys['KeyS'] && truck.battery > 0) {
        if (truck.speed > 0.3) truck.speed = Math.max(0, truck.speed - 17 * dt);
        else truck.speed = Math.max(maxRev, truck.speed - 4.5 * dt);
    } else {
        const drag = (2.1 + 0.0014 * truck.speed * truck.speed) * dt;
        if (Math.abs(truck.speed) <= drag) truck.speed = 0;
        else truck.speed -= Math.sign(truck.speed) * drag;
    }

    // 3. Smooth Speed-Sensitive Steering
    const steerInput = (keys['KeyD'] ? 1 : 0) - (keys['KeyA'] ? 1 : 0);
    const speedFrac = Math.min(1, Math.abs(truck.speed) / 30);
    const maxLock = 0.48 * (1 - 0.68 * speedFrac);
    if (steerInput !== 0) {
        truck.steer += steerInput * 1.15 * dt;
        truck.steer = Math.max(-maxLock, Math.min(maxLock, truck.steer));
    } else {
        const rec = (2.4 + 2.8 * speedFrac) * dt;
        if (Math.abs(truck.steer) <= rec) truck.steer = 0;
        else truck.steer -= Math.sign(truck.steer) * rec;
    }

    const wheelbase = 6.2;
    const angularVel = (truck.speed / wheelbase) * Math.tan(truck.steer);
    truck.head += angularVel * dt;

    const ds = Math.cos(truck.head) * truck.speed * dt;
    const dz = Math.sin(truck.head) * truck.speed * dt;
    const nz = Math.max(-CONFIG.LENGTH / 2 + 140, Math.min(CONFIG.LENGTH / 2 - 140, truck.z + dz));
    const nt = truck.theta + ds / CONFIG.RADIUS;

    if (!cityBlocked(nt, nz, 1.8)) {
        truck.theta = nt;
        truck.z = nz;
    } else {
        truck.speed *= -0.15;
    }

    // Articulated 53-ft trailer kinematics
    if (truck.trailer) {
        const tr = truck.trailer;
        const hitchTh = truck.theta + (-2.8 * Math.cos(truck.head)) / CONFIG.RADIUS;
        const hitchZ = truck.z + -2.8 * Math.sin(truck.head);
        const trLen = 12.8;
        tr.head += (truck.speed / trLen) * Math.sin(truck.head - tr.head) * dt;
        const rel = wrapAngle(truck.head - tr.head);
        if (Math.abs(rel) > 1.35) tr.head = truck.head - Math.sign(rel) * 1.35;
        tr.theta = hitchTh;
        tr.z = hitchZ;
    }

    // 4. EV Battery Drain & Roadside Tow
    const drainRate = truck.trailer ? 0.0024 : 0.0016;
    if (Math.abs(truck.speed) > 0.2) {
        truck.battery = Math.max(0, truck.battery - Math.abs(truck.speed) * dt * drainRate);
    }
    if (truck.battery <= 0 && !truck.charging) {
        const ev = findNearestEVStop(truck.theta, truck.z);
        if (ev) {
            truck.towTarget = ev;
            truck.towTimer = 2.2;
            showToast('EV Battery depleted! Calling roadside tow (-1,000 Aero)...');
        }
    }

    // 5. EV SuperStop & DC Home Charger Detection
    const grp = activeCylGroup();
    const V = grp.userData.valleys[((Math.round(truck.theta / (2 * Math.PI / 3)) % 3) + 3) % 3];
    const curS = wrapAngle(truck.theta - V.thv) * CONFIG.RADIUS;
    let inCharger = false;
    for (const st of V.stops) {
        if (Math.hypot(curS - st.s, truck.z - st.z) < 34) { inCharger = true; break; }
        for (const sl of st.stalls) {
            if (Math.hypot(curS - sl.s, truck.z - sl.z) < 15) { inCharger = true; break; }
        }
        if (inCharger) break;
    }
    if (!inCharger && truck.homeDc && Math.hypot(curS - truck.homeDc.homeLot.s, truck.z - truck.homeDc.homeLot.z) < 18) {
        inCharger = true;
    }

    const wasCharging = truck.charging;
    truck.charging = inCharger && Math.abs(truck.speed) < 2.8 && truck.battery < 99.9;
    if (truck.charging) {
        if (!wasCharging) showToast('Connected to Megacharger — recharging EV Semi...');
        truck.battery = Math.min(100, truck.battery + 28 * dt);
        if (truck.battery >= 99.9) {
            truck.battery = 100;
            truck.charging = false;
            if (truck.gpsMode === 'ev') truck.gpsMode = 'dispatch';
            showToast('EV Semi fully charged (100%)!');
        }
    }

    // 6. Dispatch Loading / Unloading
    const dp = truck.dispatch;
    let progActive = false;
    if (dp && !truck.charging) {
        const tgt = getActiveTruckTarget();
        if (tgt && dp.stage !== 'HITCH' && truck.gpsMode === 'dispatch') {
            const dS = wrapAngle(truck.theta - tgt.th) * CONFIG.RADIUS;
            const dZ = truck.z - tgt.z;
            const dist = Math.hypot(dS, dZ);
            if (dist < tgt.radius && Math.abs(truck.speed) < 2.5) {
                progActive = true;
                dp.progress = Math.min(100, dp.progress + 42 * dt);
                const isLoad = dp.stage === 'LOAD_FARM' || dp.stage === 'LOAD_DC';
                dom.thProgWrap.classList.remove('hidden');
                dom.thProgLabel.textContent = (isLoad ? 'Loading ' : 'Unloading ') + dp.cargo.name + '...';
                dom.thProgPct.textContent = Math.round(dp.progress) + '%';
                dom.thProgBar.style.width = dp.progress + '%';

                if (dp.progress >= 100) {
                    dp.progress = 0;
                    if (dp.stage === 'LOAD_FARM') {
                        if (truck.trailer) truck.trailer.cargo = dp.cargo;
                        dp.stage = dp.type === 'FARM_TO_DC' ? 'DELIVER_DC' : 'DELIVER_MARKET';
                        showToast('Loaded ' + dp.cargo.name + '! Proceed to delivery bay.');
                    } else if (dp.stage === 'LOAD_DC') {
                        if (truck.trailer) truck.trailer.cargo = dp.cargo;
                        dp.stage = 'DELIVER_MARKET';
                        showToast('Loaded ' + dp.cargo.name + '! Deliver to ' + dp.city.mkt.name + '.');
                    } else if (dp.stage === 'DELIVER_DC' || dp.stage === 'DELIVER_MARKET') {
                        if (truck.trailer) truck.trailer.cargo = null;
                        economy.aero += dp.pay;
                        economy.loadsCompleted++;
                        updateEconomyHud();
                        showToast('Delivery complete! Earned +' + dp.pay.toLocaleString() + ' Aero!');
                        createDispatch(truck.homeDc);
                    }
                }
            } else {
                dp.progress = Math.max(0, dp.progress - 30 * dt);
            }
        }
    }

    if (truck.charging) {
        dom.thProgWrap.classList.remove('hidden');
        dom.thProgLabel.textContent = '⚡ Megacharging EV Semi...';
        dom.thProgPct.textContent = Math.round(truck.battery) + '%';
        dom.thProgBar.style.width = truck.battery + '%';
    } else if (!progActive) {
        dom.thProgWrap.classList.add('hidden');
    }

    player.theta = truck.theta;
    player.z = truck.z;
    player.h = 0;

    syncTruckVisualsAndHud();
}
`,

  // =========================================================================
  // 18. INPUT, CAMERA LOOK, TOUCH & UI BUTTON HANDLERS
  // =========================================================================
  'src/ui/input.js': `/**
 * Keyboard, pointer-lock mouse look (on-foot, cab, chase, orbit), touch controls, and HUD button handlers
 */

import { CONFIG, SPEED_MODES } from '../config.js';
import { world, player, extCam, keys, bike, truck, uiState } from '../state.js';
import { dom, showToast } from './hud.js';
import { toggleNight, cycleTimeSpeed } from '../world/cylinder.js';
import { boardMaglev } from '../vehicles/maglev.js';
import { toggleBike } from '../vehicles/hoverbike.js';
import { handleTruckKey, toggleTruckCam, handleHitchKey, gotoNearestDC } from '../vehicles/semi.js';
import { toggleBeaconMode } from '../logistics/dispatch.js';

export function swapCylinder() {
    if (truck.active) {
        showToast('Park the semi in the Home Lot (F) before switching cylinders');
        return;
    }
    uiState.ride = null;
    player.h = bike.on ? Math.max(player.h, 0.9) : 0;
    player.cylinder = player.cylinder === 'A' ? 'B' : 'A';
    const label = player.cylinder === 'A' ? 'Cyl A (CW)' : 'Cyl B (CCW)';
    dom.btnSwapCyl.querySelector('span').textContent =
        player.cylinder === 'A' ? 'Cross Cap to Cyl B' : 'Cross Cap to Cyl A';
    dom.hudCyl.textContent = label;
    showToast('Transferred across end-cap bridge to Cylinder ' + player.cylinder);
}

export function toggleViewMode() {
    uiState.isExteriorView = !uiState.isExteriorView;
    dom.btnViewMode.textContent = uiState.isExteriorView ? 'View: Exterior Orbit' : 'View: Inside (1.7m)';
    dom.reticle.style.display =
        uiState.isPointerLocked && !uiState.isExteriorView && (!truck.active || truck.cabView) ? 'block' : 'none';
    showToast(uiState.isExteriorView ? 'Exterior Twin Cylinder Overview' : 'Inside Habitat (1.7m Eye Height)');
}

export function setupEvents() {
    window.addEventListener('resize', () => {
        world.camera.aspect = window.innerWidth / window.innerHeight;
        world.camera.updateProjectionMatrix();
        world.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    window.addEventListener('keydown', e => {
        keys[e.code] = true;
        if (e.code === 'KeyV') toggleViewMode();
        if (e.code === 'KeyC') swapCylinder();
        if (e.code === 'KeyN') toggleNight();
        if (e.code === 'KeyE') boardMaglev();
        if (e.code === 'KeyB') toggleBike();
        if (e.code === 'KeyF') handleTruckKey();
        if (e.code === 'KeyT') toggleTruckCam();
        if (e.code === 'KeyH') handleHitchKey();
        if (e.code === 'KeyM') toggleBeaconMode();
        if (e.code === 'KeyL' && truck.active) {
            truck.gpsMode = truck.gpsMode === 'home' ? 'dispatch' : 'home';
            showToast(truck.gpsMode === 'home' ? 'GPS set to Semi Home Lot' : 'GPS restored to active dispatch');
        }
        if (e.code === 'KeyR' && truck.active) {
            truck.gpsMode = truck.gpsMode === 'ev' ? 'dispatch' : 'ev';
            showToast(truck.gpsMode === 'ev' ? 'GPS routed to nearest EV SuperStop' : 'GPS restored to active dispatch');
        }
        if (e.code === 'Space' && player.onGround && !uiState.isExteriorView && !bike.on && !truck.active) {
            player.vh = CONFIG.JUMP_VELOCITY;
            player.onGround = false;
        }
    });

    window.addEventListener('keyup', e => {
        keys[e.code] = false;
    });

    document.addEventListener('pointerlockchange', () => {
        uiState.isPointerLocked = document.pointerLockElement === world.renderer.domElement;
        dom.overlay.style.display = uiState.isPointerLocked ? 'none' : 'flex';
        dom.reticle.style.display =
            uiState.isPointerLocked && !uiState.isExteriorView && (!truck.active || truck.cabView) ? 'block' : 'none';
    });

    document.addEventListener('mousemove', e => {
        if (!uiState.isPointerLocked) return;
        const sensitivity = 0.0022;
        if (uiState.isExteriorView) {
            extCam.angleX -= e.movementX * sensitivity * 1.4;
            extCam.angleY = Math.max(-1.2, Math.min(1.2, extCam.angleY + e.movementY * sensitivity * 1.4));
        } else if (truck.active) {
            truck.camYaw += e.movementX * sensitivity;
            if (truck.cabView) {
                truck.cabPitch = Math.max(-0.45, Math.min(0.85, truck.cabPitch - e.movementY * sensitivity));
            } else {
                // 3rd-person Chase Cam: mouse down raises camera up (tilting view down toward road)
                truck.chasePitch = Math.max(0.05, Math.min(1.12, truck.chasePitch + e.movementY * sensitivity));
            }
        } else {
            player.yaw -= e.movementX * sensitivity;
            player.pitch = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, player.pitch - e.movementY * sensitivity));
        }
    });

    window.addEventListener('wheel', e => {
        if (uiState.isExteriorView) {
            extCam.distance = Math.max(9000, Math.min(120000, extCam.distance + e.deltaY * 18));
        }
    });

    dom.btnEnter.addEventListener('click', () => {
        world.renderer.domElement.requestPointerLock?.();
        dom.overlay.style.display = 'none';
        dom.reticle.style.display = !uiState.isExteriorView && (!truck.active || truck.cabView) ? 'block' : 'none';
    });

    dom.btnSwapCyl.addEventListener('click', swapCylinder);
    dom.btnSpeedToggle.addEventListener('click', () => {
        uiState.speedModeIndex = (uiState.speedModeIndex + 1) % SPEED_MODES.length;
        const mode = SPEED_MODES[uiState.speedModeIndex];
        dom.btnSpeedToggle.textContent = 'Mode: ' + mode.name;
        dom.hudSpeed.textContent = mode.speed + ' m/s';
        showToast('Movement speed: ' + mode.name);
    });
    dom.btnViewMode.addEventListener('click', toggleViewMode);
    dom.btnNight.addEventListener('click', toggleNight);
    dom.btnTime.addEventListener('click', cycleTimeSpeed);
    dom.btnGotoDc.addEventListener('click', () => gotoNearestDC(toggleViewMode));
    dom.btnBeacons.addEventListener('click', toggleBeaconMode);

    document.querySelectorAll('.touch-btn[data-key]').forEach(btn => {
        const code = btn.getAttribute('data-key');
        btn.addEventListener('touchstart', e => { e.preventDefault(); keys[code] = true; });
        btn.addEventListener('touchend', e => { e.preventDefault(); keys[code] = false; });
    });
    dom.touchJump.addEventListener('touchstart', e => {
        e.preventDefault();
        if (player.onGround && !uiState.isExteriorView && !bike.on && !truck.active) {
            player.vh = CONFIG.JUMP_VELOCITY;
            player.onGround = false;
        }
    });
}
`,

  // =========================================================================
  // 19. MAIN ENTRYPOINT & ANIMATION LOOP
  // =========================================================================
  'src/main.js': `/**
 * O'Neill Cylinder (Island Three) — Application Entry Point & Main Simulation Loop
 */

import * as THREE from 'three';
import { CONFIG, SPEED_MODES, CLOUD_COROT } from './config.js';
import { world, player, extCam, keys, bike, truck, uiState, activeCylGroup } from './state.js';
import { groundAt } from './math.js';
import { dom, initDom, updateEconomyHud, updateTelemetryHud } from './ui/hud.js';
import { setupEvents } from './ui/input.js';
import {
    buildONeillCylinder,
    buildConnectingBridges,
    buildStarfield,
    updateLightFrame,
    updateDayNight
} from './world/cylinder.js';
import { updateWorldStreaming, cityBlocked } from './world/streaming.js';
import { updateRide } from './vehicles/maglev.js';
import { updateBike } from './vehicles/hoverbike.js';
import { updateTruck } from './vehicles/semi.js';
import { updateBeaconVisual } from './logistics/dispatch.js';

let lastTime = performance.now();

function init() {
    initDom();

    world.scene = new THREE.Scene();
    world.scene.background = new THREE.Color(0x020612);

    world.camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.2, 350000);

    world.renderer = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: true });
    world.renderer.setSize(window.innerWidth, window.innerHeight);
    world.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    dom.canvasContainer.appendChild(world.renderer.domElement);

    world.ambientLight = new THREE.AmbientLight(0xdbeafe, 0.72);
    world.scene.add(world.ambientLight);

    world.hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x1e3a28, 0.65);
    world.scene.add(world.hemiLight);

    world.sunLight = new THREE.DirectionalLight(0xfffbeb, 1.35);
    world.sunLight.position.set(18000, 26000, 12000);
    world.scene.add(world.sunLight);

    world.cylAGroup = buildONeillCylinder('Cylinder A', 1);
    world.cylAGroup.position.set(0, 0, 0);
    world.scene.add(world.cylAGroup);

    world.cylBGroup = buildONeillCylinder('Cylinder B', 42);
    world.cylBGroup.position.set(CONFIG.CENTER_DIST, 0, 0);
    world.scene.add(world.cylBGroup);

    world.bridgeGroup = buildConnectingBridges();
    world.scene.add(world.bridgeGroup);

    world.starfield = buildStarfield();
    world.scene.add(world.starfield);

    updateEconomyHud();
    setupEvents();

    if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
        dom.touchControls.classList.remove('hidden');
        dom.touchControls.classList.add('flex');
    }

    lastTime = performance.now();
    animate();
}

function animate() {
    requestAnimationFrame(animate);

    const now = performance.now();
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    // Counter-rotate the twin cylinders
    world.cylAGroup.rotation.z += CONFIG.OMEGA * dt;
    world.cylBGroup.rotation.z -= CONFIG.OMEGA * dt;
    world.cylAGroup.userData.clouds.rotation.z = -(1 - CLOUD_COROT) * world.cylAGroup.rotation.z;
    world.cylBGroup.userData.clouds.rotation.z = -(1 - CLOUD_COROT) * world.cylBGroup.rotation.z;

    updateDayNight(dt);
    updateLightFrame();
    updateBeaconVisual(now * 0.001);

    let moveSpeed = SPEED_MODES[uiState.speedModeIndex].speed;
    if (keys['ShiftLeft'] || keys['ShiftRight']) moveSpeed *= 4.0;

    if (!uiState.isExteriorView) {
        updateWorldStreaming();

        const activeGroup = activeCylGroup();

        if (truck.active) {
            updateTruck(dt);

            const worldTheta = truck.theta + activeGroup.rotation.z;
            const gAt = Math.max(0, groundAt(truck.theta, truck.z));
            const baseR = CONFIG.RADIUS - gAt - 0.08;
            const basePos = new THREE.Vector3(
                activeGroup.position.x + Math.sin(worldTheta) * baseR,
                activeGroup.position.y - Math.cos(worldTheta) * baseR,
                truck.z
            );

            const upVec = new THREE.Vector3(-Math.sin(worldTheta), Math.cos(worldTheta), 0).normalize();
            const sAxis = new THREE.Vector3(Math.cos(worldTheta), Math.sin(worldTheta), 0).normalize();
            const zAxis = new THREE.Vector3(0, 0, 1);

            const truckFwd = new THREE.Vector3()
                .addScaledVector(sAxis, Math.cos(truck.head))
                .addScaledVector(zAxis, Math.sin(truck.head))
                .normalize();
            const truckRight = new THREE.Vector3().crossVectors(truckFwd, upVec).normalize();

            const viewHead = truck.head + truck.camYaw;
            const viewFwd = new THREE.Vector3()
                .addScaledVector(sAxis, Math.cos(viewHead))
                .addScaledVector(zAxis, Math.sin(viewHead))
                .normalize();

            world.camera.up.copy(upVec);

            if (truck.cabView) {
                const eyePos = basePos
                    .clone()
                    .addScaledVector(truckFwd, 0.55)
                    .addScaledVector(upVec, 2.68)
                    .addScaledVector(truckRight, -0.62);
                const lookDir = new THREE.Vector3()
                    .addScaledVector(viewFwd, Math.cos(truck.cabPitch))
                    .addScaledVector(upVec, Math.sin(truck.cabPitch))
                    .normalize();
                world.camera.position.copy(eyePos);
                world.camera.lookAt(eyePos.x + lookDir.x * 100, eyePos.y + lookDir.y * 100, eyePos.z + lookDir.z * 100);
            } else {
                const pivot = basePos.clone().addScaledVector(upVec, 3.2);
                const dist = truck.trailer ? 22.0 : 15.5;
                const camPos = pivot
                    .clone()
                    .addScaledVector(viewFwd, -dist * Math.cos(truck.chasePitch))
                    .addScaledVector(upVec, dist * Math.sin(truck.chasePitch));
                const lookTarget = pivot.clone().addScaledVector(viewFwd, 4.0);
                world.camera.position.copy(camPos);
                world.camera.lookAt(lookTarget);
            }
        } else {
            updateRide(dt);

            let forward = 0;
            let right = 0;
            if (keys['KeyW']) forward += 1;
            if (keys['KeyS']) forward -= 1;
            if (keys['KeyD']) right += 1;
            if (keys['KeyA']) right -= 1;

            if (bike.on) {
                updateBike(dt, forward, right);
            } else if (!uiState.ride && (forward !== 0 || right !== 0)) {
                const mag = Math.hypot(forward, right);
                forward /= mag;
                right /= mag;
                const cosY = Math.cos(player.yaw);
                const sinY = Math.sin(player.yaw);
                const dz = (forward * cosY + right * sinY) * moveSpeed * dt;
                const ds = (-forward * sinY + right * cosY) * moveSpeed * dt;
                const nz = Math.max(-CONFIG.LENGTH / 2 + 120, Math.min(CONFIG.LENGTH / 2 - 120, player.z + dz));
                const nt = player.theta - ds / CONFIG.RADIUS;
                if (moveSpeed > 40 || !cityBlocked(nt, nz)) { player.z = nz; player.theta = nt; }
                else if (!cityBlocked(player.theta, nz)) player.z = nz;
                else if (!cityBlocked(nt, player.z)) player.theta = nt;
            }

            if (!player.onGround) {
                player.vh -= CONFIG.GRAVITY * dt;
                player.h += player.vh * dt;
                if (player.h <= 0) { player.h = 0; player.vh = 0; player.onGround = true; }
            }

            const worldTheta = player.theta + activeGroup.rotation.z;
            const gAt = groundAt(player.theta, player.z);
            const eyeOffset = bike.on ? 1.55 : CONFIG.PLAYER_HEIGHT;
            const eyeR = CONFIG.RADIUS - eyeOffset - player.h - (bike.on ? Math.max(gAt, -0.5) : gAt);

            const px = activeGroup.position.x + Math.sin(worldTheta) * eyeR;
            const py = activeGroup.position.y - Math.cos(worldTheta) * eyeR;
            const pz = player.z;
            world.camera.position.set(px, py, pz);

            const upVec = new THREE.Vector3(-Math.sin(worldTheta), Math.cos(worldTheta), 0).normalize();
            const zAxis = new THREE.Vector3(0, 0, 1);
            const rightVec = new THREE.Vector3().crossVectors(zAxis, upVec).normalize();

            const lookDir = new THREE.Vector3()
                .addScaledVector(zAxis, Math.cos(player.pitch) * Math.cos(player.yaw))
                .addScaledVector(rightVec, -Math.cos(player.pitch) * Math.sin(player.yaw))
                .addScaledVector(upVec, Math.sin(player.pitch))
                .normalize();

            world.camera.up.copy(upVec);
            world.camera.lookAt(px + lookDir.x * 100, py + lookDir.y * 100, pz + lookDir.z * 100);
        }
    } else {
        const midX = CONFIG.CENTER_DIST / 2;
        const cx = midX + Math.sin(extCam.angleX) * Math.cos(extCam.angleY) * extCam.distance;
        const cy = Math.sin(extCam.angleY) * extCam.distance;
        const cz = Math.cos(extCam.angleX) * Math.cos(extCam.angleY) * extCam.distance;
        world.camera.up.set(0, 1, 0);
        world.camera.position.set(cx, cy, cz);
        world.camera.lookAt(midX, 0, 0);
    }

    updateTelemetryHud();
    world.renderer.render(world.scene, world.camera);
}

if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
`,

  // =========================================================================
  // 20. GIT IGNORE (Optional safety net for Git)
  // =========================================================================
  '.gitignore': `node_modules/
dist/
.DS_Store
`
};

// ===========================================================================
// WRITE ALL FILES TO DISK
// ===========================================================================
let created = 0;

for (const [relPath, content] of Object.entries(files)) {
  try {
    const fullPath = path.join(root, relPath);
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, content, 'utf8');
    console.log('  [OK] ' + relPath);
    created++;
  } catch (err) {
    console.error('  [ERR] Failed to write ' + relPath + ':', err.message);
    process.exitCode = 1;
  }
}

console.log('');
console.log('Scaffold complete! Wrote ' + created + ' files into: ' + root);
console.log('Next steps:');
console.log('  1. Run: npm run dev');
console.log('  2. Open the local URL Vite prints (usually http://localhost:5173)');
console.log('  3. Anytime you want a single-file export, run: npm run build:single');