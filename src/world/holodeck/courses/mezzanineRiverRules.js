/**
 * File: src/world/holodeck/courses/mezzanineRiverRules.js
 * Hall 1D Concept Lab — The Overwalk • Module 8: River-First Proximity Rules Gallery
 *
 * Dedicated spacious walk-around architectural exhibition hall giving all 3 river-respecting
 * city edge cases full 360° waist-high viewing access (`y = 0.84 m` tabletops, `4.1 m` clear aisles):
 *   1. CORE HIT   (< 60% R)    — River enters arched terrace culvert -> flows deep under garages ->
 *                                unlocks sunken Two-Tier River Park in city center -> exits opposite portal
 *   2. RIM GRAZE  (60%–115% R) — City respects the river by hugging it cleanly along the outside rim
 *                                as a Waterfront Terrace Moat with storm drains (zero half-sliced blocks!)
 *   3. OUTSIDE    (> 115% R)   — River flows untouched through open valley outside a dry circular terrace
 */

import { createHolodeckBuilder } from '../holodeckBuilder.js';

function addLargeRiverScaleTable(H, cx, cz, mode) {
    // Clean dark architectural exhibition plinth (`6.4 × 5.2 m`, comfortable waist-high tabletop at `y = 0.84 m`!)
    H.addBox(cx, 0.00, cz, 5.80, 0.76, 4.60, '#1e293b', true);
    H.addBox(cx, 0.76, cz, 6.40, 0.08, 5.20, '#334155', true);

    const ty = 0.84;
    // Green valley terrain base pad (`6.0 × 4.8 m`)
    H.addBox(cx, ty, cz, 6.00, 0.08, 4.80, '#166534', false);
    // Circular Overwalk City Terrace (`r = 1.85 m`, wall `0.36 m` tall, Level 2 disc `0.06 m`)
    const cityZ = mode === 'outside' ? cz + 0.35 : cz;
    H.addCyl(cx, ty + 0.08, cityZ, 1.85, 0.36, '#94a3b8', false, {}, 40);
    H.addCyl(cx, ty + 0.44, cityZ, 1.76, 0.06, '#e5ded0', false, {}, 40);

    // Miniature Overwalk avenue cross-streets & crisp building blocks on the circular city disc
    H.addBox(cx, ty + 0.495, cityZ, 3.40, 0.02, 0.24, '#334155', false);
    H.addBox(cx, ty + 0.495, cityZ, 0.24, 0.02, 3.40, '#334155', false);
    const blocks = [
        [-0.82, -0.78, 0.72, 0.56], [0.82, -0.78, 0.72, 0.56],
        [-0.82, 0.78, 0.72, 0.56], [0.82, 0.78, 0.72, 0.56],
        [-1.22, -0.28, 0.38, 0.34], [1.22, 0.28, 0.38, 0.34]
    ];
    for (const [bx, bz, bw, bd] of blocks) {
        if (mode === 'core' && Math.abs(bz) < 0.42) continue;
        H.addBox(cx + bx, ty + 0.50, cityZ + bz, bw, 0.26, bd, '#cbd5e1', false);
        H.addBox(cx + bx, ty + 0.76, cityZ + bz, bw + 0.04, 0.03, bd + 0.04, '#475569', false);
    }

    if (mode === 'core') {
        // 1) CORE HIT: Wide luminous river passes through West & East arched terrace portals -> deep culvert -> Center River Park!
        H.addBox(cx, ty + 0.09, cityZ, 5.96, 0.04, 0.68, '#0284c7', false, { emissive: '#0ea5e9', emissiveIntensity: 0.75 });
        for (const sx of [-1, 1]) {
            // Bold dark culvert tunnel openings right in the circular terrace wall (`r = 1.85 m`)
            H.addBox(cx + sx * 1.82, ty + 0.12, cityZ, 0.16, 0.26, 0.74, '#09111f', false);
            H.addBox(cx + sx * 1.85, ty + 0.39, cityZ, 0.18, 0.05, 0.82, '#22d3ee', false, { emissive: '#06b6d4', emissiveIntensity: 1.2 });
        }
        // Sunken Two-Tier River Park opening right through the heart of the city disc + miniature cedar footbridge!
        H.addBox(cx, ty + 0.48, cityZ, 1.95, 0.05, 0.72, '#16a34a', false);
        H.addBox(cx, ty + 0.52, cityZ, 1.75, 0.03, 0.34, '#38bdf8', false, { emissive: '#22d3ee', emissiveIntensity: 1.1 });
        H.addBox(cx, ty + 0.555, cityZ, 0.20, 0.03, 0.46, '#b48a60', false); // tiny footbridge
        H.addSign(cx, ty + 1.55, cz - 2.35, 5.4, 0.88, 0, 1, '1. CORE HIT (< 60% R)', 'DEEP CULVERT BELOW GARAGES + SUNKEN RIVER PARK', '#22d3ee');
    } else if (mode === 'graze') {
        // 2) RIM GRAZE: River smoothly wraps around the circular terrace edge as a Waterfront Moat + visible Storm Drains!
        for (let i = 0; i < 19; i++) {
            const t = i / 18;
            const x = -2.90 + t * 5.80;
            // Smooth bell-shaped river deflection bending cleanly outside `r = 2.12 m` around the North/front rim!
            const rimDeflect = Math.exp(-(x * x) / 3.2) * 1.55;
            const z = -0.68 - rimDeflect;
            const seg = H.addBox(cx + x, ty + 0.09, cityZ + z, 0.44, 0.04, 0.58, '#0284c7', false, { emissive: '#0ea5e9', emissiveIntensity: 0.75 });
            const dzdx = (-2 * x / 3.2) * rimDeflect;
            seg.rotation.y = -Math.atan2(dzdx, 1);
        }
        // Recessed storm drain outlets discharging into the waterfront moat along the curved North terrace wall!
        for (const a of [-0.6, -1.0, -1.4, -1.75, -2.15, -2.55]) {
            const dx = Math.cos(a) * 1.84;
            const dz = Math.sin(a) * 1.84;
            H.addBox(cx + dx, ty + 0.20, cityZ + dz, 0.14, 0.14, 0.14, '#09111f', false);
            H.addBox(cx + Math.cos(a) * 2.00, ty + 0.14, cityZ + Math.sin(a) * 2.00, 0.18, 0.04, 0.18, '#7dd3fc', false, { emissive: '#38bdf8', emissiveIntensity: 1.0 });
        }
        H.addSign(cx, ty + 1.55, cz - 2.35, 5.4, 0.88, 0, 1, '2. RIM GRAZE (60%–115% R)', 'WATERFRONT MOAT + STORM DRAINS — ZERO SLICED BLOCKS', '#f59e0b');
    } else {
        // 3) OUTSIDE: River runs untouched cleanly across the open valley beyond the city terrace!
        H.addBox(cx, ty + 0.09, cz - 1.92, 5.96, 0.04, 0.58, '#0284c7', false, { emissive: '#0ea5e9', emissiveIntensity: 0.75 });
        H.addSign(cx, ty + 1.55, cz - 2.35, 5.4, 0.88, 0, 1, '3. OUTSIDE (> 115% R)', 'UNTOUCHED VALLEY RIVER • DRY CIRCULAR TERRACE', '#34d399');
    }
}

export function buildOverwalkRiverRulesStage(api) {
    const H = createHolodeckBuilder();
    // Keep void grid cleanly below the gallery floor slab (`-0.26` vs `-0.24..0.00`) -> ZERO floor z-fighting!
    H.addHolodeckFloor(68, -0.26, '#070e1a', '#1e293b');

    // Clean gallery floor slab (`x = -19..+19, z = -12..+12, y = -0.24..0.00`)
    H.addBox(0, -0.24, 0, 38.0, 0.24, 24.0, '#0f172a', true);

    // 3 Large Spacious Waist-High Scale Tables (`4.1 m` wide clear aisles between every table for full 360° walk-around!)
    addLargeRiverScaleTable(H, -10.50, -0.50, 'core');
    addLargeRiverScaleTable(H, 0.00, -0.50, 'graze');
    addLargeRiverScaleTable(H, 10.50, -0.50, 'outside');

    // Overhead Gallery Header & Crisp Even Tabletop Lighting
    H.addSign(0, 5.2, -11.4, 14.0, 1.35, 0, 1, 'MODULE 10 • RIVER-FIRST PROXIMITY RULES GALLERY', 'WALK 360° AROUND ALL 3 SCALE MODELS • CITY RESPECTS THE RIVER', '#facc15');
    H.addPointLight(-10.5, 4.8, 0.5, 0xe0f2fe, 1.8, 22);
    H.addPointLight(0.0, 4.8, 0.5, 0xfef3c7, 1.9, 22);
    H.addPointLight(10.5, 4.8, 0.5, 0xd1fae5, 1.8, 22);
    H.addPointLight(0.0, 6.2, 7.5, 0xe0f2fe, 1.5, 28);
    H.addPointLight(0.0, 6.2, -8.5, 0xfde68a, 1.5, 24);

    // Golden Completion Portal in the North Gallery Promenade (`y = 0.00 m`, strict 3D bounds `-0.5..2.6`)
    H.addPortal(0, 0.00, -8.80, 'FINISH OVERWALK • EXIT POD', '#facc15');
    H.addTrigger('ump_m8_finish', 0, -8.80, 1.4, 1.4, () => api.completeCourse(), true, -0.5, 2.6);

    return {
        ...H,
        skyColor: 0x091322,
        ambientColor: 0xdbeafe,
        ambientIntensity: 0.72,
        spawn: { x: 0.0, y: 0.00, z: 8.20, yaw: 0.0, pitch: -0.10 },
        objective: 'Walk freely 360° around all three waist-high River-First scale tables (Core Hit, Rim Graze, Outside), then step into the golden Finish Portal.',
        openingDialogue: [
            {
                speaker: 'Concept Lab • The Overwalk — Module 10: River-First Rules Gallery',
                text: 'Dedicated walk-around gallery for all three river proximity behaviors: Core Hit (<60% R) on the left, Rim Graze (60–115% R) in the center, and Outside (>115% R) on the right. Walk right up around each table to inspect how the city respects the river!'
            }
        ]
    };
}
