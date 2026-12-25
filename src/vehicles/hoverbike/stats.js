/**
 * File: src/vehicles/hoverbike/stats.js
 * Modular Hoverbike Stat Calculation Engine, Frame Limit Validator & Item Factory
 *
 * Extracted from `src/vehicles/hoverbike/parts.js` so physics calculations and item
 * instantiation stay lean and independent of the static catalog tables.
 */

import {
    HOVERBIKE_MAKES,
    NULL_DRIVES,
    SHEARS,
    INERTIAL_DAMPENERS,
    BATTERIES
} from './catalogParts.js';
import { FRAMES, HOVERBIKE_MODELS } from './catalogFrames.js';

const MPH_TO_MS = 1 / 2.23694;
let bikeUidCounter = 1;

/**
 * Resolve installed component definitions for a hoverbike item.
 */
export function resolveHoverbikeParts(bikeItem) {
    const c = (bikeItem && bikeItem.components) || HOVERBIKE_MODELS.viceroy_hobbyist.defaultComponents;
    return {
        nullDrive: NULL_DRIVES[c.nullDrive] || NULL_DRIVES.nd_viceroy_quietlift,
        shear: SHEARS[c.shear] || SHEARS.sh_viceroy_glide1,
        inertialDampener: INERTIAL_DAMPENERS[c.inertialDampener] || INERTIAL_DAMPENERS.id_viceroy_softstop,
        battery: BATTERIES[c.battery] || BATTERIES.bat_viceroy_cell120,
        frame: FRAMES[c.frame] || FRAMES.fr_viceroy_hobbyist
    };
}

/**
 * Compute full live performance stats, total mass (kg), volume (L), visual palette,
 * and Frame stat-limit compatibility checks from a hoverbike item's components.
 */
export function computeHoverbikeStats(bikeItem) {
    const parts = resolveHoverbikeParts(bikeItem);
    const { nullDrive, shear, inertialDampener, battery, frame } = parts;

    const massKg = Math.round(
        (frame.massKg + nullDrive.massKg + shear.massKg + inertialDampener.massKg + battery.massKg) * 10
    ) / 10;

    const warnings = [];
    const lim = frame.statLimits || {};
    if (lim.maxPartTier && nullDrive.tier > lim.maxPartTier) {
        warnings.push(`${nullDrive.name} exceeds ${frame.name} tier limit (T${lim.maxPartTier})`);
    }
    if (lim.maxSpeedMph && nullDrive.maxSpeedMph > lim.maxSpeedMph) {
        warnings.push(`Null Drive top speed (${nullDrive.maxSpeedMph} mph) capped by frame (${lim.maxSpeedMph} mph)`);
    }
    if (lim.maxPowerDrawKw && nullDrive.powerDrawKw > lim.maxPowerDrawKw) {
        warnings.push(`Null Drive draw (${nullDrive.powerDrawKw} kW) exceeds frame bus (${lim.maxPowerDrawKw} kW)`);
    }

    const effMaxSpeedMph = lim.maxSpeedMph
        ? Math.min(nullDrive.maxSpeedMph, lim.maxSpeedMph)
        : nullDrive.maxSpeedMph;

    return {
        parts,
        massKg,
        volumeL: frame.volumeL,
        maxSpeedMph: effMaxSpeedMph,
        maxSpeedMs: effMaxSpeedMph * MPH_TO_MS,
        maxRevMs: -(nullDrive.maxReverseMph * MPH_TO_MS),
        liftSpeedMs: nullDrive.liftSpeedMs,
        maxAltitudeM: nullDrive.maxAltitudeM,
        accelMs2: nullDrive.accelMs2,
        powerDrawKw: nullDrive.powerDrawKw,
        idleDrawKw: nullDrive.idleDrawKw,
        turnRateRad: shear.turnRateRad,
        grip: shear.grip,
        bankAngleRad: shear.bankAngleRad,
        brakeForceMs2: inertialDampener.brakeForceMs2,
        coastDragMs2: inertialDampener.coastDragMs2,
        energyRecovery: inertialDampener.energyRecovery,
        dampenerColor: inertialDampener.coreColor || '#c87d4b',
        capacityWh: battery.capacityWh,
        chargeRateW: battery.chargeRateW,
        glowColor: nullDrive.glowColor,
        bodyColor: frame.bodyColor,
        secondaryColor: frame.secondaryColor || '#ede3c8',
        trimColor: frame.trimColor,
        copperColor: frame.copperColor || '#c47c47',
        accentColor: frame.accentColor,
        builtInMods: frame.builtInMods || [],
        compatibility: {
            valid: warnings.length === 0,
            warnings
        }
    };
}

/**
 * Construct a complete, storable & equippable Hoverbike Item instance.
 * Defaults to the starter **Viceroy — The Hobbyist**.
 */
export function createHoverbikeItem(modelId = 'viceroy_hobbyist', overrides = {}) {
    const model = HOVERBIKE_MODELS[modelId] || HOVERBIKE_MODELS.viceroy_hobbyist;
    const make = HOVERBIKE_MAKES[overrides.makeId || model.makeId] || HOVERBIKE_MAKES.viceroy;
    const components = {
        ...model.defaultComponents,
        ...(overrides.components || {})
    };

    const item = {
        uid: overrides.uid || `hb_${bikeUidCounter++}`,
        itemType: 'hoverbike',
        slotType: 'back',
        makeId: make.id,
        makeName: overrides.makeName || make.name,
        modelId: model.id,
        modelName: overrides.modelName || model.name,
        isCustom: Boolean(overrides.isCustom),
        components,
        chargeWh: 0,
        lastStowedAt: performance.now(),
        storedItems: [],
        massKg: 0,
        volumeL: 0
    };

    const stats = computeHoverbikeStats(item);
    item.chargeWh = overrides.chargeWh != null
        ? Math.min(stats.capacityWh, Math.max(0, overrides.chargeWh))
        : stats.capacityWh;
    item.massKg = stats.massKg;
    item.volumeL = stats.volumeL;

    return item;
}

/**
 * Refresh cached `massKg`, `volumeL`, and clamped charge after swapping any hoverbike component.
 */
export function syncHoverbikeItemMass(bikeItem) {
    if (!bikeItem) return null;
    const stats = computeHoverbikeStats(bikeItem);
    bikeItem.massKg = stats.massKg;
    bikeItem.volumeL = stats.volumeL;
    bikeItem.chargeWh = Math.min(stats.capacityWh, Math.max(0, bikeItem.chargeWh));
    return stats;
}