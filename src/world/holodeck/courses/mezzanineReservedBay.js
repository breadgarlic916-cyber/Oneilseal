/**
 * File: src/world/holodeck/courses/mezzanineReservedBay.js
 * Hall 1D Concept Lab — The Overwalk • Module 5: Self-Contained Private Bay & Switchback Stair Core
 *
 * Proves geometrically that a private Level 1→Level 2 residential staircase (`0.32 m → 5.00 m`)
 * fits 100% INSIDE a single home's own bay width (`7.6 m`, well inside a `9.6 m` house lot)
 * with ZERO encroachment into neighboring Unit E0 (North) or Unit E2 (South) parking bays!
 *
 * Architecture:
 *  - Shared Level 1 Drive Aisle (`x = -12..-2, y = 0.32 m`, `4.44 m` ceiling)
 *  - THREE side-by-side home bays showing real party-wall separation (`z = -11.6..-4.0`, `-3.8..+3.8`, `+4.0..+11.6`):
 *      * BAY #03 (North Neighbor, shuttered) & BAY #05 (South Neighbor, shuttered)
 *      * BAY #04 — UNIT E1 (Open 1:1 walkable study): EV car + Hoverbike dock + Workbench + Dual EV Charger
 *  - Self-Contained Compact U-Turn (Switchback) Stair Core (`x = +6.40..+10.20, z = -3.60..+2.00`):
 *      * Flight A: 12 smooth `0.195 m` risers (`y = 0.32 → 2.66 m`, heading North `z = +1.80 → -2.04`)
 *      * Mid-Landing (`y = 2.66 m`, `z = -3.60..-2.04`)
 *      * Flight B: 12 smooth `0.195 m` risers (`y = 2.66 → 5.00 m`, turning back South `z = -2.04 → +1.80`)
 *      * Lands cleanly inside Unit E1's OWN Level 2 Home Foyer (`z = +1.80..+3.80`), with glowing emerald
 *        lot-boundary stripes on BOTH Level 1 and Level 2 proving 100% single-lot self-containment!
 */

import { createHolodeckBuilder } from '../holodeckBuilder.js';

export function buildOverwalkReservedBayStage(api) {
    const H = createHolodeckBuilder();
    H.addHolodeckFloor(68, -0.30, '#070e1a', '#1e293b');

    // ---- LEVEL 1 SHARED RESIDENTIAL GARAGE FLOOR & DRIVE AISLE (`y = 0.00..0.32 m`) ----
    H.addBox(-7.0, 0.00, 0.0, 10.0, 0.32, 24.0, '#334155', true); // Shared drive aisle (`x = -12..-2`)
    H.addBox(5.0, 0.00, 0.0, 14.0, 0.32, 24.0, '#334155', true);  // Private bays & stair core (`x = -2..+12`)
    H.addBox(-7.0, 0.33, 0.0, 0.14, 0.012, 22.8, '#facc15', false, { emissive: '#eab308', emissiveIntensity: 0.55 });

    // Outer Garage Perimeter Walls (`y = 0.32..4.76 m`)
    H.addBox(-11.8, 0.32, 0.0, 0.40, 4.44, 24.0, '#475569', true);
    H.addBox(0.0, 0.32, -11.8, 24.0, 4.44, 0.40, '#475569', true);
    H.addBox(0.0, 0.32, 11.8, 24.0, 4.44, 0.40, '#475569', true);
    H.addBox(11.8, 0.32, 0.0, 0.40, 4.44, 24.0, '#475569', true);

    // Ceiling Light Strips
    H.addBox(-7.0, 4.70, 0.0, 0.30, 0.06, 20.0, '#e0f2fe', false, { emissive: '#bae6fd', emissiveIntensity: 1.3 });
    H.addBox(2.0, 4.70, 0.0, 6.2, 0.06, 0.28, '#fef3c7', false, { emissive: '#fde68a', emissiveIntensity: 1.35 });

    // ---- SOLID UNBROKEN PARTY WALLS & SEALED SHUTTERED NEIGHBOR BAYS (`z = ±4.00`, ZERO SIDE GAPS!) ----
    for (const [nz, label] of [[-7.90, 'BAY #03 • UNIT E0 (NORTH)'], [7.90, 'BAY #05 • UNIT E2 (SOUTH)']]) {
        const sgn = nz < 0 ? -1 : 1;
        H.addBox(5.0, 0.32, sgn * 4.00, 13.6, 4.44, 0.36, '#64748b', true); // Unbroken solid party wall (`z = ±3.82..±4.18`)
        // Solid concrete door-frame jamb piers sealing BOTH sides of the shuttered bay (`±4.18..±4.60` & `±11.20..±11.60`!)
        H.addBox(-1.80, 0.32, sgn * 4.39, 0.38, 3.20, 0.44, '#475569', true);
        H.addBox(-1.80, 0.32, sgn * 11.40, 0.38, 3.20, 0.44, '#475569', true);
        // Shuttered neighboring roll-up bay door fitting flush between the jamb piers (`±4.60..±11.20`)
        H.addBox(-1.80, 0.32, nz, 0.32, 3.20, 6.64, '#1e293b', true);
        for (let ry = 0.90; ry <= 3.10; ry += 0.55) {
            H.addBox(-1.98, ry, nz, 0.04, 0.05, 6.40, '#475569', false);
        }
        H.addBox(-1.80, 3.52, sgn * 7.89, 0.38, 1.24, 7.46, '#475569', true);
        H.addSign(-2.02, 4.10, nz, 4.4, 0.56, -1, 0, label, 'SEALED PRIVATE NEIGHBOR BAY', '#94a3b8');
    }

    // ---- FEATURED OPEN PRIVATE BAY #04 — UNIT E1 (`x = -1.8..+11.6, z = -3.8..+3.8`, 7.6 m LOT WIDTH!) ----
    H.addBox(-1.80, 3.52, 0.0, 0.40, 1.24, 7.80, '#475569', true);
    H.addBox(-1.55, 3.20, 0.0, 0.34, 0.30, 6.90, '#334155', false);
    H.addBox(-1.82, 3.46, 0.0, 0.08, 0.08, 7.10, '#34d399', false, { emissive: '#10b981', emissiveIntensity: 1.2 });
    H.addSign(-2.04, 4.14, 0.0, 5.2, 0.60, -1, 0, 'PRIVATE BAY #04 • UNIT E1 (7.6 m WIDE)', 'SELF-CONTAINED U-TURN STAIR — ZERO NEIGHBOR OVERLAP', '#34d399');

    // Epoxy Bay Floor Mat + Green Boundary Lines showing Unit E1's exact footprint
    H.addBox(2.0, 0.32, 0.0, 6.8, 0.02, 7.0, '#1e3a5f', false);
    H.addBox(2.0, 0.342, 3.42, 6.6, 0.010, 0.10, '#34d399', false, { emissive: '#10b981', emissiveIntensity: 0.55 });
    H.addBox(2.0, 0.342, -3.42, 6.6, 0.010, 0.10, '#34d399', false, { emissive: '#10b981', emissiveIntensity: 0.55 });

    // 1) Parked Family EV Car (`z = +1.65`)
    H.addBox(2.1, 0.46, 1.65, 4.20, 0.68, 1.86, '#38bdf8', true);
    H.addBox(1.9, 1.14, 1.65, 2.15, 0.50, 1.58, '#0f172a', false);
    H.addBox(4.22, 0.80, 1.65, 0.06, 0.16, 1.48, '#fef08a', false, { emissive: '#fde047', emissiveIntensity: 1.1 });

    // 2) Dedicated Hoverbike Charging Dock (`z = -2.25`)
    H.addBox(2.3, 0.34, -2.25, 2.8, 0.04, 1.4, '#0f172a', false);
    H.addBox(2.3, 0.382, -2.25, 2.5, 0.012, 1.1, '#22d3ee', false, { emissive: '#06b6d4', emissiveIntensity: 0.7 });
    H.addBox(2.3, 0.72, -2.25, 2.10, 0.42, 0.66, '#f59e0b', true);
    H.addBox(2.8, 1.14, -2.25, 0.75, 0.24, 0.50, '#0f172a', false);

    // 3) Home Workbench, Storage Cabinets & Dual-Port EV Wall Charger
    H.addBox(2.5, 0.34, 3.48, 3.4, 0.92, 0.62, '#475569', true);
    H.addBox(2.5, 1.26, 3.48, 3.5, 0.06, 0.68, '#b48a60', false);
    H.addBox(2.5, 2.05, 3.58, 3.4, 0.85, 0.42, '#64748b', false);
    H.addBox(5.45, 1.10, 1.65, 0.24, 0.84, 0.42, '#0f172a', true);
    H.addBox(5.31, 1.56, 1.65, 0.04, 0.24, 0.24, '#34d399', false, { emissive: '#10b981', emissiveIntensity: 1.5 });
    H.addSign(5.36, 2.45, 1.65, 2.2, 0.44, -1, 0, 'HOME EV + BIKE', '11 kW SMART CHARGER', '#34d399');

    // ---- PRIVATE KEYCARD MUDROOM ENTRY (`x = +5.60..+11.60, z = +1.80..+3.80`) ----
    // Dividing Glass/Stone Wall (`x = +5.70`) with WIDE 2.0 m open vestibule doorway (`z = -0.20..+1.80`)?
    // Even better: leave `z = +1.80..+3.60` (`1.80 m` wide) OR `z = +1.60..+3.60` (`2.00 m` wide) straight into the
    // Mudroom Vestibule (`z = +1.80..+3.80`, right at the bottom of Flight A at `z = +1.80`!) -> wait: EV is at `z = +1.65` (`+0.72..+2.58`)!
    // Put the doorway neatly in the open clear corridor between EV (`+0.72`) and Hoverbike (`-1.55`) at `z = -1.40..+0.40` (`1.80 m` wide!)
    // leading into a clean Mudroom Vestibule (`x = +5.70..+7.60, z = -1.60..+3.60`) and turn right (`+Z`) onto Flight A?
    // WAIT — EVEN CLEANER!! Run Flight A starting at `z = +0.40` heading NORTH to `-3.44`? Wait: `-3.44` only leaves `0.36 m` to `-3.80` wall!
    // Instead run Flight A starting at **`z = -1.60` heading SOUTH to `+2.24`** (`12 × 0.32 = 3.84 m`), Mid-Landing at **`z = +2.24..+3.80` (`1.56 m` deep!)**,
    // and Flight B heading **NORTH from `z = +2.24` back to `-1.60`** (`12 × 0.32 = 3.84 m`, landing cleanly on Level 2 at `z = -3.80..-1.60`!!)!
    // CHECK THAT FLOW!!
    // 1. Walk straight down the clear center aisle of Bay #04 (`z = -0.4`) between EV (`+1.65`) and Hoverbike (`-2.25`)!
    // 2. Step straight through the open Keycard Mudroom Doorway (`x = +5.70, z = -1.80..+0.20`) into the sunlit Mudroom (`x = +5.8..+9.5, z = -3.6..-1.6`)!
    // 3. Step onto **Flight A (`x = +7.30..+9.10, z = -1.60 → +2.24`, `y = 0.32 → 2.66 m`)** — heading South!
    // 4. Turn 180° on the spacious **Mid-Landing (`x = +7.30..+11.20, z = +2.24..+3.80`, `y = 2.66 m`)**!
    // 5. Climb **Flight B (`x = +9.40..+11.20, z = +2.24 → -1.60`, `y = 2.66 → 5.00 m`)** — heading North right up into Unit E1's Level 2 Home Foyer (`z = -3.80..-1.60`, `y = 5.00 m`)!
    // CHECK TOTAL BOUNDING BOX OF THE ENTIRE U-TURN STAIRWELL:
    //   X = +7.30 .. +11.20 (`3.90 m` wide!)
    //   Z = -1.60 .. +3.80  (`5.40 m` long — 100% strictly INSIDE Unit E1's `z = -3.80..+3.80` party walls!!)
    //   ZERO overlap with Bay #03 (`z < -4.00`) OR Bay #05 (`z > +4.00`)!!

    // Keycard Vestibule Wall (`x = +5.70`) leaving `z = -2.20..+0.00` (`2.20 m` wide!) OPEN from Bay #04 straight into Mudroom!
    H.addBox(5.70, 0.32, 1.90, 0.24, 4.44, 3.80, '#e5ded0', true);  // z = 0.00..+3.80
    H.addBox(5.70, 0.32, -3.00, 0.24, 4.44, 1.60, '#e5ded0', true); // z = -3.80..-2.20
    H.addBox(5.70, 2.86, -1.10, 0.24, 1.90, 2.20, '#e5ded0', true); // doorway header
    // Architectural Viewing Cutaway Window into the U-Turn Stairwell (`x = +5.70, z = +0.5..+3.2`) so you see the switchback stairs from Bay #04!
    H.addBox(5.56, 1.38, 0.22, 0.06, 0.28, 0.18, '#0f172a', false);
    H.addBox(5.52, 1.46, 0.22, 0.03, 0.09, 0.09, '#34d399', false, { emissive: '#10b981', emissiveIntensity: 1.6 });
    H.addSign(5.54, 3.25, -1.10, 3.0, 0.50, -1, 0, 'UNIT E1 MUDROOM', 'COMPACT U-TURN STAIR INSIDE LOT', '#34d399');
    // Mudroom Bench & Parcel Shelf tucked cleanly along North party wall (`z = -3.50, x = +6.2..+8.6`)
    H.addBox(7.4, 0.32, -3.45, 2.2, 0.46, 0.55, '#92400e', true);
    H.addBox(7.4, 2.10, -3.58, 2.2, 0.08, 0.36, '#b48a60', false);

    // ---- COMPACT SELF-CONTAINED U-TURN SWITCHBACK STAIRCASE (`x = +7.30..+11.60, z = -1.60..+3.80`) ----
    // Flight A: 12 smooth `0.195 m` risers climbing South (`x = +7.39..+9.17`, 1 cm clear of glass rail at `7.34` -> ZERO z-fighting!)
    for (let s = 0; s < 12; s++) {
        const topY = 0.32 + (s + 1) * 0.195; // 0.515 .. 2.660 m
        const rz = -1.44 + s * 0.32;         // -1.60 .. +2.24
        H.addBox(8.28, 0.32, rz, 1.78, topY - 0.32, 0.32, '#d6cfc2', true);
    }
    // ONE continuous Flight A + Mid-Landing West Guardrail right into the South party wall (`z = +3.82`, NO open fall-off!)
    H.addGuardrailPath([
        [7.34, 0.32, -1.60], [7.34, 2.66, 2.24], [7.34, 2.66, 3.82]
    ], 2.66, 1.00, true);

    // Mid-Landing flush all the way to the East Wall (`x = +7.30..+11.60, z = +2.24..+3.80, y = 2.42..2.66 m` -> ZERO gap!)
    H.addBox(9.45, 2.42, 3.02, 4.30, 0.24, 1.56, '#e5ded0', true);
    H.addBox(9.45, 0.32, 3.02, 4.26, 2.10, 1.52, '#64748b', true);
    // Crisp center divider wall between Flight A (`7.39..9.17`) and Flight B (`9.33..11.60` — ZERO gap!)
    H.addBox(9.25, 0.32, 0.32, 0.16, 4.68, 3.84, '#64748b', true);
    H.addBox(9.25, 5.00, 0.32, 0.20, 0.06, 3.88, '#78350f', false); // Bronze top cap on center divider wall

    // Flight B: 12 smooth `0.195 m` risers flush between Center Divider (`9.33`) and East Wall (`11.60`) -> ZERO gap!
    for (let s = 0; s < 12; s++) {
        const topY = 2.66 + (s + 1) * 0.195; // 2.855 .. 5.000 m
        const rz = 2.08 - s * 0.32;          // +2.24 .. -1.60 (meets Level 2 Foyer flush at z = -1.60!)
        H.addBox(10.465, 2.42, rz, 2.27, topY - 2.42, 0.32, '#d6cfc2', true);
    }

    // ---- LEVEL 2 UPPER HOME FOYER & LOT BOUNDARY PROOF (`y = 4.76..5.00 m`, ZERO SLAB OVERLAPS!) ----
    H.addBox(-2.35, 4.76, 0.0, 19.30, 0.24, 24.0, '#e5ded0', true);    // West Deck (`x = -12.00..+7.30`)
    H.addBox(11.80, 4.76, 0.0, 0.40, 0.24, 24.0, '#e5ded0', true);     // East Wall Cap (`x = +11.60..+12.00`, strictly over wall!)
    H.addBox(9.45, 4.76, -6.80, 4.30, 0.24, 10.40, '#e5ded0', true);   // North Home Foyer Landing (`x = 7.3..11.6, z = -12.0..-1.60`)
    H.addBox(9.45, 4.76, 7.90, 4.30, 0.24, 8.20, '#e5ded0', true);     // South Neighbor Deck (`x = 7.3..11.6, z = +3.80..+12.0`)

    // ONE unified continuous mitered C-shaped stairwell guardrail seated strictly OVER the East Wall (`x = 11.78`) & South Wall (`z = 3.96`)
    // so NOTHING overhangs inside the stair shaft (`x <= 11.60, z <= 3.82`) -> IMPOSSIBLE to get stuck under while climbing Flight B!
    H.addGuardrailPath([
        [9.25, -1.62], [7.28, -1.62], [7.28, 3.96], [11.78, 3.96], [11.78, -1.62]
    ], 5.00, 1.02, true);

    // Glowing Emerald LOT BOUNDARY LINES on Level 2 (`z = -4.00` & `z = +4.00`) visually proving the ENTIRE stairwell sits inside Unit E1!
    for (const lz of [-4.00, 4.00]) {
        H.addBox(4.8, 5.006, lz, 13.6, 0.015, 0.16, '#34d399', false, { emissive: '#10b981', emissiveIntensity: 1.1 });
    }
    H.addBox(-2.0, 5.006, 0.0, 0.16, 0.015, 8.16, '#34d399', false, { emissive: '#10b981', emissiveIntensity: 1.1 });
    H.addSign(3.5, 7.6, -4.6, 9.6, 1.10, 0, 1, 'UNIT E1 LEVEL 2 FOOTPRINT (7.6 × 13.6 m)', 'COMPACT 3.9 × 5.4 m U-TURN STAIR FITS 100% INSIDE SINGLE HOUSE LOT', '#34d399');

    // Warm Cedar Foyer Deck seated cleanly inside Unit E1's Level 2 footprint (`x = 0.0..+6.8, z = -3.4..+3.4`)
    H.addBox(3.4, 5.00, -2.5, 6.6, 0.06, 2.2, '#b48a60', false);
    for (const [px, pz] of [[-5.5, -7.5], [-5.5, 7.5], [3.5, 7.5]]) {
        H.addBox(px, 5.00, pz, 2.4, 0.42, 2.4, '#5c4028', true);
        H.addBox(px, 5.42, pz, 2.0, 0.10, 2.0, '#15803d', false);
        H.addCyl(px, 5.50, pz, 0.16, 2.2, '#5c4028', false);
        H.addCyl(px, 7.50, pz, 1.20, 1.35, '#22c55e', false);
    }

    // Lighting
    H.addPointLight(-7.0, 4.1, 0.0, 0xe0f2fe, 1.6, 24);
    H.addPointLight(2.0, 4.1, 0.0, 0xfef3c7, 1.8, 22);
    H.addPointLight(9.2, 4.4, 1.5, 0xfde68a, 1.8, 18); // bright U-turn stairwell lighting!
    H.addPointLight(4.5, 8.8, -1.5, 0xfef3c7, 1.8, 28);

    // Next Module Portal seated cleanly ON TOP of the `5.06 m` cedar deck inside Unit E1's Level 2 Foyer!
    H.addPortal(3.4, 5.06, -2.5, 'MODULE 6 • FULL BLOCK SCALE', '#22d3ee');
    H.addTrigger('ump_m5bay_next', 3.4, -2.5, 1.4, 1.4, () => api.nextStage(), true, 4.4, 7.6);

    return {
        ...H,
        skyColor: 0x0b1628,
        ambientColor: 0xdbeafe,
        ambientIntensity: 0.65,
        spawn: { x: -6.8, y: 0.32, z: 0.0, yaw: Math.PI / 2, pitch: 0.02 },
        objective: 'Walk into Bay #04 between the unbroken North & South party walls, enter the Mudroom, climb the compact U-Turn Switchback Staircase up to Level 2, and see how it stays 100% inside Unit E1\'s emerald lot boundary.',
        openingDialogue: [
            {
                speaker: 'Concept Lab • The Overwalk — Module 5: Self-Contained Bay & U-Turn Stair',
                text: 'Rebuilt with a real compact U-turn switchback stair (3.9 × 5.4 m total footprint): notice the solid unbroken party walls on BOTH sides—your EV, hoverbike dock, mudroom, and 24-step climb to 5.0 m all fit 100% inside a single 7.6 m house lot!'
            }
        ]
    };
}
