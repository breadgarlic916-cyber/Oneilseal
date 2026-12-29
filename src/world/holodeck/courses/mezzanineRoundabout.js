/**
 * File: src/world/holodeck/courses/mezzanineRoundabout.js
 * Hall 1D Concept Lab — Module 2: Two-Tier Convex Roundabout Intersection
 *
 * Designed strictly for real driver sightlines & pedestrian flow:
 *  - Level 0 (`y = 0.08 m`): Wide 4-way Sunken Roundabout (`r = 4.4..11.4 m`) with a LOW,
 *    unobstructed central island (`max h = 0.42 m`) so circulating drivers always see each other!
 *  - Level 1 (`y = 0.32 m`): Generous Curved Roadside Sidewalk behind a raised curb (`r = 11.4..16.2 m`)
 *    pulling retaining walls far enough back for clean roundabout sightlines.
 *  - Convex Tier-1 → Tier-2 Corner Walls: All 4 corners curve convexly around the roundabout with
 *    stairways carved right down the middle descending cleanly onto the Level 1 curved sidewalk.
 *  - Level 2 (`y = 3.60 m`): Complete 360° Elevated Pedestrian Mezzanine Ring & 4 Sky-Bridges
 *    overlooking the sunken rotary below with zero overlapping slabs!
 */

import * as THREE from 'three';
import { createHolodeckBuilder } from '../holodeckBuilder.js';
import { getHolodeckTexture, applyExtrudeTileUVs } from '../holodeckTextures.js';

/**
 * Exact C1-smooth roundabout quadrant geometry helpers (X >= 0, Z >= 0 in world space).
 * Straight road edges `x = 4.20` & `z = 4.20` flare via `r_f = 2.60 m` tangent fillets
 * into the `R = 11.40 m` roundabout outer circle with ZERO kinks or blocky steps.
 */
const ROAD_HALF = 4.20;
const ROTARY_R = 11.40;
const FILLET_R = 2.60;
const FILLET_C_NEAR = ROAD_HALF + FILLET_R; // 6.80
const FILLET_C_FAR = Math.sqrt((ROTARY_R + FILLET_R) ** 2 - FILLET_C_NEAR ** 2); // 12.2376
const TAN_NEAR = (FILLET_C_NEAR / (ROTARY_R + FILLET_R)) * ROTARY_R; // 5.5371
const TAN_FAR = (FILLET_C_FAR / (ROTARY_R + FILLET_R)) * ROTARY_R;   // 9.9649

function evalQuadEdgeZ(x) {
    if (x >= FILLET_C_FAR) return ROAD_HALF;
    if (x >= TAN_FAR) {
        const dx = FILLET_C_FAR - x;
        return FILLET_C_NEAR - Math.sqrt(Math.max(0, FILLET_R * FILLET_R - dx * dx));
    }
    if (x >= TAN_NEAR) {
        return Math.sqrt(Math.max(0, ROTARY_R * ROTARY_R - x * x));
    }
    const dx = FILLET_C_NEAR - x;
    return FILLET_C_FAR - Math.sqrt(Math.max(0, FILLET_R * FILLET_R - dx * dx));
}

function buildSmoothQuadrantSidewalkGeo(height = 0.32, curbWidth = 0.24) {
    // Shape in (u = X, v = -Z) so rotateX(-PI/2) maps (u, v, w) -> (X=u, Y=w, Z=-v).
    // Inset cleanly by `curbWidth` so the sidewalk sits strictly BEHIND the curbstone with ZERO coplanar z-fighting!
    const rFOut = FILLET_R - curbWidth;
    const rMainOut = ROTARY_R + curbWidth;
    const ang1End = Math.atan2(FILLET_C_FAR - TAN_FAR, TAN_NEAR - FILLET_C_NEAR);
    const angMainStart = Math.atan2(-TAN_FAR, TAN_NEAR);
    const angMainEnd = Math.atan2(-TAN_NEAR, TAN_FAR);
    const ang2Start = Math.atan2(FILLET_C_NEAR - TAN_NEAR, TAN_FAR - FILLET_C_FAR);

    const shape = new THREE.Shape();
    shape.moveTo(24.0, -24.0);
    shape.lineTo(ROAD_HALF + curbWidth, -24.0);
    shape.lineTo(ROAD_HALF + curbWidth, -FILLET_C_FAR);
    shape.absarc(FILLET_C_NEAR, -FILLET_C_FAR, rFOut, Math.PI, ang1End, true);
    shape.absarc(0, 0, rMainOut, angMainStart, angMainEnd, false);
    shape.absarc(FILLET_C_FAR, -FILLET_C_NEAR, rFOut, ang2Start, Math.PI / 2, true);
    shape.lineTo(24.0, -(ROAD_HALF + curbWidth));
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 36 });
    geo.rotateX(-Math.PI / 2);
    return geo;
}

function buildSmoothQuadrantCurbGeo(width = 0.24, height = 0.265) {
    // Constant-width C1-smooth raised curb ribbon hugging the exact rotary + fillet + road edge
    const rFIn = FILLET_R;
    const rFOut = FILLET_R - width;
    const rMainIn = ROTARY_R;
    const rMainOut = ROTARY_R + width;
    const ang1End = Math.atan2(FILLET_C_FAR - TAN_FAR, TAN_NEAR - FILLET_C_NEAR);
    const angMainStart = Math.atan2(-TAN_FAR, TAN_NEAR);
    const angMainEnd = Math.atan2(-TAN_NEAR, TAN_FAR);
    const ang2Start = Math.atan2(FILLET_C_NEAR - TAN_NEAR, TAN_FAR - FILLET_C_FAR);

    const shape = new THREE.Shape();
    shape.moveTo(ROAD_HALF, -24.0);
    shape.lineTo(ROAD_HALF, -FILLET_C_FAR);
    shape.absarc(FILLET_C_NEAR, -FILLET_C_FAR, rFIn, Math.PI, ang1End, true);
    shape.absarc(0, 0, rMainIn, angMainStart, angMainEnd, false);
    shape.absarc(FILLET_C_FAR, -FILLET_C_NEAR, rFIn, ang2Start, Math.PI / 2, true);
    shape.lineTo(24.0, -ROAD_HALF);
    // Return along outer curb offset (invariant C1 tangency!)
    shape.lineTo(24.0, -(ROAD_HALF + width));
    shape.lineTo(FILLET_C_FAR, -(ROAD_HALF + width));
    shape.absarc(FILLET_C_FAR, -FILLET_C_NEAR, rFOut, Math.PI / 2, ang2Start, false);
    shape.absarc(0, 0, rMainOut, angMainEnd, angMainStart, true);
    shape.absarc(FILLET_C_NEAR, -FILLET_C_FAR, rFOut, ang1End, Math.PI, false);
    shape.lineTo(ROAD_HALF + width, -24.0);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 36 });
    geo.rotateX(-Math.PI / 2);
    return geo;
}

function buildSmoothConvexWallGeo(radius = 2.2, height = 4.44, mirrorX = false) {
    // True smooth quarter-circle (`r = 2.20 m`) centered at (|X|=17.80, Z=13.80):
    // Meets stair wall at (|X|=15.60, Z=13.80) AND E/W Sky-Bridge edge at (|X|=17.80, Z=11.60) C1-tangently!
    const cx = mirrorX ? -17.80 : 17.80;
    const cz = 13.80;
    const shape = new THREE.Shape();
    if (!mirrorX) {
        shape.moveTo(24.0, -15.60);
        shape.lineTo(15.60, -15.60);
        shape.lineTo(15.60, -cz); // (15.60, -13.80)
        shape.absarc(cx, -cz, radius, Math.PI, Math.PI / 2, true); // smooth arc to (17.80, -11.60)
        shape.lineTo(24.0, -11.60);
    } else {
        shape.moveTo(-24.0, -11.60);
        shape.lineTo(-17.80, -11.60);
        shape.absarc(cx, -cz, radius, Math.PI / 2, 0, true); // smooth arc to (-15.60, -13.80)
        shape.lineTo(-15.60, -15.60);
        shape.lineTo(-24.0, -15.60);
    }
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 32 });
    geo.rotateX(-Math.PI / 2);
    return geo;
}

function buildSmoothConvexArcRibbonGeo(rOuter = 2.20, thickness = 0.08, height = 1.02, mirrorX = false) {
    const cx = mirrorX ? -17.80 : 17.80;
    const cz = 13.80;
    const rIn = rOuter - thickness;
    const shape = new THREE.Shape();
    if (!mirrorX) {
        shape.absarc(cx, -cz, rOuter, Math.PI, Math.PI / 2, true);
        shape.absarc(cx, -cz, rIn, Math.PI / 2, Math.PI, false);
    } else {
        shape.absarc(cx, -cz, rOuter, Math.PI / 2, 0, true);
        shape.absarc(cx, -cz, rIn, 0, Math.PI / 2, false);
    }
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 32 });
    geo.rotateX(-Math.PI / 2);
    return geo;
}

export function buildTwoTierRoundaboutStage(api) {
    const H = createHolodeckBuilder();
    H.addHolodeckFloor(76, 0, '#070e1a', '#1e293b');

    // ---- LEVEL 0: SUNKEN 4-WAY ROUNDABOUT (`y = 0.08 m`) WITH LOW ISLAND & MOUNTABLE TRUCK APRON ----
    H.addBox(0, 0.00, 0, 48, 0.08, 48, '#1e293b', true);
    // Low beveled concrete Mountable Truck Apron (`r = 3.6..4.95 m`, `0.10 m` collar so 53-ft trailers swing cleanly!)
    H.addCyl(0, 0.08, 0, 4.95, 0.10, '#cbd5e1', false, {}, 48);
    H.addCyl(0, 0.18, 0, 4.98, 0.02, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 0.65 }, 48);
    // Crisp low central island (`r = 3.60 m`, max height `0.42 m` — ZERO tall walls blocking driver view!)
    H.addCyl(0, 0.18, 0, 3.60, 0.14, '#94a3b8', true, {}, 48);
    H.addCyl(0, 0.32, 0, 3.25, 0.10, '#15803d', false, {}, 48);

    // Subtle circular rotary lane markers (`r = 7.9 m`) & 4 incoming road centerlines
    for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const m = H.addBox(Math.cos(a) * 7.9, 0.09, Math.sin(a) * 7.9, 1.05, 0.015, 0.12, '#f8fafc', false);
        m.rotation.y = -a + Math.PI / 2;
    }
    for (const [cx, cz, cw, cd] of [[0, 17.5, 0.14, 11.5], [0, -17.5, 0.14, 11.5], [17.5, 0, 11.5, 0.14], [-17.5, 0, 11.5, 0.14]]) {
        H.addBox(cx, 0.09, cz, cw, 0.015, cd, '#facc15', false, { emissive: '#eab308', emissiveIntensity: 0.6 });
    }
    // Circulating sleek EV cars demonstrating scale & clear visibility across the rotary
    for (const [ang, col] of [[0.4, '#38bdf8'], [2.1, '#e2e8f0'], [4.2, '#94a3b8']]) {
        const vx = Math.cos(ang) * 7.8;
        const vz = Math.sin(ang) * 7.8;
        const body = H.addBox(vx, 0.22, vz, 1.80, 0.72, 3.9, col, false);
        body.rotation.y = -ang;
        const cab = H.addBox(vx, 0.94, vz, 1.50, 0.46, 1.9, '#0f172a', false);
        cab.rotation.y = -ang;
    }

    // ---- SMOOTH C1-CONTINUOUS LEVEL 1 SIDEWALK, CURB, 4.44 m CONVEX WALLS & MATCHING CURVED L2 DECK + RAILS ----
    const sidewalkGeo = buildSmoothQuadrantSidewalkGeo(0.32);
    applyExtrudeTileUVs(sidewalkGeo, 2.4);
    const curbGeo = buildSmoothQuadrantCurbGeo(0.24, 0.265);
    const convexWallPosGeo = buildSmoothConvexWallGeo(2.2, 4.44, false);
    const convexWallNegGeo = buildSmoothConvexWallGeo(2.2, 4.44, true);
    applyExtrudeTileUVs(convexWallPosGeo, 3.2);
    applyExtrudeTileUVs(convexWallNegGeo, 3.2);
    // Matching Level 2 Curved Bridge-Approach Deck (`y = 4.76..5.00 m`) — exact same curve as wall below (ZERO overhang!)
    const convexDeckPosGeo = buildSmoothConvexWallGeo(2.2, 0.24, false);
    const convexDeckNegGeo = buildSmoothConvexWallGeo(2.2, 0.24, true);
    applyExtrudeTileUVs(convexDeckPosGeo, 2.4);
    applyExtrudeTileUVs(convexDeckNegGeo, 2.4);
    // Matching Curved Wall Accent Trim (L2 balustrades now use unified seamless addGuardrailPath!)
    const convexTrimPosGeo = buildSmoothConvexArcRibbonGeo(2.24, 0.05, 0.10, false);
    const convexTrimNegGeo = buildSmoothConvexArcRibbonGeo(2.24, 0.05, 0.10, true);

    const sidewalkTex = getHolodeckTexture('concrete_sidewalk');
    const wallTex = getHolodeckTexture('concrete_wall');
    const travTex = getHolodeckTexture('travertine');
    const sidewalkMat = new THREE.MeshStandardMaterial({
        color: '#ffffff', map: sidewalkTex || null, roughness: 0.86, metalness: 0.04
    });
    const curbMat = new THREE.MeshStandardMaterial({ color: '#8a95a5', roughness: 0.78, metalness: 0.06 });
    const wallMat = new THREE.MeshStandardMaterial({
        color: '#ffffff', map: wallTex || null, roughness: 0.84, metalness: 0.06
    });
    const deckMat = new THREE.MeshStandardMaterial({
        color: '#ffffff', map: travTex || null, roughness: 0.84, metalness: 0.04
    });
    const trimMat = new THREE.MeshStandardMaterial({
        color: '#fde68a', roughness: 0.4, metalness: 0.1, emissive: '#f59e0b', emissiveIntensity: 0.75
    });
    H.disposables.push(
        sidewalkGeo, curbGeo, convexWallPosGeo, convexWallNegGeo, convexDeckPosGeo, convexDeckNegGeo,
        convexTrimPosGeo, convexTrimNegGeo,
        sidewalkMat, curbMat, wallMat, deckMat, trimMat
    );

    for (let q = 0; q < 4; q++) {
        const rotY = q * (Math.PI / 2);
        const swMesh = new THREE.Mesh(sidewalkGeo, sidewalkMat);
        swMesh.rotation.y = rotY;
        H.group.add(swMesh);

        const curbMesh = new THREE.Mesh(curbGeo, curbMat);
        curbMesh.position.y = 0.08;
        curbMesh.rotation.y = rotY;
        H.group.add(curbMesh);
    }

    // ---- LEVEL 1 COLLIDERS + CONVEX WALLS + STAIRS + LEVEL 2 DECKS IN ALL 4 QUADRANTS ----
    for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
            // Strictly disjoint invisible Level 1 floor colliders matching the smooth sidewalk curve closely!
            H.addCollider(sx * 12.24, sx * 24.0, 0.00, 0.32, sz * ROAD_HALF, sz * 24.0);
            H.addCollider(sx * ROAD_HALF, sx * 12.24, 0.00, 0.32, sz * 12.24, sz * 24.0);
            const steps = 8;
            const dx = (12.24 - ROAD_HALF) / steps;
            for (let i = 0; i < steps; i++) {
                const xa = ROAD_HALF + i * dx;
                const xb = xa + dx;
                const zMin = Math.min(12.24, evalQuadEdgeZ((xa + xb) * 0.5));
                if (12.24 - zMin > 0.05) {
                    H.addCollider(sx * xa, sx * xb, 0.00, 0.32, sz * zMin, sz * 12.24);
                }
            }

            // ---- CONVEX TIER-1 → TIER-2 CORNER RETAINING WALL (`y = 0.32..4.76`, h = 4.44 m) ----
            H.addBox(sx * 19.8, 0.32, sz * 19.8, 8.4, 4.44, 8.4, '#64748b', true);
            const isMirror = (sx * sz) < 0;
            const rotY = sz < 0 ? Math.PI : 0;
            const wallMesh = new THREE.Mesh(isMirror ? convexWallNegGeo : convexWallPosGeo, wallMat);
            wallMesh.position.y = 0.32;
            wallMesh.rotation.y = rotY;
            H.group.add(wallMesh);
            const trimMesh = new THREE.Mesh(isMirror ? convexTrimNegGeo : convexTrimPosGeo, trimMat);
            trimMesh.position.y = 1.85;
            trimMesh.rotation.y = rotY;
            H.group.add(trimMesh);
            // Solid collider tucked cleanly inside the convex wing wall (`17.6..24.0, 11.6..15.6`)
            H.addCollider(sx * 17.6, sx * 24.0, 0.32, 4.76, sz * 11.6, sz * 15.6);
            // Warm architectural horizontal accent strips along the straight retaining faces
            H.addBox(sx * 15.55, 1.85, sz * 19.8, 0.06, 0.10, 8.0, '#fde68a', false, { emissive: '#f59e0b', emissiveIntensity: 0.75 });
            H.addBox(sx * 21.8, 1.85, sz * 11.55, 4.3, 0.10, 0.06, '#fde68a', false, { emissive: '#f59e0b', emissiveIntensity: 0.75 });

            // ---- CENTRAL 24-STEP CORNER STAIRWAY (`|x| = 13.27..15.60`, 1 cm clear of glass rail at `13.22`!) ----
            for (let s = 0; s < 24; s++) {
                const topY = 0.32 + (s + 1) * 0.195;   // 0.515 .. 5.000 m
                const stepZ = sz * (10.92 + s * 0.36); // 10.74 .. 19.38
                H.addBox(sx * 14.435, 0.32, stepZ, 2.33, topY - 0.32, 0.36, '#d6cfc2', true);
            }

            // ---- LEVEL 2 CORNER OVERWALK DECK (`y = 4.76..5.00`, strictly disjoint -> ZERO z-fighting!) ----
            H.addBox(sx * 19.80, 4.76, sz * 19.80, 8.40, 0.24, 8.40, '#e5ded0', true);
            H.addBox(sx * 14.40, 4.76, sz * 21.69, 2.40, 0.24, 4.62, '#e5ded0', true);
            const deckMesh = new THREE.Mesh(isMirror ? convexDeckNegGeo : convexDeckPosGeo, deckMat);
            deckMesh.position.y = 4.76;
            deckMesh.rotation.y = rotY;
            H.group.add(deckMesh);
            H.addCollider(sx * 17.80, sx * 24.00, 4.76, 5.00, sz * 11.60, sz * 15.60);
            H.addCollider(sx * 15.60, sx * 17.80, 4.76, 5.00, sz * 13.60, sz * 15.60);
            H.addCollider(sx * 15.60, sx * 17.10, 5.00, 6.02, sz * 11.60, sz * 13.55); // safety collider guarding curve drop

            // Corner Storefront Buildings seated back cleanly on the outer rim (`|x| = 21.8, |z| = 21.8`)
            H.addBox(sx * 21.8, 5.00, sz * 21.8, 4.2, 5.6, 4.2, '#ebe3d3', true);
            H.addBox(sx * 21.8, 10.60, sz * 21.8, 4.4, 0.28, 4.4, '#334155', false);
            H.addGlass(sx * 19.66, 5.40, sz * 21.8, 0.08, 3.2, 3.2, false, '#fef3c7');
            H.addGlass(sx * 21.8, 5.40, sz * 19.66, 3.2, 3.2, 0.08, false, '#fef3c7');
            H.addBox(sx * 19.64, 8.90, sz * 21.8, 0.12, 0.55, 3.6, sx * sz > 0 ? '#38bdf8' : '#f59e0b', false, {
                emissive: sx * sz > 0 ? '#0ea5e9' : '#d97706', emissiveIntensity: 0.85
            });
        }
    }

    // ---- 4 LEVEL-2 SKY-BRIDGES FORMING A 360° OVERWALK RING (`y = 5.00 m`, `4.52 m` SEMI CLEARANCE!) ----
    for (const sz of [-1, 1]) {
        const bz = sz * 21.38;
        H.addBox(0, 4.76, bz, 26.40, 0.24, 4.00, '#f5f0e6', true);
        H.addBox(0, 4.60, bz - 1.85, 26.40, 0.16, 0.24, '#334155', false);
        H.addBox(0, 4.60, bz + 1.85, 26.40, 0.16, 0.24, '#334155', false);
        for (const px of [-4.6, 4.6]) {
            H.addCyl(px, 0.32, bz - 1.65, 0.22, 4.28, '#475569', true);
            H.addCyl(px, 0.32, bz + 1.65, 0.22, 4.28, '#475569', true);
        }
        // Continuous 3D Inner Rail: West Stair Sloped -> N/S Sky-Bridge Inner Edge -> East Stair Sloped!
        H.addGuardrailPath([
            [-13.22, 0.32, sz * 10.74], [-13.22, 5.00, sz * 19.38],
            [13.22, 5.00, sz * 19.38], [13.22, 0.32, sz * 10.74]
        ], 5.00, 1.02, true);
        // Continuous Outer U-Rail: West Outer Lip -> N/S Sky-Bridge Outer Edge -> East Outer Lip!
        H.addGuardrailPath([
            [-13.22, sz * 24.00], [-13.22, sz * 23.34], [13.22, sz * 23.34], [13.22, sz * 24.00]
        ], 5.00, 1.02, true);
    }
    for (const sx of [-1, 1]) {
        const bx = sx * 19.80;
        H.addBox(bx, 4.76, 0, 4.00, 0.24, 23.20, '#f5f0e6', true);
        H.addBox(bx - 1.85, 4.60, 0, 0.24, 0.16, 23.20, '#334155', false);
        H.addBox(bx + 1.85, 4.60, 0, 0.24, 0.16, 23.20, '#334155', false);
        for (const pz of [-4.6, 4.6]) {
            H.addCyl(bx - 1.65, 0.32, pz, 0.22, 4.28, '#475569', true);
            H.addCyl(bx + 1.65, 0.32, pz, 0.22, 4.28, '#475569', true);
        }
        // ONE UNBROKEN CONTINUOUS INNER RAIL: South Straight -> Smooth r=2.16m Curve -> E/W Bridge -> Smooth Curve -> North Straight!
        const innerPts = [[sx * 15.64, 19.38]];
        const arcSteps = 18;
        const rRail = 2.16; // centerline of 0.08 m glass sitting flush on the r=2.20 m deck curve!
        // South curve: center (sx*17.80, +13.80), sweeping from (sx*15.64, +13.80) to (sx*17.80, +11.64)
        for (let k = 0; k <= arcSteps; k++) {
            const ang = (k / arcSteps) * (Math.PI * 0.5);
            innerPts.push([sx * (17.80 - Math.cos(ang) * rRail), 13.80 - Math.sin(ang) * rRail]);
        }
        // North curve: center (sx*17.80, -13.80), sweeping from (sx*17.80, -11.64) to (sx*15.64, -13.80)
        for (let k = 0; k <= arcSteps; k++) {
            const ang = (k / arcSteps) * (Math.PI * 0.5);
            innerPts.push([sx * (17.80 - Math.sin(ang) * rRail), -13.80 + Math.cos(ang) * rRail]);
        }
        innerPts.push([sx * 15.64, -19.38]);
        H.addGuardrailPath(innerPts, 5.00, 1.02, true);
        // Continuous Outer U-Rail: South Outer Lip -> E/W Sky-Bridge Outer Edge -> North Outer Lip!
        H.addGuardrailPath([
            [sx * 24.00, 11.64], [sx * 21.76, 11.64], [sx * 21.76, -11.64], [sx * 24.00, -11.64]
        ], 5.00, 1.02, true);
    }

    H.addSign(0, 8.0, -23.5, 11.2, 1.25, 0, 1, 'MODULE 2 • OVERWALK CONVEX ROUNDABOUT', 'SMOOTH CURVES • MOUNTABLE TRUCK APRON • 5.0 m 360° SKY-RING', '#22d3ee');
    H.addPointLight(0, 10.5, 0, 0xe0f2fe, 2.2, 46);
    H.addPointLight(-17, 8.6, 17, 0xfef3c7, 1.4, 26);
    H.addPointLight(17, 8.6, -17, 0xfef3c7, 1.4, 26);
    H.addPointLight(0, 3.8, 0, 0xfde68a, 1.3, 24);

    H.addPortal(0, 5.00, -21.38, 'MODULE 3 • PARKING GARAGE', '#22d3ee');
    H.addTrigger('ump_m2_next', 0, -21.38, 1.4, 1.4, () => api.nextStage(), true, 4.4, 7.6);

    return {
        ...H,
        skyColor: 0x0b1628,
        ambientColor: 0xdbeafe,
        ambientIntensity: 0.65,
        spawn: { x: -16.8, y: 5.00, z: 21.38, yaw: 0.65, pitch: -0.12 },
        objective: 'Walk the 5.0 m 360° Overwalk Sky-Ring overlooking the smooth Roundabout & Truck Apron, test the 24-step corner stairs, then enter the North Sky-Bridge portal.',
        openingDialogue: [
            {
                speaker: 'Concept Lab • The Overwalk — Module 2: Convex Roundabout',
                text: 'Upgraded to the 5.0 m Overwalk standard: 4.52 m semi clearance under all 4 Sky-Bridges, smooth C1-curved sidewalks & convex walls, plus a low beveled mountable truck apron around the central island so 53-ft trailers turn cleanly.'
            }
        ]
    };
}
