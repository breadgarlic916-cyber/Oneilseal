/**
 * File: src/vehicles/hoverbike/catalogFrames.js
 * Hoverbike Frame Chassis Definitions & Complete Showroom Model Presets
 *
 * Extracted from `src/vehicles/hoverbike/parts.js` so adding new frames, built-in cargo mods,
 * or showroom models never bloats the core component tables or stat calculation engine.
 */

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