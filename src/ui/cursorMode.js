/**
 * Reusable Free-Mouse Cursor Mode & 3D Raycast Device UI Foundation
 *
 * Press [Tab] anytime to switch between Camera Look (Pointer Lock) and Free Mouse Control
 * WITHOUT triggering the "Enter Habitat" pause overlay.
 *
 * Designed as the shared foundation for all future clickable in-world UIs:
 *   - Wall-mounted LumaStat lighting controllers (now)
 *   - Real-estate terminals, Hoverbike customization kiosks, Forklift/Dispatch consoles,
 *     Courthouse bench UI, City Hall management, etc. (future)
 */

import * as THREE from 'three';
import { world, keys, uiState } from '../state.js';
import { dom, showToast } from './hud.js';
import { holodeck } from '../world/holodeck/holodeckState.js';

const raycaster = new THREE.Raycaster();
const mouseNDC = new THREE.Vector2(99, 99);

// Registered callbacks returning arrays of:
//   { object3D: THREE.Object3D, label: string, maxDist?: number, onClick: () => void }
const clickableProviders = [];

let bannerEl = null;
let hoverTipEl = null;
let modalRootEl = null;

let activePanel = null; // { id, onUpdate, onClose }
let hoveredTarget = null;
let lastMouseX = 0;
let lastMouseY = 0;
let initialized = false;

/**
 * Register a dynamic provider of clickable 3D world objects
 */
export function registerClickableProvider(providerFn) {
    if (typeof providerFn === 'function' && !clickableProviders.includes(providerFn)) {
        clickableProviders.push(providerFn);
    }
}

function ensureUIElements() {
    if (!bannerEl) {
        bannerEl = document.createElement('div');
        bannerEl.id = 'cursor-mode-banner';
        bannerEl.className =
            'fixed top-4 left-1/2 -translate-x-1/2 z-30 hud-panel rounded-full px-3.5 py-1.5 ' +
            'hidden items-center gap-3 text-xs text-sky-100 border border-sky-400/40 shadow-lg';
        bannerEl.innerHTML =
            '<span class="flex items-center gap-1.5 font-semibold">' +
            '<span class="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span>' +
            '<span>Mouse Control</span>' +
            '<span class="text-slate-400 font-normal hidden sm:inline">&bull; Click 3D panels to interact</span>' +
            '</span>' +
            '<button id="btn-exit-cursor-mode" class="px-2.5 py-0.5 rounded-full bg-sky-500/30 ' +
            'hover:bg-sky-500/50 border border-sky-300/40 text-[11px] font-semibold text-white ' +
            'transition cursor-pointer">Camera [Tab]</button>';
        document.body.appendChild(bannerEl);

        const exitBtn = bannerEl.querySelector('#btn-exit-cursor-mode');
        exitBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            exitCursorMode();
        });
    }

    if (!hoverTipEl) {
        hoverTipEl = document.createElement('div');
        hoverTipEl.id = 'cursor-hover-tip';
        hoverTipEl.className =
            'fixed z-40 hud-panel px-2.5 py-1 rounded-lg text-[11px] font-semibold text-cyan-200 ' +
            'border border-cyan-400/45 pointer-events-none hidden whitespace-nowrap shadow-md';
        document.body.appendChild(hoverTipEl);
    }

    if (!modalRootEl) {
        modalRootEl = document.createElement('div');
        modalRootEl.id = 'device-ui-root';
        modalRootEl.className =
            'fixed inset-0 z-30 hidden items-center justify-center p-4 pointer-events-none';
        document.body.appendChild(modalRootEl);
    }
}

function setCanvasCursor(cursorStyle) {
    if (world.renderer && world.renderer.domElement) {
        world.renderer.domElement.style.cursor = cursorStyle;
    }
}

function updateHoverVisual(target) {
    hoveredTarget = target;
    ensureUIElements();

    if (!target || !uiState.cursorMode || uiState.activeDeviceUI) {
        hoverTipEl.classList.add('hidden');
        setCanvasCursor('default');
        return;
    }

    setCanvasCursor('pointer');
    hoverTipEl.textContent = `Click: ${target.label}`;
    hoverTipEl.style.left = `${Math.min(window.innerWidth - 220, lastMouseX + 16)}px`;
    hoverTipEl.style.top = `${Math.max(12, lastMouseY - 14)}px`;
    hoverTipEl.classList.remove('hidden');
}

function performWorldRaycast() {
    if (!world.camera || !uiState.cursorMode || uiState.activeDeviceUI || uiState.isExteriorView) {
        return null;
    }

    const descriptors = [];
    const meshes = [];
    const meshToDesc = new Map();

    for (const provider of clickableProviders) {
        const list = provider();
        if (!list) continue;
        for (const item of list) {
            if (!item || !item.object3D) continue;
            descriptors.push(item);
            meshes.push(item.object3D);
            meshToDesc.set(item.object3D, item);
        }
    }

    if (!meshes.length) return null;

    raycaster.setFromCamera(mouseNDC, world.camera);
    const hits = raycaster.intersectObjects(meshes, false);
    for (const h of hits) {
        const desc = meshToDesc.get(h.object);
        if (!desc) continue;
        const maxDist = desc.maxDist != null ? desc.maxDist : 6.0;
        if (h.distance <= maxDist) {
            return desc;
        }
    }
    return null;
}

/**
 * Enter Free Mouse / Cursor Control Mode without displaying the "Enter Habitat" pause menu
 */
export function enterCursorMode(silent = false) {
    ensureUIElements();
    uiState.cursorMode = true;

    // Keep pause overlay hidden and hide first-person crosshair
    dom.overlay.style.display = 'none';
    dom.reticle.style.display = 'none';

    // Keep Mouse Control pill strictly below the Holodeck top-right module dropdown & toolbar!
    if (holodeck.active) {
        bannerEl.classList.remove('top-4');
        bannerEl.classList.add('top-16');
    } else {
        bannerEl.classList.remove('top-16');
        bannerEl.classList.add('top-4');
    }
    bannerEl.classList.remove('hidden');
    bannerEl.classList.add('flex');

    if (document.pointerLockElement) {
        try {
            document.exitPointerLock?.();
        } catch {
            // Ignore browser exit errors
        }
    }

    if (!silent) {
        showToast('Mouse Control Active — Click 3D panels • Press [Tab] for Camera');
    }
}

/**
 * Exit Cursor Mode, close any open device UI, and immediately return to Camera Control
 */
export function exitCursorMode() {
    ensureUIElements();
    if (activePanel) {
        closeDevicePanel(true);
    }

    uiState.cursorMode = false;
    hoveredTarget = null;

    bannerEl.classList.add('hidden');
    bannerEl.classList.remove('flex');
    hoverTipEl.classList.add('hidden');
    setCanvasCursor('default');

    // Keep the Enter Habitat screen suppressed during seamless Camera re-lock
    dom.overlay.style.display = 'none';

    if (world.renderer && world.renderer.domElement) {
        try {
            const res = world.renderer.domElement.requestPointerLock?.();
            if (res && typeof res.catch === 'function') {
                res.catch(() => {
                    showToast('Click viewport or press [Tab] to resume camera look');
                });
            }
        } catch {
            // Ignore synchronous pointer lock errors
        }
    }
}

/**
 * Toggle smoothly between Camera Control and Mouse Control ([Tab])
 */
export function toggleCursorMode() {
    if (dom.overlay && dom.overlay.style.display !== 'none') return;
    if (uiState.cursorMode) {
        exitCursorMode();
    } else {
        enterCursorMode();
    }
}

/**
 * Open a sleek glassmorphic Device UI modal inside Free Mouse Mode.
 * Any future interactable terminal/device can call this with its own `buildBody(container, api)`.
 */
export function openDevicePanel({ id, title, subtitle = '', widthClass = 'max-w-sm', buildBody, onUpdate, onClose }) {
    ensureUIElements();

    // Stop any held movement keys so the player doesn't drift while adjusting controls
    keys['KeyW'] = false;
    keys['KeyS'] = false;
    keys['KeyA'] = false;
    keys['KeyD'] = false;

    if (!uiState.cursorMode) {
        enterCursorMode(true);
    }

    if (activePanel) {
        closeDevicePanel(true);
    }

    uiState.activeDeviceUI = id;
    updateHoverVisual(null);

    const card = document.createElement('div');
    card.className =
        `hud-panel rounded-2xl p-5 w-full ${widthClass} max-h-[88vh] flex flex-col border border-sky-400/40 ` +
        'pointer-events-auto shadow-2xl text-slate-100';

    const header = document.createElement('div');
    header.className = 'flex items-start justify-between gap-3 pb-3 mb-3 border-b border-slate-700/70 shrink-0';
    header.innerHTML =
        '<div class="min-w-0">' +
        `<div class="text-sm font-bold tracking-wide text-sky-200 truncate">${title}</div>` +
        (subtitle ? `<div class="text-[11px] text-slate-400 mt-0.5 truncate">${subtitle}</div>` : '') +
        '</div>' +
        '<button type="button" data-close-panel class="w-7 h-7 rounded-lg bg-slate-800/80 ' +
        'hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center ' +
        'text-sm font-bold transition cursor-pointer shrink-0">&times;</button>';

    const body = document.createElement('div');
    body.className = 'space-y-4 flex-1 min-h-0 overflow-y-auto pr-0.5';

    const footer = document.createElement('div');
    footer.className = 'mt-4 pt-3 border-t border-slate-700/70 flex items-center justify-between gap-2 shrink-0';
    footer.innerHTML =
        '<button type="button" data-keep-cursor class="px-3 py-1.5 rounded-lg bg-slate-800/80 ' +
        'hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-600/60 ' +
        'transition cursor-pointer">Close UI</button>' +
        '<button type="button" data-return-cam class="px-3.5 py-1.5 rounded-lg bg-gradient-to-r ' +
        'from-sky-500 to-cyan-500 hover:from-sky-400 hover:to-cyan-400 text-xs font-bold ' +
        'text-white shadow-md shadow-sky-500/20 transition cursor-pointer">Back to Camera [Tab]</button>';

    card.appendChild(header);
    card.appendChild(body);
    card.appendChild(footer);

    modalRootEl.innerHTML = '';
    modalRootEl.appendChild(card);
    modalRootEl.classList.remove('hidden');
    modalRootEl.classList.add('flex');

    const panelApi = {
        close: () => closeDevicePanel(true),
        returnToCamera: () => exitCursorMode()
    };

    header.querySelector('[data-close-panel]').addEventListener('click', () => closeDevicePanel(true));
    footer.querySelector('[data-keep-cursor]').addEventListener('click', () => closeDevicePanel(true));
    footer.querySelector('[data-return-cam]').addEventListener('click', () => exitCursorMode());

    if (typeof buildBody === 'function') {
        buildBody(body, panelApi);
    }

    activePanel = { id, onUpdate: onUpdate || null, onClose: onClose || null };
    if (activePanel.onUpdate) activePanel.onUpdate();
}

/**
 * Close the currently open Device UI panel
 */
export function closeDevicePanel(keepCursor = true) {
    if (!activePanel) return;
    const prev = activePanel;
    activePanel = null;
    uiState.activeDeviceUI = null;

    if (modalRootEl) {
        modalRootEl.innerHTML = '';
        modalRootEl.classList.add('hidden');
        modalRootEl.classList.remove('flex');
    }

    if (typeof prev.onClose === 'function') {
        prev.onClose();
    }

    if (!keepCursor && uiState.cursorMode) {
        exitCursorMode();
    }
}

/**
 * Attach canvas mouse listeners for 3D clicking & hover detection in Cursor Mode
 */
export function initCursorMode() {
    if (initialized) return;
    initialized = true;
    ensureUIElements();

    window.addEventListener('mousemove', (e) => {
        if (!uiState.cursorMode) return;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
        mouseNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
        mouseNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;

        if (!uiState.activeDeviceUI) {
            const hit = performWorldRaycast();
            updateHoverVisual(hit);
        }
    });

    const canvas = world.renderer && world.renderer.domElement;
    if (canvas) {
        canvas.addEventListener('mousedown', (e) => {
            if (e.button !== 0) return;

            // Seamless fallback: if pointer lock was throttled after exiting Cursor Mode, click resumes camera
            if (!uiState.cursorMode && !uiState.isPointerLocked && dom.overlay.style.display === 'none') {
                canvas.requestPointerLock?.();
                return;
            }

            if (!uiState.cursorMode) return;

            // Clicking the 3D scene while a device panel is open closes the panel back to Cursor Mode
            if (uiState.activeDeviceUI) {
                closeDevicePanel(true);
                return;
            }

            lastMouseX = e.clientX;
            lastMouseY = e.clientY;
            mouseNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
            mouseNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;

            const hit = performWorldRaycast();
            if (hit && typeof hit.onClick === 'function') {
                hit.onClick();
            }
        });
    }
}

/**
 * Per-frame update for live Device UI telemetry and continuous 3D hover tracking
 */
export function updateCursorMode() {
    if (!uiState.cursorMode) return;

    if (activePanel && typeof activePanel.onUpdate === 'function') {
        activePanel.onUpdate();
    } else if (!uiState.activeDeviceUI) {
        const hit = performWorldRaycast();
        updateHoverVisual(hit);
    }
}