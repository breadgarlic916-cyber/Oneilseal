/**
 * Core physical constants, movement presets, palettes, and cargo definitions
 */

export const CONFIG = {
    LENGTH: 32000,            // 32 km cylinder length
    RADIUS: 4000,             // 4 km radius (8 km diameter)
    GAP: 8000,                // 8 km clear gap between hulls
    CENTER_DIST: 16000,       // 16 km axis-to-axis spacing
    MIRROR_ANGLE: 6 * Math.PI / 180,
    PLAYER_HEIGHT: 1.7,       // 1.7 m eye height
    GRAVITY: 9.81,            // m/s^2
    OMEGA: Math.sqrt(9.81 / 4000), // ~0.0495 rad/s (~0.473 RPM)
    WALK_SPEED: 1.4,
    SPRINT_SPEED: 8.5,
    ROVER_SPEED: 120.0,
    JET_SPEED: 800.0,
    JUMP_VELOCITY: 4.8
};

export const VALLEY_W = CONFIG.RADIUS * Math.PI / 3;
export const BIKE_MAX = 40.23; // ~90 mph
export const CLOUD_COROT = 0;  // 0 = fixed in space, 1 = co-rotates with hull

export const SPEED_MODES = [
    { name: 'Walk (1.4 m/s)', speed: CONFIG.WALK_SPEED },
    { name: 'Sprint (8.5 m/s)', speed: CONFIG.SPRINT_SPEED },
    { name: 'Rover (120 m/s)', speed: CONFIG.ROVER_SPEED },
    { name: 'Survey Jet (800 m/s)', speed: CONFIG.JET_SPEED }
];

export const BEACON_MODES = ['Truck Only', 'Always On', 'Off'];
export const TIME_SPEEDS = [1, 60, 600];

export const PAL = [
    ['#9aa7b8', '#b6bfcc', '#7f8da1', '#c7ccd4', '#8e99a8'],
    ['#d9c7a9', '#c9b79a', '#b9a58a', '#cfc2b0', '#a8b4a0'],
    ['#e6d5b8', '#d8a88a', '#c97b63', '#e9e2d0', '#b8c4cf']
];
export const ROOFS = ['#8a4b3a', '#6b4a3d', '#5b6770', '#7a3f3a'];
export const LEAVES = ['#2f7d3a', '#3c8f45', '#4a9a3f', '#2a6b34', '#5a9e48'];
export const PINES = ['#1f5c33', '#245f3a', '#2a6b3a'];

export const CROPS = [
    { name: 'Hydroponic Wheat', weight: '18 tons', rate: 1.0 },
    { name: 'Orbital Apples & Greens', weight: '15 tons', rate: 1.15 },
    { name: 'Heirloom Tomatoes', weight: '14 tons', rate: 1.2 },
    { name: 'Sweet Corn & Soy', weight: '20 tons', rate: 1.05 }
];

export const GROCERIES = [
    { name: 'Chilled Produce Pallets', weight: '16 tons', rate: 1.25 },
    { name: 'Fresh Bakery & Dairy', weight: '14 tons', rate: 1.3 },
    { name: 'Organic Market Crates', weight: '17 tons', rate: 1.2 }
];

export const FARM_NAMES = [
    'Sunridge Agri-Farm',
    'Horizon Hydro-Farms',
    'Emerald Valley Growers',
    'Zenith Crop Terrace'
];

export const MKT_NAMES = [
    'FreshOrbit Market',
    'Solstice Grocers',
    'GreenRing Supermarket',
    'Apex Fresh Mart',
    'Canopy Foods'
];

export const TRAILER_COLORS = ['#f1f5f9', '#e2e8f0', '#dbeafe', '#ecfdf5', '#fef3c7'];
