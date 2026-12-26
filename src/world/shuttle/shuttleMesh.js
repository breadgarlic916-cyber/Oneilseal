/**
 * File: src/world/shuttle/shuttleMesh.js
 * Inter-Cylinder Mag-Clasp Transfer Shuttle 3D Mesh & End-Cap Station Exterior Shell
 *
 * Non-rocket pressurized rail/arm transfer shuttle:
 *  - Bi-directional aerodynamic armored railcar (local +X = forward travel axis, +Y = up, +Z = right)
 *  - Magnetic arm-grapple bogies on the underside/flanks for latching onto the connecting bridge truss
 *  - Panoramic passenger observation cabin (with separable `cabExterior` & open `cabInterior` for 1st-person view)
 *  - Dedicated pressurized Rear Cargo Hold bay (`cargoGroup`) displaying live 3D loaded crates
 */

import * as THREE from 'three';
import { CONFIG } from '../../config.js';

/**
 * Create a pressurized Inter-Cylinder Mag-Clasp Transfer Shuttle mesh (18 m long × 4.4 m wide × 3.8 m tall).
 * Local +X = forward, +Y = up, +Z = right.
 */
export function createInterCylinderShuttleMesh(accentHex = '#38bdf8') {
    const root = new THREE.Group();
    root.name = 'InterCylinderShuttle';

    const hullMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.30, metalness: 0.38 });
    const armorMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.48, metalness: 0.62 });
    const darkMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.55, metalness: 0.55 });
    const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.35, metalness: 0.30 });
    const glassMat = new THREE.MeshStandardMaterial({ color: '#0c1b2e', roughness: 0.12, metalness: 0.85 });
    const clearGlassMat = new THREE.MeshStandardMaterial({
        color: '#bae6fd',
        transparent: true,
        opacity: 0.16,
        roughness: 0.08,
        metalness: 0.12,
        side: THREE.DoubleSide,
        depthWrite: false
    });
    const cyanGlow = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
    const amberGlow = new THREE.MeshBasicMaterial({ color: '#fbbf24' });
    const cabinLight = new THREE.MeshBasicMaterial({ color: '#e0f2fe' });
    const headLamp = new THREE.MeshBasicMaterial({ color: '#fef9c3' });

    const mk = (parent, geo, mat, x, y, z) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        parent.add(m);
        return m;
    };

    // 1. Lower Magnetic Arm-Clasp Chassis & Dual Side Bogie Clamps (latches onto the 60 km bridge rail!)
    mk(root, new THREE.BoxGeometry(17.6, 0.72, 4.10), darkMat, 0, 0.42, 0);
    for (const bx of [-5.6, 0, 5.6]) {
        mk(root, new THREE.BoxGeometry(2.6, 0.42, 4.55), armorMat, bx, 0.24, 0);
        mk(root, new THREE.BoxGeometry(2.2, 0.12, 4.66), cyanGlow, bx, 0.18, 0);
    }

    // 2. Pressurized Rear Cargo Hold Section (x: -8.6 .. -1.6) with Top Ribbing & Side Cargo Door Frames
    mk(root, new THREE.BoxGeometry(7.0, 2.85, 4.28), armorMat, -5.1, 2.18, 0);
    mk(root, new THREE.BoxGeometry(6.6, 0.28, 3.85), darkMat, -5.1, 3.72, 0);
    mk(root, new THREE.BoxGeometry(7.08, 0.22, 4.34), accentMat, -5.1, 1.05, 0);
    for (const sz of [-2.16, 2.16]) {
        mk(root, new THREE.BoxGeometry(4.2, 2.15, 0.10), darkMat, -5.1, 1.92, sz);
        mk(root, new THREE.BoxGeometry(4.0, 0.14, 0.14), amberGlow, -5.1, 3.12, sz);
    }
    // Rear Magnetic Coupler Ring & Status Lamps
    mk(root, new THREE.CylinderGeometry(1.15, 1.25, 0.45, 16), darkMat, -8.82, 2.05, 0)
        .rotation.z = Math.PI * 0.5;
    mk(root, new THREE.TorusGeometry(1.05, 0.09, 8, 20), amberGlow, -9.02, 2.05, 0)
        .rotation.y = Math.PI * 0.5;

    // 3. Forward Passenger Observation Cabin (separable Exterior Shell vs Open 1st-Person Interior)
    const cabExterior = new THREE.Group();
    const cabInterior = new THREE.Group();
    root.add(cabExterior, cabInterior);

    // Exterior Hull (shown when walking around station or in 3rd-person Chase / Exterior Orbit View)
    mk(cabExterior, new THREE.BoxGeometry(9.6, 2.85, 4.28), hullMat, 3.2, 2.18, 0);
    mk(cabExterior, new THREE.BoxGeometry(9.2, 0.34, 3.65), armorMat, 3.1, 3.74, 0);
    mk(cabExterior, new THREE.BoxGeometry(9.66, 0.24, 4.34), accentMat, 3.2, 1.05, 0);
    // Tapered nose fairing & front magnetic bridge coupler ring
    mk(cabExterior, new THREE.BoxGeometry(1.4, 2.35, 3.85), hullMat, 8.45, 1.98, 0);
    mk(cabExterior, new THREE.CylinderGeometry(1.05, 1.18, 0.42, 16), darkMat, 9.25, 1.95, 0)
        .rotation.z = Math.PI * 0.5;
    mk(cabExterior, new THREE.TorusGeometry(0.95, 0.08, 8, 20), cyanGlow, 9.44, 1.95, 0)
        .rotation.y = Math.PI * 0.5;

    // Panoramic Side & Front Observation Windows on Exterior Shell
    for (let wx = -0.2; wx <= 6.8; wx += 2.2) {
        mk(cabExterior, new THREE.BoxGeometry(1.75, 1.22, 4.34), glassMat, wx, 2.38, 0);
        mk(cabExterior, new THREE.BoxGeometry(1.55, 0.16, 4.36), cabinLight, wx, 2.94, 0);
    }
    mk(cabExterior, new THREE.BoxGeometry(0.18, 1.05, 2.75), glassMat, 9.12, 2.35, 0);
    mk(cabExterior, new THREE.BoxGeometry(0.16, 0.24, 0.58), headLamp, 9.16, 1.22, -1.25);
    mk(cabExterior, new THREE.BoxGeometry(0.16, 0.24, 0.58), headLamp, 9.16, 1.22, 1.25);

    // Open 1st-Person Panoramic Passenger Cabin Interior (shown ONLY in 1st-Person Shuttle View!)
    mk(cabInterior, new THREE.BoxGeometry(9.4, 0.18, 4.10), darkMat, 3.2, 0.85, 0);
    mk(cabInterior, new THREE.BoxGeometry(9.2, 0.16, 4.05), armorMat, 3.2, 3.55, 0);
    mk(cabInterior, new THREE.BoxGeometry(9.4, 0.85, 0.16), hullMat, 3.2, 1.32, -2.02);
    mk(cabInterior, new THREE.BoxGeometry(9.4, 0.85, 0.16), hullMat, 3.2, 1.32, 2.02);
    // Low panoramic dash & glowing transit telemetry screens
    mk(cabInterior, new THREE.BoxGeometry(1.2, 0.72, 3.65), darkMat, 8.2, 1.28, 0);
    mk(cabInterior, new THREE.BoxGeometry(0.08, 0.28, 0.92), cyanGlow, 7.62, 1.64, 0);
    mk(cabInterior, new THREE.BoxGeometry(0.08, 0.22, 0.65), amberGlow, 7.66, 1.62, -1.05);
    mk(cabInterior, new THREE.BoxGeometry(0.08, 0.22, 0.65), cyanGlow, 7.66, 1.62, 1.05);
    // Slim vertical structural mullions & crystal-clear panoramic viewing glass
    for (const px of [-1.2, 1.8, 4.8, 7.8]) {
        for (const pz of [-2.02, 2.02]) {
            mk(cabInterior, new THREE.BoxGeometry(0.14, 1.85, 0.14), armorMat, px, 2.62, pz);
        }
    }
    mk(cabInterior, new THREE.BoxGeometry(8.8, 1.72, 0.04), clearGlassMat, 3.3, 2.62, -2.02);
    mk(cabInterior, new THREE.BoxGeometry(8.8, 1.72, 0.04), clearGlassMat, 3.3, 2.62, 2.02);
    mk(cabInterior, new THREE.BoxGeometry(0.04, 1.68, 3.85), clearGlassMat, 8.65, 2.62, 0);
    // Passenger observation seats along both flanks
    for (const sx of [0.6, 2.6, 4.6]) {
        for (const sz of [-1.45, 1.45]) {
            mk(cabInterior, new THREE.BoxGeometry(0.68, 0.42, 0.75), accentMat, sx, 1.15, sz);
            mk(cabInterior, new THREE.BoxGeometry(0.16, 0.65, 0.75), darkMat, sx - 0.26, 1.55, sz);
        }
    }
    cabInterior.visible = false;

    // 4. Live Cargo Crate Visuals inside the Rear Hold (visible through bay window / exterior)
    const cargoGroup = new THREE.Group();
    cargoGroup.position.set(-5.1, 0.95, 0);
    root.add(cargoGroup);

    // High-visibility navigation beacon so shuttles gleam clearly along the 60 km bridge arm in Orbit View!
    const navBeacon = mk(root, new THREE.SphereGeometry(0.55, 10, 8), cyanGlow, 0, 4.35, 0);

    root.userData = {
        cabExterior,
        cabInterior,
        cargoGroup,
        navBeacon,
        accentMat
    };
    return root;
}

/**
 * Sync simple 3D freight crate visuals inside a shuttle's rear cargo bay to match `cargoItems.length`.
 */
export function syncShuttleCargoVisuals(shuttleMesh, cargoItems) {
    if (!shuttleMesh || !shuttleMesh.userData || !shuttleMesh.userData.cargoGroup) return;
    const cg = shuttleMesh.userData.cargoGroup;
    const count = Array.isArray(cargoItems) ? cargoItems.length : 0;
    if (cg.userData.lastCount === count) return;
    cg.userData.lastCount = count;

    while (cg.children.length) cg.remove(cg.children[0]);
    if (!count) return;

    const crateGeo = new THREE.BoxGeometry(1.15, 0.85, 1.15);
    const crateMat = new THREE.MeshStandardMaterial({ color: '#c49a6c', roughness: 0.82 });
    const bikeMat = new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.45, metalness: 0.35 });

    for (let i = 0; i < Math.min(6, count); i++) {
        const it = cargoItems[i];
        const col = i % 2;
        const row = Math.floor(i / 2);
        const m = new THREE.Mesh(crateGeo, it?.itemType === 'hoverbike' ? bikeMat : crateMat);
        m.position.set(-2.0 + row * 1.65, 0.45, col === 0 ? -0.95 : 0.95);
        cg.add(m);
    }
}

/**
 * Build the distant 3D Exterior Shell for an End-Cap Shuttle Station (swapped out automatically
 * when the player walks within 48 m and the full walk-in terminal interior streams in).
 */
export function createShuttleStationExteriorShell(station) {
    const grp = new THREE.Group();
    grp.name = `ShuttleStationExt_${station.id}`;

    const concreteMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.88 });
    const wallMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.55, metalness: 0.25 });
    const roofMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.55 });
    const glassMat = new THREE.MeshStandardMaterial({ color: '#1e3a5f', roughness: 0.18, metalness: 0.6 });
    const cyanGlow = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
    const amberGlow = new THREE.MeshBasicMaterial({ color: '#f59e0b' });

    const mk = (geo, mat, x, y, z) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        grp.add(m);
        return m;
    };

    const f = station.facing || 1; // +1 = South station (entrance +Z), -1 = North station (entrance -Z)

    const asphaltMat = new THREE.MeshStandardMaterial({ color: '#373c44', roughness: 0.88 });
    const curbMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.78 });
    const steelMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.42, metalness: 0.65 });
    const tieMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.82 });
    const stripeMat = new THREE.MeshBasicMaterial({ color: '#e2e8f0' });
    const lampMat = new THREE.MeshBasicMaterial({ color: '#fef9c3' });
    const tunnelVoidMat = new THREE.MeshBasicMaterial({ color: '#050a14' });

    const inGlowMat = station.cyl === 'A' ? amberGlow : cyanGlow;
    const outGlowMat = station.cyl === 'A' ? cyanGlow : amberGlow;

    // 1. Deep Concrete Foundation Plinth under Terminal (`52 m × 46 m`) & Paved Parking Lot (`64 m × 43 m`)
    //    Extends -4.6 m down into the valley floor so zero uneven terrain or grass ever clips through!
    mk(new THREE.BoxGeometry(56, 4.84, 50), concreteMat, 0, -2.18, 0);
    mk(new THREE.BoxGeometry(66, 4.82, 44), concreteMat, 0, -2.19, f * 44.5);

    // 2. Front Pedestrian Drop-Off Plaza (`52 m × 8 m`, z = f * 27) & Crosswalk Stripes
    mk(new THREE.BoxGeometry(52, 0.08, 8.2), wallMat, 0, 0.24, f * 27.0);
    for (let cx = -5.4; cx <= 5.41; cx += 1.8) {
        mk(new THREE.BoxGeometry(0.95, 0.03, 3.0), stripeMat, cx, 0.26, f * 32.8);
    }

    // 2 Dedicated Illuminated Hoverbike Parking & Drop-Off Pads flanking the front entrance!
    for (const hx of [-17.5, 17.5]) {
        mk(new THREE.BoxGeometry(4.4, 0.06, 3.2), roofMat, hx, 0.27, f * 27.2);
        mk(new THREE.BoxGeometry(4.6, 0.04, 3.4), cyanGlow, hx, 0.26, f * 27.2);
    }

    // 3. Full 64 m × 34.4 m Paved Shuttle Terminal Parking Lot (`z = f * 31 .. f * 65.4`)
    mk(new THREE.BoxGeometry(64, 0.06, 34.6), asphaltMat, 0, 0.23, f * 48.2);
    mk(new THREE.BoxGeometry(0.65, 0.22, 35.0), curbMat, -32.0, 0.34, f * 48.2);
    mk(new THREE.BoxGeometry(0.65, 0.22, 35.0), curbMat, 32.0, 0.34, f * 48.2);
    mk(new THREE.BoxGeometry(22.0, 0.22, 0.65), curbMat, -21.0, 0.34, f * 65.4);
    mk(new THREE.BoxGeometry(22.0, 0.22, 0.65), curbMat, 21.0, 0.34, f * 65.4);

    // Central Entry Drive Aisle Dashed Yellow Centerline connecting Highway Mouth (`f*65`) -> Plaza (`f*34`)
    for (let dz = 36; dz <= 62; dz += 5.5) {
        mk(new THREE.BoxGeometry(0.32, 0.03, 2.8), amberGlow, 0, 0.265, f * dz);
    }

    // 24 Painted White Passenger Parking Stalls (West & East Bays, 2 Rows Each) + Concrete Wheel Stops
    for (const side of [-1, 1]) {
        mk(new THREE.BoxGeometry(19.0, 0.16, 1.15), curbMat, side * 20.0, 0.30, f * 47.8);
        for (const rowZ of [39.2, 56.4]) {
            mk(new THREE.BoxGeometry(19.2, 0.025, 0.20), stripeMat, side * 20.0, 0.262, f * (rowZ + (rowZ < 47 ? 3.7 : -3.7)));
            for (let k = 0; k <= 6; k++) {
                const sx = side * (10.4 + k * 3.2);
                mk(new THREE.BoxGeometry(0.18, 0.025, 7.0), stripeMat, sx, 0.262, f * rowZ);
                if (k < 6) {
                    const stopX = side * (12.0 + k * 3.2);
                    const stopZ = rowZ + (rowZ < 47 ? 2.8 : -2.8);
                    mk(new THREE.BoxGeometry(2.1, 0.14, 0.26), curbMat, stopX, 0.29, f * stopZ);
                }
            }
        }
    }

    // 6 Parking Lot Floodlight Poles illuminating the lot & highway entrance
    for (const side of [-1, 1]) {
        for (const lz of [33.5, 47.8, 62.2]) {
            mk(new THREE.CylinderGeometry(0.14, 0.18, 8.6, 8), roofMat, side * 30.8, 4.5, f * lz);
            mk(new THREE.BoxGeometry(1.4, 0.22, 0.55), roofMat, side * 29.9, 8.8, f * lz);
            mk(new THREE.BoxGeometry(1.1, 0.10, 0.40), lampMat, side * 29.9, 8.68, f * lz);
        }
    }

    // 4. Flat Concrete H-Rail Switchyard Apron (`uz = -56 .. -23`) & Twin Low-Profile Armored
    //    Ground-Level End-Cap Bulkhead Transfer Tunnels (`uz = -158 .. -56`) — ZERO sky ramp!
    //    Shuttles travel horizontally across the H-rail and descend DOWN & OUT past the bulkhead onto the arm!
    const distToWall = Math.max(80, (CONFIG.LENGTH * 0.5 - 3.0) - Math.abs(station.z));
    const yardStartU = -23.0;
    const yardEndU = -54.0;
    const yardLen = Math.abs(yardEndU - yardStartU);
    const yardMidU = (yardStartU + yardEndU) * 0.5;

    // Grounded Concrete H-Rail Switchyard Slab (extends -4.6 m down into terrain -> zero grass clipping!)
    mk(new THREE.BoxGeometry(34, 4.86, yardLen + 2.0), concreteMat, 0, -2.17, f * yardMidU);
    mk(new THREE.BoxGeometry(0.65, 0.85, yardLen), curbMat, -16.6, 0.68, f * yardMidU);
    mk(new THREE.BoxGeometry(0.65, 0.85, yardLen), curbMat, 16.6, 0.68, f * yardMidU);

    // Parallel Left (Input, ux = -9.5) & Right (Output, ux = +9.5) Steel Rail Tracks across the H-Yard
    for (const [rx, glowM] of [[-9.5, inGlowMat], [9.5, outGlowMat]]) {
        mk(new THREE.BoxGeometry(0.18, 0.14, yardLen + 2.0), steelMat, rx - 1.55, 0.34, f * yardMidU);
        mk(new THREE.BoxGeometry(0.18, 0.14, yardLen + 2.0), steelMat, rx + 1.55, 0.34, f * yardMidU);
        mk(new THREE.BoxGeometry(0.16, 0.04, yardLen + 2.0), glowM, rx, 0.29, f * yardMidU);
        for (let uz = yardEndU; uz <= yardStartU; uz += 2.2) {
            mk(new THREE.BoxGeometry(4.2, 0.08, 0.38), tieMat, rx, 0.28, f * uz);
        }
    }

    // Smooth S-Curve Railway H-Switch Crossover (`ux: -9.5 -> +9.5` over `uz: -50 .. -24`)
    // Visually matches the exact mathematical path the shuttle rides when switching sides!
    const swSteps = 16;
    const smoothS = (t) => t * t * (3 - 2 * t);
    for (let k = 0; k < swSteps; k++) {
        const t0 = k / swSteps;
        const t1 = (k + 1) / swSteps;
        const x0 = -9.5 + 19.0 * smoothS(t0);
        const x1 = -9.5 + 19.0 * smoothS(t1);
        const z0 = f * (-50.0 + 26.0 * t0);
        const z1 = f * (-50.0 + 26.0 * t1);
        const dx = x1 - x0;
        const dz = z1 - z0;
        const segL = Math.hypot(dx, dz);
        const segYaw = Math.atan2(dx, dz);
        const mx = (x0 + x1) * 0.5;
        const mz = (z0 + z1) * 0.5;
        const nx = dz / Math.max(1e-4, segL);
        const nz = -dx / Math.max(1e-4, segL);

        const tie = mk(new THREE.BoxGeometry(4.0, 0.06, 0.36), tieMat, mx, 0.275, mz);
        tie.rotation.y = segYaw;
        for (const rOff of [-1.55, 1.55]) {
            const rail = mk(new THREE.BoxGeometry(0.16, 0.13, segL + 0.14), steelMat, mx + nx * rOff, 0.335, mz + nz * rOff);
            rail.rotation.y = segYaw;
        }
    }

    // Twin Low-Profile Armored Ground-Level End-Cap Transfer Tunnels (`uz = -distToWall .. -54`)
    // Runs straight & flat into the End-Cap Bulkhead Airlock Portal (shuttles dip DOWN & OUT behind the bulkhead!)
    const tunLen = Math.max(12, distToWall - Math.abs(yardEndU));
    const tunMidU = yardEndU - tunLen * 0.5;
    mk(new THREE.BoxGeometry(30, 4.86, tunLen + 4.0), concreteMat, 0, -2.17, f * tunMidU);
    for (const [rx, glowM] of [[-9.5, inGlowMat], [9.5, outGlowMat]]) {
        // Armored tunnel enclosure (6.2 m wide × 5.4 m tall — flush on the concrete slab, ZERO stilts!)
        mk(new THREE.BoxGeometry(0.45, 5.4, tunLen + 2.0), wallMat, rx - 3.0, 2.96, f * tunMidU);
        mk(new THREE.BoxGeometry(0.45, 5.4, tunLen + 2.0), wallMat, rx + 3.0, 2.96, f * tunMidU);
        mk(new THREE.BoxGeometry(6.5, 0.45, tunLen + 2.0), roofMat, rx, 5.65, f * tunMidU);
        mk(new THREE.BoxGeometry(5.6, 0.26, 0.40), glowM, rx, 5.38, f * (yardEndU + 0.15));
        mk(new THREE.BoxGeometry(0.18, 0.14, tunLen), steelMat, rx - 1.55, 0.34, f * tunMidU);
        mk(new THREE.BoxGeometry(0.18, 0.14, tunLen), steelMat, rx + 1.55, 0.34, f * tunMidU);
    }

    // Heavy Armored End-Cap Bulkhead Airlock Portal Collar mounted flush against the gray End-Cap Wall!
    mk(new THREE.BoxGeometry(34, 9.2, 4.2), roofMat, 0, 4.6, f * (-distToWall + 0.8));
    mk(new THREE.BoxGeometry(6.2, 5.2, 4.6), tunnelVoidMat, -9.5, 2.8, f * (-distToWall + 0.8));
    mk(new THREE.BoxGeometry(6.2, 5.2, 4.6), tunnelVoidMat, 9.5, 2.8, f * (-distToWall + 0.8));
    mk(new THREE.BoxGeometry(6.6, 0.45, 4.8), inGlowMat, -9.5, 5.8, f * (-distToWall + 0.8));
    mk(new THREE.BoxGeometry(6.6, 0.45, 4.8), outGlowMat, 9.5, 5.8, f * (-distToWall + 0.8));

    // Swappable Main Terminal Building Hull (`52 m × 46 m × 11.5 m` — hidden when walk-in interior loads!)
    const swappableShell = new THREE.Group();
    grp.add(swappableShell);
    const mkS = (geo, mat, x, y, z) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        swappableShell.add(m);
        return m;
    };
    mkS(new THREE.BoxGeometry(52, 11.5, 46), wallMat, 0, 5.75, 0);
    mkS(new THREE.BoxGeometry(53.6, 1.2, 47.6), roofMat, 0, 11.9, 0);
    mkS(new THREE.BoxGeometry(44, 0.65, 0.45), cyanGlow, 0, 11.65, f * 23.75);
    mkS(new THREE.BoxGeometry(16, 3.6, 0.35), glassMat, 0, 2.2, f * 23.05);
    mkS(new THREE.BoxGeometry(18, 0.38, 4.4), roofMat, 0, 4.5, f * 25.2);

    // Tall Terminal Wayfinder Beacon Spire (always visible from kilometers down the valley!)
    mk(new THREE.CylinderGeometry(0.65, 0.95, 32, 12), roofMat, 22, 28, -f * 16);
    mk(new THREE.BoxGeometry(3.0, 3.0, 3.0), cyanGlow, 22, 45, -f * 16);
    mk(new THREE.BoxGeometry(3.0, 1.6, 3.0), amberGlow, 22, 41.5, -f * 16);

    grp.userData = { swappableShell };
    return grp;
}