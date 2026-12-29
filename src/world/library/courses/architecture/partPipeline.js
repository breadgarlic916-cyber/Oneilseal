/**
 * File: src/world/library/courses/architecture/partPipeline.js
 * Part I — The Architectural Design Pipeline (How to Plan Any Space From Scratch)
 * Includes a complete worked Light Garden planning walkthrough & dedicated Part I Assessment.
 */

import { ARCH_DIAGRAMS } from './diagrams.js';

export const PART_PIPELINE = {
    id: 'part_pipeline',
    label: 'Part I',
    title: 'The Design Pipeline',
    subtitle: 'How architects plan any space—from a Light Garden to a city district—before placing a single wall',
    units: [
        {
            id: 'design_pipeline_7_steps',
            number: 1,
            title: 'The 7-Stage Design Pipeline',
            subtitle: 'The Universal Process That Connects Every Discipline',
            readTime: '4 min',
            diagramSvg: ARCH_DIAGRAMS.designPipeline,
            whyItMatters: 'No single discipline teaches the whole workflow—whether you are designing an apartment, a Light Garden, a shopping mall, or a theme park, professionals follow the exact same sequence so problems get solved while lines are cheap to move.',
            sections: [
                {
                    heading: 'Stages 1–3: Site → Program → Adjacency Bubbles',
                    body: 'Never start by drawing walls or choosing colors. Stage 1 (Site Analysis): map boundaries, slopes, water, daylight direction, and where nearby roads or attractions meet your edge. Stage 2 (Program): list every activity and approximate size needed (entry plaza, main showcase, rest seating, service access). Stage 3 (Bubble Diagram): draw loose circles for each zone and connect which zones must touch, which need visual contact, and which must stay buffered for noise or privacy.'
                },
                {
                    heading: 'Stages 4–5: Circulation Loops → Massing & Sightlines',
                    body: 'Stage 4 (Circulation Topology): trace how a visitor enters, discovers every feature without awkward dead ends, and branches smoothly toward neighboring attractions. Stage 5 (Massing & Section): test heights, focal landmarks, vertical reveals, and sightline screens before adding surface detail.'
                },
                {
                    heading: 'Stages 6–7: Lighting/Materiality → First-Person Eye-Height Test',
                    body: 'Stage 6 (Detail & Atmosphere): layer paving changes, plants, trim, and day/night lighting so paths read effortlessly. Stage 7 (1.7 m Eye-Height Walk-Through): test the design at real human eye level—check clearances, whether doorways align cleanly, whether a path feels inviting, and loop back to Stage 3–5 to fix friction immediately.'
                }
            ],
            doAvoid: {
                doText: 'Lock site edges, adjacency bubbles, and circulation loops BEFORE building walls or picking decorative finishes.',
                avoidText: 'Placing a cool centerpiece first and then trying to jam cramped paths, doors, or utilities around it afterward.'
            },
            glossary: [
                { term: 'Program', def: 'The complete list of zones, experiences, capacities, and clearances a project must support.' },
                { term: 'Bubble Diagram', def: 'A pre-wall sketch mapping zone relationships and adjacency before committing to geometry.' },
                { term: 'Parti', def: 'The single big organizing idea (loop, spine, courtyard, hub) that holds the entire project together.' }
            ],
            habitatNote: 'This is the exact principle behind Island Three\'s Master City Planner: terrain and hydrology rules run first, road networks and districts second, plots third, and fine details like chargers and signs last.'
        },
        {
            id: 'worked_case_light_garden',
            number: 2,
            title: 'Worked Case Study: Planning a Light Garden',
            subtitle: 'Applying the Pipeline Step-by-Step to an Experiential Attraction',
            readTime: '5 min',
            diagramSvg: ARCH_DIAGRAMS.lightGardenPlan,
            whyItMatters: 'Abstract theory clicks the moment you walk through a real example. Imagine you want to build a glowing "Light Garden" park inside Island Three—here is exactly how an architect plans every path, branch, and reveal before laying one stone.',
            sections: [
                {
                    heading: 'Step 1 — Site & Neighbor Hookups',
                    body: 'Look outward before looking inward: where is the street or promenade entrance? What neighboring attractions sit nearby (a plaza, café, river overlook, or next park)? Mark those exact connection vectors on the site edge first so your garden feels stitched into the city instead of walled off.'
                },
                {
                    heading: 'Step 2 — Choose the Path Logic (Primary Loop + Smart Branches)',
                    body: 'If you build one straight path to a dead end, visitors have to turn around and walk past the exact same view backward. Instead, design a Primary Discovery Loop (3.0–4.0 m wide) encircling a central reflecting pool & focal Light Pavilion. Every light installation sits along the loop so one continuous walk lets you see everything—and two gentle Branch Spurs peel off near the far side to connect straight into adjacent attractions or a café plaza.'
                },
                {
                    heading: 'Step 3 — Focal Landmark, Dark Buffer & Pacing',
                    body: 'Light only feels magical against controlled darkness. Frame the garden perimeter with a gentle landscaped berm or dense evergreen hedge to block harsh streetlamps (Sightline Screening). Place your tallest glowing sculpture at the center so it pulls people in from the street (a visual magnet), then pace the loop with alternating bright discovery groves and quiet shaded bench alcoves where visitors pause and look across the water.'
                }
            ],
            table: {
                caption: 'Light Garden Practical Planning Dimensions',
                headers: ['Element', 'Target Dimension', 'Design Reason'],
                rows: [
                    ['Primary Loop Walkway', '3.2 – 4.0 m wide', 'Allows two couples to pass comfortably while pausing for views'],
                    ['Attraction Branch Spur', '2.4 – 3.0 m wide', 'Signals secondary path clearly without feeling cramped'],
                    ['Bench / Viewing Pocket', '1.8 m recessed alcove', 'Keeps seated visitors out of the moving pedestrian stream'],
                    ['Perimeter Hedge / Berm', '1.8 – 2.5 m high', 'Screens street glare so luminous features pop cleanly at dusk']
                ]
            },
            glossary: [
                { term: 'Primary Loop', def: 'A closed scenic circuit ensuring visitors experience every attraction with zero forced backtracking.' },
                { term: 'Branch Spur', def: 'A deliberate secondary path linking the loop cleanly to neighboring venues or plazas.' },
                { term: 'Dark Buffer', def: 'Perimeter foliage or berming that shields an illuminated garden from competing street glare.' }
            ],
            habitatNote: 'Notice how the same loop-and-branch rule works equally well for a botanical garden, a waterfront sculpture park, or a future themed entertainment zone along one of Island Three\'s six valleys.'
        },
        {
            id: 'circulation_topologies',
            number: 3,
            title: 'Circulation Topologies & Adjacency',
            subtitle: 'Choosing Linear, Hub-and-Spoke, Loop-and-Branch, or Grid',
            readTime: '4 min',
            diagramSvg: ARCH_DIAGRAMS.circulationTopologies,
            whyItMatters: 'Every building, park, or city uses one of four core movement skeletons. Picking the right skeleton up front eliminates 80% of layout headaches, dead ends, and disorienting corridors.',
            sections: [
                {
                    heading: '1. Linear Spine vs. 2. Hub-and-Spoke',
                    body: 'A Linear Spine strings rooms or exhibits along one clear axis—great for art galleries, boardwalks, and apartment corridors, as long as both ends terminate on a window, courtyard, or anchor (never a blank wall). Hub-and-Spoke places one unforgettable central anchor (a library rotunda or theme-park castle plaza) with clear spokes radiating out, giving instant mental orientation from anywhere in the hub.'
                },
                {
                    heading: '3. Loop-and-Branch vs. 4. Urban Grid',
                    body: 'Loop-and-Branch is the gold standard for shopping malls, museums, botanical/light gardens, and zoos: a continuous circuit moves people past every experience effortlessly while branches connect out to parking, transit, or neighboring attractions. An Urban Grid excels for cities and commercial office floors where flexible parcel subdivision, multiple parallel routes, and clear addresses matter most.'
                },
                {
                    heading: 'Separating Guest Flow from Service Flow',
                    body: 'In serious hospitality, retail, and theme-park architecture, delivery trucks, trash, storage, and mechanical maintenance never cross the main guest vista. Even a simple rear service hallway or perimeter alley keeps the public experience effortless and cinematic.'
                }
            ],
            doAvoid: {
                doText: 'Match your circulation skeleton to the experience: Hub for orientation, Loop for complete discovery, Spine for dramatic progression.',
                avoidText: 'Long dead-end corridors or branching mazes where visitors lose track of what they already saw.'
            },
            glossary: [
                { term: 'Terminated Vista', def: 'Placing a window, sculpture, doorway, or glowing focal point at the exact end of a path or hall.' },
                { term: 'Back-of-House', def: 'Hidden service corridors, docks, and utility zones separated from public guest circulation.' }
            ],
            habitatNote: 'Look at the Central Library you are sitting in: it uses a Hub-and-Spoke Rotunda for orientation combined with perimeter passages linking Halls 1A–1D into a soft outer loop—with the elevator and stairwell tucked into the rear service core.'
        }
    ],
    assessment: {
        title: 'Part I Assessment — Design Pipeline & Circulation',
        subtitle: 'Apply the 7-stage design pipeline, loop-and-branch planning, and sightline logic to real scenarios.',
        questions: [
            {
                question: 'You want to build an illuminated "Light Garden" next to a waterfront plaza and a café. Why is a Primary Loop with two Branch Spurs superior to a single straight path ending at a gazebo?',
                options: [
                    'Loops use less paving stone than straight paths.',
                    'A loop lets visitors see every exhibit in one continuous walk with zero backtracking, while branches seamlessly link to neighboring attractions.',
                    'Straight paths cannot support outdoor lighting fixtures.'
                ],
                correctIndex: 1,
                explanation: 'Correct! A primary loop guarantees 100% discovery without forcing guests to walk backward over the same path, and deliberate branch spurs tie the garden organically into adjacent venues.'
            },
            {
                question: 'In the 7-stage architectural design pipeline, what should happen BEFORE you draw permanent walls or choose wall textures?',
                options: [
                    'Site analysis, program list, adjacency bubble diagram, and circulation topology.',
                    'Picking interior paint colors and light fixture brands.',
                    'Building decorative roof trim first so exterior photos look finished.'
                ],
                correctIndex: 0,
                explanation: 'Spot on. Solving site edges, zone adjacencies, and circulation loops while the plan is still abstract prevents dead-end hallways, clashing rooms, and costly rework.'
            },
            {
                question: 'When adding benches along a 3.5 m scenic garden walkway, where should the seating sit?',
                options: [
                    'Centered in the middle of the walkway to slow crowds down.',
                    'Tucked into a recessed 1.8 m viewing alcove off the main path edge so seated guests stay out of foot traffic.',
                    'Facing away from the garden toward a solid perimeter fence.'
                ],
                correctIndex: 1,
                explanation: 'Exactly right—recessed edge alcoves protect the walking stream while giving seated visitors a secure back ("refuge") and an unobstructed view ("prospect").'
            }
        ]
    }
};
