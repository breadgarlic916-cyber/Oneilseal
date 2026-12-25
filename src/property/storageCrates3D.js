/**
 * File: src/property/storageCrates3D.js
 * Physical 3D Storage Crate & Personal Shipping Box Mesh Builder + Live Anchor Sync
 *
 * Extracted from `src/property/storageBoxes.js`:
 *  - Stored hoverbikes spawn heavy wood-and-steel transport crates on pallet runners,
 *    color-striped to match each hoverbike's frame livery.
 *  - Compact stored personal items spawn neatly stacked shipping boxes scaled by mass.
 *  - Registers automatically with `storageLogic.js` so every deposit/withdrawal updates
 *    visible 3D crates in real time.
 */

import * as THREE from 'three';
import { computeHoverbikeStats } from '../vehicles/hoverbike.js';
import { getStorageItems, registerStorageSyncHook } from './storageLogic.js';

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

/**
 * Rebuild all physical 3D shipping crates & personal boxes inside `anchorGroup` for `target`.
 */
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

/**
 * Refresh every active in-scene 3D storage crate anchor (pruning unloaded interiors).
 */
export function refreshLiveStorageAnchors() {
    for (const [anchorGroup, rec] of Array.from(liveStorageAnchors.entries())) {
        if (!anchorGroup || !isAnchorInScene(anchorGroup)) {
            liveStorageAnchors.delete(anchorGroup);
            continue;
        }
        syncStorageBoxesInGroup(anchorGroup, rec.target, rec.zone);
    }
}

registerStorageSyncHook(refreshLiveStorageAnchors);