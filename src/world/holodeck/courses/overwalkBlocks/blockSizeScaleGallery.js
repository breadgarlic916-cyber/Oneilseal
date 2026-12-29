/**
 * File: src/world/holodeck/courses/overwalkBlocks/blockSizeScaleGallery.js
 * Hall 1D Concept Lab — Sim 3: Overwalk Block & Structure Predesign
 * Module 1: Block Size vs. Structure Scale Gallery (1:5 Side-by-Side + 1:1 Floor Grid + +5.0 m Overwalk Balcony)
 *
 * Gives the designer an immediate, accurate spatial sense of how much buildable room each
 * standardized Overwalk block tier provides (after subtracting the 4.1 m perimeter Level 2
 * Overwalk sidewalk on all 4 sides) across 3 live-switchable architectural programs ([E]):
 *   - Mode 0: RESIDENTIAL & HOUSING FIT (Townhouses, Detached Commons, 5-Star Courtyard Apts, Twin Towers)
 *   - Mode 1: COMMERCIAL, RETAIL & MIXED-USE FIT (Corner Cafes, Arcade Court, Supermarket+Tower, Regional Mall)
 *   - Mode 2: CIVIC, PARKS & LANDMARK FIT (Rim Pavilion, Clinic/Transit, Twin Annexes, City Hall + Grassy Promenade)
 *
 * Room 2B QA Compliance (`INT-01..03`):
 *   - Strict >= 20 mm stepped heights on every plinth/deck/outline layer -> zero z-fighting
 *   - Single continuous mitered glass balustrade via `addGuardrailPath` -> zero glass overlap seams
 *   - Auto-fitted signs facing viewer normals -> zero backwards or clipped text
 */

import * as THREE from 'three';
import { createHolodeckBuilder } from '../../holodeckBuilder.js';

const SCALE = 0.20; // Shared 1:5 precision architectural model scale (`1 m` model = `5 m` real Overwalk city!)

const BLOCK_TIERS = [
    {
        key: 'S',
        code: 'TIER S • COMPACT / RIM',
        grossW: 44, grossD: 36,
        netW: 35.8, netD: 27.8,
        netArea: '995 m²',
        cx: -32.0,
        accent: '#f59e0b',
        modes: [
            '3 ROW TOWNHOUSES (9×11 m) + REAR PATIO',
            '2 BOUTIQUE SHOPS (14×12 m) + CAFE PLAZA',
            'RIM OVERLOOK PAVILION & SHADE GROVE'
        ]
    },
    {
        key: 'M',
        code: 'TIER M • STANDARD BLOCK',
        grossW: 64, grossD: 48,
        netW: 55.8, netD: 39.8,
        netArea: '2,221 m²',
        cx: -17.2,
        accent: '#34d399',
        modes: [
            '6 DETACHED HOMES (11×9 m) + 26×18 m COMMONS',
            '4 ARCADE SHOPS (20×14 m) + MARKET COURT',
            'NEIGHBORHOOD CLINIC / TRANSIT + PLAZA'
        ]
    },
    {
        key: 'L',
        code: 'TIER L • AVENUE / TOWER',
        grossW: 92, grossD: 60,
        netW: 83.8, netD: 51.8,
        netArea: '4,341 m²',
        cx: 2.4,
        accent: '#38bdf8',
        modes: [
            '5-STAR COURTYARD APARTMENTS (78×44 m)',
            'SUPERMARKET (44×34 m) + 8F OFFICE TOWER',
            'TWIN CIVIC ANNEXES + SCULPTURE GARDEN'
        ]
    },
    {
        key: 'XL',
        code: 'TIER XL • CIVIC / ANCHOR',
        grossW: 132, grossD: 92,
        netW: 123.8, netD: 83.8,
        netArea: '10,375 m²',
        cx: 28.8,
        accent: '#c084fc',
        modes: [
            'TWIN 14F TOWERS (30×30 m) + BLOCK PARK',
            'REGIONAL SHOPPING MALL (108×68 m)',
            'CITY HALL (68×56 m) + 28 m PROMENADE'
        ]
    }
];

const MODE_META = [
    {
        title: 'MODE 1 OF 3 • RESIDENTIAL & HOUSING FIT',
        subtitle: 'PRESS [E] TO SWITCH -> COMMERCIAL / MIXED-USE',
        accent: '#34d399',
        speaker: 'Sim 3 • Module 1 — Mode 1: Residential & Housing Fit',
        dialogue: 'Comparing all 4 Overwalk block sizes for Housing: Tier S fits 3 townhouses; Tier M fits 6 full-size homes around a Commons; Tier L fits a 5-Star Courtyard Apartment Quadrangle wrapping a 44 × 22 m garden; Tier XL fits twin 14-story landmark towers + park.'
    },
    {
        title: 'MODE 2 OF 3 • COMMERCIAL, RETAIL & MIXED-USE FIT',
        subtitle: 'PRESS [E] TO SWITCH -> CIVIC & LANDMARKS',
        accent: '#38bdf8',
        speaker: 'Sim 3 • Module 1 — Mode 2: Commercial & Mixed-Use Fit',
        dialogue: 'Commercial & Retail envelopes: Tier S holds corner cafés; Tier M holds 4 arcade shops around a market court; Tier L fits a full Supermarket + 8-story Office Tower; Tier XL cleanly holds our entire 108 × 68 m Regional Shopping Mall with perimeter Overwalk!'
    },
    {
        title: 'MODE 3 OF 3 • CIVIC, PARKS & LANDMARK FIT',
        subtitle: 'PRESS [E] TO SWITCH -> RESIDENTIAL & HOUSING',
        accent: '#c084fc',
        speaker: 'Sim 3 • Module 1 — Mode 3: Civic & Landmark Fit',
        dialogue: 'Civic & Public Landmarks: Tier S becomes curved-rim Overlook Pavilions; Tier M holds a neighborhood transit/clinic hub; Tier L fits twin museum/civic wings; Tier XL gives City Hall (68 × 56.5 m) or Central Library a full 28 m deep Grassy Civic Promenade!'
    }
];

/**
 * Add a real-world-scaled box `(wM × hM × dM)` centered at `(cx + offX*SCALE, deckY + yOffM*SCALE, cz + offZ*SCALE)`
 * into a specific mode's `THREE.Group` so toggling modes is instant and zero-allocation.
 */
function addScaledBox(parent, disposables, matCache, cx, deckY, cz, offX, yOffM, offZ, wM, hM, dM, color, opts = {}) {
    const w = wM * SCALE, h = hM * SCALE, d = dM * SCALE;
    const key = `${color}|${opts.opacity ?? 1}|${opts.emissive ?? ''}`;
    let mat = matCache.get(key);
    if (!mat) {
        const params = { color: new THREE.Color(color), roughness: opts.rough ?? 0.65, metalness: opts.metal ?? 0.10 };
        if (opts.opacity != null && opts.opacity < 1) {
            params.transparent = true;
            params.opacity = opts.opacity;
            params.depthWrite = false;
        }
        if (opts.emissive) {
            params.emissive = new THREE.Color(opts.emissive);
            params.emissiveIntensity = opts.emissiveIntensity ?? 0.5;
        }
        mat = new THREE.MeshStandardMaterial(params);
        matCache.set(key, mat);
        disposables.push(mat);
    }
    const geo = new THREE.BoxGeometry(w, h, d);
    disposables.push(geo);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cx + offX * SCALE, deckY + (yOffM + hM * 0.5) * SCALE, cz + offZ * SCALE);
    parent.add(mesh);
    return mesh;
}

function buildModeStructures(modeIdx, disposables, matCache, rowZ, deckY) {
    const grp = new THREE.Group();
    const box = (cx, ox, oy, oz, w, h, d, col, opts) =>
        addScaledBox(grp, disposables, matCache, cx, deckY, rowZ, ox, oy, oz, w, h, d, col, opts);

    const cxS = BLOCK_TIERS[0].cx;
    const cxM = BLOCK_TIERS[1].cx;
    const cxL = BLOCK_TIERS[2].cx;
    const cxXL = BLOCK_TIERS[3].cx;

    if (modeIdx === 0) {
        // ---- MODE 0: RESIDENTIAL & HOUSING FIT ----
        // Tier S (35.8 × 27.8 net): 3 Row Townhouses (9.5×11 m) + rear green patio
        for (const ox of [-10.8, 0, 10.8]) {
            box(cxS, ox, 0, -5.5, 9.2, 8.5, 11.2, '#f1e7d8');
            box(cxS, ox, 8.5, -5.5, 9.6, 0.7, 11.6, '#475569');
        }
        box(cxS, 0, 0, 7.6, 29.0, 0.5, 8.2, '#16a34a');

        // Tier M (55.8 × 39.8 net): 6 Full-Size Houses (11×9 m) encircling a 26×18 m Green Commons + Fountain!
        for (const ox of [-15.5, 0, 15.5]) {
            for (const oz of [-13.5, 13.5]) {
                box(cxM, ox, 0, oz, 11.2, 6.8, 9.0, '#f1e7d8');
                box(cxM, ox, 6.8, oz, 11.8, 0.7, 9.6, '#b45309');
            }
        }
        box(cxM, 0, 0, 0, 32.0, 0.4, 15.0, '#16a34a');
        box(cxM, 0, 0.4, 0, 5.4, 0.8, 5.4, '#38bdf8', { emissive: '#0284c7', emissiveIntensity: 0.45 });

        // Tier L (83.8 × 51.8 net): 5-Star Courtyard Apartment Quadrangle (78×44 m O-ring, 6 floors = 21 m!) + Garden Pool
        box(cxL, 0, 0, -15.5, 76.0, 21.0, 13.0, '#e2e8f0');
        box(cxL, 0, 0,  15.5, 76.0, 21.0, 13.0, '#e2e8f0');
        box(cxL, -31.5, 0, 0, 13.0, 18.0, 18.0, '#cbd5e1');
        box(cxL,  31.5, 0, 0, 13.0, 18.0, 18.0, '#cbd5e1');
        // Penthouse glass terraces
        box(cxL, 0, 21.0, -15.5, 68.0, 3.2, 9.5, '#bae6fd', { opacity: 0.52 });
        box(cxL, 0, 21.0,  15.5, 68.0, 3.2, 9.5, '#bae6fd', { opacity: 0.52 });
        // Lush central botanical hotel courtyard & lap pool
        box(cxL, 0, 0, 0, 46.0, 0.4, 16.0, '#16a34a');
        box(cxL, 0, 0.4, 0, 24.0, 0.5, 7.0, '#0ea5e9', { emissive: '#0284c7', emissiveIntensity: 0.45 });

        // Tier XL (123.8 × 83.8 net): Twin 14-Story Landmark Residential Towers (30×30 m, 46 m tall) + 2F Podium + Grand Park
        for (const ox of [-34.0, 34.0]) {
            box(cxXL, ox, 0, -6.0, 44.0, 7.5, 44.0, '#cbd5e1');
            box(cxXL, ox, 7.5, -6.0, 30.0, 38.5, 30.0, '#38bdf8');
            box(cxXL, ox, 46.0, -6.0, 26.0, 3.5, 26.0, '#e0f2fe', { opacity: 0.65 });
        }
        box(cxXL, 0, 0, 26.0, 110.0, 0.5, 22.0, '#16a34a');
        box(cxXL, 0, 0, -6.0, 20.0, 0.5, 42.0, '#15803d');
    } else if (modeIdx === 1) {
        // ---- MODE 1: COMMERCIAL, RETAIL & MIXED-USE FIT ----
        // Tier S: 2 Boutique Corner Shops (14×12 m) + Shaded Café Patio
        for (const ox of [-9.2, 9.2]) {
            box(cxS, ox, 0, -4.5, 14.2, 8.2, 13.0, '#f59e0b');
            box(cxS, ox, 8.2, -4.5, 14.8, 0.7, 13.6, '#334155');
        }
        box(cxS, 0, 0, 8.0, 26.0, 0.4, 7.5, '#cbd5e1');

        // Tier M: 4 Corner Arcade Storefronts (20×14 m) framing a cross-walk Market Square
        for (const ox of [-15.5, 15.5]) {
            for (const oz of [-10.5, 10.5]) {
                box(cxM, ox, 0, oz, 20.5, 9.5, 14.5, '#fbbf24');
                box(cxM, ox, 9.5, oz, 21.0, 0.7, 15.0, '#334155');
            }
        }
        box(cxM, 0, 0, 0, 11.0, 4.2, 11.0, '#bae6fd', { opacity: 0.45 });

        // Tier L: Full Supermarket Anchor (44×34 m) + 8-Story Office Tower (24×24 m) + Retail Arcade
        box(cxL, -16.5, 0, -2.0, 44.0, 10.5, 36.0, '#0ea5e9');
        box(cxL, -16.5, 10.5, -2.0, 44.8, 0.8, 36.8, '#1e293b');
        box(cxL, 24.5, 0, -6.0, 26.0, 28.0, 26.0, '#60a5fa');
        box(cxL, 24.5, 0, 15.5, 26.0, 8.5, 12.0, '#f59e0b');

        // Tier XL: Full Regional Shopping Mall (108×68 m) + Central Glazed Atrium & Entry Plazas!
        box(cxXL, 0, 0, -2.0, 108.0, 14.5, 66.0, '#e2e8f0');
        box(cxXL, 0, 14.5, -2.0, 74.0, 5.5, 22.0, '#bae6fd', { opacity: 0.50 });
        box(cxXL, 0, 14.5, -2.0, 109.0, 0.9, 67.0, '#334155');
        for (const ox of [-36, 0, 36]) {
            box(cxXL, ox, 0, 35.0, 22.0, 0.5, 8.0, '#16a34a');
        }
    } else {
        // ---- MODE 2: CIVIC, PARKS & LANDMARK FIT ----
        // Tier S: Rim Overlook Pavilion & Sculpted Shade Grove
        box(cxS, 0, 0, 0, 32.0, 0.4, 24.0, '#16a34a');
        box(cxS, 0, 0.4, 0, 12.0, 5.5, 10.0, '#cbd5e1');
        box(cxS, 0, 5.9, 0, 14.0, 0.8, 12.0, '#78350f');

        // Tier M: Neighborhood Clinic / Transit Hub (34×24 m) + Public Plaza
        box(cxM, 0, 0, -4.0, 36.0, 11.5, 24.0, '#e2e8f0');
        box(cxM, 0, 11.5, -4.0, 37.0, 0.9, 25.0, '#0284c7');
        box(cxM, 0, 0, 13.5, 42.0, 0.4, 9.0, '#22c55e');

        // Tier L: Twin Civic Museum / Annex Wings (32×38 m) + Central Sculpture Garden
        for (const ox of [-23.0, 23.0]) {
            box(cxL, ox, 0, 0, 31.0, 14.5, 40.0, '#e5ded0');
            box(cxL, ox, 14.5, 0, 32.0, 1.0, 41.0, '#475569');
        }
        box(cxL, 0, 0, 0, 14.0, 0.5, 42.0, '#16a34a');
        box(cxL, 0, 0.5, 0, 6.0, 4.5, 6.0, '#c084fc');

        // Tier XL: City Hall (68×56.5 m w/ Terrace) + Full 28 m Deep Grassy Civic Promenade!
        box(cxXL, 0, 0, -14.0, 68.0, 2.2, 54.0, '#d6cfc2'); // Raised Travertine Terrace
        box(cxXL, 0, 2.2, -14.0, 58.0, 12.5, 44.0, '#ebe3d3'); // City Hall Main Volume
        box(cxXL, 0, 14.7, -14.0, 16.0, 4.8, 16.0, '#bae6fd', { opacity: 0.55 }); // Skylight Rotunda Drum
        // 28 m Deep Lush Grassy Civic Promenade leading straight up to City Hall's Monumental Steps!
        box(cxXL, -26.0, 0, 26.0, 40.0, 0.5, 26.0, '#16a34a');
        box(cxXL,  26.0, 0, 26.0, 40.0, 0.5, 26.0, '#16a34a');
        box(cxXL, 0, 0, 26.0, 12.0, 0.55, 26.0, '#e5ded0'); // Monumental central stone promenade walk
    }

    return grp;
}

export function buildOverwalkBlockScaleGalleryStage(api) {
    const H = createHolodeckBuilder();
    H.addHolodeckFloor(150, 0, '#070e1a', '#1e293b');

    const ROW_Z = -8.0;
    const DECK_Y = 1.085;
    const modeGroups = [];
    const localMatCache = new Map();

    // =========================================================================
    // 1. FOUR SIDE-BY-SIDE OVERWALK BLOCK TIERS AT SHARED 1:5 ARCHITECTURAL SCALE
    // =========================================================================
    for (let i = 0; i < BLOCK_TIERS.length; i++) {
        const b = BLOCK_TIERS[i];
        const mW = b.grossW * SCALE;
        const mD = b.grossD * SCALE;
        const netW = b.netW * SCALE;
        const netD = b.netD * SCALE;

        // Stepped plinth stack (strict >= 20 mm vertical gaps -> ZERO z-fighting!)
        H.addBox(b.cx, 0.00, ROW_Z, mW + 1.4, 0.12, mD + 1.4, '#1e293b', true);  // Sunken street tray
        H.addBox(b.cx, 0.12, ROW_Z, mW - 0.12, 0.84, mD - 0.12, '#475569', true); // Under-block garage podium
        H.addBox(b.cx, 0.96, ROW_Z, mW, 0.08, mD, '#e5ded0', true);               // Level 2 Overwalk deck (+4.1 m wrap)
        // Net buildable structure envelope pad (inset 4.1 m on all 4 sides = 0.82 m at 1:5!)
        H.addBox(b.cx, 1.06, ROW_Z, netW, 0.025, netD, '#0f2942', false);

        // Clean perimeter rail trim around the Level 2 Overwalk edge (non-overlapping corner segments!)
        const rx = mW * 0.5 - 0.03;
        const rz = mD * 0.5 - 0.03;
        H.addBox(b.cx, 1.04, ROW_Z - rz, mW, 0.10, 0.05, b.accent, false);
        H.addBox(b.cx, 1.04, ROW_Z + rz, mW, 0.10, 0.05, b.accent, false);
        H.addBox(b.cx - rx, 1.04, ROW_Z, 0.05, 0.10, mD - 0.10, b.accent, false);
        H.addBox(b.cx + rx, 1.04, ROW_Z, 0.05, 0.10, mD - 0.10, b.accent, false);

        // Crisp front dimension pedestal sign facing +Z toward the viewing promenade
        const signZ = ROW_Z + mD * 0.5 + 1.65;
        H.addBox(b.cx, 0.00, signZ, 0.22, 1.35, 0.22, '#334155', true);
        H.addSign(
            b.cx, 1.95, signZ + 0.14,
            Math.min(11.5, Math.max(6.8, mW * 0.88)), 1.30,
            0, 1,
            `${b.code} (${b.grossW} × ${b.grossD} m)`,
            `NET PAD ${b.netW} × ${b.netD} m (${b.netArea})`,
            b.accent
        );

        // Overhead scale beacon sign floating cleanly above even the tallest 14-story XL towers!
        H.addSign(
            b.cx, 13.2, ROW_Z - mD * 0.5 - 0.8,
            Math.min(13.0, Math.max(7.2, mW * 0.90)), 1.35,
            0, 1,
            `${b.key} • ${b.grossW} × ${b.grossD} m GROSS`,
            `${b.netArea} BUILDABLE INSIDE 4.1 m OVERWALK`,
            b.accent
        );
    }

    // Build all 3 switchable structure massing modes (instant visibility toggle via [E]!)
    for (let m = 0; m < 3; m++) {
        const mg = buildModeStructures(m, H.disposables, localMatCache, ROW_Z, DECK_Y);
        mg.visible = (m === 0);
        H.group.add(mg);
        modeGroups.push(mg);
    }

    // Master Banner above the 4-Block Gallery (`z = -24.5`, facing `+Z`)
    H.addSign(
        0, 17.2, -24.5, 28.0, 2.35, 0, 1,
        'SIM 3 • MODULE 1 — OVERWALK BLOCK SIZE & STRUCTURE SCALE GALLERY (1:5)',
        'ELONGATED OVAL CITY (2,760 × 1,720 m) • PRESS [E] TO SWITCH RESIDENTIAL / COMMERCIAL / CIVIC MASSINGS',
        '#34d399'
    );

    // =========================================================================
    // 2. WALKABLE +5.00 m OVERWALK ELEVATED VIEWING BALCONY (`z = +20..+25.4`)
    //    Exact real-world Level 2 Overwalk deck height (+5.00 m via 25 × 0.20 m risers!)
    // =========================================================================
    const BAL_Y = 5.00;
    const BAL_Z = 22.8;
    // Main elevated viewing balcony slab (`26 m × 5.4 m`, `y = 4.76..5.00 m`) + structural columns
    H.addBox(0, 4.76, BAL_Z, 26.0, 0.24, 5.4, '#e5ded0', true);
    for (const sx of [-11.5, -4.5, 4.5, 11.5]) {
        for (const sz of [BAL_Z - 2.2, BAL_Z + 2.2]) {
            H.addBox(sx, 0.00, sz, 0.45, 4.76, 0.45, '#475569', true);
        }
    }
    // Smooth 25-step staircase centered on the North side (`x = -1.6..+1.6`, `z = +10.0..+20.0`, `y = 0 -> 5.00 m`)
    for (let s = 0; s < 25; s++) {
        const topY = (s + 1) * 0.20;
        const stepZ = 10.2 + s * 0.40;
        H.addBox(0, 0.00, stepZ, 3.2, topY, 0.40, '#d6cfc2', true);
    }
    // Continuous mitered Glass Balustrade around the +5.0 m Balcony (clean opening at `x ∈ [-1.62..+1.62]` on North face!)
    H.addGuardrailPath([
        [-1.62, BAL_Z - 2.66], [-12.96, BAL_Z - 2.66], [-12.96, BAL_Z + 2.66],
        [12.96, BAL_Z + 2.66], [12.96, BAL_Z - 2.66], [1.62, BAL_Z - 2.66]
    ], BAL_Y, 1.02, true);
    H.addSign(-6.2, 1.65, 12.2, 4.4, 0.72, 0, 1, 'CLIMB TO +5.0 m OVERWALK BALCONY', 'TRUE LEVEL 2 VIEW OF ALL 4 BLOCK TIERS', '#38bdf8');

    // =========================================================================
    // 3. ZONE B — TRUE 1:1 SCALE FOOTPRINT FLOOR GRID (`z = +54`, behind balcony!)
    //    Walk across actual real meters: 64 × 48 m Tier M Gross vs 44 × 36 m Tier S vs Real Buildings!
    // =========================================================================
    const GRID_Z = 54.0;
    // Outer 64 × 48 m Standard Tier M Gross Block (1:1 scale, `y = 0.02..0.04 m`)
    H.addBox(0, 0.02, GRID_Z, 64.0, 0.02, 48.0, '#334155', false);
    // Inner 55.8 × 39.8 m Net Buildable Pad (`y = 0.04..0.06 m`, leaving true 4.1 m Overwalk sidewalk all around!)
    H.addBox(0, 0.04, GRID_Z, 55.8, 0.02, 39.8, '#0f2942', false);
    // Nested 35.8 × 27.8 m Tier S Compact Net Pad (`y = 0.06..0.08 m`)
    H.addBox(0, 0.06, GRID_Z, 35.8, 0.02, 27.8, '#1e3a5f', false);
    // 1:1 True-Scale Real Structure Reference Pads (`y = 0.08..0.11 m` -> walk on them to feel real sizes!)
    H.addBox(-14.0, 0.08, GRID_Z - 11.0, 11.4, 0.03, 8.8, '#f59e0b', false);  // 1:1 Detached Family House (11.4 × 8.8 m)
    H.addBox( 12.0, 0.08, GRID_Z - 6.0,  22.0, 0.03, 14.0, '#34d399', false); // 1:1 Commercial Storefront Wing (22 × 14 m)
    H.addSign(-14.0, 1.35, GRID_Z - 11.0, 4.6, 0.68, 0, -1, '1:1 DETACHED HOUSE', '11.4 × 8.8 m FOOTPRINT', '#f59e0b');
    H.addSign( 12.0, 1.35, GRID_Z - 6.0,  5.2, 0.68, 0, -1, '1:1 STOREFRONT WING', '22.0 × 14.0 m FOOTPRINT', '#34d399');
    H.addSign(0, 2.25, GRID_Z - 24.4, 14.0, 1.25, 0, -1, '1:1 TRUE-SCALE FLOOR GRID • TIER M (64 × 48 m)', 'LIGHT BORDER = 4.1 m OVERWALK • DARK BLUE = 55.8 × 39.8 m NET • INNER = TIER S NET', '#38bdf8');

    // =========================================================================
    // 4. LIGHTING & MODULE EXIT PORTAL
    // =========================================================================
    for (const lx of [-32, -16, 2, 28]) {
        H.addPointLight(lx, 12.0, ROW_Z, 0xfef3c7, 1.8, 36);
    }
    H.addPointLight(0, 12.0, 18.0, 0xe0f2fe, 1.5, 36);
    H.addPointLight(0, 12.0, GRID_Z, 0xe0f2fe, 1.4, 48);

    H.addPortal(5.4, 0.00, 6.2, 'MODULE 2 • TIER L BLOCK (1:1)', '#22d3ee', -1, 0.2);
    H.addTrigger('owb_m1_next', 5.4, 6.2, 1.4, 1.4, () => api.nextStage(), true, -0.5, 2.5);

    let activeMode = 0;

    return {
        ...H,
        skyColor: 0x091324,
        ambientColor: 0xdbeafe,
        ambientIntensity: 0.72,
        spawn: { x: 0.0, y: 0.00, z: 7.2, yaw: 0.0, pitch: 0.02 },
        actionLabel: '[E] Switch Structure Program (Residential / Commercial / Civic)',
        onStageAction: () => {
            activeMode = (activeMode + 1) % 3;
            for (let m = 0; m < modeGroups.length; m++) {
                modeGroups[m].visible = (m === activeMode);
            }
            const meta = MODE_META[activeMode];
            api.setDialogue(meta.speaker, meta.dialogue);
        },
        objective: 'Inspect all 4 Overwalk Block Tiers (S / M / L / XL), press [E] to swap Residential / Commercial / Civic structure massings, climb to the +5.0 m Balcony, and walk the 1:1 Floor Grid behind you.',
        openingDialogue: [
            {
                speaker: MODE_META[0].speaker,
                text: MODE_META[0].dialogue
            }
        ]
    };
}
