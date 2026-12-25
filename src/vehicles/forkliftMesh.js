/**
 * Electric Counterbalance Forklift — 3D Mesh, Pulsing Target Beacon & Operator HUD
 *
 * Extracted from `forklift.js` so vehicle geometry & UI markup stay cleanly
 * separated from forklift driving physics and warehouse pallet work orders.
 */

import * as THREE from 'three';

export const FORK_MIN_Y = 0.08;
export const FORK_MAX_Y = 3.15;

/**
 * Create a detailed 3D Electric Counterbalance Forklift mesh.
 * Local +X = forward (mast & forks), +Y = up, +Z = right.
 */
export function createForkliftMesh() {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.42, metalness: 0.22 });
    const counterMat = new THREE.MeshStandardMaterial({ color: '#ca8a04', roughness: 0.5, metalness: 0.25 });
    const darkMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.6, metalness: 0.5 });
    const mastMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.45, metalness: 0.65 });
    const steelMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.35, metalness: 0.78 });
    const tireMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.92 });
    const seatMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.85 });
    const headMat = new THREE.MeshBasicMaterial({ color: '#fef9c3' });
    const amberMat = new THREE.MeshBasicMaterial({ color: '#fbbf24' });

    const mk = (parent, geo, mat, x, y, z) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        parent.add(m);
        return m;
    };

    // Main chassis, rounded rear counterweight & tow pin
    mk(g, new THREE.BoxGeometry(2.05, 0.68, 1.24), bodyMat, -0.15, 0.64, 0);
    mk(g, new THREE.BoxGeometry(0.62, 0.84, 1.22), counterMat, -1.12, 0.72, 0);
    mk(g, new THREE.BoxGeometry(0.18, 0.42, 0.16), darkMat, -1.44, 0.58, 0);

    // Open Operator Cabin: seat, dashboard & working steering wheel
    mk(g, new THREE.BoxGeometry(0.56, 0.14, 0.52), seatMat, -0.35, 1.06, 0);
    mk(g, new THREE.BoxGeometry(0.12, 0.54, 0.50), seatMat, -0.58, 1.34, 0);
    mk(g, new THREE.BoxGeometry(0.45, 0.62, 0.95), darkMat, 0.52, 1.16, 0);

    const steerGrp = new THREE.Group();
    steerGrp.position.set(0.32, 1.48, 0);
    steerGrp.rotation.y = Math.PI * 0.5;
    steerGrp.rotation.x = -0.45;
    steerGrp.add(
        new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.022, 8, 18), darkMat),
        new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.03), steelMat)
    );
    g.add(steerGrp);

    // 4-Post Overhead ROPS Safety Cage + Flashing Amber Strobe + LED Work Lights
    for (const [px, pz] of [[0.62, -0.54], [0.62, 0.54], [-0.78, -0.54], [-0.78, 0.54]]) {
        mk(g, new THREE.BoxGeometry(0.08, 1.38, 0.08), darkMat, px, 1.66, pz);
    }
    mk(g, new THREE.BoxGeometry(1.52, 0.08, 1.18), darkMat, -0.08, 2.34, 0);
    const strobe = mk(g, new THREE.CylinderGeometry(0.08, 0.10, 0.16, 10), amberMat, -0.58, 2.46, 0);
    mk(g, new THREE.BoxGeometry(0.10, 0.12, 0.16), headMat, 0.68, 2.18, -0.44);
    mk(g, new THREE.BoxGeometry(0.10, 0.12, 0.16), headMat, 0.68, 2.18, 0.44);

    // 4 Solid-Rubber Industrial Tires
    const frontTireGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14);
    frontTireGeo.rotateX(Math.PI / 2);
    const rearTireGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.20, 12);
    rearTireGeo.rotateX(Math.PI / 2);
    for (const wz of [-0.60, 0.60]) {
        mk(g, frontTireGeo, tireMat, 0.66, 0.34, wz);
        mk(g, rearTireGeo, tireMat, -0.96, 0.26, wz * 0.90);
    }

    // Fixed Outer Mast Rails
    for (const mz of [-0.36, 0.36]) {
        mk(g, new THREE.BoxGeometry(0.14, 2.45, 0.10), mastMat, 0.98, 1.38, mz);
    }
    mk(g, new THREE.BoxGeometry(0.12, 0.12, 0.82), mastMat, 0.98, 2.55, 0);
    mk(g, new THREE.CylinderGeometry(0.06, 0.06, 2.1, 10), steelMat, 0.94, 1.25, 0);

    // Telescoping Inner Mast Stage
    const innerMast = new THREE.Group();
    for (const mz of [-0.26, 0.26]) {
        mk(innerMast, new THREE.BoxGeometry(0.10, 2.15, 0.08), steelMat, 1.04, 1.22, mz);
    }
    mk(innerMast, new THREE.BoxGeometry(0.10, 0.10, 0.60), steelMat, 1.04, 2.28, 0);
    g.add(innerMast);

    // Hydraulic Fork Carriage + Twin Steel Tines + Carried Pallet Anchor
    const carriage = new THREE.Group();
    carriage.position.set(1.08, FORK_MIN_Y, 0);
    mk(carriage, new THREE.BoxGeometry(0.08, 0.68, 0.96), mastMat, 0.04, 0.34, 0);
    mk(carriage, new THREE.BoxGeometry(0.08, 0.10, 0.96), darkMat, 0.04, 0.06, 0);
    for (const fz of [-0.30, 0.30]) {
        mk(carriage, new THREE.BoxGeometry(1.24, 0.055, 0.13), steelMat, 0.66, 0.028, fz);
    }
    const palletHolder = new THREE.Group();
    palletHolder.position.set(0.68, 0.055, 0);
    carriage.add(palletHolder);
    g.add(carriage);

    g.userData = { steerGrp, strobe, innerMast, carriage, palletHolder };
    return g;
}

/**
 * Create the pulsing 3D warehouse pickup/dropoff target beacon ring.
 */
export function createForkliftTargetMarker() {
    const g = new THREE.Group();
    const ringGeo = new THREE.RingGeometry(0.95, 1.32, 24);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.08;

    const beamGeo = new THREE.CylinderGeometry(0.18, 0.55, 3.6, 12, 1, true);
    beamGeo.translate(0, 1.8, 0);
    const beamMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false
    });
    const beam = new THREE.Mesh(beamGeo, beamMat);

    const arrowGeo = new THREE.ConeGeometry(0.42, 0.82, 4);
    arrowGeo.rotateX(Math.PI);
    const arrowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const arrow = new THREE.Mesh(arrowGeo, arrowMat);
    arrow.position.y = 2.6;

    g.add(ring, beam, arrow);
    g.userData = { ringMat, beamMat, arrowMat, arrow };
    return g;
}

/**
 * Create the glassmorphic Forklift Operator HUD overlay element.
 */
export function createForkliftHud() {
    const el = document.createElement('div');
    el.id = 'forklift-hud';
    el.className =
        'fixed bottom-5 left-1/2 -translate-x-1/2 z-20 hidden w-[92vw] max-w-xl pointer-events-none';
    el.innerHTML = `
        <div class="hud-panel rounded-2xl p-3 sm:p-4 border border-amber-400/35">
            <div class="flex items-center justify-between gap-2 mb-1.5">
                <div class="flex items-center gap-2 min-w-0">
                    <span class="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0 animate-pulse"></span>
                    <span id="fl-title" class="text-xs font-bold uppercase tracking-wider text-amber-300 truncate">Electric Forklift Operations</span>
                </div>
                <span id="fl-pay" class="mono text-xs font-bold text-emerald-300 shrink-0">+0 Aero</span>
            </div>
            <div class="flex items-center justify-between gap-3 bg-slate-900/75 rounded-xl px-3 py-2 mb-2">
                <div class="min-w-0">
                    <div id="fl-step" class="text-xs sm:text-sm font-semibold text-white truncate">Awaiting warehouse order...</div>
                    <div id="fl-sub" class="text-[11px] text-slate-400 truncate">Drive into an open dock or staging bay</div>
                </div>
                <div class="text-right mono shrink-0">
                    <div id="fl-dir" class="text-sm font-bold text-sky-300">▲ 0 m</div>
                    <div id="fl-cargo" class="text-[10px] uppercase text-slate-300">Empty Forks</div>
                </div>
            </div>
            <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] mono">
                <div class="flex items-center gap-3">
                    <span class="text-slate-300">SPD: <b id="fl-spd" class="text-white">0 mph</b></span>
                    <div class="flex items-center gap-1.5">
                        <span class="text-amber-300">MAST:</span>
                        <div class="w-20 h-2 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
                            <div id="fl-mast-bar" class="h-full bg-amber-400 transition-all duration-75" style="width: 0%"></div>
                        </div>
                        <span id="fl-mast" class="text-amber-200">0.1 m</span>
                    </div>
                </div>
                <div class="text-[10px] text-slate-400">
                    <span class="text-amber-300">[R/Q]</span> Forks &bull;
                    <span class="text-amber-300">[E]</span> Grab/Drop &bull;
                    <span class="text-amber-300">[T]</span> Cam &bull;
                    <span class="text-amber-300">[G]</span> Next Order &bull;
                    <span class="text-amber-300">[F]</span> Exit
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(el);
    return el;
}