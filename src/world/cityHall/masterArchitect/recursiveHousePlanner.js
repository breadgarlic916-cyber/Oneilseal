/**
 * File: src/world/cityHall/masterArchitect/recursiveHousePlanner.js
 * Option A — Hand-Crafted Blueprint Compiler & Hard-Invariant Architectural Verifier
 *
 * Replaces freeform procedural rectangle packing with a finite, exhaustively-verified
 * catalog of hand-crafted architectural house blueprints (`houseBlueprints.js`):
 *   1. Blueprint Compilation (`compileHouseBlueprintPlan` — exact walls, doors, windows, stairs, roof style)
 *   2. Socket-Contract Room Furnishing (`planMindfulRoomFurniture` reading ALL exterior + interior openings)
 *   3. Hard 3D Physics & Opening-Clearance Verification (`verifyPlanWalkability3D`: UP/DOWN stairs,
 *      Front→Back/Garage/Room BFS, 0 furniture-vs-door overlaps, 0 tall-furniture-vs-window overlaps!)
 *   4. Final-Pass Ceiling Lights (visible below slab!) & Solid-Wall LumaStats (`placeSmartFloorFixtures`)
 */

import {
    HOUSE_YG,
    HOUSE_FH,
    HOUSE_YB,
    verifyPlanWalkability3D
} from './walkabilitySim.js';
import {
    getHouseBlueprint,
    pickDefaultBlueprintForPlot,
    createBlueprintProgram,
    compileHouseBlueprintPlan
} from './houseBlueprints.js';
import { planMindfulRoomFurniture } from './mindfulFurnisher.js';
import { placeSmartFloorFixtures } from './fixturePlacer.js';

/**
 * Normalize either a modern Blueprint Program (`{ blueprintId, slotChoices, basementRooms }`)
 * or a legacy freeform program (`{ floors, rooms }`) cleanly into a Blueprint Program.
 */
export function normalizeToBlueprintProgram(program, envelope) {
    if (program && program.blueprintId && getHouseBlueprint(program.blueprintId)) {
        return {
            blueprintId: program.blueprintId,
            floors: getHouseBlueprint(program.blueprintId).floors,
            slotChoices: { ...(program.slotChoices || {}) },
            basementRooms: (program.basementRooms || []).map(r => ({ typeId: r.typeId, variantId: r.variantId }))
        };
    }
    const wantFloors = (program && program.floors) || 2;
    const bp = pickDefaultBlueprintForPlot(envelope, wantFloors);
    const base = createBlueprintProgram(bp.id, { includeDefaultBasement: false });
    if (program && Array.isArray(program.rooms)) {
        const baseList = program.rooms.filter(r => r.typeId && r.typeId.startsWith('basement_'));
        base.basementRooms = baseList.slice(0, bp.maxBasementRooms || 5).map(r => ({ typeId: r.typeId, variantId: r.variantId }));
    }
    return base;
}

/**
 * Validate a compiled blueprint design against plot envelope limits & full 3D invariants.
 */
export function validateHousePlan(plan, envelope) {
    const errors = [];
    if (!plan) return { ok: false, errors: ['No feasible blueprint found for plot envelope'] };

    if (envelope && (plan.houseW > envelope.maxHouseW + 0.05 || plan.houseD > envelope.maxHouseD + 0.05)) {
        errors.push(`Blueprint ${plan.houseW}×${plan.houseD}m exceeds padded plot limit ${envelope.maxHouseW}×${envelope.maxHouseD}m`);
    }

    const walk = verifyPlanWalkability3D(plan, { includeFurniture: true });
    if (!walk.ok) errors.push(...walk.errors);

    return { ok: errors.length === 0, errors, walk };
}

/**
 * Compile, furnish, light, and verify a hand-crafted Blueprint Program inside `envelope`.
 */
export function solveHouseDesign(program, envelope, { hasGarage = true, fastProbe = false } = {}) {
    const bpProg = normalizeToBlueprintProgram(program, envelope);
    const bp = getHouseBlueprint(bpProg.blueprintId);
    if (!bp) return { feasible: false, plan: null, reason: 'Unknown house blueprint.' };

    const maxW = envelope ? Math.floor(envelope.maxHouseW + 1e-6) : bp.houseW;
    const maxD = envelope ? Math.floor(envelope.maxHouseD + 1e-6) : bp.houseD;
    if (bp.houseW > maxW || bp.houseD > maxD) {
        return {
            feasible: false,
            plan: null,
            reason: `${bp.name} (${bp.houseW}×${bp.houseD}m) requires a wider plot than ${maxW}×${maxD}m.`
        };
    }

    const plan = compileHouseBlueprintPlan(bpProg, { hasGarage });
    if (!plan) return { feasible: false, plan: null, reason: 'Failed to compile blueprint.' };

    if (!fastProbe) {
        for (let fi = 0; fi < plan.floorPlans.length; fi++) {
            const fp = plan.floorPlans[fi];
            const y0 = fp.level === -1 ? HOUSE_YB : HOUSE_YG + fp.level * HOUSE_FH;
            const allBoxes = [];
            for (let ri = 0; ri < fp.rooms.length; ri++) {
                const rm = fp.rooms[ri];
                const fPlan = planMindfulRoomFurniture(rm, y0, fp);
                rm.furniturePlan = fPlan;
                for (let bi = 0; bi < fPlan.solidBoxes.length; bi++) {
                    allBoxes.push(fPlan.solidBoxes[bi]);
                }
            }
            fp.furnitureBoxes = allBoxes;
        }
    }

    const walk = verifyPlanWalkability3D(plan, { includeFurniture: !fastProbe });
    if (!walk.ok) {
        return { feasible: false, plan: null, reason: walk.errors.join('; ') };
    }

    if (!fastProbe) {
        placeSmartFloorFixtures(plan, walk.sim);
    }

    const usedFootprintPct = Math.min(100, Math.round(((bp.houseW * bp.houseD) / Math.max(1, maxW * maxD)) * 100));
    return {
        feasible: true,
        plan,
        validation: { ok: true, errors: [] },
        metrics: {
            houseW: bp.houseW,
            houseD: bp.houseD,
            maxHouseW: maxW,
            maxHouseD: maxD,
            footprintUsagePct: usedFootprintPct,
            programFillPct: usedFootprintPct
        }
    };
}

/**
 * Feasibility helper for adding another basement room to a blueprint program.
 */
export function canAddRoomToProgram(program, envelope, typeId, variantId) {
    const bp = getHouseBlueprint(program && program.blueprintId);
    if (!bp) return false;
    const curBase = (program.basementRooms || []).length;
    if (!String(typeId).startsWith('basement_')) return false;
    return curBase < (bp.maxBasementRooms || 5);
}
