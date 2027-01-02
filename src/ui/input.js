/**
 * Keyboard, pointer-lock mouse look (on-foot, hoverbike, semi cab/chase, maglev cab/chase),
 * wheel zoom, touch controls, weather audio unlock/mute, Home Sky-Beacon ([K]),
 * Personal Equipment & Aero Card ([P]), and 4-stage mirror time skip wiring.
 */

import { CONFIG, SPEED_MODES } from '../config.js';
import { DEV_CONFIG, applyDevModeUI } from '../devMode.js';
import { world, player, extCam, keys, uiState, bike, truck, maglev, forklift, yardDog, shuttleRide } from '../state.js';
import { dom, showToast } from './hud.js';
import { advanceMirrorPhase, cycleTimeSpeed } from '../world/cylinder.js';
import { initWeatherAudio, toggleWeatherMute } from '../world/weather.js';
import { boardMaglev, toggleMaglevCam } from '../vehicles/maglev.js';
import { toggleBike, handleBikeMountKey } from '../vehicles/hoverbike.js';
import { handleTruckKey, handleHitchKey, toggleTruckCam, gotoNearestDC } from '../vehicles/semi.js';
import {
    handleForkliftKey,
    toggleForkliftCam,
    handleForkliftAction,
    cycleForkliftOrder
} from '../vehicles/forklift.js';
import {
    handleYardDogKey,
    toggleYardDogCam,
    handleYardDogHitch,
    cycleYardDogOrder
} from '../vehicles/yardDog.js';
import {
    handleShuttleRideKey,
    toggleShuttleCam
} from '../world/shuttle/shuttleSystem.js';
import { toggleBeaconMode } from '../logistics/dispatch.js';
import { initHomeBeaconUI, toggleHomeBeacon } from '../world/homeBeacon.js';
import { initEquipmentUI, toggleEquipmentUI } from '../player/equipmentUI.js';
import { toggleModuleExplore } from '../world/architecture/moduleExplorer.js';
import { openModuleEditorUI } from '../world/architecture/moduleEditorUI.js';
import { interactInterior, unloadActiveInterior, toggleAutoInteriors } from '../world/interiors.js';
import { initCursorMode, toggleCursorMode, exitCursorMode, closeDevicePanel } from './cursorMode.js';
import { holodeck } from '../world/holodeck/holodeckState.js';
import { handleHolodeckInteractKey } from '../world/holodeck/holodeckEngine.js';

function shouldShowReticle() {
    if (!uiState.isPointerLocked || uiState.cursorMode || uiState.isExteriorView) return false;
    if (truck.active) return truck.cabView;
    if (forklift.active) return forklift.cabView;
    if (yardDog.active) return yardDog.cabView;
    if (shuttleRide.active) return !shuttleRide.chase;
    if (uiState.ride) return !maglev.chase;
    return true;
}

export function swapCylinder() {
    if (!DEV_CONFIG.allowInstantCylSwap) {
        showToast('Travel to the North or South End-Cap Shuttle Terminal to cross between cylinders');
        return;
    }
    if (truck.active || forklift.active || yardDog.active || shuttleRide.active) {
        showToast(
            forklift.active
                ? 'Exit the forklift (F) before switching cylinders'
                : yardDog.active
                    ? 'Exit the Yard Dog (F) before switching cylinders'
                    : shuttleRide.active
                        ? 'Already riding an Inter-Cylinder Shuttle!'
                        : 'Park the semi in the Home Lot (F) before switching cylinders'
        );
        return;
    }
    unloadActiveInterior();
    uiState.ride = null;
    player.h = bike.on ? Math.max(player.h, 0.9) : 0;
    player.vh = 0;
    player.onGround = true;
    player.cylinder = player.cylinder === 'A' ? 'B' : 'A';
    if (bike.on) bike.cyl = player.cylinder;
    const label = player.cylinder === 'A' ? 'Cyl A (CW)' : 'Cyl B (CCW)';
    dom.btnSwapCyl.querySelector('span').textContent =
        player.cylinder === 'A' ? 'Cross Cap to Cyl B' : 'Cross Cap to Cyl A';
    dom.hudCyl.textContent = label;
    showToast('Transferred across end-cap bridge to Cylinder ' + player.cylinder);
}

export function toggleViewMode() {
    if (!DEV_CONFIG.allowExteriorOrbit) return;
    uiState.isExteriorView = !uiState.isExteriorView;
    dom.btnViewMode.textContent = uiState.isExteriorView ? 'View: Exterior Orbit' : 'View: Inside (1.7m)';
    dom.reticle.style.display = shouldShowReticle() ? 'block' : 'none';
    showToast(uiState.isExteriorView ? 'Exterior Twin Cylinder Overview' : 'Inside Habitat (1.7m Eye Height)');
}

export function setupEvents() {
    initCursorMode();
    initHomeBeaconUI();
    initEquipmentUI();
    applyDevModeUI(dom);

    window.addEventListener('resize', () => {
        world.camera.aspect = window.innerWidth / window.innerHeight;
        world.camera.updateProjectionMatrix();
        world.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    window.addEventListener('keydown', (e) => {
        initWeatherAudio();

        // Prevent Spacebar (jump/brake) from EVER re-activating a previously clicked HUD button!
        const activeEl = document.activeElement;
        const isTypingField = activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.tagName === 'SELECT');
        if (e.code === 'Space' && !isTypingField) {
            e.preventDefault();
            if (activeEl && activeEl.tagName === 'BUTTON') activeEl.blur();
        }

        // [Tab] switches cleanly between Camera Control and Free Mouse Control without pause overlay
        if (e.code === 'Tab') {
            e.preventDefault();
            toggleCursorMode();
            return;
        }

        // [Esc] while in Mouse Mode closes any open device panel or returns to Camera Control
        if (e.code === 'Escape' && uiState.cursorMode) {
            e.preventDefault();
            if (uiState.activeDeviceUI) {
                closeDevicePanel(true);
            } else {
                exitCursorMode();
            }
            return;
        }

        // While inside the Sensory Pod Holodeck, only allow walking, jumping, [E] interact & [Tab]/[Esc] cursor!
        if (holodeck.active) {
            keys[e.code] = true;
            if (e.code === 'KeyE') {
                handleHolodeckInteractKey();
            }
            if (e.code === 'Space' && holodeck.player.onGround && !uiState.cursorMode) {
                holodeck.player.vy = CONFIG.JUMP_VELOCITY;
                holodeck.player.onGround = false;
            }
            return;
        }

        // [P] toggles the Personal Equipment & Aero Card panel smoothly (both open & close)
        if (e.code === 'KeyP') {
            if (!uiState.activeDeviceUI || uiState.activeDeviceUI === 'player_equipment') {
                e.preventDefault();
                toggleEquipmentUI();
                return;
            }
        }

        // While an interactive Device UI modal is open, prevent game hotkeys from firing accidentally
        if (uiState.activeDeviceUI) {
            return;
        }

        keys[e.code] = true;
        if (e.code === 'KeyV' && DEV_CONFIG.allowExteriorOrbit) toggleViewMode();
        if (e.code === 'KeyC') swapCylinder();
        if (e.code === 'KeyN' && DEV_CONFIG.allowTimeSkip) advanceMirrorPhase();
        if (e.code === 'KeyU') toggleWeatherMute();
        if (e.code === 'KeyI') toggleAutoInteriors();
        if (e.code === 'KeyK') toggleHomeBeacon();
        if (e.code === 'KeyE') {
            if (shuttleRide.active) {
                handleShuttleRideKey('KeyE');
            } else if (forklift.active) {
                handleForkliftAction();
            } else if (yardDog.active) {
                handleYardDogHitch();
            } else if (!interactInterior('KeyE')) {
                boardMaglev();
            }
        }
        if (e.code === 'KeyG') {
            if (forklift.active) cycleForkliftOrder();
            else if (yardDog.active) cycleYardDogOrder();
            else interactInterior('KeyG');
        }
        if (e.code === 'KeyQ' || e.code === 'KeyX') {
            if (!forklift.active && !shuttleRide.active) interactInterior(e.code);
        }
        if (e.code === 'KeyB') toggleBike();
        if (e.code === 'KeyF') {
            if (!shuttleRide.active && !handleBikeMountKey() && !handleForkliftKey() && !handleYardDogKey()) {
                handleTruckKey();
            }
        }
        if (e.code === 'KeyT') {
            if (shuttleRide.active) toggleShuttleCam();
            else if (forklift.active) toggleForkliftCam();
            else if (yardDog.active) toggleYardDogCam();
            else if (uiState.ride) toggleMaglevCam();
            else toggleTruckCam();
        }
        if (e.code === 'KeyH') {
            if (yardDog.active) handleYardDogHitch();
            else handleHitchKey();
        }
        if (e.code === 'KeyM') toggleBeaconMode();
        if (e.code === 'KeyL' && truck.active) {
            truck.gpsMode = truck.gpsMode === 'home' ? 'dispatch' : 'home';
            showToast(truck.gpsMode === 'home' ? 'GPS set to Semi Home Lot' : 'GPS restored to active dispatch');
        }
        if (e.code === 'KeyR') {
            if (truck.active) {
                truck.gpsMode = truck.gpsMode === 'ev' ? 'dispatch' : 'ev';
                showToast(truck.gpsMode === 'ev' ? 'GPS routed to nearest EV SuperStop' : 'GPS restored to active dispatch');
            } else if (!forklift.active) {
                interactInterior('KeyR');
            }
        }
        if (
            e.code === 'Space' &&
            player.onGround &&
            !uiState.isExteriorView &&
            !bike.on &&
            !truck.active &&
            !forklift.active &&
            !yardDog.active &&
            !shuttleRide.active &&
            !uiState.ride
        ) {
            player.vh = CONFIG.JUMP_VELOCITY;
            player.onGround = false;
        }
    });

    window.addEventListener('keyup', (e) => {
        keys[e.code] = false;
    });

    let pointerLockAt = 0;
    let lastMoveTime = 0;
    let lastMoveDx = 0;
    let lastMoveDy = 0;

    document.addEventListener('pointerlockchange', () => {
        uiState.isPointerLocked = document.pointerLockElement === world.renderer.domElement;
        if (uiState.isPointerLocked) {
            pointerLockAt = performance.now();
            lastMoveTime = 0;
            lastMoveDx = 0;
            lastMoveDy = 0;
        }
        // Never cover an active Holodeck course with "Enter Habitat" — keep Exit Course clickable!
        if (holodeck.active && !uiState.isPointerLocked) {
            dom.overlay.style.display = 'none';
            dom.reticle.style.display = 'none';
            return;
        }
        // Only show "Enter Habitat" pause overlay when NOT intentionally in Free Mouse / Cursor Mode
        dom.overlay.style.display = (uiState.isPointerLocked || uiState.cursorMode) ? 'none' : 'flex';
        dom.reticle.style.display = shouldShowReticle() ? 'block' : 'none';
    });

    document.addEventListener('mousemove', (e) => {
        if (!uiState.isPointerLocked || uiState.cursorMode) return;
        const rawDx = e.movementX;
        const rawDy = e.movementY;
        if (!Number.isFinite(rawDx) || !Number.isFinite(rawDy)) return;

        // Guard against Chromium/Windows Pointer Lock synthetic cursor-recenter warp spikes
        // (which emit a single huge bogus movementX/Y jump that snaps yaw 90°-180° left/right!)
        const now = performance.now();
        if (now - pointerLockAt < 70 && (Math.abs(rawDx) > 45 || Math.abs(rawDy) > 45)) return;
        if (Math.abs(rawDx) > 220 || Math.abs(rawDy) > 220) return;
        const idleGap = lastMoveTime === 0 || (now - lastMoveTime) > 100;
        if (Math.abs(rawDx) > 105 && (idleGap || Math.abs(lastMoveDx) < 16)) return;
        if (Math.abs(rawDy) > 105 && (idleGap || Math.abs(lastMoveDy) < 16)) return;

        const dx = Math.max(-140, Math.min(140, rawDx));
        const dy = Math.max(-140, Math.min(140, rawDy));
        lastMoveDx = dx;
        lastMoveDy = dy;
        lastMoveTime = now;

        const sensitivity = 0.0022;

        if (holodeck.active) {
            holodeck.player.yaw += dx * sensitivity;
            holodeck.player.pitch = Math.max(
                -Math.PI / 2 + 0.05,
                Math.min(Math.PI / 2 - 0.05, holodeck.player.pitch - dy * sensitivity)
            );
            return;
        }

        if (uiState.isExteriorView) {
            extCam.angleX -= dx * sensitivity * 1.4;
            extCam.angleY = Math.max(-1.2, Math.min(1.2, extCam.angleY + dy * sensitivity * 1.4));
        } else if (truck.active) {
            truck.camYaw += dx * sensitivity;
            if (truck.cabView) {
                truck.cabPitch = Math.max(-0.45, Math.min(0.85, truck.cabPitch - dy * sensitivity));
            } else {
                truck.chasePitch = Math.max(0.05, Math.min(1.12, truck.chasePitch + dy * sensitivity));
            }
        } else if (forklift.active) {
            forklift.camYaw += dx * sensitivity;
            if (forklift.cabView) {
                forklift.cabPitch = Math.max(-0.55, Math.min(0.85, forklift.cabPitch - dy * sensitivity));
            } else {
                forklift.chasePitch = Math.max(0.08, Math.min(1.15, forklift.chasePitch + dy * sensitivity));
            }
        } else if (yardDog.active) {
            yardDog.camYaw += dx * sensitivity;
            if (yardDog.cabView) {
                yardDog.cabPitch = Math.max(-0.45, Math.min(0.85, yardDog.cabPitch - dy * sensitivity));
            } else {
                yardDog.chasePitch = Math.max(0.06, Math.min(1.12, yardDog.chasePitch + dy * sensitivity));
            }
        } else if (shuttleRide.active) {
            shuttleRide.camYaw += dx * sensitivity;
            if (!shuttleRide.chase) {
                shuttleRide.cabPitch = Math.max(-0.45, Math.min(0.85, shuttleRide.cabPitch - dy * sensitivity));
            } else {
                shuttleRide.chasePitch = Math.max(-0.45, Math.min(1.05, shuttleRide.chasePitch + dy * sensitivity));
            }
        } else if (uiState.ride) {
            maglev.camYaw += dx * sensitivity;
            if (!maglev.chase) {
                maglev.cabPitch = Math.max(-0.45, Math.min(0.85, maglev.cabPitch - dy * sensitivity));
            } else {
                maglev.chasePitch = Math.max(0.05, Math.min(1.12, maglev.chasePitch + dy * sensitivity));
            }
        } else {
            player.yaw -= dx * sensitivity;
            player.pitch = Math.max(
                -Math.PI / 2 + 0.05,
                Math.min(Math.PI / 2 - 0.05, player.pitch - dy * sensitivity)
            );
        }
    });

    window.addEventListener('wheel', (e) => {
        if (uiState.isExteriorView) {
            extCam.distance = Math.max(9000, Math.min(210000, extCam.distance + e.deltaY * 36));
        }
    });

    // Immediately release focus from any clicked HUD/UI button so Spacebar or Enter NEVER re-triggers it
    document.addEventListener('click', (e) => {
        const btn = e.target && e.target.closest ? e.target.closest('button') : null;
        if (btn) queueMicrotask(() => btn.blur());
    }, true);

    // Top-Right Collapsible Menu: open via top-right button, close via bottom button (left-click)
    if (dom.btnHudMenuOpen && dom.btnHudMenuClose && dom.hudQuickActions) {
        dom.btnHudMenuOpen.addEventListener('click', (e) => {
            if (e.button !== 0) return;
            dom.hudQuickActions.classList.remove('hidden');
            dom.hudQuickActions.classList.add('flex');
            dom.btnHudMenuOpen.classList.add('hidden');
        });
        dom.btnHudMenuClose.addEventListener('click', (e) => {
            if (e.button !== 0) return;
            dom.hudQuickActions.classList.add('hidden');
            dom.hudQuickActions.classList.remove('flex');
            dom.btnHudMenuOpen.classList.remove('hidden');
        });
    }

    dom.btnEnter.addEventListener('click', () => {
        initWeatherAudio();
        if (uiState.activeDeviceUI) closeDevicePanel(true);
        uiState.cursorMode = false;
        world.renderer.domElement.requestPointerLock?.();
        dom.overlay.style.display = 'none';
        dom.reticle.style.display = shouldShowReticle() ? 'block' : 'none';
    });

    dom.btnSwapCyl.addEventListener('click', swapCylinder);
    dom.btnSpeedToggle.addEventListener('click', () => {
        if (!DEV_CONFIG.allowSpeedCheat) return;
        uiState.speedModeIndex = (uiState.speedModeIndex + 1) % SPEED_MODES.length;
        const mode = SPEED_MODES[uiState.speedModeIndex];
        dom.btnSpeedToggle.textContent = 'Mode: ' + mode.name;
        dom.hudSpeed.textContent = mode.speed + ' m/s';
        showToast('Movement speed: ' + mode.name);
    });
    dom.btnViewMode.addEventListener('click', toggleViewMode);
    dom.btnNight.addEventListener('click', () => {
        if (!DEV_CONFIG.allowTimeSkip) return;
        initWeatherAudio();
        advanceMirrorPhase();
    });
    dom.btnTime.addEventListener('click', () => {
        if (!DEV_CONFIG.allowTimeSkip) return;
        cycleTimeSpeed();
    });
    dom.btnGotoDc.addEventListener('click', () => {
        if (!DEV_CONFIG.allowGotoDC) return;
        gotoNearestDC(toggleViewMode);
    });
    dom.btnBeacons.addEventListener('click', toggleBeaconMode);
    if (dom.btnModuleExplore) {
        dom.btnModuleExplore.addEventListener('click', (e) => {
            if (e.button !== 0) return;
            toggleModuleExplore();
        });
    }
    if (dom.btnEditModule) {
        dom.btnEditModule.addEventListener('click', (e) => {
            if (e.button !== 0) return;
            openModuleEditorUI();
        });
    }

    document.querySelectorAll('.touch-btn[data-key]').forEach(btn => {
        const code = btn.getAttribute('data-key');
        btn.addEventListener('touchstart', (e) => { e.preventDefault(); initWeatherAudio(); keys[code] = true; });
        btn.addEventListener('touchend', (e) => { e.preventDefault(); keys[code] = false; });
    });
    dom.touchJump.addEventListener('touchstart', (e) => {
        e.preventDefault();
        initWeatherAudio();
        if (
            player.onGround &&
            !uiState.isExteriorView &&
            !bike.on &&
            !truck.active &&
            !uiState.ride
        ) {
            player.vh = CONFIG.JUMP_VELOCITY;
            player.onGround = false;
        }
    });
}