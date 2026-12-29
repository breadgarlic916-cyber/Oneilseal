/**
 * File: src/world/cityHall/masterArchitect/mindfulFurnisher.js
 * Socket-Contract Spatial-Awareness Object & Fixture Planner for Hand-Crafted Blueprints
 *
 * Reads EVERY opening from BOTH `fp.extWalls` (Front Door, Back Door, Garage Door, Exterior
 * Windows) AND `fp.intWalls` (Private Room Doors, Basement Door) before placing any object:
 *  1. Universal Door Keep-Out Law: Every door touching a room projects a strict `1.50 m`-deep ×
 *     `(doorW + 0.80 m)`-wide keep-out zone — NO furniture can EVER block a doorway!
 *  2. Tall-Object Window Law: Every exterior window projects a `0.90 m`-deep exclusion zone —
 *     NO tall object (`sy > 0.90 m`, e.g. fridge, upper cabinets, wardrobes, bookshelves, hearths)
 *     can EVER occlude a window! Low counters (`<= 0.88 m`) sit cleanly under `0.90 m` sills!
 *  3. Architectural Room Etiquette: Bathrooms tuck toilets strictly in the far recessed corner
 *     away from the door; Kitchens place counters strictly on solid/non-door walls!
 */

const WALL_PAD = 0.16;
const ITEM_GAP = 0.14;
const DOOR_KEEP_DEPTH = 1.50;
const WIN_KEEP_DEPTH = 0.90;

function rectsOverlap(a, b, pad = 0) {
    return (
        a.x0 - pad < b.x1 &&
        a.x1 + pad > b.x0 &&
        a.z0 - pad < b.z1 &&
        a.z1 + pad > b.z0
    );
}

/**
 * Scan EVERY opening on `fp.extWalls` & `fp.intWalls` (plus `room.door` & `room.openEdges`)
 * touching `room`, returning `{ doorKeepOuts, openKeepOuts, windowZones, doorWalls }`.
 */
export function collectRoomOpeningZones(room, fp = null) {
    const doorKeepOuts = [];
    const openKeepOuts = [];
    const windowZones = [];
    const doorWalls = new Set();

    const pushWallZone = (target, side, uCenter, width, depth, padAlong) => {
        const hw = width * 0.5 + padAlong;
        if (side === 'x1') target.push({ x0: room.x1 - depth, x1: room.x1, z0: uCenter - hw, z1: uCenter + hw });
        else if (side === 'x0') target.push({ x0: room.x0, x1: room.x0 + depth, z0: uCenter - hw, z1: uCenter + hw });
        else if (side === 'z1') target.push({ x0: uCenter - hw, x1: uCenter + hw, z0: room.z1 - depth, z1: room.z1 });
        else if (side === 'z0') target.push({ x0: uCenter - hw, x1: uCenter + hw, z0: room.z0, z1: room.z0 + depth });
    };

    // 1. Scan all planned Exterior & Interior walls on this floor!
    const allWalls = [];
    if (fp && fp.extWalls) allWalls.push(...fp.extWalls);
    if (fp && fp.intWalls) allWalls.push(...fp.intWalls);

    for (let wi = 0; wi < allWalls.length; wi++) {
        const w = allWalls[wi];
        const ops = w.openings || [];
        if (!ops.length) continue;

        let side = null;
        if (w.axis === 'x') {
            if (Math.abs(w.fixed - room.z0) < 0.28) side = 'z0';
            else if (Math.abs(w.fixed - room.z1) < 0.28) side = 'z1';
        } else {
            if (Math.abs(w.fixed - room.x0) < 0.28) side = 'x0';
            else if (Math.abs(w.fixed - room.x1) < 0.28) side = 'x1';
        }
        if (!side) continue;

        const rMin = w.axis === 'x' ? room.x0 : room.z0;
        const rMax = w.axis === 'x' ? room.x1 : room.z1;

        for (let oi = 0; oi < ops.length; oi++) {
            const op = ops[oi];
            const op0 = op.uCenter - op.width * 0.5;
            const op1 = op.uCenter + op.width * 0.5;
            if (op1 <= rMin + 0.04 || op0 >= rMax - 0.04) continue;

            if (op.kind === 'door') {
                doorWalls.add(side);
                pushWallZone(doorKeepOuts, side, op.uCenter, op.width, DOOR_KEEP_DEPTH, 0.40);
            } else if (op.kind === 'window') {
                pushWallZone(windowZones, side, op.uCenter, op.width, WIN_KEEP_DEPTH, 0.14);
            }
        }
    }

    // 2. Fallback: explicit `room.door` if `fp` was omitted
    if (room.door && !doorKeepOuts.length) {
        const d = room.door;
        doorWalls.add(d.wall);
        pushWallZone(doorKeepOuts, d.wall, (d.wall === 'x0' || d.wall === 'x1') ? d.uz : d.ux, d.width, DOOR_KEEP_DEPTH, 0.40);
    }

    // 3. Open-plan flow edges (keep a 1.15 m walk strip along open passages!)
    const openSet = new Set(room.openEdges || (room.isOpenPlan ? [room.hallSide || 'x1'] : []));
    if (openSet.has('x1')) openKeepOuts.push({ x0: room.x1 - 1.15, x1: room.x1, z0: room.z0, z1: room.z1 });
    if (openSet.has('x0')) openKeepOuts.push({ x0: room.x0, x1: room.x0 + 1.15, z0: room.z0, z1: room.z1 });
    if (openSet.has('z1')) openKeepOuts.push({ x0: room.x0, x1: room.x1, z0: room.z1 - 1.15, z1: room.z1 });
    if (openSet.has('z0')) openKeepOuts.push({ x0: room.x0, x1: room.x1, z0: room.z0, z1: room.z0 + 1.15 });

    return { doorKeepOuts, openKeepOuts, windowZones, doorWalls, openSet };
}

/**
 * Plan mindful, opening-safe furniture for a single room `room` at floor height `y0`.
 * Returns `{ items, solidBoxes }` attached directly to `room.furniturePlan`.
 */
export function planMindfulRoomFurniture(room, y0, fp = null) {
    const zones = collectRoomOpeningZones(room, fp);
    const { doorKeepOuts, openKeepOuts, windowZones, doorWalls, openSet } = zones;
    const isSolid = (side) => !openSet.has(side) && !doorWalls.has(side);

    const doorWall = room.door ? room.door.wall : (room.hallSide || 'x1');
    const inX = doorWall === 'x1' ? 1 : (doorWall === 'x0' ? -1 : 1);
    const inZ = doorWall === 'z1' ? 1 : -1;

    const x0 = room.x0 + WALL_PAD;
    const x1 = room.x1 - WALL_PAD;
    const z0 = room.z0 + WALL_PAD;
    const z1 = room.z1 - WALL_PAD;
    const rw = Math.max(1.4, x1 - x0);
    const rd = Math.max(1.4, z1 - z0);
    const cx = (x0 + x1) * 0.5;
    const cz = (z0 + z1) * 0.5;
    const farInnerX = inX > 0 ? x0 : x1;
    const faceFromFarX = inX > 0 ? '+x' : '-x';
    const faceToFarX = inX > 0 ? '-x' : '+x';

    const items = [];
    const solidBoxes = [];

    const fitsCleanly = (ux, uz, sx, sz, sy = 0.9, { ignoreOpenStrip = false } = {}) => {
        const box = { x0: ux - sx * 0.5, x1: ux + sx * 0.5, z0: uz - sz * 0.5, z1: uz + sz * 0.5 };
        if (box.x0 < room.x0 + 0.08 || box.x1 > room.x1 - 0.08 || box.z0 < room.z0 + 0.08 || box.z1 > room.z1 - 0.08) {
            return false;
        }
        // HARD LAW 1: NEVER overlap ANY door keep-out (Front, Back, Garage, Basement, or Interior)!
        for (let i = 0; i < doorKeepOuts.length; i++) {
            if (rectsOverlap(box, doorKeepOuts[i], 0.02)) return false;
        }
        // HARD LAW 2: NEVER block open-plan walk strips (unless explicitly relaxed)
        if (!ignoreOpenStrip) {
            for (let i = 0; i < openKeepOuts.length; i++) {
                if (rectsOverlap(box, openKeepOuts[i], 0.02)) return false;
            }
        }
        // HARD LAW 3: Tall items (`sy > 0.90 m`) NEVER occlude an exterior window!
        if (sy > 0.90) {
            for (let i = 0; i < windowZones.length; i++) {
                if (rectsOverlap(box, windowZones[i], 0.02)) return false;
            }
        }
        // HARD LAW 4: Zero furniture-to-furniture overlap
        for (let i = 0; i < solidBoxes.length; i++) {
            const sb = solidBoxes[i];
            const sbRect = { x0: sb.ux - sb.sx * 0.5, x1: sb.ux + sb.sx * 0.5, z0: sb.uz - sb.sz * 0.5, z1: sb.uz + sb.sz * 0.5 };
            if (rectsOverlap(box, sbRect, ITEM_GAP)) return false;
        }
        return true;
    };

    const tryAdd = (item, opts = {}) => {
        const sx = item.footW || item.sx || 0.6;
        const sz = item.footD || item.sz || 0.6;
        const sy = item.sy || 0.9;
        const collide = item.collide !== false;
        if (collide) {
            if (!fitsCleanly(item.ux, item.uz, sx, sz, sy, opts)) return false;
            solidBoxes.push({ ux: item.ux, y0: item.y0 != null ? item.y0 : y0, uz: item.uz, sx, sy, sz });
        }
        items.push({ ...item, y0: item.y0 != null ? item.y0 : y0 });
        return true;
    };

    const t = room.typeId;
    const v = room.variantId;

    // ==================== 1. BATHROOM (RECESSED TOILET STRICTLY AWAY FROM DOOR!) ====================
    if (t === 'bathroom') {
        const doorZ = room.door ? room.door.uz : cz;
        const farSignZ = Math.abs((z0 + 0.45) - doorZ) >= Math.abs((z1 - 0.45) - doorZ) ? -1 : 1;
        const toiletZ = farSignZ < 0 ? (z0 + 0.48) : (z1 - 0.48);
        const oppZ = farSignZ < 0 ? (z1 - 0.52) : (z0 + 0.52);

        if (v === 'powder_room') {
            tryAdd({ kind: 'toilet', ux: farInnerX + inX * 0.34, uz: toiletZ, footW: 0.64, footD: 0.46, sy: 0.85, faceDir: faceFromFarX });
            tryAdd({ kind: 'vanity', ux: farInnerX + inX * 0.30, uz: oppZ, footW: 0.56, footD: Math.min(0.95, rd * 0.40), sy: 0.86, faceDir: faceFromFarX });
        } else {
            const tubLen = Math.min(1.68, rd - 0.90);
            const tubZ = farSignZ < 0 ? (z1 - tubLen * 0.5 - 0.08) : (z0 + tubLen * 0.5 + 0.08);
            tryAdd({ kind: 'tub', ux: farInnerX + inX * 0.44, uz: tubZ, footW: 0.82, footD: tubLen, sy: 0.62 });
            const tCands = [
                { ux: farInnerX + inX * 0.36, uz: toiletZ, faceDir: faceFromFarX },
                { ux: cx + 0.35, uz: farSignZ < 0 ? (z0 + 0.38) : (z1 - 0.38), faceDir: farSignZ < 0 ? '+z' : '-z' }
            ];
            for (const c of tCands) {
                if (tryAdd({ kind: 'toilet', ux: c.ux, uz: c.uz, footW: 0.62, footD: 0.48, sy: 0.86, faceDir: c.faceDir })) break;
            }
            const vanSideZ = farSignZ < 0 ? (z1 - 0.32) : (z0 + 0.32);
            const vanW = Math.min(1.20, rw * 0.42);
            const vCands = [
                { ux: cx + inX * 0.15, uz: vanSideZ, footW: vanW, footD: 0.54, faceDir: farSignZ < 0 ? '-z' : '+z' },
                { ux: farInnerX + inX * 1.15, uz: vanSideZ, footW: 0.95, footD: 0.54, faceDir: farSignZ < 0 ? '-z' : '+z' },
                { ux: x1 - 0.32, uz: cz, footW: 0.54, footD: 1.00, faceDir: '-x' }
            ];
            for (const vc of vCands) {
                if (tryAdd({ kind: 'vanity', ux: vc.ux, uz: vc.uz, footW: vc.footW, footD: vc.footD, sy: 0.86, faceDir: vc.faceDir })) break;
            }
            if (v === 'spa_suite') {
                tryAdd({ kind: 'box', ux: cx, uz: cz, sx: 0.88, sy: 0.46, sz: 0.42, col: '#8c6239' });
            }
        }
        return { items, solidBoxes };
    }

    // ==================== 2. LIVING ROOM (OPEN-PLAN & DOOR/WINDOW SAFE!) ====================
    if (t === 'living') {
        const safeX0 = x0 + (openSet.has('x0') ? 1.15 : 0.05);
        const safeX1 = x1 - (openSet.has('x1') ? 1.25 : 0.05);
        const safeZ0 = z0 + (openSet.has('z0') ? 1.15 : 0.05);
        const safeZ1 = z1 - (openSet.has('z1') ? 1.15 : 0.05);
        const scx = (safeX0 + safeX1) * 0.5;
        const scz = (safeZ0 + safeZ1) * 0.5;
        const sw = Math.max(1.6, safeX1 - safeX0);
        const sd = Math.max(1.6, safeZ1 - safeZ0);

        items.push({ kind: 'rug', ux: scx, y0, uz: scz, sx: Math.min(sw - 0.3, 3.2), sz: Math.min(sd - 0.3, 2.8), collide: false });

        if (v === 'grand_hearth') {
            // Try hearth on a window-free solid wall segment along farX, z0, or z1
            const hearthCands = [
                { ux: farInnerX + inX * 0.30, uz: scz, footW: 0.58, footD: 1.55, faceDir: faceFromFarX },
                { ux: farInnerX + inX * 0.30, uz: safeZ0 + 0.90, footW: 0.58, footD: 1.45, faceDir: faceFromFarX },
                { ux: farInnerX + inX * 0.30, uz: safeZ1 - 0.90, footW: 0.58, footD: 1.45, faceDir: faceFromFarX }
            ];
            for (const hc of hearthCands) {
                if (tryAdd({ kind: 'hearth', ...hc, sy: 2.35 })) break;
            }
            tryAdd({ kind: 'coffee_table', ux: scx, uz: scz, footW: 0.78, footD: 1.25, sy: 0.42, col: '#7c5838' });
            const sofaX = Math.max(safeX0 + 0.55, Math.min(safeX1 - 0.55, farInnerX + inX * Math.min(sw * 0.75, 2.65)));
            tryAdd({ kind: 'sofa', ux: sofaX, uz: scz, footW: 0.92, footD: Math.min(2.20, sd - 0.7), sy: 0.85, faceDir: faceToFarX });
            if (isSolid('z0')) tryAdd({ kind: 'sofa', ux: scx, uz: safeZ0 + 0.48, footW: 1.15, footD: 0.88, sy: 0.85, faceDir: '+z' });
            tryAdd({ kind: 'plant', ux: farInnerX + inX * 0.38, uz: safeZ1 - 0.38, footW: 0.50, footD: 0.50, sy: 0.88 });
        } else if (v === 'bay_sunroom') {
            tryAdd({ kind: 'sofa', ux: farInnerX + inX * 0.58, uz: scz - 0.72, footW: 0.90, footD: 1.08, sy: 0.85, faceDir: faceFromFarX });
            tryAdd({ kind: 'sofa', ux: farInnerX + inX * 0.58, uz: scz + 0.72, footW: 0.90, footD: 1.08, sy: 0.85, faceDir: faceFromFarX });
            tryAdd({ kind: 'coffee_table', ux: scx + inX * 0.18, uz: scz, footW: 0.76, footD: 0.76, sy: 0.44, col: '#8c6239' });
            if (isSolid('z0')) tryAdd({ kind: 'box', ux: scx, uz: z0 + 0.28, sx: Math.min(sw - 0.8, 1.85), sy: 0.78, sz: 0.46, col: '#5a3e28' });
            tryAdd({ kind: 'plant', ux: farInnerX + inX * 0.38, uz: safeZ0 + 0.38, footW: 0.48, footD: 0.48, sy: 0.88 });
            tryAdd({ kind: 'plant', ux: farInnerX + inX * 0.38, uz: safeZ1 - 0.38, footW: 0.48, footD: 0.48, sy: 0.88 });
        } else {
            tryAdd({ kind: 'sofa', ux: farInnerX + inX * 0.54, uz: scz, footW: 0.92, footD: Math.min(2.10, sd - 0.6), sy: 0.85, faceDir: faceFromFarX });
            tryAdd({ kind: 'coffee_table', ux: scx + inX * 0.15, uz: scz, footW: 0.74, footD: 1.15, sy: 0.42, col: '#7c5838' });
            const mediaZ = isSolid('z0') ? (z0 + 0.28) : (isSolid('z1') ? (z1 - 0.28) : null);
            if (mediaZ != null) {
                tryAdd({ kind: 'media_console', ux: scx, uz: mediaZ, footW: Math.min(sw - 0.8, 1.55), footD: 0.42, sy: 0.85 });
            }
            tryAdd({ kind: 'plant', ux: farInnerX + inX * 0.38, uz: safeZ1 - 0.38, footW: 0.48, footD: 0.48, sy: 0.88 });
        }
        return { items, solidBoxes };
    }

    // ==================== 3. KITCHEN (ZERO COUNTERS IN FRONT OF DOORS OR WINDOWS!) ====================
    if (t === 'kitchen') {
        const safeX0 = x0 + (openSet.has('x0') ? 1.15 : 0.05);
        const safeX1 = x1 - (openSet.has('x1') ? 1.20 : 0.05);
        const safeZ0 = z0 + (openSet.has('z0') ? 1.15 : 0.05);
        const safeZ1 = z1 - (openSet.has('z1') ? 1.15 : 0.05);
        const scx = (safeX0 + safeX1) * 0.5;
        const scz = (safeZ0 + safeZ1) * 0.5;
        const sw = Math.max(1.5, safeX1 - safeX0);
        const sd = Math.max(1.5, safeZ1 - safeZ0);

        // Try placing full `kitchen_set` (with tall upper cabinets + fridge, `sy: 2.10`) ONLY on a
        // completely solid, door-free & window-free Z-wall; otherwise use sleek under-window West
        // wall counter (`sy: 0.88`, sits cleanly below `0.90 m` window sills!) + solid-corner fridge!
        let placedMain = false;
        if (isSolid('z0')) {
            const kLen = Math.min(sw - 0.2, 2.75);
            placedMain = tryAdd({ kind: 'kitchen_set', ux: scx, uz: z0 + 0.44, footW: kLen, footD: 0.78, sy: 2.10, kDir: -1 });
        }
        if (!placedMain && isSolid('z1')) {
            const kLen = Math.min(sw - 0.2, 2.75);
            placedMain = tryAdd({ kind: 'kitchen_set', ux: scx, uz: z1 - 0.44, footW: kLen, footD: 0.78, sy: 2.10, kDir: 1 });
        }
        if (!placedMain) {
            // West solid/window wall counter run (`0.88 m` tall — clear of every door AND below window sills!)
            const cLen = Math.min(sd - 0.4, 3.0);
            tryAdd({ kind: 'kitchen_counter_x', ux: x0 + 0.40, uz: scz, footW: 0.74, footD: cLen, sy: 0.88, faceDir: '+x' });
            // Place tall fridge strictly in a solid window-free & door-free corner!
            const fridgeCands = [
                { ux: x0 + 0.40, uz: z0 + 0.46 },
                { ux: x0 + 0.40, uz: z1 - 0.46 },
                { ux: x0 + 0.40, uz: safeZ0 + 0.46 },
                { ux: x0 + 0.40, uz: safeZ1 - 0.46 }
            ];
            for (const fc of fridgeCands) {
                if (tryAdd({ kind: 'fridge', ux: fc.ux, uz: fc.uz, footW: 0.72, footD: 0.74, sy: 2.02 })) break;
            }
        }

        const midX = placedMain ? scx : Math.min(safeX1 - 0.65, x0 + 2.15);
        if (v === 'island_chef') {
            if (placedMain) {
                const islW = Math.min(sw - 0.9, 2.05);
                if (islW >= 1.10) tryAdd({ kind: 'island', ux: scx, uz: scz + 0.30, footW: islW, footD: 0.84, sy: 0.88 });
            } else {
                const islD = Math.min(sd - 0.9, 2.05);
                if (islD >= 1.10) tryAdd({ kind: 'island', ux: midX, uz: scz, footW: 0.84, footD: islD, sy: 0.88 });
            }
        } else if (v === 'banquet_hall') {
            const tW = Math.min(sw - 1.1, 2.10);
            const tD = Math.min(sd * 0.38, 1.15);
            if (tW >= 1.10 && tD >= 0.80) {
                tryAdd({ kind: 'dining_table', ux: midX, uz: scz, footW: tW + 0.40, footD: tD + 0.45, tableW: tW, tableD: tD, seats: 6, sy: 0.82 });
            }
        } else {
            const tW = Math.min(sw - 1.1, 1.30);
            if (tW >= 0.90) {
                tryAdd({ kind: 'dining_table', ux: midX, uz: scz + (placedMain ? 0.40 : 0), footW: tW + 0.36, footD: 1.25, tableW: tW, tableD: 0.86, seats: 4, sy: 0.82 });
            }
        }
        return { items, solidBoxes };
    }

    // ==================== 4. BEDROOMS (WINDOW-SAFE WARDROBES & CLEAR DOORS!) ====================
    if (t === 'bedroom') {
        items.push({ kind: 'rug', ux: cx, y0, uz: cz, sx: Math.min(rw - 0.9, 2.4), sz: Math.min(rd - 0.9, 2.2), collide: false });
        const tryWardrobe = (wLen) => {
            const wCands = [
                { ux: cx, uz: z0 + 0.30, sx: wLen, sz: 0.50 },
                { ux: cx, uz: z1 - 0.30, sx: wLen, sz: 0.50 },
                { ux: x1 - 0.30, uz: z0 + 0.95, sx: 0.50, sz: Math.min(wLen, 1.6) },
                { ux: x1 - 0.30, uz: z1 - 0.95, sx: 0.50, sz: Math.min(wLen, 1.6) }
            ];
            for (const wc of wCands) {
                if (tryAdd({ kind: 'box', ...wc, sy: 2.02, col: '#6b4c32' })) return true;
            }
            return false;
        };

        if (v === 'master_suite') {
            tryAdd({ kind: 'bed', ux: farInnerX + inX * 1.08, uz: cz, footW: 2.08, footD: 1.72, sy: 0.65, faceDir: faceToFarX });
            tryAdd({ kind: 'box', ux: farInnerX + inX * 0.30, uz: cz - 1.15, sx: 0.46, sy: 0.54, sz: 0.46, col: '#5a3e28' });
            tryAdd({ kind: 'box', ux: farInnerX + inX * 0.30, uz: cz + 1.15, sx: 0.46, sy: 0.54, sz: 0.46, col: '#5a3e28' });
            tryWardrobe(Math.min(rw - 1.2, 1.85));
            tryAdd({ kind: 'sofa', ux: cx, uz: z1 - 0.52, footW: 1.35, footD: 0.84, sy: 0.82, faceDir: '-z' });
        } else if (v === 'twin_study') {
            tryAdd({ kind: 'box', ux: farInnerX + inX * 0.95, uz: z0 + 0.62, sx: 1.82, sy: 0.52, sz: 0.96, col: '#3b82f6' });
            tryAdd({ kind: 'box', ux: farInnerX + inX * 0.95, uz: z1 - 0.62, sx: 1.82, sy: 0.52, sz: 0.96, col: '#3b82f6' });
            tryAdd({ kind: 'desk', ux: cx + 0.15, uz: cz, footW: 1.30, footD: 0.85, sy: 0.78, dir: 1 });
        } else {
            tryAdd({ kind: 'bed', ux: farInnerX + inX * 1.04, uz: cz, footW: 2.02, footD: 1.62, sy: 0.65, faceDir: faceToFarX });
            tryAdd({ kind: 'box', ux: farInnerX + inX * 0.28, uz: cz - 1.05, sx: 0.44, sy: 0.52, sz: 0.44, col: '#6b4c32' });
            tryAdd({ kind: 'box', ux: cx, uz: z0 + 0.28, sx: Math.min(rw - 1.1, 1.35), sy: 0.86, sz: 0.46, col: '#6b4c32' });
        }
        return { items, solidBoxes };
    }

    // ==================== 5. STUDY / OFFICE (WINDOW-SAFE BOOKSHELVES!) ====================
    if (t === 'study') {
        items.push({ kind: 'rug', ux: cx, y0, uz: cz, sx: Math.min(rw - 0.8, 2.2), sz: Math.min(rd - 0.8, 2.0), collide: false });
        const shelfCands = [
            { ux: x0 + 0.24, uz: cz, sx: 0.42, sz: Math.min(rd - 0.7, 2.0) },
            { ux: x1 - 0.24, uz: cz, sx: 0.42, sz: Math.min(rd - 0.7, 2.0) },
            { ux: cx, uz: z0 + 0.24, sx: Math.min(rw - 0.9, 1.8), sz: 0.42 },
            { ux: cx, uz: z1 - 0.24, sx: Math.min(rw - 0.9, 1.8), sz: 0.42 }
        ];
        if (v === 'library_study') {
            let placed = 0;
            for (const sc of shelfCands) {
                if (tryAdd({ kind: 'box', ...sc, sy: 2.20, col: '#5a3e28' })) {
                    placed++;
                    if (placed >= 2) break;
                }
            }
            tryAdd({ kind: 'desk', ux: cx, uz: cz, footW: 1.35, footD: 0.88, sy: 0.78, dir: -1 });
        } else {
            tryAdd({ kind: 'desk', ux: cx, uz: cz, footW: 1.28, footD: 0.85, sy: 0.78, dir: 1 });
            for (const sc of shelfCands) {
                if (tryAdd({ kind: 'box', ...sc, sy: 2.02, col: '#5a3e28' })) break;
            }
        }
        return { items, solidBoxes };
    }

    // ==================== 6. BASEMENT ROOMS (GUARDED AGAINST DOORWAY KEEP-OUT!) ====================
    if (t === 'basement_rec') {
        items.push({ kind: 'rug', ux: cx, y0, uz: cz, sx: Math.min(rw - 0.8, 3.0), sz: Math.min(rd - 0.8, 2.6), collide: false });
        if (v === 'game_hall') {
            tryAdd({ kind: 'pool_table', ux: cx, uz: cz, footW: Math.min(rw - 1.5, 2.0), footD: Math.min(rd - 1.5, 1.18), sy: 0.86 });
            tryAdd({ kind: 'box', ux: farInnerX + inX * 0.36, uz: z0 + 0.55, sx: 0.66, sy: 1.05, sz: 1.65, col: '#334155' });
            tryAdd({ kind: 'sofa', ux: cx, uz: z1 - 0.50, footW: Math.min(rw - 1.3, 1.85), footD: 0.86, sy: 0.85, faceDir: '-z' });
        } else {
            items.push({ kind: 'screen', ux: farInnerX + inX * 0.12, y0: y0 + 0.85, uz: cz, sx: 0.12, sy: 1.15, sz: Math.min(rd - 1.1, 2.0), collide: false });
            tryAdd({ kind: 'sofa', ux: farInnerX + inX * Math.min(rw * 0.60, 2.10), uz: cz, footW: 0.90, footD: Math.min(rd - 1.0, 1.95), sy: 0.85, faceDir: faceToFarX });
            tryAdd({ kind: 'coffee_table', ux: cx, uz: cz, footW: 0.72, footD: 1.08, sy: 0.42, col: '#7c5838' });
        }
        return { items, solidBoxes };
    }

    if (t === 'basement_utility') {
        tryAdd({ kind: 'box', ux: farInnerX + inX * 0.40, uz: z0 + 0.46, sx: 0.74, sy: 1.75, sz: 0.74, col: '#cbd5e1' });
        tryAdd({ kind: 'box', ux: farInnerX + inX * 0.44, uz: cz + 0.32, sx: 0.80, sy: 1.55, sz: 0.98, col: '#64748b' });
        items.push({ kind: 'box', ux: farInnerX + inX * 0.10, y0: y0 + 1.15, uz: z1 - 0.50, sx: 0.16, sy: 0.88, sz: 0.56, col: '#334155', collide: false });
        if (v === 'full_plant') {
            tryAdd({ kind: 'box', ux: cx + 0.20, uz: z0 + 0.46, sx: 0.74, sy: 1.75, sz: 0.74, col: '#94a3b8' });
            tryAdd({ kind: 'box', ux: cx, uz: z1 - 0.42, sx: Math.min(rw - 1.2, 1.70), sy: 0.92, sz: 0.62, col: '#475569' });
        }
        return { items, solidBoxes };
    }

    if (t === 'basement_laundry') {
        tryAdd({ kind: 'box', ux: farInnerX + inX * 0.38, uz: cz - 0.44, sx: 0.70, sy: 0.96, sz: 0.72, col: '#f1f5f9' });
        tryAdd({ kind: 'box', ux: farInnerX + inX * 0.38, uz: cz + 0.44, sx: 0.70, sy: 0.96, sz: 0.72, col: '#e2e8f0' });
        items.push({ kind: 'box', ux: farInnerX + inX * 0.18, y0: y0 + 1.48, uz: cz, sx: 0.32, sy: 0.08, sz: 1.50, col: '#94a3b8', collide: false });
        if (v === 'folding_suite') {
            tryAdd({ kind: 'box', ux: cx, uz: z0 + 0.36, sx: 0.80, sy: 0.88, sz: 0.58, col: '#94a3b8' });
            tryAdd({ kind: 'box', ux: cx + inX * 0.20, uz: cz, sx: 0.82, sy: 0.88, sz: 1.30, col: '#cbd5e1' });
        }
        return { items, solidBoxes };
    }

    if (t === 'basement_storage') {
        tryAdd({ kind: 'box', ux: farInnerX + inX * 0.34, uz: cz, sx: 0.58, sy: 2.02, sz: Math.min(rd - 0.6, 2.2), col: '#475569' });
        tryAdd({ kind: 'box', ux: cx, uz: z0 + 0.34, sx: Math.min(rw - 1.0, 1.70), sy: 2.02, sz: 0.58, col: '#475569' });
        if (v === 'archive_vault') {
            tryAdd({ kind: 'box', ux: cx, uz: z1 - 0.34, sx: Math.min(rw - 1.0, 1.70), sy: 2.02, sz: 0.58, col: '#475569' });
            tryAdd({ kind: 'box', ux: cx, uz: cz, sx: 0.86, sy: 0.88, sz: 1.12, col: '#8c6239' });
        }
        return { items, solidBoxes };
    }

    if (t === 'basement_gym') {
        items.push({ kind: 'box', ux: cx, y0: y0 + 0.015, uz: cz, sx: Math.min(rw - 0.8, 2.6), sy: 0.02, sz: Math.min(rd - 0.8, 2.2), col: '#1e293b', collide: false });
        tryAdd({ kind: 'treadmill', ux: farInnerX + inX * 0.88, uz: z0 + 0.58, footW: 1.62, footD: 0.76, sy: 1.35, faceDir: faceFromFarX });
        tryAdd({ kind: 'box', ux: farInnerX + inX * 0.28, uz: z1 - 0.52, sx: 0.46, sy: 0.78, sz: 1.18, col: '#475569' });
        if (v === 'full_gym') {
            tryAdd({ kind: 'squat_rack', ux: cx + inX * 0.15, uz: cz + 0.25, footW: 1.18, footD: 1.18, sy: 2.15 });
        }
        return { items, solidBoxes };
    }

    if (t === 'basement_workshop') {
        tryAdd({ kind: 'box', ux: farInnerX + inX * 0.42, uz: cz, sx: 0.74, sy: 0.92, sz: Math.min(rd - 0.8, 2.4), col: '#8c6239' });
        items.push({ kind: 'box', ux: farInnerX + inX * 0.06, y0: y0 + 1.05, uz: cz, sx: 0.06, sy: 0.95, sz: Math.min(rd - 1.0, 2.0), col: '#475569', collide: false });
        tryAdd({ kind: 'box', ux: cx, uz: z0 + 0.36, sx: 0.88, sy: 0.95, sz: 0.54, col: '#b91c1c' });
        if (v === 'maker_shop') {
            tryAdd({ kind: 'box', ux: cx, uz: z1 - 0.40, sx: Math.min(rw - 1.2, 2.0), sy: 0.92, sz: 0.66, col: '#8c6239' });
            tryAdd({ kind: 'box', ux: cx, uz: cz, sx: 0.96, sy: 0.90, sz: 1.30, col: '#64748b' });
        }
    }

    return { items, solidBoxes };
}
