/**
 * File: src/world/cityStyles/overwalk/overwalkBuilder.js
 * Live-World 3D Builder for The Overwalk City — Powered 100% by the Actual Sim 3 Modules (`M2..M10`)!
 *
 * Every single `92 × 60 m` Tier L block renders:
 *  - From afar (> 48 m): Its EXACT cached Sim 3 module exterior architecture emitted into `ext`
 *    (automatic 520 m spatial LOD sectors & ~7 GPU-instanced draw calls per sector!)
 *  - Up close (<= 48 m): Automatically swapped by `pool.js` into the 100% REAL, full 1:1 walk-in
 *    Sim 3 module (`M2..M10`) with every room, stair, garage, semi truck, waterfall, chess arch,
 *    restroom & live City Hall / Library / Mall interactable!
 *  - Plus continuous `+5.00 m` Pedestrian Sky-Bridges (`4.60 m` clear semi headroom), Cantilevered
 *    Rim Overlook Balconies, and lush Green Rim Collar pocket park trees.
 */

import { mulberry } from '../../../math.js';
import { cityLocalInsideRim } from '../../macro/islandMacroGeometry.js';
import { OVERWALK_GRID } from './overwalkPlanner.js';
import { OVERWALK_MODULE_BUILDERS, emitOverwalkModuleExterior } from './overwalkModuleBridge.js';
import { buildOverwalkHighwayGateway } from './overwalkHighwayGate.js';

/**
 * Build ALL 3D Overwalk blocks (using the exact Sim 3 M2–M10 modules!), sky-bridges,
 * cantilevered Rim Overlooks & Green Rim Collar trees for city `c`.
 */
export function buildOverwalkCity3D(c, ctx) {
    const { boxCols, ext, pushBoxCol, registerBuilding, nearHw, addTree } = ctx;
    const { BW, BD } = OVERWALK_GRID;
    const blocks = c.blockList || [];

    // 1. Emit EVERY `92 × 60 m` Tier L Block using its EXACT Sim 3 Module (`M2..M10`)!
    for (let idx = 0; idx < blocks.length; idx++) {
        const blk = blocks[idx];
        const { i, j, bx, by, zone, overwalkModuleId } = blk;
        const spec = OVERWALK_MODULE_BUILDERS[overwalkModuleId] || OVERWALK_MODULE_BUILDERS.m2_residential;

        // Organic Downtown skyline height variety for M6 Skyscrapers (`mid` ~78 m, `standard` ~106 m, `supertall` ~127 m)
        let crownTier = null;
        let bldgH = spec.h;
        if (overwalkModuleId === 'm6_skyscraper') {
            const hRoll = ((i * 73 + j * 131 + c.seed * 17) & 255) / 255;
            if (blk.distC < 260 && hRoll > 0.52) {
                crownTier = 'supertall';
                bldgH = 125.6;
            } else if (hRoll < 0.34) {
                crownTier = 'mid';
                bldgH = 84.0;
            } else {
                crownTier = 'standard';
                bldgH = 106.0;
            }
        }

        // Preserve canonical `type` for major landmarks (`city_hall`, `library`, `shopping_mall`, `supermarket`)
        // so City Hall beacons, styleSwitcher & world UI recognize them automatically!
        const bType = (zone === 'city_hall' || zone === 'library' || zone === 'shopping_mall' || zone === 'supermarket')
            ? zone
            : overwalkModuleId;

        // Coarse distant collider (`pool.js` skips this automatically & swaps to full 1:1 Sim 3 colliders within 48 m!)
        const colStart = boxCols.length;
        if (overwalkModuleId === 'm10_park') {
            // Enclosed outer +5.0 m rim walls so distant collisions respect the sunken park rim
            pushBoxCol(bx, by - 27.95, BW, 4.10, 0.00, 5.00);
            pushBoxCol(bx, by + 27.95, BW, 4.10, 0.00, 5.00);
            pushBoxCol(bx - 43.95, by, 4.10, 51.80, 0.00, 5.00);
            pushBoxCol(bx + 43.95, by, 4.10, 51.80, 0.00, 5.00);
        } else {
            pushBoxCol(bx, by, BW, BD, 0.00, bldgH);
        }
        const colEnd = boxCols.length;

        const overwalkOpts = {
            ...(crownTier ? { crownTier } : {}),
            ...(blk.bridgePorts ? { bridgePorts: blk.bridgePorts } : {})
        };

        const bMeta = registerBuilding({
            seed: ((c.seed * 613 + i * 97 + j * 53) >>> 0),
            type: bType,
            overwalkModuleId,
            overwalkOpts,
            label: spec.label,
            lx: bx,
            ly: by,
            w: BW,
            d: BD,
            h: bldgH,
            floors: Math.max(2, Math.round(bldgH / 4.8)),
            floorH: 4.8,
            unloadW: BW,
            unloadD: BD,
            col: spec.col,
            roofCol: spec.roofCol,
            facing: 1,
            elevOff: 0,
            colStart,
            colEnd
        });

        // Emit the EXACT Sim 3 module exterior architecture into `ext` (520 m spatial LOD sectors!)
        bMeta.extRanges = emitOverwalkModuleExterior(ext, bMeta, overwalkModuleId, bMeta.overwalkOpts);
    }

    // 2. Emit All Corner-Aligned `+5.00 m` Pedestrian Sky-Bridges spanning sunken Level 0 roads
    //    (`4.60 m` clear semi headroom, slender support piers strictly on the `5.5 m` curbwalks!)
    const bridges = c.overwalkBridges || [];
    for (let k = 0; k < bridges.length; k++) {
        const br = bridges[k];
        const w = br.axis === 'x' ? br.span : br.width;
        const d = br.axis === 'x' ? br.width : br.span;
        const E = ext.startBuilding({ lx: br.cx, ly: br.cy, w, d, h: 1.4, elevOff: 0, skipFooting: true, col: '#e5ded0', facing: 1 }, 1);
        // Walkable limestone sky-bridge deck (`y = 4.76..5.00`) flush with block Overwalk decks!
        E.addBox(0, 4.76, 0, w, 0.24, d, '#e5ded0');
        if (br.axis === 'x') {
            E.addBox(0, 4.60, -d * 0.5 + 0.14, w, 0.16, 0.24, '#334155', true);
            E.addBox(0, 4.60,  d * 0.5 - 0.14, w, 0.16, 0.24, '#334155', true);
            E.addGlass(0, 5.00, -d * 0.5 + 0.04, w, 0.98, 0.06, true);
            E.addGlass(0, 5.00,  d * 0.5 - 0.04, w, 0.98, 0.06, true);
            E.addBox(0, 5.98, -d * 0.5 + 0.04, w, 0.06, 0.10, '#78350f', true);
            E.addBox(0, 5.98,  d * 0.5 - 0.04, w, 0.06, 0.10, '#78350f', true);
            // Twin curbwalk support piers (`x = ±5.60`, strictly off the `8.40 m` asphalt road!)
            for (const px of [-5.60, 5.60]) {
                E.addCyl(px, 0.32, -d * 0.5 + 0.34, 0.20, 4.28, '#475569');
                E.addCyl(px, 0.32,  d * 0.5 - 0.34, 0.20, 4.28, '#475569');
            }
            // Side safety guardrail colliders (`y = 5.00..6.04`)
            pushBoxCol(br.cx, br.cy - d * 0.5 + 0.04, w, 0.10, 5.00, 6.04);
            pushBoxCol(br.cx, br.cy + d * 0.5 - 0.04, w, 0.10, 5.00, 6.04);
        } else {
            E.addBox(-w * 0.5 + 0.14, 4.60, 0, 0.24, 0.16, d, '#334155', true);
            E.addBox( w * 0.5 - 0.14, 4.60, 0, 0.24, 0.16, d, '#334155', true);
            E.addGlass(-w * 0.5 + 0.04, 5.00, 0, 0.06, 0.98, d, true);
            E.addGlass( w * 0.5 - 0.04, 5.00, 0, 0.06, 0.98, d, true);
            E.addBox(-w * 0.5 + 0.04, 5.98, 0, 0.10, 0.06, d, '#78350f', true);
            E.addBox( w * 0.5 - 0.04, 5.98, 0, 0.10, 0.06, d, '#78350f', true);
            for (const pz of [-5.60, 5.60]) {
                E.addCyl(-w * 0.5 + 0.34, 0.32, pz, 0.20, 4.28, '#475569');
                E.addCyl( w * 0.5 - 0.34, 0.32, pz, 0.20, 4.28, '#475569');
            }
            pushBoxCol(br.cx - w * 0.5 + 0.04, br.cy, 0.10, d, 5.00, 6.04);
            pushBoxCol(br.cx + w * 0.5 - 0.04, br.cy, 0.10, d, 5.00, 6.04);
        }
        E.finish();
        // Walkable elevated sky-bridge deck collider (`4.76..5.00` leaves `4.76 m` clear headroom underneath for semis!)
        pushBoxCol(br.cx, br.cy, w, d, 4.76, 5.00);
    }

    // 3. Completed West & East Overwalk City Highway Gateways & Outer Rim Overlook Complexes
    const gates = c.overwalkHighwayGates || [];
    for (let k = 0; k < gates.length; k++) {
        buildOverwalkHighwayGateway(c, gates[k], ctx);
    }

    // 4. Lush Green Rim Collar Pocket Park Trees filling curved slivers cleanly around the oval!
    const { rx, ry } = ctx.semiAxes;
    const rimRnd = mulberry(c.seed * 19 + 409);
    for (let t = 0; t < 320; t++) {
        const ang = (t / 320) * Math.PI * 2 + (rimRnd() - 0.5) * 0.04;
        const inset = 18 + rimRnd() * 42;
        const tx = Math.cos(ang) * Math.max(80, rx - inset);
        const ty = Math.sin(ang) * Math.max(80, ry - inset);
        if (!cityLocalInsideRim(c, tx, ty, 15)) continue;
        if (Math.abs(ty) < 25 || nearHw(tx, ty, 6)) continue;
        let insideBlk = false;
        for (let b = 0; b < blocks.length; b++) {
            const blk = blocks[b];
            if (Math.abs(tx - blk.bx) < BW * 0.5 + 11 && Math.abs(ty - blk.by) < BD * 0.5 + 11) {
                insideBlk = true;
                break;
            }
        }
        if (insideBlk) continue;
        addTree(tx, ty, 6.5 + rimRnd() * 4.5, rimRnd() < 0.35 ? 1 : 0, 2);
    }
}
