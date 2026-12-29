/**
 * File: src/world/library/courses/architecture/partTypologiesA.js
 * Part III (Chapters 9–13) — Architectural Disciplines:
 * Five-Star Apartments, Retail & Malls, Hospitality, Commercial/Mixed-Use & Civic Landmarks
 */

import { ARCH_DIAGRAMS } from './diagrams.js';

export const TYPOLOGY_UNITS_A = [
    {
        id: 'typology_five_star_apartments',
        number: 9,
        title: 'Residential & Five-Star Apartment Design',
        subtitle: 'How to Make Any Apartment Feel Like a Luxury Hotel Suite',
        readTime: '5 min',
        diagramSvg: ARCH_DIAGRAMS.fiveStarApartment,
        whyItMatters: 'A five-star hotel suite often fits inside the exact same 45–85 m² footprint as an ordinary apartment—yet stepping inside feels ten times calmer and more elevated. It is not luck or expensive marble; it is a repeatable set of architectural moves.',
        sections: [
            {
                heading: '1. Entry Decompression & Protected Privacy',
                body: 'Never open an apartment entry door straight onto a bed, a toilet door, or a cramped wall. Carve a 1.6 m × 2.0 m Entry Foyer with a subtle dropped ceiling soffit, a coat closet/console niche, and a clean sightline pulling your eye straight toward the living-room window vista—keeping the bedroom and bathroom discreetly tucked around a turn.'
            },
            {
                heading: '2. Acoustic Buffering via Servant Zones',
                body: 'Cheap apartments put the bedroom wall right next to the neighbor\'s TV or your own kitchen blender. Five-star layouts place Walk-In Closets, Built-In Wardrobes, and Bathrooms between the living room and the sleeping suite—turning storage into a free 1.5 m acoustic sound wall!'
            },
            {
                heading: '3. Ceiling Zoning, Continuous Floors & Built-In Millwork',
                body: 'Run one continuous warm floor material from foyer through living room to make the apartment feel 30% larger. Define zones overhead instead of with extra walls: drop the ceiling 30 cm over the foyer and kitchen with warm concealed cove light, letting the living room rise to 3.0–3.2 m. Tuck refrigerators, closets, and media walls flush into recessed architectural niches so nothing looks slapped onto drywall.'
            }
        ],
        doAvoid: {
            doText: 'Buffer bedrooms behind closets/baths, aim the front-door vista at daylight or art, and use flush built-in cabinetry + warm 2700K indirect coves.',
            avoidText: 'Opening the front door straight into the kitchen sink or bathroom door, chopping small floors with 4 mismatched tiles, or relying on one harsh overhead dome light.'
        },
        glossary: [
            { term: 'Entry Decompression', def: 'A small transitional foyer with a coat niche and lower soffit separating corridor noise from living space.' },
            { term: 'Acoustic Buffer', def: 'Using closets, bookshelves, or bathrooms between noisy public zones and quiet sleeping suites.' },
            { term: 'Dropped Soffit', def: 'A slightly lowered ceiling plane over kitchens/foyers that frames open-plan zones without walls.' }
        ],
        habitatNote: 'Even without touching existing buildings, applying these five rules to future luxury residential towers or custom homes immediately delivers genuine five-star hospitality atmosphere.'
    },
    {
        id: 'typology_retail_mall',
        number: 10,
        title: 'Retail & Shopping Mall Architecture',
        subtitle: 'Anchor Pull, Decompression Zones, Storefront Rhythm & Multi-Level Atriums',
        readTime: '5 min',
        diagramSvg: ARCH_DIAGRAMS.mallAtrium,
        whyItMatters: 'Retail architecture is applied human psychology in concrete and glass. Great malls and flagship stores don\'t push crowds with signs—they pull people naturally using anchors, sightlines, ceiling light, and effortless vertical discovery.',
        sections: [
            {
                heading: 'The Anchor Dumbbell & Loop Strategy',
                body: 'Place major destination Anchors (hoverbike showroom, grand food court, cinema, or department store) at opposite ends of a generous 5.0–7.0 m concourse—or around a clean closed Loop. Shoppers walking from Anchor A to Anchor B naturally pass every smaller inline boutique along the way without ever hitting a dead-end corridor.'
            },
            {
                heading: 'Multi-Level Visual Connectivity (Why Upper Floors Succeed or Die)',
                body: 'Upper mall floors fail when shoppers on Floor 1 can\'t see them. Carving a wide open skylit Atrium with glass mezzanine balustrades lets visitors spot glowing upper-floor shopfronts and lively balconies from the ground floor—and placing escalators or panoramic glass elevators right inside the atrium vista makes going upstairs effortless.'
            },
            {
                heading: 'Inside Individual Shops: Decompression Zone & Right-Turn Bias',
                body: 'The first 3.0–4.5 m inside any retail store is the Decompression Zone—shoppers are still adjusting their eyes and walking speed, so keep it open and uncluttered (put hero displays just past 4 m, not blocking the door!). Most visitors subconsciously angle slightly right and scan at eye level toward a bright focal Feature Wall at the back of the store.'
            }
        ],
        table: {
            caption: 'Retail & Mall Dimensional Standards',
            headers: ['Element', 'Typical Dimension', 'Architectural Role'],
            rows: [
                ['Main Mall Concourse', '5.5 – 8.0 m wide', 'Handles two-way browsing plus center kiosks/seating'],
                ['Inline Storefront Bay', '6.0 – 9.0 m wide', 'Matches structural column grid cleanly'],
                ['Retail Floor-to-Floor', '4.6 – 5.5 m tall', 'Accommodates tall storefront glazing + signage fascia'],
                ['Shop Decompression Zone', '3.0 – 4.5 m deep', 'Prevents bottlenecking right inside shop entries']
            ]
        },
        glossary: [
            { term: 'Anchor Tenant', def: 'A large high-draw destination placed at mall ends or corners to pull foot traffic past inline shops.' },
            { term: 'Decompression Zone', def: 'The clear 3–4 m transition buffer immediately inside a store entrance before merchandise begins.' }
        ],
        habitatNote: 'Island Three\'s Shopping Mall already nails the multi-level skylit atrium, glass balcony sightlines, and rhythmic tenant bays—making it a great live lab for adding future bundled tenants like a Card Shop or Arcade.'
    },
    {
        id: 'typology_hospitality',
        number: 11,
        title: 'Hospitality Architecture (Hotels, Lobbies & Lounges)',
        subtitle: 'Arrival Theater, Off-Axis Reception & Intimate Seating Islands',
        readTime: '4 min',
        whyItMatters: 'Hospitality architecture is the art of making strangers feel instantly cared for and unhurried—choreographing arrival, seating, acoustics, and service invisibility.',
        sections: [
            {
                heading: 'Arrival Theater & Off-Axis Check-In',
                body: 'Great hotels never slam a towering reception desk straight in your face 2 meters inside the door. Instead, the entrance opens onto a warm, sunlit lobby vista (a feature chandelier, hearth, garden court, or panoramic view), with the reception desk tucked calmly slightly off-axis to one side so guests can breathe and orient themselves first.'
            },
            {
                heading: 'Seating Islands Inside Grand Volumes',
                body: 'A giant lobby with chairs lined against the perimeter feels like an airport waiting room. Hotels break large rooms into intimate human-scale Seating Islands using area rugs, low sofas facing each other across coffee tables, warm table lamps, and partial timber screens—creating cozy rooms-within-a-room.'
            },
            {
                heading: 'Invisible Back-of-House Service',
                body: 'Linen carts, kitchen deliveries, and staff elevators travel through dedicated back-of-house corridors behind the guest rooms and restaurant kitchens so the public stage stays serene.'
            }
        ],
        glossary: [
            { term: 'Porte-Cochère', def: 'A covered vehicle arrival canopy protecting guests stepping from transport to the lobby threshold.' },
            { term: 'Seating Island', def: 'A rug-anchored cluster of inward-facing sofas and low tables that brings human warmth to tall rooms.' }
        ],
        habitatNote: 'Notice how even in Hall 1D\'s studio redesign, anchoring seating clusters on woven rugs with low tables turns an open wing into an inviting space you actually want to linger in.'
    },
    {
        id: 'typology_commercial_mixed',
        number: 12,
        title: 'Commercial, Office & Mixed-Use Architecture',
        subtitle: 'Daylight Lease Depth, Active Street Plinths & Core Efficiency',
        readTime: '3 min',
        whyItMatters: 'Commercial and mixed-use buildings form the backbone of vibrant downtowns by stacking public life at street level under quiet offices or apartments above.',
        sections: [
            {
                heading: 'The Active Ground-Floor Plinth (Base–Middle–Top)',
                body: 'Classic urban towers follow a tripartite composition: a tall, transparent Ground Plinth (4.5–6.0 m) full of shops, cafés, and welcoming entrances that animate the sidewalk; a disciplined rhythmic Middle shaft of repeatable office or residential floors; and a distinctive Crown (stepped parapet, sky-garden, or lantern) meeting the sky.'
            },
            {
                heading: 'The 12–14 Meter Daylight Rule',
                body: 'Natural window daylight only penetrates effectively about 2.5× the window head height—roughly 10–14 m inward. That is why great office towers place elevators, stairs, and restrooms in a tight central Core and keep leased workspace within 12–14 m of the glass facade.'
            }
        ],
        glossary: [
            { term: 'Tripartite Facade', def: 'Dividing a tall building cleanly into Base (plinth), Middle (shaft), and Top (crown).' },
            { term: 'Core-to-Glass Depth', def: 'Distance from the central elevator/stair core to perimeter windows, ideally <= 14 m for daylight.' }
        ],
        habitatNote: 'Whenever you design downtown towers in Island Three, giving the ground floor taller glazing and an inviting recessed arcade makes walking past them at street level feel alive.'
    },
    {
        id: 'typology_civic_cultural',
        number: 13,
        title: 'Civic & Cultural Landmarks',
        subtitle: 'Legibility, Elevated Plinths, Universal Access & Acoustic Zoning',
        readTime: '3 min',
        whyItMatters: 'City halls, libraries, museums, and transit terminals belong to everyone. Their architecture must announce "this place is public and important" from two blocks away without needing a billboard.',
        sections: [
            {
                heading: 'Civic Legibility & The Elevated Plinth',
                body: 'Raising a civic building 0.8–1.4 m onto a broad stone terrace plinth with generous steps, integrated ADA ramps, and a rhythmic columned portico instantly distinguishes it from everyday shops and houses—creating a ceremonial public porch where citizens gather.'
            },
            {
                heading: 'Acoustic Zoning: Loud Heart vs. Quiet Wings',
                body: 'A civic lobby or rotunda is meant for footsteps, conversation, and orientation. Flanking study halls, council chambers, or museum galleries need clean wall buffers, warm timber/carpet acoustics, and generous threshold portals so quiet focus coexists peacefully beside public grandeur.'
            }
        ],
        glossary: [
            { term: 'Civic Legibility', def: 'How instantly a visitor recognizes a public landmark and its main entrance purely from architectural form.' },
            { term: 'Portico', def: 'A roofed colonnade porch marking a formal civic entrance and sheltering the threshold.' }
        ],
        habitatNote: 'City Hall and this Central Library both follow classic civic legibility: elevated stone terraces, broad forecourt lawns/pools, 6-column porticos, and central vertical skylights.'
    }
];
