/**
 * File: src/world/holodeck/courses/mezzanineCivic.js
 * Hall 1D Concept Lab — The Overwalk • Module 5: Civic Park Buffer & Deep Sub-Road Culvert (Option A)
 *
 * Upgraded to the 5.00 m Overwalk Standard + Option A Deep Sub-Road Culvert:
 *  - Deep Sub-Road River Culvert (`y = -4.20..-0.35 m`, water `y = -3.10 m`): Passes strictly
 *    BELOW both Level 0 roads (`y = 0.08 m`) and Level 1 garages (`y = 0.32 m`) -> ZERO parking lost!
 *  - Walkable Reinforced Structural Glass Viewing Deck (`y = 5.00 m`) peering straight down the
 *    lit vertical shaft past the `+0.32 m` garage datum marker to the deep river culvert below!
 *  - Oversized Level 2 Civic Superblock (`y = 5.00 m`) with ~10 m surrounding Emerald Park Buffer
 *    (lawns, twin reflecting pools, shade trees, benches) framing a classical Civic Hall (`y = 5.60 m` portico).
 */

import { createHolodeckBuilder } from '../holodeckBuilder.js';

export function buildMezzanineCivicStage(api) {
    const H = createHolodeckBuilder();
    H.addHolodeckFloor(88, -4.4, '#050b16', '#17253b');

    // ---- LEVEL 0 SUNKEN ROADWAY & LEVEL 1 ROADSIDE SIDEWALK ALONG SOUTH EDGE ----
    H.addBox(0, 0.00, 25.0, 46.0, 0.08, 8.0, '#1e293b', true);
    H.addBox(0, 0.09, 25.0, 45.4, 0.015, 0.14, '#facc15', false, { emissive: '#eab308', emissiveIntensity: 0.65 });
    H.addBox(0, 0.00, 18.25, 46.0, 0.32, 5.5, '#cbd5e1', true);
    // Retaining wall supporting South edge of 5.00 m Civic Superblock (`z = +15.30`, h = 4.44 m)
    H.addBox(0, 0.32, 15.30, 44.0, 4.44, 0.40, '#64748b', true);

    // ---- OPTION A: DEEP SUB-ROAD RIVER CULVERT (`y = -4.20..-0.35 m`, STRICTLY BELOW ROAD & GARAGE GRADE!) ----
    H.addBox(0, -4.20, 7.50, 54.0, 0.40, 8.40, '#1e293b', false);      // Deep culvert bed (`y = -3.80`)
    H.addBox(0, -3.80, 4.00, 54.0, 8.56, 0.55, '#475569', false);      // North vertical shaft & culvert wall
    H.addBox(0, -3.80, 11.00, 54.0, 8.56, 0.55, '#475569', false);     // South vertical shaft & culvert wall
    // Solid Culvert Roof Slabs flanking the glass viewing shaft (`|x| = 4.0..27.0, y = -0.35..+0.00 m`) proving road/garage sits cleanly ABOVE!
    H.addBox(-15.5, -0.35, 7.50, 23.0, 0.35, 6.45, '#334155', false);
    H.addBox(15.5, -0.35, 7.50, 23.0, 0.35, 6.45, '#334155', false);
    // Glowing Amber Datum Band at `y = +0.32 m` inside the viewing shaft clearly marking Level 1 Garage Floor elevation!
    H.addBox(0, 0.32, 4.30, 8.2, 0.14, 0.08, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 1.2 });
    H.addBox(0, 0.32, 10.70, 8.2, 0.14, 0.08, '#f59e0b', false, { emissive: '#d97706', emissiveIntensity: 1.2 });
    H.addSign(0, 1.35, 4.36, 6.6, 0.72, 0, 1, 'L1 GARAGE DATUM (+0.32 m)', 'DEEP CULVERT PASSES BELOW — ZERO PARKING LOST', '#f59e0b');

    // Maintenance catwalk ledges & illuminated subterranean river (`y = -3.10 m`)
    H.addBox(0, -2.90, 4.55, 53.6, 0.28, 0.65, '#94a3b8', false);
    H.addBox(0, -2.90, 10.45, 53.6, 0.28, 0.65, '#94a3b8', false);
    H.addBox(0, -3.20, 7.50, 53.8, 0.18, 5.20, '#0284c7', false, {
        rough: 0.14, metal: 0.18, emissive: '#0369a1', emissiveIntensity: 0.65
    });
    for (const [fx, fz] of [[-12, 6.4], [-3, 7.5], [5, 8.4], [14, 6.8], [-1, 6.2], [2, 8.6]]) {
        H.addBox(fx, -3.00, fz, 5.2, 0.02, 0.18, '#7dd3fc', false, { emissive: '#38bdf8', emissiveIntensity: 1.3 });
    }
    for (const rx of [-14, -8, -4.2, 0, 4.2, 8, 14]) {
        H.addBox(rx, -3.80, 4.32, 0.36, 3.60, 0.20, '#334155', false);
        H.addBox(rx, -3.80, 10.68, 0.36, 3.60, 0.20, '#334155', false);
        H.addBox(rx, -1.20, 4.42, 0.18, 0.45, 0.12, '#38bdf8', false, { emissive: '#22d3ee', emissiveIntensity: 1.5 });
        H.addBox(rx, -1.20, 10.58, 0.18, 0.45, 0.12, '#38bdf8', false, { emissive: '#22d3ee', emissiveIntensity: 1.5 });
    }

    // ---- LEVEL 2 OVERSIZED CIVIC SUPERBLOCK DECK (`y = 4.76..5.00 m`, 4 STRICTLY DISJOINT SLABS -> ZERO OVERLAPS!) ----
    H.addBox(0, 4.76, 12.65, 44.0, 0.24, 5.70, '#e5ded0', true);       // South Overwalk (`z = +9.8..+15.5`)
    H.addBox(0, 4.76, -7.40, 44.0, 0.24, 25.20, '#e5ded0', true);      // North Park & Civic Deck (`z = -20.0..+5.2`)
    H.addBox(-13.0, 4.76, 7.50, 18.0, 0.24, 4.60, '#e5ded0', true);    // West Canal-Side Park (`x = -22..-4`)
    H.addBox(13.0, 4.76, 7.50, 18.0, 0.24, 4.60, '#e5ded0', true);     // East Canal-Side Park (`x = +4..+22`)

    // Walkable Reinforced Structural Glass Viewing Deck (`x = -4.0..+4.0, z = +5.2..+9.8, y = 4.84..5.00 m`)
    H.addGlass(0, 4.84, 7.50, 8.00, 0.16, 4.60, true, '#bae6fd');
    for (const gx of [-3.85, -1.9, 0, 1.9, 3.85]) {
        H.addBox(gx, 4.74, 7.50, 0.14, 0.10, 4.58, '#334155', false);
    }
    for (const gz of [5.28, 7.50, 9.72]) {
        H.addBox(0, 4.74, gz, 7.98, 0.10, 0.14, '#334155', false);
    }
    H.addSign(-4.45, 5.95, 7.50, 4.0, 0.64, 1, 0, 'OPTION A • DEEP SUB-ROAD CULVERT', 'LOOK DOWN PAST L1 GARAGE DATUM TO RIVER', '#22d3ee');

    // ONE unified continuous U-shaped Perimeter Glass Overwalk Balustrade (ZERO corner gaps or double-glass!)
    H.addGuardrailPath([
        [-21.96, -20.00], [-21.96, 15.46], [21.96, 15.46], [21.96, -20.00]
    ], 5.00, 1.02, true);

    // ---- GRASSY CEREMONIAL PROMENADE & ~10 m SURROUNDING EMERALD PARK BUFFER ----
    // Twin manicured grassy medians & lush framing lawns right up to the Civic Hall entrance steps!
    // Central Grassy Parterre Lawn (`x = -1.6..+1.6, z = -2.1..+4.9`) flanked by twin crisp limestone walkways (`|x| = 1.6..3.8`)!
    H.addBox(0, 5.00, 1.40, 3.10, 0.12, 6.80, '#16a34a', false);
    H.addBox(0, 5.12, 1.40, 1.60, 0.14, 5.40, '#15803d', false); // sculpted low boxwood hedge core
    for (const pz of [-1.4, 1.4, 4.2]) {
        H.addBox(0, 5.12, pz, 0.90, 0.06, 0.90, '#e5ded0', false); // decorative stone focal pads in grass
        H.addCyl(0, 5.18, pz, 0.12, 0.65, '#334155', false);
        H.addBox(0, 5.84, pz, 0.22, 0.20, 0.22, '#fde68a', false, { emissive: '#fbbf24', emissiveIntensity: 1.4 });
    }
    for (const sx of [-1, 1]) {
        // Lush Emerald Park Lawns hugging right up to the twin limestone promenade paths (`|x| = 4.2..20.0, z = -3.4..+11.2`)
        H.addBox(sx * 12.1, 5.00, 3.90, 15.8, 0.14, 14.6, '#16a34a', false);
        H.addBox(sx * 15.3, 5.00, -10.45, 9.4, 0.14, 14.1, '#16a34a', false);
        // Twin Tranquil Travertine Reflecting Pools (`x = ±10.6, z = +1.5`)
        H.addBox(sx * 10.6, 5.14, 1.5, 5.0, 0.22, 6.2, '#e2e8f0', true);
        H.addBox(sx * 10.6, 5.28, 1.5, 4.2, 0.12, 5.4, '#0ea5e9', false, {
            rough: 0.10, metal: 0.15, emissive: '#0284c7', emissiveIntensity: 0.42
        });
        // Ceremonial Allée of Shade Trees lining the Grassy Promenade + outer Civic Park perimeter!
        for (const [tx, tz] of [[5.4, 4.2], [5.4, -0.4], [16.8, 9.2], [16.8, 2.5], [16.8, -5.5], [16.8, -13.5], [9.8, 9.2], [13.2, -14.5]]) {
            H.addCyl(sx * tx, 5.14, tz, 0.18, 2.5, '#5c4028', false);
            H.addCyl(sx * tx, 7.45, tz, 1.45, 1.65, '#22c55e', false);
        }
        // Promenade Benches tucked neatly against the lush grassy edge (`|x| = 4.55`) & Warm Bollards!
        for (const bz of [2.4, -1.2]) {
            H.addBox(sx * 4.55, 5.14, bz, 0.60, 0.46, 2.2, '#92400e', true);
        }
        for (const lz of [11.2, 4.6, -2.0]) {
            H.addCyl(sx * 3.95, 5.00, lz, 0.10, 1.15, '#334155', false);
            H.addBox(sx * 3.95, 6.18, lz, 0.20, 0.18, 0.20, '#fde68a', false, { emissive: '#fbbf24', emissiveIntensity: 1.4 });
        }
    }

    // ---- GRAND CLASSICAL CIVIC LANDMARK HALL (`y = 5.00 → 5.60 m` portico!) ----
    H.addBox(0, 5.00, -2.70, 11.2, 0.20, 0.80, '#f1ece1', true);
    H.addBox(0, 5.00, -3.45, 11.2, 0.40, 0.70, '#f1ece1', true);
    H.addBox(0, 5.00, -11.05, 19.6, 0.60, 14.50, '#ede7da', true); // Portico top `y = 5.60 m`

    H.addBox(0, 5.60, -12.4, 18.0, 7.4, 11.2, '#f5f0e6', true);
    H.addBox(0, 13.00, -11.0, 19.2, 0.85, 14.2, '#d6cfc2', false);
    for (const cx of [-8.0, -5.2, -2.2, 2.2, 5.2, 8.0]) {
        H.addCyl(cx, 5.60, -4.45, 0.34, 7.40, '#e5ded0', true, {}, 18);
        H.addBox(cx, 5.60, -4.45, 0.92, 0.32, 0.92, '#cbd5e1', false);
        H.addBox(cx, 12.70, -4.45, 0.96, 0.30, 0.96, '#cbd5e1', false);
    }
    H.addGlass(0, 5.60, -6.76, 6.2, 5.8, 0.12, false, '#fef3c7');
    for (const wx of [-5.8, 5.8]) {
        H.addGlass(wx, 6.60, -6.76, 3.0, 4.4, 0.12, false, '#bae6fd');
    }
    H.addCyl(0, 13.85, -12.0, 4.6, 1.8, '#e5ded0', false, {}, 32);
    H.addCyl(0, 15.65, -12.0, 4.2, 0.85, '#38bdf8', false, {
        emissive: '#0ea5e9', emissiveIntensity: 0.75, opacity: 0.65
    }, 32);

    // Signage & Lighting
    H.addSign(0, 13.42, -3.82, 11.8, 1.20, 0, 1, 'MODULE 7 • CIVIC GRASSY PROMENADE & DEEP CULVERT', 'TREE-LINED GRASSY PROMENADE BUFFER • SUB-ROAD RIVER BELOW GARAGES', '#facc15');
    H.addPointLight(0, 12.0, 6.0, 0xe0f2fe, 2.2, 44);
    H.addPointLight(0, 12.0, -4.0, 0xfef3c7, 2.0, 38);
    H.addPointLight(0, -1.0, 7.5, 0x38bdf8, 2.4, 24);
    H.addPointLight(0, 2.6, 7.5, 0xfde68a, 1.5, 18);
    H.addPointLight(-12.0, 9.5, 2.0, 0xfde68a, 1.3, 24);
    H.addPointLight(12.0, 9.5, 2.0, 0xfde68a, 1.3, 24);

    // Next Module Portal on the Civic Portico (`y = 5.60 m`, strict 3D bounds `5.0..8.4`)
    H.addPortal(0, 5.60, -5.10, 'MODULE 8 • ARCHED RIVER PARK', '#22d3ee');
    H.addTrigger('ump_m5_next', 0, -5.10, 1.4, 1.4, () => api.nextStage(), true, 5.0, 8.4);

    return {
        ...H,
        skyColor: 0x0b1628,
        ambientColor: 0xdbeafe,
        ambientIntensity: 0.68,
        spawn: { x: 0.0, y: 5.00, z: 13.8, yaw: 0.0, pitch: -0.06 },
        objective: 'Cross the Glass Viewing Deck over the deep river culvert, stroll up the tree-lined Grassy Ceremonial Promenade to the Civic Hall steps, and enter Module 8.',
        openingDialogue: [
            {
                speaker: 'Concept Lab • The Overwalk — Module 7: Civic Grassy Promenade & Culvert',
                text: 'Updated civic entrance buffer: after crossing the glass deck over the Option A deep river culvert, twin limestone paths wind along a lush tree-lined Grassy Ceremonial Promenade leading directly up to the Civic Hall steps!'
            }
        ]
    };
}
