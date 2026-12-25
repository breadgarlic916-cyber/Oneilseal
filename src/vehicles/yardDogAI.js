/**
 * File: src/vehicles/yardDogAI.js
 * Autonomous NPC Yard Dog Waypoint Routing, Move Endpoints & State Machine
 *
 * Extracted from `src/vehicles/yardDog.js` so DC local coordinate math, obstacle-free
 * aisle routing, and the NPC terminal tractor AI stay cleanly isolated from player controls.
 */

import { CONFIG } from '../config.js';
import { yardDog } from '../state.js';
import { wrapAngle, facToWorld } from '../math.js';
import { positionOnCylinder } from '../world/assets.js';
import {
    getOpenYardMoves,
    claimYardMove,
    pickupYardTrailer,
    finishYardMove,
    getDCExtTrailerMesh
} from '../logistics/dcOps.js';

export const HITCH_OFFSET = 1.85; // 5th wheel sits 1.85 m behind tractor center

/**
 * Convert DC local `(lx, lz)` & local heading to cylinder `(s, z, th, head)`.
 */
export function dcLocalToCyl(dc, lx, lz, localHead = 0) {
    const [ws, wz] = facToWorld(dc, lx, lz);
    return {
        s: ws,
        z: wz,
        th: dc.thv + ws / CONFIG.RADIUS,
        head: dc.head + localHead
    };
}

/**
 * Convert cylinder `(theta, z)` back into DC local `(lx, lz)`.
 */
export function cylToDcLocal(dc, theta, z) {
    const pS = wrapAngle(theta - dc.thv) * CONFIG.RADIUS;
    const ds = pS - dc.s;
    const dz = z - dc.z;
    const cs = Math.cos(dc.head);
    const sn = Math.sin(dc.head);
    return {
        lx: ds * cs + dz * sn,
        lz: -ds * sn + dz * cs
    };
}

/**
 * Build a clean, obstacle-free DC local waypoint route between two yard points
 * using the paved West Spine (`lx = -36`), Middle Aisle (`lz = -56`), and Dock Apron (`lz = -8`).
 */
export function buildYardWaypoints(fromLx, fromLz, toLx, toLz) {
    const laneZFor = (lx, lz) => {
        if (lx < -28) return lz < -32 ? -56 : -8;
        if (lz < -50) return -56; // Row 0 (Y-01..Y-08) aisle
        return -8;                // Row 1 (Y-09..Y-16) & Docks (D-01..D-06) apron
    };

    const pts = [];
    const pushPt = (x, z) => {
        const last = pts[pts.length - 1];
        if (!last || Math.hypot(last.lx - x, last.lz - z) > 2.2) {
            pts.push({ lx: x, lz: z });
        }
    };

    const startLane = laneZFor(fromLx, fromLz);
    const endLane = laneZFor(toLx, toLz);

    pushPt(fromLx, startLane);
    if (startLane !== endLane) {
        pushPt(-36, startLane);
        pushPt(-36, endLane);
    }
    pushPt(toLx, endLane);
    pushPt(toLx, toLz);
    return pts;
}

/**
 * Compute DC-local pickup & dropoff coordinates for a trailer's active yard move (`AWAIT_SPOT` or `AWAIT_PULL`).
 */
export function getMoveEndpoints(dc, ops, tr) {
    if (tr.state === 'AWAIT_SPOT') {
        const st = ops.stalls[tr.stallIdx];
        const dk = ops.docks[tr.dockIdx];
        if (!st || !dk) return null;
        const stLoc = cylToDcLocal(dc, dc.thv + st.s / CONFIG.RADIUS, st.z);
        return {
            kind: 'SPOT',
            fromCode: st.code,
            toCode: dk.code,
            pickupLx: stLoc.lx,
            pickupLz: stLoc.lz,
            pickupHead: Math.PI * 0.5,
            dropLx: dk.lx,
            dropLz: 9.2,
            dropHead: -Math.PI * 0.5,
            pay: 260
        };
    }

    if (tr.state === 'AWAIT_PULL') {
        const dk = ops.docks[tr.dockIdx];
        const freeStall = ops.stalls.find(s => s.idx >= 4 && !s.trailerId) || ops.stalls[4];
        if (!dk || !freeStall) return null;
        const stLoc = cylToDcLocal(dc, dc.thv + freeStall.s / CONFIG.RADIUS, freeStall.z);
        return {
            kind: 'PULL',
            fromCode: dk.code,
            toCode: freeStall.code,
            targetStallIdx: freeStall.idx,
            pickupLx: dk.lx,
            pickupLz: 9.2,
            pickupHead: -Math.PI * 0.5,
            dropLx: stLoc.lx,
            dropLz: stLoc.lz,
            dropHead: Math.PI * 0.5,
            pay: 220
        };
    }

    return null;
}

/**
 * Autonomous NPC Yard Dog state machine (runs smoothly in DC local space for each NPC unit).
 */
export function stepNpcYardDog(entry, u, ops, dt) {
    const dc = entry.dc;
    const bH = dc.baseH || 3.0;
    const driveSpeed = 8.4;

    const advanceAlongWaypoints = (speed) => {
        if (u.aiWpIdx >= u.aiWaypoints.length) return true;
        const tgt = u.aiWaypoints[u.aiWpIdx];
        const dx = tgt.lx - u.lx;
        const dz = tgt.lz - u.lz;
        const dist = Math.hypot(dx, dz);
        if (dist < 1.2) {
            u.lx = tgt.lx;
            u.lz = tgt.lz;
            u.aiWpIdx++;
            return u.aiWpIdx >= u.aiWaypoints.length;
        }
        const desiredHead = Math.atan2(dz, dx);
        const diff = wrapAngle(desiredHead - u.localHead);
        const turnRate = 3.2 * dt;
        if (Math.abs(diff) <= turnRate) u.localHead = desiredHead;
        else u.localHead = wrapAngle(u.localHead + Math.sign(diff) * turnRate);

        const slowFactor = Math.max(0.32, 1 - Math.abs(diff) * 0.45);
        const step = Math.min(dist, speed * slowFactor * dt);
        u.lx += Math.cos(u.localHead) * step;
        u.lz += Math.sin(u.localHead) * step;
        return false;
    };

    const syncNpcMesh = (towing) => {
        const cylP = dcLocalToCyl(dc, u.lx, u.lz, u.localHead);
        u.theta = cylP.th;
        u.z = cylP.z;
        u.head = cylP.head;
        u.elev = bH + 0.20;
        if (u.mesh) {
            positionOnCylinder(u.mesh, u.theta, u.z, u.elev, u.head);
        }
        if (towing && u.aiTrId) {
            const trMesh = getDCExtTrailerMesh(ops, u.aiTrId);
            if (trMesh) {
                const kpLx = u.lx - HITCH_OFFSET * Math.cos(u.localHead);
                const kpLz = u.lz - HITCH_OFFSET * Math.sin(u.localHead);
                const rel = wrapAngle(u.localHead - u.aiTrailerHead);
                u.aiTrailerHead = wrapAngle(u.aiTrailerHead + rel * Math.min(1, dt * 2.1));
                const trCyl = dcLocalToCyl(dc, kpLx, kpLz, u.aiTrailerHead);
                trMesh.visible = true;
                positionOnCylinder(trMesh, trCyl.th, trCyl.z, bH + 0.26, trCyl.head);
            }
        }
    };

    if (u.aiState === 'IDLE') {
        u.aiTimer -= dt;
        if (u.aiTimer <= 0) {
            u.aiTimer = 1.6;
            const open = getOpenYardMoves(ops);
            const reserveForPlayer = yardDog.active && !yardDog.order && open.length <= 1;
            if (open.length && !reserveForPlayer) {
                const tr = open[0];
                const ep = getMoveEndpoints(dc, ops, tr);
                if (ep && claimYardMove(ops, tr.id, u.id)) {
                    u.aiTrId = tr.id;
                    u.aiMove = ep;
                    u.aiTrailerHead = ep.pickupHead;
                    const hookLx = ep.pickupLx + HITCH_OFFSET * Math.cos(ep.pickupHead);
                    const hookLz = ep.pickupLz + HITCH_OFFSET * Math.sin(ep.pickupHead);
                    u.aiWaypoints = buildYardWaypoints(u.lx, u.lz, hookLx, hookLz);
                    u.aiWpIdx = 0;
                    u.aiState = 'TO_PICKUP';
                    u.statusText = `En route to ${tr.id} (${ep.fromCode})`;
                }
            }
        }
        syncNpcMesh(false);
        return;
    }

    if (u.aiState === 'TO_PICKUP') {
        if (advanceAlongWaypoints(driveSpeed)) {
            u.localHead = u.aiMove.pickupHead;
            u.aiTimer = 1.4;
            u.aiState = 'HITCHING';
            u.statusText = `Hooking ${u.aiTrId} at ${u.aiMove.fromCode}`;
        }
        syncNpcMesh(false);
        return;
    }

    if (u.aiState === 'HITCHING') {
        u.aiTimer -= dt;
        if (u.aiTimer <= 0) {
            pickupYardTrailer(ops, u.aiTrId);
            u.aiTrailerHead = u.aiMove.pickupHead;
            const dropLx = u.aiMove.dropLx + HITCH_OFFSET * Math.cos(u.aiMove.dropHead);
            const dropLz = u.aiMove.dropLz + HITCH_OFFSET * Math.sin(u.aiMove.dropHead);
            u.aiWaypoints = buildYardWaypoints(u.lx, u.lz, dropLx, dropLz);
            u.aiWpIdx = 0;
            u.aiState = 'TO_DROP';
            u.statusText = `Hauling ${u.aiTrId} -> ${u.aiMove.toCode}`;
        }
        syncNpcMesh(false);
        return;
    }

    if (u.aiState === 'TO_DROP') {
        if (advanceAlongWaypoints(driveSpeed * 0.84)) {
            u.localHead = u.aiMove.dropHead;
            u.aiTrailerHead = u.aiMove.dropHead;
            u.aiTimer = 1.5;
            u.aiState = 'UNHITCHING';
            u.statusText = `Spotting ${u.aiTrId} into ${u.aiMove.toCode}`;
        }
        syncNpcMesh(true);
        return;
    }

    if (u.aiState === 'UNHITCHING') {
        u.aiTimer -= dt;
        if (u.aiTimer <= 0) {
            finishYardMove(ops, u.aiTrId, 0, u.aiMove.targetStallIdx);
            u.aiTrId = null;
            u.aiMove = null;
            u.aiWaypoints = buildYardWaypoints(u.lx, u.lz, u.homeLx, u.homeLz);
            u.aiWpIdx = 0;
            u.aiState = 'RETURN_HOME';
            u.statusText = 'Returning to Yard Dog Apron';
        }
        syncNpcMesh(u.aiState === 'UNHITCHING');
        return;
    }

    if (u.aiState === 'RETURN_HOME') {
        if (advanceAlongWaypoints(driveSpeed)) {
            u.localHead = Math.PI * 0.5;
            u.aiState = 'IDLE';
            u.aiTimer = 2.0;
            u.statusText = 'Standby on Apron';
        }
        syncNpcMesh(false);
    }
}