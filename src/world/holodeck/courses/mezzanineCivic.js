/**
 * File: src/world/holodeck/courses/mezzanineCivic.js
 * Hall 1D Concept Lab — Module 5: Oversized Civic Landmark Block, Park Buffer & Subterranean Canal Tunnel
 *
 * Implements Decisions #4 & #5 cleanly in 1:1 walkable scale:
 *  - Level 0 (`z = +21..+29, y = 0.08`) & Level 1 (`z = +15.5..+21, y = 0.32`): Sunken road & roadside sidewalk
 *  - Subterranean River Canal Tunnel (`z = +4.2..+10.8, y = -2.2..+2.8`): Illuminated underground river
 *    channel flowing East–West cleanly beneath the Level 2 city deck, visible through an 8 m × 4.6 m
 *    reinforced structural glass floor viewing deck right in the ceremonial park promenade!
 *  - Oversized Level 2 Civic Superblock (`x = -22..+22, z = -20..+15.5, y = 3.60`):
 *    Generous ~10 m surrounding Emerald Park Buffer (lawns, twin reflecting pools, shade trees, benches)
 *    framing a grand classical Civic Hall (City Hall / Library landmark) with a stepped travertine
 *    portico and glowing rotunda skylight dome.
 */

import { createHolodeckBuilder } from '../holodeckBuilder.js';

export function buildMezzanineCivicStage(api) {
    const H = createHolodeckBuilder();
    H.addHolodeckFloor(84, -2.4, '#050b16', '#17253b');

    // ---- LEVEL 0 SUNKEN ROADWAY & LEVEL 1 ROADSIDE SIDEWALK ALONG SOUTH EDGE ----
    H.addBox(0, 0.00, 25.0, 46.0, 0.08, 8.0, '#1e293b', true);
    H.addBox(0, 0.09, 25.0, 45.4, 0.015, 0.14, '#facc15', false, { emissive: '#eab308', emissiveIntensity: 0.65 });
    H.addBox(0, 0.00, 18.25, 46.0, 0.32, 5.5, '#cbd5e1', true);
    // Retaining wall supporting South edge of Civic Superblock (`z = +15.30`)
    H.addBox(0, 0.32, 15.30, 44.0, 3.04, 0.40, '#64748b', true);

    // ---- SUBTERRANEAN RIVER CANAL TUNNEL PASSING CLEANLY UNDER THE CITY (`z = +4.2..+10.8`) ----
    // Concrete canal bed (`y = -2.20`), thick masonry tunnel side walls, maintenance ledges & luminous flowing water!
    H.addBox(0, -2.20, 7.50, 52.0, 0.40, 8.20, '#1e293b', false);      // Tunnel bed
    H.addBox(0, -1.80, 4.10, 52.0, 5.10, 0.55, '#475569', false);      // North canal tunnel wall
    H.addBox(0, -1.80, 10.90, 52.0, 5.10, 0.55, '#475569', false);     // South canal tunnel wall
    // Maintenance catwalk ledges along both tunnel walls
    H.addBox(0, -1.00, 4.65, 51.6, 0.28, 0.65, '#94a3b8', false);
    H.addBox(0, -1.00, 10.35, 51.6, 0.28, 0.65, '#94a3b8', false);
    // Flowing subterranean river surface (`y = -1.15`) + luminous current flow streaks
    H.addBox(0, -1.25, 7.50, 51.8, 0.16, 5.10, '#0284c7', false, {
        rough: 0.14, metal: 0.18, emissive: '#0369a1', emissiveIntensity: 0.55
    });
    for (const [fx, fz] of [[-12, 6.4], [-3, 7.5], [5, 8.4], [14, 6.8], [-1, 6.2], [2, 8.6]]) {
        H.addBox(fx, -1.08, fz, 5.2, 0.02, 0.18, '#7dd3fc', false, { emissive: '#38bdf8', emissiveIntensity: 1.2 });
    }
    // Waterproof tunnel vault ribs & warm uplights illuminating the canal under the viewing deck
    for (const rx of [-14, -8, -4.2, 0, 4.2, 8, 14]) {
        H.addBox(rx, -1.80, 4.42, 0.36, 5.10, 0.20, '#334155', false);
        H.addBox(rx, -1.80, 10.58, 0.36, 5.10, 0.20, '#334155', false);
        H.addBox(rx, 1.55, 4.52, 0.18, 0.42, 0.12, '#38bdf8', false, { emissive: '#22d3ee', emissiveIntensity: 1.5 });
        H.addBox(rx, 1.55, 10.48, 0.18, 0.42, 0.12, '#38bdf8', false, { emissive: '#22d3ee', emissiveIntensity: 1.5 });
    }

    // ---- LEVEL 2 OVERSIZED CIVIC SUPERBLOCK DECK (`y = 3.36..3.60`, 4 STRICTLY DISJOINT SLABS -> ZERO OVERLAPS!) ----
    // Cutout at `x = -4.0..+4.0, z = +5.2..+9.8` for the walkable Glass Canal Viewing Deck!
    H.addBox(0, 3.36, 12.65, 44.0, 0.24, 5.70, '#e5ded0', true);       // South Mezzanine (`z = +9.8..+15.5`)
    H.addBox(0, 3.36, -7.40, 44.0, 0.24, 25.20, '#e5ded0', true);      // North Park & Civic Deck (`z = -20.0..+5.2`)
    H.addBox(-13.0, 3.36, 7.50, 18.0, 0.24, 4.60, '#e5ded0', true);    // West Canal-Side Park (`x = -22..-4, z = +5.2..+9.8`)
    H.addBox(13.0, 3.36, 7.50, 18.0, 0.24, 4.60, '#e5ded0', true);     // East Canal-Side Park (`x = +4..+22, z = +5.2..+9.8`)

    // Walkable Reinforced Structural Glass Canal Viewing Deck (`x = -4.0..+4.0, z = +5.2..+9.8, y = 3.44..3.60`)!
    H.addGlass(0, 3.44, 7.50, 8.00, 0.16, 4.60, true, '#bae6fd');
    // Sleek dark steel structural cross-ribs beneath the glass deck (`y = 3.34..3.44`, strictly below glass!)
    for (const gx of [-3.85, -1.9, 0, 1.9, 3.85]) {
        H.addBox(gx, 3.34, 7.50, 0.14, 0.10, 4.58, '#334155', false);
    }
    for (const gz of [5.28, 7.50, 9.72]) {
        H.addBox(0, 3.34, gz, 7.98, 0.10, 0.14, '#334155', false);
    }
    // Crisp bronze viewing-window perimeter frame & info plaque
    H.addSign(-4.45, 4.55, 7.50, 3.6, 0.62, 1, 0, 'SUBTERRANEAN CANAL TUNNEL', 'RIVER FLOWS CLEANLY BELOW CITY', '#22d3ee');

    // Perimeter Glass Mezzanine Balustrades guarding South, East & West Level 2 edges
    H.addGlass(0, 3.60, 15.46, 43.9, 1.02, 0.08, true, '#bae6fd');
    H.addBox(0, 4.62, 15.46, 43.9, 0.06, 0.11, '#78350f', false);
    for (const sx of [-1, 1]) {
        H.addGlass(sx * 21.96, 3.60, -2.25, 0.08, 1.02, 35.4, true, '#bae6fd');
        H.addBox(sx * 21.96, 4.62, -2.25, 0.11, 0.06, 35.4, '#78350f', false);
    }

    // ---- GENEROUS ~10 m SURROUNDING EMERALD GREEN PARK BUFFER (`x = ±6.0..±20.0`, `z = -17.5..+11.2`) ----
    for (const sx of [-1, 1]) {
        // Strictly disjoint Front Park Buffer (`|x| = 6.0..20.0, z = -3.4..+11.2`) + Side Park Strips (`|x| = 10.6..20.0, z = -17.5..-3.4`)
        H.addBox(sx * 13.0, 3.60, 3.90, 14.0, 0.14, 14.6, '#16a34a', false);
        H.addBox(sx * 15.3, 3.60, -10.45, 9.4, 0.14, 14.1, '#16a34a', false);
        // Twin Tranquil Travertine Reflecting Pools (`x = ±10.2, z = +1.5`)
        H.addBox(sx * 10.2, 3.74, 1.5, 5.2, 0.22, 6.2, '#e2e8f0', true);
        H.addBox(sx * 10.2, 3.88, 1.5, 4.4, 0.12, 5.4, '#0ea5e9', false, {
            rough: 0.10, metal: 0.15, emissive: '#0284c7', emissiveIntensity: 0.42
        });
        // Surrounding Shade Trees giving the Civic Landmark real breathing room on front & flanks
        for (const [tx, tz] of [[16.8, 9.2], [16.8, 2.5], [16.8, -5.5], [16.8, -13.5], [9.5, 9.2], [13.2, -14.5]]) {
            H.addCyl(sx * tx, 3.74, tz, 0.18, 2.5, '#5c4028', false);
            H.addCyl(sx * tx, 6.05, tz, 1.45, 1.65, '#22c55e', false);
        }
        // Ceremonial Park Benches & Warm Bollard Lanterns lining the central promenade (`x = ±4.8`)
        for (const bz of [2.8, -0.8]) {
            H.addBox(sx * 4.85, 3.60, bz, 0.60, 0.46, 2.2, '#92400e', true);
        }
        for (const lz of [11.2, 4.2, -1.6]) {
            H.addCyl(sx * 4.35, 3.60, lz, 0.10, 1.15, '#334155', false);
            H.addBox(sx * 4.35, 4.78, lz, 0.20, 0.18, 0.20, '#fde68a', false, { emissive: '#fbbf24', emissiveIntensity: 1.4 });
        }
    }

    // ---- GRAND CLASSICAL CIVIC LANDMARK HALL (CITY HALL / LIBRARY SCALE PROTOTYPE, `z = -18.5..-3.5`) ----
    // Smooth 3-step ceremonial travertine stairs (`0.20 m` risers -> walkable right onto `y = 4.20 m` portico!)
    H.addBox(0, 3.60, -2.70, 11.2, 0.20, 0.80, '#f1ece1', true);  // Step 1 (`y = 3.80`)
    H.addBox(0, 3.60, -3.45, 11.2, 0.40, 0.70, '#f1ece1', true);  // Step 2 (`y = 4.00`)
    H.addBox(0, 3.60, -11.05, 19.6, 0.60, 14.50, '#ede7da', true);// Main Civic Portico & Hall Plinth (`y = 4.20`, `z = -18.3..-3.8`)

    // Classical Civic Facade (`z = -18.0..-6.8`) + 6 Tall Fluted Portico Columns with wide 4.4 m central bay (`z = -4.45`)
    H.addBox(0, 4.20, -12.4, 18.0, 7.4, 11.2, '#f5f0e6', true);
    H.addBox(0, 11.60, -11.0, 19.2, 0.85, 14.2, '#d6cfc2', false); // Grand cornice / entablature
    for (const cx of [-8.0, -5.2, -2.2, 2.2, 5.2, 8.0]) {
        H.addCyl(cx, 4.20, -4.45, 0.34, 7.40, '#e5ded0', true, {}, 18);
        H.addBox(cx, 4.20, -4.45, 0.92, 0.32, 0.92, '#cbd5e1', false);
        H.addBox(cx, 11.30, -4.45, 0.96, 0.30, 0.96, '#cbd5e1', false);
    }
    // Grand Glowing Glass Civic Entry Atrium & Upper Arched Windows
    H.addGlass(0, 4.20, -6.76, 6.2, 5.8, 0.12, false, '#fef3c7');
    for (const wx of [-5.8, 5.8]) {
        H.addGlass(wx, 5.20, -6.76, 3.0, 4.4, 0.12, false, '#bae6fd');
    }
    // Illuminated Rotunda Drum & Skylight Dome crowning the Civic Hall
    H.addCyl(0, 12.45, -12.0, 4.6, 1.8, '#e5ded0', false, {}, 32);
    H.addCyl(0, 14.25, -12.0, 4.2, 0.85, '#38bdf8', false, {
        emissive: '#0ea5e9', emissiveIntensity: 0.75, opacity: 0.65
    }, 32);

    // Signage & Lighting
    H.addSign(0, 12.02, -3.82, 11.2, 1.20, 0, 1, 'MODULE 5 • CIVIC LANDMARK & CANAL TUNNEL', 'SURROUNDING EMERALD PARK BUFFER • SUBTERRANEAN RIVER PASSAGE', '#facc15');
    H.addPointLight(0, 10.5, 6.0, 0xe0f2fe, 2.2, 42);
    H.addPointLight(0, 10.5, -4.0, 0xfef3c7, 2.0, 36);
    H.addPointLight(0, 1.4, 7.5, 0x38bdf8, 2.0, 22); // illuminates the subterranean river canal directly below the glass deck!
    H.addPointLight(-12.0, 8.0, 2.0, 0xfde68a, 1.3, 24);
    H.addPointLight(12.0, 8.0, 2.0, 0xfde68a, 1.3, 24);

    // Golden Completion Portal centered cleanly in the grand Civic Portico (`y = 4.20 m`, strict 3D bounds `3.6..7.0`)
    H.addPortal(0, 4.20, -5.10, 'FINISH CONCEPT • EXIT POD', '#facc15');
    H.addTrigger('ump_m5_finish', 0, -5.10, 1.4, 1.4, () => api.completeCourse(), true, 3.6, 7.0);

    return {
        ...H,
        skyColor: 0x0b1628,
        ambientColor: 0xdbeafe,
        ambientIntensity: 0.68,
        spawn: { x: 0.0, y: 3.60, z: 13.8, yaw: 0.0, pitch: -0.05 },
        objective: 'Walk across the Glass Canal Viewing Deck to inspect the subterranean river tunnel below, cross the surrounding Emerald Park Buffer, and climb the Civic Hall Portico to finish.',
        openingDialogue: [
            {
                speaker: 'Concept Lab • Module 5: Civic Park Buffer & Canal Tunnel',
                text: 'Oversized civic superblock loaded: walk straight onto the glass deck ahead to look down into the subterranean river canal tunnel beneath the city, then cross the 10 m surrounding green park buffer up to the Civic Hall portico.'
            }
        ]
    };
}
