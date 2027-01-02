/**
 * File: src/world/holodeck/courses/overwalkBlocks/overwalkOuterGuardrails.js
 * Shared Level 2 (`y = +5.00 m`) Outer Perimeter Glass Guardrail Builder for ALL Tier L Modules (`M2..M10`)
 *
 * - In Holodeck Sim 3 (`bridgePorts == null`): emits the EXACT standalone 2-path perimeter
 *   balustrades (100% byte-for-byte identical to verified `51/51` compliance!).
 * - In Live Overwalk City (`bridgePorts = { hasN, hasS, hasE, hasW, gateW, gateE }`): opens clean
 *   `4.02 m` walkable sky-bridge portals at the exact `4.10 m` Overwalk Promenade corners wherever
 *   an adjacent block (or Highway Gateway Overlook) connects, keeping outer rim edges 100% closed!
 */

function subtractIntervals(start, end, cuts) {
    let segs = [[start, end]];
    for (let i = 0; i < cuts.length; i++) {
        const [c0, c1] = cuts[i];
        const next = [];
        for (let j = 0; j < segs.length; j++) {
            const [s0, s1] = segs[j];
            if (c1 <= s0 || c0 >= s1) {
                next.push([s0, s1]);
            } else {
                if (c0 > s0 + 0.05) next.push([s0, c0]);
                if (c1 < s1 - 0.05) next.push([c1, s1]);
            }
        }
        segs = next;
    }
    return segs;
}

/**
 * Emit the dual exterior Street-Road (`y = 0.00 m`) -> Overwalk Block (`y = 5.00 m`)
 * smooth architectural pedestrian ramps, top landings, and road-grounded corner piers.
 * Footings extend slightly below `y = 0.00 m` so they seat flush into the curved cylinder road
 * with zero hover gap in live Overwalk City while remaining flush through Holodeck curbwalks.
 *
 * @param {object} H HolodeckBuilder instance
 * @param {object} [opts]
 * @param {'standard'|'park'} [opts.mode='standard'] Exterior ramp placement (`M2..M9` vs `M10 Park`)
 */
export function addOverwalkExteriorRamps(H, { mode = 'standard' } = {}) {
    if (mode === 'park') {
        H.addRampZ({ cx: -47.065, width: 2.13, zStart:  14.00, zEnd:  23.12, yStart: -0.10, yEnd: 5.00, yBase: -0.16, color: '#d6cfc2', solid: true });
        H.addRampZ({ cx:  47.065, width: 2.13, zStart: -14.00, zEnd: -23.12, yStart: -0.10, yEnd: 5.00, yBase: -0.16, color: '#d6cfc2', solid: true });
        H.addBox(-47.10,  4.76,  24.37, 2.20, 0.24, 2.50, '#d8d0c0', true);
        H.addBox(-47.92, -0.16,  25.34, 0.36, 4.92, 0.36, '#64748b', true);
        H.addBox( 47.10,  4.76, -24.37, 2.20, 0.24, 2.50, '#d8d0c0', true);
        H.addBox( 47.92, -0.16, -25.34, 0.36, 4.92, 0.36, '#64748b', true);
    } else {
        H.addRampZ({ cx: -47.065, width: 2.13, zStart: -2.00, zEnd: -11.12, yStart: -0.04, yEnd: 5.00, yBase: -0.14, color: '#d6cfc2', solid: true });
        H.addRampZ({ cx:  47.065, width: 2.13, zStart:  2.00, zEnd:  11.12, yStart: -0.04, yEnd: 5.00, yBase: -0.14, color: '#d6cfc2', solid: true });
        H.addBox(-47.10,  4.76, -12.37, 2.20, 0.24, 2.50, '#d8d0c0', true);
        H.addBox(-47.92, -0.14, -13.34, 0.36, 4.90, 0.36, '#64748b', true);
        H.addBox( 47.10,  4.76,  12.37, 2.20, 0.24, 2.50, '#d8d0c0', true);
        H.addBox( 47.92, -0.14,  13.34, 0.36, 4.90, 0.36, '#64748b', true);
    }
}

/**
 * Emit the Level 2 (`y = 5.00 m`) outer perimeter glass guardrails and exterior ramp balustrades.
 *
 * @param {object} H HolodeckBuilder instance
 * @param {object} [opts]
 * @param {'standard'|'park'} [opts.stairMode='standard'] Exterior ramp placement (`M2..M9` vs `M10 Park`)
 * @param {object|null} [opts.bridgePorts=null] Live Overwalk City neighbor flags `{ hasN, hasS, hasE, hasW }`
 */
export function addOverwalkOuterGuardrails(H, { stairMode = 'standard', bridgePorts = null } = {}) {
    // 1. Holodeck Sim 3 standalone mode: preserve exact 2-path mitered geometry (`51/51` compliance!)
    if (!bridgePorts) {
        if (stairMode === 'park') {
            H.addGuardrailPath([
                [-48.18, -0.08,  14.00], [-48.18, 5.00,  23.12], [-48.18, 5.00,  25.58],
                [-45.96,  5.00,  25.58], [-45.96, 5.00,  29.96], [ 45.96, 5.00,  29.96], [ 45.96, 5.00, -23.12]
            ], 5.00, 1.02, true);
            H.addGuardrailPath([
                [ 48.18, -0.08, -14.00], [ 48.18, 5.00, -23.12], [ 48.18, 5.00, -25.58],
                [ 45.96,  5.00, -25.58], [ 45.96, 5.00, -29.96], [-45.96, 5.00, -29.96], [-45.96, 5.00,  23.12]
            ], 5.00, 1.02, true);
        } else {
            H.addGuardrailPath([
                [-48.18, -0.04,  -2.00], [-48.18, 5.00, -11.12], [-48.18, 5.00, -13.58],
                [-45.96,  5.00, -13.58], [-45.96, 5.00, -29.96], [ 45.96, 5.00, -29.96], [ 45.96, 5.00,  11.12]
            ], 5.00, 1.02, true);
            H.addGuardrailPath([
                [ 48.18, -0.04,   2.00], [ 48.18, 5.00,  11.12], [ 48.18, 5.00,  13.58],
                [ 45.96,  5.00,  13.58], [ 45.96, 5.00,  29.96], [-45.96, 5.00,  29.96], [-45.96, 5.00, -11.12]
            ], 5.00, 1.02, true);
        }
        return;
    }

    // 2. Live Overwalk City mode: exterior ramp balustrades + precision edge segments with open
    //    `4.02 m` walkable sky-bridge portals wherever an adjacent block or Highway Gateway connects!
    const { hasN, hasS, hasE, hasW, gateWN, gateWS, gateEN, gateES } = bridgePorts;

    // Exterior Public Ramp outer balustrades (West & East)
    if (stairMode === 'park') {
        H.addGuardrailPath([
            [-48.18, -0.08,  14.00], [-48.18, 5.00,  23.12], [-48.18, 5.00,  25.58], [-45.96, 5.00,  25.58]
        ], 5.00, 1.02, true);
        H.addGuardrailPath([
            [ 48.18, -0.08, -14.00], [ 48.18, 5.00, -23.12], [ 48.18, 5.00, -25.58], [ 45.96, 5.00, -25.58]
        ], 5.00, 1.02, true);
    } else {
        H.addGuardrailPath([
            [-48.18, -0.04,  -2.00], [-48.18, 5.00, -11.12], [-48.18, 5.00, -13.58], [-45.96, 5.00, -13.58]
        ], 5.00, 1.02, true);
        H.addGuardrailPath([
            [ 48.18, -0.04,   2.00], [ 48.18, 5.00,  11.12], [ 48.18, 5.00,  13.58], [ 45.96, 5.00,  13.58]
        ], 5.00, 1.02, true);
    }

    // West Edge (`x = -45.96`, `z = -29.96..+29.96`)
    const westCuts = [stairMode === 'park' ? [23.12, 25.58] : [-13.58, -11.12]];
    if (hasW || gateWN) westCuts.push([-29.96, -25.94]);
    if (hasW || gateWS) westCuts.push([ 25.94,  29.96]);
    for (const [z0, z1] of subtractIntervals(-29.96, 29.96, westCuts)) {
        H.addGuardrailPath([[-45.96, z0], [-45.96, z1]], 5.00, 1.02, true);
    }

    // East Edge (`x = +45.96`, `z = -29.96..+29.96`)
    const eastCuts = [stairMode === 'park' ? [-25.58, -23.12] : [11.12, 13.58]];
    if (hasE || gateEN) eastCuts.push([-29.96, -25.94]);
    if (hasE || gateES) eastCuts.push([ 25.94,  29.96]);
    for (const [z0, z1] of subtractIntervals(-29.96, 29.96, eastCuts)) {
        H.addGuardrailPath([[ 45.96, z0], [ 45.96, z1]], 5.00, 1.02, true);
    }

    // North Edge (`z = -29.96`, `x = -45.96..+45.96`)
    const northCuts = [];
    if (hasN) {
        northCuts.push([-45.96, -41.94]);
        northCuts.push([ 41.94,  45.96]);
    }
    for (const [x0, x1] of subtractIntervals(-45.96, 45.96, northCuts)) {
        H.addGuardrailPath([[x0, -29.96], [x1, -29.96]], 5.00, 1.02, true);
    }

    // South Edge (`z = +29.96`, `x = -45.96..+45.96`)
    const southCuts = [];
    if (hasS) {
        southCuts.push([-45.96, -41.94]);
        southCuts.push([ 41.94,  45.96]);
    }
    for (const [x0, x1] of subtractIntervals(-45.96, 45.96, southCuts)) {
        H.addGuardrailPath([[x0,  29.96], [x1,  29.96]], 5.00, 1.02, true);
    }
}
