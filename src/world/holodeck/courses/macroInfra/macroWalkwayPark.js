/**
 * File: src/world/holodeck/courses/macroInfra/macroWalkwayPark.js
 * Hall 1D Concept Lab — Island Macro-Infrastructure • Module 3: 32 km Linear Walkway Park & River Crossing
 *
 * True 1:1 walkable prototype of the continuous end-to-end Island Greenway Park right where
 * it crosses the meandering Island River:
 *  - Dual-corridor linear park: 4.4 m Limestone Pedestrian Promenade + 2.8 m Shaded Tree Median +
 *    4.4 m Dedicated Bike / Hover-Cruiser Ribbon flanked by lush park meadows
 *  - Signature Cedar & Steel Arch Bridge rising gently (`y = 0.00 → 1.80 m`) over the 14 m river
 *    with seamless sloped glass rails (`H.addStairRail`) and a Cantilevered West River Overlook Balcony
 *  - Timber Greenway Rest Pavilion & Milepost Marker on the North bank
 */

import * as THREE from 'three';
import { createHolodeckBuilder } from '../../holodeckBuilder.js';

function addBridgeArchRib(H, xPos, yBase, halfSpan, archH) {
    const segs = 16;
    for (let i = 0; i < segs; i++) {
        const t0 = i / segs;
        const t1 = (i + 1) / segs;
        const z0 = -halfSpan + t0 * halfSpan * 2;
        const z1 = -halfSpan + t1 * halfSpan * 2;
        const y0 = yBase + Math.sin(t0 * Math.PI) * archH;
        const y1 = yBase + Math.sin(t1 * Math.PI) * archH;
        const len = Math.hypot(z1 - z0, y1 - y0) + 0.04;
        const m = H.addBox(xPos, (y0 + y1) * 0.5 - 0.14, (z0 + z1) * 0.5, 0.28, 0.28, len, '#e2e8f0', false);
        m.rotation.x = -Math.atan2(y1 - y0, z1 - z0);
        // Vertical suspender cables dropping from arch rib down to bridge edge
        if (i > 1 && i < segs - 1 && i % 2 === 0) {
            const hCable = Math.max(0.2, y0 - yBase);
            H.addCyl(xPos, yBase, z0, 0.03, hCable, '#94a3b8', false, {}, 8);
        }
    }
}

export function buildMacroWalkwayParkStage(api) {
    const H = createHolodeckBuilder();
    H.addHolodeckFloor(88, -3.2, '#050b16', '#17253b');

    // ---- MEANDERING ISLAND RIVER CHANNEL (`z = -7.00..+7.00`, `14 m` wide, water `y = -1.60 m`) ----
    H.addBox(0, -3.00, 0, 64.0, 0.30, 15.6, '#1e293b', false);
    H.addBox(0, -1.78, 0, 63.6, 0.18, 14.0, '#0284c7', false, {
        rough: 0.12, metal: 0.18, emissive: '#0369a1', emissiveIntensity: 0.58
    });
    for (const [fx, fz] of [[-18, -3.2], [-10, 2.4], [-2, -1.8], [8, 3.0], [16, -2.5], [22, 1.2], [-22, 1.8]]) {
        H.addBox(fx, -1.58, fz, 5.4, 0.02, 0.22, '#7dd3fc', false, { emissive: '#38bdf8', emissiveIntensity: 1.25 });
    }

    // ---- NORTH & SOUTH GREENWAY PARK GROUNDS (`|z| = 7.00..26.00`, strictly disjoint strips -> ZERO z-fighting!) ----
    for (const sz of [-1, 1]) {
        const zMid = sz * 16.50;
        const dBank = 19.00;
        // Stone river embankment wall (`|z| = 7.00`, `y = -2.80..0.00 m`)
        H.addBox(0, -2.80, sz * 7.12, 36.0, 2.56, 0.24, '#64748b', false);
        // 5 strictly disjoint ground strips (`y = -0.24..0.00 m`)
        H.addBox(-10.90, -0.24, zMid, 10.20, 0.24, dBank, '#16a34a', true); // West Park Lawn (`x = -16.0..-5.8`)
        H.addBox(-3.60, -0.24, zMid, 4.40, 0.24, dBank, '#e5ded0', true);   // Limestone Pedestrian Promenade (`-5.8..-1.4`)
        H.addBox(0.00, -0.24, zMid, 2.80, 0.24, dBank, '#15803d', true);    // Shaded Tree & Wildflower Median (`-1.4..+1.4`)
        H.addBox(3.60, -0.24, zMid, 4.40, 0.24, dBank, '#cbd5e1', true);    // Bike / Hover-Cruiser Ribbon (`+1.4..+5.8`)
        H.addBox(10.90, -0.24, zMid, 10.20, 0.24, dBank, '#16a34a', true);  // East Park Lawn (`+5.8..+16.0`)

        // Glowing cyan edge markers on the Bike / Hover-Cruiser Ribbon (`|z| = 11.2..25.6`, clear of bridge approach!)
        H.addBox(1.55, 0.008, sz * 18.4, 0.10, 0.012, 14.2, '#22d3ee', false, { emissive: '#06b6d4', emissiveIntensity: 0.7 });
        H.addBox(5.65, 0.008, sz * 18.4, 0.10, 0.012, 14.2, '#22d3ee', false, { emissive: '#06b6d4', emissiveIntensity: 0.7 });

        // Lush Tree Allée along the Central Median & Outer Park Lawns (clear of `|z| = 7..11` bridge ramps
        // and completely clear of the North-West Rest Pavilion footprint `x ∈ [-13.5, -7.5], z ∈ [-19.5, -13.5]`!)
        for (const tz of [13.5, 18.5, 23.5]) {
            H.addCyl(0.0, 0.0, sz * tz, 0.18, 2.7, '#5c4028', true);
            H.addCyl(0.0, 2.55, sz * tz, 1.55, 1.8, '#22c55e', false);
            for (const sx of [-1, 1]) {
                // North-West outer lawn houses the Rest Pavilion & MILE 11.4 sign — frame it cleanly below instead!
                if (sz < 0 && sx < 0) continue;
                H.addCyl(sx * 9.5, 0.0, sz * (tz - 2.0), 0.20, 3.0, '#5c4028', false);
                H.addCyl(sx * 9.5, 2.80, sz * (tz - 2.0), 1.85, 2.1, '#22c55e', false);
            }
            // Warm pedestrian lanterns along the stroll promenade edge
            H.addCyl(-5.45, 0.0, sz * tz, 0.08, 2.6, '#334155', false);
            H.addBox(-5.45, 2.62, sz * tz, 0.24, 0.20, 0.24, '#fde68a', false, { emissive: '#fbbf24', emissiveIntensity: 1.4 });
        }
        // Scenic riverbank guardrails flanking the bridge (`|x| = 5.80..16.00`)
        for (const sx of [-1, 1]) {
            H.addGlass(sx * 10.90, 0.00, sz * 7.06, 10.16, 0.96, 0.08, true, '#bae6fd');
            H.addBox(sx * 10.90, 0.96, sz * 7.06, 10.16, 0.06, 0.11, '#78350f', false);
        }

        // Gentle 10-step Bridge Approach Ramp (`|x| <= 5.71`, 1 cm clear of glass rails at `±5.76`!)
        for (let s = 0; s < 10; s++) {
            const topY = (s + 1) * 0.18;
            const rz = sz * (10.80 - s * 0.40);
            H.addBox(0, 0.00, rz, 11.42, topY, 0.40, '#d6cfc2', true);
        }
    }

    // ---- SIGNATURE PEDESTRIAN & BIKE RIVER-CROSSING ARCH BRIDGE (`x = -5.80..+5.80, z = -7.00..+7.00, y = 1.56..1.80 m`) ----
    H.addBox(0, 1.56, 0, 11.60, 0.24, 14.00, '#b48a60', true);
    for (const sx of [-1, 1]) {
        H.addBox(sx * 5.65, 1.34, 0, 0.28, 0.22, 14.00, '#334155', false);
        addBridgeArchRib(H, sx * 5.65, 1.80, 7.00, 3.80);
    }
    // Cantilevered West River Overlook Balcony (`x = -9.60..-5.80, z = -3.40..+3.40, y = 1.56..1.80 m`)
    H.addBox(-7.70, 1.56, 0, 3.80, 0.24, 6.80, '#e5ded0', true);
    for (const bz of [-1.8, 1.8]) {
        H.addBox(-8.90, 1.80, bz, 0.60, 0.46, 2.0, '#92400e', true);
    }
    // TWO UNIFIED CONTINUOUS 3D BRIDGE + RAMP + BALCONY GUARDRAIL PATHS (ZERO CORNER OR SLOPE SEAMS!)
    H.addGuardrailPath([
        [5.76, 0.00, 11.00], [5.76, 1.80, 7.00], [5.76, 1.80, -7.00], [5.76, 0.00, -11.00]
    ], 1.80, 1.02, true);
    H.addGuardrailPath([
        [-5.76, 0.00, 11.00], [-5.76, 1.80, 7.00], [-5.76, 1.80, 3.36],
        [-9.56, 1.80, 3.36], [-9.56, 1.80, -3.36], [-5.76, 1.80, -3.36],
        [-5.76, 1.80, -7.00], [-5.76, 0.00, -11.00]
    ], 1.80, 1.02, true);

    // ---- TIMBER GREENWAY REST PAVILION & MILEPOST ON NORTH BANK (`x = -10.5, z = -16.5`) ----
    H.addBox(-10.5, 0.00, -16.5, 5.4, 0.14, 5.4, '#b48a60', true);
    for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
            H.addBox(-10.5 + sx * 2.35, 0.14, -16.5 + sz * 2.35, 0.22, 3.10, 0.22, '#5c4028', true);
        }
    }
    H.addBox(-10.5, 3.24, -16.5, 6.0, 0.24, 6.0, '#334155', false);
    H.addBox(-10.5, 0.14, -16.5, 2.4, 0.76, 1.2, '#b48a60', true); // Picnic table inside pavilion
    H.addSign(-10.5, 3.45, -13.42, 5.2, 0.72, 0, 1, 'MILE 11.4 • 32 km ISLAND GREENWAY', 'REST PAVILION • WATER • BIKE STATION', '#34d399');
    // Cleanly framed North-West shade trees well outside Pavilion roof (`x ∈ [-13.5,-7.5], z ∈ [-19.5,-13.5]`) & sign sightline
    for (const [tx, tz] of [[-13.8, -22.4], [-14.0, -10.4]]) {
        H.addCyl(tx, 0.0, tz, 0.20, 3.0, '#5c4028', false);
        H.addCyl(tx, 2.80, tz, 1.85, 2.1, '#22c55e', false);
    }

    // Overhead Crossing Header & Lighting
    H.addSign(0, 6.45, 0, 9.8, 1.15, 0, 1, 'MODULE 3 • 32 km WALKWAY PARK & RIVER CROSSING', 'PEDESTRIAN PROMENADE • BIKE RIBBON • ARCH BRIDGE & OVERLOOK', '#34d399');
    H.addPointLight(0, 9.5, 14, 0xfef3c7, 1.8, 36);
    H.addPointLight(0, 9.5, -14, 0xfef3c7, 1.8, 36);
    H.addPointLight(0, 8.5, 0, 0xe0f2fe, 2.2, 42);
    H.addPointLight(-8.0, 5.0, 0, 0xfde68a, 1.4, 20);

    H.addPortal(-3.60, 0.00, -21.00, 'MODULE 4 • FARM & INFRA CORRIDORS', '#22d3ee');
    H.addTrigger('macro_m3_next', -3.60, -21.00, 1.4, 1.4, () => api.nextStage(), true, -0.5, 2.6);

    return {
        ...H,
        skyColor: 0x0b1628,
        ambientColor: 0xdbeafe,
        ambientIntensity: 0.70,
        spawn: { x: -3.60, y: 0.00, z: 20.50, yaw: 0.0, pitch: -0.04 },
        objective: 'Walk down the 1:1 32 km Greenway Promenade, cross the signature Cedar Arch Bridge (step out onto the West River Overlook Balcony!), pass the Mile 11.4 Rest Pavilion, and enter Module 4.',
        openingDialogue: [
            {
                speaker: 'Concept Lab • Island Macro-Infrastructure — Module 3: 32 km Greenway',
                text: '1:1 walkable prototype of the continuous 32 km Walkway Park right where it crosses the Island River: limestone stroll promenade, shaded tree median, dedicated bike/cruiser ribbon, arch bridge with river overlook balcony, and rest pavilion.'
            }
        ]
    };
}
