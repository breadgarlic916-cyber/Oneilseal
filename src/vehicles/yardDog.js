/**
 * Distribution Center Electric Yard Dogs (Terminal Tractors):
 *  - 2 Autonomous NPC Yard Dogs per DC physically hauling 53-ft trailers between the
 *    16-stall Trailer Yard (Y-05..Y-16) and Docks (D-01..D-06) as the Clerk finishes BOLs
 *  - 1 Player-Drivable Electric Yard Dog (plus you can hop into any idle apron Yard Dog with [F])
 *    featuring tight 3.1 m wheelbase shunt steering, articulated 53-ft trailer backing,
 *    1st-person Offset Spotting Cab / 3rd-person Chase views ([T]), [H]/[E] hitch & clean
 *    pull-out uncoupling, pulsing 3D Yard Target Beacons, and live Yard Move Orders paying Aero!
 */

import * as THREE from 'three';
import { CONFIG, SPEED_MODES } from '../config.js';
import {
    player,
    keys,
    bike,
    truck,
    forklift,
    yardDog,
    uiState,
    activeCylGroup
} from '../state.js';
import { wrapAngle, groundAt, facToWorld } from '../math.js';
import { positionOnCylinder } from '../world/assets.js';
import { isBlocked3D, getSupportHeight } from '../world/collision.js';
import {
    getDCOps,
    createYardDogMesh,
    getOpenYardMoves,
    claimYardMove,
    releaseYardMove,
    pickupYardTrailer,
    finishYardMove,
    getDCExtTrailerMesh,
    setYardDogStatusProvider
} from '../logistics/dcOps.js';
import { dom, showToast } from '../ui/hud.js';

const YD_MAX_FWD = 13.5;   // ~30 mph brisk terminal shunt speed
const YD_MAX_REV = -6.8;
const YD_WHEELBASE = 3.15; // ultra-tight yard tractor wheelbase
const HITCH_OFFSET = 1.85; // 5th wheel sits 1.85 m behind tractor center
const TRAILER_AXLE_LEN = 12.6;
const UNCOUPLE_CLEAR_DIST = 4.9; // Pull tractor cleanly ahead of trailer nose on drop (zero overlap!)

// Per-DC live Yard Dog fleet (keyed by dc.id)
const dcYardFleet = new Map();
let ydHudEl = null;
let ydBeacon = null;
let ydBeaconParent = null;

/**
 * Convert DC local `(lx, lz)` & local heading to cylinder `(theta, z, worldHead)`.
 */
function dcLocalToCyl(dc, lx, lz, localHead = 0) {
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
function cylToDcLocal(dc, theta, z) {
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
function buildYardWaypoints(fromLx, fromLz, toLx, toLz) {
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

    // Pull straight out of current bay/stall into nearest lane
    pushPt(fromLx, startLane);

    // If changing between North Aisle (-56) and Dock Apron (-8), route cleanly via West Spine (lx = -36)
    if (startLane !== endLane) {
        pushPt(-36, startLane);
        pushPt(-36, endLane);
    }

    // Drive along destination lane to target column, then pull into target
    pushPt(toLx, endLane);
    pushPt(toLx, toLz);
    return pts;
}

/**
 * Compute DC-local pickup & dropoff coordinates for a trailer's active yard move (`AWAIT_SPOT` or `AWAIT_PULL`).
 */
function getMoveEndpoints(dc, ops, tr) {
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
            pickupHead: Math.PI * 0.5,  // stall trailers face +Z
            dropLx: dk.lx,
            dropLz: 9.2,                // docked kingpin sits at lz = +9.2 (rear doors flush at +24.0)
            dropHead: -Math.PI * 0.5,   // docked trailer noses face -Z into yard
            pay: 260
        };
    }

    if (tr.state === 'AWAIT_PULL') {
        const dk = ops.docks[tr.dockIdx];
        // Pick an open yard stall (skipping semi dispatch slots 0..3)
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
 * Create pulsing 3D Yard Target Beacon (amber pickup / cyan-emerald dropoff).
 */
function ensureYdBeacon() {
    if (!ydBeacon) {
        const g = new THREE.Group();
        const ringGeo = new THREE.RingGeometry(2.6, 3.4, 24);
        ringGeo.rotateX(-Math.PI / 2);
        const ringMat = new THREE.MeshBasicMaterial({
            color: 0xf59e0b,
            transparent: true,
            opacity: 0.85,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.y = 0.25;

        const beamGeo = new THREE.CylinderGeometry(0.45, 1.2, 16, 12, 1, true);
        beamGeo.translate(0, 8, 0);
        const beamMat = new THREE.MeshBasicMaterial({
            color: 0xf59e0b,
            transparent: true,
            opacity: 0.24,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const beam = new THREE.Mesh(beamGeo, beamMat);

        const dia = new THREE.Mesh(
            new THREE.OctahedronGeometry(1.1, 0),
            new THREE.MeshBasicMaterial({ color: 0xf59e0b })
        );
        dia.position.y = 9.5;

        g.add(ring, beam, dia);
        g.userData = { ringMat, beamMat, diaMat: dia.material, dia };
        ydBeacon = g;
    }

    const grp = activeCylGroup();
    if (ydBeaconParent !== grp) {
        if (ydBeacon.parent) ydBeacon.parent.remove(ydBeacon);
        grp.add(ydBeacon);
        ydBeaconParent = grp;
    }
    return ydBeacon;
}

/**
 * Create glassmorphic Player Yard Dog HUD (shown only while driving a Yard Dog).
 */
function ensureYdHud() {
    if (ydHudEl) return ydHudEl;
    ydHudEl = document.createElement('div');
    ydHudEl.id = 'yarddog-hud';
    ydHudEl.className =
        'fixed bottom-5 left-1/2 -translate-x-1/2 z-20 hidden w-[92vw] max-w-xl pointer-events-none';
    ydHudEl.innerHTML = `
        <div class="hud-panel rounded-2xl p-3 sm:p-4 border border-amber-400/40">
            <div class="flex items-center justify-between gap-2 mb-1.5">
                <div class="flex items-center gap-2 min-w-0">
                    <span class="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0 animate-pulse"></span>
                    <span id="yd-title" class="text-xs font-bold uppercase tracking-wider text-amber-300 truncate">Yard Dog Shunt Operations</span>
                </div>
                <span id="yd-pay" class="mono text-xs font-bold text-emerald-300 shrink-0">+0 Aero</span>
            </div>
            <div class="flex items-center justify-between gap-3 bg-slate-900/75 rounded-xl px-3 py-2 mb-2">
                <div class="min-w-0">
                    <div id="yd-step" class="text-xs sm:text-sm font-semibold text-white truncate">Monitoring YMS dispatch...</div>
                    <div id="yd-sub" class="text-[11px] text-slate-400 truncate">Waiting for Clerk BOL sign-off or dock assignment</div>
                </div>
                <div class="text-right mono shrink-0">
                    <div id="yd-dir" class="text-sm font-bold text-sky-300">—</div>
                    <div id="yd-hook" class="text-[10px] uppercase text-slate-300">Bobtail</div>
                </div>
            </div>
            <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] mono">
                <span class="text-slate-300">SPD: <b id="yd-spd" class="text-white">0 mph</b></span>
                <div class="text-[10px] text-slate-400">
                    <span class="text-amber-300">[H/E]</span> Hitch / Drop &bull;
                    <span class="text-amber-300">[T]</span> Cam &bull;
                    <span class="text-amber-300">[G]</span> Claim Order &bull;
                    <span class="text-amber-300">[F]</span> Exit
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(ydHudEl);
    return ydHudEl;
}

/**
 * Attach 3 live Electric Yard Dogs (2 Autonomous NPC + 1 Player-ready) to a streamed DC.
 */
export function attachDCYardDogs(dc, extGroup) {
    detachDCYardDogs(dc);

    const bH = dc.baseH || 3.0;
    const specs = [
        { code: 'YD-1', role: 'NPC', homeLx: -62, homeLz: -61.5, accent: '#f59e0b' },
        { code: 'YD-2', role: 'NPC', homeLx: -54, homeLz: -61.5, accent: '#0ea5e9' },
        { code: 'YD-3', role: 'PLAYER', homeLx: -46, homeLz: -61.5, accent: '#f59e0b' }
    ];

    const units = [];
    for (let i = 0; i < specs.length; i++) {
        const sp = specs[i];
        const mesh = createYardDogMesh(sp.accent);
        const startPos = dcLocalToCyl(dc, sp.homeLx, sp.homeLz, Math.PI * 0.5);
        positionOnCylinder(mesh, startPos.th, startPos.z, bH + 0.20, startPos.head);
        extGroup.add(mesh);

        units.push({
            id: `${dc.id}-${sp.code}`,
            code: sp.code,
            role: sp.role, // 'NPC' | 'PLAYER'
            homeLx: sp.homeLx,
            homeLz: sp.homeLz,
            lx: sp.homeLx,
            lz: sp.homeLz,
            localHead: Math.PI * 0.5,
            theta: startPos.th,
            z: startPos.z,
            elev: bH + 0.20,
            head: startPos.head,
            mesh,
            // NPC AI state
            aiState: 'IDLE', // 'IDLE' | 'TO_PICKUP' | 'HITCHING' | 'TO_DROP' | 'UNHITCHING' | 'RETURN_HOME'
            aiTimer: 0,
            aiTrId: null,
            aiMove: null,
            aiWaypoints: [],
            aiWpIdx: 0,
            aiTrailerHead: Math.PI * 0.5,
            statusText: sp.role === 'PLAYER' ? 'Available on Apron [F]' : 'Standby on Apron'
        });
    }

    dcYardFleet.set(dc.id, { dc, extGroup, units });
}

/**
 * Clean up Yard Dog meshes when a DC streams out.
 */
export function detachDCYardDogs(dc) {
    if (!dc) return;
    const entry = dcYardFleet.get(dc.id);
    if (!entry) return;
    for (let i = 0; i < entry.units.length; i++) {
        const u = entry.units[i];
        if (yardDog.active && yardDog.unit === u) {
            exitYardDogImmediate();
        }
        if (u.mesh && u.mesh.parent) u.mesh.parent.remove(u.mesh);
    }
    dcYardFleet.delete(dc.id);
}

/**
 * Find the nearest idle/parked Yard Dog within `maxDist` meters so the player can hop in with [F].
 */
export function findNearbyYardDog(maxDist = 5.0) {
    if (yardDog.active || forklift.active || truck.active || bike.on || uiState.ride || uiState.isExteriorView) {
        return null;
    }
    const pElev = groundAt(player.theta, player.z) + player.h;
    let best = null;
    let bestD = maxDist;

    for (const entry of dcYardFleet.values()) {
        if (entry.dc.cyl !== player.cylinder) continue;
        for (let i = 0; i < entry.units.length; i++) {
            const u = entry.units[i];
            if (u.role === 'NPC' && u.aiState !== 'IDLE') continue;
            const dS = wrapAngle(player.theta - u.theta) * CONFIG.RADIUS;
            const dZ = player.z - u.z;
            const dY = Math.abs(pElev - u.elev);
            const dist = Math.hypot(dS, dZ);
            if (dist < bestD && dY < 2.5) {
                bestD = dist;
                best = { entry, unit: u };
            }
        }
    }
    return best;
}

/**
 * Claim the next open YMS yard move order for the Player Yard Dog.
 */
export function claimNextPlayerYardOrder(skipTrId = null) {
    if (!yardDog.active || !yardDog.fleetEntry) return null;
    if (yardDog.trailer) {
        showToast('Drop your current trailer first ([H]/[E]) before claiming a new move');
        return yardDog.order;
    }

    const dc = yardDog.fleetEntry.dc;
    const ops = getDCOps(dc);
    if (!ops) return null;

    if (yardDog.order) {
        releaseYardMove(ops, yardDog.order.trId, 'PLAYER');
        yardDog.order = null;
    }

    const open = getOpenYardMoves(ops);
    if (!open.length) return null;

    const tr = open.find(t => t.id !== skipTrId) || open[0];
    const ep = getMoveEndpoints(dc, ops, tr);
    if (!ep) return null;

    if (!claimYardMove(ops, tr.id, 'PLAYER')) return null;

    const pk = dcLocalToCyl(dc, ep.pickupLx, ep.pickupLz, ep.pickupHead);
    const dp = dcLocalToCyl(dc, ep.dropLx, ep.dropLz, ep.dropHead);

    yardDog.order = {
        trId: tr.id,
        bolNumber: tr.manifest.bolNumber,
        cargoName: tr.manifest.cargoName,
        kind: ep.kind,
        fromCode: ep.fromCode,
        toCode: ep.toCode,
        targetStallIdx: ep.targetStallIdx != null ? ep.targetStallIdx : -1,
        pay: ep.pay,
        stage: 'PICKUP',
        pickup: {
            th: pk.th, z: pk.z, head: pk.head,
            label: `${ep.kind === 'SPOT' ? 'Spot' : 'Pull'} ${tr.id}: Hook at ${ep.fromCode}`,
            sub: `Back up to ${tr.id} (${tr.manifest.bolNumber}) & press [H] or [E] to hitch`
        },
        dropoff: {
            th: dp.th, z: dp.z, head: dp.head,
            label: ep.kind === 'SPOT'
                ? `Spot ${tr.id} into Dock ${ep.toCode}`
                : `Park ${tr.id} in Yard Stall ${ep.toCode}`,
            sub: ep.kind === 'SPOT'
                ? `Back trailer flush into ${ep.toCode} & press [H] or [E] to drop`
                : `Spot trailer inside ${ep.toCode} & press [H] or [E] to drop`
        }
    };

    if (yardDog.unit) {
        yardDog.unit.statusText = `PLAYER: ${ep.kind} ${tr.id} (${ep.fromCode} -> ${ep.toCode})`;
    }
    return yardDog.order;
}

function exitYardDogImmediate() {
    if (!yardDog.active) return;
    const entry = yardDog.fleetEntry;
    if (entry && yardDog.order) {
        const ops = getDCOps(entry.dc);
        if (ops && !yardDog.trailer) {
            releaseYardMove(ops, yardDog.order.trId, 'PLAYER');
        }
    }
    if (yardDog.mesh && yardDog.mesh.userData) {
        if (yardDog.mesh.userData.cabExterior) yardDog.mesh.userData.cabExterior.visible = true;
        if (yardDog.mesh.userData.cabInterior) yardDog.mesh.userData.cabInterior.visible = false;
    }
    if (yardDog.unit) {
        yardDog.unit.theta = yardDog.theta;
        yardDog.unit.z = yardDog.z;
        yardDog.unit.elev = yardDog.elev;
        yardDog.unit.head = yardDog.head;
        if (entry) {
            const loc = cylToDcLocal(entry.dc, yardDog.theta, yardDog.z);
            yardDog.unit.lx = loc.lx;
            yardDog.unit.lz = loc.lz;
            yardDog.unit.localHead = wrapAngle(yardDog.head - entry.dc.head);
        }
        yardDog.unit.statusText = yardDog.unit.role === 'PLAYER' ? 'Available on Apron [F]' : 'Standby on Apron';
    }
    yardDog.active = false;
    yardDog.speed = 0;
    yardDog.steer = 0;
    yardDog.order = null;
    if (ydHudEl) ydHudEl.classList.add('hidden');
    if (ydBeacon) ydBeacon.visible = false;
}

/**
 * Enter or exit an Electric Yard Dog ([F]). Returns true if handled.
 */
export function handleYardDogKey() {
    if (uiState.isExteriorView || uiState.ride || bike.on || truck.active || forklift.active) return false;

    if (yardDog.active) {
        if (Math.abs(yardDog.speed) > 1.8) {
            showToast('Come to a stop (Space) before exiting the Yard Dog');
            return true;
        }
        if (yardDog.trailer) {
            showToast('Unhitch your trailer ([H] or [E]) before exiting the Yard Dog');
            return true;
        }

        const exitS = -Math.sin(yardDog.head) * 2.1;
        const exitZ = Math.cos(yardDog.head) * 2.1;
        const exitTh = yardDog.theta + exitS / CONFIG.RADIUS;
        const exitWz = yardDog.z + exitZ;
        if (!isBlocked3D(exitTh, exitWz, yardDog.elev, 0.45, 1.75)) {
            player.theta = exitTh;
            player.z = exitWz;
        } else {
            player.theta = yardDog.theta;
            player.z = yardDog.z;
        }
        const gAt = groundAt(player.theta, player.z);
        player.h = Math.max(0, yardDog.elev - gAt);
        player.vh = 0;
        player.onGround = true;

        exitYardDogImmediate();
        dom.hudSpeed.textContent = SPEED_MODES[uiState.speedModeIndex].speed + ' m/s';
        showToast('Exited Electric Yard Dog');
        return true;
    }

    const hit = findNearbyYardDog(5.2);
    if (!hit) return false;

    const { entry, unit } = hit;
    yardDog.active = true;
    yardDog.fleetEntry = entry;
    yardDog.unit = unit;
    yardDog.mesh = unit.mesh;
    yardDog.theta = unit.theta;
    yardDog.z = unit.z;
    yardDog.elev = unit.elev;
    yardDog.head = unit.head;
    yardDog.speed = 0;
    yardDog.steer = 0;
    yardDog.camYaw = 0;
    yardDog.chasePitch = 0.28;
    yardDog.cabPitch = 0.0;
    yardDog.trailer = null;
    yardDog.order = null;
    unit.aiState = 'IDLE';
    unit.statusText = 'PLAYER Operating';

    ensureYdHud().classList.remove('hidden');
    applyYardDogCameraMode();
    const ord = claimNextPlayerYardOrder();
    showToast(
        ord
            ? `Yard Dog ${unit.code} active! ${ord.pickup.label} (+${ord.pay} Aero)`
            : `Yard Dog ${unit.code} active! Waiting for Clerk to dispatch next yard move...`
    );
    return true;
}

function applyYardDogCameraMode() {
    if (!yardDog.mesh || !yardDog.mesh.userData) return;
    const inCab = Boolean(yardDog.active && yardDog.cabView);
    if (yardDog.mesh.userData.cabExterior) yardDog.mesh.userData.cabExterior.visible = !inCab;
    if (yardDog.mesh.userData.cabInterior) yardDog.mesh.userData.cabInterior.visible = inCab;
    dom.reticle.style.display =
        uiState.isPointerLocked && !uiState.isExteriorView && inCab ? 'block' : 'none';
}

export function toggleYardDogCam() {
    if (!yardDog.active) return;
    yardDog.cabView = !yardDog.cabView;
    yardDog.camYaw = 0;
    applyYardDogCameraMode();
    showToast(yardDog.cabView ? 'Yard Dog Camera: Spotting Cab View' : 'Yard Dog Camera: 3rd-Person Chase View');
}

export function cycleYardDogOrder() {
    if (!yardDog.active) return false;
    const prevId = yardDog.order ? yardDog.order.trId : null;
    const next = claimNextPlayerYardOrder(prevId);
    if (next) showToast(`Claimed Yard Move: ${next.pickup.label} (+${next.pay} Aero)`);
    else showToast('No open yard moves right now — NPCs & Clerk are cycling trailers!');
    return true;
}

/**
 * Handle `[H]` or `[E]` while driving the Player Yard Dog: Hitch trailer or Spot/Drop trailer!
 * On drop-off, cleanly uncouples & pulls the Yard Dog forward out from under the trailer nose
 * onto the open apron/aisle so it never collides with or gets trapped inside the newly docked trailer.
 */
export function handleYardDogHitch() {
    if (!yardDog.active || !yardDog.fleetEntry) return false;
    const dc = yardDog.fleetEntry.dc;
    const ops = getDCOps(dc);
    if (!ops) return true;

    if (Math.abs(yardDog.speed) > 2.2) {
        showToast('Slow down to hitch or drop a trailer');
        return true;
    }

    // 5th wheel world position (-1.85 m behind tractor center)
    const fwS = -HITCH_OFFSET * Math.cos(yardDog.head);
    const fwZ = -HITCH_OFFSET * Math.sin(yardDog.head);
    const fwTh = yardDog.theta + fwS / CONFIG.RADIUS;
    const fwWz = yardDog.z + fwZ;

    if (!yardDog.trailer) {
        if (!yardDog.order) {
            const ord = claimNextPlayerYardOrder();
            if (!ord) {
                showToast('No pending yard move orders yet — wait for the Clerk to clear a BOL');
                return true;
            }
        }
        const ord = yardDog.order;
        const pk = ord.pickup;
        const dS = wrapAngle(fwTh - pk.th) * CONFIG.RADIUS;
        const dZ = fwWz - pk.z;
        const dist = Math.hypot(dS, dZ);
        if (dist > 6.5) {
            showToast(`Back 5th-wheel closer to ${ord.trId} kingpin (${dist.toFixed(1)} m away)`);
            return true;
        }

        const mesh = getDCExtTrailerMesh(ops, ord.trId);
        if (!mesh) {
            showToast('Trailer mesh syncing — try again in a moment');
            return true;
        }
        pickupYardTrailer(ops, ord.trId);
        mesh.visible = true;
        yardDog.trailer = {
            trId: ord.trId,
            theta: fwTh,
            z: fwWz,
            head: pk.head,
            mesh,
            ops
        };
        ord.stage = 'DROPOFF';
        showToast(`Hitched ${ord.trId}! ${ord.dropoff.label}`);
        return true;
    }

    // Carrying a trailer -> check alignment with target Dock or Yard Stall
    const ord = yardDog.order;
    const dp = ord.dropoff;
    const tr = yardDog.trailer;
    const dS = wrapAngle(tr.theta - dp.th) * CONFIG.RADIUS;
    const dZ = tr.z - dp.z;
    const dist = Math.hypot(dS, dZ);
    if (dist > 7.2) {
        showToast(`Move trailer closer to ${ord.toCode} (${dist.toFixed(1)} m away)`);
        return true;
    }

    // Complete the Yard Move Order & pay Aero!
    finishYardMove(ops, ord.trId, ord.pay, ord.targetStallIdx);
    yardDog.trailer = null;
    yardDog.order = null;

    // Pull the Yard Dog cleanly forward out from under the trailer nose into the open yard aisle
    // (nose sits ~1.25 m ahead of kingpin; 4.9 m puts the tractor's rear bumper ~1.0 m clear of the nose!)
    const clearS = Math.cos(dp.head) * UNCOUPLE_CLEAR_DIST;
    const clearZ = Math.sin(dp.head) * UNCOUPLE_CLEAR_DIST;
    yardDog.theta = dp.th + clearS / CONFIG.RADIUS;
    yardDog.z = dp.z + clearZ;
    yardDog.head = dp.head;
    yardDog.elev = (dc.baseH || 3.0) + 0.20;
    yardDog.speed = 0;
    yardDog.steer = 0;

    if (yardDog.mesh) {
        positionOnCylinder(yardDog.mesh, yardDog.theta, yardDog.z, yardDog.elev + 0.04, yardDog.head);
    }
    player.theta = yardDog.theta;
    player.z = yardDog.z;
    player.h = Math.max(0, yardDog.elev - groundAt(yardDog.theta, yardDog.z));

    showToast(`Spotted ${ord.trId} at ${ord.toCode}! Uncoupled clear • Earned +${ord.pay} Aero!`);
    claimNextPlayerYardOrder();
    return true;
}

/**
 * Autonomous NPC Yard Dog state machine (runs smoothly in DC local space for each NPC unit).
 */
function stepNpcYardDog(entry, u, ops, dt) {
    const dc = entry.dc;
    const bH = dc.baseH || 3.0;
    const driveSpeed = 8.4; // smooth, realistic 18 mph yard shunt speed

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
                // Smooth articulated trailer follow behind the NPC Yard Dog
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
            // Leave at least 1 move available if player is actively driving a Yard Dog with no order!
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

/**
 * Per-frame global update for all NPC Yard Dogs AND the Player-Drivable Electric Yard Dog.
 */
export function updateYardDogs(dt) {
    const nowSec = performance.now() * 0.001;
    const strobeOn = Math.sin(nowSec * 10.0) > 0.1;

    // 1. Update all Autonomous NPC Yard Dogs at currently streamed Distribution Centers
    for (const entry of dcYardFleet.values()) {
        const ops = getDCOps(entry.dc);
        if (!ops) continue;
        for (let i = 0; i < entry.units.length; i++) {
            const u = entry.units[i];
            if (u.mesh && u.mesh.userData.beacon) {
                const active = (yardDog.active && yardDog.unit === u) || (u.role === 'NPC' && u.aiState !== 'IDLE');
                u.mesh.userData.beacon.visible = active ? strobeOn : false;
            }
            if (yardDog.active && yardDog.unit === u) continue;
            if (u.role === 'NPC') {
                stepNpcYardDog(entry, u, ops, dt);
            }
        }
    }

    // 2. Player-Drivable Electric Yard Dog physics, articulated trailer, beacon & HUD
    if (!yardDog.active) {
        if (ydBeacon) ydBeacon.visible = false;
        return;
    }

    if (!yardDog.order && !yardDog.trailer) {
        claimNextPlayerYardOrder();
    }

    const brake = keys['Space'];
    if (brake) {
        const dec = 20.0 * dt;
        if (Math.abs(yardDog.speed) <= dec) yardDog.speed = 0;
        else yardDog.speed -= Math.sign(yardDog.speed) * dec;
    } else if (keys['KeyW']) {
        const maxF = yardDog.trailer ? YD_MAX_FWD * 0.85 : YD_MAX_FWD;
        if (yardDog.speed < 0) yardDog.speed = Math.min(0, yardDog.speed + 16 * dt);
        else yardDog.speed = Math.min(maxF, yardDog.speed + 7.2 * dt);
    } else if (keys['KeyS']) {
        if (yardDog.speed > 0.3) yardDog.speed = Math.max(0, yardDog.speed - 16 * dt);
        else yardDog.speed = Math.max(YD_MAX_REV, yardDog.speed - 5.2 * dt);
    } else {
        const drag = 4.2 * dt;
        if (Math.abs(yardDog.speed) <= drag) yardDog.speed = 0;
        else yardDog.speed -= Math.sign(yardDog.speed) * drag;
    }

    const steerIn = (keys['KeyD'] ? 1 : 0) - (keys['KeyA'] ? 1 : 0);
    const speedFrac = Math.min(1, Math.abs(yardDog.speed) / YD_MAX_FWD);
    const maxLock = 0.72 * (1 - 0.35 * speedFrac);
    if (steerIn !== 0) {
        yardDog.steer = Math.max(-maxLock, Math.min(maxLock, yardDog.steer + steerIn * 2.4 * dt));
    } else {
        const rec = 3.8 * dt;
        if (Math.abs(yardDog.steer) <= rec) yardDog.steer = 0;
        else yardDog.steer -= Math.sign(yardDog.steer) * rec;
    }

    const angVel = (yardDog.speed / YD_WHEELBASE) * Math.tan(yardDog.steer);
    yardDog.head = wrapAngle(yardDog.head + angVel * dt);

    const ds = Math.cos(yardDog.head) * yardDog.speed * dt;
    const dz = Math.sin(yardDog.head) * yardDog.speed * dt;
    const nt = yardDog.theta + ds / CONFIG.RADIUS;
    const nz = Math.max(-CONFIG.LENGTH / 2 + 140, Math.min(CONFIG.LENGTH / 2 - 140, yardDog.z + dz));

    const pad = 1.25;
    const stuckNow = isBlocked3D(yardDog.theta, yardDog.z, yardDog.elev, pad, 3.0);
    if (stuckNow || !isBlocked3D(nt, nz, yardDog.elev, pad, 3.0)) {
        yardDog.theta = nt;
        yardDog.z = nz;
    } else if (!isBlocked3D(yardDog.theta, nz, yardDog.elev, pad, 3.0)) {
        yardDog.z = nz;
        yardDog.speed *= 0.45;
    } else if (!isBlocked3D(nt, yardDog.z, yardDog.elev, pad, 3.0)) {
        yardDog.theta = nt;
        yardDog.speed *= 0.45;
    } else {
        yardDog.speed *= -0.15;
    }

    // Follow ground & bridges smoothly without ever popping up onto +1.22 m dock aprons or trailer decks!
    const gAtYd = groundAt(yardDog.theta, yardDog.z);
    const supH = getSupportHeight(yardDog.theta, yardDog.z, yardDog.elev, 0.90);
    const validSup = supH <= yardDog.elev + 0.45 ? supH : gAtYd;
    yardDog.elev = Math.max(gAtYd, validSup);

    // Sync articulated 53-ft trailer smoothly behind the Yard Dog's lifting 5th wheel
    if (yardDog.trailer) {
        const tr = yardDog.trailer;
        const fwTh = yardDog.theta + (-HITCH_OFFSET * Math.cos(yardDog.head)) / CONFIG.RADIUS;
        const fwZ = yardDog.z + (-HITCH_OFFSET * Math.sin(yardDog.head));
        const dHead = (yardDog.speed / TRAILER_AXLE_LEN) * Math.sin(yardDog.head - tr.head) * dt;
        tr.head = wrapAngle(tr.head + dHead);
        const rel = wrapAngle(yardDog.head - tr.head);
        if (Math.abs(rel) > 1.38) tr.head = wrapAngle(yardDog.head - Math.sign(rel) * 1.38);
        tr.theta = fwTh;
        tr.z = fwZ;
        if (tr.mesh) {
            positionOnCylinder(tr.mesh, tr.theta, tr.z, yardDog.elev + 0.08, tr.head);
        }
    }

    if (yardDog.mesh) {
        positionOnCylinder(yardDog.mesh, yardDog.theta, yardDog.z, yardDog.elev + 0.04, yardDog.head);
        if (yardDog.mesh.userData.steerGrp) {
            yardDog.mesh.userData.steerGrp.rotation.z = -yardDog.steer * 3.2;
        }
    }

    // Keep player coords synced for streaming & HUD
    player.theta = yardDog.theta;
    player.z = yardDog.z;
    player.h = Math.max(0, yardDog.elev - gAtYd);

    // Update 3D Yard Target Beacon & HUD
    const marker = ensureYdBeacon();
    const ord = yardDog.order;
    const ydTitle = document.getElementById('yd-title');
    const ydPay = document.getElementById('yd-pay');
    const ydStep = document.getElementById('yd-step');
    const ydSub = document.getElementById('yd-sub');
    const ydDir = document.getElementById('yd-dir');
    const ydHook = document.getElementById('yd-hook');
    const ydSpd = document.getElementById('yd-spd');

    const mph = Math.abs(yardDog.speed) * 2.23694;
    if (ydSpd) ydSpd.textContent = `${mph.toFixed(0)} mph`;
    dom.hudSpeed.textContent = `${mph.toFixed(0)} mph`;
    if (ydHook) {
        ydHook.textContent = yardDog.trailer ? `Towing ${yardDog.trailer.trId}` : 'Bobtail';
        ydHook.className = 'text-[10px] uppercase ' + (yardDog.trailer ? 'text-emerald-300' : 'text-amber-300');
    }

    if (ord) {
        const step = ord.stage === 'PICKUP' ? ord.pickup : ord.dropoff;
        const colHex = ord.stage === 'PICKUP' ? 0xf59e0b : (ord.kind === 'SPOT' ? 0x38bdf8 : 0x34d399);
        marker.visible = true;
        positionOnCylinder(marker, step.th, step.z, yardDog.elev, 0);
        marker.userData.ringMat.color.setHex(colHex);
        marker.userData.beamMat.color.setHex(colHex);
        marker.userData.diaMat.color.setHex(colHex);
        marker.userData.dia.rotation.y = nowSec * 2.2;
        marker.userData.dia.position.y = 9.0 + Math.sin(nowSec * 3.5) * 0.9;

        if (ydTitle) ydTitle.textContent = `Yard Move • ${ord.bolNumber} (${ord.cargoName})`;
        if (ydPay) ydPay.textContent = `+${ord.pay} Aero`;
        if (ydStep) ydStep.textContent = step.label;
        if (ydSub) ydSub.textContent = step.sub;

        const dS = wrapAngle(step.th - yardDog.theta) * CONFIG.RADIUS;
        const dZ = step.z - yardDog.z;
        const dist = Math.hypot(dS, dZ);
        const brg = wrapAngle(Math.atan2(dZ, dS) - yardDog.head);
        const arrow = Math.abs(brg) < 0.45 ? '▲' : Math.abs(brg) > 2.65 ? '▼' : brg > 0 ? '▶' : '◀';
        if (ydDir) ydDir.textContent = `${arrow} ${Math.round(dist)} m`;
    } else {
        marker.visible = false;
        if (ydTitle) ydTitle.textContent = 'Yard Dog Standby';
        if (ydPay) ydPay.textContent = '';
        if (ydStep) ydStep.textContent = 'Awaiting Clerk BOL check-in or dock release...';
        if (ydSub) ydSub.textContent = 'NPC Yard Dogs & Clerk are cycling loads — press [G] to check';
        if (ydDir) ydDir.textContent = '—';
    }
}

/**
 * Position camera in 1st-Person Offset Spotting Cab View or 3rd-Person Yard Chase View.
 */
export function updateYardDogCamera(camera, activeGroup) {
    const worldTheta = yardDog.theta + activeGroup.rotation.z;
    const baseR = CONFIG.RADIUS - yardDog.elev - 0.04;
    const basePos = new THREE.Vector3(
        activeGroup.position.x + Math.sin(worldTheta) * baseR,
        activeGroup.position.y - Math.cos(worldTheta) * baseR,
        yardDog.z
    );

    const upVec = new THREE.Vector3(-Math.sin(worldTheta), Math.cos(worldTheta), 0).normalize();
    const sAxis = new THREE.Vector3(Math.cos(worldTheta), Math.sin(worldTheta), 0).normalize();
    const zAxis = new THREE.Vector3(0, 0, 1);

    const ydFwd = new THREE.Vector3()
        .addScaledVector(sAxis, Math.cos(yardDog.head))
        .addScaledVector(zAxis, Math.sin(yardDog.head))
        .normalize();
    const ydRight = new THREE.Vector3().crossVectors(ydFwd, upVec).normalize();

    const viewHead = yardDog.head + yardDog.camYaw;
    const viewFwd = new THREE.Vector3()
        .addScaledVector(sAxis, Math.cos(viewHead))
        .addScaledVector(zAxis, Math.sin(viewHead))
        .normalize();

    camera.up.copy(upVec);

    if (yardDog.cabView) {
        const eyePos = basePos.clone()
            .addScaledVector(ydFwd, 1.05)
            .addScaledVector(upVec, 2.48)
            .addScaledVector(ydRight, -0.22);
        const lookDir = new THREE.Vector3()
            .addScaledVector(viewFwd, Math.cos(yardDog.cabPitch))
            .addScaledVector(upVec, Math.sin(yardDog.cabPitch))
            .normalize();
        camera.position.copy(eyePos);
        camera.lookAt(eyePos.x + lookDir.x * 80, eyePos.y + lookDir.y * 80, eyePos.z + lookDir.z * 80);
    } else {
        const pivot = basePos.clone().addScaledVector(upVec, 2.8);
        const dist = yardDog.trailer ? 19.5 : 12.0;
        const camPos = pivot.clone()
            .addScaledVector(viewFwd, -dist * Math.cos(yardDog.chasePitch))
            .addScaledVector(upVec, dist * Math.sin(yardDog.chasePitch));
        const lookTarget = pivot.clone().addScaledVector(viewFwd, 3.0);
        camera.position.copy(camPos);
        camera.lookAt(lookTarget);
    }
}

// Register live Yard Dog telemetry provider for the Shipping & Receiving Paperwork Console UI
setYardDogStatusProvider((dcId) => {
    const entry = dcYardFleet.get(dcId);
    if (!entry) return [];
    return entry.units.map(u => ({
        code: u.code,
        role: u.role,
        status: u.statusText
    }));
});