/**
 * World-space starter hoverbike (30 mph top speed) with independent A/D steering,
 * turn banking, level horizon under free-look, and 3D rooftop/ceiling collision support.
 */

import * as THREE from 'three';
import { CONFIG, SPEED_MODES } from '../config.js';
import { player, keys, bike, truck, forklift, yardDog, uiState, activeCylGroup } from '../state.js';
import { groundAt } from '../math.js';
import { positionOnCylinder } from '../world/assets.js';
import { cityBlocked, getSupportHeight, getCeilingHeight } from '../world/streaming.js';
import { dom, showToast } from '../ui/hud.js';

// Grounded starter hoverbike top speed: 30 mph (13.4112 m/s)
const BIKE_MAX_SPEED = 30 / 2.23694;
const BIKE_MAX_REV = -6.0;
const BIKE_CLIMB_SPEED = 11.0;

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
    if (uiState.ride || uiState.isExteriorView || truck.active || forklift.active || yardDog.active) return;
    if (bike.on) {
        const gAt = groundAt(player.theta, player.z);
        const baseG = Math.max(gAt, -0.5);
        const supH = getSupportHeight(player.theta, player.z, baseG + player.h, 0.6);
        if (gAt < -0.9 && supH < -0.5) {
            showToast('Cannot dismount over water');
            return;
        }
        bike.on = false;
        if (bike.mesh) bike.mesh.visible = false;
        player.onGround = false;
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
    showToast('Hover bike active (30 mph): W/S speed, A/D steer, Space/Shift altitude');
}

export function updateBike(dt, fw, rt) {
    attachBikeToActiveCyl();
    const speedRatio = Math.min(1, Math.abs(bike.speed) / BIKE_MAX_SPEED);
    const turnRate = 1.85 * (1 - 0.30 * speedRatio);
    if (rt) {
        bike.head += rt * turnRate * dt;
        player.yaw -= rt * turnRate * dt;
    }

    // Smooth, nimble city-cruising acceleration up to 30 mph
    if (fw > 0) {
        bike.speed += 9.5 * dt;
    } else if (fw < 0) {
        const brake = bike.speed > 0.3 ? 16.5 : 7.0;
        bike.speed -= brake * dt;
    } else {
        const drag = 4.6 * dt;
        if (Math.abs(bike.speed) <= drag) bike.speed = 0;
        else bike.speed -= Math.sign(bike.speed) * drag;
    }
    bike.speed = Math.max(BIKE_MAX_REV, Math.min(BIKE_MAX_SPEED, bike.speed));

    const gAtPre = Math.max(groundAt(player.theta, player.z), -0.5);
    const curElev = gAtPre + player.h;

    // Smooth altitude climb/descend in true absolute elevation so hovering stays rock-steady
    const upInput = (keys['Space'] ? 1 : 0) - (keys['ShiftLeft'] || keys['ShiftRight'] ? 1 : 0);
    bike.vy += (upInput * BIKE_CLIMB_SPEED - bike.vy) * Math.min(1, 5.5 * dt);

    const supH = getSupportHeight(player.theta, player.z, curElev, 0.85);
    const minElev = Math.max(gAtPre + 0.85, supH + 0.85);
    const ceilH = getCeilingHeight(player.theta, player.z, curElev, 0.85);
    const maxElev = ceilH < 1e8 ? Math.min(180, Math.max(minElev, ceilH - 1.75)) : 180;

    let absElev = curElev + bike.vy * dt;
    if (absElev < minElev) {
        absElev = minElev;
        if (bike.vy < 0) bike.vy = 0;
    } else if (absElev > maxElev) {
        absElev = maxElev;
        if (bike.vy > 0) bike.vy = 0;
    }

    // Sync player.h before horizontal collision check so cityBlocked tests at exact altitude
    player.h = Math.max(0.85, absElev - gAtPre);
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

    // Preserve constant absolute flight altitude across terrain changes; only lift if ground rises within 0.85 m
    const gAt = Math.max(groundAt(player.theta, player.z), -0.5);
    const newSup = getSupportHeight(player.theta, player.z, absElev, 0.85);
    const newMinElev = Math.max(gAt + 0.85, newSup + 0.85);
    if (absElev < newMinElev) absElev = newMinElev;

    const newCeil = getCeilingHeight(player.theta, player.z, absElev, 0.85);
    if (newCeil < 1e8 && absElev > newCeil - 1.75) {
        absElev = Math.max(newMinElev, newCeil - 1.75);
    }
    player.h = Math.max(0.85, absElev - gAt);

    positionOnCylinder(bike.mesh, player.theta, player.z, gAt + player.h, bike.head);
    const targetBank = rt * 0.26 * speedRatio;
    bike.bank += (targetBank - bike.bank) * Math.min(1, 7 * dt);
    bike.mesh.userData.inner.rotation.x = bike.bank;
    bike.mesh.userData.inner.rotation.z = Math.max(-0.14, Math.min(0.14, bike.vy * 0.012));

    dom.hudSpeed.textContent = (Math.abs(bike.speed) * 2.23694).toFixed(0) + ' mph / ' + player.h.toFixed(0) + ' m';
}