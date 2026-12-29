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

function buildSmoothConvexWallGeo(radius = 4.0, height = 3.04, mirrorX = false) {
    // True smooth quarter-circle convex retaining wall under the Bridge-Approach Wing (|X|=15.6..24, Z=11.6..15.6)
    // Always uses positive-determinant rigid rotation (no negative scale -> crisp outward lighting normals!)
    const cx = mirrorX ? -19.60 : 19.60;
    const cz = 15.60;
    const shape = new THREE.Shape();
    if (!mirrorX) {
        shape.moveTo(24.0, -cz);
        shape.lineTo(cx - radius, -cz); // (15.60, -15.60)
        shape.absarc(cx, -cz, radius, Math.PI, Math.PI / 2, true); // smooth convex sweep to (19.60, -11.60)
        shape.lineTo(24.0, -(cz - radius));
    } else {
        shape.moveTo(-24.0, -(cz - radius));
        shape.lineTo(cx, -(cz - radius)); // (-19.60, -11.60)
        shape.absarc(cx, -cz, radius, Math.PI / 2, 0, true); // smooth convex sweep to (-15.60, -15.60)
        shape.lineTo(-24.0, -cz);
    }
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 32 });
    geo.rotateX(-Math.PI / 2);
    return geo;
}

function buildSmoothConvexWallTrimGeo(radius = 4.04, thickness = 0.06, height = 0.10, mirrorX = false) {
    const cx = mirrorX ? -19.60 : 19.60;
    const cz = 15.60;
    const shape = new THREE.Shape();
    if (!mirrorX) {
        shape.absarc(cx, -cz, radius, Math.PI, Math.PI / 2, true);
        shape.absarc(cx, -cz, radius - thickness, Math.PI / 2, Math.PI, false);
    } else {
        shape.absarc(cx, -cz, radius, Math.PI / 2, 0, true);
        shape.absarc(cx, -cz, radius - thickness, 0, Math.PI / 2, false);
    }
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 32 });
    geo.rotateX(-Math.PI / 2);
    return geo;
}

export function buildTwoTierRoundaboutStage(api) {
    const H = createHolodeckBuilder();
    H.addHolodeckFloor(76, 0, '#070e1a', '#1e293b');

    // ---- LEVEL 0: SUNKEN 4-WAY ROUNDABOUT (`y = 0.08 m`) WITH LOW CLEAR-SIGHTLINE ISLAND ----
    H.addBox(0, 0.00, 0, 48, 0.08, 48, '#1e293b', true);
    // Crisp low central island (`r = 4.4 m`, max height `0.42 m` — ZERO tall walls blocking driver view!)
    H.addCyl(0, 0.08, 0, 4.4, 0.22, '#94a3b8', true, {}, 48);
    H.addCyl(0, 0.30, 0, 3.9, 0.12, '#15803d', false, {}, 48);
    H.addCyl(0, 0.31, 0, 4.18, 0.04, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 0.7 }, 48);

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

    // ---- SMOOTH C1-CONTINUOUS LEVEL 1 ROUNDABOUT SIDEWALK, CURB & CONVEX WALLS (4-FOLD SYMMETRIC) ----
    const sidewalkGeo = buildSmoothQuadrantSidewalkGeo(0.32);
    const curbGeo = buildSmoothQuadrantCurbGeo(0.24, 0.265);
    const convexWallPosGeo = buildSmoothConvexWallGeo(4.0, 3.04, false);
    const convexWallNegGeo = buildSmoothConvexWallGeo(4.0, 3.04, true);
    const convexTrimPosGeo = buildSmoothConvexWallTrimGeo(4.04, 0.06, 0.10, false);
    const convexTrimNegGeo = buildSmoothConvexWallTrimGeo(4.04, 0.06, 0.10, true);
    const sidewalkMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.76, metalness: 0.06 });
    const curbMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.68, metalness: 0.08 });
    const wallMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.72, metalness: 0.08 });
    const trimMat = new THREE.MeshStandardMaterial({
        color: '#fde68a', roughness: 0.4, metalness: 0.1, emissive: '#f59e0b', emissiveIntensity: 0.75
    });
    H.disposables.push(
        sidewalkGeo, curbGeo, convexWallPosGeo, convexWallNegGeo, convexTrimPosGeo, convexTrimNegGeo,
        sidewalkMat, curbMat, wallMat, trimMat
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

            // ---- CONVEX TIER-1 → TIER-2 CORNER RETAINING WALL (`y = 0.32..3.36`) ----
            // Solid inner corner podium (`15.6..24.0`) + true smooth quarter-circle convex retaining wall under Bridge-Approach Wing!
            H.addBox(sx * 19.8, 0.32, sz * 19.8, 8.4, 3.04, 8.4, '#64748b', true);
            const isMirror = (sx * sz) < 0;
            const rotY = sz < 0 ? Math.PI : 0;
            const wallMesh = new THREE.Mesh(isMirror ? convexWallNegGeo : convexWallPosGeo, wallMat);
            wallMesh.position.y = 0.32;
            wallMesh.rotation.y = rotY;
            H.group.add(wallMesh);
            const trimMesh = new THREE.Mesh(isMirror ? convexTrimNegGeo : convexTrimPosGeo, trimMat);
            trimMesh.position.y = 1.35;
            trimMesh.rotation.y = rotY;
            H.group.add(trimMesh);
            // Solid collider tucked cleanly inside the convex wing wall (`17.6..24.0, 11.6..15.6`)
            H.addCollider(sx * 17.6, sx * 24.0, 0.32, 3.36, sz * 11.6, sz * 15.6);
            // Warm architectural horizontal accent strips along the straight retaining faces
            H.addBox(sx * 15.55, 1.35, sz * 19.8, 0.06, 0.10, 8.0, '#fde68a', false, { emissive: '#f59e0b', emissiveIntensity: 0.75 });
            H.addBox(sx * 21.8, 1.35, sz * 11.55, 4.3, 0.10, 0.06, '#fde68a', false, { emissive: '#f59e0b', emissiveIntensity: 0.75 });

            // ---- CENTRAL CORNER STAIRWAY DESCENDING FROM LEVEL 2 (`3.60`) TO LEVEL 1 CURVED WALKWAY (`0.32`) ----
            for (let s = 0; s < 16; s++) {
                const topY = 0.32 + (s + 1) * 0.205; // 0.525 .. 3.60 m
                const stepZ = sz * (11.63 + s * 0.46); // 11.63 .. 18.53 (ends flush at 18.76!)
                H.addBox(sx * 14.40, 0.32, stepZ, 2.40, topY - 0.32, 0.46, '#d6cfc2', true);
                H.addGlass(sx * 13.22, topY, stepZ, 0.06, 0.96, 0.46, false, '#bae6fd');
            }

            // ---- LEVEL 2 CORNER MEZZANINE DECK (`y = 3.36..3.60`, strictly disjoint -> ZERO z-fighting!) ----
            // 1) Main Outer Corner Plaza (`|x| = 15.60..24.00`, `|z| = 15.60..24.00`, `w = 8.40, d = 8.40`)
            H.addBox(sx * 19.80, 3.36, sz * 19.80, 8.40, 0.24, 8.40, '#e5ded0', true);
            // 2) Stair-Top Landing Pad (`|x| = 13.20..15.60`, `|z| = 18.76..24.00`, meets Step 15 flush at 18.76!)
            H.addBox(sx * 14.40, 3.36, sz * 21.38, 2.40, 0.24, 5.24, '#e5ded0', true);
            // 3) Bridge-Approach Wing North/South (`|x| = 15.60..24.00`, `|z| = 11.60..15.60` -> meets E/W Sky-Bridges!)
            H.addBox(sx * 19.80, 3.36, sz * 13.60, 8.40, 0.24, 4.00, '#e5ded0', true);

            // Glass Mezzanine Balustrades guarding ONLY open drop-offs (100% OPEN at all 4 Sky-Bridges & Stair Tops!)
            // 1) Along `|x| = 15.62`, guarding the open drop beside the stairs & bridge approach (`|z| = 11.60..18.76`)
            H.addGlass(sx * 15.62, 3.60, sz * 15.18, 0.08, 1.02, 7.16, true, '#bae6fd');
            H.addBox(sx * 15.62, 4.62, sz * 15.18, 0.11, 0.06, 7.16, '#78350f', false);
            // 2) Along `|x| = 13.22`, flanking the North/South Sky-Bridge entrance (`|z| = 19.38..23.38` WIDE OPEN!)
            for (const [rz, rl] of [[19.07, 0.62], [23.69, 0.62]]) {
                H.addGlass(sx * 13.22, 3.60, sz * rz, 0.08, 1.02, rl, true, '#bae6fd');
                H.addBox(sx * 13.22, 4.62, sz * rz, 0.11, 0.06, rl, '#78350f', false);
            }
            // 3) Along `|z| = 11.62`, flanking the East/West Sky-Bridge entrance (`|x| = 17.80..21.80` WIDE OPEN!)
            for (const [rx, rw] of [[16.70, 2.20], [22.90, 2.20]]) {
                H.addGlass(sx * rx, 3.60, sz * 11.62, rw, 1.02, 0.08, true, '#bae6fd');
                H.addBox(sx * rx, 4.62, sz * 11.62, rw, 0.06, 0.11, '#78350f', false);
            }

            // Corner Storefront Buildings seated back cleanly on the outer rim (`|x| = 21.8, |z| = 21.8`)
            H.addBox(sx * 21.8, 3.60, sz * 21.8, 4.2, 5.6, 4.2, '#ebe3d3', true);
            H.addBox(sx * 21.8, 9.20, sz * 21.8, 4.4, 0.28, 4.4, '#334155', false);
            H.addGlass(sx * 19.66, 4.0, sz * 21.8, 0.08, 3.2, 3.2, false, '#fef3c7');
            H.addGlass(sx * 21.8, 4.0, sz * 19.66, 3.2, 3.2, 0.08, false, '#fef3c7');
            H.addBox(sx * 19.64, 7.5, sz * 21.8, 0.12, 0.55, 3.6, sx * sz > 0 ? '#38bdf8' : '#f59e0b', false, {
                emissive: sx * sz > 0 ? '#0ea5e9' : '#d97706', emissiveIntensity: 0.85
            });
        }
    }

    // ---- 4 LEVEL-2 PEDESTRIAN SKY-BRIDGES FORMING A COMPLETE 360° MEZZANINE RING OVER THE ROUNDABOUT ----
    // North & South Sky-Bridges spanning `x = -13.20..+13.20` (`w = 26.40`) at `z = ±21.38` (`d = 4.00`)
    for (const sz of [-1, 1]) {
        const bz = sz * 21.38;
        H.addBox(0, 3.36, bz, 26.40, 0.24, 4.00, '#f5f0e6', true);
        H.addBox(0, 3.14, bz - 1.85, 26.40, 0.22, 0.24, '#334155', false);
        H.addBox(0, 3.14, bz + 1.85, 26.40, 0.22, 0.24, '#334155', false);
        for (const px of [-4.6, 4.6]) {
            H.addCyl(px, 0.32, bz - 1.65, 0.22, 2.82, '#475569', true);
            H.addCyl(px, 0.32, bz + 1.65, 0.22, 2.82, '#475569', true);
        }
        for (const rOff of [-1.96, 1.96]) {
            H.addGlass(0, 3.60, bz + rOff, 26.30, 1.04, 0.08, true, '#bae6fd');
            H.addBox(0, 4.64, bz + rOff, 26.30, 0.06, 0.11, '#78350f', false);
        }
    }
    // East & West Sky-Bridges spanning `z = -11.60..+11.60` (`d = 23.20`) at `x = ±19.80` (`w = 4.00`)
    for (const sx of [-1, 1]) {
        const bx = sx * 19.80;
        H.addBox(bx, 3.36, 0, 4.00, 0.24, 23.20, '#f5f0e6', true);
        H.addBox(bx - 1.85, 3.14, 0, 0.24, 0.22, 23.20, '#334155', false);
        H.addBox(bx + 1.85, 3.14, 0, 0.24, 0.22, 23.20, '#334155', false);
        for (const pz of [-4.6, 4.6]) {
            H.addCyl(bx - 1.65, 0.32, pz, 0.22, 2.82, '#475569', true);
            H.addCyl(bx + 1.65, 0.32, pz, 0.22, 2.82, '#475569', true);
        }
        for (const rOff of [-1.96, 1.96]) {
            H.addGlass(bx + rOff, 3.60, 0, 0.08, 1.04, 23.10, true, '#bae6fd');
            H.addBox(bx + rOff, 4.64, 0, 0.11, 0.06, 23.10, '#78350f', false);
        }
    }

    H.addSign(0, 6.4, -23.5, 10.4, 1.25, 0, 1, 'MODULE 2 • TWO-TIER CONVEX ROUNDABOUT', 'LOW CLEAR ISLAND • WIDE L1 SIGHTLINES • 360° L2 SKY-RING', '#22d3ee');
    H.addPointLight(0, 9.0, 0, 0xe0f2fe, 2.1, 42);
    H.addPointLight(-17, 7.2, 17, 0xfef3c7, 1.4, 24);
    H.addPointLight(17, 7.2, -17, 0xfef3c7, 1.4, 24);
    H.addPointLight(0, 3.2, 0, 0xfde68a, 1.2, 22);

    H.addPortal(0, 3.60, -21.38, 'MODULE 3 • PARKING GARAGE', '#22d3ee');
    H.addTrigger('ump_m2_next', 0, -21.38, 1.4, 1.4, () => api.nextStage(), true, 3.0, 6.2);

    return {
        ...H,
        skyColor: 0x0b1628,
        ambientColor: 0xdbeafe,
        ambientIntensity: 0.65,
        spawn: { x: -16.8, y: 3.60, z: 21.38, yaw: 0.65, pitch: -0.08 },
        objective: 'Walk the 360° Level 2 Sky-Ring overlooking the sunken Roundabout, test any of the 4 corner stairs down to Level 1, then enter the North Sky-Bridge portal.',
        openingDialogue: [
            {
                speaker: 'Concept Lab • Module 2: Two-Tier Convex Roundabout',
                text: 'Two-Tier 4-way rotary loaded: low 0.42 m central island for unobstructed driver visibility, wide curved Level 1 roadside walkways, convex corner retaining walls with central descending stairs, and a full 360° Level 2 Sky-Ring overhead!'
            }
        ]
    };
}
