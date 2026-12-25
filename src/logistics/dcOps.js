/**
 * Distribution Center Operations, Live BOL Paperwork Simulation & Yard Management Engine (YMS)
 *
 * Core simulation module (3D meshes live in `./dcMeshes.js`, Console UI lives in `./dcConsoleUI.js`):
 *  - 16 Numbered Trailer Parking Stalls (Y-01 .. Y-16)
 *  - 6 Active Numbered Dock Doors (D-01..D-03 Inbound Receiving, D-04..D-06 Outbound Shipping)
 *  - Logistics Clerk NPC processing real-time Bills of Lading (BOL #), Seal Audits, Weight &
 *    Cold-Chain Temp verification, Dock Assignments, and Final Release Stamps
 *  - Live 3D Synchronization for yard trailers, docked open trailers, dock doors & pallets
 */

import { CONFIG, CROPS, TRAILER_COLORS } from '../config.js';
import { built, timeState, economy, activeCylGroup } from '../state.js';
import { facToWorld, mulberry } from '../math.js';
import { positionOnCylinder } from '../world/assets.js';
import { createTrailerMesh } from '../vehicles/semiMeshes.js';
import { showToast, updateEconomyHud } from '../ui/hud.js';
import {
    createFreightPalletMesh,
    createYardDogMesh,
    createOpenDockedTrailerShell,
    getTrailerPalletSlot
} from './dcMeshes.js';
import {
    openDCConsolePanel,
    closeDCConsoleIfOpen,
    initDCConsoleClickables
} from './dcConsoleUI.js';

export { createFreightPalletMesh, createYardDogMesh };

const OUTBOUND_FREIGHT = [
    { name: 'Chilled Produce Pallets', weight: 16.4, tempC: 2.2, color: '#22c55e' },
    { name: 'Fresh Bakery & Dairy', weight: 14.8, tempC: 3.1, color: '#f59e0b' },
    { name: 'Organic Market Crates', weight: 17.2, tempC: 2.8, color: '#0ea5e9' },
    { name: 'Habitat Pantry Stock', weight: 18.6, tempC: 16.0, color: '#b45309' }
];

const INBOUND_COLORS = ['#65a30d', '#ca8a04', '#dc2626', '#16a34a'];

// Per-DC live operations state (persists even while a DC streams out and back in!)
const dcOpsMap = new Map();
let yardDogStatusProvider = null;

export function setYardDogStatusProvider(fn) {
    yardDogStatusProvider = fn;
}

function formatClockTime() {
    const hh = Math.floor(timeState.tod);
    const mm = Math.floor((timeState.tod - hh) * 60);
    return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
}

function pushLog(ops, role, msg) {
    ops.logs.unshift(`[${formatClockTime()}] [${role}] ${msg}`);
    if (ops.logs.length > 24) ops.logs.length = 24;
}

/**
 * Initialize or retrieve the persistent Operations & Paperwork state for Distribution Center `dc`.
 */
export function getDCOps(dc) {
    if (!dc) return null;
    let ops = dcOpsMap.get(dc.id);
    if (ops) return ops;

    const rnd = mulberry(Math.abs(Math.round(dc.s * 31 + dc.z * 17)) + dc.v * 97 + 13);
    const V = activeCylGroup()?.userData?.valleys?.[dc.v] || null;
    const farmPool = (V && V.farms && V.farms.length) ? V.farms.map(f => f.name) : ['Sunridge Agri-Farm #1', 'Horizon Hydro-Farms #2'];
    const mktPool = (V && V.cs && V.cs.length)
        ? V.cs.filter(c => c.mkt).map(c => c.mkt.name)
        : ['FreshOrbit Market #1', 'Solstice Grocers #2'];

    const stalls = (dc.yardStalls || []).map((st, idx) => ({
        idx,
        code: st.code,
        s: st.s,
        z: st.z,
        head: st.head,
        trailerId: null,
        semiSlotIdx: st.semiSlotIdx != null ? st.semiSlotIdx : -1
    }));

    const docks = (dc.docks || []).map((dk, idx) => ({
        idx,
        code: dk.code,
        kind: dk.kind, // 'INBOUND' | 'OUTBOUND'
        lx: dk.lx,
        s: dk.s,
        z: dk.z,
        head: dk.head,
        trailerId: null,
        doorOpen: false,
        doorAnim: 0,
        status: 'OPEN', // 'OPEN' | 'ASSIGNED' | 'LOCKED_WORK' | 'READY_PULL'
        // Interior mesh references attached when warehouse interior streams in
        doorMesh: null,
        inBeaconMat: null,
        outBeaconMat: null,
        openShell: null,
        palletVisuals: []
    }));

    ops = {
        dc,
        rnd,
        bolSeq: 4100 + dc.v * 200,
        sealSeq: 72100 + dc.v * 400,
        trailerSeq: 100,
        stalls,
        docks,
        trailers: [],
        logs: [],
        clerk: {
            activeTrailerId: null,
            phase: 'IDLE',      // 'IDLE' | 'AUDIT_INBOUND' | 'SIGN_OUTBOUND'
            stepLabel: 'Monitoring gate & dock telemetry',
            progress: 0,
            completedBols: 0
        },
        // Visual hooks populated when DC exterior / interior stream in
        extGroup: null,
        extTrailerMeshes: new Map(),
        extDockBeacons: [],
        intGroup: null,
        intClerkObj: null,
        intTerminalHit: null,
        intOriginS: 0,
        intOriginZ: 0,
        intRot: dc.head,
        intBaseH: (dc.baseH || 3.0) + 1.22,
        yardSimTimer: 0,
        dynamicBoxes: []
    };

    const makeManifest = (direction) => {
        ops.bolSeq++;
        ops.sealSeq += 3 + Math.floor(rnd() * 19);
        const isIn = direction === 'INBOUND';
        const cropIdx = Math.floor(rnd() * CROPS.length);
        const outIdx = Math.floor(rnd() * OUTBOUND_FREIGHT.length);
        const item = isIn
            ? {
                name: CROPS[cropIdx].name,
                weight: +(14.2 + rnd() * 6.2).toFixed(1),
                tempC: +(3.5 + rnd() * 4.5).toFixed(1),
                color: INBOUND_COLORS[cropIdx % INBOUND_COLORS.length]
            }
            : OUTBOUND_FREIGHT[outIdx];
        const partner = isIn
            ? farmPool[Math.floor(rnd() * farmPool.length)]
            : mktPool[Math.floor(rnd() * mktPool.length)];
        const palletTarget = 3 + Math.floor(rnd() * 3); // 3..5 pallets per trailer

        return {
            bolNumber: `BOL-${dc.cyl}${dc.v + 1}-${ops.bolSeq}`,
            sealNumber: `SL-${ops.sealSeq}`,
            sealVerified: false,
            signedOff: false,
            partner,
            cargoName: item.name,
            cargoColor: item.color,
            weightTons: item.weight,
            tempC: item.tempC,
            palletTarget,
            palletsDone: 0
        };
    };

    ops.createManifest = makeManifest;

    // Seed 12 live trailers across the DC so it immediately feels busy & authentic:
    //  - 2 Inbound trailers actively docked & open at D-01, D-02 (ready for inspection / Drop 2 forklift unload!)
    //  - 1 Outbound trailer actively docked & open at D-04 (ready for Drop 2 forklift loading!)
    //  - 9 Trailers parked in Yard Stalls (skipping semi-occupied stalls 0..3 so zero overlap!)
    const addTrailer = (direction, state, dockIdx = -1, stallIdx = -1) => {
        ops.trailerSeq++;
        const id = `T-${ops.trailerSeq}`;
        const manifest = makeManifest(direction);
        if (state === 'DOCK_WORKING') {
            manifest.sealVerified = true;
        }
        const tr = {
            id,
            color: TRAILER_COLORS[ops.trailerSeq % TRAILER_COLORS.length],
            direction,
            state,
            dockIdx,
            stallIdx,
            manifest,
            paperworkProgress: state === 'DOCK_WORKING' ? 100 : 0,
            yardWaitTimer: 0,
            claimedBy: null,
            inTransit: false
        };
        ops.trailers.push(tr);
        if (dockIdx >= 0 && ops.docks[dockIdx]) {
            ops.docks[dockIdx].trailerId = id;
            ops.docks[dockIdx].doorOpen = state === 'DOCK_WORKING';
            ops.docks[dockIdx].doorAnim = state === 'DOCK_WORKING' ? 1 : 0;
            ops.docks[dockIdx].status = state === 'DOCK_WORKING' ? 'LOCKED_WORK' : 'ASSIGNED';
        }
        if (stallIdx >= 0 && ops.stalls[stallIdx]) {
            ops.stalls[stallIdx].trailerId = id;
        }
        return tr;
    };

    // Active docked trailers (D-01, D-02 inbound receiving; D-04 outbound shipping)
    if (ops.docks.length >= 4) {
        addTrailer('INBOUND', 'DOCK_WORKING', 0, -1);
        addTrailer('INBOUND', 'DOCK_WORKING', 1, -1);
        addTrailer('OUTBOUND', 'DOCK_WORKING', 3, -1);
    }

    // Yard trailers parked cleanly in stalls Y-05 .. Y-13 (stalls Y-01..Y-04 belong to dc.yardSlots for Semi mode!)
    const seedStallSpecs = [
        [4, 'INBOUND', 'YARD_INBOUND'],
        [5, 'OUTBOUND', 'YARD_INBOUND'],
        [6, 'INBOUND', 'YARD_INBOUND'],
        [7, 'OUTBOUND', 'YARD_INBOUND'],
        [8, 'INBOUND', 'YARD_READY'],
        [9, 'OUTBOUND', 'YARD_READY'],
        [10, 'INBOUND', 'YARD_INBOUND'],
        [11, 'OUTBOUND', 'YARD_READY'],
        [12, 'INBOUND', 'YARD_READY']
    ];
    for (let i = 0; i < seedStallSpecs.length; i++) {
        const [stIdx, dir, stState] = seedStallSpecs[i];
        if (ops.stalls[stIdx]) addTrailer(dir, stState, -1, stIdx);
    }

    pushLog(ops, 'CLERK', 'Shift started — 6 dock bays & 16-stall trailer yard online.');
    pushLog(ops, 'CLERK', 'D-01, D-02 (Inbound) & D-04 (Outbound) verified & cleared for dock work.');

    dcOpsMap.set(dc.id, ops);
    return ops;
}

/**
 * Rebuild dynamic 3D collision boxes for all currently docked / yard-parked OPS trailers
 * plus closed warehouse dock doors so players never clip through trailers or closed doors!
 */
function rebuildDynamicColliders(ops) {
    const dc = ops.dc;
    const boxes = [];
    const bH = dc.baseH || 3.0;
    const yDock = bH + 1.22;

    const pushDyn = (s, z, hw, hd, baseH, topH, head) => {
        boxes.push(s, z, hw, hd, baseH, topH, Math.cos(head), Math.sin(head));
    };

    // 1. Yard-parked OPS trailers (solid exterior trailer obstacle)
    for (let i = 0; i < ops.trailers.length; i++) {
        const tr = ops.trailers[i];
        if (tr.inTransit) continue;
        if (tr.stallIdx >= 0 && ops.stalls[tr.stallIdx]) {
            const st = ops.stalls[tr.stallIdx];
            const cs = Math.cos(st.head);
            const sn = Math.sin(st.head);
            // Trailer body center is -6.8 m behind kingpin along local +X
            const cx = st.s - 6.8 * cs;
            const cz = st.z - 6.8 * sn;
            pushDyn(cx, cz, 8.05, 1.32, bH, bH + 4.1, st.head);
        }
    }

    // 2. Docked trailers & closed/open dock door colliders
    for (let dIdx = 0; dIdx < ops.docks.length; dIdx++) {
        const dk = ops.docks[dIdx];
        const tr = dk.trailerId ? ops.trailers.find(t => t.id === dk.trailerId) : null;
        const headOut = dk.head; // dc.head - PI/2 (points out into yard along DC -Z)
        const cs = Math.cos(headOut);
        const sn = Math.sin(headOut);

        if (tr && !tr.inTransit && dk.doorOpen) {
            // Walkable / Forklift-drivable OPEN docked trailer floor, side walls, nose wall & roof!
            // Rear doors sit at (dk.s, dk.z); trailer stretches 15.8 m along headOut into the yard.
            const midS = dk.s + 7.9 * cs;
            const midZ = dk.z + 7.9 * sn;
            const nx = -sn;
            const nz = cs;
            // Solid floor slab at exact dock height (yDock)
            pushDyn(midS, midZ, 8.0, 1.32, yDock - 0.30, yDock, headOut);
            // Left & right side walls
            pushDyn(midS - nx * 1.30, midZ - nz * 1.30, 7.9, 0.10, yDock, yDock + 2.75, headOut);
            pushDyn(midS + nx * 1.30, midZ + nz * 1.30, 7.9, 0.10, yDock, yDock + 2.75, headOut);
            // Front nose wall at 15.8 m
            pushDyn(dk.s + 15.8 * cs, dk.z + 15.8 * sn, 0.14, 1.36, yDock, yDock + 2.75, headOut);
            // Trailer roof (occludes rain & limits ceiling!)
            pushDyn(midS, midZ, 8.0, 1.36, yDock + 2.68, yDock + 2.86, headOut);
        } else {
            // Closed steel roll-up dock door blocks warehouse exit at dock wall
            const doorW = facToWorld(dc, dk.lx, 24.18);
            pushDyn(doorW[0], doorW[1], 1.75, 0.22, yDock, yDock + 3.85, dc.head);
            // If a closed trailer is parked at the dock waiting for paperwork/pull, make its hull solid outside
            if (tr && !tr.inTransit) {
                const midS = dk.s + 8.0 * cs;
                const midZ = dk.z + 8.0 * sn;
                pushDyn(midS, midZ, 8.05, 1.32, bH, bH + 4.1, headOut);
            }
        }
    }

    dc.dynamicBoxes = new Float32Array(boxes);
}

/**
 * Sync 3D trailer meshes, dock beacon lights, open drive-in trailer interiors & cargo pallets
 * whenever the DC exterior or interior is currently streamed.
 */
function syncDCOpsVisuals(ops) {
    const dc = ops.dc;
    const bH = dc.baseH || 3.0;

    // 1. Exterior Yard & Closed Docked Trailers (when DC exterior is streamed)
    if (ops.extGroup) {
        const seen = new Set();
        for (let i = 0; i < ops.trailers.length; i++) {
            const tr = ops.trailers[i];
            seen.add(tr.id);
            let mesh = ops.extTrailerMeshes.get(tr.id);
            if (!mesh) {
                mesh = createTrailerMesh(tr.color);
                ops.extGroup.add(mesh);
                ops.extTrailerMeshes.set(tr.id, mesh);
            }

            if (tr.inTransit) {
                mesh.visible = true;
                continue;
            }

            if (tr.stallIdx >= 0 && ops.stalls[tr.stallIdx]) {
                const st = ops.stalls[tr.stallIdx];
                mesh.visible = true;
                positionOnCylinder(mesh, dc.thv + st.s / CONFIG.RADIUS, st.z, bH + 0.20, st.head);
            } else if (tr.dockIdx >= 0 && ops.docks[tr.dockIdx]) {
                const dk = ops.docks[tr.dockIdx];
                // Hide closed exterior trailer while the warehouse interior is showing its open drive-in shell
                const useOpenShell = Boolean(ops.intGroup && dk.doorOpen && dk.openShell);
                mesh.visible = !useOpenShell;
                if (!useOpenShell) {
                    // Place kingpin 14.8 m out from dock door so rear doors kiss the concrete dock bumpers!
                    const kpS = dk.s + 14.8 * Math.cos(dk.head);
                    const kpZ = dk.z + 14.8 * Math.sin(dk.head);
                    positionOnCylinder(mesh, dc.thv + kpS / CONFIG.RADIUS, kpZ, bH + 0.20, dk.head);
                }
            } else {
                mesh.visible = false;
            }
        }
        for (const [id, mesh] of ops.extTrailerMeshes.entries()) {
            if (!seen.has(id)) {
                if (mesh.parent) mesh.parent.remove(mesh);
                ops.extTrailerMeshes.delete(id);
            }
        }
    }

    // 2. Dock Status Beacons (RED = locked/active work, AMBER = assigned/paperwork, GREEN = open/ready pull)
    const statusHex = (st) =>
        st === 'LOCKED_WORK' ? 0xef4444 : st === 'ASSIGNED' ? 0xf59e0b : 0x22c55e;

    for (let dIdx = 0; dIdx < ops.docks.length; dIdx++) {
        const dk = ops.docks[dIdx];
        const colHex = statusHex(dk.status);
        if (ops.extDockBeacons[dIdx]) ops.extDockBeacons[dIdx].color.setHex(colHex);
        if (dk.inBeaconMat) dk.inBeaconMat.color.setHex(colHex);

        // Sync open drive-in trailer shell & live 3D pallets inside when warehouse interior is loaded
        if (dk.openShell) {
            const tr = dk.trailerId ? ops.trailers.find(t => t.id === dk.trailerId) : null;
            const showOpen = Boolean(tr && dk.doorOpen);
            dk.openShell.visible = showOpen;
            if (showOpen && tr) {
                const pg = dk.openShell.userData.palletGroup;
                const totalTarget = tr.manifest.palletTarget;
                const remaining = tr.direction === 'INBOUND'
                    ? Math.max(0, totalTarget - tr.manifest.palletsDone)
                    : Math.min(totalTarget, tr.manifest.palletsDone);
                if (
                    pg.userData.lastCount !== remaining ||
                    pg.userData.lastTarget !== totalTarget ||
                    pg.userData.lastCol !== tr.manifest.cargoColor
                ) {
                    while (pg.children.length) pg.remove(pg.children[0]);
                    for (let p = 0; p < remaining; p++) {
                        const pm = createFreightPalletMesh(tr.manifest.cargoColor);
                        const slot = getTrailerPalletSlot(p, totalTarget);
                        pm.position.set(slot.side, 0, slot.alongZ);
                        pg.add(pm);
                    }
                    pg.userData.lastCount = remaining;
                    pg.userData.lastTarget = totalTarget;
                    pg.userData.lastCol = tr.manifest.cargoColor;
                }
            }
        }
    }

    rebuildDynamicColliders(ops);
}

/**
 * Called by `buildDC()` when a Distribution Center streams in.
 */
export function attachDCExteriorOps(dc, extGroup, extDockBeacons = []) {
    const ops = getDCOps(dc);
    ops.extGroup = extGroup;
    ops.extDockBeacons = extDockBeacons;
    ops.extTrailerMeshes.clear();
    syncDCOpsVisuals(ops);
    return ops;
}

/**
 * Called by `disposeDC()` when a Distribution Center streams out.
 */
export function detachDCExteriorOps(dc) {
    const ops = dcOpsMap.get(dc.id);
    if (!ops) return;
    ops.extGroup = null;
    ops.extDockBeacons = [];
    ops.extTrailerMeshes.clear();
    dc.dynamicBoxes = null;
}

/**
 * Called by `buildDCWarehouseInterior()` when the walk-in DC warehouse interior streams in.
 */
export function attachDCInteriorOps(dc, intGroup, { dockHandles, clerkObj, terminalHit }) {
    const ops = getDCOps(dc);
    ops.intGroup = intGroup;
    ops.intClerkObj = clerkObj || null;
    ops.intTerminalHit = terminalHit || null;

    for (let i = 0; i < ops.docks.length; i++) {
        const dk = ops.docks[i];
        const handle = dockHandles[i];
        if (!handle) continue;
        dk.doorMesh = handle.doorMesh;
        dk.inBeaconMat = handle.beaconMat;
        dk.doorAnim = dk.doorOpen ? 1 : 0;
        if (dk.doorMesh) {
            dk.doorMesh.position.y = handle.closedY + dk.doorAnim * 1.72;
            dk.doorMesh.scale.y = Math.max(0.08, 1 - dk.doorAnim * 0.90);
        }

        // Attach open-back walkable/drivable 53-ft trailer shell right outside this dock opening!
        const tr = dk.trailerId ? ops.trailers.find(t => t.id === dk.trailerId) : null;
        const shell = createOpenDockedTrailerShell(tr ? tr.color : '#f1f5f9');
        // Warehouse canonical +uz maps to local -Z (facing = -1); rotate Y by PI so shell +Z extends along local -Z!
        shell.position.set(handle.localX, handle.dockY, handle.localZ - 0.16);
        shell.rotation.y = Math.PI;
        shell.visible = false;
        intGroup.add(shell);
        dk.openShell = shell;
    }

    syncDCOpsVisuals(ops);
}

/**
 * Called when the DC warehouse interior unloads.
 */
export function detachDCInteriorOps(dc) {
    if (!dc) return;
    const ops = dcOpsMap.get(dc.id);
    if (!ops) return;
    ops.intGroup = null;
    ops.intClerkObj = null;
    ops.intTerminalHit = null;
    for (let i = 0; i < ops.docks.length; i++) {
        ops.docks[i].doorMesh = null;
        ops.docks[i].inBeaconMat = null;
        ops.docks[i].openShell = null;
    }
    closeDCConsoleIfOpen(dc.id);
    syncDCOpsVisuals(ops);
}

/**
 * Advance one pallet on an active docked trailer (used by Drop 2 Forklift & test button in Console).
 */
export function advanceDockPallet(ops, dockIdx, rewardAero = 0) {
    const dk = ops.docks[dockIdx];
    if (!dk || !dk.trailerId) return false;
    const tr = ops.trailers.find(t => t.id === dk.trailerId);
    if (!tr || tr.state !== 'DOCK_WORKING') return false;

    tr.manifest.palletsDone = Math.min(tr.manifest.palletTarget, tr.manifest.palletsDone + 1);
    if (rewardAero > 0) {
        economy.aero += rewardAero;
        updateEconomyHud();
    }

    const actionWord = tr.direction === 'INBOUND' ? 'Unloaded' : 'Loaded';
    pushLog(ops, 'DOCK', `${dk.code} ${tr.id}: ${actionWord} pallet ${tr.manifest.palletsDone}/${tr.manifest.palletTarget}.`);

    if (tr.manifest.palletsDone >= tr.manifest.palletTarget) {
        tr.state = 'PAPERWORK_OUT';
        tr.paperworkProgress = 0;
        dk.doorOpen = false;
        dk.status = 'ASSIGNED';
        pushLog(ops, 'CLERK', `${tr.id} (${tr.manifest.bolNumber}) cargo complete — queued for BOL sign-off.`);
        showToast(`${dk.code} complete! Clerk finalizing ${tr.manifest.bolNumber}...`);
    }

    syncDCOpsVisuals(ops);
    return true;
}

/**
 * Return all trailers currently awaiting a Yard Dog move (unclaimed `AWAIT_SPOT` or `AWAIT_PULL`).
 */
export function getOpenYardMoves(ops) {
    if (!ops) return [];
    return ops.trailers.filter(
        t => (t.state === 'AWAIT_SPOT' || t.state === 'AWAIT_PULL') && !t.claimedBy && !t.inTransit
    );
}

export function claimYardMove(ops, trId, claimant) {
    const tr = ops && ops.trailers.find(t => t.id === trId);
    if (!tr || tr.claimedBy || tr.inTransit) return false;
    tr.claimedBy = claimant;
    return true;
}

export function releaseYardMove(ops, trId, claimant) {
    const tr = ops && ops.trailers.find(t => t.id === trId);
    if (!tr || tr.claimedBy !== claimant || tr.inTransit) return false;
    tr.claimedBy = null;
    return true;
}

export function getDCExtTrailerMesh(ops, trId) {
    return ops && ops.extTrailerMeshes ? ops.extTrailerMeshes.get(trId) || null : null;
}

/**
 * Mark a trailer as physically hitched & in transit behind an NPC or Player Yard Dog.
 */
export function pickupYardTrailer(ops, trId) {
    const tr = ops && ops.trailers.find(t => t.id === trId);
    if (!tr) return false;
    tr.inTransit = true;
    if (tr.state === 'AWAIT_SPOT' && tr.stallIdx >= 0 && ops.stalls[tr.stallIdx]) {
        ops.stalls[tr.stallIdx].trailerId = null;
    } else if (tr.state === 'AWAIT_PULL' && tr.dockIdx >= 0 && ops.docks[tr.dockIdx]) {
        ops.docks[tr.dockIdx].doorOpen = false;
    }
    syncDCOpsVisuals(ops);
    return true;
}

/**
 * Complete a physical Yard Dog shunt move (Spot into Dock OR Pull into Yard Stall) and optionally pay Aero.
 */
export function finishYardMove(ops, trId, rewardAero = 0, targetStallIdx = -1) {
    const tr = ops && ops.trailers.find(t => t.id === trId);
    if (!tr) return false;

    const actor = tr.claimedBy === 'PLAYER' ? 'YARD DOG (YOU)' : 'YARD DOG NPC';
    tr.inTransit = false;
    tr.claimedBy = null;

    if (tr.state === 'AWAIT_SPOT') {
        if (tr.stallIdx >= 0 && ops.stalls[tr.stallIdx]) {
            ops.stalls[tr.stallIdx].trailerId = null;
        }
        tr.stallIdx = -1;
        tr.state = 'DOCK_WORKING';
        const dk = ops.docks[tr.dockIdx];
        if (dk) {
            dk.doorOpen = true;
            dk.status = 'LOCKED_WORK';
            pushLog(ops, actor, `Spotted ${tr.id} at ${dk.code} — dock locked & roll-up door opened.`);
        }
    } else if (tr.state === 'AWAIT_PULL') {
        const dk = ops.docks[tr.dockIdx];
        if (dk) {
            dk.trailerId = null;
            dk.doorOpen = false;
            dk.status = 'OPEN';
        }
        tr.dockIdx = -1;
        let freeStall = targetStallIdx >= 4 && ops.stalls[targetStallIdx] && !ops.stalls[targetStallIdx].trailerId
            ? ops.stalls[targetStallIdx]
            : ops.stalls.find(s => s.idx >= 4 && !s.trailerId);
        if (freeStall) {
            freeStall.trailerId = tr.id;
            tr.stallIdx = freeStall.idx;
        }
        tr.state = 'YARD_READY';
        tr.yardWaitTimer = 14.0;
        pushLog(ops, actor, `Pulled ${tr.id} to ${freeStall ? freeStall.code : 'Yard'} — dock clear.`);
    }

    if (rewardAero > 0) {
        economy.aero += rewardAero;
        economy.loadsCompleted++;
        updateEconomyHud();
    }

    syncDCOpsVisuals(ops);
    return true;
}

/**
 * Step the Logistics Clerk's authentic BOL paperwork & yard workflow simulation for one DC.
 */
function stepDCOps(ops, dt) {
    const ck = ops.clerk;
    let dirtyVisuals = false;

    // 1. Animate Roll-Up Dock Doors smoothly
    for (let i = 0; i < ops.docks.length; i++) {
        const dk = ops.docks[i];
        const target = dk.doorOpen ? 1 : 0;
        if (dk.doorAnim !== target) {
            dk.doorAnim += (target - dk.doorAnim) * Math.min(1, dt * 3.2);
            if (Math.abs(target - dk.doorAnim) < 0.005) dk.doorAnim = target;
            if (dk.doorMesh) {
                const baseClosedY = dk.doorMesh.userData.closedY || 3.12;
                dk.doorMesh.position.y = baseClosedY + dk.doorAnim * 1.72;
                dk.doorMesh.scale.y = Math.max(0.08, 1 - dk.doorAnim * 0.90);
            }
        }
    }

    // 2. Subtle animated motion on the Shipping & Receiving Paperwork Clerk NPC
    if (ops.intClerkObj) {
        const tNow = performance.now() * 0.001;
        const busy = ck.phase !== 'IDLE';
        const head = ops.intClerkObj.userData.head;
        const armL = ops.intClerkObj.userData.armL;
        const armR = ops.intClerkObj.userData.armR;
        if (head) {
            head.rotation.y = Math.sin(tNow * (busy ? 1.8 : 0.6)) * (busy ? 0.24 : 0.14);
            head.rotation.x = busy ? 0.12 + Math.sin(tNow * 3.2) * 0.04 : 0.04;
        }
        if (armL && armR) {
            armL.rotation.x = -0.75 + Math.sin(tNow * (busy ? 7.5 : 1.4)) * (busy ? 0.09 : 0.02);
            armR.rotation.x = -0.75 + Math.cos(tNow * (busy ? 6.8 : 1.2)) * (busy ? 0.09 : 0.02);
        }
    }

    // 3. Logistics Clerk Paperwork State Machine (authentic BOL audit -> seal check -> dock release!)
    if (!ck.activeTrailerId) {
        // Priority A: Outbound BOL Sign-Off for any completed docked trailer
        const readyOut = ops.trailers.find(t => t.state === 'PAPERWORK_OUT');
        if (readyOut) {
            ck.activeTrailerId = readyOut.id;
            ck.phase = 'SIGN_OUTBOUND';
            ck.progress = 0;
            ck.stepLabel = `Auditing pallet count on ${readyOut.manifest.bolNumber}`;
            pushLog(ops, 'CLERK', `Signing off ${readyOut.manifest.bolNumber} (${readyOut.id})...`);
        } else {
            // Priority B: Check-in a waiting yard trailer if a matching dock door is free
            const freeInDock = ops.docks.find(d => d.kind === 'INBOUND' && !d.trailerId);
            const freeOutDock = ops.docks.find(d => d.kind === 'OUTBOUND' && !d.trailerId);
            const nextIn = ops.trailers.find(
                t => t.state === 'YARD_INBOUND' &&
                ((t.direction === 'INBOUND' && freeInDock) || (t.direction === 'OUTBOUND' && freeOutDock))
            );
            if (nextIn) {
                nextIn.state = 'PAPERWORK_IN';
                ck.activeTrailerId = nextIn.id;
                ck.phase = 'AUDIT_INBOUND';
                ck.progress = 0;
                ck.stepLabel = `Verifying ${nextIn.manifest.bolNumber} & Seal ${nextIn.manifest.sealNumber}`;
                pushLog(ops, 'CLERK', `Checking in ${nextIn.id}: ${nextIn.manifest.bolNumber} (${nextIn.manifest.partner})`);
            } else {
                ck.phase = 'IDLE';
                ck.progress = 0;
                ck.stepLabel = 'All active manifests current — awaiting dock completion';
            }
        }
    } else {
        const tr = ops.trailers.find(t => t.id === ck.activeTrailerId);
        if (!tr) {
            ck.activeTrailerId = null;
            ck.phase = 'IDLE';
        } else {
            ck.progress = Math.min(100, ck.progress + dt * 16.5); // ~6 seconds realistic clerk paperwork cycle
            tr.paperworkProgress = ck.progress;

            if (ck.phase === 'AUDIT_INBOUND') {
                if (ck.progress < 35) {
                    ck.stepLabel = `Scanning ${tr.manifest.bolNumber} (${tr.manifest.weightTons}t)`;
                } else if (ck.progress < 72) {
                    ck.stepLabel = `Verifying Seal ${tr.manifest.sealNumber} & Temp ${tr.manifest.tempC}°C`;
                } else {
                    ck.stepLabel = `Assigning ${tr.direction === 'INBOUND' ? 'Receiving' : 'Shipping'} Dock Door`;
                }

                if (ck.progress >= 100) {
                    const freeDock = ops.docks.find(d => d.kind === tr.direction && !d.trailerId);
                    tr.manifest.sealVerified = true;
                    ck.completedBols++;
                    if (freeDock) {
                        freeDock.trailerId = tr.id;
                        freeDock.status = 'ASSIGNED';
                        tr.dockIdx = freeDock.idx;
                        tr.state = 'AWAIT_SPOT';
                        tr.claimedBy = null;
                        tr.inTransit = false;
                        tr.yardWaitTimer = ops.extGroup ? 65.0 : 5.0;
                        pushLog(ops, 'CLERK', `${tr.manifest.bolNumber} cleared — assigned ${freeDock.code}. YMS dispatched Yard Dog.`);
                        dirtyVisuals = true;
                    } else {
                        tr.state = 'YARD_INBOUND';
                    }
                    ck.activeTrailerId = null;
                    ck.phase = 'IDLE';
                }
            } else if (ck.phase === 'SIGN_OUTBOUND') {
                if (ck.progress < 50) {
                    ck.stepLabel = `Reconciling ${tr.manifest.palletsDone}/${tr.manifest.palletTarget} pallets on ${tr.manifest.bolNumber}`;
                } else {
                    ck.stepLabel = `Stamping BOL Release & unlocking ${ops.docks[tr.dockIdx]?.code || 'Dock'}`;
                }

                if (ck.progress >= 100) {
                    tr.manifest.signedOff = true;
                    ck.completedBols++;
                    tr.state = 'AWAIT_PULL';
                    tr.claimedBy = null;
                    tr.inTransit = false;
                    tr.yardWaitTimer = ops.extGroup ? 65.0 : 4.5;
                    if (tr.dockIdx >= 0 && ops.docks[tr.dockIdx]) {
                        ops.docks[tr.dockIdx].status = 'READY_PULL';
                    }
                    pushLog(ops, 'CLERK', `Signed ${tr.manifest.bolNumber}! ${ops.docks[tr.dockIdx]?.code} green light ON — Yard Dog pull requested.`);
                    ck.activeTrailerId = null;
                    ck.phase = 'IDLE';
                    dirtyVisuals = true;
                }
            }
        }
    }

    // 4. Live Yard Dog Handoff (NPC & Player Yard Dogs execute moves physically while DC is streamed;
    //    background fallback timer only fires if unclaimed or unstreamed)
    for (let i = 0; i < ops.trailers.length; i++) {
        const tr = ops.trailers[i];
        if ((tr.state === 'AWAIT_SPOT' || tr.state === 'AWAIT_PULL') && !tr.claimedBy && !tr.inTransit) {
            tr.yardWaitTimer -= dt;
            if (tr.yardWaitTimer <= 0) {
                finishYardMove(ops, tr.id, 0);
            }
        } else if (tr.state === 'YARD_READY') {
            tr.yardWaitTimer -= dt;
            if (tr.yardWaitTimer <= 0) {
                const nextDir = tr.direction === 'INBOUND' ? 'OUTBOUND' : 'INBOUND';
                tr.direction = nextDir;
                tr.manifest = ops.createManifest(nextDir);
                tr.state = 'YARD_INBOUND';
            }
        }
    }

    if (dirtyVisuals) {
        syncDCOpsVisuals(ops);
    }
}

/**
 * Per-frame global update called from `main.js` — steps all currently streamed Distribution Centers.
 */
export function updateDCOps(dt) {
    for (let i = 0; i < built.dcs.length; i++) {
        const dc = built.dcs[i];
        if (!dc.built) continue;
        const ops = getDCOps(dc);
        stepDCOps(ops, dt);
    }
}

/**
 * Open the interactive glassmorphic Shipping & Receiving Paperwork + Yard Management Console UI.
 */
export function openDCPaperworkUI(dc) {
    const ops = getDCOps(dc);
    if (!ops) return;
    openDCConsolePanel(dc, ops, {
        advanceDockPallet,
        getOpenYardMoves,
        getYardDogStatuses: yardDogStatusProvider
    });
}

export function initDCOpsClickables() {
    initDCConsoleClickables(() => dcOpsMap.values(), openDCPaperworkUI);
}

initDCOpsClickables();