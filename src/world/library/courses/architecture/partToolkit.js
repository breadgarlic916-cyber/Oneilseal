/**
 * File: src/world/library/courses/architecture/partToolkit.js
 * Part IV — Practical Designer's Toolkit (Pure Reference Plates: Master Dimensions & 5-Star Diagnostic)
 */

import { ARCH_DIAGRAMS } from './diagrams.js';

export const PART_TOOLKIT = {
    id: 'part_toolkit',
    label: 'Part IV',
    title: 'Designer\'s Toolkit',
    subtitle: 'Scannable metric reference sheets and the 10-point Five-Star Feel diagnostic for real design work',
    units: [
        {
            id: 'toolkit_master_dimensions',
            number: 19,
            title: 'Master Architectural Dimensions Cheat Sheet',
            subtitle: 'Real-World Metric Benchmarks Across Every Building Type',
            readTime: 'Reference',
            whyItMatters: 'Keep these numbers at your fingertips whenever you sketch a room, apartment, mall shop, garden walkway, or city block—good proportions start with grounded real-world meters.',
            table: {
                caption: 'Universal Architectural Metric Reference',
                headers: ['Space / Element', 'Standard', 'Generous / 5-Star', 'Key Rule'],
                rows: [
                    ['Interior Door', '0.85 × 2.10 m', '0.95 × 2.30 m', 'Never swing into stair landing or toilet'],
                    ['Entry Door (Home/Apt)', '1.00 × 2.15 m', '1.10 × 2.40 m', 'Give >= 1.5 m clear foyer landing inside'],
                    ['Residential Hallway', '1.15 m wide', '1.40 m wide', 'End every axis on light, art, or doorway'],
                    ['Apartment Ceiling', '2.65 m', '3.05 – 3.30 m', 'Drop 30 cm soffit over foyer/kitchen'],
                    ['Living Room', '4.2 × 5.0 m', '5.5 × 7.0 m', 'Leave >= 0.9 m walkways around seating'],
                    ['Master Bedroom', '3.6 × 4.2 m', '4.5 × 5.4 m', '0.85 m min clearance on both sides of bed'],
                    ['Mall Concourse', '5.5 m wide', '7.0 – 9.0 m wide', 'Pair with open atrium & clear sightlines'],
                    ['Inline Retail Bay', '6.0 m wide', '7.5 – 9.0 m wide', 'Keep first 3.5 m open (decompression)'],
                    ['Garden / Park Loop', '2.8 m wide', '3.5 – 4.5 m wide', 'Recess bench pockets 1.8 m off edge'],
                    ['Civic Terrace Plinth', '0.80 m high', '1.20 – 1.40 m high', 'Integrate ADA ramps seamlessly into plinth'],
                    ['Freight Dock Apron', '35 m deep', '42 m deep', 'Use one-way truck loop, separate pedestrians']
                ]
            },
            sections: [
                {
                    heading: 'Quick Ceiling-to-Room-Width Proportion Rule',
                    body: 'If a room is wider than 4× its ceiling height, it starts feeling like a squashed basement pancake. Either raise the ceiling (e.g., double-height living room or skylight drum) or break the floor into distinct sub-zones with rugs, beams, and dropped soffits.'
                }
            ],
            habitatNote: 'Use this sheet anytime you evaluate or design new buildings, mall tenants, residential towers, or park layouts across Island Three.'
        },
        {
            id: 'toolkit_five_star_diagnostic',
            number: 20,
            title: 'The "Five-Star Feel" 10-Point Diagnostic',
            subtitle: 'A Rapid Checklist to Elevate Any Room, Apartment, or Venue Before Finalizing',
            readTime: 'Reference',
            diagramSvg: ARCH_DIAGRAMS.fiveStarApartment,
            whyItMatters: 'Before calling any design finished, walk through it mentally (or in first-person at 1.75 m eye height) and score it against these ten professional checks. Fixing even three of them transforms an ordinary space immediately.',
            sections: [
                {
                    heading: 'Checks 1–5: Arrival, Sequence & Privacy',
                    body: '1) Clear Exterior Threshold — Does the entry have a canopy, recess, or plinth welcoming you in? 2) Foyer Decompression — Do you step into a calm entry zone rather than colliding with furniture or a kitchen sink? 3) Terminated Vista — Does every hallway and doorway frame a window, warm art piece, or feature instead of blank drywall? 4) Acoustic & Visual Privacy — Are bedrooms and bathrooms tucked off the primary living sightline behind closets or turns? 5) Zero Dead-End Waste — Does every corridor or park path lead somewhere rewarding or loop cleanly?'
                },
                {
                    heading: 'Checks 6–10: Atmosphere, Light & Craft',
                    body: '6) Ceiling Choreography — Are zones subtly defined by ceiling height shifts, coffers, or beams instead of flat white drywall everywhere? 7) 3-Layer Lighting — Are ambient (cove/clerestory), task (lamps/pendants), and accent (wall-graze) layers working together in the right Kelvin warmth? 8) 60-30-10 Material Discipline — Are materials limited to 3–4 tactile, contrasting finishes (matte plaster + warm wood + stone + crisp metal)? 9) Edge Grounding — Do walls, floors, windows, and buildings meet with intentional baseboards, sills, frames, or stone plinths? 10) Human-Scale Refuge — Are seating areas anchored on rugs/alcoves with protected backs and rewarding outward views?'
                }
            ],
            doAvoid: {
                doText: 'Run all 10 checks at real 1.75 m first-person eye level—small threshold, soffit, and sightline tweaks yield massive perceived quality.',
                avoidText: 'Trying to fix a dull layout by piling on extra clutter or loud paint colors instead of fixing sequence, light, and proportion.'
            }
        }
    ]
};
