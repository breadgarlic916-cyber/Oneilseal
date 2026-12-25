/**
 * Modular Hoverbike Component Catalog, Manufacturer/Model Registry & Stat Engine
 *
 * Every hoverbike is a storable, equippable item whose physical mass, volume,
 * appearance, and flight handling are dictated strictly by its installed components:
 *  - Null Drive:        Casimir underside & rear-hub lift/propulsion field (speed, lift, accel, draw)
 *  - Shear:             Front fork steering & vectoring vanes (turn rate & lateral drift grip)
 *  - Inertial Dampener: Gimbaled copper gyro-sphere between the front shears (braking & regen recovery)
 *  - Battery:           Mid-frame modular EV battery pack (capacity Wh & charge rate W)
 *  - Frame:             Sculpted chassis aesthetic, stat limits & built-in cargo/utility mods
 *  - Make & Model:      Manufacturer identity & model line (Default: Viceroy — The Hobbyist)
 */

const MPH_TO_MS = 1 / 2.23694;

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
        grip: 8.8,
        bankAngleRad: 0.30
    },
    sh_velox_trackvane: {
        id: 'sh_velox_trackvane',
        name: 'Velox TrackVane Carbon Shear',
        makeId: 'velox',
        tier: 2,
        massKg: 4.1,
        turnRateRad: 2.65,
        grip: 10.4,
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
        grip: 12.8,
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

export const FRAMES = {
    fr_viceroy_hobbyist: {
        id: 'fr_viceroy_hobbyist',
        name: 'Hobbyist Sport Frame (Teal & Cream)',
        makeId: 'viceroy',
        tier: 1,
        massKg: 14.0,
        volumeL: 85,
        bodyColor: '#1d787c',
        secondaryColor: '#ede3c8',
        trimColor: '#262c34',
        copperColor: '#c47c47',
        accentColor: '#4ff0ff',
        statLimits: {
            maxPartTier: 1,
            maxSpeedMph: 36,
            maxPowerDrawKw: 2.8
        },
        builtInMods: []
    },
    fr_kestrel_courier: {
        id: 'fr_kestrel_courier',
        name: 'Kestrel Utility Cargo Frame (Safety Orange & Charcoal)',
        makeId: 'kestrel',
        tier: 1,
        massKg: 17.5,
        volumeL: 98,
        bodyColor: '#2d333c',
        secondaryColor: '#e86a22',
        trimColor: '#1f242b',
        copperColor: '#c47c47',
        accentColor: '#f59e0b',
        statLimits: {
            maxPartTier: 1,
            maxSpeedMph: 36,
            maxPowerDrawKw: 2.8
        },
        builtInMods: [
            {
                id: 'mod_rear_cargo_seat',
                type: 'cargo_storage',
                label: 'Rear Delivery Cargo Seat & Panniers',
                maxItemSlots: 1,
                maxItemVolumeL: 35,
                maxTotalVolumeL: 45,
                maxCargoMassKg: 40,
                supportsDeliveries: true,
                desc: 'Lockable rear tail cargo seat box and twin weatherproof side panniers for light express deliveries (1 slot • 45 L / 40 kg).'
            }
        ]
    },
    fr_ridgeline_pathfinder: {
        id: 'fr_ridgeline_pathfinder',
        name: 'Pathfinder Expedition Cage Frame (Olive & Sand)',
        makeId: 'ridgeline',
        tier: 2,
        massKg: 19.0,
        volumeL: 105,
        bodyColor: '#586646',
        secondaryColor: '#c4b38b',
        trimColor: '#2b3036',
        copperColor: '#c47c47',
        accentColor: '#9c8a5e',
        statLimits: {
            maxPartTier: 2,
            maxSpeedMph: 44,
            maxPowerDrawKw: 3.8
        },
        builtInMods: [
            {
                id: 'mod_expedition_panniers',
                type: 'cargo_storage',
                label: 'Weather-Sealed Expedition Panniers & Tail Rack',
                maxItemSlots: 1,
                maxItemVolumeL: 20,
                maxTotalVolumeL: 28,
                maxCargoMassKg: 25,
                supportsDeliveries: false,
                desc: 'Twin strapped desert-sand hard panniers and an open tubular rear tie-down rack built for scouting & wilderness gear (1 slot • 28 L / 25 kg).'
            }
        ]
    },
    fr_bastion_workhorse: {
        id: 'fr_bastion_workhorse',
        name: 'Workhorse Heavy Flatbed Frame (Gunmetal & Amber)',
        makeId: 'bastion',
        tier: 2,
        massKg: 34.0,
        volumeL: 165,
        bodyColor: '#434a54',
        secondaryColor: '#c98830',
        trimColor: '#252a31',
        copperColor: '#c47c47',
        accentColor: '#eab308',
        statLimits: {
            maxPartTier: 2,
            maxSpeedMph: 70,
            maxPowerDrawKw: 5.2
        },
        builtInMods: [
            {
                id: 'mod_heavy_freight_flatbed',
                type: 'cargo_storage',
                label: 'Heavy Freight Flatbed & Tow Rig',
                maxItemSlots: 4,
                maxItemVolumeL: 85,
                maxTotalVolumeL: 180,
                maxCargoMassKg: 180,
                supportsDeliveries: true,
                supportsTowing: true,
                desc: 'Reinforced industrial rear cargo flatbed with tie-down lashing rails, modular freight crates, and rear tow pintle hitch — carries up to 4 items (180 L / 180 kg) for heavy commercial hauling.'
            }
        ]
    },
    fr_aurelia_envoy: {
        id: 'fr_aurelia_envoy',
        name: 'Envoy Executive Aero Frame (Pearl White & Cyan)',
        makeId: 'aurelia',
        tier: 2,
        massKg: 18.0,
        volumeL: 96,
        bodyColor: '#f1f5f9',
        secondaryColor: '#c9b38c',
        trimColor: '#333b46',
        copperColor: '#d49a6a',
        accentColor: '#22d3ee',
        statLimits: {
            maxPartTier: 2,
            maxSpeedMph: 72,
            maxPowerDrawKw: 4.2
        },
        builtInMods: []
    },
    fr_velox_redline: {
        id: 'fr_velox_redline',
        name: 'Redline Carbon Track Frame (Matte Black & Crimson)',
        makeId: 'velox',
        tier: 2,
        massKg: 13.2,
        volumeL: 76,
        bodyColor: '#23272e',
        secondaryColor: '#dc2626',
        trimColor: '#1a1e24',
        copperColor: '#d47442',
        accentColor: '#ef4444',
        statLimits: {
            maxPartTier: 2,
            maxSpeedMph: 94,
            maxPowerDrawKw: 5.8
        },
        builtInMods: []
    },
    fr_meridian_monarch: {
        id: 'fr_meridian_monarch',
        name: 'Monarch Grand-Cruiser Frame (Navy & Silver)',
        makeId: 'meridian',
        tier: 3,
        massKg: 29.0,
        volumeL: 128,
        bodyColor: '#243c5a',
        secondaryColor: '#c9d3de',
        trimColor: '#1b2430',
        copperColor: '#d97724',
        accentColor: '#38f2ff',
        statLimits: {
            maxPartTier: 3,
            maxSpeedMph: 360,
            maxPowerDrawKw: 8.0
        },
        builtInMods: [
            {
                id: 'mod_touring_saddlebags',
                type: 'cargo_storage',
                label: 'Integrated Grand-Touring Saddlebags',
                maxItemSlots: 1,
                maxItemVolumeL: 24,
                maxTotalVolumeL: 30,
                maxCargoMassKg: 25,
                supportsDeliveries: false,
                desc: 'Color-matched lockable navy hard touring panniers built for cross-valley personal luggage (1 slot • 30 L / 25 kg).'
            }
        ]
    },
    fr_verona_zenith: {
        id: 'fr_verona_zenith',
        name: 'Zenith N°01/50 Trophy Frame (Royal Purple & 24K Gold)',
        makeId: 'verona',
        tier: 3,
        massKg: 14.5,
        volumeL: 92,
        bodyColor: '#4c2673',
        secondaryColor: '#d9ae46',
        trimColor: '#22182b',
        copperColor: '#e5b84b',
        accentColor: '#a855f7',
        statLimits: {
            maxPartTier: 3,
            maxSpeedMph: 380,
            maxPowerDrawKw: 8.5
        },
        builtInMods: []
    },
    fr_strider_courier: {
        id: 'fr_strider_courier',
        name: 'Courier Alloy Frame',
        makeId: 'strider',
        tier: 2,
        massKg: 19.5,
        volumeL: 110,
        bodyColor: '#1e3a5f',
        secondaryColor: '#dbe4ee',
        trimColor: '#334155',
        copperColor: '#b87333',
        accentColor: '#34d399',
        statLimits: {
            maxPartTier: 2,
            maxSpeedMph: 55,
            maxPowerDrawKw: 4.5
        },
        builtInMods: [
            {
                id: 'mod_saddle_bay',
                type: 'cargo_storage',
                label: 'Integrated Saddle Stash',
                maxItemSlots: 1,
                maxItemVolumeL: 12,
                maxTotalVolumeL: 24,
                maxCargoMassKg: 20,
                desc: 'Stores compact personal items under 12 L directly inside the frame.'
            }
        ]
    }
};

export const HOVERBIKE_MODELS = {
    viceroy_hobbyist: {
        id: 'viceroy_hobbyist',
        makeId: 'viceroy',
        name: 'The Hobbyist',
        budgetClass: 'Entry',
        role: 'Everyday City Commuter',
        price: 1800,
        defaultComponents: {
            nullDrive: 'nd_viceroy_quietlift',
            shear: 'sh_viceroy_glide1',
            inertialDampener: 'id_viceroy_softstop',
            battery: 'bat_viceroy_cell120',
            frame: 'fr_viceroy_hobbyist'
        }
    },
    kestrel_courier: {
        id: 'kestrel_courier',
        makeId: 'kestrel',
        name: 'The Courier',
        budgetClass: 'Commercial Entry',
        role: 'Express Delivery & Light Utility',
        price: 3800,
        defaultComponents: {
            nullDrive: 'nd_viceroy_quietlift',
            shear: 'sh_viceroy_glide1',
            inertialDampener: 'id_viceroy_softstop',
            battery: 'bat_kestrel_cell360',
            frame: 'fr_kestrel_courier'
        }
    },
    ridgeline_pathfinder: {
        id: 'ridgeline_pathfinder',
        makeId: 'ridgeline',
        name: 'The Pathfinder',
        budgetClass: 'Entry-Plus Adventure',
        role: 'Wilderness Exploration & Valley Touring',
        price: 5200,
        defaultComponents: {
            nullDrive: 'nd_ridgeline_trailcore',
            shear: 'sh_ridgeline_brushguard',
            inertialDampener: 'id_ridgeline_cagedcore',
            battery: 'bat_ridgeline_field220',
            frame: 'fr_ridgeline_pathfinder'
        }
    },
    bastion_workhorse: {
        id: 'bastion_workhorse',
        makeId: 'bastion',
        name: 'The Workhorse',
        budgetClass: 'Mid-Tier Commercial',
        role: 'Heavy Industrial Freight & Towing',
        price: 11500,
        defaultComponents: {
            nullDrive: 'nd_bastion_forgethrust',
            shear: 'sh_bastion_heavyvector',
            inertialDampener: 'id_bastion_anchorcore',
            battery: 'bat_bastion_vault640',
            frame: 'fr_bastion_workhorse'
        }
    },
    aurelia_envoy: {
        id: 'aurelia_envoy',
        makeId: 'aurelia',
        name: 'The Envoy',
        budgetClass: 'Mid-Tier Executive',
        role: 'Premium All-Around Luxury Commuter',
        price: 10800,
        defaultComponents: {
            nullDrive: 'nd_aurelia_silklift',
            shear: 'sh_aurelia_aerovane',
            inertialDampener: 'id_aurelia_silkbrake',
            battery: 'bat_aurelia_core420',
            frame: 'fr_aurelia_envoy'
        }
    },
    velox_redline: {
        id: 'velox_redline',
        makeId: 'velox',
        name: 'The Redline',
        budgetClass: 'Mid-Tier Track Racer',
        role: 'Dedicated Track & High-Speed Racing',
        price: 13400,
        defaultComponents: {
            nullDrive: 'nd_velox_apex90',
            shear: 'sh_velox_trackvane',
            inertialDampener: 'id_velox_trackstop',
            battery: 'bat_velox_sprint280',
            frame: 'fr_velox_redline'
        }
    },
    meridian_monarch: {
        id: 'meridian_monarch',
        makeId: 'meridian',
        name: 'The Monarch',
        budgetClass: 'Top-Tier Grand Cruiser',
        role: 'Flagship Trans-Valley Luxury Cruiser',
        price: 42000,
        defaultComponents: {
            nullDrive: 'nd_meridian_grandflux',
            shear: 'sh_meridian_glidewing',
            inertialDampener: 'id_meridian_velvetcore',
            battery: 'bat_meridian_solid1100',
            frame: 'fr_meridian_monarch'
        }
    },
    verona_zenith: {
        id: 'verona_zenith',
        makeId: 'verona',
        name: 'The Zenith',
        budgetClass: 'Limited Edition N° 01/50',
        role: 'Ultra-Exclusive Racing Trophy Hyperbike',
        price: 68000,
        defaultComponents: {
            nullDrive: 'nd_verona_zenith380',
            shear: 'sh_verona_aurum24k',
            inertialDampener: 'id_verona_aurumpulse',
            battery: 'bat_verona_trophy1200',
            frame: 'fr_verona_zenith'
        }
    }
};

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
 * Helper to refresh cached `massKg` & `volumeL` after swapping any component on a hoverbike item.
 */
export function syncHoverbikeItemMass(bikeItem) {
    if (!bikeItem) return null;
    const stats = computeHoverbikeStats(bikeItem);
    bikeItem.massKg = stats.massKg;
    bikeItem.volumeL = stats.volumeL;
    bikeItem.chargeWh = Math.min(stats.capacityWh, Math.max(0, bikeItem.chargeWh));
    return stats;
}