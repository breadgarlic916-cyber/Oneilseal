/**
 * File: src/property/storageBoxes.js
 * Physical 3D Storage Crates, Capacity Accounting & Storage Transfer UI
 *
 * Powers personal storage across:
 *  - Orbital Vault Moving & Storage (`kind: 'vault'` -> `home.storageItems`)
 *  - Owned Suburban House Garages (`kind: 'house'` -> `home.buildingItems.get(buildingKey)`)
 *  - Starter Apartment Entry Closet (`kind: 'apartment'` -> strictly 1 compact personal box, NO hoverbikes)
 *
 * Features:
 *  - Grounded Hoverbike Carry Rules:
 *      * Hoverbikes can ONLY live in your Back slot, inside another hoverbike's built-in
 *        Cargo Mod slots (1 bike per cargo slot), or crated inside a Storage Vault / House Garage.
 *      * You cannot store or swap away a hoverbike while it is actively being ridden or while
 *        it still has items loaded in its cargo slots (unload its cargo into storage first).
 *  - Live 3D Physical Crate Representation (`syncStorageBoxesInGroup`):
 *      * Stored hoverbikes spawn heavy wood-and-steel transport crates on pallet runners,
 *        color-striped to match each hoverbike's frame livery.
 *      * Compact stored personal items spawn neatly stacked shipping boxes scaled by mass.
 *  - Glassmorphic Storage Transfer Panel (`openStorageTransferUI`) with clear one-click
 *    "Store Bike from Back → Crate" actions and step-by-step storage guidance.
 */

import * as THREE from 'three';
import { home, equipment, bike, player } from '../state.js';
import { openDevicePanel } from '../ui/cursorMode.js';
import { showToast } from '../ui/hud.js';
import { STORAGE_TIERS } from './constants.js';
import { notifyOwnershipChanged } from './events.js';
import {
    computeHoverbikeStats,
    forceStowBike,
    applyStowedBatteryRecharge
} from '../vehicles/hoverbike.js';
import {
    initPlayerEquipment,
    getHoverbikeFreeCargoSlots,
    notifyEquipmentChanged
} from '../player/equipment.js';

const HOUSE_GARAGE_CAP_KG = {
    1: 600,
    2: 1400
};

const VAULT_TIER_FALLBACK_CAP_KG = {
    1: 1200,
    2: 3500,
    3: 15000
};

const APARTMENT_MAX_ITEMS = 1;
const APARTMENT_CAP_KG = 45;

let crateRes = null;
const stripeMatCache = new Map();
const liveStorageAnchors = new Map();

function isAnchorInScene(obj) {
    let cur = obj;
    while (cur) {
        if (cur.isScene) return true;
        cur = cur.parent;
    }
    return false;
}

export function refreshLiveStorageAnchors() {
    for (const [anchorGroup, rec] of Array.from(liveStorageAnchors.entries())) {
        if (!anchorGroup || !isAnchorInScene(anchorGroup)) {
            liveStorageAnchors.delete(anchorGroup);
            continue;
        }
        syncStorageBoxesInGroup(anchorGroup, rec.target, rec.zone);
    }
}

function emitStorageItemsChanged(target) {
    if (target && typeof target.onSync === 'function') {
        try {
            target.onSync();
        } catch (err) {
            console.error('Storage target onSync error:', err);
        }
    }
    refreshLiveStorageAnchors();
    notifyOwnershipChanged({ kind: 'storage_items_changed', target });
}

function getCrateResources() {
    if (crateRes) return crateRes;

    crateRes = {
        boxGeo: new THREE.BoxGeometry(1, 1, 1),
        woodCrateMat: new THREE.MeshStandardMaterial({ color: '#b58b58', roughness: 0.86, metalness: 0.04 }),
        woodSlatsMat: new THREE.MeshStandardMaterial({ color: '#9c7344', roughness: 0.88, metalness: 0.04 }),
        steelTrimMat: new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.45, metalness: 0.65 }),
        cardboardMat: new THREE.MeshStandardMaterial({ color: '#c49a6c', roughness: 0.90, metalness: 0.02 }),
        tapeMat: new THREE.MeshStandardMaterial({ color: '#785a3a', roughness: 0.68, metalness: 0.05 }),
        labelMat: new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.72, metalness: 0.02 })
    };
    return crateRes;
}

function getStripeMaterial(hexColor) {
    const key = hexColor || '#38bdf8';
    let mat = stripeMatCache.get(key);
    if (!mat) {
        mat = new THREE.MeshStandardMaterial({
            color: key,
            roughness: 0.42,
            metalness: 0.25
        });
        stripeMatCache.set(key, mat);
    }
    return mat;
}

/* ============================================================================
 * STORAGE DATA ACCESSORS & CAPACITY HELPERS
 * ============================================================================ */

function ensureTargetList(target, createIfMissing = false) {
    if (!target) return [];
    if (target.kind === 'vault') {
        if (!Array.isArray(home.storageItems)) home.storageItems = [];
        return home.storageItems;
    }
    if (target.kind === 'house' && target.buildingKey) {
        let list = home.buildingItems.get(target.buildingKey);
        if (!list && createIfMissing) {
            list = [];
            home.buildingItems.set(target.buildingKey, list);
        }
        return list || [];
    }
    if (target.kind === 'apartment' && target.storageKey) {
        let list = home.buildingItems.get(target.storageKey);
        if (!list && createIfMissing) {
            list = [];
            home.buildingItems.set(target.storageKey, list);
        }
        return list || [];
    }
    return [];
}

export function getStorageItems(target) {
    return ensureTargetList(target, false);
}

export function allowsHoverbikesInStorage(target) {
    return Boolean(target && target.kind !== 'apartment');
}

export function getStorageMaxItems(target) {
    if (target && target.kind === 'apartment') return APARTMENT_MAX_ITEMS;
    return Infinity;
}

export function getStorageCapacityKg(target) {
    if (!target) return 0;
    if (target.kind === 'vault') {
        const tier =
            (home.storageLease && home.storageLease.tier) ||
            (target.unitId === 'storage_t3' ? 3 : target.unitId === 'storage_t2' ? 2 : 1);
        const spec = STORAGE_TIERS && STORAGE_TIERS[tier];
        const fallback = VAULT_TIER_FALLBACK_CAP_KG[tier] || 1200;
        return Number(spec?.maxMassKg) || fallback;
    }
    if (target.kind === 'house') {
        const fl = target.floors >= 2 ? 2 : 1;
        return HOUSE_GARAGE_CAP_KG[fl] || 600;
    }
    if (target.kind === 'apartment') {
        return APARTMENT_CAP_KG;
    }
    return 600;
}

export function getStorageMassKg(target) {
    const list = getStorageItems(target);
    let total = 0;
    for (let i = 0; i < list.length; i++) {
        total += Number(list[i]?.massKg) || 0;
    }
    return Math.round(total * 10) / 10;
}

export function canFitInStorageTarget(target, item, outgoingItem = null) {
    if (!target || !item) return false;
    if (item.itemType === 'hoverbike' && !allowsHoverbikesInStorage(target)) {
        return false;
    }
    const maxItems = getStorageMaxItems(target);
    const list = getStorageItems(target);
    const nextCount = list.length - (outgoingItem ? 1 : 0) + 1;
    if (nextCount > maxItems) return false;

    const cap = getStorageCapacityKg(target);
    if (cap <= 0) return false;
    const curMass = getStorageMassKg(target);
    const outMass = outgoingItem ? (Number(outgoingItem.massKg) || 0) : 0;
    const inMass = Number(item.massKg) || 0;
    return curMass - outMass + inMass <= cap + 0.01;
}

export function depositItemToStorage(target, item) {
    if (!target || !item) return { ok: false, message: 'Invalid storage deposit.' };
    if (item.itemType === 'hoverbike' && !allowsHoverbikesInStorage(target)) {
        return { ok: false, message: 'Hoverbikes cannot be stored in an apartment — use an Orbital Vault or House Garage!' };
    }
    if (!canFitInStorageTarget(target, item)) {
        return { ok: false, message: 'Storage capacity limit reached!' };
    }
    const list = ensureTargetList(target, true);
    list.push(item);
    emitStorageItemsChanged(target);
    return { ok: true, item };
}

export function withdrawItemFromStorage(target, uid) {
    const list = ensureTargetList(target, false);
    const idx = list.findIndex(it => it && it.uid === uid);
    if (idx < 0) return null;
    const [removed] = list.splice(idx, 1);
    if (target.kind === 'house' && target.buildingKey && list.length === 0) {
        home.buildingItems.delete(target.buildingKey);
    }
    if (target.kind === 'apartment' && target.storageKey && list.length === 0) {
        home.buildingItems.delete(target.storageKey);
    }
    emitStorageItemsChanged(target);
    return removed;
}

/* ============================================================================
 * PHYSICAL 3D STORAGE CRATE & BOX BUILDERS
 * ============================================================================ */

function buildHoverbikeCrateMesh(item, longAlongZ) {
    const R = getCrateResources();
    const stats = computeHoverbikeStats(item);
    const g = new THREE.Group();

    const w = longAlongZ ? 0.76 : 1.24;
    const h = 0.80;
    const d = longAlongZ ? 1.24 : 0.76;

    const addPart = (mat, sx, sy, sz, x, y, z) => {
        const m = new THREE.Mesh(R.boxGeo, mat);
        m.scale.set(sx, sy, sz);
        m.position.set(x, y, z);
        g.add(m);
    };

    const skidH = 0.08;
    if (longAlongZ) {
        addPart(R.woodSlatsMat, 0.12, skidH, d - 0.06, -w * 0.34, skidH * 0.5, 0);
        addPart(R.woodSlatsMat, 0.12, skidH, d - 0.06, w * 0.34, skidH * 0.5, 0);
    } else {
        addPart(R.woodSlatsMat, w - 0.06, skidH, 0.12, 0, skidH * 0.5, -d * 0.34);
        addPart(R.woodSlatsMat, w - 0.06, skidH, 0.12, 0, skidH * 0.5, d * 0.34);
    }

    const bodyH = h - skidH;
    const bodyCY = skidH + bodyH * 0.5;
    addPart(R.woodCrateMat, w - 0.04, bodyH - 0.04, d - 0.04, 0, bodyCY, 0);
    addPart(R.woodSlatsMat, w + 0.02, 0.055, d + 0.02, 0, h - 0.025, 0);

    for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
            addPart(R.steelTrimMat, 0.055, bodyH, 0.055, sx * (w * 0.5 - 0.02), bodyCY, sz * (d * 0.5 - 0.02));
        }
    }

    const bodyMat = getStripeMaterial(stats.bodyColor);
    const accentMat = getStripeMaterial(stats.accentColor || stats.secondaryColor);
    addPart(bodyMat, w - 0.01, 0.12, d - 0.01, 0, bodyCY + 0.05, 0);
    addPart(accentMat, w - 0.005, 0.04, d - 0.005, 0, bodyCY - 0.05, 0);
    addPart(R.labelMat, w * 0.34, 0.16, d + 0.005, 0, bodyCY + 0.14, 0);

    return { group: g, width: w, height: h, depth: d };
}

function buildPersonalBoxMesh(item) {
    const R = getCrateResources();
    const mass = Number(item?.massKg) || 5;
    const scale = Math.max(0.78, Math.min(1.15, 0.78 + mass / 45));
    const w = 0.52 * scale;
    const h = 0.42 * scale;
    const d = 0.46 * scale;

    const g = new THREE.Group();
    const addPart = (mat, sx, sy, sz, x, y, z) => {
        const m = new THREE.Mesh(R.boxGeo, mat);
        m.scale.set(sx, sy, sz);
        m.position.set(x, y, z);
        g.add(m);
    };

    addPart(R.cardboardMat, w, h, d, 0, h * 0.5, 0);
    addPart(R.tapeMat, w + 0.006, 0.014, 0.065, 0, h + 0.002, 0);
    addPart(R.tapeMat, 0.065, h * 0.25, d + 0.006, 0, h * 0.87, 0);
    addPart(R.labelMat, w * 0.36, h * 0.28, d + 0.008, w * 0.18, h * 0.56, 0);

    return { group: g, width: w, height: h, depth: d };
}

export function syncStorageBoxesInGroup(anchorGroup, target, zone) {
    if (!anchorGroup || !zone || !zone.B) return;

    // Track every live storage anchor (even when empty) so deposits spawn 3D crates immediately
    liveStorageAnchors.set(anchorGroup, { target, zone });

    while (anchorGroup.children.length > 0) {
        anchorGroup.remove(anchorGroup.children[0]);
    }

    const items = getStorageItems(target);
    if (!items.length) return;

    const { B, ux0, ux1, uz0, uz1, y0 } = zone;
    const minX = Math.min(ux0, ux1);
    const maxX = Math.max(ux0, ux1);
    const minZ = Math.min(uz0, uz1);
    const maxZ = Math.max(uz0, uz1);
    const zoneW = Math.max(0.6, maxX - minX);
    const zoneD = Math.max(0.6, maxZ - minZ);

    if (target && target.kind === 'apartment') {
        const cx = (minX + maxX) * 0.5;
        const cz = (minZ + maxZ) * 0.5;
        const [lx, lz] = B.toLocal(cx, cz);
        const box = buildPersonalBoxMesh(items[0]);
        box.group.position.set(lx, y0, lz);
        anchorGroup.add(box.group);
        return;
    }

    const bikeItems = items.filter(it => it && it.itemType === 'hoverbike');
    const otherItems = items.filter(it => it && it.itemType !== 'hoverbike');

    const longAlongZ = zoneD > zoneW;
    const cellX = longAlongZ ? 0.92 : 1.40;
    const cellZ = longAlongZ ? 1.40 : 0.92;
    const cols = Math.max(1, Math.floor(zoneW / cellX));
    const rows = Math.max(1, Math.floor(zoneD / cellZ));
    const slotsPerLayer = Math.max(1, cols * rows);

    let highestBikeSlot = 0;
    for (let i = 0; i < bikeItems.length; i++) {
        const layer = Math.floor(i / slotsPerLayer);
        const slotIdx = i % slotsPerLayer;
        highestBikeSlot = Math.max(highestBikeSlot, slotIdx + 1);

        const col = slotIdx % cols;
        const row = Math.floor(slotIdx / cols);
        const ux = minX + cellX * 0.5 + col * cellX;
        const uz = minZ + cellZ * 0.5 + row * cellZ;
        const [lx, lz] = B.toLocal(ux, uz);

        const crate = buildHoverbikeCrateMesh(bikeItems[i], longAlongZ);
        crate.group.position.set(lx, y0 + layer * 0.82, lz);
        anchorGroup.add(crate.group);
    }

    if (otherItems.length) {
        const bStep = 0.72;
        const bCols = Math.max(1, Math.floor(zoneW / bStep));
        const bRows = Math.max(1, Math.floor(zoneD / bStep));
        const startRow = bikeItems.length > 0
            ? Math.min(bRows - 1, Math.ceil((Math.ceil(highestBikeSlot / cols) * cellZ) / bStep))
            : 0;
        const availRows = Math.max(1, bRows - startRow);
        const bSlotsPerLayer = Math.max(1, bCols * availRows);

        for (let i = 0; i < otherItems.length; i++) {
            const layer = Math.floor(i / bSlotsPerLayer);
            const idx = i % bSlotsPerLayer;
            const col = idx % bCols;
            const row = startRow + Math.floor(idx / bCols);

            const ux = Math.min(maxX - 0.35, minX + bStep * 0.5 + col * bStep);
            const uz = Math.min(maxZ - 0.35, minZ + bStep * 0.5 + row * bStep);
            const [lx, lz] = B.toLocal(ux, uz);

            const box = buildPersonalBoxMesh(otherItems[i]);
            box.group.position.set(lx, y0 + layer * 0.52, lz);
            anchorGroup.add(box.group);
        }
    }
}

/* ============================================================================
 * INTERACTIVE STORAGE & HOVERBIKE RACK TRANSFER PANEL
 * ============================================================================ */

function formatItemTitle(it) {
    if (!it) return 'Unknown Item';
    if (it.itemType === 'hoverbike') return `${it.makeName} — ${it.modelName}`;
    return it.name || it.uid || 'Personal Item';
}

function formatItemSub(it) {
    if (!it) return '';
    if (it.itemType === 'hoverbike') {
        applyStowedBatteryRecharge(it);
        const st = computeHoverbikeStats(it);
        const pct = Math.min(100, Math.round((it.chargeWh / Math.max(1, st.capacityWh)) * 100));
        return `${st.massKg} kg • ${st.maxSpeedMph} mph • ${pct}% BAT (${st.capacityWh} Wh)`;
    }
    return `${it.massKg || 0} kg • Compact Personal Item`;
}

export function openStorageTransferUI(target) {
    if (!target) return;
    initPlayerEquipment();
    const isApt = target.kind === 'apartment';
    const allowBikes = allowsHoverbikesInStorage(target);
    let bodyEl = null;

    const storeEquippedBike = () => {
        const cur = equipment.back;
        if (!cur) return;
        if (!allowBikes) {
            showToast('Apartments do not have hoverbike storage — use an Orbital Vault or Owned House Garage!');
            return;
        }
        if (bike.on) {
            showToast('Dismount your hoverbike before storing it!');
            return;
        }
        if (Array.isArray(cur.storedItems) && cur.storedItems.length > 0) {
            showToast('Unload all cargo from your hoverbike slots into storage first!');
            return;
        }
        if (!canFitInStorageTarget(target, cur)) {
            showToast('Not enough storage weight capacity for this hoverbike!');
            return;
        }

        forceStowBike(true);
        equipment.back = null;
        depositItemToStorage(target, cur);
        notifyEquipmentChanged({ kind: 'store_back_bike', item: cur });
        showToast(`Crated & stored ${formatItemTitle(cur)} in ${target.label || 'Storage'}`);
        render();
    };

    const unloadBikeCargoItem = (cargoUid) => {
        const cur = equipment.back;
        if (!cur || !Array.isArray(cur.storedItems)) return;
        const idx = cur.storedItems.findIndex(it => it && it.uid === cargoUid);
        if (idx < 0) return;
        const cargoItem = cur.storedItems[idx];
        if (!canFitInStorageTarget(target, cargoItem)) {
            showToast(
                cargoItem.itemType === 'hoverbike' && !allowBikes
                    ? 'Hoverbikes cannot be stored in an apartment!'
                    : 'Not enough storage capacity!'
            );
            return;
        }
        cur.storedItems.splice(idx, 1);
        depositItemToStorage(target, cargoItem);
        notifyEquipmentChanged({ kind: 'unload_bike_cargo', item: cargoItem });
        showToast(`Unloaded ${formatItemTitle(cargoItem)} into ${target.label || 'Storage'}`);
        render();
    };

    const unloadAllBikeCargo = () => {
        const cur = equipment.back;
        if (!cur || !Array.isArray(cur.storedItems) || !cur.storedItems.length) return;
        let moved = 0;
        while (cur.storedItems.length > 0) {
            const next = cur.storedItems[0];
            if (!canFitInStorageTarget(target, next)) {
                showToast(`Stopped after ${moved} item(s) — storage capacity reached!`);
                break;
            }
            cur.storedItems.shift();
            depositItemToStorage(target, next);
            moved++;
        }
        if (moved > 0) {
            notifyEquipmentChanged({ kind: 'unload_bike_cargo_all', count: moved });
            showToast(`Unloaded ${moved} cargo item${moved === 1 ? '' : 's'} into physical storage crates`);
        }
        render();
    };

    const storeHandItem = (uid) => {
        const idx = equipment.carriedItems.findIndex(it => it && it.uid === uid);
        if (idx < 0) return;
        const it = equipment.carriedItems[idx];
        if (!canFitInStorageTarget(target, it)) {
            showToast(isApt ? 'Apartment closet is limited to 1 compact box (45 kg max)!' : 'Not enough storage weight capacity!');
            return;
        }
        equipment.carriedItems.splice(idx, 1);
        depositItemToStorage(target, it);
        notifyEquipmentChanged({ kind: 'store_carried_item', item: it });
        showToast(`Stored ${formatItemTitle(it)} in ${target.label || 'Storage'}`);
        render();
    };

    const equipOrSwapStoredBike = (uid) => {
        if (!allowBikes) return;
        const list = getStorageItems(target);
        const storedBike = list.find(it => it && it.uid === uid && it.itemType === 'hoverbike');
        if (!storedBike) return;

        const curBack = equipment.back;
        if (curBack) {
            if (bike.on) {
                showToast('Dismount your current hoverbike before swapping!');
                return;
            }
            if (Array.isArray(curBack.storedItems) && curBack.storedItems.length > 0) {
                showToast('Unload your current hoverbike cargo into storage before swapping!');
                return;
            }
            if (!canFitInStorageTarget(target, curBack, storedBike)) {
                showToast('Not enough storage capacity to swap your current hoverbike into this space!');
                return;
            }
            forceStowBike(true);
            withdrawItemFromStorage(target, uid);
            depositItemToStorage(target, curBack);
            equipment.back = storedBike;
            applyStowedBatteryRecharge(storedBike);
            notifyEquipmentChanged({ kind: 'swap_back_bike', item: storedBike, stored: curBack });
            showToast(`Equipped ${formatItemTitle(storedBike)} • Crated ${formatItemTitle(curBack)} in storage`);
        } else {
            withdrawItemFromStorage(target, uid);
            equipment.back = storedBike;
            applyStowedBatteryRecharge(storedBike);
            notifyEquipmentChanged({ kind: 'equip_stored_bike', item: storedBike });
            showToast(`Equipped ${formatItemTitle(storedBike)} onto your Back slot`);
        }
        render();
    };

    const loadStoredToBikeCargo = (uid) => {
        const curBack = equipment.back;
        if (!curBack || !bike.deployed || bike.cyl !== player.cylinder) {
            showToast('Place your hoverbike down ([B]) before loading crates into its cargo slots!');
            return;
        }
        const cInfo = getHoverbikeFreeCargoSlots(curBack);
        if (cInfo.freeSlots <= 0) {
            showToast('No free Cargo Mod slots on your equipped hoverbike!');
            return;
        }
        const removed = withdrawItemFromStorage(target, uid);
        if (!removed) return;
        curBack.storedItems.push(removed);
        notifyEquipmentChanged({ kind: 'load_bike_cargo', item: removed });
        showToast(`Loaded ${formatItemTitle(removed)} into ${curBack.modelName} cargo (${cInfo.usedSlots + 1}/${cInfo.maxSlots})`);
        render();
    };

    const takeStoredPersonalItem = (uid) => {
        const removed = withdrawItemFromStorage(target, uid);
        if (!removed) return;
        equipment.carriedItems.push(removed);
        notifyEquipmentChanged({ kind: 'take_stored_item', item: removed });
        showToast(`Picked up ${formatItemTitle(removed)}`);
        render();
    };

    const render = () => {
        if (!bodyEl) return;
        const storedList = getStorageItems(target);
        const usedKg = Number(getStorageMassKg(target)) || 0;
        const capKg = Number(getStorageCapacityKg(target)) || 0;
        const maxItems = getStorageMaxItems(target);
        const fillPct = capKg > 0 ? Math.min(100, Math.round((usedKg / capKg) * 100)) : 0;

        const curBack = equipment.back;
        const bikeCargo = getHoverbikeFreeCargoSlots(curBack);
        const bikeDeployedHere = Boolean(curBack && bike.deployed && bike.cyl === player.cylinder);
        const loadedCargo = curBack && Array.isArray(curBack.storedItems) ? curBack.storedItems : [];
        const handItems = equipment.carriedItems || [];

        let backSectionHtml = '';
        if (!allowBikes) {
            backSectionHtml =
                `<div class="bg-slate-900/75 rounded-xl p-3 border border-amber-400/35 text-[11px] text-slate-300 space-y-1.5 leading-snug">` +
                    `<div><b class="text-amber-300">Compact Entry Closet (1 Personal Box Max — ${capKg} kg):</b> Hoverbikes are too large for apartment closets.</div>` +
                    `<div class="text-sky-200/90"><b>How to put your Back-slot hoverbike into storage:</b> Walk up to the glowing <b>Storage Terminal</b> inside your leased <b>Orbital Vault</b> (Unit T1-01 / T2-01 / T3-01) or the <b>Workbench</b> inside an <b>Owned House Garage</b>, press <b>[E]</b>, and click <b>Store Bike from Back → Crate</b>.</div>` +
                `</div>`;
        } else if (curBack && curBack.itemType === 'hoverbike') {
            const canStore = !bike.on && loadedCargo.length === 0 && canFitInStorageTarget(target, curBack);
            const storeHint = bike.on
                ? 'Dismount First'
                : loadedCargo.length > 0
                    ? 'Unload Cargo First'
                    : !canFitInStorageTarget(target, curBack)
                        ? 'Storage Full'
                        : 'Store Bike from Back → Crate';

            const deployedNote = bike.deployed && !bike.on
                ? `<div class="text-[10px] text-sky-300 mt-0.5">Currently placed outside — clicking store will auto-pack it straight into a crate here.</div>`
                : `<div class="text-[10px] text-slate-400 mt-0.5">Takes this hoverbike off your back and spawns a physical 3D shipping crate on the floor here.</div>`;

            const cargoRows = loadedCargo.length
                ? `<div class="mt-2.5 pt-2 border-t border-slate-800 space-y-1.5">` +
                    `<div class="flex items-center justify-between text-[10px]">` +
                        `<span class="font-bold uppercase tracking-wider text-amber-300">Loaded Bike Cargo (${loadedCargo.length}/${bikeCargo.maxSlots})</span>` +
                        `<button type="button" data-unload-all class="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/40 text-amber-200 font-bold cursor-pointer transition">Unload All to Crates</button>` +
                    `</div>` +
                    loadedCargo.map(ci =>
                        `<div class="flex items-center justify-between gap-2 bg-slate-950/75 rounded-lg px-2.5 py-1.5 border border-slate-800">` +
                            `<div class="min-w-0">` +
                                `<div class="text-[11px] font-semibold text-amber-100 truncate">${formatItemTitle(ci)}</div>` +
                                `<div class="text-[10px] mono text-slate-400">${formatItemSub(ci)}</div>` +
                            `</div>` +
                            `<button type="button" data-unload-cargo="${ci.uid}" class="px-2 py-1 rounded-lg bg-sky-500/25 hover:bg-sky-500/40 border border-sky-400/45 text-[10px] font-bold text-sky-100 shrink-0 cursor-pointer transition">Unload to Crate</button>` +
                        `</div>`
                    ).join('') +
                  `</div>`
                : (bikeCargo.maxSlots > 0
                    ? `<div class="mt-1.5 text-[10px] text-slate-400">Cargo Mod Ready: <b class="text-amber-300">0 / ${bikeCargo.maxSlots}</b> slots used${bikeDeployedHere ? ' (load stored hoverbikes below to haul them).' : ' — press <b class="text-sky-300">[B]</b> to place your bike down before loading cargo.'}</div>`
                    : '');

            backSectionHtml =
                `<div class="bg-slate-900/85 rounded-xl p-3.5 border border-sky-400/45 space-y-2">` +
                    `<div class="flex flex-wrap items-center justify-between gap-2">` +
                        `<div class="min-w-0">` +
                            `<div class="text-[10px] font-bold uppercase tracking-wider text-sky-300">Equipped on Your Back</div>` +
                            `<div class="text-sm font-bold text-white truncate">${formatItemTitle(curBack)}</div>` +
                            `<div class="text-[10px] mono text-slate-400">${formatItemSub(curBack)}</div>` +
                        `</div>` +
                        `<button type="button" data-store-back ${canStore ? '' : 'disabled'} class="px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 border transition ${
                            canStore
                                ? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white border-amber-300/60 shadow-md shadow-amber-500/20 cursor-pointer'
                                : 'bg-slate-800 text-slate-500 border-slate-700 cursor-not-allowed'
                        }">${storeHint}</button>` +
                    `</div>` +
                    deployedNote +
                    cargoRows +
                `</div>`;
        } else {
            backSectionHtml =
                `<div class="bg-slate-900/60 rounded-xl p-3 border border-dashed border-slate-700 text-[11px] text-slate-400">` +
                    `<b class="text-slate-200">Back Slot Empty</b> — Equip any crated hoverbike below onto your back, or buy a new one at Solstice Galleria Suite 101.` +
                `</div>`;
        }

        let handSectionHtml = '';
        if (handItems.length) {
            handSectionHtml =
                `<div class="bg-slate-900/75 rounded-xl p-3 border border-slate-700/70 space-y-1.5">` +
                    `<div class="text-[10px] font-bold uppercase tracking-wider text-slate-300">Hand-Carried Personal Items (${handItems.length})</div>` +
                    handItems.map(it => {
                        const fits = canFitInStorageTarget(target, it);
                        return (
                            `<div class="flex items-center justify-between gap-2 bg-slate-950/70 rounded-lg px-2.5 py-1.5 border border-slate-800">` +
                                `<div class="min-w-0">` +
                                    `<div class="text-xs font-semibold text-white truncate">${formatItemTitle(it)}</div>` +
                                    `<div class="text-[10px] mono text-slate-400">${formatItemSub(it)}</div>` +
                                `</div>` +
                                `<button type="button" data-store-hand="${it.uid}" ${fits ? '' : 'disabled'} class="px-2.5 py-1 rounded-lg border text-[10px] font-bold shrink-0 transition ${
                                    fits
                                        ? 'bg-sky-500/25 hover:bg-sky-500/40 border-sky-400/45 text-sky-100 cursor-pointer'
                                        : 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed'
                                }">${fits ? 'Store in Box' : 'Full'}</button>` +
                            `</div>`
                        );
                    }).join('') +
                `</div>`;
        }

        let storedBodyHtml = '';
        if (!storedList.length) {
            storedBodyHtml =
                `<div class="text-[11px] text-slate-500 bg-slate-950/55 rounded-lg px-3 py-3 border border-slate-800 text-center">` +
                    (isApt
                        ? `Closet shelf is empty (0 / 1 personal box).`
                        : `No crates stored here yet. Click "Store Bike from Back → Crate" above, unload bike cargo, or deliver new hoverbikes from Solstice Galleria Suite 101!`) +
                `</div>`;
        } else {
            storedBodyHtml = storedList.map(it => {
                const isBike = it.itemType === 'hoverbike';
                const badge = isBike
                    ? '<span class="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-orange-500/20 text-orange-200 border border-orange-400/40">Hoverbike Crate</span>'
                    : '<span class="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-slate-800 text-slate-300 border border-slate-700">Storage Box</span>';

                const actions = [];
                if (isBike && allowBikes) {
                    const swapBlocked = curBack && (bike.on || loadedCargo.length > 0);
                    actions.push(
                        `<button type="button" data-equip-stored="${it.uid}" ${swapBlocked ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg text-[10px] font-bold border transition ${
                            swapBlocked
                                ? 'bg-slate-800 text-slate-500 border-slate-700 cursor-not-allowed'
                                : 'bg-emerald-500/25 hover:bg-emerald-500/40 text-emerald-100 border-emerald-400/45 cursor-pointer'
                        }">${curBack ? 'Swap to Back' : 'Equip to Back'}</button>`
                    );
                    if (bikeCargo.freeSlots > 0) {
                        actions.push(
                            bikeDeployedHere
                                ? `<button type="button" data-load-cargo="${it.uid}" class="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-amber-500/25 hover:bg-amber-500/40 text-amber-100 border border-amber-400/45 cursor-pointer transition">Load to ${curBack.modelName} Cargo</button>`
                                : `<button type="button" disabled class="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-slate-800 text-amber-200/70 border border-slate-700 cursor-not-allowed">Place Bike ([B]) to Load</button>`
                        );
                    }
                } else {
                    actions.push(
                        `<button type="button" data-take-hand="${it.uid}" class="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-emerald-500/25 hover:bg-emerald-500/40 text-emerald-100 border border-emerald-400/45 cursor-pointer transition">Take (Hand Carry)</button>`
                    );
                    if (bikeCargo.freeSlots > 0) {
                        actions.push(
                            bikeDeployedHere
                                ? `<button type="button" data-load-cargo="${it.uid}" class="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-amber-500/25 hover:bg-amber-500/40 text-amber-100 border border-amber-400/45 cursor-pointer transition">Load to Bike Cargo</button>`
                                : `<button type="button" disabled class="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-slate-800 text-amber-200/70 border border-slate-700 cursor-not-allowed">Place Bike ([B]) to Load</button>`
                        );
                    }
                }

                return (
                    `<div class="bg-slate-950/75 rounded-xl p-2.5 border border-slate-800 flex flex-wrap items-center justify-between gap-2">` +
                        `<div class="min-w-0">` +
                            `<div class="flex items-center gap-1.5 flex-wrap">` +
                                `<span class="text-xs font-bold text-white truncate">${formatItemTitle(it)}</span>` +
                                badge +
                            `</div>` +
                            `<div class="text-[10px] mono text-slate-400 mt-0.5">${formatItemSub(it)}</div>` +
                        `</div>` +
                        `<div class="flex items-center gap-1.5 flex-wrap shrink-0">${actions.join('')}</div>` +
                    `</div>`
                );
            }).join('');
        }

        const countLabel = isApt
            ? `PERSONAL BOX: <b class="text-sky-300">${storedList.length} / ${maxItems}</b>`
            : `PHYSICAL CRATES: <b class="text-sky-300">${storedList.length}</b>`;

        bodyEl.innerHTML =
            `<div class="space-y-3 max-h-[68vh] overflow-y-auto pr-1">` +
                `<div class="bg-slate-950/75 rounded-xl p-3 border border-slate-700/70 space-y-1.5">` +
                    `<div class="flex items-center justify-between text-[11px] mono">` +
                        `<span class="text-slate-300">${countLabel}</span>` +
                        `<span class="text-slate-300">MASS: <b class="text-emerald-300">${usedKg.toLocaleString()} / ${capKg.toLocaleString()} kg</b> (${fillPct}%)</span>` +
                    `</div>` +
                    `<div class="w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-800">` +
                        `<div class="h-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all duration-200" style="width:${fillPct}%"></div>` +
                    `</div>` +
                `</div>` +

                backSectionHtml +
                handSectionHtml +

                `<div class="bg-slate-900/75 rounded-xl p-3 border border-slate-700/70 space-y-2">` +
                    `<div class="flex items-center justify-between">` +
                        `<span class="text-[10px] font-bold uppercase tracking-wider text-slate-300">${isApt ? 'Closet Shelf Box' : 'Stored Crates &amp; Boxes'}</span>` +
                        `<span class="text-[10px] text-slate-400">Live 3D Synced</span>` +
                    `</div>` +
                    `<div class="space-y-2">${storedBodyHtml}</div>` +
                `</div>` +
            `</div>`;

        const storeBackBtn = bodyEl.querySelector('[data-store-back]');
        if (storeBackBtn) storeBackBtn.addEventListener('click', storeEquippedBike);

        const unloadAllBtn = bodyEl.querySelector('[data-unload-all]');
        if (unloadAllBtn) unloadAllBtn.addEventListener('click', unloadAllBikeCargo);

        bodyEl.querySelectorAll('[data-unload-cargo]').forEach(btn => {
            btn.addEventListener('click', () => unloadBikeCargoItem(btn.getAttribute('data-unload-cargo')));
        });
        bodyEl.querySelectorAll('[data-store-hand]').forEach(btn => {
            btn.addEventListener('click', () => storeHandItem(btn.getAttribute('data-store-hand')));
        });
        bodyEl.querySelectorAll('[data-equip-stored]').forEach(btn => {
            btn.addEventListener('click', () => equipOrSwapStoredBike(btn.getAttribute('data-equip-stored')));
        });
        bodyEl.querySelectorAll('[data-load-cargo]').forEach(btn => {
            btn.addEventListener('click', () => loadStoredToBikeCargo(btn.getAttribute('data-load-cargo')));
        });
        bodyEl.querySelectorAll('[data-take-hand]').forEach(btn => {
            btn.addEventListener('click', () => takeStoredPersonalItem(btn.getAttribute('data-take-hand')));
        });
    };

    openDevicePanel({
        id: 'storage_transfer',
        title: target.label || 'Physical Crate Storage',
        subtitle: target.subtitle || 'Manage Stored Crates & Boxes',
        widthClass: 'max-w-xl',
        buildBody: (container) => {
            bodyEl = container;
            render();
        },
        onUpdate: () => {}
    });
}