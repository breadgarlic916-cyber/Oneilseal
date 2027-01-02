/**
 * File: src/world/holodeck/courses/overwalkBlocks/overwalkParkSanctuary.js
 * True Sunken Level 0 Waterfront Sanctuary Ground (`83.8 × 51.8 m`, `y = -1.80 m`)
 * & Deep Sub-Road River Canal (`y_water = -2.26 m`, `2.34 m` BELOW street asphalt!)
 * for Sim 3 • Module 10: Tier L Overwalk Sanctuary Park Block (`92 × 60 m`)
 *
 * Descended into from Level 2 Overwalk (`5.00 m`) -> Upper Park Tier (`1.60 m`) -> Sunken Level 0 (`-1.80 m`),
 * giving full safety, enclosure from road traffic, and sweeping prospect over:
 *  - Flowing Turquoise River Canal & Central Reflecting Moat (`y_water = -2.26 m`, lily pads & shimmer currents)
 *  - Central Basalt & Sandstone Sanctuary Gathering / Sparring Plaza (`19.2 × 10.4 m`) with concentric
 *    glowing amber/cyan inlaid floor rings, 4 Corner Sentinel Lantern Pillars & Ceremonial Timber Gateways
 *  - 4 Scenic Cedar Footbridges (North & South Moat Bridges + West & East River Canal Bridges)
 *  - Twin 3.04 m Cascading Illuminated Terrace Waterfalls (`x = -30.50` & `+25.60`, cleanly `3.00 m` clear of East Stairs!)
 *  - Four Distinct Walkable Corner Park Grounds (SW Koi Blossom Garden, NW Zen Bamboo Courtyard,
 *    SE Kinetic Half-Court & Bleachers, NE Twin Bocce Terrace)
 */

import * as THREE from 'three';
import { getRiverWaterMaterials } from '../../../hydrology.js';

const Y0 = -1.80; // True Sunken Level 0 Park Floor (`2.12 m` below Level 1 street curbwalk!)

/**
 * Add a horizontal animated flowing-water surface quad directly into the active zone group
 * with UVs oriented strictly along `flowDir` (`'+x'`, `'-x'`, `'+z'`, `'-z'`) so the shared
 * `riverWaterTex` scrolls smoothly in the exact real current direction!
 */
function addFlowingWaterSurface(H, zGrp, cx, y, cz, w, d, flowDir, mat, vRepeatScale = 12.0, recordDistShell = true) {
    const x0 = cx - w * 0.5, x1 = cx + w * 0.5;
    const z0 = cz - d * 0.5, z1 = cz + d * 0.5;
    const pos = new Float32Array([
        x0, y, z0,  x1, y, z0,  x1, y, z1,
        x0, y, z0,  x1, y, z1,  x0, y, z1
    ]);
    const norm = new Float32Array([
        0, 1, 0,  0, 1, 0,  0, 1, 0,
        0, 1, 0,  0, 1, 0,  0, 1, 0
    ]);
    let u00, v00, u10, v10, u11, v11, u01, v01;
    if (flowDir === '+x') {
        const vr = w / vRepeatScale;
        u00 = 0; v00 = 0;  u10 = 0; v10 = vr;  u11 = 1; v11 = vr;  u01 = 1; v01 = 0;
    } else if (flowDir === '-x') {
        const vr = w / vRepeatScale;
        u00 = 1; v00 = vr; u10 = 1; v10 = 0;   u11 = 0; v11 = 0;   u01 = 0; v01 = vr;
    } else if (flowDir === '+z') {
        const vr = d / vRepeatScale;
        u00 = 0; v00 = 0;  u10 = 1; v10 = 0;   u11 = 1; v11 = vr;  u01 = 0; v01 = vr;
    } else {
        const vr = d / vRepeatScale;
        u00 = 1; v00 = vr; u10 = 0; v10 = vr;  u11 = 0; v11 = 0;   u01 = 1; v01 = 0;
    }
    const uv = new Float32Array([
        u00, v00,  u10, v10,  u11, v11,
        u00, v00,  u11, v11,  u01, v01
    ]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 2;
    zGrp.add(mesh);
    H.disposables.push(geo);

    // Record a clean river-blue exterior shell primitive so distant (> 48 m) `ext` parks match!
    if (recordDistShell && H.primitives) {
        H.primitives.push({
            kind: 'box', cx, y0: y - 0.04, cz, w, h: 0.04, d,
            color: '#206cb8', isGlass: false, isEmissive: false, zone: 'park_sanctuary'
        });
    }
}

/**
 * Add a vertical animated cascading waterfall sheet scrolling strictly downward (`-Y`)!
 */
function addCascadingWaterfallSheet(H, zGrp, cx, yBot, yTop, cz, w, faceDirZ, mat, vRepeatScale = 4.5) {
    const x0 = cx - w * 0.5, x1 = cx + w * 0.5;
    const vr = (yTop - yBot) / vRepeatScale;
    const nz = faceDirZ >= 0 ? 1 : -1;
    const pos = new Float32Array([
        x0, yTop, cz,  x1, yTop, cz,  x1, yBot, cz,
        x0, yTop, cz,  x1, yBot, cz,  x0, yBot, cz
    ]);
    const norm = new Float32Array([
        0, 0, nz,  0, 0, nz,  0, 0, nz,
        0, 0, nz,  0, 0, nz,  0, 0, nz
    ]);
    // v = 0 at crest (yTop) -> v = vr at plunge pool (yBot) so negative offset.y scrolls DOWNWARD!
    const uv = new Float32Array([
        0, 0,  1, 0,  1, vr,
        0, 0,  1, vr, 0, vr
    ]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 3;
    zGrp.add(mesh);
    H.disposables.push(geo);
}

function addBlossomOrShadeTree(H, x, y0, z, isBlossom = false) {
    H.addBox(x, y0, z, 1.80, 0.42, 1.80, '#5c4028', true);
    H.addBox(x, y0 + 0.42, z, 1.50, 0.08, 1.50, '#15803d', false);
    H.addCyl(x, y0 + 0.50, z, 0.16, 2.35, '#4a3220', true, {}, 8);
    if (isBlossom) {
        H.addCyl(x, y0 + 2.85, z, 1.65, 1.15, '#f9a8d4', false, {}, 10);
        H.addCyl(x, y0 + 3.95, z, 1.15, 0.85, '#fbcfe8', false, {}, 10);
    } else {
        H.addCyl(x, y0 + 2.85, z, 1.55, 1.25, '#22c55e', false, {}, 10);
        H.addCyl(x, y0 + 4.05, z, 1.05, 0.85, '#16a34a', false, {}, 10);
    }
}

function addParkBench(H, cx, y0, cz, alongX = true, backDir = 1) {
    if (alongX) {
        H.addBox(cx, y0, cz, 2.40, 0.46, 0.58, '#92400e', true);
        H.addBox(cx, y0 + 0.46, cz + backDir * 0.23, 2.40, 0.40, 0.10, '#78350f', true);
    } else {
        H.addBox(cx, y0, cz, 0.58, 0.46, 2.40, '#92400e', true);
        H.addBox(cx + backDir * 0.23, y0 + 0.46, cz, 0.10, 0.40, 2.40, '#78350f', true);
    }
}

export function buildParkSanctuaryGround(H) {
    const { riverWaterMat, spillwayWaterMat, waterfallFoamMat } = getRiverWaterMaterials();

    H.withZone('park_sanctuary', (zSanc) => {
        // =========================================================================
        // 1. DEEP SUB-ROAD FLOWING RIVER CANAL & CENTRAL MOAT (`y_water = -2.24 m`)
        //    Solid dark river-slate cobble bed (`-3.10..-2.50`) beneath REAL translucent
        //    animated flowing river water (`riverWaterMat`) streaming West -> East around the island!
        // =========================================================================
        const bedRects = [
            [-29.00,  0.00, 34.00,  6.40], // West Canal (`-46.00..-12.00, -3.20..+3.20`)
            [-10.80,  0.00,  2.40, 15.20], // West Moat Arm
            [  0.00, -6.40, 19.20,  2.40], // North Moat Arm
            [  0.00,  6.40, 19.20,  2.40], // South Moat Arm
            [ 10.80,  0.00,  2.40, 15.20], // East Moat Arm
            [ 29.00,  0.00, 34.00,  6.40]  // East Canal (`+12.00..+46.00, -3.20..+3.20`)
        ];
        for (const [wx, wz, ww, wd] of bedRects) {
            H.addBox(wx, -3.10, wz, ww, 0.60, wd, '#162433', true);
        }

        // Animated translucent flowing water surfaces strictly oriented along real current directions!
        const WATER_Y = -2.24;
        addFlowingWaterSurface(H, zSanc, -29.00, WATER_Y,  0.00, 34.00,  6.40, '+x', riverWaterMat, 14.0);
        addFlowingWaterSurface(H, zSanc,  29.00, WATER_Y,  0.00, 34.00,  6.40, '+x', riverWaterMat, 14.0);
        addFlowingWaterSurface(H, zSanc,   0.00, WATER_Y, -6.40, 19.20,  2.40, '+x', riverWaterMat, 12.0);
        addFlowingWaterSurface(H, zSanc,   0.00, WATER_Y,  6.40, 19.20,  2.40, '+x', riverWaterMat, 12.0);
        // West moat splits outward from West Canal (`z=0`) North (`-z`) and South (`+z`) around the island
        addFlowingWaterSurface(H, zSanc, -10.80, WATER_Y, -3.80,  2.40,  7.60, '-z', riverWaterMat, 12.0);
        addFlowingWaterSurface(H, zSanc, -10.80, WATER_Y,  3.80,  2.40,  7.60, '+z', riverWaterMat, 12.0);
        // East moat converges back inward from North & South into East Canal (`z=0`)
        addFlowingWaterSurface(H, zSanc,  10.80, WATER_Y, -3.80,  2.40,  7.60, '+z', riverWaterMat, 12.0);
        addFlowingWaterSurface(H, zSanc,  10.80, WATER_Y,  3.80,  2.40,  7.60, '-z', riverWaterMat, 12.0);

        // Floating green lily pads & warm glowing zen water lanterns in the canals
        for (const [lx, lz] of [
            [-34, 1.4], [-32, -1.5], [-19, 1.6], [-17, -1.4],
            [17, 1.5], [19, -1.4], [33, 1.4], [35, -1.5],
            [-10.8, -3.0], [-10.8, 3.0], [10.8, -3.0], [10.8, 3.0]
        ]) {
            H.addCyl(lx, -2.23, lz, 0.34, 0.03, '#22c55e', false, {}, 10);
        }
        for (const [zx, zz] of [[-16.0, 0.0], [16.0, 0.0], [-34.5, 0.0], [34.5, 0.0]]) {
            H.addCyl(zx, -2.50, zz, 0.24, 1.15, '#475569', true, {}, 8);
            H.addBox(zx, -1.35, zz, 0.34, 0.32, 0.34, '#fde68a', false, { emissive: '#fbbf24', emissiveIntensity: 1.45 });
            H.addBox(zx, -1.03, zz, 0.46, 0.10, 0.46, '#334155', false);
        }

        // =========================================================================
        // 2. CENTRAL STONE GATHERING & SPARRING SANCTUARY ISLAND (`y = -1.80 m`)
        // =========================================================================
        H.addBox(0.0, -2.50, 0.0, 19.20, 0.70, 10.40, '#334155', true); // Grounded dark basalt island plinth (`top = -1.80`)
        H.addBox(0.0, Y0 + 0.014,  0.00, 14.00, 0.014, 6.40, '#cfc7b8', false);
        H.addBox(0.0, Y0 + 0.014, -4.10, 16.40, 0.014, 0.24, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 0.85 });
        H.addBox(0.0, Y0 + 0.014,  4.10, 16.40, 0.014, 0.24, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 0.85 });
        H.addBox(-8.08, Y0 + 0.014, 0.00, 0.24, 0.014, 7.96, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 0.85 });
        H.addBox( 8.08, Y0 + 0.014, 0.00, 0.24, 0.014, 7.96, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 0.85 });
        // Concentric glowing cyan/amber crest rings
        H.addBox(0.0, Y0 + 0.032, -2.20, 4.60, 0.012, 0.16, '#38bdf8', false, { emissive: '#0ea5e9', emissiveIntensity: 0.95 });
        H.addBox(0.0, Y0 + 0.032,  2.20, 4.60, 0.012, 0.16, '#38bdf8', false, { emissive: '#0ea5e9', emissiveIntensity: 0.95 });
        H.addBox(-2.22, Y0 + 0.032, 0.00, 0.16, 0.012, 4.24, '#38bdf8', false, { emissive: '#0ea5e9', emissiveIntensity: 0.95 });
        H.addBox( 2.22, Y0 + 0.032, 0.00, 0.16, 0.012, 4.24, '#38bdf8', false, { emissive: '#0ea5e9', emissiveIntensity: 0.95 });
        H.addCyl(0.0, Y0 + 0.030, 0.0, 0.85, 0.014, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 0.85 }, 16);

        // 4 Sculpted Corner Sentinel Lantern Pillars (`(±8.80, ±4.40)`)
        for (const sx of [-1, 1]) {
            for (const sz of [-1, 1]) {
                const px = sx * 8.80, pz = sz * 4.40;
                H.addBox(px, Y0,        pz, 0.64, 0.56, 0.64, '#475569', true);
                H.addBox(px, Y0 + 0.56, pz, 0.36, 2.20, 0.36, '#451a03', true);
                H.addBox(px, Y0 + 2.76, pz, 0.44, 0.52, 0.44, '#fde68a', true, { emissive: '#fbbf24', emissiveIntensity: 1.55 });
                H.addBox(px, Y0 + 3.28, pz, 0.72, 0.14, 0.72, '#1e293b', false);
            }
        }

        // North & South Ceremonial Timber Gateway Arches framing the Sanctuary Island Bridges (`z = ±4.85`)
        for (const sz of [-1, 1]) {
            const az = sz * 4.85;
            H.addBox(-2.65, Y0,        az, 0.34, 4.20, 0.34, '#451a03', true);
            H.addBox( 2.65, Y0,        az, 0.34, 4.20, 0.34, '#451a03', true);
            H.addBox( 0.00, Y0 + 4.20, az, 6.40, 0.28, 0.42, '#78350f', false);
            H.addBox( 0.00, Y0 + 3.78, az, 4.96, 0.14, 0.24, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 0.9 });
        }

        // =========================================================================
        // 3. FOUR WALKABLE CEDAR & STONE FOOTBRIDGES (`y = -2.04..-1.80 m`, flush!)
        // =========================================================================
        H.addBox(0.0,    -2.04, -6.40, 4.80, 0.24, 2.40, '#b48a60', true);
        H.addBox(0.0,    -2.04,  6.40, 4.80, 0.24, 2.40, '#b48a60', true);
        H.addBox(-23.60, -2.04,  0.00, 4.80, 0.24, 6.40, '#b48a60', true);
        H.addBox( 23.60, -2.04,  0.00, 4.80, 0.24, 6.40, '#b48a60', true);

        for (const bx of [-23.60, 23.60]) {
            for (const sx of [-1, 1]) {
                H.addGuardrailPath([[bx + sx * 2.44, -3.16], [bx + sx * 2.44, 3.16]], Y0, 0.90, true);
            }
        }
        for (const bx of [-2.58, 2.58]) {
            for (const bz of [-7.35, 7.35]) {
                H.addBox(bx, Y0,        bz, 0.24, 1.05, 0.24, '#334155', true);
                H.addBox(bx, Y0 + 1.05, bz, 0.26, 0.26, 0.26, '#fde68a', false, { emissive: '#fbbf24', emissiveIntensity: 1.45 });
            }
        }

        // =========================================================================
        // 4. STRICTLY DISJOINT SUNKEN LEVEL 0 PARK BANK SLABS (`y = -2.04..-1.80 m`, North & South)
        // =========================================================================
        for (const sz of [-1, 1]) {
            // West Wing (`-41.90..-12.00`): Cedar Boardwalk (`3.20..5.80`) + Stone Promenade (`5.80..16.80`)
            H.addBox(-26.95, -2.04, sz *  4.50, 29.90, 0.24,  2.60, '#b48a60', true);
            H.addBox(-26.95, -2.04, sz * 11.30, 29.90, 0.24, 11.00, '#dfd8ca', true);
            // Center Forecourt Plaza (`-12.00..+12.00, |z| = 7.60..16.80`)
            H.addBox(  0.00, -2.04, sz * 12.20, 24.00, 0.24,  9.20, '#dfd8ca', true);
            // East Wing (`+12.00..+41.90`): Cedar Boardwalk (`3.20..5.80`) + Stone Promenade (`5.80..16.80`)
            H.addBox( 26.95, -2.04, sz *  4.50, 29.90, 0.24,  2.60, '#b48a60', true);
            H.addBox( 26.95, -2.04, sz * 11.30, 29.90, 0.24, 11.00, '#dfd8ca', true);
            // Complete 360° canal & moat quay foundation skirts below boardwalks/promenades down to riverbed (`-2.50..-2.04`)
            // Strictly disjoint corners (`0` overlaps, `0` gaps under the boardwalk or stone promenade!)
            H.addBox(-26.95, -2.50, sz *  3.35, 29.90, 0.46,  0.30, '#475569', true);
            H.addBox( 26.95, -2.50, sz *  3.35, 29.90, 0.46,  0.30, '#475569', true);
            H.addBox(  0.00, -2.50, sz *  7.75, 24.60, 0.46,  0.30, '#475569', true);
            H.addBox(-12.15, -2.50, sz *  5.55,  0.30, 0.46,  4.10, '#475569', true);
            H.addBox( 12.15, -2.50, sz *  5.55,  0.30, 0.46,  4.10, '#475569', true);

            // Warm waterfront bollard lamps along the Cedar Boardwalks
            for (const lx of [-38.0, -30.5, -16.5, 16.5, 30.5, 38.0]) {
                H.addCyl(lx, Y0,        sz * 3.55, 0.08, 1.05, '#334155', true, {}, 8);
                H.addBox(lx, Y0 + 1.05, sz * 3.55, 0.22, 0.22, 0.22, '#fde68a', false, { emissive: '#fbbf24', emissiveIntensity: 1.5 });
            }

            // Twin 3.04 m Cascading Animated Terrace Waterfalls (`x = -30.50` & `+25.60`)
            // East basin spans `x = +24.00..+27.20`, leaving a full `3.00 m` unobstructed landing (`+27.20..+30.20`) before Flight 2!
            for (const wx of [-30.50, 25.60]) {
                const faceDirZ = -sz; // South wall (`sz=+1`) faces North (`-Z`), North wall (`sz=-1`) faces South (`+Z`)
                // Stone waterfall plunge basin + dark slate basin floor
                H.addBox(wx, Y0,        sz * 15.95, 3.20, 0.36, 1.70, '#475569', true);
                H.addBox(wx, Y0 + 0.36, sz * 15.95, 2.60, 0.02, 1.20, '#162433', false);
                // Solid thin backing wall collider behind waterfall (`0.08 m` inset at `±16.76`) + live scrolling water & foam sheets!
                H.addBox(wx, Y0 + 0.36, sz * 16.76, 2.60, 3.04, 0.08, '#1e3a5f', true);
                addCascadingWaterfallSheet(H, zSanc, wx, Y0 + 0.38, Y0 + 3.40, sz * 16.69, 2.56, faceDirZ, spillwayWaterMat, 4.5);
                addCascadingWaterfallSheet(H, zSanc, wx, Y0 + 0.38, Y0 + 3.40, sz * 16.65, 2.48, faceDirZ, waterfallFoamMat, 3.0);
                // Animated shimmering plunge pool surface + whitewater splash foam
                addFlowingWaterSurface(H, zSanc, wx, Y0 + 0.39, sz * 15.95, 2.58, 1.18, faceDirZ > 0 ? '+z' : '-z', spillwayWaterMat, 4.0, false);
                addFlowingWaterSurface(H, zSanc, wx, Y0 + 0.405, sz * 16.22, 2.40, 0.56, faceDirZ > 0 ? '+z' : '-z', waterfallFoamMat, 2.5, false);
            }
        }

        // =========================================================================
        // 5. FOUR DISTINCT SUNKEN LEVEL 0 CORNER PARK GROUNDS
        // =========================================================================
        // (A) SOUTH-WEST: CHERRY-BLOSSOM & KOI LOTUS REFLECTION GARDEN
        H.addBox(-21.50, Y0,        13.00, 10.60, 0.34, 2.80, '#e2e8f0', true);
        H.addBox(-21.50, Y0 + 0.34, 13.00,  9.80, 0.02, 2.10, '#162433', false);
        addFlowingWaterSurface(H, zSanc, -21.50, Y0 + 0.37, 13.00, 9.76, 2.06, '+x', riverWaterMat, 10.0, false);
        for (const [lx, lz] of [[-24.8, 12.8], [-22.6, 13.3], [-20.0, 12.7], [-18.0, 13.2]]) {
            H.addCyl(lx, Y0 + 0.38, lz, 0.28, 0.03, '#22c55e', false, {}, 10);
        }
        addBlossomOrShadeTree(H, -37.2, Y0, 13.0, true);
        addBlossomOrShadeTree(H, -37.2, Y0,  8.5, false);
        addBlossomOrShadeTree(H, -28.0, Y0, 13.0, true);
        addBlossomOrShadeTree(H, -14.5, Y0, 13.0, true);
        addParkBench(H, -34.0, Y0, 5.10, true, 1);
        addParkBench(H, -18.0, Y0, 5.10, true, 1);

        // (B) NORTH-WEST: TRANQUIL BAMBOO & RAKED-SAND ZEN STONE GARDEN
        H.addBox(-21.50, Y0, -13.00, 10.80, 0.14, 2.90, '#e7e0cf', false);
        H.addBox(-21.50, Y0, -14.52, 11.10, 0.22, 0.14, '#475569', false);
        H.addBox(-21.50, Y0, -11.48, 11.10, 0.22, 0.14, '#475569', false);
        H.addBox(-24.2, Y0 + 0.14, -13.1, 1.35, 0.92, 1.15, '#334155', true);
        H.addBox(-20.4, Y0 + 0.14, -12.7, 0.95, 0.68, 0.90, '#475569', true);
        H.addBox(-18.2, Y0 + 0.14, -13.3, 1.15, 0.78, 1.00, '#334155', true);
        for (const bx of [-36.5, -35.6, -34.8, -14.8, -14.0]) {
            H.addCyl(bx,        Y0, -13.8, 0.07, 3.80, '#16a34a', true, {}, 8);
            H.addCyl(bx + 0.35, Y0, -13.2, 0.06, 3.20, '#22c55e', true, {}, 8);
        }
        addBlossomOrShadeTree(H, -37.2, Y0, -8.5, true);
        addBlossomOrShadeTree(H, -28.0, Y0, -13.0, true);
        addParkBench(H, -34.0, Y0, -5.10, true, -1);
        addParkBench(H, -18.0, Y0, -5.10, true, -1);

        // (C) SOUTH-EAST: KINETIC RECREATION / TRAINING HALF-COURT & TIMBER BLEACHERS
        H.addBox(19.60, Y0 + 0.014, 10.20, 10.60, 0.014, 6.80, '#1e293b', false);
        H.addBox(19.60, Y0 + 0.032,  6.95, 10.20, 0.010, 0.12, '#38bdf8', false, { emissive: '#0ea5e9', emissiveIntensity: 0.75 });
        H.addBox(19.60, Y0 + 0.032, 13.45, 10.20, 0.010, 0.12, '#38bdf8', false, { emissive: '#0ea5e9', emissiveIntensity: 0.75 });
        H.addBox(14.56, Y0 + 0.032, 10.20,  0.12, 0.010, 6.38, '#38bdf8', false, { emissive: '#0ea5e9', emissiveIntensity: 0.75 });
        H.addBox(24.64, Y0 + 0.032, 10.20,  0.12, 0.010, 6.38, '#38bdf8', false, { emissive: '#0ea5e9', emissiveIntensity: 0.75 });
        H.addBox(19.60, Y0 + 0.032, 10.20,  0.10, 0.010, 6.38, '#f8fafc', false);
        // Low 2-tier flush timber spectator bleachers (`x = +15.80..+23.40`, `0.60 m` clear of East Waterfall!)
        H.addBox(19.60, Y0, 14.55, 7.60, 0.44, 0.54, '#92400e', true);
        H.addBox(19.60, Y0, 15.09, 7.60, 0.86, 0.54, '#78350f', true);
        addBlossomOrShadeTree(H, 38.2, Y0, 9.8, false);

        // (D) NORTH-EAST: TWIN BOCCE & LAWN-GAMES TERRACE (`x = +14.3..+24.9`)
        for (const bz of [-11.40, -8.20]) {
            H.addBox(19.60, Y0 + 0.014, bz,        10.60, 0.06, 1.80, '#d6b98c', false);
            H.addBox(19.60, Y0 + 0.014, bz - 0.96, 10.80, 0.14, 0.12, '#78350f', false);
            H.addBox(19.60, Y0 + 0.014, bz + 0.96, 10.80, 0.14, 0.12, '#78350f', false);
            H.addCyl(23.20, Y0 + 0.074, bz,         0.09, 0.10, '#facc15', false, { emissive: '#eab308', emissiveIntensity: 0.9 });
        }
        addBlossomOrShadeTree(H, 38.2, Y0, -9.8, false);
        addParkBench(H, 19.60, Y0, -5.10, true, -1);

        // Warm Sanctuary Virtual Light Pools (`PERF-05` pooled lights — zero hardware lights!)
        H.addPointLight(  0, 3.2,   0, 0xfef3c7, 0.95, 42);
        H.addPointLight(-24, 2.2,   8, 0xfde68a, 0.72, 34);
        H.addPointLight( 22, 2.2,   8, 0xe0f2fe, 0.72, 34);
        H.addPointLight(-24, 2.2,  -8, 0xfde68a, 0.72, 34);
        H.addPointLight( 22, 2.2,  -8, 0xe0f2fe, 0.72, 34);
    });
}
