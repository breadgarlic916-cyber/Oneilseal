/**
 * File: src/world/holodeck/courses/overwalkBlocks/overwalkParkTerraces.js
 * Under-Tier Semicircular Arched Quiet Chess & Strategy Galleries (`y = -1.80..+1.36 m`, `3.16 m` clear),
 * North-East Dual Park Public Restrooms (`buildPublicRestroom`),
 * Upper Park Tier Social Gardens & Pergola Overlooks (`y = +1.60 m`), and
 * Dual 17-Step Wall-Hugging Grand Stairways (`5.00 ↔ 1.60 ↔ -1.80 m`) with spacious landings!
 * for Sim 3 • Module 10: Tier L Overwalk Sanctuary Park Block (`92 × 60 m`)
 */

import * as THREE from 'three';
import { getHolodeckTexture, applyExtrudeTileUVs } from '../../holodeckTextures.js';
import { addWallSpan } from '../../../architecture/roomTopology.js';
import { buildPublicRestroom } from '../../../architecture/prefabs/publicRestroom.js';

const Y0 = -1.80; // Sunken Level 0 Waterfront Sanctuary
const Y1 =  1.60; // Upper Park Tier (Mid-Terrace Social Garden & Overlook)
const Y2 =  5.00; // Level 2 Overwalk Promenade Rim

function addQuietChessTable(H, cx, y0, cz) {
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

function buildArchedFacadeGeo(xMin, xMax, archCenters, archR = 1.38, springY = 1.50, wallH = 3.16, depth = 0.40) {
    const shape = new THREE.Shape();
    shape.moveTo(xMin, 0);
    for (const cx of archCenters) {
        shape.lineTo(cx - archR, 0);
        shape.lineTo(cx - archR, springY);
        shape.absarc(cx, springY, archR, Math.PI, 0, true);
        shape.lineTo(cx + archR, 0);
    }
    shape.lineTo(xMax, 0);
    shape.lineTo(xMax, wallH);
    shape.lineTo(xMin, wallH);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 28 });
    geo.translate(0, 0, -depth * 0.5);
    applyExtrudeTileUVs(geo, 3.2);
    return geo;
}

function buildArchTrimGeo(archR = 1.38, trimW = 0.11, springY = 1.50, depth = 0.45) {
    const rIn = archR - 0.015;
    const rOut = archR + trimW;
    const shape = new THREE.Shape();
    shape.absarc(0, springY, rOut, Math.PI, 0, true);
    shape.absarc(0, springY, rIn, 0, Math.PI, false);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 28 });
    geo.translate(0, 0, -depth * 0.5);
    return geo;
}

function addMidTerracePergola(H, cx, y0, cz) {
    for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
            H.addBox(cx + sx * 3.90, y0, cz + sz * 1.65, 0.28, 2.85, 0.28, '#451a03', true);
        }
        H.addBox(cx + sx * 3.90, y0 + 2.85, cz, 0.24, 0.20, 3.90, '#78350f', false);
    }
    for (let rx = -3.2; rx <= 3.21; rx += 1.6) {
        H.addBox(cx + rx, y0 + 3.05, cz, 0.16, 0.14, 4.10, '#92400e', false);
    }
    for (const lx of [-2.0, 2.0]) {
        H.addBox(cx + lx, y0 + 2.52, cz, 0.28, 0.36, 0.28, '#fde68a', true, { emissive: '#fbbf24', emissiveIntensity: 1.45 });
    }
    H.addBox(cx - 1.8, y0, cz, 2.60, 0.46, 0.62, '#92400e', true);
    H.addBox(cx + 1.8, y0, cz, 2.60, 0.46, 0.62, '#92400e', true);
}

export function buildParkTerracesAndGalleries(H) {
    const wallTex = getHolodeckTexture('concrete_wall');
    const archWallMat = new THREE.MeshLambertMaterial({ color: '#ffffff', map: wallTex || null });
    const archTrimMat = new THREE.MeshLambertMaterial({ color: '#7b8a9c' });

    const southArchCenters = [-16.0, -9.0, -2.0, 5.0, 12.0];
    const northArchCenters = [-16.0, -9.0, -2.0, 5.0];
    const southFacadeGeo = buildArchedFacadeGeo(-26.0, 18.0, southArchCenters, 1.38, 1.50, 3.16, 0.40);
    const northFacadeGeo = buildArchedFacadeGeo(-26.0, 10.0, northArchCenters, 1.38, 1.50, 3.16, 0.40);
    const archTrimGeo = buildArchTrimGeo(1.38, 0.11, 1.50, 0.45);
    H.disposables.push(southFacadeGeo, northFacadeGeo, archTrimGeo, archWallMat, archTrimMat);

    H.withZone('park_terraces', (zTer) => {
        // =========================================================================
        // 1. UNDER-TIER SHELTERED SEMICIRCULAR ARCHED QUIET CHESS GALLERIES (`y = -1.80..+1.36 m`)
        // =========================================================================
        for (const sz of [-1, 1]) {
            const isSouth = sz === 1;
            const galX1 = isSouth ? 18.00 : 10.00;
            const galW = galX1 - (-26.00);
            const galCx = (-26.00 + galX1) * 0.5;

            // Grounded Floor Slab under the full `|z| = 16.80..25.90` terrace zone (`y = -2.04..-1.80 m`)
            H.addBox(0.0, -2.04, sz * 21.35, 83.80, 0.24, 9.10, '#dfd8ca', true);

            // Solid West & East Flanking Retaining Walls outside the arched gallery (`|z| = 16.80..17.20`)
            H.addBox(-33.95, Y0, sz * 17.00, 15.90, 3.16, 0.40, '#64748b', true);
            if (isSouth) {
                H.addBox(29.95, Y0, sz * 17.00, 23.90, 3.16, 0.40, '#64748b', true);
            } else {
                addWallSpan(H, {
                    axis: 'x', fixedCoord: -17.00, start: 10.00, end: 41.90, y0: Y0, h: 3.16, t: 0.40, color: '#64748b',
                    openings: [
                        { s0: 15.70, s1: 17.50, y0: Y0, y1: Y0 + 2.55, thresholdColor: '#94a3b8' },
                        { s0: 18.30, s1: 20.10, y0: Y0, y1: Y0 + 2.55, thresholdColor: '#94a3b8' }
                    ]
                });
            }

            // Back Masonry Wall behind Under-Tier Galleries & Restrooms (`|z| = 25.80, d = 0.20`, flush to `25.90` outer wall!)
            H.addBox(0.0, Y0, sz * 25.80, 83.80, 3.16, 0.20, '#475569', true);
            H.addBox(-25.91, Y0, sz * 21.45, 0.18, 3.16, 8.50, '#475569', true);
            H.addBox(galX1 - 0.09, Y0, sz * 21.45, 0.18, 3.16, 8.50, '#475569', true);

            // Warm Cedar Acoustic Wall Paneling + Glowing Ceiling Cove + Amber Wall Sconces inside Gallery!
            H.addBox(galCx, Y0 + 0.24, sz * 25.66, galW - 0.60, 2.50, 0.08, '#b48a60', true);
            H.addBox(galCx, Y0 + 3.09, sz * 21.45, galW - 2.00, 0.06, 0.30, '#fef3c7', false, { emissive: '#fde68a', emissiveIntensity: 1.35 });
            for (let lx = -22.0; lx <= galX1 - 3.0; lx += 6.0) {
                H.addBox(lx, Y0 + 1.95, sz * 25.57, 0.22, 0.40, 0.10, '#fde68a', true, { emissive: '#fbbf24', emissiveIntensity: 1.45 });
            }

            // Smooth Extruded Semicircular Arched Facade (`|z| = 17.00`) + Cast-Stone Arch Trim
            const facadeMesh = new THREE.Mesh(isSouth ? southFacadeGeo : northFacadeGeo, archWallMat);
            facadeMesh.position.set(0, Y0, sz * 17.00);
            zTer.add(facadeMesh);
            const centers = isSouth ? southArchCenters : northArchCenters;
            for (const acx of centers) {
                const trimMesh = new THREE.Mesh(archTrimGeo, archTrimMat);
                trimMesh.position.set(acx, Y0, sz * 17.00);
                zTer.add(trimMesh);
            }
            const piers = isSouth
                ? [[-26.0, -17.38], [-14.62, -10.38], [-7.62, -3.38], [-0.62, 3.62], [6.38, 10.62], [13.38, 18.0]]
                : [[-26.0, -17.38], [-14.62, -10.38], [-7.62, -3.38], [-0.62, 3.62], [6.38, 10.0]];
            for (const [px0, px1] of piers) {
                H.addCollider(px0, px1, Y0, Y0 + 3.16, sz * 16.80, sz * 17.20);
            }
            H.addSign(-5.50, Y0 + 2.45, sz * 16.72, 4.4, 0.48, 0, -sz,
                'QUIET CHESS & STRATEGY GALLERY', 'SHELTERED UNDER-TIER ARCHED LOUNGE', '#f59e0b');

            const tableXs = isSouth ? [-21.0, -14.0, -7.0, 0.0, 7.0, 14.0] : [-21.0, -14.0, -7.0, 0.0, 6.2];
            for (const tx of tableXs) {
                addQuietChessTable(H, tx, Y0, sz * 21.80);
            }

            // =========================================================================
            // 2. UPPER PARK TIER — SOCIAL GARDEN & PERGOLA OVERLOOK (`y = 1.36..1.60 m`)
            // =========================================================================
            H.addBox(0.0, 1.36, sz * 21.35, 83.80, 0.24, 9.10, '#e5ded0', true);

            // FLIGHT 2 — WALL-HUGGING STAIRWAY (`-1.80 → +1.60 m`, 17 steps × `0.20 m`, `x = +30.20..+37.00`)
            // Leaves a spacious `3.00 m` clear bottom landing zone (`x = +27.20..+30.20`) clear of the East Waterfall!
            for (let s = 0; s < 17; s++) {
                const topY = Y0 + (s + 1) * 0.20;
                H.addBox(30.40 + s * 0.40, Y0, sz * 15.75, 0.40, topY - Y0, 2.10, '#d6cfc2', true);
            }
            // Top Landing of Flight 2 (`x = +37.00..+39.40, |z| = 14.70..16.80`) + Grounded Support Pier
            H.addBox(38.20, 1.36, sz * 15.75, 2.40, 0.24, 2.10, '#e5ded0', true);
            H.addBox(38.20, Y0,   sz * 15.75, 2.40, 3.16, 2.10, '#475569', true);

            // FLIGHT 1 — WALL-HUGGING STAIRWAY (`+1.60 → +5.00 m`, 17 steps × `0.20 m`, `x = -25.20..-32.00`)
            // Leaves a wide `6.80 m` clear bottom landing zone (`x = -25.20..-18.40`) on the Upper Park Tier!
            for (let s = 0; s < 17; s++) {
                const topY = Y1 + (s + 1) * 0.20;
                H.addBox(-25.40 - s * 0.40, Y1, sz * 24.85, 0.40, topY - Y1, 2.10, '#d6cfc2', true);
            }
            // Top Landing of Flight 1 (`x = -34.40..-32.00, |z| = 23.80..25.90`) opening flush onto Level 2 Overwalk!
            H.addBox(-33.20, 4.76, sz * 24.85, 2.40, 0.24, 2.10, '#e5ded0', true);
            H.addBox(-33.20, Y1,   sz * 24.85, 2.40, 3.16, 2.10, '#475569', true);

            // UNIFIED CONTINUOUS 3D MITERED UPPER TIER + FLIGHT 2 BALUSTRADES (ZERO seams, ZERO overlap!)
            H.addGuardrailPath([[-41.86, Y1, sz * 16.86], [36.96, Y1, sz * 16.86]], Y1, 1.02, true);
            H.addGuardrailPath([
                [41.86, Y1, sz * 16.86], [39.46, Y1, sz * 16.86], [39.46, Y1, sz * 14.62],
                [37.00, Y1, sz * 14.62], [30.20, Y0, sz * 14.62]
            ], Y1, 1.02, true);

            // Upper Tier Lush Raised Emerald Lawns, Cherry-Blossom Trees, Waterfall Head-Weirs & Timber Pergolas!
            H.addBox(-36.6, Y1, sz * 20.10,  8.4, 0.12, 3.8, '#16a34a', false);
            H.addBox(  0.0, Y1, sz * 21.80, 11.6, 0.12, 4.8, '#16a34a', false);
            H.addBox( 34.0, Y1, sz * 21.80, 11.0, 0.12, 4.8, '#16a34a', false);
            for (const [tx, tz, pink] of [[-37.8, 20.2, true], [-32.4, 20.2, false], [-3.8, 22.4, true], [3.8, 22.4, true], [31.5, 22.4, false], [37.5, 22.4, true]]) {
                H.addCyl(tx, Y1 + 0.12, sz * tz, 0.14, 2.15, '#4a3220', true, {}, 8);
                H.addCyl(tx, Y1 + 2.27, sz * tz, 1.35, 1.15, pink ? '#f9a8d4' : '#22c55e', false, {}, 10);
            }
            addMidTerracePergola(H, -14.5, Y1, sz * 21.40);
            addMidTerracePergola(H,  14.5, Y1, sz * 21.40);
            // Upper Tier Waterfall Head-Weir Basins feeding the 3.04 m waterfalls at `x = -30.50` & `+25.60`
            for (const wx of [-30.50, 25.60]) {
                H.addBox(wx, Y1,        sz * 17.70, 3.10, 0.22, 1.30, '#475569', false);
                H.addBox(wx, Y1 + 0.22, sz * 17.70, 2.50, 0.04, 0.90, '#38bdf8', false, { emissive: '#0ea5e9', emissiveIntensity: 1.15 });
            }
            H.addSign(0.0, 3.95, sz * 25.80, 7.6, 0.56, 0, -sz,
                'UPPER PARK TIER • SOCIAL GARDEN & PERGOLA OVERLOOK', 'BLOSSOM LAWNS • WATERFALL WEIRS • DESCEND TO SUNKEN SANCTUARY (-1.8 M)', '#34d399');

            H.addPointLight(-14.5, Y1 + 2.6, sz * 21.4, 0xfde68a, 0.65, 26);
            H.addPointLight( 14.5, Y1 + 2.6, sz * 21.4, 0xfde68a, 0.65, 26);
            H.addPointLight( -5.0, Y0 + 2.3, sz * 21.4, 0xfde68a, 0.72, 26);
        }

        // =========================================================================
        // 3. NORTH-EAST UNDER-TIER DUAL PARK PUBLIC RESTROOMS (`y = -1.80..+1.36 m`)
        // =========================================================================
        H.addBox(12.09, Y0, -21.45, 0.18, 3.16, 8.50, '#cbd5e1', true);
        H.addBox(17.90, Y0, -21.45, 0.18, 3.16, 8.50, '#cbd5e1', true);
        H.addBox(23.71, Y0, -21.45, 0.18, 3.16, 8.50, '#cbd5e1', true);
        buildPublicRestroom(H, {
            label: 'Park West Restroom', x0: 12.18, x1: 17.81, z0: -25.70, z1: -17.20, yBase: Y0, height: 3.16,
            stallSide: '-x', entrySide: '+z', stallCount: 3, sinkCount: 3, includeAccessibleStall: true, vestibuleDepth: 1.85,
            concourseSign: { along: 14.8, frontFaceZ: -16.80, title: 'PARK RESTROOMS • WEST', subtitle: '3 STALLS • ACCESSIBLE • SINKS', accent: '#38bdf8' }
        });
        buildPublicRestroom(H, {
            label: 'Park East Restroom', x0: 17.99, x1: 23.62, z0: -25.70, z1: -17.20, yBase: Y0, height: 3.16,
            stallSide: '+x', entrySide: '+z', stallCount: 3, sinkCount: 3, includeAccessibleStall: true, vestibuleDepth: 1.85,
            concourseSign: { along: 21.0, frontFaceZ: -16.80, title: 'PARK RESTROOMS • EAST', subtitle: '3 STALLS • ACCESSIBLE • SINKS', accent: '#38bdf8' }
        });

        // =========================================================================
        // 4. UNIFIED INNER LEVEL 2 OVERWALK RIM + FLIGHT 1 BALUSTRADES (ZERO seams!)
        // =========================================================================
        H.addGuardrailPath([
            [-25.20, Y1,  23.72], [-32.00, Y2,  23.72], [-34.46, Y2,  23.72], [-34.46, Y2,  25.96],
            [-41.96, Y2,  25.96], [-41.96, Y2, -25.96],
            [-34.46, Y2, -25.96], [-34.46, Y2, -23.72], [-32.00, Y2, -23.72], [-25.20, Y1, -23.72]
        ], Y2, 1.02, true);
        H.addGuardrailPath([
            [-31.94, Y2,  25.96], [41.96, Y2,  25.96], [41.96, Y2, -25.96], [-31.94, Y2, -25.96]
        ], Y2, 1.02, true);
    });
}
