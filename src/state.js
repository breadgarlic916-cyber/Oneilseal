/**
 * Shared mutable runtime state across rendering, physics, weather, vehicles, equipment, and UI
 */

import { DEV_CONFIG } from './devMode.js';

export const world = {
    scene: null,
    camera: null,
    renderer: null,
    cylAGroup: null,
    cylBGroup: null,
    bridgeGroup: null,
    starfield: null,
    ambientLight: null,
    hemiLight: null,
    sunLight: null,
    landMats: []
};

export const player = {
    cylinder: 'A',
    theta: 0,
    z: 0,
    h: 0,
    vh: 0,
    yaw: 0,
    pitch: 0.08,
    onGround: true
};

export const economy = {
    aero: DEV_CONFIG.startingAero,
    loadsCompleted: 0
};

export const equipment = {
    initialized: false,
    back: null,                  // Equipped back-slot item (default: Viceroy — The Hobbyist hoverbike)
    wallet: {
        cardId: 'AC-001-4820',
        issuer: 'Island Three Central Credit',
        label: 'Personal Aero Card'
    },
    carriedItems: []             // Unequipped personal items ready to equip or transfer to storage
};

export const home = {
    starterApt: null,            // { citySeed, cyl, v, buildingKey, building, unitNum, unitId, floor, theta, z, absElev, yaw }
    ownedBuildings: new Set(),   // Purchased houses (keyed by buildingKey)
    ownedHomeDetails: new Map(), // Persistent coordinates & metadata for owned houses (works even when city streams out!)
    ownedUnits: new Set(),       // Future purchased apartment units (`buildingKey|unitId`)
    buildingItems: new Map(),    // Future personal property hook: Map<buildingKey, Array>
    storageLease: null,          // Single active storage space: { facilityKey, facilityName, tier, unitId, unitLabel, price }
    storageItems: [],            // Stored personal items (massKg converts to physical boxes in storage)
    beaconActive: false,         // Toggleable Home Wayfinder Sky-Beacon ([K])
    beaconIndex: 0               // Selected residence index when owning multiple houses
};

export const extCam = {
    distance: 78000,
    angleX: 0.45,
    angleY: 0.35
};

export const keys = {};

export const uiState = {
    isPointerLocked: false,
    cursorMode: false,      // true = free mouse cursor for clicking 3D devices & UI without pause overlay
    activeDeviceUI: null,   // id of currently open interactive device panel (e.g. 'lumastat')
    isExteriorView: false,
    speedModeIndex: 0,
    beaconModeIdx: 0,       // 0 = Truck Only, 1 = Always On, 2 = Off
    ride: null,
    nearSt: null
};

export const timeState = {
    tod: 10,
    timeSpeedIdx: 0,
    timeTarget: null,
    targetPhaseIdx: null,
    dayFactor: 1
};

export const weatherState = {
    rainIntensity: 0,   // 0..1 driven by mirror closing condensation cycle
    cloudCover: 0,      // 0..1 overcast factor
    groundWetness: 0,   // 0..1 surface wetness buildup & drying (drives wet sheen & storm outfalls)
    label: 'Clear',     // HUD status label
    sheltered: false,   // true inside buildings, semi cab, maglev cabin, or under canopies
    muted: false        // toggled with [U]
};

export const lightingState = {
    indoorShade: 0      // 0..0.92 smooth daylight dimming when inside a shuttered house or apartment bedroom
};

export const bike = {
    deployed: false,        // true when placed down in the world (parked OR riding)
    on: false,              // true when currently riding
    charging: false,        // true while actively receiving inductive power on a Park Recharge Pad
    cyl: 'A',               // cylinder where the deployed hoverbike sits
    theta: 0,
    z: 0,
    elev: 0,                // absolute elevation (m above R)
    head: Math.PI / 2,
    speed: 0,
    vs: 0,
    vz: 0,
    vy: 0,
    bank: 0,
    mesh: null,
    meshKey: null,
    parentCyl: null
};

export const maglev = {
    mesh: null,
    cars: [],
    parentCyl: null,
    leadNoseExterior: null,
    leadInterior: null,
    chase: false,
    camYaw: 0,
    cabPitch: 0.02,
    chasePitch: 0.24,
    curTheta: 0,
    curZ: 0,
    curHead: 0
};

export const truck = {
    active: false,
    homeDc: null,
    theta: 0,
    z: 0,
    head: 0,
    speed: 0,
    steer: 0,
    battery: 100,
    cabView: false,
    camYaw: 0,
    chasePitch: 0.25,
    cabPitch: 0.02,
    trailer: null,
    dispatch: null,
    dispatchCount: 0,
    gpsMode: 'dispatch',
    towTimer: 0,
    towTarget: null,
    charging: false,
    mesh: null,
    parentCyl: null
};

export const forklift = {
    active: false,
    fleetEntry: null,
    unit: null,
    mesh: null,
    theta: 0,
    z: 0,
    elev: 0,
    head: 0,
    speed: 0,
    steer: 0,
    forkY: 0.08,
    cabView: false,
    camYaw: 0,
    chasePitch: 0.34,
    cabPitch: -0.06,
    carriedPallet: null,
    order: null
};

export const yardDog = {
    active: false,
    fleetEntry: null,
    unit: null,
    mesh: null,
    theta: 0,
    z: 0,
    elev: 0,
    head: 0,
    speed: 0,
    steer: 0,
    cabView: false,
    camYaw: 0,
    chasePitch: 0.28,
    cabPitch: 0.0,
    trailer: null,
    order: null
};

export const shuttleRide = {
    active: false,
    shuttleId: null,
    inVacuum: false,
    chase: false,
    camYaw: 0,
    cabPitch: 0.02,
    chasePitch: 0.22
};

export const built = {
    cities: [],
    segs: [],
    dcs: [],
    farms: [],
    pumps: [],
    greenwayChunks: [],
    agriZones: []
};

export function activeCylGroup() {
    return player.cylinder === 'A' ? world.cylAGroup : world.cylBGroup;
}

export function currentValleyIndex() {
    return ((Math.round(player.theta / (2 * Math.PI / 3)) % 3) + 3) % 3;
}