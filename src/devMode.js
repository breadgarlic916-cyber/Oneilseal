/**
 * File: src/devMode.js
 * Consolidated Developer Mode Configuration & Single Master Switch
 *
 * Flip `DEV_MODE` from `true` to `false` to cleanly strip out all developer shortcuts:
 *  - DEV_MODE = true  -> Starts with Meridian Grand — The Monarch, 1,000,000 Aero,
 *                        [C] instant cylinder swap, [V] exterior orbit, [N] mirror skip,
 *                        speed cheat modes, clock speed multiplier, and Goto DC warp.
 *  - DEV_MODE = false -> Starts with Viceroy — The Hobbyist, 2,500 Aero, dev HUD buttons
 *                        hidden, and cylinder travel requires End-Cap Inter-Cylinder Shuttles.
 */

export const DEV_MODE = true;

export const DEV_CONFIG = {
    enabled: DEV_MODE,
    startingHoverbike: DEV_MODE ? 'meridian_monarch' : 'viceroy_hobbyist',
    startingAero: DEV_MODE ? 1000000 : 2500,
    spawnAtCityHall: DEV_MODE,
    allowInstantCylSwap: DEV_MODE,
    allowExteriorOrbit: DEV_MODE,
    allowSpeedCheat: DEV_MODE,
    allowTimeSkip: DEV_MODE,
    allowGotoDC: DEV_MODE
};

/**
 * Show or hide developer-only HUD buttons on boot based on `DEV_MODE`.
 */
export function applyDevModeUI(dom) {
    if (!dom) return;

    const toggleEl = (el, allowed) => {
        if (!el) return;
        el.style.display = allowed ? '' : 'none';
    };

    toggleEl(dom.btnSwapCyl, DEV_CONFIG.allowInstantCylSwap);
    toggleEl(dom.btnViewMode, DEV_CONFIG.allowExteriorOrbit);
    toggleEl(dom.btnSpeedToggle, DEV_CONFIG.allowSpeedCheat);
    toggleEl(dom.btnNight, DEV_CONFIG.allowTimeSkip);
    toggleEl(dom.btnGotoDc, DEV_CONFIG.allowGotoDC);

    // Clock stays visible in BOTH normal & dev modes, while changing time speed is strictly DEV_MODE only!
    if (dom.btnTime) {
        dom.btnTime.style.display = '';
        dom.btnTime.disabled = !DEV_CONFIG.allowTimeSkip;
        dom.btnTime.classList.toggle('cursor-pointer', DEV_CONFIG.allowTimeSkip);
        dom.btnTime.classList.toggle('hover:bg-slate-600/40', DEV_CONFIG.allowTimeSkip);
        dom.btnTime.classList.toggle('active:scale-95', DEV_CONFIG.allowTimeSkip);
        dom.btnTime.classList.toggle('cursor-default', !DEV_CONFIG.allowTimeSkip);
        dom.btnTime.classList.toggle('pointer-events-none', !DEV_CONFIG.allowTimeSkip);
    }

    // Subtle DEV badge in top-right HUD when DEV_MODE is active
    let badge = document.getElementById('dev-mode-badge');
    if (DEV_MODE) {
        if (!badge && dom.hudCyl && dom.hudCyl.parentElement) {
            badge = document.createElement('span');
            badge.id = 'dev-mode-badge';
            badge.className =
                'ml-1.5 px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wider ' +
                'bg-amber-500/20 text-amber-300 border border-amber-400/45';
            badge.textContent = 'DEV';
            dom.hudCyl.parentElement.appendChild(badge);
        }
    } else if (badge) {
        badge.remove();
    }
}