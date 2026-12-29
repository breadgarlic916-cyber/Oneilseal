/**
 * File: src/world/cityHall/masterArchitect/walkabilitySim.js
 * Real 3D Player-Physics Walkthrough & Pathfinding Simulator for the Master Architect
 *
 * Uses the EXACT player physics constants from `src/main.js` & `src/world/collision.js`:
 *   - `PLAYER_R  = 0.45 m` horizontal body collider radius (`isBlocked3D`)
 *   - `SUPPORT_R = 0.42 m` foot-support disc radius (`getSupportHeight`)
 *   - `BODY_H    = 1.75 m` vertical head clearance (`isBlocked3D`)
 *   - `STEP_UP   = 0.50 m` max auto-step height (`isBlocked3D`)
 *   - `SUP_STEP  = 0.55 m` max support-height snap (`getSupportHeight`)
 *
 * Why this exists:
 *   When walking down stairs, `getSupportHeight(pad=0.42)` supports the player on the HIGHER
 *   tread 0.42 m behind their center while `isBlocked3D(pad=0.45)` tests head clearance against
 *   the overhead slab 0.45 m IN FRONT of their center (`0.87 m` combined horizontal span!).
 *   Simple 2D math misses that rear-heel lag. Running the REAL `main.js` step-by-step physics
 *   loop directly inside the Master Architect guarantees 100% real-world walkability across
 *   every room, open passage, doorway, upper stair, and basement stair BEFORE finalizing!
 */

export const SIM_PLAYER_R = 0.45;
export const SIM_SUPPORT_R = 0.42;
export const SIM_BODY_H = 1.75;
export const SIM_STEP_UP = 0.50;
export const SIM_SUP_STEP = 0.55;

export const HOUSE_YG = 0.26;
export const HOUSE_FH = 3.20;
export const HOUSE_BH = 2.95;
export const HOUSE_YB = HOUSE_YG - HOUSE_BH; // -2.69
export const HOUSE_SLAB_F1 = 0.34;
export const HOUSE_SLAB_UP = 0.22;
export const HOUSE_EXT_T = 0.24;
export const HOUSE_WALL_T = 0.14;

/**
 * Lightweight axis-aligned 3D collider world matching `collision.js` verbatim in house-local space.
 */
export function createColliderWorld() {
    // Packed stride-6 array: [cx, cz, hx, hz, bH, tH]
    const boxes = [];

    const addBox = (ux, y0, uz, sx, sy, sz) => {
        const ax = Math.abs(sx);
        const ay = Math.abs(sy);
        const az = Math.abs(sz);
        if (ax < 0.005 || ay < 0.005 || az < 0.005) return;
        boxes.push(ux, uz, ax * 0.5, az * 0.5, y0, y0 + ay);
    };

    const addFloorSlab = (ux, yTop, uz, sx, sz, thick = 0.22) => {
        addBox(ux, yTop - thick, uz, sx, thick, sz);
    };

    const addFloorSlabWithHoles = (w, d, yTop, holes, thick = 0.22) => {
        const hw = w * 0.5;
        const hd = d * 0.5;
        const activeHoles = (holes || []).filter(h => h && h.x1 > h.x0 + 0.04 && h.z1 > h.z0 + 0.04);
        if (!activeHoles.length) {
            addFloorSlab(0, yTop, 0, w, d, thick);
            return;
        }
        // Recursive subtraction of rectangular holes from `[ -hw..hw, -hd..hd ]`
        let rects = [{ x0: -hw, x1: hw, z0: -hd, z1: hd }];
        for (let hi = 0; hi < activeHoles.length; hi++) {
            const h = activeHoles[hi];
            const next = [];
            for (let ri = 0; ri < rects.length; ri++) {
                const r = rects[ri];
                const ox0 = Math.max(r.x0, h.x0), ox1 = Math.min(r.x1, h.x1);
                const oz0 = Math.max(r.z0, h.z0), oz1 = Math.min(r.z1, h.z1);
                if (ox1 <= ox0 + 0.02 || oz1 <= oz0 + 0.02) {
                    next.push(r);
                    continue;
                }
                if (ox0 > r.x0 + 0.03) next.push({ x0: r.x0, x1: ox0, z0: r.z0, z1: r.z1 });
                if (r.x1 > ox1 + 0.03) next.push({ x0: ox1, x1: r.x1, z0: r.z0, z1: r.z1 });
                if (oz0 > r.z0 + 0.03) next.push({ x0: ox0, x1: ox1, z0: r.z0, z1: oz0 });
                if (r.z1 > oz1 + 0.03) next.push({ x0: ox0, x1: ox1, z0: oz1, z1: r.z1 });
            }
            rects = next;
        }
        for (let i = 0; i < rects.length; i++) {
            const r = rects[i];
            addFloorSlab((r.x0 + r.x1) * 0.5, yTop, (r.z0 + r.z1) * 0.5, r.x1 - r.x0, r.z1 - r.z0, thick);
        }
    };

    const addWallX = (x0, x1, uz, y0, height, thick, openings = []) => {
        const a = Math.min(x0, x1), b = Math.max(x0, x1);
        if (b - a < 0.02) return;
        const ops = (openings || [])
            .map(op => ({ ...op, s0: Math.max(a, op.uCenter - op.width * 0.5), s1: Math.min(b, op.uCenter + op.width * 0.5) }))
            .filter(op => op.s1 > op.s0 + 0.02)
            .sort((p, q) => p.s0 - q.s0);
        let cur = a;
        for (const op of ops) {
            if (op.s0 > cur + 0.01) addBox((cur + op.s0) * 0.5, y0, uz, op.s0 - cur, height, thick);
            const opW = op.s1 - op.s0;
            const opC = (op.s0 + op.s1) * 0.5;
            const yb = Math.max(0, op.yBottom || 0);
            const yt = Math.min(height, op.yTop != null ? op.yTop : height);
            if (yb > 0.02) addBox(opC, y0, uz, opW, yb, thick);
            if (height - yt > 0.02) addBox(opC, y0 + yt, uz, opW, height - yt, thick);
            cur = Math.max(cur, op.s1);
        }
        if (b > cur + 0.01) addBox((cur + b) * 0.5, y0, uz, b - cur, height, thick);
    };

    const addWallZ = (z0, z1, ux, y0, height, thick, openings = []) => {
        const a = Math.min(z0, z1), b = Math.max(z0, z1);
        if (b - a < 0.02) return;
        const ops = (openings || [])
            .map(op => ({ ...op, s0: Math.max(a, op.uCenter - op.width * 0.5), s1: Math.min(b, op.uCenter + op.width * 0.5) }))
            .filter(op => op.s1 > op.s0 + 0.02)
            .sort((p, q) => p.s0 - q.s0);
        let cur = a;
        for (const op of ops) {
            if (op.s0 > cur + 0.01) addBox(ux, y0, (cur + op.s0) * 0.5, thick, height, op.s0 - cur);
            const opW = op.s1 - op.s0;
            const opC = (op.s0 + op.s1) * 0.5;
            const yb = Math.max(0, op.yBottom || 0);
            const yt = Math.min(height, op.yTop != null ? op.yTop : height);
            if (yb > 0.02) addBox(ux, y0, opC, thick, yb, opW);
            if (height - yt > 0.02) addBox(ux, y0 + yt, opC, thick, height - yt, opW);
            cur = Math.max(cur, op.s1);
        }
        if (b > cur + 0.01) addBox(ux, y0, (cur + b) * 0.5, thick, height, b - cur);
    };

    // Exact step geometry replica of `src/world/interiors/builder/architecture.js` `addStaircaseZ`
    const addStaircaseZ = (ux, uzStart, uzEnd, yStart, yEnd, width) => {
        const rise = yEnd - yStart;
        const steps = Math.max(8, Math.ceil(Math.abs(rise) / 0.26));
        const stepH = rise / steps;
        const stepD = (uzEnd - uzStart) / steps;
        const absD = Math.abs(stepD);
        for (let i = 0; i < steps; i++) {
            const sz = uzStart + (i + 0.5) * stepD;
            const top = yStart + (i + 1) * stepH;
            const treadThick = Math.abs(stepH) * 1.45 + 0.08;
            const bot = rise >= 0 ? Math.max(yStart, top - treadThick) : top - treadThick;
            addBox(ux, bot, sz, width, top - bot, absD + 0.05);
        }
    };

    const isBlocked = (x, z, curY, pad = SIM_PLAYER_R, bodyH = SIM_BODY_H) => {
        for (let i = 0; i < boxes.length; i += 6) {
            if (
                Math.abs(x - boxes[i]) < boxes[i + 2] + pad &&
                Math.abs(z - boxes[i + 1]) < boxes[i + 3] + pad &&
                curY < boxes[i + 5] - SIM_STEP_UP &&
                curY + bodyH > boxes[i + 4] + 0.05
            ) {
                return {
                    cx: boxes[i], cz: boxes[i + 1],
                    hx: boxes[i + 2], hz: boxes[i + 3],
                    bH: boxes[i + 4], tH: boxes[i + 5]
                };
            }
        }
        return null;
    };

    const getSupport = (x, z, curY, pad = SIM_SUPPORT_R) => {
        let best = -1e6;
        const maxTop = curY + SIM_SUP_STEP;
        for (let i = 0; i < boxes.length; i += 6) {
            const tH = boxes[i + 5];
            if (
                tH <= maxTop &&
                tH > best &&
                Math.abs(x - boxes[i]) < boxes[i + 2] + pad &&
                Math.abs(z - boxes[i + 1]) < boxes[i + 3] + pad
            ) {
                best = tH;
            }
        }
        return best;
    };

    return {
        boxes,
        addBox,
        addFloorSlab,
        addFloorSlabWithHoles,
        addWallX,
        addWallZ,
        addStaircaseZ,
        isBlocked,
        getSupport
    };
}

/**
 * Exact step-by-step `main.js` walking physics simulation along segment `(x0,z0) -> (x1,z1)`.
 * Tests BOTH horizontal body/head clearance (`0.45 m` radius, `1.75 m` height) AND real
 * rear-heel support height (`0.42 m` radius) on every `0.10 m` step!
 */
export function simulateWalkSegment(sim, x0, z0, x1, z1, startY, { stepLen = 0.10, maxVerticalJump = 0.90 } = {}) {
    const dist = Math.hypot(x1 - x0, z1 - z0);
    const nSteps = Math.max(1, Math.ceil(dist / stepLen));
    let x = x0, z = z0;
    let y = sim.getSupport(x, z, startY);
    if (y < startY - 1.0) y = startY;

    const firstHit = sim.isBlocked(x, z, y);
    if (firstHit) return { ok: false, x, z, y, hit: firstHit, reason: 'start_blocked' };

    for (let s = 1; s <= nSteps; s++) {
        const t = s / nSteps;
        const nx = x0 + (x1 - x0) * t;
        const nz = z0 + (z1 - z0) * t;
        const hit = sim.isBlocked(nx, nz, y);
        if (hit) {
            return { ok: false, x: nx, z: nz, y, hit, reason: 'blocked_mid_walk' };
        }
        const nextY = sim.getSupport(nx, nz, y);
        if (nextY < -100 || nextY < y - maxVerticalJump) {
            return { ok: false, x: nx, z: nz, y, hit: null, reason: 'no_floor_support' };
        }
        x = nx;
        z = nz;
        y = nextY;
    }
    return { ok: true, x, z, y };
}

/**
 * 2D Walkable-Grid BFS at floor elevation `y0` proving a real `0.45 m`-radius player can walk
 * continuously from `startPt` into EVERY `{ id, x, z, radius }` target on that floor!
 */
export function verifyFloorBFS(sim, { y0, minX, maxX, minZ, maxZ, startPt, targets, step = 0.25 }) {
    const nx = Math.max(2, Math.floor((maxX - minX) / step) + 1);
    const nz = Math.max(2, Math.floor((maxZ - minZ) / step) + 1);
    const toIX = (x) => Math.max(0, Math.min(nx - 1, Math.round((x - minX) / step)));
    const toIZ = (z) => Math.max(0, Math.min(nz - 1, Math.round((z - minZ) / step)));
    const toX = (ix) => minX + ix * step;
    const toZ = (iz) => minZ + iz * step;

    const passable = new Uint8Array(nx * nz);
    for (let iz = 0; iz < nz; iz++) {
        const z = toZ(iz);
        for (let ix = 0; ix < nx; ix++) {
            const x = toX(ix);
            const sup = sim.getSupport(x, z, y0);
            if (sup >= y0 - 0.14 && sup <= y0 + 0.20 && !sim.isBlocked(x, z, y0)) {
                passable[iz * nx + ix] = 1;
            }
        }
    }

    const visited = new Uint8Array(nx * nz);
    const queue = [];

    // Seed from nearest passable cell within 0.55 m of `startPt`
    const six = toIX(startPt.x);
    const siz = toIZ(startPt.z);
    let seeded = false;
    for (let r = 0; r <= 2 && !seeded; r++) {
        for (let dz = -r; dz <= r && !seeded; dz++) {
            for (let dx = -r; dx <= r && !seeded; dx++) {
                const ix = six + dx, iz = siz + dz;
                if (ix < 0 || ix >= nx || iz < 0 || iz >= nz) continue;
                const idx = iz * nx + ix;
                if (passable[idx]) {
                    visited[idx] = 1;
                    queue.push(idx);
                    seeded = true;
                }
            }
        }
    }

    if (!seeded) {
        return { ok: false, unreachable: targets.map(t => t.id), reason: 'start_not_passable' };
    }

    let head = 0;
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    while (head < queue.length) {
        const cur = queue[head++];
        const cx = cur % nx;
        const cz = (cur - cx) / nx;
        for (let d = 0; d < 4; d++) {
            const ix = cx + dirs[d][0];
            const iz = cz + dirs[d][1];
            if (ix < 0 || ix >= nx || iz < 0 || iz >= nz) continue;
            const ni = iz * nx + ix;
            if (!visited[ni] && passable[ni]) {
                visited[ni] = 1;
                queue.push(ni);
            }
        }
    }

    const unreachable = [];
    for (let ti = 0; ti < targets.length; ti++) {
        const tg = targets[ti];
        const tix = toIX(tg.x);
        const tiz = toIZ(tg.z);
        const radCells = Math.max(1, Math.ceil((tg.radius || 0.60) / step));
        let reached = false;
        for (let dz = -radCells; dz <= radCells && !reached; dz++) {
            for (let dx = -radCells; dx <= radCells && !reached; dx++) {
                const ix = tix + dx, iz = tiz + dz;
                if (ix < 0 || ix >= nx || iz < 0 || iz >= nz) continue;
                if (visited[iz * nx + ix]) {
                    // Check inside target room box if provided
                    if (tg.roomBox) {
                        const wx = toX(ix), wz = toZ(iz);
                        if (wx > tg.roomBox.x0 + 0.35 && wx < tg.roomBox.x1 - 0.35 && wz > tg.roomBox.z0 + 0.35 && wz < tg.roomBox.z1 - 0.35) {
                            reached = true;
                        }
                    } else {
                        reached = true;
                    }
                }
            }
        }
        if (!reached) unreachable.push(tg.id);
    }

    return { ok: unreachable.length === 0, unreachable, visitedCount: queue.length };
}

/**
 * Emit EVERY Single-Source-of-Truth slab, exterior wall (with planned doors & windows),
 * interior partition (with planned doors), enclosed under-stair drywall panel, staircase,
 * guardrail, and optional furniture collider directly from `plan` into `createColliderWorld()`
 * and run the FULL exact `main.js` 3D walkthrough verification across ALL floors & stairs!
 */
export function verifyPlanWalkability3D(plan, { includeFurniture = false } = {}) {
    if (!plan || !plan.floorPlans) return { ok: false, errors: ['null plan'] };
    const sim = createColliderWorld();
    const floors = plan.floors || 1;
    const upStair = plan.upperStair || null;
    const baseStair = plan.basementStair || null;
    const innerH = HOUSE_FH - HOUSE_SLAB_UP;
    const bInnerH = HOUSE_BH - HOUSE_SLAB_F1;

    // Emit every floor strictly from its Single-Source-of-Truth arrays (1:1 with `customHouseBuilder.js`!)
    for (let fi = 0; fi < plan.floorPlans.length; fi++) {
        const fp = plan.floorPlans[fi];
        const isBase = fp.level === -1;
        const y0 = isBase ? HOUSE_YB : HOUSE_YG + fp.level * HOUSE_FH;
        const slabT = isBase ? 0.26 : (fp.level === 0 ? HOUSE_SLAB_F1 : HOUSE_SLAB_UP);
        const wallH = isBase ? bInnerH : innerH;
        const extH = isBase ? bInnerH : HOUSE_FH;

        // 1. Floor Slab Rectangles (pre-cut around stairwells & inset inside exterior walls!)
        for (let si = 0; si < fp.slabRects.length; si++) {
            const sr = fp.slabRects[si];
            sim.addFloorSlab(sr.cx, y0, sr.cz, sr.w, sr.d, slabT);
        }

        // 2. Exterior Perimeter Walls (inward-offset by `HOUSE_EXT_T * 0.5`, with exact planned doors & windows!)
        for (let wi = 0; wi < fp.extWalls.length; wi++) {
            const ew = fp.extWalls[wi];
            const center = ew.fixed - ew.outSign * (HOUSE_EXT_T * 0.5);
            // Windows stay closed glass (blocking movement); doors are tested OPEN so player walks through!
            const openOps = ew.openings.filter(op => op.kind === 'door');
            if (ew.axis === 'x') sim.addWallX(ew.a, ew.b, center, y0, extH, HOUSE_EXT_T, openOps);
            else sim.addWallZ(ew.a, ew.b, center, y0, extH, HOUSE_EXT_T, openOps);
        }

        // 3. Interior Partition Walls (with exact planned private room doors!)
        for (let wi = 0; wi < fp.intWalls.length; wi++) {
            const iw = fp.intWalls[wi];
            const openOps = iw.openings.filter(op => op.kind === 'door');
            if (iw.axis === 'x') sim.addWallX(iw.a, iw.b, iw.fixed, y0, wallH, HOUSE_WALL_T, openOps);
            else sim.addWallZ(iw.a, iw.b, iw.fixed, y0, wallH, HOUSE_WALL_T, openOps);
        }

        // 4. Floor 1 Enclosed Under-Stair Drywall Panels + Single Basement Door Header Wall
        if (fp.level === 0 && plan.hasBasement && baseStair && baseStair.door) {
            const bd = baseStair.door;
            sim.addWallX(baseStair.x0, baseStair.x1, bd.uz, y0, wallH, HOUSE_WALL_T, [
                { uCenter: bd.ux, width: bd.width, yBottom: 0, yTop: 2.22 }
            ]);
            if (fp.underStairPanels) {
                for (const p of fp.underStairPanels) {
                    sim.addBox(p.ux, p.y0, p.uz, p.sx, p.sy, p.sz);
                }
            }
        }

        // 5. Staircases & Upper-Floor Guard Railings
        if (isBase && baseStair) {
            sim.addStaircaseZ(baseStair.cx, baseStair.z0, baseStair.z1, HOUSE_YG, HOUSE_YB, baseStair.treadW || (baseStair.w - 0.06));
        }
        if (fp.level >= 0 && fp.level < floors - 1 && upStair) {
            sim.addStaircaseZ(upStair.cx, upStair.zStart, upStair.zEnd, y0, y0 + HOUSE_FH, upStair.treadW || (upStair.w - 0.06));
        }
        if (fp.level > 0 && upStair) {
            const isTop = fp.level === floors - 1;
            const railEndZ = isTop ? upStair.holeZ1 : upStair.midHoleZ1;
            const rMin = Math.min(upStair.holeZ0, railEndZ);
            const rMax = Math.max(upStair.holeZ0, railEndZ);
            if (rMax - rMin > 0.35) {
                sim.addBox(upStair.x0 - 0.04, y0, (rMin + rMax) * 0.5, 0.08, 0.94, rMax - rMin);
            }
            if (isTop) {
                sim.addBox(upStair.cx, y0, upStair.zStart + 0.04, upStair.w, 0.94, 0.08);
            }
        }

        // 6. Roof-Cap Slabs over any exposed lower-floor step-backs (`fp.roofCaps`)
        if (fp.level >= 0 && fp.roofCaps) {
            for (const rc of fp.roofCaps) {
                sim.addFloorSlab(rc.cx, y0 + HOUSE_FH, rc.cz, rc.w, rc.d, HOUSE_SLAB_UP);
            }
        }

        // 7. Furniture Colliders (when post-furnishing verification is enabled!)
        if (includeFurniture && fp.furnitureBoxes) {
            for (let i = 0; i < fp.furnitureBoxes.length; i++) {
                const fb = fp.furnitureBoxes[i];
                sim.addBox(fb.ux, fb.y0, fb.uz, fb.sx, fb.sy, fb.sz);
            }
        }
    }

    const errors = [];

    // ==================== REAL 3D STAIR WALKTHROUGH VERIFICATION (UP & DOWN!) ====================
    if (plan.hasBasement && baseStair) {
        const dir = baseStair.z1 > baseStair.z0 ? 1 : -1;
        const topZ = baseStair.door && baseStair.door.alongX ? (baseStair.door.uz - dir * 0.65) : (baseStair.z0 - dir * 0.58);
        const botZ = baseStair.z1 + dir * 0.62;
        const down = simulateWalkSegment(sim, baseStair.cx, topZ, baseStair.cx, botZ, HOUSE_YG);
        if (!down.ok) {
            errors.push(`Basement stair descent blocked at z=${down.z.toFixed(2)} y=${down.y.toFixed(2)} (${down.reason})`);
        }
        const up = simulateWalkSegment(sim, baseStair.cx, botZ, baseStair.cx, topZ, HOUSE_YB);
        if (!up.ok) {
            errors.push(`Basement stair ascent blocked at z=${up.z.toFixed(2)} y=${up.y.toFixed(2)} (${up.reason})`);
        }
    }

    if (floors >= 2 && upStair) {
        const dir = upStair.zEnd > upStair.zStart ? 1 : -1;
        const entryZ = upStair.zStart - dir * 0.60;
        const exitZ = upStair.zEnd + dir * 0.60;
        for (let fl = 0; fl < floors - 1; fl++) {
            const yLo = HOUSE_YG + fl * HOUSE_FH;
            const yHi = yLo + HOUSE_FH;
            const up = simulateWalkSegment(sim, upStair.cx, entryZ, upStair.cx, exitZ, yLo);
            if (!up.ok) {
                errors.push(`Upper stair F${fl + 1}->F${fl + 2} ascent blocked at z=${up.z.toFixed(2)} y=${up.y.toFixed(2)} (${up.reason})`);
            }
            const dn = simulateWalkSegment(sim, upStair.cx, exitZ, upStair.cx, entryZ, yHi);
            if (!dn.ok) {
                errors.push(`Upper stair F${fl + 2}->F${fl + 1} descent blocked at z=${dn.z.toFixed(2)} y=${dn.y.toFixed(2)} (${dn.reason})`);
            }
        }
    }

    // ==================== FLOOR-BY-FLOOR WALKABLE BFS TO EVERY SINGLE ROOM! ====================
    for (let fi = 0; fi < plan.floorPlans.length; fi++) {
        const fp = plan.floorPlans[fi];
        const y0 = fp.level === -1 ? HOUSE_YB : HOUSE_YG + fp.level * HOUSE_FH;
        const fb = fp.bounds;

        let startPt;
        if (fp.level === 0) {
            startPt = { x: plan.frontDoorUX, z: fb.z1 - HOUSE_EXT_T - 0.65 };
        } else if (fp.level === -1 && baseStair) {
            const dir = baseStair.z1 > baseStair.z0 ? 1 : -1;
            startPt = { x: baseStair.cx, z: baseStair.z1 + dir * 0.62 };
        } else if (upStair) {
            const dir = upStair.zEnd > upStair.zStart ? 1 : -1;
            startPt = { x: upStair.cx, z: upStair.zEnd + dir * 0.62 };
        } else {
            startPt = { x: (fb.x0 + fb.x1) * 0.5, z: (fb.z0 + fb.z1) * 0.5 };
        }

        const targets = [];
        for (let ri = 0; ri < fp.rooms.length; ri++) {
            const r = fp.rooms[ri];
            const tx = r.entryTarget ? r.entryTarget.x : r.cx;
            const tz = r.entryTarget ? r.entryTarget.z : r.cz;
            targets.push({
                id: `${fp.key}:${r.name}#${ri}`,
                x: tx,
                z: tz,
                radius: Math.min(1.2, Math.min(r.w, r.d) * 0.36),
                roomBox: { x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1 }
            });
        }
        if (fp.level === 0 && plan.hasBasement && baseStair && baseStair.door) {
            targets.push({ id: 'F1:BasementDoor', x: baseStair.door.hallX, z: baseStair.door.hallZ, radius: 0.65 });
        }
        if (fp.level === 0 && plan.backDoorUX != null) {
            targets.push({ id: 'F1:BackDoor', x: plan.backDoorUX, z: fb.z0 + HOUSE_EXT_T + 0.65, radius: 0.55 });
        }
        if (fp.level === 0 && plan.hasGarage && plan.garageDoorZ != null) {
            targets.push({ id: 'F1:GarageDoor', x: fb.x1 - HOUSE_EXT_T - 0.65, z: plan.garageDoorZ, radius: 0.55 });
        }
        if (fp.level >= 0 && fp.level < floors - 1 && upStair) {
            const dir = upStair.zEnd > upStair.zStart ? 1 : -1;
            targets.push({ id: `${fp.key}:UpperStairStart`, x: upStair.cx, z: upStair.zStart - dir * 0.62, radius: 0.65 });
        }

        const bfs = verifyFloorBFS(sim, {
            y0,
            minX: fb.x0 + 0.15,
            maxX: fb.x1 - 0.15,
            minZ: fb.z0 + 0.15,
            maxZ: fb.z1 - 0.15,
            startPt,
            targets
        });
        if (!bfs.ok) {
            errors.push(`Unreachable on ${fp.key}: ${bfs.unreachable.join(', ')}`);
        }

        // HARD OPENING INVARIANTS: zero furniture overlapping ANY door keep-out, and zero tall furniture blocking windows!
        if (includeFurniture && fp.furnitureBoxes && fp.furnitureBoxes.length) {
            const allWalls = [...(fp.extWalls || []), ...(fp.intWalls || [])];
            for (const w of allWalls) {
                for (const op of (w.openings || [])) {
                    const isDoor = op.kind === 'door';
                    const isWin = op.kind === 'window';
                    if (!isDoor && !isWin) continue;
                    const depth = isDoor ? 1.15 : 0.72;
                    const halfSpan = op.width * 0.5 + (isDoor ? 0.16 : 0.04);
                    let oz0, oz1, ox0, ox1;
                    if (w.axis === 'x') {
                        ox0 = op.uCenter - halfSpan;
                        ox1 = op.uCenter + halfSpan;
                        if (w.outSign != null) {
                            const inSign = -w.outSign;
                            oz0 = Math.min(w.fixed, w.fixed + inSign * depth);
                            oz1 = Math.max(w.fixed, w.fixed + inSign * depth);
                        } else {
                            oz0 = w.fixed - depth;
                            oz1 = w.fixed + depth;
                        }
                    } else {
                        oz0 = op.uCenter - halfSpan;
                        oz1 = op.uCenter + halfSpan;
                        if (w.outSign != null) {
                            const inSign = -w.outSign;
                            ox0 = Math.min(w.fixed, w.fixed + inSign * depth);
                            ox1 = Math.max(w.fixed, w.fixed + inSign * depth);
                        } else {
                            ox0 = w.fixed - depth;
                            ox1 = w.fixed + depth;
                        }
                    }
                    for (const fbBox of fp.furnitureBoxes) {
                        if (isWin && fbBox.sy <= 0.90) continue;
                        const bx0 = fbBox.ux - fbBox.sx * 0.5, bx1 = fbBox.ux + fbBox.sx * 0.5;
                        const bz0 = fbBox.uz - fbBox.sz * 0.5, bz1 = fbBox.uz + fbBox.sz * 0.5;
                        if (bx0 < ox1 && bx1 > ox0 && bz0 < oz1 && bz1 > oz0) {
                            errors.push(`${isDoor ? 'FURNITURE_BLOCKS_DOOR' : 'TALL_FURNITURE_BLOCKS_WINDOW'} on ${fp.key} (${op.label || op.shutterLabel || op.kind}) at (${fbBox.ux.toFixed(2)},${fbBox.uz.toFixed(2)})`);
                        }
                    }
                }
            }
        }
    }

    return { ok: errors.length === 0, errors, sim };
}
