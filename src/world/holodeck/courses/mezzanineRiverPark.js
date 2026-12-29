/**
 * File: src/world/holodeck/courses/mezzanineRiverPark.js
 * Hall 1D Concept Lab — The Overwalk • Module 8: Two-Tier River Park & Semicircular Arched Chess Tunnel
 *
 * Upgraded two-tier park using the hollow space beneath the Upper Tier purposefully:
 *  - Upper Tier (`y = 1.60 m`): Shaded Green Garden & Scenic Bench Lounge overlooking the river.
 *  - Lower Tier (`y = -1.80 m`): Repurposed West Waterfront Ornamental Koi & Lotus Reflection Garden
 *    (limestone basin, lily pads, lantern stones, shade trees & benches), East Bocce/Lawn-Games Court,
 *    Cedar Waterfront Boardwalk & low river footbridge.
 *  - Under-Tier Quiet Chess Tunnel Gallery (`y = -1.80..+1.36 m`, `x = -18.6..+5.4, |z| = 10.4..16.6`):
 *    Entered directly from the Lower Tier through THREE smooth Semicircular Masonry Archways
 *    (`2.80 m` wide × `2.90 m` tall, `THREE.Shape` + `ExtrudeGeometry`) into a peaceful, sheltered
 *    wood-paneled quiet lounge housing 4 inlaid chess tables with warm ceiling cove lighting!
 */

import * as THREE from 'three';
import { createHolodeckBuilder } from '../holodeckBuilder.js';
import { getHolodeckTexture, applyExtrudeTileUVs } from '../holodeckTextures.js';

function addQuietChessTable(H, cx, y0, cz) {
    // Cozy quiet chess table inside the sheltered under-tier tunnel (no outdoor pergola needed!)
    H.addCyl(cx, y0, cz, 0.18, 0.74, '#334155', true);
    H.addBox(cx, y0 + 0.74, cz, 1.32, 0.07, 1.12, '#b48a60', true);
    H.addBox(cx, y0 + 0.812, cz, 0.70, 0.012, 0.70, '#1e293b', false);
    for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
            const col = (r + c) % 2 === 0 ? '#f8fafc' : '#334155';
            H.addBox(cx - 0.24 + c * 0.16, y0 + 0.826, cz - 0.24 + r * 0.16, 0.152, 0.010, 0.152, col, false);
        }
    }
    for (const [px, pz, col] of [[-0.22, -0.20, '#f8fafc'], [0.08, -0.06, '#f8fafc'], [0.22, 0.22, '#0f172a'], [-0.08, 0.10, '#0f172a']]) {
        H.addCyl(cx + px, y0 + 0.836, cz + pz, 0.032, 0.11, col, false, {}, 8);
    }
    for (const sx of [-1, 1]) {
        H.addBox(cx + sx * 1.02, y0, cz, 0.44, 0.46, 1.10, '#92400e', true);
    }
}

/**
 * Build a single smooth extruded retaining wall (`x = -18.60..+5.40`, `y_local = 0..3.16 m`)
 * with 3 true semicircular archway cutouts (`r = 1.40 m`, springline `y = 1.50 m` -> crown `2.90 m`).
 */
function buildTripleArchFacadeGeo(archCenters = [-14.0, -7.0, 0.0], archR = 1.40, springY = 1.50, wallH = 3.16, depth = 0.40) {
    const xMin = -18.60;
    const xMax = 5.40;
    const shape = new THREE.Shape();
    shape.moveTo(xMin, 0);
    for (const cx of archCenters) {
        shape.lineTo(cx - archR, 0);
        shape.lineTo(cx - archR, springY);
        shape.absarc(cx, springY, archR, Math.PI, 0, true); // true smooth semicircle!
        shape.lineTo(cx + archR, 0);
    }
    shape.lineTo(xMax, 0);
    shape.lineTo(xMax, wallH);
    shape.lineTo(xMin, wallH);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 32 });
    geo.translate(0, 0, -depth * 0.5);
    applyExtrudeTileUVs(geo, 3.2);
    return geo;
}

function buildArchTrimGeo(archR = 1.40, trimW = 0.11, springY = 1.50, depth = 0.45) {
    // Inner radius inset 0.015 m inside the 1.40 m wall cutout & depth 0.05 m proud -> ZERO coplanar z-fighting!
    const rIn = archR - 0.015;
    const rOut = archR + trimW;
    const shape = new THREE.Shape();
    shape.absarc(0, springY, rOut, Math.PI, 0, true);
    shape.absarc(0, springY, rIn, 0, Math.PI, false);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 32 });
    geo.translate(0, 0, -depth * 0.5);
    return geo;
}

export function buildOverwalkRiverParkStage(api) {
    const H = createHolodeckBuilder();
    H.addHolodeckFloor(88, -3.75, '#050b16', '#17253b');

    // ---- FLOWING RIVER CHANNEL (`z = -2.80..+2.80`, riverbed `y = -3.30 m`, water `y = -2.30 m`) ----
    H.addBox(0, -3.50, 0, 56.0, 0.30, 6.8, '#1e293b', false);
    H.addBox(0, -2.46, 0, 55.6, 0.16, 5.6, '#0284c7', false, {
        rough: 0.12, metal: 0.18, emissive: '#0369a1', emissiveIntensity: 0.58
    });
    for (const [fx, fz] of [[-14, -1.1], [-7, 1.0], [-1, -0.5], [6, 1.2], [12, -0.9], [16, 0.4], [-15, 0.7]]) {
        H.addBox(fx, -2.28, fz, 4.8, 0.02, 0.18, '#7dd3fc', false, { emissive: '#38bdf8', emissiveIntensity: 1.25 });
    }
    for (const sz of [-1, 1]) {
        H.addBox(0, -3.10, sz * 2.88, 37.2, 1.06, 0.24, '#64748b', false);
    }

    // ---- WEST & EAST UNDER-CITY CULVERT PORTALS (`x = ±19.6`, capped cleanly at `y = 4.76`) ----
    for (const sx of [-1, 1]) {
        const px = sx * 19.64;
        H.addBox(px, -3.10, 11.90, 2.0, 7.86, 18.2, '#475569', true);
        H.addBox(px, -3.10, -11.90, 2.0, 7.86, 18.2, '#475569', true);
        H.addBox(px, -0.35, 0, 2.4, 5.11, 6.4, '#334155', true);
        H.addBox(sx * 24.0, -3.10, 0, 6.8, 2.74, 5.8, '#09111f', false);
        H.addBox(sx * 18.42, -0.38, 0, 0.14, 0.14, 5.8, '#22d3ee', false, { emissive: '#06b6d4', emissiveIntensity: 1.1 });
        H.addSign(sx * 18.36, 2.35, 0, 5.6, 0.76, -sx, 0,
            sx < 0 ? 'SUB-ROAD CULVERT INFLOW' : 'SUB-ROAD CULVERT OUTFLOW',
            'RIVER PASSES BENEATH OVERWALK GARAGES', '#22d3ee');
        H.addBox(sx * 20.60, 4.76, 0, 4.00, 0.24, 42.00, '#e5ded0', true);
    }

    // ---- LOW WATERFRONT CEDAR FOOTBRIDGE (`x = -2.40..+2.40, z = -2.80..+2.80, y = -1.80 m`) ----
    H.addBox(0, -2.04, 0, 4.80, 0.24, 5.60, '#b48a60', true);
    // Unified continuous Lower Waterfront + Cedar Footbridge C-rails on West & East sides (ZERO corner seams!)
    for (const sx of [-1, 1]) {
        H.addGuardrailPath([
            [sx * 18.60, 2.86], [sx * 2.36, 2.86], [sx * 2.36, -2.86], [sx * 18.60, -2.86]
        ], -1.80, 0.92, true);
    }

    // Shared smooth semicircular archway geometry + matching architectural cast-stone arch trim (ZERO z-fighting!)
    const archCenters = [-14.0, -7.0, 0.0];
    const archFacadeGeo = buildTripleArchFacadeGeo(archCenters, 1.40, 1.50, 3.15, 0.40);
    const archTrimGeo = buildArchTrimGeo(1.40, 0.11, 1.50, 0.45);
    const wallTex = getHolodeckTexture('concrete_wall');
    const archWallMat = new THREE.MeshStandardMaterial({
        color: '#ffffff', map: wallTex || null, roughness: 0.84, metalness: 0.06
    });
    const archTrimMat = new THREE.MeshStandardMaterial({ color: '#7b8a9c', roughness: 0.80, metalness: 0.06 });
    H.disposables.push(archFacadeGeo, archTrimGeo, archWallMat, archTrimMat);

    // ---- TWO COZY TIERS + SHELTERED SEMICIRCULAR ARCHED QUIET CHESS TUNNEL ON BOTH BANKS ----
    for (const sz of [-1, 1]) {
        // 1) Top Level 2 Overwalk Promenade (`|z| = 17.00..21.00`, `x = -18.60..+18.60`, `y = 4.76..5.00 m`)
        H.addBox(0, 4.76, sz * 19.00, 37.20, 0.24, 4.00, '#e5ded0', true);
        H.addBox(0, 1.60, sz * 19.02, 37.16, 3.16, 3.96, '#64748b', true);

        // 2) FLIGHT 1 — WALL-HUGGING STAIRWAY (`|z| = 14.87..16.98`, 1 cm clear of glass rail at `14.82`!)
        H.addBox(-13.70, 4.76, sz * 15.90, 2.20, 0.24, 2.20, '#e5ded0', true);
        for (let s = 0; s < 17; s++) {
            const topY = 1.60 + (s + 1) * 0.20;
            const sxStep = -6.00 - s * 0.40;
            H.addBox(sxStep, 1.60, sz * 15.925, 0.40, topY - 1.60, 2.11, '#d6cfc2', true);
        }

        // 3) UPPER TIER — GREEN GARDEN & SCENIC BENCH LOUNGE (`y = 1.36..1.60 m`, `|z| = 10.20..17.00`)
        H.addBox(12.00, -2.04, sz * 13.62, 13.20, 3.40, 6.76, '#64748b', true);
        H.addBox(0, 1.36, sz * 13.60, 37.20, 0.24, 6.80, '#e5ded0', true);
        H.addGuardrailPath([[-18.60, sz * 10.22], [12.60, sz * 10.22]], 1.60, 1.02, true);

        // Upper Tier Green Lawns, Shade Trees & Scenic Benches
        H.addBox(-12.25, 1.60, sz * 13.25, 10.2, 0.10, 2.1, '#16a34a', false);
        H.addBox(5.00, 1.60, sz * 14.30, 12.6, 0.10, 3.6, '#16a34a', false);
        for (const [tx, tz] of [[-15.2, 13.3], [-9.2, 13.3], [0.5, 15.2], [5.0, 15.2], [9.5, 15.2]]) {
            H.addCyl(tx, 1.70, sz * tz, 0.15, 2.2, '#5c4028', false);
            H.addCyl(tx, 3.75, sz * tz, 1.25, 1.4, '#22c55e', false);
        }
        for (const bx of [-12.2, -2.5, 5.0]) {
            H.addBox(bx, 1.60, sz * 11.95, 2.6, 0.46, 0.62, '#92400e', true);
            H.addBox(bx, 2.06, sz * 12.20, 2.6, 0.42, 0.10, '#78350f', false);
        }
        H.addBox(17.75, 1.60, sz * 14.3, 0.65, 0.46, 3.4, '#92400e', true);
        H.addBox(16.25, 1.60, sz * 16.2, 2.6, 0.46, 0.65, '#92400e', true);
        H.addBox(16.25, 1.60, sz * 12.2, 1.4, 0.42, 1.4, '#5c4028', true);
        H.addCyl(16.25, 2.02, sz * 12.2, 0.14, 2.1, '#5c4028', false);
        H.addCyl(16.25, 3.95, sz * 12.2, 1.15, 1.3, '#22c55e', false);
        H.addSign(-2.2, 4.95, sz * 16.82, 6.8, 0.66, 0, -sz, 'UPPER TIER • GREEN GARDEN & SCENIC LOUNGE', 'SHADED LAWNS • OVERLOOK BENCHES • COZY CORNERS', '#34d399');

        // ---- UNDER-TIER SEMICIRCULAR ARCHED QUIET CHESS TUNNEL (`x = -18.60..+5.40, |z| = 10.20..17.00, y = -1.80..+1.36 m`) ----
        // Floor slab strictly disjoint from Lower Tier Plaza (`|z| = 10.20..17.00`)
        H.addBox(-6.60, -2.04, sz * 13.60, 24.00, 0.24, 6.80, '#e5ded0', true);
        // Back wall (`|z| = 16.80`) with warm cedar acoustic paneling & glowing amber wall sconces!
        H.addBox(-6.60, -1.80, sz * 16.80, 24.00, 3.16, 0.36, '#475569', true);
        H.addBox(-6.60, -1.55, sz * 16.58, 23.40, 2.55, 0.08, '#b48a60', false);
        H.addBox(-6.60, 1.28, sz * 13.60, 21.50, 0.06, 0.28, '#fef3c7', false, { emissive: '#fde68a', emissiveIntensity: 1.35 });
        for (const sxLight of [-15.2, -10.5, -5.8, -1.0, 3.4]) {
            H.addBox(sxLight, 0.25, sz * 16.48, 0.22, 0.42, 0.10, '#fde68a', false, { emissive: '#fbbf24', emissiveIntensity: 1.4 });
        }

        // Smooth Semicircular Triple-Arch Retaining Facade (`|z| = 10.42`, 3 open `2.80 m × 2.90 m` arches!)
        const archMesh = new THREE.Mesh(archFacadeGeo, archWallMat);
        archMesh.position.set(0, -1.80, sz * 10.42);
        H.group.add(archMesh);
        for (const acx of archCenters) {
            const trimMesh = new THREE.Mesh(archTrimGeo, archTrimMat);
            trimMesh.position.set(acx, -1.80, sz * 10.42);
            H.group.add(trimMesh);
        }
        // Solid pillar colliders ONLY between the 3 semicircular arch openings (`[-15.4..-12.6]`, `[-8.4..-5.6]`, `[-1.4..+1.4]` OPEN!)
        for (const [px0, px1] of [[-18.60, -15.40], [-12.60, -8.40], [-5.60, -1.40], [1.40, 5.40]]) {
            H.addCollider(px0, px1, -1.80, 1.36, sz * 10.22, sz * 10.62);
        }
        H.addSign(-10.50, 0.52, sz * 10.18, 3.6, 0.62, 0, -sz, 'QUIET CHESS GALLERY', 'SHELTERED UNDER-TIER LOUNGE', '#f59e0b');

        // 4 Private Quiet Chess Tables inside the peaceful arched tunnel (`|z| = 14.0`, clear 2.4 m walkway inside the arches!)
        for (const qx of [-14.0, -9.2, -4.4, 0.4]) {
            addQuietChessTable(H, qx, -1.80, sz * 14.00);
        }

        // 4) FLIGHT 2 — WALL-HUGGING STAIRWAY (`|z| = 8.07..10.18`, 1 cm clear of glass rail at `8.02`!)
        H.addBox(13.70, 1.36, sz * 9.10, 2.20, 0.24, 2.20, '#e5ded0', true);
        for (let s = 0; s < 17; s++) {
            const topY = -1.80 + (s + 1) * 0.20;
            const sxStep = 6.00 + s * 0.40;
            H.addBox(sxStep, -1.80, sz * 9.125, 0.40, topY + 1.80, 2.11, '#d6cfc2', true);
        }
        // ONE unified continuous mitered Flight 2 rail: East Wing -> Landing Outer -> Landing Front -> Sloped Stair!
        H.addGuardrailPath([
            [18.60, 1.60, sz * 10.22], [14.78, 1.60, sz * 10.22], [14.78, 1.60, sz * 8.02],
            [12.60, 1.60, sz * 8.02], [5.80, -1.80, sz * 8.02]
        ], 1.60, 1.02, true);

        // 5) LOWER TIER — REPURPOSED WATERFRONT AESTHETIC GARDEN + BOCCE + CEDAR BOARDWALK (`y = -2.04..-1.80 m`)
        H.addBox(0, -2.04, sz * 4.00, 37.20, 0.24, 2.40, '#b48a60', true);
        H.addBox(0, -2.04, sz * 7.70, 37.20, 0.24, 5.00, '#e5ded0', true);
        for (const sx of [-1, 1]) {
            for (const lx of [4.2, 10.2, 15.6]) {
                H.addCyl(sx * lx, -1.80, sz * 3.30, 0.08, 1.10, '#334155', false);
                H.addBox(sx * lx, -0.66, sz * 3.30, 0.20, 0.20, 0.20, '#fde68a', false, { emissive: '#fbbf24', emissiveIntensity: 1.5 });
            }
        }

        // REPURPOSED WEST LOWER WATERFRONT -> Ornamental Koi & Lotus Reflection Basin + Shade Trees & Scenic Benches!
        // Positioned neatly at `|z| = 6.90` (`5.6..8.2`) leaving a full 2.0 m clear promenade along the arches (`|z| = 8.2..10.2`)!
        H.addBox(-10.5, -1.80, sz * 6.90, 9.8, 0.30, 2.40, '#e2e8f0', true);  // Limestone reflection pool coping
        H.addBox(-10.5, -1.62, sz * 6.90, 9.0, 0.14, 1.72, '#0ea5e9', false, {
            rough: 0.10, metal: 0.18, emissive: '#0284c7', emissiveIntensity: 0.45
        });
        // Floating green lotus pads + glowing zen lantern pedestals in the reflection basin
        for (const [lx, lz] of [[-13.4, 6.8], [-11.8, 7.2], [-8.8, 6.6], [-7.2, 7.1]]) {
            H.addCyl(lx, -1.47, sz * lz, 0.26, 0.03, '#22c55e', false, {}, 12);
        }
        for (const lx of [-12.6, -8.4]) {
            H.addCyl(lx, -1.50, sz * 6.90, 0.18, 0.52, '#64748b', false, {}, 10);
            H.addBox(lx, -0.96, sz * 6.90, 0.26, 0.24, 0.26, '#fde68a', false, { emissive: '#fbbf24', emissiveIntensity: 1.4 });
        }
        // Ornamental riverside trees & scenic benches flanking the reflection garden (`x = -16.8, -4.2`)
        for (const tx of [-16.8, -4.2]) {
            H.addBox(tx, -1.80, sz * 6.90, 1.7, 0.36, 1.7, '#5c4028', true);
            H.addBox(tx, -1.44, sz * 6.90, 1.4, 0.10, 1.4, '#15803d', false);
            H.addCyl(tx, -1.36, sz * 6.90, 0.14, 2.2, '#5c4028', false);
            H.addCyl(tx, 0.70, sz * 6.90, 1.25, 1.35, '#22c55e', false);
        }
        for (const bx of [-13.2, -7.8]) {
            H.addBox(bx, -1.80, sz * 4.55, 2.3, 0.44, 0.56, '#92400e', true);
        }

        // East Waterfront: Warm Sand/Gravel Bocce & Lawn-Games Court (`x = +3.8..+15.4, |z| = 5.6..7.4`) + Benches
        H.addBox(9.6, -1.80, sz * 6.50, 11.4, 0.08, 1.80, '#d6b98c', false);
        H.addBox(9.6, -1.72, sz * 5.58, 11.6, 0.14, 0.12, '#78350f', false);
        H.addBox(9.6, -1.72, sz * 7.42, 11.6, 0.14, 0.12, '#78350f', false);
        H.addCyl(13.2, -1.72, sz * 6.50, 0.09, 0.10, '#facc15', false, { emissive: '#eab308', emissiveIntensity: 0.8 });
        for (const bx of [6.0, 12.6]) {
            H.addBox(bx, -1.80, sz * 4.55, 2.2, 0.44, 0.58, '#92400e', true);
        }
    }

    // ---- UNIFIED LEVEL 2 PARK RIM + FLIGHT 1 CONTINUOUS MITERED GUARDRAIL PATHS (ZERO CORNER SEAMS!) ----
    // 1) West Bridge + South Flight 1 + North Flight 1 (ONE unbroken 3D glass ribbon wrapping the entire West end!)
    H.addGuardrailPath([
        [-5.80, 1.60, 14.82], [-12.60, 5.00, 14.82], [-14.78, 5.00, 14.82], [-14.78, 5.00, 17.02],
        [-18.62, 5.00, 17.02], [-18.62, 5.00, -17.02],
        [-14.78, 5.00, -17.02], [-14.78, 5.00, -14.82], [-12.60, 5.00, -14.82], [-5.80, 1.60, -14.82]
    ], 5.00, 1.02, true);
    // 2) East Overwalk Rim U-Path (South Vista -> East Bridge -> North Vista!)
    H.addGuardrailPath([
        [-12.60, 17.02], [18.62, 17.02], [18.62, -17.02], [-12.60, -17.02]
    ], 5.00, 1.02, true);

    // Overhead Signage & Lighting (including cozy warm pools inside BOTH under-tier Quiet Chess Tunnels!)
    H.addSign(0, 8.2, -20.6, 12.8, 1.25, 0, 1, 'MODULE 8 • RIVER PARK & ARCHED CHESS TUNNEL', 'UPPER GREEN LOUNGE • LOWER KOI GARDEN & BOCCE • QUIET ARCHED CHESS TUNNELS', '#34d399');
    H.addPointLight(0, 11.5, 13.0, 0xfef3c7, 2.0, 38);
    H.addPointLight(0, 11.5, -13.0, 0xfef3c7, 2.0, 38);
    H.addPointLight(-7.0, 0.8, 13.8, 0xfde68a, 2.1, 26);   // South Quiet Chess Tunnel interior warm glow!
    H.addPointLight(-7.0, 0.8, -13.8, 0xfde68a, 2.1, 26);  // North Quiet Chess Tunnel interior warm glow!
    H.addPointLight(0, 3.8, 0, 0xe0f2fe, 2.2, 42);
    H.addPointLight(-10.5, 1.4, 0, 0x38bdf8, 1.6, 26);
    H.addPointLight(10.5, 1.4, 0, 0x38bdf8, 1.6, 26);

    // Next Module Portal on the North 5.00 m Overwalk Promenade (`y = 5.00 m`, strict 3D bounds `4.4..7.6`)
    H.addPortal(0, 5.00, -19.00, 'MODULE 9 • RIM OVERLOOK', '#22d3ee');
    H.addTrigger('ump_m6_next', 0, -19.00, 1.4, 1.4, () => api.nextStage(), true, 4.4, 7.6);

    return {
        ...H,
        skyColor: 0x0b1628,
        ambientColor: 0xdbeafe,
        ambientIntensity: 0.70,
        spawn: { x: 0.0, y: 5.00, z: 19.00, yaw: 0.0, pitch: -0.18 },
        objective: 'Descend via the wall-hugging stairs to the Lower Waterfront Koi Reflection Garden, walk through the Semicircular Archways into the sheltered Quiet Chess Tunnel under the Upper Tier, then cross to Module 9.',
        openingDialogue: [
            {
                speaker: 'Concept Lab • The Overwalk — Module 8: River Park & Arched Chess Tunnel',
                text: 'Head down to the Lower Waterfront: the old chess area is now an ornamental Koi & Lotus Reflection Garden, and the hollow space beneath the Upper Tier opens through three semicircular archways into a cozy, sheltered Quiet Chess Tunnel Lounge!'
            }
        ]
    };
}
