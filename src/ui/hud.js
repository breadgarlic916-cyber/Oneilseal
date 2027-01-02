/**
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
        hudModuleRow: byId('hud-module-row'),
        hudModule: byId('hud-module'),
        btnHudMenuOpen: byId('btn-hud-menu-open'),
        btnHudMenuClose: byId('btn-hud-menu-close'),
        hudQuickActions: byId('hud-quick-actions'),
        btnSwapCyl: byId('btn-swap-cyl'),
        btnSpeedToggle: byId('btn-speed-toggle'),
        btnViewMode: byId('btn-view-mode'),
        btnNight: byId('btn-night'),
        btnTime: byId('btn-time'),
        btnGotoDc: byId('btn-goto-dc'),
        btnBeacons: byId('btn-beacons'),
        btnModuleExplore: byId('btn-module-explore'),
        btnEditModule: byId('btn-edit-module'),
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
