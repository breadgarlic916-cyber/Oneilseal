/**
 * Residential Housing Ownership, Starter Apartment Assignment & Home Beacon Targets
 *
 * Cylinder Housing Rules:
 *  - Players start with a randomly assigned apartment in Valley 0's starting city.
 *  - ~30% of houses are listed For Sale (80,000 Aero 1-Story / 240,000 Aero 2-Story).
 *  - Buying any house suspends access to your starter apartment; you retain all purchased
 *    houses until you choose to sell them.
 *  - Selling your LAST house automatically restores access to your starter apartment.
 */

import { CONFIG } from '../config.js';
import { home, economy } from '../state.js';
import { mulberry } from '../math.js';
import { showToast, updateEconomyHud } from '../ui/hud.js';
import { HOUSE_PRICES, HOUSE_SELL_REFUND_RATE } from './constants.js';
import { notifyOwnershipChanged } from './events.js';

export function getBuildingKey(bldg) {
    if (!bldg) return '';
    if (bldg._key) return bldg._key;
    if (bldg.c) {
        return `${bldg.c.cyl}|city|${bldg.c.seed}|${bldg.seed}|${bldg.type}`;
    }
    return '';
}

export function isHouseForSale(bldg) {
    if (!bldg || bldg.type !== 'house') return false;
    const rnd = mulberry((bldg.seed * 2654435761) >>> 0);
    return rnd() < 0.30;
}

export function getHousePrice(bldg) {
    if (!bldg || bldg.type !== 'house') return HOUSE_PRICES[1];
    return bldg.floors >= 2 ? HOUSE_PRICES[2] : HOUSE_PRICES[1];
}

export function getHouseSellValue(bldg) {
    return Math.round(getHousePrice(bldg) * HOUSE_SELL_REFUND_RATE);
}

export function assignStarterApartment(city) {
    if (!city || !city.buildings || !city.buildings.length) return null;

    const apartments = city.buildings.filter(b => b.type === 'apartment' && b.floors >= 2);
    const pool = apartments.length ? apartments : city.buildings.filter(b => b.type === 'apartment');
    if (!pool.length) return null;

    const bldg = pool[Math.floor(Math.random() * pool.length)];
    const buildingKey = getBuildingKey(bldg);

    // Match `buildApartmentInterior()` deterministic layout math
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

    const wallUX = side * corrHW;
    const outerUX = side * (hw - extT);
    const uW = Math.abs(outerUX - wallUX) - 0.10;
    const inOff = Math.min(2.05, Math.max(1.15, (uW - 3.0) * 0.55));
    const z0 = unitStartZ + unitIdx * unitLen;

    const spawnUX = wallUX + side * inOff;
    const spawnUZ = z0 + Math.min(2.75, unitLen * 0.26);
    const spawnLocalY = yBase + floor * fH + 0.04;

    const ca = Math.cos(city.a);
    const sa = Math.sin(city.a);
    const originS = city.sc + bldg.lx * ca - bldg.ly * sa;
    const originZ = city.zc + bldg.lx * sa + bldg.ly * ca;

    const lx = mirror * spawnUX;
    const lz = f * spawnUZ;
    const ws = originS + lx * ca - lz * sa;
    const wz = originZ + lx * sa + lz * ca;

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

export function isStarterApartmentUnit(bldg, unitId) {
    if (!home.starterApt || !bldg || !unitId) return false;
    return home.starterApt.buildingKey === getBuildingKey(bldg) && home.starterApt.unitId === unitId;
}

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

export function getBuildingPropertyCount(buildingKey) {
    const list = home.buildingItems.get(buildingKey);
    return list ? list.length : 0;
}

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