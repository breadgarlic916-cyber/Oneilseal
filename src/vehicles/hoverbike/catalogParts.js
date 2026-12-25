/**
 * File: src/vehicles/hoverbike/catalogParts.js
 * Hoverbike Manufacturer & Modular Performance Component Catalogs
 *
 * Extracted from `src/vehicles/hoverbike/parts.js` so Null Drives, Shears, Inertial Dampeners,
 * and EV Batteries live in a clean data table separate from Frames, Models, and stat math.
 */

export const HOVERBIKE_MAKES = {
    viceroy: {
        id: 'viceroy',
        name: 'Viceroy',
        tagline: 'Dependable Orbital Personal Mobility'
    },
    kestrel: {
        id: 'kestrel',
        name: 'Kestrel Dynamics',
        tagline: 'Commercial Utility & Express Grav-Craft'
    },
    ridgeline: {
        id: 'ridgeline',
        name: 'Ridgeline Works',
        tagline: 'All-Terrain & Wilderness Expedition Grav-Craft'
    },
    bastion: {
        id: 'bastion',
        name: 'Bastion Heavy Works',
        tagline: 'Industrial Freight Hauling & Utility Grav-Craft'
    },
    aurelia: {
        id: 'aurelia',
        name: 'Aurelia Motors',
        tagline: 'Refined Orbital Luxury & Executive Grav-Touring'
    },
    velox: {
        id: 'velox',
        name: 'Velox Motorsport',
        tagline: 'Track-Bred Carbon Racing Grav-Craft'
    },
    meridian: {
        id: 'meridian',
        name: 'Meridian Grand',
        tagline: 'Flagship Orbital Grand-Touring Grav-Craft'
    },
    verona: {
        id: 'verona',
        name: 'Verona Atelier',
        tagline: 'Coachbuilt Limited-Edition Orbital Hyperbikes'
    },
    strider: {
        id: 'strider',
        name: 'Strider Works',
        tagline: 'Utility & Courier Grav-Frames'
    }
};

export const NULL_DRIVES = {
    nd_viceroy_quietlift: {
        id: 'nd_viceroy_quietlift',
        name: 'QuietLift Casimir ND-10',
        makeId: 'viceroy',
        tier: 1,
        massKg: 11.5,
        maxSpeedMph: 30,
        maxReverseMph: 12,
        liftSpeedMs: 10.5,
        maxAltitudeM: 165,
        accelMs2: 9.5,
        powerDrawKw: 2.2,
        idleDrawKw: 0.30,
        glowColor: '#4ff0ff'
    },
    nd_ridgeline_trailcore: {
        id: 'nd_ridgeline_trailcore',
        name: 'TrailCore Armored ND-14',
        makeId: 'ridgeline',
        tier: 2,
        massKg: 13.5,
        maxSpeedMph: 38,
        maxReverseMph: 14,
        liftSpeedMs: 13.5,
        maxAltitudeM: 240,
        accelMs2: 11.5,
        powerDrawKw: 2.9,
        idleDrawKw: 0.36,
        glowColor: '#4ef2e8'
    },
    nd_bastion_forgethrust: {
        id: 'nd_bastion_forgethrust',
        name: 'ForgeThrust Industrial ND-32',
        makeId: 'bastion',
        tier: 2,
        massKg: 21.0,
        maxSpeedMph: 64,
        maxReverseMph: 16,
        liftSpeedMs: 11.5,
        maxAltitudeM: 195,
        accelMs2: 11.2,
        powerDrawKw: 4.4,
        idleDrawKw: 0.48,
        glowColor: '#38f2ff'
    },
    nd_aurelia_silklift: {
        id: 'nd_aurelia_silklift',
        name: 'SilkLift Quantum ND-34',
        makeId: 'aurelia',
        tier: 2,
        massKg: 13.0,
        maxSpeedMph: 68,
        maxReverseMph: 18,
        liftSpeedMs: 14.5,
        maxAltitudeM: 260,
        accelMs2: 14.2,
        powerDrawKw: 3.4,
        idleDrawKw: 0.34,
        glowColor: '#22d3ee'
    },
    nd_velox_apex90: {
        id: 'nd_velox_apex90',
        name: 'ApexJet Track Casimir ND-90',
        makeId: 'velox',
        tier: 2,
        massKg: 12.5,
        maxSpeedMph: 90,
        maxReverseMph: 18,
        liftSpeedMs: 12.5,
        maxAltitudeM: 175,
        accelMs2: 19.5,
        powerDrawKw: 5.4,
        idleDrawKw: 0.42,
        glowColor: '#38f2ff'
    },
    nd_meridian_grandflux: {
        id: 'nd_meridian_grandflux',
        name: 'GrandFlux Parallel Casimir ND-360',
        makeId: 'meridian',
        tier: 3,
        massKg: 18.5,
        maxSpeedMph: 360,
        maxReverseMph: 24,
        liftSpeedMs: 22.0,
        maxAltitudeM: 480,
        accelMs2: 26.0,
        powerDrawKw: 7.2,
        idleDrawKw: 0.45,
        glowColor: '#38f2ff'
    },
    nd_verona_zenith380: {
        id: 'nd_verona_zenith380',
        name: 'Zenith Singularity Casimir ND-380',
        makeId: 'verona',
        tier: 3,
        massKg: 16.0,
        maxSpeedMph: 380,
        maxReverseMph: 26,
        liftSpeedMs: 25.0,
        maxAltitudeM: 520,
        accelMs2: 34.0,
        powerDrawKw: 7.8,
        idleDrawKw: 0.48,
        glowColor: '#38f2ff'
    },
    nd_strider_torque20: {
        id: 'nd_strider_torque20',
        name: 'Strider Flux ND-22',
        makeId: 'strider',
        tier: 2,
        massKg: 15.0,
        maxSpeedMph: 48,
        maxReverseMph: 16,
        liftSpeedMs: 13.5,
        maxAltitudeM: 220,
        accelMs2: 13.0,
        powerDrawKw: 3.6,
        idleDrawKw: 0.45,
        glowColor: '#34d399'
    }
};

export const SHEARS = {
    sh_viceroy_glide1: {
        id: 'sh_viceroy_glide1',
        name: 'Viceroy Glide-1 Shear',
        makeId: 'viceroy',
        tier: 1,
        massKg: 4.5,
        turnRateRad: 1.90,
        grip: 5.8,
        bankAngleRad: 0.26
    },
    sh_ridgeline_brushguard: {
        id: 'sh_ridgeline_brushguard',
        name: 'RidgeGuard Vane Shear',
        makeId: 'ridgeline',
        tier: 2,
        massKg: 5.5,
        turnRateRad: 2.15,
        grip: 7.6,
        bankAngleRad: 0.29
    },
    sh_bastion_heavyvector: {
        id: 'sh_bastion_heavyvector',
        name: 'Bastion Heavy Vector Shear',
        makeId: 'bastion',
        tier: 2,
        massKg: 9.5,
        turnRateRad: 1.65,
        grip: 8.6,
        bankAngleRad: 0.19
    },
    sh_aurelia_aerovane: {
        id: 'sh_aurelia_aerovane',
        name: 'Aurelia AeroBlade Shear',
        makeId: 'aurelia',
        tier: 2,
        massKg: 4.8,
        turnRateRad: 2.30,
        grip: 4.6,
        bankAngleRad: 0.30
    },
    sh_velox_trackvane: {
        id: 'sh_velox_trackvane',
        name: 'Velox TrackVane Carbon Shear',
        makeId: 'velox',
        tier: 2,
        massKg: 4.1,
        turnRateRad: 2.65,
        grip: 2.8,
        bankAngleRad: 0.38
    },
    sh_meridian_glidewing: {
        id: 'sh_meridian_glidewing',
        name: 'Meridian GrandWing Articulating Shear',
        makeId: 'meridian',
        tier: 3,
        massKg: 6.5,
        turnRateRad: 2.05,
        grip: 11.5,
        bankAngleRad: 0.28
    },
    sh_verona_aurum24k: {
        id: 'sh_verona_aurum24k',
        name: 'Verona Aurum-24K Vector Shear',
        makeId: 'verona',
        tier: 3,
        massKg: 5.5,
        turnRateRad: 2.75,
        grip: 2.6,
        bankAngleRad: 0.39
    },
    sh_strider_carve2: {
        id: 'sh_strider_carve2',
        name: 'Strider Edge-2 Shear',
        makeId: 'strider',
        tier: 2,
        massKg: 5.2,
        turnRateRad: 2.25,
        grip: 8.4,
        bankAngleRad: 0.31
    }
};

export const INERTIAL_DAMPENERS = {
    id_viceroy_softstop: {
        id: 'id_viceroy_softstop',
        name: 'SoftStop Copper Core ID-1',
        makeId: 'viceroy',
        tier: 1,
        massKg: 6.0,
        brakeForceMs2: 16.5,
        coastDragMs2: 4.4,
        energyRecovery: 0.35,
        coreColor: '#c87d4b'
    },
    id_ridgeline_cagedcore: {
        id: 'id_ridgeline_cagedcore',
        name: 'Caged Copper Gyro ID-15',
        makeId: 'ridgeline',
        tier: 2,
        massKg: 7.0,
        brakeForceMs2: 19.5,
        coastDragMs2: 4.8,
        energyRecovery: 0.48,
        coreColor: '#d0844a'
    },
    id_bastion_anchorcore: {
        id: 'id_bastion_anchorcore',
        name: 'AnchorCore Heavy ID-30',
        makeId: 'bastion',
        tier: 2,
        massKg: 10.5,
        brakeForceMs2: 24.5,
        coastDragMs2: 5.0,
        energyRecovery: 0.56,
        coreColor: '#d4823c'
    },
    id_aurelia_silkbrake: {
        id: 'id_aurelia_silkbrake',
        name: 'WhisperGyro Precision ID-28',
        makeId: 'aurelia',
        tier: 2,
        massKg: 6.4,
        brakeForceMs2: 22.5,
        coastDragMs2: 4.2,
        energyRecovery: 0.62,
        coreColor: '#d49a6a'
    },
    id_velox_trackstop: {
        id: 'id_velox_trackstop',
        name: 'TrackStop Carbon Gyro ID-35',
        makeId: 'velox',
        tier: 2,
        massKg: 5.4,
        brakeForceMs2: 27.5,
        coastDragMs2: 4.6,
        energyRecovery: 0.54,
        coreColor: '#d47442'
    },
    id_meridian_velvetcore: {
        id: 'id_meridian_velvetcore',
        name: 'VelvetCore High-G Gyro ID-90',
        makeId: 'meridian',
        tier: 3,
        massKg: 8.5,
        brakeForceMs2: 52.0,
        coastDragMs2: 4.8,
        energyRecovery: 0.74,
        coreColor: '#d99152'
    },
    id_verona_aurumpulse: {
        id: 'id_verona_aurumpulse',
        name: 'AurumPulse Hyper-G Gyro ID-95',
        makeId: 'verona',
        tier: 3,
        massKg: 7.5,
        brakeForceMs2: 58.0,
        coastDragMs2: 4.4,
        energyRecovery: 0.78,
        coreColor: '#e5b84b'
    },
    id_strider_regen2: {
        id: 'id_strider_regen2',
        name: 'RegenLock ID-2',
        makeId: 'strider',
        tier: 2,
        massKg: 7.4,
        brakeForceMs2: 22.0,
        coastDragMs2: 5.2,
        energyRecovery: 0.58,
        coreColor: '#d99152'
    }
};

export const BATTERIES = {
    bat_viceroy_cell120: {
        id: 'bat_viceroy_cell120',
        name: 'Viceroy Cell-120',
        makeId: 'viceroy',
        tier: 1,
        massKg: 9.0,
        capacityWh: 120,
        chargeRateW: 9.0
    },
    bat_kestrel_cell360: {
        id: 'bat_kestrel_cell360',
        name: 'Kestrel Cell-360 Commercial',
        makeId: 'kestrel',
        tier: 1,
        massKg: 14.5,
        capacityWh: 360,
        chargeRateW: 18.0
    },
    bat_ridgeline_field220: {
        id: 'bat_ridgeline_field220',
        name: 'Ridgeline FieldCell-220',
        makeId: 'ridgeline',
        tier: 2,
        massKg: 14.5,
        capacityWh: 220,
        chargeRateW: 14.0
    },
    bat_bastion_vault640: {
        id: 'bat_bastion_vault640',
        name: 'Bastion VaultCell-640 Industrial',
        makeId: 'bastion',
        tier: 2,
        massKg: 24.0,
        capacityWh: 640,
        chargeRateW: 28.0
    },
    bat_aurelia_core420: {
        id: 'bat_aurelia_core420',
        name: 'Aurelia ExecCore-420',
        makeId: 'aurelia',
        tier: 2,
        massKg: 13.8,
        capacityWh: 420,
        chargeRateW: 24.0
    },
    bat_velox_sprint280: {
        id: 'bat_velox_sprint280',
        name: 'Velox SprintCell-280 High-Discharge',
        makeId: 'velox',
        tier: 2,
        massKg: 11.0,
        capacityWh: 280,
        chargeRateW: 22.0
    },
    bat_meridian_solid1100: {
        id: 'bat_meridian_solid1100',
        name: 'Meridian SolidState Vault-1100',
        makeId: 'meridian',
        tier: 3,
        massKg: 21.5,
        capacityWh: 1100,
        chargeRateW: 55.0
    },
    bat_verona_trophy1200: {
        id: 'bat_verona_trophy1200',
        name: 'Verona TrophyVault-1200 Gold-State',
        makeId: 'verona',
        tier: 3,
        massKg: 18.5,
        capacityWh: 1200,
        chargeRateW: 62.0
    },
    bat_strider_pack240: {
        id: 'bat_strider_pack240',
        name: 'Strider Pack-240',
        makeId: 'strider',
        tier: 2,
        massKg: 13.5,
        capacityWh: 240,
        chargeRateW: 15.0
    }
};