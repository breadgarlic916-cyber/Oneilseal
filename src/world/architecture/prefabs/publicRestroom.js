/**
 * File: src/world/architecture/prefabs/publicRestroom.js
 * Bottom-Up Compositional 1:1 Public Restroom Prefab
 *
 * Built strictly from `spatialSpecs.js` (Atoms -> Assemblies -> Room Envelope) and
 * `roomTopology.js` (Boundary-Snap Walls & Wall-Face Mounting):
 *  - Validates exact net interior footprint against `computePublicRestroomSpec()` at build time
 *  - Privacy-baffled entrance vestibule (blocks direct concourse sightline into stalls)
 *  - Full wall-to-wall ceramic tile floor & flush doorway threshold (`INT-06`)
 *  - Multi-stall privacy bank (1 accessible end stall + standard stalls) with flush toilets,
 *    side-mounted TP dispensers, hinged open-inward stall doors, and >= 1.06 m walk-in clearances
 *  - Opposite stone vanity counter with recessed basins, chrome faucets, illuminated vanity
 *    mirror, dual wall-mounted hand dryers & stainless waste bin sharing a >= 2.0 m central aisle
 */

import {
    FIXTURE_SPECS,
    computePublicRestroomSpec,
    assertFitsEnvelope
} from '../spatialSpecs.js';
import {
    makeWallFace,
    mountBoxOnWall,
    mountSignOnWall,
    addInteriorFloorFinish
} from '../roomTopology.js';

/**
 * Build a complete 1:1 walk-in Public Restroom strictly inside exact inner wall faces
 * `[x0, x1] × [z0, z1]` (with entrance opening in the `z0` front wall facing `-Z`).
 */
export function buildPublicRestroom(H, {
    label = 'Public Restroom',
    x0,
    x1,
    z0,
    z1,
    yBase,
    height,
    stallSide = '-x',          // '-x' (stalls on x0, sinks on x1) or '+x' (stalls on x1, sinks on x0)
    entrySide = '-z',          // '-z' (entry on z0 facing -Z) or '+z' (entry on z1 facing +Z)
    stallCount = 4,
    sinkCount = 4,
    includeAccessibleStall = true,
    vestibuleDepth = 1.90,
    concourseSign = null       // optional { along, title, subtitle, accent, frontFaceZ }
}) {
    const availW = x1 - x0;
    const availD = z1 - z0;
    const spec = computePublicRestroomSpec({
        stallCount,
        sinkCount,
        includeAccessibleStall,
        vestibuleDepth
    });
    assertFitsEnvelope(label, availW, availD, height, spec);

    const floorYOff = 0.030; // Top of flush `0.014..0.030` tile floor finish
    const stallOnWest = stallSide === '-x';
    const zDir = entrySide === '+z' ? -1 : 1; // +1 enters from z0 toward z1; -1 enters from z1 toward z0
    const zEntry = entrySide === '+z' ? z1 : z0;
    const zBack  = entrySide === '+z' ? z0 : z1;

    // Exact Wall Face Descriptors (stalls on outer wall, vanity/baffle on opposite wall)
    const stallWall = makeWallFace({
        axis: 'z',
        faceCoord: stallOnWest ? x0 : x1,
        nx: stallOnWest ? 1 : -1,
        nz: 0,
        yBase
    });
    const sinkWall = makeWallFace({
        axis: 'z',
        faceCoord: stallOnWest ? x1 : x0,
        nx: stallOnWest ? -1 : 1,
        nz: 0,
        yBase
    });

    // 1. Full Wall-to-Wall Ceramic Tile Floor Finish (`INT-06`) & Overhead Warm-White LED Spine
    addInteriorFloorFinish(H, { x0, x1, z0, z1, yBase, color: '#cbd5e1', yOff: 0.014, thick: 0.016, inset: 0 });
    const aisleCenterX = stallOnWest
        ? (x0 + spec.stallDepth + (x1 - spec.sinkDepth)) * 0.5
        : (x0 + spec.sinkDepth + (x1 - spec.stallDepth)) * 0.5;
    H.addBox(aisleCenterX, yBase + height - 0.05, (z0 + z1) * 0.5, 0.72, 0.05, Math.min(availD - 1.4, 5.6), '#f8fafc', false, {
        emissive: '#fef3c7', emissiveIntensity: 0.95
    });

    // 2. Privacy-Baffle Screen inside Entry Vestibule (blocks concourse sightlines into stalls!)
    // Seated flush against `sinkWall` `1.66 m` inward from entry wall (`1.59 m` clear vestibule >= 1.50 m turnaround!)
    const baffleZ = zEntry + zDir * 1.66;
    const baffleLen = Math.min(2.20, availW - spec.stallDepth - 1.25);
    mountBoxOnWall(H, sinkWall, {
        along: baffleZ,
        yOff: floorYOff,
        wAlong: 0.14,
        h: 2.45,
        dOut: baffleLen,
        color: '#94a3b8',
        solid: true
    });
    mountBoxOnWall(H, sinkWall, {
        along: baffleZ,
        yOff: floorYOff + 2.45,
        wAlong: 0.16,
        h: 0.05,
        dOut: baffleLen,
        color: '#334155',
        solid: false
    });

    // 3. Multi-Stall Privacy Bank (worked back-to-front from solid back wall `zBack`, ZERO corner slits!)
    const partT = FIXTURE_SPECS.stallPartition.thickness;
    const partY0 = FIXTURE_SPECS.stallPartition.bottomGap;
    const partH = FIXTURE_SPECS.stallPartition.topY - partY0;
    const stallD = spec.stallDepth; // 1.95 m
    const pilT = 0.06;
    const divD = stallD - pilT;     // 1.89 m (pilasters sit strictly at 1.89..1.95 -> 0 overlap!)

    const pilBot = floorYOff;
    const pilH = FIXTURE_SPECS.stallPartition.topY - pilBot;
    // Back end pilaster flush against solid back wall `zBack` (`0` slit, `0` overlap!)
    mountBoxOnWall(H, stallWall, {
        along: zBack - zDir * 0.08, yOff: pilBot, wAlong: 0.16, h: pilH, dOut: pilT, proud: divD, color: '#334155', solid: true
    });

    let curZ = zBack;
    for (let i = 0; i < stallCount; i++) {
        const isAda = includeAccessibleStall && i === 0;
        const isLast = i === stallCount - 1;
        const sw = isAda ? spec.adaStall.w : Math.max(1.30, spec.stdStall.w);
        const stallZBack = curZ;
        const stallZFront = curZ - zDir * sw;
        const stallZC = (stallZBack + stallZFront) * 0.5;

        // Front side divider wall (between this stall and the next / vestibule — `zBack` closes stall 0!)
        const divZ = stallZFront - zDir * (partT * 0.5);
        mountBoxOnWall(H, stallWall, {
            along: divZ, yOff: partY0, wAlong: partT, h: partH, dOut: divD, color: '#475569', solid: true
        });
        // Unified front pilaster centered squarely across the divider tip (`0` gap, `0` overlap, >= 1.09 m clear doorway!)
        if (!isLast) {
            mountBoxOnWall(H, stallWall, {
                along: divZ, yOff: pilBot, wAlong: 0.24, h: pilH, dOut: pilT, proud: divD, color: '#334155', solid: true
            });
        } else {
            mountBoxOnWall(H, stallWall, {
                along: divZ + zDir * 0.06, yOff: pilBot, wAlong: 0.18, h: pilH, dOut: pilT, proud: divD, color: '#334155', solid: true
            });
        }
        // Sleek open-inward stall door leaf tucked flush against front divider (`0` overlap, `>= 1.05 m` walk-in clear!)
        const doorLeafD = 0.68;
        mountBoxOnWall(H, stallWall, {
            along: stallZFront + zDir * 0.02, yOff: partY0, wAlong: 0.04, h: partH - 0.08, dOut: doorLeafD,
            proud: divD - doorLeafD, color: '#64748b', solid: false
        });

        // Atomic Porcelain Toilet (flush to `stallWall` & `floorYOff`, solid collider!)
        mountBoxOnWall(H, stallWall, {
            along: stallZC, yOff: floorYOff, wAlong: 0.30, h: 0.38, dOut: 0.56, color: '#f1f5f9', solid: true
        });
        mountBoxOnWall(H, stallWall, {
            along: stallZC, yOff: floorYOff + 0.38, wAlong: 0.40, h: 0.06, dOut: 0.66, color: '#ffffff', solid: true
        });
        mountBoxOnWall(H, stallWall, {
            along: stallZC, yOff: floorYOff + 0.44, wAlong: 0.44, h: 0.42, dOut: 0.20, color: '#f8fafc', solid: true
        });
        // Chrome flush lever atop tank
        mountBoxOnWall(H, stallWall, {
            along: stallZC + zDir * 0.14, yOff: floorYOff + 0.86, wAlong: 0.08, h: 0.03, dOut: 0.04, proud: 0.08, color: '#94a3b8', solid: false
        });

        // Side-Mounted Toilet Paper Dispenser + White Roll on the front divider (`y = 0.68 m`)
        const tp = FIXTURE_SPECS.tpDispenser;
        mountBoxOnWall(H, stallWall, {
            along: stallZFront + zDir * 0.04, yOff: tp.mountY, wAlong: 0.08, h: tp.solid.h, dOut: tp.solid.d,
            proud: tp.mountForwardFromBackWall, color: '#94a3b8', solid: false
        });
        mountBoxOnWall(H, stallWall, {
            along: stallZFront + zDir * 0.10, yOff: tp.mountY + 0.02, wAlong: 0.04, h: 0.12, dOut: 0.12,
            proud: tp.mountForwardFromBackWall + 0.06, color: '#ffffff', solid: false
        });

        curZ = stallZFront - zDir * partT;
    }

    // 4. Opposite Vanity Sink & Illuminated Mirror Bank (`0.000 m` flush to `sinkWall` & back wall `zBack`!)
    const sinkSpec = FIXTURE_SPECS.vanitySink;
    const vanityLen = Math.min(availD - 3.60, sinkCount * 1.08 + 0.24);
    const vanityZFront = zBack - zDir * vanityLen;
    const vanityZC = (vanityZFront + zBack) * 0.5;

    // Solid dark-slate vanity cabinet base + warm quartz countertop (`y = floorYOff .. 0.86 m`, solid!)
    mountBoxOnWall(H, sinkWall, {
        along: vanityZC, yOff: floorYOff, wAlong: vanityLen, h: 0.77, dOut: sinkSpec.solid.d - 0.04, color: '#334155', solid: true
    });
    mountBoxOnWall(H, sinkWall, {
        along: vanityZC, yOff: floorYOff + 0.77, wAlong: vanityLen, h: 0.06, dOut: sinkSpec.solid.d, color: '#e2e8f0', solid: true
    });
    // Recessed basins + chrome gooseneck faucets spaced cleanly across the vanity
    const sinkStep = vanityLen / sinkCount;
    for (let s = 0; s < sinkCount; s++) {
        const sz = vanityZFront + zDir * ((s + 0.5) * sinkStep);
        mountBoxOnWall(H, sinkWall, {
            along: sz, yOff: floorYOff + 0.83, wAlong: sinkSpec.basin.w, h: 0.025, dOut: sinkSpec.basin.d,
            proud: 0.14, color: '#475569', solid: false
        });
        mountBoxOnWall(H, sinkWall, {
            along: sz, yOff: floorYOff + 0.83, wAlong: 0.05, h: 0.20, dOut: 0.05, proud: 0.05, color: '#cbd5e1', solid: false
        });
        mountBoxOnWall(H, sinkWall, {
            along: sz, yOff: floorYOff + 0.99, wAlong: 0.05, h: 0.04, dOut: 0.13, proud: 0.10, color: '#cbd5e1', solid: false
        });
    }
    // Continuous Framed Vanity Mirror + Overhead Warm LED Light Bar (`INT-01`: strictly proud/stacked!)
    const mirrorLen = vanityLen - 0.24;
    mountBoxOnWall(H, sinkWall, {
        along: vanityZC, yOff: sinkSpec.mirror.y0, wAlong: mirrorLen, h: sinkSpec.mirror.h, dOut: 0.04,
        color: '#bae6fd', solid: false, opts: { rough: 0.12, metal: 0.65, emissive: '#0284c7', emissiveIntensity: 0.14 }
    });
    mountBoxOnWall(H, sinkWall, {
        along: vanityZC, yOff: sinkSpec.mirror.y0 + sinkSpec.mirror.h, wAlong: mirrorLen, h: 0.07, dOut: 0.09,
        color: '#f8fafc', solid: false, opts: { emissive: '#fef3c7', emissiveIntensity: 1.05 }
    });

    // Dual Wall-Mounted Hand Dryers & Stainless Waste Bin cleanly spaced between baffle & vanity (`>= 0.70 m` clear!)
    const dryerZ = (baffleZ + zDir * 0.07 + vanityZFront) * 0.5;
    const hd = FIXTURE_SPECS.handDryer;
    for (const dz of [-0.34, 0.34]) {
        mountBoxOnWall(H, sinkWall, {
            along: dryerZ + dz, yOff: hd.mountY, wAlong: hd.solid.w, h: hd.solid.h, dOut: hd.solid.d,
            color: '#cbd5e1', solid: true
        });
    }
    const bin = FIXTURE_SPECS.trashBin;
    mountBoxOnWall(H, sinkWall, {
        along: dryerZ, yOff: floorYOff, wAlong: bin.solid.w, h: bin.solid.h, dOut: bin.solid.d,
        color: '#475569', solid: true
    });

    // 5. Optional Concourse Entrance Sign mounted >= 50 mm proud on the exterior concourse wall face (`INT-03`)!
    if (concourseSign) {
        const entryOuterFace = makeWallFace({
            axis: 'x',
            faceCoord: concourseSign.frontFaceZ,
            nx: 0,
            nz: -zDir,
            yBase
        });
        mountSignOnWall(H, entryOuterFace, {
            along: concourseSign.along,
            cyOff: 3.12,
            w: 4.4,
            h: 0.52,
            title: concourseSign.title,
            subtitle: concourseSign.subtitle,
            accent: concourseSign.accent || '#38bdf8',
            proud: 0.055
        });
    }

    return { spec, aisleCenterX, baffleZ };
}
