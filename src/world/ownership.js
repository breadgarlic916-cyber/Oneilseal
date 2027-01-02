/**
 * Property Ownership, Real Estate Market, Storage Leasing, Home Wayfinder Targets & Door Access Control
 *
 * Cylinder Housing & Storage Rules:
 *  - Players begin with a randomly assigned starter apartment in Valley 0's starting city.
 *  - ~30% of residential houses are deterministically listed For Sale via front-yard signs:
 *      * 1-Story House:  80,000 Aero
 *      * 2-Story House: 240,000 Aero
 *  - Buying ANY house immediately suspends access to your starter apartment; you keep every
 *    house you purchase (even when buying additional houses) until you choose to sell it.
 *  - Houses can be sold back at their front-yard sign provided no owned personal property
 *    remains inside (`getBuildingPropertyCount(key) === 0`). Selling your LAST house
 *    automatically restores access to your assigned starter apartment!
 *  - Orbital Vault Moving & Storage spans 3 dedicated floors (one per tier):
 *      * Floor 1 (Tier 1): Single-Home Vault (~115 m²) — fits a full 1-story house move
 *      * Floor 2 (Tier 2): Two-Story Estate Vault (~336 m²) — fits a full 2-story house move
 *      * Floor 3 (Tier 3): Sovereign Penthouse Vault (~2,450 m²) — exclusive full-floor VIP vault
 *    Only ONE storage space may be owned at a time; upgrading transfers belongings seamlessly
 *    into the new tier and immediately locks your previous storage unit.
 */

import { CONFIG } from '../config.js';
import { home, economy } from '../state.js';
import { mulberry } from '../math.js';
import { showToast, updateEconomyHud } from '../ui/hud.js';

export const HOUSE_PRICES = {
    1: 80000,
    2: 240000
};

export const HOUSE_SELL_REFUND_RATE = 1.0;

export const STORAGE_TIERS = {
    1: {
        tier: 1,
        name: 'Tier 1 • Single-Home Vault',
        shortName: 'Single-Home Vault',
        unitId: 'storage_t1',
        unitLabel: 'Unit T1-01',
        floorLabel: 'Floor 1 (Ground)',
        wing: 'Floor 1 • West Wing',
        sizeText: '12.5 m × 9.2 m (115 m²)',
        price: 4500,
        desc: 'Dedicated ground-floor residential vault sized to store an entire 1-story house worth of furniture and belongings during a move.'
    },
    2: {
        tier: 2,
        name: 'Tier 2 • Estate Moving Vault',
        shortName: 'Estate Moving Vault',
        unitId: 'storage_t2',
        unitLabel: 'Unit T2-01',
        floorLabel: 'Floor 2 (Freight Elevator / Stairs)',
        wing: 'Floor 2 • West Estate Bay',
        sizeText: '18.0 m × 18.7 m (336 m²)',
        price: 18000,
        desc: 'Spacious second-floor climate-controlled vault engineered to hold an entire 2-story house plus garage gear with room to spare.'
    },
    3: {
        tier: 3,
        name: 'Tier 3 • Sovereign Penthouse Vault',
        shortName: 'Sovereign Penthouse',
        unitId: 'storage_t3',
        unitLabel: 'Penthouse T3-01',
        floorLabel: 'Floor 3 (Exclusive Top Floor)',
        wing: 'Floor 3 • Entire Top-Floor Deck',
        sizeText: '65.3 m × 37.5 m (2,450 m²)',
        price: 95000,
        desc: 'The ultimate prestige storage tier: an entire private panoramic top-floor showroom with cylinder skyline views, owner lounge, and virtually limitless capacity.'
    }
};

const ownershipListeners = new Set();

export function registerOwnershipListener(fn) {
    if (typeof fn === 'function') ownershipListeners.add(fn);
}

function notifyOwnershipChanged(eventInfo = {}) {
    for (const fn of ownershipListeners) {
        try {
            fn(eventInfo);
        } catch (err) {
            console.error('Ownership listener error:', err);
        }
    }
}

/**
 * Canonical unique key matching `interiors.js` (`normalizeCityTarget`).
 */
export function getBuildingKey(bldg) {
    if (!bldg) return '';
    if (bldg._key) return bldg._key;
    if (bldg.c) {
        return `${bldg.c.cyl}|city|${bldg.c.seed}|${bldg.seed}|${bldg.type}`;
    }
    return '';
}

/**
 * Every residential house is listed For Sale until purchased by the player.
 */
export function isHouseForSale(bldg) {
    if (!bldg || bldg.type !== 'house') return false;
    return !ownsBuilding(getBuildingKey(bldg));
}

export function getHousePrice(bldg) {
    if (!bldg || bldg.type !== 'house') return HOUSE_PRICES[1];
    return bldg.floors >= 2 ? HOUSE_PRICES[2] : HOUSE_PRICES[1];
}

export function getHouseSellValue(bldg) {
    return Math.round(getHousePrice(bldg) * HOUSE_SELL_REFUND_RATE);
}

/**
 * Pick a random apartment building and random apartment room inside `city`,
 * record it as `home.starterApt`, and return exact world spawn coordinates inside that unit.
 */
export function assignStarterApartment(city) {
    if (!city || !city.buildings || !city.buildings.length) return null;

    const apartments = city.buildings.filter(b =>
        (b.type === 'apartment' && b.floors >= 2) || b.overwalkModuleId === 'm3_apartments'
    );
    const pool = apartments.length ? apartments : city.buildings.filter(b => b.type === 'apartment');
    if (!pool.length) return null;

    const bldg = pool[Math.floor(Math.random() * pool.length)];
    const buildingKey = getBuildingKey(bldg);
    const ca = Math.cos(city.a);
    const sa = Math.sin(city.a);
    const originS = bldg.originS != null ? bldg.originS : (city.sc + bldg.lx * ca - bldg.ly * sa);
    const originZ = bldg.originZ != null ? bldg.originZ : (city.zc + bldg.lx * sa + bldg.ly * ca);

    // Overwalk City M3 Courtyard Apartments: place player cleanly inside a real walk-in Floor 1/2 suite!
    if (bldg.overwalkModuleId === 'm3_apartments') {
        const suites = [
            { unitNum: 101, floor: 0, lx: -15.34, lz: -15.80, y: 5.04, dlx: 0, dlz: -1 },
            { unitNum: 201, floor: 1, lx: -15.34, lz: -15.80, y: 8.84, dlx: 0, dlz: -1 },
            { unitNum: 202, floor: 1, lx:   0.00, lz: -15.80, y: 8.84, dlx: 0, dlz: -1 },
            { unitNum: 203, floor: 1, lx:  15.34, lz: -15.80, y: 8.84, dlx: 0, dlz: -1 }
        ];
        const pick = suites[Math.floor(Math.random() * suites.length)];
        const ws = originS + pick.lx * ca - pick.lz * sa;
        const wz = originZ + pick.lx * sa + pick.lz * ca;
        const dirS = pick.dlx * ca - pick.dlz * sa;
        const dirZ = pick.dlx * sa + pick.dlz * ca;
        const starterApt = {
            citySeed: city.seed,
            cyl: city.cyl,
            v: city.v,
            thv: city.thv,
            buildingKey,
            building: bldg,
            bldgS: originS,
            bldgZ: originZ,
            frontS: bldg.frontS != null ? bldg.frontS : originS,
            frontZ: bldg.frontZ != null ? bldg.frontZ : originZ,
            baseH: city.baseH || 8.0,
            bldgH: bldg.h || 13.8,
            unitNum: pick.unitNum,
            unitId: `apt_${pick.unitNum}`,
            floor: pick.floor,
            theta: city.thv + ws / CONFIG.RADIUS,
            z: wz,
            absElev: (city.baseH || 8.0) + pick.y,
            yaw: Math.atan2(dirS, dirZ)
        };
        home.starterApt = starterApt;
        return starterApt;
    }

    // Match `buildApartmentInterior()` deterministic layout math exactly
    const rnd = mulberry(bldg.seed * 31 + 207);
    const mirror = rnd() < 0.5 ? 1 : -1;
    const f = bldg.facing || 1;
    const hw = bldg.w / 2;
    const hd = bldg.d / 2;
    const extT = 0.24;
    const yBase = 0.28;
    const fH = bldg.floorH || 3.4;
    const corrHW = 1.65;
    const lobbyZ = hd - 8.6;
    const unitStartZ = -hd + extT;
    const unitEndZ = lobbyZ;
    const unitCountSide = Math.max(2, Math.floor((unitEndZ - unitStartZ) / 10.8));
    const unitLen = (unitEndZ - unitStartZ) / unitCountSide;

    const floor = Math.floor(Math.random() * bldg.floors);
    const side = Math.random() < 0.5 ? -1 : 1;
    const unitIdx = Math.floor(Math.random() * unitCountSide);
    const unitNum = (floor + 1) * 100 + unitIdx * 2 + (side > 0 ? 1 : 2);
    const unitId = `apt_${unitNum}`;

    // Safe open foyer/living-room floor spot inside the assigned apartment unit
    const wallUX = side * corrHW;
    const outerUX = side * (hw - extT);
    const uW = Math.abs(outerUX - wallUX) - 0.10;
    const inOff = Math.min(2.05, Math.max(1.15, (uW - 3.0) * 0.55));
    const z0 = unitStartZ + unitIdx * unitLen;

    const spawnUX = wallUX + side * inOff;
    const spawnUZ = z0 + Math.min(2.75, unitLen * 0.26);
    const spawnLocalY = yBase + floor * fH + 0.04;

    const lx = mirror * spawnUX;
    const lz = f * spawnUZ;
    const ws = originS + lx * ca - lz * sa;
    const wz = originZ + lx * sa + lz * ca;

    // Face from the apartment foyer inward toward the living room & exterior windows
    const dlx = mirror * side;
    const dlz = f * 0.42;
    const dirS = dlx * ca - dlz * sa;
    const dirZ = dlx * sa + dlz * ca;
    const yaw = Math.atan2(dirS, dirZ);

    const theta = city.thv + ws / CONFIG.RADIUS;
    const absElev = (city.baseH || 8.0) + spawnLocalY;

    const starterApt = {
        citySeed: city.seed,
        cyl: city.cyl,
        v: city.v,
        thv: city.thv,
        buildingKey,
        building: bldg,
        bldgS: originS,
        bldgZ: originZ,
        frontS: bldg.frontS != null ? bldg.frontS : originS,
        frontZ: bldg.frontZ != null ? bldg.frontZ : originZ,
        baseH: city.baseH || 8.0,
        bldgH: bldg.h || 14.0,
        unitNum,
        unitId,
        floor,
        theta,
        z: wz,
        absElev,
        yaw
    };

    home.starterApt = starterApt;
    return starterApt;
}

/**
 * Return the ordered list of currently accessible Home Wayfinder Beacon targets:
 *  - If owning 1+ houses -> all owned houses (with saved world coords so they work at any distance!)
 *  - If owning 0 houses  -> your assigned Starter Apartment
 */
export function getActiveHomeTargets() {
    if (home.ownedBuildings.size > 0) {
        const list = [];
        let idx = 0;
        for (const key of home.ownedBuildings) {
            const det = home.ownedHomeDetails.get(key);
            if (!det) continue;
            idx++;
            const numTag = home.ownedBuildings.size > 1 ? ` #${idx}` : '';
            list.push({
                kind: 'house',
                key,
                label: `${det.label}${numTag}`,
                shortLabel: home.ownedBuildings.size > 1 ? `House #${idx}` : 'House',
                cyl: det.cyl,
                v: det.v,
                thv: det.thv,
                s: det.s,
                z: det.z,
                frontS: det.frontS,
                frontZ: det.frontZ,
                baseH: det.baseH,
                h: det.h
            });
        }
        if (list.length) return list;
    }

    if (home.starterApt) {
        const a = home.starterApt;
        return [{
            kind: 'starter_apt',
            key: a.buildingKey,
            label: `Apt ${a.unitNum} (Floor ${a.floor + 1})`,
            shortLabel: `Apt ${a.unitNum}`,
            cyl: a.cyl,
            v: a.v,
            thv: a.thv,
            s: a.bldgS,
            z: a.bldgZ,
            frontS: a.frontS,
            frontZ: a.frontZ,
            baseH: a.baseH,
            h: a.bldgH
        }];
    }

    return [];
}

/**
 * Returns true if `(bldg, unitId)` is the player's assigned starter apartment (even if suspended).
 */
export function isStarterApartmentUnit(bldg, unitId) {
    if (!home.starterApt || !bldg || !unitId) return false;
    return home.starterApt.buildingKey === getBuildingKey(bldg) && home.starterApt.unitId === unitId;
}

/**
 * Starter apartment access is active ONLY while the player owns zero houses.
 */
export function hasStarterApartmentAccess() {
    return Boolean(home.starterApt) && home.ownedBuildings.size === 0;
}

export function ownsBuilding(buildingKey) {
    if (!buildingKey) return false;
    return home.ownedBuildings.has(buildingKey);
}

export function hasApartmentUnitAccess(buildingKey, unitId) {
    if (!buildingKey || !unitId) return false;
    if (
        home.starterApt &&
        home.starterApt.buildingKey === buildingKey &&
        home.starterApt.unitId === unitId
    ) {
        return hasStarterApartmentAccess();
    }
    return home.ownedUnits.has(`${buildingKey}|${unitId}`);
}

export function hasStorageUnitAccess(facilityKey, unitId) {
    if (!home.storageLease || !facilityKey || !unitId) return false;
    return home.storageLease.facilityKey === facilityKey && home.storageLease.unitId === unitId;
}

/**
 * Future personal-property hooks (returns 0 until ownable items/furniture are implemented).
 */
export function getBuildingPropertyCount(buildingKey) {
    const list = home.buildingItems.get(buildingKey);
    return list ? list.length : 0;
}

export function getStoragePropertyCount() {
    return home.storageItems ? home.storageItems.length : 0;
}

/**
 * Purchase a For-Sale house (`80,000` for 1-Story, `240,000` for 2-Story).
 * Buying your first house automatically revokes access to your assigned starter apartment.
 */
export function buyHouse(bldg) {
    if (!bldg || bldg.type !== 'house') {
        return { ok: false, message: 'Invalid residential property.' };
    }
    const key = getBuildingKey(bldg);
    if (ownsBuilding(key)) {
        return { ok: false, message: 'You already own this house.' };
    }
    if (!isHouseForSale(bldg)) {
        return { ok: false, message: 'This residence is not currently listed for sale.' };
    }

    const price = getHousePrice(bldg);
    if (economy.aero < price) {
        const short = (price - economy.aero).toLocaleString();
        showToast(`Insufficient funds — need ${short} more Aero`);
        return { ok: false, message: `Need ${short} more Aero.` };
    }

    const hadNoHouses = home.ownedBuildings.size === 0;
    economy.aero -= price;
    home.ownedBuildings.add(key);

    // Save exact world coordinates so the Home Sky-Beacon can always find this house from anywhere!
    const c = bldg.c;
    const ca = c ? Math.cos(c.a) : 1;
    const sa = c ? Math.sin(c.a) : 0;
    const originS = bldg.originS != null ? bldg.originS : (c ? c.sc + bldg.lx * ca - bldg.ly * sa : 0);
    const originZ = bldg.originZ != null ? bldg.originZ : (c ? c.zc + bldg.lx * sa + bldg.ly * ca : 0);
    home.ownedHomeDetails.set(key, {
        key,
        label: bldg.label || 'House',
        cyl: c ? c.cyl : 'A',
        v: c ? c.v : 0,
        thv: c ? c.thv : 0,
        citySeed: c ? c.seed : null,
        blkKey: bldg.blkKey || null,
        plotIndex: bldg.plotIndex != null ? bldg.plotIndex : 0,
        s: originS,
        z: originZ,
        frontS: bldg.frontS != null ? bldg.frontS : originS,
        frontZ: bldg.frontZ != null ? bldg.frontZ : originZ,
        baseH: c ? (c.baseH || 8.0) : (bldg.baseH || 8.0),
        h: (bldg.h || 6.5) + 2.6
    });

    updateEconomyHud();

    const aptNote = hadNoHouses && home.starterApt
        ? ` Starter Apt ${home.starterApt.unitNum} access relinquished.`
        : '';
    const msg = `Purchased ${bldg.label} for ${price.toLocaleString()} Aero!${aptNote}`;
    showToast(msg);
    notifyOwnershipChanged({ kind: 'buy_house', buildingKey: key, bldg });
    return { ok: true, message: msg };
}

/**
 * Sell an owned house back at its yard sign (blocked if owned personal property is inside).
 * Selling your LAST remaining house automatically restores access to your assigned starter apartment!
 */
export function sellHouse(bldg) {
    if (!bldg || bldg.type !== 'house') {
        return { ok: false, message: 'Invalid residential property.' };
    }
    const key = getBuildingKey(bldg);
    if (!ownsBuilding(key)) {
        return { ok: false, message: 'You do not own this house.' };
    }

    const propCount = getBuildingPropertyCount(key);
    if (propCount > 0) {
        const msg = `Cannot sell — remove ${propCount} personal item(s) inside first!`;
        showToast(msg);
        return { ok: false, message: msg };
    }

    const refund = getHouseSellValue(bldg);
    home.ownedBuildings.delete(key);
    home.ownedHomeDetails.delete(key);
    economy.aero += refund;
    updateEconomyHud();

    const restoredApt = home.ownedBuildings.size === 0 && home.starterApt;
    const aptNote = restoredApt
        ? ` Access to Starter Apt ${home.starterApt.unitNum} restored!`
        : '';
    const msg = `Sold ${bldg.label} for +${refund.toLocaleString()} Aero.${aptNote}`;
    showToast(msg);
    notifyOwnershipChanged({ kind: 'sell_house', buildingKey: key, bldg });
    return { ok: true, message: msg };
}

/**
 * Reconcile all player-owned houses inside `city` after a live block edit, plot count change,
 * custom Master Architect house build, or city layout style switch.
 * Guarantees that if the player owns a house on block `blkKey`, they ALWAYS retain ownership
 * of a house on that same block, stored items migrate seamlessly, and the Home Sky-Beacon
 * points straight to the updated house!
 */
export function reconcileOwnedHomesForCity(city) {
    if (!city || !city.buildings || !home.ownedBuildings.size) return false;
    const houses = city.buildings.filter(b => b.type === 'house');
    if (!houses.length) return false;

    const ca = Math.cos(city.a);
    const sa = Math.sin(city.a);
    const makeDetails = (key, bldg) => {
        const originS = bldg.originS != null ? bldg.originS : (city.sc + bldg.lx * ca - bldg.ly * sa);
        const originZ = bldg.originZ != null ? bldg.originZ : (city.zc + bldg.lx * sa + bldg.ly * ca);
        return {
            key,
            label: bldg.label || 'House',
            cyl: city.cyl,
            v: city.v,
            thv: city.thv,
            citySeed: city.seed,
            blkKey: bldg.blkKey || null,
            plotIndex: bldg.plotIndex != null ? bldg.plotIndex : 0,
            s: originS,
            z: originZ,
            frontS: bldg.frontS != null ? bldg.frontS : originS,
            frontZ: bldg.frontZ != null ? bldg.frontZ : originZ,
            baseH: (city.baseH || 8.0) + (bldg.elevOff || 0),
            h: (bldg.h || 6.5) + 2.6
        };
    };

    const byKey = new Map();
    for (let i = 0; i < houses.length; i++) {
        byKey.set(getBuildingKey(houses[i]), houses[i]);
    }

    const ownedKeysSnapshot = Array.from(home.ownedBuildings);
    const claimedKeys = new Set();
    let changed = false;

    for (let i = 0; i < ownedKeysSnapshot.length; i++) {
        const oldKey = ownedKeysSnapshot[i];
        const det = home.ownedHomeDetails.get(oldKey);
        if (!det) continue;
        // Only reconcile houses belonging to THIS city
        const keyPrefix = `${city.cyl}|city|${city.seed}|`;
        const belongsToCity = oldKey.startsWith(keyPrefix) || (det.cyl === city.cyl && det.citySeed === city.seed);
        if (!belongsToCity) continue;

        // 1. Exact key still present on the SAME block -> refresh coordinates, height & label
        const exactMatch = byKey.get(oldKey);
        if (exactMatch && (!det.blkKey || exactMatch.blkKey === det.blkKey) && !claimedKeys.has(oldKey)) {
            claimedKeys.add(oldKey);
            home.ownedHomeDetails.set(oldKey, makeDetails(oldKey, exactMatch));
            changed = true;
            continue;
        }

        // 2. Find live houses on the SAME residential block (`det.blkKey`), matching NEAREST PHYSICAL `(s, z)`
        //    first so applying Master Architect changes NEVER moves your owned house to another spot on the block!
        let targetHouse = null;
        if (det.blkKey) {
            const onBlock = houses.filter(b => b.blkKey === det.blkKey && !claimedKeys.has(getBuildingKey(b)));
            if (onBlock.length) {
                if (det.s != null && det.z != null) {
                    let bestD = Infinity;
                    for (let bi = 0; bi < onBlock.length; bi++) {
                        const hb = onBlock[bi];
                        const os = hb.originS != null ? hb.originS : (city.sc + hb.lx * ca - hb.ly * sa);
                        const oz = hb.originZ != null ? hb.originZ : (city.zc + hb.lx * sa + hb.ly * ca);
                        const d = Math.hypot(os - det.s, oz - det.z);
                        if (d < bestD) { bestD = d; targetHouse = hb; }
                    }
                } else {
                    onBlock.sort((a, b) => (a.plotIndex || 0) - (b.plotIndex || 0));
                    const wantIdx = Math.max(0, Math.min(onBlock.length - 1, det.plotIndex || 0));
                    targetHouse = onBlock.find(b => b.plotIndex === det.plotIndex) || onBlock[wantIdx];
                }
            }
        }

        // 3. Fallback (if city style switched and block keys changed): nearest unclaimed house in this city
        if (!targetHouse) {
            let bestD = Infinity;
            for (let hi = 0; hi < houses.length; hi++) {
                const hb = houses[hi];
                const hk = getBuildingKey(hb);
                if (claimedKeys.has(hk)) continue;
                const os = hb.originS != null ? hb.originS : (city.sc + hb.lx * ca - hb.ly * sa);
                const oz = hb.originZ != null ? hb.originZ : (city.zc + hb.lx * sa + hb.ly * ca);
                const d = Math.hypot(os - (det.s || city.sc), oz - (det.z || city.zc));
                if (d < bestD) { bestD = d; targetHouse = hb; }
            }
        }

        if (!targetHouse) continue;
        const newKey = getBuildingKey(targetHouse);
        claimedKeys.add(newKey);

        // Migrate ownership key & stored personal items seamlessly
        if (newKey !== oldKey) {
            home.ownedBuildings.delete(oldKey);
            home.ownedHomeDetails.delete(oldKey);
            home.ownedBuildings.add(newKey);
            if (home.buildingItems && home.buildingItems.has(oldKey)) {
                const items = home.buildingItems.get(oldKey);
                home.buildingItems.delete(oldKey);
                const existing = home.buildingItems.get(newKey) || [];
                home.buildingItems.set(newKey, [...existing, ...items]);
            }
        }
        home.ownedHomeDetails.set(newKey, makeDetails(newKey, targetHouse));
        changed = true;
    }

    if (changed) {
        notifyOwnershipChanged({ kind: 'reconcile_home', city });
    }
    return changed;
}

/**
 * Return `Set<blkKey>` of residential blocks in `city` containing at least one player-owned house.
 */
export function getOwnedBlocksInCity(city) {
    const out = new Set();
    if (!city || !city.buildings || !home.ownedBuildings.size) return out;
    for (let i = 0; i < city.buildings.length; i++) {
        const b = city.buildings[i];
        if (b.type === 'house' && b.blkKey && ownsBuilding(getBuildingKey(b))) {
            out.add(b.blkKey);
        }
    }
    return out;
}

/**
 * Return `Set<plotIndex>` of plots on block `blkKey` in `city` currently owned by the player.
 */
export function getOwnedPlotsOnBlock(city, blkKey) {
    const out = new Set();
    if (!city || !city.buildings || !blkKey || !home.ownedBuildings.size) return out;
    for (let i = 0; i < city.buildings.length; i++) {
        const b = city.buildings[i];
        if (b.type === 'house' && b.blkKey === blkKey && ownsBuilding(getBuildingKey(b))) {
            out.add(b.plotIndex != null ? b.plotIndex : 0);
        }
    }
    return out;
}

/**
 * Purchase or upgrade a single storage space at Orbital Vault Moving & Storage.
 * Only ONE storage space can be held at a time; upgrading transfers your belongings
 * into the new tier and immediately revokes access to your previous storage unit!
 */
export function leaseStorageTier(facilityTarget, tier) {
    const spec = STORAGE_TIERS[tier];
    if (!facilityTarget || !spec) {
        return { ok: false, message: 'Invalid storage tier.' };
    }
    const facilityKey = facilityTarget._key || getBuildingKey(facilityTarget);
    const prev = home.storageLease;

    if (prev && prev.facilityKey === facilityKey && prev.tier === tier) {
        return { ok: false, message: `You already own ${spec.unitLabel} here.` };
    }

    const storedCount = getStoragePropertyCount();
    if (prev && storedCount > 0 && tier < prev.tier) {
        const msg = `Move your ${storedCount} stored item(s) out before downsizing storage!`;
        showToast(msg);
        return { ok: false, message: msg };
    }

    if (economy.aero < spec.price) {
        const short = (spec.price - economy.aero).toLocaleString();
        showToast(`Insufficient funds — need ${short} more Aero`);
        return { ok: false, message: `Need ${short} more Aero.` };
    }

    economy.aero -= spec.price;
    updateEconomyHud();

    const oldLabel = prev ? `${prev.unitLabel} (${STORAGE_TIERS[prev.tier]?.shortName || 'Previous'})` : null;
    home.storageLease = {
        facilityKey,
        facilityName: facilityTarget.label || 'Orbital Vault Moving & Storage',
        tier: spec.tier,
        unitId: spec.unitId,
        unitLabel: spec.unitLabel,
        price: spec.price
    };

    const transferNote = oldLabel
        ? (storedCount > 0
            ? ` All ${storedCount} stored item(s) transferred & ${oldLabel} locked.`
            : ` Previous access to ${oldLabel} revoked.`)
        : '';
    const msg = `Acquired ${spec.name} (${spec.unitLabel} • ${spec.floorLabel}) for ${spec.price.toLocaleString()} Aero!${transferNote}`;
    showToast(msg);
    notifyOwnershipChanged({ kind: 'lease_storage', facilityKey, tier });
    return { ok: true, message: msg };
}

/**
 * Release the player's currently leased storage space (if empty).
 */
export function cancelStorageLease() {
    if (!home.storageLease) {
        return { ok: false, message: 'No active storage unit.' };
    }
    const storedCount = getStoragePropertyCount();
    if (storedCount > 0) {
        const msg = `Remove ${storedCount} personal item(s) from storage before vacating!`;
        showToast(msg);
        return { ok: false, message: msg };
    }
    const old = home.storageLease;
    home.storageLease = null;
    const msg = `Vacated ${old.unitLabel} at ${old.facilityName}.`;
    showToast(msg);
    notifyOwnershipChanged({ kind: 'cancel_storage', facilityKey: old.facilityKey });
    return { ok: true, message: msg };
}

/**
 * Evaluate whether the player can open/close `door` inside loaded interior `entry`.
 * Returns `{ allowed: boolean, isPlayerHome?: boolean, reason?: string, toast?: string }`.
 */
export function getDoorAccess(entry, door) {
    if (!door || !door.accessTag) return { allowed: true };

    const bKey = entry ? entry.key : '';

    if (door.accessTag === 'house_door') {
        if (ownsBuilding(bKey)) return { allowed: true, isPlayerHome: true };
        const forSale = entry && entry.target && isHouseForSale(entry.target);
        return {
            allowed: false,
            reason: forSale ? 'For Sale — Check Yard Sign' : 'Private Residence',
            toast: forSale
                ? `Locked — Inspect the Front Yard Sign to buy this ${entry.target.label}`
                : `Locked — Private Residence (not for sale)`
        };
    }

    if (door.accessTag === 'apt_unit') {
        if (hasApartmentUnitAccess(bKey, door.unitId)) {
            return { allowed: true, isPlayerHome: true };
        }
        if (
            home.starterApt &&
            home.starterApt.buildingKey === bKey &&
            home.starterApt.unitId === door.unitId &&
            home.ownedBuildings.size > 0
        ) {
            return {
                allowed: false,
                reason: 'Suspended (House Owned)',
                toast: `Locked — ${door.label} access is suspended while you own a house`
            };
        }
        const homeHint = hasStarterApartmentAccess() && home.starterApt
            ? ` (Your home: Apt ${home.starterApt.unitNum})`
            : '';
        return {
            allowed: false,
            reason: 'Private Unit',
            toast: `Locked — ${door.label} belongs to another resident${homeHint}`
        };
    }

    if (door.accessTag === 'tower_boss') {
        return {
            allowed: false,
            reason: 'Restricted Access',
            toast: 'Locked — Executive Suite requires executive clearance'
        };
    }

    if (door.accessTag === 'storage_unit') {
        if (hasStorageUnitAccess(bKey, door.unitId)) {
            return { allowed: true, isPlayerHome: true };
        }
        const isLeasable = door.unitId === 'storage_t1' || door.unitId === 'storage_t2' || door.unitId === 'storage_t3';
        return {
            allowed: false,
            reason: isLeasable ? 'Lease at Lobby Desk' : 'Occupied Tenant Vault',
            toast: isLeasable
                ? `Locked — Visit the Floor 1 Leasing Desk to acquire ${door.label}`
                : `Locked — ${door.label} is leased to another cylinder resident`
        };
    }

    return { allowed: true };
}

/**
 * Evaluate whether the player can operate a building's LumaStat or privacy shutters
 * (prevents toggling strangers' house/apartment blinds from outside on the sidewalk).
 */
export function canAccessZone(entry, zoneId) {
    if (!entry || !entry.target) return true;
    const type = entry.target.type;
    if (type === 'house') {
        return ownsBuilding(entry.key);
    }
    if (type === 'apartment' && zoneId && zoneId.startsWith('apt_')) {
        return hasApartmentUnitAccess(entry.key, zoneId);
    }
    return true;
}