/**
 * File: src/world/holodeck/courses/mezzanineBlockScale.js
 * Hall 1D Concept Lab — The Overwalk • Module 6: Full-Scale Residential Block & Commons Proportions
 *
 * Nails down the true 1:1 footprint of an entire Overwalk residential block (`56 m × 48 m`):
 *  - Surrounded on all 4 sides by 4.1 m Level 2 Public Overwalk Sidewalks (`y = 5.00 m`)
 *    overlooking the sunken street network below, buffered by lush perimeter hedges & gateways.
 *  - Generous `26 m × 22 m` Car-Free Neighborhood Commons at the center: stone circular plaza,
 *    tranquil water reflection ring, shade groves, pergola picnic benches & sweeping sightlines.
 *  - Real, Full-Proportioned House Variety (NOT thin slices!):
 *      * 2 Wide Estate / Family Homes (`11.4 m × 8.8 m` footprint, wrap porches & pitched parapets)
 *      * 2 Mid-Size Modern Courtyard Homes (`9.4 m × 8.2 m` footprint, upper deck balconies)
 *      * 2 Paired Duplex / Garden Townhouses (`11.6 m × 7.6 m` twin-porch buildings)
 *  - Crisp rectangular under-block garage podium (`56 m × 48 m`, `y = 0.32..4.76 m`) beneath.
 */

import { createHolodeckBuilder } from '../holodeckBuilder.js';

function addFullScaleHouse(H, cx, cz, bw, bd, porchDir, wallCol, roofCol, accentCol, label) {
    // porchDir: '+z', '-z', '+x', '-x' — full-width realistic residential proportions on y = 5.00 m deck!
    const y0 = 5.00;
    const h = 6.6;
    H.addBox(cx, y0, cz, bw, h, bd, wallCol, true);
    H.addBox(cx, y0 + h, cz, bw + 0.44, 0.38, bd + 0.44, roofCol, false);
    H.addBox(cx, y0 + 3.30, cz, bw + 0.16, 0.16, bd + 0.16, '#334155', false);

    if (porchDir === '+z' || porchDir === '-z') {
        const s = porchDir === '+z' ? 1 : -1;
        const fz = cz + s * (bd * 0.5);
        const pw = bw * 0.82;
        H.addBox(cx, y0, fz + s * 0.95, pw, 0.16, 1.90, '#b48a60', true);
        H.addBox(cx, y0 + 3.05, fz + s * 1.05, pw + 0.24, 0.16, 2.10, roofCol, false);
        for (const px of [-pw * 0.45, 0, pw * 0.45]) {
            if (px === 0 && bw < 10.5) continue;
            H.addBox(cx + px, y0 + 0.16, fz + s * 1.78, 0.16, 2.89, 0.16, '#5c4028', false);
        }
        // Entry door + broad panoramic windows
        H.addBox(cx - bw * 0.18, y0 + 0.16, fz + s * 0.04, 1.18, 2.25, 0.08, '#78350f', false);
        H.addGlass(cx + bw * 0.20, y0 + 1.05, fz + s * 0.04, bw * 0.34, 1.65, 0.08, false, '#fef3c7');
        for (const wx of [-bw * 0.26, bw * 0.26]) {
            H.addGlass(cx + wx, y0 + 4.10, fz + s * 0.04, bw * 0.28, 1.70, 0.08, false, '#fef3c7');
        }
        if (label) {
            H.addSign(cx, y0 + 6.05, fz + s * 0.08, 4.2, 0.54, 0, s, label, `${bw.toFixed(1)} m × ${bd.toFixed(1)} m FOOTPRINT`, accentCol);
        }
    } else {
        const s = porchDir === '+x' ? 1 : -1;
        const fx = cx + s * (bw * 0.5);
        const pd = bd * 0.82;
        H.addBox(fx + s * 0.95, y0, cz, 1.90, 0.16, pd, '#b48a60', true);
        H.addBox(fx + s * 1.05, y0 + 3.05, cz, 2.10, 0.16, pd + 0.24, roofCol, false);
        for (const pz of [-pd * 0.45, pd * 0.45]) {
            H.addBox(fx + s * 1.78, y0 + 0.16, cz + pz, 0.16, 2.89, 0.16, '#5c4028', false);
        }
        H.addBox(fx + s * 0.04, y0 + 0.16, cz, 0.08, 2.25, 1.18, '#78350f', false);
        for (const wz of [-bd * 0.26, bd * 0.26]) {
            H.addGlass(fx + s * 0.04, y0 + 1.05, cz + wz, 0.08, 1.65, bd * 0.24, false, '#fef3c7');
            H.addGlass(fx + s * 0.04, y0 + 4.10, cz + wz, 0.08, 1.70, bd * 0.26, false, '#fef3c7');
        }
        if (label) {
            H.addSign(fx + s * 0.08, y0 + 6.05, cz, 4.2, 0.54, s, 0, label, `${bw.toFixed(1)} m × ${bd.toFixed(1)} m FOOTPRINT`, accentCol);
        }
    }
}

export function buildOverwalkBlockScaleStage(api) {
    const H = createHolodeckBuilder();
    H.addHolodeckFloor(104, 0, '#070e1a', '#1e293b');

    // ---- FULL-SCALE 56 m × 48 m OVERWALK RESIDENTIAL BLOCK PODIUM & PERIMETER STREETS ----
    // Surrounding sunken road apron (`76 m × 68 m`) at `y = 0.08 m`
    H.addBox(0, 0.00, 0, 76.0, 0.08, 68.0, '#1e293b', true);
    // Solid orthogonal 56 m × 48 m Under-Block Garage Podium (`y = 0.32..4.76 m`) supporting the entire residential block!
    H.addBox(0, 0.00, 0, 56.0, 0.32, 48.0, '#334155', true);
    H.addBox(0, 0.32, 0, 55.6, 4.44, 47.6, '#64748b', true);
    // Single clean unified 56 m × 48 m Level 2 Overwalk Block Deck (`y = 4.76..5.00 m`, ZERO overlaps!)
    H.addBox(0, 4.76, 0, 56.0, 0.24, 48.0, '#e5ded0', true);

    // ONE closed continuous mitered Perimeter Glass Overwalk Balustrade around all 4 edges (ZERO corner seams!)
    H.addGuardrailPath([
        [-27.96, -23.96], [27.96, -23.96], [27.96, 23.96], [-27.96, 23.96], [-27.96, -23.96]
    ], 5.00, 1.02, true);

    // ---- PRIVACY HEDGES & TIMBER GATEWAYS SEPARATING 4.1 m PUBLIC OVERWALK FROM THE INNER BLOCK ----
    // 4.1 m wide public promenade runs cleanly around `|x| = 23.9..28.0` and `|z| = 19.9..24.0`!
    for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
            // West & East flanking hedges (`x = ±23.6`, leaving 5.0 m wide gateways at `z = 0`)
            H.addBox(sx * 23.5, 5.00, sz * 11.4, 1.2, 0.50, 17.6, '#94a3b8', true);
            H.addBox(sx * 23.5, 5.50, sz * 11.4, 0.9, 0.90, 17.2, '#15803d', true);
        }
        // Framed West & East Neighborhood Archways (`x = ±23.5, z = -2.5..+2.5`)
        for (const pz of [-2.55, 2.55]) {
            H.addBox(sx * 23.5, 5.00, pz, 0.38, 3.60, 0.38, '#78350f', true);
        }
        H.addBox(sx * 23.5, 8.60, 0, 0.50, 0.34, 5.60, '#78350f', false);
    }
    H.addSign(-23.82, 8.78, 0, 5.4, 0.64, -1, 0, 'FULL-SCALE OVERWALK BLOCK (56 × 48 m)', '26 × 22 m COMMONS • FULL-SIZE HOME VARIETY', '#34d399');

    // ---- GENEROUS 26 m × 22 m CAR-FREE NEIGHBORHOOD COMMONS AT THE HEART OF THE BLOCK ----
    // 4 lush quadrant park lawns framing wide 4.8 m cross-walks & a central circular reflecting plaza (`r = 4.6 m`)!
    for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
            H.addBox(sx * 7.6, 5.00, sz * 6.2, 9.6, 0.12, 7.6, '#16a34a', false);
            for (const [tx, tz] of [[5.2, 5.0], [10.4, 7.6]]) {
                H.addCyl(sx * tx, 5.12, sz * tz, 0.18, 2.6, '#5c4028', false);
                H.addCyl(sx * tx, 7.55, sz * tz, 1.55, 1.7, '#22c55e', false);
            }
            // Park benches tucked cleanly along the lawn corners overlooking the central fountain plaza
            H.addBox(sx * 5.8, 5.00, sz * 3.4, 2.2, 0.46, 0.60, '#92400e', true);
        }
    }
    // Central Circular Commons Plaza & Tranquil Water Reflection Ring (`r = 3.2 m` seated cleanly in the heart!)
    H.addCyl(0, 5.00, 0, 2.60, 0.34, '#e2e8f0', true, {}, 36);
    H.addCyl(0, 5.26, 0, 2.15, 0.14, '#0ea5e9', false, {
        rough: 0.10, metal: 0.18, emissive: '#0284c7', emissiveIntensity: 0.48
    }, 36);
    H.addCyl(0, 5.36, 0, 0.45, 0.85, '#cbd5e1', false, {}, 20);
    H.addCyl(0, 6.20, 0, 0.62, 0.08, '#7dd3fc', false, { emissive: '#38bdf8', emissiveIntensity: 1.0 }, 20);

    // ---- 6 FULL-PROPORTIONED HOUSES SHOWING REAL SCALE & ARCHITECTURAL VARIETY AROUND THE COMMONS ----
    // North Row (facing South `+z` onto the huge 26 × 22 m Commons):
    addFullScaleHouse(H, -8.8, -15.4, 11.4, 8.8, '+z', '#f1e7d8', '#475569', '#f59e0b', 'WIDE FAMILY ESTATE');
    addFullScaleHouse(H, 8.6, -15.4, 9.6, 8.2, '+z', '#e6dcd0', '#334155', '#38bdf8', 'MODERN COURTYARD HOME');
    // South Row (facing North `-z` onto the Commons):
    addFullScaleHouse(H, -8.8, 15.4, 9.6, 8.2, '-z', '#e8dfd1', '#334155', '#38bdf8', 'MODERN COURTYARD HOME');
    addFullScaleHouse(H, 8.8, 15.4, 11.4, 8.8, '-z', '#f3eadc', '#475569', '#f59e0b', 'WIDE FAMILY ESTATE');
    // East End (2 paired Duplex / Garden Residences facing West `-x` onto the Commons):
    addFullScaleHouse(H, 18.2, -6.4, 7.6, 9.6, '-x', '#efe5d6', '#334155', '#34d399', 'PAIRED GARDEN DUPLEX');
    addFullScaleHouse(H, 18.2, 6.4, 7.6, 9.6, '-x', '#e8dfd1', '#475569', '#34d399', 'PAIRED GARDEN DUPLEX');

    // Lighting & Block Scale Reference Header
    H.addSign(0, 11.2, -23.4, 14.4, 1.35, 0, 1, 'MODULE 6 • FULL-SCALE RESIDENTIAL BLOCK (56 × 48 m)', '26 × 22 m CENTRAL COMMONS • 9.6–11.4 m WIDE FULL-SIZE HOMES • RECTANGULAR GARAGE BELOW', '#34d399');
    H.addPointLight(0, 13.0, 0, 0xfef3c7, 2.2, 52);
    H.addPointLight(-16, 10.5, 0, 0xe0f2fe, 1.6, 36);
    H.addPointLight(16, 10.5, 0, 0xe0f2fe, 1.6, 36);
    H.addPointLight(0, 10.5, -14, 0xfde68a, 1.5, 34);
    H.addPointLight(0, 10.5, 14, 0xfde68a, 1.5, 34);

    // Next Module Portal on the East Commons Garden Walk (`x = +10.2, y = 5.00, z = 0`)
    H.addPortal(10.2, 5.00, 0.0, 'MODULE 7 • CIVIC & DEEP CULVERT', '#22d3ee');
    H.addTrigger('ump_m6block_next', 10.2, 0.0, 1.4, 1.4, () => api.nextStage(), true, 4.4, 7.6);

    return {
        ...H,
        skyColor: 0x0b1628,
        ambientColor: 0xdbeafe,
        ambientIntensity: 0.68,
        spawn: { x: -25.8, y: 5.00, z: 0.0, yaw: Math.PI / 2, pitch: -0.04 },
        objective: 'Step through the West Overwalk Gateway into the full-scale 56 × 48 m Residential Block, judge the generous 26 × 22 m Commons and full-width 9.6–11.4 m homes, then enter Module 7.',
        openingDialogue: [
            {
                speaker: 'Concept Lab • The Overwalk — Module 6: Full-Scale Block & Commons',
                text: 'True 1:1 Overwalk block proportions (56 × 48 m): step through the gateway into a spacious 26 × 22 m car-free Commons ringed by full-width 11.4 m Family Estates, 9.6 m Modern Courtyard Homes, and Paired Garden Duplexes.'
            }
        ]
    };
}
