/**
 * Interior Proximity Scanner, Key Interaction Dispatcher, Elevators & HUD Prompts
 *
 * Handles on-foot interaction priority (DC terminals, Orbital Vault desk, plug-in shop
 * counters & room-bounded storage interactables, yard signs, hoverbike chargers, deployed
 * hoverbike, forklifts, yard dogs, doors, shutters, LumaStats, and multi-elevator travel)
 * plus the bottom-center interaction prompt pill.
 */

import { CONFIG } from '../../../config.js';
import {
    player,
    bike,
    truck,
    forklift,
    yardDog,
    shuttleRide,
    uiState,
    built
} from '../../../state.js';
import { wrapAngle, groundAt } from '../../../math.js';
import { showToast } from '../../../ui/hud.js';
import { playerInTargetLocal } from '../builder.js';
import {
    getZoneState,
    toggleZoneShutters,
    findActiveZoneInEntry
} from '../lumastat.js';
import {
    getDoorAccess,
    canAccessZone,
    ownsBuilding,
    getBuildingKey,
    getHousePrice
} from '../../ownership.js';
import { openHouseSignUI, openStorageKioskUI } from '../../realEstateUI.js';
import { openDCPaperworkUI } from '../../../logistics/dcOps.js';
import { findNearbyForklift } from '../../../vehicles/forklift.js';
import { findNearbyYardDog } from '../../../vehicles/yardDog.js';
import {
    findNearbyDeployedBike,
    getEquippedHoverbike,
    computeHoverbikeStats
} from '../../../vehicles/hoverbike.js';
import {
    findNearestParkCharger,
    interactParkCharger
} from '../../cityBlocks/parkChargers.js';
import {
    getLoadedPool,
    getActiveInterior,
    isAutoInteriorsEnabled,
    gatherAllTargets,
    loadEntry
} from './pool.js';

let promptEl = null;
let lastPromptText = '';

/* ============================================================================
 * HUD INTERACTION PROMPT PILL
 * ============================================================================ */

export function setPrompt(text) {
    if (text === lastPromptText) return;
    lastPromptText = text;
    if (!promptEl) {
        promptEl = document.getElementById('interior-prompt');
        if (!promptEl) {
            promptEl = document.createElement('div');
            promptEl.id = 'interior-prompt';
            promptEl.className =
                'fixed bottom-20 left-1/2 -translate-x-1/2 z-30 hud-panel px-4 py-1.5 rounded-full ' +
                'text-xs font-semibold text-sky-100 border border-sky-400/35 pointer-events-none ' +
                'transition-opacity duration-150 opacity-0 whitespace-nowrap';
            document.body.appendChild(promptEl);
        }
    }
    promptEl.style.opacity = text ? '1' : '0';
    if (text) promptEl.textContent = text;
}

/* ============================================================================
 * PROXIMITY INTERACTION SCANNING
 * ============================================================================ */

function isInsideRoomBounds(pl, rb) {
    if (!rb) return true;
    return (
        pl.x >= rb.minX &&
        pl.x <= rb.maxX &&
        pl.z >= rb.minZ &&
        pl.z <= rb.maxZ &&
        pl.y >= rb.y0 &&
        pl.y <= rb.y1
    );
}

function findNearestYardSign(maxDist = 3.2) {
    const pElev = groundAt(player.theta, player.z) + player.h;
    let best = null;
    let bestD = maxDist;

    for (const c of built.cities) {
        if (c.cyl !== player.cylinder || !c.yardSigns) continue;
        const pS = wrapAngle(player.theta - c.thv) * CONFIG.RADIUS;
        const reach = (c.terraceR || c.r * 1.20) + 30;
        if (Math.abs(pS - c.sc) > reach || Math.abs(player.z - c.zc) > reach) continue;

        for (let i = 0; i < c.yardSigns.length; i++) {
            const ys = c.yardSigns[i];
            if (Math.abs(pElev - ys.baseH) > 2.6) continue;
            const d = Math.hypot(pS - ys.s, player.z - ys.z);
            if (d < bestD) {
                bestD = d;
                best = ys;
            }
        }
    }
    return best;
}

/**
 * Find the nearest `[E]` / `[Q]` / `[R]` / `[G]` / `[X]` environment interaction
 * (doors, elevators, terminals, shop counters, yard signs, chargers, shutters, LumaStats).
 * Strictly separated from `[F]` vehicle prompts so a parked hoverbike/forklift/yard dog
 * right beside a doorway NEVER hijacks or blocks opening the door!
 */
function findNearestEInteraction() {
    if (uiState.isExteriorView || truck.active || forklift.active || yardDog.active || uiState.ride || shuttleRide.active || bike.on) {
        return null;
    }

    const loadedPool = getLoadedPool();
    let bestDoor = null;
    let bestDoorDist = 2.55;
    let bestLuma = null;
    let bestLumaDist = 2.45;
    let bestShutter = null;
    let bestShutterDist = 2.35;
    let bestDcTerm = null;
    let bestDcTermDist = 3.2;
    let bestStorageKiosk = null;
    let bestStorageDist = 3.6;
    let bestCustom = null;
    let bestCustomDist = 1e9;

    for (const entry of loadedPool.values()) {
        if (entry.cyl !== player.cylinder) continue;
        const pl = playerInTargetLocal(entry.target);

        if (entry.dcTerminal) {
            const dt = entry.dcTerminal;
            if (Math.abs(pl.y - dt.y0) < 2.4) {
                const d = Math.hypot(pl.x - dt.lx, pl.z - dt.lz);
                if (d < bestDcTermDist) {
                    bestDcTermDist = d;
                    bestDcTerm = { kind: 'dc_terminal', entry, dc: dt.dc };
                }
            }
        }
        if (entry.storageKiosk) {
            const sk = entry.storageKiosk;
            if (Math.abs(pl.y - sk.y0) < 2.4) {
                const d = Math.hypot(pl.x - sk.lx, pl.z - sk.lz);
                if (d < bestStorageDist) {
                    bestStorageDist = d;
                    bestStorageKiosk = { kind: 'storage_kiosk', entry };
                }
            }
        }
        if (entry.interactables && entry.interactables.length) {
            for (let ii = 0; ii < entry.interactables.length; ii++) {
                const item = entry.interactables[ii];
                if (!item || typeof item.onInteract !== 'function') continue;
                if (item.canInteract && !item.canInteract(entry)) continue;
                if (item.roomBounds && !isInsideRoomBounds(pl, item.roomBounds)) continue;
                if (Math.abs(pl.y - item.y0) >= 2.4) continue;
                const d = Math.hypot(pl.x - item.lx, pl.z - item.lz);
                const maxR = item.radius != null ? item.radius : 3.2;
                if (d < maxR && d < bestCustomDist) {
                    bestCustomDist = d;
                    bestCustom = { kind: 'custom_interactable', entry, item };
                }
            }
        }
        if (entry.elevators && entry.elevators.length) {
            for (let ei = 0; ei < entry.elevators.length; ei++) {
                const el = entry.elevators[ei];
                if (Math.abs(pl.x - el.lx) < el.halfW + 0.35 && Math.abs(pl.z - el.lz) < el.halfD + 0.35) {
                    const curFloor = Math.max(0, Math.min(el.maxFloor, Math.round((pl.y - el.baseY) / el.floorH)));
                    return { kind: 'elevator', entry, elevator: el, curFloor };
                }
            }
        }
        for (const ls of entry.lumastats) {
            if (!canAccessZone(entry, ls.zoneId)) continue;
            if (Math.abs(pl.y - ls.y0) > 2.2) continue;
            const d = Math.hypot(pl.x - ls.lx, pl.z - ls.lz);
            if (d < bestLumaDist) {
                bestLumaDist = d;
                bestLuma = { kind: 'lumastat', entry, ls };
            }
        }
        for (const sh of entry.shutters) {
            if (!canAccessZone(entry, sh.zoneId)) continue;
            if (pl.y < sh.y0 - 1.5 || pl.y > sh.y0 + sh.height + 0.6) continue;
            const d = Math.hypot(pl.x - sh.lx, pl.z - sh.lz);
            if (d < bestShutterDist) {
                bestShutterDist = d;
                bestShutter = { kind: 'shutter', entry, sh };
            }
        }
        for (const door of entry.doors) {
            if (Math.abs(pl.y - door.y0) > 2.2) continue;
            let dx = pl.x - door.lx;
            let dz = pl.z - door.lz;
            // For wide roll-up overhead garage doors, measure distance to the nearest point along the full door face
            if (door.isOverhead && door.width > 2.5) {
                const halfSpan = Math.max(0, door.width * 0.5 - 0.4);
                if (door.alongX) dx = Math.max(0, Math.abs(dx) - halfSpan);
                else dz = Math.max(0, Math.abs(dz) - halfSpan);
            }
            const d = Math.hypot(dx, dz);
            if (d < bestDoorDist) {
                bestDoorDist = d;
                bestDoor = { kind: 'door', entry, door };
            }
        }
    }

    if (bestDcTerm) return bestDcTerm;
    if (bestStorageKiosk) return bestStorageKiosk;

    // Resolve door vs storage/shop interactable cleanly by actual proximity so nearby boxes
    // or workbenches NEVER hijack an apartment or garage door you are standing in front of!
    if (bestCustom && (!bestDoor || bestCustomDist + 0.15 < bestDoorDist)) {
        return bestCustom;
    }

    const nearSign = findNearestYardSign(3.2);
    if (nearSign) return { kind: 'yard_sign', sign: nearSign };

    const nearCharger = findNearestParkCharger(3.6);
    if (nearCharger) return { kind: 'park_charger', charger: nearCharger };

    if (bestDoor && (!bestShutter || bestDoorDist <= bestShutterDist + 0.35)) return bestDoor;
    if (bestCustom) return bestCustom;
    if (bestShutter) return bestShutter;
    if (bestLuma) return bestLuma;

    if (!isAutoInteriorsEnabled()) {
        let bestUnloaded = null;
        let bestD = 3.8;
        for (const t of gatherAllTargets()) {
            if (loadedPool.has(t._key)) continue;
            const pS = wrapAngle(player.theta - t.thv) * CONFIG.RADIUS;
            const dF = Math.hypot(pS - t.frontS, player.z - t.frontZ);
            const dB = Math.hypot(pS - t.backS, player.z - t.backZ);
            const md = Math.min(dF, dB);
            if (md < bestD) {
                bestD = md;
                bestUnloaded = { kind: 'enter_unloaded', target: t };
            }
        }
        if (bestUnloaded) return bestUnloaded;
    }

    return null;
}

/**
 * Find the nearest mountable `[F]` vehicle (deployed hoverbike, forklift, or Yard Dog).
 */
function findNearestVehicleInteraction() {
    if (uiState.isExteriorView || truck.active || forklift.active || yardDog.active || uiState.ride || shuttleRide.active || bike.on) {
        return null;
    }

    const nearBike = findNearbyDeployedBike(4.2);
    if (nearBike) return { kind: 'hoverbike', bikeItem: nearBike };

    const nearFl = findNearbyForklift(4.5);
    if (nearFl) return { kind: 'forklift', hit: nearFl };

    const nearYd = findNearbyYardDog(5.2);
    if (nearYd) return { kind: 'yarddog', hit: nearYd };

    return null;
}

export function findNearestInteraction() {
    return findNearestEInteraction() || findNearestVehicleInteraction();
}

/* ============================================================================
 * ELEVATOR TRAVEL & KEYBOARD INTERACTION DISPATCH
 * ============================================================================ */

function moveElevator(entry, el, nextFloor) {
    const clamped = Math.max(0, Math.min(el.maxFloor, nextFloor));
    const gAt = groundAt(player.theta, player.z);
    const targetAbsY = (entry.target.baseH || 0) + el.baseY + clamped * el.floorH + 0.04;
    player.h = Math.max(0, targetAbsY - gAt);
    player.vh = 0;
    player.onGround = true;

    const label = el.floorLabels && el.floorLabels[clamped]
        ? el.floorLabels[clamped]
        : clamped === 0 ? 'Ground Lobby' : clamped === el.maxFloor ? 'Roof Deck' : `Floor ${clamped + 1}`;
    showToast(`Elevator: ${label}`);
}

export function interactInterior(code) {
    const hit = findNearestEInteraction();

    if (code === 'KeyX') {
        if (hit && hit.kind === 'lumastat') {
            toggleZoneShutters(hit.entry.key, hit.ls.zoneId, `${hit.ls.label} Shutters`);
            return true;
        }
        if (hit && hit.kind === 'shutter') {
            toggleZoneShutters(hit.entry.key, hit.sh.zoneId, hit.sh.label);
            return true;
        }
        const activeEntry = getActiveInterior();
        if (activeEntry) {
            const activeZone = findActiveZoneInEntry(activeEntry, playerInTargetLocal(activeEntry.target));
            if (activeZone && canAccessZone(activeEntry, activeZone.zoneId)) {
                toggleZoneShutters(activeEntry.key, activeZone.zoneId, `${activeZone.label} Shutters`);
                return true;
            }
        }
        return false;
    }

    if (!hit) return false;

    if (hit.kind === 'elevator') {
        const { entry, elevator: el, curFloor } = hit;
        if (code === 'KeyE') {
            if (curFloor < el.maxFloor) moveElevator(entry, el, curFloor + 1);
            else if (el.maxFloor === 1) moveElevator(entry, el, 0);
            else showToast('Already at the top floor');
            return true;
        }
        if (code === 'KeyQ') {
            if (curFloor > 0) moveElevator(entry, el, curFloor - 1);
            else showToast('Already at the ground level');
            return true;
        }
        if (code === 'KeyR') {
            moveElevator(entry, el, el.maxFloor);
            return true;
        }
        if (code === 'KeyG') {
            moveElevator(entry, el, 0);
            return true;
        }
        return false;
    }

    if (hit.kind === 'dc_terminal' && code === 'KeyE') {
        openDCPaperworkUI(hit.dc);
        return true;
    }

    if (hit.kind === 'storage_kiosk' && code === 'KeyE') {
        openStorageKioskUI(hit.entry);
        return true;
    }

    if (hit.kind === 'custom_interactable' && code === 'KeyE') {
        hit.item.onInteract(hit.entry, hit.item);
        return true;
    }

    if (hit.kind === 'yard_sign' && code === 'KeyE') {
        openHouseSignUI(hit.sign.bldg);
        return true;
    }

    if (hit.kind === 'park_charger' && code === 'KeyE') {
        interactParkCharger(hit.charger);
        return true;
    }

    if (hit.kind === 'shutter' && code === 'KeyE') {
        toggleZoneShutters(hit.entry.key, hit.sh.zoneId, hit.sh.label);
        return true;
    }

    if (hit.kind === 'door' && code === 'KeyE') {
        const access = getDoorAccess(hit.entry, hit.door);
        if (!access.allowed) {
            showToast(access.toast || `${hit.door.label} is locked`);
            return true;
        }
        hit.door.open = !hit.door.open;
        return true;
    }

    if (hit.kind === 'enter_unloaded' && code === 'KeyE') {
        if (hit.target.type === 'house' && !ownsBuilding(hit.target._key)) {
            showToast('Locked — Inspect the front yard sign to purchase a house');
            return true;
        }
        const entry = loadEntry(hit.target);
        if (entry && entry.doors.length) {
            const pl = playerInTargetLocal(hit.target);
            let nearest = entry.doors[0];
            let bestD = 1e9;
            for (const d of entry.doors) {
                const dd = Math.hypot(pl.x - d.lx, pl.z - d.lz);
                if (dd < bestD) {
                    bestD = dd;
                    nearest = d;
                }
            }
            if (nearest && getDoorAccess(entry, nearest).allowed) {
                nearest.open = true;
            }
        }
        return true;
    }

    return false;
}

/* ============================================================================
 * PER-FRAME PROMPT FORMATTING
 * ============================================================================ */

function formatEInteractionPrompt(hit) {
    if (!hit) return '';
    if (hit.kind === 'elevator') {
        const el = hit.elevator;
        const fLabel = el.floorLabels
            ? el.floorLabels[hit.curFloor]
            : hit.curFloor === 0 ? 'Lobby' : hit.curFloor === el.maxFloor ? 'Roof' : `Floor ${hit.curFloor + 1}`;
        const topKeyLabel = el.floorLabels ? 'Top Floor' : 'Roof';
        return el.maxFloor === 1 && el.floorLabels
            ? `Elevator (${fLabel}) — [E] ${el.floorLabels[1]} • [Q] ${el.floorLabels[0]}`
            : `Elevator (${fLabel}) — [E] Up • [Q] Down • [R] ${topKeyLabel} • [G] Lobby`;
    }
    if (hit.kind === 'dc_terminal') {
        return '[E] / [Tab]+Click: Open BOL Paperwork & Yard Console';
    }
    if (hit.kind === 'storage_kiosk') {
        return '[E] / [Tab]+Click: Orbital Vault Moving & Storage Leasing Desk';
    }
    if (hit.kind === 'custom_interactable') {
        return hit.item.prompt || `[E] / [Tab]+Click: ${hit.item.label || 'Interact'}`;
    }
    if (hit.kind === 'yard_sign') {
        const b = hit.sign.bldg;
        const owned = ownsBuilding(getBuildingKey(b));
        return owned
            ? `[E] Manage Owned ${b.label} (Sell / Property Status)`
            : `[E] For Sale Sign — ${b.label} (${getHousePrice(b).toLocaleString()} Aero)`;
    }
    if (hit.kind === 'park_charger') {
        const backBike = getEquippedHoverbike();
        const chLabel = hit.charger.label || 'Park Hoverbike Recharge Station';
        if (backBike && !bike.deployed) {
            const st = computeHoverbikeStats(backBike);
            const pct = Math.min(100, Math.round((backBike.chargeWh / Math.max(1, st.capacityWh)) * 100));
            return pct < 100
                ? `[E] Dock ${backBike.makeName} — ${backBike.modelName} to Charge (${pct}%) • [Tab]+Click Console`
                : `[E] / [Tab]+Click: ${chLabel} (100% Full)`;
        }
        return `[E] / [Tab]+Click: ${chLabel}`;
    }
    if (hit.kind === 'lumastat') {
        return `${hit.ls.label} LumaStat — Press [Tab] for Mouse Cursor & Click Panel`;
    }
    if (hit.kind === 'shutter') {
        const zState = getZoneState(hit.entry.key, hit.sh.zoneId);
        return `[E] / [X] ${zState.shuttersClosed ? 'Open' : 'Close'} ${hit.sh.label}`;
    }
    if (hit.kind === 'door') {
        const access = getDoorAccess(hit.entry, hit.door);
        if (!access.allowed) {
            return `Locked — ${hit.door.label} (${access.reason})`;
        }
        const tag = access.isPlayerHome && hit.door.accessTag === 'apt_unit'
            ? ' (Your Apartment)'
            : access.isPlayerHome && hit.door.accessTag === 'storage_unit'
                ? ' (Your Storage Vault)'
                : '';
        return `[E] ${hit.door.open ? 'Close' : 'Open'} ${hit.door.label}${tag}`;
    }
    if (hit.kind === 'enter_unloaded') {
        if (hit.target.type === 'house' && !ownsBuilding(hit.target._key)) {
            return `Locked — ${hit.target.label} (Private Residence)`;
        }
        return `[E] Enter ${hit.target.label}`;
    }
    return '';
}

function formatVehiclePrompt(hit, compact = false) {
    if (!hit) return '';
    if (hit.kind === 'hoverbike') {
        const shortName = hit.bikeItem ? hit.bikeItem.modelName : 'Hoverbike';
        const fullName = hit.bikeItem ? `${hit.bikeItem.makeName} — ${hit.bikeItem.modelName}` : 'Hoverbike';
        const cargoCount = hit.bikeItem && Array.isArray(hit.bikeItem.storedItems) ? hit.bikeItem.storedItems.length : 0;
        if (compact) {
            return cargoCount > 0
                ? `[F] Ride ${shortName}`
                : `[F] Ride ${shortName} • [B] Stow`;
        }
        return cargoCount > 0
            ? `[F] Ride ${fullName} (${cargoCount} Cargo Loaded — Unload at Storage to Stow)`
            : `[F] Ride ${fullName} • [B] Stow on Back`;
    }
    if (hit.kind === 'forklift') {
        return compact ? '[F] Drive Forklift' : '[F] Drive Electric Forklift (Warehouse Work Orders)';
    }
    if (hit.kind === 'yarddog') {
        return compact
            ? `[F] Drive ${hit.hit.unit.code}`
            : `[F] Drive Electric Yard Dog ${hit.hit.unit.code} (Yard Move Orders)`;
    }
    return '';
}

export function updateInteractionPrompt() {
    if (uiState.cursorMode) {
        setPrompt('');
        return;
    }

    const eHit = findNearestEInteraction();
    const vHit = findNearestVehicleInteraction();

    if (eHit && vHit) {
        setPrompt(`${formatEInteractionPrompt(eHit)}  |  ${formatVehiclePrompt(vHit, true)}`);
    } else if (eHit) {
        setPrompt(formatEInteractionPrompt(eHit));
    } else if (vHit) {
        setPrompt(formatVehiclePrompt(vHit, false));
    } else {
        setPrompt('');
    }
}