/**
 * File: src/world/architecture/spatialSpecs.js
 * Bottom-Up Compositional Architecture & Ergonomic Dimensional Specification
 *
 * Single source of truth for human scale, atomic fixture footprints + clearance envelopes,
 * and mathematically composed minimum room envelopes ("Atoms -> Assemblies -> Rooms").
 *
 * Used during planning, imported directly by 1:1 architectural builders/prefabs, and
 * enforced automatically by `npm run verify:compliance` so rooms and fixtures never drift
 * out of human scale or clip into clearances.
 */

// =========================================================================
// LAYER 1: HUMAN BODY ENVELOPE ("THE RULER" — MATCHED TO LIVE PHYSICS)
// =========================================================================
export const HUMAN_ENVELOPE = Object.freeze({
    playerRadius: 0.45,          // Live collision cylinder radius (m)
    playerDiameter: 0.90,        // Minimum physical body span (m)
    eyeHeight: 1.70,             // First-person camera eye height (m)
    headHeight: 1.72,            // Standing collision height (m)
    minHeadroom: 2.15,           // Minimum clear ceiling height (m)
    comfortCeiling: 3.30,        // Standard residential/civic ceiling height (m)
    minDoorWidth: 1.20,          // Comfortable walk-through doorway for 0.45 m radius (m)
    minStallDoorWidth: 0.95,     // Privacy stall opening clear width (>= 2*R + 5 cm buffer)
    minAisleWidth: 1.15,         // Single-person circulation lane (m)
    passingAisleWidth: 1.80,     // Two people comfortably passing (m)
    turnaroundDiameter: 1.50,    // Accessible 360° turning circle (m)
    stairMaxRiser: 0.205,        // Max step rise for smooth step-up physics (m)
    stairMinTread: 0.28,         // Min tread depth (m)
    stairMinWidth: 1.45,         // Comfortable single-flight clear width (m)
    signMinProudOffset: 0.035    // Min sign clearance in front of backing surface (`INT-03`)
});

// =========================================================================
// LAYER 2: ATOMIC FIXTURES (SOLID GEOMETRY + REQUIRED HUMAN CLEARANCE)
// =========================================================================
export const FIXTURE_SPECS = Object.freeze({
    toilet: {
        solid: { w: 0.44, h: 0.80, d: 0.72 },
        clear: { front: 0.88, side: 0.34, top: 1.35 },
        seatH: 0.44
    },
    tpDispenser: {
        solid: { w: 0.06, h: 0.16, d: 0.24 },
        mountY: 0.68,
        mountForwardFromBackWall: 0.62
    },
    stallPartition: {
        thickness: 0.06,
        bottomGap: 0.22,
        topY: 2.14,
        doorLeafDepth: 0.78
    },
    vanitySink: {
        solid: { w: 0.85, h: 0.86, d: 0.60 },
        clear: { front: 0.92, side: 0.10, top: 1.30 },
        basin: { w: 0.50, d: 0.36 },
        mirror: { w: 0.74, h: 0.98, y0: 1.12, d: 0.04 }
    },
    handDryer: {
        solid: { w: 0.28, h: 0.38, d: 0.16 },
        clear: { front: 0.80, side: 0.15 },
        mountY: 1.12
    },
    trashBin: {
        solid: { w: 0.42, h: 0.72, d: 0.34 },
        clear: { front: 0.65, side: 0.10 }
    },
    semiTrailer53: {
        solid: { w: 2.60, h: 4.08, d: 16.50 },
        clear: { top: 0.36, side: 0.75 }
    },
    semiTractor: {
        solid: { w: 3.55, h: 3.83, d: 7.90 },
        clear: { top: 0.55, front: 2.00 }
    },
    securityConsole: {
        solid: { w: 3.40, h: 1.05, d: 0.90 },
        clear: { front: 1.25, rear: 1.20 }
    },
    mailSortTable: {
        solid: { w: 3.60, h: 0.92, d: 1.15 },
        clear: { front: 1.20, side: 1.10 }
    },
    officeWorkstation: {
        solid: { w: 1.80, h: 0.76, d: 0.85 },
        clear: { front: 1.15, side: 0.50 }
    }
});

// =========================================================================
// LAYER 3: COMPOSED ROOM & ASSEMBLY ENVELOPE FORMULAS
// =========================================================================

/**
 * Derive exact stall dimensions bottom-up from the toilet + side elbow/TP clearance +
 * standing/door-swing landing space in front of the bowl.
 */
export function computeRestroomStallSpec({ accessible = false } = {}) {
    const t = FIXTURE_SPECS.toilet;
    const p = FIXTURE_SPECS.stallPartition;
    const minW = Math.max(
        accessible ? 1.65 : 1.24,
        t.solid.w + t.clear.side * 2 + (accessible ? 0.45 : 0.08)
    );
    const minD = Math.max(
        accessible ? 1.95 : 1.85,
        t.solid.d + t.clear.front + (accessible ? 0.35 : 0.25)
    );
    return {
        accessible,
        w: Number(minW.toFixed(2)),
        d: Number(minD.toFixed(2)),
        doorOpeningW: Math.max(HUMAN_ENVELOPE.minStallDoorWidth, accessible ? 1.05 : 0.96),
        partitionT: p.thickness,
        partitionY0: p.bottomGap,
        partitionY1: p.topY
    };
}

/**
 * Derive minimum net interior dimensions for a multi-stall Public Restroom with:
 *  - Privacy-baffled entry vestibule (blocks direct concourse sightline into stalls)
 *  - Stall bank on one side (1 accessible end stall + standard stalls)
 *  - Vanity sink + mirror + hand-dryer bank on the opposite side
 *  - Shared central circulation aisle overlapping stall door approach & sink standing zones!
 */
export function computePublicRestroomSpec({
    stallCount = 4,
    sinkCount = 3,
    includeAccessibleStall = true,
    vestibuleDepth = 1.90
} = {}) {
    const stdStall = computeRestroomStallSpec({ accessible: false });
    const adaStall = computeRestroomStallSpec({ accessible: true });
    const sink = FIXTURE_SPECS.vanitySink;
    const partT = FIXTURE_SPECS.stallPartition.thickness;

    const numAda = includeAccessibleStall ? 1 : 0;
    const numStd = Math.max(0, stallCount - numAda);
    const stallBankLen = numAda * adaStall.w + numStd * stdStall.w + (stallCount + 1) * partT;
    const sinkBankLen = sinkCount * (sink.solid.w + 0.18) + 0.95; // + hand dryer & bin bay

    // Shared circulation aisle explicitly unifies stall exit landing + sink standing zone + passing room!
    const sharedAisleW = Math.max(
        HUMAN_ENVELOPE.passingAisleWidth,
        FIXTURE_SPECS.stallPartition.doorLeafDepth + sink.clear.front + 0.20,
        HUMAN_ENVELOPE.turnaroundDiameter + 0.40
    );

    const stallDepth = Math.max(stdStall.d, adaStall.d);
    const minAcrossW = Number((stallDepth + sharedAisleW + sink.solid.d).toFixed(2));
    const minAlongD = Number((vestibuleDepth + Math.max(stallBankLen, sinkBankLen) + 0.20).toFixed(2));

    return {
        stallCount,
        sinkCount,
        includeAccessibleStall,
        stdStall,
        adaStall,
        stallDepth,
        sinkDepth: sink.solid.d,
        sharedAisleW: Number(sharedAisleW.toFixed(2)),
        vestibuleDepth,
        stallBankLen: Number(stallBankLen.toFixed(2)),
        sinkBankLen: Number(sinkBankLen.toFixed(2)),
        minAcrossW,
        minAlongD,
        minHeight: HUMAN_ENVELOPE.minHeadroom + 0.65
    };
}

/**
 * Derive exact switchback stairwell geometry from floor-to-floor rise.
 */
export function computeSwitchbackStairSpec({ rise, flightWidth = 1.50, dividerT = 0.16, landingDepth = 1.55 }) {
    const halfRise = rise * 0.5;
    const stepsPerFlight = Math.ceil(halfRise / HUMAN_ENVELOPE.stairMaxRiser);
    const riserH = halfRise / stepsPerFlight;
    const runLen = Number((stepsPerFlight * Math.max(HUMAN_ENVELOPE.stairMinTread, 0.30)).toFixed(2));
    return {
        rise,
        stepsPerFlight,
        riserH: Number(riserH.toFixed(3)),
        runLen,
        minShaftLen: Number((runLen + landingDepth).toFixed(2)),
        minShaftW: Number((flightWidth * 2 + dividerT).toFixed(2))
    };
}

/**
 * Standardized Entrance-Relative Civic Hall Addressing (matched verbatim to Central Library):
 * Facing inward from ANY civic building's Front Main Entrance:
 *  - Left-Front  -> `{floor}A` (e.g. 1A, 2A)
 *  - Left-Rear   -> `{floor}B` (e.g. 1B, 2B)
 *  - Right-Front -> `{floor}C` (e.g. 1C, 2C)
 *  - Right-Rear  -> `{floor}D` (e.g. 1D, 2D)
 */
export const CIVIC_HALL_STANDARD = Object.freeze({
    left_front: 'A',
    left_rear: 'B',
    right_front: 'C',
    right_rear: 'D'
});

export function getCivicHallCode(floorNum, side, depth) {
    const letter = CIVIC_HALL_STANDARD[`${side}_${depth}`];
    if (!letter) throw new Error(`[CivicHallStandard] Invalid quadrant: ${side}_${depth}`);
    return `${floorNum}${letter}`;
}

/**
 * Fail-fast build-time guard guaranteeing a target interior footprint satisfies its composed spec.
 */
export function assertFitsEnvelope(label, availAcrossW, availAlongD, availH, spec) {
    const errs = [];
    if (availAcrossW + 0.005 < spec.minAcrossW) {
        errs.push(`width ${availAcrossW.toFixed(2)} m < min ${spec.minAcrossW.toFixed(2)} m`);
    }
    if (availAlongD + 0.005 < spec.minAlongD) {
        errs.push(`depth ${availAlongD.toFixed(2)} m < min ${spec.minAlongD.toFixed(2)} m`);
    }
    if (availH + 0.005 < spec.minHeight) {
        errs.push(`height ${availH.toFixed(2)} m < min ${spec.minHeight.toFixed(2)} m`);
    }
    if (errs.length > 0) {
        throw new Error(`[SpatialSpec Violation] ${label}: ${errs.join(', ')}`);
    }
}
