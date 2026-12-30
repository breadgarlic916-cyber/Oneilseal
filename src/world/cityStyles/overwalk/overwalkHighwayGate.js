/**
 * File: src/world/cityStyles/overwalk/overwalkHighwayGate.js
 * Completed 1:1 Overwalk City Highway Gateway & Outer Rim Overlook Complex
 *
 * Built at BOTH the West (`dir = -1`) and East (`dir = +1`) ends of the Main Highway Boulevard (`y = 0`)
 * where the Inter-City Highway meets the outermost Tier L Overwalk blocks:
 *  - Twin architectural concrete/steel Gateway Pylon Towers & Overhead Illuminated Portal Arch Truss
 *  - Panoramic `+5.00 m` Cantilevered Overlook Bridge & Warm Cedar Vista Deck (`36 × 12 m`) with
 *    `4.60 m` semi-truck clearance, 4 shaded timber pergolas, teak benches, stone shade planters,
 *    scenic binoculars, globe lanterns & seamless openings straight onto both flanking blocks' promenades
 *  - Dual Grand 24-Step Rim Trailhead Stairways (`5.00 -> 0.32 m`) descending to twin landscaped
 *    Level 1 Outer Rim Trailhead Plazas with covered Hoverbike Rest/Charge Bays & benches!
 */

/**
 * Emit one complete Overwalk Highway Gateway Complex at `(gate.x, 0)` facing `gate.dir` (`+1` East / `-1` West).
 */
export function buildOverwalkHighwayGateway(c, gate, { ext, pushBoxCol, addTree }) {
    const dir = gate.dir; // +1 = East Gate (+X outward), -1 = West Gate (-X outward)
    const gx = gate.x;

    // Helper: local `(u >= 0 outward, v across highway)` -> city-local `(cx, cy)` + box collider
    const toCity = (u, v) => [gx + dir * u, dir * v];
    const addCol = (u0, u1, v0, v1, y0, y1) => {
        const um = (u0 + u1) * 0.5;
        const vm = (v0 + v1) * 0.5;
        const [cx, cy] = toCity(um, vm);
        pushBoxCol(cx, cy, Math.abs(u1 - u0), Math.abs(v1 - v0), y0, y1);
    };

    const E = ext.startBuilding({
        lx: gx,
        ly: 0,
        w: 24,
        d: 44,
        h: 12.0,
        elevOff: 0,
        skipFooting: true,
        rotOff: dir < 0 ? Math.PI : 0,
        col: '#e5ded0',
        roofCol: '#334155',
        facing: 1
    }, 1);

    const box = (u, y0, v, su, sy, sv, col, isMetal = false, solid = true) => {
        E.addBox(u, y0, v, su, sy, sv, col, isMetal);
        if (solid) addCol(u - su * 0.5, u + su * 0.5, v - sv * 0.5, v + sv * 0.5, y0, y0 + sy);
    };
    const glass = (u, y0, v, su, sy, sv, solid = true) => {
        E.addGlass(u, y0, v, su, sy, sv, true);
        if (solid) addCol(u - su * 0.5, u + su * 0.5, v - sv * 0.5, v + sv * 0.5, y0, y0 + sy);
    };

    // =========================================================================
    // 1. LEVEL 1 LANDSCAPED OUTER RIM TRAILHEAD PLAZAS (`|v| = 4.20..22.00, u = 0..18.0`)
    //    Strictly clear of the `8.40 m` two-lane Inter-City Highway (`|v| < 4.20`)!
    // =========================================================================
    for (const sv of [-1, 1]) {
        // Paved limestone trailhead plaza slab (`y = 0.00..0.32 m`) + crisp granite curbstone
        box(9.00, 0.00, sv * 13.10, 18.00, 0.32, 17.80, '#cbd5e1', false, true);
        E.addBox(9.00, 0.04, sv * 4.32, 18.00, 0.30, 0.24, '#94a3b8');

        // Outer Rim Trailhead Resting Bench & Ornamental Stone Planter (`> 4 m` clear of stair landing!)
        box(15.80, 0.32, sv * 14.20, 0.62, 0.46, 2.80, '#92400e', false, true);
        box(15.60, 0.32, sv * 11.40, 2.20, 0.56, 2.20, '#64748b', false, true);
        E.addBox(15.60, 0.88, sv * 11.40, 1.80, 0.06, 1.80, '#166534');
        const [t1x, t1y] = toCity(15.60, sv * 11.40);
        addTree(t1x, t1y, 5.2, 0, 2);

        // Covered Hoverbike Welcome / Rest & Charge Bay (`u = 13.0..17.6, |v| = 5.4..9.8`, highway-side arrival!)
        box(15.30, 0.32, sv * 7.60, 4.60, 0.06, 4.40, '#334155', false, false);
        for (const du of [-2.00, 2.00]) {
            for (const dv of [-1.90, 1.90]) {
                E.addCyl(15.30 + du, 0.38, sv * (7.60 + dv), 0.10, 2.65, '#475569');
            }
        }
        box(15.30, 3.03, sv * 7.60, 4.90, 0.18, 4.70, '#334155', true, false);
        E.addEmissive(15.30, 2.95, sv * 7.60, 4.00, 0.06, 0.14, '#38bdf8');
        // Charging pedestal bar
        box(17.10, 0.38, sv * 7.60, 0.36, 1.15, 2.40, '#1e293b', true, true);
        E.addEmissive(16.90, 1.10, sv * 7.60, 0.06, 0.20, 1.80, '#22d3ee');

        // Sculptural Structural Support Piers seated strictly on curbwalk (`|v| = 5.60, 16.80` -> ZERO piers in asphalt!)
        for (const pu of [2.20, 9.80]) {
            E.addCyl(pu, 0.32, sv * 5.60, 0.42, 4.28, '#475569');
            addCol(pu - 0.42, pu + 0.42, sv * 5.60 - 0.42, sv * 5.60 + 0.42, 0.32, 4.60);
            E.addCyl(pu, 0.32, sv * 16.60, 0.36, 4.28, '#475569');
            addCol(pu - 0.36, pu + 0.36, sv * 16.60 - 0.36, sv * 16.60 + 0.36, 0.32, 4.60);
        }
        // Sculptural Architectural Buttress Retaining Wing tying the gateway deck into flanking blocks
        box(0.30, 0.32, sv * 15.80, 0.60, 4.44, 4.40, '#64748b', false, true);
    }

    // =========================================================================
    // 2. PANORAMIC `+5.00 m` CANTILEVERED OVERLOOK BRIDGE & CEDAR VISTA DECK (`12 × 36 m`)
    //    True `4.60 m` clear semi-truck headroom under dark steel twin box-girders!
    // =========================================================================
    // Twin underside steel box-girders (`y = 4.60..4.76`)
    E.addBox(1.80, 4.60, 0.00, 0.42, 0.16, 36.00, '#334155', true);
    E.addBox(10.20, 4.60, 0.00, 0.42, 0.16, 36.00, '#334155', true);
    // Main continuous limestone Overlook Bridge structural deck (`u = 0..12.0, v = -18.0..+18.0, y = 4.76..5.00`)
    box(6.00, 4.76, 0.00, 12.00, 0.24, 36.00, '#e5ded0', false, true);
    // Warm Cedar Observation Vista Planking along the outer valley half (`u = 6.4..11.8, y = 5.005..5.025`)
    E.addBox(9.10, 5.005, 0.00, 5.40, 0.020, 35.20, '#b48a60');
    // Outer Gateway Fascia Beam & Illuminated `4.60 m` Clearance / Welcome Band facing Highway!
    E.addBox(12.14, 4.62, 0.00, 0.28, 0.46, 12.40, '#1e293b', true);
    E.addEmissive(12.30, 4.78, 0.00, 0.06, 0.14, 11.40, '#facc15');

    // =========================================================================
    // 3. TWIN GATEWAY PYLON TOWERS & OVERHEAD ILLUMINATED PORTAL ARCH TRUSS (`y = 5.00..11.60 m`)
    // =========================================================================
    for (const sv of [-1, 1]) {
        // Monumental flanking pylon towers on the overlook deck (strictly outside `|v| = 8.2` boulevard clearway!)
        box(6.00, 5.00, sv * 8.60, 1.80, 6.60, 1.20, '#475569', false, true);
        E.addBox(6.00, 5.00, sv * 8.60, 2.04, 0.42, 1.44, '#334155', true);
        E.addBox(6.00, 11.20, sv * 8.60, 2.04, 0.40, 1.44, '#334155', true);
        // Vertical glowing architectural cyan beacon fin facing outward down the Inter-City Highway
        E.addEmissive(6.96, 5.50, sv * 8.60, 0.10, 5.50, 0.26, '#38bdf8');
        E.addEmissive(5.04, 5.50, sv * 8.60, 0.10, 5.50, 0.26, '#f59e0b');
    }
    // Sweeping Overhead Steel Portal Truss Beam bridging the twin pylons (`y = 10.40..11.30`)
    E.addBox(6.00, 10.40, 0.00, 1.30, 0.90, 18.80, '#334155', true);
    E.addEmissive(6.68, 10.74, 0.00, 0.08, 0.22, 16.40, '#38bdf8');
    E.addEmissive(5.32, 10.74, 0.00, 0.08, 0.22, 16.40, '#fbbf24');

    // =========================================================================
    // 4. OVERLOOK AMENITIES: SHADED PERGOLAS, BENCHES, PLANTERS, BINOCULARS & LANTERNS
    // =========================================================================
    for (const sv of [-1, 1]) {
        // Twin Shaded Timber Pergolas (`v = ±14.8` & `v = ±5.2`, clear of the `v = ±9.7..±13.8` entry promenades!)
        for (const pv of [5.20, 15.20]) {
            const cv = sv * pv;
            for (const du of [-1.60, 1.60]) {
                for (const dv of [-1.45, 1.45]) {
                    box(4.80 + du, 5.00, cv + dv, 0.20, 3.10, 0.20, '#5c3a21', false, true);
                }
            }
            E.addBox(4.80, 8.10, cv, 3.60, 0.22, 3.30, '#78350f');
            for (let rx = -1.40; rx <= 1.41; rx += 0.70) {
                E.addBox(4.80 + rx, 8.32, cv, 0.14, 0.14, 3.50, '#92400e');
            }
            E.addEmissive(4.80, 7.98, cv, 0.36, 0.10, 0.36, '#fde68a');
            // Teak resting bench beneath pergola facing outward toward the valley vista
            box(4.30, 5.00, cv, 0.58, 0.46, 2.20, '#92400e', false, true);
        }

        // Stone Shade Planters with ornamental trees (`u = 2.40, v = ±15.20` & `u = 10.20, v = ±7.40`)
        box(10.20, 5.00, sv * 7.40, 1.80, 0.52, 1.80, '#64748b', false, true);
        E.addCyl(10.20, 5.52, sv * 7.40, 0.16, 2.20, '#5c4028');
        E.addCyl(10.20, 7.50, sv * 7.40, 1.15, 1.40, '#22c55e');

        // Brass Panoramic Viewing Binoculars along the outer cedar observation rail (`u = 11.20`)
        for (const bv of [2.80, 11.80]) {
            E.addCyl(11.20, 5.02, sv * bv, 0.06, 1.32, '#475569');
            E.addBox(11.26, 6.34, sv * bv, 0.34, 0.14, 0.28, '#0f172a', true);
        }

        // Tall Pedestrian Globe Lanterns lighting the valley vista edge
        for (const lv of [0.00, 9.20, 16.80]) {
            if (sv < 0 && lv === 0) continue;
            E.addCyl(11.55, 5.02, sv * lv, 0.07, 3.00, '#334155');
            E.addEmissive(11.55, 8.04, sv * lv, 0.28, 0.28, 0.28, '#fde68a');
        }
    }

    // =========================================================================
    // 5. CONTINUOUS PANORAMIC GLASS BALUSTRADES & WARM OAK HANDRAILS (`y = 5.00..6.02 m`)
    //    Leaves `v ∈ [-13.76, -9.74]` & `[+9.74, +13.76]` at `u = 0` 100% OPEN to city promenades,
    //    and leaves `u ∈ [9.40, 11.96]` at `v = ±18.0` 100% OPEN to both Rim Trailhead Stairs!
    // =========================================================================
    const addGlassRail = (u0, u1, v0, v1, yBase = 5.00) => {
        const um = (u0 + u1) * 0.5;
        const vm = (v0 + v1) * 0.5;
        const du = Math.abs(u1 - u0);
        const dv = Math.abs(v1 - v0);
        const su = du > dv ? du : 0.06;
        const sv = dv >= du ? dv : 0.06;
        glass(um, yBase, vm, su, 0.98, sv, true);
        E.addBox(um, yBase + 0.98, vm, du > dv ? du + 0.04 : 0.10, 0.06, dv >= du ? dv + 0.04 : 0.10, '#78350f');
    };

    // Outer Panoramic Valley Rim Rail (`u = 11.96`, spanning full `v = -17.96..+17.96` overlooking the valley!)
    addGlassRail(11.96, 11.96, -17.96, 17.96, 5.00);
    // Inner City-Facing Rail (`u = 0.04`): center highway bridge span + outer wings (leaving BOTH promenade entries open!)
    addGlassRail(0.04, 0.04, -9.74, 9.74, 5.00);
    addGlassRail(0.04, 0.04, -20.16, -13.76, 5.00);
    addGlassRail(0.04, 0.04,  13.76,  20.16, 5.00);
    // North & South Side Rails (`v = ±17.96`, from `u = 2.60..11.96`, leaving `u = 0.04..2.60` OPEN to stairs!)
    addGlassRail(2.60, 11.96, -17.96, -17.96, 5.00);
    addGlassRail(2.60, 11.96,  17.96,  17.96, 5.00);

    // =========================================================================
    // 6. DUAL GRAND 24-STEP RIM TRAILHEAD STAIRWAYS (`|v| = 18.00..20.20`, `5.00 -> 0.32 m`)
    //    Descend OUTWARD (`u = 2.60 -> 11.72`) onto a wide `6.28 m` open Trailhead Plaza landing!
    // =========================================================================
    const stairRun = 24 * 0.38; // 9.12 m
    const stairRise = 4.68;     // 5.00 - 0.32 m
    const slopeLen = Math.hypot(stairRun, stairRise);
    const slopeAng = -Math.atan2(stairRise, stairRun);
    for (const sv of [-1, 1]) {
        // Top Stair Landing (`u = 0.00..2.60, |v| = 18.00..20.20, y = 4.76..5.00`) + Corner Support Pier
        box(1.30, 4.76, sv * 19.10, 2.60, 0.24, 2.20, '#e5ded0', false, true);
        E.addCyl(0.40, 0.32, sv * 19.80, 0.24, 4.44, '#475569');
        addCol(0.16, 0.64, sv * 19.80 - 0.24, sv * 19.80 + 0.24, 0.32, 4.76);
        // Landing outer edge rail (`u = 0.04..2.60, v = ±20.16`)
        addGlassRail(0.04, 2.60, sv * 20.16, sv * 20.16, 5.00);

        // 24 Solid Walkable Steps descending OUTWARD from `u = 2.60 (y = 5.00)` down to `u = 11.72 (y = 0.32)`!
        for (let s = 0; s < 24; s++) {
            const topY = 5.00 - (s + 1) * 0.195; // 4.805 .. 0.320 m
            const stepU = 2.79 + s * 0.38;       // 2.60 .. 11.72 m
            box(stepU, 0.32, sv * 19.06, 0.38, Math.max(0.195, topY - 0.32 + 0.195), 2.12, '#d6cfc2', false, true);
        }
        // Smooth Continuous Sloped Outer Architectural Parapet & Warm Oak Handrail (ZERO jagged stair rectangles!)
        const midU = 2.60 + stairRun * 0.5;
        const midY = 0.32 + stairRise * 0.5;
        E.addBox(midU, midY + 0.02, sv * 20.16, slopeLen, 0.92, 0.12, '#94a3b8', false, 0, 0, slopeAng);
        E.addBox(midU, midY + 0.52, sv * 20.16, slopeLen + 0.06, 0.08, 0.16, '#78350f', false, 0, 0, slopeAng);
        // Solid invisible safety rail collider along the outer stair edge (`v = ±20.16`)
        addCol(2.60, 11.72, sv * 20.16 - 0.08, sv * 20.16 + 0.08, 0.32, 6.02);
    }

    E.finish();
}
